/**
 * The arch study's normal-view refinement — docs/sorrowgate-arch-study.md §11,
 * "Permitted changes and their bounds" (#1683).
 *
 * What a GPU-less runner can hold: the landmark's diffuse ceiling, the
 * frame's roughness, the court bounce laid on the landmark's own stone and
 * nowhere else with its direction and its level, and the distance grade's
 * arithmetic and the shader text it lays after the fog, off the survey ink.
 * That the prologue's props and its surround carry the grade as they ship is
 * held beside them (tutorialLook.test.mjs, worldBorder.test.ts; #2265). How it
 * looks is the run-game evidence in docs/screenshots/issue-1683/.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  Color,
  DataTexture,
  Group,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderChunk,
  ShaderLib,
  type Material,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MODEL_LIGHTING } from '@echoes/shared';
import { PUBLIC_LANDMARK_SPECS } from '../src/game/environment.ts';
import { buildLandmarkTemplate } from '../src/game/landmarkModels.ts';
import {
  BOUNCE_BELOW_DEG,
  BOUNCE_GAIN,
  LANDMARK_LUMINANCE_CEILING,
  RIB_ROUGHNESS,
} from '../src/game/landmarkLight.ts';
import {
  GRADE_MAX,
  GRADE_REACH_DOLLIES,
  gradeExtra,
  gradeUniforms,
  installDistanceGrade,
  readsDistanceGrade,
  setDistanceGrade,
  setDistanceGradeOn,
} from '../src/game/distanceGrade.ts';
import { installWaterFog } from '../src/game/water.ts';
import { installSurveyInk } from '../src/game/surveyInk.ts';

const SPEC = PUBLIC_LANDMARK_SPECS[0]!;
const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);

async function parseArch(): Promise<Group> {
  const bytes = readFileSync(new URL(`${SPEC.slug}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(buffer, '')).scene;
}

function luminance(color: Color): number {
  return 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
}

/** A material's chained patches over three's own program text for `lib`. */
function compiled(material: Material, lib: 'standard' | 'basic') {
  const shader = {
    uniforms: {} as Record<string, unknown>,
    vertexShader: ShaderLib[lib].vertexShader,
    fragmentShader: ShaderLib[lib].fragmentShader,
  };
  material.onBeforeCompile(shader as never, null as never);
  return {
    vertex: shader.vertexShader,
    fragment: shader.fragmentShader,
    uniforms: shader.uniforms,
  };
}

/** `source` with every `#include <chunk>` replaced by three's chunk, as the compiler sees it. */
function expanded(source: string): string {
  const include = /^[ \t]*#include <(\w+)>/gm;
  let out = source;
  while (include.test(out)) {
    out = out.replace(include, (_, name: string) => ShaderChunk[name as keyof typeof ShaderChunk]);
  }
  return out;
}

const LOCAL = /[{}]|\b(?:float|int|bool|vec[234]|mat[34])\s+([A-Za-z_]\w*)\s*(?=[=;])/g;

/**
 * The locals of `main` a statement at `at` can read, by brace depth, and
 * every local `main` declares anywhere up to `end`. Preprocessor branches are
 * all read, which is the stricter way round for a scope.
 */
function mainLocals(source: string, at: number, end: number) {
  const main = source.indexOf('void main() {');
  const scopes: Set<string>[] = [];
  const everywhere = new Set<string>();
  let inScope = new Set<string>();
  let taken = false;
  for (const match of source.slice(main, end).matchAll(LOCAL)) {
    if (!taken && main + match.index >= at) {
      inScope = new Set(scopes.flatMap((scope) => [...scope]));
      taken = true;
    }
    if (match[0] === '{') scopes.push(new Set());
    else if (match[0] === '}') scopes.pop();
    else {
      scopes.at(-1)!.add(match[1]!);
      everywhere.add(match[1]!);
    }
  }
  return { inScope, everywhere };
}

describe('the landmark’s surface under the study (§11)', () => {
  it('lifts the brightest material to the 0.10 ceiling, keeps the ratios, and gives the frame its sheen', async () => {
    const study = buildLandmarkTemplate(await parseArch(), SPEC, 'sorrowgate');
    const prop = buildLandmarkTemplate(await parseArch(), SPEC, 'standard');
    const byName = (t: typeof study) =>
      new Map(
        t.states.intact.parts.map(({ material }) => [
          material.name,
          material as MeshStandardMaterial,
        ])
      );
    const lifted = byName(study);
    const kept = byName(prop);
    const brightest = Math.max(...[...lifted.values()].map((m) => luminance(m.color)));
    assert.ok(Math.abs(brightest - LANDMARK_LUMINANCE_CEILING) < 1e-6, `${brightest}`);
    for (const [name, material] of lifted) {
      const before = kept.get(name)!;
      // The same hue and ratio: each channel scaled by the one gain.
      const gain = LANDMARK_LUMINANCE_CEILING / 0.06;
      for (const c of ['r', 'g', 'b'] as const) {
        assert.ok(Math.abs(material.color[c] - before.color[c] * gain) < 1e-6, `${name}.${c}`);
      }
      assert.equal(material.metalness, 0, `${name} metalness`);
      if (name === 'structure_rib') {
        assert.equal(material.roughness, RIB_ROUGHNESS);
        assert.ok(RIB_ROUGHNESS >= 0.55 && RIB_ROUGHNESS <= 0.7);
      } else if (name !== 'civic_lamp') {
        assert.ok(material.roughness >= 0.9 && material.roughness <= 1, `${name} stays matte`);
      }
    }
    // Off the prologue's look the prop ceiling holds.
    const propBrightest = Math.max(...[...kept.values()].map((m) => luminance(m.color)));
    assert.ok(Math.abs(propBrightest - 0.06) < 1e-6);
  });

  it('bounces the ambient off the court onto the landmark’s own materials, from the south and 30° below', async () => {
    const study = buildLandmarkTemplate(await parseArch(), SPEC, 'sorrowgate');
    const ambient = new Color(MODEL_LIGHTING.AMBIENT_COLOR).multiplyScalar(
      MODEL_LIGHTING.AMBIENT * BOUNCE_GAIN
    );
    assert.ok(study.uniforms!.uBounce.value.equals(ambient), 'the ambient, in its colour');
    const below = (BOUNCE_BELOW_DEG * Math.PI) / 180;
    const from = `vec3( 0.0, ${(-Math.sin(below)).toFixed(6)}, ${Math.cos(below).toFixed(6)} )`;
    for (const { material } of study.states.intact.parts) {
      const { fragment, uniforms } = compiled(material, 'standard');
      const bounced = fragment.includes('getAmbientLightIrradiance( uBounce )');
      assert.equal(bounced, material.name !== 'civic_lamp', `${material.name} bounce`);
      if (!bounced) continue;
      assert.ok(fragment.includes(from), `${material.name} from the south, below level`);
      assert.ok(
        fragment.includes('BRDF_Lambert( material.diffuseContribution )'),
        'the ambient’s Lambert'
      );
      assert.equal(uniforms.uBounce, study.uniforms!.uBounce);
      // Compiled under its define, so the switch can compile it out (#1683).
      assert.ok(fragment.includes('#ifdef ARCH_BOUNCE\nreflectedLight.indirectDiffuse +='));
      assert.equal(material.defines?.ARCH_BOUNCE, '', `${material.name} compiles it in`);
    }
    // The board's still copy takes none, nor a prop's material.
    const still = buildLandmarkTemplate(await parseArch(), SPEC, 'sorrowgate', { still: true });
    for (const { material } of still.states.intact.parts) {
      assert.ok(!compiled(material, 'standard').fragment.includes('uBounce'), material.name);
    }
    assert.ok(!compiled(new MeshStandardMaterial(), 'standard').fragment.includes('uBounce'));
  });
});

describe('the distance grade (§11)', () => {
  it('adds up to 0.35 linearly over 0.58 of the dolly past the focus, times the water setting', () => {
    assert.equal(GRADE_MAX, 0.35);
    assert.equal(GRADE_REACH_DOLLIES, 0.58);
    // The opening: a 2,600 m dolly, a reach of 1,508 m.
    assert.equal(gradeExtra(2600, 2600, 1), 0, 'nothing at the focus');
    assert.equal(gradeExtra(1000, 2600, 1), 0, 'nothing nearer');
    assert.ok(Math.abs(gradeExtra(2600 + 754, 2600, 1) - 0.175) < 1e-9, 'half way, half');
    assert.equal(gradeExtra(2600 + 1508, 2600, 1), 0.35);
    assert.equal(gradeExtra(20000, 2600, 1), 0.35, 'clamped');
    assert.equal(gradeExtra(20000, 2600, 0), 0, 'water 0 draws none');
    assert.ok(Math.abs(gradeExtra(20000, 2600, 0.5) - 0.175) < 1e-9);
    setDistanceGrade(650, 1);
    assert.equal(gradeUniforms.uGradeFocusM.value, 650);
    assert.ok(Math.abs(gradeUniforms.uGradeReachM.value - 377) < 1e-9, 'L’s 377 m');
    assert.equal(gradeUniforms.uGradeAmount.value, 0.35);
    setDistanceGrade(650, 0);
    assert.equal(gradeUniforms.uGradeAmount.value, 0);
  });

  it('mixes the rest of the way after the fog, off the survey ink, and on nothing it was not laid on', () => {
    installWaterFog();
    const ground = new MeshBasicMaterial();
    installSurveyInk(
      ground,
      { cols: 2, rows: 2, cellM: 100, floor: [0, 0, 0, 0] } as never,
      new DataTexture()
    );
    installDistanceGrade(ground);
    assert.ok(readsDistanceGrade(ground));
    const { vertex, fragment } = compiled(ground, 'basic');
    assert.ok(vertex.includes('vGradeRange = length( mvPosition.xyz );'));
    const fog = fragment.indexOf('#include <fog_fragment>');
    const grade = fragment.indexOf('min( gradeLeft, gradeExtra ) / gradeLeft');
    assert.ok(fog >= 0 && grade > fog, 'after the fog it extends');
    assert.ok(fragment.includes('gradeInk = ink;'), 'the ink’s weight is kept');
    assert.ok(fragment.includes('( 1.0 - gradeInk )'), 'and the grade takes only the ground');
    // Nothing else is graded: a hull's material, a lamp's, the landmark's.
    assert.ok(!readsDistanceGrade(new MeshStandardMaterial()));
    // Compiled under its define, so the switch can compile it out (#1683).
    assert.ok(vertex.includes('#ifdef ARCH_GRADE\nvGradeRange'));
    assert.ok(fragment.includes('#if defined( USE_FOG ) && defined( ARCH_GRADE )'));
    assert.equal(ground.defines?.ARCH_GRADE, '');
  });

  it('reads no local of the fog chunk that has closed, and only attenuates under High’s sign', () => {
    installWaterFog();
    const ground = new MeshBasicMaterial();
    installDistanceGrade(ground);
    const source = expanded(compiled(ground, 'basic').fragment);
    const start = source.indexOf('float gradeExtra');
    // The block runs to the `#endif` that closes the grade's own `#if`.
    let end = start;
    for (let depth = 0; ;) {
      const next = /^[ \t]*#(if|endif)/gm;
      next.lastIndex = end + 1;
      const directive = next.exec(source)!;
      end = directive.index;
      if (directive[1] === 'if') depth += 1;
      else if (depth === 0) break;
      else depth -= 1;
    }
    assert.ok(start >= 0 && end > start, 'the grade’s block is in the program');
    const block = source.slice(start, end);
    const { inScope, everywhere } = mainLocals(source, start, end);
    // The control: the fog's factor is main's own, and the chunk's water
    // colour is a local of its Low half, which has closed by here.
    assert.ok(inScope.has('fogFactor'));
    assert.ok(everywhere.has('waterAtFragment') && !inScope.has('waterAtFragment'));
    const own = mainLocals(source, end, end).everywhere;
    for (const [name] of block.matchAll(/\b[A-Za-z_]\w*\b/g)) {
      if (!everywhere.has(name)) continue; // a builtin, a uniform, a function
      const declaredInBlock =
        own.has(name) && !mainLocals(source, start, start).everywhere.has(name);
      assert.ok(inScope.has(name) || declaredInBlock, `${name} is out of scope at the grade`);
    }
    // Under High the chunk only takes light away, and so does the grade.
    const high = block.slice(block.indexOf('fogColor.r < 0.0'), block.indexOf('} else {'));
    assert.ok(high.includes('gl_FragColor.rgb *= 1.0 - gradeMix;'));
    assert.ok(high.includes('gl_FragColor.a *= 1.0 - gradeMix;'));
    assert.ok(!high.includes('mix('), 'no water is mixed in where the composite adds it');
  });

  it('compiles out of every graded material with the switch off, and back in', () => {
    const ground = new MeshBasicMaterial();
    const gone = new MeshBasicMaterial();
    installDistanceGrade(ground);
    installDistanceGrade(gone);
    gone.dispose();
    const goneVersion = gone.version;
    try {
      const version = ground.version;
      setDistanceGradeOn(false);
      assert.ok(!('ARCH_GRADE' in ground.defines!), 'off compiles it out');
      assert.ok(ground.version > version, 'and recompiles on the next draw');
      assert.equal(gone.version, goneVersion, 'a disposed material is let go');
      // A material graded while the switch is off starts without it.
      const late = new MeshBasicMaterial();
      installDistanceGrade(late);
      assert.ok(!('ARCH_GRADE' in late.defines!));
      setDistanceGradeOn(true);
      assert.equal(ground.defines!.ARCH_GRADE, '');
      assert.equal(late.defines!.ARCH_GRADE, '');
    } finally {
      setDistanceGradeOn(true);
    }
  });
});

describe('the study’s switches for #1683’s readings', () => {
  it('sweep the bounce, the props’ ceiling and the grade, and say what they stand at', async () => {
    const { EnvironmentLayer } = await import('../src/game/environmentLayer.ts');
    const { primeLandmarkTemplate, resetLandmarkModels } =
      await import('../src/game/landmarkModels.ts');
    const { PUBLIC_LANDMARKS, paintGround, SORROWGATE_GROUND } = await import('@echoes/shared');
    const template = buildLandmarkTemplate(await parseArch(), SPEC, 'sorrowgate');
    primeLandmarkTemplate(template, 'sorrowgate');
    try {
      const cells = paintGround(SORROWGATE_GROUND);
      const layer = new EnvironmentLayer('sorrowgate');
      layer.setLandmarks([PUBLIC_LANDMARKS['sorrowgate']![0]!]);
      layer.rebuild(
        {
          cols: cells.cols,
          rows: cells.rows,
          cellM: cells.cellM,
          biomes: Array.from(cells.biomes),
          floor: Array.from(cells.floor),
          ceiling: Array.from(cells.ceiling),
        },
        () => -999
      );
      const brightest = () =>
        Math.max(
          ...template.states.intact.parts.map(({ material }) =>
            luminance((material as MeshStandardMaterial).color)
          )
        );
      const stands = layer.setStudySwitches({});
      assert.equal(stands.bounce, BOUNCE_GAIN);
      assert.equal(stands.ceiling, LANDMARK_LUMINANCE_CEILING);
      assert.equal(stands.grade, true);
      const bounced = template.states.intact.parts
        .map(({ material }) => material)
        .filter((material) => material.name !== 'civic_lamp');
      assert.ok(bounced.length > 0);
      layer.setStudySwitches({ bounce: 0, ceiling: 0.06, grade: false });
      assert.equal(template.uniforms!.uBounce.value.getHex(), 0, 'no bounce');
      for (const material of bounced) {
        assert.ok(!('ARCH_BOUNCE' in material.defines!), `${material.name}: compiled out`);
      }
      assert.ok(Math.abs(brightest() - 0.06) < 1e-6, 'the props’ ceiling');
      setDistanceGrade(2600, 1);
      assert.equal(gradeUniforms.uGradeAmount.value, 0, 'no grade');
      layer.setStudySwitches({
        bounce: BOUNCE_GAIN,
        ceiling: LANDMARK_LUMINANCE_CEILING,
        grade: true,
      });
      const ambient = new Color(MODEL_LIGHTING.AMBIENT_COLOR).multiplyScalar(
        MODEL_LIGHTING.AMBIENT * BOUNCE_GAIN
      );
      assert.ok(template.uniforms!.uBounce.value.equals(ambient), 'the bounce back');
      for (const material of bounced) {
        assert.equal(material.defines!.ARCH_BOUNCE, '', `${material.name}: compiled back in`);
      }
      assert.ok(Math.abs(brightest() - LANDMARK_LUMINANCE_CEILING) < 1e-6, 'the ceiling back');
      setDistanceGrade(2600, 1);
      assert.equal(gradeUniforms.uGradeAmount.value, GRADE_MAX, 'the grade back');
      assert.ok(layer.landmarkShade() !== null, 'the veil’s shade on the arch');
    } finally {
      resetLandmarkModels();
    }
  });
});
