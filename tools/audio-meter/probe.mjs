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
 * Each case leaves up **one bus**, or all of them. #663's question is which layer
 * is uncomfortable, and a render of everything at once answers that no better
 * than listening to it did; how loud the thing in the player's hand is, is the
 * other question, and only everything at once answers that.
 */

import {
  Biome,
  EchoMarkKind,
  Faction,
  ResolutionTier as Tier,
  SIM,
  SelfEventKind,
} from '@echoes/shared';
import { AudioEngine } from '../../packages/frontend/src/audio/engine.ts';
import { MenuBed } from '../../packages/frontend/src/audio/menuBed.ts';
import { ensureNoiseBuffer } from '../../packages/frontend/src/audio/noise.ts';
import { SELF_BANDS } from '../../packages/frontend/src/audio/selfNoise.ts';

const TICK_S = 1 / SIM.ECHO_HZ;
/** Render rate, pinned: loudness.mjs's K-weighting is tabulated for 48 kHz. */
const RATE = 48000;
const BUSES = ['music', 'world', 'contact', 'speech', 'self', 'ui'];

/** Seconds a case needs: a cue, a bed, and music, whose phrase is 48. */
const CUE_S = 5;
const BED_S = 12;
const MUSIC_S = 48;

const CASES = {};

/**
 * One case: what is up, for how long, and what is true on tick `i` at `now`.
 *
 * `script` returns any of `self` (over a quiet fleet), `contacts`, `marks`,
 * `tuned` and `say`. Whatever it leaves out, the engine is not told.
 */
function add(name, { bus = null, seconds = BED_S, timbre = false }, script) {
  CASES[name] = { bus, seconds, timbre, script };
}

const FLEET = { fleetSig: 5, silentRunning: false, sourS: 0, events: [], returns: [], yawRad: 0 };
const SILENT = { silentRunning: true };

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

// --- §3: contacts, as shipped, with §8's families off -----------------------
for (const [name, tier] of [
  ['tier1', Tier.Contact],
  ['tier2', Tier.Bearing],
  ['tier3', Tier.Classification],
  ['tier4', Tier.Track],
]) {
  add(`contact:${name}`, { bus: 'contact' }, () => ({ contacts: [contact(1, tier)] }));
}
const crowd = Array.from({ length: 12 }, (_, i) =>
  contact(i, i % 3 === 0 ? Tier.Contact : Tier.Bearing, {
    ...(i % 3 === 0 ? {} : { bearing: i, rangeM: 700 + 250 * i }),
  })
);
/** More than the bus has voices for, all on one snapshot, as a reconnection sends them. */
add('contacts:at-once', { bus: 'contact' }, () => ({ contacts: crowd }));
/** One live contact among echoes of eight that have gone. */
add('contacts:among-echoes', { bus: 'contact' }, (now) => ({
  contacts: [
    contact(99, Tier.Bearing),
    ...crowd.slice(0, 8).map((each) => ({ ...each, freshness: Math.max(0.05, 1 - now / 10) })),
  ],
}));

/** §8's families, for #731's audition: a navy apiece, and the setting on. */
for (const [name, faction] of [
  ['consortium', Faction.Bathyarch],
  ['commune', Faction.Pelagia],
  ['directorate', Faction.Directorate],
  ['knights', Faction.Hadron],
]) {
  add(`timbre:${name}`, { bus: 'contact', timbre: true }, () => ({
    contacts: [contact(1, Tier.Classification, { faction })],
  }));
}

// --- §9: the water, and what is tuned in it ---------------------------------
for (const [name, biome] of Object.entries(Biome)) {
  if (typeof biome !== 'number') continue;
  add(`water:${name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase()}`, { bus: 'world' }, () => ({
    self: {},
    tuned: around(biome, { crystal: 0 }),
  }));
}
// Silent Running opens the bus, so this is as loud as water gets: what a contact
// has to be heard over, on a phone most of all (§9).
for (const [name, biome] of [
  ['water:silent-running', Biome.OpenWater],
  ['water:silent-running-vent', Biome.ThermalVein],
]) {
  add(name, { bus: 'world' }, () => ({ self: SILENT, tuned: around(biome, { crystal: 0 }) }));
}
const line = (hpFraction) => ({ pan: 0, rangeM: 200, hpFraction });
for (const [name, self, tuned] of [
  ['crystal:field', {}, around(Biome.ResonanceField)],
  ['crystal:silent-running', SILENT, around(Biome.ResonanceField)],
  ['crystal:line', {}, around(Biome.ResonanceField, { corridor: line(1) })],
  ['crystal:line-failing', {}, around(Biome.ResonanceField, { corridor: line(0.35) })],
  ['open-water:line-failing', {}, around(Biome.OpenWater, { corridor: line(0.35) })],
]) {
  add(name, { bus: 'world' }, () => ({ self, tuned }));
}

// --- §6: residue, at its ceiling and where its margin is hardest to keep -----
for (const [name, kind] of Object.entries(EchoMarkKind)) {
  if (typeof kind !== 'number') continue;
  add(
    `residue:${name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase()}`,
    { bus: 'world' },
    () => ({ self: SILENT, marks: new Map([[kind, 6]]) })
  );
}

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
cue('ping-and-echoes', 'self', {
  events: happened(SelfEventKind.Ping),
  returns: [150, 450, 850].map((rangeM, i) => ({ rangeM, pan: i - 1 })),
});
cue('routine-ping', 'self', { events: happened(SelfEventKind.Ping), routinePings: [0] });
cue('breaking-silence', 'self', { events: happened(SelfEventKind.BreakSilence) });
cue('breaking-silence-x8', 'self', { events: happened(SelfEventKind.BreakSilence, 8) });
cue('blow', 'self', { events: happened(SelfEventKind.Damaged) });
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
  if (bus) for (const each of BUSES) if (each !== bus) engine.setBusTrim(each, 0);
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
    const { self, contacts, marks, tuned, say = [] } = script(now, i);
    if (contacts !== undefined) engine.applyContacts({ tick, entries: contacts });
    if (self !== undefined) engine.applySelf({ ...FLEET, ...self, tick });
    if (marks !== undefined) engine.applyMarks(marks);
    if (tuned !== undefined) engine.applyTuned(tuned);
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
async function render(name, { seconds = null, profile = false } = {}) {
  const spec = CASES[name];
  if (spec === undefined) throw new Error(`unknown case: ${name}`);
  const length = seconds ?? spec.seconds;
  const context = new OfflineAudioContext(2, Math.round(length * RATE), RATE);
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
    const bytes = new Uint8Array(buffer.getChannelData(c).buffer.slice(0));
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
