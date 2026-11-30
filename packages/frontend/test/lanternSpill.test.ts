/**
 * A lantern's light on what passes it, at the High graphics quality
 * (docs/art-direction.md, "A lantern lights what passes it"; #1861). What
 * that section promises: the reach is 30 **true** metres, unstretched from
 * the drawn depth axis, so the fleet at rest at 300 m takes nothing from any
 * authored hang by construction; every bell is in the table, one slot per
 * id, the same for every client and never a camera's pick; the group cull
 * that bounds a fragment's cost loses nothing; a skin never takes its own
 * bell's light; and the level breathes with the bell's wave. Each receiving
 * program is held by its own test file (hullLight, lifeLight, jellyLight).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Color, Vector3 } from 'three';
import { FREE_WATER_HIGH_LIFE, HIGH_GRAPHICS } from '@echoes/shared';
import { FREE_WATER_DUEL, FREE_WATER_SLICE } from '../../backend/src/sim/maps/freeWaterSlice.ts';
import {
  LANTERN_SPILL_GLSL,
  LANTERN_SPILL_UNIFORMS,
  NO_LANTERN,
  SPILL_GROUP,
  SPILL_GROUPS,
  resetLanternSpill,
  spillAt,
  spillCandidateCount,
  spillCount,
  spillIrradiance,
  spillLantern,
  writeLanternSpill,
} from '../src/game/lanternSpill.ts';
import { PALETTES } from '../src/game/palette.ts';
import { DEPTH_VISUAL_M_PER_M } from '../src/game/perspectiveTerrain.ts';

const { SPILL } = HIGH_GRAPHICS.LIFE.JELLY;
const { JELLIES, BLOOM } = FREE_WATER_HIGH_LIFE;
const TABLE = SPILL_GROUPS * SPILL_GROUP;

/** The table's light at a point, every slot priced: what the cull must equal. */
const bruteForce = (at: Vector3, self: number): number => {
  let sum = 0;
  for (let i = 0; i < TABLE; i++) {
    if (Math.abs(i - self) < 0.5) continue;
    const slot = LANTERN_SPILL_UNIFORMS.uSpillAt.value[i]!;
    const dy = (slot.y - at.y) / DEPTH_VISUAL_M_PER_M;
    const d2 = (slot.x - at.x) ** 2 + dy * dy + (slot.z - at.z) ** 2;
    const window = Math.max(0, 1 - d2 / (SPILL.REACH_M * SPILL.REACH_M));
    sum +=
      (slot.w * window * window * SPILL.CORE_M * SPILL.CORE_M) / (d2 + SPILL.CORE_M * SPILL.CORE_M);
  }
  return sum;
};

describe('a lantern lights what passes it (#1861)', () => {
  it('cannot reach the fleet at rest from any authored hang, in true metres', () => {
    // The deepest a bell's axis ever hangs: a slot's depth plus its swing,
    // and the river's band plus its station.
    const hangs = JELLIES.SLOTS.map((slot) => slot[2]! + JELLIES.MOTION.depthSwingM);
    hangs.push(BLOOM.depthM + BLOOM.STATION.depthM + BLOOM.MOTION.depthSwingM);
    // The shallowest an opening hull rests, on either map.
    const rests = [...FREE_WATER_SLICE.openingFleet!, ...FREE_WATER_DUEL.openingFleet!].map(
      (unit) => unit.depth
    );
    const gapM = Math.min(...rests) - Math.max(...hangs);
    assert.ok(gapM > SPILL.REACH_M, `${gapM} m of water under the deepest lantern`);
    assert.equal(spillIrradiance(gapM), 0);
    // The unstretch is load-bearing: the same gap measured on the drawn axis
    // is inside the reach, and the resting fleet would sit lit in it.
    assert.ok(gapM * DEPTH_VISUAL_M_PER_M < SPILL.REACH_M);
    // The crater's 125 lanterns all seat: the table is no cap a bell misses.
    assert.ok(JELLIES.SLOTS.length + BLOOM.COUNT <= TABLE);
  });

  it('falls from the whole level at the bell to nothing at the reach, and never rises', () => {
    assert.equal(spillIrradiance(0), SPILL.LEVEL);
    assert.equal(spillIrradiance(SPILL.REACH_M), 0);
    assert.equal(spillIrradiance(SPILL.REACH_M * 4), 0);
    let last = Infinity;
    for (let m = 0; m <= SPILL.REACH_M; m += 0.5) {
      const level = spillIrradiance(m);
      assert.ok(level <= last, `${m} m`);
      last = level;
    }
  });

  it('measures true metres in the program, skips the skin’s own slot, and is bounded', () => {
    assert.ok(LANTERN_SPILL_GLSL.includes(`#define ECHOES_LANTERN_SPILL ${TABLE}`));
    assert.ok(LANTERN_SPILL_GLSL.includes(`#define ECHOES_LANTERN_GROUPS ${SPILL_GROUPS}`));
    assert.ok(LANTERN_SPILL_GLSL.includes(`#define ECHOES_LANTERN_GROUP ${SPILL_GROUP}`));
    // The drawn depth axis is unstretched before the falloff, and before the
    // group test, which walks the same true metres.
    assert.ok(LANTERN_SPILL_GLSL.includes(`span.y *= ${(1 / DEPTH_VISUAL_M_PER_M).toFixed(6)}`));
    assert.ok(
      LANTERN_SPILL_GLSL.includes(`1.0 - d2 / ${(SPILL.REACH_M * SPILL.REACH_M).toFixed(6)}`)
    );
    assert.ok(LANTERN_SPILL_GLSL.includes('bool echoesSpillNear( int g, vec3 at )'));
    assert.ok(LANTERN_SPILL_GLSL.includes('dot( span, span ) <= uSpillGroup[ g ].w'));
    // A slot's index is its bell's id, a whole number a varying carried:
    // matched by half, and a receiver that is no lantern matches none.
    assert.ok(LANTERN_SPILL_GLSL.includes('abs( float( i ) - self ) < 0.5'));
    assert.ok(NO_LANTERN < 0);
  });

  it('seats every bell in its own slot, hue apart, breathing, and consumes the frame', () => {
    resetLanternSpill();
    assert.equal(spillCandidateCount(), 0);
    // A dozen bells walking away from x = 0; the first breathes a whole
    // wave, the rest hold steady.
    for (let id = 0; id < 12; id++) {
      spillLantern(new Vector3(40 * (id + 1), -180, 2000), id === 0 ? 1 : 0, id);
    }
    assert.equal(spillCandidateCount(), 12);
    writeLanternSpill();
    const u = LANTERN_SPILL_UNIFORMS;
    assert.equal(spillCount(), 12);
    assert.equal(u.uSpillAt.value[2]!.x, 120, 'a bell stands in the slot its id names');
    // The level is the slot's own, breathing with its wave; the hue stands
    // apart, the lantern token the membrane wears.
    assert.equal(u.uSpillAt.value[1]!.w, SPILL.LEVEL);
    assert.equal(u.uSpillAt.value[0]!.w, SPILL.LEVEL * 2);
    const hue = new Color(PALETTES.standard.lantern);
    assert.ok(Math.abs(u.uSpillHue.value.r - hue.r) < 1e-6);
    assert.ok(Math.abs(u.uSpillHue.value.b - hue.b) < 1e-6);
    // The groups over the seated runs are open, the empty runs closed.
    assert.ok(u.uSpillGroup.value[0]!.w > 0);
    assert.equal(u.uSpillGroup.value[SPILL_GROUPS - 1]!.w, -1);
    // The write consumed the frame: a view that collects nothing — another
    // map, no fixtures — writes the table empty, and no stale spill
    // outlives the free-water view that offered these.
    writeLanternSpill();
    assert.equal(spillCount(), 0);
    for (let g = 0; g < SPILL_GROUPS; g++) assert.equal(u.uSpillGroup.value[g]!.w, -1);
    assert.equal(spillAt(new Vector3(40, -180, 2000), NO_LANTERN), 0);
  });

  it('keeps a keel lit by the bell beside it, whatever stands near any eye', () => {
    // No camera: the write takes no eye, and which bells light a keel
    // cannot pop as one moves (limit 4).
    assert.equal(writeLanternSpill.length, 0);
    resetLanternSpill();
    // Twenty bells cluster where a camera would hover; the bell the keel
    // passes is one, far from them all. A nearest-the-eye cap of any size
    // under twenty-one would drop it and leave the keel dark.
    for (let id = 0; id < 20; id++) {
      spillLantern(new Vector3(2 * id, -40, 100), 0, id);
    }
    spillLantern(new Vector3(1000, -44, 2000), 0, 100);
    writeLanternSpill();
    const keel = new Vector3(1010, -44, 2000);
    const lit = spillAt(keel, NO_LANTERN);
    assert.ok(Math.abs(lit - spillIrradiance(10)) < 1e-12, 'the bell 10 true metres off lights it');
    assert.ok(lit > 0);
  });

  it('opens only the runs that could reach, and the cull loses nothing', () => {
    resetLanternSpill();
    // Forty bells scattered across the bowl, deterministic and untidy, so
    // runs overlap and some stand far apart.
    for (let id = 0; id < 40; id++) {
      spillLantern(
        new Vector3(((id * 37) % 500) + 200, -30 - 3 * (id % 5), 1800 + ((id * 91) % 400)),
        (id % 3) * 0.4,
        id
      );
    }
    writeLanternSpill();
    // The grouped walk equals pricing every slot, at a skin's own place with
    // its own slot skipped, beside a bell, and out in empty water.
    for (let id = 0; id < 40; id += 7) {
      const slot = LANTERN_SPILL_UNIFORMS.uSpillAt.value[id]!;
      const at = new Vector3(slot.x + 4, slot.y, slot.z + 3);
      assert.equal(spillAt(at, NO_LANTERN), bruteForce(at, NO_LANTERN), `beside bell ${id}`);
      assert.equal(spillAt(at, id), bruteForce(at, id), `skin ${id}'s own place`);
      assert.ok(spillAt(at, NO_LANTERN) > spillAt(at, id), 'its own bell is skipped');
    }
    const empty = new Vector3(5000, -200, 5000);
    assert.equal(spillAt(empty, NO_LANTERN), 0);
    assert.equal(bruteForce(empty, NO_LANTERN), 0);
  });
});
