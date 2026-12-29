/**
 * A model's cladding in the world pass at the High graphics quality
 * (docs/art-direction.md, "What is built at High"; #1814). What that section
 * promises: at High the world pass draws an own model's cladding and the
 * canvas its lamps, each once; the cladding takes the Lid's glow and the
 * pools beside the rig's light, and its ink is what the recolour wrote
 * (gate 4); a lamp is what it was (gate 3); Low's template names nothing for
 * that pass; and a contact's model stays whole on the canvas. What the light
 * looks like is the frames in docs/screenshots/issue-1814.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BoxGeometry,
  DataUtils,
  Group,
  type InstancedMesh,
  Material,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  ShaderLib,
  Texture,
  Color,
  Vector3,
  type Object3D,
} from 'three';
import {
  DEPTH,
  Faction,
  GROUND_LIFT,
  HIGH_GRAPHICS,
  MODEL_LIGHTING,
  StructureKind,
  UnitKind,
  YARD_LIFT,
} from '@echoes/shared';
import type { TerrainPayload } from '../src/net/GameClient.ts';
import { WORLD_LAYER } from '../src/game/highFrame.ts';
import {
  HULL_LIGHT_ANCHORS,
  hullPools,
  hullSources,
  installHullLight,
  patchHullLight,
  setHullPools,
  setHullSources,
  takesHullLight,
} from '../src/game/hullLight.ts';
import { LANTERN_SPILL_UNIFORMS } from '../src/game/lanternSpill.ts';
import { linearLuminance } from '../src/game/claddingInk.ts';
import { ACTIVE_PALETTE, LID_GLOW } from '../src/game/palette.ts';
import { installPropBeam } from '../src/game/propBeam.ts';
import { RosterBatches } from '../src/game/rosterBatches.ts';
import { LEFT_ATTRIBUTE } from '../src/game/hullWreck.ts';
import {
  buildTemplate,
  CLADDING_CEILING,
  instantiate,
  type Template,
} from '../src/game/rosterModels.ts';
import { CAST_LAYER, CASTER_ATTRIBUTE } from '../src/game/searchlightCast.ts';
import { groundHeightTexture, NO_CASTER } from '../src/game/searchlights.ts';
import { waterColorAt } from '../src/game/water.ts';
import { poolTexture, sourceCells, worldLightsOf } from '../src/game/worldLights.ts';
import { HeadlessWebGLRenderer } from './support/headless.ts';

/** A hull of two clad materials, a lamp, and a blended haze. */
function hull(): Group {
  const root = new Group();
  const part = (name: string, material: MeshStandardMaterial) => {
    material.name = name;
    root.add(new Mesh(new BoxGeometry(20, 4, 6), material));
  };
  part('chitin_hull', new MeshStandardMaterial({ color: 0x0b241e }));
  part('grown_steel', new MeshStandardMaterial({ color: 0x6a7a74, metalness: 0.4 }));
  part('bio_light', new MeshStandardMaterial({ color: 0x0b241e, emissive: 0x7dff6a }));
  part('spore_haze', new MeshStandardMaterial({ color: 0x1fa67a, transparent: true }));
  return root;
}

const KEY = { unit: UnitKind.Corvette, faction: Faction.Pelagia };
const template = (high: boolean): Template =>
  buildTemplate(hull(), KEY, 'standard', ACTIVE_PALETTE, high);

const materialsOf = (root: Object3D): MeshStandardMaterial[] => {
  const out: MeshStandardMaterial[] = [];
  root.traverse((o) => {
    if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) out.push(o.material);
  });
  return out;
};

const named = (built: Template, name: string): MeshStandardMaterial => {
  const material = materialsOf(built.root).find((m) => m.name === name);
  assert.ok(material, name);
  return material;
};

/** What one pass of a frame draws of `batches`, through a camera on `layers`. */
function drawn(batches: RosterBatches, ...layers: number[]): Mesh[] {
  const renderer = new HeadlessWebGLRenderer();
  const scene = new Scene();
  scene.add(batches.group);
  const camera = new PerspectiveCamera();
  camera.layers.disableAll();
  for (const layer of layers) camera.layers.enable(layer);
  renderer.render(scene, camera);
  scene.remove(batches.group);
  return renderer.frameDraws[0] as Mesh[];
}

describe('a model’s cladding in the world pass (#1814)', () => {
  it('names the opaque cladding for the world pass at High, and nothing at Low', () => {
    const low = template(false);
    const high = template(true);
    assert.equal(low.world.size, 0, 'Low’s template is the canvas’s whole');
    assert.deepEqual(
      [...high.world].map((m) => m.name).sort(),
      ['chitin_hull', 'grown_steel'],
      'a lamp and a blended haze stay on the canvas'
    );
    for (const name of ['chitin_hull', 'grown_steel', 'bio_light', 'spore_haze']) {
      const lit = named(high, name);
      const was = named(low, name);
      assert.equal(takesHullLight(lit), high.world.has(lit), name);
      assert.equal(takesHullLight(was), false, `${name} at Low`);
      // Gate 4: the ink and its register are the recolour's. Gate 3: so is
      // every lamp's light.
      assert.deepEqual(lit.color, was.color, `${name} changed its ink`);
      assert.deepEqual(lit.emissive, was.emissive);
      assert.equal(lit.emissiveIntensity, was.emissiveIntensity);
    }
    // Cladding carries no hook at Low; a lamp carries the same ones either way.
    assert.equal(named(low, 'grown_steel').onBeforeCompile, Material.prototype.onBeforeCompile);
    assert.equal(
      named(high, 'bio_light').customProgramCacheKey(),
      named(low, 'bio_light').customProgramCacheKey()
    );
  });

  it('draws the cladding in the world pass and the lamps on the canvas, each once', () => {
    const batches = new RosterBatches();
    batches.attach(instantiate(template(true)));
    const world = drawn(batches, WORLD_LAYER);
    const tactical = drawn(batches, 0);
    const names = (meshes: Mesh[]) => meshes.map((m) => (m.material as Material).name).sort();
    assert.deepEqual(names(world), ['chitin_hull', 'grown_steel']);
    assert.deepEqual(names(tactical), ['bio_light', 'spore_haze']);
    for (const mesh of world) assert.ok(!tactical.includes(mesh), 'drawn once');
    // A view that leaves High keeps a model's template until Low's is built,
    // and a frame with no world pass draws it whole on the canvas meanwhile.
    batches.setWorldPass(false);
    assert.equal(drawn(batches, 0).length, 4);
    assert.equal(drawn(batches, WORLD_LAYER).length, 0);
    batches.setWorldPass(true);
    assert.deepEqual(names(drawn(batches, WORLD_LAYER)), names(world));
    batches.dispose();

    // Low's template, and so a contact's at High: the canvas draws it whole.
    // That a track asks for this template is `highVariant`'s `own`
    // (test/navySurface.test.ts); no model decodes on the smoke runner, so
    // the view's own call is not exercised there.
    const low = new RosterBatches();
    low.attach(instantiate(template(false)));
    assert.equal(drawn(low, WORLD_LAYER).length, 0);
    assert.equal(drawn(low, 0).length, 4);
    low.dispose();
  });

  it('names each model among the casters, and tells its cladding; Low’s is told nothing (#1928)', () => {
    // A searchlight's shadow map holds the nearest caster's id, and a model's
    // own shadow never falls on itself, so the cladding carries its
    // instance's id. The batches name each instance they draw.
    const built = template(true);
    const batches = new RosterBatches();
    const models = [0, 1, 2].map(() => {
      const model = instantiate(built);
      assert.equal(model.caster, NO_CASTER, 'no id until a batch draws it');
      batches.attach(model);
      return model;
    });
    assert.deepEqual(
      models.map((model) => model.caster),
      [1, 2, 3],
      'each attached instance holds an id of its own'
    );
    // The living's parts: under High the kind's wreck batch stands by beside them, empty
    // and undrawn until one of these is lost (#2259, hullWreck.test.mjs).
    const parts = (batches.group.children as InstancedMesh[]).filter(
      (part) => !part.geometry.hasAttribute(LEFT_ATTRIBUTE)
    );
    const ids = (part: InstancedMesh) => {
      const held = part.geometry.getAttribute(CASTER_ATTRIBUTE);
      return Array.from({ length: part.count }, (_, i) => held.getX(i));
    };
    const clad = parts.filter((part) => takesHullLight(part.material as MeshStandardMaterial));
    assert.equal(clad.length, 2);
    for (const part of clad) {
      assert.deepEqual(ids(part), [1, 2, 3]);
      // What the world pass draws of a model is what a lamp draws of it.
      assert.ok(part.layers.isEnabled(WORLD_LAYER) && part.layers.isEnabled(CAST_LAYER));
    }
    for (const part of parts.filter((p) => !clad.includes(p))) {
      assert.equal(part.geometry.hasAttribute(CASTER_ATTRIBUTE), false, 'a lamp reads none');
      assert.equal(part.layers.isEnabled(CAST_LAYER), false, 'and casts nothing');
    }
    // The drawn range stays dense, the id moves with its model, and a model
    // that leaves gives its id up for the next.
    batches.detach(models[0]!);
    assert.equal(models[0]!.caster, NO_CASTER);
    for (const part of clad) assert.deepEqual(ids(part), [3, 2]);
    const next = instantiate(built);
    batches.attach(next);
    assert.ok(![NO_CASTER, 2, 3].includes(next.caster), `the next is named ${next.caster}`);
    // A frame with no world pass draws the cladding on the canvas, and no
    // lamp looks at it there.
    batches.setWorldPass(false);
    for (const part of clad) assert.equal(part.layers.isEnabled(CAST_LAYER), false);
    batches.setWorldPass(true);
    // The template's own buffers are shared and never written.
    built.root.traverse((o) => {
      if (o instanceof Mesh) assert.equal(o.geometry.hasAttribute(CASTER_ATTRIBUTE), false);
    });
    batches.dispose();
    assert.equal(next.caster, NO_CASTER, 'a batch that goes takes its names with it');

    // Low's template has no cladding of the world's, so it is told no id,
    // casts nothing, and draws from the template's own geometry, as it
    // always has.
    const low = new RosterBatches();
    const plain = template(false);
    low.attach(instantiate(plain));
    const geometries: unknown[] = [];
    plain.root.traverse((o) => {
      if (o instanceof Mesh) geometries.push(o.geometry);
    });
    for (const part of low.group.children as InstancedMesh[]) {
      assert.equal(part.geometry.hasAttribute(CASTER_ATTRIBUTE), false);
      assert.equal(part.layers.isEnabled(CAST_LAYER), false);
      if (!part.geometry.hasAttribute('instanceGlow')) {
        assert.ok(geometries.includes(part.geometry), 'Low draws the template’s own geometry');
      }
    }
    low.dispose();
  });

  it('refuses a lamp, and chains onto the hook a material already carries', () => {
    const lamp = new MeshStandardMaterial({ emissive: 0x7dff6a });
    assert.equal(installHullLight(lamp), false);
    assert.equal(lamp.onBeforeCompile, Material.prototype.onBeforeCompile);

    const skin = new MeshStandardMaterial();
    let earlier = 0;
    skin.onBeforeCompile = () => {
      earlier++;
    };
    skin.customProgramCacheKey = () => 'earlier';
    assert.equal(installHullLight(skin), true);
    assert.equal(skin.customProgramCacheKey(), 'earlier:hull-light-8');
    const shader = {
      uniforms: {} as Record<string, { value: unknown }>,
      vertexShader: ShaderLib.physical.vertexShader,
      fragmentShader: ShaderLib.physical.fragmentShader,
    };
    skin.onBeforeCompile(shader as never, null as never);
    assert.equal(earlier, 1, 'the earlier hook did not run');
    // The lanterns' uniforms are the page's one set, as the pools' are.
    assert.equal(shader.uniforms.uSpillAt, LANTERN_SPILL_UNIFORMS.uSpillAt);
    // The pools are a view's and a template is the page's: one pair of
    // uniforms, which the view about to draw writes.
    const pools = new Texture();
    setHullPools(pools, 4000, 3000);
    assert.equal(shader.uniforms.uHullPools!.value, pools);
    assert.equal(hullPools(), pools);
    assert.deepEqual((shader.uniforms.uHullPoolMap!.value as { x: number; y: number }).x, 4000);
    setHullPools(null);
    assert.notEqual(shader.uniforms.uHullPools!.value, pools, 'no ground, no pool');
    // The sources are handed over the same way, their grid with them (#2216).
    const terrain = { cols: 4, rows: 6, cellM: 250 } as TerrainPayload;
    const lights = worldLightsOf([{ family: 'vent', xM: 300, yM: 300 }], () => 0);
    const cells = sourceCells(terrain, lights);
    setHullSources(cells);
    assert.equal(shader.uniforms.uHullSources!.value, cells.texture);
    const grid = shader.uniforms.uHullSourceGrid!.value as Vector3;
    assert.deepEqual(grid.toArray(), [cells.cols, cells.rows, cells.cellM]);
    setHullSources(null);
    assert.notEqual(hullSources(), cells.texture, 'no ground, no source');
    assert.deepEqual(grid.toArray(), [1, 1, 1]);
  });

  it('lets the rig’s key and rim fall with depth, and nothing else (#2216)', () => {
    // docs/art-direction.md, "The rig falls with depth".
    const { KEY_FLOOR, RIM_FLOOR, FALLOFF_M } = HIGH_GRAPHICS.HULL_RIG;
    assert.ok(0 < KEY_FLOOR && KEY_FLOOR < RIM_FLOOR && RIM_FLOOR <= 1, 'the rim keeps more');
    assert.ok(FALLOFF_M > 0);
    const shader = {
      vertexShader: ShaderLib.physical.vertexShader,
      fragmentShader: ShaderLib.physical.fragmentShader,
    };
    patchHullLight(shader);
    const text = shader.fragmentShader;
    // Scaled once, after three has the light in hand and before it shades.
    const at = text.indexOf('directLight.color *= ( UNROLLED_LOOP_INDEX == 0 )');
    assert.equal(text.match(/vHullRig\.x : vHullRig\.y/g)?.length, 1);
    const taken = text.indexOf('getDirectionalLightInfo( directionalLight, directLight );');
    assert.ok(taken >= 0 && at > taken);
    assert.ok(text.indexOf('RE_Direct( directLight', at) > at);
    // As three unrolls it, the key is light 0 and the rim light 1.
    const loop =
      /#pragma unroll_loop_start\s+for \( int i = 0; i < NUM_DIR_LIGHTS;[^{]*\{([\s\S]+?)\}\s+#pragma unroll_loop_end/;
    const body = loop.exec(text)?.[1];
    assert.ok(body?.includes('UNROLLED_LOOP_INDEX == 0'), 'inside three’s own unrolled loop');
    // One share a model, from the seat its template hands over.
    assert.match(shader.vertexShader, /hullSeat = instanceMatrix \* hullSeat;/);
    assert.match(shader.vertexShader, /vHullRig = mix\(/);
    assert.throws(() => patchHullLight({ vertexShader: shader.vertexShader, fragmentShader: '' }));
  });

  it('holds a hull’s darkest finish over a standing prop as far down as its rule says (#2360)', () => {
    // The premise: a hull takes the Lid's glow in this pass and a standing prop does not.
    const program = (install: (material: MeshStandardMaterial) => unknown): string => {
      const material = new MeshStandardMaterial();
      install(material);
      const shader = {
        uniforms: {},
        vertexShader: ShaderLib.physical.vertexShader,
        fragmentShader: ShaderLib.physical.fragmentShader,
      };
      material.onBeforeCompile(shader as never, null as never);
      return shader.fragmentShader;
    };
    assert.match(program(installHullLight), /echoesLitIrradiance/);
    assert.doesNotMatch(program(installPropBeam), /echoesLitIrradiance|vHullRig/);

    // A matte face's light, as three sums it: the rig over pi, and the water it stands in.
    const luma = (hex: number): number => {
      const { r, g, b } = new Color(hex);
      return linearLuminance(r, g, b);
    };
    const { AMBIENT, AMBIENT_COLOR, KEY, KEY_COLOR, RIM, RIM_COLOR } = MODEL_LIGHTING;
    const { HULL_RIG, HULL_LIGHT, LID } = HIGH_GRAPHICS;
    // Where PerspectiveView.ts stands the two.
    const toKey = new Vector3(-1400, 2600, -900).normalize();
    const toRim = new Vector3(0, 900, -3000).normalize();
    const deep = waterColorAt(DEPTH.MAX_M);
    const [low, high] = [linearLuminance(deep.r, deep.g, deep.b), luma(AMBIENT_COLOR)];
    const lit = (face: Vector3, depthM: number, falls: boolean, glow: boolean): number => {
      const over = falls ? Math.exp(-depthM / HULL_RIG.FALLOFF_M) : 1;
      const kept = (floor: number) => floor + (1 - floor) * over;
      const key = luma(KEY_COLOR) * KEY * kept(HULL_RIG.KEY_FLOOR) * Math.max(0, face.dot(toKey));
      const rim = luma(RIM_COLOR) * RIM * kept(HULL_RIG.RIM_FLOOR) * Math.max(0, face.dot(toRim));
      const facing = LID.HORIZON + (1 - LID.HORIZON) * Math.max(0, face.y);
      const fallen = Math.exp(-depthM / LID.FALLOFF_M);
      const lid = glow ? luma(LID_GLOW) * LID.IRRADIANCE * facing * fallen * HULL_LIGHT.LID : 0;
      // The water pales evenly with elevation (modelLighting.ts), so a face takes its
      // cosine-weighted mean: half way up it on a flank, three quarters on a back, and by the
      // sine of how far the face looks up between them.
      const water = low + (high - low) * (0.5 + 0.25 * face.y);
      const rig = luma(AMBIENT_COLOR) * AMBIENT + key + rim;
      return (rig + lid) / Math.PI + water * MODEL_LIGHTING.ENVIRONMENT_INTENSITY;
    };
    // The foot of the register (rosterModels.ts `CLADDING_FLOOR`) against a prop's ceiling
    // (environmentModels.ts `ENV_LUMINANCE_CEILING`).
    const darkest = CLADDING_CEILING * 0.42;
    const against = (face: Vector3, depthM: number, drawn = darkest): number =>
      (drawn * lit(face, depthM, true, true)) / (0.06 * lit(face, depthM, false, false));
    const goesUnder = (face: Vector3, drawn = darkest): number => {
      for (let m = 0; m <= 6000; m += 5) if (against(face, m, drawn) < 1) return m;
      return Infinity;
    };

    const back = new Vector3(0, 1, 0);
    // Every way a face can look, evenly over the sphere, and the first of them to go under.
    const COUNT = 6000;
    let first = back;
    let firstM = goesUnder(back);
    for (let i = 0; i < COUNT; i++) {
      const up = 1 - (2 * (i + 0.5)) / COUNT;
      const turn = i * Math.PI * (3 - Math.sqrt(5));
      const out = Math.sqrt(1 - up * up);
      const face = new Vector3(out * Math.cos(turn), up, out * Math.sin(turn));
      // The ratio only falls with depth, so a face still over here goes under no sooner.
      if (against(face, firstM - 5) < 1) [first, firstM] = [face, goesUnder(face)];
    }
    // docs/art-direction.md, "The rig falls with depth", to the 50 m it rounds to.
    const near = (got: number, said: number) =>
      assert.ok(Math.abs(got - said) <= 25, `${got} m, and the rule says ${said}`);
    near(goesUnder(back), 1950);
    near(goesUnder(toRim), 1800);
    near(firstM, 1300);
    assert.ok(Math.abs(first.y) < 0.1, 'the face that goes first is upright');
    assert.ok(first.dot(toKey) > 0.4, 'and on the key’s side');
    assert.equal(Math.round((1 - against(first, 1800)) * 100), 5);
    assert.equal(goesUnder(new Vector3(0, 0, 1)), Infinity, 'a face neither light reaches');
    // The rock a yard stands on, from the yard's black at 0.068 (claddingInk.test.ts): under the
    // prop where both take one light, and over it by the glow alone on an own yard's level top.
    const rock = 0.068 * YARD_LIFT[Faction.Directorate]! * GROUND_LIFT.ground_black!;
    assert.ok(Math.abs(rock - 0.055) < 5e-4 && rock < 0.06);
    near(goesUnder(back, rock), 700);
    // The same sum gives the section's own figures for a back.
    const lost = (m: number) =>
      Math.round((1 - lit(back, m, true, true) / lit(back, m, false, true)) * 100);
    assert.deepEqual([lost(300), lost(600)], [5, 9]);
  });

  it('takes a hull’s share at its middle and a structure’s at its foot (#2216)', () => {
    // An export whose origin is nowhere near its middle, at two dollies.
    for (const [key, foot] of [
      [KEY, false],
      [{ structure: StructureKind.Bastion, faction: Faction.Pelagia }, true],
    ] as const) {
      const scene = hull();
      scene.children.forEach((child) => (child.position.y += 40));
      const template = buildTemplate(scene, key, 'standard', ACTIVE_PALETTE, true);
      const model = instantiate(template);
      for (const draw of [1, 4]) {
        model.root.position.set(100, -132, 50);
        model.root.scale.setScalar(model.baseScale * draw);
        model.root.updateMatrixWorld(true);
        const at = template.seat.clone().applyMatrix4(model.root.children[0]!.matrixWorld);
        const want = foot ? -132 - model.groundM * draw : -132;
        assert.ok(Math.abs(at.y - want) < 1e-3, `${foot} at ${draw}: ${at.y} for ${want}`);
      }
      template.world.forEach((material) => {
        const shader = {
          uniforms: {} as Record<string, { value: unknown }>,
          vertexShader: ShaderLib.physical.vertexShader,
          fragmentShader: ShaderLib.physical.fragmentShader,
        };
        material.onBeforeCompile(shader as never, null as never);
        assert.equal(shader.uniforms.uHullSeat!.value, template.seat);
      });
    }
  });

  it("finds every anchor it patches in three's own standard program", () => {
    const shader = {
      vertexShader: ShaderLib.physical.vertexShader,
      fragmentShader: ShaderLib.physical.fragmentShader,
    };
    for (const anchor of HULL_LIGHT_ANCHORS.vertex)
      assert.ok(shader.vertexShader.includes(anchor), `vertex: ${anchor}`);
    for (const anchor of HULL_LIGHT_ANCHORS.fragment)
      assert.ok(shader.fragmentShader.includes(anchor), `fragment: ${anchor}`);
    patchHullLight(shader);
    // Added to the rig's indirect light, and to what a face mirrors.
    assert.match(shader.fragmentShader, /irradiance \+= echoesHullLight\(/);
    assert.match(shader.fragmentShader, /radiance \+= echoesHullLight\(/);
    // A lantern the hull passes lights it off the one table every client
    // reads, behind a sphere test a run at a time, and a hull is no bell, so
    // it skips none (#1861). The wash lands wrapped, and with the water's
    // own scatter never multiplied by the ink.
    assert.match(shader.fragmentShader, /echoesSpillNear\( g, vHullWorld \)/);
    assert.match(
      shader.fragmentShader,
      /echoesLanternSpill\( g \* ECHOES_LANTERN_GROUP \+ k, vHullWorld/
    );
    assert.ok(shader.fragmentShader.includes('#define ECHOES_LANTERN_SPILL'));
    assert.match(shader.fragmentShader, /reflectedLight\.indirectDiffuse \+= spillWash \*/);
    // Each of the world's sources lights a face from where it stands, through
    // the surface's own response to a light, spread as wide as its glow
    // (#2216). It asks nothing of whose hull it is, or how loud.
    const sources = shader.fragmentShader.slice(
      shader.fragmentShader.indexOf('ivec2 sourceRun ='),
      shader.fragmentShader.indexOf('for ( int g = 0;')
    );
    assert.match(sources, /echoesSourceRun\( vHullWorld \)/);
    assert.match(sources, /toSource = sourceAt\.xyz - vHullWorld/);
    // The same falloff as worldLights.ts `sourceIrradiance`, term by term.
    assert.ok(sources.includes('1.0 - away2 / ( sourceAt.w * sourceAt.w )'));
    assert.ok(
      sources.includes(
        'window * window * sourceGlow.a * inversesqrt( away2 * away2 + sourceGlow.a * sourceGlow.a )'
      )
    );
    assert.match(sources, /RE_Direct\( sourceLight,[^;]*sourceSkin, reflectedLight \)/);
    assert.doesNotMatch(sources, /vHullSelf|vHullRig|instanceGlow|uSearch/);
    // The Lid's glow is the ground's own function of it, and the pools are
    // taken by the height over the ground the texture holds beside them.
    assert.match(shader.fragmentShader, /echoesLitIrradiance\( facing, at\.y \)/);
    assert.match(shader.fragmentShader, /at\.y - pool\.a/);
    // An instanced hull is lit where its own instance stands.
    assert.match(shader.vertexShader, /hullAt = instanceMatrix \* hullAt;/);
    // Colour is never written: hue stays the ink's.
    assert.doesNotMatch(shader.fragmentShader, /diffuseColor[^;]*[hH]ull/);
  });

  it('bakes the ground’s height beside its pools, for a hull to hang over', () => {
    const terrain = { cols: 2, rows: 2, cellM: 250 } as TerrainPayload;
    const groundY = (xM: number, yM: number) => -100 - xM / 10 - yM / 100;
    const lights = worldLightsOf([{ family: 'vent', xM: 250, yM: 250 }], groundY);
    const heights = groundHeightTexture(terrain, groundY).image.data as Uint16Array;
    const texture = poolTexture(terrain, lights, heights);
    const data = texture.image.data as Uint16Array;
    const width = texture.image.width;
    const mPerPx = 500 / width;
    for (const [px, py] of [
      [0, 0],
      [width - 1, 3],
      [5, width - 1],
    ] as const) {
      const want = groundY((px + 0.5) * mPerPx, (py + 0.5) * mPerPx);
      const held = DataUtils.fromHalfFloat(data[(py * width + px) * 4 + 3]!);
      // Half a float holds eleven bits: a few centimetres at this depth.
      assert.ok(Math.abs(held - want) < 0.1, `${px},${py}: ${held} for ${want}`);
    }
    // The ground never reads it, and without a ground to read it stays 1.
    const flat = poolTexture(terrain, lights).image.data as Uint16Array;
    assert.equal(DataUtils.fromHalfFloat(flat[3]!), 1);
    assert.ok(HIGH_GRAPHICS.HULL_LIGHT.POOL_REACH_M > 0);
  });
});
