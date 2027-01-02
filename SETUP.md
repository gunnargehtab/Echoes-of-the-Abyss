# Echoes of the Abyss — Development Setup

A monorepo built on the stack defined in [docs/tech-stack.md](docs/tech-stack.md):
TypeScript, PixiJS v8, bitecs, Colyseus, Vite.

## Project Structure

```text
packages/
├── shared/            # Simulation rules shared by client and server
│   ├── src/
│   │   ├── constants.ts   # SIG, PropagationFactor, tiers, depth, economy
│   │   ├── echo.ts        # Echo Layer detection math (pure)
│   │   ├── units.ts       # Prototype roster from docs/units.md
│   │   ├── structures.ts  # Structure roster, costs, PRODUCIBLE tech split
│   │   └── types.ts       # Wire contract (Contact, OwnUnit, EchoSnapshot)
│   └── test/              # Detection math tests
├── frontend/          # Web client (PixiJS + React + TypeScript)
│   ├── src/
│   │   ├── game/          # EchoRenderer, silhouettes, palette, React mount
│   │   └── net/           # Colyseus client
│   └── vite.config.ts
└── backend/           # Game server (Node.js + Colyseus)
    ├── src/
    │   ├── sim/           # ECS world, terrain, systems
    │   │   └── systems/   # movement, acoustics, pressure, echoLayer,
    │   │                  # harvest, production, construction, combat
    │   ├── rooms/         # MatchRoom — the network boundary
    │   └── schema/        # Colyseus room state (lobby data only)
    └── test/              # Simulation integration tests
```

### Why a shared package

`@echoes/shared` exists so the numbers in the design docs are transcribed
**once**. Both sides need them — the server to resolve detection authoritatively,
the client to draw its own SIG meter and ping-cost preview — and a constant
duplicated across two packages will eventually disagree with itself.

It is compiled ahead of the other two, so `build:shared` runs first in every
root script that depends on it.

## Installation

Requires Node.js 22+ (24 recommended) and npm 10+.

```bash
npm install
```

**Run it again after every pull.** Dependencies move — `three` arrived with the
conn view, and anyone who pulled that branch without reinstalling got a Vite
`Failed to resolve import "three"` overlay instead of a game. `npm run dev`,
`npm run build` and `npm test` now check first and say so:

```text
Preflight failed — the workspace is not ready to run.

  1 declared dependency is not installed:
    - three  (@echoes/frontend)

  → Run `npm install` from the repository root, then try again.
```

The same check catches too old a Node, and a package whose installed copy is outside its
declared range. Run it on its own with `npm run preflight`.

## Development

```bash
npm run dev
```

Builds `shared`, then runs the backend (`:3000`) and frontend (`:5173`) together
via `concurrently`. Individually:

```bash
npm run build:shared            # required once before either package runs
npm -w packages/backend run dev  # Colyseus server, tsx watch
npm -w packages/frontend run dev # Vite dev server
```

Point the client at a non-default server with `VITE_SERVER_URL`. To reach the
dev server from another device on the same network, add `--host` to the Vite
script — the client derives its WebSocket endpoint from whatever host served
the page, so no further configuration is needed.

## Controls

A match is the classic RTS loop — harvest, build, produce, destroy the enemy
Bastion — played with keyboard and mouse; the client has no touch input (#1132).
The full table, and which keys may be rebound, is
[docs/ui-ux.md](docs/ui-ux.md) §9, and the Controls screen shows the bindings as
they stand. The ones a first match needs:

| Input | Action |
| --- | --- |
| Left click / drag | Select own units and structures (`Shift` adds, `Ctrl` subtracts) |
| Right click | Context order — nodule field harvests, heard contact attacks, open water moves. A move lands at a depth too: on the ground it follows the floor, in open water it takes the camera's focus depth |
| Middle drag | Pan; `Shift` + middle drag orbits |
| Left + right drag | Pan sideways, and raise or sink the camera's focus through the water column |
| Wheel | Zoom at the cursor; `Shift` + wheel raises or sinks the focus |
| `Home` | Home the camera: north, 55°, focus on the seabed |
| `1`–`9` | Control groups (`Ctrl` assigns) |
| `R` / `F` / `T` | Build Refinery / Foundry / Sentinel Turret, then click a site |
| `Esc` | Cancel a pending build; with nothing pending, open the menu |
| `Space` | Toggle Silent Running |
| `V` | Cycle harvest throttle — idle, trickle, standard, overburden |
| `P` | Active sonar ping |
| Hold `Alt` | Preview what a ping, and the click under the cursor, would cost |

Production is on the command card's yard pages: select a yard to open its page.

## Build, test, lint

```bash
npm run build       # shared -> frontend -> the solo page -> backend
npm test            # 981 tests across shared, frontend and backend (~35s)
npm run type-check
npm run lint
```

## Deployment

### Environment variables

| Variable | Read by | Default | What it does |
| --- | --- | --- | --- |
| `PORT` | backend | `3000` | Port the game server listens on. |
| `NODE_ENV` | backend | unset | `production` arms the origin lock below. |
| `CORS_ORIGIN` | backend | loopback | Origins allowed to reach matchmaking. |
| `VITE_SERVER_URL` | frontend, **at build time** | the page's own scheme and host, on `:3000` | Where the client dials the server. |
| `ECHOES_BUILD` | both images, **at build time** | `dev` | The build tag on every error report and failure line. |

Failures are logged as one JSON object per line on the server's stderr (#1576):
a client's uncaught error, POSTed to `/reports`, and a throw in a room or the
process. Each carries `build` and `room`, and `seed` when the room is live.
Read them with `docker compose logs backend`.

`CORS_ORIGIN` is the one to understand. The WebSocket upgrade is not subject to
CORS, but `@colyseus/sdk` POSTs to `/matchmake/` first, and the lobby list is a
GET to `/rooms/match`, so this decides whether a browser can reach the server at
all. A page from a refused origin cannot read either answer, and its POST is
answered 403 before matchmaking makes a room for it:

- **Unset outside production** — loopback origins only, on any port. That covers
  `npm run dev` and a second Vite instance on 5174, and it covers nothing else.
- **Unset with `NODE_ENV=production`** — the server prints why and exits 1. This
  is deliberate. Wide-open CORS is invisible when it is wrong: the server comes
  up, serves happily, and nothing tells you it is answering strangers.
- **Set** — a comma-separated allow-list, matched exactly (scheme, host and port
  all count; no trailing slash). Reaching the dev server from another machine on
  the LAN is `CORS_ORIGIN=http://192.168.1.20:5173`.
- **`*`** — opts out of the lock on purpose, in production too. A public
  playtest server is a real thing to want; the lock only removes the *silent*
  wildcard.

`VITE_SERVER_URL` is substituted by Vite at compile time, so it is a build
argument rather than a runtime one — pointing the client at a different server
means rebuilding it.

Left unset — including set to the empty string, which is what a Dockerfile's
`ENV VAR=$ARG` bakes when no `--build-arg` is passed — the client derives the
endpoint from the page that served it: `wss://` from an `https:` page and `ws://`
from an `http:` one, at the page's own hostname on `:3000`. That fallback is the
whole configuration when client and server share a name, and it is why no image
carries a baked default any more: one used to, and it named `localhost`, which in
a browser is the *player's* machine.

**Over TLS the scheme is not optional.** A page served over `https:` may not open
a `ws:` socket — the browser blocks it as active mixed content, and blocks the
`http:` `/matchmake/` POST colyseus derives from the same URL too. So a
two-origin deployment sets `VITE_SERVER_URL` to a `wss://` URL and terminates TLS
in front of the game server; `CORS_ORIGIN` then names the client's own origin.
The symptom of getting this wrong is not an error: `listMatches` turns an
unreachable server into an empty room list, so the client simply shows no rooms.

### Containers

```bash
docker compose up --build     # → http://localhost:8080
```

Two images, both built from the repository root because each needs the workspace
lockfile:

- `packages/backend/Dockerfile` — esbuild bundles the server into a single
  self-contained file, so the runtime stage is Node 22 plus that one file and no
  `node_modules` at all. It sets `NODE_ENV=production`, which means the image
  will not start without `CORS_ORIGIN`; `docker-compose.yml` supplies it.
- `packages/frontend/Dockerfile` — Vite build, served by nginx, with
  `VITE_SERVER_URL` as an optional build argument. It also copies
  `docs/concept-art/models/` into the build stage, because that directory is the
  only home of the approved runtime GLBs and the client reaches them across the
  tree; `.dockerignore` excludes `docs` and re-includes exactly that path. The
  build fails if the bundle ends up carrying fewer models than
  `tools/hull-maps/models.mjs` and `ENVIRONMENT_PROPS` between them declare, so a
  context that loses the art is a red build rather than a bare seabed.

This is the deployed shape rather than the development loop: the client is a
static build, so a source edit needs a rebuild. Use `npm run dev` for iterating;
compose is for checking that what deploys actually comes up.

### A page with no server

```bash
npm run build:solo            # → packages/frontend/dist-solo
npm -w packages/frontend exec -- vite preview --mode solo   # to try it here
```

`dist-solo` is a folder of static files that plays the tutorial, the campaign and a
solo skirmish with no game server anywhere (#2515). Put it on any static host, at any
path: every address in it is relative. None of the variables above changes it, and it
sends nothing to anyone. The match runs in the player's own browser, in
`MatchRoom` as the server runs it, so a reload ends it where a server would hold the
seat. Multiplayer is closed there, and says why. How it works, and what it may and may
not do, is [docs/tech-stack.md](docs/tech-stack.md), "Solo play with no server".

Nothing here publishes it yet.

### The playtest host

One VPS serves the public playtest build (#1575): the same two images, behind
Caddy, under one host name. `deploy/compose.playtest.yml` is the override that
makes compose's local shape a public one:

```bash
ECHOES_BUILD=$(git rev-parse --short HEAD) \
  docker compose -f docker-compose.yml -f deploy/compose.playtest.yml up -d
```

- **One name, two ports.** The client is built with `VITE_SERVER_URL` empty, so
  it dials `wss://<host>:3000`. Caddy (`deploy/Caddyfile`) issues a Let's Encrypt
  certificate for the name and terminates TLS on 443 for the page and on 3000 for
  the game server. Neither app container publishes a port of its own.
- **`CORS_ORIGIN` is `https://<host>`**, from `ECHOES_DOMAIN` in the deploy
  user's `~/echoes.env`, which `deploy/echoes-deploy.sh up` writes and passes
  with `--env-file`. Compose refuses to start without it.
- **`ECHOES_BUILD` is required too**, so no hosted report reads `dev` (#1576).
  The deploy job sets it to the short commit sha and writes it beside
  `ECHOES_DOMAIN`.
- **Every log is capped** at five files of 10 MB a service, whatever the
  daemon's own default, because the report route writes a stranger's text
  into the backend's (`docs/threat-model.md`, TM-004).
- **The host needs** Docker with Compose 2.24 or newer (for `!reset`), a DNS
  record pointing the name at it, and ports 80, 443 and 3000 open.
- **The deploy key runs one script.** `deploy/echoes-deploy.sh` is its forced
  command: it loads the two images and starts them, and runs nothing else. The
  three files it starts are root's, installed by a person, so a change to one on
  `main` fails the next deploy until it is installed again. The script's header
  says how to install both (TM-008).

`.github/workflows/deploy.yml` updates it after every green CI run on `main`. It
builds both images on the runner, loads them on the host over SSH, and starts
them, so the host never clones this repository or runs a build. Each run ships
`main`'s head, and only once CI has passed on it, so a CI run that finishes late
can neither roll the host back nor leave a merge undeployed.

Deploying is **off by default**, as publishing the roadmap is: a merge should not be
what puts a server on the internet. The workflow's header lists the switch
(`DEPLOY_PLAYTEST`), the host and SSH settings, and the key secret. Until they
are set it builds nothing and stays green. `.github/workflows/pages.yml`
publishes the roadmap site, not the game.

## Architecture Notes

### The match is a classic RTS loop with the Echo Layer underneath

`Match.step()` runs the systems in a fixed order every tick: harvest, combat,
movement, construction, production, acoustics, pressure, then a single reap.
Deaths from every source land in one list so the win condition sees them
together — destroying a player's Bastion eliminates them, and the last
commander with a Bastion standing wins.

What makes it this game rather than any RTS is that every step of the loop is
audible. Mining loudness follows the harvester's throttle, a construction site
broadcasts at SIG 70 for its whole build time, a refinery hums at 65 forever,
and a Foundry is loud exactly while its line runs. Economy is not a safe rear
area; it is the largest continuous noise source a player owns
([docs/economy.md](docs/economy.md)).

Costs and the structure tech split live in `packages/shared/src/structures.ts`
as `PRODUCIBLE`, shared because the server validates production against it and
the client's command panel renders from it.

### The Echo Layer is server-authoritative

Detection runs only on the server, per player, and **only resolved results are
sent to each client** (docs/glossary.md, "Acoustic Fog of War"). This is not a
performance decision — in a game whose core system is hidden information, a
client holding unresolved world state is a maphack no matter what it draws. The one
exception is [a page with no server](#a-page-with-no-server), whose only player has
nobody to cheat.

Two consequences show up in the code:

- The Colyseus room schema deliberately contains **no** entity data. Schema
  state is broadcast to everyone in the room, which makes it the wrong channel
  for anything secret. Units travel over per-client messages instead.
- Contact payloads **omit** fields below the tier that earns them. A Tier-2
  contact has no `kind`, `hp` or `faction` at all, rather than sending them with
  a "don't render this" flag.

### Two clocks

The simulation steps at a fixed 60 Hz so behaviour never varies with server
load. The Echo Layer resolves at 5 Hz against a 2 ms budget
(docs/tech-stack.md), because detection is the expensive pass and no player can
perceive 60 Hz changes in a sonar return. `Match.update()` converts wall-clock
time into fixed steps and caps catch-up to avoid a spiral of death.

### The propagation model is calibrated, not guessed

docs/systems-echo.md gives the detection *relationship*
(`SIG × PF ≥ Threshold(distance, HYD)`) and the tier multipliers, but never
defines `Threshold()`. The implementation derives its one free parameter from a
figure the docs *do* pin down: a ping reveals the pinger at Tier 4 to listeners
exactly 2,400 m away. A test asserts this holds, so retuning the attenuation
curve cannot silently break the spec'd ping radii.

## Known gaps and inconsistencies

Things a future change should address, recorded here so they are not mistaken
for finished work:

- **[#34](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/34) —
  Resolution tiers disagree across docs.** docs/systems-echo.md §4 defines tiers
  0–4; docs/glossary.md and `tools/echo-sim` describe 0–5 (adding a "Full Lock"
  tier). The code implements **0–4**, following the detailed system doc.
- **[#35](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/35) —
  Per-unit HYD is invented.** docs/units.md lists SIG, PR, cost and speed, and
  its own "Next steps" notes that HYD values are not yet authored. The values in
  `packages/shared/src/units.ts` are prototype guesses and are the least
  trustworthy numbers in the codebase.
- **[#36](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/36) —
  `tools/echo-sim` uses a different formula** from `@echoes/shared`. It predates
  the shared package and is now a second, diverging source of truth for
  detection — with no HYD input at all.
- **[#37](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/37) —
  PropagationFactor is sampled at the emitter**, not integrated along the path
  to the listener. A unit therefore gains no cover from a kelp bed it is merely
  hiding behind, and the trench's "carries far down the axis" behaviour has no
  axis. Path integration is the natural upgrade once the Echo pass has headroom
  against its budget.
- **Rendering is procedural placeholder art.** Hulls and structures are drawn
  as faction-shaped silhouettes in `packages/frontend/src/game/silhouettes.ts`,
  not loaded as sprites. That module is the seam:
  [docs/art-direction.md](docs/art-direction.md) targets detailed sprite art,
  and swapping it in is a per-shape replacement inside one file.
- **One resource of four.** Only Nodules are implemented. Thermal Draw, Biomass
  and Resonance Crystal — and the industrial hum that makes economies audible
  from range — are still unbuilt ([docs/economy.md](docs/economy.md) §8).
- **Factions are cosmetic so far.** All four share one roster and one economy;
  the doctrinal asymmetry described in [docs/factions.md](docs/factions.md) is
  not yet mechanical, beyond Pelagia's cheaper Silent Running.
- **No fauna, Echo Marks, upgrades, or abilities.** The Drift, acoustic residue
  on the terrain layer, and per-unit special abilities are unbuilt scope rather
  than defects. A supply/berth cap is deliberately deferred pending playtesting
  (recorded in [docs/README.md](docs/README.md)).

## Related

- [docs/systems-echo.md](docs/systems-echo.md) — the Echo Layer design
- [docs/systems-depth.md](docs/systems-depth.md) — depth and Pressure Rating
- [docs/economy.md](docs/economy.md) — the harvest loop and why income is loud
- [docs/art-direction.md](docs/art-direction.md) — HUD layout and the sprite target
- [docs/tech-stack.md](docs/tech-stack.md) — stack rationale
- [.github/copilot-instructions.md](.github/copilot-instructions.md) — conventions
