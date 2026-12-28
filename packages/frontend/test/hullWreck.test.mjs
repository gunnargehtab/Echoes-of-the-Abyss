/**
 * What a lost own hull or building shows (#2259, docs/art-direction.md "UI FX"), over
 * committed roster models: the wreck's shape in time, the batch that draws it, and the
 * list that runs it.
 *
 * What it must hold: the lamps are out before the hull is gone, and a hull is seen whole
 * before it thins; a building, and anything under reduced motion, stays where it was; any
 * number of wrecks of one kind cost that kind's calls once; each thins by its own share on
 * materials the living never draw with, made before any loss and once a kind; a part that
 * blends stays as faint as it was; and a wreck is let go when its life has run.
 *
 * Counted work, never a stopwatch: the clock is a number the test hands in. Plain JS in
 * .mjs, as rosterBatches.test.mjs is: it reads the GLBs off disk. The path from the
 * server's `Lost` to a wreck, on the real view with these same models, is
 * hullLoss.test.ts.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { Mesh, PerspectiveCamera, Scene, ShaderLib, UniformsUtils } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { stripImages } from '../../../tools/hull-models/images.mjs';
import { Faction, StructureKind, UnitKind } from '@echoes/shared';

import { HIT_FLASH_PEAK, HullHits } from '../src/game/hullHit.ts';
import {
  LEFT_ATTRIBUTE,
  WRECK_BUBBLE_MS,
  WRECK_BUBBLE_SHARE,
  WRECK_FADE_FROM,
  WRECK_FLASH_MS,
  WRECK_LAMPS_MS,
  WRECK_LIFE_MS,
  WRECK_SINK,
  Wrecks,
  wreckPose,
} from '../src/game/hullWreck.ts';
import { buildTemplate, instantiate, slugFor, standingY } from '../src/game/rosterModels.ts';
import { RosterBatches } from '../src/game/rosterBatches.ts';
import { ACTIVE_PALETTE } from '../src/game/palette.ts';
import { HeadlessWebGLRenderer } from './support/headless.ts';

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);

async function template(key, high = false) {
  const bytes = readFileSync(new URL(`${slugFor(key)}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const raw = (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
  return buildTemplate(raw, key, 'standard', ACTIVE_PALETTE, high);
}

const CAISSON = { unit: UnitKind.Caisson, faction: Faction.Bathyarch };
const FOUNDRY = { structure: StructureKind.Foundry, faction: Faction.Bathyarch };
/** The two roster models with a part that blends: a haze drawn at 16% and a shimmer at 6%. */
const BLENDED = [
  { structure: StructureKind.SporeVeil, faction: Faction.Pelagia },
  { structure: StructureKind.SoundingSpire, faction: Faction.Hadron },
];

function calls(...objects) {
  const renderer = new HeadlessWebGLRenderer();
  const scene = new Scene();
  scene.add(...objects);
  renderer.render(scene, new PerspectiveCamera());
  return renderer.ledger;
}

const materialsOf = (root) => {
  const seen = new Set();
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    for (const m of Array.isArray(child.material) ? child.material : [child.material]) seen.add(m);
  });
  return seen;
};

/** A model attached where the view would have drawn it, and what `Wrecks.start` takes. */
function lost(batches, built, { x = 0, stands = false, side = 1, rest = 1 } = {}) {
  const model = instantiate(built);
  model.root.position.set(x, -400, 300);
  batches.attach(model);
  return {
    model,
    x,
    y: -400,
    z: 300,
    yaw: 0,
    roll: 0,
    pitch: 0,
    vx: 20,
    vz: 0,
    radiusM: 30,
    scale: 1,
    stands,
    rest,
    side,
  };
}

const steps = (to, by = 20) => Array.from({ length: Math.floor(to / by) + 1 }, (_, i) => i * by);

describe('a wreck in time (`wreckPose`)', () => {
  it('opens on a jolt past its resting light, and is dark before it is gone', () => {
    const first = wreckPose(0, 1, false, false);
    assert.equal(first.flash, 1, 'the blow that took it');
    assert.equal(first.lamps, 1);
    assert.equal(wreckPose(WRECK_FLASH_MS, 1, false, false).flash, 0);
    assert.ok(WRECK_LAMPS_MS < WRECK_LIFE_MS, 'a dead hull is seen dark');
    for (const age of steps(WRECK_LIFE_MS)) {
      const { lamps } = wreckPose(age, 1, false, false);
      assert.ok(lamps >= 0 && lamps <= 1, `lamps ${lamps} at ${age} ms`);
      if (age >= WRECK_LAMPS_MS) assert.equal(lamps, 0, `still lit at ${age} ms`);
    }
    // What is left of it there, so the dark hull is a thing the eye can find.
    assert.ok(wreckPose(WRECK_LAMPS_MS, 1, false, false).left > 0.1);
  });

  it('is whole until it starts to thin, then only thins, and is gone at the end', () => {
    let was = 1;
    for (const age of steps(WRECK_LIFE_MS)) {
      const { left } = wreckPose(age, 1, false, false);
      if (age <= WRECK_FADE_FROM * WRECK_LIFE_MS) assert.equal(left, 1);
      assert.ok(left <= was, `it came back at ${age} ms`);
      was = left;
    }
    assert.equal(wreckPose(WRECK_LIFE_MS, 1, false, false).left, 0);
  });

  it('sinks a hull faster as it goes, lists it to its side, and carries it on a while', () => {
    let sunk = 0;
    let fell = 0;
    let carried = 0;
    for (const age of steps(WRECK_LIFE_MS, 100)) {
      const pose = wreckPose(age, -1, false, false);
      assert.ok(pose.sink - sunk >= fell - 1e-9, `it slowed at ${age} ms`);
      fell = pose.sink - sunk;
      sunk = pose.sink;
      assert.ok(pose.carry >= carried);
      carried = pose.carry;
      assert.ok(pose.roll <= 0, 'side -1 lists the other way');
      assert.ok(pose.pitch >= 0, 'nose down');
    }
    assert.ok(Math.abs(sunk - WRECK_SINK) < 1e-9);
    assert.ok(carried > 0 && carried < WRECK_LIFE_MS / 1000, 'the water takes its way');
    assert.ok(wreckPose(WRECK_LIFE_MS, 1, false, false).roll > 0);
  });

  it('gutters two hulls lost in one tick out of step', () => {
    const differ = steps(WRECK_LAMPS_MS).filter(
      (age) => wreckPose(age, 1, false, false).lamps !== wreckPose(age, -1, false, false).lamps
    );
    assert.ok(differ.length > 10);
  });

  it('leaves a building where it stands, with its lamps going out the same', () => {
    for (const age of steps(WRECK_LIFE_MS, 100)) {
      const yard = wreckPose(age, 1, true, false);
      const hull = wreckPose(age, 1, false, false);
      assert.deepEqual([yard.sink, yard.carry, yard.roll, yard.pitch], [0, 0, 0, 0]);
      assert.equal(yard.lamps, hull.lamps);
      assert.equal(yard.left, hull.left);
    }
  });

  it('holds a hull still under reduced motion, its lamps falling evenly', () => {
    let was = 1;
    for (const age of steps(WRECK_LIFE_MS)) {
      const pose = wreckPose(age, 1, false, true);
      assert.deepEqual([pose.sink, pose.carry, pose.roll, pose.pitch], [0, 0, 0, 0]);
      assert.ok(pose.lamps <= was, `a lamp came back at ${age} ms: a flicker`);
      was = pose.lamps;
      assert.equal(pose.left, wreckPose(age, 1, false, false).left, 'it still thins away');
    }
    assert.equal(wreckPose(0, 1, false, true).flash, 1, 'the jolt stays, as a hit’s does');
  });
});

describe('the batch a wreck draws from (`RosterBatches.wreck`)', () => {
  it('draws any number of wrecks of a kind in that kind’s calls, beside the living', async () => {
    const built = await template(CAISSON);
    const batches = new RosterBatches();
    const living = lost(batches, built).model;
    const alone = calls(batches.group).calls;
    const gone = [1, 2, 3].map((i) => lost(batches, built, { x: i * 200 }).model);
    assert.equal(calls(batches.group).calls, alone, 'four living hulls, one kind');
    for (const model of gone) batches.wreck(model);
    assert.equal(calls(batches.group).calls, 2 * alone, 'three wrecks cost the kind once more');
    assert.equal(batches.stats().instances, 4);

    for (const model of gone) batches.detach(model);
    assert.equal(calls(batches.group).calls, alone, 'and nothing once they are gone');
    assert.equal(batches.stats().instances, 1);
    batches.detach(living);
    assert.equal(batches.group.children.length, 0);
    batches.dispose();
  });

  it('thins each by its own share, on copies the living never draw with', async () => {
    for (const high of [false, true]) {
      const built = await template(CAISSON, high);
      const batches = new RosterBatches();
      const living = lost(batches, built).model;
      const [a, b] = [1, 2].map((i) => lost(batches, built, { x: i * 200 }).model);
      // The living batch's, which are the template's own.
      const shared = new Set(
        batches.group.children
          .filter((part) => !part.geometry.hasAttribute(LEFT_ATTRIBUTE))
          .map((part) => part.material)
      );
      batches.wreck(a);
      batches.wreck(b);
      a.left = 0.25;
      b.left = 0.75;
      batches.place(a);
      batches.place(b);

      const parts = batches.group.children.filter((part) =>
        part.geometry.hasAttribute(LEFT_ATTRIBUTE)
      );
      assert.equal(parts.length, materialsOf(living.root).size, 'every part of a wreck thins');
      const [buffer, ...more] = new Set(
        parts.map((part) => part.geometry.getAttribute(LEFT_ATTRIBUTE))
      );
      assert.deepEqual(more, [], 'one buffer for the kind');
      assert.deepEqual([...buffer.array.slice(0, 2)].sort(), [0.25, 0.75]);
      for (const part of parts) {
        assert.ok(!shared.has(part.material), 'a wreck’s material is its own');
        assert.equal(part.material.transparent, false, 'the Caisson has no part that blends');
        assert.equal(part.material.alphaHash, true);
        assert.match(part.material.customProgramCacheKey(), /:wreck-1$/);
        assert.equal(
          part.layers.mask,
          livingPart(batches, part).layers.mask,
          'in the pass it was in'
        );
      }
      for (const material of [...shared, ...materialsOf(built.root)]) {
        assert.equal(material.alphaHash, false, 'the template is as it was');
        assert.doesNotMatch(material.customProgramCacheKey(), /wreck/);
      }
      // The patch reaches three's own program, after every patch the template carries:
      // what is left is read just before the hash.
      for (const part of parts) {
        const shader = {
          uniforms: UniformsUtils.clone(ShaderLib.standard.uniforms),
          vertexShader: ShaderLib.standard.vertexShader,
          fragmentShader: ShaderLib.standard.fragmentShader,
        };
        part.material.onBeforeCompile(shader, null);
        assert.match(shader.vertexShader, /vInstanceLeft = instanceLeft;/);
        assert.match(
          shader.fragmentShader,
          /diffuseColor\.a = vInstanceLeft;\n#include <alphahash_fragment>/
        );
      }
      batches.dispose();
    }
  });

  it('has a kind’s wreck materials before its first loss, and makes none at a later one', async () => {
    // A program goes with the last material that uses it, and a new one links in the frame
    // that draws it: about 200 ms a loss, measured, where the copies were made at the loss.
    const thinning = (batches) =>
      new Set(
        batches.group.children
          .filter((part) => part.geometry.hasAttribute(LEFT_ATTRIBUTE))
          .map((part) => part.material)
      );
    const built = await template(CAISSON, true);
    const batches = new RosterBatches();
    const [living, first, second] = [0, 1, 2].map(
      (i) => lost(batches, built, { x: i * 200 }).model
    );
    const ahead = thinning(batches);
    assert.equal(ahead.size, materialsOf(living.root).size, 'with the kind’s first model');
    const alone = calls(batches.group).calls;
    assert.equal(batches.stats().meshes, materialsOf(living.root).size, 'and none of it drawn');

    batches.wreck(first);
    assert.deepEqual(thinning(batches), ahead, 'the first loss draws with them');
    batches.detach(first);
    assert.equal(calls(batches.group).calls, alone, 'an empty wreck batch costs no call');
    batches.wreck(second);
    assert.deepEqual(thinning(batches), ahead, 'and so does the next');
    batches.detach(second);

    // The last of a kind takes its wreck's materials with it, once the wreck is gone.
    batches.wreck(living);
    assert.deepEqual(thinning(batches), ahead);
    batches.detach(living);
    assert.equal(batches.group.children.length, 0);
    batches.dispose();
  });

  it('builds none ahead where no wreck is drawn: Low, and a template Low drew', async () => {
    const high = await template(CAISSON, true);
    const low = await template(CAISSON);
    const batches = new RosterBatches();
    const count = () =>
      batches.group.children.filter((part) => part.geometry.hasAttribute(LEFT_ATTRIBUTE)).length;
    // A contact keeps Low's template under High, and is never a wreck.
    const contact = lost(batches, low).model;
    assert.equal(count(), 0);
    batches.setWorldPass(false);
    const own = lost(batches, high, { x: 200 }).model;
    assert.equal(count(), 0, 'Low draws no wreck');
    batches.setWorldPass(true);
    assert.equal(count(), materialsOf(own.root).size, 'High coming on builds each own kind’s');
    batches.setWorldPass(false);
    assert.equal(count(), 0, 'and High leaving lets the empty ones go');
    batches.detach(contact);
    batches.detach(own);
    batches.dispose();
  });

  it('leaves a part that blends as faint as it was, less what is gone', async () => {
    for (const key of BLENDED) {
      for (const high of [false, true]) {
        const built = await template(key, high);
        const batches = new RosterBatches();
        const { model } = lost(batches, built, { stands: true });
        const faint = [...materialsOf(model.root)].filter((m) => m.transparent);
        assert.ok(faint.length > 0, `${slugFor(key)} has a blended part`);
        batches.wreck(model);
        const parts = batches.group.children.filter((part) => part.material.transparent);
        assert.equal(parts.length, faint.length);
        for (const part of parts) {
          const from = faint.find((m) => m.name === part.material.name);
          assert.ok(from !== undefined && from !== part.material);
          assert.equal(part.material.alphaHash, false, 'a hash would draw it solid');
          assert.equal(part.material.opacity, from.opacity);
          assert.ok(part.material.opacity < 0.5);
          assert.match(part.material.customProgramCacheKey(), /:wreck-blend-1$/);
          const shader = {
            uniforms: UniformsUtils.clone(ShaderLib.standard.uniforms),
            vertexShader: ShaderLib.standard.vertexShader,
            fragmentShader: ShaderLib.standard.fragmentShader,
          };
          part.material.onBeforeCompile(shader, null);
          assert.match(
            shader.fragmentShader,
            /diffuseColor\.a \*= vInstanceLeft;\n#include <alphahash_fragment>/
          );
        }
        batches.dispose();
      }
    }
  });

  it('keeps a wreck’s lamps on its own glow, and its id among the casters', async () => {
    const built = await template(CAISSON, true);
    const batches = new RosterBatches();
    const { model } = lost(batches, built);
    const id = model.caster;
    assert.ok(id > 0);
    batches.wreck(model);
    assert.equal(model.caster, id, 'a beam still falls on it');
    model.glow = 0.4;
    batches.place(model);
    assert.equal(batches.glowAt(model), Math.fround(0.4));
    batches.wreck(model);
    assert.equal(batches.stats().instances, 1, 'wrecked once');
    batches.detach(model);
    assert.equal(model.caster, 0);
    batches.dispose();
  });
});

/** The living kind's part that draws the same template mesh as a wreck's part. */
function livingPart(batches, part) {
  const twin = batches.group.children.find(
    (other) =>
      other !== part &&
      other.geometry.index === part.geometry.index &&
      !other.geometry.hasAttribute(LEFT_ATTRIBUTE)
  );
  assert.ok(twin, 'the living batch draws the same buffers');
  return twin;
}

describe('the wrecks alive (`Wrecks`)', () => {
  const FLOOR = () => -1000;

  it('runs a hull from its jolt to nothing, and lets it go', async () => {
    const built = await template(CAISSON);
    const batches = new RosterBatches();
    const hits = new HullHits();
    const wrecks = new Wrecks(batches, hits);
    const start = lost(batches, built, { rest: 0.8 });
    const { model } = start;
    wrecks.start(start, 5000);
    assert.equal(wrecks.count, 1);

    wrecks.tick(5000, 1, FLOOR, false);
    assert.equal(batches.glowAt(model), Math.fround(HIT_FLASH_PEAK), 'the jolt');
    assert.equal(model.left, 1);
    assert.equal(model.root.position.y, -400);

    wrecks.tick(5000 + WRECK_LAMPS_MS, 1, FLOOR, false);
    assert.equal(batches.glowAt(model), 0, 'dark');
    assert.ok(model.left > 0 && model.left < 1, 'and thinning');
    assert.ok(model.root.position.y < -400, 'sinking');
    assert.ok(model.root.position.x > 0, 'carried on its way');
    assert.ok(model.root.rotation.x > 0, 'listing');

    wrecks.tick(5000 + WRECK_LIFE_MS, 1, FLOOR, false);
    assert.equal(wrecks.count, 0);
    assert.equal(batches.stats().instances, 0, 'nothing of it is drawn');
    assert.equal(batches.group.children.length, 0);
    batches.dispose();
  });

  it('sinks a hull by its drawn length, at whatever scale the camera draws it now', async () => {
    const built = await template(CAISSON);
    const batches = new RosterBatches();
    const wrecks = new Wrecks(batches, new HullHits());
    const start = lost(batches, built);
    wrecks.start(start, 0);
    const sunk = (scale) => {
      wrecks.tick(WRECK_LIFE_MS / 2, scale, FLOOR, false);
      return -400 - start.model.root.position.y;
    };
    const near = sunk(1);
    assert.ok(near > 0);
    // Lost at scale 1 with a half-length of 30; the dolly pulls back and it is drawn at 3.
    assert.ok(Math.abs(sunk(3) - 3 * near) < 1e-9, 'three times the hull, three times the sink');
    assert.ok(
      Math.abs(near - 30 * wreckPose(WRECK_LIFE_MS / 2, start.side, false, false).sink) < 1e-9
    );
    wrecks.clear();
    batches.dispose();
  });

  it('never draws a hull under the ground, nor lifts one that lay on it', async () => {
    const built = await template(CAISSON);
    const batches = new RosterBatches();
    const wrecks = new Wrecks(batches, new HullHits());
    const shallow = lost(batches, built);
    const bottomed = lost(batches, built, { x: 500 });
    wrecks.start(shallow, 0);
    wrecks.start(bottomed, 0);
    // Ground ten units under the first, and over where the second already lies.
    const floorAt = (x) => (x < 250 ? -410 : -380);
    wrecks.tick(WRECK_LIFE_MS - 1, 1, floorAt, false);
    assert.equal(shallow.model.root.position.y, -410);
    assert.equal(bottomed.model.root.position.y, -400);
    wrecks.clear();
    assert.equal(wrecks.count, 0);
    assert.equal(batches.stats().instances, 0);
    batches.dispose();
  });

  it('leaves a building where it stands and follows the readability scale', async () => {
    const built = await template(FOUNDRY);
    const batches = new RosterBatches();
    const wrecks = new Wrecks(batches, new HullHits());
    const start = lost(batches, built, { stands: true });
    wrecks.start(start, 0);
    wrecks.tick(WRECK_LIFE_MS / 2, 1, FLOOR, false);
    const { root, baseScale, groundM } = start.model;
    assert.deepEqual(root.position.toArray(), [0, -400, 300]);
    // The dolly pulls back and the readability scale trebles: a living building's footing
    // rises by its model's own share (`standingY`), and so does a wreck's.
    assert.ok(groundM > 0);
    wrecks.tick(WRECK_LIFE_MS / 2, 3, FLOOR, false);
    assert.deepEqual(root.position.toArray(), [0, -400 + groundM * 2, 300]);
    assert.ok(
      Math.abs(root.position.y - standingY(groundM, 3, -400 - groundM, -5000)) < 1e-9,
      'where the view would stand it'
    );
    assert.equal(Math.abs(root.rotation.x) + Math.abs(root.rotation.z), 0, 'no list');
    assert.equal(root.scale.x, baseScale * 3);
    batches.dispose();
  });

  it('throws its trail from the clock, however late a frame comes, into the hits’ ring', async () => {
    const built = await template(CAISSON);
    const due = Math.ceil((WRECK_BUBBLE_SHARE * WRECK_LIFE_MS) / WRECK_BUBBLE_MS);
    const thrown = (frames, reduced = false) => {
      const batches = new RosterBatches();
      const hits = new HullHits();
      // As the view sets it: the ring drops what only moves (hullHit.ts).
      hits.setReducedMotion(reduced);
      const wrecks = new Wrecks(batches, hits);
      wrecks.start(lost(batches, built), 0);
      for (const at of frames) wrecks.tick(at, 1, FLOOR, reduced);
      batches.dispose();
      return hits.thrownCount;
    };
    assert.equal(thrown(steps(WRECK_LIFE_MS, 16)), due, 'a frame every 16 ms');
    assert.equal(thrown([WRECK_LIFE_MS - 1]), due, 'one frame, at the end');
    assert.equal(thrown(steps(WRECK_LIFE_MS, 16), true), 0, 'reduced motion throws none');
    assert.ok(due <= 32, 'two wrecks’ trails fit beside a full hit’s spray');
  });
});
