/**
 * The mix, rendered offline in a real Web Audio engine.
 *
 * This file runs in Chromium, bundled by tools/audio-meter/meter.mjs. Every case
 * boots the **production** `AudioEngine` and drives it as the shell does: a
 * script says what is true on each Echo tick, and the engine decides what that
 * sounds like. A meter reading a model of the mix has measured a mix nobody
 * hears, and this one did, twice (#2229). It built the contact voices itself, so
 * it gave them the timbre families the game ships switched off (#731) and spaced
 * them a tick apart where the game builds them together. The figures it recorded
 * for #663's own scene were of something no player had been played.
 *
 * Each case leaves up **one bus**, or all of them, or the two that one thing the
 * player did comes out of. #663's question is which layer is uncomfortable, and a
 * render of everything at once answers that no better than listening to it did;
 * how loud the thing in the player's hand is, is the other question, and only
 * everything at once answers that.
 */

import {
  BellCall,
  Biome,
  DEPTH,
  EchoMarkKind,
  Faction,
  FaunaSpecies,
  HAZARDS,
  HazardPhase,
  OrdnanceKind,
  ResolutionTier as Tier,
  SIM,
  SelfEventKind,
} from '@echoes/shared';
import { AudioEngine } from '../../packages/frontend/src/audio/engine.ts';
import { MenuBed } from '../../packages/frontend/src/audio/menuBed.ts';
import { ensureNoiseBuffer } from '../../packages/frontend/src/audio/noise.ts';
import { NOBODYS } from '../../packages/frontend/src/audio/region.ts';
import { returnDelayS } from '../../packages/frontend/src/audio/selfMixer.ts';
import { SELF_BANDS } from '../../packages/frontend/src/audio/selfNoise.ts';

const TICK_S = 1 / SIM.ECHO_HZ;
/** Render rate unless one is asked for: loudness.mjs's K-weighting is tabulated for 48 kHz. */
const RATE = 48000;
const BUSES = ['music', 'world', 'contact', 'speech', 'self', 'ui'];

/** Seconds a case needs: a cue, a bed, one whose level wanders, and music, whose phrase is 48. */
const CUE_S = 5;
const BED_S = 12;
const LONG_S = 40;
const MUSIC_S = 48;

const CASES = {};

/**
 * One case: what is up, for how long, and what is true on tick `i` at `now`.
 *
 * `script` returns any of `self` (over a quiet fleet), `contacts`, `marks`,
 * `tuned`, `complaint` and `say`. Whatever it leaves out, the engine is not told. `from` is
 * where the reading starts, seconds in, for a case about what is no longer new.
 */
function add(name, { bus = null, seconds = BED_S, from = 0, timbre = false }, script) {
  CASES[name] = { bus, seconds, from, timbre, script };
}

const FLEET = { fleetSig: 5, silentRunning: false, sourS: 0, events: [], returns: [], yawRad: 0 };
const SILENT = { silentRunning: true };
/**
 * One hull of several going quiet. It holds the water open for three seconds (§4), and
 * told of on every tick it holds it for as long as a case runs.
 */
const OPENING = { fleetSig: 30, quieted: true };

/** A contact as the chart hands one over: exact from Tier 2, and level with the ear. */
const contact = (id, tier, over = {}) => ({
  id,
  tier,
  biome: Biome.OpenWater,
  freshness: 1,
  ...(tier >= Tier.Bearing ? { bearing: 0.6, rangeM: 900 } : {}),
  ...over,
});

const around = (biome, over = {}) => ({
  shares: Object.values(Biome)
    .filter((each) => typeof each === 'number')
    .map((each) => (each === biome ? 1 : 0)),
  crystal: biome === Biome.ResonanceField ? 1 : 0,
  riseM: 0,
  corridor: null,
  ownCorridor: null,
  region: NOBODYS,
  ...over,
});

// --- §4: the player's own force ---------------------------------------------
for (const band of SELF_BANDS) {
  add(`plant:${band.label.replace(/\s+/g, '-')}`, { bus: 'self' }, () => ({
    self: { fleetSig: band.maxSig },
  }));
}
add('plant:silent-running', { bus: 'self' }, () => ({ self: SILENT }));
add('lid:grace', { bus: 'self' }, () => ({ self: { ...SILENT, sourS: 15 } }));
add('lid:bleeding', { bus: 'self' }, () => ({ self: { ...SILENT, sourS: 40 } }));

/**
 * What a hull over a vent is told, `s` seconds after the vent wakes: the phase and how
 * far through it, as `hazardStatesFor` sends them, and the burst on its tick.
 */
const { WARNING_S } = HAZARDS.ERUPTION;
const phaseAt = (s, { WARNING_S, ACTIVE_S, DECAY_S }) => {
  let left = s;
  for (const [phase, lasts] of [
    [HazardPhase.Warning, WARNING_S],
    [HazardPhase.Active, ACTIVE_S],
    [HazardPhase.Decay, DECAY_S],
  ]) {
    if (left >= 0 && left < lasts - 1e-9) return { phase, progress: left / lasts };
    left -= lasts;
  }
  return null;
};
const over = (s, pan = 0) => {
  const at = Math.round(s * SIM.ECHO_HZ);
  const phase = phaseAt(s, HAZARDS.ERUPTION);
  if (phase === null) return {};
  return {
    vent: { ...phase, pan, news: at === 0 },
    bursts: at === Math.round(WARNING_S * SIM.ECHO_HZ) ? [{ pan, near: 1, caught: true }] : [],
  };
};
/** And one in a storm, `s` seconds after it starts to gather. It is news again as it sets in. */
const STORM_S = HAZARDS.STORM.WARNING_S;
const caught = (s, pan = 0) => {
  const at = Math.round(s * SIM.ECHO_HZ);
  const phase = phaseAt(s, HAZARDS.STORM);
  const news = at === 0 || at === Math.round(STORM_S * SIM.ECHO_HZ);
  return phase === null ? {} : { storm: { ...phase, pan, news } };
};
/** The stir as a hull sails over it, and just before it goes off. */
add('vent:first', { bus: 'self', seconds: CUE_S }, (now) => ({ self: over(now) }));
add('vent:halfway', { bus: 'self', seconds: CUE_S }, (now) => ({ self: over(10 + now) }));
add('vent:last', { bus: 'self', seconds: CUE_S }, (now) => ({
  self: over(WARNING_S - CUE_S + now),
}));
/** The storm as it gathers, just before it sets in, as it does, and standing, over the plant too. */
add('storm:first', { bus: 'self', seconds: CUE_S }, (now) => ({ self: caught(now) }));
add('storm:last', { bus: 'self', seconds: CUE_S }, (now) => ({
  self: caught(STORM_S - CUE_S + now),
}));
add('storm:sets-in', { bus: 'self', seconds: CUE_S }, (now) => ({ self: caught(STORM_S + now) }));
add('storm:stands', { bus: 'self' }, (now) => ({ self: caught(STORM_S + 5 + now) }));
add('storm:subsides', { bus: 'self', seconds: CUE_S }, (now) => ({
  self: caught(STORM_S + HAZARDS.STORM.ACTIVE_S + HAZARDS.STORM.DECAY_S - CUE_S + now),
}));

// --- §3: contacts, as shipped, with §8's families off -----------------------
for (const [name, tier] of [
  ['tier1', Tier.Contact],
  ['tier2', Tier.Bearing],
  ['tier3', Tier.Classification],
  ['tier4', Tier.Track],
]) {
  add(`contact:${name}`, { bus: 'contact' }, () => ({ contacts: [contact(1, tier)] }));
  /** And once it is news no longer: what the next one is heard over. */
  add(`contact:${name}-known`, { bus: 'contact', seconds: LONG_S, from: 5 }, () => ({
    contacts: [contact(1, tier)],
  }));
  /** And with the force running silent, which brings it forward: what residue is held under. */
  add(`contact:${name}-known-silent`, { bus: 'contact', seconds: LONG_S, from: 5 }, () => ({
    self: SILENT,
    contacts: [contact(1, tier)],
  }));
}
/**
 * The two that are sent a depth, with the layer between them and the hull in hand (§9,
 * "Crossing the layer"): each against its `-known`, and both against Tier 2's.
 */
for (const [name, tier] of [
  ['tier3', Tier.Classification],
  ['tier4', Tier.Track],
]) {
  add(`contact:${name}-known-across`, { bus: 'contact', seconds: LONG_S, from: 5 }, () => ({
    contacts: [contact(1, tier, { across: true })],
  }));
}
/** A creature after something: the turn itself, what follows, and a bus full of them. */
const ROUSED = { fauna: FaunaSpecies.Draymaw, roused: true };
add('contact:creature-turns', { bus: 'contact' }, (_, i) => ({
  contacts: [contact(1, Tier.Classification, { ...ROUSED, ...(i === 0 ? { turned: true } : {}) })],
}));
add('contact:creature-roused', { bus: 'contact', seconds: LONG_S, from: 5 }, () => ({
  contacts: [contact(1, Tier.Classification, ROUSED)],
}));
add('contacts:roused-silent', { bus: 'contact', seconds: LONG_S, from: 5 }, () => ({
  self: SILENT,
  contacts: Array.from({ length: 8 }, (_, i) =>
    contact(i, Tier.Track, { bearing: 0.8 * i, rangeM: 250 + 100 * i, ...ROUSED })
  ),
}));
/** The faintest of those: made out better, and far off. */
add('contact:far-known-silent', { bus: 'contact', seconds: LONG_S, from: 5 }, () => ({
  self: SILENT,
  contacts: [contact(1, Tier.Bearing, { rangeM: 6000 })],
}));
/** And while one hull of several goes quiet, which opens the water as well (§4). */
add('contact:tier1-known-opening', { bus: 'contact', seconds: LONG_S, from: 5 }, () => ({
  self: OPENING,
  contacts: [contact(1, Tier.Contact)],
}));
/**
 * A mission's fixture, heard for a second in every five, and the same once it has
 * stopped: its last strike is at 20 s and the reading starts six seconds later.
 */
const fixture = (now, until = Infinity) => {
  const last = Math.floor(Math.min(now, until) / 5) * 5 + 1 - TICK_S;
  const unheard = Math.max(0, now - last);
  return contact(1, Tier.Classification, {
    freshness: unheard < TICK_S / 2 ? 1 : Math.max(0.01, 1 - unheard / 20),
  });
};
add('contact:fixture', { bus: 'contact', seconds: LONG_S, from: 5 }, (now) => ({
  contacts: [fixture(now)],
}));
add('contact:fixture-stopped', { bus: 'contact', seconds: 36, from: 26 }, (now) => ({
  contacts: [fixture(now, 20)],
}));
const crowd = Array.from({ length: 12 }, (_, i) =>
  contact(i, i % 3 === 0 ? Tier.Contact : Tier.Bearing, {
    ...(i % 3 === 0 ? {} : { bearing: i, rangeM: 700 + 250 * i }),
  })
);
/** A bus full of what is already known, and all of it forward. */
add('contacts:known-silent', { bus: 'contact', seconds: LONG_S, from: 5 }, () => ({
  self: SILENT,
  contacts: crowd.slice(0, 8),
}));
/** More than the bus has voices for, all on one snapshot, as a reconnection sends them. */
add('contacts:at-once', { bus: 'contact' }, () => ({ contacts: crowd }));
/** One live contact among echoes of eight that have gone. */
add('contacts:among-echoes', { bus: 'contact' }, (now) => ({
  contacts: [
    contact(99, Tier.Bearing),
    ...crowd.slice(0, 8).map((each) => ({ ...each, freshness: Math.max(0.05, 1 - now / 10) })),
  ],
}));

/** §8's families, for #731's audition: one apiece, and the setting on. */
const FAMILIES = [
  ['consortium', { faction: Faction.Bathyarch }],
  ['commune', { faction: Faction.Pelagia }],
  ['directorate', { faction: Faction.Directorate }],
  ['knights', { faction: Faction.Hadron }],
  ['creature', { fauna: FaunaSpecies.Sounder }],
  ['creature-roused', { fauna: FaunaSpecies.Draymaw, roused: true }],
  ['ordnance', { ordnance: OrdnanceKind.Torpedo }],
];
/** A full bus of tracks round the player, 250 to 950 m off, of whatever `who` says each is. */
const tracked = (who) =>
  Array.from({ length: 8 }, (_, i) =>
    contact(i, Tier.Track, { bearing: 0.8 * i, rangeM: 250 + 100 * i, ...who(i) })
  );
for (const [name, is] of FAMILIES) {
  add(`timbre:${name}`, { bus: 'contact', timbre: true }, () => ({
    contacts: [contact(1, Tier.Classification, is)],
  }));
  /** Eight of it, known, and forward: what must stay under the exposure strike (§12). */
  add(
    `timbre:${name}-known-silent`,
    { bus: 'contact', seconds: LONG_S, from: 5, timbre: true },
    () => ({
      self: SILENT,
      contacts: tracked(() => is),
    })
  );
}
/** And two of each navy, which is a crowd no one family sets the level of. */
add(
  'timbre:navies-known-silent',
  { bus: 'contact', seconds: LONG_S, from: 5, timbre: true },
  () => ({
    self: SILENT,
    contacts: tracked((i) => FAMILIES[i % 4][1]),
  })
);

// --- §9: the water, and what is tuned in it ---------------------------------
/**
 * One strike in each water and no more of the contact, so what is left is what the water
 * does with it ("The tails"), or in kelp and the ruins the contact's own wash. A mission's
 * fixture is the one thing heard once and let go.
 */
for (const [name, biome] of Object.entries(Biome)) {
  if (typeof biome !== 'number') continue;
  add(
    `tail:${name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase()}`,
    { bus: 'contact', seconds: CUE_S },
    (_, i) => ({
      contacts:
        i === 0 ? [] : [contact(1, Tier.Classification, { biome, freshness: i === 1 ? 1 : 0.98 })],
    })
  );
}
for (const [name, biome] of Object.entries(Biome)) {
  if (typeof biome !== 'number') continue;
  add(`water:${name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase()}`, { bus: 'world' }, () => ({
    self: {},
    tuned: around(biome, { crystal: 0 }),
  }));
}
// Silent Running opens the bus, so this is as loud as water gets: what a contact
// has to be heard over (§9).
for (const [name, biome] of [
  ['water:silent-running', Biome.OpenWater],
  ['water:silent-running-vent', Biome.ThermalVein],
]) {
  add(name, { bus: 'world' }, () => ({ self: SILENT, tuned: around(biome, { crystal: 0 }) }));
}
/** The same vent with somebody speaking all the while, which it stands back for (§13). */
add('water:silent-running-vent-line', { bus: 'world', from: 5 }, (_, i) => ({
  self: SILENT,
  tuned: around(Biome.ThermalVein, { crystal: 0 }),
  say:
    i % (3 * SIM.ECHO_HZ) === 0
      ? [{ voice: 'concern', speakerId: 'the-grid', text: 'The grid holds. '.repeat(8) }]
      : [],
}));
/**
 * And where it is somebody's ("The regions"): six places, on the ground they stand on. The
 * shares are what the ear has round it there, open water first, as `Biome` has them.
 */
for (const [name, shares, region] of [
  ['the-holding', [0, 0.83, 0, 0, 0, 0.17], { works: 1 }],
  ['shallow-band', [0, 0, 0, 0.44, 0, 0.56], { works: 0.4 }],
  ['marr-plateau', [0, 0, 0.67, 0.33, 0, 0], { hush: 0.7 }],
  ['galleries', [0, 0, 0, 0.29, 0, 0.71], { hush: 1 }],
  ['drowned-city', [0, 0, 0, 0.1, 0, 0.9], { shadow: 1 }],
  ['the-lip', [0, 0, 0, 0.5, 0.5, 0], { indraught: 1 }],
]) {
  const tuned = () =>
    around(null, { shares, crystal: shares[4], region: { ...NOBODYS, ...region } });
  add(`region:${name}`, { bus: 'world', seconds: LONG_S, from: 5 }, () => ({
    self: {},
    tuned: tuned(),
  }));
  add(`region:${name}-silent`, { bus: 'world', seconds: LONG_S, from: 5 }, () => ({
    self: SILENT,
    tuned: tuned(),
  }));
}
const line = (hpFraction) => ({ pan: 0, rangeM: 200, hpFraction });
/** The notes by themselves. What stands around them is `water:resonance-field`. */
const crystal = (over = {}) => around(Biome.ResonanceField, { shares: [], ...over });
for (const [name, self, tuned] of [
  ['crystal:field', {}, crystal()],
  ['crystal:chapter-house', {}, crystal({ riseM: 250 })],
  ['crystal:silent-running', SILENT, crystal()],
  ['crystal:line', {}, crystal({ corridor: line(1) })],
  ['crystal:line-failing', {}, crystal({ corridor: line(0.35) })],
  ['open-water:line-failing', {}, around(Biome.OpenWater, { corridor: line(0.35) })],
]) {
  add(name, { bus: 'world' }, () => ({ self, tuned }));
}

// --- §6: residue, where its margin is hardest to keep -------------------------
// Against `contact:tier1-known-silent`, the one contact range never moves. One kind
// at a time is not enough: they lie in one place, and it was the sum that broke it.
for (const [name, marks] of [
  ...Object.entries(EchoMarkKind)
    .filter(([, kind]) => typeof kind === 'number')
    .map(([name, kind]) => [name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase(), [[kind, 6]]]),
  [
    'razed-base',
    [
      [EchoMarkKind.DestroyedStructure, 3],
      [EchoMarkKind.Battle, 1.5],
      [EchoMarkKind.TorpedoWake, 1],
    ],
  ],
  [
    'all-of-it',
    [
      [EchoMarkKind.DestroyedStructure, 6],
      [EchoMarkKind.Battle, 6],
      [EchoMarkKind.TorpedoWake, 6],
      [EchoMarkKind.IndustrialHum, 6],
    ],
  ],
]) {
  add(`residue:${name}`, { bus: 'world', seconds: LONG_S }, () => ({
    self: SILENT,
    marks: new Map(marks),
  }));
}
/** And against `contact:tier1-known-opening`. */
add('residue:razed-base-opening', { bus: 'world', seconds: LONG_S }, () => ({
  self: OPENING,
  marks: new Map([
    [EchoMarkKind.DestroyedStructure, 3],
    [EchoMarkKind.Battle, 1.5],
    [EchoMarkKind.TorpedoWake, 1],
  ]),
}));

// --- §10: the score and the port --------------------------------------------
for (const band of SELF_BANDS) {
  add(`score:${band.label.replace(/\s+/g, '-')}`, { bus: 'music', seconds: MUSIC_S }, () => ({
    self: { fleetSig: band.maxSig },
  }));
}
add('score:silent-running', { bus: 'music' }, () => ({ self: SILENT }));
/** Where a match spends its time: something tracked, and none of it new. */
add('score:over-a-contact', { bus: 'music', seconds: MUSIC_S }, () => ({
  self: { fleetSig: 80 },
  contacts: [contact(1, Tier.Bearing)],
}));
CASES.port = { port: true, seconds: MUSIC_S };

// --- §5 and §13: everything that happens once ---------------------------------
/** The tick a cue lands on: late enough that nothing is still fading in. */
const AT = 5;
function cue(name, bus, self) {
  add(`cue:${name}`, { bus, seconds: CUE_S }, (_, i) => ({ self: i === AT ? self : {} }));
}
const happened = (kind, count = 1, over = {}) =>
  Array.from({ length: count }, (_, unitId) => ({ kind, unitId, ...over }));
cue('exposure', 'self', { events: happened(SelfEventKind.Exposed, 1, { bearing: 0.4 }) });
cue('ping', 'self', { events: happened(SelfEventKind.Ping) });
/**
 * A ping and all it finds: the contacts arrive with the transmission, and the
 * echoes and the locks after it. One thing the player did, on two buses, and the
 * one that comes nearest to the strike (§12), nearest of all in a trench, where
 * every one of them is heard twice.
 */
for (const [name, foundM, biome] of [
  ['finding-2', [120, 200], Biome.OpenWater],
  ['finding-6', [120, 200, 400, 550, 700, 320], Biome.OpenWater],
  ['in-a-trench', [60, 100, 140, 180, 90], Biome.AbyssalTrench],
]) {
  const found = foundM.map((rangeM, id) =>
    contact(id, Tier.Track, { rangeM, biome, bearing: 0.7 * id })
  );
  add(`cue:ping-${name}`, { bus: ['self', 'contact'], seconds: CUE_S + 3 }, (_, i) => ({
    self: {
      fleetSig: i >= AT && i < AT + 3 * SIM.ECHO_HZ ? 95 : 5,
      events: i === AT ? happened(SelfEventKind.Ping) : [],
      returns:
        i === AT
          ? found.map(({ id, rangeM, bearing }) => ({
              rangeM,
              pan: Math.cos(bearing),
              contactId: id,
            }))
          : [],
    },
    contacts:
      i < AT
        ? []
        : found.map((each) => (i === AT ? { ...each, lockInS: returnDelayS(each.rangeM) } : each)),
  }));
}
cue('routine-ping', 'self', { events: happened(SelfEventKind.Ping, 1, { routine: true }) });
cue('breaking-silence', 'self', { events: happened(SelfEventKind.BreakSilence) });
cue('breaking-silence-x8', 'self', { events: happened(SelfEventKind.BreakSilence, 8) });
cue('blow', 'self', { events: happened(SelfEventKind.Damaged) });
cue('loss', 'self', { events: happened(SelfEventKind.Lost) });
/**
 * And eleven more, at eleven other moments. One is never the same as another by design,
 * so what §12 gives for it is the middle of the twelve.
 */
for (let take = 2; take <= 12; take++) {
  add(`cue:loss-take-${take}`, { bus: 'self', seconds: CUE_S }, (_, i) => ({
    self: i === AT + take ? { events: happened(SelfEventKind.Lost) } : {},
  }));
}
/** A Freighter and as many hulls as it can hold, which is one loss to the ear. */
cue('loss-x7', 'self', { events: happened(SelfEventKind.Lost, 7) });
/** And of a hull that one blow finished, which is heard with the blow. */
cue('loss-to-a-blow', 'self', {
  events: [...happened(SelfEventKind.Damaged), ...happened(SelfEventKind.Lost)],
});
/** A vent going off: under a hull, and as weather, beside the ear and most of the way out. */
cue('eruption', 'self', { bursts: [{ pan: 0, near: 1, caught: true }] });
cue('eruption-near', 'world', { bursts: [{ pan: 0, near: 1, caught: false }] });
cue('eruption-far', 'world', { bursts: [{ pan: 0, near: 0.3, caught: false }] });
/** An own mine or charge going off: beside the ear, and as far from it as it dulls. */
cue('bang', 'self', { bangs: [{ pan: 0, near: 1 }] });
cue('bang-far', 'self', { bangs: [{ pan: 0, near: 0 }] });
/** Twelve on one tick, which are one, and nine in a string, a snapshot apart. */
cue('bang-x12', 'self', { bangs: Array.from({ length: 12 }, () => ({ pan: 0, near: 1 })) });
add('cue:bang-string', { bus: 'self', seconds: CUE_S }, (now, i) => ({
  self: i >= AT && i < AT + 9 ? { bangs: [{ pan: 0, near: 1 }] } : {},
}));
/**
 * The bells of the player's own rows (§4): one beside the ear and as far as it dulls, five
 * for a walk that has come back, and all seven, spread over the terrace and at the ear.
 */
const bells = (call, nears) => ({
  bells: { call, bells: nears.map((near, k) => ({ pan: 0.9 * Math.sin(2 * k), near })) },
});
cue('bell', 'self', bells(BellCall.Convened, [1]));
cue('bell-far', 'self', bells(BellCall.Convened, [0]));
add('cue:bells-5', { bus: 'self', seconds: CUE_S }, (_, i) => ({
  self: i === AT ? bells(BellCall.Altered, [0.9, 0.7, 0.6, 0.4, 0.8]) : {},
}));
cue('bells-7', 'self', bells(BellCall.Every, [0.9, 0.7, 0.6, 0.4, 0.8, 0.7, 0.5]));
cue('bells-7-near', 'self', bells(BellCall.Every, [1, 1, 1, 1, 1, 1, 1]));
/**
 * The hull in hand crossing the layer (§9): alone, and over the plant of the dive that
 * takes it there, with that plant by itself to read it against.
 */
cue('crossing', 'self', { crossed: true });
for (const [name, crosses] of [
  ['diving', false],
  ['crossing-diving', true],
]) {
  add(`cue:${name}`, { bus: 'self', seconds: CUE_S }, (_, i) => ({
    self: { fleetSig: DEPTH.DESCENT_SIG, crossed: crosses && i === 2 * AT },
  }));
}
/**
 * A held tone (§4), by the fleet of the one hull that holds it: a sowing's, a tuning's as it
 * starts and as it ends, and the Second Chord's. Then the reply, and a tuning's last three
 * seconds with its ringing off and the reply, and the same three broken.
 */
const holding = (sig, share, over = {}) => ({
  fleetSig: sig,
  plantSig: 0,
  tone: { sig, share, ...over },
});
const ends = (heldS, over = {}) => ({
  events: happened(SelfEventKind.ToneEnded, 1, { tone: { heldS, ofS: 20, ...over } }),
});
for (const [name, sig, share] of [
  ['sowing', 45, 1],
  ['tuning-first', 80, 0],
  ['tuning', 80, 1],
  ['second-chord', 100, 1],
]) {
  add(`tone:${name}`, { bus: 'self' }, () => ({ self: holding(sig, share) }));
}
/**
 * The five a name can be (§4, #2571), each as it ends: none may be louder than another. Then one
 * that is finished as another hull's is half done: another name's, which comes in over the
 * ringing, and the same one's, which waits for a gap. The first is hull 0's, as `ends` has it.
 */
const playing = (interval, share, unitId = 0) => holding(80, share, { name: { interval, unitId } });
for (const interval of ['third', 'fourth', 'fifth', 'sixth', 'octave']) {
  add(`tone:name-${interval}`, { bus: 'self' }, () => ({ self: playing(interval, 1) }));
}
for (const [name, next] of [
  ['name-to-name', 'octave'],
  ['name-twice', 'sixth'],
]) {
  add(`tone:${name}`, { bus: 'self', seconds: 8 }, (_, i) => ({
    self:
      i < 20
        ? playing('sixth', (80 + i) / 100)
        : {
            ...playing(next, (50 + i - 20) / 100, 1),
            ...(i === 20 ? ends(20, { interval: 'sixth' }) : {}),
          },
  }));
}
cue('reply', 'self', ends(20, { answered: true }));
for (const [name, end] of [
  ['held', ends(20, { answered: true })],
  ['broken', ends(19)],
]) {
  add(`scene:tone-${name}`, { seconds: 8 }, (_, i) => ({
    self:
      i < 15 ? holding(80, (85 + i) / 100) : i === 15 ? { fleetSig: 80, plantSig: 5, ...end } : {},
  }));
}
/** And a strike under the loudest of them, which has to be the louder (§12). */
add('scene:strike-under-second-chord', { seconds: CUE_S }, (_, i) => ({
  self: {
    ...holding(100, 1),
    events: i === 10 ? happened(SelfEventKind.Exposed, 1, { bearing: 0.4 }) : [],
  },
}));
/**
 * The Sounder's answering call (§5), which is eight seconds long: alone, and where the
 * world bus is lowest, at full plant with a contact arriving. The two have to read the
 * same, and be over the plant and the contact as they stand while it sounds.
 */
const calling =
  (over = {}) =>
  (_, i) => ({
    self: { ...over, sounderCall: i === AT },
    ...(over.fleetSig === undefined || i < AT ? {} : { contacts: [contact(1, Tier.Contact)] }),
  });
const CALL_LONG_S = CUE_S + 5;
add('cue:sounder', { bus: 'world', seconds: CALL_LONG_S }, calling());
add('cue:sounder-under-it-all', { bus: 'world', seconds: CALL_LONG_S }, calling({ fleetSig: 85 }));
add('cue:sounder-over-plant', { bus: 'self', seconds: CALL_LONG_S }, calling({ fleetSig: 85 }));
add('scene:sounder', { seconds: CALL_LONG_S }, calling({ fleetSig: 85 }));
cue('bite', 'self', { events: happened(SelfEventKind.SourBleed) });
cue('own-gun', 'self', { events: happened(SelfEventKind.Fired, 1, { bearing: 0.4 }) });
cue('broadside', 'self', { events: happened(SelfEventKind.Fired, 8, { bearing: 0.4 }) });
cue('idle-notice', 'ui', { events: happened(SelfEventKind.HarvesterIdle) });
for (const [voice, speakerId] of [
  ['concern', 'the-grid'],
  ['plateaus', 'the-bloom'],
  ['cohorts', 'those-below'],
  ['order', 'the-chapter'],
  ['court', 'the-record'],
]) {
  add(`line:${voice}`, { bus: 'speech', seconds: CUE_S }, (_, i) => ({
    self: {},
    say:
      i === AT
        ? [{ voice, speakerId, text: 'The tender is loaded and the flight has water.' }]
        : [],
  }));
}

// --- §9: ground that is coming down ------------------------------------------
/** Each level alone, over a quiet fleet and over full plant, which may not move it. */
for (const complaint of [1, 2, 3]) {
  add(`ground:${complaint}`, { bus: 'world', seconds: LONG_S, from: 4 }, () => ({
    self: {},
    complaint,
  }));
  add(`ground:${complaint}-full-plant`, { bus: 'world', seconds: LONG_S, from: 4 }, () => ({
    self: { fleetSig: 80 },
    complaint,
  }));
}

// --- the whole mix ------------------------------------------------------------
/**
 * The scene in #663's screenshot — SIG 35, "DRIVE HUM", "TRACKED x7" on the
 * Sorrowgate prologue, in abyssal water — and the same picture at full plant.
 */
const SORROWGATE = [
  contact(1, Tier.Bearing, { bearing: 4.36, rangeM: 900 }),
  contact(2, Tier.Bearing, { bearing: 5.39, rangeM: 2200 }),
  contact(3, Tier.Bearing, { bearing: 5.6, rangeM: 2600 }),
  contact(4, Tier.Track, { bearing: 3.14, rangeM: 500, faction: Faction.Directorate }),
  contact(5, Tier.Classification, { bearing: 1.2, rangeM: 900, faction: Faction.Pelagia }),
  contact(6, Tier.Track, { bearing: 2.1, rangeM: 1000, faction: Faction.Bathyarch }),
  contact(7, Tier.Track, { bearing: 0.4, rangeM: 800, faction: Faction.Bathyarch }),
].map((each) => ({ ...each, biome: Biome.AbyssalTrench }));
for (const fleetSig of [35, 80]) {
  add(`scene:sorrowgate-sig${fleetSig}`, { seconds: MUSIC_S / 2 }, () => ({
    self: { fleetSig },
    contacts: SORROWGATE,
    tuned: around(Biome.AbyssalTrench),
  }));
}
/**
 * A fight at full plant, and the same one being lost: two hulls and then a third,
 * which is a new sound only for being two seconds later. And the same one over the
 * player's own minefield, where three go off in a row and then one alone.
 */
for (const [name, lostOn, minesOn] of [
  ['fight', [], []],
  ['losing-a-fight', [20, 24, 34], []],
  ['mining-a-fight', [], [20, 21, 23, 34]],
]) {
  add(`scene:${name}`, { seconds: BED_S }, (_, i) => ({
    self: {
      fleetSig: 80,
      events: [
        ...(i % 4 === 0 ? happened(SelfEventKind.Fired, 2, { bearing: 0.4 }) : []),
        ...(i === 8 || i === 28
          ? happened(SelfEventKind.Damaged).map((each) => ({ ...each, unitId: i }))
          : []),
        ...(lostOn.includes(i) ? happened(SelfEventKind.Lost) : []),
      ],
      bangs: minesOn.includes(i) ? [{ pan: 0.4, near: 0.8 }] : [],
    },
    contacts: SORROWGATE.map((each) => ({ ...each, biome: Biome.OpenWater })),
    tuned: around(Biome.OpenWater),
  }));
}
/** A hull taken down through the layer with contacts about, and the same dive with no layer. */
for (const [name, crosses] of [
  ['dive', false],
  ['dive-through-the-layer', true],
]) {
  // Read once the contacts are no news, whose own arrival is louder than either.
  add(`scene:${name}`, { seconds: BED_S, from: CUE_S }, (_, i) => ({
    self: { fleetSig: DEPTH.DESCENT_SIG, crossed: crosses && i === 6 * SIM.ECHO_HZ },
    contacts: SORROWGATE.slice(0, 3),
    tuned: around(Biome.OpenWater),
  }));
}
/**
 * A harvester that stays on a vent, at the SIG it works at, in the loudest water there
 * is: twenty-five seconds of warning, the burst, and the hull going a few seconds later.
 */
add('scene:eruption', { seconds: 36 }, (now, i) => ({
  self: {
    fleetSig: 45,
    ...over(now - 1),
    events: i === Math.round(32.4 * SIM.ECHO_HZ) ? happened(SelfEventKind.Lost) : [],
  },
  tuned: around(Biome.ThermalVein),
}));
/** And a whole storm, on a hull at a harvester's SIG with enough of its own to come through it. */
add('scene:storm', { seconds: 54 }, (now) => ({
  self: { fleetSig: 45, ...caught(now - 1) },
  tuned: around(Biome.OpenWater),
}));
/**
 * Asset Recovery at the plant it is played at, with no complaint in it and with each
 * level of one: what the one adds to the other is what a player is told.
 */
for (const complaint of [null, 1, 2, 3]) {
  add(`scene:haul-home-${complaint ?? 'silent'}`, { seconds: BED_S }, () => ({
    self: { fleetSig: 80 },
    contacts: SORROWGATE.map((each) => ({ ...each, biome: Biome.OpenWater })),
    tuned: around(Biome.OpenWater),
    complaint,
  }));
}
/** And the two quietest a match gets: nothing detected, and nothing running. */
add('scene:idle', { seconds: MUSIC_S / 2 }, () => ({
  self: { fleetSig: 8 },
  tuned: around(Biome.OpenWater),
}));
add('scene:silent-running', { seconds: MUSIC_S / 2 }, () => ({
  self: SILENT,
  tuned: around(Biome.OpenWater),
}));
/**
 * The most the graph can be asked for on one tick, with §11's +12 dB on the
 * contacts. Not a match: the case §12's true peak has to survive.
 */
add('scene:everything', { seconds: CUE_S, boost: true }, (_, i) => ({
  self: {
    fleetSig: 95,
    sounderCall: i === AT,
    events:
      i === AT
        ? [
            ...happened(SelfEventKind.Exposed, 3, { bearing: 0.4 }).map((event, k) => ({
              ...event,
              bearing: k,
            })),
            ...happened(SelfEventKind.BreakSilence),
            ...happened(SelfEventKind.Ping),
            ...happened(SelfEventKind.Damaged),
            ...happened(SelfEventKind.Fired, 12, { bearing: 0.4 }),
          ]
        : [],
  },
  contacts:
    i >= AT
      ? SORROWGATE.map((each) => ({ ...each, rangeM: 200, ...(i === AT ? { lockInS: 0 } : {}) }))
      : [],
  tuned: around(Biome.ResonanceField, { riseM: 250 }),
}));
CASES['scene:everything'].boost = 4;

/** Boot what a case asks for against `context`, and hand back its tick. */
function boot(context, { bus, port, timbre, boost, script }, profile) {
  // The engine makes its own context, and asks it whether it is running.
  window.AudioContext = function OfflineStandIn() {
    return context;
  };
  Object.defineProperty(context, 'state', { get: () => 'running' });
  const engine = new AudioEngine(port === true ? 'port' : 'match');
  engine.setSpeakerProfile(profile);
  engine.setContactTimbre(timbre === true);
  engine.start();
  if (bus) for (const each of BUSES) if (![bus].flat().includes(each)) engine.setBusTrim(each, 0);
  if (boost !== undefined) engine.setBusTrim('contact', boost);

  // The music queues itself from a timer, and a render is over before one goes
  // off, so the driver asks on the tick instead.
  if (port === true) {
    const bed = new MenuBed(context, engine.graph.music, ensureNoiseBuffer(context));
    bed.start();
    return () => bed.pump();
  }
  return (now, i) => {
    const tick = i * (SIM.TICK_HZ / SIM.ECHO_HZ);
    const { self, contacts, marks, tuned, complaint, say = [] } = script(now, i);
    if (contacts !== undefined) engine.applyContacts({ tick, entries: contacts });
    if (self !== undefined) engine.applySelf({ ...FLEET, ...self, tick });
    if (marks !== undefined) engine.applyMarks(marks);
    if (tuned !== undefined) engine.applyTuned(tuned);
    if (complaint !== undefined) engine.applyComplaint(complaint);
    for (const each of say) engine.say(each, false);
    engine.onEchoTick();
    engine.score.pump();
  };
}

/**
 * Render one case and hand back its channels.
 *
 * Driven *while* it renders: the context stops at each tick, the tick runs, and
 * it goes on. A run laid down ahead of time is one where every parameter a tick
 * reads back still holds what it held at zero, and where nothing has ended.
 */
async function render(name, { seconds = null, profile = false, rate = RATE } = {}) {
  const spec = CASES[name];
  if (spec === undefined) throw new Error(`unknown case: ${name}`);
  const from = spec.from ?? 0;
  const length = from + (seconds ?? spec.seconds);
  const context = new OfflineAudioContext(2, Math.round(length * rate), rate);
  const tick = boot(context, spec, profile);
  const errors = [];
  tick(0, 0);
  for (let i = 1; i * TICK_S < length; i++) {
    void context.suspend(i * TICK_S).then(() => {
      try {
        tick(context.currentTime, i);
      } catch (error) {
        errors.push(error);
      }
      return context.resume();
    });
  }
  const buffer = await context.startRendering();
  if (errors.length > 0) throw errors[0];
  // Base64 rather than an array of numbers: the driver reads this back over
  // the DevTools protocol, which serialises every element as JSON text. A
  // twenty-second stereo render is two million samples, and handing them over
  // one decimal literal at a time costs minutes per case. The bytes are the
  // same Float32 the renderer produced either way.
  const channels = [];
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const heard = buffer.getChannelData(c).slice(Math.round(from * rate));
    const bytes = new Uint8Array(heard.buffer);
    let binary = '';
    const CHUNK = 0x8000;
    for (let i = 0; i < bytes.length; i += CHUNK) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    channels.push(btoa(binary));
  }
  return channels;
}

globalThis.audioMeter = { render, cases: () => Object.keys(CASES) };
