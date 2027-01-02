# Threat model: the game server and the unattended loop

What a stranger on the internet can do to the match server once
`.github/workflows/deploy.yml` puts it on a public host, and what each risk is worth fixing
first. The loop that changes this repository is a second system a stranger can reach, and
has [its own section](#the-unattended-loop). Written for #1920 with the `security-threat-model` skill from
`tech-leads-club/agent-skills`, against `main` at `6c70fa1e`. The skill's output
contract fixes the section order below.

## Executive summary

Three threats rank high, and each needs nothing but the public URL. The worst is about the
game: every opaque contact handle is a keyed permutation whose only secret is the 32-bit
match seed. A client can recover that seed offline from the handles it holds, in about 80
seconds on one core, and the seed is also the key of the lies the Echo Layer tells. The
other two are about the host, which runs every room on one Node event loop. At `6c70fa1e`
every anonymous `POST` to `/matchmake/create/match` built a full world on that loop, and a
client that joins its own rooms holds a running simulation per socket, with no cap on
either. The fix in #1960 limits a create per address and builds no world until somebody
joins, and #1961 caps the rooms and sockets held at once. The per-message wire bounds, the origin lock and the error-report route are sound
for what they cover.

## Scope and assumptions

**In scope:** the 32 client messages and `CLIENT_SHAPE` in `packages/shared/src/wire.ts`;
`packages/backend/src/rooms/MatchRoom.ts` and `lobby.ts`; the per-observer handles in
`packages/backend/src/sim/systems/echoLayer.ts` and `packages/shared/src/echo.ts`; the HTTP
routes in `packages/backend/src/index.ts` and `src/http/`; `deploy/` and the deploy job.

**Out of scope:** the client bundle except where it renders server text, the balance and
render tooling under `tools/`, CI other than `deploy.yml` (the loop's section takes the rest), and the VPS's own hardening (SSH,
firewall, OS updates), which no file here describes.

**The solo page** (`npm run build:solo`, #2515) is out of scope too. It is static files with no
server behind them, it sends nothing anywhere, and nobody else is in its match, so TM-001 to TM-007
have no target there. It does hold the world, in a worker of the player's own browser, which is the
owner's one exception to server authority ([tech-stack.md](tech-stack.md), "Solo play with no
server"). What could reach somebody who plays on it is a hostile change on `main`, by a stolen
credential (TM-008) or through the loop (TM-009 to TM-011), once something publishes the page.
Nothing does yet.

**Assumptions**, each recorded rather than confirmed, as #1920 asks of an unattended run:

1. The playtest link is shared with a small group, but the host is public: anyone who learns
   the name can reach ports 80, 443 and 3000.
2. There are no accounts, cookies or personal data. The assets are hidden match state and
   the host's availability.
3. One backend container runs one Node process, so every room shares one event loop
   (`deploy/compose.playtest.yml`).
4. The VPS's Docker daemon keeps its default `json-file` log driver, with no size cap. Since
   #2086 `deploy/compose.playtest.yml` names the driver and a cap for every service, so this
   no longer moves TM-004 once that file is installed on the host (TM-008).
5. Caddy replaces a client's own `X-Forwarded-For` rather than appending to it, as Caddy 2
   does for a peer outside `trusted_proxies`, which `deploy/Caddyfile` does not set.

**Open questions that would move a ranking:** whether the backend will ever run as several
processes, since until then the VPS's core count does not change TM-002 or TM-003; and
whether the link will ever be posted publicly rather than handed out (every likelihood
below).

## System model

### Primary components

- **Caddy** (`deploy/Caddyfile`): terminates TLS on 443 for the page and on 3000 for the
  game server, and reverse-proxies both. Port 80 answers Let's Encrypt's HTTP challenge and
  redirects everything else. No rate limit, no header rules.
- **Frontend container**: nginx serving the static Vite bundle (`packages/frontend/Dockerfile`).
- **Backend container**: Node 22 as user `node` (`packages/backend/Dockerfile`), running
  Colyseus 0.18.17 with `@colyseus/ws-transport` 0.18.4. It serves express routes and the
  matchmaker, and steps every `MatchRoom` at 60 Hz on one thread.
- **Deploy job** (`.github/workflows/deploy.yml`): builds both images on a GitHub runner
  and loads them over SSH with `PLAYTEST_SSH_KEY`.

### Data flows and trust boundaries

- **Browser → Caddy (80, 443).** Page assets over HTTPS; 80 only redirects or answers the
  certificate challenge. Public, unauthenticated.
- **Browser or any script → Caddy (3000) → backend, HTTP.** `GET /`, `GET /health`,
  `GET /rooms/match` (public room rows: map, seats, filled), `POST /matchmake/*`, and the
  error-report `POST` at `REPORT_PATH`. No authentication: `MatchRoom` has no `onAuth`.
  `guardOrigins` (`src/http/cors.ts`) refuses a non-safe method whose `Origin` the policy
  refuses, and passes one with no `Origin` at all. The report route is rate-limited per
  address, capped at 8,192 bytes and read field by field (`src/http/reports.ts`).
- **Client → backend, WebSocket.** Colyseus messages, at most 4 KiB each (the transport's
  default `maxPayload`). Each passes a per-session budget of 240 messages a second, then its
  shape in `CLIENT_SHAPE`, with arrays capped at 256 ids (`WIRE` in
  `packages/shared/src/constants.ts`). An order then needs `commandSlot`, a seat in a
  running match, and `Match` re-checks ownership and ranges. A lobby message (`faction`,
  `ready`, `addAi`, `removeAi`, `aiDifficulty`) needs a row in the roster instead, and the
  lobby phase, except `ready`, which also votes a rematch after a result. Its rules are the
  pure functions in `lobby.ts`.
- **Backend → client, WebSocket.** Per observer: the resolved Echo snapshot under opaque
  handles, `assigned`, the mission view, mission lines and `missionOver`. Broadcast: the
  `MatchState` schema (lobby rows only), `ground` deltas, `phase`, `gameOver`. Per join:
  map, terrain, resource nodes.
- **Runner → VPS, SSH.** Images and compose files, with the host key pinned by
  `PLAYTEST_KNOWN_HOSTS`. Fires only on a green `push` to `main` or a manual run on `main`.

#### Diagram

```mermaid
flowchart LR
  subgraph Internet
    B["Browser or script"]
  end
  subgraph VPS
    C["Caddy TLS proxy"]
    F["nginx static page"]
    S["Colyseus server"]
    R["Match rooms on one thread"]
    L["Docker log"]
  end
  subgraph GitHub
    G["Deploy job"]
  end
  B -->|https| C
  B -->|wss and https| C
  C --> F
  C --> S
  S --> R
  S -->|failure lines| L
  G -->|ssh| VPS
```

## Assets and security objectives

| Asset | Why it matters | Objective |
| --- | --- | --- |
| Hidden match state: positions, phantoms, true bearings | The game is hidden information; a client that learns it holds a maphack (`CLAUDE.md`, "Server-authoritative is a hard rule") | C |
| The match seed | It keys every contact and mark handle (`contactHandle`, `markHandle`) and every scattered lie (`scatterLie`), and reproduces the match | C |
| The backend's event loop | Every live room steps on it; one stalled step stalls every match | A |
| The host's disk | Failure lines and Caddy's certificates live on it | A |
| Match integrity: orders, seats, results | A seat commanded by someone else, or a result forged, breaks the playtest's evidence | I |
| `PLAYTEST_SSH_KEY` and the host | The key is root-equivalent on the VPS, since its user runs Docker | C, I |

## Attacker model

### Capabilities

- Any internet host can reach ports 443 and 3000, open any number of WebSockets, and send
  any HTTP request, with or without an `Origin`.
- A player can run a modified client: read every byte the server sends, send any message
  that fits the shapes, and compute offline for as long as they like.
- An attacker on IPv6 can draw fresh source addresses from a /64.

### Non-capabilities

- No one can read another observer's snapshot: it is sent per client, and the handles in
  it are keyed per slot.
- No one can reach the backend or nginx except through Caddy: `compose.playtest.yml` resets
  both containers' port lists.
- A fork's pull request cannot deploy: the switch job requires a `push` event on `main`.
- No one can steal a seat by its public `sessionId`: Colyseus reconnects on a separate
  `reconnectionToken` (`Room.hasReservedSeat` in `@colyseus/core`).

## Entry points and attack surfaces

| Surface | How reached | Trust boundary | Notes | Evidence |
| --- | --- | --- | --- | --- |
| `POST /matchmake/create/match`, `joinOrCreate`, `joinById` | HTTPS on 3000 | Internet → backend | Anonymous. Since #1960 a `create` or `joinOrCreate` is limited per address, and a room builds its `Match` on first arrival, not in `onCreate`. Since #1961 that arrival is refused past 24 held rooms, or past 2 held by its address | `guardMatchmaking`, `MatchRoom.match`, `newMatch`, `roomAdmission` |
| WebSocket upgrade | WSS on 3000 | Internet → backend | Since #1961, 8 open sockets per address, counted before Colyseus sees the request; `X-Real-IP` is overwritten with the address resolved past the trusted proxies, so a room never reads one the client chose | `guardSockets` |
| Room options | Body of the matchmake request | Internet → room | `mapId` and `missionId` looked up; `driftCarry` and `spent` validated; Free Water refused in production | `validDriftCarry`, `validateSpent`, `freeWaterMap` |
| Join option `name` | Join request | Client → every client in the room | Cut to 32 characters, then rendered as React text | `MatchRoom.onJoin`; `Lobby.tsx` |
| 32 client messages | WebSocket | Client → room | Budget, then shape; an order then needs `commandSlot` and ownership in `Match` | `onClientMessage`, `isValidClientMessage` |
| Lobby messages | WebSocket, in the lobby phase | Client → roster | A roster row; seat and navy rules as pure functions | `allocateSlot`, `canChooseFaction`, `everyoneIsReady` in `lobby.ts` |
| Contact and mark handles | Every Echo snapshot | Room → client | Keyed by the seed and the slot alone | `keyedHandle` in `echo.ts` |
| Error reports | `POST` at `REPORT_PATH` | Internet → server log | 30 a minute per address, 8,192 bytes, fields allow-listed | `mountReports`, `ReportLimiter` |
| `GET /rooms/match`, `/health`, `/` | HTTPS on 3000 | Internet → backend | Public rows of public rooms only | `index.ts` |
| Port 80 | HTTP | Internet → Caddy | Certificate challenge and redirect only | `deploy/compose.playtest.yml` |
| Deploy | SSH from the runner | GitHub → VPS | Host key pinned; host name checked by regex | `deploy.yml`, "Everything the deploy needs is set" |

## Top abuse paths

1. **Unmask the fog, offline.** Goal: a maphack. Join any skirmish with a modified client →
   keep the first few contact handles the Echo snapshots carry → invert `keyedHandle` under
   every 32-bit seed until each handle maps to a small mint index → the match seed in about
   80 seconds → each new handle's mint index shows which contacts a scattered ping
   fabricated, since phantoms are minted first (`docs/systems-echo.md` §3), and the seed is
   the key `scatterLie` hides true bearings behind.
2. **Stall every match with curl.** Goal: take the playtest down. Loop
   `POST /matchmake/create/match` with no `Origin` → each request builds a world on the
   room thread (about 25 ms each once warm, measured below) → at a few dozen a second the
   event loop has no time left, and every live match's steps and sockets wait.
3. **Hold the host with sockets.** Goal: the same, sustained. Open sockets that each create
   a private skirmish, add three Veteran AI seats with `addAi` and send `ready` → each holds
   a running 60 Hz match with four commanders (13 to 15 ms of CPU per match second in its
   first minute, more as fleets grow) → about 75 such rooms fill the one event loop, and
   more cores do not help a single process. A mission room starts on join, so one socket
   is one running mission.
4. **Fill the disk through the report route.** Goal: kill the host slowly. Send 30 maximal
   reports a minute per address, from many IPv6 addresses → each writes a line of up to
   about 4.5 KB to a Docker log nothing caps → the disk fills and the containers fail.
   Since #2086 the log is capped and the route takes 120 a minute in all, so the disk holds.
5. **Spend the room's budget on orders.** Goal: lag one match. A seated player sends 240
   messages a second, each naming 256 ids → each id is looked up and refused if not theirs
   → the cost is bounded by the budget, but no test counts it.
6. **Take over the host through the pipeline.** Goal: root on the VPS. Compromise `main` or
   the `PLAYTEST_SSH_KEY` secret → the next deploy runs any image the attacker built, as a
   user that runs Docker.
   Since #2086 the key runs only a forced command, once the host installs it, and starts
   compose files it cannot ship.

## Threat model table

| Threat ID | Threat source | Prerequisites | Threat action | Impact | Impacted assets | Existing controls (evidence) | Gaps | Recommended mitigations | Detection ideas | Likelihood | Impact severity | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TM-001 | A player with a modified client | A seat in any match; a few handles from its own snapshots | Brute-force the 32-bit seed from `keyedHandle`, then read mint order and the scatter lies' key | Phantoms told apart from real contacts; the bearing lie likely undone; `world.rng`'s draws predictable | Hidden match state; the seed | Handles are per slot; the seed is named in no wire message (`echo.ts`, `contactHandle` comment) | A 32-bit key that fits a known-plaintext search; the comment assumes only a sort must be resisted | Key handles with a secret of at least 128 bits drawn from `crypto.randomBytes` per match, held server-side and recorded in the replay; keep `world.rng`'s seed out of the handle key | None possible server-side: the search is offline | Medium: one script and no server contact, but it takes the insight and a modified client | High: it defeats the deception the game's central system rests on, undetectably | **High** |
| TM-002 | Any internet host | The public URL | Flood `POST /matchmake/create/match`; each builds a `Match` on the room thread | Every live match stalls; the playtest is down while it lasts | Event loop | `guardOrigins` refuses a foreign `Origin`; since #1960, 30 room-making requests a minute per address (`MATCHMAKING`, `src/http/matchmaking.ts`), and no world built until somebody joins; an unjoined room is disposed after 15 s (`COLYSEUS_SEAT_RESERVATION_TIME`) | Many addresses share no limit; a joined room still builds its world on the thread, which is TM-003's socket | Done in #1960; the ceiling on rooms held came with TM-003's fix (#1961) | Log creates per address a minute; alert on step lag | Low since #1960: a curl loop makes 30 empty rooms a minute; more needs many addresses or a socket per room | High: every match on the host stops while it runs | **Medium** (High before #1960) |
| TM-003 | Any internet host | The public URL and the Colyseus SDK | Open many sockets, each holding a running room | The one event loop is spent on rooms nobody watches | Event loop | Per-session message budget; rooms close 180 s after a result (`LIFECYCLE.POST_MATCH_S`); since #1961, 24 rooms held at once, 2 per address, and 8 open sockets per address (`ADMISSION`, `src/rooms/admission.ts`, `src/http/sockets.ts`), the rooms checked in `onJoin` before a world is built | Twelve addresses holding two rooms each fill the ceiling, and one IPv6 /64 supplies them, since an address is counted whole; every new match is refused while they hold it; a socket refused at the upgrade reads to the player as a server that never answered | Done in #1961 | A gauge of held rooms and AI seats, to see the ceiling bind | Medium: one address holds 2 rooms since #1961, but the 12 that fill the ceiling come from one IPv6 /64 | Medium since #1961: new matches are refused while it lasts, and the running ones keep the thread | **Medium** (High before #1961) |
| TM-004 | Any internet host | Many source addresses | Flood the report route | Disk fills | Disk | 30 per minute per address, 8,192-byte body, 10,000 addresses tracked (`REPORTS`); since #2086, 120 a minute across every address (`MAX_PER_WINDOW_ALL`), and every service's Docker log capped at five files of 10 MB (`deploy/compose.playtest.yml`) | A flood from many addresses spends the shared 120, so players' own reports are refused while it lasts; nothing on the host warns before its disk fills for another reason | Host side only: install the compose files as TM-008 says, since the cap holds once they are; a disk-usage alert on the VPS | Disk-usage alert | Low: the logs stop at 150 MB whatever the traffic | Low since #2086: a flood rotates old lines out of the backend's log, and the disk holds | **Low** (Medium before #2086) |
| TM-005 | A seated player | A seat | Saturate the message budget with id-heavy orders | One room's step slows | Event loop | 240 messages a second, 256 ids, 4 KiB payload, ownership in `Match` | The per-message cost is not counted | Count the worst order's work as `Match.worstStepWork` does a step's | Log a session that spends its whole budget | Low: the budget binds a script to 240 messages a second | Low: refused ids cost a lookup each | Low |
| TM-006 | A player | A seat | Read a broadcast channel for another player's actions | A leak past the fog | Hidden match state | `ground` is written only by mission beats; mission views are slot-gated; `MatchState` holds lobby rows only | `missionLine` goes to every client in a mission room, safe only because a mission seats one (`maxClients = 1`) | Gate `missionLine` on the player slot, as the mission view is | A test that a two-seat mission room is refused | Low: no channel found that carries another seat's state today | Medium: a leak would be a maphack | Low: the controls hold every channel found |
| TM-007 | A player | A seat | Name a handle, a unit or a seat it was not issued | An order on another's hull | Match integrity | `entityForHandle` per slot; ownership in `Match`; `removeAi` refuses a human row; reconnection by token | None found | None | None | Low: every path checked refuses it | Medium: a forged order changes a result | Low: the controls hold |
| TM-008 | Whoever holds `main` or the deploy key | Write access to `main`, or the secret | Ship a hostile image | Root-equivalent on the VPS | Host; key | Deploy only from green `main`; fork events refused; host key pinned; images built on the runner; since #2086, Caddy pinned by digest, and `deploy/echoes-deploy.sh` written as the key's forced command: it loads the two playtest images and starts them under compose files root installs, and runs no shell | The forced command binds nothing until it and the three files are installed on the host; until then a Docker user is root-equivalent | Host side only: install the forced command and the three files root-owned, as the script's header says | Audit `docker` commands on the host | Low: needs a stolen credential or a merged hostile change | High until the host side is done: the whole host. Then a hostile image runs as one container the owner's compose file bounds | Medium |

## Criticality calibration

- **Critical:** a client reads another player's unresolved state with no work, or anyone
  runs code on the host. None found.
- **High:** a client undoes the fog with offline work (TM-001); anyone takes the whole host
  down with a script (TM-002, TM-003, each before its fix).
- **Medium:** a pipeline compromise, given a stolen credential (TM-008); many addresses
  refuse strangers new matches without slowing the running ones (TM-003 since #1961).
- **Low:** a flood the shared report ceiling and the log cap bound (TM-004 since #2086);
  one room lags (TM-005); a leak that needs a config change to open (TM-006); an
  attack every check already refuses (TM-007).

## Focus paths for security review

| Path | Why it matters | Related Threat IDs |
| --- | --- | --- |
| `packages/shared/src/echo.ts` | `keyedHandle` and `scatterLie` share the seed as their only secret | TM-001 |
| `packages/backend/src/sim/systems/echoLayer.ts` | Mints every handle and phantom; `entityForHandle` gates orders | TM-001, TM-007 |
| `packages/backend/src/sim/rng.ts` | `randomSeed` draws the 32-bit seed | TM-001 |
| `packages/backend/src/index.ts`, `src/http/matchmaking.ts` | Mounts matchmaking; its HTTP admission control is the per-address limit (#1960) | TM-002, TM-003 |
| `packages/backend/src/http/sockets.ts`, `src/rooms/admission.ts` | The socket cap at the upgrade, the address a room sees, and the ledger of held rooms (#1961) | TM-003 |
| `packages/backend/src/http/cors.ts` | `guardOrigins` passes a request with no `Origin` | TM-002 |
| `packages/backend/src/rooms/MatchRoom.ts` | Builds a world on first arrival; the budget; per-client sends | TM-002, TM-003, TM-005, TM-006 |
| `packages/backend/src/rooms/lobby.ts` | Seat allocation and the start rule an `addAi` flood leans on | TM-003, TM-007 |
| `packages/backend/src/http/reports.ts` | The only anonymous write into the host's disk | TM-004 |
| `deploy/compose.playtest.yml`, `deploy/Caddyfile` | The log cap and the Caddy digest (#2086); no proxy rate limit | TM-002, TM-004, TM-008 |
| `.github/workflows/deploy.yml`, `deploy/echoes-deploy.sh` | The SSH key, the event guard and the forced command the key runs (#2086) | TM-008 |

## Evidence

Measured on `main` at `6c70fa1e`, in this repository's container, with 4 cores.

- **TM-001.** A script inverted `keyedHandle` under candidate seeds and accepted one when
  eight held handles all mapped below index 64. Over 2^24 seeds it found only the true seed,
  in 309 ms, which projects to 79 seconds for all 2^32 on one core.
- **TM-002.** Against a local server, `curl -X POST -d '{"private":true}'` to
  `/matchmake/create/match` with no `Origin` returned 200 and a room id. Forty in parallel
  took 982 ms, about 25 ms of the one thread each. The first `Match` built in a fresh
  process, on the default map, took 39 to 45 ms.
- **TM-003.** A skirmish with four Veteran AI seats cost 13.2 to 14.6 ms of CPU per match
  second over its first minute, across two runs. The Prologue cost 1.8 to 2.0 ms.

## Findings filed

Each high-ranked abuse path is its own `finding` issue, and fixes land in their own pull
requests: TM-001 in #1959, TM-002 in #1960 and TM-003 in #1961. Their fixes re-ranked TM-002 and
TM-003 in the table; the evidence above is the state it was measured in. TM-004 and TM-008,
both Medium, took their repository side in #2086; what is left of each is on the host.

TM-001's handle half is fixed (#1959, `packages/backend/src/sim/handleKey.ts`). A match
that draws its own seed, as every live room does, keys its contact and mark handles by a
128-bit secret from `crypto.randomBytes`, held server-side and recorded in the replay. A
match given a seed, as the balance harness and the tests give one, derives its key from
that seed. This is a deliberate exception to the mitigation column: a named seed is no
secret, and a seeded run has to come back with the same handles. `matchRoom.test.ts`
fails if a room ever names a seed. The tables above still describe `6c70fa1e`. The seed still keys `scatterLie` and the phantom dice; whether
another channel leaks it is not yet checked.

## The unattended loop

Added on 24 December 2026, against `main` at `a59b48ee`. The repository is public, and
scheduled Routines act on its tracker with nobody watching: `/work-issue` takes one issue to
a pull request every two hours, `/roadmap-sync` places issues in `docs/ROADMAP.md` once a
day, `/review-pr` comments on each pull request the owner opens ready for review and without
the label `automerge`, and `/upkeep` corrects documents once a week. All of them act with the
owner's GitHub access, and `steward` §9 merges a pull request labelled `automerge` once CI is
green.
`.claude/AGENTIC-LOOP.md` maps the loop.

**What a stranger can do.** With a free GitHub account: open an issue, through a template
that applies `bug`, `docs`, `enhancement` or `epic` for them; edit that issue at any later
time; comment on any issue or pull request; review one; and open a pull request from a fork.

**What they cannot do.** Apply a label or an assignee of their own, or push here. No workflow
gives a fork's code a secret: `automerge-guard`, the one on `pull_request_target`, never
checks that code out, and the deploy key is `deploy.yml`'s alone, which wants a `push` to
`main` or a manual run on it.

| Threat ID | Threat action | Impact | Existing controls (evidence) | Gaps | Recommended mitigations | Likelihood | Impact severity | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TM-009 | File an issue the backlog loop takes as work | A change a stranger specified lands on `main`, and ships with the next deploy once `DEPLOY_PLAYTEST` is on (TM-008's "merged hostile change") | Only the owner's issues are work (`work-issue`, "Who may steer this loop"), and §0 asks for them by author, so no one else's issue is read in choosing one; a fresh `loop-critic` and every gate on each change; `automerge-guard` leaves the client, `.claude/` and `.github/` to a person | The rule is prose a model follows. The loop files under the owner's login, so an issue it was talked into filing would pass. The guard judges paths and not who asked, and clears `packages/backend/`, `packages/shared/` and `deploy/` | One script that does §3's whole selection, so no prompt has to | Low: the author is checked before the text (Medium before) | High: unreviewed code on `main` | **Medium** (High before) |
| TM-010 | Answer a `decision-proposed` call, claim an issue, or ask `steward` for a change | A call nobody here made, or a loop that stands down on request | Only the owner's login answers, claims, reserves or asks; an outsider's defect is fixed only inside the pull request's own diff, with a failing test | The same prose rule. A change request or an open thread from anyone still holds an `automerge` merge (`steward` §9), and a review wakes the session at $2 to $9 a time (`steward` §7) | GitHub's code review limits, which leave approving and requesting changes to people with access | Low | Medium: one wrong call, visible in the pull request's Options, or a merge that waits | **Low** (Medium before) |
| TM-011 | Write instructions into text the loop reads: a comment on the owner's issue or on the run log, or a fork's pull request, its title and body included | The loop acts for a stranger with the owner's access | An outsider's issue is not opened; no step checks out, builds or ports a fork's branch, and the review task's trigger starts only for the owner's pull requests (`review-pr` §1); `.claude/settings.json` denies force-pushes, hard resets and auto-merge | A comment arrives in the same read as the owner's own, and each firing reads the run log's last five. A session that a pull request event starts runs the hooks of that pull request's head, so without its author filter the review task would run a fork's code; the filter lives in the task's settings, where no diff shows it, and it lets through a pull request the owner opens from a stranger's branch | Lock the run log and the collective GPU issue, so that only people with write access can comment there | Low: it has to talk a model past a rule it has just read | High: a push, or a merge past the guard's list | **Medium** |
| TM-012 | File an issue the roadmap sync places | A stranger's words on the public roadmap page, with no person in between | `tools/roadmap/lib/drift.mjs` drops an outside issue in code and treats an unmarked one as outside; `tools/roadmap/test/phases.test.mjs` holds it from the API's answer on; `automerge-guard` keeps the files that decide it a person's | None found | None | Low (Medium before) | Low: words on a page, and a revert | **Low** |

**Evidence.** On that day the tracker held 981 issues: 973 filed by the owner's login, eight
by the Claude app and none by anybody else, so no stranger had tried. `automerge-guard`
cleared a diff of `packages/backend/src/index.ts`, `deploy/compose.playtest.yml` and
`package.json`. 66 merged pull requests carried `automerge`.

**What would move a ranking:** taking outside contributions, since a fork's pull request
would then need a way in that is not the loop; and `DEPLOY_PLAYTEST`, which was off, since
with it on TM-009 ends on the host.

## Quality check

- **Entry points:** every route `index.ts` mounts, the matchmaker, the 32 client messages,
  the lobby messages, the report route, port 80 and the deploy are in the surface table.
- **Trust boundaries:** each appears in a threat. Browser to nginx on 443 serves static
  files only, and no threat was found there.
- **Runtime and CI:** TM-008 is the only CI threat to the server, and it is kept apart from
  the runtime ones. TM-009 to TM-012 are the loop's.
- **User context:** none given, since the run was unattended. The five assumptions above
  stand in for it, and the open questions say which would move a ranking.

## Related

[systems-echo.md](systems-echo.md) §3 (what the handles hide) ·
[tech-stack.md](tech-stack.md) (the server and its budgets) ·
[invariants.md](invariants.md) · [playtest-checklist.md](playtest-checklist.md) ·
`SETUP.md` (Deployment)
