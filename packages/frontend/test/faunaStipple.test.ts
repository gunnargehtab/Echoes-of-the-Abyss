/**
 * Public life as stipple — docs/map-visuals.md §8, Phase 3 of §10 (#867).
 *
 * How the stipple looks is the screenshot gate's, and the review frames are in
 * `docs/screenshots/issue-867/`. What node:test can hold is what §8 promises
 * about it: a field stays inside its true 250 m at its public working depth, it
 * pulses in place and never travels, it is drawn in `FAUNA_COLOR` in all four
 * palettes, and it costs gate 6 one `Points` draw per kind, a fixed dot count
 * per field, and nothing per frame but uniforms. And that every dot lands the
 * way the ladder weighs it (§5): a cloud is a mark of its own, weighed by its
 * loudest dot at its peak, and ladder.test.ts holds that weight on rung 5.
 */

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { AdditiveBlending, BufferAttribute, Color, ShaderMaterial, Vector3 } from 'three';
import { DRIFT } from '@echoes/shared';
import type { JellyCluster, ShoalTell } from '@echoes/shared';
import { MAPS, MISSION_MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import { Match } from '../../backend/src/sim/match.ts';
import {
  BELL_AXIS_REACH_M,
  burstSettle,
  DOT_MAX_PX,
  FaunaStipple,
  JELLY_BELLS_PER_FIELD,
  JELLY_DOTS_PER_FIELD,
  JELLY_PULSE_S,
  PULSE_WRAP_S,
  SHOAL_BURST_S,
  SHOAL_DASH,
  SHOAL_DASH_M,
  SHOAL_DOTS,
  SHOAL_FISH,
  SHOAL_FORMED_GAIN,
  SHOAL_FORMED_RADIUS_M,
  SHOAL_GATHER_S,
  SHOAL_PULSE_S,
  SHOAL_SCATTERED_GAIN,
  SHOAL_SCATTERED_RADIUS_M,
  SHOAL_TWINKLE_S,
  type StippleFrame,
} from '../src/game/faunaStipple.ts';
import { CONN_FOV_DEG } from '../src/game/readability.ts';
import { FURNITURE_DOT_GAIN } from '../src/game/ladder.ts';
import { PALETTE_NAMES, PALETTES, setActivePalette } from '../src/game/palette.ts';
import {
  DEPTH_VISUAL_M_PER_M,
  depthToWorldY,
  rockTopDepthM,
  seabedDepthAtM,
} from '../src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../src/game/seabed.ts';

const JELLIES: JellyCluster[] = [
  { id: 71, x: 1800, y: 2400, depth: 1200 },
  { id: 72, x: 2000, y: 2500, depth: 1250 },
  { id: 73, x: 5200, y: 900, depth: 260 },
];
const SHOALS: ShoalTell[] = [
  { id: 61, x: 2500, y: 3400, depth: 250, scattered: false },
  { id: 62, x: 3300, y: 1400, depth: 300, scattered: true },
];

function frame(now: number, overrides: Partial<StippleFrame> = {}): StippleFrame {
  return {
    now,
    eye: new Vector3(2000, 2000, 6000),
    reachM: 12_000,
    waterDensity: 1,
    projectionScalePx: 990,
    pixelRatio: 1,
    ...overrides,
  };
}

/** A cloud's live dots, read back off its buffers. */
function dots(cloud: FaunaStipple['jellies']): Array<{
  anchor: [number, number, number];
  offset: [number, number, number, number];
  seed: [number, number];
}> {
  const geometry = cloud.points.geometry;
  const anchor = geometry.getAttribute('position') as BufferAttribute;
  const offset = geometry.getAttribute('aDot') as BufferAttribute;
  const seed = geometry.getAttribute('aSeed') as BufferAttribute;
  const out = [];
  for (let i = 0; i < geometry.drawRange.count; i++) {
    out.push({
      anchor: [anchor.getX(i), anchor.getY(i), anchor.getZ(i)] as [number, number, number],
      offset: [offset.getX(i), offset.getY(i), offset.getZ(i), offset.getW(i)] as [
        number,
        number,
        number,
        number,
      ],
      seed: [seed.getX(i), seed.getY(i)] as [number, number],
    });
  }
  return out;
}

/** Each live dot's `aBurst`: the ratio it eases in from, and when it began. */
function bursts(cloud: FaunaStipple['shoals']): Array<[number, number, number, number]> {
  const burst = cloud.points.geometry.getAttribute('aBurst') as BufferAttribute;
  return Array.from({ length: cloud.dotCount }, (_, i) => [
    burst.getX(i),
    burst.getY(i),
    burst.getZ(i),
    burst.getW(i),
  ]);
}

/**
 * Where the shader draws each live shoal dot at `nowS` on the burst clock, as
 * an offset from its anchor and a brightness, the pulse and twinkle aside:
 * the layout eased from `aBurst`'s ratio to the one the buffers hold.
 */
function drawn(
  cloud: FaunaStipple['shoals'],
  nowS: number
): Array<[number, number, number, number]> {
  const b = bursts(cloud);
  return dots(cloud).map((d, i) => {
    const [px, py, pg, start] = b[i]!;
    const k = burstSettle(start, px < 1 ? SHOAL_BURST_S : SHOAL_GATHER_S, nowS);
    const plan = px + (1 - px) * k;
    const height = py + (1 - py) * k;
    const gain = pg + (1 - pg) * k;
    return [d.offset[0] * plan, d.offset[1] * height, d.offset[2] * plan, d.seed[1] * gain];
  });
}

function near(a: number[][], b: number[][], tolerance: number, what: string): void {
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) {
    for (let c = 0; c < a[i]!.length; c++) {
      assert.ok(
        Math.abs(a[i]![c]! - b[i]![c]!) < tolerance,
        `${what}: dot ${i}[${c}] is ${a[i]![c]} against ${b[i]![c]}`
      );
    }
  }
}

function versions(cloud: FaunaStipple['jellies']): number[] {
  const geometry = cloud.points.geometry;
  return ['position', 'aDot', 'aSeed', 'aBurst'].map(
    (name) => (geometry.getAttribute(name) as BufferAttribute).version
  );
}

afterEach(() => {
  setActivePalette('standard');
});

describe('fauna stipple: the budget (gate 6)', () => {
  it('draws each kind on one Points, with a fixed dot count per field', () => {
    const stipple = new FaunaStipple();
    try {
      assert.equal(stipple.group.children.length, 2, 'one Points per kind, and no more');
      assert.equal(stipple.jellies.points.visible, false, 'no life, no draw');
      assert.equal(stipple.shoals.points.visible, false);

      stipple.setLife(JELLIES, SHOALS);
      assert.equal(stipple.jellies.dotCount, JELLIES.length * JELLY_DOTS_PER_FIELD);
      assert.equal(stipple.shoals.dotCount, SHOALS.length * SHOAL_DOTS);
      assert.equal(stipple.group.children.length, 2, 'more fields are more dots, not more draws');

      // A colony far larger than any map seeds still lands in the same two.
      const many = Array.from({ length: 40 }, (_, i) => ({
        id: 100 + i,
        x: 400 + i * 150,
        y: 400,
        depth: 1200,
      }));
      stipple.setLife(many, SHOALS);
      assert.equal(stipple.jellies.dotCount, many.length * JELLY_DOTS_PER_FIELD);
      assert.equal(stipple.group.children.length, 2);

      stipple.setLife([], []);
      assert.equal(stipple.jellies.points.visible, false, 'a sea with nothing in it draws nothing');
      assert.equal(stipple.shoals.points.visible, false);
    } finally {
      stipple.dispose();
    }
  });

  it('pulses on the GPU: a frame writes uniforms and never a buffer', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife(JELLIES, SHOALS);
      const jellies = versions(stipple.jellies);
      const shoals = versions(stipple.shoals);
      for (let t = 0; t < 120; t++) stipple.update(frame(t * 16.7));
      assert.deepEqual(versions(stipple.jellies), jellies, 'no field buffer written by a frame');
      assert.deepEqual(versions(stipple.shoals), shoals, 'no shoal buffer written by a frame');
      assert.ok(stipple.jellies.uniforms.uTime.value > 1.5, 'the pulse clock ran');
    } finally {
      stipple.dispose();
    }
  });

  it('rewrites a kind only when its public layer changed', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife(JELLIES, SHOALS);
      const jellies = versions(stipple.jellies);
      const shoals = versions(stipple.shoals);

      // The 5 Hz snapshot hands over fresh arrays every tick; the same sea in
      // them is not a change.
      stipple.setLife(
        JELLIES.map((j) => ({ ...j })),
        SHOALS.map((s) => ({ ...s }))
      );
      assert.deepEqual(versions(stipple.jellies), jellies);
      assert.deepEqual(versions(stipple.shoals), shoals);

      // A shoal scattering rewrites the shoals and leaves the fields alone.
      stipple.setLife(
        JELLIES,
        SHOALS.map((s) => ({ ...s, scattered: true }))
      );
      assert.deepEqual(versions(stipple.jellies), jellies, 'the fields did not change');
      assert.notDeepEqual(versions(stipple.shoals), shoals, 'the scatter is redrawn');

      // A field burned out of the water leaves with its dots.
      stipple.setLife(JELLIES.slice(1), SHOALS);
      assert.equal(stipple.jellies.dotCount, (JELLIES.length - 1) * JELLY_DOTS_PER_FIELD);
    } finally {
      stipple.dispose();
    }
  });
});

describe('fauna stipple: what a field says (§8)', () => {
  it('keeps every dot inside the true 250 m, and the pulse only ever draws in', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife(JELLIES, []);
      const all = dots(stipple.jellies);
      for (let f = 0; f < JELLIES.length; f++) {
        const jelly = JELLIES[f]!;
        for (const dot of all.slice(f * JELLY_DOTS_PER_FIELD, (f + 1) * JELLY_DOTS_PER_FIELD)) {
          const axis = Math.hypot(dot.anchor[0] - jelly.x, dot.anchor[2] - jelly.y);
          assert.ok(axis <= BELL_AXIS_REACH_M + 1e-3, `a bell's axis stands ${axis} m out`);
          const x = dot.anchor[0] + dot.offset[0] - jelly.x;
          const z = dot.anchor[2] + dot.offset[2] - jelly.y;
          assert.ok(
            Math.hypot(x, z) < DRIFT.JELLY_RADIUS_M,
            `field ${jelly.id} puts a dot ${Math.hypot(x, z).toFixed(1)} m out`
          );
        }
      }
      // At rest is the widest a dot ever stands: every term of the pulse on
      // the plan is `1 - squeeze × beat`, a scale about the axis that never
      // exceeds one. The shader is the one place that could break this.
      const shader = (stipple.jellies.points.material as ShaderMaterial).vertexShader;
      assert.match(shader, /float squeeze = mix\( 1\.0 - [\d.]+ \* trail, 1\.0 - [\d.]+ \* beat/);
      assert.match(shader, /aDot\.x \* squeeze, aDot\.y \* stretch, aDot\.z \* squeeze/);
    } finally {
      stipple.dispose();
    }
  });

  it('spreads its bells across the field rather than bunching them', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife([JELLIES[0]!], []);
      const anchors = new Map<string, [number, number]>();
      for (const dot of dots(stipple.jellies)) {
        anchors.set(`${dot.anchor[0]},${dot.anchor[2]}`, [dot.anchor[0], dot.anchor[2]]);
      }
      assert.equal(anchors.size, JELLY_BELLS_PER_FIELD, 'one axis per bell');
      const reach = Math.max(
        ...[...anchors.values()].map(([x, z]) => Math.hypot(x - JELLIES[0]!.x, z - JELLIES[0]!.y))
      );
      assert.ok(reach > BELL_AXIS_REACH_M * 0.8, 'the colony reaches out toward its rim');
    } finally {
      stipple.dispose();
    }
  });

  it('pulses in place: every bell and every shoal averages to an anchor that never moves', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife(JELLIES, SHOALS);
      // Every motion in the shader is a scale about the anchor, one scale per
      // `w` (the body, and each step down a tentacle). Each such group whose
      // offsets average to zero on the plan keeps its centre on the anchor at
      // every phase, so the whole bell does too: it contracts, and goes nowhere.
      // A shoal's tails take its heads' own scale with no lag, held below, so
      // the shoal is one group.
      for (const cloud of [stipple.jellies, stipple.shoals]) {
        const groups = new Map<string, { x: number; z: number; n: number }>();
        for (const dot of dots(cloud)) {
          const step = cloud.kind === 'shoal' ? 'all' : dot.offset[3];
          const key = `${dot.anchor.join(',')} w=${step}`;
          const g = groups.get(key) ?? { x: 0, z: 0, n: 0 };
          g.x += dot.offset[0];
          g.z += dot.offset[2];
          g.n++;
          groups.set(key, g);
        }
        for (const [key, g] of groups) {
          assert.ok(
            Math.abs(g.x / g.n) < 1e-3,
            `${cloud.kind} at ${key} leans ${g.x / g.n} m east`
          );
          assert.ok(
            Math.abs(g.z / g.n) < 1e-3,
            `${cloud.kind} at ${key} leans ${g.z / g.n} m north`
          );
        }
      }
      const shoalShader = (stipple.shoals.points.material as ShaderMaterial).vertexShader;
      assert.match(shoalShader, /float trail = .* - aDot\.w \* 0\.0+ \);/, 'a tail lags its head');
      const [, tail, head] = shoalShader.match(
        /squeeze = mix\( 1\.0 - ([\d.]+) \* trail, 1\.0 - ([\d.]+) \* beat, body \)/
      )!;
      assert.equal(tail, head, 'a tail breathes further than its head');
      // And nothing in the shader moves a dot but that scale. `world` is
      // written once, as the anchor plus the scaled offset, and it is what
      // reaches `gl_Position`; the clock reaches the three pulse terms and
      // nothing else.
      for (const cloud of [stipple.jellies, stipple.shoals]) {
        const shader = (cloud.points.material as ShaderMaterial).vertexShader;
        assert.match(shader, /vec3 world = position \+ vec3\( aDot\.x \* squeeze/);
        assert.equal(shader.match(/\bworld(\.[xyzw]+)?\s*[-+*/]?=(?!=)/g)?.length, 1);
        assert.equal(shader.match(/\bmvPosition(\.[xyzw]+)?\s*[-+*/]?=(?!=)/g)?.length, 1);
        assert.equal(shader.match(/\bgl_Position(\.[xyzw]+)?\s*[-+*/]?=(?!=)/g)?.length, 1);
        assert.match(shader, /^\s*vec4 mvPosition = modelViewMatrix \* vec4\( world, 1\.0 \);$/m);
        assert.match(shader, /^\s*gl_Position = projectionMatrix \* mvPosition;$/m);
        const clocked = shader.split('\n').filter((line) => line.includes('uTime'));
        const allowed = /^\s*(uniform float uTime;|float (beat|trail|twinkle) = )/;
        for (const line of clocked) {
          assert.match(line, allowed, `the clock reaches more than the pulse: ${line.trim()}`);
        }
      }
    } finally {
      stipple.dispose();
    }
  });

  it('draws a shoal as fish on one heading, so it is not the marine snow (#2372)', () => {
    // Snow is single dots. At 320 m, where a formed shoal could not be told
    // from it, a fish is a dash wider than any mote may rasterise, and all of
    // a shoal's lie one way.
    const stipple = new FaunaStipple();
    try {
      const two: ShoalTell[] = [
        { id: 61, x: 2500, y: 3400, depth: 250, scattered: false },
        { id: 62, x: 900, y: 1400, depth: 250, scattered: false },
      ];
      stipple.setLife([], two);
      const all = dots(stipple.shoals);
      assert.equal(all.length, 2 * SHOAL_FISH * SHOAL_DASH);
      const headings = two.map((_, s) => {
        const own = all.slice(s * SHOAL_DOTS, (s + 1) * SHOAL_DOTS);
        const bearings = new Set<string>();
        for (let fish = 0; fish < SHOAL_FISH; fish++) {
          const [head, mid, tail] = own.slice(fish * SHOAL_DASH, (fish + 1) * SHOAL_DASH);
          const leg = (a: typeof head, b: typeof head) => [
            b!.offset[0] - a!.offset[0],
            b!.offset[2] - a!.offset[2],
          ];
          for (const [dx, dz] of [leg(head, mid), leg(mid, tail)]) {
            assert.ok(Math.abs(Math.hypot(dx!, dz!) - SHOAL_DASH_M) < 1e-3, 'a dash of one length');
            bearings.add(Math.atan2(dz!, dx!).toFixed(2));
          }
          assert.ok(head!.seed[1] > mid!.seed[1] && mid!.seed[1] > tail!.seed[1], 'head first');
        }
        assert.equal(bearings.size, 1, `shoal ${s} swims ${bearings.size} ways`);
        return [...bearings][0];
      });
      assert.notEqual(headings[0], headings[1], 'every shoal lies the same way');
      const pxPerM = 1080 / (2 * Math.tan((CONN_FOV_DEG * Math.PI) / 360)) / 320;
      const dashPx = (SHOAL_DASH - 1) * SHOAL_DASH_M * pxPerM;
      assert.ok(dashPx > 5 * DOT_MAX_PX, `a fish is ${dashPx.toFixed(0)} px at 320 m`);
    } finally {
      stipple.dispose();
    }
  });

  it('hangs a field in the water it has: no bell and no tentacle under the ground (#2372)', () => {
    // Marr Plateau re-homes its Tetherjelly to 250 m over ground of 300 to
    // 320 m (docs/bestiary.md §4), and a tentacle drew 44 m of its length into
    // 11 to 15 m of drawn water. Read at rest and at a contraction's stretch,
    // which is as far as a dot goes down.
    const stretched = 1.12;
    const field: JellyCluster = { id: 7, x: 1800, y: 1500, depth: 250 };
    const lowest = (stipple: FaunaStipple) =>
      Math.min(...dots(stipple.jellies).map((d) => d.anchor[1] + d.offset[1] * stretched));
    const stipple = new FaunaStipple();
    try {
      stipple.setLife([field], []);
      const free = Array.from(
        stipple.jellies.points.geometry.getAttribute('aDot').array as Float32Array
      );
      for (const floorM of [300, 320]) {
        const groundY = depthToWorldY(floorM);
        assert.ok(
          lowest(stipple) < groundY,
          'positive control: with no ground known, it is buried'
        );
        stipple.setGround(() => groundY);
        assert.ok(lowest(stipple) > groundY, `a dot under a ${floorM} m floor`);
        const tentacles = dots(stipple.jellies).filter((d) => d.offset[3] > 0);
        assert.ok(
          tentacles.some((d) => d.offset[1] < -4),
          'no tentacle left to see'
        );
        stipple.setGround(null);
      }
      // Over a floor deep enough for it, the field is the one it always was.
      stipple.setGround(() => depthToWorldY(2600));
      assert.deepEqual(
        Array.from(stipple.jellies.points.geometry.getAttribute('aDot').array as Float32Array),
        free
      );
    } finally {
      stipple.dispose();
    }
  });

  it('keeps every bell at its field’s depth over every shipped map’s own ground (#2372)', () => {
    // A bell's position says the depth (docs/map-visuals.md §8). Lifted onto
    // whatever stood under its spot, one of a field at 1,280 m hung at 323 m over
    // a garden's top; and read under the crown alone, a cliff took its tentacles.
    let moved = 0;
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const terrain = terrainFor(map).serialize();
      const [seed, rockTop] = [seabedSeed(terrain), rockTopDepthM(terrain)];
      const groundY = (x: number, y: number) =>
        depthToWorldY(seabedDepthAtM(terrain, seed, rockTop, x, y));
      for (const matchSeed of MAPS.includes(map) ? [1, 2, 3, 4, 5, 6] : [1]) {
        const match = new Match(map, { seed: matchSeed }) as unknown as {
          collectJellies(): JellyCluster[];
        };
        const jellies = match.collectJellies();
        const stipple = new FaunaStipple();
        try {
          stipple.setLife(jellies, []);
          const free = dots(stipple.jellies).map((dot) => dot.anchor[0]);
          stipple.setGround(groundY);
          dots(stipple.jellies).forEach(({ anchor, offset, seed: [, gain] }, i) => {
            const field = jellies[Math.floor(i / JELLY_DOTS_PER_FIELD)]!;
            const where = `${map.id}, match ${matchSeed}, field ${field.id}`;
            if (Math.abs(anchor[0] - free[i]!) > 0.01) moved++;
            assert.ok(gain > 0, `${where} lost a bell`);
            const off = Math.abs(-anchor[1] / DEPTH_VISUAL_M_PER_M - field.depth);
            assert.ok(off <= 40.01, `${where}: a bell hangs ${off.toFixed(0)} m off its depth`);
            const low = anchor[1] + offset[1] * 1.12;
            const under = groundY(anchor[0] + offset[0], anchor[2] + offset[2]) - low;
            assert.ok(under < 0.01, `${where}: a dot ${under.toFixed(1)} m under the ground`);
          });
        } finally {
          stipple.dispose();
        }
      }
    }
    assert.ok(moved > 1000, `the premise: only ${moved} dots had to move aside`);
  });

  it('sits at the public working depth', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife(JELLIES, SHOALS);
      const fields = dots(stipple.jellies);
      for (let f = 0; f < JELLIES.length; f++) {
        for (const dot of fields.slice(f * JELLY_DOTS_PER_FIELD, (f + 1) * JELLY_DOTS_PER_FIELD)) {
          const depthM = -dot.anchor[1] / DEPTH_VISUAL_M_PER_M;
          // The published depth, give or take the render-only ±40 m body the
          // bells are drawn with: a thickness in the column, not a band.
          assert.ok(
            Math.abs(depthM - JELLIES[f]!.depth) <= 40 + 1e-6,
            `a bell of field ${JELLIES[f]!.id} hangs at ${depthM.toFixed(0)} m`
          );
        }
      }
      const shoals = dots(stipple.shoals);
      for (let s = 0; s < SHOALS.length; s++) {
        for (const dot of shoals.slice(s * SHOAL_DOTS, (s + 1) * SHOAL_DOTS)) {
          assert.ok(
            Math.abs(-dot.anchor[1] / DEPTH_VISUAL_M_PER_M - SHOALS[s]!.depth) < 1e-3,
            'a shoal is anchored at the depth the server published'
          );
        }
      }
    } finally {
      stipple.dispose();
    }
  });

  it('draws the same colony on every client', () => {
    const a = new FaunaStipple();
    const b = new FaunaStipple();
    try {
      a.setLife(JELLIES, SHOALS);
      b.setLife(JELLIES, SHOALS);
      assert.deepEqual(dots(a.jellies), dots(b.jellies));
      assert.deepEqual(dots(a.shoals), dots(b.shoals));
    } finally {
      a.dispose();
      b.dispose();
    }
  });
});

describe('fauna stipple: what a shoal says (§8)', () => {
  it('flings a scattered shoal wide and dims it; a formed one is one tight glow', () => {
    const stipple = new FaunaStipple();
    try {
      const formed: ShoalTell = { id: 61, x: 2500, y: 3400, depth: 250, scattered: false };
      stipple.setLife([], [formed]);
      const tight = dots(stipple.shoals);
      stipple.setLife([], [{ ...formed, scattered: true }]);
      const wide = dots(stipple.shoals);

      const reach = (cloud: typeof tight): number =>
        Math.max(...cloud.map((d) => Math.hypot(d.offset[0], d.offset[2])));
      const glow = (cloud: typeof tight): number =>
        cloud.reduce((sum, d) => sum + d.seed[1], 0) / cloud.length;

      assert.ok(reach(tight) <= SHOAL_FORMED_RADIUS_M * 1.1, 'a formed shoal holds its water');
      assert.ok(reach(wide) > SHOAL_FORMED_RADIUS_M * 2, 'a scattered one is flung wide');
      assert.ok(reach(wide) <= SHOAL_SCATTERED_RADIUS_M * 1.1);
      assert.ok(
        reach(wide) < DRIFT.LAMPFRY_SCATTER_RADIUS_M,
        'the cloud stays inside the 300 m ring the chart draws'
      );
      assert.ok(glow(wide) < glow(tight), 'and dimmer');
      assert.ok(SHOAL_SCATTERED_GAIN < SHOAL_FORMED_GAIN);
      assert.equal(wide.length, tight.length, 'the same dot cap, formed or scattered');
    } finally {
      stipple.dispose();
    }
  });
});

describe('fauna stipple: the burst and the gather (#1513)', () => {
  const formed: ShoalTell = { id: 61, x: 2500, y: 3400, depth: 250, scattered: false };
  const scattered: ShoalTell = { ...formed, scattered: true };
  /** Today's two layouts, each drawn settled by a stipple that saw no change. */
  const settled = (shoal: ShoalTell): number[][] => {
    const still = new FaunaStipple();
    try {
      still.setLife([], [shoal]);
      return drawn(still.shoals, 0);
    } finally {
      still.dispose();
    }
  };

  it('bursts from the formed layout to the scattered one, and gathers back', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife([], [formed]);
      stipple.update(frame(1000));
      stipple.update(frame(3000));
      near(drawn(stipple.shoals, 2), settled(formed), 1e-6, 'a shoal first seen is drawn as it is');

      stipple.setLife([], [scattered]);
      near(
        drawn(stipple.shoals, 2),
        settled(formed),
        1e-3,
        'the burst starts at the formed layout'
      );
      const out = drawn(stipple.shoals, 2 + SHOAL_BURST_S / 2);
      const reach = (layout: number[][]) =>
        Math.max(...layout.map((d) => Math.hypot(d[0]!, d[2]!)));
      assert.ok(reach(out) > reach(settled(formed)), 'half-way out');
      assert.ok(reach(out) < reach(settled(scattered)), 'and not yet there');
      near(
        drawn(stipple.shoals, 2 + SHOAL_BURST_S),
        settled(scattered),
        1e-6,
        'and ends scattered'
      );

      stipple.update(frame(3000 + SHOAL_BURST_S * 1000));
      stipple.setLife([], [formed]);
      const at = 2 + SHOAL_BURST_S;
      near(drawn(stipple.shoals, at), settled(scattered), 1e-3, 'the gather starts scattered');
      near(drawn(stipple.shoals, at + SHOAL_GATHER_S), settled(formed), 1e-6, 'and ends formed');
      assert.ok(SHOAL_BURST_S < SHOAL_GATHER_S, 'a scatter is startled; a reform is not');
    } finally {
      stipple.dispose();
    }
  });

  it('scales a whole shoal by one ratio, so its centre never moves', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife([], SHOALS);
      stipple.update(frame(0));
      stipple.setLife(
        [],
        SHOALS.map((s) => ({ ...s, scattered: !s.scattered }))
      );
      const b = bursts(stipple.shoals);
      for (let s = 0; s < SHOALS.length; s++) {
        const own = b.slice(s * SHOAL_DOTS, (s + 1) * SHOAL_DOTS);
        for (const ratio of own) assert.deepEqual(ratio, own[0], 'one ratio a shoal');
        assert.notDeepEqual(own[0]!.slice(0, 3), [1, 1, 1], 'and it is mid-tween');
      }
      // One ratio scales every offset of a shoal alike, and the offsets
      // average to zero on the plan, so at every step of the tween the mean
      // stays on the anchor.
      for (const t of [0, 0.1, 0.3, 1, 3]) {
        const layout = drawn(stipple.shoals, t);
        for (let s = 0; s < SHOALS.length; s++) {
          const own = layout.slice(s * SHOAL_DOTS, (s + 1) * SHOAL_DOTS);
          const mx = own.reduce((sum, d) => sum + d[0]!, 0) / own.length;
          const mz = own.reduce((sum, d) => sum + d[2]!, 0) / own.length;
          assert.ok(
            Math.hypot(mx, mz) < 1e-3,
            `shoal ${s} leans ${Math.hypot(mx, mz)} m at ${t} s`
          );
        }
      }
      // And the shader applies the ratio as a scale on the pulse's own terms.
      const shader = (stipple.shoals.points.material as ShaderMaterial).vertexShader;
      assert.match(shader, /float squeeze = mix\(.*\) \* burst\.x;/);
      assert.match(shader, /float stretch = \(.*\) \* burst\.y;/);
      assert.match(
        shader,
        /vec3 burst = mix\( aBurst\.xyz, vec3\( 1\.0 \), 1\.0 - pow\( 1\.0 - settle, 3\.0 \) \);/
      );
    } finally {
      stipple.dispose();
    }
  });

  it('turns back from where it is drawn when a reform cuts a burst short', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife([], [formed]);
      stipple.update(frame(0));
      stipple.setLife([], [scattered]);
      const mid = SHOAL_BURST_S / 3;
      stipple.update(frame(mid * 1000));
      const before = drawn(stipple.shoals, mid);
      stipple.setLife([], [formed]);
      near(drawn(stipple.shoals, mid), before, 1e-3, 'no jump at the turn');
      near(drawn(stipple.shoals, mid + SHOAL_GATHER_S), settled(formed), 1e-6, 'and home');
    } finally {
      stipple.dispose();
    }
  });

  it('never lights a mote past the formed gain on the way', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife([], [formed]);
      stipple.update(frame(0));
      stipple.setLife([], [scattered]);
      for (const t of [0, 0.2, 0.6]) {
        for (const d of drawn(stipple.shoals, t)) {
          assert.ok(d[3]! <= SHOAL_FORMED_GAIN + 1e-6, `a mote at ${d[3]} at ${t} s`);
        }
      }
    } finally {
      stipple.dispose();
    }
  });

  it('tweens on the GPU: a frame mid-burst writes a uniform and never a buffer', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife([], [formed]);
      stipple.update(frame(0));
      stipple.setLife([], [scattered]);
      const written = versions(stipple.shoals);
      for (let t = 1; t < 60; t++) stipple.update(frame(t * 16.7));
      assert.deepEqual(versions(stipple.shoals), written, 'no buffer written by a frame');
      assert.ok(Math.abs(stipple.shoals.uniforms.uBurstS.value - 59 * 0.0167) < 1e-9);
    } finally {
      stipple.dispose();
    }
  });

  it('runs its clock unwrapped, so a tween never replays when the pulse wraps', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.update(frame(0));
      for (let t = 1; t <= 4 * PULSE_WRAP_S; t++) stipple.update(frame(t * 250));
      assert.equal(stipple.shoals.uniforms.uBurstS.value, PULSE_WRAP_S);
      assert.ok(stipple.shoals.uniforms.uTime.value < PULSE_WRAP_S);
    } finally {
      stipple.dispose();
    }
  });

  it('snaps between layouts under reduced motion, as before (docs/ui-ux.md §11)', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setReducedMotion(true);
      stipple.setLife([], [formed]);
      stipple.update(frame(0));
      stipple.setLife([], [scattered]);
      near(drawn(stipple.shoals, 0), settled(scattered), 1e-6, 'scattered at once');

      // Turned on mid-gather, the shoal lands where it was going.
      stipple.setReducedMotion(false);
      stipple.setLife([], [formed]);
      stipple.update(frame(100));
      stipple.setReducedMotion(true);
      near(drawn(stipple.shoals, 0.1), settled(formed), 1e-6, 'formed at once');
    } finally {
      stipple.dispose();
    }
  });
});

describe('fauna stipple: colour and motion', () => {
  it('draws in FAUNA_COLOR in all four palettes, read at draw time', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife(JELLIES, SHOALS);
      for (const name of PALETTE_NAMES) {
        setActivePalette(name);
        stipple.update(frame(0));
        const want = new Color(PALETTES[name].fauna);
        for (const cloud of [stipple.jellies, stipple.shoals]) {
          assert.ok(
            cloud.uniforms.uColor.value.equals(want),
            `${cloud.kind} is not the ${name} palette's fauna colour`
          );
        }
      }
    } finally {
      stipple.dispose();
    }
  });

  it('holds the pulse under reduced motion, and keeps the dots', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.setLife(JELLIES, SHOALS);
      stipple.update(frame(0));
      stipple.update(frame(100));
      stipple.setReducedMotion(true);
      const held = stipple.jellies.uniforms.uTime.value;
      for (let t = 2; t < 60; t++) stipple.update(frame(t * 50));
      assert.equal(stipple.jellies.uniforms.uTime.value, held, 'the bells stop breathing');
      assert.equal(stipple.shoals.uniforms.uTime.value, held);
      assert.ok(stipple.jellies.points.visible, 'and the field is still on the chart');

      stipple.setReducedMotion(false);
      stipple.update(frame(3100));
      assert.ok(stipple.jellies.uniforms.uTime.value > held, 'and they resume');
    } finally {
      stipple.dispose();
    }
  });

  it('wraps its clock on a whole number of every period, so nothing skips', () => {
    for (const period of [JELLY_PULSE_S, SHOAL_PULSE_S, SHOAL_TWINKLE_S]) {
      const beats = PULSE_WRAP_S / period;
      assert.ok(
        Math.abs(beats - Math.round(beats)) < 1e-9,
        `${PULSE_WRAP_S} s is ${beats} beats of ${period} s`
      );
    }
  });

  it('only ever reveals as the water is turned down', () => {
    const stipple = new FaunaStipple();
    try {
      stipple.update(frame(0, { waterDensity: 1 }));
      const murky = stipple.jellies.uniforms.uClearness.value;
      stipple.update(frame(16, { waterDensity: 0 }));
      assert.ok(stipple.jellies.uniforms.uClearness.value < murky);
      assert.equal(stipple.jellies.uniforms.uClearness.value, 0, 'no water, no fade');
    } finally {
      stipple.dispose();
    }
  });
});

describe('fauna stipple: as the ladder weighs it (§5)', () => {
  it('adds each dot, in encoded space, at no more than its peak gain', () => {
    // ladder.ts weighs a cloud by its loudest dot at its peak: the fauna
    // colour decoded to linear, times the dot's gain, encoded and added. Each
    // line below is one factor of that, pinned, so a change to how a dot lands
    // fails here before the ladder can weigh the wrong thing.
    const stipple = new FaunaStipple();
    try {
      for (const [cloud, lift] of [
        [stipple.jellies, FURNITURE_DOT_GAIN.jellyBeatLift],
        [stipple.shoals, 0],
      ] as const) {
        const material = cloud.points.material as ShaderMaterial;
        assert.equal(material.blending, AdditiveBlending, `${cloud.kind} adds`);
        assert.equal(material.premultipliedAlpha, false, 'and scales the source by its alpha, 1');
        // The fragment: the colour, times the dot's alpha and its round sprite,
        // at alpha 1, then encoded. The sprite peaks at 1 at the dot's centre.
        assert.match(
          material.fragmentShader,
          /^\s*gl_FragColor = vec4\( uColor \* vAlpha \* sprite, 1\.0 \);\n\s*#include <colorspace_fragment>$/m
        );
        assert.match(material.fragmentShader, /float sprite = smoothstep\( 0\.5, 0\.1, r \);/);
        // The vertex: the seed, the water's extinction (1 unfogged), the
        // twinkle (1 at its crest) and the beat's lift (1 + lift at its peak).
        assert.match(
          material.vertexShader,
          new RegExp(
            `^\\s*vAlpha = aSeed\\.y \\* burst\\.z \\* trans \\* twinkle \\* \\( 1\\.0 \\+ ${lift.toFixed(6).replace('.', '\\.')} \\* beat \\);$`,
            'm'
          )
        );
        assert.match(material.vertexShader, /float trans = exp\( - t \* t \);/);
        assert.match(
          material.vertexShader,
          /float twinkle = 1\.0 - [\d.]+ \* \( 0\.5 \+ 0\.5 \* sin/
        );
      }

      // The seeds: none brighter than its kind's gain, and the brightest
      // within a few percent of it, which is where the ladder weighs.
      const formed: ShoalTell = { id: 61, x: 2500, y: 3400, depth: 250, scattered: false };
      const cases = [
        {
          life: () => stipple.setLife(JELLIES, []),
          cloud: stipple.jellies,
          gain: FURNITURE_DOT_GAIN.jelly,
        },
        {
          life: () => stipple.setLife([], [formed]),
          cloud: stipple.shoals,
          gain: FURNITURE_DOT_GAIN.shoalFormed,
        },
        {
          life: () => stipple.setLife([], [{ ...formed, scattered: true }]),
          cloud: stipple.shoals,
          gain: FURNITURE_DOT_GAIN.shoalScattered,
        },
      ];
      for (const { life, cloud, gain } of cases) {
        life();
        const seeds = dots(cloud).map((d) => d.seed[1]);
        const brightest = Math.max(...seeds);
        assert.ok(brightest <= gain, `${cloud.kind} writes a dot at ${brightest}, over ${gain}`);
        assert.ok(brightest >= gain * 0.95, `${cloud.kind}'s brightest dot is ${brightest}`);
      }
    } finally {
      stipple.dispose();
    }
  });
});
