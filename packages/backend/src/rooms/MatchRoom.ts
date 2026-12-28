/**
 * MatchRoom — the network boundary around one simulation.
 *
 * Responsibilities are kept narrow on purpose: translate client messages into
 * validated commands, drive the simulation clock, and fan resolved snapshots
 * out to the players who earned them. All game rules live in sim/.
 *
 * The room also owns the *lifecycle* around a match — lobby, play, result,
 * rematch (docs/tech-stack.md "Match lifecycle"). That is deliberately here rather than in
 * sim/: `Match` knows about hulls and sound, and nothing about sockets.
 */

// Imported from @colyseus/core: the `colyseus` meta-package is not a dependency,
// and was avoided before it was dropped. Under 0.15 it re-exported via
// __exportStar, which Node's static CJS export detection cannot see, so
// `import { Room } from 'colyseus'` failed at runtime under an unbundled ESM
// loader (the dev server) while working fine once bundled.
import {
  OnLeaveException,
  OnMessageException,
  Room,
  type AuthContext,
  type Client,
  type RoomException,
} from '@colyseus/core';
import {
  AiDifficulty,
  BLOOM_SHARE,
  Faction,
  FREE_WATER_DUEL_MAP_ID,
  FREE_WATER_MAP_ID,
  isFreeWaterMap,
  LIFECYCLE,
  MatchPhase,
  SIM,
  WIRE,
  driftCarryFrom,
  validDriftCarry,
  type DriftCarry,
  type EchoSnapshot,
  type MatchListingMetadata,
  encodeEcho,
  isValidClientMessage,
  worldRegionForSession,
  CLIENT_MSG,
  SERVER_MSG,
  type EchoWire,
  type ClientMessageName,
  type ClientMessages,
  type ServerMessageName,
  type ServerMessages,
} from '@echoes/shared';
import { AiSeat, briefingFor } from '../ai/seat.ts';
import { describeThrown, logFailure } from '../log.ts';
import { Match } from '../sim/match.ts';
import { DEFAULT_MAP_ID, mapById, missionMapById } from '../sim/maps/index.ts';
import type { MapDefinition } from '../sim/maps/types.ts';
import { freeWaterMap } from '../sim/maps/freeWaterSlice.ts';
import { missionById } from '../sim/missions/index.ts';
import { validateSpent } from '../sim/missions/roster.ts';
import type { MissionDefinition } from '../sim/missions/types.ts';
import type { MissionResolution } from '../sim/missions/runtime.ts';
import { isSimulated } from '../sim/systems/hazards.ts';
import { MatchState, PlayerState } from '../schema/MatchState.ts';
import {
  allocateSlot,
  canChooseFaction,
  defaultFaction,
  everyoneIsReady,
  type RosterEntry,
} from './lobby.ts';
import { roomAdmission } from './admission.ts';

/**
 * An AI seat's stand-in session id.
 *
 * Slot-derived rather than random so the same seat keeps the same id across a
 * rematch, and prefixed so nothing can mistake it for a socket: no client ever
 * holds one, so an AI row can never be commanded from the wire.
 */
const aiSessionId = (slot: number): string => `ai:${slot}`;

/** Options a room may be created with. `mapId` selects the authored map. */
export interface MatchRoomOptions {
  mapId?: string;
  /**
   * Run an authored mission instead of a skirmish (docs/campaign.md).
   *
   * Also a `filterBy` key on the room definition, so `joinOrCreate` can never
   * hand a mission player somebody else's running match, or drop a skirmish
   * player into a single-seat scenario.
   */
  missionId?: string;
  /**
   * Create the room unlisted and unmatchable — reachable only by its room id
   * (docs/tech-stack.md, "Finding a match").
   *
   * Ignored for a mission, which is private whatever anyone asks for.
   */
  private?: boolean;
  /**
   * Drift Health this map is already carrying, from the client's progression
   * record — docs/campaign.md §2 rule 5.
   *
   * The one thing a client presents that changes the world it is about to be
   * seated in, so it is the one option that is *validated* rather than
   * defaulted: `validDriftCarry` refuses a grid of the wrong length, a
   * non-finite value, or anything healthier than the ground opens at, and a
   * refused grid falls back to the biome defaults. Ignored outside a mission,
   * because §2 rule 5 is a rule about the campaign and a skirmish has no
   * record to have earned one.
   */
  driftCarry?: readonly number[];
  /**
   * Cadre ids the campaign has spent, as the client's record holds them
   * (docs/campaign.md §7 row 3; `progression/store.ts`, `spentCadre`). Read
   * only for a mission room, and bounded before it is believed — see
   * `validateSpent` for what the room can and cannot check about it, and why
   * the record living in the client's storage is the honest place for it.
   */
  spent?: string[];
}

interface MatchRoomMetadata extends MatchListingMetadata {
  missionId: string;
}

/**
 * What actually happened to a throw the room caught, for the log line.
 *
 * Colyseus's wrapper re-raises for six lifecycle methods and swallows for
 * everything else, so "caught" is the only word true of all of them, and the
 * clause after it is what a reader actually needs: a refused join is a room
 * doing its job and a thrown message handler is not. Written as a table
 * because the `never` at the foot is what fails the build if Colyseus ever
 * hands this hook a method name it does not know about.
 */
const outcomeOf = (
  methodName: Parameters<MatchRoom['onUncaughtException']>[1],
  midMatch: boolean
): string => {
  switch (methodName) {
    case 'setTimestep':
    case 'setFixedTimestep':
      // A torn world, so the room is over; see the hook's own comment.
      return 'ending this room';
    case 'onLeave':
      // Caught by `onLeave` itself rather than re-raised (#1244), with the
      // seat already released. Mid-match the hook ends the room too.
      return midMatch ? 'seat released, ending this room' : 'seat released';
    case 'onMessage':
      return 'message dropped';
    case 'onCreate':
    case 'onAuth':
    case 'onJoin':
    case 'onDrop':
    case 'onReconnect':
      // Re-raised by the wrapper, so the client is already being told. These
      // are how the room refuses an unknown mission or a full lobby, and they
      // were invisible in the server log until this hook existed.
      return 'reported to the caller';
    case 'onDispose':
    case 'setTimeout':
    case 'setInterval':
      return 'dropped';
    default: {
      const unreachable: never = methodName;
      return String(unreachable);
    }
  }
};

export class MatchRoom extends Room<{ state: MatchState; metadata: MatchRoomMetadata }> {
  maxClients = 4;

  /**
   * The world, once something has needed it; `null` until then (#1960).
   *
   * Built on first use rather than in `onCreate`, because creating a room
   * takes no account and no socket: a script that floods the matchmaker
   * reserves seats nobody takes, and a world built for each of those would be
   * tens of milliseconds apiece on the thread that steps every live match
   * (`docs/threat-model.md`, TM-002). The first join sends the map, which
   * reads the terrain, so a room is built when somebody arrives, and an
   * unjoined room is disposed after its seat reservation with nothing built.
   *
   * Everything that only *reports* on the room — `seed`, `onDispose`, the
   * exception hook — reads this field, never `match`: a log line or a report
   * lookup must not be what builds a world.
   */
  private built: Match | null = null;

  private get match(): Match {
    this.built ??= this.newMatch();
    return this.built;
  }

  private set match(match: Match) {
    this.built = match;
  }
  private map!: MapDefinition;
  /** The authored mission this room is running, or null for a skirmish. */
  private mission: MissionDefinition | null = null;
  /**
   * The spent roster this room was created with, validated once and kept for
   * the rematch: a rematch is the same tide replayed, and the campaign has
   * not un-spent anybody between attempts.
   */
  private spent: ReadonlySet<string> = new Set();
  private readonly slotBySession = new Map<string, number>();
  /** Live AI commanders, by slot. Rebuilt from the roster on every start. */
  private readonly aiSeats = new Map<number, AiSeat>();
  /**
   * How much of the ground's change log every connected client has been told
   * about. Room-wide rather than per-client because the delta is broadcast and
   * a client that joins mid-match gets the whole grid instead.
   */
  private sentGroundRevision = 0;
  /**
   * What each connected client has spent of its message budget, and when its
   * window opened (#628). Keyed by session and cleared on leave, so a room
   * that has run for an hour holds one entry per client in it rather than one
   * per client it has ever seen.
   */
  private readonly messageBudget = new Map<string, { windowStartMs: number; count: number }>();
  /**
   * The Drift Health this room's world opened on — docs/campaign.md §2 rule 5
   * — or null for the biome defaults.
   *
   * Held rather than consumed so a rematch starts on the same ground the first
   * attempt did, and updated at `endMission` so it stays the grid the player's
   * record now holds: the room and the record must not disagree about what
   * this water looks like.
   */
  private driftCarry: number[] | null = null;

  // --- The wire, typed ------------------------------------------------------
  //
  // Three wrappers, and they are the whole mechanism behind #489. Because the
  // name and the payload both come from the map in `@echoes/shared/wire`, a
  // message renamed or reshaped on one side of the socket stops compiling on
  // both — where before it compiled fine, travelled fine, and was silently
  // dropped by a room with no handler registered for it. They add nothing at
  // runtime; each is one call through to the Colyseus method it wraps.

  /**
   * Register a handler for one client message, payload type and all.
   *
   * Since #628 this is also the one place a payload is *checked*. The type
   * says what a well-behaved client sends; the socket carries whatever it is
   * handed, so the shape declared beside the payload in `wire.ts` is read here
   * and the handler downstream never sees a message that failed it. Before
   * this, thirty-nine `Number.isFinite` and `Array.isArray` lines were written
   * by hand across thirty-two handlers and nothing checked the line had been
   * written — which is exactly how #609's two holes arose.
   *
   * Two refusals, both silent, and the budget comes first. The temptation is
   * the other way round — why charge a client for a message that was never
   * going to be applied? — but a budget that only counts *well-formed*
   * messages bounds nothing: the cheapest flood to write is the malformed
   * one, and it would arrive for free. What is being bounded is what reaches
   * the room, so what reaches the room is what is counted.
   *
   * Silent because every other server-side refusal in this room is: a client
   * that is told which of its messages was rejected is being told something
   * about the room.
   */
  private onClientMessage<K extends ClientMessageName>(
    type: K,
    handler: (client: Client, message: ClientMessages[K]) => void
  ): void {
    this.onMessage(type, (client: Client, raw: unknown) => {
      // A message sent with no payload is the empty payload, and the two whose
      // fields are all optional are satisfied by it. The validator refuses
      // `undefined` itself rather than accepting it, so that the narrowing it
      // does is true; normalising is the caller's job and this is the caller.
      if (!this.withinMessageBudget(client)) return;
      const message: unknown = raw ?? {};
      if (!isValidClientMessage(type, message)) return;
      handler(client, message);
    });
  }

  /**
   * Has this client any of its message budget left?
   *
   * `WIRE.MAX_MESSAGES_PER_WINDOW` inside `WIRE.BUDGET_WINDOW_MS`, counted per
   * session. A fixed window rather than a rolling one, because the thing being
   * bounded is a script's sustained rate and the seam at a window edge lets
   * through one extra window's worth at worst — which is cheaper to reason
   * about, and much cheaper to keep, than a queue of timestamps per client.
   *
   * Wall clock rather than the simulation's tick, deliberately: this bounds
   * what arrives off the socket, which keeps running when the room is in its
   * lobby and has no tick to count.
   */
  private withinMessageBudget(client: Client): boolean {
    const now = Date.now();
    const spent = this.messageBudget.get(client.sessionId);
    if (spent === undefined || now - spent.windowStartMs >= WIRE.BUDGET_WINDOW_MS) {
      this.messageBudget.set(client.sessionId, { windowStartMs: now, count: 1 });
      return true;
    }
    spent.count += 1;
    return spent.count <= WIRE.MAX_MESSAGES_PER_WINDOW;
  }

  /** Send one message to one client. */
  private sendTo<K extends ServerMessageName>(
    client: Client,
    type: K,
    payload: ServerMessages[K]
  ): void {
    client.send(type, payload);
  }

  /** Send one message to everyone in the room. */
  private announce<K extends ServerMessageName>(type: K, payload: ServerMessages[K]): void {
    this.broadcast(type, payload);
  }

  override async onCreate(options?: MatchRoomOptions): Promise<void> {
    const study = freeWaterMap(options?.mapId, process.env.NODE_ENV);
    if (study !== null && options?.missionId) {
      throw new Error('Free Water cannot be combined with a mission.');
    }
    const requested = options?.missionId ?? '';
    this.mission = requested === '' ? null : (missionById(requested) ?? null);
    // A mission that does not resolve fails the room, and deliberately does not
    // take the map's fallback below. An unknown *map* can be swapped for the
    // default because the client asked for a skirmish and a skirmish is what it
    // gets — the map it actually got is sent on join. An unknown *mission* has
    // no such substitute: falling through would seat the player in a skirmish
    // on a mission-only map, with a briefing screen behind them, waiting on
    // orders that are never coming. Better a named error the shell can show.
    if (requested !== '' && this.mission === null) {
      throw new Error(`unknown mission: ${requested}`);
    }
    // A spent set the record could not have written fails the room the way an
    // unknown mission does, rather than seating a full party and pretending:
    // a client that sends one is not a client this room should be guessing
    // for. Absent is nothing spent, which is every skirmish and every mission
    // whose campaign has no attrition to carry.
    if (this.mission !== null && options?.spent !== undefined) {
      const spent = validateSpent(options.spent, this.mission);
      if (spent === null) throw new Error(`malformed spent roster for ${requested}`);
      this.spent = spent;
    }
    // An unknown id falls back to the default rather than failing the room:
    // a client asking for a map this build does not have should get a game,
    // and the map it actually got is sent on join either way.
    this.map =
      this.mission !== null
        ? missionMapById(this.mission.mapId)!
        : (study ?? mapById(options?.mapId ?? DEFAULT_MAP_ID) ?? mapById(DEFAULT_MAP_ID)!);
    // Validated before the world is built, and only for a mission: what
    // arrives here is a number the client chose.
    this.driftCarry = this.mission === null ? null : validDriftCarry(options?.driftCarry);
    // A map's spawn list is its player count — except a mission's, which has
    // one spawn and authors its other parties itself. A mission is not a lobby.
    this.maxClients = this.mission === null ? Math.min(this.maxClients, this.map.spawns.length) : 1;

    this.state = new MatchState();
    this.state.mapId = this.map.id;

    // Awaited rather than fired and forgotten, and this is why `onCreate` is
    // async: the matchmaker awaits `onCreate` before marking the room created,
    // so a privacy flag set here lands before anyone can be matched into it.
    // Set from a `void` call it would resolve a tick later, leaving a window in
    // which somebody's `joinOrCreate` could be handed a solo game.
    //
    // A mission is private whatever the client asked for: it seats one
    // commander and writes its own opposition, so it is nobody else's to join.
    if (this.mission !== null || study !== null || options?.private === true)
      await this.setPrivate(true);
    await this.publishListing();

    this.onClientMessage(CLIENT_MSG.move, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      // Shape is checked in `onClientMessage` against the table in `wire.ts`;
      // ownership is re-checked inside the sim, because the client is never
      // trusted to only send units it owns. The depth is range-checked there
      // too, and refuses the whole move when it is bad. One call for the
      // whole selection, because whether a hull keeps a tender's pace depends
      // on what else the move sends (#1594).
      this.match.orderMoves(
        slot,
        message.unitIds,
        message.x,
        message.y,
        message.queued === true,
        message.depth,
        message.fixedDepth === true
      );
    });

    this.onClientMessage(CLIENT_MSG.silent, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.setSilentRunning(slot, unitId, Boolean(message.active));
      }
    });

    this.onClientMessage(CLIENT_MSG.engineOff, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.setEngineOff(slot, unitId, Boolean(message.active));
      }
    });

    this.onClientMessage(CLIENT_MSG.depth, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        if (message.relative) this.match.offsetDepth(slot, unitId, message.depth);
        else this.match.orderDepth(slot, unitId, message.depth);
      }
    });

    this.onClientMessage(CLIENT_MSG.ping, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      this.match.activeSonar(slot, message.unitId);
    });

    // The commander's one act (docs/characters.md). No payload at all — the
    // act carries no unit, and a message that named one would be a client
    // choosing where the plateau's bell hangs.
    this.onClientMessage(CLIENT_MSG.ability, (client) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      this.match.commanderAbility(slot);
    });

    this.onClientMessage(CLIENT_MSG.attackMove, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.orderAttackMove(
          slot,
          unitId,
          message.x,
          message.y,
          message.queued === true,
          message.depth
        );
      }
    });

    this.onClientMessage(CLIENT_MSG.stop, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) this.match.orderStop(slot, unitId);
    });

    this.onClientMessage(CLIENT_MSG.hold, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.orderHold(slot, unitId, Boolean(message.active));
      }
    });

    this.onClientMessage(CLIENT_MSG.embark, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.orderEmbark(slot, unitId, message.carrierId);
      }
    });

    this.onClientMessage(CLIENT_MSG.disembark, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) this.match.orderDisembark(slot, unitId);
    });

    this.onClientMessage(CLIENT_MSG.rally, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const structureId of message.structureIds) {
        this.match.setRally(slot, structureId, message.x, message.y);
      }
    });

    this.onClientMessage(CLIENT_MSG.attack, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.orderAttackContact(slot, unitId, message.contactId, message.queued === true);
      }
    });

    this.onClientMessage(CLIENT_MSG.torpedo, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        // The handle is re-resolved per hull inside the sim: a contact one of
        // this player's units heard is a firing solution for all of them, and
        // a handle they were never issued resolves to nothing.
        this.match.orderLaunchTorpedo(slot, unitId, message.contactId);
      }
    });

    this.onClientMessage(CLIENT_MSG.noisemaker, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.deployNoisemaker(slot, unitId);
      }
    });

    this.onClientMessage(CLIENT_MSG.layDecoy, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      this.match.layDecoy(slot, message.unitId);
    });

    this.onClientMessage(CLIENT_MSG.seedSpore, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      this.match.seedSpore(slot, message.unitId, message.contactHandle);
    });

    this.onClientMessage(CLIENT_MSG.sing, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      this.match.sing(slot, message.unitId);
    });

    this.onClientMessage(CLIENT_MSG.sow, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) this.match.sow(slot, unitId);
    });

    this.onClientMessage(CLIENT_MSG.mine, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        // The per-player cap and the arming occupancy are both enforced in the
        // sim; a client spamming this gets one mine and a lot of noise.
        this.match.layMine(slot, unitId);
      }
    });

    this.onClientMessage(CLIENT_MSG.depthCharge, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        // Depth range and ownership are both re-checked inside the sim; an
        // out-of-range depth is refused there rather than clamped here.
        this.match.orderDepthCharge(slot, unitId, message.depth);
      }
    });

    this.onClientMessage(CLIENT_MSG.harvest, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.orderHarvest(slot, unitId, message.nodeId, message.queued === true);
      }
    });

    this.onClientMessage(CLIENT_MSG.throttle, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      for (const unitId of message.unitIds) {
        this.match.setThrottle(slot, unitId, message.throttle);
      }
    });

    this.onClientMessage(CLIENT_MSG.build, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      this.match.build(slot, message.kind, message.x, message.y);
    });

    this.onClientMessage(CLIENT_MSG.produce, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      this.match.produce(slot, message.structureId, message.kind);
    });

    this.onClientMessage(CLIENT_MSG.refit, (client, message) => {
      const slot = this.commandSlot(client);
      if (slot === undefined) return;
      this.match.refit(slot, message.structureId, message.kind);
    });

    // --- Lifecycle messages ------------------------------------------------

    // The esc menu's Resign (docs/ui-ux.md §9.5, #1588): the resignation a
    // walk-out makes, with the seat kept. `forfeit` releases the seat in the
    // same act, so its result has nobody to reach; this leaves the seat where
    // it is, and the loss is announced to it after the next Echo pass like any
    // other. A mission refuses it, because a mission concludes on its own
    // authored terms and `resolveVictory` is not one of them.
    this.onClientMessage(CLIENT_MSG.resign, (client) => {
      const slot = this.commandSlot(client);
      if (slot === undefined || this.mission !== null) return;
      this.match.resign(slot);
    });

    this.onClientMessage(CLIENT_MSG.faction, (client, message) => {
      if (this.state.phase !== MatchPhase.Lobby) return;
      // A mission pins the navy and seats no commanders: there is nothing here
      // to choose. Refused rather than quietly ignored, because the screen that
      // would send it never renders in a mission room.
      if (this.mission !== null) return;
      const player = this.state.players.get(client.sessionId);
      if (player === undefined) return;
      const faction = Math.trunc(message.faction);
      // Uniqueness is enforced here and nowhere else — see lobby.ts.
      if (!canChooseFaction(this.roster(), client.sessionId, faction)) return;

      player.faction = faction;
      // Changing your pick un-readies you. Otherwise "everyone is ready" could
      // be true of a roster nobody has looked at since it last changed.
      player.ready = false;
      this.sendTo(client, SERVER_MSG.assigned, { slot: player.slot, faction: player.faction });
    });

    this.onClientMessage(CLIENT_MSG.ready, (client, message) => {
      const player = this.state.players.get(client.sessionId);
      if (player === undefined) return;
      // Ready means "start" in the lobby and "rematch" after a result. Same
      // question, same flag, one code path — see PlayerState.ready.
      if (this.state.phase === MatchPhase.Playing) return;
      player.ready = message.ready !== false;
      this.startIfEveryoneIsReady();
    });

    this.onClientMessage(CLIENT_MSG.addAi, (client, message) => {
      if (this.state.phase !== MatchPhase.Lobby) return;
      if (this.mission !== null) return;
      // The crater's fight is two people's (docs/free-water-slice.md §9): the
      // commander was never written for ground with no economy to run.
      if (isFreeWaterMap(this.map.id)) return;
      if (!this.state.players.has(client.sessionId)) return;
      this.addAiSeat(message.difficulty);
    });

    this.onClientMessage(CLIENT_MSG.removeAi, (client, message) => {
      if (this.state.phase !== MatchPhase.Lobby) return;
      if (this.mission !== null) return;
      if (!this.state.players.has(client.sessionId)) return;
      const seat = this.state.players.get(message.sessionId);
      // Only an AI row: this must never become a kick button for a person.
      if (seat === undefined || !seat.isAi) return;
      this.releasePlayer(seat.sessionId);
      this.startIfEveryoneIsReady();
    });

    this.onClientMessage(CLIENT_MSG.aiDifficulty, (client, message) => {
      if (this.state.phase !== MatchPhase.Lobby) return;
      if (this.mission !== null) return;
      if (!this.state.players.has(client.sessionId)) return;
      const seat = this.state.players.get(message.sessionId);
      if (seat === undefined || !seat.isAi) return;
      const difficulty = Math.trunc(message.difficulty ?? AiDifficulty.Recruit);
      if (difficulty !== AiDifficulty.Recruit && difficulty !== AiDifficulty.Veteran) return;
      seat.difficulty = difficulty;
    });

    // Colyseus drives wall-clock; Match converts it into fixed steps itself.
    this.setTimestep((deltaMs) => this.update(deltaMs), 1000 / SIM.TICK_HZ);
  }

  /**
   * The slot allowed to issue a game command right now.
   *
   * Undefined outside a running match, which is the only reason this is not
   * just a map lookup: a queued-up "produce" fired during the lobby would
   * otherwise reach a `Match` that has not spawned anybody's base yet.
   */
  private commandSlot(client: Client): number | undefined {
    if (this.state.phase !== MatchPhase.Playing) return undefined;
    return this.slotBySession.get(client.sessionId);
  }

  /**
   * Republish what this room tells the world. Called wherever the roster
   * changes, because "two of four seats taken" stops being true the moment it
   * does — a listing that went stale would send players at rooms that are full.
   */
  private publishListing(): Promise<void> {
    const metadata: MatchRoomMetadata = {
      mapId: this.map.id,
      mapName: this.map.name,
      seats: this.maxClients,
      filled: this.state.players.size,
      missionId: this.mission?.id ?? '',
    };
    // Never allowed to fail a join or a leave: a listing is a convenience, and
    // a room that could not advertise itself is still a room people can play.
    return this.setMetadata(metadata).catch(() => {});
  }

  /** The roster, as the plain rows lobby.ts reasons over. */
  private roster(): RosterEntry[] {
    const rows: RosterEntry[] = [];
    this.state.players.forEach((player) => {
      rows.push({
        sessionId: player.sessionId,
        slot: player.slot,
        faction: player.faction as Faction,
        ready: player.ready,
        connected: player.connected,
        isAi: player.isAi,
      });
    });
    return rows;
  }

  /**
   * Seat a commander.
   *
   * It takes a slot and a navy exactly as a person does, and is marked ready
   * on arrival because there is nothing for it to wait for. Everything else
   * about it — what it can see, what it can order — is identical to a human
   * seat; see packages/backend/src/ai/types.ts.
   */
  private addAiSeat(difficulty?: AiDifficulty): void {
    const slot = allocateSlot(this.roster(), this.maxClients);
    if (slot === undefined) return;

    const seat = new PlayerState();
    seat.sessionId = aiSessionId(slot);
    seat.slot = slot;
    seat.faction = defaultFaction(this.roster());
    seat.isAi = true;
    seat.connected = true;
    seat.ready = true;
    seat.difficulty =
      difficulty === AiDifficulty.Veteran ? AiDifficulty.Veteran : AiDifficulty.Recruit;
    seat.name = `${seat.difficulty === AiDifficulty.Veteran ? 'Veteran' : 'Recruit'} ${slot + 1}`;
    this.state.players.set(seat.sessionId, seat);
    void this.publishListing();
    this.startIfEveryoneIsReady();
  }

  /**
   * The address a seat is held from, for `roomAdmission` (#1961).
   *
   * Colyseus resolves `context.ip` from `X-Real-IP` first, and `guardSockets`
   * (`src/http/sockets.ts`) has overwritten that header on every upgrade with
   * the address resolved past the trusted proxies only, so what arrives here
   * is not the client's to choose. Nothing is refused here: the check and the
   * hold are taken together in `onJoin`, where nothing can run between them.
   */
  override onAuth(_client: Client, _options: unknown, context: AuthContext): { address: string } {
    return { address: context.ip ?? 'unknown' };
  }

  override onJoin(client: Client, options?: { name?: string }): void {
    // A running room is locked, so joinOrCreate routes a late arrival to a
    // fresh one. This is the belt to that braces: a direct joinById to a room
    // mid-match is refused rather than dropped into a game already in progress.
    if (this.state.phase !== MatchPhase.Lobby) {
      throw new Error('This match has already started.');
    }
    const slot = allocateSlot(this.roster(), this.maxClients);
    if (slot === undefined) throw new Error('This match is full.');
    // Before the seat and before the map is sent, which is what builds the
    // world: a refused join costs the thread nothing (#1961). Every socket
    // reaches `onJoin` through `onAuth`, which names the address; a client
    // without one is a test harness calling `onJoin` directly. A static
    // `onAuth` (`@colyseus/auth`, say) would make Colyseus skip the instance
    // one, and this check with it: name the address there too.
    const address = (client.auth as { address?: unknown } | undefined)?.address;
    if (typeof address === 'string') {
      const refusal = roomAdmission.admit(this.roomId, client.sessionId, address);
      if (refusal !== null) throw new Error(refusal);
    }

    const player = new PlayerState();
    player.sessionId = client.sessionId;
    player.name = options?.name?.slice(0, 32) || `Commander ${slot + 1}`;
    player.slot = slot;
    player.faction = defaultFaction(this.roster());
    this.state.players.set(client.sessionId, player);
    this.slotBySession.set(client.sessionId, slot);
    void this.publishListing();

    if (this.mission !== null || this.map.id === FREE_WATER_MAP_ID) {
      // A mission pins the navy and seats no commanders, so there is nothing
      // to negotiate and no readiness question worth asking. The faction cards
      // never appear; this room goes straight from joined to playing.
      player.faction = this.mission?.playerFaction ?? Faction.Pelagia;
      player.ready = true;
    }

    this.sendMapData(client);
    this.sendTo(client, SERVER_MSG.assigned, { slot, faction: player.faction });
    if (this.mission !== null || this.map.id === FREE_WATER_MAP_ID) this.startIfEveryoneIsReady();
  }

  /**
   * A fresh match on this room's ground.
   *
   * A mission is installed by the `Match` constructor rather than here, so
   * that replay playback — which rebuilds a match the same way — gets the
   * authored forces and beats without the room being involved at all.
   */
  private newMatch(): Match {
    return this.mission === null
      ? new Match(this.map, isFreeWaterMap(this.map.id) ? { fauna: false } : {})
      : new Match(this.map, {
          mission: this.mission,
          fauna: this.mission.fauna,
          driftCarry: this.driftCarry,
          spent: this.spent,
        });
  }

  /**
   * Everything about the ground, which is public by definition — both
   * commanders are standing on it — and true before a match starts, so the
   * lobby can name and preview the map it is about to be played on.
   */
  private sendMapData(client: Client): void {
    // Terrain is public information — it is the map. Sent as the match opened
    // on it, with every write since: a client joining after a mission has
    // written the ground replays the writes, so a reconnection at 15:00 lands
    // on a map with the arch already down — on the noise seed the opening
    // ground hashes to, as every other client's does (#1496). The live grid
    // would hash to a new one and re-relieve the whole map. The revision it
    // carries is that client's cursor into the change log.
    //
    // A placed mission's ground also says which world region it stands in
    // (docs/world-map.md §7.1, #1460): the room names it, so the client never
    // chooses where a room's ground goes. Keyed on the mission, as the client's
    // look is, so Radicals on this same map names none; a skirmish room, with
    // no mission, by its map when that map is placed (#1529). Omitted rather
    // than sent empty, so every other room's terrain is what it always was.
    //
    // The map goes first: the client bakes the ground the moment it lands,
    // and the bake's stone scours trail away from the map's current source,
    // which the map's id names (docs/art-direction.md, #1573).
    const region = worldRegionForSession(this.mission?.id, this.map.id);
    const terrain = this.match.world.terrain;
    this.sendTo(client, SERVER_MSG.map, {
      id: this.map.id,
      name: this.map.name,
      idealUse: this.map.idealUse,
      widthM: this.map.widthM,
      heightM: this.map.heightM,
      // A map's spawn list is its player count, so this is how many seats the
      // room has — the number the lobby needs to grey out "add opponent".
      seats: this.map.spawns.length,
      // Marked so the client can draw an inert site as ground and leave the
      // simulated ones to the live hazard layer, rather than drawing both.
      // A garden is a bed of kelp like any other (`Match.seedBlooms`), so it
      // is listed as one: the client dresses a bed with its ground (#2366), and
      // learned of a garden only from the first snapshot's hazards before.
      hazards: [
        ...this.map.hazards.map((site) => ({ ...site, simulated: isSimulated(site.kind) })),
        ...(this.map.blooms ?? []).map(({ x, y }) => ({
          x,
          y,
          radiusM: BLOOM_SHARE.TEND_RADIUS_M,
          kind: 'kelp-entanglement' as const,
          simulated: true,
        })),
      ],
    });
    this.sendTo(client, SERVER_MSG.terrain, {
      ...terrain.serializeOpening(),
      revision: terrain.revision,
      ...(region === undefined ? {} : { region: region.id }),
      ...(terrain.revision === 0 ? {} : { changes: terrain.changesSince(0) }),
    });
  }

  /**
   * Per-match data: which entity ids the nodule fields have in *this* match,
   * and which slot and navy the client ended up commanding.
   *
   * Re-sent on every start and on every reconnection, because a rematch
   * rebuilds the world and the ids do not survive it.
   */
  private sendMatchData(client: Client): void {
    const player = this.state.players.get(client.sessionId);
    if (player === undefined) return;
    // Nodule fields are map data too — every commander has the same survey
    // charts. Depletion is never broadcast; see docs/economy.md.
    this.sendTo(client, SERVER_MSG.nodes, this.match.resourceNodes);
    this.sendTo(client, SERVER_MSG.assigned, { slot: player.slot, faction: player.faction });
    // The mission's standing orders, if there are any.
    //
    // `takeMissionView` is an *edge* — it fires when something moves — and a
    // client that was not connected for that edge cannot ask for it again. A
    // player who reloads mid-mission would otherwise be looking at an empty
    // orders panel until the next objective happened to change, which in the
    // Prologue's quiet first ten minutes is most of the mission. Gated on the
    // slot for the same reason the live send is: a mission view is resolved
    // for one observer and is not broadcast material.
    if (this.mission !== null && player.slot === this.mission.playerSlot) {
      const view = this.match.missionView;
      if (view !== null) this.sendTo(client, SERVER_MSG.mission, view);
      // And the court's reading, if it has already been given.
      //
      // `endMission` announces once, to whoever is connected at the tick the
      // court adjourns. A player inside the reconnection grace window at that
      // moment is not one of them — they dropped at 19:50, the mission closed
      // at 20:00 without them, and they come back to a phase of Ended with
      // nothing to show for twenty minutes of escorting. The result is held on
      // the match rather than only broadcast, so it can simply be re-sent.
      const resolution = this.match.missionOver;
      if (resolution !== null) {
        this.sendTo(client, SERVER_MSG.missionOver, {
          missionId: this.mission.id,
          outcome: resolution.outcome,
          epilogue: resolution.epilogue,
          objectives: resolution.objectives,
          scenes: resolution.scenes,
          driftCarry: this.driftResult(),
          ...(this.mission.attrition === true ? { spent: resolution.spent } : {}),
        });
      }
    }
  }

  /**
   * Start once nobody is being waited on.
   *
   * Disconnected players are not counted: a lobby whose fourth member closed
   * their tab should still be startable by the three who did not.
   */
  private startIfEveryoneIsReady(): void {
    if (!everyoneIsReady(this.roster(), LIFECYCLE.MIN_PLAYERS)) return;
    // The crater's fight starts with both its seats taken, never one commander
    // alone with an empty Bastion opposite (docs/free-water-slice.md §9).
    if (this.map.id === FREE_WATER_DUEL_MAP_ID && this.roster().length < this.maxClients) return;

    if (this.state.phase === MatchPhase.Ended) {
      // A rematch is a new world on the same ground with the same roster —
      // rebuilt rather than reset, because a Match owns an ECS world and
      // unwinding one in place is how stale entities survive into game two.
      // The new world builds fresh terrain, so the ground's change log starts
      // over too and every client is re-sent the whole grid below. The old
      // world is given back first, or its ids are spent for good (#1278).
      this.match.dispose();
      this.match = this.newMatch();
      this.sentGroundRevision = 0;
    }
    this.startMatch();
  }

  /**
   * Every person is asked again: ready was the answer to the last question.
   *
   * An AI seat stays ready. It waits on nobody and has no way to say so, and a
   * cleared one held the rematch until the room closed itself (#2345).
   */
  private clearVotes(): void {
    for (const player of this.state.players.values()) player.ready = player.isAi;
  }

  private startMatch(): void {
    const players = [...this.state.players.values()].sort((a, b) => a.slot - b.slot);
    // A rematch is a new world, so last match's commanders are holding entity
    // ids that no longer mean anything. They are rebuilt, never reused.
    this.aiSeats.clear();
    for (const player of players) {
      this.slotBySession.set(player.sessionId, player.slot);
      // A mission seated itself in the Match constructor, with its authored
      // force: `addPlayer` would hand the flight a Bastion, a Foundry and a
      // harvester it has no economy for.
      if (this.mission === null) this.match.addPlayer(player.slot, player.faction as Faction);
      if (player.isAi) {
        this.aiSeats.set(
          player.slot,
          new AiSeat(
            this.match,
            briefingFor(
              this.match,
              player.slot,
              player.faction as Faction,
              player.difficulty as AiDifficulty
            )
          )
        );
      }
    }

    this.clearVotes();
    this.state.phase = MatchPhase.Playing;
    this.state.winnerSlot = -1;
    this.state.tick = 0;
    this.gameOverSent = false;
    this.postMatchTimeout?.clear();
    this.postMatchTimeout = null;
    // Nobody joins a match in progress. Unlocked again only if the room
    // returns to a lobby, which today it does not — a rematch keeps its roster.
    // Not awaited, but never left unhandled (#1244): a networked driver can
    // refuse the listing write, and the rejection would reach the process's
    // `uncaughtException` hook. The room's own flag is set before that write,
    // and `onJoin` refuses a late arrival whatever the listing says.
    this.lock().catch(() => {});

    for (const client of this.clients) {
      // The whole grid, not a delta: a rematch is new ground, and a client
      // still holding the last match's collapsed arch would draw rock across a
      // map that no longer has any.
      this.sendMapData(client);
      this.sendMatchData(client);
    }
    this.announce(SERVER_MSG.phase, { phase: MatchPhase.Playing });
  }

  /**
   * A client dropped.
   *
   * In the lobby, that is simply a departure: the slot is freed and someone
   * else can take it. Mid-match it is not, because the fleet is still in the
   * water — see the grace window below.
   */
  override onDrop(client: Client): void {
    const player = this.state.players.get(client.sessionId);
    if (player === undefined) return;

    if (this.state.phase !== MatchPhase.Playing) {
      this.releasePlayer(client.sessionId);
      // Someone leaving may be the last thing a ready lobby was waiting on.
      this.startIfEveryoneIsReady();
      return;
    }

    player.connected = false;
    // Not awaited, as Colyseus's own examples write it, but never left
    // unhandled (#1218). A client that drops before acknowledging its join is
    // refused with a promise that is already rejected ("not joined"; a room
    // that is disposing answers the same way), and an unhandled rejection
    // reaches the process's `uncaughtException` hook, which disposes every room
    // on the box: #627's blast radius by another door. Colyseus calls
    // `onLeave` next in that case, and `onLeave` forfeits the seat.
    this.allowReconnection(client, LIFECYCLE.RECONNECT_GRACE_S).catch(() => {});
  }

  override onReconnect(client: Client): void {
    const returning = this.state.players.get(client.sessionId);
    if (returning === undefined) return;
    returning.connected = true;
    // A reloaded client has no terrain or match view, so rebuild the same
    // client-specific payloads that onJoin sends.
    this.sendMapData(client);
    this.sendMatchData(client);
    this.sendTo(client, SERVER_MSG.phase, { phase: this.state.phase });
    this.echoSent.delete(client.sessionId);
  }

  override onLeave(client: Client): void {
    // Caught here rather than left to the #627 wrapper, which re-raises for
    // `onLeave`, because one caller has no try/catch of its own: once a drop's
    // grace runs out, Colyseus calls this from `#_onAfterLeave` in a promise
    // nobody awaits, and a throw there reached the process's
    // `uncaughtException` hook and every room on the box (#1244). Returning
    // normally is also what lets Colyseus go on to free its own count of the
    // seat. The hook logs the throw and decides whether the room survives it.
    try {
      const player = this.state.players.get(client.sessionId);
      if (player === undefined) return;
      player.connected = false;

      if (this.state.phase !== MatchPhase.Playing) {
        this.releasePlayer(client.sessionId);
        this.startIfEveryoneIsReady();
        return;
      }

      // A consented departure or an expired reconnect grace period both abandon
      // the fleet. Neither may leave the opponent waiting on an empty roster.
      this.forfeit(client.sessionId);
    } catch (cause) {
      const error = cause instanceof Error ? cause : new Error(String(cause));
      this.onUncaughtException(
        new OnLeaveException<this>(error, error.message, client, undefined),
        'onLeave'
      );
    }
  }

  /** Give up a slot's match and clear its seat. */
  private forfeit(sessionId: string): void {
    const slot = this.slotBySession.get(sessionId);
    // The seat goes whether or not the resignation completes: a player who has
    // left must not read as one still seated, and `onLeave` contains the throw.
    try {
      if (slot !== undefined) this.match.resign(slot);
    } finally {
      this.releasePlayer(sessionId);
    }
  }

  /**
   * The delta channel's memory (#433): the last snapshot each client was sent
   * and its sequence, so the next one can be the difference. Dropped when the
   * seat is released, and on a reconnection — a reloaded page starts from
   * nothing and must be sent the whole snapshot, not a patch onto a state it
   * no longer holds.
   */
  private readonly echoSent = new Map<string, { seq: number; snapshot: EchoSnapshot }>();

  private echoWireFor(sessionId: string, snapshot: EchoSnapshot): EchoWire {
    const last = this.echoSent.get(sessionId) ?? null;
    const seq = (last?.seq ?? 0) + 1;
    const wire = encodeEcho(last?.snapshot ?? null, snapshot, seq);
    this.echoSent.set(sessionId, { seq, snapshot });
    return wire;
  }

  private releasePlayer(sessionId: string): void {
    roomAdmission.release(this.roomId, sessionId);
    this.slotBySession.delete(sessionId);
    this.echoSent.delete(sessionId);
    this.messageBudget.delete(sessionId);
    this.state.players.delete(sessionId);
    void this.publishListing();
  }

  /**
   * The match's seed, for a failure line (#1576); `null` before anybody's
   * arrival built a match. Server-side only: it reproduces the whole match, so no
   * client is ever sent it.
   */
  get seed(): number | null {
    return this.built === null ? null : this.built.seed;
  }

  override onDispose(): void {
    // First, and whatever else fails: a room that is going away holds nothing.
    roomAdmission.releaseRoom(this.roomId);
    // A room nobody joined never built a match, and one whose `onCreate`
    // refused an unknown mission could not: building one here would spend a
    // world on a room that is going away, or throw on top of the real error —
    // burying the one line that says what the client actually asked for.
    if (this.built === null) return;
    console.log(
      `[MatchRoom ${this.roomId}] disposed at tick ${this.match.tick}; ` +
        `worst Echo pass ${this.match.worstEchoPassMs.toFixed(3)} ms ` +
        `(budget ${SIM.ECHO_BUDGET_MS} ms); ` +
        `worst sim step ${this.match.worstStepMsCost.toFixed(3)} ms, ` +
        `of which physics ${this.match.worstPhysicsMsCost.toFixed(3)} ms ` +
        `(budget ${(1000 / SIM.TICK_HZ).toFixed(1)} ms)` +
        (this.mission === null
          ? ''
          : `; worst mission pass ${this.match.worstMissionMsCost.toFixed(3)} ms`)
    );
    // After the line above, which reads the world's tick (#1278).
    this.match.dispose();
  }

  /**
   * Contain an exception to this room instead of the process (#627).
   *
   * Colyseus gates its *entire* wrapping mechanism on this hook merely
   * existing — the constructor checks `this.onUncaughtException !== undefined`
   * and only then registers the wrappers — so defining it is what puts a
   * try/catch around all 32 message handlers, the 60 Hz simulation interval
   * and both post-match `clock` timers. Nothing else about the room changes,
   * and the wrapper is a try/catch rather than an inspection, so no per-message
   * work is added.
   *
   * Without it the throw escapes to the `process.on('uncaughtException')` that
   * Colyseus's own `registerGracefulShutdown` installs, which disposes every
   * room on the box and exits: one throw in one match ends every concurrent
   * one. A room is already the boundary this architecture claims — one network
   * edge around one simulation — and this is what makes the blast radius match
   * the claim.
   *
   * The cases are deliberately asymmetric:
   *
   * - **A handler throws: drop that message, keep the room.** Every other
   *   server-side refusal here is a silent `return` after a failed guard, and
   *   a throw is the same answer reached less tidily. Dropping is also
   *   reversible — a per-client throw counter can be layered on later — where
   *   ejecting the sender kicks a real player over a client-side bug.
   * - **The simulation step throws: end this room.** A step that threw
   *   part-way through a mutation leaves a half-advanced world and a state
   *   hash that certifies nothing (`sim/stateHash.ts`), so limping on produces
   *   a match whose divergence surfaces minutes later as something else
   *   entirely. Stopping is the honest answer, and it stops *before* the next
   *   tick rather than after the asynchronous disconnect settles.
   * - **A departure throws: free the seat, and end the room mid-match.**
   *   `onLeave` catches its own throw and reports it here (#1244). Mid-match
   *   its work is `Match.resign`, a world mutation, so the world is as torn
   *   as after a throwing step; in the lobby or after a result it is not.
   *
   * The room ends without announcing anything, and that is a decision rather
   * than an omission: an announcement would be a twelfth `SERVER_MSG` and a
   * new way a match can end, which moves docs/tech-stack.md "Match lifecycle"
   * first and is more than this patch. A closed socket is what a client
   * already handles for a server that went away.
   */
  override onUncaughtException(
    error: RoomException<this>,
    methodName:
      | 'onCreate'
      | 'onAuth'
      | 'onJoin'
      | 'onDrop'
      | 'onReconnect'
      | 'onLeave'
      | 'onDispose'
      | 'onMessage'
      | 'setTimestep'
      | 'setFixedTimestep'
      | 'setInterval'
      | 'setTimeout'
  ): void {
    // Both reads are defensive for the same reason `onDispose` guards `match`:
    // a throw out of `onCreate` happens before either exists, and a log line
    // that threw would bury the one error anybody wanted to read.
    const tick = this.built === null ? 'no match' : `tick ${this.built.tick}`;
    const phase =
      this.state === undefined ? 'no state' : (MatchPhase[this.state.phase] ?? 'unknown');
    const midMatch = this.state !== undefined && this.state.phase === MatchPhase.Playing;
    // The message name is the one fact that says which of the 32 handlers this
    // was, and it is only carried by the `onMessage` exception.
    const where =
      error instanceof OnMessageException ? `${methodName} ${String(error.type)}` : methodName;
    // Read through a cast rather than as `error.cause`: every one of these
    // exceptions passes the original to `super(message, { cause })`, but this
    // package compiles against `lib: ES2020` and `Error.cause` is ES2022, so
    // the property is there at runtime and absent from the type.
    const cause = (error as { cause?: unknown }).cause;
    // One structured line (#1576), tagged with the room and its seed so the
    // owner can find it beside a client's report and replay the match. The
    // summary keeps the sentence this line always was, for a reader without jq.
    logFailure({
      source: 'server',
      kind: where,
      // `?? null` because a room booted outside the matchmaker has no id, and
      // JSON would drop the key rather than say so.
      room: this.roomId ?? null,
      seed: this.seed,
      summary: `caught a throw in ${where} at ${tick}, phase ${phase}; ${outcomeOf(methodName, midMatch)}`,
      ...describeThrown(cause),
    });

    const torn =
      methodName === 'setTimestep' ||
      methodName === 'setFixedTimestep' ||
      (methodName === 'onLeave' && midMatch);
    if (!torn) return;

    // Cleared before the disconnect is awaited, because `disconnect()` only
    // clears the interval once its dispose has settled — and a torn world must
    // not be stepped again even once in the meantime.
    this.setTimestep();
    void this.disconnect();
  }

  /** Broadcast the result exactly once. */
  private gameOverSent = false;
  /** Live while a resolved match waits for a rematch that may never come. */
  private postMatchTimeout: { clear(): void } | null = null;

  private update(deltaMs: number): void {
    // The lobby and the result screen are not the match. Stepping through
    // either would give whoever loaded first a head start measured in however
    // long their opponent took to pick a navy.
    if (this.state.phase !== MatchPhase.Playing) return;

    const snapshots = this.match.update(deltaMs);

    // A mission concludes on its own authored terms rather than resolving a
    // winner, so it is a separate question from a skirmish's, below.
    if (!this.gameOverSent && this.match.missionOver !== null) {
      this.gameOverSent = true;
      this.endMission(this.match.missionOver);
    }

    if (snapshots === null) return;

    this.state.tick = this.match.tick;

    // Ground that changed on this tick (#197). A mission beat can collapse a
    // span, and a client still drawing the route that is no longer there is
    // worse than one drawing nothing: the player would be steering into rock
    // they can see is open. Broadcast rather than per-client because terrain
    // is public — both commanders are standing on it.
    const groundRevision = this.match.world.terrain.revision;
    if (groundRevision > this.sentGroundRevision) {
      this.announce(SERVER_MSG.ground, {
        revision: groundRevision,
        cells: this.match.world.terrain.changesSince(this.sentGroundRevision),
      });
      this.sentGroundRevision = groundRevision;
    }

    // Commanders observe on the same Echo tick a player's client does, from
    // the same per-slot snapshot. They get no extra pass and no extra data.
    for (const [slot, seat] of this.aiSeats) {
      const snapshot = snapshots.get(slot);
      if (snapshot !== undefined) seat.observe(snapshot);
    }

    // Drained once per tick, not once per client: a mission room seats one
    // player, but draining inside the loop would swallow the view for
    // everyone after the first if that ever stopped being true.
    const missionView = this.match.takeMissionView();
    const missionLines = this.match.takeMissionLines();

    for (const client of this.clients) {
      const slot = this.slotBySession.get(client.sessionId);
      if (slot === undefined) continue;
      const snapshot: EchoSnapshot | undefined = snapshots.get(slot);
      if (snapshot !== undefined)
        this.sendTo(client, SERVER_MSG.echo, this.echoWireFor(client.sessionId, snapshot));
      // Per-client rather than broadcast, even though a mission room seats one
      // player: "it is safe because of a config line" is not a guarantee, and
      // this is the channel carrying the only numbers the mission computes.
      if (missionView !== null && slot === this.mission?.playerSlot) {
        this.sendTo(client, SERVER_MSG.mission, missionView);
      }
      for (const line of missionLines) this.sendTo(client, SERVER_MSG.missionLine, line);
    }

    // A skirmish is over once everybody has been sent what ended it, which is at most a
    // fifth of a second after it did. A Bastion falls on whatever step it falls on, this
    // sends on one in twelve, and it sends nothing after a result: announced at once, the
    // loss that decided the match reached its owner one time in twelve (#2233). So it is
    // the result as of the pass just sent, and one that a later step of this same update
    // came to waits for the next.
    const result = this.match.resultLastPass;
    if (!this.gameOverSent && result !== null) {
      this.gameOverSent = true;
      this.endMatch(result.winnerSlot);
    }
  }

  /**
   * A mission ends without a winner, and says so.
   *
   * `winnerSlot` stays -1, because nobody was beaten: the count is whatever the
   * player earned. Both existing consumers of that field derive victory from
   * slot equality, so overloading it here would have the renderer announce an
   * evacuation as a conquest.
   */
  private endMission(resolution: MissionResolution): void {
    // Read before the room is told the match is over, and adopted as this
    // room's own carry: a rematch then opens on the ground this attempt left,
    // which is what the player's record now says about this water.
    const carried = this.driftResult();
    this.driftCarry = carried === undefined ? this.driftCarry : [...carried.health];
    this.aiSeats.clear();
    this.state.phase = MatchPhase.Ended;
    this.state.winnerSlot = -1;
    this.clearVotes();
    for (const client of this.clients) {
      this.sendTo(client, SERVER_MSG.missionOver, {
        missionId: this.mission!.id,
        outcome: resolution.outcome,
        epilogue: resolution.epilogue,
        objectives: resolution.objectives,
        // Sent on both paths, so a player who reconnected into an ended room
        // records the same scenes as one who never dropped.
        scenes: resolution.scenes,
        driftCarry: carried,
        // Only where the mission spends (`MissionDefinition.attrition`): a
        // hull lost on any other tide is nobody's business after the close,
        // and a payload that carried it would be a record that could keep it.
        ...(this.mission!.attrition === true ? { spent: resolution.spent } : {}),
      });
    }

    this.postMatchTimeout = this.clock.setTimeout(() => {
      if (this.state.phase === MatchPhase.Ended) this.disconnect();
    }, LIFECYCLE.POST_MATCH_S * 1000);
  }

  /**
   * The ground as this mission is leaving it — docs/campaign.md §2 rule 5.
   *
   * Public, and no new disclosure: the same grid is in every resolved snapshot
   * already (docs/bestiary.md §5 — the Drift's tell is light, not sound), so
   * what crosses here is a fact the player has been looking at all match, in a
   * form the record can keep. Undefined outside a mission, because a skirmish
   * has nowhere to carry it to.
   */
  private driftResult(): DriftCarry | undefined {
    if (this.mission === null) return undefined;
    // `driftCarryFrom`, not the raw snapshot: a region that recovered past the
    // opening value inside this match carries forward at the opening value,
    // because §2 rule 5 carries damage and never a surplus.
    return { mapId: this.map.id, health: driftCarryFrom(this.match.world.drift.snapshot()) };
  }

  private endMatch(winnerSlot: number): void {
    this.aiSeats.clear();
    this.state.phase = MatchPhase.Ended;
    this.state.winnerSlot = winnerSlot;
    this.clearVotes();
    this.announce(SERVER_MSG.gameOver, { winnerSlot });

    // A room whose match is over holds a slot on the server and answers no
    // useful question. It gets long enough for a rematch to be called, then
    // closes itself rather than lingering until the process restarts.
    this.postMatchTimeout = this.clock.setTimeout(() => {
      if (this.state.phase === MatchPhase.Ended) this.disconnect();
    }, LIFECYCLE.POST_MATCH_S * 1000);
  }
}
