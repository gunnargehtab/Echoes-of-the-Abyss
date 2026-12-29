/**
 * An own hull's searchlight at the High graphics quality (docs/art-direction.md,
 * "An own hull's searchlight"; #1836): what throws one, how bright, and what
 * shadows it. The frames are docs/screenshots/issue-1836/; these hold what a
 * frame cannot, which is limit 5: a silent hull throws nothing. Limit 2, that
 * only an own hull throws or shadows, is held by what the view hands
 * `searchlightsOf`: its own units, typed `OwnUnit`, and never a track.
 *
 * The second describe is "A beam from each lamp" (#1845): the count a class,
 * which docs/asset-prompts-3d.md writes first and which is one for now
 * (#2186), where each lamp looks, and how a frame's six are shared. A hull
 * of two or four there is the kept step: no class has that count today.
 *
 * Where a beam starts is a lamp its hull's model draws (#2177; "A beam
 * starts at a drawn lamp"). These hold what `searchlightsOf` does with the
 * seats a view hands it; test/hullLampSeats.test.mjs holds the seats to the
 * committed models.
 *
 * What an own model casts in a beam is drawn (#1928; "A hull's shadow on a
 * hull"), and test/searchlightCast.test.ts holds it.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Color, DataUtils } from 'three';
import { DEPTH, Faction, HIGH_GRAPHICS, SILENT_RUNNING, statsFor, UnitKind } from '@echoes/shared';
import { HALO_SIG_FLOOR, HALO_SIG_FULL, haloGain } from '../src/game/glow.ts';
import { HULL_LIGHT_ANCHORS, patchHullLight } from '../src/game/hullLight.ts';
import { LIT_GROUND_GLSL } from '../src/game/litGround.ts';
import { FACTION_PALETTE } from '../src/game/palette.ts';
import { depthToWorldY } from '../src/game/perspectiveTerrain.ts';
import {
  beamIrradiance,
  GROUND_HEIGHT_PX_PER_CELL,
  groundHeightTexture,
  groundShade,
  hullLamps,
  isWorkLit,
  NO_GROUND,
  SEARCH_FIRST_NOISE,
  searchFirst,
  SEARCHLIGHT_GLSL,
  SEARCHLIGHT_UNIFORMS,
  searchlightCount,
  searchlightGain,
  searchlightsOf,
  setSearchlights,
  type HullLamp,
  type Searchlight,
  type SearchlightHull,
} from '../src/game/searchlights.ts';

const SPEC = HIGH_GRAPHICS.SEARCHLIGHT;
const LAMPS = HIGH_GRAPHICS.LAMPS;
const GLOW = FACTION_PALETTE[Faction.Pelagia].glow;

/** A level floor at 600 m, as the crater's rim is drawn: 66 m under a hull at 300 m. */
const FLOOR = (): number => -132;

/**
 * A hull as a view hands it over, from a model as it is drawn: its centre,
 * its heading and its box, and the lamps it `draws`. This model draws one a
 * metre under its stem, one on its back a fifth of its length ahead of
 * amidships, and one on each flank, which is every beam a class can carry.
 */
interface Drawn {
  id: number;
  x: number;
  y: number;
  z: number;
  heading: number;
  lengthM: number;
  beamM: number;
  heightM: number;
  sig: number;
  lamps: number;
  work: boolean;
  caster: number;
  fittingM: number;
  draws: readonly HullLamp[];
}

const hull = (over: Partial<Drawn> = {}): SearchlightHull => {
  const drawn: Drawn = {
    id: 1,
    x: 1000,
    y: -66,
    z: 1000,
    heading: 0,
    lengthM: 80,
    beamM: 12,
    heightM: 10,
    sig: HALO_SIG_FULL,
    // One beam, the bow's, as every class throws.
    lamps: 1,
    work: false,
    caster: 0,
    fittingM: LAMPS.FITTING_M,
    draws: ['bow', 'mast', 'port', 'starboard'],
    ...over,
  };
  const { x, y, z, heading, lengthM, beamM, heightM } = drawn;
  const fx = Math.cos(heading);
  const fz = Math.sin(heading);
  // Ahead along the heading, up, and to starboard: the heading turned a quarter toward +z.
  const at = (ahead: number, up: number, starboard: number) => ({
    x: x + fx * ahead - fz * starboard,
    y: y + up,
    z: z + fz * ahead + fx * starboard,
  });
  const lamps: Record<HullLamp, { x: number; y: number; z: number }> = {
    bow: at(lengthM / 2, -1, 0),
    mast: at(lengthM / 5, heightM / 2, 0),
    port: at(0, 0, -beamM / 2),
    starboard: at(0, 0, beamM / 2),
  };
  return {
    id: drawn.id,
    x,
    z,
    heading,
    sig: drawn.sig,
    lamps: drawn.lamps,
    work: drawn.work,
    caster: drawn.caster,
    fittingM: drawn.fittingM,
    seats: Object.fromEntries(drawn.draws.map((lamp) => [lamp, lamps[lamp]])),
  };
};

describe("an own hull's searchlight", () => {
  it('lights the yard outward from its fixture, in the navy glow at its live SIG', () => {
    const yard = { id: 8, x: 90, z: 80, at: { x: 90, y: -102, z: 120 } };
    const at = (sig: number, ground = FLOOR) =>
      searchlightsOf([], GLOW, yard, ground, [{ ...yard, sig }]).lights[0];
    assert.equal(at(15), undefined);
    assert.equal(
      at(45, () => yard.at.y + 1),
      undefined,
      'buried lens, not a floating light'
    );
    const beam = at(35)!;
    assert.deepEqual([beam.structure, beam.lamp], [yard.id, 'work']);
    assert.deepEqual([beam.x, beam.y, beam.z], [yard.at.x, yard.at.y, yard.at.z]);
    assert.equal(beam.dx, 0);
    assert.ok(beam.dy < 0 && beam.dz > 0);
    assert.ok(Math.abs((FLOOR() - beam.y) * (beam.dz / beam.dy) - LAMPS.FLOOD.THROW_M) < 1e-8);
    const rgb = new Color(GLOW).multiplyScalar(SPEC.POWER * HIGH_GRAPHICS.STRUCTURE_BEAM_SHARE);
    assert.deepEqual([beam.r, beam.g, beam.b], rgb.toArray());
    assert.ok(Math.abs(at(28)!.g / beam.g - haloGain(28)) < 1e-9);
    assert.deepEqual(at(90), at(SPEC.GAIN_SIG_CAP));
  });

  it('spends spare bow slots on the nearest yards before masts and never splits a flood pair', () => {
    const yards = [9, 6, 8, 7].map((id) => ({
      id,
      x: id % 2 === 0 ? 980 : 1100,
      z: 1000,
      at: { x: 1050, y: -90, z: 1000 },
      sig: 35,
    }));
    const fleet = [hull({ id: 1, lamps: 4 }), hull({ id: 2, lamps: 4 })];
    const beams = (ships = fleet, works = yards) =>
      searchlightsOf(ships, GLOW, { x: 1000, z: 1000 }, FLOOR, works).lights;
    assert.deepEqual(
      beams().map((b) => b.hull ?? b.structure),
      [1, 2, 6, 8, 7, 9]
    );
    assert.deepEqual(beams(fleet, [...yards].reverse()), beams());
    assert.deepEqual(
      beams(fleet, yards.slice(0, 1)).map((b) => b.lamp),
      ['bow', 'bow', 'work', 'mast', 'mast']
    );
    assert.deepEqual(
      beams(Array.from({ length: 6 }, (_, id) => hull({ id }))).map((b) => b.lamp),
      Array(6).fill('bow')
    );
    // A Harvester's work light is that hull's one beam, so it has the bow's
    // claim and no yard darkens it (#2197).
    const harvesters = [1, 2, 3].map((id) => hull({ id, work: true }));
    assert.deepEqual(
      beams(harvesters).map((b) => b.hull ?? b.structure),
      [1, 2, 3, 6, 8, 7]
    );
  });

  it("takes the lamp halo's gain, so a beam is no louder than the lamps", () => {
    // Limit 5, and gate 3 at High: a lamp's light spreads "only as far as its
    // SIG says, as the halo does".
    for (const sig of [0, 6, HALO_SIG_FLOOR, 18, 28, HALO_SIG_FULL, SPEC.GAIN_SIG_CAP]) {
      assert.equal(searchlightGain(sig), haloGain(sig), `SIG ${sig}`);
    }
    assert.equal(searchlightGain(HALO_SIG_FLOOR), 0);
    assert.equal(searchlightGain(HALO_SIG_FULL), 1);
    // And it stops climbing where the halo does not: a pool is ground a mark
    // stands on.
    assert.equal(searchlightGain(80), searchlightGain(SPEC.GAIN_SIG_CAP));
    assert.equal(searchlightGain(95), searchlightGain(SPEC.GAIN_SIG_CAP));
    assert.ok(searchlightGain(SPEC.GAIN_SIG_CAP) > 1);
  });

  it('is dark on Silent Running, by construction', () => {
    // "A hull on Silent Running does not floodlight the seabed." The server
    // holds a silent hull inside this band, all of it under the halo's floor.
    assert.ok(SILENT_RUNNING.SIG_MAX < HALO_SIG_FLOOR);
    for (let sig = SILENT_RUNNING.SIG_MIN; sig <= SILENT_RUNNING.SIG_MAX; sig++) {
      assert.equal(searchlightGain(sig), 0);
      const { lights } = searchlightsOf([hull({ sig })], GLOW, { x: 1000, z: 1000 }, FLOOR);
      assert.equal(lights.length, 0, `a hull at SIG ${sig} throws a beam`);
    }
  });

  it("throws one beam a loud hull, from the lamp at its stem, in its navy's glow", () => {
    const { lights } = searchlightsOf(
      [hull({ heading: Math.PI / 2 })],
      GLOW,
      { x: 0, z: 0 },
      FLOOR
    );
    assert.equal(lights.length, 1);
    const [beam] = lights;
    // Heading a quarter turn from +x looks along +z: plan y is the world's z.
    // The beam starts at the lamp the model draws at its stem (#2177), and
    // not 3 m off the bow in open water, where the accepted step hung it.
    assert.ok(Math.abs(beam!.x - 1000) < 1e-9);
    assert.ok(Math.abs(beam!.z - (1000 + 40)) < 1e-9);
    assert.equal(beam!.y, -66 - 1);
    assert.ok(Math.abs(Math.hypot(beam!.dx, beam!.dy, beam!.dz) - 1) < 1e-9);
    assert.ok(beam!.dz > 0 && Math.abs(beam!.dx) < 1e-9);
    // It looks at the ground a throw ahead of the lamp.
    const fall = beam!.y - FLOOR();
    assert.ok(Math.abs(-beam!.dy / beam!.dz - fall / SPEC.THROW_M) < 1e-9);
    // Hue is the navy's (gate 4): the glow token, scaled and never mixed.
    const glow = new Color(GLOW);
    assert.ok(Math.abs(beam!.r - glow.r * SPEC.POWER) < 1e-9);
    assert.ok(Math.abs(beam!.g / beam!.r - glow.g / glow.r) < 1e-9);
    assert.ok(Math.abs(beam!.b / beam!.r - glow.b / glow.r) < 1e-9);
  });

  it('leads the hull with its pool at any height, and never starts a beam in the ground', () => {
    const [shallowest, steepest] = SPEC.DEPRESSION_DEG.map((deg) => (deg * Math.PI) / 180);
    const beamOf = (y: number, lengthM = 80, beamM = 12) =>
      searchlightsOf([hull({ y, lengthM, beamM })], GLOW, { x: 0, z: 0 }, FLOOR).lights[0]!;
    // A hull skimming the floor still rakes it, at the shallowest angle.
    const skimming = beamOf(-128);
    assert.ok(Math.abs(Math.asin(-skimming.dy) - shallowest!) < 1e-9);
    // One high over the floor does not look straight down.
    assert.ok(Math.abs(Math.asin(-beamOf(200).dy) - steepest!) < 1e-9);
    // A hull drawn several times its size at a far dolly, skimming the
    // floor: a lamp under its keel line is in the ground, and its beam
    // starts over it.
    const large = beamOf(-134, 280, 42);
    assert.equal(large.y, FLOOR() + SPEC.LAMP_CLEAR_M);
    assert.ok(skimming.y >= FLOOR() + SPEC.LAMP_CLEAR_M);
  });

  it('leaves a hull whose bow is in a wall at the hull, not up on the wall (#2453)', () => {
    // Beside a cliff that stands 5 m for each of plan from 10 m ahead of its middle, so its
    // stem, 40 m ahead, is 150 m deep in it. Off a level floor a start still goes straight up.
    const face = (x: number) => -130 + 5 * Math.max(0, x - 1010);
    const nosed = hull({ y: -100, lamps: 4 });
    const { bow } = nosed.seats;
    assert.ok(face(bow!.x) - bow!.y > 100, 'the premise');
    const { lights } = searchlightsOf([nosed], GLOW, { x: 0, z: 0 }, face);
    assert.equal(lights.length, 4);
    for (const light of lights) {
      const seat = nosed.seats[light.lamp as HullLamp]!;
      assert.ok(light.y >= face(light.x) + SPEC.LAMP_CLEAR_M - 1e-9, `${light.lamp}: in the wall`);
      assert.ok(light.y - seat.y < 10, `${light.lamp}: ${light.y - seat.y} m up the wall`);
      const [ahead, aside] = [light.x - 1000, Math.abs(light.z - 1000)];
      assert.ok(ahead >= -1e-9 && ahead <= seat.x - 1000 && aside <= 6, `${light.lamp}: off it`);
    }
  });

  it('brightens with the hull, by the gain alone', () => {
    const at = (sig: number) =>
      searchlightsOf([hull({ sig })], GLOW, { x: 0, z: 0 }, FLOOR).lights[0]!.g;
    assert.ok(Math.abs(at(28) / at(HALO_SIG_FULL) - haloGain(28)) < 1e-9);
    assert.ok(at(SPEC.GAIN_SIG_CAP) > at(HALO_SIG_FULL));
  });

  it('keeps the beams nearest the focus, the same on every frame', () => {
    const fleet = Array.from({ length: SPEC.MAX + 3 }, (_, i) =>
      hull({ id: 10 + i, x: 1000 + 100 * i })
    );
    const shuffled = [...fleet].reverse();
    const first = searchlightsOf(fleet, GLOW, { x: 1000, z: 1000 }, FLOOR);
    const second = searchlightsOf(shuffled, GLOW, { x: 1000, z: 1000 }, FLOOR);
    assert.equal(first.lights.length, SPEC.MAX);
    assert.deepEqual(
      first.lights.map((l) => l.hull),
      fleet.slice(0, SPEC.MAX).map((h) => h.id)
    );
    assert.deepEqual(second.lights, first.lights, 'the order handed in decides nothing');
    // A silent hull leaves its slot to the next loud one.
    const quiet = fleet.map((h, i) => (i === 0 ? { ...h, sig: 5 } : h));
    const third = searchlightsOf(quiet, GLOW, { x: 1000, z: 1000 }, FLOOR);
    assert.equal(third.lights[0]!.hull, 11);
    assert.equal(third.lights.length, SPEC.MAX);
  });

  it('writes one set of uniforms for the page, and none without a ground', () => {
    const { lights } = searchlightsOf(
      [hull({ id: 7 }), hull({ id: 9, x: 1400, sig: 5 })],
      GLOW,
      { x: 1000, z: 1000 },
      FLOOR
    );
    const ground = groundHeightTexture({ cols: 2, rows: 2, cellM: 250 } as never, () => -132);
    setSearchlights(lights, ground, 500, 500);
    assert.equal(searchlightCount(), 1);
    assert.equal(SEARCHLIGHT_UNIFORMS.tSearchGround.value, ground);
    // A cast edge's control (#1842) hands over heights far below any beam:
    // the beam is drawn, and the walk finds nothing to cut it with.
    setSearchlights(lights, NO_GROUND, 500, 500);
    assert.equal(searchlightCount(), 1, 'the control keeps the beam');
    assert.equal(SEARCHLIGHT_UNIFORMS.tSearchGround.value, NO_GROUND);
    const below = DataUtils.fromHalfFloat((NO_GROUND.image.data as Uint16Array)[0]!);
    assert.ok(below < depthToWorldY(DEPTH.MAX_M) - SPEC.REACH_M, `no ground reads ${below} m`);
    setSearchlights(lights, null);
    assert.equal(searchlightCount(), 0, 'no ground, no beam');
    assert.notEqual(SEARCHLIGHT_UNIFORMS.tSearchGround.value, ground);
    ground.dispose();
  });

  it('holds the ground’s heights at sixteen pixels a cell, north first', () => {
    const texture = groundHeightTexture(
      { cols: 2, rows: 1, cellM: 250 } as never,
      (x, z) => -(x + 10 * z)
    );
    assert.equal(texture.image.width, 32);
    assert.equal(texture.image.height, 16);
    assert.equal(texture.flipY, false);
    texture.dispose();
  });

  it('falls by the square of the distance, to nothing at its reach', () => {
    // `POWER` at `REF_M`, less what the core and the window take there.
    const atRef = beamIrradiance(SPEC.REF_M) / SPEC.POWER;
    assert.ok(atRef > 0.7 && atRef <= 1, `at REF_M a beam is ${atRef} of POWER`);
    assert.ok(beamIrradiance(2 * SPEC.REF_M) < beamIrradiance(SPEC.REF_M) / 3);
    assert.equal(beamIrradiance(SPEC.REACH_M), 0);
    assert.equal(beamIrradiance(SPEC.REACH_M + 100), 0);
    // The lamp itself is finite: the core softens the square law.
    assert.ok(Number.isFinite(beamIrradiance(0)));
    assert.ok(SEARCHLIGHT_GLSL.includes((SPEC.REF_M * SPEC.REF_M).toFixed(6)));
    assert.ok(SEARCHLIGHT_GLSL.includes((SPEC.CORE_M * SPEC.CORE_M).toFixed(6)));
    assert.ok(SEARCHLIGHT_GLSL.includes((SPEC.REACH_M * SPEC.REACH_M).toFixed(6)));
  });

  it('is shadowed by rock that stands in the beam, and not by level ground', () => {
    // "Rock is ground here, so rock shadows ground." A lamp 66 m over level
    // ground lights it out to the pool's far edge.
    const level = () => -132;
    const lamp = { x: 0, y: -66, z: 0 };
    for (const x of [60, 124, 250, 400]) {
      assert.equal(groundShade(level, { x, y: -132, z: 0 }, lamp), 1, `level ground at ${x} m`);
    }
    // A ridge 80 m high across the line, half way: the ground behind it is dark.
    const ridge = (x: number) => (x > 110 && x < 140 ? -52 : -132);
    assert.equal(groundShade(ridge, { x: 250, y: -132, z: 0 }, lamp), 0);
    // And the ground before it is lit.
    assert.equal(groundShade(ridge, { x: 60, y: -132, z: 0 }, lamp), 1);
    // The shadow's edge is soft: a point whose line just meets the crest.
    const grazing = groundShade(ridge, { x: 250, y: -39, z: 0 }, lamp);
    assert.ok(grazing > 0 && grazing < 1, `a grazing line reads ${grazing}`);
    // And a lamp skimming the floor still lights the water over it: the
    // ground beside the lamp is near the line and casts nothing.
    const skimming = { x: 0, y: -128, z: 0 };
    assert.equal(groundShade(level, { x: 200, y: -100, z: 0 }, skimming), 1);
    assert.ok(groundShade(level, { x: 60, y: -132, z: 0 }, skimming) > 0.9);
    // Wherever in its step a pixel's first read falls (#1888), level ground
    // still never shadows itself, nor does the skimming lamp's.
    for (let k = 0; k < 16; k++) {
      const first = k / 16;
      for (const x of [60, 124, 250, 400]) {
        assert.equal(groundShade(level, { x, y: -132, z: 0 }, lamp, first), 1, `${x} m, ${first}`);
      }
      assert.ok(groundShade(level, { x: 60, y: -132, z: 0 }, skimming, first) > 0.9, `${first}`);
    }
  });

  it('draws a corner’s shadow edge as grain, not teeth (#1888)', () => {
    // A mesa over the quarter x, z <= 0, 1,250 m tall, and a lamp 450 m over
    // the floor beyond its corner: the pose of #1887's cast edge. The true
    // edge is the ray from the lamp through the corner. A line to the lamp
    // from ground just inside it crosses only a sliver of the mesa.
    const mesa = (x: number, z: number) => (x <= 0 && z <= 0 ? 1250 : 0);
    const lamp = { x: -400, y: 450, z: 300 };
    const along = { x: 0.8, z: -0.6 };
    const into = { x: -0.6, z: -0.8 };
    const at = (s: number, d: number) => ({
      x: along.x * s + into.x * d,
      y: 0,
      z: along.z * s + into.z * d,
    });
    // From 100 m along it: nearer the corner the sliver reaches into the
    // thirteenth of the line beside the point, which no read ever reached.
    const ranges = Array.from({ length: 37 }, (_, i) => 100 + 25 * i);
    // Deep in it, dark; outside it, lit; whatever the offset.
    for (const first of [0, 0.25, 0.5, 0.75, 0.999]) {
      assert.equal(groundShade(mesa, at(200, 60), lamp, first), 0);
      assert.equal(groundShade(mesa, at(200, -5), lamp, first), 1);
    }
    for (const d of [5, 10, 20, 40]) {
      // The same reads at every point step over the sliver in runs, so a
      // line beside the edge is cut and then lit and then cut: teeth.
      const fixed = ranges.map((s) => groundShade(mesa, at(s, d), lamp));
      const flips = fixed.filter((v, i) => i > 0 && v !== fixed[i - 1]).length;
      assert.ok(flips >= 4, `${d} m in, the fixed reads flip ${flips} times`);
      // Each pixel's own offset catches the sliver by its share of a step,
      // so the pixels round one average to a shade that only climbs as the
      // sliver thins away from the corner, with no tooth in it.
      const mean = ranges.map((s) => {
        let sum = 0;
        for (let k = 0; k < 256; k++) sum += groundShade(mesa, at(s, d), lamp, (k + 0.5) / 256);
        return sum / 256;
      });
      for (let i = 1; i < mean.length; i++) {
        assert.ok(mean[i]! >= mean[i - 1]! - 0.01, `${d} m in, a tooth at ${ranges[i]} m`);
      }
      assert.ok(mean.at(-1)! - mean[0]! > 0.05, `${d} m in, the edge does not fade`);
    }
  });

  it('never reads nearer the point or the lamp than the fixed reads did (#1888)', () => {
    // Beside a steep face the heights are filtered up the wall across a
    // texel, so a read nearer a point on the face than the old first stands
    // in rock that is not there, and the face shadows itself. A mesa's face,
    // sampled and filtered as the texture is, and a lamp out in the water
    // that the fixed reads let light it: it stays lit at every offset.
    const texel = 250 / GROUND_HEIGHT_PX_PER_CELL;
    const sample = (i: number) => ((i + 0.5) * texel < 0 ? 1250 : 0);
    const face = (x: number) => {
      const u = x / texel - 0.5;
      const i = Math.floor(u);
      return sample(i) + (sample(i + 1) - sample(i)) * (u - i);
    };
    const lamp = { x: 60, y: 500, z: 0 };
    for (let k = 0; k < 64; k++) {
      const first = k / 64;
      assert.equal(groundShade(face, { x: 0.01, y: 300, z: 0 }, lamp, first), 1, `${first}`);
    }
    // So whatever a pixel's offset, each read stays between the first and
    // the last of the line's thirteen parts, where they stood until the
    // offset, a step apart, and together the offsets cover that stretch.
    const steps = SPEC.SHADOW.STEPS;
    const step = (steps - 1) / steps / (steps + 1);
    let nearest = 1;
    let farthest = 0;
    for (let k = 0; k < 64; k++) {
      const reads: number[] = [];
      const ruler = (x: number) => (reads.push(x), -1e6);
      groundShade(ruler, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, k / 64);
      assert.equal(reads.length, steps);
      reads.slice(1).forEach((t, i) => assert.ok(Math.abs(t - reads[i]! - step) < 1e-9));
      nearest = Math.min(nearest, reads[0]!);
      farthest = Math.max(farthest, reads.at(-1)!);
    }
    assert.ok(Math.abs(nearest - 1 / (steps + 1)) < 1e-9, `the nearest read is ${nearest}`);
    assert.ok(farthest < steps / (steps + 1) && farthest > steps / (steps + 1) - step / 32);
  });

  it('spreads the first reads of the pixels round any one across the step', () => {
    // A pixel's offset is its own (interleaved gradient noise), so a frame
    // shows grain where the reads used to step over a sliver together. Its
    // neighbours spread across the whole step: no 3 × 3 block leaves a gap
    // wider than 0.14 of it, where nine evenly spaced would leave 0.11.
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const block: number[] = [];
        for (let j = 0; j < 3; j++) {
          for (let i = 0; i < 3; i++) block.push(searchFirst(x + i + 0.5, y + j + 0.5));
        }
        block.sort((a, b) => a - b);
        assert.ok(block.every((v) => v >= 0 && v < 1));
        let gap = block[0]! + 1 - block[8]!;
        for (let i = 1; i < 9; i++) gap = Math.max(gap, block[i]! - block[i - 1]!);
        assert.ok(gap < 0.14, `the block at ${x}, ${y} leaves a gap of ${gap.toFixed(3)}`);
      }
    }
  });

  it('offsets the surfaces’ reads by the pixel, and leaves the water’s as they were', () => {
    // The shader's walk is the JS copy's: the old first read's place, then
    // the offset and a step a read, never nearer the point nor the lamp.
    const steps = SPEC.SHADOW.STEPS;
    assert.ok(
      SEARCHLIGHT_GLSL.includes(
        `float t = ( 1.0 + ( float( i ) - 1.0 + first ) * ${((steps - 1) / steps).toFixed(6)} ) / ${(steps + 1).toFixed(6)};`
      )
    );
    assert.ok(
      SEARCHLIGHT_GLSL.includes('float echoesSearchGround( vec3 at, vec3 lamp, float first )')
    );
    // The noise is the JS copy's, constant for constant.
    for (const n of SEARCH_FIRST_NOISE) assert.ok(SEARCHLIGHT_GLSL.includes(String(n)), `${n}`);
    // A point in the water and a mote keep their four reads where they were:
    // a vertex program has no pixel, and the cone sums sixteen of them.
    const coarse = SPEC.SHADOW.VOLUME_STEPS;
    assert.ok(SEARCHLIGHT_GLSL.includes('float echoesSearchGroundCoarse( vec3 at, vec3 lamp )'));
    assert.ok(SEARCHLIGHT_GLSL.includes(`float t = float( i ) / ${(coarse + 1).toFixed(6)};`));
    // And nothing in the chunk names the pixel: it compiles into vertex
    // programs too (beamMotes.ts), which have none. Each surface hands its own.
    assert.equal(SEARCHLIGHT_GLSL.includes('gl_FragCoord'), false);
    assert.ok(LIT_GROUND_GLSL.includes('echoesSearchFirst( gl_FragCoord.xy )'));
  });

  it('lights the ground and the cladding through one chunk', () => {
    assert.ok(LIT_GROUND_GLSL.includes(SEARCHLIGHT_GLSL));
    const shader = {
      vertexShader: HULL_LIGHT_ANCHORS.vertex.join('\n'),
      fragmentShader: HULL_LIGHT_ANCHORS.fragment.join('\n'),
    };
    patchHullLight(shader);
    assert.ok(shader.fragmentShader.includes(SEARCHLIGHT_GLSL));
    // A beam is a light from one quarter, so a face takes it through three's
    // own direct term, after the lights three sums itself.
    const rig = shader.fragmentShader.lastIndexOf('RE_Direct( directLight');
    assert.ok(rig >= 0, 'three’s own sums are in the program');
    assert.ok(shader.fragmentShader.indexOf('RE_Direct( searchLight') > rig);
    // The ground's shadow reaches a hull, and so does what another own model
    // casts: the cladding asks its beam's tile with its own id, which the
    // other readers have none of (searchlightCast.test.ts).
    const direct = shader.fragmentShader.slice(shader.fragmentShader.indexOf('IncidentLight'));
    assert.ok(direct.includes('echoesSearchGround( vHullWorld, uSearchAt[ i ].xyz, hullFirst )'));
    // Its first read of the ground falls where its pixel puts it (#1888).
    assert.ok(
      shader.fragmentShader.includes('float hullFirst = echoesSearchFirst( gl_FragCoord.xy );')
    );
    assert.equal(direct.includes('echoesSearchShade'), false);
  });
});

describe('how many beams a class throws, and where each lamp looks (#1845, #2186)', () => {
  const kinds = Object.values(UnitKind).filter(
    (kind): kind is UnitKind => typeof kind === 'number'
  );
  const beamsOf = (hulls: SearchlightHull[], focus = { x: 1000, z: 1000 }): Searchlight[] =>
    searchlightsOf(hulls, GLOW, focus, FLOOR).lights;
  const named = (lights: Searchlight[]): string[] => lights.map((l) => `${l.hull}:${l.lamp}`);

  it('counts a class by its glow band, as the prompt kit writes every class', () => {
    // docs/asset-prompts-3d.md, "Searchlights a hull class throws": the owner
    // asked for the count there first, so the table is read and the code is
    // held to it, a class a cell.
    const doc = readFileSync(new URL('../../../docs/asset-prompts-3d.md', import.meta.url), 'utf8');
    const from = doc.indexOf('### Searchlights a hull class throws');
    assert.ok(from >= 0, 'docs/asset-prompts-3d.md lost "Searchlights a hull class throws"');
    // To the next heading of any depth: the lamp each beam starts at has a
    // table of its own under this one (test/hullLampSeats.test.mjs).
    const table = doc
      .slice(from, doc.indexOf('\n#### ', from))
      .split('\n')
      .filter((line) => line.startsWith('| ') && !line.startsWith('| ---'))
      .slice(1)
      .map((line) =>
        line
          .split('|')
          .slice(1, -1)
          .map((cell) => cell.trim())
      );
    assert.equal(table.length, LAMPS.BANDS.length + 1, 'a row a band, and the craft');
    const written = new Map<string, number>();
    for (const [, lamps, , classes] of table) {
      for (const name of classes!.split(', ')) {
        assert.equal(written.has(name), false, `${name} is written twice`);
        written.set(name, Number(lamps));
      }
    }
    assert.equal(written.size, kinds.length, 'every class, once');
    for (const kind of kinds) {
      const { name } = statsFor(kind);
      assert.equal(hullLamps(kind), written.get(name), `${name}: the doc and the code disagree`);
    }
    // The bands the rows are headed by are the constant's, and the last row is the craft.
    const tops = table.slice(0, -1).map(([band]) => band!);
    assert.match(tops[0]!, new RegExp(`^0\u2013${LAMPS.BANDS[0][0]},`));
    assert.match(tops[1]!, new RegExp(`^${LAMPS.BANDS[0][0] + 1}\u2013${LAMPS.BANDS[1][0]},`));
    assert.match(tops[2]!, new RegExp(`^${LAMPS.BANDS[1][0] + 1} and over,`));
    const craft = kinds.filter((kind) => statsFor(kind).launchedFrom !== undefined);
    assert.deepEqual(
      table.at(-1)![3]!.split(', ').sort(),
      craft.map((kind) => statsFor(kind).name).sort()
    );
    assert.equal(Number(table.at(-1)![1]), LAMPS.CRAFT);
  });

  it('throws one beam a hull, from its bow, whatever its class (#2186)', () => {
    // The owner's call of 18 December 2026: one beam a hull for now, thrown
    // from the front of the hull. This model draws every lamp there is.
    for (const kind of kinds) {
      assert.deepEqual(
        named(beamsOf([hull({ lamps: hullLamps(kind) })])),
        ['1:bow'],
        statsFor(kind).name
      );
    }
  });

  it('throws the bow beam the same, whatever else the class carries', () => {
    const [alone] = beamsOf([hull()]);
    for (const lamps of [2, 4]) {
      const lights = beamsOf([hull({ lamps })]);
      assert.equal(lights.length, lamps);
      assert.deepEqual(lights[0], alone, `a class with ${lamps} lamps moves its bow beam`);
      assert.equal(lights[0]!.lamp, 'bow');
    }
  });

  it('starts the mast beam at the lamp on the hull’s back, looking ahead and up', () => {
    const [bow, mast] = beamsOf([hull({ lamps: 2, heading: Math.PI / 2 })]);
    assert.equal(mast!.lamp, 'mast');
    // At the lamp the model draws there, a fifth of this model's length
    // ahead of amidships and on its top, and the bow's at its stem.
    assert.ok(Math.abs(mast!.x - 1000) < 1e-9);
    assert.ok(Math.abs(mast!.z - (1000 + 80 / 5)) < 1e-9);
    assert.equal(mast!.y, -66 + 10 / 2);
    assert.ok(Math.abs(bow!.z - (1000 + 40)) < 1e-9);
    // Along the heading, over the level: it meets no level ground at any reach.
    assert.ok(Math.abs(Math.hypot(mast!.dx, mast!.dy, mast!.dz) - 1) < 1e-9);
    assert.ok(mast!.dz > 0 && Math.abs(mast!.dx) < 1e-9);
    assert.ok(Math.abs(Math.asin(mast!.dy) - (LAMPS.MAST.RISE_DEG * Math.PI) / 180) < 1e-9);
  });

  it('looks at the floor under its bow from a Harvester’s work lamp (#2197)', () => {
    // docs/art-direction.md, "A Harvester's work light": the ground 12 m
    // ahead of the lamp, and never steeper than 78 degrees.
    const { THROW_M, DEPRESSION_DEG, GAIN_SIG_CAP } = LAMPS.WORK;
    const steepest = (DEPRESSION_DEG[1] * Math.PI) / 180;
    for (const heading of [0, Math.PI / 2, -2]) {
      const [light, ...rest] = beamsOf([hull({ work: true, heading })]);
      assert.deepEqual([light!.lamp, rest.length], ['bow', 0], 'the hull’s one beam');
      assert.ok(Math.abs(Math.asin(-light!.dy) - steepest) < 1e-9, 'on station, the steepest');
      assert.ok(light!.dx * Math.cos(heading) + light!.dz * Math.sin(heading) > 0, 'and ahead');
    }
    // Skimming the floor it still looks at the ground that far ahead.
    const [low] = beamsOf([hull({ work: true, y: FLOOR() + 21 })]);
    assert.ok(Math.abs(Math.tan(Math.asin(-low!.dy)) - 20 / THROW_M) < 1e-9);
    // Dark through 15, the bow beam's light to the cap, and no brighter past it.
    const green = (sig: number, work: boolean) => beamsOf([hull({ sig, work })])[0]?.g;
    assert.equal(green(15, true), undefined);
    for (const sig of [18, GAIN_SIG_CAP]) assert.equal(green(sig, true), green(sig, false));
    for (const sig of [45, 68]) assert.equal(green(sig, true), green(GAIN_SIG_CAP, false));
    assert.ok(GAIN_SIG_CAP < SPEC.GAIN_SIG_CAP);
    assert.deepEqual(
      kinds.filter(isWorkLit).map((kind) => statsFor(kind).name),
      ['Harvester']
    );
  });

  it('throws no beam its model draws no lamp for (#2177)', () => {
    // A class's count is the most it throws. A beam starts at a lamp the
    // model draws, and none is hung in open water where a model draws none.
    assert.deepEqual(named(beamsOf([hull({ lamps: 4, draws: ['bow', 'mast'] })])), [
      '1:bow',
      '1:mast',
    ]);
    // One flood of a pair is no pair.
    assert.deepEqual(named(beamsOf([hull({ lamps: 4, draws: ['bow', 'mast', 'port'] })])), [
      '1:bow',
      '1:mast',
    ]);
    // No bow lamp: no other lamp throws in its place.
    assert.deepEqual(named(beamsOf([hull({ draws: ['mast', 'port', 'starboard'] })])), []);
    // And a flood past the class's count throws nothing, with no lamp before it.
    assert.deepEqual(named(beamsOf([hull({ lamps: 1, draws: ['port', 'starboard'] })])), []);
    // A loud hull with nothing to throw takes none of the frame's six places.
    const fleet = Array.from({ length: SPEC.MAX + 1 }, (_, i) =>
      hull({ id: 10 + i, x: 1000 + 100 * i, draws: i === 0 ? [] : ['bow'] })
    );
    assert.deepEqual(
      named(beamsOf(fleet)),
      fleet.slice(1).map((h) => `${h.id}:bow`)
    );
  });

  it('lights and shadows a hull by a lamp of its own, by the id its beams carry (#2185)', () => {
    // The owner's call of 18 December 2026. A lamp stands on its hull
    // (#2177), so the plate ahead of it takes the beam, and no plate behind
    // that. Every beam names its thrower among the casters, and how near the
    // lamp that hull's plate is the lamp's housing.
    const lights = beamsOf([
      hull({ lamps: 4, caster: 37, fittingM: 3 }),
      hull({ id: 2, x: 1300, caster: 4 }),
    ]);
    assert.deepEqual(
      lights.map((light) => light.fittingM),
      [3, LAMPS.FITTING_M, 3, 3, 3]
    );
    assert.deepEqual(
      lights.map((light) => `${light.hull}:${light.caster}`),
      ['1:37', '2:4', '1:37', '1:37', '1:37']
    );
    const ground = groundHeightTexture({ cols: 2, rows: 2, cellM: 250 } as never, FLOOR);
    setSearchlights(lights, ground, 500, 500);
    assert.deepEqual(
      SEARCHLIGHT_UNIFORMS.uSearchAt.value.slice(0, lights.length).map((at) => at.w),
      [37, 4, 37, 37, 37]
    );
    setSearchlights([], null);
    ground.dispose();
    // A yard's own machinery stands in its work light and takes it (#1929):
    // its beam names no caster and has no housing.
    const yard = { id: 8, sig: 35, x: 90, z: 80, at: { x: 90, y: -102, z: 120 } };
    const [work] = searchlightsOf([], GLOW, yard, FLOOR, [yard]).lights;
    assert.deepEqual([work!.caster, work!.fittingM], [0, 0]);
    // The cladding's program passes over no beam, and asks its own beam's
    // tile as a point on no model, so its nearer plate shadows it.
    const shader = {
      vertexShader: HULL_LIGHT_ANCHORS.vertex.join('\n'),
      fragmentShader: HULL_LIGHT_ANCHORS.fragment.join('\n'),
    };
    patchHullLight(shader);
    const loop = shader.fragmentShader.slice(shader.fragmentShader.indexOf('float hullFirst'));
    assert.ok(
      loop.includes(
        'float hullAsks = abs( uSearchAt[ i ].w - vHullSelf ) < 0.5 ? 0.000000 : vHullSelf;'
      )
    );
    assert.ok(loop.includes('echoesSearchCast( i, vHullWorld, hullAsks )'));
    const before = loop.slice(0, loop.indexOf('echoesSearchBeam( i, vHullWorld'));
    assert.equal(before.match(/continue/g), null, 'the cladding skips a beam unread');
  });

  it('throws a flood to port and to starboard, at the ground beside the hull', () => {
    const lights = beamsOf([hull({ lamps: 4 })]);
    assert.deepEqual(named(lights), ['1:bow', '1:mast', '1:port', '1:starboard']);
    const [, , port, starboard] = lights;
    // Heading +x: starboard is +z, the heading turned a quarter toward it.
    // Each starts at the lamp the model draws on that flank, and not 3 m
    // off the beam end.
    assert.ok(Math.abs(starboard!.z - (1000 + 12 / 2)) < 1e-9);
    assert.ok(Math.abs(port!.z - (1000 - 12 / 2)) < 1e-9);
    for (const flood of [port!, starboard!]) {
      assert.ok(Math.abs(flood.x - 1000) < 1e-9, 'amidships');
      assert.equal(flood.y, -66);
      assert.ok(Math.abs(flood.dx) < 1e-9, 'square to the heading');
      // At the ground a throw abeam.
      const fall = flood.y - FLOOR();
      assert.ok(Math.abs(-flood.dy / Math.abs(flood.dz) - fall / LAMPS.FLOOD.THROW_M) < 1e-9);
    }
    assert.ok(starboard!.dz > 0 && port!.dz < 0, 'each looks away from the hull');
    // The pair is one beam mirrored in the keel line.
    assert.ok(Math.abs(port!.dz + starboard!.dz) < 1e-9);
    assert.ok(Math.abs(port!.dy - starboard!.dy) < 1e-9);
    // A hull skimming the floor rakes it, and one high over it does not look straight down.
    const [shallowest, steepest] = LAMPS.FLOOD.DEPRESSION_DEG.map((deg) => (deg * Math.PI) / 180);
    const floodOf = (y: number) => beamsOf([hull({ lamps: 4, y })])[3]!;
    assert.ok(Math.abs(Math.asin(-floodOf(-128).dy) - shallowest!) < 1e-9);
    assert.ok(Math.abs(Math.asin(-floodOf(400).dy) - steepest!) < 1e-9);
  });

  it('burns every lamp at the lamp halo\u2019s gain, and none on Silent Running', () => {
    // Limit 5 for four lamps as for one: the count is the class's, and the
    // live SIG alone says how bright.
    for (let sig = SILENT_RUNNING.SIG_MIN; sig <= SILENT_RUNNING.SIG_MAX; sig++) {
      assert.equal(beamsOf([hull({ lamps: 4, sig })]).length, 0, `SIG ${sig}`);
    }
    const glow = new Color(GLOW);
    for (const sig of [18, 28, HALO_SIG_FULL, 70]) {
      const [bow, mast, port, starboard] = beamsOf([hull({ lamps: 4, sig })]);
      assert.ok(Math.abs(bow!.g - glow.g * SPEC.POWER * haloGain(Math.min(sig, 45))) < 1e-9);
      assert.ok(Math.abs(mast!.g - bow!.g * LAMPS.MAST.SHARE) < 1e-9);
      assert.ok(Math.abs(port!.g - bow!.g * LAMPS.FLOOD.SHARE) < 1e-9);
      assert.deepEqual([port!.r, port!.g, port!.b], [starboard!.r, starboard!.g, starboard!.b]);
    }
    assert.ok(LAMPS.MAST.SHARE <= 1 && LAMPS.FLOOD.SHARE <= 1, 'no lamp outshines the bow\u2019s');
    assert.equal(SPEC.GAIN_SIG_CAP, 45);
  });

  it('shares a frame\u2019s six in rounds: bow beams, then masts, then flood pairs whole', () => {
    const fleet = (...lamps: number[]): SearchlightHull[] =>
      lamps.map((count, i) => hull({ id: 10 + i, x: 1000 + 100 * i, lamps: count }));
    // Six loud hulls draw what one beam a hull drew, whatever they carry.
    const loud = fleet(4, 4, 2, 4, 2, 4, 4);
    const one = loud.map((h) => ({ ...h, lamps: 1 }));
    assert.deepEqual(beamsOf(loud), beamsOf(one));
    assert.equal(beamsOf(loud).length, SPEC.MAX);
    // A small fleet past one shows the count: every bow beam first, nearest first.
    assert.deepEqual(named(beamsOf(fleet(2, 2, 2))), [
      '10:bow',
      '11:bow',
      '12:bow',
      '10:mast',
      '11:mast',
      '12:mast',
    ]);
    assert.deepEqual(named(beamsOf(fleet(4, 2))), [
      '10:bow',
      '11:bow',
      '10:mast',
      '11:mast',
      '10:port',
      '10:starboard',
    ]);
    // The cap's edge: the nearer of two equal hulls takes the last pair.
    assert.deepEqual(named(beamsOf(fleet(4, 4))).slice(4), ['10:port', '10:starboard']);
    // One slot left is no half pair.
    assert.deepEqual(named(beamsOf(fleet(4, 1, 4))), [
      '10:bow',
      '11:bow',
      '12:bow',
      '10:mast',
      '12:mast',
    ]);
    // A silent hull between two loud ones takes no round's slot.
    const quiet = fleet(4, 4, 2).map((h, i) => (i === 1 ? { ...h, sig: 5 } : h));
    assert.deepEqual(named(beamsOf(quiet)), [
      '10:bow',
      '12:bow',
      '10:mast',
      '12:mast',
      '10:port',
      '10:starboard',
    ]);
    // And the order handed in decides nothing.
    assert.deepEqual(beamsOf([...fleet(4, 2, 4)].reverse()), beamsOf(fleet(4, 2, 4)));
  });

  it('prints every number of the lamps in the section that owns them', () => {
    // SPEC since 20 December 2026, and highSpec.test.ts holds the table to the
    // whole block too; this reads it beside the count it prints.
    const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
    const from = doc.indexOf('#### A beam from each lamp');
    assert.ok(from >= 0, 'docs/art-direction.md lost "A beam from each lamp"');
    const printed = new Map(
      doc
        .slice(from, doc.indexOf('\n#### ', from + 1))
        .split('\n')
        .filter((line) => line.startsWith('| ') && line.includes('`LAMPS.'))
        .map((line) => {
          const [, constant, value] = line.split('|').slice(1, -1);
          return [constant!.trim().replace(/`/g, ''), value!.trim()] as const;
        })
    );
    const leaves = (value: unknown, path: string): [string, string][] =>
      typeof value === 'number' || Array.isArray(value)
        ? [[path, [value].flat(2).join(', ')]]
        : Object.entries(value as object).flatMap(([key, v]) => leaves(v, `${path}.${key}`));
    assert.deepEqual([...printed].sort(), leaves(LAMPS, 'LAMPS').sort());
  });

  it('never starts a beam in the ground, whatever the dolly draws its hull at', () => {
    // A hull drawn several times its size at a far dolly, skimming the floor.
    const large = hull({ id: 7, lamps: 4, y: -128, lengthM: 280, beamM: 42 });
    const { lights } = searchlightsOf([large], GLOW, { x: 1000, z: 1000 }, FLOOR);
    assert.equal(lights.length, 4);
    for (const light of lights) {
      assert.ok(
        light.y >= FLOOR() + SPEC.LAMP_CLEAR_M,
        `the ${light.lamp} beam starts in the ground`
      );
    }
    const ground = groundHeightTexture({ cols: 2, rows: 2, cellM: 250 } as never, FLOOR);
    setSearchlights(lights, ground, 500, 500);
    assert.equal(searchlightCount(), 4);
    setSearchlights([], null);
    ground.dispose();
  });
});
