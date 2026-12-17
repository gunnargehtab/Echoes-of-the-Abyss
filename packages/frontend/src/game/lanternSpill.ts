/**
 * A lantern's light on what passes it, at the High graphics quality
 * (docs/art-direction.md, "A lantern lights what passes it"; #1861).
 *
 * A drifting jelly reads as light and lit nothing: a fish crossed a bell's
 * glow and stayed dark. So each lantern's bell is a small source to three
 * skins within its reach — an own model's cladding (hullLight.ts), a body of
 * the crater's life (lifeLight.ts), and a neighbouring lantern's membrane
 * (jellyLight.ts), never its own. The owner chose the receivers on
 * 24 November 2026 in #1861's thread.
 *
 * The reach is **true metres**. The drawn world compresses depth
 * (`DEPTH_VISUAL_M_PER_M`: 0.22 of a drawn metre per metre of depth), so the
 * falloff unstretches the vertical gap before it measures. The deepest
 * lantern hangs at 230 m and the fleet rests at 300 m, 70 true metres below
 * it: more than twice the reach, so an idle fleet is lit by nothing, by
 * construction and not by a special case. Measured drawn, the same gap is
 * 15.4 m and the resting fleet would sit lit. The *direction* a face takes
 * the light from stays drawn-space, where the normals live.
 *
 * Every lantern is in the table, one slot per instance id, the same table
 * for every client that looks (docs/art-direction.md, limit 4): no camera
 * picks, so nothing pops as the eye moves and no passing keel goes dark
 * because eight unrelated bells stood nearer the lens. What bounds a
 * fragment's cost instead is space: the slots are partitioned by id into
 * `SPILL_GROUPS` runs of `SPILL_GROUP`. The write puts a bounding sphere over
 * each run. A fragment prices one sphere test per group and opens only the
 * groups whose bells could reach it.
 *
 * The level breathes with the bell's wave of light (jellyLight.ts
 * `jellyPulse`), on the shared match clock and on nothing a match does
 * (limit 4); reduced motion holds it steady. The hue is the active palette's
 * own `jelly-lantern`, read at write so a palette switch lands the same
 * frame. Nothing here reads a hull's SIG: silent and loud take the same
 * light (limit 5, gate 3).
 *
 * The write consumes the frame's candidates. A view whose layer offered
 * none — another map, a Low frame between High ones — writes an empty table
 * and every group closed, so no stale spill outlives the free-water view
 * that collected it.
 *
 * SPEC since the owner accepted this step on 17 December 2026 (#2175):
 * `HIGH_GRAPHICS.LIFE.JELLY.SPILL` in packages/shared/src/constants.ts.
 */
import { Color, Vector3, Vector4 } from 'three';
import { FREE_WATER_HIGH_LIFE, HIGH_GRAPHICS } from '@echoes/shared';
import { JELLY_LANTERN } from './palette.ts';
import { DEPTH_VISUAL_M_PER_M } from './perspectiveTerrain.ts';

const { SPILL } = HIGH_GRAPHICS.LIFE.JELLY;

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/** The id a receiver that is no lantern passes as itself: matches no slot. */
export const NO_LANTERN = -1;

/** Each jelly instance has one table slot, even if its fixture placement is disabled. */
export const SPILL_GROUP = 8;
export const SPILL_GROUPS = Math.ceil(
  (FREE_WATER_HIGH_LIFE.JELLIES.SLOTS.length + FREE_WATER_HIGH_LIFE.BLOOM.COUNT) / SPILL_GROUP
);
const TABLE = SPILL_GROUPS * SPILL_GROUP;

/**
 * What every receiving program reads. One set for the page:
 * `writeLanternSpill` fills it, each frame, for the view about to draw.
 */
export const LANTERN_SPILL_UNIFORMS = {
  /** xyz a bell's centre in the drawn world; w its level now, 0 an empty slot. */
  uSpillAt: { value: Array.from({ length: TABLE }, () => new Vector4()) },
  /** xyz a group's centre, drawn; w its cull radius squared, true metres, −1 closed. */
  uSpillGroup: { value: Array.from({ length: SPILL_GROUPS }, () => new Vector4(0, 0, 0, -1)) },
  /** The palette's lantern hue, linear; the level stands apart in each slot's w. */
  uSpillHue: { value: new Color() },
};

/** This frame's candidates, five floats each: x, y, z, level, id. */
let candidateAt = new Float32Array(256 * 5);
let candidates = 0;
let written = 0;

/** Open a frame's list. The layer calls this before it offers any lantern. */
export function resetLanternSpill(): void {
  candidates = 0;
}

/**
 * Offer one lantern's bell as a source this frame. `wave` is what the bell's
 * wave of light adds as it passes, `gain * jellyPulse` (jellyLight.ts), 0
 * under reduced motion: the cast level breathes about `SPILL.LEVEL` with it.
 * `id` is the bell's instance in the membrane's batch, and its slot.
 */
export function spillLantern(at: Vector3, wave: number, id: number): void {
  if (candidateAt.length < (candidates + 1) * 5) {
    const grown = new Float32Array(candidateAt.length * 2);
    grown.set(candidateAt);
    candidateAt = grown;
  }
  at.toArray(candidateAt, candidates * 5);
  candidateAt[candidates * 5 + 3] = SPILL.LEVEL * (1 + wave);
  candidateAt[candidates * 5 + 4] = id;
  candidates++;
}

/** Lanterns offered since the last reset, for the tests and a probe. */
export function spillCandidateCount(): number {
  return candidates;
}

/**
 * Seat the frame's candidates, each in its own slot, and close the frame's
 * list: the whole table for every client, never a camera's pick. Then put a
 * sphere over each run of slots — centre the run's mean, radius its widest
 * member in true metres plus the reach, so by the triangle inequality no
 * point a member could reach is outside it — for the programs' group test.
 */
export function writeLanternSpill(): void {
  const u = LANTERN_SPILL_UNIFORMS;
  for (let i = 0; i < TABLE; i++) u.uSpillAt.value[i]!.set(0, 0, 0, 0);
  // The palette's own token, sRGB to the renderer's linear, as the membrane
  // wears it (jellyLight.ts `tintJellyMembrane`), read live at each write.
  u.uSpillHue.value.setHex(JELLY_LANTERN);
  written = 0;
  for (let c = 0; c < candidates; c++) {
    const o = c * 5;
    const id = candidateAt[o + 4]!;
    if (id < 0 || id >= TABLE) continue;
    u.uSpillAt.value[id]!.set(
      candidateAt[o]!,
      candidateAt[o + 1]!,
      candidateAt[o + 2]!,
      candidateAt[o + 3]!
    );
    written++;
  }
  for (let g = 0; g < SPILL_GROUPS; g++) {
    const sphere = u.uSpillGroup.value[g]!;
    let seated = 0;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let k = 0; k < SPILL_GROUP; k++) {
      const slot = u.uSpillAt.value[g * SPILL_GROUP + k]!;
      if (slot.w <= 0) continue;
      seated++;
      cx += slot.x;
      cy += slot.y;
      cz += slot.z;
    }
    if (seated === 0) {
      sphere.set(0, 0, 0, -1);
      continue;
    }
    cx /= seated;
    cy /= seated;
    cz /= seated;
    let radius = 0;
    for (let k = 0; k < SPILL_GROUP; k++) {
      const slot = u.uSpillAt.value[g * SPILL_GROUP + k]!;
      if (slot.w <= 0) continue;
      const dy = (slot.y - cy) / DEPTH_VISUAL_M_PER_M;
      radius = Math.max(radius, Math.hypot(slot.x - cx, dy, slot.z - cz));
    }
    const cull = radius + SPILL.REACH_M;
    sphere.set(cx, cy, cz, cull * cull);
  }
  candidates = 0;
}

/** Slots the table seats now, for the tests. */
export function spillCount(): number {
  return written;
}

/**
 * The light of one bell on a face square to it `trueM` true metres away, at
 * the bell's steady `LEVEL`, in the renderer's linear units: the shader's
 * own falloff, for the tests that hold the reach. The shader's per-lantern
 * level breathes about this one with the bell's wave.
 */
export function spillIrradiance(trueM: number): number {
  const reach = trueM / SPILL.REACH_M;
  if (reach >= 1) return 0;
  const window = (1 - reach * reach) ** 2;
  return (
    (SPILL.LEVEL * window * SPILL.CORE_M * SPILL.CORE_M) /
    (trueM * trueM + SPILL.CORE_M * SPILL.CORE_M)
  );
}

/**
 * The written table's light at a point in the drawn world, groups and all,
 * before the hue and the receiver's share: the shader's own walk, as CPU,
 * for the tests that hold the table camera-free and the group cull lossless.
 */
export function spillAt(at: Vector3, self: number): number {
  const u = LANTERN_SPILL_UNIFORMS;
  let sum = 0;
  for (let g = 0; g < SPILL_GROUPS; g++) {
    const sphere = u.uSpillGroup.value[g]!;
    const sy = (at.y - sphere.y) / DEPTH_VISUAL_M_PER_M;
    const span = (at.x - sphere.x) ** 2 + sy * sy + (at.z - sphere.z) ** 2;
    if (span > sphere.w) continue;
    for (let k = 0; k < SPILL_GROUP; k++) {
      const i = g * SPILL_GROUP + k;
      if (Math.abs(i - self) < 0.5) continue;
      const slot = u.uSpillAt.value[i]!;
      const dy = (slot.y - at.y) / DEPTH_VISUAL_M_PER_M;
      const d2 = (slot.x - at.x) ** 2 + dy * dy + (slot.z - at.z) ** 2;
      const window = Math.max(0, 1 - d2 / (SPILL.REACH_M * SPILL.REACH_M));
      sum +=
        (slot.w * window * window * SPILL.CORE_M * SPILL.CORE_M) /
        (d2 + SPILL.CORE_M * SPILL.CORE_M);
    }
  }
  return sum;
}

/**
 * The lanterns, as GLSL for any program that knows a point in the world's
 * frame. `echoesSpillNear` is the group test: whether run `g`'s bells could
 * reach `at` at all, one sphere against the point in true metres, a closed
 * group's radius −1 so it never opens. `echoesLanternSpill` is bell `i`'s
 * light square to itself at `at`, already in the lantern's hue at the bell's
 * level now, or nothing when the slot is the skin's own (`self`, the slot's
 * own index); `toBell` comes back unit length in the drawn frame, where the
 * normals live, while the falloff measures true metres.
 */
export const LANTERN_SPILL_GLSL = [
  `#define ECHOES_LANTERN_SPILL ${TABLE}`,
  `#define ECHOES_LANTERN_GROUPS ${SPILL_GROUPS}`,
  `#define ECHOES_LANTERN_GROUP ${SPILL_GROUP}`,
  'uniform vec4 uSpillAt[ ECHOES_LANTERN_SPILL ];',
  'uniform vec4 uSpillGroup[ ECHOES_LANTERN_GROUPS ];',
  'uniform vec3 uSpillHue;',
  'bool echoesSpillNear( int g, vec3 at ) {',
  '  vec3 span = uSpillGroup[ g ].xyz - at;',
  `  span.y *= ${glsl(1 / DEPTH_VISUAL_M_PER_M)};`,
  '  return dot( span, span ) <= uSpillGroup[ g ].w;',
  '}',
  'vec3 echoesLanternSpill( int i, vec3 at, float self, out vec3 toBell ) {',
  '  toBell = vec3( 0.0, 1.0, 0.0 );',
  // A slot's index is its bell's id: a membrane carries its own as a varying,
  // a whole number by construction, matched by half.
  '  if ( abs( float( i ) - self ) < 0.5 ) return vec3( 0.0 );',
  '  vec3 span = uSpillAt[ i ].xyz - at;',
  '  toBell = span * inversesqrt( max( dot( span, span ), 1e-6 ) );',
  // The drawn depth axis is compressed (DEPTH_VISUAL_M_PER_M), so the gap is
  // unstretched to true metres before the falloff: a hull resting 70 true
  // metres under a lantern takes nothing, though it draws 15.4 m under it.
  `  span.y *= ${glsl(1 / DEPTH_VISUAL_M_PER_M)};`,
  '  float d2 = dot( span, span );',
  `  float window = max( 0.0, 1.0 - d2 / ${glsl(SPILL.REACH_M * SPILL.REACH_M)} );`,
  `  return uSpillHue * ( uSpillAt[ i ].w * window * window * ${glsl(SPILL.CORE_M * SPILL.CORE_M)} / ( d2 + ${glsl(SPILL.CORE_M * SPILL.CORE_M)} ) );`,
  '}',
].join('\n');
