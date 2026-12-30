/**
 * The conn view as `PerspectiveView` draws it: the ground, the hulls, the lamps and
 * the water, and the readings gate 6 takes of a frame.
 *
 * One of the renderer smoke files: `rendererSmoke.test.ts` says what the stand-ins
 * are and why every budget here is counted rather than timed.
 */

import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { Graphics, type GraphicsPath } from 'pixi.js';
import { Biome, HIGH_GRAPHICS, type OwnUnit, ResolutionTier } from '@echoes/shared';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { STUDY_SNOW_NEAR_COUNT, SWIM_COVERAGE_DEFINE, waterReachM } from '../src/game/water.ts';
import { WORLD_LAYER } from '../src/game/highFrame.ts';
import { readsDisplayVeil, VEIL_SHADE_ATTRIBUTE } from '../src/game/veilShading.ts';
import { VEIL_FLOOR_RGB } from '../src/game/acousticVeil.ts';
import { LIVE_TRACK_MS } from '../src/game/trackFidelity.ts';
import { HIT_LIFE_MS } from '../src/game/hullHit.ts';
import {
  createHost,
  dispatchWindow,
  drawInstructions,
  fireResizeObservers,
  HeadlessWebGLRenderer,
  pumpAnimationFrames,
} from './support/headless.ts';
import {
  cannedNodes,
  cannedSnapshot,
  cannedTerrain,
  CELL_M,
  COLS,
  ROWS,
} from './support/cannedMatch.ts';
import { blendOverOpaque } from './support/worldBlend.ts';
import {
  buildHeightGrid,
  depthToWorldY,
  ERODED_VERTS_PER_CELL,
  gridIndices,
  rockTopDepthM,
  seabedDepthAtM,
  VERTS_PER_CELL,
} from '../src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../src/game/seabed.ts';
import type { DepthCues } from '../src/game/depthCues.ts';
import { LAMP_ORDER, LampHaloPass } from '../src/game/lampHaloPass.ts';
import { ROOF_OPEN_OPACITY } from '../src/game/passages.ts';
import { FURNITURE_OUTLINE_ALPHA } from '../src/game/ladder.ts';
import { lampHaloStatus } from '../src/game/lampHaloStatus.ts';
import { graphicsQualityStatus } from '../src/game/graphicsQuality.ts';
import { PALETTES, setActivePalette, UI } from '../src/game/palette.ts';
import {
  AlwaysStencilFunc,
  BufferAttribute,
  Color,
  FogExp2,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  Points,
  ReplaceStencilOp,
  ShaderLib,
  ShaderMaterial,
  type DataTexture,
  type Material,
  type Object3D,
  type Scene,
} from 'three';
import { type Booted, boot, selectHull } from './support/rendererSmoke.ts';

/**
 * Cut the canned force down to one hull in the north-west corner.
 *
 * The canned fleet is six listeners spread over a 4 km map and genuinely
 * *holds* all of it — which is the veil working, and useless to assert on.
 * A lone Corvette at a baseline rating leaves the far corner well outside
 * anything it could hear, so the gradient is there to read.
 */
function loneListener(world: Booted): void {
  const snapshot = cannedSnapshot(360);
  world.conn.applySnapshot({
    ...snapshot,
    units: snapshot.units.slice(0, 1),
    structures: [],
  });
  // Draw once on the reduced force, so a later ledger reading is about the
  // veil rather than about the five entities this just took out of the scene.
  world.frame(1);
}

/**
 * Whether a mesh is the map's ground: the one whose own material draws the
 * survey ink, or carries it at High (surveyInk.ts `installSurveyInk`). By the
 * material's program key and not by its veil attribute, since the roofs over
 * a passage carry the veil too (#1105); and not the ink's overlay, which
 * shares the ground's geometry but is a layer over it.
 */
function isGround(object: Object3D): object is Mesh {
  if (!(object instanceof Mesh) || Array.isArray(object.material)) return false;
  const key = (object.material as Material).customProgramCacheKey();
  return key.includes('survey-ink') && !key.includes('survey-ink-overlay');
}

/**
 * The one mesh in the conn scene that is the ground. Found rather than
 * reached for, because the view owns its own scene graph and a test that
 * indexed into `children` would break on any reorder.
 */
function terrainMesh(scene: Scene | null): Mesh {
  assert.ok(scene !== null, 'the conn rendered at least once');
  let found: Mesh | null = null;
  scene.traverse((object) => {
    if (found === null && isGround(object)) found = object;
  });
  assert.ok(found !== null, 'the ground is in the scene');
  return found;
}

/**
 * The veil's brightness at a world point: the mean channel of the vertex
 * nearest it, which is what a reviewer would read off the picture.
 */
function shadeAt(mesh: Mesh, shades: BufferAttribute, xM: number, zM: number): number {
  const positions = mesh.geometry.getAttribute('position') as BufferAttribute;
  let best = Infinity;
  let index = 0;
  for (let i = 0; i < positions.count; i++) {
    const dx = positions.getX(i) - xM;
    const dz = positions.getZ(i) - zM;
    const distance = dx * dx + dz * dz;
    if (distance < best) {
      best = distance;
      index = i;
    }
  }
  return (shades.getX(index) + shades.getY(index) + shades.getZ(index)) / 3;
}

/** Whether a draw clears the lamps' stencil marks wherever it passes the depth test. */
function takesMarksBack(material: Material): boolean {
  return (
    material.stencilWrite &&
    material.stencilRef === 0 &&
    material.stencilFunc === AlwaysStencilFunc &&
    material.stencilZPass === ReplaceStencilOp &&
    material.stencilWriteMask === 0xff
  );
}

describe('renderer smoke test: the conn view', () => {
  it('builds a scene whose cost is a counted quantity, not a stopwatch', async () => {
    // The frames are timed here and not by the runner. The snapshot holds one
    // live track, whose model leaves the scene `LIVE_TRACK_MS` after it, so on
    // a machine slow enough the count fell by a draw partway through.
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    const world = await boot();
    const run = (frames: number): void => {
      for (let i = 0; i < frames; i++) {
        nowMs += LIVE_TRACK_MS / 30;
        world.frame(1);
      }
    };
    try {
      run(5);

      assert.ok(world.gl.ledger.frames >= 5, 'the frame loop actually ran');
      assert.ok(world.gl.ledger.calls > 0, 'the scene has drawable objects in it');
      assert.ok(
        world.gl.ledger.triangles > 0,
        'the terrain heightfield made it into the scene as geometry'
      );

      // Past the hits the snapshot opens on, which outlast its one live track.
      world.frame(Math.ceil((HIT_LIFE_MS / 1000) * 60));
      const calls = world.gl.ledger.calls;
      const triangles = world.gl.ledger.triangles;
      run(20);
      assert.equal(world.gl.ledger.calls, calls, 'a still fleet costs the same calls every frame');
      assert.equal(world.gl.ledger.triangles, triangles, 'and the same triangles');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('reports the force it was given, and of the enemy only its live tracks', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const probe = (
        globalThis as unknown as { window: { __perspectiveProbe?: () => Record<string, unknown> } }
      ).window.__perspectiveProbe;
      assert.ok(probe !== undefined, 'the harness probe is exposed once the view is mounted');

      const report = probe();
      assert.equal(report.units, 4, 'four own hulls, every one of them in the scene');
      assert.equal(report.ordnance, 2, 'two own ordnance in the water');
      // One of the two structures, and the right one. A commissioned building
      // always has something to draw — its approved model, or the baked
      // sprite as the loading fallback — while a construction site with
      // neither a decoded sprite nor a model is `syncEntity`'s documented
      // no-op. This harness never decodes art, so the site is exactly that
      // case, and the conn view correctly puts nothing in the scene for it.
      assert.equal(report.structures, 1, 'the commissioned Bastion, not the building site');
      // Seven contacts are in the snapshot and one of them is in this scene:
      // the live Tier-4 Corvette track, as its model (#1531). The Tier-4
      // torpedo is ordnance, not a hull or a structure, and nothing below
      // Track is handed over — the classified Sentinel Turret included —
      // which is what keeps the world canvas from being a maphack.
      assert.equal(report.tracks, 1, 'the one live track, and no other contact');
      assert.equal(
        Object.keys(report).some((key) => key.includes('contact')),
        false,
        'the conn view holds nothing else about contacts'
      );
    } finally {
      world.teardown();
    }
  });

  it('leaves a hull in a hold out of the water, and puts it back when it lands (#2337)', async () => {
    // docs/systems-echo.md §3, "A hull in a hold": a carried hull is not in the water, and
    // has no ears either. The server still lists it to its owner, at its carrier.
    const world = await boot({ cameraFeel: true });
    try {
      const view = world.conn as unknown as { unitHandles: Map<number, unknown> };
      const drawn = (): number[] => [...view.unitHandles.keys()];
      const canned = cannedSnapshot(360);
      const [carrier, carried] = canned.units as [OwnUnit, OwnUnit];
      const afloat = { ...canned, units: [carrier, carried], structures: [], selfEvents: [] };
      const alone = { ...afloat, units: [carrier] };
      const loaded = {
        ...afloat,
        units: [
          carrier,
          {
            ...carried,
            aboard: carrier.id,
            x: carrier.x,
            y: carrier.y,
            depth: carrier.depth,
          },
        ],
      };
      const shades = (): number[] => [
        ...(
          terrainMesh(world.gl.lastScene).geometry.getAttribute(
            VEIL_SHADE_ATTRIBUTE
          ) as BufferAttribute
        ).array,
      ];

      world.conn.applySnapshot(alone);
      world.frame(1);
      const carrierHears = shades();
      world.conn.applySnapshot(afloat);
      world.frame(1);
      assert.deepEqual(drawn(), [carrier.id, carried.id], 'the premise: both in the water');
      assert.notDeepEqual(shades(), carrierHears, 'the premise: the second hull has ears');
      world.conn.follow([carried.id]);
      assert.deepEqual(world.conn.following, [carried.id]);

      world.conn.applySnapshot(loaded);
      world.frame(1);
      assert.deepEqual(drawn(), [carrier.id], 'one model where the carrier is, its own');
      assert.deepEqual(shades(), carrierHears, 'and nothing in the hold hears');
      // docs/free-camera.md §4: carried aboard a transport ends the follow.
      assert.deepEqual(world.conn.following, [], 'nor does the camera follow it there');

      world.conn.applySnapshot(afloat);
      world.frame(1);
      assert.deepEqual(drawn(), [carrier.id, carried.id], 'landed, it is drawn again');
    } finally {
      world.teardown();
    }
  });

  it('sails a hull track as a model only while it is a live Track (#1531)', async () => {
    const world = await boot();
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      const probe = () =>
        (
          globalThis as unknown as { window: { __perspectiveProbe: () => { tracks: number } } }
        ).window.__perspectiveProbe();
      const snapshot = cannedSnapshot(2000);
      world.chart.applySnapshot(snapshot);
      world.frame(1);
      assert.equal(probe().tracks, 1, 'a live Tier-4 hull track sails as its model');

      // No new return: past the live window the track is a ghost, a
      // last-known position, and a model sitting on one would claim a
      // present tense the Echo Layer never granted.
      nowMs += LIVE_TRACK_MS + 1;
      world.frame(1);
      assert.equal(probe().tracks, 0, 'a ghosted track leaves the conn view');

      // Resolved again, but only to Classification: no heading, no model.
      nowMs += 1;
      world.chart.applySnapshot({
        ...cannedSnapshot(2001),
        contacts: snapshot.contacts.map((c) =>
          c.tier === ResolutionTier.Track && c.kind !== undefined
            ? { ...c, tier: ResolutionTier.Classification, hp: undefined, heading: undefined }
            : c
        ),
      });
      world.frame(1);
      assert.equal(probe().tracks, 0, 'a classified hull is never a model');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('stands a structure track as a model only while it is a live Track (#1539)', async () => {
    const world = await boot();
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      const probe = () =>
        (
          globalThis as unknown as { window: { __perspectiveProbe: () => { tracks: number } } }
        ).window.__perspectiveProbe();
      // The canned Sentinel Turret, resolved to Track rather than classified.
      const tracked = (tick: number) => {
        const snapshot = cannedSnapshot(tick);
        return {
          ...snapshot,
          contacts: snapshot.contacts.map((c) =>
            c.structure !== undefined ? { ...c, tier: ResolutionTier.Track } : c
          ),
        };
      };
      world.chart.applySnapshot(tracked(3000));
      world.frame(1);
      assert.equal(probe().tracks, 2, 'the Corvette and the turret, each as its model');

      nowMs += LIVE_TRACK_MS + 1;
      world.frame(1);
      assert.equal(probe().tracks, 0, 'a ghosted structure track leaves the conn view');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('rings no track with a flat outline, and draws a ghosted one not at all (#1993)', async () => {
    const world = await boot();
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      // The canned Corvette (104) and Sentinel Turret (105) as tracks, and
      // the Tier-4 torpedo (107): ordnance, with no hull and no model.
      const snapshot = cannedSnapshot(3100);
      world.chart.applySnapshot({
        ...snapshot,
        contacts: snapshot.contacts.map((c) =>
          c.structure !== undefined ? { ...c, tier: ResolutionTier.Track } : c
        ),
      });
      world.frame(1);
      const held = (world.chart as unknown as { contactSymbols: { held: Map<number, Graphics> } })
        .contactSymbols.held;
      // A threat-red stroke that closes a shape: the outline a track wore.
      // The lock brackets a fresh track flashes are open runs, and stay.
      const outlines = (id: number): number =>
        held.get(id)!.context.instructions.filter((instruction) => {
          if (instruction.action !== 'stroke') return false;
          const data = instruction.data as { style?: { color?: number }; path?: GraphicsPath };
          if (data.style?.color !== UI.threat) return false;
          const steps = (data.path?.instructions ?? []) as Array<{ action: string }>;
          return steps.some((step) => ['poly', 'circle', 'rect'].includes(step.action));
        }).length;
      for (const id of [104, 105]) {
        assert.equal(held.get(id)!.visible, true, `the premise: track ${id} has a mark`);
        assert.equal(outlines(id), 0, `no threat-red outline about track ${id}`);
      }

      // Past the live window: the model left the conn view, and nothing of
      // the hull or structure stays in the world view in its place.
      nowMs += LIVE_TRACK_MS + 1;
      world.frame(1);
      for (const id of [104, 105]) {
        assert.equal(held.get(id)!.visible, false, `ghosted track ${id} draws nothing`);
      }
      // The control: a ghosted Tier-4 return that was never a hull keeps its
      // disc on the ghost clock.
      assert.equal(held.get(107)!.visible, true, 'the torpedo still draws');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  /**
   * #2001. Since #1993 a ghosted hull or structure track draws nothing in the
   * world view, so nothing there picks it either: a right-click, a
   * Ctrl + right-click and `C` on its last-known place take the water, as on
   * empty water. A ghosted Tier 3 hull still draws its mark, and is still
   * picked: the control.
   */
  it('picks no ghosted hull track with a click or a key the world view does not draw', async () => {
    const world = await boot();
    let nowMs = 100_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      corvette.depth = 300;
      corvette.pressureRating = 3;
      snapshot.units = [corvette];
      const track = snapshot.contacts.find((c) => c.id === 104)!; // a Tier 4 Corvette
      const classified = snapshot.contacts.find((c) => c.id === 103)!; // a Tier 3 Cruiser
      track.depth = 2200;
      const held = (world.chart as unknown as { contactSymbols: { held: Map<number, Graphics> } })
        .contactSymbols.held;
      // A camera still easing onto the focus would re-aim on its own.
      world.conn.setReducedMotion(true);

      const picked = (
        on: { id: number; x: number; y: number; depth?: number },
        ghosted: boolean
      ): { attack: unknown; move: boolean; launch: unknown; charge: unknown } => {
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
        world.frame(1);
        selectHull(world, corvette);
        world.chart.focusOn(on.x, on.y);
        world.frame(2);
        const at = world.conn.projectPoint(on.x, on.y, on.depth ?? null);
        assert.ok(at.visible, 'the camera is looking at the contact');
        // The pointer rests on it while it ghosts, with no snapshot between:
        // the charge's aim is cached on the pointer and the snapshot.
        world.app.canvas.dispatch('pointermove', { clientX: at.x, clientY: at.y, buttons: 0 });
        world.frame(1);
        if (ghosted) {
          nowMs += LIVE_TRACK_MS + 1;
          world.frame(1);
        }
        const drawn = held.get(on.id)!.visible;
        const click = (ctrlKey: boolean): void => {
          for (const type of ['pointerdown', 'pointerup']) {
            world.app.canvas.dispatch(type, {
              button: 2,
              pointerId: 1,
              pointerType: 'mouse',
              clientX: at.x,
              clientY: at.y,
              shiftKey: false,
              ctrlKey,
              metaKey: false,
            });
          }
        };
        world.log.calls.length = 0;
        click(false);
        click(true);
        dispatchWindow('keydown', { code: 'KeyC' });
        dispatchWindow('keyup', { code: 'KeyC' });
        world.frame(1);
        assert.equal(
          drawn,
          !ghosted || on.id !== 104,
          `contact ${on.id} draws as the premise says`
        );
        return {
          attack: world.log.first('onAttackOrder')?.[1],
          move: world.log.first('onMoveOrder') !== undefined,
          launch: world.log.first('onLaunchTorpedo')?.[1],
          charge: world.log.first('onDepthCharge')?.[1],
        };
      };

      assert.deepEqual(
        picked(track, false),
        { attack: 104, move: false, launch: 104, charge: 2200 },
        'a live track is picked by all three'
      );
      assert.deepEqual(
        picked(track, true),
        { attack: undefined, move: true, launch: undefined, charge: 1000 },
        'a ghosted track is picked by none: the right-click moves, the band station holds'
      );
      assert.deepEqual(
        picked(classified, true),
        { attack: 103, move: false, launch: 103, charge: 2000 },
        'a ghosted Tier 3 hull still draws its mark, and is still picked'
      );
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('lets the ground go cold where nothing of the fleet is listening (#472)', async () => {
    const world = await boot();
    try {
      world.frame(3);
      loneListener(world);

      const ground = terrainMesh(world.gl.lastScene);
      const shades = ground.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
      assert.equal(
        shades.count,
        (ground.geometry.getAttribute('position') as BufferAttribute).count,
        'the veil rides the ground it is drawn on, one shade per vertex'
      );

      // §4.5's claim is that the water reads as held where an ear reaches and
      // cold where none does — so the corner the one hull has nothing in must
      // be darker than the water it is standing in, and neither may be black.
      const held = shadeAt(ground, shades, 800, 900);
      const cold = shadeAt(ground, shades, COLS * CELL_M - 200, COLS * CELL_M - 200);
      assert.ok(held > cold, `held water ${held} is brighter than cold water ${cold}`);
      assert.ok(cold > 0, 'the chart is drained, never unexplored black (§5)');

      // In display terms (#1536): every vertex is `veilShade` at some amount,
      // the floor's own proportions between the channels and never past it.
      // A linear shade breaks both, its red near 0.07 at the floor.
      let deepest = 0;
      for (let i = 0; i < shades.count; i++) {
        const k = (1 - shades.getX(i)) / (1 - VEIL_FLOOR_RGB.r);
        assert.ok(Math.abs((1 - shades.getY(i)) / (1 - VEIL_FLOOR_RGB.g) - k) < 1e-6);
        assert.ok(Math.abs((1 - shades.getZ(i)) / (1 - VEIL_FLOOR_RGB.b) - k) < 1e-6);
        assert.ok(k <= 1 + 1e-6, `vertex ${i} drains past the floor`);
        deepest = Math.max(deepest, k);
      }
      assert.ok(deepest > 0.25, `the cold corner is in the veil (${deepest})`);
      assert.ok(readsDisplayVeil(ground.material as MeshBasicMaterial));

      // The embers take a plain drain, the ground's mean in all three
      // channels, drained in display terms too: never below the floor's mean.
      let embers: Points | null = null;
      world.gl.lastScene?.traverse((object) => {
        if (object instanceof Points && object.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE)) {
          if (object.geometry.getAttribute('aPlume') === undefined) embers = object;
        }
      });
      assert.ok(embers !== null, 'the embers carry the veil');
      const lit = embers as Points;
      assert.ok(readsDisplayVeil(lit.material as MeshBasicMaterial));
      const emberVeil = lit.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
      const floorMean = (VEIL_FLOOR_RGB.r + VEIL_FLOOR_RGB.g + VEIL_FLOOR_RGB.b) / 3;
      for (let i = 0; i < emberVeil.count; i++) {
        assert.equal(emberVeil.getX(i), emberVeil.getZ(i), 'a drain, not a tint');
        assert.ok(emberVeil.getX(i) >= floorMean - 1e-6 && emberVeil.getX(i) <= 1);
      }

      // Gate 6: a vertex attribute on a mesh that was already there. The veil
      // spends no draw call and no triangle, which is why it can be a
      // full-map effect at all.
      const calls = world.gl.ledger.calls;
      const triangles = world.gl.ledger.triangles;
      world.conn.setVeilIntensity(0);
      world.frame(2);
      assert.equal(world.gl.ledger.calls, calls, 'the veil costs the frame no draw call');
      assert.equal(world.gl.ledger.triangles, triangles, 'and no triangle');

      // And off is off: a player who turned it down gets the chart back
      // whole, because it never held anything back from them.
      assert.equal(shadeAt(ground, shades, COLS * CELL_M - 200, COLS * CELL_M - 200), 1);
      assert.equal(shadeAt(ground, shades, 800, 900), 1);
    } finally {
      world.teardown();
    }
  });

  it("turns a passage's roof to glass over an own hull, and only then (#1105)", async () => {
    const world = await boot();
    try {
      world.frame(2);
      // The canned passage: rows 5–6, columns 12–13, ceiling 1,600 m.
      const roofs = (): Mesh[] => {
        const found: Mesh[] = [];
        world.gl.lastScene?.traverse((object) => {
          if (!(object instanceof Mesh)) return;
          const geometry = object.geometry;
          if (geometry.getAttribute('color') === undefined) return;
          if (isGround(object)) return;
          found.push(object);
        });
        return found;
      };
      const material = () => roofs()[0]!.material as MeshBasicMaterial;
      const opacity = () => material().opacity;
      assert.equal(roofs().length, 1, 'one passage, one roof');
      // Stone as its vertex colour, the veil beside it in display terms (#1536).
      assert.ok(roofs()[0]!.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) !== undefined);
      assert.ok(readsDisplayVeil(material()), 'the roof takes the veil after the output transform');
      assert.equal(opacity(), 1, 'closed while no own hull is under it');
      // Low blends its stone whether it is open or not, so a roof turning to
      // glass never changes its program there (#1829).
      assert.equal(material().transparent, true, 'Low blends closed stone, as it always has');
      const lowVersion = material().version;

      // The same passage is on the scope, as a route stroked in rung 5's ink.
      const scope = (world.chart as unknown as { minimapTerrainG: Graphics }).minimapTerrainG;
      const routed = scope.context.instructions.some((instruction) => {
        if (instruction.action !== 'stroke') return false;
        const style = (instruction.data as { style: { color: number; alpha: number } }).style;
        return style.color === UI.accent && style.alpha === FURNITURE_OUTLINE_ALPHA.tunnelRoute;
      });
      assert.ok(routed, 'the scope strokes the passage route');

      const snapshot = cannedSnapshot(400);
      const [lead, ...rest] = snapshot.units;
      const at = (x: number, y: number, depth: number) => {
        world.conn.applySnapshot({ ...snapshot, units: [{ ...lead!, x, y, depth }, ...rest] });
        world.frame(1);
      };
      at(3250, 1500, 2000);
      assert.equal(opacity(), ROOF_OPEN_OPACITY, 'glass with a hull inside');
      assert.equal(material().depthWrite, false, 'and glass writes no depth');
      assert.ok(!takesMarksBack(material()), 'so a lamp under it keeps its mark (#2321)');
      at(2250, 1500, 2000);
      assert.equal(opacity(), 1, 'stone again once it leaves');
      assert.equal(material().depthWrite, true, 'and stone writes it again');
      assert.ok(takesMarksBack(material()), 'and takes back the marks of what it hides (#2321)');
      assert.equal(material().transparent, true, 'Low still blends it');
      assert.equal(material().version, lowVersion, 'and never asked for another program');
      assert.equal(material().blending, NormalBlending, 'on the blend Low always drew it with');

      // Under High stone is opaque, so the world pass writes the water's share
      // of it into alpha (#1829), and only glass blends: each switch is a new
      // program, which the material's version asks for.
      // A quality change rebuilds the roofs, and High's scene graph is not the
      // one the finder above walks: read the view's own roof.
      const probes = (
        globalThis as unknown as { window: { __perspectiveQuality: (q: 'high') => string } }
      ).window;
      assert.equal(probes.__perspectiveQuality('high'), 'high');
      world.frame(2);
      const view = world.conn as unknown as { roofs: { material: MeshBasicMaterial }[] };
      assert.equal(view.roofs.length, 1, 'High rebuilt the one roof');
      const stone = () => view.roofs[0]!.material;
      assert.equal(stone().transparent, false, 'High draws closed stone opaque');
      const highVersion = stone().version;
      at(3250, 1500, 2000);
      assert.equal(stone().opacity, ROOF_OPEN_OPACITY, 'glass under High too');
      assert.equal(stone().transparent, true, 'and glass blends');
      assert.ok(stone().version > highVersion, 'a program change, asked for');
      // And the water still reaches what the glass covers (#1832). The
      // composite adds the water by what alpha lost, so a pixel of glass over
      // a hull gives the water each layer's swim by its coverage: the glass's
      // own share as well as the hull's behind it. Three's usual blend writes
      // the glass's coverage into alpha, never what of it survived, and its
      // share drew black. The fog chunk leaves a constant-blended fragment's
      // alpha as its coverage times what survived (water.ts).
      const swim = 0.5;
      const behind = 0.8;
      const glassAlpha = (material: MeshBasicMaterial) =>
        SWIM_COVERAGE_DEFINE in (material.defines ?? {})
          ? material.opacity * (1 - swim)
          : material.opacity;
      const pixel = blendOverOpaque(stone(), glassAlpha(stone()), 1 - behind);
      assert.ok(
        Math.abs(pixel.cover - ROOF_OPEN_OPACITY) < 1e-9,
        `the glass still covers by its opacity: ${pixel.cover}`
      );
      const owed = ROOF_OPEN_OPACITY * swim + (1 - ROOF_OPEN_OPACITY) * behind;
      assert.ok(
        Math.abs(pixel.water - owed) < 1e-9,
        `the water takes ${pixel.water} of the pixel, owed ${owed}`
      );
      const glassVersion = stone().version;
      at(2250, 1500, 2000);
      assert.equal(stone().transparent, false, 'opaque stone again once it leaves');
      assert.ok(stone().version > glassVersion, 'and asked for again');
      // Opaque only on three's usual blend: a custom one drops `OPAQUE`, and
      // with it the stone's alpha write (#1829).
      assert.equal(stone().blending, NormalBlending, 'stone takes the usual blend back');
      assert.ok(!(SWIM_COVERAGE_DEFINE in (stone().defines ?? {})), 'and its alpha is the fog’s');
    } finally {
      world.teardown();
    }
  });

  it('lets nothing solid on the canvas stand over a lamp that has marked, at either quality (#2321)', async () => {
    // docs/art-direction.md, "Lamp halo — SPEC", Composite: a hidden lamp marks
    // nothing. Whatever can hide one draws before the lamps, which stand last of
    // the opaque (rosterBatches.test.mjs), or takes back the marks it covers.
    const world = await boot();
    try {
      const view = world.conn as unknown as {
        roofs: { mesh: Mesh }[];
        unitHandles: Map<number, { mesh: Mesh }>;
        structureHandles: Map<number, { mesh: Mesh }>;
        trackHandles: Map<number, { mesh: Mesh }>;
      };
      const probes = (
        globalThis as unknown as { window: { __perspectiveQuality: (q: string) => string } }
      ).window;
      const snapshot = cannedSnapshot(400);
      const [lead, ...rest] = snapshot.units;
      const lampsAt = (x: number) =>
        world.conn.applySnapshot({
          ...snapshot,
          units: [{ ...lead!, x, y: 1500, depth: 2000, silentRunning: true }, ...rest],
        });
      for (const quality of ['low', 'high']) {
        assert.equal(probes.__perspectiveQuality(quality), quality);
        for (const [x, roof] of [
          [2250, 'closed'],
          [3250, 'glass'],
        ] as const) {
          lampsAt(x);
          world.frame(2);
          // No model decodes under node, so every entity wears its flat sprite.
          const sprites = [view.unitHandles, view.structureHandles, view.trackHandles].flatMap(
            (handles) => [...handles.values()].map(({ mesh }) => mesh)
          );
          // What the view draws on the canvas: Low's one pass, High's tactical.
          const canvas = world.gl.frameDraws
            .filter((_, i) => world.gl.frameTargets[i] === null)
            .flat()
            .filter((object) => object instanceof Mesh);
          for (const object of canvas) {
            const material = object.material as Material;
            const sprite = sprites.includes(object);
            const label = `${quality}, ${roof} roof: ${sprite ? 'a sprite' : object.name || material.type}`;
            // Blended, and hiding what it covers: stone, or a hull's map at full strength.
            const hides = material.depthWrite || (sprite && material.opacity === 1);
            if (!material.transparent)
              assert.ok(object.renderOrder < LAMP_ORDER, `${label} draws among the lamps`);
            else if (hides)
              assert.ok(takesMarksBack(material), `${label} hides a lamp and leaves its mark`);
            else assert.ok(!takesMarksBack(material), `${label} takes the mark of a lamp it shows`);
            // The quad round a hull is clear, and a lamp seen through it keeps its mark.
            if (sprite && hides)
              assert.ok(material.alphaTest > 0, `${label} takes marks with its clear margin`);
          }
          // The positive controls: Low's canvas draws the ground and the roof, High's neither,
          // and both draw sprites at full strength beside a silent hull's dimmed one.
          assert.equal(canvas.some(isGround), quality === 'low', quality);
          assert.equal(canvas.includes(view.roofs[0]!.mesh), quality === 'low', quality);
          const strengths = canvas
            .filter((object) => sprites.includes(object))
            .map((object) => (object.material as Material).opacity);
          assert.ok(strengths.includes(1) && strengths.some((o) => o < 1), `${strengths}`);
        }
      }
    } finally {
      world.teardown();
    }
  });

  it('never dims a thing the player earned (#472)', async () => {
    // Held still, from boot: three things on the wall clock change the
    // chart with the veil untouched. A contact's mark fades in over 250 to
    // 500 ms of it and its scope return over 150 to 400, and a hull track
    // ghosts 400 ms after it was last heard (`LIVE_TRACK_S`). A slow runner
    // crossing any edge between the two readings below moved the count
    // (#2019), and no one frozen moment is past both fades and inside the
    // live window. So the clock steps past the fades and the contacts are
    // heard again, which keeps when each arrived and renews when each was
    // last heard: every earned mark is whole and live in both readings.
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const world = await boot().catch((error: unknown) => {
      clock.mock.restore();
      throw error;
    });
    try {
      now += 600;
      world.chart.applySnapshot(cannedSnapshot());
      world.frame(3);
      loneListener(world);
      const { modelTracks } = world.chart as unknown as { modelTracks: unknown[] };
      assert.ok(modelTracks.length > 0, 'a live hull track is modelled before the veil moves');

      // The own force is drawn at full fidelity whatever the water around it
      // is doing (docs/graphics-standards.md gate 5): the veil is a statement
      // about listening, and a hull of the player's own is not in question.
      const scene = world.gl.lastScene;
      assert.ok(scene !== null, 'the conn rendered at least once');
      const opaque: number[] = [];
      scene.traverse((object) => {
        const material = (object as { material?: { opacity?: number; vertexColors?: boolean } })
          .material;
        if (material?.opacity === undefined) return;
        if (object === terrainMesh(scene)) return;
        opaque.push(material.opacity);
      });
      assert.ok(opaque.length > 0, 'the fleet and the dressing are in the scene');

      // The chart painter is the one that draws every mark the player earned,
      // and it has no idea the veil exists. Wiring it in later would be the
      // regression this holds against: a contact resolved by the server is
      // drawn at full strength through any amount of veil.
      const before = drawInstructions(world.app.stage);
      world.conn.setVeilIntensity(0);
      world.frame(2);
      assert.equal(
        drawInstructions(world.app.stage),
        before,
        'no mark, ring or reading changes with the veil'
      );
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('prices the composited frame as two halves, per station (#286)', async () => {
    const world = await boot();
    try {
      const probes = (
        globalThis as unknown as {
          window: {
            __perspectiveProbe?: () => Record<string, unknown>;
            __perspectiveStation?: (label?: string) => Record<string, unknown>;
          };
        }
      ).window;
      assert.ok(probes.__perspectiveStation !== undefined, 'the station boundary is exposed');
      const probe = probes.__perspectiveProbe!;
      const station = probes.__perspectiveStation!;

      world.frame(6);
      const closed = station('marquee');
      assert.equal(closed.station, null, 'the boot station was never named');
      // Six overlay ticks in, none after: the pair is what makes the zeroes
      // below a reset rather than a station that never ran.
      assert.equal(closed.overlayFrames, 6, 'and it closes holding the frames it drew');

      const opened = probe();
      assert.equal(opened.station, 'marquee', 'the new station carries its label');
      // The regression this exists for: a worst case that survived a station
      // boundary reported the loading hitch at every station of the drive.
      assert.equal(opened.worstFrameMs, 0, 'and no worst case from the station before it');
      assert.equal(opened.avgFrameMs, 0, 'nor an average');
      assert.equal(opened.stationFrames, 0, 'nor a frame count');
      assert.equal(opened.overlayFrames, 0, 'nor the overlay half of one');

      world.frame(5);
      const held = probe();
      // Both counts are exact. An interval is dropped only when the page went
      // hidden across it, never for its size, so a slow runner cannot lose one.
      assert.equal(held.overlayFrames, 5, 'every overlay tick reported into the conn probe');
      assert.equal(held.stationFrames, 5, 'and the station counted every one of its own frames');
      assert.equal(held.station, 'marquee', 'and stayed at the station across them');

      // Two painters, two numbers. Both halves are timed inside a call, so
      // both are present and neither is the other; what is asserted is that
      // the probe reports them separately at all, because a drive that reads
      // one number cannot choose which half to optimise.
      for (const key of ['avgConnMs', 'worstConnMs', 'avgOverlayMs', 'worstOverlayMs', 'fps']) {
        assert.equal(typeof held[key], 'number', `${key} is reported`);
      }
      // The worst frame comes back split (#2150): its sections are the
      // frame's, from the first to the last, and sum to the frame.
      const worst = held.worstConn as {
        ms: number;
        parts: Record<string, number>;
        added: Record<string, number>;
      };
      assert.equal(worst.ms, held.worstConnMs, 'the split is of the worst frame');
      assert.deepEqual(
        Object.keys(worst.parts),
        ['setup', 'decor', 'scene', 'prep', 'world', 'halo', 'split'],
        'every section of a Low frame, in order'
      );
      const sum = Object.values(worst.parts).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - worst.ms) < 0.05, `its sections sum to it: ${sum} of ${worst.ms}`);
      assert.deepEqual(Object.keys(worst.added), ['programs', 'textures', 'geometries']);
      assert.equal(opened.worstConn, null, 'and a new station inherits none');
    } finally {
      world.teardown();
    }
  });

  it('counts a frame whole, every pass summed, and only that frame (gate 6, #1001)', async () => {
    const world = await boot();
    try {
      const probe = (
        globalThis as unknown as { window: { __perspectiveProbe: () => Record<string, unknown> } }
      ).window.__perspectiveProbe;
      const split = (
        globalThis as unknown as { window: { __perspectiveSplit: (on: boolean) => string } }
      ).window.__perspectiveSplit;
      // With the chromatic split off, the frame is the canvas pass alone.
      assert.equal(split(false), 'off');
      world.frame(3);
      const one = probe();
      assert.deepEqual(one.passes, ['canvas']);
      assert.equal(
        one.drawCalls,
        world.gl.ledger.calls,
        "a one-pass frame reads that pass's calls"
      );
      assert.equal(one.triangles, world.gl.ledger.triangles);
      world.frame(5);
      // The view resets once a frame, so frames never pile up into the reading.
      assert.equal(probe().drawCalls, one.drawCalls, 'five more frames read one frame');
      // On, the split is a second render inside the frame: one full-screen
      // triangle after the canvas pass, by the same renderer.
      assert.equal(split(true), 'on');
      world.frame(2);
      const two = probe();
      assert.deepEqual(two.passes, ['canvas', 'split-copy', 'split']);
      assert.equal(two.drawCalls, (one.drawCalls as number) + 1, 'both passes are counted');
      assert.equal(two.triangles, (one.triangles as number) + 1);
      world.frame(5);
      assert.equal(probe().drawCalls, two.drawCalls, 'and five more frames still read one');
    } finally {
      world.teardown();
    }
  });

  it('turns the lamp halo on and off, says why when the view cannot draw it, and checks again after a context restore (#1001)', async () => {
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveHalo?: (on: boolean) => string;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveHalo, 'outside a production build the switch is there');
      world.frame(2);
      const off = probes.__perspectiveProbe();
      assert.equal(off.halo, 'off');
      assert.equal(off.haloBytes, 0, 'off holds nothing');
      assert.equal(off.canvasStencilBits, 8, 'the canvas carries its stencil either way');
      assert.equal(probes.__perspectiveHalo!(true), 'idle');
      world.frame(2);
      const on = probes.__perspectiveProbe();
      // The canned match draws sprites, not models, so no lamp feeds a splat:
      // the halo holds its targets and runs no pass.
      assert.equal(on.halo, 'idle');
      assert.deepEqual(on.passes, ['canvas', 'split-copy', 'split'], 'the split alone follows');
      assert.equal(on.haloCalls, 0);
      assert.equal(on.drawCalls, off.drawCalls, 'an idle halo adds no call');
      // 17.25 bytes a drawing-buffer pixel and the instance buffer (gate 6).
      const w = 1280;
      const h = 720;
      const levels = [2, 4, 8].reduce(
        (sum, d) => sum + 2 * Math.ceil(w / d) * Math.ceil(h / d) * 8,
        0
      );
      assert.equal(on.haloBytes, w * h * 12 + levels + 65_536);

      // A lost context takes the targets; a restore re-runs the check, and
      // a restored context without its stencil keeps the halo off.
      const canvas = world.gl.domElement;
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      assert.equal(probes.__perspectiveProbe().halo, 'off');
      assert.equal(probes.__perspectiveProbe().haloBytes, 0);
      world.gl.context.stencilBits = 0;
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().halo, 'unavailable: no canvas stencil');
      assert.equal(probes.__perspectiveProbe().canvasStencilBits, 0);
      world.gl.context.stencilBits = 8;
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().halo, 'idle', 'back on once it can draw');
      assert.equal(probes.__perspectiveHalo!(false), 'off');
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().halo, 'off', 'a halo asked off stays off');
      assert.equal(probes.__perspectiveProbe().haloBytes, 0);
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Partial<Probes> }).window;
    assert.equal(probes.__perspectiveHalo, undefined, 'the switch goes with the view');

    // A view without the float colour target draws no halo pass,
    // and Settings learns it: the view publishes the pass's state, keeps
    // the choice, and asks the display again only on a context restore —
    // the settings subscription re-applies the whole store on every write,
    // so a repeated ask must not allocate and read back the targets again.
    const blind = await boot();
    const checks = mock.method(LampHaloPass.prototype, 'enable');
    try {
      blind.gl.extensionNames.delete('EXT_color_buffer_float');
      const window = (globalThis as unknown as { window: Probes }).window;
      assert.equal(window.__perspectiveHalo!(true), 'unavailable: no EXT_color_buffer_float');
      assert.equal(lampHaloStatus(), 'unavailable: no EXT_color_buffer_float');
      assert.equal(checks.mock.callCount(), 1);
      window.__perspectiveHalo!(true);
      window.__perspectiveHalo!(true);
      assert.equal(checks.mock.callCount(), 1, 'a refused display is not asked on every write');
      blind.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
      blind.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(checks.mock.callCount(), 2, 'but it is asked again after a restore');
      blind.frame(2);
      const reading = window.__perspectiveProbe();
      assert.equal(reading.haloBytes, 0);
      // No halo pass; the split, which needs no float target, still runs.
      assert.deepEqual(reading.passes, ['canvas', 'split-copy', 'split']);
      assert.equal(window.__perspectiveHalo!(false), 'off');
      assert.equal(lampHaloStatus(), 'off', 'turning a refused halo off clears the note');
      assert.equal(window.__perspectiveHalo!(true), 'unavailable: no EXT_color_buffer_float');
    } finally {
      checks.mock.restore();
      blind.teardown();
    }
    assert.equal(lampHaloStatus(), 'off', 'a view that is gone has refused nothing');
  });

  it('lights the silt detail as relief at High, on the study’s ground too, and leaves Low’s ground as it was (#1801)', async () => {
    // docs/art-direction.md, "What is built at High": the lit ground takes
    // the silt detail as relief under the Lid's glow, in the free-water study
    // as in every match, and in the study the ground past the map's edge
    // carries the edge's on ("The crater from above", #1904). Low paints it
    // where it always did, and the study's Low ground stays the smooth bake it
    // was: Low does not move.
    type Probes = {
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
      __perspectiveSplit: (on: boolean) => string;
    };
    const keysOf = (pass: Iterable<Object3D>): string[] =>
      [...pass]
        .map((o) => ((o as Mesh).material as Material).customProgramCacheKey())
        .filter((key) => key.includes(':seabed-detail-'))
        .sort();
    for (const look of ['standard', 'free-water'] as const) {
      const world = await boot({ look });
      try {
        const probes = (globalThis as unknown as { window: Probes }).window;
        probes.__perspectiveSplit(false);
        world.frame(3);
        const low = keysOf(world.gl.frameDraws[0]!);
        if (look === 'standard') {
          assert.equal(low.length, 1, 'Low paints the detail into its one ground');
          assert.ok(low[0]!.endsWith(':seabed-detail-5'), low[0]);
        } else {
          assert.deepEqual(low, [], 'the study’s Low ground carries none');
        }

        assert.equal(probes.__perspectiveQuality!('high'), 'high');
        world.frame(3);
        const lit = world.gl.frameDraws.flatMap((pass) => keysOf(pass));
        const grounds = look === 'free-water' ? 2 : 1;
        assert.equal(
          lit.length,
          grounds,
          `${look}: ${grounds} ground(s) carry the detail, in one pass: the map's, and past its edge`
        );
        // The map's ground ends on the lit chain; the ground past its edge
        // takes one patch more, last, which lands it on the water (#2017).
        const relief = ':seabed-detail-5-relief-3:lit-ground-10';
        assert.ok(
          lit.some((key) => key.endsWith(relief)),
          `${look}: the map's ground, ${lit.join(', ')}`
        );
        if (look === 'free-water')
          assert.ok(
            lit.some((key) => key.endsWith(`${relief}:outer-fall-1`)),
            lit.join(', ')
          );

        assert.equal(probes.__perspectiveQuality!('low'), 'low');
        world.frame(3);
        assert.deepEqual(keysOf(world.gl.frameDraws[0]!), low, `${look}: Low again is what it was`);
      } finally {
        world.teardown();
      }
    }
  });

  it('cracks a floor that turns to basalt mid-match at High, and holds no basalt at Low (#2227)', async () => {
    // docs/art-direction.md, "Long ridges and cracked basalt": the lit ground
    // reads which floors are a Thermal Vein's from a texel a cell, so a ground
    // delta moves it with the map, and the texture goes with the lit ground.
    type Probes = { __perspectiveQuality?: (quality: 'low' | 'high') => string };
    const basaltOf = (pass: Iterable<Object3D>): DataTexture | undefined => {
      for (const object of pass) {
        const material = (object as Mesh).material as Material | undefined;
        if (!material?.customProgramCacheKey?.().includes(':seabed-detail-')) continue;
        const shader = { ...ShaderLib.basic, uniforms: {} as Record<string, { value: unknown }> };
        material.onBeforeCompile(shader as never, {} as never);
        return shader.uniforms.uGroundBasalt?.value as DataTexture | undefined;
      }
      return undefined;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      const drawn = () => world.gl.frameDraws.flatMap((pass) => [...pass]);
      world.frame(3);
      assert.equal(basaltOf(drawn()), undefined, 'Low reads none');
      assert.equal(probes.__perspectiveQuality!('high'), 'high');
      world.frame(3);
      const basalt = basaltOf(drawn());
      assert.ok(basalt, 'the lit ground reads its basalt');
      const bytes = basalt.image.data as Uint8Array;
      const index = 4 * COLS + 6;
      assert.equal(bytes[index], 0, 'silt before the delta');
      const uploads = basalt.version;
      const cells = [{ index, floorM: 2600, ceilingM: 0, biome: Biome.ThermalVein }];
      world.chart.applyGround(cells);
      world.conn.applyGround(cells);
      assert.equal(bytes[index], 255, 'and basalt after it');
      assert.ok(basalt.version > uploads, 'uploaded again');
      let freed = 0;
      basalt.addEventListener('dispose', () => freed++);
      assert.equal(probes.__perspectiveQuality!('low'), 'low');
      world.frame(3);
      assert.equal(freed, 1, 'and freed with the ground that read it');
      assert.equal(basaltOf(drawn()), undefined);
    } finally {
      world.teardown();
    }
  });

  it('lays a palette changed mid-match on the ember cloud and on High’s own lights (#1854)', async () => {
    // docs/style-neon-noir.md "Rule 5 in the colour-vision palettes": a
    // family's token is the active palette's. The ember cloud reads it on its
    // 5 Hz bucket, and High's volumes hold it in their instances, so the view
    // stands them again. The canned ground stands vent embers and nothing
    // else that is lit, so every source here is `vent-ember`.
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
    };
    const world = await boot();
    const drawn = (find: (object: Object3D) => boolean) =>
      world.gl.frameDraws.flatMap((pass) => [...pass]).find(find);
    // A token's green and blue against its red, which no level or power moves.
    const hue = (r: number, g: number, b: number) => [g / r, b / r];
    const hueOf = (token: number) => {
      const c = new Color(token);
      return hue(c.r, c.g, c.b);
    };
    const same = (got: number[], want: number[], what: string) =>
      got.forEach((v, i) =>
        assert.ok(Math.abs(v - want[i]!) < 1e-4, `${what}: ${got} for ${want}`)
      );
    const emberHue = () => {
      const cloud = drawn((object) => object.name === 'vent_embers') as Points | undefined;
      assert.ok(cloud, 'the ember cloud is drawn');
      const colors = cloud.geometry.getAttribute('color');
      // The brightest ember of this bucket: one at the foot of its flicker is black.
      let lit = 0;
      for (let i = 1; i < colors.count; i++) if (colors.getX(i) > colors.getX(lit)) lit = i;
      assert.ok(colors.getX(lit) > 0, 'an ember is lit');
      return hue(colors.getX(lit), colors.getY(lit), colors.getZ(lit));
    };
    const volumeHue = () => {
      const volumes = drawn(
        (object) => (object as Mesh).geometry?.getAttribute('aColour') !== undefined
      ) as Mesh | undefined;
      assert.ok(volumes, 'the world’s own lights scatter');
      const colour = volumes.geometry.getAttribute('aColour');
      return hue(colour.getX(0), colour.getY(0), colour.getZ(0));
    };
    const { standard, deuteranopia } = PALETTES;
    assert.notEqual(deuteranopia.worldLight.vent, standard.worldLight.vent);
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      world.frame(3);
      same(emberHue(), hueOf(standard.worldLight.vent), 'Low, standard');
      world.chart.setPalette('deuteranopia');
      world.frame(2);
      same(emberHue(), hueOf(deuteranopia.worldLight.vent), 'Low, changed mid-match');

      assert.equal(probes.__perspectiveQuality!('high'), 'high');
      world.frame(3);
      const lights = (probes.__perspectiveProbe().graphicsQuality as { worldLights: number })
        .worldLights;
      assert.ok(lights > 0);
      same(volumeHue(), hueOf(deuteranopia.worldLight.vent), 'High, stood under the palette');
      world.chart.setPalette('standard');
      world.frame(2);
      same(volumeHue(), hueOf(standard.worldLight.vent), 'High, changed mid-match');
      same(emberHue(), hueOf(standard.worldLight.vent), 'and its ember cloud');
      assert.equal(
        (probes.__perspectiveProbe().graphicsQuality as { worldLights: number }).worldLights,
        lights,
        'the same lights, stood again'
      );
    } finally {
      setActivePalette('standard');
      world.teardown();
    }
  });

  it('shades the ground under an own hull in its own shape at High, and no contact’s (#2216)', async () => {
    // docs/art-direction.md, "A hull's shadow on the ground": High draws an
    // own entity's shadow as one call of the canvas pass, a contact keeps its
    // disc (limit 2), and Low keeps every disc it had.
    type Handle = { own: boolean; cue: number; widthM: number; mesh: Mesh };
    type Inner = {
      unitHandles: Map<number, Handle>;
      structureHandles: Map<number, Handle>;
      trackHandles: Map<number, Handle>;
      cues: { shadowAt: (slot: number) => { radius: number } };
    };
    type Probes = {
      __perspectiveProbe: () => { graphicsQuality: { groundShadowTiles: number } };
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
    };
    const world = await boot();
    // Held still, or the track would age into a ghost and leave the view.
    const clock = mock.method(performance, 'now', () => 100_000);
    try {
      world.chart.applySnapshot(cannedSnapshot(2000));
      const probes = (globalThis as unknown as { window: Probes }).window;
      const inner = world.conn as unknown as Inner;
      const look = (quality: 'low' | 'high') => {
        assert.equal(probes.__perspectiveQuality!(quality), quality);
        // A track is stood on the frame that draws it, and again at a new
        // quality, so the handles are read here.
        world.frame(1);
        const own = [...inner.unitHandles.values(), ...inner.structureHandles.values()];
        const contacts = [...inner.trackHandles.values()];
        // No sprite loads here, so each is given the width its outline would.
        for (const handle of [...own, ...contacts]) handle.widthM = 60;
        world.conn.applySnapshot(cannedSnapshot());
        world.frame(3);
        const discs = (handles: Handle[]) =>
          handles.filter((handle) => inner.cues.shadowAt(handle.cue).radius > 0).length;
        return {
          held: own.length,
          own: discs(own),
          contacts: discs(contacts),
          tiles: probes.__perspectiveProbe().graphicsQuality.groundShadowTiles,
          calls: world.gl.frameDraws.map(
            (pass) => [...pass].filter((o) => o.name === 'own_ground_shadows').length
          ),
        };
      };
      const low = look('low');
      assert.ok(low.held > 0);
      assert.equal(low.own, low.held, 'Low draws a disc under every own entity');
      assert.ok(low.contacts > 0, 'and under a contact');
      assert.ok(low.tiles === 0 && low.calls.every((n) => n === 0));

      const high = look('high');
      assert.equal(high.held, low.held);
      assert.equal(high.own, 0, 'no disc under an own entity at High');
      assert.equal(high.contacts, low.contacts, 'a contact keeps its disc');
      assert.ok(high.tiles > 0, 'High lays ground tiles');
      // Each lies under its hull and turned as the hull is: its bow is the
      // plan's +X.
      let mesh: Mesh | undefined;
      world.gl.lastScene!.traverse((o) => {
        if (o.name === 'own_ground_shadows') mesh = o as Mesh;
      });
      const laid = mesh!.geometry.getAttribute('aAt');
      const turned = cannedSnapshot().units.filter((unit) => unit.heading !== 0);
      assert.ok(turned.length > 0);
      for (const unit of turned) {
        const { x, z } = inner.unitHandles.get(unit.id)!.mesh.position;
        let found = false;
        for (let i = 0; i < high.tiles; i++) {
          if (Math.hypot(laid.getX(i) - x, laid.getY(i) - z) > 0.01) continue;
          found = true;
          const off = Math.hypot(
            laid.getZ(i) - Math.cos(unit.heading),
            laid.getW(i) - Math.sin(unit.heading)
          );
          assert.ok(off < 1e-5, `unit ${unit.id} heads ${unit.heading}`);
        }
        assert.ok(found, `unit ${unit.id} has a shadow under it`);
      }
      assert.equal(
        high.calls.reduce((a, b) => a + b, 0),
        1,
        'in one call'
      );
      assert.equal(
        world.gl.frameTargets[high.calls.indexOf(1)],
        null,
        'to the canvas, over the lit world'
      );

      assert.deepEqual(look('low'), low, 'and Low again is what it was');

      // A lost context takes the mesh's buffers with it. Kept in the scene, it
      // drew its last shadows beside the new mesh's, and at Low as well.
      const meshes = () => {
        let n = 0;
        world.gl.lastScene!.traverse((o) => (n += o.name === 'own_ground_shadows' ? 1 : 0));
        return n;
      };
      look('high');
      assert.equal(meshes(), 1);
      world.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
      assert.equal(meshes(), 0, 'a lost context leaves no shadow behind');
      world.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      assert.deepEqual(look('high'), high, 'one mesh again once restored');
      assert.equal(meshes(), 1);
      assert.deepEqual(look('low'), low);
      assert.equal(meshes(), 0);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('keeps one ember cloud however often the dressing is rebuilt (#1906)', async () => {
    // docs/style-neon-noir.md "World light": an ember draws `vent-ember` at
    // 0.55 times its flicker. A cloud a rebuild leaves behind adds on top of
    // the live one, frozen at its last bucket, so the scene holds one cloud,
    // and the one it replaced is disposed.
    const world = await boot();
    const clouds = () => {
      const found: Points[] = [];
      world.gl.lastScene!.traverse((object) => {
        if (object.name === 'vent_embers') found.push(object as Points);
      });
      return found;
    };
    try {
      world.frame(2);
      const [first] = clouds();
      assert.ok(first, 'the canned ground stands vent embers');
      let disposed = false;
      first.geometry.addEventListener('dispose', () => (disposed = true));
      // The fields and the map each re-dress the ground, as every match sends them.
      world.conn.setNodes(cannedNodes());
      world.conn.setMap('ventfront-divide');
      world.conn.setNodes(cannedNodes());
      world.frame(2);
      assert.equal(clouds().length, 1, 'one ember cloud after three rebuilds');
      assert.notEqual(clouds()[0], first, 'the cloud is the rebuild’s');
      assert.ok(disposed, 'the replaced cloud’s geometry is disposed');
    } finally {
      world.teardown();
    }
  });

  it('ends the map in open water at High, and in the wall it always had at Low (#2374)', async () => {
    // docs/art-direction.md, "The water is a medium": "The wall under a map's
    // edge is that water too". Low does not move (graphics-standards.md gate 6).
    type Probes = { __perspectiveQuality?: (quality: 'low' | 'high') => string };
    const world = await boot();
    try {
      const quality = (globalThis as unknown as { window: Probes }).window.__perspectiveQuality!;
      /** Every pass that draws a wall, by the pass's place in the frame and the wall's material. */
      const walls = (): string[] =>
        world.gl.frameDraws.flatMap((pass, i) =>
          [...pass].flatMap((object) => {
            const { material } = object as Mesh;
            if (Array.isArray(material) || material === undefined) return [];
            const dark =
              material instanceof MeshBasicMaterial && material.color.getHex() === 0x040a12;
            return dark || material.name === 'open-water'
              ? [`${i} ${dark ? 'dark' : 'water'}`]
              : [];
          })
        );
      quality('low');
      world.frame(3);
      assert.deepEqual(walls(), ['0 dark'], 'Low’s one pass draws its own');
      quality('high');
      world.frame(3);
      assert.deepEqual(walls(), ['0 water'], 'the world pass draws it, and no other');
      quality('low');
      world.frame(3);
      assert.deepEqual(walls(), ['0 dark'], 'and Low has its own back');
    } finally {
      world.teardown();
    }
  });

  it('draws High as a lit world pass under the tactical pass Low draws, and Low as it always did (#1801)', async () => {
    // docs/art-direction.md, "Two layers, two laws": the world layer is lit
    // at High, and the tactical layer is "unchanged at both graphics
    // qualities". graphics-standards.md gate 6: "Low does not move". Counted
    // here as passes, targets and what each pass draws; the pixels are the
    // frames in docs/screenshots/issue-1801.
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
      __perspectiveSplit: (on: boolean) => string;
    };
    const drawsOf = (gl: HeadlessWebGLRenderer) => gl.frameDraws.map((pass) => [...pass]);
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveQuality, 'outside a production build the switch is there');
      probes.__perspectiveSplit(false);
      world.frame(3);
      const low = probes.__perspectiveProbe();
      const quality = (p: Record<string, unknown>) => p.graphicsQuality as Record<string, unknown>;
      assert.deepEqual(low.passes, ['canvas'], 'Low is the canvas pass');
      assert.deepEqual(
        quality(low),
        {
          asked: 'low',
          drawn: 'low',
          targetBytes: 0,
          groundBytes: 0,
          outerGround: null,
          worldLights: 0,
          searchlights: 0,
          castBytes: 0,
          beamMotes: 0,
          groundShadowTiles: 0,
          groundShadowBytes: 0,
          frameGpuBudgetMs: 8,
          frameCallBudget: 300,
          frameTriangleBudget: 400_000,
        },
        'Low holds nothing of High’s'
      );
      const lowDraws = drawsOf(world.gl)[0]!;
      // What a draw is, to the GPU: the kind of object, and its material by
      // type, program and the two flags that pick its curve and its fog. A
      // quality change rebuilds the ground's dressing, so objects are compared
      // by this and not by identity.
      const kind = (object: Object3D): string => {
        const material = (object as Mesh).material as Material & { fog?: boolean };
        return [
          object.type,
          material.type,
          material.customProgramCacheKey(),
          material.toneMapped,
          material.fog,
          material.transparent,
        ].join('|');
      };
      const count = (draws: Object3D[]) => {
        const kinds = new Map<string, number>();
        for (const object of draws) kinds.set(kind(object), (kinds.get(kind(object)) ?? 0) + 1);
        return kinds;
      };
      const backdrop = lowDraws.find((o) => (o as Mesh).renderOrder === -1);
      assert.ok(backdrop, 'Low draws the water backdrop');

      assert.equal(probes.__perspectiveQuality!('high'), 'high');
      assert.equal(graphicsQualityStatus(), 'high', 'and Settings is told');
      world.frame(3);
      const high = probes.__perspectiveProbe();
      // The canned ground stands vent embers, which are sources of the
      // world's own at High, so their light scatters in a pass of its own.
      assert.ok((quality(high).worldLights as number) > 0, 'the ground’s own sources are lit');
      assert.deepEqual(high.passes, [
        'high-world',
        'high-scatter',
        'high-occlusion',
        'high-bloom',
        'high-composite',
        'high-tactical',
      ]);
      // The world, the scatter and the chain draw into targets: the
      // occlusion, the bloom's prefilter, three levels down and three back
      // up. The composite and the tactical pass draw to the canvas, and
      // nothing stands between the chain and the composite: a mark carries
      // no ground of its own (art-direction.md, limit 6).
      const [target, scatter, ...after] = world.gl.frameTargets;
      const chain = after.slice(0, 8);
      const rest = after.slice(8);
      assert.deepEqual(
        chain.map((t) => t?.width),
        [640, 640, 320, 160, 80, 160, 320, 640],
        'the chain is half the frame and smaller'
      );
      assert.ok(target !== null && target !== undefined, 'the world pass has a target');
      assert.equal(target.samples, 4, 'multisampled as the canvas is (HIGH_GRAPHICS.SAMPLES)');
      assert.ok(target.depthTexture, 'with the depth the composite lays on the canvas');
      assert.ok(scatter !== null && scatter !== undefined, 'the scatter pass has its own');
      assert.deepEqual([scatter.width, scatter.height], [640, 360], 'at half the frame each way');
      assert.deepEqual(rest, [null, null]);
      assert.equal(
        quality(high).targetBytes,
        1280 * 720 * 12 * 5 +
          640 * 360 * 8 +
          640 * 360 * 4 +
          (640 * 360 + 320 * 180 + 160 * 90 + 80 * 45) * 8
      );
      assert.ok((quality(high).groundBytes as number) > 0, 'the lit ground holds its pixels');

      const draws = drawsOf(world.gl);
      const [worldPass, volumes] = draws as [Object3D[], Object3D[]];
      const [composite, tactical] = draws.slice(-2) as [Object3D[], Object3D[]];
      assert.equal(draws.length, 12);
      for (const pass of draws.slice(2, 10)) assert.equal(pass.length, 1, 'one full-screen draw');
      assert.equal(volumes.length, 1, 'every source is one instanced draw');
      assert.equal(composite.length, 1, 'the composite is one full-screen draw');
      // Two layers, one draw each: nothing is lit and then drawn again.
      for (const object of worldPass) assert.ok(!tactical.includes(object), 'drawn once');
      // The world pass's fog writes what survived the swim into alpha only for
      // an opaque program (water.ts `installWaterFog`), and the composite adds
      // the water by what alpha lost. A blended draw there keeps its alpha, so
      // the water never reaches it: a closed roof 2 km off drew flat black
      // (#1829). Every draw the world pass makes with no own hull near is opaque.
      for (const object of worldPass) {
        const materials = [(object as Mesh).material].flat() as Material[];
        for (const material of materials) {
          assert.equal(
            material.transparent,
            false,
            `the world pass draws ${kind(object)} opaque, so its alpha holds the swim`
          );
        }
      }
      // The lit ground is the world's, and its survey ink the tactical layer's,
      // on the one geometry.
      const ground = worldPass.find((o) =>
        ((o as Mesh).material as Material).customProgramCacheKey().includes(':lit-ground-')
      ) as Mesh | undefined;
      assert.ok(ground, 'the world pass draws the lit ground');
      const ink = tactical.find((o) =>
        ((o as Mesh).material as Material).customProgramCacheKey().includes('-overlay')
      ) as Mesh | undefined;
      assert.ok(ink, 'the tactical pass draws the survey ink over it');
      assert.equal(ink.geometry, ground.geometry);
      assert.equal((ink.material as Material).transparent, true, 'blended over the lit ground');
      assert.equal((ink.material as Material).depthWrite, false);

      // A mark stands bare on the lit world (art-direction.md, limit 6): the
      // composite writes what its curve made of the frame's light and lays
      // the depth the tactical pass is hidden by, with no hold between the
      // two, and the water's light is summed by what each pixel lost to it.
      const sum = ((composite[0] as Mesh).material as ShaderMaterial).fragmentShader;
      assert.match(sum, /#include <colorspace_fragment>\s*gl_FragDepth = depth;/);
      assert.ok(
        sum.includes(
          'medium = ( 1.0 - clamp( world.a, 0.0, 1.0 ) ) * water + texture2D( tScatter, vUv ).rgb;'
        )
      );
      // The water is the composite's at High: the backdrop is not drawn.
      assert.ok(!worldPass.includes(backdrop) && !tactical.includes(backdrop));
      // "Unchanged at both graphics qualities", by construction: everything
      // else the tactical pass draws is a draw Low makes, in a material of the
      // kind Low makes it in. (Low's first frames also hold what expires on
      // its own, a wake or a spray, so this is a containment, not a count.)
      const lowKinds = count(lowDraws);
      for (const [made, times] of count(tactical.filter((o) => o !== ink))) {
        assert.ok(
          (lowKinds.get(made) ?? 0) >= times,
          `the tactical pass draws ${made} as Low does`
        );
      }
      // The world pass is the world layer and nothing else: the lit ground,
      // the stone over a passage, and the skirt the world ends at.
      const roofs = worldPass.filter((o) => kind(o).includes(':lit-roof-2'));
      assert.equal(roofs.length, 1, 'the canned ground has one roofed passage');
      // Low's roof, lit: the same draw, but blended, where High's is opaque
      // (#1829), and its grain painted, where High's is a slope for the light
      // (#2373). The transparent flag is the kind's last field.
      const lowRoof = kind(roofs[0]!)
        .replace(':lit-roof-2', '')
        .replace(':roof-stone-1-relief', ':roof-stone-1-paint')
        .replace(/\|false$/, '|true');
      assert.ok(lowKinds.has(lowRoof), 'Low’s roof, lit, the same but blended');
      const skirt = worldPass.filter((o) => o !== ground && !roofs.includes(o));
      assert.equal(skirt.length, 1, 'and the skirt');
      // It is the open water behind it there, and no draw of Low's (#2374).
      assert.equal(((skirt[0] as Mesh).material as Material).name, 'open-water');

      // Low again is the frame it was: the same pass, the same draws.
      assert.equal(probes.__perspectiveQuality!('low'), 'low');
      world.frame(3);
      const again = probes.__perspectiveProbe();
      assert.deepEqual(again.passes, ['canvas']);
      assert.equal(quality(again).targetBytes, 0, 'the target goes with High');
      assert.equal(quality(again).groundBytes, 0, 'and the lit ground');
      const againDraws = drawsOf(world.gl)[0]!;
      for (const object of againDraws)
        assert.equal(object.layers.mask, 1, 'back on Low’s one layer');
      // Low does not move: every draw is one Low made before High was ever
      // asked for, the unlit ground and the backdrop among them.
      for (const [made, times] of count(againDraws)) {
        assert.ok((lowKinds.get(made) ?? 0) >= times, `Low draws ${made} as it did`);
      }
      assert.ok(againDraws.includes(backdrop), 'the backdrop is Low’s water again');
      const skin = (draws: Object3D[]) => draws.find(isGround)!;
      assert.equal(kind(skin(againDraws)), kind(skin(lowDraws)), 'the ground wears its skin again');
      assert.equal(
        againDraws.filter((o) => kind(o).includes('survey-ink')).length,
        1,
        'with its ink in it, not over it'
      );

      // A lost context takes the target and keeps the choice.
      probes.__perspectiveQuality!('high');
      world.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
      assert.equal(quality(probes.__perspectiveProbe()).targetBytes, 0);
      world.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(
        quality(probes.__perspectiveProbe()).drawn,
        'high',
        'High again once it can draw'
      );
    } finally {
      world.teardown();
    }
    assert.equal(graphicsQualityStatus(), 'low', 'a view that is gone draws nothing');

    // A display without the float colour target, or without the samples,
    // stays on Low, keeps the choice and says why.
    const blind = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      blind.gl.extensionNames.delete('EXT_color_buffer_float');
      assert.equal(probes.__perspectiveQuality!('high'), 'unavailable: no EXT_color_buffer_float');
      assert.equal(graphicsQualityStatus(), 'unavailable: no EXT_color_buffer_float');
      probes.__perspectiveSplit(false);
      blind.frame(2);
      assert.deepEqual(probes.__perspectiveProbe().passes, ['canvas'], 'and draws Low');
      probes.__perspectiveQuality!('low');
      blind.gl.extensionNames.add('EXT_color_buffer_float');
      blind.gl.context.maxSamples = 1;
      assert.equal(probes.__perspectiveQuality!('high'), 'unavailable: fewer than 4 samples');
    } finally {
      blind.teardown();
    }

    // The prologue, whose masonry and arch were drawn for Low alone until #2378.
    const sorrowgate = await boot({ look: 'sorrowgate' });
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.equal(probes.__perspectiveQuality!('high'), 'high');
    } finally {
      sorrowgate.teardown();
    }
  });

  it('draws the chromatic split on every frame, and checks again after a context restore (#1003)', async () => {
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveSplit?: (on: boolean) => string;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      world.frame(2);
      const on = probes.__perspectiveProbe();
      // On from mount, with no setting: the copy is 4 bytes a drawing-buffer
      // pixel (gate 6), and the frame ends on it.
      assert.equal(on.split, 'on');
      assert.equal(on.splitBytes, 1280 * 720 * 4);
      assert.deepEqual((on.passes as string[]).slice(-2), ['split-copy', 'split']);
      const blits = world.gl.context.blits;
      world.frame(3);
      assert.equal(world.gl.context.blits - blits, 3, 'one colour copy a frame');

      // A lost context takes the copy; a restore re-runs the check, and a
      // restored context whose copy fails draws the frame without it.
      const canvas = world.gl.domElement;
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      assert.equal(probes.__perspectiveProbe().split, 'off');
      assert.equal(probes.__perspectiveProbe().splitBytes, 0);
      world.gl.context.blitError = world.gl.context.INVALID_OPERATION;
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().split, 'unavailable: the colour copy failed');
      world.frame(2);
      assert.deepEqual(probes.__perspectiveProbe().passes, ['canvas']);
      world.gl.context.blitError = 0;
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().split, 'on', 'back on once it can draw');

      // The development switch is the only way off, and a restore keeps it.
      assert.equal(probes.__perspectiveSplit!(false), 'off');
      canvas.dispatchEvent({ type: 'webglcontextlost' });
      canvas.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(probes.__perspectiveProbe().split, 'off', 'a split switched off stays off');
      world.frame(2);
      assert.deepEqual(probes.__perspectiveProbe().passes, ['canvas']);
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Partial<Probes> }).window;
    assert.equal(probes.__perspectiveSplit, undefined, 'the switch goes with the view');
  });

  it('times the frame on the GPU, every pass inside the bracket (gate 6, #1001)', async () => {
    const world = await boot({ gpu: { timer: { ns: 3_200_000, latency: 2 } } });
    try {
      const { __perspectiveProbe: probe, __perspectiveStation: station } = (
        globalThis as unknown as {
          window: {
            __perspectiveProbe: () => Record<string, unknown>;
            __perspectiveStation: (label?: string) => Record<string, unknown>;
          };
        }
      ).window;
      world.frame(4);
      station('home');
      world.frame(6);
      const held = probe();
      assert.equal(held.gpuTimer, 'timing');
      // Six frames into the station, a result two frames late: the first
      // three have landed, and each read exactly what the frame cost.
      assert.equal(held.gpuFrames, 3);
      assert.equal(held.avgGpuMs, 3.2);
      assert.equal(held.worstGpuMs, 3.2);
      assert.equal(held.gpuDropped, 0);
      assert.equal(world.gl.timedPasses, world.gl.passes, 'no pass was drawn outside the timer');
      assert.ok(world.gl.passes >= 10, 'and the frames above were drawn');
      // A fresh station starts from nothing rather than from the last reading.
      station('close');
      const opened = probe();
      assert.equal(opened.gpuFrames, 0);
      assert.equal(opened.avgGpuMs, null, 'no reading is null, never a zero');
      // What was shaded: the stub window's ratio of 1, on a 1280 × 720 host.
      assert.equal(held.pixelRatio, 1);
      assert.deepEqual(held.drawingBuffer, { width: 1280, height: 720 });
    } finally {
      world.teardown();
    }
    assert.equal(world.gl.context.live, 0, 'every query went with the view');
  });

  it('says why there is no GPU reading, and shades at the capped pixel ratio', async () => {
    for (const [gpu, state] of [
      [{}, 'unavailable'],
      [{ timer: { ns: 700, latency: 0 }, rendererName: 'SwiftShader driver' }, 'software'],
    ] as const) {
      const world = await boot({ gpu });
      try {
        world.frame(4);
        const reading = (
          globalThis as unknown as { window: { __perspectiveProbe: () => Record<string, unknown> } }
        ).window.__perspectiveProbe();
        assert.equal(reading.gpuTimer, state);
        assert.equal(reading.avgGpuMs, null);
        assert.equal(reading.gpuFrames, 0);
        assert.equal(world.gl.context.live, 0, `${state}: no query was made`);
      } finally {
        world.teardown();
      }
    }
    // A 2× display is held to gate 6's 1.5, and the drawing buffer follows.
    const stub = globalThis as unknown as { window: { devicePixelRatio: number } };
    stub.window.devicePixelRatio = 2;
    try {
      const world = await boot();
      try {
        const reading = (
          globalThis as unknown as { window: { __perspectiveProbe: () => Record<string, unknown> } }
        ).window.__perspectiveProbe();
        assert.equal(reading.pixelRatio, 1.5);
        assert.deepEqual(reading.drawingBuffer, { width: 1920, height: 1080 });
      } finally {
        world.teardown();
      }
    } finally {
      stub.window.devicePixelRatio = 1;
    }
  });

  it('prices a stall the page stayed visible through, and drops only a hidden gap (#286)', async () => {
    const world = await boot();
    // Skewed rather than stopped: the real clock still advances underneath, so
    // every interval stays positive and only the jump is the test's.
    const real = performance.now.bind(performance);
    let skew = 0;
    const clock = mock.method(performance, 'now', () => real() + skew);
    const doc = globalThis as unknown as { document: { hidden?: boolean } };
    try {
      const station = (
        globalThis as unknown as {
          window: { __perspectiveStation: (label?: string) => Record<string, number> };
        }
      ).window.__perspectiveStation;

      world.frame(2);
      station('stall');
      world.frame(2);
      skew += 3000;
      world.frame(2);
      const stalled = station('hidden');
      // The regression: a guard on the interval's *size* dropped this frame,
      // and on the first real-GPU drive a three-second freeze in plain view
      // read back as a station whose worst frame was 17.7 ms.
      assert.equal(stalled.stationFrames, 4, 'the stalled frame is still a frame');
      assert.ok(
        stalled.worstFrameMs! >= 3000,
        `and it is the station's worst, saw ${stalled.worstFrameMs}`
      );

      world.frame(1);
      doc.document.hidden = true;
      skew += 3000;
      world.frame(1);
      doc.document.hidden = false;
      world.frame(1);
      const hidden = station();
      assert.equal(hidden.stationFrames, 2, 'a gap the page spent hidden is not a frame');
      assert.ok(hidden.worstFrameMs! < 3000, `and is never the worst, saw ${hidden.worstFrameMs}`);
    } finally {
      clock.mock.restore();
      delete doc.document.hidden;
      world.teardown();
    }
  });

  it('takes the probes down with the view', async () => {
    const world = await boot();
    world.frame(2);
    const probes = globalThis as unknown as {
      window: {
        __perspectiveProbe?: unknown;
        __perspectiveStation?: unknown;
        __perspectiveLamps?: () => { units: unknown[]; structures: unknown[] };
      };
    };
    // Outside a production build gate 3's lamp reading comes up with the rest.
    const lamps = probes.window.__perspectiveLamps?.();
    assert.ok(lamps && Array.isArray(lamps.units) && Array.isArray(lamps.structures));
    world.teardown();
    assert.equal(probes.window.__perspectiveProbe, undefined, 'the reading went with it');
    assert.equal(probes.window.__perspectiveStation, undefined, 'and so did the boundary');
    assert.equal(probes.window.__perspectiveLamps, undefined, 'and the lamp reading');
  });

  it('is the only opinion about where the water is: project and resolve round-trip', async () => {
    const world = await boot();
    try {
      world.frame(3);
      // A point on the ground, projected to the screen and read back off it.
      // The two directions are what the chart uses to place every mark and to
      // interpret every click; if they ever disagree the marks drift off the
      // hulls they caption.
      const target = { x: 1800, y: 1700 };
      const depth = world.conn.seabedDepthAt(target.x, target.y);
      const projected = world.conn.projectPoint(target.x, target.y, depth);
      assert.ok(projected.visible, 'a point in the middle of the map is on screen');
      assert.ok(projected.pxPerM > 0, 'and has a positive local scale');

      const resolved = world.conn.resolveGround(projected.x, projected.y);
      assert.ok(
        Math.hypot(resolved.x - target.x, resolved.y - target.y) < CELL_M,
        `round-trip landed within a cell: ${JSON.stringify(resolved)} vs ${JSON.stringify(target)}`
      );
    } finally {
      world.teardown();
    }
  });

  it('follows the viewport when the window changes shape', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const centre = { x: 2000, y: 2000 };
      const before = world.conn.projectPoint(centre.x, centre.y, null);

      // A layout change: the shell hands both canvases a new box, and the
      // conn view learns about it through its ResizeObserver.
      world.connHost.clientWidth = 800;
      world.connHost.clientHeight = 1200;
      world.chartHost.clientWidth = 800;
      world.chartHost.clientHeight = 1200;
      world.app.resize(800, 1200);
      fireResizeObservers();
      world.frame(3);

      const after = world.conn.projectPoint(centre.x, centre.y, null);
      assert.ok(after.visible, 'the point is still on screen in the new shape');
      assert.notDeepEqual(
        { x: Math.round(before.x), y: Math.round(before.y) },
        { x: Math.round(after.x), y: Math.round(after.y) },
        'the projection moved with the viewport rather than staying on the old aspect'
      );
      assert.equal(world.conn.groundQuad().length, 4, 'the ground footprint is still a quad');
      assert.ok(drawInstructions(world.app.stage) > 0, 'and the chart redrew into the new box');
    } finally {
      world.teardown();
    }
  });

  it('degrades to a chart-only client when WebGL is unavailable', async () => {
    // The one path that has always been unreachable in a screenshot review,
    // because a machine that can take the screenshot has a GPU.
    const world = await boot({ webgl: false });
    try {
      world.frame(5);
      assert.equal(world.gl.ledger.frames, 0, 'nothing was rendered — there was nothing to render');
      // The chart still draws, and still asks the conn where things are; the
      // conn answers with its no-context fallbacks rather than throwing.
      assert.ok(drawInstructions(world.app.stage) > 0, 'the HUD is still on screen');
      assert.deepEqual(
        world.conn.resolveGround(640, 360),
        { x: 0, y: 0 },
        'a click resolves to the documented fallback rather than to an exception'
      );
    } finally {
      world.teardown();
    }
  });
});

describe('renderer smoke test: the water', () => {
  /** Every Points cloud in the conn scene, by how it is built: the snow sizes
   * its motes, the fauna stipple offsets its dots from an anchor, and the
   * embers carry neither. */
  function clouds(scene: Scene | null): {
    embers: Points | null;
    snow: Points | null;
    stipple: Points[];
  } {
    assert.ok(scene !== null, 'the conn rendered at least once');
    let embers: Points | null = null;
    let snow: Points | null = null;
    const stipple: Points[] = [];
    scene.traverse((object) => {
      if (!(object instanceof Points)) return;
      if (object.geometry.getAttribute('snowSize') !== undefined) snow = object;
      else if (object.geometry.getAttribute('aDot') !== undefined) stipple.push(object);
      else embers = object;
    });
    return { embers, snow, stipple };
  }

  it('draws the medium where there is no geometry, on two draw calls', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const scene = world.gl.lastScene;
      const { embers, snow } = clouds(scene);
      assert.ok(snow !== null, 'marine snow is in the scene');

      // The backdrop is the term that removes the horizon, and it has to draw
      // before everything and write no depth or it would be an occluder.
      assert.ok(scene !== null);
      const backdrop = scene.children.find(
        (child) => child instanceof Mesh && child.renderOrder === -1
      ) as Mesh | undefined;
      assert.ok(backdrop !== undefined, 'the backdrop is in the scene');
      const material = backdrop.material as { depthTest: boolean; depthWrite: boolean };
      assert.equal(material.depthTest, false, 'the backdrop never occludes');
      assert.equal(material.depthWrite, false);
      assert.equal(backdrop.frustumCulled, false, 'a clip-space quad has no world bounds');

      // The embers are the one thing in the scene the fog chunk must not
      // touch: they are additive, and mixing an additive fragment toward the
      // water colour makes a distant vent brighter the murkier the water is.
      assert.ok(embers !== null, 'the vent embers are in the scene');
      assert.equal(
        (embers as unknown as { material: { fog: boolean } }).material.fog,
        false,
        'an emitter loses light to the swim and gains none'
      );
    } finally {
      world.teardown();
    }
  });

  it('draws public life as stipple in the water, on one draw per kind (#867)', async () => {
    const world = await boot();
    try {
      world.frame(3);
      const { stipple } = clouds(world.gl.lastScene);
      // docs/map-visuals.md §8: the canned match's two fields and two shoals
      // reach the conn view from the public layers, and cost two draws.
      assert.equal(stipple.length, 2, 'one Points per kind');
      for (const cloud of stipple) {
        assert.ok(cloud.visible && cloud.geometry.drawRange.count > 0, 'each kind has dots');
      }
      const withLife = world.gl.ledger.calls;

      // A sea with no public life in it draws neither, and the frame is two
      // calls lighter for it — the cost is the stipple's and nothing else's.
      const blank = cannedSnapshot(500);
      blank.shoals = [];
      blank.jellies = [];
      world.chart.applySnapshot(blank);
      world.conn.applySnapshot(blank);
      world.frame(3);
      assert.equal(world.gl.ledger.calls, withLife - 2);
      assert.ok(clouds(world.gl.lastScene).stipple.every((cloud) => !cloud.visible));

      // Between matches the colony goes with the rest of the world.
      world.conn.applySnapshot(cannedSnapshot(600));
      world.conn.resetForNewMatch();
      world.frame(1);
      assert.ok(clouds(world.gl.lastScene).stipple.every((cloud) => !cloud.visible));
    } finally {
      world.teardown();
    }
  });

  it('fogs exponentially, and reaches further the further the camera pulls back', async () => {
    const world = await boot();
    try {
      world.frame(2);
      const scene = world.gl.lastScene;
      assert.ok(scene !== null);
      const fog = scene.fog as FogExp2 | null;
      assert.ok(fog instanceof FogExp2, 'the water is an exponential medium, not a linear one');

      const close = fog.density;
      world.conn.focusWorld(CELL_M * COLS * 0.5, CELL_M * COLS * 0.5, 9000);
      world.frame(2);
      assert.ok(fog.density < close, 'a longer dolly sees further into the water');

      world.conn.focusWorld(CELL_M * COLS * 0.5, CELL_M * COLS * 0.5, 600);
      world.frame(2);
      assert.ok(fog.density > close, 'a shorter one sees less');
    } finally {
      world.teardown();
    }
  });

  it('hides nothing the player earned, at any density (#836)', async () => {
    const world = await boot();
    try {
      world.frame(3);

      // The same promise §11 makes of the acoustic veil, and it is a stronger
      // one here: the water hides only *distance*, and the only things
      // distance hides are the player's own hulls and the ground they stand
      // on. Turning it down reveals; it can never withhold. The chart painter
      // — which draws every mark the player earned — has no idea the water
      // exists, and this is what holds that true.
      const before = drawInstructions(world.app.stage);
      world.conn.setWaterDensity(0);
      world.frame(2);
      assert.equal(
        drawInstructions(world.app.stage),
        before,
        'no mark, ring or reading changes with the water'
      );

      const scene = world.gl.lastScene;
      const fog = scene?.fog as FogExp2;
      assert.equal(fog.density, 0, 'at zero there is no distance term at all');
      const { snow } = clouds(scene);
      assert.equal(snow?.visible, false, 'and no cloud to draw');

      world.conn.setWaterDensity(1);
      world.frame(2);
      assert.ok(fog.density > 0, 'and it comes back');
    } finally {
      world.teardown();
    }
  });

  it('draws the free-water study on eroded cell edges, and no other look', async () => {
    // docs/free-water-slice.md §9, "Crater walls": the study's ground is the
    // eroded heightfield (perspectiveTerrain.ts `seabedDepthAtM`, eroded),
    // and the probe says so; a shipped map stands on the bilinear one. The
    // ground read is the view's own (`__perspectiveSeabedM`, what the eye
    // clears and the props stand on), asked at a point between a rock
    // centre and an open one on the canned map, where the two differ.
    const probes = () =>
      (
        globalThis as unknown as {
          window: {
            __perspectiveProbe: () => { ground: { eroded: boolean } };
            __perspectiveQuality: (quality: 'low' | 'high') => string;
            __perspectiveSeabedM: (x: number, z: number) => number;
          };
        }
      ).window;
    const terrain = cannedTerrain();
    const seed = seabedSeed(terrain);
    const rockTop = rockTopDepthM(terrain);
    // The point on the canned map where the two samples differ most: on a
    // scarp between two centres, since nothing differs at a centre.
    let x = 0;
    let z = 0;
    let plain = 0;
    let eroded = 0;
    for (let zi = 20; zi < ROWS * CELL_M; zi += 35) {
      for (let xi = 20; xi < COLS * CELL_M; xi += 35) {
        const a = seabedDepthAtM(terrain, seed, rockTop, xi, zi);
        const b = seabedDepthAtM(terrain, seed, rockTop, xi, zi, true);
        if (Math.abs(a - b) > Math.abs(plain - eroded)) [x, z, plain, eroded] = [xi, zi, a, b];
      }
    }
    assert.ok(Math.abs(plain - eroded) > 10, 'the premise: the two differ between centres');
    const shipped = await boot();
    try {
      shipped.frame(1);
      assert.equal(probes().__perspectiveProbe().ground.eroded, false);
      assert.equal(probes().__perspectiveSeabedM(x, z), plain);
    } finally {
      shipped.teardown();
    }
    const study = await boot({ look: 'free-water' });
    try {
      study.frame(1);
      assert.equal(probes().__perspectiveProbe().ground.eroded, true);
      assert.equal(probes().__perspectiveSeabedM(x, z), eroded);
      // Its mesh is the one it was accepted on, at both qualities: every square
      // split one way, where a shipped map's are split each its own (#2449).
      const oneWay = gridIndices(buildHeightGrid(terrain, seed, rockTop, true));
      for (const quality of ['low', 'high'] as const) {
        assert.equal(probes().__perspectiveQuality(quality), quality);
        study.frame(1);
        let found = 0;
        study.gl.lastScene?.traverse((object) => {
          const { geometry } = object as Mesh;
          if (geometry?.getAttribute?.(VEIL_SHADE_ATTRIBUTE) === undefined) return;
          const index = geometry.getIndex()?.array;
          if (index?.length !== oneWay.length) return;
          found++;
          assert.ok(
            oneWay.every((v, i) => v === index[i]),
            `the study's triangles moved at ${quality}`
          );
        });
        assert.ok(found > 0, `the premise: the study's ground stands at ${quality}`);
      }
    } finally {
      study.teardown();
    }
  });

  it('keeps the ground standing when the room sends the same one again (#2422)', async () => {
    // A room sends its ground on the join and as the match starts. Building it
    // holds the page, so a second build of the same ground is a freeze.
    const world = await boot();
    try {
      const mesh = () => {
        world.frame(1);
        let found: Mesh | undefined;
        world.gl.lastScene?.traverse((object) => {
          const { geometry } = object as Mesh;
          const vertices = (COLS * VERTS_PER_CELL + 1) * (ROWS * VERTS_PER_CELL + 1);
          if (geometry?.getAttribute?.(VEIL_SHADE_ATTRIBUTE)?.count === vertices) {
            found = object as Mesh;
          }
        });
        assert.ok(found !== undefined, 'the premise: a ground is drawn');
        return found;
      };
      world.conn.setTerrain(cannedTerrain());
      const first = mesh();
      world.conn.setTerrain(cannedTerrain());
      assert.equal(mesh(), first, 'the same ground is kept');
      // Everything else is built: another ground, another map, and the opening
      // ground after a mission has written on it.
      const other = cannedTerrain();
      other.floor[0] = other.floor[0]! + 100;
      world.conn.setTerrain(other);
      const second = mesh();
      assert.notEqual(second, first, 'another ground is built');
      world.conn.setMap('ventfront-divide');
      world.conn.setTerrain(other);
      const third = mesh();
      assert.notEqual(third, second, 'the same cells for another map are built');
      const [floorM, ceilingM, biome] = [other.floor[1]! + 50, other.ceiling[1]!, other.biomes[1]!];
      world.conn.applyGround([{ index: 1, floorM, ceilingM, biome }]);
      world.conn.setTerrain(other);
      assert.notEqual(mesh(), third, 'a ground written on since is built');
    } finally {
      world.teardown();
    }
  });

  it('builds the ground for Low as it is picked under a lost context, and keeps it when the room sends it again (#2427)', async () => {
    const world = await boot();
    try {
      type Probes = { __perspectiveQuality: (quality: 'low' | 'high') => string };
      const probes = (globalThis as unknown as { window: Probes }).window;
      const meshes = (perCell: number) => {
        world.frame(1);
        const found: Object3D[] = [];
        world.gl.lastScene?.traverse((object) => {
          const { geometry } = object as Mesh;
          const vertices = (COLS * perCell + 1) * (ROWS * perCell + 1);
          if (geometry?.getAttribute?.(VEIL_SHADE_ATTRIBUTE)?.count === vertices)
            found.push(object);
        });
        return found;
      };
      world.conn.setMap('kelp-labyrinth');
      assert.equal(probes.__perspectiveQuality('high'), 'high');
      assert.ok(meshes(ERODED_VERTS_PER_CELL).length > 0, "the premise: High's ground stands");
      world.gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
      world.conn.setGraphicsQuality('low');
      world.gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      assert.equal(meshes(ERODED_VERTS_PER_CELL).length, 0, "High's ground was kept at Low");
      const low = meshes(VERTS_PER_CELL);
      assert.ok(low.length > 0, "Low's ground stands");
      // The room sends the ground it sent before: a reconnection does.
      world.conn.setTerrain(cannedTerrain());
      const again = meshes(VERTS_PER_CELL);
      assert.ok(
        again.length === low.length && again.every((mesh, i) => mesh === low[i]),
        'and is not built twice'
      );
    } finally {
      world.teardown();
    }
  });

  it('draws the whole scene at the quality it reports once a lost context is back (#2427)', async () => {
    // Losing the context turns High off, so a view that asked only whether High
    // had just changed kept High's ground and props under a frame drawn at Low.
    type Probes = {
      __perspectiveProbe: () => { graphicsQuality: { drawn: string; groundBytes: number } };
    };
    // The clock is held, so no contact or hit runs out between two readings.
    const now = performance.now();
    const clock = mock.method(performance, 'now', () => now);
    const world = await boot();
    const { gl, conn } = world;
    try {
      const probe = () =>
        (globalThis as unknown as { window: Probes }).window.__perspectiveProbe().graphicsQuality;
      /** What stands in the scene: each draw by its kind, its program and its layer. */
      const standing = () => {
        world.frame(3);
        const draws: string[] = [];
        gl.lastScene!.traverse((object) => {
          const { material } = object as Mesh;
          if (material === undefined) return;
          for (const m of [material].flat()) {
            draws.push([object.type, object.layers.mask, m.customProgramCacheKey()].join('|'));
          }
        });
        return draws.sort();
      };
      const lose = () => {
        gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
        // A lost context answers null to every parameter it is asked for.
        gl.context.maxSamples = 0;
      };
      const restore = (samples = 4) => {
        gl.context.maxSamples = samples;
        gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
      };
      conn.setGraphicsQuality('high');
      const high = standing();
      conn.setGraphicsQuality('low');
      const low = standing();
      assert.notDeepEqual(low, high, 'the premise: the two qualities stand different scenes');

      const cases: [string, 'low' | 'high', () => void, string][] = [
        ['Low picked while lost', 'high', () => conn.setGraphicsQuality('low'), 'low'],
        ['High picked while lost', 'low', () => conn.setGraphicsQuality('high'), 'high'],
        ['nothing picked at High', 'high', () => {}, 'high'],
        ['nothing picked at Low', 'low', () => {}, 'low'],
        [
          'Low picked and taken back',
          'high',
          () => {
            conn.setGraphicsQuality('low');
            conn.setGraphicsQuality('high');
          },
          'high',
        ],
      ];
      for (const [when, before, change, drawn] of cases) {
        conn.setGraphicsQuality(before);
        lose();
        change();
        restore();
        assert.equal(probe().drawn, drawn, when);
        assert.deepEqual(standing(), drawn === 'high' ? high : low, when);
        assert.equal(probe().groundBytes > 0, drawn === 'high', `${when}: the lit ground's pixels`);
      }

      // The choice stands, and the context that came back cannot draw it.
      conn.setGraphicsQuality('high');
      lose();
      restore(1);
      assert.equal(probe().drawn, 'unavailable: fewer than 4 samples');
      assert.deepEqual(standing(), low, 'a restored context that refuses High');
      lose();
      restore();
      assert.equal(probe().drawn, 'high');
      assert.deepEqual(standing(), high, 'and one that takes it again');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('draws the Kelp Labyrinth and the Ventfront Divide on eroded edges at High, and no other shipped map (#2417, #2449)', async () => {
    // docs/map-visuals.md §4, their clauses. The switch is the map's id and the
    // quality, so whichever of them comes last, the mesh and the view's own
    // ground read are the same ground.
    type Probes = {
      __perspectiveQuality: (quality: 'low' | 'high') => string;
      __perspectiveProbe: () => { ground: { eroded: boolean } };
      __perspectiveSeabedM: (x: number, z: number) => number;
    };
    const probes = () => (globalThis as unknown as { window: Probes }).window;
    const terrain = cannedTerrain();
    const [seed, rockTop] = [seabedSeed(terrain), rockTopDepthM(terrain)];
    const points = Array.from({ length: 400 }, (_, i) => [
      (((i * 37) % 97) / 97) * COLS * CELL_M,
      (((i * 53) % 89) / 89) * ROWS * CELL_M,
    ]);
    const world = await boot();
    try {
      const stands = (eroded: boolean, when: string, ground = terrain) => {
        world.frame(1);
        assert.equal(probes().__perspectiveProbe().ground.eroded, eroded, when);
        const grid = buildHeightGrid(ground, seed, rockTop, eroded, false, eroded);
        for (const [x, z] of points) {
          // Coral keeps its blocks (#2227): the study's benches are not the map's.
          const want = seabedDepthAtM(ground, seed, rockTop, x!, z!, eroded, false);
          assert.equal(probes().__perspectiveSeabedM(x!, z!), want, when);
        }
        // The mesh is the same ground: its vertices a cell are the eroded grid's or the plain one's.
        const per = eroded ? ERODED_VERTS_PER_CELL : VERTS_PER_CELL;
        const vertices = (COLS * per + 1) * (ROWS * per + 1);
        let found = 0;
        let ribbed = 0;
        world.gl.lastScene?.traverse((object) => {
          const { geometry, material } = object as Mesh;
          if (geometry?.getAttribute?.(VEIL_SHADE_ATTRIBUTE)?.count !== vertices) return;
          found++;
          // Its squares are split the way that ground's are (#2449). Compared by hand: a
          // hundred thousand indices are more than an assertion can print the difference of.
          const index = geometry.getIndex()!.array;
          const want = gridIndices(grid);
          assert.ok(
            index.length === want.length && want.every((v, i) => v === index[i]),
            `${when}: its triangles`
          );
          const key = (material as Material).customProgramCacheKey();
          if (key.includes(':lit-ground-ribbed-')) ribbed++;
          if (!key.includes(':lit-ground-')) return;
          // The bake tells that program where a wall is, and tells no other.
          const { data } = (material as MeshBasicMaterial).map!.image as { data: Uint8Array };
          const marked = data.some((byte, i) => i % 4 === 3 && byte < 255);
          assert.equal(
            marked,
            eroded,
            `${when}: the lit albedo ${marked ? 'marks' : 'hides'} its walls`
          );
        });
        assert.ok(found > 0, `${when}: no mesh of ${vertices} vertices`);
        // And its walls are carved wherever its edges are worn (wallRibs.ts, #2424).
        assert.equal(ribbed, eroded ? 1 : 0, `${when}: ${ribbed} ribbed grounds`);
      };
      world.conn.setMap('kelp-labyrinth');
      stands(false, 'the Labyrinth at Low');
      assert.equal(probes().__perspectiveQuality('high'), 'high');
      stands(true, 'the Labyrinth at High');
      world.conn.setMap('abyssal-rift-corridor');
      stands(false, 'another map at High');
      world.conn.setMap('ventfront-divide');
      stands(true, 'the Divide named after its ground');
      // No map drawn so has a ground delta, and one would still be whole.
      const after = cannedTerrain();
      const index = 5 * COLS + 6;
      const [floorM, ceilingM, biome] = [after.floor[index]! + 900, 0, Biome.OpenWater];
      Object.assign(after.floor, { [index]: floorM });
      Object.assign(after.ceiling, { [index]: ceilingM });
      Object.assign(after.biomes, { [index]: biome });
      world.conn.applyGround([{ index, floorM, ceilingM, biome }]);
      stands(true, 'the Divide after a ground delta', after);
      world.conn.setTerrain(cannedTerrain());
      assert.equal(probes().__perspectiveQuality('low'), 'low');
      stands(false, 'the Divide back at Low');
    } finally {
      world.teardown();
    }
  });

  it('draws a hull beside a wall that is drawn over it, at its own depth and with its marks (#2453)', async () => {
    // docs/art-direction.md, "Camera & Projection": a wall is drawn partly over the
    // water at its foot, and a hull in there used to be lifted onto its drawn face.
    type Placed = { mesh: Mesh; model: { root: Object3D } | null; cue: number };
    type Marks = { held: Map<number, Graphics> };
    const world = await boot();
    try {
      // A cliff 1,900 m high down the middle of the map, open water east of it.
      const terrain = cannedTerrain();
      const [edgeM, depth] = [8 * CELL_M, 2570];
      const floor = terrain.floor.map((_, i) => (i % COLS < 8 ? 700 : 2600));
      const cliff = {
        ...terrain,
        floor,
        ceiling: floor.map(() => 0),
        biomes: floor.map(() => Biome.OpenWater),
      };
      world.chart.setTerrain(cliff);
      world.conn.setTerrain(cliff);
      const canned = cannedSnapshot(400);
      // 20 m off the cliff, where the slope drawn from cell to cell stands 176 m over a keel.
      const at = { x: edgeM + 20, depth };
      const snapshot = {
        ...canned,
        structures: [{ ...canned.structures[0]!, ...at, y: 3000 }],
        units: [{ ...canned.units[0]!, ...at, y: 1900 }],
        // A shot no snapshot has had before, or it would glide here from where it was.
        ordnance: [{ ...canned.ordnance[0]!, ...at, id: 33, y: 1500 }],
        contacts: canned.contacts
          .filter(({ id }) => id >= 103 && id <= 105)
          .map((contact, i) => ({ ...contact, ...at, y: 2300 + 300 * i })),
      };
      // Under way, so that it leaves a wake: one snapshot has no speed in it.
      mock.method(world.conn.motion, 'speedOf', () => 20);
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.chart.focusOn(edgeM + 100, 2000);
      const heard = mock.method(
        world.chart as unknown as { propagationAt: (x: number, y: number) => number },
        'propagationAt'
      );
      world.frame(2);

      const view = world.conn as unknown as {
        unitHandles: Map<number, Placed>;
        trackHandles: Map<number, Placed>;
        structureHandles: Map<number, Placed>;
        wakeSources: { x: number; z: number }[];
        followedFocus: (ids: number[], nowMs: number) => { x: number; y: number };
        cues: DepthCues;
      };
      const chart = world.chart as unknown as Record<
        'unitSymbols' | 'contactSymbols' | 'ordnanceSymbols',
        Marks
      >;
      const seen = (x: number, y: number) => world.conn.projectPoint(x, y, depth);
      for (const [what, handle, mark, y] of [
        ['an own hull', view.unitHandles.get(11)!, chart.unitSymbols.held.get(11)!, 1900],
        ['a track', view.trackHandles.get(104)!, chart.contactSymbols.held.get(104)!, 2600],
      ] as const) {
        const place = handle.mesh.visible ? handle.mesh.position : handle.model!.root.position;
        const over = place.y - depthToWorldY(depth);
        assert.ok(over < 25, `${what} stands ${over.toFixed(0)} m over its depth, up the cliff`);
        const off = place.x - at.x;
        assert.ok(off > 60 && off < 180, `${what} is drawn ${off.toFixed(0)} m off the cliff`);
        assert.ok(Math.abs(place.z - y) < 5, `${what} is drawn straight off it`);
        const [plumb, shadow] = [view.cues.plumbAt(handle.cue), view.cues.shadowAt(handle.cue)];
        assert.deepEqual([plumb.x, plumb.z], [shadow.x, shadow.z]);
        assert.ok(Math.abs(plumb.x - place.x) < 1e-3, `${what}'s plumb hangs from it`);
        const ring = seen(place.x, place.z);
        const apart = Math.hypot(mark.position.x - ring.x, mark.position.y - ring.y);
        assert.ok(apart < 0.5, `${what}'s mark is ${apart.toFixed(0)} px off it`);
      }
      // Its wake leaves it where it is drawn, and a camera that follows it looks there.
      const own = view.unitHandles.get(11)!;
      const hull = own.mesh.visible ? own.mesh.position : own.model!.root.position;
      const focus = view.followedFocus([11], performance.now());
      const [wake] = view.wakeSources;
      assert.deepEqual([wake!.x, wake!.z, focus.x, focus.y], [hull.x, hull.z, hull.x, hull.z]);
      // What measures the water keeps the hull's own place: how far it is heard is that cell's.
      assert.ok(heard.mock.callCount() > 0, 'the premise: a loud hull wears its reach');
      for (const call of heard.mock.calls) assert.deepEqual(call.arguments, [at.x, 1900]);
      // A structure stands on its ground, where its marks are.
      const site = view.structureHandles.get(21)!;
      const stood = site.mesh.visible ? site.mesh.position : site.model!.root.position;
      assert.deepEqual([stood.x, stood.z], [at.x, 3000]);
      const turret = chart.contactSymbols.held.get(105)!.position;
      const ground = seen(at.x, 2900);
      assert.ok(Math.hypot(turret.x - ground.x, turret.y - ground.y) < 0.5, 'a contact of one');
      // An order to attack the track closes its ring there, not up on the cliff's face.
      const enemy = view.trackHandles.get(104)!;
      const track = enemy.mesh.visible ? enemy.mesh.position : enemy.model!.root.position;
      const [from, target] = [seen(hull.x, hull.z), seen(track.x, track.z)];
      for (const [button, at] of [
        [0, from],
        [2, target],
      ] as const) {
        for (const type of ['pointerdown', 'pointerup']) {
          world.app.canvas.dispatch(type, {
            button,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
          });
        }
      }
      assert.equal(world.log.first('onAttackOrder')?.[1], 104, 'the premise: the track is ordered');
      const { orderMarkers } = world.chart as unknown as {
        orderMarkers: { x: number; y: number }[];
      };
      const [flash] = orderMarkers;
      assert.ok(
        Math.hypot(flash!.x - track.x, flash!.y - track.z) < 1,
        'the order is marked there'
      );
      // What has no model is marked beside the cliff as well: a hull only classified, and a shot.
      for (const [what, mark, y] of [
        ['a classified contact', chart.contactSymbols.held.get(103)!, 2300],
        ['a shot', chart.ordnanceSymbols.held.get(33)!, 1500],
      ] as const) {
        const [under, clear] = [seen(at.x + 60, y), seen(at.x + 180, y)];
        assert.ok(
          mark.position.x > under.x && mark.position.x < clear.x,
          `${what} is marked under the cliff`
        );
      }
    } finally {
      world.teardown();
    }
  });

  it('draws a hull that rock closes over beside that rock, at once where no arch falls (#2453)', async () => {
    // As a stage of Face Six does in Asset Recovery at T+11:30: the rock is drawn whole in
    // that frame at either quality, and the hull may be in it.
    type Placed = { drawnX: number; drawnY: number; drawnZ: number };
    type Probes = { __perspectiveQuality: (quality: 'low' | 'high') => string };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      const [col, row, floorM, depth] = [8, 6, 1150, 1120];
      const level = cannedTerrain().floor.map(() => floorM);
      const canned = cannedSnapshot(400);
      // 75 m in from its cell's east side, to which the rock will slope down inside the cell.
      const [x, y, side] = [(col + 0.7) * CELL_M, (row + 0.5) * CELL_M, (col + 1) * CELL_M];
      const unit = { ...canned.units[0]!, x, y, depth };
      for (const quality of ['low', 'high'] as const) {
        assert.equal(probes.__perspectiveQuality(quality), quality);
        for (const view of [world.chart, world.conn]) {
          view.setTerrain({
            ...cannedTerrain(),
            floor: [...level],
            ceiling: level.map(() => 0),
            biomes: level.map(() => Biome.OpenWater),
          });
          view.applySnapshot({ ...canned, units: [unit] });
        }
        world.frame(2);
        const { unitHandles } = world.conn as unknown as { unitHandles: Map<number, Placed> };
        const stood = unitHandles.get(unit.id)!;
        assert.deepEqual([stood.drawnX, stood.drawnZ], [x, y], 'the premise: open water');
        const rock = { index: row * COLS + col, floorM: 200, ceilingM: 201, biome: 0 };
        for (const view of [world.chart, world.conn]) view.applyGround([rock]);
        const { drawnX, drawnY, drawnZ } = unitHandles.get(unit.id)!;
        const over = drawnY - depthToWorldY(depth);
        assert.ok(over < 5, `${quality}: ${over.toFixed(0)} m over its depth, up on the rock`);
        assert.ok(drawnX >= side && drawnX < side + 1, `${quality}: at ${drawnX}, for ${side}`);
        assert.ok(Math.abs(drawnZ - y) < 5, `${quality}: straight out of it, at ${drawnZ}`);
      }
    } finally {
      world.teardown();
    }
  });

  it('draws a hull at its own depth all the way up a worn cliff at High (#2453)', async () => {
    // A worn face is a scarp 80 m wide. The smooth ground it is of stands tens of metres off
    // the mesh there, so a hull is held off the mesh, which is what is drawn.
    type Placed = { mesh: Mesh; model: { root: Object3D } | null };
    type Probes = { __perspectiveQuality: (quality: 'low' | 'high') => string };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.equal(probes.__perspectiveQuality('high'), 'high');
      world.conn.setMap('ventfront-divide');
      const floor = cannedTerrain().floor.map((_, i) => (i % COLS < 8 ? 700 : 2600));
      const cliff = {
        ...cannedTerrain(),
        floor,
        ceiling: floor.map(() => 0),
        biomes: floor.map(() => Biome.OpenWater),
      };
      world.chart.setTerrain(cliff);
      world.conn.setTerrain(cliff);
      const canned = cannedSnapshot(400);
      // A fleet up and along the cliff's foot, 5 to 95 m off its cells.
      const units = Array.from({ length: 120 }, (_, i) => ({
        ...canned.units[0]!,
        id: 200 + i,
        x: 8 * CELL_M + 5 + 10 * (i % 10),
        y: 300 + 28 * i,
        depth: 760 + 150 * (i % 13),
      }));
      const snapshot = { ...canned, structures: [], ordnance: [], contacts: [], units };
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      const { unitHandles } = world.conn as unknown as { unitHandles: Map<number, Placed> };
      let aside = 0;
      for (const { id, x, y, depth } of units) {
        const { mesh, model } = unitHandles.get(id)!;
        const place = mesh.visible ? mesh.position : model!.root.position;
        const over = place.y - depthToWorldY(depth);
        assert.ok(over < 25, `${over.toFixed(0)} m over ${depth} m at ${x}, ${y}`);
        if (place.x !== x || place.z !== y) aside++;
      }
      assert.ok(aside > 30, `the premise: ${aside} of ${units.length} are drawn beside it`);
    } finally {
      world.teardown();
    }
  });

  it('stands the study’s crater under its own water and on ground past its edge at High, and nowhere else (#1891)', async () => {
    // docs/art-direction.md, "The crater from above": in the free-water
    // study, at High, the water over a floor takes its light past the
    // column's knee, the ink overlay takes the same column, and the ground is
    // drawn on past the map's edge as one more lit draw of the world pass.
    // Low draws none of it, and neither does any other look.
    type Probes = {
      __perspectiveQuality?: (quality: 'low' | 'high') => string;
      __perspectiveSplit: (on: boolean) => string;
      __perspectiveCamera: (x: number, z: number, distance?: number) => void;
      __perspectiveProbe: () => {
        waterColumnM: number;
        lidShade: number;
        graphicsQuality: { outerGround: { triangles: number; bytes: number } | null };
      };
    };
    const lit = (pass: Iterable<Object3D>): Mesh[] =>
      [...pass].filter((o) =>
        ((o as Mesh).material as Material | undefined)
          ?.customProgramCacheKey?.()
          // The ground past the edge takes one patch after the lit chain (#2017).
          .replace(/:outer-fall-1$/, '')
          .endsWith(':lit-ground-10')
      ) as Mesh[];
    const inkColumn = (scene: Scene | null): number | undefined => {
      let found: number | undefined;
      scene?.traverse((object) => {
        const material = (object as Mesh).material as Material | undefined;
        if (material?.customProgramCacheKey?.().endsWith('-overlay')) {
          const shader = { ...ShaderLib.basic, uniforms: {} as Record<string, { value: number }> };
          material.onBeforeCompile(shader as never, {} as never);
          found = shader.uniforms.uSurveyColumn?.value;
        }
      });
      return found;
    };
    const [KNEE_M, WHOLE_M] = HIGH_GRAPHICS.CRATER.COLUMN_KNEE_M;
    for (const look of ['standard', 'free-water'] as const) {
      const world = await boot({ look });
      try {
        const probes = (globalThis as unknown as { window: Probes }).window;
        probes.__perspectiveSplit(false);
        probes.__perspectiveCamera(2000, 2000, WHOLE_M + 1000);
        world.frame(3);
        assert.equal(probes.__perspectiveProbe().waterColumnM, 0, `${look}: Low has no column`);
        assert.equal(probes.__perspectiveProbe().lidShade, 0, `${look}: and takes no wall shade`);
        assert.equal(probes.__perspectiveProbe().graphicsQuality.outerGround, null);

        assert.equal(probes.__perspectiveQuality!('high'), 'high');
        world.frame(3);
        const report = probes.__perspectiveProbe();
        const grounds = world.gl.frameDraws.flatMap((pass) => lit(pass));
        if (look === 'standard') {
          assert.equal(report.waterColumnM, 0, 'a shipped map has no column at High');
          assert.equal(report.lidShade, 0, 'and takes no wall shade');
          assert.equal(report.graphicsQuality.outerGround, null);
          assert.equal(grounds.length, 1, 'and its one lit ground');
          assert.equal(inkColumn(world.gl.lastScene), 0, 'its ink fades by none');
        } else {
          assert.equal(report.waterColumnM, HIGH_GRAPHICS.CRATER.COLUMN_REACH_M);
          assert.equal(report.lidShade, 1, 'past the knee the walls’ shade is whole (#1950)');
          const outer = report.graphicsQuality.outerGround;
          assert.ok(outer !== null && outer.triangles > 0, 'the study stands ground past its edge');
          const side = HIGH_GRAPHICS.CRATER.OUTER.BAKE_PX;
          assert.equal(outer.bytes, Math.round((2 * side * side * 4 * 4) / 3));
          assert.equal(grounds.length, 2, 'the map’s lit ground and the ground past its edge');
          assert.ok(
            grounds.every((mesh) => mesh.layers.mask === 1 << WORLD_LAYER),
            'both in the world pass'
          );
          // The ground past the edge starts from the veil the map's edge
          // holds, at the map's vertex at the point clamped onto the map, and
          // drains across the fall to the floor ground nobody hears takes,
          // whole by the reach (#1949).
          loneListener(world);
          world.frame(1);
          // Told apart by where they stand, not by program: both carry the
          // ink's chunk since #1904. Only the ground past the edge has a
          // vertex west of the map.
          const westOfMap = (mesh: Mesh) => {
            const at = mesh.geometry.getAttribute('position');
            for (let v = 0; v < at.count; v++) if (at.getX(v) < 0) return true;
            return false;
          };
          const past = grounds.find(westOfMap)!;
          const map = grounds.find((m) => m !== past)!;
          assert.ok(past !== undefined && !westOfMap(map));
          // Its silt runs on past the edge as the map's does at High, as
          // relief, and the chart does not: the ink's carrier draws no stroke
          // (#1904), since the chart ends at the rim.
          const pastKey = (past.material as Material).customProgramCacheKey();
          assert.ok(pastKey.includes('seabed-detail-5-relief'), pastKey);
          assert.match(pastKey, /^survey-ink(-drawn)?-carrier:/);
          assert.ok(
            (map.material as Material).customProgramCacheKey().includes('seabed-detail-5-relief')
          );
          const at = map.geometry.getAttribute('position') as BufferAttribute;
          const mapShade = map.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
          const shadeAt = new Map<string, number>();
          let [widthM, heightM] = [0, 0];
          for (let v = 0; v < at.count; v++) {
            shadeAt.set(`${at.getX(v)}:${at.getZ(v)}`, mapShade.getX(v));
            widthM = Math.max(widthM, at.getX(v));
            heightM = Math.max(heightM, at.getZ(v));
          }
          const out = past.geometry.getAttribute('position') as BufferAttribute;
          const outShade = past.geometry.getAttribute(VEIL_SHADE_ATTRIBUTE) as BufferAttribute;
          // The floor: the shade of ground nobody hears, at the veil's whole
          // strength, which is the view's own until a player turns it down.
          // Nothing on this small map is out of the lone hull's hearing.
          const floor = Math.fround(VEIL_FLOOR_RGB.r);
          assert.ok([...shadeAt.values()].every((shade) => shade > floor));
          const { REACH_M } = HIGH_GRAPHICS.CRATER.OUTER;
          let drained = 0;
          for (let v = 0; v < out.count; v++) {
            const x = Math.min(widthM, Math.max(0, out.getX(v)));
            const z = Math.min(heightM, Math.max(0, out.getZ(v)));
            const edge = shadeAt.get(`${x}:${z}`)!;
            const past = Math.hypot(out.getX(v) - x, out.getZ(v) - z);
            const shade = outShade.getX(v);
            if (past === 0) {
              assert.equal(shade, edge, `vertex ${v} is the edge's own`);
            } else if (past >= REACH_M) {
              assert.ok(Math.abs(shade - floor) < 1e-6, `vertex ${v} reads as heard`);
            } else {
              const [lo, hi] = edge < floor ? [edge, floor] : [floor, edge];
              assert.ok(shade >= lo - 1e-6 && shade <= hi + 1e-6, `vertex ${v} leaves its drain`);
            }
            if (past === 0 && edge < 1) drained++;
          }
          assert.ok(drained > 0, 'the premise: the veil drains some of the edge');
          // The ink overlay reads the density the world pass does.
          assert.equal(inkColumn(world.gl.lastScene), 1 / HIGH_GRAPHICS.CRATER.COLUMN_REACH_M);
          // Under the knee, where a player commands from, there is no column.
          probes.__perspectiveCamera(2000, 2000, KNEE_M);
          world.frame(3);
          assert.equal(probes.__perspectiveProbe().waterColumnM, 0);
          assert.equal(inkColumn(world.gl.lastScene), 0);
          // Nor any wall shade, so the accepted cameras draw as they did (#1950).
          assert.equal(probes.__perspectiveProbe().lidShade, 0);
        }

        assert.equal(probes.__perspectiveQuality!('low'), 'low');
        probes.__perspectiveCamera(2000, 2000, WHOLE_M + 1000);
        world.frame(3);
        assert.equal(probes.__perspectiveProbe().waterColumnM, 0, `${look}: Low again has none`);
        assert.equal(probes.__perspectiveProbe().lidShade, 0, `${look}: nor any wall shade`);
        assert.equal(probes.__perspectiveProbe().graphicsQuality.outerGround, null);
        assert.deepEqual(lit(world.gl.frameDraws[0]!), [], 'and no lit ground');
      } finally {
        world.teardown();
      }
    }
  });

  it('gives the free-water study its reach and a second cloud on the eye, and no other look', async () => {
    // docs/free-water-slice.md §9, "Water medium": a study-only reach curve
    // and denser, nearer snow with parallax at the eye. Both ride the look,
    // so a shipped map gets neither.
    const snowClouds = (scene: Scene | null): Points[] => {
      assert.ok(scene !== null);
      const found: Points[] = [];
      scene.traverse((object) => {
        if (object instanceof Points && object.geometry.getAttribute('snowSize') !== undefined) {
          found.push(object);
        }
      });
      return found;
    };
    const probe = () =>
      (
        globalThis as unknown as {
          window: {
            __perspectiveProbe: () => {
              distance: number;
              pitchDeg: number;
              waterReachM: number;
              focus: { xM: number; zM: number; depthM: number | null };
              eye: { xM: number; zM: number; depthM: number };
              snow: {
                far: number;
                near: number;
                nearAnchor: { xM: number; zM: number } | null;
                nearSpreadM: number | null;
              };
            };
          };
        }
      ).window.__perspectiveProbe();

    const shipped = await boot();
    try {
      shipped.frame(3);
      assert.equal(snowClouds(shipped.gl.lastScene).length, 1, 'one cloud on a shipped map');
      const report = probe();
      assert.equal(report.snow.near, 0);
      assert.equal(report.snow.nearAnchor, null);
      assert.equal(report.waterReachM, Math.round(waterReachM(report.distance)));
    } finally {
      shipped.teardown();
    }

    const study = await boot({ look: 'free-water' });
    try {
      study.frame(3);
      const clouds = snowClouds(study.gl.lastScene);
      assert.equal(clouds.length, 2, 'the study draws a second cloud');
      const report = probe();
      assert.equal(report.snow.near, STUDY_SNOW_NEAR_COUNT);
      assert.equal(report.waterReachM, Math.round(waterReachM(report.distance, true)));
      assert.ok(report.waterReachM < waterReachM(report.distance), 'and sees less far');
      // In orbit the shipped cloud wraps on the focus and the study's on the
      // nearest water the eye looks into: the one is the water the player
      // looks at, the other the water that parallaxes past the lens. The
      // orbit's eye here is in the air, so that is where its sight line
      // enters the water, eye height / tan(pitch) ahead on the plan.
      const anchor = report.snow.nearAnchor;
      assert.ok(anchor !== null);
      const anchors = clouds.map(
        (cloud) => (cloud.material as ShaderMaterial).uniforms.uFocus!.value
      );
      const onAnchor = anchors.filter(
        (a) => Math.round(a.x) === anchor.xM && Math.round(a.y) === anchor.zM
      );
      assert.equal(onAnchor.length, 1, 'exactly one cloud wraps on the reported anchor');
      assert.ok(report.eye.depthM < 0, 'the orbit eye is above the surface');
      const heightWorld = -report.eye.depthM * 0.22;
      const ahead = Math.hypot(anchor.xM - report.eye.xM, anchor.zM - report.eye.zM);
      const want = heightWorld / Math.tan((report.pitchDeg * Math.PI) / 180);
      assert.ok(Math.abs(ahead - want) < want * 0.02 + 2, `anchor ${ahead} ahead, wanted ${want}`);
      assert.ok(ahead > 10, 'and it is not the eye');
      const fog = study.gl.lastScene?.fog as FogExp2;
      assert.ok(Math.abs(fog.density - 1 / waterReachM(report.distance, true)) < 1e-9);

      // The slab's side is sized from the eye before the sway. Its motes sit
      // on a lattice that side scales, so a side that breathed with the heave
      // would slide every mote sideways while the camera rests: a current's
      // bearing, which the snow may never state. Across a heave the side holds
      // exactly, while the drawn eye moves.
      // Both anchors share x at yaw 0, so the near cloud is the one on the
      // anchor's z as well.
      const near = clouds.find((cloud) => {
        const at = (cloud.material as ShaderMaterial).uniforms.uFocus!.value;
        return Math.round(at.x) === anchor.xM && Math.round(at.y) === anchor.zM;
      })!;
      assert.ok(near !== undefined);
      const spread = (near.material as ShaderMaterial).uniforms.uSpreadM!.value as number;
      let nowMs = 0;
      const clock = mock.method(performance, 'now', () => nowMs);
      const eyes = new Set<number>();
      try {
        for (const at of [2_000, 6_500, 13_250]) {
          nowMs = at;
          study.frame(1);
          eyes.add(probe().eye.depthM);
          assert.equal(
            (near.material as ShaderMaterial).uniforms.uSpreadM!.value,
            spread,
            `the slab's side moved with the sway at ${at} ms`
          );
        }
      } finally {
        clock.mock.restore();
      }
      assert.ok(eyes.size > 1, 'the camera did sway while the side held');

      // Nor may the ground move it. With the focus on the seabed a pan over
      // relief lifts and drops the eye with the floor under the focus (the
      // canned shelf falls away south-east); the side is worked out at a
      // fixed depth instead, so a pan never re-lattices the cloud. A zoom
      // may, as the far cloud's side follows the dolly.
      assert.equal(probe().snow.nearSpreadM, Math.round(spread));
      const depths = new Set<number>();
      for (const [x, z] of [
        [600, 600],
        [1800, 1800],
        [3000, 2600],
      ]) {
        study.conn.focusWorld(x, z);
        study.frame(1);
        const after = probe();
        assert.equal(after.focus.depthM, null, 'the focus rests on the seabed');
        depths.add(after.eye.depthM);
        assert.equal(
          after.snow.nearSpreadM,
          Math.round(spread),
          `the side moved on the pan to ${x}, ${z}`
        );
      }
      assert.ok(depths.size > 1, 'the ground under the focus did change across the pan');
      study.conn.focusWorld(3000, 2600, report.distance * 2);
      study.frame(1);
      const zoomed = probe().snow.nearSpreadM!;
      assert.ok(zoomed > spread, 'a zoom out widens the slab');

      // A pinned depth is the player's own, and the side is sized at it even
      // where the clamp lifts the focus onto shallower ground: pin deeper than
      // the shelf's shallow north-west, pan onto it, and the focus rises with
      // the seabed while the side holds.
      // Back to the opening dolly first: zoomed out, both sides would meet
      // the slab's cap and the assertion would hold for the wrong reason.
      study.conn.focusWorld(3000, 2600, report.distance);
      study.conn.raiseFocusBy(100);
      study.frame(1);
      const pinned = probe();
      assert.ok(pinned.focus.depthM !== null, 'the focus is pinned in the column');
      const pinnedSide = pinned.snow.nearSpreadM!;
      study.conn.focusWorld(200, 200);
      study.frame(1);
      const lifted = probe();
      assert.ok(
        lifted.focus.depthM !== null && lifted.focus.depthM < pinned.focus.depthM!,
        'the clamp lifted the pin onto the shallow shelf'
      );
      assert.equal(lifted.snow.nearSpreadM, pinnedSide, 'and the side did not follow it');
    } finally {
      study.teardown();
    }

    // The look can also change between sessions (`setLook`, before any
    // terrain): the cloud comes with it and goes with it, disposed.
    const gl = new HeadlessWebGLRenderer();
    const late = new PerspectiveView();
    try {
      late.mount(
        createHost(1280, 720) as unknown as HTMLElement,
        () => gl.asRenderer(),
        gl.environment
      );
      late.setActive(true);
      pumpAnimationFrames();
      assert.equal(snowClouds(gl.lastScene).length, 1);
      assert.equal(late.setLook('free-water'), true);
      pumpAnimationFrames();
      const clouds = snowClouds(gl.lastScene);
      assert.equal(clouds.length, 2, 'entering the study adds the cloud');
      // The default camera sits 4,000 m out at 55°, past the near cloud's
      // fade, so the probe reports its anchor rather than its motes here.
      assert.ok(probe().snow.nearAnchor !== null);
      let disposed = 0;
      for (const cloud of clouds) cloud.geometry.addEventListener('dispose', () => disposed++);
      assert.equal(late.setLook('standard'), true);
      pumpAnimationFrames();
      assert.equal(snowClouds(gl.lastScene).length, 1, 'leaving it removes the cloud');
      assert.equal(disposed, 1, 'and disposes it');
      assert.equal(probe().snow.nearAnchor, null);
    } finally {
      late.destroy();
    }
  });
});

describe('renderer smoke test: the queued GPU reading (gate 6, #1001)', () => {
  it('draws its load outside the frame: no call, triangle or pass of the frame is its', async () => {
    type Probes = {
      __perspectiveProbe: () => Record<string, unknown>;
      __perspectiveGpuQueue?: (steps: number) => number;
      __perspectiveGpuSplit?: (on: boolean) => boolean;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveGpuQueue, 'outside a production build the switch is there');
      /** Renders the stand-in made over one frame, the load's included. */
      const rendersInAFrame = (): number => {
        const at = world.gl.passes;
        world.frame(1);
        return world.gl.passes - at;
      };
      world.frame(2);
      const before = probes.__perspectiveProbe();
      assert.equal(before.gpuQueue, null, 'no load until a capture asks for one');
      const unloaded = rendersInAFrame();
      assert.deepEqual(world.gl.frameTargets, [null, null], 'the canvas pass, then the split');
      assert.equal(probes.__perspectiveGpuQueue!(12000), 12000);
      world.frame(1);
      assert.equal(rendersInAFrame(), unloaded + 1, 'the load is one render the renderer made');
      const queued = probes.__perspectiveProbe();
      assert.equal(queued.drawCalls, before.drawCalls, 'and none of the frame it precedes');
      assert.equal(queued.triangles, before.triangles);
      assert.deepEqual(queued.passes, before.passes);
      assert.deepEqual(world.gl.frameTargets, [null, null], 'the frame still opens on the world');
      assert.deepEqual(queued.gpuQueue, { steps: 12000, avgMs: 0, frames: 0, dropped: 0 });
      assert.equal(probes.__perspectiveGpuQueue!(0), 0);
      assert.equal(rendersInAFrame(), unloaded, 'taken away, it draws nothing');
      assert.equal(probes.__perspectiveProbe().gpuQueue, null);
      assert.equal(probes.__perspectiveGpuSplit!(true), false, 'no timer here to split');
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Partial<Probes> }).window;
    assert.equal(probes.__perspectiveGpuQueue, undefined, 'the switch goes with the view');
    assert.equal(probes.__perspectiveGpuSplit, undefined);
  });
});

describe('renderer smoke test: the halo frame reading (#1001, development only)', () => {
  it('hands back the next frame around the halo while it is on, and nothing while it is off', async () => {
    type Frame = {
      width: number;
      height: number;
      state: string;
      before: Uint8Array;
      after: Uint8Array;
      mask: Uint8Array;
    };
    type Probes = {
      __perspectiveHalo?: (on: boolean) => string;
      __perspectiveHaloFrame?: () => Promise<Frame | null>;
      __perspectiveHaloOnly?: (key: string | null) => void;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveHaloFrame && probes.__perspectiveHaloOnly);
      const off = probes.__perspectiveHaloFrame!();
      world.frame(1);
      assert.equal(await off, null, 'the halo is off: no frame');
      probes.__perspectiveHalo!(true);
      const on = probes.__perspectiveHaloFrame!();
      world.frame(1);
      const frame = await on;
      assert.ok(frame);
      assert.equal(frame.state, 'idle', 'the canned match draws sprites, so no splat');
      for (const layer of [frame.before, frame.after, frame.mask]) {
        assert.equal(
          layer.length,
          frame.width * frame.height * 4,
          'RGBA, the whole drawing buffer'
        );
      }
      probes.__perspectiveHaloOnly!('unit:1');
      probes.__perspectiveHaloOnly!(null);
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Probes }).window;
    assert.equal(probes.__perspectiveHaloFrame, undefined, 'the switches go with the view');
    assert.equal(probes.__perspectiveHaloOnly, undefined);
  });

  it('reads the seabed the view draws for the ridge case, and goes with the view', async () => {
    type Probes = { __perspectiveSeabedM?: (x: number, z: number) => number };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Probes }).window;
      assert.ok(probes.__perspectiveSeabedM);
      for (const [x, z] of [
        [2000, 2000],
        [500, 3500],
      ] as const) {
        // The ground the overlay already asks for, not a second heightfield.
        assert.equal(probes.__perspectiveSeabedM!(x, z), world.conn.seabedDepthAt(x, z));
      }
    } finally {
      world.teardown();
    }
    const probes = (globalThis as unknown as { window: Probes }).window;
    assert.equal(probes.__perspectiveSeabedM, undefined);
  });
});
