/**
 * The Second Chord 1, running — docs/mission-aptitude.md, against a live match.
 *
 * `missions.test.ts` reads the literal and holds every mission to the format's
 * own rules; this file holds *this* mission to its document. Four claims are
 * worth the simulation, and they are the mission:
 *
 * - **§4's table is the model's, not the document's.** Every distance the
 *   briefing quotes — 1,414 on the bow, 734 on the beam, 335 astern, and the
 *   sounding's 2,726 / 1,414 / 646 — is re-derived here from `detectionRatio`
 *   rather than copied. If a tuning constant moves, this file says so before a
 *   player finds out that Vrey's two numbers are wrong.
 * - **A party that does what the panel says takes six voices**, inside the
 *   thirty seconds, and the chord closes on its own terms rather than on the
 *   clock (§6, §8). One that points six hulls west is recalled with two in, and
 *   what is not taken by then is not taken (§5, #2649).
 * - **Silent Running loses the sounding** (§4). The button is present, unfenced
 *   and never struck, and this is the arithmetic arriving as a rule: a hull
 *   that runs silent to take a sounding quietly does not take it.
 * - **The gate breathes on a fixed metronome** (§9, §11): 400 m at the centre
 *   once every two minutes and 2,400 m once every two, with the openings on
 *   §9's own list and no variation anywhere in the sixteen minutes.
 *
 * A few drives, memoised. Nothing in any of them is chasing the player, which is
 * the mission.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  DIRECTIONAL_SIGNATURE,
  MissionOutcome,
  ObjectiveStatus,
  PROPAGATION_FACTOR,
  Biome,
  ResolutionTier,
  SIM,
  detectionRatio,
  tierFromRatio,
  type EchoSnapshot,
  type MissionView,
  type ObjectiveView,
} from '@echoes/shared';
import { Health, Velocity } from '../src/sim/components.ts';
import { Match } from '../src/sim/match.ts';
import { missionMapById } from '../src/sim/maps/index.ts';
import { CHORD_APTITUDE, type MissionLine } from '../src/sim/missions/index.ts';
import type { MissionDefinition } from '../src/sim/missions/types.ts';

const STEP_MS = 1000 / SIM.TICK_HZ;
const ECHO_TICK_INTERVAL = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);
const PLAYER = CHORD_APTITUDE.playerSlot;
const T = (minutes: number, seconds = 0): number => (minutes * 60 + seconds) * SIM.TICK_HZ;

/** §11 — crystal country everywhere, and the Seam. */
const PF_FIELDS = PROPAGATION_FACTOR[Biome.ResonanceField];
const PF_SEAM = PROPAGATION_FACTOR[Biome.AbyssalTrench];
/** §3, §5 — the survey's Cruiser, and the listener every distance is quoted against. */
const LISTENER_HYD = 65;

/**
 * The range at which a listener first reaches `tier` on an emitter of this
 * loudness, in this water — §4's table, computed rather than remembered.
 *
 * Bisected over the shipped `detectionRatio`, so it follows the model wherever
 * the model goes. A reference implementation of the *question* §4 asks, which
 * is the same argument `echo-parity.test.ts` makes about §8: the answer stays
 * meaningful when the tuning legitimately changes, because it changes with it.
 */
function rangeForTier(sig: number, pf: number, hyd: number, tier: ResolutionTier): number {
  let inside = 0;
  let outside = 20000;
  for (let i = 0; i < 60; i++) {
    const mid = (inside + outside) / 2;
    if (tierFromRatio(detectionRatio(sig, pf, mid, hyd)) >= tier) inside = mid;
    else outside = mid;
  }
  return inside;
}

/** Classification is the tier §5's tolerance is written against. */
const classifiedAt = (sig: number, pf = PF_FIELDS): number =>
  rangeForTier(sig, pf, LISTENER_HYD, ResolutionTier.Classification);

interface Run {
  outcome: MissionOutcome;
  epilogue: string;
  /** The objective readings, under the outcome's own line. */
  lines: string[];
  resolvedAtTick: number;
  /** Soundings completed, read off the objective panel's own counter. */
  sounded: number;
  survivors: number;
  /** Every line spoken during the run, in order — the say channel, drained. */
  spoken: MissionLine[];
  /** What the panel and the chart said, from each tick on that it changed. */
  views: MissionView[];
  /** Every tone that ended, and after how many of its seconds. */
  tones: { tick: number; heldS: number; ofS: number }[];
  /** The rows of the result card. */
  card: readonly ObjectiveView[];
}

/** A hull of the party, by the tag the literal seats it under. */
type Hulls = ReadonlyMap<string, number>;

/**
 * Drive the tuning party for as long as it takes, or until the tuning closes.
 *
 * Hulls are addressed by their authored start position rather than by index
 * into the snapshot: the party is six hulls that begin a few metres apart, and
 * matching them by where they were seated is the one mapping that cannot go
 * quietly wrong if the spawn order ever changes.
 */
function play(
  drive: (match: Match, tick: number, byTag: Hulls, view: MissionView | null) => void,
  mission: MissionDefinition = CHORD_APTITUDE
): Run {
  const map = missionMapById(CHORD_APTITUDE.mapId)!;
  const match = new Match(map, { mission, fauna: false, seed: 11 });
  const party = mission.parties.find((p) => p.slot === PLAYER)!;
  const byTag = new Map<string, number>();
  let survivors = 0;
  // The count comes off the panel the player was looking at; the close carries
  // the same rows (`missionCloseRows.test.ts`). Drained every tick and kept,
  // because the view is an edge rather than a state.
  let lastView: MissionView | null = null;
  const spoken: MissionLine[] = [];
  const views: MissionView[] = [];
  const tones: Run['tones'] = [];

  for (let tick = 0; tick <= T(16, 30); tick++) {
    const own = match.update(STEP_MS)?.get(PLAYER) as EchoSnapshot | undefined;
    if (own !== undefined) {
      survivors = own.units.length;
      for (const { tone } of own.selfEvents) {
        if (tone !== undefined) tones.push({ tick: own.tick, heldS: tone.heldS, ofS: tone.ofS });
      }
      if (byTag.size === 0) {
        for (const unit of party.units) {
          const seated = own.units.find(
            (u) => Math.hypot(u.x - unit.x, u.y - unit.y) < 1 && !byTag.has(unit.tag)
          );
          if (seated !== undefined) byTag.set(unit.tag, seated.id);
        }
      }
    }
    if (byTag.size === party.units.length) drive(match, tick, byTag, lastView);
    const view = match.takeMissionView();
    if (view !== null) views.push(view);
    lastView = view ?? lastView;
    spoken.push(...match.takeMissionLines());
    if (match.missionOver !== null) break;
  }

  const over = match.missionOver;
  assert.ok(over !== null, 'the tuning never closed');
  const chord = lastView?.objectives.find((o) => o.id === 'the-chord');
  const [reading, ...rest] = over.epilogue.split('\n');
  return {
    outcome: over.outcome,
    epilogue: reading ?? '',
    lines: rest.filter((line) => line.trim().length > 0),
    resolvedAtTick: match.world.tick,
    sounded: chord?.progress?.done ?? 0,
    survivors,
    spoken,
    views,
    tones,
    card: over.objectives,
  };
}

/** One click with one or more hulls in hand, on the ground there, as the room gives it. */
function click(match: Match, eids: number[], x: number, y: number, queued = false): void {
  match.orderMoves(PLAYER, eids, x, y, queued, match.world.terrain.floorAt(x, y));
}

const voiceOf = (id: string) => CHORD_APTITUDE.soundings!.find((sounding) => sounding.id === id)!;
/** Into the ring of a voice, with the hull that takes it. */
function into(match: Match, byTag: Hulls, id: string, queued = false): void {
  const { tag, x, y } = voiceOf(id);
  click(match, [byTag.get(tag)!], x, y, queued);
}

/** What the row reads at a tick, off the last view that reached the player by then. */
const rowAt = (run: Run, tick: number, id: string) =>
  run.views
    .filter((view) => view.tick <= tick)
    .at(-1)!
    .objectives.find((row) => row.id === id)!;
const marksAt = (run: Run, tick: number): string[] =>
  run.views
    .filter((view) => view.tick <= tick)
    .at(-1)!
    .markers.map(({ id }) => id);

/** §11 — the two rings on each far voice's way: past the picket, and where its hull turns. */
const TURNS: Record<string, readonly string[]> = {
  'the-drone': ['south-passage', 'drone-turn'],
  bass: ['north-passage', 'bass-turn'],
};
const markerOf = (id: string) => CHORD_APTITUDE.markers.find((marker) => marker.id === id)!;

/** §12's lines, done as they read: the minute each hull sets out on, and where it waits for it. */
const BY_THE_LINES: readonly (readonly [number, (match: Match, byTag: Hulls) => void])[] = [
  [T(0, 5), (match, byTag) => into(match, byTag, 'descant')],
  ...(
    [
      [1, ['tenor', 'treble']],
      [3, ['the-drone']],
      [5, ['bass']],
      [7, ['alto']],
    ] as const
  ).flatMap(([minute, voices]): [number, (match: Match, byTag: Hulls) => void][] => [
    [
      // A quarter of a minute on the way, and the first two go as soon as Descant is in.
      T(minute) - T(0, minute === 1 ? 14 : 20),
      (match, byTag) => {
        const eids = voices.map((id) => byTag.get(voiceOf(id).tag)!);
        const { x, y } = markerOf('the-wait');
        click(match, eids, x, y);
      },
    ],
    ...voices.map((id, i): [number, (match: Match, byTag: Hulls) => void] => [
      T(minute, 1 + 2 * i),
      (match, byTag) => {
        const way = TURNS[id] ?? [];
        way.map(markerOf).forEach(({ x, y }, leg) => {
          click(match, [byTag.get(voiceOf(id).tag)!], x, y, leg > 0);
        });
        into(match, byTag, id, way.length > 0);
      },
    ]),
  ]),
  [
    T(1, 50),
    (match, byTag) =>
      click(match, [byTag.get('corvette-one')!, byTag.get('corvette-two')!], 4500, 450),
  ],
];

/** The same lines up to a tick, in the order of their hours. */
function following(until = Infinity): (match: Match, tick: number, byTag: Hulls) => void {
  const due = BY_THE_LINES.filter(([tick]) => tick < until).sort(([a], [b]) => a - b);
  return (match, tick, byTag) => {
    while (due[0] !== undefined && due[0][0] <= tick) due.shift()![1](match, byTag);
  };
}

let tunedRun: Run | null = null;
function tuned(): Run {
  tunedRun ??= play(following());
  return tunedRun;
}

/** §5's tally, by tier, which a test may fill: the survey's ears would take half a minute to. */
const tallyOf = (match: Match): number[] =>
  (match as unknown as { missionRuntime: { exposedByTier: number[] } }).missionRuntime
    .exposedByTier;
const everybodyHome = (match: Match, byTag: Hulls): void =>
  click(match, [...byTag.values()], 4450, 500);

/**
 * The chord's line obeyed as it reads, each time it changes, by a reader who knows nothing else: so
 * many seconds over it, as many between two hulls it names at once, and so long in each ring on a
 * way of several before the next is clicked. Clicks fall anywhere in the rings. *Send it on* is an
 * order like any other: it passed for a remark until the third review, and who obeyed it was recalled
 * (#2649). `first` is done before anything is read, and nothing is read before `fromTick`. Returns the
 * run and what was read.
 */
function read(
  {
    lateS,
    apartS,
    restS = 3,
    fromTick = 0,
  }: { lateS: number; apartS: number; restS?: number; fromTick?: number },
  seed = 1,
  first: readonly [number, string, string][] = []
) {
  let random = seed;
  const roll = (): number => (random = (random * 16807) % 2147483647) / 2147483647;
  const said: { tick: number; gloss: string }[] = [];
  let due: { at: number; act: () => void }[] = [];
  /** A way of several rings under way: the hull, what is left of it, and how long it has lain still. */
  const ways = new Map<string, { left: string[]; stillS: number }>();
  const sentTo = new Map<string, string>();
  const opening = [...first];
  const run = play((match, tick, byTag, view) => {
    const gloss = view?.objectives.find(({ id }) => id === 'the-chord')!.gloss;
    if (gloss === undefined) return;
    const soon = (at: number, act: () => void): void => void due.push({ at, act });
    const hull = (ordinal: string): number => {
      const unit = CHORD_APTITUDE.parties
        .find(({ slot }) => slot === PLAYER)!
        .units.find(({ callsign }) => callsign === `The ${ordinal}`)!;
      return byTag.get(unit.tag)!;
    };
    const to = (ordinal: string, name: string, queued = false): void => {
      sentTo.set(ordinal, name);
      const { x, y, radiusM } = CHORD_APTITUDE.markers.find(
        (marker) => marker.name!.toLowerCase() === name.toLowerCase()
      )!;
      const [turn, out] = [roll() * 2 * Math.PI, Math.sqrt(roll()) * radiusM];
      click(match, [hull(ordinal)], x + Math.cos(turn) * out, y + Math.sin(turn) * out, queued);
    };
    while (opening[0] !== undefined && opening[0][0] <= tick) {
      const [, ordinal, place] = opening.shift()!;
      to(ordinal, place);
    }
    if (tick < fromTick) return;
    if (tick % SIM.TICK_HZ === 0) {
      for (const [ordinal, way] of ways) {
        const eid = hull(ordinal);
        const moves = Math.hypot(Velocity.x[eid]!, Velocity.y[eid]!) > 1;
        way.stillS = moves ? 0 : way.stillS + 1;
        if (way.stillS <= restS) continue;
        to(ordinal, way.left.shift()!);
        way.stillS = -2;
        if (way.left.length === 0) ways.delete(ordinal);
      }
    }
    if (gloss !== said.at(-1)?.gloss) {
      said.push({ tick, gloss });
      due = [];
      const kept = /^Keep (.*) at the waiting place/.exec(gloss)?.[1] ?? '';
      for (let i = opening.length - 1; i >= 0; i--) {
        if (kept.includes(opening[i]![1])) opening.splice(i, 1);
      }
      const acts = tick + lateS * SIM.TICK_HZ;
      const sent =
        /^Send the (\w+)(?:, your Cruiser, alone)?(?: and the (\w+))? (?:home )?(?:in)?to (?:the ring of )?(the waiting place|the approach|Descant)/;
      const [, one, other, place] = gloss.match(sent) ?? [];
      const round =
        /^Now send the (\w+) into (the \w+ passage), then (the turn at (?:the Drone|Bass)), then the ring of (the Drone|Bass): each once it lies still in the last\.$/;
      const [, far, ...rings] = gloss.match(round) ?? [];
      const straight = [
        ...gloss.matchAll(
          /(?:^Now send|^Send| and) the (\w+) straight (?:on )?into the ring of (\w+)/g
        ),
      ].filter(([, ordinal, voice]) => sentTo.get(ordinal!) !== voice);
      const on =
        /^Send the (\w+) on by (the \w+ passage) and (the turn at (?:the Drone|Bass)) into the ring of (the Drone|Bass)/;
      const [, going, ...rest] = gloss.match(on) ?? [];
      if (place !== undefined) {
        [one, other].forEach((ordinal, i) => {
          if (ordinal !== undefined) {
            soon(acts + i * apartS * SIM.TICK_HZ, () => to(ordinal, place));
          }
        });
      } else if (far !== undefined) {
        soon(acts, () => {
          to(far, rings[0]!);
          ways.set(far, { left: rings.slice(1), stillS: -2 });
        });
      } else if (straight.length > 0) {
        // Both in one reading: the second goes, unless the line has come to say something else of it.
        straight.forEach(([, ordinal, voice], i) => {
          const at = acts + i * apartS * SIM.TICK_HZ;
          if (i === 0) soon(at, () => to(ordinal!, voice!));
          else opening.push([at, ordinal!, voice!]);
        });
      } else {
        // One that is on that way already goes on as it was told to.
        if (going !== undefined && !rest.includes(sentTo.get(going) ?? '')) {
          soon(acts, () => {
            to(going, rest[0]!);
            ways.set(going, { left: rest.slice(1), stillS: -2 });
          });
        }
        const waits =
          /^(Leave|Keep|Sound|The survey has|No odd minute|It is too late)|^Send .* on /;
        assert.match(gloss, waits, 'a line no reader can obey');
      }
    }
    const now = due.filter(({ at }) => at <= tick);
    due = due.filter(({ at }) => at > tick);
    for (const { act } of now) act();
  });
  return { run, said };
}

let recalledRun: Run | null = null;
/** Six clicks at once, each straight at its voice, and home as soon as the panel says so. */
function recalled(): Run {
  let [sent, home] = [false, false];
  recalledRun ??= play((match, tick, byTag, view) => {
    if (!sent && tick >= T(0, 5)) {
      sent = true;
      for (const { id } of CHORD_APTITUDE.soundings!) into(match, byTag, id);
    }
    if (home || !view?.objectives.some(({ id }) => id === 'the-way-home')) return;
    home = true;
    everybodyHome(match, byTag);
  });
  return recalledRun;
}

let silentRun: Run | null = null;
function silentThroughout(): Run {
  // The straight drive, with the button the genre teaches. §4 prices it out in
  // arithmetic; the runtime prices it out as a rule, and this is that rule. Pressed
  // again every second, because the step down from the Approach is a dive, and a
  // dive ends a silence (docs/systems-depth.md §6).
  let ordered = false;
  silentRun ??= play((match, tick, byTag) => {
    if (tick % SIM.TICK_HZ === 0) {
      for (const eid of byTag.values()) match.setSilentRunning(PLAYER, eid, true);
    }
    if (ordered) return;
    ordered = true;
    for (const { id } of CHORD_APTITUDE.soundings!) into(match, byTag, id);
  });
  return silentRun;
}

describe('facing, as docs/mission-aptitude.md §4 states it in numbers', () => {
  it('is worth a factor of four in distance, and the two numbers the briefing quotes', () => {
    // §4's first table, against the survey's best ears in PF 0.70 water. The
    // 28 / 9.8 / 2.8 are one corvette at cruise seen from three places — the
    // quartered circle's ×1.00, ×0.35 and ×0.10 applied to the same hull.
    const cruise = 28;
    const bow = classifiedAt(cruise * DIRECTIONAL_SIGNATURE.CONE);
    const beam = classifiedAt(cruise * DIRECTIONAL_SIGNATURE.FLANK);
    const wake = classifiedAt(cruise * DIRECTIONAL_SIGNATURE.WAKE);

    assert.equal(Math.round(bow), 1414, '§4: 1,414 m bow-on');
    assert.equal(Math.round(beam), 734, '§4: 734 m beam-on');
    assert.equal(Math.round(wake), 335, '§4: 335 m stern-on');
    // "The player has one lever and it is worth 1,079 metres."
    assert.equal(Math.round(bow - wake), 1079, '§4: the lever');
    // Vrey's two numbers, rounded the way a Chapter-Master rounds them (§12).
    assert.ok(Math.abs(bow - 1400) < 25, '§12: fourteen hundred metres on the bow');
    assert.ok(Math.abs(beam - 750) < 25, '§12: seven-fifty on the beam');
  });

  it("lands a sounding's three sectors on numbers the player already knows", () => {
    // §4: 80 × 0.35 = 28.0, which is a corvette at cruise; 80 × 0.10 = 8.0,
    // which is a hull running silent. The mission teaches one rule and then
    // reuses its own arithmetic rather than introducing a second.
    const sig = CHORD_APTITUDE.soundings![0]!.sig;
    assert.equal(sig, 80, "§4: the Sounding Spire's active figure, borrowed by hand");
    assert.equal(sig * DIRECTIONAL_SIGNATURE.FLANK, 28);
    assert.equal(sig * DIRECTIONAL_SIGNATURE.WAKE, 8);

    assert.equal(Math.round(classifiedAt(sig * DIRECTIONAL_SIGNATURE.CONE)), 2726, '§4: the cone');
    assert.equal(
      Math.round(classifiedAt(sig * DIRECTIONAL_SIGNATURE.FLANK)),
      1414,
      '§4: the flank'
    );
    assert.equal(Math.round(classifiedAt(sig * DIRECTIONAL_SIGNATURE.WAKE)), 646, '§4: the wake');
  });

  it('makes a cruising Knight pointed away quieter than a silent one pointed at you', () => {
    // §4's closing argument, and the reason the Order does not run silent: the
    // Silent Running band tops out at 8, which is bow-on at 646 m, and a hull
    // at cruise showing its wake is 335. Three hundred and eleven metres, with
    // its weapons live and at full speed.
    const silentBowOn = classifiedAt(8 * DIRECTIONAL_SIGNATURE.CONE);
    const cruisingSternOn = classifiedAt(28 * DIRECTIONAL_SIGNATURE.WAKE);
    assert.ok(cruisingSternOn < silentBowOn, '§4: the button would be the better trade');
    assert.equal(Math.round(silentBowOn - cruisingSternOn), 311, '§4: by three hundred and eleven');
  });

  it('gives the party its working capital: it hears the survey long before the survey hears it', () => {
    // §7 — the barge cores at 55 from the middle of the map, and the party's
    // Cruiser holds it at contact from 3,824 m and at classification from
    // 2,157. That margin against §4's 1,414 bow-on is the whole of what the
    // mission is spent out of.
    const coring = CHORD_APTITUDE.parties
      .flatMap((party) => party.emitters ?? [])
      .find((emitter) => emitter.tag === 'the-coring');
    assert.ok(coring !== undefined, 'the coring is not authored');
    assert.equal(coring.sig, 55, '§5: SIG 55 sustained');
    assert.equal(
      Math.round(rangeForTier(coring.sig, PF_FIELDS, LISTENER_HYD, ResolutionTier.Contact)),
      3824,
      '§7: contact from 3,824 m'
    );
    assert.equal(Math.round(classifiedAt(coring.sig)), 2157, '§7: classification from 2,157 m');
    assert.ok(
      classifiedAt(coring.sig) - classifiedAt(28 * DIRECTIONAL_SIGNATURE.CONE) > 700,
      '§7: 743 m bow-on, and the mission has no working capital without it'
    );
  });

  it('makes the ground a term at the Seam, exactly as Treble is written', () => {
    // §6, Treble: "Aiming it south puts the cone into PF 1.60 water, where a
    // sounding's wake alone still classifies at 1,084 m."
    const wakeInTheSeam = classifiedAt(80 * DIRECTIONAL_SIGNATURE.WAKE, PF_SEAM);
    assert.equal(Math.round(wakeInTheSeam), 1084, '§6: the ground is a term too');
    assert.ok(wakeInTheSeam > classifiedAt(80 * DIRECTIONAL_SIGNATURE.WAKE));
  });
});

describe('the six voices, as docs/mission-aptitude.md §6 tables them', () => {
  const soundings = CHORD_APTITUDE.soundings ?? [];
  /** §11 — the survey, stationary all mission, and what every voice is measured to. */
  const survey = { x: 1600, y: 2000 };

  it('authors six, each at 400 m, twenty seconds and SIG 80', () => {
    assert.equal(soundings.length, 6, '§6: a chord of seven is the house and six voices');
    for (const sounding of soundings) {
      assert.equal(sounding.radiusM, 400, `${sounding.id}: §4's radius`);
      assert.equal(sounding.holdTicks, 20 * SIM.TICK_HZ, `${sounding.id}: §4's twenty seconds`);
      assert.equal(sounding.sig, 80, `${sounding.id}: §4's SIG 80`);
    }
  });

  it('stands each voice where §6 puts it, and that far from the survey', () => {
    // The table's third column, which is the only number in it a reader cannot
    // check by eye — and the one every route decision is made against.
    const expected: Record<string, number> = {
      descant: 2750,
      tenor: 2130,
      treble: 2280,
      alto: 1480,
      bass: 1140,
      'the-drone': 1120,
    };
    for (const sounding of soundings) {
      const toSurvey = Math.hypot(sounding.x - survey.x, sounding.y - survey.y);
      const stated = expected[sounding.id];
      assert.ok(stated !== undefined, `${sounding.id}: not a voice §6 names`);
      assert.ok(
        Math.abs(toSurvey - stated) <= 10,
        `${sounding.id}: ${toSurvey.toFixed(0)} m from the survey, against §6's ${stated}`
      );
    }
  });

  it('gives each voice a hull, and asks the Cruiser only for the one it is nearest', () => {
    // §6's arithmetic of six: five working hulls and six voices, so the Voice
    // sounds too — and it moves at 45 m/s against a corvette's 85, so using it
    // costs more than it saves except where it already is.
    const party = CHORD_APTITUDE.parties.find((p) => p.slot === PLAYER)!;
    const carriers = soundings.map((sounding) => sounding.tag);
    assert.equal(new Set(carriers).size, 6, '§6: one hull cannot hold two tones at once');
    const cruiser = party.units.find((unit) => unit.tag === 'the-voice')!;
    const descant = soundings.find((sounding) => sounding.id === 'descant')!;
    assert.equal(descant.tag, 'the-voice', '§6: whichever voice it is already nearest');
    const others = soundings.filter((sounding) => sounding.id !== 'descant');
    for (const sounding of others) {
      assert.ok(
        Math.hypot(sounding.x - cruiser.x, sounding.y - cruiser.y) >
          Math.hypot(descant.x - cruiser.x, descant.y - cruiser.y),
        `${sounding.id} is nearer the Voice than Descant is`
      );
    }
  });
});

describe('the gate, breathing — docs/mission-aptitude.md §9 and §11', () => {
  const legs = CHORD_APTITUDE.beats.filter(
    (beat) => beat.kind === 'move' && beat.tag.startsWith('picket-')
  );

  it('orders both hulls together, once a minute, for the whole tuning', () => {
    const ticks = [...new Set(legs.map((beat) => beat.atTick))].sort((a, b) => a - b);
    assert.deepEqual(
      ticks,
      Array.from({ length: 16 }, (_, i) => T(i + 1)),
      '§9: the cycle is two minutes and it does not vary'
    );
    for (const tick of ticks) {
      const together = legs.filter((beat) => beat.atTick === tick);
      assert.equal(together.length, 2, `${tick}: the gate is two hulls or it is not a gate`);
    }
  });

  it('walks the two legs in opposite phase, 400 m apart and then 2,400', () => {
    // §11: "Two legs in opposite phase put the picket hulls 400 m apart at the
    // centre once every two minutes and 2,400 m apart once every two minutes."
    for (let minute = 1; minute <= 16; minute++) {
      const pair = legs.filter((beat) => beat.atTick === T(minute));
      const north = pair.find((beat) => beat.kind === 'move' && beat.tag === 'picket-north')!;
      const south = pair.find((beat) => beat.kind === 'move' && beat.tag === 'picket-south')!;
      assert.ok(north.kind === 'move' && south.kind === 'move');
      assert.equal(north.x, 2500, `${minute}: the legs are on one line`);
      assert.equal(south.x, 2500, `${minute}: the legs are on one line`);
      const apart = south.y - north.y;
      // Odd minutes close the gate, even minutes open it — which is what puts
      // §9's first closing at 01:00 and its first opening at 02:00.
      assert.equal(apart, minute % 2 === 1 ? 400 : 2400, `${minute}: the gate`);
    }
  });

  it("opens on §9's own list, and the last usable one is at 14:00", () => {
    const openings = [];
    for (let minute = 1; minute <= 16; minute++) {
      const north = legs.find(
        (beat) => beat.atTick === T(minute) && beat.kind === 'move' && beat.tag === 'picket-north'
      );
      if (north?.kind === 'move' && north.y === 800) openings.push(minute);
    }
    assert.deepEqual(openings, [2, 4, 6, 8, 10, 12, 14, 16], '§9: the opening and seven more');
  });

  it('is the only moving thing on the schedule', () => {
    // §11: "It is the *only* moving thing in the mission and it moves on a
    // metronome." Every other scheduled beat is somebody speaking; the escort
    // moves once and only off a condition the player caused (§5).
    const moves = CHORD_APTITUDE.beats.filter((beat) => beat.kind === 'move');
    assert.equal(moves.length, legs.length, 'something else on the clock is under way');
    const kinds = new Set(CHORD_APTITUDE.beats.map((beat) => beat.kind));
    assert.deepEqual([...kinds].sort(), ['move', 'resolve', 'say']);
  });
});

describe('the tolerance, as docs/mission-aptitude.md §5 spends it', () => {
  const conditions = CHORD_APTITUDE.conditionalBeats ?? [];
  const tolerances = conditions.filter((beat) => beat.when.kind === 'tolerance');

  it('is thirty seconds at Classification, cumulative, across the party', () => {
    const objective = CHORD_APTITUDE.objectives.find((o) => o.id === 'the-tolerance')!;
    assert.equal(objective.predicate.kind, 'tolerance');
    assert.ok(objective.predicate.kind === 'tolerance');
    assert.equal(objective.predicate.ticks, 30 * SIM.TICK_HZ, '§5: thirty seconds');
    assert.equal(objective.predicate.tier, ResolutionTier.Classification, '§5: Tier 3 is an entry');
    // §5 is emphatic: exhausting it is a partial outcome, not a failure, so it
    // closes nothing and the close stays on the clock where §9 puts it.
    assert.notEqual(objective.terminal, true, '§5: the tolerance is not a fail state');
  });

  it('warns at twenty, ten short of it, and the coring is what goes quiet', () => {
    const warnings = tolerances.filter(
      (beat) => beat.when.kind === 'tolerance' && beat.when.ticks === 20 * SIM.TICK_HZ
    );
    assert.equal(warnings.length, 1, '§5: one warning, and it is the barge');
    const recalls = tolerances.filter(
      (beat) => beat.when.kind === 'tolerance' && beat.when.ticks === 30 * SIM.TICK_HZ
    );
    assert.ok(recalls.length >= 2, '§5: a say, and the escort interposing');
    // §5's own telegraph, measured rather than remembered: ten seconds of a
    // 55-SIG source going silent, and then two hundred and forty of a column.
    assert.equal(
      (30 - 20) * SIM.TICK_HZ,
      10 * SIM.TICK_HZ,
      '§5: ten seconds between the warning and the recall'
    );
    assert.match(warnings[0]!.note, /twenty of thirty/i);
  });

  it('never closes the mission from a condition, whatever the party spends', () => {
    // types.ts, `MissionConditionalBeat`: the effect union is every beat kind
    // except `resolve`, because campaign.md §10's telegraph is measured between
    // two authored ticks and a condition has none. Asserted on the data as
    // well as in the type, because §5 is exactly the mission that would want to.
    for (const beat of conditions) {
      assert.notEqual(beat.kind, 'resolve');
    }
    const resolve = CHORD_APTITUDE.beats.find((beat) => beat.kind === 'resolve')!;
    assert.equal(resolve.atTick, T(16), '§8: the close is on the clock');
    assert.ok(resolve.kind === 'resolve' && resolve.conclusion === true, '§8: a conclusion');
  });

  it("fires Kalliso's one line off the player's own first sounding", () => {
    // §12: "once, to nobody in particular — on the first sounding". A sentence
    // about the player's own act, and `sound` is the predicate that states it.
    const kalliso = conditions.find((beat) => beat.when.kind === 'sound');
    assert.ok(kalliso !== undefined, "§12: Kalliso's line is not authored");
    assert.ok(kalliso.when.kind === 'sound' && kalliso.when.count === 1);
    assert.ok(kalliso.kind === 'say' && /same tone/.test(kalliso.text));
  });
});

describe('the panel, obeyed as it reads — docs/mission-aptitude.md §6, §12 (#2649)', () => {
  it('rings each voice for the one hull that takes it, until it has', () => {
    // One ring of 2,500 m went round all six, and no hull was told which was its own.
    const run = tuned();
    const first = run.views[0]!;
    const own = new Map(
      CHORD_APTITUDE.parties.find((p) => p.slot === PLAYER)!.units.map((unit) => [unit.tag, unit])
    );
    for (const { id, tag } of CHORD_APTITUDE.soundings!) {
      const mark = first.markers.find((marker) => marker.id === id);
      assert.ok(mark?.taker !== undefined && mark.name !== undefined, `${id} is on no chart`);
      assert.ok(own.get(tag)!.callsign !== undefined, `${tag} has no name to be sent by`);
    }
    const taken = (tick: number, id: string) =>
      run.views
        .filter((view) => view.tick <= tick)
        .at(-1)!
        .markers.some((marker) => marker.id === id && marker.taker !== undefined);
    assert.ok(!taken(T(0, 50), 'descant') && taken(T(0, 50), 'tenor'), 'a taken voice still asks');
    assert.ok(!taken(T(1, 45), 'tenor') && taken(T(1, 45), 'the-drone'));
  });

  it('offers one step at a time, and rings the place each line names', () => {
    const run = tuned();
    const steps: [number, RegExp, string[]][] = [
      [T(0, 1), /^Send the Voice, .* the ring of Descant/, ['descant']],
      [
        T(0, 48),
        /^Send the First and the Second to the waiting place, 1\.1 km south/,
        ['the-wait'],
      ],
      [
        T(1, 8),
        /^Send the First straight on into the ring of Tenor, and the Second straight on/,
        [],
      ],
      [T(1, 45), /^Send the First home to the approach/, ['approach']],
      [T(2, 10), /^Send the Fifth to the waiting place/, ['the-wait']],
      [T(2, 56), /^Keep the Fifth at the waiting place/, ['the-wait']],
      [T(2, 59), /^Now send the Fifth into the south passage/, ['drone-turn', 'south-passage']],
      [T(3, 20), /^Send the Fifth on by the south passage/, ['drone-turn', 'south-passage']],
      [T(4, 30), /^Send the Fourth to the waiting place/, ['the-wait']],
      [T(4, 59), /^Now send the Fourth into the north passage/, ['bass-turn', 'north-passage']],
      [T(6, 30), /^Send the Third to the waiting place/, ['the-wait']],
      [T(6, 59), /^Now send the Third straight into the ring of Alto/, ['alto']],
    ];
    for (const [tick, gloss, places] of steps) {
      const row = rowAt(run, tick, 'the-chord');
      assert.match(row.gloss!, gloss, `at ${tick / SIM.TICK_HZ} s`);
      for (const place of places) {
        assert.ok(marksAt(run, tick).includes(place), `"${place}" is named and not sent`);
        assert.ok([row.markerId, row.viaMarkerId].includes(place));
      }
    }
    // And a passage only while its voice is the one on offer: a ring reads as an order.
    assert.ok(!marksAt(run, T(0, 50)).some((id) => /passage|turn/.test(id)));
  });

  it('brings all six in by whoever reads it, and however slowly', () => {
    // §6: a reader with no other knowledge. Fifteen seconds between the pair's two clicks broke
    // Treble's tone in every minute, because the line came back to both as the First went home. And
    // one twenty seconds late every time closed on five, while the odd minute was theirs to find.
    for (const [who, pace] of Object.entries({
      'at once': { lateS: 3, apartS: 2 },
      'fifteen seconds late': { lateS: 15, apartS: 3 },
      'nineteen seconds late, every time': { lateS: 19, apartS: 5 },
      'with fifteen seconds between two hulls': { lateS: 5, apartS: 15 },
      'and twenty in each place on the way': { lateS: 8, apartS: 4, restS: 20 },
    })) {
      for (const seed of [7, 11, 23]) {
        const { run } = read(pace, seed);
        assert.equal(run.sounded, 6, `${who}, ${seed}: ${run.sounded} voices`);
        assert.equal(run.outcome, MissionOutcome.Complete, who);
        const spent = rowAt(run, Infinity, 'the-tolerance').progress!.done;
        assert.ok(spent <= 28, `${who}, ${seed}: ${spent} s of the thirty`);
        // §9: the one thing said of the campaign. At 08:00 most of these days were over.
        const window = run.spoken.filter(({ text }) =>
          /written to the houses about a window/.test(text)
        );
        assert.equal(window.length, 1, `${who}, ${seed}: the day closed before Vrey spoke of it`);
      }
    }
  });

  it('keeps a hull at the waiting place on a clock, and says now as an odd minute begins', () => {
    const { run, said } = read({ lateS: 4, apartS: 2 });
    const waits = run.views.filter(({ objectives }) =>
      /^Keep the/.test(objectives.find(({ id }) => id === 'the-chord')!.gloss!)
    );
    assert.ok(waits.length > 0);
    for (const view of waits) {
      const row = view.objectives.find(({ id }) => id === 'the-chord')!;
      const end = row.endsAtTick! / SIM.TICK_HZ;
      assert.equal(end % 120, 58, `its clock ran to ${end} s`);
      assert.ok(row.endsAtTick! > view.tick && row.endsAtTick! - view.tick <= T(2));
    }
    const now = said.filter(({ gloss }) => gloss.startsWith('Now send'));
    assert.ok(now.length >= 4, `*now* was said ${now.length} times`);
    for (const { tick } of now) {
      const into = (tick / SIM.TICK_HZ - 58) % 120;
      assert.ok(into < 32.5, `it was said ${into} s after an odd minute's own start`);
    }
  });

  it('comes back for Descant, whatever was taken before it', () => {
    // §6: nothing scripts which voice is taken when. With Tenor and Treble in and Descant not, the
    // line held the Second to Treble to the end, over a tone that had been played: two of six.
    for (const first of [
      [['First', 'Tenor']],
      [['Second', 'Treble']],
      [
        ['First', 'Tenor'],
        ['Second', 'Treble'],
      ],
    ] as [string, string][][]) {
      const order = first.map(([, voice]) => voice).join(', ');
      // By the waiting place, as an odd minute begins, and nothing is read before they are in.
      const opening = first.flatMap(([hull, voice], i): [number, string, string][] => [
        [T(0, 5) + i * T(0, 2), hull, 'The waiting place'],
        [T(1, 1) + i * T(0, 2), hull, voice],
      ]);
      const { run, said } = read(
        { lateS: 6, apartS: 3, fromTick: T(1, 50) },
        5,
        opening.sort(([a], [b]) => a - b)
      );
      assert.ok(
        said.some(({ gloss }) => gloss.startsWith('Send the Voice, your Cruiser, alone into')),
        `${order} first: the line never came back for Descant`
      );
      assert.equal(
        rowAt(run, T(1, 50), 'the-chord').progress!.done,
        first.length,
        `${order} first`
      );
      assert.equal(run.sounded, 6, `${order} first: ${run.sounded} voices`);
      assert.equal(run.outcome, MissionOutcome.Complete, `${order} first`);
      const held = said.filter(({ gloss }) => gloss.startsWith('Leave'));
      for (const { tick } of held) {
        const next = said.find((line) => line.tick > tick)!;
        assert.ok(next.tick - tick <= T(0, 25), `${order} first: nobody was let go of`);
      }
    }
  });

  it('keeps a hull at the waiting place while it is on its way there, by its own clock', () => {
    // §12. In the six seconds between the house and the place the line said *on by the south passage*,
    // in an even minute: obeyed 2 to 5 s late, no day of 24 was in tune.
    const fifth: string[] = [];
    const run = play((match, tick, byTag, view) => {
      const send = (tag: string, x: number, y: number) => click(match, [byTag.get(tag)!], x, y);
      if (tick === T(0, 5)) into(match, byTag, 'descant');
      if (tick === T(0, 45)) send('corvette-one', 4400, 1600);
      if (tick === T(0, 47)) send('corvette-two', 4400, 1600);
      // Treble late, so that its tone runs on into the time that Tenor's hull is kept there again.
      if (tick === T(1, 2)) into(match, byTag, 'tenor');
      if (tick === T(1, 20)) into(match, byTag, 'treble');
      if (tick === T(1, 50)) send('corvette-one', 4500, 450);
      if (tick === T(2, 20)) send('corvette-five', 4400, 1600);
      const gloss = view?.objectives.find(({ id }) => id === 'the-chord')?.gloss;
      // Out of the approach in seven seconds, and at the place in fourteen.
      if (tick > T(2, 28) && tick < T(2, 58) && gloss !== undefined) fifth.push(gloss);
    });
    assert.deepEqual(
      [...new Set(fifth)].map((gloss) => gloss.slice(0, 39)),
      ['Keep the Fifth at the waiting place whi']
    );
    assert.equal(rowAt(run, T(2, 50), 'the-chord').endsAtTick, T(2, 58));
  });

  it('runs the clock of the hull it keeps, and not that of another’s tone', () => {
    // §12. *While this row’s clock runs* ran out at the end of Treble's tone, in an odd minute's middle.
    const run = play((match, tick, byTag) => {
      if (tick === T(0, 5)) into(match, byTag, 'descant');
      const pair = [byTag.get('corvette-one')!, byTag.get('corvette-two')!];
      if (tick === T(1)) click(match, pair, 4400, 1600);
      if (tick === T(3, 12)) into(match, byTag, 'treble');
    });
    const at = rowAt(run, T(3, 45), 'the-chord');
    assert.match(at.gloss!, /^Keep the First at the waiting place while this row’s clock runs/);
    const treble = run.tones.find(({ tick }) => tick > T(3, 30));
    assert.ok(treble !== undefined && treble.tick > T(3, 45), 'the premise: its tone is held then');
    assert.equal(at.endsAtTick, T(4, 58));
  });

  it('sends nobody out after the last odd minute there is', () => {
    const run = play((match, tick, byTag) => {
      if (tick === T(0, 5)) into(match, byTag, 'descant');
      const pair = [byTag.get('corvette-one')!, byTag.get('corvette-two')!];
      if (tick === T(12)) click(match, pair, 4400, 1600);
    });
    const at = (tick: number) => rowAt(run, tick, 'the-chord');
    assert.match(at(T(13, 30)).gloss!, /^Keep the First and the Second at the waiting place/);
    assert.equal(at(T(13, 30)).endsAtTick, T(14, 58));
    assert.match(at(T(15, 20)).gloss!, /^No odd minute is left before .* T\+16:00/);
    assert.equal(at(T(15, 20)).endsAtTick, undefined);
  });

  it('sends nobody round the survey after 13:30, and Alto’s hull instead', () => {
    // §6. Sent at the last odd minute of all, the Fifth held seventeen seconds of twenty at 16:00.
    const waits = (voices: readonly string[]) =>
      play((match, tick, byTag) => {
        for (const [i, id] of ['descant', ...voices].entries()) {
          if (tick === T(i === 0 ? 0 : 1, 5 + 2 * i)) into(match, byTag, id);
        }
        // Tenor's hull is asked home before anything else.
        if (tick === T(1, 50)) click(match, [byTag.get('corvette-one')!], 4500, 450);
      });
    const run = waits(['tenor', 'treble']);
    const at = (tick: number) => rowAt(run, tick, 'the-chord').gloss!;
    assert.match(at(T(13, 20)), /^Send the Fifth to the waiting place/);
    assert.match(at(T(13, 40)), /^Send the Third to the waiting place/);
  });

  it('leaves one that holds its tone alone while the other of the pair goes home', () => {
    // Fifteen seconds between the pair's two clicks, and either first.
    for (const [one, other] of [
      ['tenor', 'treble'],
      ['treble', 'tenor'],
    ] as const) {
      const [hullOne, hullOther] = [voiceOf(one).tag, voiceOf(other).tag];
      const acts: [number, (match: Match, byTag: Hulls) => void][] = [
        [T(0, 5), (match, byTag) => into(match, byTag, 'descant')],
        [
          T(1, 20),
          (match, byTag) => {
            const { x, y } = markerOf('the-wait');
            click(match, [byTag.get(hullOne)!, byTag.get(hullOther)!], x, y);
          },
        ],
        [T(3, 1), (match, byTag) => into(match, byTag, one)],
        [T(3, 16), (match, byTag) => into(match, byTag, other)],
        // The First is told to go home; the Second may lie where it is.
        ...(one === 'tenor'
          ? ([[T(3, 46), (match, byTag) => click(match, [byTag.get(hullOne)!], 4500, 450)]] as [
              number,
              (match: Match, byTag: Hulls) => void,
            ][])
          : []),
      ];
      const run = play((match, tick, byTag) => {
        while (acts[0] !== undefined && acts[0][0] <= tick) acts.shift()![1](match, byTag);
      });
      const said = run.views
        .map(({ objectives }) => objectives.find(({ id }) => id === 'the-chord')!.gloss!)
        .filter((gloss, i, all) => gloss !== all[i - 1]);
      const leave = said.findIndex((gloss) => gloss.startsWith('Leave the'));
      const names = { tenor: ['First', 'Tenor'], treble: ['Second', 'Treble'] }[other];
      assert.equal(
        said[leave],
        `Leave the ${names[0]} in the ring of ${names[1]}, out of Silent Running, until ${names[1]} is entered.`
      );
      // And lets go the moment it is in.
      const then = one === 'tenor' ? /^Send the Fifth to the waiting/ : /^Send the First home to/;
      assert.match(said[leave + 1]!, then);
      assert.equal(said.filter((gloss) => gloss.startsWith('Leave')).length, 1);
    }
  });

  it('takes a hull away from a voice its picket walks back to, until it is gone', () => {
    // A hull lies the way it came. From the quarter of Descant's ring nearest the house, the First
    // ends at Tenor with the picket's outer post on its bow, and 49 seconds of the next minute.
    const spent = (obeys: boolean): { s: number; said: string[] } => {
      const acts: [number, (match: Match, byTag: Hulls) => void][] = [
        [T(0, 5), (match, byTag) => into(match, byTag, 'descant')],
        [T(0, 46), (match, byTag) => click(match, [byTag.get('corvette-one')!], 4400, 1200)],
        [T(1, 2), (match, byTag) => into(match, byTag, 'tenor')],
        ...(obeys
          ? ([
              [T(1, 45), (match, byTag) => click(match, [byTag.get('corvette-one')!], 4500, 450)],
            ] as [number, (match: Match, byTag: Hulls) => void][])
          : []),
        // And Alto out of its turn, in the next odd minute.
        [T(2, 20), (match, byTag) => click(match, [byTag.get('corvette-three')!], 4300, 1550)],
        [T(3, 1), (match, byTag) => into(match, byTag, 'alto')],
      ];
      let over = { s: 0, said: [] as string[] };
      play((match, tick, byTag, view) => {
        while (acts[0] !== undefined && acts[0][0] <= tick) acts.shift()![1](match, byTag);
        const row = (id: string) => view!.objectives.find((candidate) => candidate.id === id)!;
        if (tick === T(1, 40) || tick === T(2, 30) || tick === T(3, 55)) {
          over.said.push(row('the-chord').gloss!);
        }
        if (tick === T(3)) over = { ...over, s: row('the-tolerance').progress!.done };
      });
      return over;
    };
    const [obeyed, left] = [spent(true), spent(false)];
    assert.match(obeyed.said[0]!, /^Send the First home to the approach before the minute/);
    assert.match(obeyed.said[1]!, /^Send the Second to the waiting place/, 'it goes with the hull');
    assert.match(obeyed.said[2]!, /^Send the Third home to the approach before the minute/);
    assert.equal(obeyed.s, 0, 'obeyed, and heard all the same');
    assert.ok(left.s >= 25, `left lying it cost ${left.s} s, and the line cries wolf`);
  });

  it('knows what is in by name, and not by how many', () => {
    // §6: the order is the player's. Alto before Treble, and four voices that are not the Drone.
    const near = (tag: string) => (match: Match, byTag: Hulls) =>
      click(match, [byTag.get(tag)!], 4400, 1600);
    const acts: [number, (match: Match, byTag: Hulls) => void][] = [
      [T(0, 5), (match, byTag) => into(match, byTag, 'descant')],
      [T(0, 44), near('corvette-one')],
      [T(0, 46), near('corvette-three')],
      [T(1, 1), (match, byTag) => into(match, byTag, 'alto')],
      [T(1, 3), (match, byTag) => into(match, byTag, 'tenor')],
      [
        T(1, 56),
        (match, byTag) => {
          const eids = [byTag.get('corvette-one')!, byTag.get('corvette-three')!];
          click(match, eids, 4450, 450);
        },
      ],
      [T(2, 30), near('corvette-two')],
      [T(3, 1), (match, byTag) => into(match, byTag, 'treble')],
      [T(4), everybodyHome],
    ];
    const run = play((match, tick, byTag) => {
      while (acts[0] !== undefined && acts[0][0] <= tick) acts.shift()![1](match, byTag);
    });
    const at = (tick: number) => rowAt(run, tick, 'the-chord');
    assert.deepEqual(at(T(2, 20)).progress, { done: 3, of: 6 }, 'Descant, Tenor and Alto');
    assert.match(
      at(T(2, 20)).gloss!,
      /^Send the Second to the waiting/,
      'three are in, and Treble is not'
    );
    assert.match(at(T(2, 50)).gloss!, /^Keep the Second at the waiting place/);
    assert.match(at(T(2, 59)).gloss!, /^Now send the Second straight into the ring of Treble\.$/);
    assert.deepEqual(at(T(3, 50)).progress, { done: 4, of: 6 });
    assert.match(at(T(3, 50)).gloss!, /^Send the Fifth to the waiting place/);
    const lattice = rowAt(run, T(3, 50), 'the-lattice');
    assert.deepEqual(
      [lattice.status, lattice.progress],
      [ObjectiveStatus.Pending, { done: 3, of: 4 }],
      '§8: four that are not the Drone certify nothing'
    );
    assert.equal(run.resolvedAtTick, T(16), 'and nothing is enough to stop on');
  });

  it('takes all six by its lines, inside the thirty seconds, and closes on the sixth', () => {
    // §6: nothing scripts which voice is taken when, and the lines bring all six home.
    const run = tuned();
    assert.equal(run.sounded, 6, `only ${run.sounded} voices were entered`);
    assert.equal(run.survivors, 6, 'the party did not come home whole');
    const spent = rowAt(run, Infinity, 'the-tolerance').progress!;
    assert.ok(spent.done < 24, `${spent.done} s of the thirty went on doing as it was told`);
    assert.ok(run.resolvedAtTick < T(8), `the chord closed at ${run.resolvedAtTick} ticks`);
    // And the card has the row's own words again, and no order over a day that has been read.
    assert.match(run.card.find(({ id }) => id === 'the-party')!.text, /^Six of you\. Six voices\./);
    assert.ok(!run.spoken.some((line) => /They have entered us/.test(line.text)));
  });

  it('costs each of its ways what §6 writes down', () => {
    // The seconds on the survey's clock from one step to the next, off the panel's own counter.
    const run = tuned();
    const spent = (tick: number) => rowAt(run, tick, 'the-tolerance').progress!.done;
    assert.equal(spent(T(2, 30)), 0, 'Descant, Tenor and Treble were heard');
    const drone = spent(T(4, 30));
    assert.ok(drone >= 3 && drone <= 6, `the Drone cost ${drone} s`);
    const bass = spent(T(6, 30)) - drone;
    assert.ok(bass >= 5 && bass <= 8, `Bass cost ${bass} s`);
    const alto = spent(Infinity) - spent(T(6, 30));
    assert.ok(alto >= 4 && alto <= 8, `Alto cost ${alto} s`);
  });

  it('hears a hull that leaves the Approach bow west, and not one that leaves it south', () => {
    // §11: the step down to the Fields is a dive, and every line goes by way of Descant for it.
    const heard = (x: number, y: number, from: number): number => {
      const match = new Match(missionMapById(CHORD_APTITUDE.mapId)!, {
        mission: CHORD_APTITUDE,
        fauna: false,
        seed: 11,
      });
      let loudest = 0;
      let [sent, view]: [boolean, MissionView | null] = [false, null];
      while (match.world.tick < from + T(0, 30)) {
        const own = match.update(STEP_MS)?.get(PLAYER) as EchoSnapshot | undefined;
        view = match.takeMissionView() ?? view;
        if (own === undefined) continue;
        const hull = own.units.find((unit) => unit.callsign === 'The Fourth')!;
        loudest = Math.max(loudest, hull.sig);
        if (!sent && match.world.tick >= from) {
          sent = true;
          click(match, [hull.id], x, y);
        }
        if (match.world.tick >= from + T(0, 22)) {
          assert.ok(loudest > 70, `it went down the step at SIG ${loudest}`);
          return view!.objectives.find(({ id }) => id === 'the-tolerance')!.progress!.done;
        }
      }
      return -1;
    };
    const { x, y } = markerOf('the-wait');
    assert.equal(heard(x, y, T(2, 2)), 0, 'to the waiting place, before the odd minute');
    assert.equal(heard(x, y, T(1, 2)), 0, 'to the waiting place, in it');
    // Three hundred metres farther west it cost each hull that set out in an odd minute 5 s.
    assert.ok(heard(4080, 1580, T(1, 2)) >= 2, 'to where the waiting place was');
    assert.ok(heard(3300, 400, T(1, 2)) >= 3, 'straight off its west side');
  });
});

const recallOf = (run: Run) => run.spoken.find((line) => /They have entered us/.test(line.text))!;

describe('the recall, and the way home — docs/mission-aptitude.md §5, §8 (#2649)', () => {
  it('settles the chord on what is in: what is not taken is not taken', () => {
    // §13 calls the recall "a `say`, an `objective` and a `move`", and the middle one was not there.
    // These same six clicks read *In tune* at 01:10.
    const run = recalled();
    const at = recallOf(run).tick;
    assert.ok(at < T(1), `recalled at ${at}, later than the approach`);
    assert.equal(run.sounded, 2, 'a voice was entered after the party was called home');
    const chord = rowAt(run, at + SIM.TICK_HZ, 'the-chord');
    const lattice = rowAt(run, at + SIM.TICK_HZ, 'the-lattice');
    assert.deepEqual(
      [chord.status, lattice.status],
      [ObjectiveStatus.Failed, ObjectiveStatus.Failed],
      'the counts are open over a party that may not add to them'
    );
    assert.match(chord.gloss!, /no more formations count/);
    assert.match(lattice.gloss!, /^Fewer than 4 were sounded/);
    assert.deepEqual(chord.progress, { done: 2, of: 6 }, 'what was entered is still entered');
    assert.equal(run.outcome, MissionOutcome.Partial, '§5: and it is not a failure');
    assert.match(run.epilogue, /^The chord is read as it stands/);
  });

  it('has nothing of the way home settled before it is shown', () => {
    // The party starts at home, so a row judged from the first tick would be met before its time and,
    // latched, would say so over six hulls that are out. The row is re-derived; the rule is the field's.
    const objectives = CHORD_APTITUDE.objectives.map((row) =>
      row.id === 'the-way-home' ? { ...row, standing: undefined } : row
    );
    let sent = false;
    const run = play(
      (match, tick, byTag) => {
        if (sent || tick < T(0, 5)) return;
        sent = true;
        for (const { id } of CHORD_APTITUDE.soundings!) into(match, byTag, id);
      },
      { ...CHORD_APTITUDE, objectives }
    );
    const home = rowAt(run, recallOf(run).tick + SIM.TICK_HZ, 'the-way-home');
    assert.equal(home.status, ObjectiveStatus.Pending);
  });

  it('breaks the tone a hull is holding, and takes its rings off the chart', () => {
    const run = recalled();
    const at = recallOf(run).tick;
    const broken = run.tones.filter(({ tick, heldS, ofS }) => heldS < ofS && tick >= at);
    assert.ok(
      broken.some(({ tick }) => tick <= at + SIM.TICK_HZ),
      'the tone went on over a count it could not change'
    );
    assert.ok(
      broken.every(({ tick }) => tick <= at + SIM.TICK_HZ),
      'a hull began another after it'
    );
    const view = run.views.filter(({ tick }) => tick <= at + SIM.TICK_HZ).at(-1)!;
    assert.deepEqual(
      view.markers.filter(({ taker }) => taker !== undefined),
      [],
      'a ring still asks for a tone that would not count'
    );
  });

  it('calls everybody to a place on the chart, and reads the chord a minute after the last', () => {
    const run = recalled();
    const at = recallOf(run).tick;
    // A row the recall brings, and not one that stood there saying nothing was to be done yet.
    assert.ok(!run.views[0]!.objectives.some(({ id }) => id === 'the-way-home'));
    const home = rowAt(run, at + SIM.TICK_HZ, 'the-way-home');
    assert.match(home.gloss!, /^Bring every hull back to the approach/);
    assert.deepEqual([home.markerId, home.status], ['approach', ObjectiveStatus.Pending]);
    assert.ok(marksAt(run, at + SIM.TICK_HZ).includes('approach'));
    // It counts who is in: beside the six afloat, five at home read *6 of 6*.
    const counts = run.views.flatMap(({ objectives }) =>
      objectives.filter(({ id }) => id === 'the-way-home').map(({ progress }) => progress!.done)
    );
    assert.ok(counts[0]! < 3 && counts.at(-1) === 6, `who is home read ${counts.join(', ')}`);
    const called = run.spoken.find((line) => /That is all of you in/.test(line.text))!;
    assert.equal(run.resolvedAtTick - called.tick, T(1), '§8: a minute after the last is in');
    assert.ok(run.resolvedAtTick < T(4), 'the day went on over a party with nothing to do');
  });

  it('has two ends before 16:00, and the Drone’s hull lost early is neither', () => {
    // §8: recalled and home, or certified and home. Nineteen's rule for a count that nobody can make up
    // read the day a minute after the Fifth went down, with five at the house and Vrey saying
    // *that is all of you in*.
    const run = play((_match, tick, byTag) => {
      if (tick === T(0, 30)) Health.hp[byTag.get('corvette-five')!] = 0;
    });
    assert.equal(run.resolvedAtTick, T(16));
    assert.ok(!run.spoken.some(({ text }) => /That is all of you in/.test(text)));
  });

  it('says nothing afterwards that the day has made untrue', () => {
    // *It is not a hull* at 06:00, from the man who had filed six; *carry on* at 07:00, to a party
    // called home. Nobody sends it home here, so the day lasts long enough to hear both.
    let sent = false;
    const idle = play((match, tick, byTag) => {
      if (sent || tick < T(0, 5)) return;
      sent = true;
      for (const { id } of CHORD_APTITUDE.soundings!) into(match, byTag, id);
    });
    assert.equal(idle.resolvedAtTick, T(16), '§8: or at 16:00, whichever comes first');
    // Six hulls went on to their rings and lay there with their bows on them, and none sounded one.
    assert.equal(idle.sounded, 2, 'a voice was entered after the recall');
    const recall = recallOf(idle).tick;
    assert.ok(idle.tones.every(({ tick }) => tick <= recall + SIM.TICK_HZ));
    const late = idle.spoken.filter((line) => line.tick > T(5)).map(({ text }) => text);
    assert.deepEqual(late, ['That is the year. Bring it in and I will read it.']);
    // The control: a party nobody has entered hears both.
    const quiet = play(() => undefined).spoken.map(({ text }) => text);
    assert.ok(quiet.some((text) => /It is not a hull/.test(text)));
    assert.ok(quiet.some((text) => /Carry on\.$/.test(text)));
  });

  it('certifies four of them only with the Drone among them', () => {
    // §8, and the row's own words: *four voices and its Drone*. Any four would do until #2649.
    const row = CHORD_APTITUDE.objectives.find(({ id }) => id === 'the-lattice')!;
    assert.ok(row.predicate.kind === 'sound');
    assert.deepEqual([row.predicate.count, row.predicate.including], [4, 'the-drone']);
    const run = tuned();
    const before = rowAt(run, T(2, 30), 'the-lattice');
    assert.deepEqual(
      [before.status, before.progress],
      [ObjectiveStatus.Pending, { done: 3, of: 4 }]
    );
    assert.equal(rowAt(run, T(4, 30), 'the-lattice').status, ObjectiveStatus.Met);
  });

  it('closes on the player’s own word once the lattice is certified, and waits for one sent out', () => {
    // §8: "closing on your own terms". Home with four, out again with one of them, home again.
    const lines = following(T(4, 30));
    const acts: [number, (match: Match, byTag: Hulls) => void][] = [
      [T(4, 30), everybodyHome],
      [T(5, 50), (match, byTag) => click(match, [byTag.get('corvette-four')!], 4300, 1500)],
      [T(7), everybodyHome],
    ];
    const run = play((match, tick, byTag) => {
      lines(match, tick, byTag);
      while (acts[0] !== undefined && acts[0][0] <= tick) acts.shift()![1](match, byTag);
    });
    const party = rowAt(run, T(4, 29), 'the-party');
    assert.match(party.gloss!, /All 6 hulls back at the approach end the day/);
    assert.equal(party.viaMarkerId, 'approach');
    assert.equal(run.sounded, 4);
    assert.equal(run.outcome, MissionOutcome.Partial);
    assert.ok(
      run.resolvedAtTick > T(8) && run.resolvedAtTick < T(8, 30),
      `read at ${run.resolvedAtTick / SIM.TICK_HZ} s: not a minute after the one that went out`
    );
    assert.equal(run.spoken.filter((line) => /That is all of you in/.test(line.text)).length, 1);
    assert.ok(run.lines.some((line) => /certified against what was entered/.test(line)));
    // The first step stood in the last minute and on the card, over a day closed on four voices.
    const words = /^Sound the 6 formations, each with the hull its ring is for/;
    assert.match(run.card.find(({ id }) => id === 'the-chord')!.gloss!, words);
    assert.match(rowAt(run, run.resolvedAtTick - T(0, 10), 'the-chord').gloss!, words);
  });

  it('offers no more formations once the recall has come, certified or not', () => {
    // *Or sound the other formations first* stood beside *no more formations count*.
    const lines = following(T(4, 30));
    let filed = false;
    const run = play((match, tick, byTag) => {
      lines(match, tick, byTag);
      if (filed || tick < T(4, 40)) return;
      filed = true;
      tallyOf(match)[ResolutionTier.Classification] = 30 * SIM.TICK_HZ;
    });
    const at = recallOf(run).tick + SIM.TICK_HZ;
    assert.equal(rowAt(run, at, 'the-lattice').status, ObjectiveStatus.Met, 'the premise');
    assert.match(rowAt(run, at, 'the-chord').gloss!, /no more formations count\.$/);
    assert.match(rowAt(run, at, 'the-party').gloss!, /^Keep all 6 hulls afloat; they set out from/);
  });

  it('takes a tone that ends on the pass the thirtieth second is counted on', () => {
    // §8: what is taken is taken. The beat that closes the counts was fired before the row was read.
    // The sixth is the chord's, and the fourth with the Drone among them the lattice's.
    for (const [last, row, outcome] of [
      ['alto', 'the-chord', MissionOutcome.Complete],
      ['the-drone', 'the-lattice', MissionOutcome.Partial],
    ] as const) {
      const lines = following();
      let filed = false;
      const run = play((match, tick, byTag) => {
        if (!filed || row === 'the-chord') lines(match, tick, byTag);
        const { missionRuntime } = match as unknown as {
          missionRuntime: { soundingProgress: ReadonlyMap<string, number> };
        };
        const heldTicks = missionRuntime.soundingProgress.get(last) ?? 0;
        if (filed || heldTicks !== voiceOf(last).holdTicks - ECHO_TICK_INTERVAL) return;
        filed = true;
        tallyOf(match)[ResolutionTier.Classification] = 30 * SIM.TICK_HZ;
      });
      assert.ok(filed, 'the premise: the tally was filled as the tone ended');
      assert.equal(run.card.find(({ id }) => id === row)!.status, ObjectiveStatus.Met, row);
      assert.equal(run.outcome, outcome, row);
    }
  });
});

describe("§8's four readings", () => {
  it('reads "In tune", which is the only compliment the Order gives', () => {
    const run = tuned();
    assert.equal(run.outcome, MissionOutcome.Complete);
    assert.match(run.epilogue, /^In tune\./);
    // §12: one more sentence in every ending but the last.
    assert.match(run.epilogue, /Enter it, and go and be dry\.$/);
  });

  it('assembles the lattice and the log beneath it', () => {
    // The close assembles rather than chooses (§13's standing ask): the lattice's own line for the
    // chord it certified, and the survey's for what it entered or did not. Six straight clicks go
    // west *pointing* west, the one manoeuvre §4 spends its two numbers forbidding, and the log
    // says so. Until #323 it read "heard weather" for them, because the survey's ears never reached
    // `EchoSnapshot.exposure` in a live match.
    const [whole, short] = [tuned(), recalled()];
    assert.equal(whole.lines.length, 3, 'the close read fewer lines than it authors');
    assert.match(whole.lines[0]!, /The chord is whole/, '§8 row 1, in the chord\u2019s own words');
    assert.match(whole.lines[1]!, /certified against what was entered/, '§8: the lattice');
    assert.match(whole.lines[2]!, /heard weather, twice/, '§5: and nobody filed them');
    assert.match(short.lines[0]!, /A rest is written down/);
    assert.match(short.lines[1]!, /nothing to measure them from/);
    assert.match(short.lines[2]!, /filed a contact/, '§5: a party pointed west is entered');
  });

  it('spends the tolerance in the water, not only on paper — §5 in a live match (#323)', () => {
    // The beats §5 hangs on the tally, fired by the survey's own ears
    // resolving the party through the shipped Echo pass rather than by a
    // synthetic snapshot: Bramm stops the string at twenty, files at thirty,
    // and Vrey recalls the party on the same pass. Ten seconds apart, in
    // this order, once each.
    const run = recalled();
    const bramm = run.spoken.filter((line) => /Surveyor Ade Bramm/.test(line.speaker));
    const warning = bramm.find((line) => /Stop the string/.test(line.text));
    const filing = bramm.find((line) => /Amend the log/.test(line.text));
    const recall = recallOf(run);
    assert.ok(warning !== undefined, '§5: the survey never noticed twenty seconds of Knights');
    assert.ok(filing !== undefined, '§5: thirty seconds and no contact was filed');
    assert.ok(recall !== undefined, '§5: the Third never recalled an entered party');
    assert.equal(filing.tick - warning.tick, 10 * SIM.TICK_HZ, '§5: ten seconds apart');
    assert.equal(recall.tick, filing.tick, '§5: the recall rides the filing');
    assert.equal(bramm.filter((line) => /Stop the string/.test(line.text)).length, 1, 'once');
  });

  it('withholds the last sentence from the taboo, and prices nothing against it', () => {
    // §8's fourth row, read off the literal rather than by killing a hull: a
    // reading that priced a lost hull against a certified lattice would be the
    // Consortium's register, not this one. Vrey declines to enter it.
    const lost = CHORD_APTITUDE.epilogue[MissionOutcome.Lost];
    assert.match(lost, /Say the name to the house yourself/);
    assert.doesNotMatch(lost, /Enter it, and go and be dry/, '§12: every ending but the last');
    assert.doesNotMatch(lost, /certified/, '§8: nothing is priced against a hull');
    // The keystone is what routes a lost hull to that reading whatever else
    // came home (types.ts, `keystone`).
    const party = CHORD_APTITUDE.objectives.find((o) => o.id === 'the-party')!;
    assert.equal(party.keystone, true);
    assert.equal(party.predicate.kind, 'survive');
  });

  it('certifies against four voices and its Drone, and says so both ways', () => {
    // §8's second and third rows are one objective's two readings, because the
    // outcome ladder has three rungs and the Results table has four.
    const lattice = CHORD_APTITUDE.objectives.find((o) => o.id === 'the-lattice')!;
    assert.match(lattice.reading!.met, /certified against what was entered/);
    assert.match(lattice.reading!.unmet, /nothing to measure them from/);
    // §8's second row — "a rest where a voice was" — is the *chord's* unmet
    // line, because a rest is a fact about the six and not about the four.
    const chord = CHORD_APTITUDE.objectives.find((o) => o.id === 'the-chord')!;
    assert.match(chord.reading!.unmet, /A rest is written down/);
  });
});

describe('Silent Running, priced out rather than fenced off — §3, §4', () => {
  it('is present and never struck', () => {
    // §3: the button is not removed and is not diegetically struck. What the
    // mission locks is the ping — the one emission the Order owns that has no
    // bow — and the build pages, because a tuning is maintenance.
    const locked = CHORD_APTITUDE.locks.map((lock) => lock.ability);
    assert.ok(!locked.includes('weapons'), '§8: combat here is elective');
    assert.deepEqual(locked.sort(), ['activeSonar', 'construction']);
    assert.equal(CHORD_APTITUDE.arrayTag, undefined, '§3: no silence order and no array to lend');
  });

  it('loses the sounding it was used to take', () => {
    // The runtime's rule, and §4's arithmetic arriving as one: a hull running
    // silent is doing none of the Spire's work, so the same drive that takes
    // six voices takes none.
    const run = silentThroughout();
    assert.equal(run.sounded, 0, 'a silent party entered a voice');
    assert.equal(run.survivors, 6, 'nothing in this mission hunts');
    assert.equal(run.resolvedAtTick, T(16), '§8: nothing closed it early');
    assert.equal(run.outcome, MissionOutcome.Partial, '§8: not certified is still an outcome');
  });
});
