# Echoes of the Abyss — Tech Stack

For a browser-based RTS (PC-first), the stack needs to give high performance for real-time simulation, smooth rendering for units/particles/UI, easy deployment (no installs), and long-term maintainability.

## Recommended Stack

### Frontend

- TypeScript
- three.js (rendering — the conn view: the world, since [three-layer-ocean.md](three-layer-ocean.md) Phase 5)
- PixiJS (rendering — the HUD and chart marks, on a transparent canvas over the conn view)
- Web Audio (audio — the whole mix, raw; no wrapper library, see [audio-direction.md](audio-direction.md) §12)
- Optional: React for menus/lobby

### Backend

- Node.js
- Colyseus (multiplayer)
- bitecs (ECS — the simulation's entity store)
- Redis (real-time caching) — planned, not built
- PostgreSQL (persistent data) — planned, not built

Redis and PostgreSQL are the intended shape for accounts, saves and matchmaking
cache. Neither exists: there is no auth code and no persistence code, and the
match server keeps everything in memory for the life of a room. Both were
declared as backend dependencies and imported nowhere, which is worse than
absent — an installed driver reads as persistence that is already there — so
they were removed from `packages/backend/package.json`. They come back with the
code that uses them.

### Build Tools

- Vite
- ESBuild

### Deployment

- Vercel (frontend)
- Hetzner Cloud (game servers, low latency in Germany)

The repository carries the container half of that: `packages/backend/Dockerfile`
builds the server as its self-contained esbuild bundle,
`packages/frontend/Dockerfile` builds the client and serves it from nginx, and
the root `docker-compose.yml` brings both up together for a local end-to-end
check. The platform half is one VPS for the playtest build (#1575), not yet a
Vercel project: `deploy/compose.playtest.yml` puts both images behind a TLS
proxy under one host name, and `.github/workflows/deploy.yml` ships each green
`main` to it once the owner switches it on. See [SETUP.md](../SETUP.md) for the
commands and the environment variables, including `CORS_ORIGIN`, which the
server refuses to start without when `NODE_ENV=production`.

A page for one player needs none of that: see
[Solo play with no server](#solo-play-with-no-server).

## Audio assets: size budget and loading

The client ships no audio file. Every voice, bed and cue is synthesised in code
([audio-direction.md](audio-direction.md) §12), and the score is built the same way. This
section is the budget a file must fit when the first one comes, whether a sample bank or a
recorded line (audio-direction §13, "The cast"). The owner set it in #1601, before any file exists, so that
the first asset meets a limit rather than setting one.

For scale, the built client was about 20 MB uncompressed on 26 October 2026: 11 MB in 121
GLBs, 2.4 MB of JavaScript, and textures for the rest. Audio is the one part of that the
game is required to work without (audio-direction §11: playable muted), so it is the one part that never
makes a player wait.

| Tier | Cap | What it holds |
| --- | --- | --- |
| Before the first match | **0 MB** | Nothing. No audio file is on the path to a playable match |
| Per match, fetched behind it | **1 MB** | That mission's recorded lines and the banks its factions and biome use |
| The library on the host, per format | **15 MB** | Every recorded line and every bank |

**The rates.** Speech is mono Opus at 24 kbps. Opus speech is already clear at that rate, and it keeps the whole cast
under 10 MB.
Banks are mono Opus at 64 kbps, since fauna and impacts carry content above the voice band.
At those rates the 233 `say` beats, about 42 minutes at audio-direction §13's reading rate, come to 7.6 MB,
and a performance that runs to 55 minutes comes to 9.9 MB. That leaves 5 MB of the library
for banks, which at 64 kbps is about ten minutes of one-shots. A mission authors at most 15
lines, about 0.5 MB, so the per-match cap holds a mission's speech with half of it left for
its banks.

**The loading story.** A file is optional at every step:

- Nothing audio is fetched until the match has started. The fetch runs at low priority
  behind the match's own traffic and stops at the per-match cap.
- Until a line's file arrives, the synthesised voice reads it: the hail and the murmur bed,
  exactly as audio-direction §13 built them. A file that arrives after its line has begun waits for the next
  line. A line never changes voice partway through.
- A fetch that fails is silent. The synthesised voice stays, and nothing retries inside the
  match.
- Files carry content-hashed names, as Vite already gives every built asset, so the browser
  caches each one once and a changed file is a new name.

**The format.** Each client fetches one format, never both. It probes
`canPlayType('audio/webm; codecs="opus"')` once at start-up, takes Opus if the answer is not
empty, and takes the AAC fallback in MP4 otherwise. The fallback therefore doubles what the
host stores, not what a player downloads, and the 15 MB cap binds each format on its own.
Before the first file ships, check whether any browser the game supports still lacks Opus in
WebM. If none does, drop the fallback, changing audio-direction §12's "Format" row first.

Nothing enforces these caps yet, since there is nothing to measure. The pull request that
adds the first file adds the check that fails the build over a cap.

## Echo Layer Implementation Notes

Detection (see [systems-echo.md](systems-echo.md)) is **server-authoritative and per-player** — in a game about hidden information, a client-side maphack is the whole threat model, so acoustic resolution tiers must be computed server-side and only the resolved result sent to each client. The one exception is a match with one person in it ([Solo play with no server](#solo-play-with-no-server)).

- The Echo Layer runs on a **spatial hash**, evaluated at **5 Hz**
- Hard budget: **2 ms/tick** for the full detection pass, to stay inside the simulation's frame budget under Colyseus
- The mix is raw Web Audio end to end, with no playback wrapper in front of it: the mix requirements in [art-direction.md](art-direction.md) (Tier-1 contacts must be heard before they're seen) need per-voice filtering and sample-accurate scheduling on every bus, and a wrapper that could only own the simple buses was a second audio device for nothing

### What keeps the pass inside 2 ms

The cost of detection is the number of emitter–listener pairs that survive pruning, which
grows roughly quadratically with army size. Measured with `npm -w packages/backend run bench`:

| Entities | Median | p90 |
| --- | --- | --- |
| ~84 | 0.37 ms | 0.43 ms |
| ~164 | 1.30 ms | 2.30 ms |
| ~324 | 3.30 ms | 4.10 ms |

Layers, cheapest first:

1. **Spatial hash broadphase** bounds each emitter by the range at which the sharpest ears
   in the game could hear it through the loudest water on the map.
2. **Per-HYD lookup tables** turn "this listener's real audible range" into a table read.
3. **One squared-distance test** then rejects most pairs before any square root, `pow` or
   path walk — see below.
4. **Aborting path walks**: `Terrain.pathPropagation` gives up as soon as even all-trench
   water for the remaining samples could not reach the bar it was given.

The third layer is the one worth understanding, because it is not obvious. Only the *best*
resolution per side ever ships — a player learns the most any one of their listeners
resolved. So a pair that cannot beat the tier that side already holds for that emitter
contributes nothing, and must not cost a path integral to discard. Because the propagation
model is invertible, "must beat tier T" converts into a distance, and the whole test folds
into one comparison in squared-distance space. A side already holding a Track rejects every
remaining listener outright.

This is lossless, and `test/echo-parity.test.ts` holds it to that: it recomputes detection
the slow all-pairs way, straight from the shared propagation math, and asserts the optimised
pass resolves exactly the same tier for every emitter and every side.

Two things measured and rejected along the way, recorded so nobody re-runs the experiment:
sorting candidates nearest-first made the pass **slower** (a comparator sort costs more than
the walks its ordering avoids), and so did approximating that ordering with a two-sweep split
at a distance cut.

### Around the pass: the snapshot

The pass is not the whole Echo tick. Around it `Match.resolveEcho` assembles one snapshot
per player — own units, structures, ordnance, the public hazard and Drift Health layers —
and that assembly used to walk every entity id from 0 to `maxEid`, three times per slot,
with two more full walks per 60 Hz tick in `driftTick`. `maxEid` only rises, so the walk
grew for the whole match, through every torpedo ever fired (#430). Those walks are bitecs
queries now, and the two public layers are built once per pass and shared across every
snapshot by reference.

The bench reports both numbers — the pass alone, and the **Echo tick** as the server pays
it: the 60 Hz step carrying the pass, the pass, and the snapshot assembly. Measured back to
back on one CI-class container (slower than the machine the table above was taken on, and
noisier: treat the p90 as weather):

| Entities | Pass, before | Pass, after | Echo tick, before | Echo tick, after |
| --- | --- | --- | --- | --- |
| ~84 | 0.88 ms | 1.12 ms | 1.29 ms | 1.54 ms |
| ~164 | 2.06 ms | 2.08 ms | 3.12 ms | 2.74 ms |
| ~324 | 5.17 ms | 5.41 ms | 6.63 ms | 5.80 ms |

The pass itself was not touched and reads as noise either way; the assembly around it —
the tick minus the pass — went from 1.05 ms to 0.66 ms at ~164 entities and from 1.46 ms to
0.39 ms at ~324, and no longer scales with how many entities the match has *ever* had. The
2 ms budget is still crossed by the pass alone at ~160 entities on this hardware; the
population cap that has to be resolved against it is #437.

The rung's roster (#461) does not move the entity count: the Slipway grants the Foundry's
eight berths to the same ceiling of 40 per navy ([economy.md](economy.md) §10), so a
four-commander match is still at most 160 hulls. What it adds is on the 60 Hz path, not the
Echo pass — the Precentor, a singing Cantus and a seeded Sower are aura sources the way the
Cantor and the Spire are, and `aurasSystem` tests every allied hull against each of them, one
distance per hull per source. That is the same shape as the structure auras and a few
sources at most, so the per-tick cost stays linear in hulls; a Tender's weld is one nearest
search per Tender per tick, on the same terms.

### The wire contract: schema, and messages

Colyseus gives two channels and the split is deliberate. **Schema state** — the lobby
roster, the phase, the tick — syncs automatically to everyone, because it is the same for
everyone. **Messages** carry everything that is resolved *per observer*: the Echo snapshot,
the seat assignment, the mission view. That is not an optimisation, it is the fidelity
model — a fact that differs by who is asking cannot live in shared state without leaking.

Both directions of the message channel are declared once, in
`packages/shared/src/wire.ts`: 32 names a client may send — 27 in a match and five only in
the lobby — 11 the room may send, and the payload of each. Neither package writes a message
name as a string literal, and each side reaches the wire through a thin generic wrapper that
takes the name and infers the payload from the same map. The result is that a message
renamed or reshaped anywhere is a compile error in both packages at once.

Before that, the names were string literals written twice, once per package, and the
payloads were object literals on the server against hand-written interfaces on the client.
The failure mode was silent and is worth remembering, because it is the reason the
indirection is worth its weight: rename a message on one side and the socket still carries
it, the other side has no handler registered, and it is dropped — no type error, no runtime
error, no log line. The player presses a key and the water stays quiet.

The one thing types still cannot catch is a handler never registered at all. That is held
by a test instead (`packages/frontend/test/gameClient.test.ts`), which checks the client
registers a handler for every name in `SERVER_MSG` and sends nothing outside `CLIENT_MSG`.

**The contract is name, payload and shape.** The first two are the compile-time half above,
and they describe what a *well-behaved* client sends; the socket carries whatever it is
handed, so a type is no defence against a payload that arrives with `NaN` where a depth
should be. Until #628 the defence was a line written by hand inside each of the room's
handlers — 39 of them across 32 handlers — and nothing checked the line had been written.
They were not uniform, and #609's two holes were exactly the two whose author stopped at
`Number.isFinite` where the others went further.

So each message declares its fields beside its payload, in the same file, as `CLIENT_SHAPE`:
what each field must be, whether the client may omit it, and — for a field carrying an array
of ids — how many entries it may carry. `MatchRoom.onClientMessage` reads the declaration
and refuses there, so no handler validates on its own and the question "is this field
checked?" is answered by reading the table rather than by reading the handler. The
declaration is typed against the payload it describes, which is what stops the table from
becoming a rubber stamp: a field name that is not on the payload, an optional field left out,
and a message with no entry at all are each a build error, and each names the offender.

Two numbers are bounds rather than shape, and they live in
`packages/shared/src/constants.ts` as `WIRE`. Every array field is capped at `MAX_IDS`, and
a message that exceeds it is refused whole rather than truncated — before this, the cost of
one message was whatever the sender chose to make it, since every `unitIds` handler loops
its array synchronously on the thread that runs the 60 Hz step. And each client may send
`MAX_MESSAGES_PER_WINDOW` messages per `BUDGET_WINDOW_MS`, which is the first time that
frequency has been bounded at all. The budget is charged *before* the shape is read: one
that counted only well-formed messages would bound nothing, because the cheapest flood to
write is the malformed one.

All of it runs where the message arrives, not on the step path, so none of it is on the
60 Hz counted-work budget.

## Navigation

Until #431 nothing in the simulation could path around an obstacle: `movementSystem`
steered straight at its order and `Terrain.resolveStep` slid the hull along whatever it
hit, one axis at a time. That is collision response, and it fails in exactly one shape — a
concave one. A hull aimed past a U-shaped ridge slid into the pocket and stayed there for
the rest of the match, and the only thing that ever got a fleet out of a bay was
`depthSystem` lifting it over the ground.

Routing is A* over the terrain's own cells (`sim/pathfinding.ts`), at the depth the hull is
at, with `Terrain.admitsCell` as the one passability question — the same question
`resolveStep` asks of each step, so a route and the steps that follow it never disagree.
Three properties are load-bearing:

- **Integer costs.** Ten a side, fourteen a diagonal, an octile heuristic in the same units,
  and a total tie-break (lower f, then lower h, then lower cell index). No float sum whose
  order could differ between two runs; a replay reproduces every route bit for bit, and
  `test/pathfinding.test.ts` holds two seeds to the same state hash for thirty seconds of
  routing.
- **No corner cutting.** A diagonal step is allowed only when both cells it brushes admit the
  hull. A route that cut a corner would hand movement a leg through rock.
- **A partial answer is still an answer.** When the goal cell is sealed off — the player
  clicked a plateau, or the ground closed behind the hull — the route ends at the reachable
  cell nearest the goal and the final leg is steered straight, slide included, which is what
  every leg used to be. The hull ends up pressed against the ground nearest its order, as it
  did before; now it gets there. A hull that rises there ends at the nearest cell it can
  climb from ([#2394](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2394)).

What keeps it off the 60 Hz budget is that most hulls never search. A hull with a clear
segment to its order (`Terrain.segmentAdmits`, sampled at a quarter-cell) holds a "straight"
plan with no waypoints and re-checks it on the Echo beat. Only a hull whose segment crosses
refusing ground searches, and a search is bounded by the grid: a thousand cells on an 8 km
map. A route is re-read when the order moves by more than `MOVEMENT.ROUTE_RETARGET_M` (a
pursued hull creeping two metres a tick keeps its route and bends only the final leg), when
the terrain revision changes, when the hull's depth has moved more than
`MOVEMENT.ROUTE_DEPTH_TOLERANCE_M`, and on the revalidation cadence — except that a plan
whose goal was unreachable is off that cadence, because re-searching a sealed goal five
times a second is the one way routing could become a per-tick cost. It waits for the ground,
the depth or an order to rise, or for a second in which the hull was held off its next turn
or stood at a roof. Routes are string-pulled at planning time, so a hull follows a course
rather than a staircase. Every array the search uses is sized once per world and reused.

Routes are derived state — from position, order and ground, all of which the state hash
covers — and are not hashed themselves. They are dropped with the entity, exactly as the
order queue is and for the same reason: a recycled id must not inherit a dead hull's last
waypoint.

## Rationale & Alternatives Considered

### Core Engine

- **PixiJS** (chosen) — fastest for UI-heavy RTS, great WebGL/2D rendering for isometric maps, fog of war, particle effects
- **Phaser** — easiest to start, great tooling, viable alternative
- **Unity WebGL** — full 3D engine, strong editor, but heavy on memory and slower on older machines; good if pursuing Command & Conquer 3-style 3D visuals
- **Godot Web Export** — lightweight, open source, great 2D engine, improving web export; good for a stylized 2D RTS

### Game Logic & Simulation

- **Language:** TypeScript, for type safety and fewer bugs in complex RTS logic
- **Architecture:** Entity Component System (ECS) for units/buildings/projectiles, fixed-step game loop (e.g. 60 ticks/sec), deterministic simulation for multiplayer
- **ECS libraries considered:** bitecs (fastest JS ECS, chosen), ecsy (Mozilla, very clean API)

### Networking

- **Colyseus** (chosen) — real-time multiplayer framework with built-in state sync, works well with TypeScript, ideal for RTS
- **Custom WebSocket server** (Node.js + ws) — full control, more work
- **WebRTC** — peer-to-peer, harder to make deterministic, not ideal for RTS unless already experienced with it

### Backend & Infrastructure

- **Server runtime:** Node.js (TypeScript)
- **Database:** PostgreSQL for player accounts/saves, Redis for matchmaking and real-time state caching — planned; neither is wired up, see "Backend" above
- **Hosting:** Vercel/Netlify for frontend; AWS/Hetzner for game servers. Container images and a compose file exist ([SETUP.md](../SETUP.md)); no platform project is configured

### Art & Asset Pipeline

- **Rendering style:** 2D isometric (like C&C, Warcraft II), 2.5D with WebGL shaders, or full 3D if using Unity/Godot. Decided since: a WC3-lineage perspective renderer (three.js, pitch locked at 55°, yaw locked) over the approved GLB roster and a sculpted seabed, with the Pixi HUD and every chart mark composited above it through the same camera — the August 2026 revision, landed phase by phase per [three-layer-ocean.md](three-layer-ocean.md). Range rings stay honest by conforming to the terrain instead of flattening the camera; the projection spec lives in [art-direction.md](art-direction.md) ("Camera & Projection")
- **Tools:** Blender (submarine models, terrain), TexturePacker (spritesheets), Spine or DragonBones (unit animations)

This stack gives high performance, easy development, and long-term stability.

---

## Determinism and Replay

The simulation is deterministic by construction — fixed 60 Hz steps, no wall-clock inside
the step path, hand-authored maps rather than a seeded generator — and that property is
now *tested* rather than assumed.

| Piece | Where | What it does |
| --- | --- | --- |
| Seeded RNG | `packages/backend/src/sim/rng.ts` | The simulation's only randomness. `world.rng`, seeded per match; `fork(name)` gives a subsystem its own stream, so adding a die roll to fauna cannot shift every later hazard roll |
| Lint gate | `.eslintrc.cjs` | `Math.random()` and `Date` are errors anywhere under `sim/`. `rng.ts` is the single exemption, because picking a seed is the one place entropy legitimately enters |
| State hash | `sim/stateHash.ts` | FNV-1a over the tick, every RNG stream, each entity's position, health, acoustics, standing and queued orders and fauna behaviour, the ground a mission wrote, acoustic residue, all three banked accounts, every hazard's phase and timers, the Drift Health grid, production queues, rally points and the Standing Wave ledger. Which fields of `SimWorld` it covers is a type, not a habit — see below |
| Replay | `sim/replay.ts` | Map, seed, roster, and every command attempt with the tick it landed on, plus periodic checkpoints |

Two details are load-bearing and easy to get wrong, both for the same underlying reason:
**bitecs allocates entity ids from a counter global to the process, not to the world.** Two
matches constructed in one process hold identical values under different ids.

- The **state hash** mixes each entity's ordinal position within its own world rather than
  its raw id. Hashing raw ids reports a perfectly reproducible match as divergent, purely
  because of how many matches ran before it.
- **Replays** name entities by *match-local id* — a per-world counter assigned at spawn —
  not by entity id. A replay full of raw ids addresses entities that do not exist in the
  world it is replayed into, and silently no-ops its own commands.

Commands are recorded as attempts, including refused ones, so replay re-exercises the
validation path: a regression that starts accepting something it used to reject surfaces as
a divergence rather than as a subtly different match nobody notices.

Checkpoints are what make a divergence *findable*. `playReplay` reports the first tick whose
hash disagreed, so the answer is "it broke at tick 300", not "the twenty-minute match ended
differently".

A fingerprint is evidence exactly as far as it can *fail*, which is a different property
from the one the tests above assert. Two runs that agree prove nothing about a hash that
covers nothing, and for a while the hash covered rather less than this section claimed:
Biomass, every hazard timer, the whole Drift Health grid and all of fauna behaviour were
outside it, and the economy block could be replaced with a no-op without turning the suite
red. So the standing rule for `stateHash.ts` is that **no-oping any single block of
`hashWorld` must fail at least one test in `determinism.test.ts`** — checked by trying it,
block by block, rather than by reading the function. Adding state to `SimWorld` means adding
a mix here and the residue test that makes the mix load-bearing.

That rule kept the hash honest about what it *already* covered and did nothing about what it
did not, which is the half that kept failing: four subsystems in a row parked durable state
on `SimWorld` and nobody remembered there was a second place to add a line. So the
enumeration is now a type. **Every field of `SimWorld` is named on one of three unions at
the foot of `stateHash.ts`** — `HashedWorldState`, mixed by name; `CoveredWorldState`, state
the hash reaches through something it already mixes, each entry naming its carrier; and
`DerivedWorldState`, map data, caches and per-pass scratch, grouped by which of the three it
is. A field on none of them fails `npm run type-check` naming itself, and so does a listed
name that is no longer a field, and so does a field listed twice.

Deciding that for the fields already there is what the gate is worth: it found four more
outside the fingerprint — the order queues, and the Standing Wave ledger's corridors and its
two sets of nodes. The corridors are the reason to care about the class rather than the
instances. A corridor is the only thing in the simulation that edits *propagation itself*,
and the Echo Layer is resolved per observer and never hashed, so two runs that disagreed
there agreed about every hull, economy and bed while showing their players different water.

What the gate does not buy is worth stating too, because it decides how much to trust it: it
forces a decision, not a correct one. An author can put durable state on `DerivedWorldState`
and the build goes green with the same hole. What it removes is the failure that actually
happened four times — silence. A wrong entry is a line somebody wrote and a reviewer can
read; a missing entry was nothing at all.

The same rule applies to the replay stream from the other end. Every mutating entry point on
`Match` has a `ReplayCommand` variant, and the three ways to break that are now three build
errors: `REPLAY_COMMAND_TYPES` is tied to the union by the `Exact<>` idiom that polices the
wire, `applyCommand`'s switch ends in a `never`, and a test asserts that every declared type
is actually recorded somewhere in `match.ts`. `resign` is what cut the rule — the room
resigns a slot on every consented walk-out and every out-of-grace disconnect, and it
recorded nothing, so most real matches would have replayed as a determinism failure whose
real fault was the checker's own blind spot.

A replay also records **which map it was played on** and **whether the Drift was
populated**, since both are part of the setup rather than of the play. Format version 3
carries `mapId` and `fauna`; older replays are rejected rather than upgraded, because the
information is simply not in them — a v1 replay was recorded on whatever `Terrain.demo()` was
at the time, and replaying it on any other ground diverges at the first checkpoint. Rejecting
it says "this replay is too old"; replaying it on a default map would report a divergence
about determinism when the real fault was the replay's age.

A footnote worth keeping, because it cost an hour: the `fauna` flag was added to the format
and then *not read back* on playback, so every replay of a fauna-free match was replayed with
thirty animals in it and diverged at tick 0. The recording said one thing and the playback
did another, and the divergence report blamed determinism. When a replay diverges at tick 0,
suspect the setup before the simulation.

The format has moved on since, and version **11** adds one field for the same reason version 3
added two: the **mission id**, null for a skirmish. A mission's forces, its beats and its
objectives are authored data rather than commands, so none of them appears in the command log
— without the id, a replayed mission is a one-seat map with nothing in the water. With it,
playback resolves the mission, reconstructs its authored forces and re-derives every beat from
`world.tick`, which is why the mission runtime is ticked from inside the fixed step rather than
from the room: a subsystem the room drives fires zero times on playback. A v10 replay is
rejected rather than upgraded, on exactly the grounds a v1 replay is.

The match lifecycle pays the matching cost: a mission room is matched on **mission id as well
as map id**, so a mission player is never routed into a skirmish forming on the same ground.
"No mission" is the empty string and never `undefined`, because two encodings of it would quietly
split the skirmish pool in half.

Version **12** changes no field and one rule: **the state hash now includes the ground.**
Terrain became writable mid-match — a mission beat can collapse a span
([mission-sorrowgate.md](mission-sorrowgate.md) §9) — and until this a replay that reproduced
every hull perfectly while the arch fell on a different tick agreed at every checkpoint. Only
the *mid-match* writes are mixed, not the whole grid: the map is chosen by id and built
identically on both sides of a replay, so hashing three hundred constructed cells every
checkpoint would cost the walk and prove nothing. A v11 file replayed under these rules would
report a divergence at its first checkpoint that is really its own age.

### Ground that changes

The map is a grid of cells carrying a floor and a ceiling, and it was written once at
construction and read ever after. Making it writable took three things beyond the write
itself, and each is a place this could have gone quietly wrong:

- **A cursor, not a snapshot.** The terrain keeps its own change log and the client's cursor
  into it is a revision number. A joining client is served the grid the match opened on and
  every write since, which it replays before it draws, so a reconnection at 15:00 lands on a
  map with the arch already down, and the delta after that adds nothing it has not seen. Not
  the live grid: the client hashes its relief's noise seed from the ground it is sent, and a
  fallen arch hashed in would re-relieve the whole map under the overlay (#1496).
- **Cells on the wire, not rectangles.** A rect delta would make both sides redo the
  metres-to-cells arithmetic and agree about every `Math.floor`. Cells are what actually
  changed and there is nothing left to disagree about. Cells that are written back to the
  value they already held are not recorded at all, which is what lets a span be painted across
  a passage and the passage cut straight back through it without the client being told to seal
  a route and then unseal it.
- **The snapshot travels as a difference (#433).** Every Echo snapshot used to cross the wire
  whole, five times a second per player. It is now a keyframe on a client's first tick, on a
  reconnection and every fiftieth tick, and otherwise a patch onto the snapshot before it:
  id-keyed collections send only the entries that changed and only the fields that changed,
  plus the ids that left and the order when an entry came or went; scalars are sent when they
  differ; the Drift grid as the regions that moved. A WebSocket delivers in order, so the
  previous message *is* the client's state and no acknowledgement exists. A patch that cannot
  be applied — a sequence gap, which can only be a bug — is dropped and the next keyframe
  restores the picture; nothing is guessed, and the reconstructed snapshot is asserted equal
  to the server's over a live match (`test/echoDelta.test.ts`), which measured **30% of the
  bytes** with two forces engaged and the Drift in the water. The delta of a snapshot carries
  exactly what the snapshot did: it decides nothing about what a client may know.
- **Ground stops a step, not a hull.** Every branch of the passability check tests the
  *destination*, so a hull that ground closed over had no admitting neighbour to step to and
  was entombed for the rest of the match. A hull already inside ground is not held by it. It
  still cannot be walked into from outside — nor, since #431, shoved into: hull separation
  lands its corrections through the same step check as movement, because a route parks a
  refused hull at the corner nearest its order, and a crowd pushing it across that corner
  used to put it inside ground the inside-ground clause then let it drive on through. And a
  step is tested where it will be stored
  ([#2389](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2389)): a position is
  an f32, and one admitted a hair short of a cell's edge was rounded onto it, which is the
  next cell's rock. A hull pressed along a cliff by its own fleet slipped in so, and sailed
  through until the ground had lifted it out. Nor is one set down in it
  ([#2390](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2390)): a hull off a
  transport and a craft off a deck take the nearest place round it with water all the way. A
  hull out of a yard
  ([#2396](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2396)) whose own spot
  is shut comes out on the yard's far side: beside the wall it stood in a pocket it could
  not always sail out of.

---

## Match lifecycle

A match has three phases, and the room is in exactly one of them:
**Lobby → Playing → Ended**, with a rematch running Ended → Playing again on the same
ground. `MatchPhase` lives in `@echoes/shared`; the room's phase is broadcast in the
Colyseus schema, because who is in the room and what the room is doing are public facts
about it.

The simulation steps **only in Playing**. Before that change the room began simulating the
moment it was created, which handed the first player to load a head start measured in
however long their opponent took to open a browser tab.

### Finding a match

Three ways into a room, and each exists because the other two cannot do its job:

| Route | What it does | For |
| --- | --- | --- |
| **Quick match** | `joinOrCreate`, filtered by water and mission | Picking a map is picking a queue. Honest, and the fastest way into a game with strangers |
| **The browser** | Lists open rooms; joining one is `joinById` | Seeing what is actually open, rather than hoping the queue you chose has somebody in it |
| **A code** | `joinById` on a room id typed in or pasted | Playing with a specific person, which no amount of matchmaking can arrange |

**A listing names the water and the seat count, and nothing else.** Not who is in the room,
not which navies they took, not their commander names. The ready room negotiates factions
*among the people in it*; a public listing that named them would let a fourth player
counter-pick a match before joining it, and one that named commanders would let anyone
choose who to avoid or who to hunt. This is a game about hidden information, and a lobby
list is the easiest place to give it away by accident.

**Private rooms are unlisted and unmatchable**, reachable only by their room id. Colyseus's
`setPrivate` is exactly this: the matchmaker's availability query filters on
`private: false`, so a private room is invisible to both the `/rooms/match` listing and
`joinOrCreate`, while `joinById` still finds it. That is what a room code is.

Two room kinds are private by construction rather than by choice:

- **A solo game.** It was not, until this existed: solo used the same `joinOrCreate` the
  multiplayer entry did, so a player who chose Solo could be dropped into a stranger's
  lobby on the same map, and a stranger could be dropped into theirs. A solo game that
  someone else can join is not a solo game.
- **A mission.** It seats one slot and authors its own opposition
  ([campaign.md](campaign.md)); it is nobody else's to join, and it was already excluded
  from matchmaking by the `missionId` filter. Private makes that structural rather than
  incidental.

The same query filters on `locked: false`, and a room locks the moment its match starts.
So "nobody joins a match in progress" and "there are no spectators" hold here for free: a
started room drops out of every listing, and `joinById` against it fails with the room id
reported as invalid rather than dropping an arrival into a game already under way.

### The lobby

| Rule | Where | Why |
| --- | --- | --- |
| Faction choice, uniqueness enforced server-side | `rooms/lobby.ts` | Four asymmetric navies is the game's entire asymmetry axis. Assigning one by arrival order made the most consequential decision in a match a coin flip |
| A pick is *refused*, never corrected | `canChooseFaction` | Silently handing a client a different navy is how a commander ends up leading a fleet they did not choose and cannot explain |
| Lowest free slot, not a counter | `allocateSlot` | A `nextSlot++` counter is why reconnection could not work: a returning player was handed a fresh empty slot while their fleet sat in the water under the old one |
| Changing your pick clears your ready | `MatchRoom` | Otherwise "everyone is ready" can be true of a roster nobody has looked at since it last changed |
| Disconnected players are not waited on | `everyoneIsReady` | One closed tab should not hold three other people hostage |

`LIFECYCLE.MIN_PLAYERS` is **1**, deliberately, and it stays 1 now that there is an AI
opponent. A mission seats exactly one player, so a minimum of 2 would refuse the whole
campaign. A commander alone in a skirmish's ready room may ready too, and the room says they
will go in alone rather than refusing ([ui-ux.md](ui-ux.md) §14, "The ready room").

The lobby rules are pure functions over a roster rather than methods on the room, because a
Colyseus room is a network object — transports, timers, a matchmaker listing — and none of
that is what "which slot does this player get" is about. Pulled out, each rule is four
lines with a truth table, and the truth table is what `test/lifecycle.test.ts` checks.

### Reconnection, and what your fleet does while you are gone

A dropped client keeps its seat for `LIFECYCLE.RECONNECT_GRACE_S` (90 s) through Colyseus
`allowReconnection()`. The slot, the faction and every entity survive. The client persists
its reconnection token in `sessionStorage`, so a **page reload** resumes the match too —
per-tab and dying with the tab is exactly the right lifetime for a bearer credential to one
seat in one match. That is a match under way. In the ready room and at a result there is no fleet
to hold a seat for, so a client that drops there has left, and its slot is free at once
(`MatchRoom.onDrop`).

The server issues a new token with every reconnection and honours no older one, so the client
persists the new one each time it reconnects (#2537).

**A link can stall without dropping, and the client notices by itself** (#2242). A socket
reports a close and never a silence, so a frozen server, or a network that went away without
a word, used to leave a live-looking match standing still: no overlay, own hulls where they
were, and the mix holding its last level. A live match sends every seat a snapshot five times
a second and has no pause, so the snapshots are the heartbeat. After
`LIFECYCLE.STALL_NOTICE_S` (4 s) without one the client says the signal is lost, as it does
for a drop, and the next snapshot clears it on the same socket. After
`LIFECYCLE.STALL_DROP_S` (10 s) it closes that socket and reconnects to its seat. The ready
room and the result send no snapshots and are not counted.

**It tries for as long as the room may hold the seat** (#2538). Left alone the SDK gives up
sooner: after fifteen tries, which is 56 s where each fails at once, and at the first drop of a
room joined less than five seconds before. So `GameClient` ends the tries by the clock, at the
grace and `LIFECYCLE.STALL_DROP_S` more. The room counts its 90 s from when it notices the drop
itself, which can be nine seconds after a browser that has gone offline does. The first try to
reach a room that has let the seat go is refused, and that ends them sooner.

In the ready room and at a result the room holds no seat, so the SDK's own limits stand there. A
player who had readied is tried for like one in a match: the last to ready may have begun the
match, or the rematch, in the seconds before the room noticed the drop, and the room holds a seat
in that. One case is left. A Ready that reached the room, and whose answer never reached the
client, still gets the SDK's limits.

A page reloaded while the signal is gone keeps its token too. Only an answer can say the seat is
lost, and until one does Retry asks for it again.

**A signal that returns in the last ten seconds of the grace can find the seat gone.** The SDK
waits up to five seconds after a try has failed, and Chromium can hold the next one back for
five more, once about fifteen have failed in a match a few minutes old. A signal that returns
while the browser waits on a try the network swallowed can find it gone too: Chromium on Linux
waits 134 s (#2652). No other browser has been measured.

**The fleet keeps making noise.** It is not frozen, hidden, or lifted out of the world:
hulls hold station and keep emitting, and an opponent listening in the right place hears an
unpiloted fleet exactly as it hears a piloted one. Anything gentler would make pulling your
network cable the cheapest stealth in the game — in a game whose whole subject is being
heard. `PlayerState.connected` is broadcast, so the flag itself costs the dropped player
something: an opponent who can read the roster knows whose hulls are now unattended.

Running out of grace is a **resignation**, and so is walking out of a live match. So is the
esc menu's Resign ([ui-ux.md](ui-ux.md) §9.5), the one a client asks for by name: a
`resign` message, after which the room keeps the seat so the result reaches it. All three
call `Match.resign(slot)`, which eliminates the slot and scuttles its force down the same path a
lost Bastion takes. The tempting alternative — quietly drop the player from the roster —
leaves the survivor in a game they have already won, forever, because the victory check
needs two rosters to declare a winner.

**Walking out on a dead line is heard when the room comes back** (#2531). Until the client
notices a line that died without a word, the esc menu still offers the way out, and a leave
sent then is lost. The server knows only of a drop, so it holds the seat and its fleet for the
grace. The SDK keeps no note of a leave: once the browser finds the old socket dead, it retries
for a player who has gone as for any other. So the client leaves again each time the room comes
back, and that is the resignation.

The retries are not stopped on the way out, or the opponent would always wait out the grace
against an unpiloted fleet. Sometimes they still do: a signal that stays away for the grace
carries no leave, and a socket that is never found dead starts no retry.

A commander can also leave a match without anyone resigning and without their Bastion
falling. `Match` reads the **scuttling** rule once per simulated second, inside the fixed
step so a replay reproduces it: a commander with no harvester alive, nothing on a production
line, nothing rising, nothing they could afford and nothing landing in any stockpile, held
for `CONCESSION.WINDOW_S`, is eliminated down the same path
([game-identity.md](game-identity.md) "Match Structure" states the rule and why each clause
is there). It is not a message a client can send: the position is read off the simulation,
which is the only place that knows it, and the same reading applies to a human commander and
an AI one.

A **mission does not go through that check at all.** It seats one slot and concludes on its
own authored terms ([mission-sorrowgate.md](mission-sorrowgate.md) §8), so `resolveVictory`
is not widened, guarded or special-cased for it: the two-roster rule stays exactly as written
and simply stops being the only thing that can end a match.

### The result, and the rematch

A resolved match sets `winnerSlot`, clears every person's ready flag and shows a result
screen. That screen reports **one fact: who won.** No kill tally, no resource graph, no map
of where the other commander actually was. A post-match report that reveals the match is a
delayed maphack — the next game on the same ground would be played with knowledge the last
one refused to give. The player's own contact log stays on screen behind it, which is the
honest version of a post-match report: what you knew, not what was true.
Where the last Bastions fall on the same step, no commander is left standing. The match ends
then as well, with `winnerSlot` at -1, and tells each of them that nobody won.
A winner may leave the room while the others still read the result, or just before it is
told. Their seat empties, and the client keeps the name and navy it last saw in each seat, so
the screen still names them (#2442). A page reloaded during the match that comes back after
they have gone never saw them, and says only that the winner has left.
[competitive.md](competitive.md) §6 designs what the screen may add, all of it the
commander's own. Its §7 makes the one exception: a broadcast every commander consented
to, which each can watch afterwards.

A **mission concludes rather than resolving a winner.** `winnerSlot` stays -1 and the screen
reports the outcome the mission's own objectives reached, in the register of whoever set them
— at Sorrowgate, the court's reading of how many people came out
([mission-sorrowgate.md](mission-sorrowgate.md) §8). The delayed-maphack rule is the same rule
and survives intact: the result screen shows the objectives as the player was told them, and
not where the colossus actually went. A mission is replayable, so the second run would be the
one that benefited.

Ready doubles as the rematch vote, because it is the same question both times — *is this
commander waiting on anyone else?* An AI is waiting on nobody, so its seat stays ready and
the people in the room decide. A rematch builds a **new** `Match` on the same map rather
than resetting the old one in place: a `Match` owns an ECS world, and unwinding one in place
is how stale entities survive into game two. The client mirrors that with
`EchoRenderer.resetForNewMatch()`, since every entity id it is holding — selections, control
groups, tracked contacts — now refers to something that no longer exists or, worse, to a
different thing handed the same id. The camera starts over too: a rematch travels
nowhere, so the first sight of the new force opens on it at the home dolly, as any entry with
no travel does ([world-map.md](world-map.md) §7.6, #2444).

A room with no rematch closes itself after `LIFECYCLE.POST_MATCH_S` rather than lingering
until the process restarts. A running room is **locked**, so `joinOrCreate` routes a late
arrival into a fresh lobby instead of dropping them into a game already in progress.

### A room that fails, and how far the failure reaches

`MatchRoom` defines `onUncaughtException`, and that definition *is* the mechanism. Colyseus
wraps every client-message handler, the simulation interval and both post-match clock timers
if and only if a room defines the hook, and wires none of it if the room does not. Without it
a throw escapes to the `process.on('uncaughtException')` that Colyseus installs for its own
graceful shutdown, which disposes every room on the box and exits — so one throw in one match
ended every concurrent match with it. A room is already the boundary this architecture claims:
one network edge around one simulation. The blast radius now matches the claim.

The cases are asymmetric on purpose.

A **message handler that throws loses that message and nothing else.** Every other
server-side refusal in the room is a silent return after a failed guard, and a throw is the
same answer reached less tidily. Dropping is also the reversible choice: a per-client throw
counter can be layered on later, where ejecting the sender kicks a real player over a bug in
their own client.

A **simulation step that throws ends that room.** A step that threw part-way through a
mutation leaves a half-advanced world and a state hash that certifies nothing
([Determinism and Replay](#determinism-and-replay)), so limping on produces a match whose
divergence surfaces minutes later as something else entirely. The room stops stepping
immediately rather than when the asynchronous disconnect settles, and it ends **without
announcing anything**: an announcement would be a twelfth server message and a new way a
match can end, which is a decision about this section rather than a patch to the room. A
closed socket is what a client already handles for a server that went away. On a page with no
server the room announces nothing either. What it stands on there tells the page that it has
ended, as a closing socket does, and adds the error's text, because there is no server log to
hold it ([Solo play with no server](#solo-play-with-no-server)).

A **departure that throws frees the seat, and ends the room if the match is playing.**
Colyseus re-raises from the room's leave hook, and one caller has no try/catch of its own:
once a drop's grace window runs out, it calls the hook from `#_onAfterLeave`, in a promise
nobody awaits, so a throw handed back there reached the process hook all the same (#1244).
The room catches that throw itself, with the seat already released, and Colyseus then frees
its own count of the seat as it does for any departure. Mid-match a departure does its work
in `Match.resign`, a world mutation, so a throw there leaves the half-changed world a throwing
step does, and the room ends the same way. A throw that lands in the lobby or after a result
is logged, and the room carries on as it does past a dropped message.

The other methods Colyseus re-raises from — `onCreate`, `onAuth`, `onJoin`, `onDrop` and
`onReconnect` — still report to the caller exactly as they did, so an unknown mission and a
full lobby are refused the way they always were. What changed is that those refusals are now
visible in the server log, which they were not. Every line carries the room id, the tick, the
phase, the method, the client message name where there is one, and what became of the throw.

### Spectators

Not implemented, and the omission is deliberate rather than an oversight. A spectator is a
client, and a client that receives unresolved world state is a maphack whatever it chooses
to draw — the same rule that governs players, for the same reason. A "spectator sees
everything" mode would have to be a documented decision about a different product, not a
shortcut taken because it was cheaper.

This section used to say a spectator could exist only by resolving the Echo Layer *again*,
per spectator. That is one way, and not the cheapest: what each side has already resolved
of the other is enough to watch, and needs no second pass.
[competitive.md](competitive.md) §7 designs the spectator that way — the *heard view*,
released after the result in a rated match and three minutes behind in a custom room,
with every commander's consent — and the rest of rated play beside it.

Related: [systems-echo.md](systems-echo.md) · [ui-ux.md](ui-ux.md) · [maps.md](maps.md)

---

## Solo play with no server

A match with one person in it can run in that person's own browser, on a page with no game
server behind it ([#2515](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2515)).
It is the one exception to server-authoritative detection, and the owner's: "Solo only", on
2 January 2027. A match with two people in it keeps the server, because in either one's browser
it would put what the other is hiding.

**It is a build of its own.** `npm run build:solo` writes `packages/frontend/dist-solo`, a folder
of static files that any host can serve, at any path. It plays the tutorial, the campaign and a
solo skirmish. The ordinary client has no part of it. A page that has a server still plays solo
there, because a server keeps a seat through a reload and a page cannot.

**The room is the same room.** `MatchRoom` runs in a worker of the page, with its lobby, its
commanders, its missions and its results. Only what it stands on differs. On the server that is
Colyseus (`packages/backend/src/rooms/host.ts`). In the browser it is a stand-in for the few
things the room asks of Colyseus (`packages/backend/src/solo/host.ts`). The room imports `#host`,
and `packages/backend/package.json` answers with the one or, under the condition `solo`, the
other. The AES behind a contact's handle is swapped the same way (`#handle-crypto`): Node's is not
there, and the browser's own answers only through a promise, which the Echo pass cannot wait for.
So there is no second room to keep in step with the first, only the stand-in and that cipher, and
four things hold them:

- `tsconfig.solo.json` compiles the room against both, with no Node type in reach.
- `soloRoom.test.ts` and `soloMission.test.ts` play a skirmish and a mission on both hosts, on one
  seed and one set of orders, and compare every message the player is sent.
- `handleCipher.test.ts` holds the cipher to Node's, block for block, and to the standard's own
  example.
- `soloCondition.mjs` fails a solo build that took a server's half of anything.

**The rule holds at the worker's edge.** While the room runs, the page is sent what a client on a
socket is sent and nothing else: the messages of `wire.ts`, resolved for its seat, and the lobby's
state. What draws the water still cannot draw a hull nobody heard. A match that stops over an error
sends one thing more, the error's text, and by then there is no match left for it to give away
("A room that fails", above). A player can open the worker in the browser's own tools and read the
world there. It is their match, with nobody else in it.

| | A page with a server | The solo page |
| --- | --- | --- |
| The world is in | The server | A worker of the page |
| A reload in a match | Keeps the seat for 90 s | Ends the match, so the browser asks first |
| The result | The room closes after 180 s | It stays until the player leaves |
| The room code | Shown in the ready room | None, since nobody else can reach the room |
| Multiplayer | Open | Closed, and the entry says why |
| A silence in a match | Said after 4 s, and the link let go after 10 s | Not watched, since there is no link to lose |
| An error nothing caught | Goes to the server's log | Stays in the browser's console |

The water does not wait there either. A pause would keep nobody else waiting, and there is none all
the same, so that a match played alone is one game on both pages ([ui-ux.md](ui-ux.md) §9.5). The
worker steps on while the esc menu is up, and while the tab is behind another. Chromium cuts a
hidden page's own timers to one a second, and the worker behind one still sent five snapshots a
second.

Related: [ui-ux.md](ui-ux.md) §14 · [threat-model.md](threat-model.md) · `SETUP.md` (Deployment)

---

## The skirmish AI

A conventional RTS AI reads world state and nobody minds. Here that would not be merely
unfair — it would be a **different game played in the same room**. The whole design is the
act of deciding under partial acoustic information, so an opponent that knows where your
hulls are is not a hard version of this game, it is an easy version of a different one.

So the constraint comes first, and everything else is arranged around it.

### What the commander can see

| Channel | Contents | Why it is legitimate |
| --- | --- | --- |
| The survey chart, once | Terrain grid, spawn positions, nodule fields, its own slot and navy | Map data. Every human client is sent the same on join; a start position is painted on the ground |
| The snapshot, per Echo tick | Its own units and structures in full; contacts already resolved at whatever tier it earned | Identical to what a player's client receives — same payload, same opaque contact handles |
| Stat tables | `statsFor`, `structureStatsFor`, the depth bands | Static game data, shipped in the client bundle and printed in the HUD |

Nothing else. `packages/backend/src/ai/commander.ts` imports from `@echoes/shared` and from
its own two siblings, and **ESLint fails the build if it imports from `sim/`, `rooms/` or
`bitecs`** — the rule lives in `.eslintrc.cjs` with the reasoning attached. There are exactly
**two deliberate crossing points** where something that is not a human client drives the
simulation: `ai/seat.ts`, which applies a commander's commands to the `Match` and assembles
its survey chart, and `sim/missions/runtime.ts`, which applies an authored mission's beats and
evaluates its objectives. Each is restricted to the same resolved payload a human client
receives — the runtime reads the player through that player's own `EchoSnapshot` and through
nothing else — and each is kept short enough to audit in one sitting for exactly that reason.
Two is already one more than the rule wants; a third has to make the same argument these two
make.

It is the *survey chart*, not the briefing. [glossary.md](glossary.md) reserves "briefing" for
authored mission text, and the bible was already calling this content chart data — the next
paragraph does it — so one word is not asked to carry two things. The code has not caught up:
`ai/types.ts` still names the payload `AiBriefing` and `ai/seat.ts` still builds it in
`briefingFor`. That is a rename the AI seat owes, not a second meaning the bible keeps.

The behavioural half of the same guarantee is `test/ai.test.ts`, which runs a full match and
checks **every command against the snapshot that produced it**: unit ids from its own force,
structure ids from its own base, contact handles from its own contact list, node ids from
the public survey charts. An AI that read the ECS would have to name something that never
appeared in any snapshot it was given, and that is the assertion that fails.

It also infers the same wrong things a player does. Anything classified as fauna is skipped
and anything *unclassified* is not, so the commander will occasionally march an army at a
Draymaw — which is not a defect to paper over. At Tier 1 there is no marker separating a
grazer from a cruiser, and that is the point of having fauna at all.

### Difficulty is decision quality

`AiDifficulty` has two levels and neither of them changes what the AI perceives. The whole
table:

| Knob | Recruit | Veteran |
| --- | --- | --- |
| Echo ticks between decisions | 15 (three seconds) | 3 |
| Manages its throttle when it believes it is being tracked | no | yes |
| Uses Silent Running | no | yes |
| Pings to classify | no | yes |
| Patience before committing | 0.7× doctrine | 1× |

There is no vision multiplier and there must never be one. That is enforced structurally
rather than by intent: `AiTuning` has no field that could carry one, and a test enumerates
its keys, so adding a fifth knob called `detectionBonus` fails the suite by name. Measured
against a passive opponent on the Ventfront Divide, a Veteran resolves the match in **7.9
minutes** and a Recruit in **15.5** — the same information, twice the time.

### Doctrine is the faction's argument about sound

`ai/doctrine.ts` turns each faction's line from [factions.md](factions.md) into numbers. The
Consortium's is "stealth is a rounding error", so its commander harvests on Overburden,
never runs silent, pings freely and pushes at four hulls. The Commune's is "lowest SIG in
the game", so its commander trickles once a bearing sticks for six seconds, approaches
silently, and waits for six hulls. The Directorate pings least of anyone, because it already
hears a tier further and a transmission buys it the least for the same self-reveal — and for
the same reason it waits **twenty-five** seconds before it believes a bearing is worth
paying to break, four times the Commune's hold. That number is the doctrine: the Listening
is the one navy that can wait to find out whether a line on it is being converted into an
approach, because whatever is doing the converting, it will hear coming.

Every field in that table has to be justifiable by a sentence about being heard or hearing.
One that is not is a knob, not a doctrine.

### What it does, and what it deliberately does not

It harvests and assigns fields once (the harvest loop cycles by itself, and a commander
cannot see a harvester's mode — a player cannot either), prices its own loudness against
what it believes is being held on it, builds a Refinery then a Vent Tap when Thermal Draw
tightens then a Turret once something has actually been heard near home, produces to a
doctrine composition, scouts the
enemy start with a Light Scout, rallies between home and the enemy, and pushes when it has
the hulls. It prioritises a Bastion over any other structure and any structure over any
hull — an ordering only available at Tier 3, so it is information it earned.

**And, for the Commune, it lays a wall.** [systems-combat.md](systems-combat.md) §11 makes the
Commune the mine navy and [units.md](units.md) calls the Spinner "the way to reach" its cap of
eighteen; until the commander had a word for laying, both sentences described a hull that only
ever appeared in a human's hands, and the balance harness was measuring one navy short of its
own roster. The Spinner is the one thing on any composition that has to be *told to stand
still*: it carries no weapon, so it never joins the army the push branch commands, and its
want is sized on its own — two, one laying while the other walks home, and never before the
escort that makes a minefield kill in numbers rather than not at all. Where the wall goes is
the rally point, because that is the water the commander has already decided matters: the line
the force masses on and falls back through. The magazine regrows only inside a Spore Veil or
within 300 m of a Bastion, so a spent layer walks home — the supply line is the mechanic, and
a commander that never went back would lay four mines a match. §6's counter-play is that you
cannot see a minefield but you can hear one being built; a grown mine is the exception that
doc makes, which is why this is the Commune's wall and nobody else's.

**It scouts with its navy's own hull, and each navy's is a different argument.**
[units.md](units.md) "The scouts" gives every navy one, and the commander buys it as a want
of its own — cheap, one apiece, and deliberately *not* behind the escort gate the wall and
the carrier sit behind, because a scout is not something a navy fields once it has an army,
it is how it finds out what army to have. What it then does with it is four branches rather
than one, because the hulls disagree about what scouting is. A Beacon is never told to run
silent: silence stops its sonar set, and a picket that has been hushed has been switched
off. A Glider cuts its drive for the last four hundred metres of every leg and coasts in at
its floor, which is the one thing in the roster that arrives quieter than it travelled. An
Acolyte runs no route at all — its ears are worth a tier only while it is stopped, so it
walks to the first contested node and parks with its drive cut. And a Herald turns for home
the moment anything its navy holds a bearing on comes inside seven hundred metres, because its
protection is its wake and a wake only helps a hull already pointed away.

**It spends its navy's ordnance, which is the first time it has spent any.** Until wave 3
(#507) the commander had no torpedo order at all — every torpedo in every baseline was
fired by a player and none by a doctrine — so an ordnance hull it bought would have been a
hull the harness never saw work. Now `torpedo`, `depthCharge` and `layDecoy` are orders it
can give, and each navy's hull has a branch that spends them: the Broadside empties its
four tubes at the nearest resolved contact because there is nothing to hold back for and
the rearm is a trip home either way; the Weaver lays its screen only while it is moving and
a fight is close, since three decoys dropped in empty water are three contacts announcing
where the Commune is going; the Lance checks the cone itself from its own heading rather
than firing and being refused, and comes about when the answer is no; the Thurible bombs the
band it is not in, and only at a contact it has classified, because the depth it needs
arrives at Tier 3 and nowhere earlier. One of each, bought behind the escort — ordnance is
for a fight that exists. With nothing in reach, the Broadside and the Lance wait with the
fleet, walked there on the siege hull's clock (#1090), and the Weaver keeps with it in a
fight as well, since it lays only under way. None of the three has a gun, so the army pass
never orders them, and before this nothing did: every Broadside in ninety measured matches
spent its life beside its yard. And a hull that has spent its magazine — the snapshot carries
the count — walks to the nearest Bastion or Foundry and stays until it is full, where it
used to stand where it emptied and order launches the server refused.

**And since #621 it answers one**, which is the same sentence read from the other side. Point
defence was never missing — a gun takes an inbound round inside its terminal range without
being told to ([systems-combat.md](systems-combat.md) §5) — so what the commander lacked was
the *deliberate* half of that pair, and it lacked it invisibly: `noisemaker` was one of six
client messages with no `AiCommand` variant, so every stored table under
`tools/balance/baselines/` was measured against navies that could not drop a decoy at all.
`commandCountermeasures` spends one on a torpedo it has **classified**, since below Tier 3 a
closing contact could be ordnance or a scout and the seconds spent deciding are the mechanic
(§1); one decoy per weapon rather than one per hull in earshot, because the loudest emitter
*now* wins and the second decoy pays SIG 70 again for what the first already bought; and only
from a hull that is **under way**. That last is measured rather than reasoned, and it is the
part that would have been wrong: `Match.deployNoisemaker` releases the decoy 60 m astern of
the hull's *velocity*, and reads a stopped hull's zero velocity as a zero heading — so a parked
hull drops the thing on its own axis, where the torpedo either runs through it into the hull or
reaches the hull on the way to it. Driven at 60 Hz against a shot that is otherwise a certain
hit, a stopped hull is struck at every deployment range there is; the same hull breaking across
the torpedo's nose is saved anywhere from **173 m to about 2,000 m**, and fails outside that in
two different ways — inside ~150 m the seeker cannot come round within its own 150 m turn
radius, and past ~2,000 m the decoy's eight seconds are gone before the weapon arrives while
the suite sits on a 20 s cooldown for the approach that mattered. The trigger is a kilometre,
which is §5's own sizing — "launches that connect are launches from inside a kilometre" — and
sits in the middle of that band with half of it spare at each end for the depth, terrain and PF
the measurement held flat.

**And the four-faction baseline does not move at all, which is a finding about the harness
rather than about the branch.** `baselines/noisemaker-before.md` and `noisemaker-after.md` are
the same thirty seeds on the same map either side of this change, and they are identical to the
digit — no guard-rail verdict flips, no win rate shifts, no hull count changes. The reason is
upstream of the countermeasure and worth writing down, because the obvious reading of a null
pair is that the branch is inert. It is not. Across six of those seeds the four commanders
spend 54,575 `attack` orders and **137 torpedoes, all of them in one match**: the Broadside is
built 0.1 times a match and the Lance not at all, so the weapon this answers is very nearly
absent from AI-vs-AI play. Instrumenting the gates on the one seed that has torpedoes in it
says the rest: of the four navies, only the **Directorate** ever resolves a torpedo contact at
all — 166 of them across 45 observations — and its doctrine declines; the two that would spend
a decoy hear zero torpedoes in 7,500 observations each. Even for the Directorate the nearest
hull of its own to any of those weapons is a **median 4,499 m**, four times the window. So the
baseline is not measuring this branch yet, and it will not until the commander fields its
ordnance hulls in numbers — which is the same class of gap as #518 and #520 and belongs to
them, not here. What holds the branch instead is `test/aiCountermeasures.test.ts`, which puts a
real torpedo in the water and a real `AiSeat` behind it.

**Which navies spend it is a doctrine field, not a rule**, because a noisemaker is SIG 70 at
your real position: the loudest thing in the roster short of a ping, and unlike a ping it buys
the enemy's ears rather than your own. `answersTorpedoesWithNoise` splits the four where their
quiet already sits. The Consortium takes it — it is heard from four minutes out whatever it
does, so eight seconds of noise costs it nothing it was keeping, and §11 already makes
surviving the torpedo its plan. So does the Order, which fields the fewest hulls and the
dearest and is not keeping a quiet to spend: its signature is *moved* rather than lowered
([systems-echo.md](systems-echo.md) §8), so what it gives up is a flank's advantage for eight
seconds, beside a torpedo already running at SIG 60. The two that approach silently decline,
and both own a better answer: the Commune lays the same emitter at SIG 45 *ahead* of a fight
from a Weaver's magazine — a lie told where the Commune is not — and the Directorate, which
will not spend three seconds of reveal on a transmission in two minutes, goes under the layer
it already crosses, which §9.5 lists as the other way to starve a seeker.

**And it besieges, which is the one thing it does that is not "go somewhere and shoot".**
Wave 4's four hulls (#508) are a wall-breaker apiece, and the Blight and the Lure do not shoot
at all, so the army branch never moved them. `commandSiege` picks the nearest enemy
structure the commander has *classified* — a Tier-2 smudge might be a hull, and a siege hull
walked onto a Corvette dies there for nothing — and then does what that navy's hull does: a
Blight seeds from 350 m and leaves, because the strain keeps eating after the hull has gone
and standing at the wall it just poisoned is the one thing it has no reason to do; a Lure
sings from beside the wall rather than on it, because what arrives is the Drift and not the
Lure; a Furnace and a Tocsin walk to a standoff just inside their own reach and engage. That
standoff is 95% of the weapon's range for a measured reason: hulls are held off a footprint,
a Bastion's ring is 278 m, and a comfortable fraction of a short reach parks a siege hull
where it can never fire. The Furnace and the Tocsin do shoot, so they are in the army, and
the army orders them in no branch: its attack-move and its fights rewrote that walk at every
decision, before it could land (#971). Nor does it set their depth, because reach is measured
with depth: a Tocsin that dove with its push could not reach a wall at working depth from its
standoff. Nor their silence, which neither of their navies approaches in. With no wall
classified, a siege hull waits in the middle of the fleet rather than at the rally point,
where a massing army is and a pushing one is not.

**And, for one navy, it anchors.** The Bower (#509) is the Commune's heavy and it has no
gun, so like the Sower and the Spinner before it, it is bought by a want of its own and moved
by a branch of its own. `commandAnchor` gives it exactly one order — walk to the rally — and
then leaves it alone, because its cloud needs thirty seconds of stillness and every
horizontal order resets that clock: the branch that walked it somewhere better each
observation would be the branch that never let it work. The arrival ring is the cloud's own
175 m rather than the commander's usual 700, so the point the swarm masses at is inside the
cloud; parked at 700 the hull would have been built, counted, and standing a quarter of a
kilometre outside its own effect.

**And, where its navy has one, it moves a force in a hold.** [units.md](units.md) "The
transports" gives every navy a carrier and [systems-echo.md](systems-echo.md) §3 says what a
hold does to the picture; two doctrines declare one — the Consortium's Freighter and the
Directorate's Verger — and the commander's plan for either is the same, because it cannot
see the argument any better than a player can. The carrier is bought once, on the Spinner's
terms: unarmed, so by a want of its own rather than the composition cycle, and never before
the escort, because a hold with nothing to carry is 260 nodules the opening did not spend.
It loads at the rally point, where the force masses anyway, from the hulls that have
gathered there, lowest ids first until the hold is full; a hull ordered aboard leaves the
army branch's hands the moment it is ordered, or the next move-to-rally would cancel the
boarding in the same breath. A full hold sails for a gun's reach short of the objective, at
the doctrine's depth — the Verger takes its cohort under the layer for one descent, which
is the whole of what a PR-3 transport is for — and lands it there, or wherever it is found
first. The landing commits the push, so what came out of the hold walks into the base and
the rest of the army comes after it rather than calling it back. The Drifter and the
Antiphon stay a human's: the one is a raid and the other a rung-gated grant, and neither
is a behaviour the harness can judge yet.

**And it prices the trip to the bottom before it takes one.**
[economy.md](economy.md) §7 says the Abyssal band "is run as raids, not as expansions, by
everyone except the Directorate", and until now no commander could run one: it refuses any
field its rating does not cover, which is the right rule for the standing economy and the
wrong one for the deep. The crystal field is at 2,400 m, only the Directorate's baseline
covers it, and so the crystal-locked tier of §8 — every navy's signature structure, and the
Slipway the whole rung hangs off — was Directorate-only by accident. The raid it can now run
is a budget rather than a nerve: crush is `4 x deficit²` per second and the ascent rate is
fixed, so what the climb out will cost is known before the dive starts, and the boat is sent
only if it can pay. It goes at Overburden, because the trip's price is the clock and not the
cut — 53 HP on the way down and 160 on the climb against 25 spent over the node, so on this
one trip the loudest setting in the game is also the cheapest. It goes once: 238 of a
Harvester's 300 does not grow back, so nothing has to remember that a boat has been — the
hull is the memory.

**And the Sower is what makes the raid stop being one.** [units.md](units.md) is precise about
what the grant is — "a PR-1 Corvette *under* a Sower works Mid-Water" — a **place**, held for
as long as the hull stands in it, and not a rating carried away on an attack run. So the
commander stands one over the crystal field, which is the only water this navy has a reason
to work and no rating to work with; the deficit goes to zero, the same arithmetic that priced
a raid prices a haul, and the field enters the ordinary distance-and-crowding score like any
other. Walk, stop, *then* dive: the seed clock reads horizontal velocity, so a hull that
arrives and settles is seeded before it crosses 1,800 m and pays nothing for the water it is
about to make habitable. The Order's **Cantus** is the same mechanism a yard earlier — a 400-nodule
Foundry hull against a 380-nodule Slipway one — so its first one still masses with the army
and only a second is spare.

That raid used to be declined on every map, and the arithmetic is worth recording because
nothing had done it before. On `ventfront-divide` the crystal sat 500 m inside *both* authored
eruption plumes, where a combined pass is 175 HP — a figure solved so that a pass "wounds
badly and leaves the trip possible" ([hazards.md](hazards.md) §1). It leaves a *crossing*
possible. It does not leave possible a crossing that has also paid 238 HP of crush, and for
the Commune, whose organic hulls take half again as much, the pass alone is 262. Each vent has
since moved out 300 m **with its field**, so the plumes keep their reach and the fields they
were authored to make dangerous, and the crystal keeps water of its own (#491).

**And it saves.** Nothing in this commander had ever held money back for anything, which is
why none of that was visible: measured over four four-seat matches, the branch that buys the
rung was reached between 2,460 and 5,227 times and the *most* any commander held when it got
there was 630 nodules — 180 for the Commune — against a 600 price. The 600 a navy starts with
is the only time it is ever that rich. So a rung nobody could afford was never a pricing
problem, and the two builds worth waiting for — the second yard, and the navy's own structure
— are now saved for rather than bought out of pocket, guarded on the economy being staffed and
never on being raided, because the turret above already answers a raid and returns first.
Saving is only ever against a gap *waiting* can close: a build short of crystal is not short
of savings, and holding its nodules back would starve the yards for something the wait will
never deliver.

Together those move the rung from unreachable to ordinary. Measured over 224 navy-matches on
two maps and two seed runs, second yards went from **none in the thirty-two navy-matches
measured on `main`** to **129 of 224** — the Directorate builds one almost always, the Knights
in about two thirds, and the two navies that were locked out entirely now reach it about a
third of the time. A Commune Sower reaches the water in three of fifty-six, and a signature
structure — the only thing this commander spends crystal on — in three. Those last two are
the far end of a long chain and they are the honest measure of how much further it has to
run: the Commune reaches the rung least often because it is the navy that loses, which is a
different problem from the one this fixed.

**It decides for itself what counts as an attack on its base**, and that is a harder question
than it sounds. A contact near the Bastion used to recall the whole army, unconditionally,
which reads as caution and was ruinous: the Drift is seeded near spawns, and at Tier 1 a
grazer and a cruiser are the same smudge — fauna are skipped only once *classified*, which
needs Tier 3. Measured on `ventfront-divide`, 41% of every decision a Directorate commander
made was the recall, and it never once reached the branch that attacks. Empty the Drift and
the same commander pushes hundreds of times. The army was not failing to mass; it was being
called home by wildlife.

The commander is not told which it is — that is the game. It does what a player does: it
watches, and it acts on the one thing that separates them, which is that **a raid closes and
a grazer does not**. A contact earns the alarm by having come nearer than the farthest this
commander has seen it, after being watched long enough for that to mean something; anything
classified on the doorstep skips the deliberation entirely, because being wrong about a grazer
costs a wasted trip and being wrong about a raid costs the match. Measured against its
farthest position rather than its first, so a hull that runs silent, drifts out and returns
is approaching on the way back.

The watch starts at a bearing (#1256). A Tier-1 contact is reported at its listener's own
position, so a hauler walking home with a faint emitter in its ears read as a contact closing
on the Bastion, and the army was recalled for it. The same floor holds for the transport's
landing, the Herald's turn and the ping trigger, as it does for ordnance (#1341).

**It decides for itself when waiting has stopped paying.** The doctrine's massing size is a
rule about the opening — do not walk at a base with three hulls — and it used to be the only
gate on the push, which quietly made it a rule about the whole match. After the first few
fights the arithmetic changes underneath it: production and attrition cancel, the force sits
a hull or two under the number, and the commander waits at its own rally point until the cap.
Measured on seed 4002, from minute twelve to the end of a twenty-five minute match, every
move order a Consortium commander issued was to its own rally point, against a Directorate it
was trading with evenly. So the gate now opens on time as well as on size: waiting is a
position, and a position that has stopped improving is not one. What is watched is the
*high-water mark* rather than the current count — a force oscillating three-four-three-five
under a threshold of seven "grows" constantly and is getting nowhere — and once that mark has
stood still for ninety seconds the army it has is the army it is going to get, so it goes.
Below half the doctrine's number it keeps waiting regardless, because that is not an army
going in, it is a hull being posted.

**And while it waits, it calls back what it sent chasing.** An attack order pursues its target
for as long as its slot hears it, however far it runs, and ends only where the picture does
([systems-combat.md](systems-combat.md) §7), so the reach the commander checks before giving
one holds only at the moment it is given. The waiting used to walk the army to the rally point
only while none of it was there, so once the first hull arrived the rest were left on whatever
order they last had. Measured over six seeds of twenty minutes, all four navies: of 5,027
observations that found a hull away from a waiting army, 2,198 found it still chasing, 2,182
found it already walking back, and 21 found a fresh launch nobody had moved. The army was
split on 11 to 45% of the time it spent waiting. Now every hull away from the rally is
recalled, except the siege hull, which walks to its wall on an order of its own (#946).

The push had the same gap at its objective, and it is ordered on the same way: every hull
away from the objective, rather than the army while none of it stands there. A push rarely
stands there with nothing to fight, because within 900 m of what it heard the commander
orders the fight instead. It does when what it walked at has gone quiet. Over the
four-faction baseline's thirty seeds that was 18 of 16,365 push observations, and of 68
observations that found a hull left behind, 57 found it still chasing. The siege hull is
not among them, here or in a fight: the pass that walks it to a wall walks it to the fleet
when it has none (#971).

**And it crosses a base off the list.** With nothing remembered, the fallback push target
used to be one fixed enemy spawn, chosen when the commander was built and never reconsidered
— so in a four-seat match whoever held a dead player's corner as their fallback spent the
rest of the clock walking to empty water and back. It is not told that a seat is empty; that
is the game. What it is allowed to notice is **silence where a base should be**: a start it
has stood on, with nothing unclassified resolved anywhere near it, is not where the enemy is.
A base is a Bastion that hums, a refinery that hums louder, and hulls coming and going;
standing on all of that and hearing none of it is a fact the commander earned. So it crosses
that start off and tries the next one. Hearing anything there again puts it straight back on
the list, a classified grazer wandering past does not, and running out of places to look
rebuilds the list whole — because that is a reason to look again, not to stand still.

**It decides for itself whether being heard is worth paying to stop**, which is the same
kind of question and became a real one only when the price changed. The drop to Trickle used
to fire on `exposure.tier >= Bearing` and hold for as long as that stayed true, and while
the throttle scaled the cut rate that was nearly free. Once it scaled the *load*
([economy.md](economy.md) §3) the same reflex cost 54% of an economy, and the two navies
that use it were paying it for a fact that means only "somebody knows roughly where you
are" — not that they are close, coming, or capable.

So the commander waits for the *holding* of a bearing rather than the bearing, for the
doctrine's own number of seconds, which is the part a sweep passing over does not do. Three
rules finish it. A lapse shorter than one ping's reveal is a blink between sweeps and does
not count as the line breaking. A spell of quiet ends after ninety seconds — two harvest
round trips — because exposure is a fact about the *whole force*, and a bearing that
survives that long is being held on a Bastion or a rallied army that no harvest throttle in
the game can quiet; the bet lost, and the commander goes back to work and makes them find it
again. And the watch is deliberately **asymmetric**: entering costs the whole hold, leaving
costs nothing beyond a blink, because being briefly loud costs SIG and being needlessly
quiet costs half an economy.

Measured over thirty matches each side on `ventfront-divide` — `exposure-hold-before.md`
against `four-faction-baseline.md` under `tools/balance/baselines/`, the same seeds and the
same map, differing only in these two files — the reflex held the Commune below Standard for
91% of its hauling time and the Directorate for 78%. The watch cuts those to 68% and 58%, and
the income comes back with them: 55 to 67 nodules a minute for the Commune, 114 to 125 for
the Directorate. The navies that never drop do not move, which is the control.

The column that does *not* move is the one worth reading. Buying less quiet was supposed to
cost more exposure — that is the trade — and the tracked seconds did not shift at all
(739 → 722 and 1,104 → 1,108). The fifth of an economy those commanders were handing over was
buying them nothing measurable, which is the claim the ninety-second cap is built on rather
than merely an argument for it.

**And it does not place a bet it cannot win**, which is the rule the cap was standing in for.
The ninety seconds were the commander finding out, at 46% of its income, that the bearing was
being held on something its haulers' throttle has no say over — and it could have known that
before paying, because its own SIG is its own information. A Nodule Refinery idles at 65
([economy.md](economy.md) §3 puts a hauler working at Standard at 45), it is the first thing
the commander builds, and it stands beside the field the haulers work: from the moment it is
laid, no spell of Trickle will ever make a bearing on that base go away. So the watch reads
the loudest thing the throttle does not govern — every structure, every hull that is not a
harvester — against what a hauler sounds like working, and while the first is the louder it
keeps its income and lets the bearing stand. Once matches started deciding (#440) this was
what the duel batches had been reading as the quiet navies starving against a loud one
(#454): the Commune and the Directorate were below Standard for 60–72% of every match, at
half an economy, buying nothing, and the Knights won 80–100% of their duels against both. On
the same seeds the rule takes the Commune from 0% to 70% against the Knights and from 0% to
50% against the Consortium, the Directorate from 0% to 70% against the Knights, and in the
four-faction baseline the four win rates go from 63 / 0 / 0 / 38 to 31 / 12 / 15 / 42 with
the quiet navies throttled down for 4% and 0% of their time instead of 66% and 60%. The
tracked seconds, again, barely move. The response is still in the doctrine and still fires —
in the opening, before the Refinery is up, when the haulers really are the loudest thing a
sweep can hear — which is exactly the window a first scout arrives in.

It **manoeuvres in depth**, and for most of this file's life it did not. That was a deliberate
omission before the thermocline — depth had no acoustic consequence, so an AI diving for
stealth would have been modelling a mechanic the simulation did not have — and a real gap
after it, because a pair straddling 1,200 m is cut to 0.3× and the AI was the only commander
in the repository that could not reach the cheapest hiding place in the game.

Closing it cost a verb, and `depth` was the exact set difference at the time, so "the AI plays
through the interface a player plays through" was an intention rather than a fact. Removing the
seat switch's `default` made that direction a compile error — a variant the commander emits and
the seat ignores no longer reads as a commander that chose not to act.

**That check only ever held one of the two directions**, and the arithmetic above went stale
while nobody noticed. A client message with *no* variant is invisible to a `never` on a switch,
because there is nothing in the union for the switch to fail on; five more verbs accumulated
behind `depth` in exactly that blind spot. The counts today are **24 variants against 27
in-match client messages** — `ability`, `sow` and `resign` are the difference, and
`followFloor` left both sides together (#1132) — and the reason this
paragraph can state them is that both directions are now checked rather than asserted (#621). `wire.ts` declares `LOBBY_MSG` beside `CLIENT_MSG`, so
the five phase-gated names are a type rather than a comment and the in-match set can be
subtracted; `ai/types.ts` carries an `Exclude<>` assertion against it, and a 28th in-match
message fails `npm run type-check` until someone writes the verb or names it as an exception
with the issue that fills it. `Exclude<>` and not the `Exact<>` that polices the wire, because
`Exact<>` reports only `Type 'true' is not assignable to type 'never'` while `Exclude<>` quotes
the missing verb — and a build error that does not say which message is missing sends the next
author to diff two lists by eye, which is how six of them got there.

**The numbers in that sentence are checked as well, and were not until #703.** The assertions
make the three unions a *partition* of the in-match set, so the variant count is that set less
the named exceptions rather than a tally somebody kept —
`packages/backend/test/aiVocabulary.test.ts` does that subtraction and holds it against every
sentence in this repository that states one of the counts, this one included. There are six:
`wire.ts`, `CLAUDE.md`, `ai/types.ts`, the [ROADMAP](ROADMAP.md) row for #703, and this
document twice. The fault it catches is the workflow `AiUnbuilt` prescribes and the only way
that list is meant to shrink — a verb built and its entry pruned moves two counts in one
commit, and nothing would have caught the other five going stale behind it. That is #621's
defect one level up: the partition was asserted, and the arithmetic over it was still prose.

**A gap and an exemption are two different things, and they are two types.** `AiUnbuilt`
holds the verbs nobody has written a rule for, and is empty: #703 built the last three when
a rule wanted each, `rally` last, as the standing order on every yard that launches a
fighting hull (`commandRally`). The price of an entry there is the issue that fills it,
because a list you may add to without a number is this same defect with a rubber stamp on
it. `AiExempt` holds the two an AI seat provably cannot use:
`MatchRoom` refuses `addAi` in any room carrying a mission and `ability` does nothing outside
one, and `docs/systems-flora.md` gives the commander two judgements about flora, neither of
which is sowing. Those carry no issue, and the absence is the claim. A gap and an exemption
look identical from outside — both are verbs the commander cannot say — which is exactly how
six of them sat in one undifferentiated silence; only one of the two lists is meant to shrink.

The rule itself is in `commandArmy`, and its shape is the argument. The army crosses **on the
attack run** and surfaces on contact, so the layer prices a commitment
([systems-depth.md](systems-depth.md) §5) rather than acting as a stealth toggle. It is
deliberately *not* triggered by being heard: under the layer you are deaf to the surface in
exactly the measure you are hidden from it, so a commander that dove whenever exposure rose
would lose the contact that justified the dive, surface, hear it again, and oscillate. Two
doctrines decline the crossing outright — the Consortium because it is heard regardless and
quiet it cannot spend is quiet it will not buy, the Commune because it does not survive the
deep, it terraforms it.

Every hull is clamped to its own Pressure Rating on the way down. `Match.orderDepth` still
permits a human to rent depth they cannot survive — that is the mechanic — but difficulty
here is decision quality, and a hull taking 4 HP/s of unhealable crush for stealth it will
not live to use is not a decision worth modelling.

The clamp used to split a mixed force vertically, with the rated hulls crossing and the
scouts staying in the light — and buy an emergent property with it, since contacts resolve
per slot and a shallow scout kept hearing for an army gone deaf underneath. **Implementing
§3's baseline table ended that**: a navy that crosses has a baseline of at least PR-2, so
every hull it fields is rated for the crossing and the whole force goes together. The clamp
is unchanged and still guards any navy whose baseline leaves a hull short; there is not
currently one. Worth knowing if the roster or the baselines move again.

`hullSecondsByZone` in the balance telemetry is what makes any of this checkable. Until it
existed, every committed baseline was measured against commanders that spent whole matches in
one acoustic zone, and nothing in the harness could report that.

**The Dredge holds the crystal field**, and that one rule is where `hold` is said and where the
commander's one walk along the floor is (#703, #1132). [units.md](units.md) gives the hull its
role — "the hull for the floor of the map", on a field "the Directorate is meant to *hold*" —
so `commandField` takes the navy's first Dredge out of the army, walks it to the field on a
move to the floor there, which follows the ground down as any move onto the ground does, and
holds it once it stands there. The floor is the Dredge's alone because a hull that
follows it goes no deeper than its Pressure Rating ([systems-depth.md](systems-depth.md) §2),
and PR-4 is the one rating no floor exceeds: any other hull would end at whatever depth the
ground last fell past its rating.

The hold earns its place beside an `attack`. A stopped hull fires at whatever enters its reach
either way; what differs is an ordered target, which an unheld hull chases for as long as it
runs, so a raider backing off the node would tow the holder off the field. Held, the order
stands and the shot waits. The holder is ordered on a classified hull within its gun's reach
of the node, a hauler first, because a raid is a hauler. It is not recalled to defend home,
and the army masses without it. The duel matrix builds 0.0 Dredges a match, so the harness
barely reaches the rule; `test/aiFieldHold.test.ts` is what shows it spent.

Related: [factions.md](factions.md) · [systems-echo.md](systems-echo.md) ·
[economy.md](economy.md)

---

## The balance harness

`packages/shared/src/constants.ts` is full of numbers tagged TUNABLE and described as
"expected to move during playtesting", and until now there was no way to move one with an
argument behind it. `docs/economy.md` §9 and `docs/bestiary.md` §8 name specific ways this
design could fail; testing any of them meant two humans and a calendar.

```bash
node tools/balance/run.mjs --matchup consortium,commune,directorate,knights --matches 10
node tools/balance/run.mjs --help
```

The harness lives in `packages/backend/src/balance/` and `tools/balance/run.mjs` is the
launcher. It is split that way because the runner has to import `Match` and `AiSeat` —
backend TypeScript with real `.ts` import extensions under `moduleResolution: bundler` —
and standing that up outside the workspace would mean a second copy of the backend's build
configuration whose only job is to drift out of sync with the first.

`Match` needed no headless entry point. It was already independent of Colyseus and of the
renderer; the room only ever translated messages into its methods.

### Every seat is an AI

Which is why this could not exist before [the skirmish AI](#the-skirmish-ai) did. A balance
question about the Commune's economy is a question about the Commune *being played*, and a
scripted opening answers something narrower than the guard-rail tables ask.

### Telemetry comes from the snapshots, not the world

Every series is read from the players' own `EchoSnapshot`s — the same payloads a client
receives. Not for purity: the union of every player's snapshot *is* ground truth for
everything worth measuring, and taking it from there means the harness measures the game as
it is actually delivered rather than a parallel version that could quietly diverge.

Two measurements were harder than they look, and both are worth recording because the
obvious answer is wrong.

**Income is not the final stockpile.** A competent commander ends a match near zero, so
reading the leftover pile says the winner had no economy. Reconstructing the spend from what
they built is closer and still wrong: production deducts when an item is *queued* while the
hull only appears when it *finishes*, so the two ledgers disagree by whatever is in flight.
Only mining raises a stockpile and only spending lowers it, so gross income is the sum of
the rises — measured at the Echo tick, not derived.

**First contact is not when the commanders met.** With the Drift populated, first contact is
the first frame: a creature is in earshot of a spawn immediately. So `firstEnemyContactTick`
is tracked separately and keyed on the one signal a creature cannot produce — a contact
carrying a `faction`. Classification names a faction for a hull and a *species* for a
creature, never both. Below Tier 3 there is no way to tell, and no oracle is invented to
pretend otherwise.

### What the seed varies — read this before trusting a batch

`world.rng` is drawn from in exactly **one** place in the whole simulation: placing the
Drift. Terrain is authored, hazard timings are derived from site positions, combat rolls
nothing, and the commanders draw no dice.

So with `--no-fauna` the seed is inert and every match in a batch is identical — ten runs of
one match, reported as ten samples. That is a feature of the simulation (it is what makes
replays and the state hash work) and a trap for this harness, so the CLI warns and the
report is marked when it happens.

### The guard-rail table

Each risk the docs name is paired with a number that would detect it failing:

| Risk | Metric |
| --- | --- |
| Quiet economies simply win | Commune win rate, and nodules per minute per point of mean SIG |
| Loud economies are unplayable | Consortium seconds tracked, against Consortium win rate |
| Directorate Biomass snowballs | Biomass per minute against final Drift Health |
| Knights starve out of every long game | Hadron income against the field, in longer-than-median matches |
| Fauna decide matches | First blood against first *classified enemy* |

A rail the matchup cannot test reports "no data" rather than being omitted — a missing row
reads as "fine", and that is not what happened. A verdict of "held" means the failure did
not appear in these runs; it is evidence, not proof, and the sample size is printed beside
it.

The two rails that read a **win rate** also report "no data" below ten *decided* matches.
A win rate is a ratio over matches that ended with a winner, not over matches run, and a
batch that mostly times out has almost none of them: thirty matches with twenty-nine draws
is one decided match, and the faction that won it reads 100%. Ten is the checklist's N ≥ 10,
counted in the unit the rail actually divides by.

### `--set`, and why it is allowlisted

`--set HARVEST_THROTTLE.Overburden.cargoMultiplier=1.0` patches a constant before the batch
runs, so a change can be argued from one shell history rather than from a rebuild in
between. Only TUNABLE roots are reachable. Anything the docs pin down as SPEC is absent on
purpose: changing one of those is a documentation change first and a code change second, and
a harness that let you skip that step would make it easy to "balance" the game by quietly
contradicting its own design bible.

A path that does not resolve throws rather than warning. A typo'd override that silently did
nothing would produce a before/after where nothing changed and a conclusion of "this
constant does not matter" — the most expensive possible failure for a tool whose entire job
is to answer that question.

### It found a bug the first time it ran

Every commander of every faction was transmitting active sonar 0.4 seconds into the match.
The Drift places creatures near a spawn, so there was always an unclassified contact beside
the opening force, and the AI's "ping to classify" rule fired on it — announcing the base to
everything within 2,400 m before anyone had done anything. Neither the unit tests nor a
five-minute run in the real client had shown it, because neither was looking at a whole
match from the outside.

Baselines live in `tools/balance/baselines/`.

Related: [playtest-checklist.md](playtest-checklist.md) · [economy.md](economy.md) ·
[bestiary.md](bestiary.md)
