/**
 * Colyseus connection wrapper.
 *
 * The client is a thin terminal: it sends intents and renders what the server
 * says it is allowed to see. It never simulates, and it never receives world
 * state it has not resolved — see packages/backend/src/rooms/MatchRoom.ts.
 *
 * On a solo page the same room runs in a worker and not on a server (#2515,
 * `soloClient.ts`), and this is no thicker a terminal to it there.
 */

import { Callbacks, Client, CloseCode } from '@colyseus/sdk';
import type { Decoder, MapSchema, Schema } from '@colyseus/schema';
import {
  // A value, not just a type: `pushLobby` names the phase an undecoded state
  // stands in for.
  MatchPhase,
  LIFECYCLE,
  FREE_WATER_DUEL_MAP_ID,
  FREE_WATER_MAP_ID,
  isFreeWaterMap,
  type AiDifficulty,
  type EchoSnapshot,
  type Faction,
  type GameOverPayload,
  type HarvestThrottle,
  type LobbyPlayerView,
  type MatchListing,
  type MissionResultPayload,
  type MissionView,
  type RefitKind,
  type ResourceNodeInfo,
  type StructureKind,
  type UnitKind,
  applyEchoWire,
  CLIENT_MSG,
  SERVER_MSG,
  type ClientMessageName,
  type ClientMessages,
  type ServerMessageName,
  type ServerMessages,
  type AssignedPayload,
  type GroundDeltaPayload,
  type MapPayload,
  type MissionLine,
  type TerrainMessage,
} from '@echoes/shared';
import { type JoinFailure, joinFailure, refusalSentence } from './failure.ts';
import { toListings } from './rooms.ts';
import { leaveReportRoom, setReportRoom } from './reports.ts';
import { SoloClient } from './soloClient.ts';
import { soloPage } from './soloPage.ts';
import { FREE_WATER_DUEL, FREE_WATER_SLICE } from '../game/freeWaterControls.ts';

/**
 * The wire payloads, re-exported.
 *
 * They live in `@echoes/shared` now (#489), so the room and this client
 * describe the same bytes with the same types instead of each keeping its own
 * idea of them. The re-export is not ceremony: ten files import
 * `TerrainPayload` from here and none of them has anything to do with the
 * socket — the seabed bake, the heightfield and the prop scatter want the
 * ground, and this is where they have always asked for it.
 */
export type {
  AssignedPayload,
  GroundDeltaPayload,
  MapPayload,
  MissionLine,
  TerrainMessage,
  TerrainPayload,
} from '@echoes/shared';

/**
 * The room's public facts: who is here, what they picked, and what the room is
 * doing. Everything in it is already broadcast in the Colyseus schema — this
 * is a plain-object mirror so React can re-render on it without holding a
 * live reference into the decoder's state.
 */
export interface LobbyView {
  phase: MatchPhase;
  mapId: string;
  /** -1 until a match resolves, and after one that left nobody standing. */
  winnerSlot: number;
  /**
   * Who holds `winnerSlot`, or held it before they left: a seat empties the
   * moment its commander goes, and who won does not change with it (#2442).
   * Null while nobody has won, and for a page that never saw the winner
   * seated: one reloaded during the match, and back after they had gone.
   */
  winner: LobbyPlayerView | null;
  players: LobbyPlayerView[];
}

/** Undoing one state callback subscription. */
type Unsubscribe = () => unknown;

/**
 * One seat, as the decoder holds it: only the public fields this client reads.
 */
interface MatchPlayerState extends Schema, LobbyPlayerView {}

/**
 * The half of the room's schema a lobby is a view of.
 *
 * Structural rather than the backend's `MatchState` class, because the client
 * never imports the server — and it deliberately names only the four things
 * `pushLobby` reads. The schema also carries `tick`, which advances five times
 * a second for the whole match; a subscription that could see it would push a
 * lobby view 300 times a minute to discover the roster had not moved, which is
 * what the `JSON.stringify` guard here used to be for.
 */
export interface MatchLobbyState extends Schema {
  /**
   * The SDK initially returns an empty Schema when the join handshake ends;
   * the first `ROOM_STATE` supplies the roster as well as these primitives.
   * The optional shape makes `attach` wait for that snapshot before iterating
   * players or subscribing to their changes.
   */
  phase?: MatchPhase;
  mapId?: string;
  winnerSlot?: number;
  players?: MapSchema<MatchPlayerState>;
}

/**
 * As much of a room as this client uses.
 *
 * The SDK's `Room` is one, and so is the room a solo page runs for itself
 * (`soloClient.ts`, #2515). Written out so that whatever is asked of the one
 * from here on, the compiler asks of the other.
 */
export interface MatchRoom {
  readonly roomId: string;
  readonly sessionId: string;
  /** Empty for a room that holds no seat for a page that has gone. */
  readonly reconnectionToken: string;
  readonly state: MatchLobbyState;
  /** Where the SDK's `Callbacks` finds the state it is asked to watch. */
  readonly serializer: { readonly decoder: Decoder<MatchLobbyState> };
  readonly connection: { readonly isOpen: boolean; close(code?: number): void };
  readonly reconnection: { maxRetries: number; minUptime: number; readonly retryCount: number };
  readonly onStateChange: {
    once(handler: (state: MatchLobbyState) => void): void;
    remove(handler: (state: MatchLobbyState) => void): void;
  };
  onMessage<Payload>(type: string, handler: (payload: Payload) => void): unknown;
  onError(handler: (code: number, message?: string) => void): unknown;
  onDrop(handler: () => void): unknown;
  onReconnect(handler: () => void): unknown;
  onLeave(handler: (code: number, reason?: string) => void): unknown;
  send(type: string, payload: unknown): void;
  leave(): Promise<unknown>;
}

/** Whoever opens a room: the SDK's `Client`, or a solo page's own. */
export interface RoomDoor {
  create(name: string, options: object): Promise<MatchRoom>;
  joinOrCreate(name: string, options: object): Promise<MatchRoom>;
  joinById(roomId: string, options: object): Promise<MatchRoom>;
  reconnect(token: string): Promise<MatchRoom>;
}

interface LobbyCallbacks {
  listen<K extends 'phase' | 'mapId' | 'winnerSlot'>(
    prop: K,
    callback: () => void,
    immediate?: boolean
  ): Unsubscribe;
  onChange(instance: MatchPlayerState, callback: () => void): Unsubscribe;
  onAdd(
    property: 'players',
    callback: (player: unknown, key: unknown) => void,
    immediate?: boolean
  ): Unsubscribe;
  onRemove(property: 'players', callback: (player: unknown, key: unknown) => void): Unsubscribe;
}

export type LobbyCallbacksFactory = (room: MatchRoom) => LobbyCallbacks;

export interface GameClientHandlers {
  /**
   * The ground, whole, with its revision and, for a placed mission, its
   * region: the opening ground, which `onGround` then brings to the revision
   * when the match has written it (#1496).
   */
  onTerrain(terrain: Omit<TerrainMessage, 'changes'>): void;
  /** Ground the match changed under the client's feet (#197). */
  onGround(cells: GroundDeltaPayload['cells']): void;
  onMap(map: MapPayload): void;
  onNodes(nodes: readonly ResourceNodeInfo[]): void;
  onAssigned(assigned: AssignedPayload): void;
  onEcho(snapshot: EchoSnapshot): void;
  onGameOver(payload: GameOverPayload): void;
  onLobby(view: LobbyView): void;
  /** The objectives, the locks and the debt, resent only when they change. */
  onMission(view: MissionView): void;
  onMissionLine(line: MissionLine): void;
  /** A mission concludes rather than resolving a winner; this is that. */
  onMissionOver(payload: MissionResultPayload): void;
  /**
   * `failure` is set only on an `error` from a join, and says whether the
   * server answered it (`failure.ts`); `detail` is then the sentence the
   * refusal is told in, or empty when nothing answered.
   */
  onStatus(status: ConnectionStatus, detail?: string, failure?: JoinFailure): void;
}

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'error' | 'closed';

/**
 * Where to dial when the caller names no endpoint.
 *
 * Three things this deliberately does not do, each of them a way the shipped
 * client used to be undiagnosable (#624) — and the failure is always the same
 * screen, because `listMatches` turns an unreachable server into the browser's
 * "not answering" line rather than an error:
 *
 * - **It does not hard-code a scheme.** A page served over `https:` may not
 *   open a `ws:` socket; the browser blocks it as active mixed content, and
 *   blocks the `http:` `/matchmake/` POST colyseus derives from the same URL
 *   too. So the scheme is the page's own.
 * - **It does not treat an empty `VITE_SERVER_URL` as a value.** A Dockerfile's
 *   `ENV VITE_SERVER_URL=$VITE_SERVER_URL` bakes `''` when the build argument
 *   is not passed, and `'' ?? x` does not fall through. `new Client('')` then
 *   reaches `new URL('')` and throws — at construction, in a default parameter,
 *   where nothing is catching.
 * - **It does not drop the port.** Colyseus's own default takes the page's port
 *   as well as its host, which on :8080 or :5173 dials the machine serving the
 *   client.
 *
 * A function rather than a module constant so the page's protocol is read when
 * a connection is made, not when this module is first imported.
 */
export function defaultEndpoint(): string {
  const configured = import.meta.env.VITE_SERVER_URL;
  if (configured !== undefined && configured !== '') return configured;
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${scheme}://${window.location.hostname}:3000`;
}

/**
 * Where a reconnection token is parked across a page reload.
 *
 * sessionStorage rather than localStorage, and deliberately: the token is a
 * bearer credential for one seat in one match. Per-tab and dying with the tab
 * is exactly its lifetime — a second tab must not be able to pick up the
 * first tab's fleet, and a token surviving until next week would only ever
 * resolve to a match that no longer exists.
 */
const TOKEN_KEY = 'echoes.reconnection';

/**
 * What the parked token is a seat *in* — a mission id, or `''` for a skirmish.
 *
 * A token names one room and the client cannot tell which by looking at it, so
 * without this a held skirmish token is redeemed on the way into the Prologue
 * and quietly delivers the skirmish instead: a briefing screen, then somebody
 * else's water. Stored beside the token and cleared with it.
 */
const TOKEN_MISSION_KEY = 'echoes.reconnection.mission';
const TOKEN_STUDY_KEY = 'echoes.reconnection.study';

/**
 * Storage throws in some privacy modes; a missing token is only a re-join.
 *
 * A solo page has no seat to park (#2515). One that is parked here anyway belongs
 * to a page with a server on the same site, in the same tab, and is that page's to
 * offer and to clear.
 */
function rememberToken(token: string | null, missionId = ''): void {
  if (soloPage()) return;
  try {
    if (token === null) {
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(TOKEN_MISSION_KEY);
      window.sessionStorage.removeItem(TOKEN_STUDY_KEY);
    } else {
      window.sessionStorage.setItem(TOKEN_KEY, token);
      window.sessionStorage.setItem(TOKEN_MISSION_KEY, missionId);
      window.sessionStorage.setItem(TOKEN_STUDY_KEY, FREE_WATER_SLICE ? FREE_WATER_MAP_ID : '');
    }
  } catch {
    // Nothing to do: the player re-joins instead of resuming.
  }
}

function recallToken(): string | null {
  if (soloPage()) return null;
  try {
    return window.sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * Whether this tab is still holding a seat it could resume. The title screen
 * reads this to decide whether to offer Resume; only `connect` can find out
 * whether the server is in fact still holding the other end.
 */
export function hasStoredSession(): boolean {
  return recallToken() !== null && storedStudyMatches();
}

function storedStudyMatches(): boolean {
  try {
    return (
      (window.sessionStorage.getItem(TOKEN_STUDY_KEY) === FREE_WATER_MAP_ID) === FREE_WATER_SLICE
    );
  } catch {
    return !FREE_WATER_SLICE;
  }
}

/**
 * The mission the held seat belongs to — `''` for a skirmish, `null` for no
 * seat at all. The shell reads this so its Resume entry sends the player back
 * to the match they were actually in rather than to a fresh skirmish.
 */
export function storedMissionId(): string | null {
  if (recallToken() === null) return null;
  try {
    return window.sessionStorage.getItem(TOKEN_MISSION_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * The open rooms, for the match browser (docs/tech-stack.md, "Finding a match").
 *
 * A module function rather than a `GameClient` method because it runs *before*
 * there is a match to be a client of, and it must not be the thing that opens a
 * socket: browsing is looking, not joining.
 *
 * The server's public listing endpoint filters locked, private and unlisted
 * rooms. A room that has not published valid metadata is dropped rather than
 * guessed at — a row that could not say which water it was on would be asking
 * the player to click and find out.
 */
export async function listMatches(
  endpoint: string = defaultEndpoint()
): Promise<MatchListing[] | null> {
  try {
    const { data: rooms } = await new Client(endpoint).http.get('/rooms/match');
    return toListings(rooms);
  } catch {
    // A server that is down is `null` rather than an error screen: the browser
    // also carries a code field and a host button, and neither of them stops
    // working because the listing endpoint did. Not `[]`, which the browser
    // reads as "nobody is playing" — a false sentence while the server is down
    // (docs/ui-ux.md §14, "When something fails").
    return null;
  }
}

export interface ConnectOptions {
  /** Commander name, sent on join. The server truncates and defaults. */
  name?: string;
  /** Which archetype to create, if this client ends up creating the room. */
  mapId?: string;
  /**
   * Join this specific room rather than matchmaking into one — the browser's
   * rows and the room-code field both land here.
   *
   * A room id is not a secret in the sense a token is: it is the *whole* of
   * what makes a private room reachable, which is exactly what a code is for.
   * The server still refuses a locked room and a full one.
   */
  roomId?: string;
  /**
   * Create a room rather than joining one, and whether the world may see it.
   *
   * `private` is unlisted and unmatchable, reachable only by its id. Solo uses
   * it because a solo game somebody else can be matched into is not a solo
   * game — which is what the old `joinOrCreate` path quietly allowed.
   */
  create?: 'public' | 'private';
  /**
   * Which authored mission to play, or absent for an ordinary skirmish.
   *
   * A mission room is a different room from a skirmish on the same water, so
   * the server filters on this alongside the map — see `connect`, which is
   * where the encoding of "no mission" is pinned down.
   */
  missionId?: string;
  /**
   * Whether a held seat should be redeemed. Omitted means yes — a reload is a
   * disconnection like any other. Explicitly false abandons the seat first:
   * the shell's "Solo game" must start a new match, not resurrect an old one.
   */
  resume?: boolean;
  /**
   * Drift Health this water is already carrying, from the progression record
   * — docs/campaign.md §2 rule 5.
   *
   * Consumed only when this client creates the room, like `mapId`: joining a
   * mission room somebody else opened takes the ground that room is already
   * standing on, and a mission room is single-seat and private anyway. The
   * server validates it and falls back to the biome defaults if it does not
   * hold, so a cleared browser is a first visit rather than an error.
   */
  driftCarry?: readonly number[];
  /**
   * Cadre ids the campaign has already spent, for a mission room to seat
   * around (docs/campaign.md §7 row 3). Read from the progression record by
   * the caller and handed in here, so this file stays what it is — a socket
   * with no opinion about the player's history — and sent only with a
   * `missionId`, because a skirmish has no roster to have spent.
   */
  spent?: readonly string[];
}

export class GameClient {
  private readonly client: RoomDoor;
  private readonly handlers: GameClientHandlers;
  private readonly callbacks: LobbyCallbacksFactory;
  private room: MatchRoom | null = null;
  /** The last Echo snapshot reconstructed, and its sequence (#433). */
  private echoLast: { seq: number; snapshot: EchoSnapshot } | null = null;
  /** Which room kind this client is in, so a parked token can be matched. */
  private missionId = '';
  /**
   * True once the player has deliberately left: the shell is told no more of a
   * drop or a return, and a room that comes back is left again (`giveBack`).
   */
  private leaving = false;
  /** The beat a live match's silence is counted on (`watchSignal`). */
  private signalWatch: ReturnType<typeof setInterval> | null = null;
  /** Seconds counted since the room last sent a snapshot. */
  private silentS = 0;
  /** True while this client has called a link lost whose socket is still open. */
  private stalled = false;
  /** The join under way, if any (`connect`). */
  private joining: Promise<void> | null = null;
  /** True once a held seat was asked for and nothing answered, until it is asked for again. */
  private seatUnanswered = false;
  /**
   * The schema subscriptions the lobby view is built from, and the per-seat
   * ones under them.
   *
   * Held so they can be undone: a listener belongs to one room's decoder, and
   * this client outlives its rooms — every reconnection attaches a new one.
   */
  private lobbyWatch: Unsubscribe[] = [];
  private readonly seatWatch = new Map<string, Unsubscribe>();
  private pendingLobbyState: {
    room: MatchRoom;
    listener: (state: MatchLobbyState) => void;
  } | null = null;
  /**
   * Every seat this room has shown, by slot, as last seen: where `LobbyView.winner`
   * comes from. Not the live roster, because the room tells of a result on the Echo
   * pass after the step that decided it, and the winner can leave in between. Never
   * thinned either: a room lets nobody in once it has started, so a slot that empties
   * after that is nobody else's.
   */
  private readonly seen = new Map<number, LobbyPlayerView>();

  /**
   * `client` is a seam only the headless tests use. The message-contract test
   * (#487) hands in a stand-in room, so `attach`'s wiring and every order this
   * class sends are verified without a socket, and a solo page's test (#2515)
   * hands in its own door over a worker it runs itself. Production calls this
   * with one or two arguments, and the page decides which door it gets.
   */
  constructor(
    handlers: GameClientHandlers,
    endpoint: string = defaultEndpoint(),
    client: RoomDoor = soloPage() ? new SoloClient() : new Client(endpoint),
    callbacks: LobbyCallbacksFactory = (room) => Callbacks.get(room)
  ) {
    this.client = client;
    this.handlers = handlers;
    this.callbacks = callbacks;
  }

  /**
   * Join, or resume a held seat. At most one join is in flight per client
   * (docs/world-map.md §7.6, "A load or join failure"): a call while one is
   * under way is answered by that join, so a Retry pressed twice, or a press
   * racing the first attempt, never takes two seats.
   */
  connect(options: ConnectOptions = {}): Promise<void> {
    if (this.joining !== null) return this.joining;
    const joining = this.join(options).finally(() => {
      if (this.joining === joining) this.joining = null;
    });
    this.joining = joining;
    return joining;
  }

  private async join(options: ConnectOptions): Promise<void> {
    this.seatUnanswered = false;
    this.handlers.onStatus('connecting');
    const mapId =
      options.mapId ??
      (typeof window === 'undefined'
        ? undefined
        : (new URLSearchParams(window.location.search).get('map') ?? undefined));
    if (isFreeWaterMap(mapId) && !FREE_WATER_SLICE) {
      this.handlers.onStatus(
        'error',
        'Free Water requires the development-only ?study=free-water entry.',
        'refused'
      );
      return;
    }
    // The study joins nothing but its own crater. A room code is the fight's
    // second door (docs/free-water-slice.md §9), and only the fight's.
    if (
      FREE_WATER_SLICE &&
      (mapId !== (FREE_WATER_DUEL ? FREE_WATER_DUEL_MAP_ID : FREE_WATER_MAP_ID) ||
        !!options.missionId ||
        (!!options.roomId && !FREE_WATER_DUEL))
    ) {
      this.handlers.onStatus(
        'error',
        'The Free Water study cannot join another map or mission.',
        'refused'
      );
      return;
    }
    // Always a string, and `''` for a skirmish. The server filters rooms on
    // this key, and Colyseus matches filter keys by equality — a client
    // sending `undefined` and one sending `''` would be asking for two
    // different rooms, which would quietly split the skirmish matchmaking
    // pool in half and give nobody an error to read.
    const wanted = options.missionId ?? '';
    this.missionId = wanted;
    // A reload is a disconnection like any other, and the server is still
    // holding the seat. Resuming it is tried first, and a refusal costs one
    // round trip — the ordinary path is the joinOrCreate below. A deliberate
    // new match abandons the seat instead, so a held token cannot hijack it.
    if (options.resume === false) rememberToken(null);
    const stored = recallToken();
    // Only a seat in the room the caller is asking for. A token is opaque, so
    // a mismatch cannot be discovered by redeeming it — the reconnect would
    // simply succeed and hand back the wrong match. Skipped rather than
    // cleared: the caller wants a different room, not the end of that seat,
    // and `attach` overwrites the token with the new room's anyway.
    if (stored !== null && storedMissionId() === wanted && storedStudyMatches()) {
      try {
        if (this.attach(await this.client.reconnect(stored))) {
          this.handlers.onStatus('connected');
        }
        return;
      } catch (error) {
        // Only an answer says the seat is gone (#2538). Until one comes the room
        // may still hold it, so the token stays, for Retry to ask with or for the
        // title after Back. A join made over it would take a seat in another
        // match, and leave this one's fleet to run out its grace.
        if (joinFailure(error) === 'unanswered') {
          this.seatUnanswered = true;
          this.handlers.onStatus('error', '', 'unanswered');
          return;
        }
        rememberToken(null);
      }
    }
    try {
      // Three doors, and the caller has already chosen which one. A room id is
      // the most specific and wins: it names a room, and matchmaking cannot
      // improve on that.
      if (options.roomId !== undefined && options.roomId !== '') {
        const name = options.name === undefined || options.name === '' ? undefined : options.name;
        if (this.attach(await this.client.joinById(options.roomId.trim(), { name }))) {
          this.handlers.onStatus('connected');
        }
        return;
      }
      // The shell passes the archetype in; `?map=<id>` stays honoured as the
      // fallback so a pasted URL (and the headless harness) still lands on the
      // right map. Either selects only when this client creates the room;
      // joining an existing room takes the map it is on, and the server sends
      // back which that was either way.
      const name = options.name === undefined || options.name === '' ? undefined : options.name;
      const joinOptions = {
        name,
        mapId,
        missionId: wanted,
        // Omitted rather than sent as undefined, so a skirmish's join request
        // is byte-identical to what it was before §2 rule 5 existed.
        ...(options.driftCarry === undefined ? {} : { driftCarry: options.driftCarry }),
        ...(options.create === undefined ? {} : { private: options.create === 'private' }),
        // Only into a mission room: the server reads it nowhere else, and an
        // array on a skirmish join would be a roster nobody asked about.
        ...(wanted !== '' && options.spent !== undefined ? { spent: [...options.spent] } : {}),
      };
      // `create` makes a room of its own rather than looking for one. Quick
      // match keeps `joinOrCreate` — picking a map is picking a queue, and that
      // is still the fastest way into a game with strangers.
      const joined = this.attach(
        options.create === undefined
          ? await this.client.joinOrCreate('match', joinOptions)
          : await this.client.create('match', joinOptions)
      );
      if (joined) this.handlers.onStatus('connected');
    } catch (error) {
      // An unanswered join has no reason worth showing: the SDK's text for it
      // is the browser's own ("Failed to fetch"), which tells a player nothing
      // the sentence does not. A refused one gets the sentence `failure.ts`
      // makes of it (docs/ui-ux.md §14, "When something fails").
      const failure = joinFailure(error);
      this.handlers.onStatus('error', failure === 'refused' ? refusalSentence(error) : '', failure);
    }
  }

  // --- The wire, typed ------------------------------------------------------
  //
  // Two wrappers, matching the three on the room's side (#489). Because the
  // name and the payload both come from the map in `@echoes/shared`, a message
  // renamed or reshaped on one side of the socket stops compiling on both —
  // where before it compiled fine, travelled fine, and was dropped by a room
  // with no handler registered for it, leaving a control that silently did
  // nothing. Neither adds anything at runtime.

  /** Handle one server message, payload type and all. */
  private handle<K extends ServerMessageName>(
    room: MatchRoom,
    type: K,
    handler: (payload: ServerMessages[K]) => void
  ): void {
    room.onMessage(type, handler);
  }

  /**
   * Send one intent, if there is a room to send it to.
   *
   * The optional call is the point as much as the types are: the shell's
   * buttons exist before the socket does, and an order given while
   * disconnected is a no-op rather than a crash.
   */
  private order<K extends ClientMessageName>(type: K, payload: ClientMessages[K]): void {
    this.room?.send(type, payload);
  }

  /**
   * Wire a room's messages up. Separate from connect() because a reconnection
   * produces a *different* Room object for the same seat, and it needs exactly
   * the same wiring.
   */
  private attach(room: MatchRoom): boolean {
    this.keepTrying(room);
    // A join that answers after the player left is a seat nobody is in: give
    // it straight back and wire none of its messages. Before #1458 its handlers
    // wrote into a view already destroyed; now a mission's view is the page's
    // world (worldView.ts), and the next session would be drawn on.
    if (this.leaving) {
      this.giveBack(room);
      return false;
    }
    this.unwatchLobby();
    this.seen.clear();
    this.room = room;
    setReportRoom(room.roomId);
    rememberToken(room.reconnectionToken, this.missionId);

    // A join after the match wrote the ground is sent the opening ground and
    // its writes (#1496): replayed here as the ground and then its delta, in
    // one task, so no frame draws the opening ground and every handler sees
    // the history arrive the way a player there from the start saw it.
    this.handle(room, SERVER_MSG.terrain, ({ changes, ...terrain }) => {
      this.handlers.onTerrain(terrain);
      if (changes !== undefined && changes.length > 0) this.handlers.onGround(changes);
    });
    // Ground that changed after the join payload was sent (#197). A mission
    // beat can collapse a span, and a client still drawing the route that is
    // no longer there is worse than one drawing nothing — the player would be
    // steering into rock they can see is open.
    this.handle(room, SERVER_MSG.ground, (payload) => this.handlers.onGround(payload.cells ?? []));
    this.handle(room, SERVER_MSG.map, (payload) => this.handlers.onMap(payload));
    this.handle(room, SERVER_MSG.nodes, (payload) => this.handlers.onNodes(payload));
    this.handle(room, SERVER_MSG.assigned, (payload) => this.handlers.onAssigned(payload));
    // The delta channel (#433): a keyframe, or a patch onto the snapshot
    // before it. A patch this client cannot apply — a gap, which can only be
    // a bug — is dropped and the next keyframe restores the picture; nothing
    // is ever guessed. Reset per room, because a reconnection is a fresh
    // client and the server sends it whole.
    this.echoLast = null;
    this.handle(room, SERVER_MSG.echo, (wire) => {
      this.hearSignal();
      const snapshot = applyEchoWire(this.echoLast, wire);
      if (snapshot === null) return;
      this.echoLast = { seq: wire.seq, snapshot };
      this.handlers.onEcho(snapshot);
    });
    this.handle(room, SERVER_MSG.gameOver, (payload) => this.handlers.onGameOver(payload));
    // The mission channel. Per-client rather than schema, because a mission's
    // objectives are resolved for one observer the way a detection is — see
    // packages/backend/src/rooms/MatchRoom.ts. `mission` arrives on change
    // only, so there is nothing here to throttle.
    this.handle(room, SERVER_MSG.mission, (payload) => this.handlers.onMission(payload));
    this.handle(room, SERVER_MSG.missionLine, (payload) => this.handlers.onMissionLine(payload));
    this.handle(room, SERVER_MSG.missionOver, (payload) => this.handlers.onMissionOver(payload));
    // Sent on start and on reconnection. The schema carries the phase too;
    // this is the edge-triggered version, for anything that must happen once.
    this.handle(room, SERVER_MSG.phase, () => this.pushLobby());
    this.watchLobby(room);
    room.onError((code, message) => {
      // The failure has its own words, and a stall counted under it would
      // replace them with a promise to re-acquire.
      this.unwatchSignal();
      this.handlers.onStatus('error', `${code}: ${message ?? ''}`);
    });

    room.onDrop(() => {
      if (this.leaving || room !== this.room) return;
      this.unwatchSignal();
      this.handlers.onStatus('reconnecting');
    });

    room.onReconnect(() => {
      if (this.leaving || room !== this.room) return;
      this.echoLast = null;
      this.parkNewToken(room);
      this.handlers.onStatus('connected');
      this.watchSignal(room);
      this.pushLobby();
    });

    room.onLeave((_code, reason) => {
      if (this.leaving || room !== this.room) return;
      this.unwatchLobby();
      this.unwatchSignal();
      this.room = null;
      leaveReportRoom(room.roomId);
      rememberToken(null);
      // A server's close carries nothing a player can use. A solo page's room
      // only ever ends over an error, whose text is theirs to quote: no log
      // anywhere else has it (docs/ui-ux.md §14, "When something fails").
      this.handlers.onStatus('closed', soloPage() ? reason : undefined);
    });

    this.watchSignal(room);
    this.pushLobby();
    return true;
  }

  /**
   * Have the SDK try for as long as the room may hold the seat (#2538,
   * docs/tech-stack.md "Reconnection").
   *
   * Left alone it gives up a seat that is still held: after fifteen tries, 56 s
   * where each fails at once, and at the first drop of a room joined less than
   * five seconds before. The end is told by a clock and not by a larger count,
   * because Chromium on Linux waits over two minutes on a try the network
   * swallows: enough tries for a line that refuses them would hold the overlay,
   * which has no button, for most of an hour on one that swallows them.
   *
   * The clock runs `STALL_DROP_S` past the grace, since the room counts its
   * grace from when it notices the drop itself. A room that can be reached
   * refuses the first try after that, and the SDK takes a refusal for the end.
   *
   * In the ready room and at a result the room holds no seat (`MatchRoom.onDrop`),
   * and the SDK's own limits stand, since a longer wait would be for nothing. Not
   * for a player who had readied, though: the last to ready may have begun the
   * match as the signal went, and the room holds a seat in that.
   */
  private keepTrying(room: MatchRoom): void {
    const { reconnection } = room;
    const { maxRetries, minUptime } = reconnection;
    const heldMs = (LIFECYCLE.RECONNECT_GRACE_S + LIFECYCLE.STALL_DROP_S) * 1000;
    let lostAt: number | null = null;
    // Each try that fails is a drop too, and straight after these handlers the
    // SDK (0.18.4) asks how old the room is and whether it has a try left.
    room.onDrop(() => {
      // Both undefined until the room's first patch, when it may well be a match.
      const { phase, players } = room.state;
      const between = phase === MatchPhase.Lobby || phase === MatchPhase.Ended;
      if (between && players?.get(room.sessionId)?.ready !== true) {
        Object.assign(reconnection, { maxRetries, minUptime });
        return;
      }
      lostAt ??= Date.now();
      const held = Date.now() - lostAt < heldMs;
      reconnection.maxRetries = held ? Infinity : reconnection.retryCount;
      reconnection.minUptime = 0;
    });
    room.onReconnect(() => {
      lostAt = null;
    });
  }

  /**
   * Park the token a reconnection brought, for the next page reload (#2537).
   *
   * The server issues a new token with every reconnection and honours no older
   * one. The SDK (0.18.4) calls `onReconnect` before it writes that token down,
   * so inside the handler `room.reconnectionToken` is still the one just spent.
   * It writes it later in the same call, which a microtask waits out. The guard
   * is asked again because a player who leaves in between has cleared the token.
   */
  private parkNewToken(room: MatchRoom): void {
    queueMicrotask(() => {
      if (this.leaving || room !== this.room) return;
      rememberToken(room.reconnectionToken, this.missionId);
    });
  }

  /**
   * Give a seat back, and again each time the SDK brings its room back (#2531,
   * docs/tech-stack.md "Reconnection").
   *
   * The SDK keeps no note of a leave. One sent down a dead line is lost, and
   * the retry that lands later puts this page back in a seat nobody is in, for
   * as long as its tab is open. The retry is not stopped here, because it is
   * also what carries the leave: without it the room holds the seat, and
   * whoever else is in the match waits, until the grace runs out.
   */
  private giveBack(room: MatchRoom): void {
    room.onReconnect(() => room.leave());
    // Only down an open socket: while a retry is dialling, a send throws.
    if (room.connection.isOpen) room.leave();
  }

  /**
   * Notice a link that has stalled with its socket still open (#2242,
   * docs/tech-stack.md "Reconnection").
   *
   * A socket reports a close, never a silence: a frozen server, or a network
   * that went away without a word, leaves it `OPEN` for minutes. Snapshots are
   * the heartbeat, because a live match owes every seat one five times a
   * second and has no pause. The ready room and the result owe none.
   *
   * Seconds are counted here rather than read off a clock. A page that was
   * frozen, or a laptop that was asleep, wakes to a clock that has jumped and
   * to snapshots still waiting in its queue, and one late beat is not a stall.
   */
  private watchSignal(room: MatchRoom): void {
    this.unwatchSignal();
    // A solo page's room is a worker beside it (#2515): no link to lose, and no
    // seat to come back to for letting go of it.
    if (soloPage()) return;
    this.signalWatch = setInterval(() => {
      if (room.state.phase !== MatchPhase.Playing) {
        this.hearSignal();
        return;
      }
      this.silentS += 1;
      if (this.silentS === LIFECYCLE.STALL_NOTICE_S) {
        this.stalled = true;
        this.handlers.onStatus('reconnecting');
      }
      // Still nothing: let go of the socket, by the door the SDK uses itself
      // when the browser goes offline. It announces the drop at once and
      // starts its retries. The server holds a retry until it has let go of
      // the old socket too, which `STALL_DROP_S` waits for. Waiting on the
      // old one here instead could be for ever, under an overlay with no way
      // out.
      if (this.silentS >= LIFECYCLE.STALL_DROP_S) {
        room.connection.close(CloseCode.MAY_TRY_RECONNECT);
      }
    }, 1000);
  }

  /** The room was heard from, or owes nothing: the count starts again. */
  private hearSignal(): void {
    this.silentS = 0;
    if (!this.stalled) return;
    this.stalled = false;
    this.handlers.onStatus('connected');
  }

  private unwatchSignal(): void {
    if (this.signalWatch !== null) clearInterval(this.signalWatch);
    this.signalWatch = null;
    this.silentS = 0;
    this.stalled = false;
  }

  /**
   * Watch the four things a lobby view is made of, and nothing else.
   *
   * Deliberately not `onStateChange`: that fires for every field in the
   * schema, `tick` included, so it ran five times a second for the length of
   * the match and the view had to be rebuilt and serialised to find out that
   * nothing a lobby cares about had moved. These are the fields themselves, so
   * a push means a change.
   *
   * A seat is watched twice over — once for arriving and leaving, and once for
   * what it does while it is here, since a commander picking a navy or
   * readying up changes the row rather than the roster.
   */
  private watchLobby(room: MatchRoom): void {
    const state = room.state;
    if (state.players === undefined) {
      const listener = (): void => {
        if (this.pendingLobbyState?.listener === listener) this.pendingLobbyState = null;
        if (room !== this.room) return;
        this.watchLobby(room);
        this.pushLobby();
      };
      this.pendingLobbyState = { room, listener };
      room.onStateChange.once(listener);
      return;
    }

    const callbacks = this.callbacks(room);
    const push = (): void => this.pushLobby();
    // Existing seats are wired here rather than through `onAdd`'s `triggerAll`,
    // which would announce each as an arrival. The attach or initial-state
    // callback pushes their shared lobby view once.
    state.players.forEach((player, key) =>
      this.seatWatch.set(key, callbacks.onChange(player, push))
    );
    this.lobbyWatch = [
      callbacks.listen('phase', push, false),
      callbacks.listen('mapId', push, false),
      callbacks.listen('winnerSlot', push, false),
      callbacks.onAdd(
        'players',
        (player, key) => {
          const sessionId = key as string;
          // Released before it is replaced, because a seat can be re-added
          // without being removed first: the decoder fires onRemove then onAdd
          // for a DELETE_AND_ADD, but only when it kept the previous value, and
          // A replaced key must release its previous field subscription before
          // the new value is watched.
          this.seatWatch.get(sessionId)?.();
          this.seatWatch.set(sessionId, callbacks.onChange(player as MatchPlayerState, push));
          push();
        },
        false
      ),
      callbacks.onRemove('players', (_player, key) => {
        const sessionId = key as string;
        this.seatWatch.get(sessionId)?.();
        this.seatWatch.delete(sessionId);
        push();
      }),
    ];
  }

  /**
   * Drop every subscription, because they belong to a room and not to this
   * client. A listener left on a decoder this client has let go of is a leak
   * that also pushes stale rosters upward, and this client reconnects.
   */
  private unwatchLobby(): void {
    if (this.pendingLobbyState !== null) {
      this.pendingLobbyState.room.onStateChange.remove(this.pendingLobbyState.listener);
      this.pendingLobbyState = null;
    }
    for (const undo of this.lobbyWatch) undo();
    this.lobbyWatch = [];
    for (const undo of this.seatWatch.values()) undo();
    this.seatWatch.clear();
  }

  /**
   * Mirror the room schema's lobby facts into a plain object.
   *
   * Nothing here asks whether the view changed: the subscriptions in
   * `watchLobby` are the answer, and a guard under them would only hide
   * whether they are right.
   */
  private pushLobby(): void {
    const state = this.room?.state;
    if (state === undefined || state.players === undefined) return;

    const players: LobbyPlayerView[] = [];
    // MapSchema iterates like a Map, and this is the whole roster — four
    // entries at most, so rebuilding it per change costs nothing.
    state.players.forEach((player) => {
      players.push({
        sessionId: player.sessionId,
        name: player.name,
        slot: player.slot,
        faction: player.faction,
        ready: player.ready,
        connected: player.connected,
        isAi: player.isAi,
        difficulty: player.difficulty,
      });
    });
    players.sort((a, b) => a.slot - b.slot);

    for (const player of players) this.seen.set(player.slot, player);
    const winnerSlot = state.winnerSlot ?? -1;

    this.handlers.onLobby({
      phase: state.phase ?? MatchPhase.Lobby,
      mapId: state.mapId ?? '',
      winnerSlot,
      winner: this.seen.get(winnerSlot) ?? null,
      players,
    });
  }

  /** This client's own seat, or null before the room has assigned one. */
  get sessionId(): string | null {
    return this.room?.sessionId ?? null;
  }

  /**
   * The room's id — the code a host hands somebody so they can join a private
   * match (docs/ui-ux.md §14). Null before a room has been joined, and on a
   * solo page (#2515), whose room nobody else can reach.
   */
  get roomId(): string | null {
    return soloPage() ? null : (this.room?.roomId ?? null);
  }

  // --- Lobby intents ---------------------------------------------------------

  /** Ask for a navy. Refused server-side if someone else already has it. */
  chooseFaction(faction: Faction): void {
    this.order(CLIENT_MSG.faction, { faction });
  }

  /** Ready up, or call a rematch — the server reads it as whichever applies. */
  setReady(ready: boolean): void {
    this.order(CLIENT_MSG.ready, { ready });
  }

  /** Seat a commander. It takes a slot and a navy exactly as a person does. */
  addAi(difficulty: AiDifficulty): void {
    this.order(CLIENT_MSG.addAi, { difficulty });
  }

  removeAi(sessionId: string): void {
    this.order(CLIENT_MSG.removeAi, { sessionId });
  }

  setAiDifficulty(sessionId: string, difficulty: AiDifficulty): void {
    this.order(CLIENT_MSG.aiDifficulty, { sessionId, difficulty });
  }

  // --- Intents -------------------------------------------------------------

  /**
   * Go there, at a depth when the click gave one (#1132): a click is a point in
   * the water (docs/ui-ux.md §9). The server decides whether that depth is on
   * the ground and follows it, and refuses one outside the column whole.
   */
  moveTo(
    unitIds: number[],
    x: number,
    y: number,
    queued = false,
    depth?: number,
    fixedDepth = false
  ): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.move, {
      unitIds,
      x,
      y,
      queued,
      ...(depth === undefined ? {} : { depth }),
      ...(fixedDepth ? { fixedDepth: true } : {}),
    });
  }

  /** Attack-move (#435): go there, and fight whatever is met on the way. */
  attackMoveTo(unitIds: number[], x: number, y: number, queued = false, depth?: number): void {
    if (unitIds.length === 0) return;
    this.order(
      CLIENT_MSG.attackMove,
      depth === undefined ? { unitIds, x, y, queued } : { unitIds, x, y, depth, queued }
    );
  }

  stop(unitIds: number[]): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.stop, { unitIds });
  }

  changeDepthBy(unitIds: number[], metres: number): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.depth, { unitIds, depth: metres, relative: true });
  }

  setHoldPosition(unitIds: number[], active: boolean): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.hold, { unitIds, active });
  }

  /** Board a friendly transport: the hulls close on it (docs/systems-echo.md §3). */
  embark(unitIds: number[], carrierId: number): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.embark, { unitIds, carrierId });
  }

  /** Land each transport's whole hold where it stands. */
  disembark(unitIds: number[]): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.disembark, { unitIds });
  }

  /** Where a yard sends the hulls it launches. */
  setRally(structureIds: number[], x: number, y: number): void {
    if (structureIds.length === 0) return;
    this.order(CLIENT_MSG.rally, { structureIds, x, y });
  }

  setSilentRunning(unitIds: number[], active: boolean): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.silent, { unitIds, active });
  }

  /**
   * Cut or restart the drive — the posture below Silent Running
   * (docs/systems-echo.md §6). The server owns the exclusivity: ordering this
   * clears Silent Running, and ordering Silent Running clears this, so the
   * client never has to send two messages to change one posture.
   */
  setEngineOff(unitIds: number[], active: boolean): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.engineOff, { unitIds, active });
  }

  /** The big red button. Cost is previewed in the HUD before this is called. */
  activeSonar(unitId: number): void {
    this.order(CLIENT_MSG.ping, { unitId });
  }

  /**
   * The commander's one authored act — docs/characters.md, and only in a
   * mission that grants one.
   *
   * No payload: the act carries no unit, and once-per-match is the server's
   * fact rather than this object's. The panel greys the button out when the
   * view says it is spent; a client that sent it anyway would simply be
   * refused, which is where that decision belongs.
   */
  commanderAbility(): void {
    this.order(CLIENT_MSG.ability, {});
  }

  /**
   * Give the match up and stay for the result — the esc menu's Resign
   * (docs/ui-ux.md §9.5). No payload: the seat is this connection's, and the
   * result arrives as any other does, on `gameOver`.
   */
  resign(): void {
    this.order(CLIENT_MSG.resign, {});
  }

  /**
   * Launch a torpedo at a heard contact — docs/systems-combat.md §5, §7.
   *
   * The same opaque handle an attack order uses, and for the same reason: it is
   * the proof this player resolved this emitter. The server re-checks the
   * resolution tier as well as the provenance, so a handle held on a Tier-1
   * smudge buys nothing.
   */
  launchTorpedo(unitIds: number[], contactId: number): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.torpedo, { unitIds, contactId });
  }

  /** Drop a noisemaker decoy. Aimed at nothing; heard by everything. */
  deployNoisemaker(unitIds: number[]): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.noisemaker, { unitIds });
  }

  /**
   * Lay one decoy from a hull's magazine — the screen, not the countermeasure
   * (docs/systems-combat.md §5). One hull at a time, because the magazine and
   * its interval are the hull's: a selection-wide order would silently drop
   * every lay but the first on each hull that was still spacing.
   */
  layDecoy(unitId: number): void {
    this.order(CLIENT_MSG.layDecoy, { unitId });
  }

  /**
   * Seed a structure with the Blight's strain — by handle, like a launch, so
   * the server can prove this slot resolved the wall it is touching.
   */
  seedSpore(unitId: number, contactHandle: number): void {
    this.order(CLIENT_MSG.seedSpore, { unitId, contactHandle });
  }

  /** Sing, at the hull's own position. Nothing to name and nothing to aim. */
  sing(unitId: number): void {
    this.order(CLIENT_MSG.sing, { unitId });
  }

  /**
   * Sow the bed these hulls are standing in — docs/systems-flora.md §2.
   *
   * No position and no target: a sowing is served where the hull already is,
   * and which navy may sow, and whether there is a bed under it, are the
   * server's questions. Unbound, like `sing` and `seedSpore`: the one-handed
   * layout in `bindings.ts` has no left-hand key left to give it.
   */
  sow(unitIds: number[]): void {
    this.order(CLIENT_MSG.sow, { unitIds });
  }

  /** Lay a mine at the hull's own position. Loud to lay, silent once laid. */
  layMine(unitIds: number[]): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.mine, { unitIds });
  }

  /** Drop a depth charge set to detonate at `depth`. Bombing water, not a contact. */
  dropDepthCharge(unitIds: number[], depth: number): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.depthCharge, { unitIds, depth });
  }

  /** Attack a heard contact, by its opaque per-observer handle. */
  attackContact(unitIds: number[], contactId: number, queued = false): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.attack, { unitIds, contactId, queued });
  }

  harvest(unitIds: number[], nodeId: number, queued = false): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.harvest, { unitIds, nodeId, queued });
  }

  setThrottle(unitIds: number[], throttle: HarvestThrottle): void {
    if (unitIds.length === 0) return;
    this.order(CLIENT_MSG.throttle, { unitIds, throttle });
  }

  build(kind: StructureKind, x: number, y: number): void {
    this.order(CLIENT_MSG.build, { kind, x, y });
  }

  produce(structureId: number, kind: UnitKind): void {
    this.order(CLIENT_MSG.produce, { structureId, kind });
  }

  /** Buy a fleet-wide refit at a yard (docs/systems-progression.md §2). */
  refit(structureId: number, kind: RefitKind): void {
    this.order(CLIENT_MSG.refit, { structureId, kind });
  }

  disconnect(): void {
    this.leaving = true;
    this.unwatchLobby();
    this.unwatchSignal();
    // Leaving on purpose is not something to resume from — and StrictMode's
    // double-mount in development would otherwise leave a stale token behind
    // that the next mount tries, and fails, to redeem. Going back from a seat
    // nothing answered for leaves no match, so the title still offers it.
    if (!this.seatUnanswered) rememberToken(null);
    if (this.room === null) return;
    leaveReportRoom(this.room.roomId);
    this.giveBack(this.room);
    this.room = null;
  }
}
