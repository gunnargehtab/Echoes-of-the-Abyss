/**
 * The resonance storms of a match (storms.ts): docs/art-direction.md "A storm",
 * docs/hazards.md §5, docs/ui-ux.md §11; #2643.
 *
 * The keeper, and the real view it stands in: that it keeps one clock between snapshots;
 * that two players see one storm; that there is room for every crystal and every bolt of the
 * map that has storms; what reduced motion leaves; that a storm and an own minefield share
 * §11's three white flashes a second; and that a map with no storm is drawn by what always
 * drew it. How much of a storm there is when is stormTime.test.ts's, its light
 * stormLight.test.ts's, and how it looks is docs/screenshots/issue-2643/.
 */

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import {
  Color,
  type InstancedBufferGeometry,
  type Material,
  type Mesh,
  type Object3D,
  PerspectiveCamera,
  type Vector4,
} from 'three';
import {
  type EchoSnapshot,
  Faction,
  HAZARDS,
  HazardPhase,
  type HazardState,
  HIGH_GRAPHICS,
  ORDNANCE,
  OrdnanceKind,
  type OwnOrdnance,
} from '@echoes/shared';
import { MAPS, MISSION_MAPS, terrainFor } from '../../backend/src/sim/maps/index.ts';
import { Match } from '../../backend/src/sim/match.ts';
import { BLAST_UNIFORMS } from '../src/game/blastLight.ts';
import { BLAST_FLASHES_S, WhiteFlashes } from '../src/game/blastTime.ts';
import { EnvironmentLayer } from '../src/game/environmentLayer.ts';
import { PALETTES, setActivePalette, WORLD_LIGHT } from '../src/game/palette.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { depthToWorldY, rockTopDepthM, seabedDepthAtM } from '../src/game/perspectiveTerrain.ts';
import { seabedSeed } from '../src/game/seabed.ts';
import { STORM_LIGHTS, STORM_STANDS, STORM_UNIFORMS } from '../src/game/stormLight.ts';
import { Storms, type StormStand } from '../src/game/storms.ts';
import { STORM_OVER_S, StormArcs, type StormPlace } from '../src/game/stormTime.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';
import { cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';

const { CHARGE, MAX, STRIKE, STILL_S } = HIGH_GRAPHICS.STORM;
const { WARNING_S, ACTIVE_S, DECAY_S, DORMANT_S } = HAZARDS.STORM;
const u = STORM_UNIFORMS;
const FLOOR_Y = -300;

/** A storm so many seconds after it began to gather, as a snapshot lists it: asleep under 0. */
const hazardAt = (t: number, over: Partial<HazardState> = {}): HazardState => {
  const [phase, progress] =
    t < 0 || t >= STORM_OVER_S
      ? [HazardPhase.Dormant, 0.5]
      : t < WARNING_S
        ? [HazardPhase.Warning, t / WARNING_S]
        : t < WARNING_S + ACTIVE_S
          ? [HazardPhase.Active, (t - WARNING_S) / ACTIVE_S]
          : [HazardPhase.Decay, (t - WARNING_S - ACTIVE_S) / DECAY_S];
  const where = { id: 1, kind: 'resonance-storm', x: 1700, y: 1900, radiusM: 900 } as const;
  return { ...where, phase, progress, remainingS: 1, ...over };
};
const STANDS: StormStand[] = [
  { xM: 1400, yM: 1700 },
  { xM: 1900, yM: 1600 },
  { xM: 1800, yM: 2300, scale: 0.8 },
  { xM: 2300, yM: 2000, scale: 1.2 },
];
const over = (x: number, z: number, height = 2600, back = 900): PerspectiveCamera => {
  const camera = new PerspectiveCamera(50, 16 / 9, 1, 60_000);
  camera.position.set(x, height, z + back);
  camera.lookAt(x, FLOOR_Y, z);
  camera.updateMatrixWorld();
  return camera;
};
const seen = (camera = over(1700, 1900)) => ({ camera, heightPx: 760, perPx: 1, reachM: 3000 });
const keeper = (stands = STANDS): Storms => {
  const storms = new Storms();
  storms.stand(stands, () => FLOOR_Y, 8000, 8000);
  return storms;
};
/** All a frame is told of the storms, to compare one with another. */
const told = (): string => {
  const [storms, arcs, rings] = [u.uStorms.value, u.uStormArcs.value, u.uStormRings.value];
  const list = (slots: readonly Vector4[], n: number) =>
    slots.slice(0, n).map((slot) => slot.toArray().map((c) => Number(c.toFixed(4))));
  return JSON.stringify({
    at: list(u.uStormAt.value, storms),
    now: list(u.uStormNow.value, storms),
    has: list(u.uStormHas.value, storms),
    flood: list(u.uStormFlood.value, storms),
    from: list(u.uStormArcA.value, arcs),
    to: list(u.uStormArcB.value, arcs),
    rings: list(u.uStormRing.value, rings),
  });
};

describe('the storms of a match', () => {
  const kept: Storms[] = [];
  const made = (stands?: StormStand[]): Storms => {
    const storms = keeper(stands);
    kept.push(storms);
    return storms;
  };
  afterEach(() => {
    for (const storms of kept.splice(0)) storms.dispose();
  });

  it('is drawn from the moment it gathers till it is gone, and only in the frame', () => {
    const storms = made();
    assert.equal(storms.known, false);
    storms.hear([hazardAt(-1)], 0);
    assert.equal(storms.known, true, 'a map that has one');
    storms.tick(0, seen());
    assert.equal(storms.count, 0, 'asleep');
    for (const t of [0.01, 6, 12, 40, 49.9]) {
      storms.hear([hazardAt(t)], 1e6 * t);
      storms.tick(1e6 * t, seen());
      assert.equal(storms.count, 1, `${t} s`);
      storms.tick(1e6 * t, seen(over(7600, 7600)));
      assert.equal(storms.count, 0, `${t} s, looking elsewhere`);
      assert.equal(u.uStorms.value, 0);
    }
    storms.hear([hazardAt(STORM_OVER_S)], 9e7);
    storms.tick(9e7, seen());
    assert.equal(storms.count, 0, 'gone');
  });

  it('takes no other hazard for one', () => {
    const storms = made();
    const kinds = ['geothermal-eruption', 'cold-shock', 'kelp-entanglement'] as const;
    storms.hear(
      kinds.map((kind, id) => hazardAt(20, { id, kind })),
      0
    );
    storms.tick(0, seen());
    assert.deepEqual([storms.known, storms.count], [false, 0]);
  });

  it('keeps its clock between snapshots, and through a late one', () => {
    const storms = made();
    const clock = (nowMs: number): number => {
      storms.tick(nowMs, seen());
      return u.uStormNow.value[0]!.x;
    };
    storms.hear([hazardAt(20)], 1000);
    assert.ok(Math.abs(clock(1100) - 20.1) < 1e-6, 'it runs on');
    // Five a second, each up to 60 ms late.
    let last = clock(1199);
    for (let i = 1; i <= 40; i++) {
      const due = 1000 + 200 * i;
      const late = [0, 60, 15, 40][i % 4]!;
      for (let now = due; now < due + 200; now += 16) {
        if (now >= due + late && now < due + late + 16) storms.hear([hazardAt(20 + 0.2 * i)], now);
        const is = clock(now);
        assert.ok(is > last, `${now} ms: it never goes back`);
        assert.ok(is - last < 0.03, `${now} ms: nor jumps`);
        assert.ok(Math.abs(is - (now - 1000) / 1000 - 20) < 0.06, `${now} ms: nor drifts`);
        last = is;
      }
    }
    // The room is gone: the storm waits with it, as every clock on the page does.
    const stops = clock(60_000);
    assert.equal(clock(61_000), stops);
    // And a clock that is a long way out is set.
    storms.hear([hazardAt(35)], 61_000);
    assert.ok(Math.abs(clock(61_000) - 35) < 1e-6);
  });

  it('is one storm for two players, who joined at two moments', () => {
    const shown = (joinS: number, lateMs: number): string[] => {
      const storms = made();
      const frames: string[] = [];
      for (let t = joinS; t < 24; t += 0.05) {
        const nowMs = 7777 * joinS + t * 1000 + lateMs;
        if (Math.abs((t * 5) % 1) < 0.01) storms.hear([hazardAt(t)], nowMs);
        storms.tick(nowMs, seen());
        if (t > 20) frames.push(told());
      }
      return frames;
    };
    const [first, second] = [shown(3, 0), shown(17, 0)];
    assert.ok(first.length > 60);
    assert.deepEqual(first, second);
  });

  it('is the same storm whichever of two is the nearer', () => {
    const storms = made([...STANDS, { xM: 4300, yM: 1700 }, { xM: 4700, yM: 2300 }]);
    /** What the frame is told of each storm, by its id, with the camera over one of them. */
    const seenFrom = (x: number): string[] => {
      const both = [hazardAt(20), hazardAt(31, { id: 2, x: 4500 })];
      storms.hear(both, 0);
      storms.tick(0, seen(over(x, 1900, 6000)));
      assert.equal(storms.count, 2);
      const slots = u.uStormAt.value.slice(0, 2).map((at, i) => {
        const [now, has] = [u.uStormNow.value[i]!, u.uStormHas.value[i]!];
        const stands = u.uStormStand.value.slice(has.x, has.y);
        return JSON.stringify([at, now, [has.z, has.w], stands]);
      });
      return at(1700) === 0 ? slots : slots.reverse();
    };
    /** The slot the storm with its middle there is in. */
    const at = (x: number): number => u.uStormAt.value.findIndex((slot) => slot.x === x);
    const [first, second] = [seenFrom(1700), seenFrom(4500)];
    assert.equal(at(4500), 0, 'the nearer comes first');
    assert.deepEqual(first, second);
  });

  it('wears the palette in use', () => {
    const storms = made();
    const standard = new Color(WORLD_LIGHT.crystal).getHexString();
    try {
      for (const name of Object.keys(PALETTES) as (keyof typeof PALETTES)[]) {
        setActivePalette(name);
        storms.hear([hazardAt(20)], 0);
        storms.tick(0, seen());
        const token = new Color(WORLD_LIGHT.crystal);
        const { r, g, b } = u.uStormInk.value;
        const most = Math.max(token.r, token.g, token.b);
        for (const [is, was] of [
          [r, token.r],
          [g, token.g],
          [b, token.b],
        ]) {
          assert.ok(Math.abs(is! - was! / most) < 1e-6, name);
        }
      }
    } finally {
      setActivePalette('standard');
    }
    assert.equal(new Color(WORLD_LIGHT.crystal).getHexString(), standard);
  });

  it('stands still under reduced motion, and only comes up and goes', () => {
    const storms = made();
    storms.setReducedMotion(true);
    const frames = Array.from({ length: 200 }, (_, i) => {
      const t = i / 4;
      storms.hear([hazardAt(t)], t * 1000);
      storms.tick(t * 1000, seen());
      if (storms.count === 0) return null;
      assert.equal(u.uStormNow.value[0]!.x, STILL_S, `${t} s: one moment of it`);
      assert.deepEqual([u.uStormArcs.value, u.uStormRings.value], [0, 0], `${t} s: no strike`);
      assert.equal(u.uStormFlood.value[0]!.z, 0);
      assert.equal(u.uStormShake.value, 0, 'no crystal shakes');
      assert.equal(storms.bodies.lit, 0);
      assert.ok(
        storms.bodies.group.children.every(({ visible }) => !visible),
        'no bolt and no debris'
      );
      return [u.uStormHas.value[0]!.z, u.uStormHas.value[0]!.w];
    }).filter((frame) => frame !== null);
    assert.ok(frames.length > 190);
    assert.equal(new Set(frames.map(String)).size, 1, 'its charge and its bank stand in one place');
  });

  it('has its middle for a stand where the map gives it none', () => {
    const storms = made([]);
    storms.hear([hazardAt(20)], 0);
    storms.tick(0, seen());
    assert.deepEqual([u.uStormHas.value[0]!.x, u.uStormHas.value[0]!.y], [0, 1]);
    assert.deepEqual(u.uStormStand.value[0]!.toArray().slice(0, 2), [1700, 1900]);
  });
});

/** What a room publishes of a map that has storms: their sites, and where its crystals stand. */
const stormMaps = [...MAPS, ...MISSION_MAPS]
  .filter(({ hazards }) => hazards.some(({ kind }) => kind === 'resonance-storm'))
  .map((map) => {
    const terrain = terrainFor(map).serialize();
    const layer = new EnvironmentLayer();
    layer.setFields(new Match(map, { seed: 1 }).resourceNodes);
    const stands = layer.worldLightSites(terrain).filter(({ family }) => family === 'crystal');
    layer.destroy();
    const sites = map.hazards.filter(({ kind }) => kind === 'resonance-storm');
    return { id: map.id, terrain, stands, sites };
  });

describe('the map that has storms', () => {
  const placesOf = ({ stands, sites, terrain }: (typeof stormMaps)[number]): StormPlace[] =>
    sites.map(({ x, y, radiusM }, i) => ({
      id: i + 1,
      x,
      z: y,
      radiusM,
      floorY: FLOOR_Y,
      stands: stands
        .filter(({ xM, yM }) => Math.hypot(xM - x, yM - y) < radiusM * 0.95)
        .map(({ xM, yM }) => ({ x: xM, y: FLOOR_Y + 34, z: yM })),
      groundAt: () => FLOOR_Y,
      widthM: terrain.cols * terrain.cellM,
      heightM: terrain.rows * terrain.cellM,
    }));

  it('has a crystal stand in each storm, and a place for every one of them', () => {
    assert.ok(stormMaps.length > 0);
    for (const map of stormMaps) {
      const places = placesOf(map);
      assert.ok(places.length <= MAX, map.id);
      for (const { stands, id } of places) assert.ok(stands.length > 0, `${map.id}, storm ${id}`);
      const all = places.reduce((sum, { stands }) => sum + stands.length, 0);
      assert.ok(all <= STORM_STANDS, `${map.id}: ${all} stands`);
    }
  });

  it('stands each storm on a floor level enough for its charge to lie on', () => {
    // The charge lies as high as this over the floor at the storm's middle (stormLight.ts).
    const [, high] = CHARGE.UP_M;
    for (const { id, terrain, sites } of stormMaps) {
      const [seed, rockTop] = [seabedSeed(terrain), rockTopDepthM(terrain)];
      const floorAt = (x: number, y: number): number =>
        depthToWorldY(seabedDepthAtM(terrain, seed, rockTop, x, y));
      const [wide, deep] = [terrain.cols * terrain.cellM, terrain.rows * terrain.cellM];
      for (const { x, y, radiusM } of sites) {
        const middle = floorAt(x, y);
        let [charged, all] = [0, 0];
        for (let dx = -radiusM; dx <= radiusM; dx += 60) {
          for (let dy = -radiusM; dy <= radiusM; dy += 60) {
            const inside = Math.hypot(dx, dy) < radiusM;
            if (!inside || x + dx < 0 || y + dy < 0 || x + dx > wide || y + dy > deep) continue;
            all++;
            if (floorAt(x + dx, y + dy) - middle < high) charged++;
          }
        }
        assert.ok(charged / all > 0.95, `${id}, ${x}, ${y}: ${charged} of ${all}`);
      }
    }
  });

  it('has a place for every bolt, with as many storms awake as ever are', () => {
    for (const map of stormMaps) {
      const places = placesOf(map);
      // Storms of one period, the same share of it apart: so many of them can be awake at once.
      const period = DORMANT_S + STORM_OVER_S;
      const starts = places.map((_, i) => (i * period) / Math.max(places.length, 1) / 2);
      const storms = new Storms();
      storms.stand(map.stands, () => FLOOR_Y, ...([8000, 8000] as const));
      const arcs = places.map(() => new StormArcs());
      const camera = over(map.sites[0]!.x, map.sites[0]!.y);
      // All of them under one camera, which no zoom shows: each site is moved to the first's place.
      const here = { x: map.sites[0]!.x, y: map.sites[0]!.y };
      let most = 0;
      try {
        for (let t = 0; t < STORM_OVER_S + starts.at(-1)!; t += 0.1) {
          const clocks = starts.map((start) => t - start);
          storms.hear(
            clocks.map((clock, i) => hazardAt(clock, { id: i + 1, ...here })),
            t * 1000
          );
          storms.tick(t * 1000, seen(camera));
          const alive = clocks.reduce(
            (sum, clock, i) =>
              clock < 0 || clock >= STORM_OVER_S
                ? sum
                : sum + arcs[i]!.at({ ...places[0]!, id: i + 1 }, clock).alive.length,
            0
          );
          assert.ok(storms.bodies.lit <= alive, `${t.toFixed(1)} s`);
          most = Math.max(most, alive - storms.bodies.lit);
          assert.ok(u.uStormArcs.value <= STORM_LIGHTS);
        }
      } finally {
        storms.dispose();
      }
      // An arc in the 12 ms it takes to come up is alive and not lit yet.
      assert.ok(most <= 2, `${map.id}: ${most} bolts had no place`);
    }
  });
});

describe('a storm and the white flashes of a second (docs/ui-ux.md §11)', () => {
  const { WHITES_PER_S } = HIGH_GRAPHICS.BLAST;
  /** The view's ledger, with what it let through written down. */
  class Ledger extends WhiteFlashes {
    readonly white: number[] = [];
    override ask(atMs: number): boolean {
      const may = super.ask(atMs);
      if (may) this.white.push(atMs);
      return may;
    }
    most(): number {
      const { white } = this;
      return Math.max(
        0,
        ...white.map((from) => white.filter((at) => at >= from && at < from + 1000).length)
      );
    }
  }
  /** Storms whole lives long, all in one frame, at thirty frames a second. */
  const through = (
    ledger: Ledger,
    ids: number[],
    alongside: (nowMs: number) => void = () => {}
  ) => {
    const storms = new Storms(ledger);
    storms.stand(STANDS, () => FLOOR_Y, 8000, 8000);
    try {
      for (let nowMs = 0; nowMs < STORM_OVER_S * 1000; nowMs += 1000 / 30) {
        const t = nowMs / 1000;
        storms.hear(
          ids.map((id) => hazardAt(t, { id })),
          nowMs
        );
        storms.tick(nowMs, seen());
        alongside(nowMs);
        // What a white one throws goes further than any snap's.
        const lit = u.uStormArcB.value.slice(0, u.uStormArcs.value);
        const far = lit.filter(({ w }) => w === STRIKE.REACH_M[1]).length;
        assert.equal(far, u.uStormGreats.value);
      }
    } finally {
      storms.dispose();
    }
  };

  it('shows a storm alone every great strike it has, two in a second at the most', () => {
    const ledger = new Ledger();
    through(ledger, [1]);
    const greats = new StormArcs();
    const place = { id: 1, x: 1700, z: 1900, radiusM: 900, floorY: FLOOR_Y, stands: [] };
    const field = { ...place, groundAt: () => FLOOR_Y, widthM: 8000, heightM: 8000 };
    const struck = new Set<number>();
    for (let t = 0; t < STORM_OVER_S; t += 1 / 30) {
      for (const { kind, key } of greats.at(field, t).alive) if (kind === 'great') struck.add(key);
    }
    assert.ok(struck.size > 50);
    assert.equal(ledger.white.length, struck.size, 'none held back');
    assert.equal(ledger.most(), 2);
  });

  it('holds every storm in the frame, and a minefield, to three between them', () => {
    const ledger = new Ledger();
    // A mine every 300 ms, with its three flashes, among three storms in step.
    const blasts = (nowMs: number): void => {
      for (let born = Math.max(0, Math.floor(nowMs / 300) - 9) * 300; born <= nowMs; born += 300) {
        for (const s of BLAST_FLASHES_S) {
          const at = born + s * 1000;
          if (at > nowMs - 1000 / 30 && at <= nowMs) ledger.ask(at);
        }
      }
    };
    through(ledger, [1, 2, 3], blasts);
    assert.ok(ledger.white.length > 100, 'and it is a limit, not a ban');
    assert.equal(ledger.most(), WHITES_PER_S);
  });
});

interface Probe {
  storms: { drawn: number; bolts: number; awake: { id: number; clockS: number }[] };
  blasts: number;
  high: { on: boolean; targetBytes: number; passes: string[] };
}
interface Inside {
  storms: Storms;
  high: Record<
    'material' | 'prefilter' | 'blastMaterial' | 'stormMaterial' | 'stormPrefilter',
    Material
  > & { quad: Mesh };
}

describe('the conn view on a storm', () => {
  const realNow = performance.now;
  const views: PerspectiveView[] = [];
  let clock = 1000;
  let gl = new HeadlessWebGLRenderer();
  let tick = 300;
  afterEach(() => {
    performance.now = realNow;
    for (const view of views.splice(0)) view.destroy();
  });

  const probe = () =>
    (
      globalThis as unknown as { window: { __perspectiveProbe: () => Probe } }
    ).window.__perspectiveProbe();
  const inside = (view: PerspectiveView) => view as unknown as Inside;
  const snapshot = (hazards: HazardState[], ordnance: OwnOrdnance[] = []): EchoSnapshot => ({
    ...cannedSnapshot(tick++),
    hazards,
    ordnance,
    selfEvents: [],
  });
  /** Hand the view a snapshot, and draw one frame `afterMs` on. */
  const see = (view: PerspectiveView, afterMs: number, ...of: Parameters<typeof snapshot>) => {
    clock += afterMs;
    view.applySnapshot(snapshot(...of));
    pumpAnimationFrames();
  };
  const boot = ({ parallelLinks = false, hazards = [] as HazardState[] } = {}) => {
    clock = 1000;
    performance.now = () => clock;
    gl = new HeadlessWebGLRenderer();
    if (parallelLinks) gl.extensionNames.add('KHR_parallel_shader_compile');
    const view = new PerspectiveView();
    views.push(view);
    view.mount(
      createHost(1280, 720) as unknown as HTMLElement,
      () => gl.asRenderer(),
      gl.environment
    );
    view.setTerrain(cannedTerrain());
    view.setIdentity(0, Faction.Bathyarch);
    view.setActive(true);
    view.applySnapshot(snapshot(hazards));
    pumpAnimationFrames();
    assert.equal(probe().high.on, true);
    return view;
  };
  /** The names of what the last frame drew that is a storm's own. */
  const drawn = () =>
    gl.frameDraws
      .flat()
      .map((o: Object3D) => (o as Mesh).material as Material)
      .filter((m) => m?.name?.startsWith('storm-'))
      .map((m) => m.name)
      .sort();
  const program = (material: Material) =>
    (gl.properties.get(material) as { currentProgram?: { isReady(): boolean } }).currentProgram;
  /** Every program a storm is drawn by. */
  const own = (view: PerspectiveView): Material[] => {
    const { high, storms } = inside(view);
    return [
      high.stormMaterial,
      high.stormPrefilter,
      storms.bank.material,
      ...storms.bodies.materials,
    ];
  };

  it('builds nothing on a map that has none', () => {
    const view = boot({ parallelLinks: true });
    gl.finishLinking();
    see(view, 16, [hazardAt(20, { kind: 'geothermal-eruption' })]);
    for (const material of own(view)) assert.equal(program(material), undefined, material.name);
    assert.equal(inside(view).storms.bank.bytes, 0);
    assert.equal(inside(view).storms.bodies.group.parent, null);
    assert.equal(probe().storms.drawn, 0);
  });

  it('asks for its programs at the first word of one, and for none when it wakes', () => {
    const view = boot({ parallelLinks: true });
    gl.finishLinking();
    pumpAnimationFrames();
    see(view, 16, [hazardAt(-1)]);
    for (const material of own(view)) assert.ok(program(material), `${material.name} asked for`);
    gl.finishLinking();
    see(view, 16, [hazardAt(-1)]);
    assert.deepEqual([probe().storms.drawn, drawn()], [0, []], 'asleep, it draws nothing');
    const before = gl.compiles.length;
    for (let i = 0; i < 20; i++) see(view, 200, [hazardAt(0.1 + 0.2 * i)]);
    assert.equal(probe().storms.drawn, 1);
    assert.equal(gl.compiles.length, before, 'the first storm asks for nothing');
    for (const material of own(view)) assert.equal(program(material)?.isReady(), true);
  });

  it('draws the frame without one while its programs still link', () => {
    const view = boot({ parallelLinks: true });
    gl.finishLinking();
    pumpAnimationFrames();
    see(view, 16, [hazardAt(20)]);
    const { high } = inside(view);
    assert.equal(probe().storms.drawn, 0);
    assert.deepEqual([high.quad.material, drawn()], [high.material, []]);
    gl.finishLinking();
    see(view, 16, [hazardAt(20)]);
    assert.equal(high.quad.material, high.stormMaterial);
  });

  it('composites by its own programs while it is awake in the frame, and by the old ones else', () => {
    const view = boot({ hazards: [hazardAt(-1)] });
    const { high, storms } = inside(view);
    assert.equal(high.quad.material, high.material);
    see(view, 16, [hazardAt(20)]);
    assert.equal(high.quad.material, high.stormMaterial);
    assert.deepEqual(drawn(), ['storm-bank', 'storm-bolts', 'storm-shards']);
    assert.ok(probe().high.targetBytes > 0 && storms.bank.bytes > 0, 'and its target is counted');
    const { geometry } = storms.bodies.group.children.find(
      ({ name }) => name === 'storm-shards'
    ) as Mesh<InstancedBufferGeometry>;
    assert.equal(geometry.instanceCount, HIGH_GRAPHICS.STORM.SHARDS.EACH, 'one storm’s debris');
    see(view, 16, [hazardAt(STORM_OVER_S)]);
    assert.equal(high.quad.material, high.material);
    assert.deepEqual(drawn(), []);
  });

  it('draws an own blast inside it, and flashes white three times a second between them', () => {
    const view = boot({ hazards: [hazardAt(-1)] });
    const { high } = inside(view);
    const mine = (id: number): OwnOrdnance => ({
      id,
      kind: OrdnanceKind.Mine,
      x: 1600 + 30 * (id - 900),
      y: 1900,
      depth: 600,
      heading: 0,
      sig: ORDNANCE.MINE.SIG_DETONATION,
      remainingS: 1,
    });
    /** Every white of either, by where it is, as the last frame had it. */
    const burning = (): Set<string> => {
      const at = new Set<string>();
      for (let i = 0; i < probe().blasts; i++) {
        const { x } = BLAST_UNIFORMS.uBlastAt.value[i]!;
        if (BLAST_UNIFORMS.uBlastGlow.value[i]!.x > 1e-3) at.add(`blast ${x}`);
      }
      for (const { x, y, z } of u.uStormArcA.value.slice(0, u.uStormGreats.value)) {
        at.add(`strike ${[x, y, z]}`);
      }
      return at;
    };
    const starts: { at: number; of: string }[] = [];
    let last = new Set<string>();
    const from = clock;
    const field = Array.from({ length: 12 }, (_, i) => mine(900 + i));
    for (let frame = 0; frame < 180; frame++) {
      const t = 20 + (clock - from) / 1000;
      const due = field.filter((_, i) => clock - from >= i * 210);
      see(view, 1000 / 60, [hazardAt(t)], due);
      assert.equal(high.quad.material, high.stormMaterial, 'its program has the blast in it');
      const now = burning();
      for (const of of now) if (!last.has(of)) starts.push({ at: clock, of });
      last = now;
    }
    const most = Math.max(
      ...starts.map((a) => starts.filter((b) => b.at >= a.at && b.at < a.at + 1000).length)
    );
    for (const kind of ['blast', 'strike']) {
      assert.ok(
        starts.some(({ of }) => of.startsWith(kind)),
        `a ${kind} does flash`
      );
    }
    assert.ok(most <= HIGH_GRAPHICS.BLAST.WHITES_PER_S, `${most} in one second`);
  });

  it('lets every storm go with the match, and draws the next one’s', () => {
    const view = boot({ hazards: [hazardAt(20)] });
    see(view, 16, [hazardAt(20)]);
    assert.equal(probe().storms.drawn, 1);
    view.resetForNewMatch();
    const { storms } = inside(view);
    assert.deepEqual([storms.known, storms.count, u.uStorms.value], [false, 0, 0]);
    assert.equal(storms.bank.bytes, 0);
    assert.equal(storms.bodies.group.parent, null);
    view.setTerrain(cannedTerrain());
    see(view, 16, [hazardAt(20)]);
    see(view, 16, [hazardAt(20)]);
    assert.equal(probe().storms.drawn, 1);
  });

  it('goes on through a display that is lost and comes back', () => {
    const view = boot({ hazards: [hazardAt(20)] });
    see(view, 16, [hazardAt(20)]);
    const held = probe().high.targetBytes;
    gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
    see(view, 200, [hazardAt(20.2)]);
    // Its targets went with the context, the bank's among them: none is held or counted.
    assert.equal(probe().high.targetBytes, 0);
    gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
    see(view, 200, [hazardAt(20.4)]);
    assert.equal(probe().high.targetBytes, held);
    assert.equal(probe().storms.drawn, 1);
    assert.deepEqual(drawn(), ['storm-bank', 'storm-bolts', 'storm-shards']);
  });

  it('keeps its bolts and its debris in the world pass, and its light off the alpha', () => {
    const view = boot({ hazards: [hazardAt(20)] });
    see(view, 16, [hazardAt(20)]);
    const { bodies } = inside(view).storms;
    for (const body of bodies.group.children) assert.equal(body.layers.mask, 1 << 1, body.name);
    const bolts = (bodies.group.children as Mesh[]).find(({ name }) => name === 'storm-bolts')!;
    const { blendSrcAlpha, blendDstAlpha, depthWrite, transparent } = bolts.material as Material;
    // Zero of its own, and one of what is there (highFrame.ts: alpha is what the swim spared).
    assert.deepEqual([blendSrcAlpha, blendDstAlpha], [200, 201]);
    assert.deepEqual([depthWrite, transparent], [false, true]);
  });
});
