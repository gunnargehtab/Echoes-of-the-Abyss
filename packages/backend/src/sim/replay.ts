/**
 * Match recording and playback.
 *
 * A replay is the seed, the roster, and the ordered stream of commands with
 * the ticks they arrived on. Everything else is derived, because the
 * simulation is deterministic — which is precisely the property this module
 * exists to record *and* to check.
 *
 * What it buys, in rough order of how soon it pays for itself:
 *   - a bug report becomes a file rather than a description;
 *   - "this build order beats that one" stops being an anecdote, because a
 *     balance run can be repeated exactly (see the balance harness);
 *   - determinism is tested rather than assumed, so the next system that
 *     reaches for `Math.random()` fails CI instead of failing quietly.
 *
 * Commands are recorded as *attempts*, including ones the simulation refused.
 * Replaying a refused command is not a no-op in the way it looks: it
 * re-exercises the validation path, so a regression that starts accepting
 * something it used to reject shows up as a divergence rather than as a
 * subtly different match nobody notices.
 *
 * Entities are named by **match-local id**, not by bitecs entity id. bitecs
 * allocates ids from a process-global counter, so the same match run twice in
 * one process gets different ids for the same hulls — and a replay full of
 * raw ids addresses entities that do not exist in the world it is replayed
 * into. This was not theoretical: the first version of this module recorded
 * raw ids, and every replay silently no-opped its own commands and diverged
 * at the first checkpoint after them.
 */

import { Faction, HarvestThrottle, RefitKind, StructureKind, UnitKind } from '@echoes/shared';
import { Match } from './match.ts';
import { mapById, missionMapById } from './maps/index.ts';
import { missionById } from './missions/index.ts';
import { hashWorld } from './stateHash.ts';
import { Terrain } from './terrain.ts';
import { eidOfLocalId } from './world.ts';

/** The current replay wire format. Bump when a change breaks old files. */
/**
 * Newest first. Two of the numbers below carry two entries each: 12 and 11
 * were both bumped on two branches that parted at 10 and merged together, so
 * one on-disk version means both changes — a v11 file lacks the mission field
 * *and* predates the hazard stagger, and a v12 file predates the ground hash
 * *and* the pressure floor alike. The ledger used to list the second entry of
 * each pair below 4, where it had been appended, which read as the numbers
 * having gone backwards. They did not; they were shared.
 *
 * 37: hulls go round each other another way (#2547). One that others hold searches for a way
 * round them, has those at rest make room where there is none, and stops beside its place where
 * that is taken. The file layout is unchanged. A v36 recording diverges soon after two hulls
 * first touch, and that would be reported as a fault in determinism. The moves of 27, 30 and 31
 * December had changed under version 35 already, with no number of their own: ways through the
 * depths and round buildings (#2399, #2405, #2408, #2409), where a fleet stops (#2400), a pocket
 * that a hull only crosses (#2419), silent hulls on a level route (#2385), the ground a move
 * ends over (#2428), and hulls at rest, which others no longer push along (#2545). So some files
 * that say 35 were made under other rules than the last build that wrote it.
 *
 * 36: an order ends the silence it finds once, and a silence asked for since is
 * kept (#2573, docs/systems-depth.md §2). Each dive of an order used to end it, so
 * a hull told to run silent on its way down was loud again at the next drop of the
 * floor. The fingerprint mixes whether an order still has that to spend, and which
 * queued legs a later silence outlives, so no v35 checkpoint matches, orders or none.
 *
 * 35: the Kelp Labyrinth is another ground, and spacing on volumetric ground has
 * changed (#2368, #2370). Its walls, terraces and arches are floors and roofs, and
 * hulls there hold clear of each other and of a work in depth; on the crater a work
 * holds a hull in depth too. On every map a step is tested where its end is stored
 * (#2389), so a hull pressed along a cliff is no longer rounded into it, and a hold, a
 * deck or a yard beside a wall puts its hulls out in open water (#2390, #2396). A hull
 * following the floor keeps a climb at the end of its route, and the way it opens
 * (#2391). A route that ends short of its order ends where the hull can climb (#2394),
 * and is searched again where others hold the hull off its next turn (#2395). The file
 * layout is unchanged. A v34 recording on the Labyrinth diverges at its first
 * checkpoint, and one on any other map at the first of these it meets: a step the
 * rounding decides, whether or not a hull slipped, a hold, a deck or a yard opened
 * beside a wall, a craft's station in a building (#2398) or its way round its carrier
 * (#2390), a climb, a jam. That would be reported as a fault in determinism.
 *
 * 34: handles have a key of their own (#1959). A file carries the 128-bit
 * secret its contact and mark handles were minted under, beside the seed that
 * used to be their key, so a v33 file has no key to replay its orders' handles
 * under.
 *
 * 33: explicit fixed-depth moves bypass floor-following inference (#1707).
 * The queue fingerprint includes that intent, so older checkpoints differ.
 *
 * 32: a hull sent with a mission's tender keeps its pace (#1594). A move
 * names the tender it was given with, and movement caps the hull's speed at
 * the tender's while the order stands, a queued leg included; the fingerprint
 * mixes the pace. A v31 file's escorts, in any of the five missions with an
 * escort rule, replay at their own speed and leave their tenders behind.
 *
 * 31: a burned canopy closes as slowly as it opened (#1425). A field the
 * cutters opened stayed open only while `burnedS` sat at full, so it shut on
 * the tick they left; it now stays open until the burn bleeds back to zero,
 * and the fingerprint mixes the latch that says so. A v30 file's canopies
 * replay open for up to six seconds longer.
 *
 * 30: a chase ends where the slot's picture ends (#1381). An ordered hull
 * that reaches a point no pass has shown its target at since drops the order
 * there, as a leg on a phantom does, and the fingerprint mixes whether the
 * chase point is heard. A v29 file's lost chases replay as ended, and its
 * checkpoints are hashes of a world without the flag.
 *
 * 29: a laid decoy holds its quieter figure (#1314). `ordnanceSystem` rewrote
 * every piece of ordnance's SIG from its kind each tick, so a screen laid at
 * 45 sounded at a countermeasure's 70 from its first tick; it now keeps the
 * figure each piece was launched at, and the fingerprint mixes that figure. A
 * v28 file's lays replay quieter, and its checkpoints are hashes of a world
 * without it.
 *
 * 28: an attack order is held to the firing table (#1247). An `attack` on a
 * contact the slot holds below Bearing, or no longer resolves, is refused,
 * and a hull chases the point its slot was shown rather than its target's own
 * position — a point the fingerprint now mixes beside the ordered target. A
 * v27 file's attacks on smudges and lapsed handles replay as refusals, and its
 * checkpoints are hashes of a world without the chase point.
 *
 * 27: a click is a point in the water (#1132). `move` and `attackMove` carry
 * the depth they were given, and floor-following is a move onto the ground
 * rather than an order of its own, so `followFloor` is gone from the stream. A
 * v26 file's floor toggles have no case here, and its moves replay as places
 * alone where the client that recorded them now sends a depth.
 *
 * 26: the fingerprint stops being a hand-kept list (#620). Every field of
 * `SimWorld` is now named on one of three unions at the foot of
 * `sim/stateHash.ts` — hashed, covered by something the hash already mixes, or
 * derived — and the build fails naming the field until it is. Deciding that
 * for the fields already there found four more that were on none of them: the
 * order queues, and the Standing Wave ledger's corridors and its two sets. The
 * hull's own `MoveOrder` and its ordered target went in beside the queue, for
 * the case the position would not have caught — a hull holding is going
 * nowhere this tick and still carries where it goes when released. A v25
 * file's checkpoints are hashes of a narrower world, for the reason v25 gives
 * about v24.
 *
 * 25: a resignation is a command (#620). The room resigns a slot on every
 * consented walk-out and every out-of-grace disconnect, and the balance
 * harness resigns too, but `Match.resign` recorded nothing — so a v24 file of
 * any match that ended in a concede or a drop holds a stream that plays on
 * with both commanders alive, and reports `divergedAtTick` for a determinism
 * failure that never happened. The same bump also widens the state hash over
 * Biomass, hazards, Drift Health and fauna behaviour, so a v24 file's
 * checkpoints are hashes of a narrower world and cannot be compared against a
 * v25 reader's.
 *
 * 24: the Commune sows (#576, docs/systems-flora.md §2). A new command in the
 * stream — forty-five seconds on station restoring a quarter of a canopy over
 * the two minutes after — so a v23 reader has no case for it, and a bed that
 * was sown replays as a bed that was not.
 *
 * 23: a bloom node is a bed (#568, docs/systems-flora.md §2). Bloom-share paid
 * a flat rate of nodules out of an authored position with no supply behind
 * it; now the map's garden nodes are seeded as full kelp fields — masking,
 * gripping and payable like any other — and the share is Biomass bounded by
 * what the bed regrows, scaled by the canopy standing. A v22 recording of any
 * map that authors a bloom diverges on tick one, because the water over the
 * gardens is a hazard it did not have.
 *
 * 22: thermal cutters take the canopy they open (#565,
 * docs/systems-flora.md §2). A Consortium hull standing in a kelp field has
 * always held it open and paid SIG for doing it; now the field also *loses
 * crop*, the hull banks 40% of what came off, and the region is charged for
 * all of it. A v21 recording diverges at the first Consortium hull to stand
 * in a bed, which on the Kelp Labyrinth is most of them.
 *
 * 21: a rendered creature is paid to whoever killed it (#560,
 * docs/systems-flora.md §5). `payBiomass` credited the *nearest* player
 * entity, which handed the loud navy the quiet one's kills and inverted
 * docs/bestiary.md §5's own claim about whose noise is paid for what it
 * attracts. Fauna now carry the slot of the last player damage — a gun, a
 * torpedo, a mine, a spore — and a creature nobody hurt pays nobody. The
 * commands in a v20 file are still legible; every Biomass figure they produce
 * is different, so a v20 recording diverges at its first rendered kill.
 *
 * 20: the Drift breeds and the kelp grows back (#554, docs/bestiary.md §6,
 * docs/systems-flora.md §3). A map's fauna were a fixed stock — one seeding
 * from the constructor, and `spawnsAllowed` read only at seed time — and are
 * now an income: the Drift replaces losses toward the complement it was
 * seeded with, at the rate §6's band table has always been written as, with
 * Strained water closed to megafauna and thinned for everything else. Kelp
 * beds regrow on the same bands. No new command, and no new field in the
 * file: a v19 recording is still legible and diverges at the first creature
 * the Drift puts back, which on a match that kills anything is inside the
 * first minute.
 *
 * 19: every navy opens in its own line hull (#509, docs/units.md, "The line
 * hulls, and the anchor"). `OPENING_ESCORT` no longer hands all four navies
 * two Corvettes: the Consortium opens with two Caissons, the Commune with two
 * Reeds, the Directorate with two Choristers and the Order with two Clarions
 * — a scout and a pair each, and what the pair is worth is the doctrine. The
 * commands in a v18 file are still legible, and every one of them would be
 * given to a different fleet from tick zero, so a v18 recording diverges at
 * its first checkpoint. No new
 * command: the wave's one hull with an effect, the Bower, works by standing
 * still and by being where it is, which are things a recording already says.
 *
 * 18: siege (#508, docs/systems-combat.md §9). Two commands a player did not
 * have — seeding a spore and singing — and three things that change what
 * existing play means: a weapon may now carry a second damage figure for
 * structures, a gun may be gated on standing still, and fauna weigh what they
 * hear by whether somebody sang near it. A v17 file replayed under these rules
 * would run the same commands into a different combat resolution and a
 * different Drift; it is refused on the grounds every bump before it was.
 *
 * 17: ordnance a recording can see for the first time (#507,
 * docs/systems-combat.md §5, §8). One command a player did not have — laying a
 * decoy from a magazine — and three things that change what existing ordnance
 * means: a magazine whose size is the hull's rather than the roster's, a
 * torpedo that keeps the solution it launched with instead of re-acquiring,
 * and a charge rack whose cooldown is the hull's. A v16 file replayed under
 * these rules would run the same commands into different weapons; it is
 * refused on the grounds every bump before it was.
 *
 * 16: a drive that can be cut, and a hull that pings itself (#506,
 * docs/systems-echo.md §5, §6). One command a player did not have — engine
 * off — and one thing that happens with no command at all: a picket's sonar
 * set fires on its own clock, so a v15 file replayed under these rules gains
 * transmissions its recording never contained. Both are visible to a hash: the
 * posture is a third state where there were two, and a ping now carries the
 * figures it was fired at rather than reading them from a constant. A v15 file
 * is refused on the grounds every bump before it was.
 *
 * 15: a hull in a hold (#501, docs/systems-echo.md §3). Two commands a
 * player did not have — embark and disembark — and a state a replayed hull
 * can be in that no v14 file can say: aboard a carrier, with no position of
 * its own, dying when it dies. The state hash walks carried hulls by their
 * carrier's ordinal, and a landing's twenty-second grant is hashed on its
 * clock. A v14 file carries none of it and would replay identically under
 * these rules; it is refused on the grounds every bump before it was.
 *
 * Still 14 after the roster's ground (#498): the opening kit is read from a
 * per-navy table that holds the same three hulls for all four navies, and a
 * phantom's kind is drawn from what the navy it impersonates could field
 * rather than from a hand list. The first changes nothing a recording can
 * see. The second draws the same dice on the same salts, so a phantom sits
 * where it sat and claims a different hull only on scattered ground, where a
 * kind decides nothing the simulation does — no order resolves a phantom,
 * and the commander reads a contact's bearing, not its class. A v14 file
 * replays identically, and the format still means what it meant.
 *
 * 14: four commands a player did not have (#435) — attack-move, stop, hold
 * position and a yard's rally point — and one field a replayed hull carries
 * for them, its posture. None of them appears in a v13 file, so a v13 file
 * replays *identically* under these rules; it is refused anyway, on the
 * grounds every bump before it was: the format now means something a v13
 * recording cannot say, and a reader that accepted both would be guessing
 * which. Replayed hulls also route around ground now (#431), and separation
 * lands its pushes through the same step check — a v13 recording on any map
 * with a plateau in a hull's way diverges at the first refused step.
 *
 * 13: replays carry the Drift Health the map opened on. docs/campaign.md §2
 * rule 5 lets a campaign mission start on ground an earlier mission wore down,
 * and that grid decides which regions admit fauna at all (`spawnsAllowed`), so
 * a v12 replay of a carried mission would seed a different Drift and diverge
 * at the first checkpoint. Null is a first visit, and every skirmish.
 *
 * 12: each navy carries the baseline Pressure Rating docs/systems-depth.md §3
 * publishes for it — Consortium 2, Commune 1, Directorate 3, Knights 2 — as a
 * floor on the hull's own rating. Directorate hulls are consequently rated
 * deeper and seated below the Shelf line rather than at 300 m, and the
 * commander no longer recalls its army for any contact near the Bastion, only
 * for one that has closed on it. Both change what happens on the first tick of
 * any match with those seats, so a v11 recording diverges immediately.
 *
 * 12, at the same time: the state hash includes the ground. Terrain became
 * writable mid-match (#197) — a mission beat can collapse a span — so a replay that reproduced
 * every hull perfectly while the arch fell on a different tick used to agree
 * at every checkpoint. It no longer does. The layout is unchanged; this bump
 * is about the rules, and a v11 file replayed under them would report a
 * divergence at its first checkpoint that is really its own age.
 *
 * Still 12 after `spent` (#380): a mission replay may now carry the cadre ids
 * the campaign had spent when it was played, so playback fields the same
 * short party. Optional and absent-is-empty, and that default is *correct*
 * for every v12 file recorded before the field existed — no roster was ever
 * spent then, so none is the party those files were played with. A layout
 * that gains a field whose absence reproduces the old match is not a new
 * format.
 *
 * 11: every hazard is staggered across its own dormancy. The head start each
 * site gets into its wait used to be scaled by the eruption's 55 s whatever
 * the kind, so a 100 s storm could never be seeded past 55 s and every storm
 * on a map began in the back half of its cycle. On `abyssal-rift-corridor` at
 * seed 1 the four storms move from 70 / 73 / 109 / 111 s to 36 / 41 / 106 /
 * 111 s — the stagger finally spanning the whole cycle. A v10 recording on any
 * map carrying a storm or a current diverges at its first hazard;
 * `ventfront-divide` carries only eruptions, whose dormancy *is* the 55 s, so
 * recordings on it are unaffected in substance and still refused, because a
 * replay that quietly means something else is worse than one that is refused.
 *
 * 11, at the same time: replays carry the mission they were played as, if
 * any. A mission's authored forces and its beat schedule are installed by the Match
 * constructor, so playback reproduces them from the id alone — but a v10
 * replay of a mission would reconstruct an empty map and diverge on the first
 * tick, and a v10 file cannot say which mission it was. The layout gained a
 * field; the rules gained a second way a match can start.
 *
 * 10: shallow water poisons the Directorate. Their hulls run at 80% speed
 * above the Shelf line and bleed unhealable hull down to 85% of max while they
 * stay there (docs/systems-depth.md §3). A v9 recording of a match with a
 * Directorate seat diverges the first time one of their units is above 400 m,
 * which — because a PR-1 hull is seated at 300 m — is tick zero.
 *
 * 9: the Drift has a depth. Creatures are seeded at their species' working
 * depth rather than a flat 300 m, pursue vertically within a band, and bite in
 * three dimensions; the Sounder ploughs through what it is committed to rather
 * than stopping at weapons range, grinding structures and large hulls along
 * the path it swept (docs/bestiary.md §4). Every v8 recording with fauna in it
 * diverges at the first creature that moves, which is the first tick.
 *
 * 8: kelp entanglement fields grip. A `kelp-entanglement` site is now the
 * first *permanent* hazard — no cycle, Active from the first tick — dragging
 * hulls by faction and hull size, adding SIG to anything moving through, and
 * opening only to a blast or to Bathyarch thermal cutters (docs/hazards.md
 * §4). A v7 recording on the Kelp Labyrinth diverges the first time anything
 * enters the maze core, which is immediately.
 *
 * 7: cold shock currents run. A `cold-shock` site is now a cycling hazard that
 * drifts hulls along an authored bearing, slows everything but the Knights,
 * adds SIG to anything driving against it, and freezes fauna while it flows
 * (docs/hazards.md §8). A v6 recording on the Kelp Labyrinth diverges the
 * first time anything crosses a current site; recordings on the other two maps
 * are unaffected in substance, but the format still moves, because a replay
 * that silently means something different is worse than one that is refused.
 *
 * 6: the thermocline is modelled. Detection between a hull above 1,100 m and
 * one below 1,300 m is multiplied by 0.3, and both ends inside the duct by
 * 1.2 (docs/systems-echo.md §3). Echo Marks gained the depth of the event and
 * no longer merge across the layer. The file layout is unchanged — every v5
 * recording is still readable as data — but a v5 match replayed under these
 * rules diverges the moment anything crosses 1,200 m, which on any authored
 * map is early.
 *
 * 5: ground stops hulls. Movement refuses a step into water that does not
 * admit the hull at its depth and slides it along the edge instead, and the
 * seabed holds a hull no deeper than the ground allows. The format is
 * unchanged; the maps are not, and a v4 recording replayed over authored
 * floors diverges the first time anything crosses a plateau.
 *
 * 4: separation resolves every neighbour of a hull rather than only the last,
 * seeds its coincident tie-break from match-local ids rather than process-
 * global entity ids, and positions are clamped to the map. The file layout is
 * unchanged — this bump is about the rules, not the format. A v3 recording
 * replayed under these rules diverges at its first crowded checkpoint, and
 * rejecting it names the real fault instead of reporting a determinism bug.
 *
 * 3: replays carry whether the Drift was populated.
 *
 * 2: replays carry the map they were played on.
 *
 * Version 1 replays cannot be upgraded, because the information is simply not
 * in them — a v1 replay was recorded on whatever `Terrain.demo()` was at the
 * time, and reproducing it on any other ground diverges at the first
 * checkpoint. Rejecting them is honest; silently replaying them on a default
 * map would produce a divergence report about determinism when the real fault
 * was the replay's own age.
 */
export const REPLAY_FORMAT_VERSION = 37;

/** `unit`, `node` and `structure` are match-local ids — see the note above. */
export type ReplayCommand =
  | {
      tick: number;
      type: 'move';
      slot: number;
      unit: number;
      x: number;
      y: number;
      queued: boolean;
      /** The depth the move was given (#1132); absent for a place alone. */
      depth?: number;
      fixedDepth?: boolean;
      /** The tender this hull was sent with, by local id (#1594); absent for its own pace. */
      pace?: number;
    }
  | { tick: number; type: 'depth'; slot: number; unit: number; depth: number }
  | {
      tick: number;
      type: 'attackMove';
      slot: number;
      unit: number;
      x: number;
      y: number;
      queued: boolean;
      depth?: number;
    }
  | { tick: number; type: 'stop'; slot: number; unit: number }
  | { tick: number; type: 'hold'; slot: number; unit: number; active: boolean }
  | { tick: number; type: 'rally'; slot: number; structure: number; x: number; y: number }
  | { tick: number; type: 'attack'; slot: number; unit: number; contact: number; queued: boolean }
  | { tick: number; type: 'torpedo'; slot: number; unit: number; contact: number }
  | { tick: number; type: 'noisemaker'; slot: number; unit: number }
  | { tick: number; type: 'layDecoy'; slot: number; unit: number }
  | { tick: number; type: 'seedSpore'; slot: number; unit: number; contact: number }
  | { tick: number; type: 'sing'; slot: number; unit: number }
  | { tick: number; type: 'sow'; slot: number; unit: number }
  | { tick: number; type: 'mine'; slot: number; unit: number }
  | { tick: number; type: 'depthcharge'; slot: number; unit: number; depth: number }
  | { tick: number; type: 'harvest'; slot: number; unit: number; node: number; queued: boolean }
  /** Board a carrier (#501). Both are match-local ids, like `harvest`'s two. */
  | { tick: number; type: 'embark'; slot: number; unit: number; carrier: number }
  /** Land a carrier's hold. `unit` is the carrier. */
  | { tick: number; type: 'disembark'; slot: number; unit: number }
  | { tick: number; type: 'throttle'; slot: number; unit: number; throttle: HarvestThrottle }
  | { tick: number; type: 'silent'; slot: number; unit: number; active: boolean }
  | { tick: number; type: 'engineOff'; slot: number; unit: number; active: boolean }
  | { tick: number; type: 'ping'; slot: number; unit: number }
  /**
   * The commander's one act — no unit, because an act is the commander's and
   * not a hull's (`MissionCommanderAbility` measures from an authored point).
   */
  | { tick: number; type: 'ability'; slot: number }
  | { tick: number; type: 'build'; slot: number; kind: StructureKind; x: number; y: number }
  | { tick: number; type: 'produce'; slot: number; structure: number; kind: UnitKind }
  | { tick: number; type: 'refit'; slot: number; structure: number; kind: RefitKind }
  /**
   * A slot leaves the match (#620). No unit and no target: resigning is a
   * commander's act on their own roster, like `ability`.
   *
   * The last mutating entry point on `Match` to arrive here, and the one that
   * matters most for what a replay is *for*: the room resigns a slot on every
   * consented walk-out and every out-of-grace disconnect, so this is how most
   * real matches end.
   */
  | { tick: number; type: 'resign'; slot: number };

/**
 * Every command type, as a value — so a test can assert that each one
 * round-trips instead of asserting it about the ones somebody listed.
 *
 * The list is held to the union by the `Exact<>` check below, which is the
 * same idiom that polices the wire (`packages/shared/src/wire.ts`) and is here
 * for the same reason: `resign` existed on `Match` for the life of the replay
 * system without a member here or a case in `applyCommand`, and nothing failed
 * (#620). Now a member added to the union and forgotten here is a build error,
 * a member here and not in the union is a build error, and one in both with no
 * dispatch is a build error at `applyCommand`'s `never`.
 */
export const REPLAY_COMMAND_TYPES = [
  'move',
  'depth',
  'attackMove',
  'stop',
  'hold',
  'rally',
  'attack',
  'torpedo',
  'noisemaker',
  'layDecoy',
  'seedSpore',
  'sing',
  'sow',
  'mine',
  'depthcharge',
  'harvest',
  'embark',
  'disembark',
  'throttle',
  'silent',
  'engineOff',
  'ping',
  'ability',
  'build',
  'produce',
  'refit',
  'resign',
] as const satisfies readonly ReplayCommand['type'][];

type Exact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : never) : never;

/** Every command type is in the list, and every listed type is a command. */
const _replayCommandTypesAreExhaustive: Exact<
  ReplayCommand['type'],
  (typeof REPLAY_COMMAND_TYPES)[number]
> = true;
void _replayCommandTypesAreExhaustive;

export interface ReplayPlayer {
  slot: number;
  faction: Faction;
}

export interface ReplayCheckpoint {
  tick: number;
  hash: number;
}

export interface Replay {
  version: number;
  seed: number;
  /**
   * The key the match's handles were minted under (#1959). A recorded order
   * names a handle, so playback under any other key refuses it and diverges.
   */
  handleKey: string;
  /** Id of the authored map, so playback starts from the same ground. */
  mapId: string;
  /** Whether the Drift was populated. Part of the setup, like the map. */
  fauna: boolean;
  /**
   * The authored mission, or null for a skirmish.
   *
   * Part of the setup in the same way the map is: a mission installs its own
   * forces and beats in the Match constructor, so the id is the whole of what
   * playback needs to rebuild them.
   */
  missionId: string | null;
  /**
   * Drift Health the map opened on — docs/campaign.md §2 rule 5 — or null for
   * the biome defaults. Part of the setup like `fauna`: it decides where the
   * Drift may be seeded, so playback needs it before the first tick.
   */
  driftCarry: number[] | null;
  /**
   * Cadre ids the campaign had spent when this mission was played, if any
   * (`MatchOptions.spent`). Part of the setup the way `missionId` is: the
   * Match constructor fields the party through it, so a replay of *Conclave*
   * played with the Third entered at the Rest has to seat five hulls, not
   * six, or it diverges at the first checkpoint. Omitted when empty, so a
   * replay of the same match stays byte-identical with one recorded before
   * the field existed.
   */
  spent?: string[];
  players: ReplayPlayer[];
  commands: ReplayCommand[];
  /**
   * Periodic state hashes. Playback compares against these, so a divergence
   * is reported at the tick it happened rather than at the end of the match.
   */
  checkpoints: ReplayCheckpoint[];
  /** Tick the recording stopped on. */
  finalTick: number;
}

/**
 * Collects a replay from a running match.
 *
 * `Match` owns this rather than the room, deliberately. The room is the
 * network boundary and sees requests; the sim sees commands, and knows the
 * tick each one landed on. Recording at the sim boundary means a replay can
 * never disagree with the match it came from about ordering.
 */
export class ReplayRecorder {
  private readonly commands: ReplayCommand[] = [];
  private readonly checkpoints: ReplayCheckpoint[] = [];
  private readonly players: ReplayPlayer[] = [];
  private readonly seed: number;
  private readonly handleKey: string;
  private readonly mapId: string;
  private readonly fauna: boolean;
  private readonly missionId: string | null;
  private readonly driftCarry: number[] | null;
  private readonly spent: readonly string[];
  private readonly checkpointInterval: number;
  /**
   * Negative infinity rather than -1 so the *first* call checkpoints tick 0.
   * A checkpoint at the start is worth having on its own: it proves both runs
   * began from the same world, which turns "the replay diverged" into "the
   * replay diverged somewhere after the opening", a much smaller haystack.
   */
  private lastCheckpointTick = Number.NEGATIVE_INFINITY;

  constructor(
    seed: number,
    handleKey: string,
    mapId: string,
    fauna: boolean,
    missionId: string | null = null,
    driftCarry: readonly number[] | null = null,
    spent: readonly string[] = [],
    checkpointIntervalTicks = 300
  ) {
    this.seed = seed;
    this.handleKey = handleKey;
    this.mapId = mapId;
    this.fauna = fauna;
    this.missionId = missionId;
    // Copied rather than held: the caller's array is the room's record of what
    // the client presented, and a replay must describe the world that was, not
    // whatever that reference becomes later.
    this.driftCarry = driftCarry === null ? null : [...driftCarry];
    // Sorted for `players`' reason: the set arrived from a client's storage in
    // whatever order it was written, and a replay of the same match should
    // not differ by it.
    this.spent = [...spent].sort();
    this.checkpointInterval = checkpointIntervalTicks;
  }

  addPlayer(slot: number, faction: Faction): void {
    if (this.players.some((p) => p.slot === slot)) return;
    this.players.push({ slot, faction });
  }

  record(command: ReplayCommand): void {
    this.commands.push(command);
  }

  /** Called once per tick by Match; hashes on the interval only. */
  maybeCheckpoint(tick: number, hash: () => number): void {
    if (tick - this.lastCheckpointTick < this.checkpointInterval) return;
    this.lastCheckpointTick = tick;
    this.checkpoints.push({ tick, hash: hash() });
  }

  finish(finalTick: number): Replay {
    return {
      version: REPLAY_FORMAT_VERSION,
      seed: this.seed,
      handleKey: this.handleKey,
      mapId: this.mapId,
      fauna: this.fauna,
      missionId: this.missionId,
      driftCarry: this.driftCarry === null ? null : [...this.driftCarry],
      ...(this.spent.length === 0 ? {} : { spent: [...this.spent] }),
      // Sorted so a replay of the same match is byte-identical regardless of
      // the order players happened to connect in.
      players: [...this.players].sort((a, b) => a.slot - b.slot),
      commands: [...this.commands],
      checkpoints: [...this.checkpoints],
      finalTick,
    };
  }
}

export interface ReplayResult {
  /** Hash of the world at the final tick. */
  finalHash: number;
  /** First checkpoint whose hash disagreed, if any. */
  divergedAtTick: number | null;
  /** The match, so callers can inspect the replayed world. */
  match: Match;
}

/**
 * Re-run a replay and report whether it still produces the match it recorded.
 *
 * `divergedAtTick` is the useful output: null means the replay reproduced,
 * and a tick number means determinism broke, there and not later.
 */
export function playReplay(replay: Replay, terrain?: Terrain): ReplayResult {
  if (replay.version !== REPLAY_FORMAT_VERSION) {
    throw new Error(`replay format ${replay.version} is not this build's ${REPLAY_FORMAT_VERSION}`);
  }

  // A mission resolves its own map, which is deliberately not in the public
  // catalogue `mapById` reads: a single-seat authored scenario is not an
  // archetype anybody can pick.
  const mission = replay.missionId === null ? undefined : missionById(replay.missionId);
  if (replay.missionId !== null && mission === undefined) {
    throw new Error(`replay was recorded on unknown mission "${replay.missionId}"`);
  }
  const map = mission === undefined ? mapById(replay.mapId) : missionMapById(mission.mapId);
  if (map === undefined) {
    throw new Error(`replay was recorded on unknown map "${replay.mapId}"`);
  }

  // `fauna` matters as much as the map: a match with animals in it and the
  // same match without are different matches. So does the spent roster: a
  // mission fielded five hulls is not the mission fielded six.
  const options = {
    seed: replay.seed,
    handleKey: replay.handleKey,
    fauna: replay.fauna,
    mission,
    driftCarry: replay.driftCarry,
    spent: new Set(replay.spent ?? []),
  };
  const match = new Match(map, terrain === undefined ? options : { ...options, terrain });
  // A mission seated itself and placed its own force in the constructor; the
  // recorder never wrote a roster for one, so this loop is simply empty there.
  for (const player of replay.players) match.addPlayer(player.slot, player.faction);

  // Commands are keyed by the tick they landed on; a tick may carry several.
  const byTick = new Map<number, ReplayCommand[]>();
  for (const command of replay.commands) {
    const bucket = byTick.get(command.tick);
    if (bucket === undefined) byTick.set(command.tick, [command]);
    else bucket.push(command);
  }

  const expected = new Map(replay.checkpoints.map((c) => [c.tick, c.hash]));
  let divergedAtTick: number | null = null;

  while (match.tick < replay.finalTick) {
    for (const command of byTick.get(match.tick) ?? []) applyCommand(match, command);

    const want = expected.get(match.tick);
    if (want !== undefined && divergedAtTick === null && hashWorld(match.world) !== want) {
      divergedAtTick = match.tick;
    }

    match.stepOnce();
  }

  return { finalHash: hashWorld(match.world), divergedAtTick, match };
}

function applyCommand(match: Match, command: ReplayCommand): void {
  // Translate match-local ids back into this world's entity ids.
  const eid = (local: number) => eidOfLocalId(match.world, local);

  switch (command.type) {
    case 'move':
      match.orderMove(
        command.slot,
        eid(command.unit),
        command.x,
        command.y,
        command.queued,
        command.depth,
        command.pace === undefined ? 0 : eid(command.pace),
        command.fixedDepth
      );
      break;
    case 'depth':
      match.orderDepth(command.slot, eid(command.unit), command.depth);
      break;
    case 'attackMove':
      match.orderAttackMove(
        command.slot,
        eid(command.unit),
        command.x,
        command.y,
        command.queued,
        command.depth
      );
      break;
    case 'stop':
      match.orderStop(command.slot, eid(command.unit));
      break;
    case 'hold':
      match.orderHold(command.slot, eid(command.unit), command.active);
      break;
    case 'rally':
      match.setRally(command.slot, eid(command.structure), command.x, command.y);
      break;
    case 'attack':
      match.orderAttackContact(command.slot, eid(command.unit), command.contact, command.queued);
      break;
    case 'torpedo':
      match.orderLaunchTorpedo(command.slot, eid(command.unit), command.contact);
      break;
    case 'noisemaker':
      match.deployNoisemaker(command.slot, eid(command.unit));
      break;
    case 'layDecoy':
      match.layDecoy(command.slot, eid(command.unit));
      break;
    case 'seedSpore':
      match.seedSpore(command.slot, eid(command.unit), command.contact);
      break;
    case 'sing':
      match.sing(command.slot, eid(command.unit));
      break;
    case 'sow':
      match.sow(command.slot, eid(command.unit));
      break;
    case 'mine':
      match.layMine(command.slot, eid(command.unit));
      break;
    case 'depthcharge':
      match.orderDepthCharge(command.slot, eid(command.unit), command.depth);
      break;
    case 'harvest':
      match.orderHarvest(command.slot, eid(command.unit), eid(command.node), command.queued);
      break;
    case 'embark':
      match.orderEmbark(command.slot, eid(command.unit), eid(command.carrier));
      break;
    case 'disembark':
      match.orderDisembark(command.slot, eid(command.unit));
      break;
    case 'throttle':
      match.setThrottle(command.slot, eid(command.unit), command.throttle);
      break;
    case 'silent':
      match.setSilentRunning(command.slot, eid(command.unit), command.active);
      break;
    case 'engineOff':
      match.setEngineOff(command.slot, eid(command.unit), command.active);
      break;
    case 'ping':
      match.activeSonar(command.slot, eid(command.unit));
      break;
    case 'ability':
      match.commanderAbility(command.slot);
      break;
    case 'build':
      match.build(command.slot, command.kind, command.x, command.y);
      break;
    case 'produce':
      match.produce(command.slot, eid(command.structure), command.kind);
      break;
    case 'refit':
      match.refit(command.slot, eid(command.structure), command.kind);
      break;
    case 'resign':
      match.resign(command.slot);
      break;
    default: {
      // Exhaustiveness, not defensive coding — there is no runtime path here.
      // A new member of `ReplayCommand` that nobody dispatched used to compile,
      // record, travel and be silently dropped by playback, which reports as a
      // determinism failure at the next checkpoint rather than as the missing
      // case it is. This is the wire rule (CLAUDE.md, "The wire") applied to
      // the replay stream: adding a command on one side only is a build error.
      const unhandled: never = command;
      void unhandled;
    }
  }
}
