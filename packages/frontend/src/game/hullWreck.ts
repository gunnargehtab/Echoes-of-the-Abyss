/**
 * What a lost hull or building of the player's own shows in the conn view (#2259,
 * docs/art-direction.md "UI FX").
 *
 * A hull that died used to leave the world view between two frames. On the server's
 * `SelfEventKind.Lost` its model is now drawn about two seconds more. Its lamps jolt as a
 * hit's do and gutter out, since a dead hull makes no sound and gate 3's lamps are its
 * sound. A hull loses its way, lists, noses down and sinks; a building stays where it
 * stands. Either thins away, and bubbles in the faction glow climb off it meanwhile.
 *
 * Own force only, and every input is resolved: the event names an entity of the player's,
 * and the wreck starts where that entity was last drawn. It is a draw and no entity: it
 * holds no cell, takes no order and nothing reads it. High alone draws it, by the owner's
 * call of 28 December 2026: the look is in development, and Low does not move for one.
 *
 * This file is the wreck's shape in time, as numbers a test can hold, the list of wrecks
 * alive, and the one shader patch. The view says when one starts
 * (`PerspectiveView.loseHandle`), and the batch that draws it is `RosterBatches.wreck`.
 */

import type { Material } from 'three';
import { flashedGlow, hash, type HullHits } from './hullHit.ts';
import type { RosterBatches } from './rosterBatches.ts';
import type { RosterModelInstance } from './rosterModels.ts';

/**
 * SPEC, this one and those below (docs/art-direction.md "UI FX"): the owner accepted the
 * look as built on 28 December 2026, on the named GPU's frames (#2259).
 *
 * How long a wreck is drawn. The owner picked "about 2 s" on the mock-up.
 */
export const WRECK_LIFE_MS = 2200;
/** SPEC — by when its lamps are out: before the hull is gone, so it is seen dark. */
export const WRECK_LAMPS_MS = 1500;
/** SPEC — the jolt its lamps open on, the blow that took it: a hit's flash, shorter. */
export const WRECK_FLASH_MS = 140;
/**
 * SPEC — the gutter: the lamps hold a random share of what is left for a fourteenth of
 * a second at a time, a smaller share as they die. The eye follows a light that stutters
 * out; one that fades evenly reads as the hull getting farther away.
 */
export const WRECK_GUTTER_HZ = 14;
export const WRECK_GUTTER_DEPTH = 0.85;
/** SPEC — how far a hull sinks in its life, in its own drawn half-lengths. */
export const WRECK_SINK = 1.1;
/** SPEC — the share of its way a hull keeps, and how fast the water takes that. */
export const WRECK_DRIFT = 0.6;
const WRECK_DRAG_PER_S = 0.8;
/** SPEC — how far a hull lists and noses down by the end, radians. */
export const WRECK_ROLL = 0.6;
export const WRECK_PITCH = 0.22;
/** SPEC — the share of its life a wreck is drawn whole before it thins away. */
export const WRECK_FADE_FROM = 0.3;
/** SPEC — one bubble leaves a wreck this often, over this share of its life. */
export const WRECK_BUBBLE_MS = 60;
export const WRECK_BUBBLE_SHARE = 0.8;

/** A wreck at one moment of its life. */
export interface WreckPose {
  /** Its lamps, as a share of the gate-3 factor it rested at when it was lost. */
  lamps: number;
  /** The opening jolt's level, 0–1, which lifts the lamps as a hit's flash does. */
  flash: number;
  /** Seconds of the way it had on that it has travelled. */
  carry: number;
  /** How far it has sunk, in its own drawn half-lengths. */
  sink: number;
  /** Its list and its nose-down, radians, added to the attitude it was lost in. */
  roll: number;
  pitch: number;
  /** How much of it is still drawn, 1 whole and 0 gone. */
  left: number;
}

const smooth = (x: number): number => x * x * (3 - 2 * x);
const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));

/**
 * The wreck `ageMs` after its loss. `side` is +1 or -1, the way it lists and the seed of
 * its gutter, so two hulls lost in one tick do not die in step. A building `stands`: it
 * neither drifts, sinks nor lists. Reduced motion (docs/ui-ux.md §11) holds a hull where
 * it was as well and lets the lamps fall evenly, so what is left is a light going out and
 * a hull thinning away.
 */
export function wreckPose(
  ageMs: number,
  side: number,
  stands: boolean,
  reducedMotion: boolean
): WreckPose {
  const s = Math.max(0, ageMs) / 1000;
  const t = clamp01(ageMs / WRECK_LIFE_MS);
  const dying = clamp01(1 - ageMs / WRECK_LAMPS_MS);
  const flash = clamp01(1 - ageMs / WRECK_FLASH_MS);
  const gutter = reducedMotion
    ? 1
    : 1 - (1 - dying) * WRECK_GUTTER_DEPTH * hash(Math.floor(s * WRECK_GUTTER_HZ) * 7 + side + 3);
  const still = stands || reducedMotion;
  const lean = still ? 0 : smooth(t);
  return {
    lamps: Math.sqrt(dying) * gutter,
    flash: flash * flash,
    carry: still ? 0 : (WRECK_DRIFT * s) / (1 + WRECK_DRAG_PER_S * s),
    // It has lost its buoyancy, so it falls faster as it goes.
    sink: still ? 0 : WRECK_SINK * t * t,
    roll: side * WRECK_ROLL * lean,
    pitch: WRECK_PITCH * lean,
    left: 1 - smooth(clamp01((t - WRECK_FADE_FROM) / (1 - WRECK_FADE_FROM))),
  };
}

/** A lost model as the view hands it over: where it was drawn, and how. */
export interface WreckStart {
  model: RosterModelInstance;
  /** Where it was drawn when it was lost, world units, and its attitude there. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  roll: number;
  pitch: number;
  /** The way it had on, world units a second. */
  vx: number;
  vz: number;
  /** Its drawn half-length, which its sink and its bubbles are sized by. */
  radiusM: number;
  /** The readability scale all of that was drawn at, which the dolly may move meanwhile. */
  scale: number;
  /** True for a building, which stays where it stands. */
  stands: boolean;
  /** Gate 3's lamp factor it rested at, which its lamps fall from. */
  rest: number;
  /** The way it lists, +1 or -1, and the seed of its gutter. */
  side: number;
}

interface Wreck extends WreckStart {
  bornAt: number;
  nextBubbleAt: number;
}

/**
 * Every lost model still drawn. Each is a pure function of the clock from where it
 * started, so a frame that comes late draws it where it would have been, and its bubbles
 * leave from where it was when each was due.
 */
export class Wrecks {
  private readonly alive: Wreck[] = [];

  /** `models` draws them, and `bubbles` is the ring their trail is thrown into. */
  constructor(
    private readonly models: RosterBatches,
    private readonly bubbles: HullHits
  ) {}

  /** Wrecks drawn this frame, for the probe and the tests. */
  get count(): number {
    return this.alive.length;
  }

  /** An attached model becomes a wreck, from where the view last drew it. */
  start(start: WreckStart, nowMs: number): void {
    this.models.wreck(start.model);
    this.alive.push({ ...start, bornAt: nowMs, nextBubbleAt: nowMs });
  }

  /**
   * One frame: each wreck's lamps, place and what is left of it, and the bubbles due
   * since the last. One whose life has run is let go. `drawScale` is the view's
   * readability scale, which moves with the dolly, and `floorAt` the lowest a hull may be
   * drawn over a point of the ground. Before the ring's own tick, which places what this
   * throws.
   */
  tick(
    nowMs: number,
    drawScale: number,
    floorAt: (x: number, z: number) => number,
    reducedMotion: boolean
  ): void {
    for (let i = this.alive.length - 1; i >= 0; i--) {
      const wreck = this.alive[i]!;
      const age = nowMs - wreck.bornAt;
      if (age >= WRECK_LIFE_MS) {
        this.models.detach(wreck.model);
        this.alive.splice(i, 1);
        continue;
      }
      const { model } = wreck;
      const pose = wreckPose(age, wreck.side, wreck.stands, reducedMotion);
      model.glow = flashedGlow(wreck.rest * pose.lamps, pose.flash);
      model.left = pose.left;
      const x = wreck.x + wreck.vx * pose.carry;
      const z = wreck.z + wreck.vz * pose.carry;
      // What was measured at the loss rides the scale as the model does. A building's
      // footing is `groundM` of its model over the ground (rosterModels.ts `standingY`), so
      // a wreck held at the height it was lost at would leave the ground with the dolly.
      const radiusM = (wreck.radiusM * drawScale) / wreck.scale;
      const y = wreck.stands ? wreck.y + model.groundM * (drawScale - wreck.scale) : wreck.y;
      // Never under the ground, and never lifted to it: a hull lost on the bottom stays there.
      const floor = Math.min(y, floorAt(x, z));
      model.root.position.set(x, Math.max(y - radiusM * pose.sink, floor), z);
      model.root.rotation.set(
        wreck.roll + pose.roll,
        -wreck.yaw,
        -(wreck.pitch + pose.pitch),
        'YZX'
      );
      model.root.scale.setScalar(model.baseScale * drawScale);
      this.models.place(model);
      const last = wreck.bornAt + WRECK_BUBBLE_SHARE * WRECK_LIFE_MS;
      while (wreck.nextBubbleAt <= nowMs && wreck.nextBubbleAt < last) {
        const then = wreckPose(
          wreck.nextBubbleAt - wreck.bornAt,
          wreck.side,
          wreck.stands,
          reducedMotion
        );
        this.bubbles.bubble(
          wreck.x + wreck.vx * then.carry,
          Math.max(y - radiusM * then.sink, floor),
          wreck.z + wreck.vz * then.carry,
          radiusM,
          wreck.nextBubbleAt
        );
        wreck.nextBubbleAt += WRECK_BUBBLE_MS;
      }
    }
  }

  /** Let every wreck go at once: a new match, or the quality they were drawn at left. */
  clear(): void {
    for (const wreck of this.alive) this.models.detach(wreck.model);
    this.alive.length = 0;
  }
}

/** How much of an instance is left, per instance of a wreck batch (rosterBatches.ts). */
export const LEFT_ATTRIBUTE = 'instanceLeft';

const WRECK_KEY = ':wreck-1';
const WRECK_BLEND_KEY = ':wreck-blend-1';

/**
 * Make a material discard what its instance has lost. A hash and no blend: the cladding
 * stays opaque, so it keeps writing depth, and at High the world pass's alpha keeps
 * meaning what the swim spared (highFrame.ts) where a blend would have written a share of
 * the hull there. A finish that mixes its own colour writes a whole alpha over the
 * material's (coats.ts), so what is left is put in just before the hash reads it.
 *
 * A part that blends already, a Spore Veil's haze or a Sounding Spire's shimmer, keeps its
 * blend and its own faint alpha, less what is gone. Hashed at what is left, a haze drawn at
 * 16% would turn solid the moment its building was lost, and that is a light coming on.
 *
 * Chained onto any earlier patch, on a copy a wreck batch owns and never on a template's.
 */
export function thinAway(material: Material): void {
  const blends = material.transparent;
  if (!blends) material.alphaHash = true;
  const before = material.onBeforeCompile;
  const key = material.customProgramCacheKey;
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
#ifdef USE_INSTANCING
attribute float ${LEFT_ATTRIBUTE};
#endif
varying float vInstanceLeft;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
#ifdef USE_INSTANCING
	vInstanceLeft = ${LEFT_ATTRIBUTE};
#else
	vInstanceLeft = 1.0;
#endif`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vInstanceLeft;')
      .replace(
        '#include <alphahash_fragment>',
        `diffuseColor.a ${blends ? '*=' : '='} vInstanceLeft;\n#include <alphahash_fragment>`
      );
  };
  material.customProgramCacheKey = () =>
    `${key.call(material)}${blends ? WRECK_BLEND_KEY : WRECK_KEY}`;
}
