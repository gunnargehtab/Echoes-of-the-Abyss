/**
 * The resonance storms of a match, drawn (docs/art-direction.md, "A storm"; docs/hazards.md §5;
 * #2643).
 *
 * A storm used to be a ring and a tint. It is now the storm: charge runs out through its floor
 * from the crystal stands, lightning climbs off them, a bank of silt stands up along its edge,
 * each great strike sends a ring of sound over the floor, and debris hangs about it. It gathers,
 * stands and dies down as it sounds (audio/storm.ts), and its red rim stays, which says exactly
 * where it takes hull (EchoRenderer.ts `drawHazards`).
 *
 * Every input is public: the snapshot's phase, which no hull moves (docs/hazards.md §1), the
 * storm's id and the map. So it is one storm for every player, and it answers nothing any of them
 * does. A hazard announces itself, so unheard water does not hide it (docs/ui-ux.md §4.5).
 *
 * This file keeps the storms and their clocks. `stormTime.ts` is a storm in time. What it lights
 * is `stormLight.ts`, in the composite; the bank is `stormBank.ts`, a pass of its own; the bolts
 * and the debris are `stormBodies.ts`; and the crystals shake by `stormShake.ts`. All of them
 * read one set of uniforms, written here once a frame.
 */

import { Frustum, Matrix4, Sphere, type PerspectiveCamera } from 'three';
import { HIGH_GRAPHICS, type HazardState } from '@echoes/shared';
import { WhiteFlashes } from './blastTime.ts';
import { WORLD_LIGHT } from './palette.ts';
import { BANK_TOP, StormBank } from './stormBank.ts';
import { type LitArc, StormBodies } from './stormBodies.ts';
import { STORM_LIGHTS, STORM_RINGS, STORM_STANDS, STORM_UNIFORMS } from './stormLight.ts';
import { CRYSTAL_TALL_M } from './stormShake.ts';
import {
  arcPower,
  beatAt,
  chargeAt,
  ringAt,
  type Spot,
  STORM_OVER_S,
  StormArcs,
  stormClock,
  stormLevel,
  type StormPlace,
} from './stormTime.ts';

const { BANK, CHARGE, HOME_PX_PER_M, MAX, SHAKE_M, STILL_S, STRIKE } = HIGH_GRAPHICS.STORM;

/** The snapshots tell a storm's clock five times a second, and the page keeps it between them. */
const CLOCK = {
  /** Past this far out it is set again, ms, and short of it eased by this share of what it is out. */
  OUT_MS: 250,
  EASES: 0.1,
  /** How long it runs on with no snapshot, ms: two of them missed. */
  RUNS_ON_MS: 400,
} as const;
/** What of a storm stands past its edge or over its floor: its highest bolt, world units. */
const PAST_M = 220;

/** How far out of its reach a strike lights a quarter as bright as at its line (`echoesArcFall`). */
const LIT = 0.294;

/**
 * How far a small bolt so long lights, metres, where the page has so many pixels to a metre: no
 * more of the page than it lights from home, since from near two of them would be a wide flash,
 * and it asks no limit (docs/ui-ux.md §11).
 */
function smallReachM(longM: number, pxPerM: number): number {
  const [whole] = STRIKE.REACH_M;
  const shrinks = (HOME_PX_PER_M / pxPerM) ** 2;
  if (shrinks >= 1) return whole;
  // What is lit round a line, its sides and its two round ends, solved for how far out that is.
  const lit = LIT * whole;
  const area = shrinks * (2 * lit * longM + Math.PI * lit * lit);
  return (Math.sqrt(longM * longM + Math.PI * area) - longM) / (Math.PI * LIT);
}

/** The frame the storms are about to be seen in. */
export interface StormView {
  camera: PerspectiveCamera;
  /** The canvas's height in its own pixels, and how many of them go to one of the page's. */
  heightPx: number;
  perPx: number;
  /** How far the water reaches this frame, world units; 0 where it hides nothing. */
  reachM: number;
}

/** Where a crystal stand is on the map, as the view lists its lights (worldLights.ts). */
export interface StormStand {
  xM: number;
  yM: number;
  scale?: number;
}

interface Kept {
  hazard: HazardState;
  /** When it began to gather and when it was last told of, by the page's clock; null asleep. */
  beganMs: number | null;
  heardMs: number;
  arcs: StormArcs;
  place: StormPlace;
  /** The lowest and the highest ground its bank stands on, world Y. */
  low: number;
  high: number;
}

const VIEW_PROJ = new Matrix4();
const FRUSTUM = new Frustum();
const REACH = new Sphere();

export class Storms {
  readonly bank = new StormBank();
  readonly bodies = new StormBodies();
  private readonly kept = new Map<number, Kept>();
  private stands: Spot[] = [];
  private groundAt: (x: number, z: number) => number = () => 0;
  private widthM = 1;
  private heightM = 1;
  private still = false;
  private drawn = 0;
  /** Whether each great strike in the frame may flash white, asked as it comes. */
  private readonly whites = new Map<number, boolean>();

  /** `flashes` is the view's one ledger of white flashes, which its own blasts ask too. */
  constructor(private readonly flashes = new WhiteFlashes()) {}

  setReducedMotion(reduced: boolean): void {
    this.still = reduced;
  }

  /** Whether this map has a storm at all: one that has none asks for no program of a storm's. */
  get known(): boolean {
    return this.kept.size > 0;
  }

  /** Storms awake in the frame: at 0 it is composited by the program it always was. */
  get count(): number {
    return this.drawn;
  }

  /** Each storm that is awake, for the probe: its id and its own seconds. */
  awake(nowMs: number): { id: number; clockS: number }[] {
    return [...this.kept.values()]
      .map((kept) => ({
        id: kept.hazard.id,
        clockS: Number(this.clock(kept, nowMs).toFixed(2)),
      }))
      .filter(({ clockS }) => clockS >= 0);
  }

  /** The ground a match stands on, now or as a delta has left it, and where its crystals are. */
  stand(
    crystals: readonly StormStand[],
    groundAt: (x: number, z: number) => number,
    widthM: number,
    heightM: number
  ): void {
    this.groundAt = groundAt;
    this.widthM = widthM;
    this.heightM = heightM;
    this.stands = crystals.map(({ xM, yM, scale = 1 }) => ({
      x: xM,
      y: groundAt(xM, yM) + CRYSTAL_TALL_M * scale,
      z: yM,
    }));
    for (const kept of this.kept.values()) Object.assign(kept, this.placed(kept.hazard));
  }

  /** Where a storm stands on this ground. Its arcs start afresh, since they strike off it. */
  private placed(hazard: HazardState): Pick<Kept, 'place' | 'arcs' | 'low' | 'high'> {
    const { id, x, y: z, radiusM } = hazard;
    const { groundAt, widthM, heightM } = this;
    const stands = this.stands.filter((at) => Math.hypot(at.x - x, at.z - z) < radiusM * 0.95);
    // The ground its bank stands on, read round it at three distances and not past the map.
    let [low, high] = [groundAt(x, z), groundAt(x, z)];
    for (let i = 0; i < 72; i++) {
      const turn = (i / 24) * Math.PI * 2;
      const r = radiusM * (BANK.FROM[0] + 0.1 * Math.floor(i / 24));
      const at = groundAt(
        Math.min(widthM, Math.max(0, x + Math.cos(turn) * r)),
        Math.min(heightM, Math.max(0, z + Math.sin(turn) * r))
      );
      [low, high] = [Math.min(low, at), Math.max(high, at)];
    }
    const place = { id, x, z, radiusM, floorY: groundAt(x, z), stands, groundAt, widthM, heightM };
    return { place, arcs: new StormArcs(), low, high };
  }

  /** Read a snapshot's hazards: each storm's phase, and how far through it the storm is. */
  hear(hazards: readonly HazardState[], nowMs: number): void {
    for (const hazard of hazards) {
      if (hazard.kind !== 'resonance-storm') continue;
      let kept = this.kept.get(hazard.id);
      if (kept === undefined) {
        kept = { hazard, beganMs: null, heardMs: nowMs, ...this.placed(hazard) };
        this.kept.set(hazard.id, kept);
      }
      kept.hazard = hazard;
      kept.heardMs = nowMs;
      const t = stormClock(hazard);
      if (t < 0) {
        kept.beganMs = null;
        continue;
      }
      // Eased and not set, so that no bolt is struck twice or skipped for a late snapshot.
      const began = nowMs - t * 1000;
      const out = kept.beganMs === null ? Infinity : began - kept.beganMs;
      kept.beganMs = Math.abs(out) > CLOCK.OUT_MS ? began : kept.beganMs! + out * CLOCK.EASES;
    }
  }

  /** A storm's own seconds now, or -1 while it sleeps or once it is over. */
  private clock({ beganMs, heardMs }: Kept, nowMs: number): number {
    if (beganMs === null) return -1;
    const t = (Math.min(nowMs, heardMs + CLOCK.RUNS_ON_MS) - beganMs) / 1000;
    return t < STORM_OVER_S ? Math.max(0, t) : -1;
  }

  /** Per frame, before the draw: what each storm in the frame is by now, for all that draw it. */
  tick(nowMs: number, view: StormView): void {
    const { camera } = view;
    VIEW_PROJ.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    FRUSTUM.setFromProjectionMatrix(VIEW_PROJ);
    const eye = camera.position;
    const far = ({ place }: Kept): number => Math.hypot(place.x - eye.x, place.z - eye.z);
    const storms = [...this.kept.values()]
      .map((kept) => ({ kept, t: this.clock(kept, nowMs) }))
      .filter(({ kept: { place }, t }) => {
        if (t < 0) return false;
        REACH.center.set(place.x, place.floorY, place.z);
        REACH.radius = place.radiusM + PAST_M;
        return FRUSTUM.intersectsSphere(REACH);
      })
      .sort((a, b) => far(a.kept) - far(b.kept))
      .slice(0, MAX);
    if (storms.length === 0) {
      this.clear();
      return;
    }
    const u = STORM_UNIFORMS;
    this.drawn = u.uStorms.value = storms.length;
    u.uStormViewProj.value.copy(VIEW_PROJ);
    const pxPerM = 0.5 * view.heightPx * camera.projectionMatrix.elements[5]!;
    u.uStormPagePx.value = pxPerM / view.perPx;
    // The active palette's own token, at full.
    const ink = u.uStormInk.value.setHex(WORLD_LIGHT.crystal);
    ink.multiplyScalar(1 / Math.max(ink.r, ink.g, ink.b));
    u.uStormShake.value = this.still ? 0 : SHAKE_M;

    const alive: (LitArc & { level: number })[] = [];
    let [stands, rings] = [0, 0];
    storms.forEach(({ kept, t }, i) => {
      const { place, arcs } = kept;
      const level = stormLevel(t);
      const { runM, whole, pool, band } = chargeAt(t);
      // Reduced motion holds it at one moment of its own, and all of it comes up and goes as one.
      u.uStormAt.value[i]!.set(place.x, place.z, place.radiusM, level);
      u.uStormNow.value[i]!.set(this.still ? STILL_S : t, place.floorY, whole, band);
      const first = stands;
      // One with no stand in it has its middle for one. A stand's turn is its storm's to give, and
      // never the frame's, where the nearer of two comes first.
      for (const [k, at] of (place.stands.length > 0 ? place.stands : [place]).entries()) {
        if (stands >= STORM_STANDS) break;
        const beat = beatAt(this.still ? STILL_S : t, (k * 0.618 + (place.id - 1) * 0.37) % 1);
        u.uStormStand.value[stands++]!.set(at.x, at.z, beat * (this.still ? whole : pool), 0);
      }
      const tall = this.still ? 1 : 0.15 + 0.85 * level;
      u.uStormHas.value[i]!.set(first, stands, this.still ? CHARGE.RUNS_M[1] : runM, tall);
      this.bank.setTall(i, kept.low - 2, kept.high + BANK.HIGH_UP * BANK_TOP * tall);
      const flood = u.uStormFlood.value[i]!.set(place.x, place.z, 0, 0);
      if (this.still) return;
      const now = arcs.at(place, t);
      for (const arc of now.alive) {
        const light = arcPower(arc, t - arc.struckS);
        if (light <= 0) continue;
        const white = arc.kind === 'great' && this.mayFlash(arc.key, nowMs);
        alive.push({ arc, light, level, white });
        if (white && arc.floods && light > flood.z) flood.set(arc.from.x, arc.from.z, light, 0);
      }
      for (const arc of now.ringing) {
        const { runM: out, left } = ringAt(t - arc.struckS, level);
        if (left <= 0 || rings >= STORM_RINGS) continue;
        u.uStormRing.value[rings++]!.set(arc.from.x, arc.from.z, out, left);
      }
    });
    u.uStormRings.value = rings;
    for (const key of this.whites.keys()) {
      if (!alive.some(({ arc }) => arc.key === key)) this.whites.delete(key);
    }
    // What lights the frame, the white ones first: the bank takes those alone. A great strike
    // that may not flash lights nothing but itself, as a spark does: it is as long as the frame.
    const lights = [
      ...alive.filter(({ white }) => white),
      ...alive.filter(({ arc }) => arc.kind === 'snap'),
    ].slice(0, STORM_LIGHTS);
    u.uStormArcs.value = lights.length;
    u.uStormGreats.value = lights.filter(({ white }) => white).length;
    const away = ({ x, y, z }: Spot): number => Math.hypot(x - eye.x, y - eye.y, z - eye.z);
    lights.forEach(({ arc, light, level, white }, i) => {
      const power = light * (white ? STRIKE.LIGHT[1] * (0.3 + 0.7 * level) : STRIKE.LIGHT[0]);
      const to = arc.mid ?? arc.to;
      const onPage = u.uStormPagePx.value / Math.min(away(arc.from), away(to));
      const longM = Math.hypot(to.x - arc.from.x, to.y - arc.from.y, to.z - arc.from.z);
      const reachM = white ? STRIKE.REACH_M[1] : smallReachM(longM, onPage);
      u.uStormArcA.value[i]!.set(arc.from.x, arc.from.y, arc.from.z, power);
      u.uStormArcB.value[i]!.set(to.x, to.y, to.z, reachM);
    });
    const hung = this.still ? 0 : storms.length;
    this.bodies.show(alive, hung, eye, view.reachM, pxPerM, view.perPx);
  }

  /** Whether this great strike may be white, from the first frame that shows it to its last. */
  private mayFlash(key: number, nowMs: number): boolean {
    let may = this.whites.get(key);
    if (may === undefined) this.whites.set(key, (may = this.flashes.ask(nowMs)));
    return may;
  }

  /** Nothing of a storm is drawn this frame. */
  clear(): void {
    if (this.drawn === 0) return;
    this.whites.clear();
    this.drawn = STORM_UNIFORMS.uStorms.value = 0;
    STORM_UNIFORMS.uStormArcs.value = STORM_UNIFORMS.uStormGreats.value = 0;
    STORM_UNIFORMS.uStormRings.value = 0;
    this.bodies.clear();
  }

  /** Another match: its storms are none of the last one's. */
  reset(): void {
    this.clear();
    this.kept.clear();
    this.bank.release();
  }

  dispose(): void {
    this.reset();
    this.bank.dispose();
    this.bodies.dispose();
  }
}
