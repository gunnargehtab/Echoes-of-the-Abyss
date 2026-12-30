/**
 * An own mine or depth charge going off (ownBlast.ts, blastTime.ts): docs/art-direction.md
 * "UI FX", docs/ui-ux.md §11, #2512.
 *
 * What a GPU-less runner can hold: which pieces of a snapshot have gone off, in every
 * water; what a blast is doing at each moment, against the reach the simulation does harm
 * to; that no second holds more than three white flashes, whatever goes off in it; what
 * reduced motion keeps; and, on the real view, that a blast starts once, from where the
 * piece was drawn, at High alone, with its programs asked for before it. The light itself
 * is blastLight.test.ts's, and how it looks is docs/screenshots/issue-2512/.
 */

import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import type { Material, Mesh, PerspectiveCamera, Points, Scene } from 'three';
import {
  DEPTH_VISUAL_M_PER_M,
  type EchoSnapshot,
  Faction,
  HIGH_GRAPHICS,
  mineCapFor,
  ORDNANCE,
  OrdnanceKind,
  ordnanceStatsFor,
  type OwnOrdnance,
  STRUCTURE_AURAS,
} from '@echoes/shared';
import { BLAST_UNIFORMS } from '../src/game/blastLight.ts';
import {
  BLAST_FLASHES_S,
  BLAST_LIFE_S,
  BLAST_LIT_S,
  frontAt,
  GAS_GONE_S,
  gasAt,
  laySkirt,
  lightAt,
  siltAt,
  WhiteFlashes,
} from '../src/game/blastTime.ts';
import { blastReachM, blastStrength, GoneOff, hasGoneOff } from '../src/game/ownBlast.ts';
import { PerspectiveView } from '../src/game/PerspectiveView.ts';
import { createHost, HeadlessWebGLRenderer, pumpAnimationFrames } from './support/headless.ts';
import { cannedSnapshot, cannedTerrain } from './support/cannedMatch.ts';

const { BLAST } = HIGH_GRAPHICS;
const RINGS = {
  [OrdnanceKind.Mine]: ORDNANCE.MINE.SIG_DETONATION,
  [OrdnanceKind.DepthCharge]: ORDNANCE.DEPTH_CHARGE.SIG_DETONATION,
} as const;
const BLASTS = [OrdnanceKind.Mine, OrdnanceKind.DepthCharge] as const;

const piece = (over: Partial<OwnOrdnance> = {}): OwnOrdnance => ({
  id: 700,
  kind: OrdnanceKind.Mine,
  x: 1700,
  y: 1900,
  depth: 600,
  heading: 0,
  sig: ORDNANCE.MINE.SIG_ARMED,
  remainingS: 100,
  ...over,
});
const gone = (over: Partial<OwnOrdnance> = {}): OwnOrdnance => {
  const kind = (over.kind ?? OrdnanceKind.Mine) as keyof typeof RINGS;
  return piece({ sig: RINGS[kind], ...over });
};
/** Every tenth of a second of a blast, and past it. */
const MOMENTS = Array.from({ length: Math.ceil((BLAST_LIFE_S + 1) * 20) }, (_, i) => i / 20);

describe('which own pieces have gone off', () => {
  /** Every factor the server puts on an ordnance piece's SIG (systems/auras.ts). */
  const FACTORS = [1, STRUCTURE_AURAS.SPORE_VEIL.SIG_FACTOR];

  it('tells a spent mine or charge from a live one, in a Spore Veil too', () => {
    for (const kind of BLASTS) {
      const live = Math.max(...FACTORS.map((f) => ordnanceStatsFor(kind).sig * f));
      const spent = Math.min(...FACTORS.map((f) => RINGS[kind] * f));
      assert.ok(spent > live, `${kind}: ${spent} spent beside ${live} live`);
      for (const factor of FACTORS) {
        assert.equal(hasGoneOff(piece({ kind, sig: ordnanceStatsFor(kind).sig * factor })), false);
        assert.equal(hasGoneOff(piece({ kind, sig: RINGS[kind] * factor })), true);
      }
    }
  });

  it('says nothing of a torpedo or a decoy, however loud', () => {
    // docs/systems-combat.md §5: a launcher is not told what its torpedo did.
    for (const kind of [OrdnanceKind.Torpedo, OrdnanceKind.Noisemaker]) {
      for (const sig of [2, 60, 70, 90, 100]) assert.equal(hasGoneOff(piece({ kind, sig })), false);
    }
  });

  it('gives each the once, and a new piece under a spent one’s id again', () => {
    const goneOff = new GoneOff();
    const ids = (...ordnance: OwnOrdnance[]) => goneOff.read(ordnance).map(({ id }) => id);
    assert.deepEqual(ids(gone({ id: 1 }), piece({ id: 2 })), [1]);
    // It rings on through a snapshot or two, and another goes off beside it.
    assert.deepEqual(ids(gone({ id: 1 }), gone({ id: 2 })), [2]);
    assert.deepEqual(ids(gone({ id: 2 })), []);
    assert.deepEqual(ids(piece({ id: 1 })), []);
    assert.deepEqual(ids(gone({ id: 1 })), [1], 'the next piece to take that id');
    goneOff.reset();
    assert.deepEqual(ids(gone({ id: 1 })), [1], 'another match’s');
  });

  it('burns by its bang’s SIG on gate 3’s curve', () => {
    assert.equal(blastStrength(ORDNANCE.MINE.SIG_DETONATION), 1);
    const charge = blastStrength(ORDNANCE.DEPTH_CHARGE.SIG_DETONATION);
    assert.ok(Math.abs(charge - 0.7) < 0.005, `${charge}`);
    const veiled = blastStrength(
      ORDNANCE.MINE.SIG_DETONATION * STRUCTURE_AURAS.SPORE_VEIL.SIG_FACTOR
    );
    assert.ok(veiled < 0.03, `all but dark in a Spore Veil: ${veiled}`);
  });
});

describe('a blast in time', () => {
  it('runs its front out to where the blast does harm, and no further', () => {
    assert.equal(blastReachM(OrdnanceKind.Mine), ORDNANCE.MINE.BLAST_RADIUS_M);
    assert.equal(blastReachM(OrdnanceKind.DepthCharge), ORDNANCE.DEPTH_CHARGE.BLAST_RADIUS_M);
    for (const kind of BLASTS) {
      const reachM = blastReachM(kind);
      let last = 0;
      for (const s of MOMENTS) {
        const { standsM, left } = frontAt(s, reachM, false);
        if (left <= 0) continue;
        assert.ok(standsM <= reachM, `${s} s: ${standsM} m of ${reachM}`);
        assert.ok(standsM >= last, 'it never comes back');
        last = standsM;
      }
      assert.equal(last, reachM, 'and it gets there');
    }
  });

  it('gives its last light, lets its gas go and settles, each by its own time', () => {
    const all = [true, true, true] as const;
    assert.deepEqual(lightAt(-0.01, all), { white: 0, glow: 0, ember: 0 });
    const last = lightAt(BLAST_LIT_S - 1e-6, all);
    // Under a five-hundredth of a display step where it is strongest.
    for (const level of [last.white, last.glow, last.ember]) {
      assert.ok(level * BLAST.FLASH.GROUND < 1e-5, `${level} as the composite lets it go`);
    }
    assert.equal(gasAt(GAS_GONE_S).r, 0);
    assert.ok(GAS_GONE_S < BLAST_LIT_S, 'the gas goes while the composite still reads the blast');
    const skirt = laySkirt(0, -100, 0, 200, () => -110)!;
    assert.equal(siltAt(BLAST.SILT.LIFE_S, skirt).strength, 0);
    for (const s of MOMENTS) {
      const { r, lump, tear, rise } = gasAt(s);
      for (const share of [r, lump, tear, rise])
        assert.ok(share >= 0 && share <= 1, `${s}: ${share}`);
    }
  });

  it('pushes silt outward and settles it, and never draws it back', () => {
    const skirt = laySkirt(0, -100, 0, 200, () => -110)!;
    let lip = 0;
    for (const s of MOMENTS) {
      const silt = siltAt(s, skirt);
      if (silt.strength <= 0) continue;
      assert.ok(silt.lipM >= lip - 1e-9, `${s} s: ${silt.lipM} m after ${lip}`);
      assert.ok(silt.lipM <= skirt.reachM + 1e-9);
      lip = silt.lipM;
    }
    assert.ok(lip > skirt.reachM * 0.9);
  });

  it('thickens its silt until it has joined, and only settles after', () => {
    const { THICKENS_S, LIFE_S } = BLAST.SILT;
    const skirt = laySkirt(0, -100, 0, 200, () => -110)!;
    let last = siltAt(0.2, skirt);
    for (let s = 0.25; s < LIFE_S; s += 0.05) {
      const silt = siltAt(s, skirt);
      assert.ok(silt.joined >= last.joined, `${s} s: it came apart`);
      if (s < THICKENS_S * 0.7) assert.ok(silt.strength > last.strength, `${s} s: it thinned`);
      if (s > THICKENS_S) assert.ok(silt.strength < last.strength, `${s} s: it grew again`);
      last = silt;
    }
    assert.equal(last.joined, 1);
  });

  it('throws no silt where the ground is past the blast’s reach', () => {
    // 200 m of water is 44 drawn.
    assert.equal(
      laySkirt(0, 0, 0, 200, () => -44.1),
      null
    );
    const far = laySkirt(0, 0, 0, 200, () => -40)!;
    const near = laySkirt(0, 0, 0, 200, () => -4)!;
    assert.ok(far.reachM < near.reachM, 'less the higher it stood over the floor');
    assert.ok(near.reachM <= 200, 'and never past the blast');
  });

  it('holds its whole skirt in its box, over ground that falls away', () => {
    const ground = (x: number, z: number) => -120 + 0.2 * x - 0.1 * z;
    const { lowY, highY } = laySkirt(50, ground(50, 80) + 5, 80, 200, ground)!;
    let held = 0;
    for (let k = 0; k < 64 * 8; k++) {
      const [turn, r] = [(k / 64) * Math.PI * 2, 25 * (1 + ((k / 64) | 0))];
      const y = ground(50 + Math.cos(turn) * r, 80 + Math.sin(turn) * r);
      // Ground well past the reach has none on it, and would only make the box larger.
      if (Math.hypot(r, (ground(50, 80) + 5 - y) / DEPTH_VISUAL_M_PER_M) > 200) continue;
      assert.ok(y >= lowY && y + BLAST.SILT.HEIGHT_M <= highY, `${y} in ${lowY} to ${highY}`);
      held++;
    }
    assert.ok(held > 200);
  });

  it('makes its box no taller for a wall it does not reach the top of', () => {
    const cliff = (x: number) => (x > 60 ? 100 : -120);
    const beside = laySkirt(0, -115, 0, 200, cliff)!;
    const open = laySkirt(0, -115, 0, 200, () => -120)!;
    assert.deepEqual([beside.lowY, beside.highY], [open.lowY, open.highY]);
  });

  it('stands its front at the reach under reduced motion, and moves nothing', () => {
    const { STILL_S } = BLAST.FRONT;
    let left = Infinity;
    for (let s = 0; s < STILL_S; s += 0.05) {
      const front = frontAt(s, 200, true);
      assert.equal(front.standsM, 200, `${s} s`);
      assert.ok(front.left < left, 'it only fades');
      left = front.left;
    }
    assert.equal(frontAt(STILL_S, 200, true).left, 0);
  });
});

describe('the limit on white flashes (docs/ui-ux.md §11)', () => {
  /** The most of `shown` any one second holds. */
  const most = (shown: readonly number[]): number =>
    Math.max(
      0,
      ...shown.map((from) => shown.filter((at) => at >= from && at < from + 1000).length)
    );

  it('holds no more than three in any second, whatever goes off in it', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let trial = 0; trial < 300; trial++) {
      const flashes = new WhiteFlashes();
      const span = [50, 400, 2000, 9000][trial % 4]!;
      const asked = Array.from({ length: 40 }, () => random() * span)
        .flatMap((at) => BLAST_FLASHES_S.map((s) => at + s * 1000))
        .sort((a, b) => a - b);
      const shown = asked.filter((at) => flashes.ask(at));
      assert.ok(most(shown) <= BLAST.WHITES_PER_S, `${most(shown)} in a second`);
      assert.ok(shown.length >= BLAST.WHITES_PER_S, 'and it is a limit, not a ban');
    }
  });

  it('shows every flash of a blast that goes off alone', () => {
    const flashes = new WhiteFlashes();
    for (const s of BLAST_FLASHES_S) assert.equal(flashes.ask(5000 + s * 1000), true);
  });

  it('keeps a quarter of the glow of one it holds back, and none of the white', () => {
    for (const s of [0.02, 0.1, 0.3]) {
      const [full, held] = [lightAt(s, [true, false, false]), lightAt(s, [false, false, false])];
      assert.equal(held.white, 0);
      assert.ok(Math.abs(held.glow / full.glow - 1 / 4) < 1e-9, `${s} s`);
    }
  });
});

interface Probe {
  blasts: number;
  blastAt: { x: number; y: number; z: number } | null;
  ordnance: number;
  graphicsQuality: { drawn: 'low' | 'high' };
}

/** The view's own parts a test reaches past its public face for. */
interface Inside {
  camera: PerspectiveCamera;
  blasts: { matter: { bubbles: Points; scene: Scene } };
  ordnanceLayer: { positionOf(kind: OrdnanceKind, i: number): { x: number; y: number; z: number } };
  high: { quad: Mesh; blastMaterial: Material; blastPrefilter: Material; material: Material };
}

describe('the conn view on an own blast', () => {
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

  const snapshot = (...ordnance: OwnOrdnance[]): EchoSnapshot => ({
    ...cannedSnapshot(tick++),
    ordnance,
    selfEvents: [],
  });
  /** Hand the view a snapshot, and draw one frame `afterMs` on. */
  const see = (view: PerspectiveView, afterMs: number, ...ordnance: OwnOrdnance[]) => {
    view.applySnapshot(snapshot(...ordnance));
    clock += afterMs;
    pumpAnimationFrames();
  };
  const boot = (quality: 'low' | 'high', parallelLinks = false) => {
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
    view.setGraphicsQuality(quality);
    view.setTerrain(cannedTerrain());
    view.setIdentity(0, Faction.Bathyarch);
    view.setActive(true);
    view.applySnapshot(snapshot());
    pumpAnimationFrames();
    assert.equal(probe().graphicsQuality.drawn, quality);
    return view;
  };
  /** The names of what the last frame drew that is a blast's own. */
  const drawn = () =>
    gl.frameDraws
      .flat()
      .map((o) => (o as Mesh).material as Material)
      .filter((m) => m?.name?.startsWith('blast-'))
      .map((m) => m.name)
      .sort();
  /** The whites burning now, by the blast's slot. */
  const whites = () =>
    BLAST_UNIFORMS.uBlastGlow.value.slice(0, probe().blasts).filter((glow) => glow.x > 1e-4).length;

  it('starts one blast for a mine that rings through three snapshots, and lets it go', () => {
    const view = boot('high');
    see(view, 16, piece());
    assert.equal(probe().blasts, 0, 'an armed mine is a listener');
    const drawnAt = inside(view).ordnanceLayer.positionOf(OrdnanceKind.Mine, 0);

    see(view, 16, gone());
    assert.equal(probe().blasts, 1);
    const at = probe().blastAt!;
    assert.ok(
      Math.hypot(at.x - drawnAt.x, at.y - drawnAt.y, at.z - drawnAt.z) < 0.5,
      'from where the mine was drawn'
    );
    assert.equal(probe().ordnance, 0, 'which its blast has taken the place of');
    assert.deepEqual(drawn(), ['blast-bubbles', 'blast-milk', 'blast-silt']);
    see(view, 200, gone());
    see(view, 200, gone());
    assert.equal(probe().blasts, 1, 'still the one');

    see(view, BLAST_LIFE_S * 1000, ...[]);
    assert.equal(probe().blasts, 0);
    assert.deepEqual(drawn(), [], 'nothing of it is drawn');
  });

  it('composites by the blast’s own programs while it lights the frame, and by the old ones else', () => {
    const view = boot('high');
    const { high } = inside(view);
    const composited = () => high.quad.material;
    assert.equal(composited(), high.material);
    see(view, 16, gone());
    assert.equal(composited(), high.blastMaterial);
    see(view, BLAST_LIT_S * 1000);
    assert.equal(composited(), high.material, 'while its silt still hangs');
    assert.equal(probe().blasts, 1);
  });

  it('lights nothing for a blast behind the camera', () => {
    const view = boot('high');
    const { camera, high } = inside(view);
    see(view, 16, gone());
    assert.ok(BLAST_UNIFORMS.uBlastLit.value === 1);
    // Far off to the side of a canned map 4 km wide, still in the player's own snapshot.
    see(view, 16, gone({ id: 701, x: camera.position.x, y: camera.position.z + 9000 }));
    assert.equal(probe().blasts, 2);
    assert.equal(BLAST_UNIFORMS.uBlastLit.value, 1, 'only the one in view');
    assert.equal(high.quad.material, high.blastMaterial);
  });

  it('draws nothing for a blast at Low, and goes on drawing the piece', () => {
    const view = boot('low');
    see(view, 16, gone());
    assert.equal(probe().blasts, 0);
    assert.equal(probe().ordnance, 1, 'its lamp at full, for as long as it is listed');
    assert.deepEqual(drawn(), []);
    // Turned up while it still rings, the quality starts none late.
    view.setGraphicsQuality('high');
    see(view, 16, gone());
    assert.equal(probe().graphicsQuality.drawn, 'high');
    assert.equal(probe().blasts, 0);
  });

  it('shows no blast for a torpedo that is gone, nor for a mine or a charge that only leaves', () => {
    const view = boot('high');
    see(
      view,
      200,
      piece({ kind: OrdnanceKind.Torpedo, sig: 60 }),
      piece({ id: 701 }),
      piece({ id: 702, kind: OrdnanceKind.DepthCharge, sig: 30 })
    );
    see(view, 200);
    assert.equal(probe().blasts, 0);
    assert.equal(probe().blastAt, null);
  });

  it('starts another for a piece that takes a spent one’s id', () => {
    const view = boot('high');
    see(view, 200, gone());
    see(view, 200, piece({ kind: OrdnanceKind.DepthCharge, sig: 30 }));
    assert.equal(probe().blasts, 1);
    see(view, 200, gone({ kind: OrdnanceKind.DepthCharge }));
    assert.equal(probe().blasts, 2);
  });

  it('keeps the newest of more than it draws', () => {
    const view = boot('high');
    const field = (n: number) =>
      Array.from({ length: n }, (_, i) => gone({ id: 800 + i, x: 1500 + 20 * i }));
    see(view, 16, ...field(BLAST.MAX));
    assert.equal(probe().blasts, BLAST.MAX, 'every mine a player may hold armed, at once');
    const navies = Object.values(Faction).filter((each) => typeof each === 'number');
    assert.equal(BLAST.MAX, Math.max(...navies.map(mineCapFor)));
    see(view, 16, ...field(BLAST.MAX + 3));
    assert.equal(probe().blasts, BLAST.MAX);
    const drawnAt = BLAST_UNIFORMS.uBlastAt.value.map((at) => at.x).sort((a, b) => a - b);
    const newest = Array.from({ length: BLAST.MAX }, (_, i) => 1500 + 20 * (i + 3));
    assert.deepEqual(drawnAt, newest, 'the three that went off first have gone');
  });

  it('flashes white three times a second at the most, over a whole field', () => {
    const view = boot('high');
    // Twelve mines a seventh of a second apart, drawn at 60 frames a second.
    const field = Array.from({ length: BLAST.MAX }, (_, i) =>
      gone({ id: 900 + i, x: 1500 + 20 * i })
    );
    const starts: number[] = [];
    /** Each blast's white in the last frame, by where it is, and whether it was going up. */
    const last = new Map<number, { white: number; up: boolean }>();
    const from = clock;
    for (let frame = 0; frame < 240; frame++) {
      const due = field.filter((_, i) => clock - from >= i * 140);
      if (frame % 12 === 0) view.applySnapshot(snapshot(...due));
      clock += 1000 / 60;
      pumpAnimationFrames();
      for (let i = 0; i < probe().blasts; i++) {
        const x = BLAST_UNIFORMS.uBlastAt.value[i]!.x;
        const white = BLAST_UNIFORMS.uBlastGlow.value[i]!.x;
        const was = last.get(x) ?? { white: 0, up: false };
        const up = white > was.white + 1e-3;
        if (up && !was.up) starts.push(clock);
        last.set(x, { white, up });
      }
    }
    const most = Math.max(
      ...starts.map((a) => starts.filter((b) => b >= a && b < a + 1000).length)
    );
    assert.ok(starts.length > 3, 'they do flash');
    assert.ok(most <= BLAST.WHITES_PER_S, `${most} in one second`);
  });

  it('keeps the glow and the front under reduced motion, and moves nothing', () => {
    const view = boot('high');
    view.setReducedMotion(true);
    see(view, 16, gone());
    assert.equal(probe().blasts, 1);
    assert.deepEqual(drawn(), [], 'no silt, no milk, no bubbles');
    assert.equal(whites(), 0, 'no white');
    const [front, glow, gas] = [
      BLAST_UNIFORMS.uBlastFront.value[0]!,
      BLAST_UNIFORMS.uBlastGlow.value[0]!,
      BLAST_UNIFORMS.uBlastGas.value[0]!,
    ];
    assert.equal(front.x, ORDNANCE.MINE.BLAST_RADIUS_M, 'the reach, from the first frame');
    assert.ok(front.y > 0 && glow.y > 0);
    assert.equal(gas.w, 0);
    let level = glow.y;
    for (let frame = 0; frame < 90; frame++) {
      see(view, 1000 / 60, gone());
      if (front.y > 0) assert.equal(front.x, ORDNANCE.MINE.BLAST_RADIUS_M, 'and it stays there');
      assert.ok(glow.y <= level, 'the glow only fades');
      level = glow.y;
    }
  });

  it('lets every blast go with the match, and when the quality falls to Low', () => {
    const view = boot('high');
    see(view, 16, gone());
    view.setGraphicsQuality('low');
    pumpAnimationFrames();
    assert.equal(probe().blasts, 0);
    assert.equal(BLAST_UNIFORMS.uBlastLit.value, 0);
    view.setGraphicsQuality('high');
    see(view, 16);
    see(view, 16, gone());
    assert.equal(probe().blasts, 1);
    view.resetForNewMatch();
    assert.equal(probe().blasts, 0);
    assert.equal(probe().blastAt, null);
    see(view, 16, gone());
    assert.equal(probe().blasts, 1, 'the next match’s pieces are its own');
  });

  it('asks for a blast’s programs before there is one, and for none when it comes', () => {
    const view = boot('high', true);
    const { high, blasts } = inside(view);
    const program = (material: Material) =>
      (gl.properties.get(material) as { currentProgram?: { isReady(): boolean } }).currentProgram;
    const own = [
      high.blastMaterial,
      high.blastPrefilter,
      blasts.matter.bubbles.material as Material,
      ...blasts.matter.scene.children.map((cloud) => (cloud as Mesh).material as Material),
    ];
    for (const material of own)
      assert.ok(program(material), `${material.name} asked for at the boot`);
    // Each for where it draws: the prefilter into the bloom's target, the composite on the canvas.
    const asks = gl.compiles.flatMap((scene, i) =>
      scene.children.includes(high.quad) ? [gl.compileAsks[i]!.target] : []
    );
    assert.deepEqual(asks, [true, false]);
    assert.equal(high.quad.material, high.material, 'and the ordinary one is put back');

    // Not linked yet: the frame is drawn without the blast's light rather than waiting.
    gl.finishLinking();
    pumpAnimationFrames();
    const before = gl.compiles.length;
    see(view, 16, gone());
    assert.equal(probe().blasts, 1);
    assert.equal(gl.compiles.length, before, 'the first blast asks for nothing');
    assert.equal(high.quad.material, high.blastMaterial);
    for (const material of own)
      assert.equal(program(material)?.isReady(), true, 'and links nothing');
  });

  it('draws a frame without a blast’s light while its programs still link', () => {
    const view = boot('high', true);
    gl.finishLinking();
    pumpAnimationFrames();
    const { high } = inside(view);
    // As a restored context leaves them: asked for again, and out.
    const entry = gl.properties.get(high.blastMaterial) as {
      currentProgram?: { isReady(): boolean };
    };
    entry.currentProgram = { isReady: () => false };
    see(view, 16, gone());
    assert.equal(probe().blasts, 1);
    assert.equal(high.quad.material, high.material);
  });
});
