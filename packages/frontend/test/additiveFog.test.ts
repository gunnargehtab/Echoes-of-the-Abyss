/**
 * What the water does to a draw that adds light (#2403).
 *
 * The fog mixes a fragment toward the water's colour. A fragment that is added
 * to the frame hides nothing, so that colour lands on top of the water already
 * drawn there: a spent particle, black by design, lit up. Each ring of
 * particles keeps its unused slots at the map's corner, hundreds deep, and the
 * corner stood white. These tests run the fog chunk's own text, under the
 * defines each material compiles it with.
 */

import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import {
  AdditiveBlending,
  Material,
  MeshBasicMaterial,
  Points,
  type PointsMaterial,
  type Scene,
  ShaderChunk,
  ShaderMaterial,
} from 'three';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import {
  fogDensityFor,
  HIGH_WORLD_FOG_SIGN,
  WATER_RAMP_GLSL,
  waterReachM,
  waterTransmittance,
} from '../src/game/water.ts';
import { cannedTerrain } from './support/cannedMatch.ts';
import { glslProgram } from './support/glslRun.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';

/** The lines of `source` a compiler keeps under `defined`. */
function preprocessed(source: string, defined: ReadonlySet<string>): string {
  // One entry an open block: whether its branch is read, and whether one has been.
  const open: { on: boolean; taken: boolean }[] = [];
  const kept: string[] = [];
  for (const line of source.split('\n')) {
    const [, word, rest = ''] = /^\s*#(\w+)\s*(.*)$/.exec(line) ?? [];
    if (word === undefined) {
      if (open.every((block) => block.on)) kept.push(line);
      continue;
    }
    if (word === 'endif') {
      open.pop();
      continue;
    }
    const name = /^(?:defined\( (\w+) \)|(\w+))$/.exec(rest);
    const holds = word === 'else' || (name !== null && defined.has((name[1] ?? name[2])!));
    if (word === 'ifdef' || word === 'if') {
      open.push({ on: holds, taken: holds });
    } else {
      assert.ok(word === 'else' || word === 'elif', `#${word} is not read here`);
      const block = open[open.length - 1]!;
      block.on = holds && !block.taken;
      block.taken ||= holds;
    }
  }
  return kept.join('\n');
}

const DOLLY_M = 4000;
const REACH_M = waterReachM(DOLLY_M);

/** `rgb` after the fog chunk, in the program `material` compiles, `atM` from the eye. */
function fogged(material: Material, rgb: number[], atM: number, highWorldPass = false): number[] {
  const defined = new Set(['USE_FOG', 'FOG_EXP2', ...Object.keys(material.defines ?? {})]);
  const chunk = preprocessed(ShaderChunk.fog_fragment, defined).replace(/gl_FragColor\.rgb/g, 'c');
  const { call } = glslProgram(
    [
      'uniform float fogDensity;',
      'uniform vec3 fogColor;',
      'varying float vFogDepth;',
      'varying float vWaterWorldY;',
      WATER_RAMP_GLSL,
      // The canvas's encode, left out: it moves the water's colour, not the rule.
      'vec4 linearToOutputTexel(vec4 value) {',
      '  return value;',
      '}',
      'vec3 foggedTexel(vec3 given) {',
      '  vec3 c = given;',
      chunk,
      '  return c;',
      '}',
    ].join('\n')
  )({
    fogDensity: fogDensityFor(DOLLY_M, 1),
    fogColor: highWorldPass ? [HIGH_WORLD_FOG_SIGN, 0, 0] : [0, 0, 0],
    vFogDepth: atM,
    vWaterWorldY: 0,
  });
  return call.foggedTexel!(rgb) as number[];
}

describe('a draw that adds light, in the water (#2403)', () => {
  const view = new PerspectiveView();
  after(() => view.destroy());
  const gl = new HeadlessWebGLRenderer();
  view.mount(
    createHost(1280, 720) as unknown as HTMLElement,
    () => gl.asRenderer(),
    gl.environment
  );
  view.setTerrain(cannedTerrain());
  view.setActive(true);
  pumpAnimationFrames();

  /** Every additive draw in the scene that three's fog chunk reaches. */
  const added = new Map<string, Material>();
  (view as unknown as { scene: Scene }).scene.traverse((object) => {
    const { material } = object as Points;
    for (const m of [material].flat()) {
      // A ShaderMaterial writes its own swim, and includes no chunk.
      if (!(m instanceof Material) || m instanceof ShaderMaterial) continue;
      if (m.blending === AdditiveBlending && (m as PointsMaterial).fog) added.set(object.name, m);
    }
  });

  it('finds the rings of particles the view draws', () => {
    for (const ring of [
      'cutter_sparks',
      'gun_fire',
      'hull_hits',
      'hull_wakes',
      'ordnance_bubbles',
      'silt_plumes',
    ]) {
      assert.ok(added.has(ring), `${ring} is not among ${[...added.keys()].join(', ')}`);
    }
  });

  it('adds nothing where the particle is spent, at any distance and in either pass', () => {
    for (const [name, material] of added) {
      for (const atM of [0, 500, 4000, 20_000]) {
        for (const high of [false, true]) {
          const drawn = fogged(material, [0, 0, 0], atM, high);
          assert.deepEqual(drawn, [0, 0, 0], `${name}, black, ${atM} m off adds ${drawn}`);
        }
      }
    }
  });

  it('keeps of a live one what survives the swim, and none of the water’s colour', () => {
    const lit = [0.9, 0.4, 0.2];
    for (const [name, material] of added) {
      for (const atM of [0, 500, 4000, 20_000]) {
        const left = waterTransmittance(atM, REACH_M);
        fogged(material, lit, atM).forEach((c, k) => {
          assert.ok(Math.abs(c - lit[k]! * left) < 1e-9, `${name}, ${atM} m off, channel ${k}`);
        });
      }
    }
  });

  it('still fades what covers the water toward it, the control', () => {
    const drawn = fogged(new MeshBasicMaterial(), [0, 0, 0], 20_000);
    assert.ok(Math.min(...drawn) > 0, 'a black hull far off wears the water’s colour');
  });
});
