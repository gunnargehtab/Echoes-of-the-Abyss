/**
 * What the player's own models cast in a searchlight at the High graphics
 * quality (docs/art-direction.md, "A hull's shadow on a hull"; #1928). The
 * shadow is drawn: each beam's lamp looks down its cone and draws the nearest
 * own model's distance and id into a tile, and every reader of the beam asks
 * that tile. What that section promises and a frame cannot show: where a
 * lamp's view looks and that it covers its cone, which tile a beam has, the
 * rule a tap is read by, that the pass draws the own models' cladding and
 * nothing else (limit 2), and the numbers the section prints. What the shadow
 * looks like is the frames in docs/screenshots/issue-1928.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  BoxGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Scene,
  Vector3,
  Vector4,
} from 'three';
import { Faction, HIGH_GRAPHICS, UnitKind } from '@echoes/shared';
import { WORLD_LAYER } from '../src/game/highFrame.ts';
import { HULL_LIGHT_ANCHORS, patchHullLight } from '../src/game/hullLight.ts';
import { ACTIVE_PALETTE, FACTION_PALETTE } from '../src/game/palette.ts';
import { RosterBatches } from '../src/game/rosterBatches.ts';
import { buildTemplate, instantiate } from '../src/game/rosterModels.ts';
import {
  aimCast,
  castSees,
  CAST_FOV_DEG,
  CAST_LAYER,
  castCamera,
  CASTER_FRAGMENT,
  CASTER_VERTEX,
  CAST_FITTING,
  CAST_THROWER,
  castTile,
  SearchlightCast,
} from '../src/game/searchlightCast.ts';
import {
  CAST_COLS,
  CAST_ROWS,
  CASTERS,
  castShare,
  castTap,
  groundHeightTexture,
  NO_CAST,
  NO_CASTER,
  SEARCHLIGHT_GLSL,
  SEARCHLIGHT_UNIFORMS,
  searchlightsOf,
  setSearchlights,
  type Searchlight,
  type SearchlightHull,
} from '../src/game/searchlights.ts';
import { HeadlessWebGLRenderer } from './support/headless.ts';

const SPEC = HIGH_GRAPHICS.SEARCHLIGHT;
const CAST = HIGH_GRAPHICS.CAST;
const GLOW = FACTION_PALETTE[Faction.Pelagia].glow;
const FLOOR = (): number => -132;

/**
 * A loud four-lamp hull heading +x, 66 m over a level floor, with the lamps
 * its model draws: at its stem, on its back and on each flank.
 */
const thrower: SearchlightHull = {
  id: 1,
  x: 1000,
  z: 1000,
  heading: 0,
  sig: 55,
  lamps: 4,
  work: false,
  caster: 1,
  fittingM: 3,
  seats: {
    bow: { x: 1040, y: -67, z: 1000 },
    mast: { x: 1016, y: -61, z: 1000 },
    port: { x: 1000, y: -66, z: 994 },
    starboard: { x: 1000, y: -66, z: 1006 },
  },
};
const beams = (): Searchlight[] =>
  searchlightsOf([thrower], GLOW, { x: 1000, z: 1000 }, FLOOR).lights;

/** Where a world point falls in a lamp's view: its tile's u and v, 0 to 1. */
function inTile(light: Searchlight, at: Vector3): { u: number; v: number; w: number } {
  const camera = castCamera();
  aimCast(camera, light);
  const clip = new Vector4(at.x, at.y, at.z, 1).applyMatrix4(
    new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  );
  return { u: clip.x / clip.w / 2 + 0.5, v: clip.y / clip.w / 2 + 0.5, w: clip.w };
}

describe("a hull's shadow, drawn from the lamp (#1928)", () => {
  it('looks down each beam’s cone from its lamp, and covers the cone', () => {
    const lights = beams();
    assert.deepEqual(
      lights.map((light) => light.lamp),
      ['bow', 'mast', 'port', 'starboard']
    );
    for (const light of lights) {
      const lamp = new Vector3(light.x, light.y, light.z);
      const aim = new Vector3(light.dx, light.dy, light.dz);
      // A point down the axis stands at its tile's centre, at any distance.
      for (const metres of [5, 100, SPEC.REACH_M - 1]) {
        const { u, v, w } = inTile(light, lamp.clone().addScaledVector(aim, metres));
        assert.ok(Math.abs(u - 0.5) < 1e-6 && Math.abs(v - 0.5) < 1e-6, `${light.lamp} axis`);
        assert.ok(w > 0, 'ahead of the lamp');
      }
      // Every point on the cone's outer edge stands inside the tile, with
      // room for a surface's taps beside it.
      const side = new Vector3().crossVectors(aim, new Vector3(0, 1, 0)).normalize();
      const up = new Vector3().crossVectors(side, aim).normalize();
      const edge = Math.tan((SPEC.OUTER_DEG * Math.PI) / 180);
      const room = (2 * CAST.SOFT_TEXELS) / CAST.SIZE;
      for (let turn = 0; turn < 16; turn++) {
        const angle = (turn / 16) * 2 * Math.PI;
        const at = lamp
          .clone()
          .addScaledVector(aim, 200)
          .addScaledVector(side, 200 * edge * Math.cos(angle))
          .addScaledVector(up, 200 * edge * Math.sin(angle));
        const { u, v } = inTile(light, at);
        assert.ok(u > room && u < 1 - room && v > room && v < 1 - room, `${light.lamp} ${turn}`);
      }
    }
    assert.equal(CAST_FOV_DEG, 2 * (SPEC.OUTER_DEG + CAST.MARGIN_DEG));
    const camera = castCamera();
    assert.equal(camera.far, SPEC.REACH_M, 'a caster past the reach shadows nothing a beam lights');
    assert.equal(camera.near, CAST.NEAR_M);
    assert.ok(camera.layers.isEnabled(CAST_LAYER) && !camera.layers.isEnabled(WORLD_LAYER));
  });

  it('sees a model that stands in its cone, and none that cannot shadow what it lights', () => {
    const mast = beams().find((light) => light.lamp === 'mast')!;
    const down = (metres: number, off = 0) => ({
      x: mast.x + mast.dx * metres,
      y: mast.y + mast.dy * metres,
      z: mast.z + mast.dz * metres + off,
    });
    assert.equal(castSees(mast, down(120), 20), true, 'a hull down the beam');
    assert.equal(castSees(mast, down(120, 200), 20), false, 'one well beside it');
    assert.equal(castSees(mast, down(-60), 20), false, 'one behind the lamp');
    assert.equal(castSees(mast, down(SPEC.REACH_M + 60), 20), false, 'one past the reach');
    // A model whose sphere only reaches into the cone is seen: left out, it
    // would cast nothing, and a loose sphere costs triangles alone.
    const edge = 120 * Math.tan(((SPEC.OUTER_DEG + CAST.MARGIN_DEG) * Math.PI) / 180);
    assert.equal(castSees(mast, down(120, edge + 15), 20), true);
    assert.equal(castSees(mast, down(120, edge + 40), 20), false);
  });

  it('gives each beam a tile of its own in the one target', () => {
    assert.ok(CAST_COLS * CAST_ROWS >= SPEC.MAX, 'a tile a beam');
    const tiles = Array.from({ length: SPEC.MAX }, (_, beam) => castTile(beam));
    assert.equal(new Set(tiles.map(({ x, y }) => `${x},${y}`)).size, SPEC.MAX);
    for (const { x, y } of tiles) {
      assert.ok(x % CAST.SIZE === 0 && x + CAST.SIZE <= CAST_COLS * CAST.SIZE);
      assert.ok(y % CAST.SIZE === 0 && y + CAST.SIZE <= CAST_ROWS * CAST.SIZE);
    }
    // The readers find a beam's tile as the pass lays it: left to right, then up.
    assert.ok(
      SEARCHLIGHT_GLSL.includes(
        `vec2 cell = vec2( float( i - ${CAST_COLS} * ( i / ${CAST_COLS} ) ), float( i / ${CAST_COLS} ) );`
      )
    );
    assert.deepEqual(castTile(CAST_COLS + 1), { x: CAST.SIZE, y: CAST.SIZE });
  });

  it('reads a tap as open when nothing stands nearer, or when what does is its own model', () => {
    // A point 0.4 of the reach from the lamp, on the model named 3.
    const reach = 0.4;
    assert.equal(castTap({ reach: 1, id: NO_CASTER }, reach, 3), 1, 'nothing drawn there');
    assert.equal(castTap({ reach: 0.2, id: 7 }, reach, 3), 0, 'another model, nearer the lamp');
    assert.equal(castTap({ reach: 0.6, id: 7 }, reach, 3), 1, 'another model, behind the point');
    assert.equal(castTap({ reach: 0.2, id: 3 }, reach, 3), 1, 'its own model never shadows it');
    // A point on no model, the ground's or the water's, is shadowed by any.
    assert.equal(castTap({ reach: 0.2, id: 3 }, reach, NO_CASTER), 0);
    assert.equal(castTap({ reach: 1, id: NO_CASTER }, reach, NO_CASTER), 1);
    // A shadow leaves a share of the beam, and an open point takes it whole.
    assert.equal(castShare(0), CAST.SHARE);
    assert.equal(castShare(1), 1);
    assert.ok(castShare(0.4) > CAST.SHARE && castShare(0.4) < 1, 'an edge is the mean of its taps');
    assert.ok(CAST.SHARE > 0 && CAST.SHARE < 1);
    // The shader's own rule, its share and its bias.
    assert.ok(
      SEARCHLIGHT_GLSL.includes(
        'return ( held.r >= reach || abs( held.g - self ) < 0.5 ) ? 1.0 : 0.0;'
      )
    );
    assert.ok(
      SEARCHLIGHT_GLSL.includes(`return mix( ${CAST.SHARE.toFixed(6)}, 1.0, open * 0.2 );`)
    );
    assert.ok(
      SEARCHLIGHT_GLSL.includes(`- ${CAST.BIAS_M.toFixed(6)} ) / ${SPEC.REACH_M.toFixed(6)}`)
    );
    // An id is a whole number a half-float keeps.
    assert.ok(CASTERS <= 2048 && NO_CASTER === 0);
  });

  it('is asked by every reader of a beam, with its own id on cladding', () => {
    // The ground, the cone, the snow, a body and the smoke go through these
    // two, with no id of their own.
    const none = NO_CASTER.toFixed(6);
    assert.ok(
      SEARCHLIGHT_GLSL.includes(
        `return echoesSearchGround( at, uSearchAt[ i ].xyz, first ) * echoesSearchCast( i, at, ${none} );`
      )
    );
    assert.ok(
      SEARCHLIGHT_GLSL.includes(
        'return echoesSearchGroundCoarse( at, uSearchAt[ i ].xyz ) * echoesSearchCastCoarse( i, at );'
      )
    );
    // No capsule is left for a hull to be read by.
    assert.equal(SEARCHLIGHT_GLSL.includes('uSearchHull'), false);
    // A model's cladding brings its instance's id.
    const shader = {
      vertexShader: HULL_LIGHT_ANCHORS.vertex.join('\n'),
      fragmentShader: HULL_LIGHT_ANCHORS.fragment.join('\n'),
    };
    patchHullLight(shader);
    assert.ok(shader.fragmentShader.includes('echoesSearchCast( i, vHullWorld, hullAsks )'));
    assert.match(shader.vertexShader, /vHullSelf = instanceCaster;/);
    // And a caster writes that id into its lamp's tile, beside its distance.
    assert.match(CASTER_VERTEX, /vCastId = instanceCaster;/);
    assert.ok(
      CASTER_FRAGMENT.includes('float off = distance( vCastAt, cameraPosition );') &&
        CASTER_FRAGMENT.includes(`vec4( off / ${SPEC.REACH_M.toFixed(6)}, id, 0.0, 1.0 )`)
    );
  });

  it('draws the cladding of the own models a tile a beam, and nothing else', () => {
    const part = (name: string, material: MeshStandardMaterial) => {
      material.name = name;
      return new Mesh(new BoxGeometry(20, 4, 6), material);
    };
    const raw = new Group();
    raw.add(part('chitin_hull', new MeshStandardMaterial({ color: 0x0b241e })));
    raw.add(part('bio_light', new MeshStandardMaterial({ color: 0x0b241e, emissive: 0x7dff6a })));
    const key = { unit: UnitKind.Corvette, faction: Faction.Pelagia };
    const batches = new RosterBatches();
    batches.attach(instantiate(buildTemplate(raw, key, 'standard', ACTIVE_PALETTE, true)));
    // A contact's model draws from Low's template, and is in no map (limit 2).
    const contact = new RosterBatches();
    contact.attach(instantiate(buildTemplate(raw, key, 'standard', ACTIVE_PALETTE, false)));
    const ground = new Mesh(new BoxGeometry(100, 1, 100), new MeshStandardMaterial());
    ground.layers.set(WORLD_LAYER);
    const scene = new Scene();
    scene.add(batches.group, contact.group, ground);

    const renderer = new HeadlessWebGLRenderer();
    // The view counts a frame whole, every pass of it (PerspectiveView).
    renderer.info.autoReset = false;
    const cast = new SearchlightCast();
    const lights = beams();
    const heights = groundHeightTexture({ cols: 2, rows: 2, cellM: 250 } as never, FLOOR);
    setSearchlights(lights, heights, 500, 500);
    const u = SEARCHLIGHT_UNIFORMS;
    assert.equal(u.tSearchCast.value, NO_CAST, 'no shadow until the casters are drawn');
    assert.equal(cast.bytes, 0);

    const asked: string[] = [];
    // A beam starts at a lamp on its hull (#2177), so plate of that hull is
    // in its cone and casts there (#2185). Each pass is told whose beam it is
    // and how near the lamp that hull's plate is the housing it drops.
    const told: number[][] = [];
    assert.equal(
      cast.render(renderer.asRenderer(), scene, lights, (light) => {
        asked.push(light.lamp);
        told.push([CAST_THROWER.value, CAST_FITTING.value]);
      }),
      lights.length
    );
    assert.deepEqual(asked, ['bow', 'mast', 'port', 'starboard'], 'the view is asked before each');
    assert.deepEqual(told, Array(4).fill([1, 3]), 'each pass knows its thrower');
    assert.deepEqual([CAST_THROWER.value, CAST_FITTING.value], [NO_CASTER, 0], 'and no later one');
    assert.ok(
      CASTER_FRAGMENT.includes(
        'if ( uCastThrower > 0.5 && abs( id - uCastThrower ) < 0.5 && off < uCastFitting ) discard;'
      ),
      'a tile holds its thrower, past the housing of the lamp'
    );
    assert.equal(renderer.frameDraws.length, lights.length, 'a pass a beam');
    for (const drawn of renderer.frameDraws) {
      assert.deepEqual(
        (drawn as Mesh[]).map((mesh) => (mesh.material as MeshStandardMaterial).name),
        ['chitin_hull'],
        'the own model’s cladding: no lamp, no contact, no ground'
      );
    }
    assert.notEqual(u.tSearchCast.value, NO_CAST);
    assert.equal(cast.bytes, CAST.SIZE * CAST_COLS * CAST.SIZE * CAST_ROWS * 8);
    // Each beam's readers are handed its lamp's own view of the world.
    const camera = castCamera();
    lights.forEach((light, i) => {
      aimCast(camera, light);
      const want = new Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse
      );
      assert.deepEqual(u.uSearchCast.value[i]!.elements, want.elements, `beam ${i}`);
    });
    // The scene and the renderer are handed back as they came.
    assert.equal(scene.overrideMaterial, null);
    assert.equal(renderer.getRenderTarget(), null);

    // A lamp draws a kind whole or not at all: one no lamp can see costs its
    // pass nothing, and stands on the casters' layer again after.
    batches.casting(() => false);
    setSearchlights(lights, heights, 500, 500);
    cast.render(renderer.asRenderer(), scene, lights);
    for (const drawn of renderer.frameDraws.slice(-lights.length)) assert.equal(drawn.length, 0);
    batches.casting(null);
    cast.render(renderer.asRenderer(), scene, lights);
    assert.equal(renderer.frameDraws.at(-1)!.length, 1);
    // A view that leaves High lets the target go, and builds it again there.
    cast.free();
    assert.equal(cast.bytes, 0);
    assert.equal(u.tSearchCast.value, NO_CAST);
    cast.render(renderer.asRenderer(), scene, lights);
    assert.equal(cast.bytes, CAST.SIZE * CAST_COLS * CAST.SIZE * CAST_ROWS * 8);
    assert.notEqual(u.tSearchCast.value, NO_CAST, 'the readers are handed the new one');

    // No beam, no pass, and no shadow for a reader to find.
    setSearchlights([], null);
    assert.equal(cast.render(renderer.asRenderer(), scene, []), 0);
    assert.equal(u.tSearchCast.value, NO_CAST);
    cast.dispose();
    batches.dispose();
    contact.dispose();
    heights.dispose();
  });

  it('prints every number of the shadow in the section that owns them', () => {
    // TUNABLE and in development, so no SPEC test holds it (highSpec.test.ts);
    // a doc table that drifts from its constant is still a false sentence.
    const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
    const from = doc.indexOf("#### A hull's shadow on a hull");
    assert.ok(from >= 0, 'docs/art-direction.md lost "A hull\'s shadow on a hull"');
    const printed = doc
      .slice(from, doc.indexOf('\n#### ', from + 1))
      .split('\n')
      .filter((line) => line.startsWith('| ') && line.includes('`CAST.'))
      .map((line) => {
        const [, constant, value] = line.split('|').slice(1, -1);
        return [constant!.trim().replace(/`/g, ''), value!.trim()] as const;
      });
    const held = Object.entries(CAST).map(
      ([key, value]) => [`CAST.${key}`, String(value)] as const
    );
    assert.deepEqual([...printed].sort(), held.sort());
  });
});
