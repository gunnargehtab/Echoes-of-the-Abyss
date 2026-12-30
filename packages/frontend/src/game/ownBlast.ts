/**
 * The player's own mine or depth charge going off, at the High graphics quality
 * (docs/art-direction.md, "UI FX"; #2512).
 *
 * One of the loudest events in the game used to show as its lamp at full for as long as
 * its bang rang. At High it is now the whole blast: a flash, a pressure front that runs
 * out to the blast's own reach, the gas that swells and falls in and tears, the column of
 * bubbles it climbs away as, and the silt it throws off the floor.
 *
 * Own force only, and every input is resolved: the piece is in its owner's snapshot, which
 * lists a spent one for as long as its bang can be heard. Nothing here says what it hit. A
 * torpedo's end shows nothing at either quality, because its owner is not told of it
 * (docs/systems-combat.md §5), and an enemy's blast is a contact at the tier it earned.
 *
 * This file says when one starts and keeps those alive. `blastTime.ts` is a blast in time.
 * What it lights is `blastLight.ts`, in the composite; the silt, the milk and the bubbles
 * are `blastMatter.ts`. All of them read one set of uniforms, written here once a frame.
 */

import { Frustum, Matrix4, Sphere, Vector3 } from 'three';
import {
  HIGH_GRAPHICS,
  ORDNANCE,
  OrdnanceKind,
  ordnanceStatsFor,
  type OwnOrdnance,
} from '@echoes/shared';
import { BLAST_UNIFORMS } from './blastLight.ts';
import { BlastMatter, type BlastView } from './blastMatter.ts';
import {
  BLAST_FLASHES_S,
  BLAST_LIFE_S,
  BLAST_LIT_S,
  blastHash,
  frontAt,
  gasAt,
  laySkirt,
  lightAt,
  siltAt,
  SKIRT_BOX,
  WhiteFlashes,
  type Skirt,
} from './blastTime.ts';
import { SIG_GLOW_EFOLD } from './glow.ts';

const { BLAST } = HIGH_GRAPHICS;

/**
 * Whether a piece has gone off, and is listed only while its bang can be heard
 * (docs/systems-combat.md §6, §8). The snapshot carries no event for it and needs none, as
 * it needs none for a launch (ordnanceLayer.ts `isLaunch`): a spent mine or charge is
 * listed 0.6 s more at its bang's SIG. No live one reads louder than its kind's own figure,
 * since the one factor on it is a Spore Veil's, which lowers it, and a spent one always
 * does: even in a veil a charge's 85 reads 34, beside the 30 one falls at.
 */
export function hasGoneOff(item: OwnOrdnance): boolean {
  if (item.kind !== OrdnanceKind.Mine && item.kind !== OrdnanceKind.DepthCharge) return false;
  return item.sig > ordnanceStatsFor(item.kind).sig;
}

/**
 * Each own piece the once, on the snapshot that first says it has gone off. The picture and
 * the mix each read a snapshot for themselves, so each keeps one of these, and both start a
 * blast on the same one.
 */
export class GoneOff {
  /** The pieces last listed as gone off. A piece that takes a spent one's id is another. */
  private ringing = new Set<number>();

  read(ordnance: readonly OwnOrdnance[]): OwnOrdnance[] {
    const spent = ordnance.filter(hasGoneOff);
    const fresh = spent.filter(({ id }) => !this.ringing.has(id));
    this.ringing = new Set(spent.map(({ id }) => id));
    return fresh;
  }

  /** Another match: its pieces are none of the last one's. */
  reset(): void {
    this.ringing.clear();
  }
}

/** How far a blast of this kind does harm, metres (docs/systems-combat.md §6, §8). */
export function blastReachM(kind: OrdnanceKind): number {
  return kind === OrdnanceKind.Mine
    ? ORDNANCE.MINE.BLAST_RADIUS_M
    : ORDNANCE.DEPTH_CHARGE.BLAST_RADIUS_M;
}

/**
 * How bright a bang of this SIG burns, against a mine's 90 at 1: gate 3's curve, as every
 * lamp of the player's own reads it. A charge's 85 is 0.70, and one in a Spore Veil is all
 * but dark, since its bang is. It is the light's alone: what a blast stirs up is matter, and
 * no less for being muffled.
 */
export function blastStrength(sig: number): number {
  return Math.min(1, Math.exp((sig - ORDNANCE.MINE.SIG_DETONATION) / SIG_GLOW_EFOLD));
}

/** A sphere round a blast that holds all the light it gives, world units. */
const LIT_REACH_M = 900;

/** Where a piece that has gone off is drawn, as the view finds it. */
export interface BlastPlace {
  x: number;
  /** World Y: its depth, clear of the ground. */
  y: number;
  z: number;
  /** What the acoustic veil leaves of the colour there, 0–1 (docs/ui-ux.md §4.5). */
  shade: number;
}

interface LiveBlast extends BlastPlace {
  bornMs: number;
  reachM: number;
  strength: number;
  /** Its own turn, radians, so that two do not match. */
  turn: number;
  skirt: Skirt | null;
  /** How much of the silt under it was there to throw, 0–1. */
  silt: number;
  /** Which of its flashes are white; `asked` of the three are settled. */
  whites: [boolean, boolean, boolean];
  asked: number;
}

const VIEW_PROJ = new Matrix4();
const FRUSTUM = new Frustum();
const REACH = new Sphere(new Vector3(), LIT_REACH_M);

export class OwnBlasts {
  readonly matter = new BlastMatter();
  /** Newest first. */
  private readonly live: LiveBlast[] = [];
  private readonly gone = new GoneOff();
  private readonly flashes = new WhiteFlashes();
  private still = false;
  /** Where the last one went off, world units, so a drive can frame it. */
  lastAt: { x: number; y: number; z: number } | null = null;

  setReducedMotion(reduced: boolean): void {
    this.still = reduced;
  }

  /** Blasts still drawn. */
  get count(): number {
    return this.live.length;
  }

  /**
   * Read a snapshot's own ordnance. Each piece that has gone off since the last starts one
   * blast where `place` puts it, or none where `place` is null: Low draws none, and a
   * piece that rang there starts none late if the quality is turned up while it does.
   */
  hear(
    ordnance: readonly OwnOrdnance[],
    nowMs: number,
    place: ((item: OwnOrdnance) => BlastPlace) | null,
    groundAt: (x: number, z: number) => number
  ): void {
    const fresh = this.gone.read(ordnance);
    if (place === null) return;
    for (const item of fresh) {
      const at = place(item);
      const reachM = blastReachM(item.kind);
      const skirt = laySkirt(at.x, at.y, at.z, reachM, groundAt);
      this.live.unshift({
        ...at,
        bornMs: nowMs,
        reachM,
        strength: blastStrength(item.sig),
        turn: blastHash(Math.round(at.x * 7 + at.z * 13), item.id) * Math.PI * 2,
        skirt,
        silt: skirt === null ? 0 : this.siltLeft(at, skirt, nowMs),
        whites: [false, false, false],
        asked: 0,
      });
      this.lastAt = { x: at.x, y: at.y, z: at.z };
    }
    // Past the most that are drawn, the oldest goes: its silt is all that is left of it.
    this.live.length = Math.min(this.live.length, BLAST.MAX);
  }

  /**
   * How much silt a blast finds under it, 0–1. A floor gives it up once: what others have
   * just stirred there is aloft, the more of it the nearer they are and the less they have
   * settled. Without it a minefield's clouds summed to a fog that hid the ground.
   */
  private siltLeft(at: BlastPlace, skirt: Skirt, nowMs: number): number {
    let stirred = 0;
    for (const other of this.live) {
      if (other.skirt === null) continue;
      const apart = Math.hypot(other.x - at.x, other.z - at.z);
      const shared = Math.max(0, 1 - apart / (skirt.reachM + other.skirt.reachM));
      const settled = (nowMs - other.bornMs) / (BLAST.SILT.LIFE_S * 1000);
      stirred += shared * Math.max(0, 1 - settled);
    }
    return 1 / (1 + BLAST.SILT.STIRRED * stirred);
  }

  /** Per frame, before the draw: what each blast is by now, for the three that draw it. */
  tick(nowMs: number, view: BlastView): void {
    while (this.live.length > 0 && nowMs - this.live.at(-1)!.bornMs >= BLAST_LIFE_S * 1000) {
      this.live.pop();
    }
    const u = BLAST_UNIFORMS;
    if (this.live.length === 0) {
      u.uBlastLit.value = 0;
      if (this.matter.count > 0) this.matter.update(0, null);
      return;
    }
    this.askWhites(nowMs);
    VIEW_PROJ.multiplyMatrices(view.camera.projectionMatrix, view.camera.matrixWorldInverse);
    u.uBlastViewProj.value.copy(VIEW_PROJ);
    FRUSTUM.setFromProjectionMatrix(VIEW_PROJ);
    u.uBlastInk.value.set(view.glow);
    // Those that light the frame first: the composite reads no further.
    const lights = (blast: LiveBlast): boolean => {
      if (nowMs - blast.bornMs >= BLAST_LIT_S * 1000) return false;
      REACH.center.set(blast.x, blast.y, blast.z);
      return FRUSTUM.intersectsSphere(REACH);
    };
    const lit = this.live.filter(lights);
    const rest = this.live.filter((blast) => !lit.includes(blast));
    u.uBlastLit.value = lit.length;
    [...lit, ...rest].forEach((blast, i) => this.write(blast, i, nowMs, view.scale));
    this.matter.update(this.still ? 0 : this.live.length, view);
  }

  /** Settle which flashes that have come by now are white, in the order they came. */
  private askWhites(nowMs: number): void {
    const due: { blast: LiveBlast; k: number; atMs: number }[] = [];
    for (const blast of this.live) {
      for (let k = blast.asked; k < BLAST_FLASHES_S.length; k++) {
        const atMs = blast.bornMs + BLAST_FLASHES_S[k]! * 1000;
        if (atMs > nowMs) break;
        due.push({ blast, k, atMs });
        blast.asked = k + 1;
      }
    }
    due.sort((a, b) => a.atMs - b.atMs);
    // Reduced motion flashes at nothing, and a flash it held back is not one of the three.
    for (const { blast, k, atMs } of due) blast.whites[k] = !this.still && this.flashes.ask(atMs);
  }

  private write(blast: LiveBlast, i: number, nowMs: number, scale: number): void {
    const u = BLAST_UNIFORMS;
    const s = (nowMs - blast.bornMs) / 1000;
    const { strength } = blast;
    u.uBlastAt.value[i]!.set(blast.x, blast.y, blast.z, s);
    const light = lightAt(s, blast.whites, this.still);
    u.uBlastGlow.value[i]!.set(
      light.white * strength,
      light.glow * strength,
      light.ember * strength,
      strength
    );
    u.uBlastReach.value[i] = blast.reachM;
    const front = frontAt(s, blast.reachM, this.still);
    u.uBlastFront.value[i]!.set(front.standsM, front.left, front.wakeM, blast.shade);
    const gas = gasAt(s);
    u.uBlastGas.value[i]!.set(
      blast.x,
      blast.y + BLAST.GAS.RISE_M * scale * gas.rise,
      blast.z,
      this.still ? 0 : BLAST.GAS.RADIUS_M * scale * gas.r
    );
    u.uBlastSkin.value[i]!.set(gas.lump, gas.tear, s * 1.3 + blast.turn * 5, blast.turn);
    const { skirt } = blast;
    if (skirt === null) {
      u.uBlastSilt.value[i]!.set(0, 0, 0, 0);
      return;
    }
    const silt = siltAt(s, skirt);
    const shows = silt.strength * blast.silt * blast.shade;
    u.uBlastSilt.value[i]!.set(silt.lipM, silt.heightM, shows, silt.churnM);
    u.uBlastSkirt.value[i]!.set(skirt.lowY, skirt.highY, skirt.reachM * SKIRT_BOX, silt.joined);
  }

  /** Let every blast go: another match, or a quality that draws none. */
  clear(): void {
    this.live.length = 0;
    BLAST_UNIFORMS.uBlastLit.value = 0;
    this.matter.update(0, null);
  }

  /** Another match: its pieces are none of the last one's. */
  reset(): void {
    this.clear();
    this.gone.reset();
    this.lastAt = null;
  }

  dispose(): void {
    this.clear();
    this.matter.dispose();
  }
}
