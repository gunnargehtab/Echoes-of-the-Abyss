/**
 * The size a prop draws at (#876). Block 4 of docs/asset-prompts-3d.md makes
 * `Footprint` "the canonical scale hull-intake sizes against", and intake
 * measures a file with three's loose `Box3.setFromObject` over its parts
 * (.claude/skills/hull-intake/scripts/page.html). So the runtime must draw
 * each committed prop at the scale that measure gives it. The vertex extent,
 * which is what the merge leaves to measure, is smaller wherever a part
 * leans, and drew the boulder 1.23× the size intake reviewed.
 *
 * These are the committed files, parsed by three's own loader and built by
 * the real template code; only the GL context is missing, and nothing here
 * needs it.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  AdditiveBlending,
  Box3,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  ShaderLib,
  ShaderMaterial,
  Vector3,
  type Group,
  type Material,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Biome, HazardPhase, type HazardState } from '@echoes/shared';
import { terrainFor } from '../../backend/src/sim/maps/index.ts';
import { FREE_WATER_SLICE } from '../../backend/src/sim/maps/freeWaterSlice.ts';
import { ENVIRONMENT_PROPS, placeProps, type PropPlacement } from '../src/game/environment.ts';
import { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import {
  buildTemplate,
  primeEnvTemplate,
  resetEnvironmentModels,
  templateLighting,
  wearWorldLight,
  type EnvTemplate,
} from '../src/game/environmentModels.ts';
import { LAMP_ORDER } from '../src/game/lampHaloPass.ts';
import { PALETTES, setActivePalette } from '../src/game/palette.ts';
import { keepsGlowOutsideToneMapping, TONED_SURFACE } from '../src/game/modelLighting.ts';
import { readsPropVeil } from '../src/game/veilShading.ts';
import { SEARCHLIGHT_UNIFORMS } from '../src/game/searchlights.ts';
import { CAST_LAYER, CASTER_ATTRIBUTE } from '../src/game/searchlightCast.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);

async function parse(slug: string): Promise<Group> {
  const bytes = readFileSync(new URL(`${slug}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(buffer, '')).scene;
}

/** Intake's measure, as page.html takes it: the parts' boxes, larger of X and Z. */
function intakeFootprint(scene: Group): number {
  const size = new Box3().setFromObject(scene).getSize(new Vector3());
  return Math.max(size.x, size.z);
}

/** What a template draws: the bounds of its baked, metre-true vertices. */
function drawn(template: EnvTemplate): Box3 {
  const box = new Box3();
  for (const { geometry } of template.parts) {
    geometry.computeBoundingBox();
    box.union(geometry.boundingBox!);
  }
  return box;
}

const close = (actual: number, expected: number, what: string) =>
  assert.ok(
    Math.abs(actual - expected) <= 1e-4 * Math.max(1, expected),
    `${what}: ${actual} against ${expected}`
  );

describe('prop scale', () => {
  for (const spec of ENVIRONMENT_PROPS) {
    it(`${spec.slug} draws at the scale intake reviewed`, async () => {
      const scene = await parse(spec.slug);
      const k = spec.footprintM / intakeFootprint(scene);
      const vertices = new Box3().setFromObject(scene, true).getSize(new Vector3());
      const box = drawn(buildTemplate(scene, spec.footprintM, spec.swayM));
      const size = box.getSize(new Vector3());
      close(size.x, vertices.x * k, `${spec.slug} x`);
      close(size.y, vertices.y * k, `${spec.slug} height`);
      close(size.z, vertices.z * k, `${spec.slug} z`);
      // Props stand: the lowest vertex, not a leaning part's box, is the ground.
      close(box.min.y, 0, `${spec.slug} base`);
    });
  }

  it('stands the boulder 6 m tall, as its Block 4 row does', async () => {
    const spec = ENVIRONMENT_PROPS.find((p) => p.slug === 'env-open-boulder')!;
    const size = drawn(buildTemplate(await parse(spec.slug), spec.footprintM, spec.swayM)).getSize(
      new Vector3()
    );
    // 12 m by the parts' boxes is 9.77 m across the vertices; drawn at 12,
    // it stood 7.4 m tall.
    close(size.y, 6, 'boulder height');
    close(Math.max(size.x, size.z), 9.7736, 'boulder vertex extent');
  });
});

describe('props and the lamps they stand before (#2321)', () => {
  it('stands every prop of the registry opaque, and before an own lamp draws', async () => {
    // docs/art-direction.md, "Lamp halo — SPEC", Composite: a rock drawn after the lamp it
    // hides would keep the lamp's mark and stand dark in the glow. The one prop outside the
    // registry, Sorrowgate's arch, is held in landmarkLight.test.ts.
    const terrain = terrainFor(FREE_WATER_SLICE).serialize();
    for (const spec of ENVIRONMENT_PROPS)
      primeEnvTemplate(
        spec.slug,
        buildTemplate(await parse(spec.slug), spec.footprintM, spec.swayM)
      );
    const layer = new EnvironmentLayer();
    try {
      layer.rebuild(
        terrain,
        () => -100,
        ENVIRONMENT_PROPS.map(({ slug }, i) => ({
          slug,
          xM: 500 + i * 250,
          yM: 500,
          yawRad: 0,
          scale: 1,
          cellIndex: 0,
        }))
      );
      assert.equal(layer.stats().props, ENVIRONMENT_PROPS.length, 'every prop stands');
      let parts = 0;
      layer.group.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        parts++;
        const material = object.material as Material;
        assert.equal(material.transparent, false, `${object.name} ${material.name} blends`);
        assert.ok(object.renderOrder < LAMP_ORDER, `${object.name} draws among the lamps`);
      });
      assert.ok(parts >= ENVIRONMENT_PROPS.length, `positive control: ${parts} parts drawn`);
    } finally {
      layer.destroy();
      resetEnvironmentModels();
    }
  });
});

/**
 * A kelp bed's public phase (docs/hazards.md §4, #2366): its kelp lies down
 * while the bed grips nothing, and stands again when it does. The phase is all
 * the wire says of a bed (`HazardState` carries no crop), so this is all its
 * plants can say.
 */
describe('a kelp bed that lies open', () => {
  const bed = { x: 2000, y: 2000, radiusM: 400 };
  const cells = 16;
  const terrain = {
    cols: cells,
    rows: cells,
    cellM: 250,
    biomes: new Array(cells * cells).fill(Biome.KelpForest),
    floor: new Array(cells * cells).fill(700),
    ceiling: new Array(cells * cells).fill(0),
  };
  const hazard = (phase: HazardPhase, at = bed): HazardState => ({
    id: 1,
    kind: 'kelp-entanglement',
    ...at,
    phase,
    progress: 0,
    remainingS: 0,
  });

  /** Every kelp cluster's height as the layer draws it, a share of its own scale: the bed's, then the rest. */
  const heights = (layer: EnvironmentLayer) => {
    const placed = placeProps(terrain, ENVIRONMENT_PROPS, 'standard', [], [], { beds: [bed] });
    const list = placed.filter((p) => p.slug === 'env-kelp-cluster');
    const mesh = layer.group.children.find(
      (child): child is InstancedMesh => child instanceof InstancedMesh
    )!;
    const matrix = new Matrix4();
    const share = (i: number) => {
      mesh.getMatrixAt(i, matrix);
      return new Vector3().setFromMatrixColumn(matrix, 1).length() / list[i]!.scale;
    };
    const all = list.map((p, i) => ({ bed: p.bed, share: share(i) }));
    return {
      own: all.filter((h) => h.bed === 0).map((h) => h.share),
      rest: all.filter((h) => h.bed === undefined).map((h) => h.share),
    };
  };

  async function stood(run: (layer: EnvironmentLayer) => void): Promise<void> {
    const spec = ENVIRONMENT_PROPS.find((p) => p.slug === 'env-kelp-cluster')!;
    primeEnvTemplate(spec.slug, buildTemplate(await parse(spec.slug), spec.footprintM, spec.swayM));
    const layer = new EnvironmentLayer();
    try {
      layer.setBeds([bed]);
      layer.rebuild(terrain, () => 0);
      run(layer);
    } finally {
      layer.destroy();
      resetEnvironmentModels();
    }
  }
  const near = (list: number[], want: number) =>
    list.length > 0 && list.every((share) => Math.abs(share - want) < 1e-4);
  const run = (layer: EnvironmentLayer, fromMs: number, seconds: number) => {
    for (let ms = fromMs; ms <= fromMs + seconds * 1000; ms += 100) layer.tick(ms);
    return fromMs + seconds * 1000;
  };

  it('lies down when the phase turns, alone, and stands when it turns back', async () => {
    await stood((layer) => {
      let ms = run(layer, 0, 1);
      assert.ok(near(heights(layer).own, 1), 'a gripping bed does not stand whole');
      assert.equal(layer.setBedPhases([hazard(HazardPhase.Dormant)]), true);
      assert.equal(layer.bedOpen(0), true);
      ms = run(layer, ms, 3);
      const open = heights(layer);
      assert.ok(open.own.length >= 12 && open.own.every((share) => share < 0.2), 'still standing');
      assert.ok(near(open.rest, 1), 'kelp outside the bed lay down with it');
      assert.equal(layer.setBedPhases([hazard(HazardPhase.Active)]), true);
      run(layer, ms, 6);
      assert.ok(near(heights(layer).own, 1), 'the bed never stood again');
    });
  });

  it('answers its own bed’s phase, and says nothing changed when nothing did', async () => {
    await stood((layer) => {
      assert.equal(layer.setBedPhases([hazard(HazardPhase.Active)]), false);
      const other = hazard(HazardPhase.Dormant, { x: 900, y: 900, radiusM: 400 });
      assert.equal(layer.setBedPhases([other]), false, 'another bed laid this one down');
      run(layer, 0, 2);
      assert.ok(near(heights(layer).own, 1));
    });
  });

  it('cuts to it under reduced motion, and keeps it through a rebuild', async () => {
    await stood((layer) => {
      layer.setReducedMotion(true);
      layer.setBedPhases([hazard(HazardPhase.Dormant)]);
      layer.tick(0);
      assert.ok(
        heights(layer).own.every((share) => share < 0.2),
        'it eased under reduced motion'
      );
      layer.rebuild(terrain, () => 0);
      assert.ok(
        heights(layer).own.every((share) => share < 0.2),
        'a rebuild stood it up'
      );
    });
  });
});

/**
 * A reef's growths grow on a wall's slope (docs/art-direction.md, "Environmental
 * Shapes"; #2368). The same model stands plumb wherever the scatter puts it.
 */
describe('a growth on a slope', () => {
  it('leans with the wall it grows on in a reef, and stands plumb anywhere else', async () => {
    const spec = ENVIRONMENT_PROPS.find((p) => p.slug === 'env-coral-growth')!;
    primeEnvTemplate(spec.slug, buildTemplate(await parse(spec.slug), spec.footprintM, 0));
    const layer = new EnvironmentLayer();
    const at = { slug: spec.slug, xM: 500, yM: 500, yawRad: 1, scale: 2, cellIndex: 0 };
    try {
      // A 3-4-5 slope that rises south, so the way up from it is 0.8 up and 0.6 north.
      const groundY = (_: number, yM: number) => 0.75 * yM;
      layer.rebuild(terrainFor(FREE_WATER_SLICE).serialize(), groundY, [
        { ...at, reef: 0 },
        { ...at, reef: 1.2 },
        at,
      ]);
      const mesh = layer.group.children.find((m): m is InstancedMesh => m instanceof InstancedMesh);
      const up = [0, 1, 2].map((i) => {
        const matrix = new Matrix4();
        mesh!.getMatrixAt(i, matrix);
        return new Vector3().setFromMatrixColumn(matrix, 1).normalize();
      });
      const wall = new Vector3(0, 0.8, -0.6);
      assert.ok(up[0]!.distanceTo(wall) < 1e-4 && up[1]!.distanceTo(wall) < 1e-4, 'leans');
      assert.ok(up[2]!.distanceTo(new Vector3(0, 1, 0)) < 1e-6, 'stands plumb');
    } finally {
      layer.destroy();
      resetEnvironmentModels();
    }
  });

  it('never leans a chimney, whose smoke has to leave its mouth (#2455)', async () => {
    const spec = ENVIRONMENT_PROPS.find((p) => p.slug === 'env-vent-chimney')!;
    primeEnvTemplate(spec.slug, buildTemplate(await parse(spec.slug), spec.footprintM, 0));
    const layer = new EnvironmentLayer();
    const at = { slug: spec.slug, xM: 500, yM: 500, yawRad: 1, scale: 2, cellIndex: 0 };
    try {
      const groundY = (_: number, yM: number) => 0.75 * yM;
      layer.rebuild(terrainFor(FREE_WATER_SLICE).serialize(), groundY, [{ ...at, reef: 1.2 }]);
      const mesh = layer.group.children.find((m): m is InstancedMesh => m instanceof InstancedMesh);
      const matrix = new Matrix4();
      mesh!.getMatrixAt(0, matrix);
      const up = new Vector3().setFromMatrixColumn(matrix, 1).normalize();
      assert.ok(up.distanceTo(new Vector3(0, 1, 0)) < 1e-6, `leans to ${up.toArray().join(', ')}`);
    } finally {
      layer.destroy();
      resetEnvironmentModels();
    }
  });
});

describe('standing props in an own hull’s beam (#1926)', () => {
  it('only submits the stands in the lamp view, with the same id and bend as the lit surface', async () => {
    const terrain = terrainFor(FREE_WATER_SLICE).serialize();
    const spec = ENVIRONMENT_PROPS.find((p) => p.slug === 'env-kelp-stand')!;
    const high = buildTemplate(
      await parse(spec.slug),
      spec.footprintM,
      spec.swayM,
      'standard',
      'stand'
    );
    primeEnvTemplate(spec.slug, high, 'standard', 'stand');
    const layer = new EnvironmentLayer();
    const placements = [900, 0, 0].map((yM, i) => ({
      slug: spec.slug,
      xM: 50 + 50 * i,
      yM,
      scale: 1,
      yawRad: 0,
      cellIndex: i,
    }));
    try {
      layer.setWorldPass(true);
      layer.rebuild(terrain, () => 0, placements);
      const beam = {
        hull: 1,
        lamp: 'bow' as const,
        x: 0,
        y: high.heightM / 2,
        z: 0,
        dx: 1,
        dy: 0,
        dz: 0,
        r: 1,
        g: 1,
        b: 1,
        caster: 0,
        fittingM: 0,
      };
      layer.casters.aim(beam);
      const readers = layer.group.children.filter((m) => m instanceof InstancedMesh);
      const casters = layer.casters.group.children;
      assert.equal(casters.length, high.parts.length);
      casters.forEach((mesh, i) => {
        assert.ok(mesh instanceof InstancedMesh && mesh.layers.isEnabled(CAST_LAYER));
        assert.equal(mesh.count, 2);
        const ids = readers[i]!.geometry.getAttribute(CASTER_ATTRIBUTE);
        assert.notEqual(ids.getX(1), ids.getX(2));
        for (const j of [0, 1]) {
          assert.ok(ids.getX(j + 1) < 0);
          assert.equal(mesh.instanceColor!.getX(j), ids.getX(j + 1));
        }
        assert.ok(mesh.material instanceof ShaderMaterial && !mesh.material.allowOverride);
        const shader = {
          uniforms: {} as Record<string, unknown>,
          vertexShader: mesh.material.vertexShader,
        };
        mesh.material.onBeforeCompile(shader as never, undefined as never);
        assert.equal(shader.uniforms.uSwayTime, high.sway!.uSwayTime);
        assert.match(shader.vertexShader, /transformed\.x \+=[\s\S]*vec4 at = vec4\( transformed/);
      });
      layer.casters.aim({ ...beam, dx: -1 });
      assert.ok(casters.every((m) => !m.visible));
      layer.reset();
      assert.equal(layer.casters.group.children.length, 0);
      assert.equal(high.parts[0]!.geometry.hasAttribute(CASTER_ATTRIBUTE), false);
    } finally {
      layer.destroy();
      resetEnvironmentModels();
    }
  });

  it('casts in the materials it had when the props are laid again, until Low or the layer’s end', async () => {
    // Made anew, their program links inside the cast pass, in the frame of a ground delta (#2440).
    const terrain = terrainFor(FREE_WATER_SLICE).serialize();
    const kelp = ENVIRONMENT_PROPS.find((p) => p.slug === 'env-kelp-stand')!;
    const still = ENVIRONMENT_PROPS.filter(({ swayM, life }) => swayM === 0 && !life).slice(0, 2);
    const placements: PropPlacement[] = [];
    for (const [i, spec] of [kelp, ...still].entries()) {
      const lit = templateLighting(spec, true);
      const template = buildTemplate(
        await parse(spec.slug),
        spec.footprintM,
        spec.swayM,
        'standard',
        lit
      );
      primeEnvTemplate(spec.slug, template, 'standard', lit);
      placements.push({ slug: spec.slug, xM: 500, yM: 500, yawRad: 0, scale: 1, cellIndex: i });
    }
    const layer = new EnvironmentLayer();
    const gone = new Set<unknown>();
    /** What stops a beam once the props are laid again. */
    const laid = () => {
      layer.rebuild(terrain, () => 0, placements);
      const worn = new Set(
        layer.casters.group.children.map((mesh) => (mesh as InstancedMesh).material as Material)
      );
      for (const material of worn) material.addEventListener('dispose', () => gone.add(material));
      return worn;
    };
    try {
      layer.setWorldPass(true);
      const first = laid();
      assert.equal(first.size, 2, 'one for the kelp that sways, one for the two that stand still');
      const again = laid();
      assert.ok(again.size === 2 && [...again].every((material) => first.has(material)));
      assert.equal(gone.size, 0);
      layer.setWorldPass(false);
      assert.equal(gone.size, 2, 'Low holds none');
      assert.equal(laid().size, 0);
      layer.setWorldPass(true);
      const back = laid();
      assert.ok(back.size === 2 && [...back].every((material) => !first.has(material)));
      layer.destroy();
      assert.equal(gone.size, 4, 'and they go with the layer');
    } finally {
      resetEnvironmentModels();
    }
  });

  it('switches standing batches back to their original materials on both placement paths', async () => {
    const terrain = terrainFor(FREE_WATER_SLICE).serialize();
    const spec = ENVIRONMENT_PROPS.find((p) => p.slug === 'env-kelp-stand')!;
    const scene = await parse(spec.slug);
    for (const look of ['standard', 'free-water'] as const) {
      const low = buildTemplate(scene, spec.footprintM, spec.swayM, look);
      const high = buildTemplate(scene, spec.footprintM, spec.swayM, look, 'stand');
      primeEnvTemplate(spec.slug, low, look);
      primeEnvTemplate(spec.slug, high, look, 'stand');
      const layer = new EnvironmentLayer(look);
      const placement = { slug: spec.slug, xM: 500, yM: 500, yawRad: 0, scale: 1, cellIndex: 0 };
      try {
        for (const on of [false, true, false]) {
          layer.setWorldPass(on);
          layer.rebuild(terrain, () => -100, look === 'standard' ? [placement] : undefined);
          const materials = layer.group.children
            .filter((obj) => obj instanceof InstancedMesh)
            .map((mesh) => mesh.material);
          assert.equal(layer.casters.group.children.length > 0, on);
          for (const part of (on ? high : low).parts) assert.ok(materials.includes(part.material));
          for (const part of (on ? low : high).parts) assert.ok(!materials.includes(part.material));
        }
      } finally {
        layer.destroy();
        resetEnvironmentModels();
      }
    }
  });

  it('casts the solid chimney lip, but not a blended part or a decorative swimmer', async () => {
    const terrain = terrainFor(FREE_WATER_SLICE).serialize();
    const layer = new EnvironmentLayer();
    try {
      layer.setWorldPass(true);
      for (const slug of ['env-vent-chimney', 'env-shoal-fry']) {
        const spec = ENVIRONMENT_PROPS.find((p) => p.slug === slug)!;
        const lighting = spec.life ? true : 'stand';
        const high = buildTemplate(
          await parse(slug),
          spec.footprintM,
          spec.swayM,
          'standard',
          lighting
        );
        const lip = high.parts.find(
          ({ material }) =>
            material instanceof MeshStandardMaterial && material.emissive.getHex() !== 0
        );
        if (!spec.life) {
          assert.ok(lip, 'the real chimney has an emissive mouth');
          for (const options of [{ transparent: true }, { blending: AdditiveBlending }] as const) {
            high.parts.push({
              geometry: lip.geometry.clone(),
              material: new MeshStandardMaterial(options),
            });
          }
        }
        primeEnvTemplate(slug, high, 'standard', lighting);
        layer.rebuild(terrain, () => 0, [
          { slug, xM: 50, yM: 0, scale: 1, yawRad: 0, cellIndex: 0 },
        ]);
        const visible = layer.group.children.filter((m) => m instanceof InstancedMesh);
        assert.ok(high.parts.every(({ material }) => visible.some((m) => m.material === material)));
        const casters = layer.casters.group.children.filter((m) => m instanceof InstancedMesh);
        if (spec.life) assert.equal(casters.length, 0);
        else {
          assert.ok(casters.some((m) => m.geometry === lip!.geometry));
          assert.ok(
            high.parts
              .slice(-2)
              .every(({ geometry }) => casters.every((m) => m.geometry !== geometry))
          );
        }
      }
    } finally {
      layer.destroy();
      resetEnvironmentModels();
    }
  });

  for (const slug of ['env-kelp-stand', 'env-vent-chimney']) {
    it(`${slug}: only High’s non-emissive surface receives the beam`, async () => {
      const spec = ENVIRONMENT_PROPS.find((p) => p.slug === slug)!;
      const scene = await parse(slug);
      const low = buildTemplate(scene, spec.footprintM, spec.swayM, 'free-water');
      const high = buildTemplate(scene, spec.footprintM, spec.swayM, 'free-water', 'stand');
      assert.equal(high.trianglesPerInstance, low.trianglesPerInstance);
      let receivers = 0;
      for (const [i, part] of high.parts.entries()) {
        const mat = part.material;
        const plain = low.parts[i]!.material;
        assert.ok(mat instanceof MeshStandardMaterial && plain instanceof MeshStandardMaterial);
        assert.ok(mat.color.equals(plain.color) && mat.emissive.equals(plain.emissive));
        assert.equal(mat.emissiveIntensity, plain.emissiveIntensity);
        for (const m of [mat, plain]) {
          const shader = {
            uniforms: {} as Record<string, unknown>,
            vertexShader: ShaderLib.standard.vertexShader,
            fragmentShader: ShaderLib.standard.fragmentShader,
          };
          m.onBeforeCompile(shader as never, undefined as never);
          if (m === mat && mat.emissive.getHex() === 0) {
            receivers++;
            assert.equal(shader.uniforms.uSearchCount, SEARCHLIGHT_UNIFORMS.uSearchCount);
            assert.match(
              shader.fragmentShader,
              /echoesSearchlight\( vPropBeamWorld, propFacing, vPropSelf, echoesSearchFirst\( gl_FragCoord\.xy \) \)/
            );
            assert.doesNotMatch(shader.fragmentShader, /uHullPools|uSpillAt/);
            if (spec.swayM > 0) {
              assert.match(shader.vertexShader, /transformed\.x \+=[\s\S]*propAt = instanceMatrix/);
            }
          } else {
            assert.equal(shader.uniforms.uSearchCount, undefined);
            assert.doesNotMatch(shader.vertexShader, /vPropBeamWorld/);
          }
          assert.ok(readsPropVeil(m));
        }
      }
      assert.ok(receivers > 0);
    });
  }
});

describe('glowing props keep their hue: art-direction, gates 3 and 4', () => {
  for (const spec of ENVIRONMENT_PROPS) {
    it(`${spec.slug}: every emissive part adds its glow after tone mapping`, async () => {
      const template = buildTemplate(await parse(spec.slug), spec.footprintM, spec.swayM);
      let glowing = 0;
      for (const { material } of template.parts) {
        if (!(material instanceof MeshStandardMaterial) || material.emissive.getHex() === 0)
          continue;
        assert.ok(keepsGlowOutsideToneMapping(material));
        glowing++;
      }
      if (spec.worldLight !== 'none') assert.ok(glowing > 0, 'a licensed light must reach a part');
    });
  }
});

/**
 * docs/style-neon-noir.md "Rule 5 in the colour-vision palettes" (#1854): a
 * family's token is a palette's own. The files keep the standard palette's,
 * which is what intake checks, and the client lays the active palette's over
 * a licensed emissive as it stands and when the palette changes.
 */
describe('a licensed prop wears its palette’s world light (#1854)', () => {
  const LICENSED = ENVIRONMENT_PROPS.filter((spec) => spec.worldLight !== 'none');
  const lights = (template: EnvTemplate) =>
    template.parts
      .map((part) => part.material)
      .filter(
        (material): material is MeshStandardMaterial =>
          material instanceof MeshStandardMaterial && material.emissive.getHex() !== 0
      );

  for (const spec of LICENSED) {
    it(`${spec.slug}: the file holds the standard token, and wears another at the file’s strength`, async () => {
      const family = spec.worldLight as Exclude<typeof spec.worldLight, 'none'>;
      const template = buildTemplate(await parse(spec.slug), spec.footprintM, spec.swayM);
      const lit = lights(template);
      assert.ok(lit.length > 0);
      const strengths = lit.map((material) => material.emissiveIntensity);
      for (const material of lit) {
        assert.equal(material.emissive.getHex(), PALETTES.standard.worldLight[family]);
      }
      wearWorldLight(template.parts, PALETTES.deuteranopia.worldLight[family]);
      for (const material of lit) {
        assert.equal(material.emissive.getHex(), PALETTES.deuteranopia.worldLight[family]);
      }
      // Only the colour: the strength is the export's, and the doc's level with it.
      assert.deepEqual(
        lit.map((material) => material.emissiveIntensity),
        strengths
      );
    });
  }

  it('leaves a prop with no licence alone: no emissive appears on it', async () => {
    const spec = ENVIRONMENT_PROPS.find((prop) => prop.slug === 'env-open-boulder')!;
    const template = buildTemplate(await parse(spec.slug), spec.footprintM, spec.swayM);
    wearWorldLight(template.parts, 0xff00ff);
    assert.equal(lights(template).length, 0);
  });

  it('a layer lays the active palette’s token on what it stands, and again when the palette changes', async () => {
    const terrain = terrainFor(FREE_WATER_SLICE).serialize();
    const placements: PropPlacement[] = [];
    const templates = new Map<string, EnvTemplate>();
    for (const [i, spec] of LICENSED.entries()) {
      const template = buildTemplate(await parse(spec.slug), spec.footprintM, spec.swayM);
      templates.set(spec.slug, template);
      primeEnvTemplate(spec.slug, template);
      placements.push({
        slug: spec.slug,
        xM: 500 + i * 250,
        yM: 500,
        yawRad: 0,
        scale: 1,
        cellIndex: 0,
      });
    }
    const worn = (name: 'standard' | 'deuteranopia' | 'protanopia') => {
      for (const spec of LICENSED) {
        const family = spec.worldLight as Exclude<typeof spec.worldLight, 'none'>;
        for (const material of lights(templates.get(spec.slug)!)) {
          assert.equal(
            material.emissive.getHex(),
            PALETTES[name].worldLight[family],
            `${spec.slug} under ${name}`
          );
        }
      }
    };
    const layer = new EnvironmentLayer();
    try {
      layer.rebuild(terrain, () => -100, placements);
      assert.equal(layer.stats().props, LICENSED.length, 'every licensed prop stands');
      worn('standard');
      // Mid-match: the next tick lays it, with no rebuild.
      setActivePalette('deuteranopia');
      layer.tick(0);
      worn('deuteranopia');
      setActivePalette('standard');
      layer.tick(16);
      worn('standard');
      // And a layer that stands its props under a palette starts in it.
      setActivePalette('protanopia');
      const late = new EnvironmentLayer();
      late.rebuild(terrain, () => -100, placements);
      worn('protanopia');
      late.destroy();
    } finally {
      setActivePalette('standard');
      layer.destroy();
      resetEnvironmentModels();
    }
  });
});

describe('props take the veil on their surface light alone (#1536)', () => {
  for (const spec of ENVIRONMENT_PROPS) {
    it(`${spec.slug}: drains the toned surface in display terms, never the glow`, async () => {
      const template = buildTemplate(await parse(spec.slug), spec.footprintM, spec.swayM);
      for (const { material } of template.parts) {
        assert.ok(readsPropVeil(material), 'every part takes the veil');
        if (!(material instanceof MeshStandardMaterial)) continue;
        const shader = {
          uniforms: {} as Record<string, unknown>,
          vertexShader: ShaderLib.standard.vertexShader,
          fragmentShader: ShaderLib.standard.fragmentShader,
        };
        material.onBeforeCompile(shader as never, undefined as never);
        // The instance colour is the shade now, not a tint on the diffuse.
        assert.ok(!shader.vertexShader.includes('#include <color_vertex>'));
        assert.ok(!shader.vertexShader.includes('vColor.xyz *= instanceColor.xyz;'));
        assert.ok(shader.vertexShader.includes('vVeilShade = instanceColor.rgb;'));
        const frag = shader.fragmentShader;
        if (material.emissive.getHex() !== 0) {
          // Inside the glow's chunk: the toned surface drained, the glow added after.
          assert.ok(
            frag.includes(
              `echoesDisplayVeil( ${TONED_SURFACE}, vVeilShade ) + totalEmissiveRadiance;`
            )
          );
        } else {
          const veil = frag.indexOf(
            'gl_FragColor.rgb = echoesDisplayVeil( gl_FragColor.rgb, vVeilShade );'
          );
          assert.ok(veil > frag.indexOf('#include <tonemapping_fragment>'), 'after the curve');
          assert.ok(veil < frag.indexOf('#include <colorspace_fragment>'), 'before the encode');
        }
      }
    });
  }
});
