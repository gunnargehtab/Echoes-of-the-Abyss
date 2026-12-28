/**
 * The environment prop layer of the conn view: one `InstancedMesh` per prop
 * part, standing on the seabed — docs/graphics-standards.md "The environment
 * branch", gate 6.
 *
 * Kept out of PerspectiveView so the 1,000-line view stays the camera's file:
 * the view owns *when* (the terrain rebuild cadence, which ground deltas
 * already trigger — CoralRuins collapse reactivity comes free) and this class
 * owns *what*. Instancing is the whole budget argument: a slug costs as many
 * draw calls as its template has materials (≤ 2 by intake), however many
 * instances stand on the map. Frustum culling is off per instance mesh — one
 * mesh spans the whole map, so per-instance culling never happens anyway and
 * a wrong bounding sphere would flicker the lot; within the gate-6
 * reservation it is not needed. Region chunking is the future option if the
 * probe ever says otherwise.
 *
 * Sway (epic #308 PR-3) is the one thing here that runs per frame, and it is
 * one uniform write per bending template — the displacement itself is in the
 * vertex shader (environmentModels.ts), so the 60 Hz path carries no
 * geometry work and the instance matrices never change. The chimneys' steam
 * (ventPlume.ts, #1514) is the same bargain: one `Points` written per rebuild,
 * and a clock uniform per frame.
 */

/**
 * TUNABLE — the current's phase under reduced motion. The sway shader is
 * evaluated at this one fixed time, so kelp holds a still, per-instance lean
 * instead of moving: the rigid fallback, drawn by the same code path.
 */
const SWAY_HOLD_S = 1.7;

/**
 * TUNABLE — a kelp bed lying open (#2366). A cutter, a blast or a bare crop
 * stops a bed gripping (docs/hazards.md §4), and its kelp lies down for as
 * long as it does: to `LAID` of its height, over `FALL_S`, and back up over
 * `RISE_S`. The phase is all the wire says of a bed, so a bed half cut and a
 * whole one stand alike, and no player learns the crop from the plants.
 */
const BED_OPEN = { LAID: 0.14, FALL_S: 1.6, RISE_S: 4 } as const;

import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { HazardPhase, HIGH_GRAPHICS } from '@echoes/shared';
import type { HazardState, PublicLandmark, ResourceNodeInfo } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import {
  ENVIRONMENT_PROPS,
  placeAll,
  propSpec,
  type KelpBed,
  type LandmarkStand,
  type PropPlacement,
} from './environment.ts';
import {
  envTemplate,
  wearWorldLight,
  type EnvTemplate,
  type SwayUniforms,
  templateLighting,
} from './environmentModels.ts';
import {
  decorationMatrix,
  decorationPose,
  freeWaterPlacements,
  type DecorationPose,
} from './freeWaterDecoration.ts';
import { LIFE_SEEN_M, mapLife } from './mapLife.ts';
import type { WorldLightSite } from './worldLights.ts';
import { StippleCloud, type StippleFrame } from './faunaStipple.ts';
import { FURNITURE_DOT_GAIN } from './ladder.ts';
import {
  lampCentres,
  landmarkTemplate,
  siftSites,
  wearCivicLamp,
  type LandmarkStateTemplate,
  type LandmarkTemplate,
} from './landmarkModels.ts';
import { depthToWorldY } from './perspectiveTerrain.ts';
import {
  BOUNCE_GAIN,
  bounceIrradiance,
  LANDMARK_LUMINANCE_CEILING,
  FALL_SECONDS,
  LAMP_COUNT,
  lampLevels,
  LIGHT_BUCKET_MS,
  setCourtBounceCompiled,
} from './landmarkLight.ts';
import { CollapseCloud, LandmarkSift, SIFT_SITE_CAP, type SiftSite } from './landmarkSift.ts';
import type { LandmarkState } from '@echoes/shared';
import type { WorldLook } from './tutorialLook.ts';
import type { MaskLandmarkPart } from './archMask.ts';
import { setDistanceGradeOn } from './distanceGrade.ts';
import { VentPlume, plumeSites, type PlumeSite } from './ventPlume.ts';
import { copyStaged, LIFE_GLOW_KIND, LifeGlow } from './lifeGlow.ts';
import { JellyLights, jellyPulse, jellyWaveGain, tintJellyMembrane } from './jellyLight.ts';
import { resetLanternSpill, spillLantern } from './lanternSpill.ts';
import { writeCombLights } from './combLight.ts';
import {
  ACTIVE_PALETTE,
  COMB_LIGHT,
  JELLY_LANTERN,
  WORLD_LIGHT,
  type PaletteName,
  type WorldLightFamily,
} from './palette.ts';
import { VentSmoke } from './ventSmoke.ts';
import { ArchFall, debrisT } from './archFall.ts';
import { FallDust } from './fallDust.ts';
import { risen, type RisingRock } from './risingRock.ts';
import { FieldHaze, hazeSites } from './fieldHaze.ts';
import { StandCasters } from './standCast.ts';

const ARCH_FALL = HIGH_GRAPHICS.ARCH_FALL;

/** Milliseconds between two frames that no slow machine takes: the page was hidden. */
const HIDDEN_MS = 2000;

const TMP_MATRIX = new Matrix4();
const TMP_QUAT = new Quaternion();
const TMP_POS = new Vector3();
const TMP_FACE = new Vector3();
const TMP_SCALE = new Vector3();
const LAY_X = new Vector3();
const LAY_Y = new Vector3();
const LAY_Z = new Vector3();
const Y_AXIS = new Vector3(0, 1, 0);
const TMP_COLOR = new Color();

/** The arch study's development switches (`EnvironmentLayer.setStudySwitches`). */
export interface StudySwitches {
  pools: boolean;
  lamps: boolean;
  bounce: number;
  /** The distance grade (distanceGrade.ts), on the ground and props rather than the landmark. */
  grade: boolean;
  /** The landmark's diffuse ceiling (landmarkLight.ts `LANDMARK_LUMINANCE_CEILING`). */
  ceiling: number;
  /**
   * The collapse held at this many seconds after its ground change, its debris
   * and High's stones, rock and dust, for a frame or a GPU reading of it; null
   * lets it run. Set before the change arrives: a fall that has settled has
   * nothing to hold.
   */
  fallS: number | null;
}

/** How many lamps a state carries: the intact state's four, the ruined state's none. */
function lampCount(state: LandmarkStateTemplate): number {
  return lampCentres(state).length;
}

/**
 * Turn `TMP_QUAT` and lower `TMP_POS` so a plan lies along the ground: to the
 * slope between its ends and its sides, and down by the most that would leave
 * air under any of them or its middle (#2371).
 */
function layDown(
  { xM, yM, yawRad, scale }: PropPlacement,
  [longM, acrossM]: readonly [number, number],
  groundY: (xM: number, yM: number) => number
): void {
  const [cos, sin] = [Math.cos(yawRad), Math.sin(yawRad)];
  const [a, b] = [(longM * scale) / 2, (acrossM * scale) / 2];
  const east = groundY(xM + a * cos, yM - a * sin);
  const west = groundY(xM - a * cos, yM + a * sin);
  const south = groundY(xM + b * sin, yM + b * cos);
  const north = groundY(xM - b * sin, yM - b * cos);
  const [rise, lean] = [(east - west) / (2 * a), (south - north) / (2 * b)];
  LAY_X.set(cos, rise, -sin).normalize();
  LAY_Z.set(sin, lean, cos);
  LAY_Y.crossVectors(LAY_Z, LAY_X).normalize();
  LAY_Z.crossVectors(LAY_X, LAY_Y);
  TMP_QUAT.setFromRotationMatrix(TMP_MATRIX.makeBasis(LAY_X, LAY_Y, LAY_Z));
  TMP_POS.y = Math.min(groundY(xM, yM), (east + west) / 2, (south + north) / 2);
}

/** A model-space plan offset turned by a landmark's yaw, as the instance matrix turns it. */
function turned(x: number, z: number, yawRad: number): [number, number] {
  const cos = Math.cos(yawRad);
  const sin = Math.sin(yawRad);
  return [x * cos + z * sin, -x * sin + z * cos];
}

export class EnvironmentLayer {
  /**
   * `seatStones` sinks each loose stone a share of its height into the silt
   * (`PropSpec.buryFraction`, docs/art-direction.md "Silt detail and seated
   * stones — SPEC"). It travels with the silt detail: a stone seated over
   * ground with no scour baked round it would read as a hole in the map.
   */
  constructor(
    private readonly look: WorldLook = 'standard',
    private readonly seatStones = false
  ) {
    this.decorativeDots =
      look === 'free-water'
        ? new StippleCloud('decoration', {
            periodS: 1,
            squeeze: 0,
            stretch: 0,
            trailSqueeze: 0,
            trailLag: 0,
            twinkle: 0,
            twinkleS: 1,
            lift: 0,
            burst: false,
          })
        : null;
  }

  private readonly decorativeDots: StippleCloud | null;
  /** Points of the fry's cloud that stand on a deep fish's seats, at High. */
  private seatLights = 0;
  private fixtureBatches = new Map<
    string,
    {
      template: EnvTemplate;
      meshes: InstancedMesh[];
      list: PropPlacement[];
      keys: string[];
    }
  >();
  private fixtureGround: ((x: number, y: number) => number) | null = null;
  private matchMs = 0;
  /**
   * Whether the view draws a world pass: the High graphics quality
   * (highFrame.ts). The crater's fixture then stands High's own slots beside
   * Low's (docs/free-water-slice.md §5, "High's own life") and draws each
   * body from its High template (lifeLight.ts). The caller rebuilds, as for
   * every other change to what stands on the ground.
   */
  private worldPass = false;
  /**
   * Whether this map's places hold the decorative animals (mapLife.ts, #2367):
   * a skirmish map's, where the view draws a world pass. A mission's water
   * holds what its author put in it and nothing more.
   */
  private life = false;
  /** Where the view's eye stood on the last tick, for what is too far to draw. */
  private readonly eye = new Vector3();

  /** Added to the scene once by the view; rebuilt in place. */
  readonly group = new Group();
  readonly casters = new StandCasters();
  /** Every standing chimney's steam, one draw; in the group while a column stands. */
  readonly plume = new VentPlume();
  /** Every field's sediment haze, one draw; in the group while a field stands (#1555). */
  readonly haze = new FieldHaze();
  /** The arch study's silt sift, one draw; in the group while a landmark stands (#1637). */
  readonly sift = new LandmarkSift();
  /** The collapse's cloud at Low, one draw, alive for the 14 s after the ground change. */
  readonly cloud = new CollapseCloud();
  /**
   * The collapse's dust at High, in place of that cloud (#2429). It hangs on
   * no group: the view hands it to the High frame, whose scatter pass draws it
   * while any is aloft (highFrame.ts), so a rebuild mid-fall never drops it.
   */
  readonly dust = new FallDust();
  /**
   * The light the crater's fry carry of their own at High, and the deep
   * fish's seats (#1857): one draw in the world pass, in the group while the
   * view draws one (lifeGlow.ts, #1837).
   */
  readonly glow = new LifeGlow();
  /**
   * The points of light the crater's jellies carry at High, in their own
   * token: the glow round each bell, its seats and its strands' beads
   * (jellyLight.ts, #1837). One more draw in the world pass, in the group
   * while the view draws one, and placed there by its bells' own matrices. The
   * far bloom's lanterns are jellies of the same file, so their points are
   * this cloud's too and the river over the bowl adds no draw (#1859).
   */
  readonly lantern = new JellyLights();
  /**
   * The points of light the crater's comb jellies carry at High, in their
   * own token: the glow round each body and the beads of its eight comb rows
   * (combLight.ts, #1858). One more draw in the world pass, in the group
   * while the view draws one. A point's level is its own, so the cloud's is 1.
   */
  readonly comb = new LifeGlow(COMB_LIGHT, 1, 'comb_light');
  /**
   * What a chimney breathes at High, one draw in the world pass, in place of
   * `plume`; in the group while a column stands and the view draws a world
   * pass (ventSmoke.ts, #1837; every map's chimneys since #1853).
   */
  readonly smoke = new VentSmoke();
  /**
   * Where each light a body carries stood on the last tick, and its width
   * and level beside it, five floats a light, for `glow` to copy.
   */
  private glintAt = new Float32Array(0);
  /** The same of each comb jelly's points, for `comb`. */
  private combAt = new Float32Array(0);

  /** Guards late template loads: a load that finishes after another rebuild
   * (new terrain, teardown) must not resurrect stale placements. */
  private generation = 0;
  private props = 0;
  private propTris = 0;
  /** Public landmarks standing, and the triangles their drawn states cost (gate 6). */
  private landmarksStanding = 0;
  private landmarkTris = 0;
  /**
   * The map's public landmarks this layer draws (docs/graphics-standards.md
   * gate 1): none, unless the view hands it the map's table, which it does
   * on the prologue's look alone (archStudy.ts). Stood from the terrain each
   * default rebuild, in the state its own cells give, so a ground delta that
   * turns the anchor cells to rock stands the ruin on the same rebuild that
   * re-shades them, and a session whose first ground already holds the
   * collapse stands it from its first frame.
   */
  private landmarks: readonly PublicLandmark[] = [];
  /** The templates standing in this build whose light and motion this layer drives. */
  private lit: LandmarkTemplate[] = [];
  /**
   * The state a frame last showed each landmark in, across rebuilds: the
   * collapse sequence starts only on a rebuild that turns an intact landmark
   * ruined in this same layer (the received ground change), never on a layer
   * whose first ground already holds the ruin (a reload after 10:40), which
   * stands it from its first frame and plays nothing. Nor on a reconnection,
   * which hands over the opening ground and the match's history on it before any
   * frame (GameClient.ts). So it is taken in `tick`, and cleared by a whole
   * ground (`forgetShown`) and by `reset`, not by `clear`, since a rebuild is
   * exactly the moment it is read.
   */
  private lastStates = new Map<string, LandmarkState>();
  /** When the last frame was drawn, by `tick`'s clock; before the first, never. */
  private frameMs = Infinity;
  /** The sonar bucket the lamps were last stepped on. */
  private lampBucket = -1;
  /**
   * The study's development switches (§9: "Read C's GPU time with the pools
   * on and off", and the lamp-glass and lit-stone readings, which need each
   * alone): pools off zeroes every pool, lamps off darkens the glass. Both on
   * is the study; the harness flips them through the view's probe hook.
   */
  private switches: StudySwitches = {
    pools: true,
    lamps: true,
    bounce: BOUNCE_GAIN,
    grade: true,
    ceiling: LANDMARK_LUMINANCE_CEILING,
    fallS: null,
  };
  /**
   * Every landmark part this layer stands, with its stand and its pools'
   * uniforms: the study's per-material mask (archMask.ts) and the model-space
   * windows the §11 readings project (#1683).
   */
  private landmarkParts: (MaskLandmarkPart & { stand: LandmarkStand })[] = [];
  /** The lit landmarks standing, with their stands, for the lamp positions the probe projects. */
  private litStands: { template: LandmarkTemplate; stand: LandmarkStand }[] = [];
  /** The collapse's clock, milliseconds on the bucket, while the debris falls; null at rest. */
  private fallStartedMs: number | null = null;
  private falling = false;
  /**
   * The stones the standing arch comes apart into at High (archFall.ts, #2435),
   * and the meshes that draw them: standing with it unseen, and drawn while
   * they fall. `fellXM` is where along the map the landmark they are of stands.
   */
  private readonly stones = new ArchFall();
  private stoneMeshes: InstancedMesh[] = [];
  private fellXM = 0;
  /**
   * What stood on an old floor that is still drawn while rock comes up over it
   * (`leave`), with its place and the height of that floor there.
   */
  private left = new Map<PropPlacement, { place: Matrix4; floorY: number }>();
  /** What stands on ground that is still coming up, with its own place on it (`sink`). */
  private sunk:
    { mesh: InstancedMesh; instance: number; placement: PropPlacement; place: Matrix4 }[] | null =
    null;
  /**
   * What stands in this build wearing a licensed world light: each prop
   * template with its family, and each landmark with its lamps
   * (docs/style-neon-noir.md "Rule 5 in the colour-vision palettes"). A
   * family's token is the active palette's, laid as each stands and again by
   * `tick` on the frame the palette changes, since the files hold the
   * standard palette's.
   */
  private licensed: { family: WorldLightFamily; template: EnvTemplate }[] = [];
  private lamplit: LandmarkTemplate[] = [];
  /** The palette those were last laid in. */
  private wornPalette: PaletteName = ACTIVE_PALETTE.name;
  /** Sway handles of the templates standing in this build, ticked per frame. */
  private swaying: SwayUniforms[] = [];
  private reducedMotion = false;
  /**
   * The room's resource fields, stood as ore by the default placement
   * (environment.ts `scatterFields`, #1555). Held here because they arrive
   * on their own message after the ground and outlive its rebuilds.
   */
  private fields: readonly ResourceNodeInfo[] = [];
  /** The room's kelp beds (environment.ts `scatterBeds`), held as the fields are. */
  private beds: readonly KelpBed[] = [];
  /** Whether its open kelp is a garden's, and stands in lines (environment.ts `GARDEN`). */
  private garden = false;
  /** The floor as drawn, where the view erodes the cells (environment.ts `MapDressing.floorM`). */
  private drawnFloorM: ((xM: number, yM: number) => number) | undefined;
  /**
   * What the rule stood on the last `rebuild`, and on which ground. A model
   * that lands stands the layer again (`stand`), a dozen or more as a match
   * opens, and the world's light reads the same places: neither asks the rule
   * a second time, the free-water study's fixture aside. A caller's `rebuild` always does, since a ground is changed
   * in place and every setter below leaves the rebuild to its caller.
   */
  private dressed: { terrain: TerrainPayload; all: ReturnType<typeof placeAll> } | null = null;
  /** Which of them lie open, and how much of its height each one's kelp stands at now. */
  private bedOpens: boolean[] = [];
  private bedHeights: number[] = [];
  /** The meshes standing in this build that hold a bed's plants, to pose again as one falls. */
  private bedded: { meshes: InstancedMesh[]; list: PropPlacement[]; sinkM: number }[] = [];
  private bedGround: ((xM: number, yM: number) => number) | null = null;
  private bedTickMs: number | null = null;
  /**
   * The acoustic veil's ground shade (acousticVeil.ts, docs/ui-ux.md §4.5),
   * the view's display-space multiplier at a point, carried on each instance's
   * colour into the shader (veilShading.ts `installPropVeil`).
   *
   * Props take it because they stand *on* the ground: a kelp bed at full
   * colour over a chart that has gone cold reads as a renderer that forgot
   * one layer, not as water nobody is listening to. Held here rather than
   * passed per rebuild because the two cadences differ — the ground rebuilds
   * when it changes, the veil moves with the fleet — so a rebuild has to be
   * able to re-apply the shade it last had.
   */
  private shade: ((xM: number, yM: number, out: Color) => void) | null = null;
  /** What each instanced mesh in this build stands on, for a reshade. */
  private shaded: Array<{ mesh: InstancedMesh; list: PropPlacement[] }> = [];

  /**
   * Where the props this layer stands carry a licensed world light, by family
   * (docs/style-neon-noir.md "World light"; environment.ts `worldLight`): the
   * High graphics quality's sources (worldLights.ts). Read off the same pure
   * placements `rebuild` stands, so it does not wait on a model decoding. A
   * swimming fixture is life, not ground, and a disabled one stands nothing.
   */
  worldLightSites(terrain: TerrainPayload): WorldLightSite[] {
    const placements =
      this.look === 'free-water'
        ? freeWaterPlacements(terrain, true, this.worldPass)
        : this.dressing(terrain).placements;
    const sites: WorldLightSite[] = [];
    for (const placement of placements) {
      if (placement.disabled === true || placement.motion !== undefined) continue;
      if (placement.glow === 0) continue;
      const family = propSpec(placement.slug)?.worldLight ?? 'none';
      if (family === 'none') continue;
      sites.push({
        family,
        xM: placement.xM,
        yM: placement.yM,
        scale: placement.scale * (placement.glow ?? 1),
        ...(placement.bed === undefined ? {} : { bed: placement.bed }),
        ...(placement.reef === undefined ? {} : { reef: placement.reef }),
      });
    }
    return sites;
  }

  /** Everything the default rebuild stands on a map: the pure rule, given what this layer holds. */
  private dressing(terrain: TerrainPayload): ReturnType<typeof placeAll> {
    if (this.dressed?.terrain === terrain) return this.dressed.all;
    const all = placeAll(terrain, ENVIRONMENT_PROPS, this.look, this.fields, this.landmarks, {
      beds: this.beds,
      garden: this.garden,
      high: this.worldPass,
      floorM: this.drawnFloorM,
    });
    this.dressed = { terrain, all };
    return all;
  }

  /**
   * Rebuild the layer for a terrain. `groundY` is the view's own seabed
   * function — the same heights the terrain mesh stands on, so props sit on
   * the drawn ground, crag and all, rather than on the authored floor.
   */
  rebuild(
    terrain: TerrainPayload,
    groundY: (xM: number, yM: number) => number,
    placements?: readonly PropPlacement[],
    stands?: readonly LandmarkStand[]
  ): void {
    this.dressed = null;
    this.stand(terrain, groundY, placements, stands);
  }

  /** Stand the layer: a `rebuild`'s work, and again as each model lands, on the places it had. */
  private stand(
    terrain: TerrainPayload,
    groundY: (xM: number, yM: number) => number,
    placements?: readonly PropPlacement[],
    stands?: readonly LandmarkStand[]
  ): void {
    const generation = ++this.generation;
    if (this.look === 'free-water' && placements === undefined) {
      this.rebuildFixture(terrain, groundY, generation);
      return;
    }
    this.clear();
    // Only the default placement stands the fields, so only it hazes them: the
    // opt-in study hands in its own budgeted list and stands no field. A
    // caller that hands in placements hands in the landmarks admitted beside
    // them (environment.ts `placeAll`), or none.
    const standsFields = placements === undefined;
    if (placements === undefined) {
      const all = this.dressing(terrain);
      placements = all.placements;
      stands = all.landmarks;
    }
    // The study's light and motion ride the default rebuild alone: the
    // session's layer, on the received ground. A layer handed its placements
    // (the region's baseline detail, drawn on the board without its session)
    // stands the landmark from a still template of its own, with no pool, no
    // guttering, no sway and no sift, the glass at its steady level, so the
    // session's clocks never reach the board's arch and the session's state
    // never switches the board's pools.
    const sifts: SiftSite[] = [];
    for (const stand of stands ?? []) {
      const template = this.standLandmark(stand, terrain, !standsFields, () => {
        if (generation === this.generation) {
          this.stand(terrain, groundY, standsFields ? undefined : placements, stands);
        }
      });
      if (template === null || !standsFields) continue;
      const prior = this.lastStates.get(stand.landmark.slug);
      if (template.uniforms === null) continue;
      this.lit.push(template);
      this.litStands.push({ template, stand });
      const state = template.states[stand.state];
      const { landmark } = stand;
      const originY = depthToWorldY(landmark.originFloorM);
      // The pools are the intact state's lamps': none on the ruined state
      // (§8), whose stone shares the intact state's materials, so the count
      // is switched with the state and the lamps go dark on this rebuild —
      // the first bucket after the cells turned to rock.
      template.uniforms.uPoolCount.value =
        stand.state === 'intact' && this.switches.pools
          ? Math.min(state.nodes.size, LAMP_COUNT, lampCount(state))
          : 0;
      for (const at of siftSites(state, stand.state).slice(0, SIFT_SITE_CAP[stand.state])) {
        const [x, z] = turned(at.x, at.z, landmark.yawRad);
        sifts.push({
          x: landmark.anchorXM + x,
          y: originY + at.y,
          z: landmark.anchorYM + z,
          xM: landmark.anchorXM,
          yM: landmark.anchorYM,
        });
      }
      // The collapse: this layer stood it intact and now stands it ruined,
      // on the ground change it just received. Reduced motion cuts to the
      // ruin with no sequence and no cloud (§8).
      if (prior === 'intact' && stand.state === 'ruined' && !this.reducedMotion) {
        this.falling = true;
        this.fallStartedMs = null;
        template.uniforms.uFallT.value = 0;
        // Along the wall's foot, where the face meets the floor (§6), from
        // the plan's west end to its east.
        const plan = stand.spec.plan.ruined;
        const foot = stand.spec.faceFootZ;
        const [wx, wz] = turned(plan.x[0], foot, landmark.yawRad);
        const [ex, ez] = turned(plan.x[1], foot, landmark.yawRad);
        const [sx, sz] = turned(0, 1, landmark.yawRad);
        const line = [
          new Vector3(landmark.anchorXM + wx, originY, landmark.anchorYM + wz),
          new Vector3(landmark.anchorXM + ex, originY, landmark.anchorYM + ez),
        ] as const;
        const south = new Vector3(sx, 0, sz);
        if (!this.worldPass) {
          this.cloud.build(line, south);
          this.group.add(this.cloud.points);
        }
        // High's, in place of those motes. Raised at either quality, so one
        // chosen in the middle of the fall finds it where it would be.
        this.dust.raise(line, south, this.shade);
        if (this.worldPass) {
          this.stones.start();
          this.fellXM = landmark.anchorXM;
          this.casters.clear();
        }
      }
      // A stone's program links while the arch still stands. Once it is down,
      // a rebuild stands them again only while they fall.
      if (this.worldPass && (stand.state === 'intact' || this.stones.seconds !== null)) {
        const at = this.landmarkPlace(stand, terrain);
        for (const part of this.stones.of(template, stand.spec)) {
          const mesh = this.standPart(part, at, `${landmark.slug}:stones`);
          mesh.visible = this.stones.seconds !== null;
          this.stoneMeshes.push(mesh);
        }
      }
    }
    this.sift.build(sifts, this.shade);
    if (sifts.length > 0) this.group.add(this.sift.points);

    if (placements.length === 0) return;
    this.bedGround = groundY;
    placements = [...placements, ...this.left.keys()];
    // Where each standing slug tops out, per unit scale: the chimneys' mouths.
    const topM = new Map<string, number>();

    const bySlug = new Map<string, PropPlacement[]>();
    for (const placement of placements) {
      const list = bySlug.get(placement.slug);
      if (list === undefined) bySlug.set(placement.slug, [placement]);
      else list.push(placement);
    }

    for (const [slug, list] of bySlug) {
      const spec = propSpec(slug);
      if (spec === undefined) continue;
      const template = envTemplate(
        slug,
        spec.footprintM,
        spec.swayM,
        () => {
          // A load belongs to the latest rebuild that subscribed to it, on
          // the path it took: the default one re-places, so the fields it
          // stood stand again, and a handed list keeps the landmarks handed
          // beside it, or the board's arch goes with the first prop to land
          // (#2265).
          if (generation === this.generation) {
            this.stand(terrain, groundY, standsFields ? undefined : placements, stands);
          }
        },
        this.look,
        templateLighting(spec, this.worldPass)
      );
      if (template === null) continue;
      this.license(spec.worldLight, template);

      const sinkM = this.seatStones ? (spec.buryFraction ?? 0) * template.heightM : 0;
      // A reef's growths lean with their wall; the same model elsewhere stands plumb. So does a
      // chimney at a wall's foot: its smoke rises over the place it stands, and has to leave its mouth.
      const lies = ({ reef }: PropPlacement) =>
        reef === undefined || spec.plume === true
          ? spec.lies
          : ([spec.footprintM, spec.footprintM] as const);
      const meshes = template.parts.map((part) => {
        const mesh = new InstancedMesh(part.geometry, part.material, list.length);
        mesh.frustumCulled = false;
        list.forEach((placement, i) =>
          mesh.setMatrixAt(
            i,
            this.left.get(placement)?.place ??
              this.standMatrix(placement, sinkM, groundY, lies(placement))
          )
        );
        mesh.instanceMatrix.needsUpdate = true;
        this.shaded.push({ mesh, list });
        this.applyShade(mesh, list);
        this.group.add(mesh);
        return mesh;
      });
      if (list.some((placement) => placement.bed !== undefined)) {
        this.bedded.push({ meshes, list, sinkM });
      }
      if (this.worldPass && !spec.life) this.casters.add(meshes, template);
      this.props += list.length;
      this.propTris += list.length * template.trianglesPerInstance;
      if (template.sway !== null) this.swaying.push(template.sway);
      topM.set(slug, template.heightM - sinkM);
    }
    // A chimney whose model has not loaded stands nothing, so it breathes
    // nothing either: plumeSites skips any slug missing here.
    const sites = plumeSites(placements, (placement) => {
      const top = topM.get(placement.slug);
      if (top === undefined) return null;
      const floorY = this.left.get(placement)?.floorY ?? groundY(placement.xM, placement.yM);
      return floorY + top * placement.scale;
    });
    this.breathe(sites);
    const hazes = standsFields ? hazeSites(this.fields, terrain, groundY) : [];
    this.haze.build(hazes, this.shade);
    if (hazes.length > 0) this.group.add(this.haze.points);
    if (this.life && this.worldPass && standsFields) this.standLife(terrain, groundY, generation);
  }

  /**
   * Where a standing prop stands, in `TMP_MATRIX`: a bed's plant at its bed's
   * height now, and what lies along the ground (`PropSpec.lies`, or a reef's
   * growth) turned to it.
   */
  private standMatrix(
    placement: PropPlacement,
    sinkM: number,
    groundY: (xM: number, yM: number) => number,
    lies?: readonly [number, number]
  ): Matrix4 {
    TMP_POS.set(
      placement.xM,
      groundY(placement.xM, placement.yM) - sinkM * placement.scale,
      placement.yM
    );
    TMP_QUAT.setFromAxisAngle(Y_AXIS, placement.yawRad);
    if (lies !== undefined) layDown(placement, lies, groundY);
    TMP_SCALE.setScalar(placement.scale);
    if (placement.bed !== undefined) TMP_SCALE.y *= this.bedHeights[placement.bed] ?? 1;
    return TMP_MATRIX.compose(TMP_POS, TMP_QUAT, TMP_SCALE);
  }

  /**
   * Take the room's kelp beds. The caller rebuilds, as for the fields: the
   * view owns *when*. Every bed starts a match gripping, and stands until a
   * snapshot says otherwise.
   */
  setBeds(beds: readonly KelpBed[]): void {
    this.beds = beds;
    this.bedOpens = beds.map(() => false);
    this.bedHeights = beds.map(() => 1);
  }

  /** Take whether the map's kelp is a garden's. The caller rebuilds, as for its beds. */
  setGarden(garden: boolean): void {
    this.garden = garden;
  }

  /** Take the floor as the view draws it, or undefined where it draws the plain blend. The caller rebuilds. */
  setDrawnFloor(floorM: ((xM: number, yM: number) => number) | undefined): void {
    this.drawnFloorM = floorM;
  }

  /**
   * Which beds the snapshot's public hazards say lie open; true when one
   * changed. The plants fall and rise in `tick`.
   */
  setBedPhases(hazards: readonly HazardState[]): boolean {
    let changed = false;
    for (const [i, bed] of this.beds.entries()) {
      const live = hazards.find(
        (h) => h.kind === 'kelp-entanglement' && h.x === bed.x && h.y === bed.y
      );
      const open = live !== undefined && live.phase !== HazardPhase.Active;
      if (open === this.bedOpens[i]) continue;
      this.bedOpens[i] = open;
      changed = true;
    }
    return changed;
  }

  /** Whether a bed's kelp lies down. */
  bedOpen(index: number): boolean {
    return this.bedOpens[index] ?? false;
  }

  /** Lay down or raise the plants of every bed whose phase has turned. */
  private tickBeds(nowMs: number): void {
    const dtS = Math.min(0.25, Math.max(0, nowMs - (this.bedTickMs ?? nowMs)) / 1000);
    this.bedTickMs = nowMs;
    let moved = false;
    this.bedOpens.forEach((open, i) => {
      const at = this.bedHeights[i]!;
      const to = open ? BED_OPEN.LAID : 1;
      if (at === to) return;
      const step = ((1 - BED_OPEN.LAID) * dtS) / (open ? BED_OPEN.FALL_S : BED_OPEN.RISE_S);
      this.bedHeights[i] = this.reducedMotion
        ? to
        : open
          ? Math.max(to, at - step)
          : Math.min(to, at + step);
      moved = true;
    });
    const groundY = this.bedGround;
    if (!moved || groundY === null) return;
    for (const { meshes, list, sinkM } of this.bedded) {
      list.forEach((placement, i) => {
        if (placement.bed === undefined) return;
        const matrix = this.standMatrix(placement, sinkM, groundY);
        for (const mesh of meshes) mesh.setMatrixAt(i, matrix);
      });
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /**
   * Stand a column on each chimney's mouth: the steam on the canvas
   * (ventPlume.ts) at Low, or the same column as lit matter in the world pass
   * (ventSmoke.ts) at High. One or the other, never both, and on every map
   * the same: the crater's stand breathed smoke alone until a vent field had
   * a frame of it (docs/art-direction.md, "The vents at work"; #1853).
   */
  private breathe(sites: readonly PlumeSite[]): void {
    this.group.remove(this.plume.points, this.smoke.points);
    if (this.worldPass) {
      this.plume.clear();
      this.smoke.build(sites, this.shade);
      if (sites.length > 0) this.group.add(this.smoke.points);
    } else {
      this.smoke.clear();
      this.plume.build(sites, this.shade);
      if (sites.length > 0) this.group.add(this.plume.points);
    }
  }

  /**
   * Every chimney's mouth a column stands on, as steam or as smoke, in
   * placement order: the probe's list (#2211). Empty while none stands.
   */
  get ventSites(): readonly PlumeSite[] {
    return this.worldPass ? this.smoke.standing : this.plume.standing;
  }

  private rebuildFixture(
    terrain: TerrainPayload,
    groundY: (x: number, y: number) => number,
    generation: number
  ): void {
    this.fixtureGround = groundY;
    this.casters.clear();
    this.props = this.propTris = 0;
    const bySlug = new Map<string, PropPlacement[]>();
    const placements = freeWaterPlacements(terrain, true, this.worldPass);
    for (const p of placements) {
      const list = bySlug.get(p.slug) ?? [];
      list.push(p);
      bySlug.set(p.slug, list);
    }
    // Where each standing slug tops out: the chimneys' mouths.
    const topM = new Map<string, number>();
    // A slug the list no longer stands, as High's own at Low, goes with its batch.
    for (const [slug, batch] of this.fixtureBatches) {
      if (!bySlug.has(slug)) this.dropBatch(slug, batch);
    }
    for (const [slug, list] of bySlug) {
      const spec = propSpec(slug)!;
      const template = envTemplate(
        slug,
        spec.footprintM,
        spec.swayM,
        () => {
          if (generation === this.generation) this.stand(terrain, groundY);
        },
        this.look,
        templateLighting(spec, this.worldPass)
      );
      let batch = this.fixtureBatches.get(slug);
      // A batch is as long as its list was when it was made, and draws the
      // template it was made from: another quality's is another batch.
      if (
        batch !== undefined &&
        (batch.template !== template || batch.list.length !== list.length)
      ) {
        this.dropBatch(slug, batch);
        batch = undefined;
      }
      if (template === null) continue;
      this.license(spec.worldLight, template);
      batch ??= this.bodyBatch(slug, template, list);
      batch.list = list;
      list.forEach((p, i) => {
        const key = `${p.disabled === true}:${groundY(p.xM, p.yM)}`;
        if (key !== batch.keys[i]) {
          batch.keys[i] = key;
          this.writeFixturePose(batch.meshes, p, i);
        }
      });
      for (const mesh of batch.meshes) this.applyShade(mesh, list);
      if (this.worldPass && !spec.life) this.casters.add(batch.meshes, template);
      this.props += list.filter((p) => p.disabled !== true).length;
      // Disabled slots retain zero-scale matrices, but are still submitted.
      this.propTris += list.length * template.trianglesPerInstance;
      topM.set(slug, template.heightM);
    }
    // A chimney whose model has not loaded, or whose slot the ground refuses,
    // stands nothing and breathes nothing.
    this.breathe(
      plumeSites(
        placements.filter((p) => p.disabled !== true),
        (placement) => {
          const top = topM.get(placement.slug);
          return top === undefined ? null : groundY(placement.xM, placement.yM) + top;
        }
      )
    );
    if (this.decorativeDots !== null) this.group.add(this.decorativeDots.points);
    if (this.worldPass) this.group.add(this.glow.points, this.lantern.points, this.comb.points);
    else this.group.remove(this.glow.points, this.lantern.points, this.comb.points);
    this.tickFixture();
  }

  /** Let one slug's bodies go, and with a jelly's the lights hung from them. */
  private dropBatch(slug: string, batch: { template: EnvTemplate; meshes: InstancedMesh[] }): void {
    for (const mesh of batch.meshes) {
      this.group.remove(mesh);
      mesh.dispose();
    }
    if (batch.template.jelly !== undefined) this.lantern.clear();
    this.fixtureBatches.delete(slug);
  }

  /** One slug's bodies, an instanced mesh a part, in the group and the fixture's batches. */
  private bodyBatch(slug: string, template: EnvTemplate, list: PropPlacement[]) {
    const meshes = template.parts.map((part) => {
      const mesh = new InstancedMesh(part.geometry, part.material, list.length);
      mesh.name = slug;
      mesh.frustumCulled = false;
      // A blended part that is still the world pass's names itself, as
      // a jelly's membrane does (PerspectiveView `enterWorldLayer`).
      if (part.material.userData.worldLayer === true) mesh.userData.worldLayer = true;
      this.group.add(mesh);
      return mesh;
    });
    const batch = { template, meshes, list, keys: [] as string[] };
    this.fixtureBatches.set(slug, batch);
    if (template.jelly !== undefined) {
      const seats = template.photophores ?? [];
      this.lantern.hang(template.jelly.shape, seats, meshes[0]!.instanceMatrix);
    }
    return batch;
  }

  /**
   * The decorative animals of a skirmish map's places (mapLife.ts), beside the
   * props a default rebuild has just stood: the crater's bodies, drawn from the
   * same High templates and moved by the same tick.
   */
  private standLife(
    terrain: TerrainPayload,
    groundY: (x: number, y: number) => number,
    generation: number
  ): void {
    this.fixtureGround = groundY;
    const bySlug = new Map<string, PropPlacement[]>();
    for (const p of mapLife(terrain, this.beds, this.fields)) {
      const list = bySlug.get(p.slug);
      if (list === undefined) bySlug.set(p.slug, [p]);
      else list.push(p);
    }
    for (const [slug, list] of bySlug) {
      const spec = propSpec(slug)!;
      const template = envTemplate(
        slug,
        spec.footprintM,
        spec.swayM,
        () => {
          if (generation === this.generation) this.stand(terrain, groundY);
        },
        this.look,
        templateLighting(spec, true)
      );
      if (template === null) continue;
      for (const mesh of this.bodyBatch(slug, template, list).meshes) this.applyShade(mesh, list);
      this.props += list.length;
      this.propTris += list.length * template.trianglesPerInstance;
    }
    if (this.fixtureBatches.size === 0) return;
    this.group.add(this.glow.points, this.lantern.points, this.comb.points);
    this.tickFixture();
  }

  private writeFixturePose(meshes: readonly InstancedMesh[], p: PropPlacement, i: number): void {
    const pose = decorationPose(p, this.reducedMotion ? 0 : this.matchMs, this.fixtureGround!);
    decorationMatrix(pose, p.motion?.axisM ?? 0, p.disabled === true ? 0 : p.scale, TMP_MATRIX);
    for (const mesh of meshes) {
      mesh.setMatrixAt(i, TMP_MATRIX);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private tickFixture(): void {
    const points: Vector3[] = [];
    // The lanterns' light on what passes them opens empty each frame
    // (lanternSpill.ts): every lantern below offers its bell, and the view
    // about to draw seats the whole table, the same for every client.
    resetLanternSpill();
    // Where each light a body carries stands now, in a buffer kept across
    // frames: the bodies move every frame and their count only with a
    // rebuild. A fry's is one point on its axis, in the fry's cloud, and a
    // deep fish's six stand on its seats in the same cloud; a jelly's hang from
    // its bell in the lantern's, and none is written here (jellyLight.ts).
    let lanterns = 0;
    // A comb jelly's are its own, in the comb's cloud (#1858).
    let combs = 0;
    const combLight = (at: Vector3, sizeM: number, level: number) => {
      if (this.combAt.length < (combs + 1) * 5) {
        const grown = new Float32Array(Math.max(512, (combs + 1) * 2) * 5);
        grown.set(this.combAt);
        this.combAt = grown;
      }
      at.toArray(this.combAt, combs * 5);
      this.combAt[combs * 5 + 3] = sizeM;
      this.combAt[combs * 5 + 4] = level;
      combs++;
    };
    const timeS = this.matchMs / 1000;
    let glints = 0;
    let seats = 0;
    // Eight floats a light: its place, its width and its level, and the way
    // its seat faces, which is no length at all for a fry's.
    const glint = (at: Vector3, [sizeM, level]: readonly [number, number], face?: Vector3) => {
      if (this.glintAt.length < (glints + 1) * 8) {
        const grown = new Float32Array(Math.max(256, (glints + 1) * 2) * 8);
        grown.set(this.glintAt);
        this.glintAt = grown;
      }
      at.toArray(this.glintAt, glints * 8);
      this.glintAt[glints * 8 + 3] = sizeM;
      this.glintAt[glints * 8 + 4] = level;
      if (face === undefined) this.glintAt.fill(0, glints * 8 + 5, glints * 8 + 8);
      else face.toArray(this.glintAt, glints * 8 + 5);
      glints++;
    };
    for (const [slug, { template, meshes, list }] of this.fixtureBatches) {
      if (template.sway !== null) {
        template.sway.uSwayTime.value = this.reducedMotion ? SWAY_HOLD_S : this.matchMs / 1000;
      }
      if (template.jelly !== undefined) {
        template.jelly.uniforms.uJellyTime.value = timeS;
        template.jelly.uniforms.uJellyMoves.value = this.reducedMotion ? 0 : 1;
        // The lanterns by the fleet come first in the list and take the whole
        // wave; the far bloom's follow them and take the softer one.
        const firstFar = list.findIndex((p) => p.far === true);
        template.jelly.uniforms.uJellyNear.value = firstFar < 0 ? list.length : firstFar;
        // The lantern's hue is the active palette's, read live as a mark's is.
        for (const part of template.parts) tintJellyMembrane(part.material, JELLY_LANTERN);
      }
      if (template.comb !== undefined) {
        template.comb.uniforms.uCombTime.value = timeS;
        template.comb.uniforms.uCombMoves.value = this.reducedMotion ? 0 : 1;
        // Its hue is the active palette's too, read live.
        for (const part of template.parts) tintJellyMembrane(part.material, COMB_LIGHT);
      }
      if (template.manta !== undefined) {
        template.manta.uniforms.uMantaTime.value = timeS;
        template.manta.uniforms.uMantaMoves.value = this.reducedMotion ? 0 : 1;
      }
      const carries = propSpec(slug)?.glint;
      // On a skirmish map a body too far to draw is not moved, lit or sent: the
      // ones this frame draws stand first in the batch, in the list's order.
      // The crater keeps every slot in its place.
      const seenM = this.look === 'free-water' ? undefined : LIFE_SEEN_M[slug];
      let drawn = 0;
      list.forEach((p, slot) => {
        if (p.motion === undefined || p.disabled === true) return;
        if (seenM !== undefined && !this.within(p, seenM)) return;
        const i = seenM === undefined ? slot : drawn;
        drawn++;
        this.writeFixturePose(meshes, p, i);
        if (carries === 'lantern') {
          // A jelly's seats are world light at High and nothing at Low: never
          // the stipple channel's dots, which are the deep fish's alone, at Low.
          if (!this.worldPass || template.jelly === undefined) return;
          lanterns++;
          // The bell's own light on what passes it (lanternSpill.ts; #1861):
          // one candidate a lantern, at its bell's centre, breathing with
          // its wave as the lip's seats do. `i` is its instance in the
          // membrane's batch, so its own skin skips it.
          const { lipY, crownY } = template.jelly.shape;
          const bellM = crownY - lipY;
          spillLantern(
            TMP_POS.set(0, lipY + bellM / 2, 0).applyMatrix4(TMP_MATRIX),
            this.reducedMotion
              ? 0
              : jellyWaveGain(p.far === true) * jellyPulse(bellM, timeS, i, true),
            i
          );
          return;
        }
        if (carries === 'comb') {
          // A comb jelly's rows are world light at High, and it stands at
          // High alone: no point on a row of a body Low never draws.
          if (!this.worldPass || template.comb === undefined) return;
          writeCombLights(
            template.combRows ?? [],
            template.heightM,
            TMP_MATRIX,
            i,
            timeS,
            !this.reducedMotion,
            combLight
          );
          return;
        }
        if (carries === 'seats' && this.worldPass) {
          // A deep fish's seats are world light at High, and no dot of the
          // stipple channel stands on one there (#1857): one light a seat,
          // or the water would take it and the canvas give it back.
          const facings = template.photophoreFacings ?? [];
          (template.photophores ?? []).forEach((seat, k) => {
            // A seat's light is lit by the way its seat faces, turned with
            // its body (#1876): a seat without one would face everywhere.
            const face = facings[k];
            glint(
              TMP_POS.copy(seat).applyMatrix4(TMP_MATRIX),
              LIFE_GLOW_KIND.seat,
              face === undefined ? undefined : TMP_FACE.copy(face).transformDirection(TMP_MATRIX)
            );
            seats++;
          });
          return;
        }
        for (const seat of template.photophores ?? [])
          points.push(seat.clone().applyMatrix4(TMP_MATRIX));
        if (carries === 'axis' && this.worldPass) {
          glint(TMP_POS.set(0, p.motion.axisM, 0).applyMatrix4(TMP_MATRIX), LIFE_GLOW_KIND.axis);
        }
      });
      if (template.jelly !== undefined) {
        const instances = seenM === undefined ? list.length : drawn;
        this.lantern.update(template.jelly.uniforms, instances, lanterns);
      }
      if (seenM === undefined) continue;
      for (const mesh of meshes) {
        mesh.count = drawn;
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, drawn * 16);
      }
    }
    this.seatLights = seats;
    const lit = this.glintAt;
    this.glow.write(glints, (positions, glow, face) =>
      copyStaged(lit, 8, glints, positions, glow, face)
    );
    this.comb.setToken(COMB_LIGHT, 1);
    const seams = this.combAt;
    this.comb.write(combs, (positions, glow) => copyStaged(seams, 5, combs, positions, glow));
    this.decorativeDots?.write(points.length, (anchor, dot, seed) => {
      dot.fill(0);
      points.forEach((point, i) => {
        point.toArray(anchor, i * 3);
        seed[i * 2] = 0;
        seed[i * 2 + 1] = FURNITURE_DOT_GAIN.shoalFormed;
      });
    });
  }

  /** Whether a body's loop is within so many drawn metres of the view's eye. */
  private within(p: PropPlacement, limitM: number): boolean {
    const dy =
      (p.motion?.depthM == null
        ? this.fixtureGround!(p.xM, p.yM)
        : depthToWorldY(p.motion.depthM)) - this.eye.y;
    return Math.hypot(p.xM - this.eye.x, dy, p.yM - this.eye.z) < limitM + (p.motion?.radiusM ?? 0);
  }

  setDecorationFrame(frame: StippleFrame): void {
    this.decorativeDots?.setFrame(frame);
  }

  /** Public authored positions only, for the integrated close-frame evidence. */
  decorationReading(): ({ slug: string } & DecorationPose)[] {
    if (this.fixtureGround === null) return [];
    return [...this.fixtureBatches.values()].flatMap(({ list }) =>
      list
        .filter((p) => p.disabled !== true)
        .map((p) => ({
          slug: p.slug,
          ...decorationPose(p, this.reducedMotion ? 0 : this.matchMs, this.fixtureGround!),
        }))
    );
  }

  /**
   * Stand one landmark in the state its cells give it: its state's parts, one
   * instanced mesh of one instance each, so the veil's shade reaches it the
   * way it reaches a prop (its instance colour), at the anchor, turned by the
   * anchor's yaw, at scale 1. Its origin stands at the literal's floor
   * through the same depth mapping the terrain mesh uses — never on
   * `groundY`, the drawn ground with its relief, which the received ground
   * moves: the wall that rises under the anchor at 10:40 would lift the ruin
   * onto its top (study §6, gate 1).
   */
  private standLandmark(
    stand: LandmarkStand,
    terrain: TerrainPayload,
    still: boolean,
    onReady: () => void
  ): LandmarkTemplate | null {
    const template = landmarkTemplate(stand.spec, onReady, this.look, still, this.worldPass);
    if (template === null) return null;
    wearCivicLamp(template, WORLD_LIGHT.civic);
    if (!this.lamplit.includes(template)) this.lamplit.push(template);
    const state = template.states[stand.state];
    const { landmark } = stand;
    const at = this.landmarkPlace(stand, terrain);
    const meshes = state.parts.map((part) => {
      const mesh = this.standPart(part, at, `${landmark.slug}:${stand.state}`);
      this.landmarkParts.push({
        mesh,
        material: part.material.name,
        uniforms: template.uniforms,
        stand,
      });
      return mesh;
    });
    // While it comes down nothing of it stops a beam: its stones are on their
    // way, and its heap is still under the floor (study §12).
    if (this.worldPass && this.stones.seconds === null) this.casters.add(meshes, { sway: null });
    this.landmarksStanding++;
    this.landmarkTris += state.triangles;
    return template;
  }

  /** Where a landmark stands, as a prop's place, and in `TMP_MATRIX` as its parts' matrix. */
  private landmarkPlace({ landmark }: LandmarkStand, terrain: TerrainPayload): PropPlacement {
    TMP_POS.set(landmark.anchorXM, depthToWorldY(landmark.originFloorM), landmark.anchorYM);
    TMP_QUAT.setFromAxisAngle(Y_AXIS, landmark.yawRad);
    TMP_SCALE.setScalar(1);
    TMP_MATRIX.compose(TMP_POS, TMP_QUAT, TMP_SCALE);
    return {
      slug: landmark.slug,
      xM: landmark.anchorXM,
      yM: landmark.anchorYM,
      yawRad: landmark.yawRad,
      scale: 1,
      cellIndex: landmark.cells.row * terrain.cols + landmark.cells.col0,
    };
  }

  /** One draw of a landmark, in the veil's shade at its place, standing on `TMP_MATRIX`. */
  private standPart(
    { geometry, material }: { geometry: BufferGeometry; material: Material },
    at: PropPlacement,
    name: string
  ): InstancedMesh {
    const mesh = new InstancedMesh(geometry, material, 1);
    mesh.frustumCulled = false;
    mesh.name = `${name}:${material.name}`;
    mesh.setMatrixAt(0, TMP_MATRIX);
    mesh.instanceMatrix.needsUpdate = true;
    this.shaded.push({ mesh, list: [at] });
    this.applyShade(mesh, [at]);
    this.group.add(mesh);
    return mesh;
  }

  /**
   * Take the view's quality: whether it draws a world pass (above). The
   * caller rebuilds, as for the fields: the view owns *when*.
   */
  setWorldPass(on: boolean): void {
    this.worldPass = on;
    if (!on) this.casters.dispose();
  }

  /** Whether the map's places hold decorative animals. The caller rebuilds, as for the fields. */
  setLife(on: boolean): void {
    this.life = on;
  }

  /**
   * Take the map's public landmarks. The caller rebuilds, as for the fields:
   * the view owns *when*.
   */
  setLandmarks(landmarks: readonly PublicLandmark[]): void {
    this.landmarks = landmarks;
  }

  /**
   * Per frame: advance the current. Under reduced motion the time is held,
   * and the write still happens so a toggle mid-match takes effect on the
   * next frame rather than on the next terrain rebuild.
   */
  tick(nowMs: number, waterReachM?: number, matchMs = 0, eye?: Vector3): void {
    this.matchMs = matchMs;
    for (const { stand } of this.landmarkParts)
      this.lastStates.set(stand.landmark.slug, stand.state);
    // The browser draws no hidden page. A collapse that came meanwhile has run
    // on without it: its clocks start from the last frame there was.
    if (nowMs - this.frameMs > HIDDEN_MS) this.tickLandmarks(this.frameMs);
    this.frameMs = nowMs;
    if (eye !== undefined) this.eye.copy(eye);
    if (this.wornPalette !== ACTIVE_PALETTE.name) this.wearWorldLight();
    if (this.look === 'free-water' || this.fixtureBatches.size > 0) this.tickFixture();
    this.plume.tick(nowMs, waterReachM);
    this.smoke.tick(nowMs);
    this.haze.tick(nowMs, waterReachM);
    this.tickLandmarks(nowMs);
    this.tickBeds(nowMs);
    if (this.swaying.length === 0) return;
    const time = this.reducedMotion ? SWAY_HOLD_S : nowMs / 1000;
    for (const sway of this.swaying) sway.uSwayTime.value = time;
  }

  /**
   * A prop template standing with a licensed family wears the active
   * palette's token from here on; a prop with none carries no emissive.
   */
  private license(family: WorldLightFamily | 'none', template: EnvTemplate): void {
    if (family === 'none') return;
    wearWorldLight(template.parts, WORLD_LIGHT[family]);
    // The crater's fixture stands again without clearing: once a template.
    if (!this.licensed.some((worn) => worn.template === template)) {
      this.licensed.push({ family, template });
    }
  }

  /** Lay the active palette's world light on everything standing that wears one. */
  private wearWorldLight(): void {
    this.wornPalette = ACTIVE_PALETTE.name;
    for (const { family, template } of this.licensed) {
      wearWorldLight(template.parts, WORLD_LIGHT[family]);
    }
    for (const template of this.lamplit) wearCivicLamp(template, WORLD_LIGHT.civic);
  }

  /**
   * The study's clocks, each on the 5 Hz bucket (rule 3): the four lamps'
   * levels and their pools with them, held at 1 under reduced motion; the
   * hung fittings' clock, held still; the debris's progress over
   * `FALL_SECONDS` from the first tick after the change, and the cloud's
   * over its 14 s, after which the cloud leaves the group.
   */
  private tickLandmarks(nowMs: number): void {
    this.sift.tick(nowMs);
    // The dust stands on no copy of the landmark, so its clock runs on while
    // one is still landing: High's, on a switch to it in the middle of the fall.
    const held = this.dust.puffs > 0 ? this.switches.fallS : null;
    this.dust.tick(nowMs, held);
    this.tickStones(nowMs, held);
    if (this.lit.length === 0) return;
    const stepped = Math.floor(nowMs / LIGHT_BUCKET_MS) * LIGHT_BUCKET_MS;
    const bucket = stepped / LIGHT_BUCKET_MS;
    const bucketChanged = bucket !== this.lampBucket;
    this.lampBucket = bucket;
    if (this.falling && this.fallStartedMs === null) this.fallStartedMs = stepped;
    const stonesS = this.stones.seconds;
    const fallT =
      stonesS !== null
        ? debrisT(stonesS)
        : held !== null
          ? Math.min(1, held / FALL_SECONDS)
          : this.falling && this.fallStartedMs !== null
            ? Math.min(1, (stepped - this.fallStartedMs) / 1000 / FALL_SECONDS)
            : 1;
    if (fallT >= 1) this.falling = false;
    for (const { uniforms } of this.lit) {
      if (uniforms === null) continue;
      if (bucketChanged) {
        if (this.reducedMotion) uniforms.uLampLevel.value.fill(1);
        else lampLevels(bucket, uniforms.uLampLevel.value.length, uniforms.uLampLevel.value);
        for (let i = 0; i < uniforms.uPoolCount.value; i++) {
          uniforms.uPool.value[i * 4 + 3] = uniforms.uLampLevel.value[i]!;
        }
        // The harness's switch: the glass dark, so the lit stone can be read alone.
        if (!this.switches.lamps) uniforms.uLampLevel.value.fill(0);
      }
      uniforms.uHangTime.value = this.reducedMotion ? SWAY_HOLD_S : stepped / 1000;
      uniforms.uFallT.value = fallT;
    }
    if (this.cloud.motes > 0 && this.cloud.tick(nowMs)) this.group.remove(this.cloud.points);
  }

  /**
   * The stones' clock, which runs smoothly where the lamps' are on the bucket.
   * The ruin's own rubble comes up through the floor with the rock beside it.
   */
  private tickStones(nowMs: number, held: number | null): void {
    if (this.stones.seconds === null) return;
    const falls = this.stones.tick(nowMs, held);
    for (const mesh of this.stoneMeshes) mesh.visible = falls;
    const up = risen(this.stones.seconds ?? Infinity, ARCH_FALL.RUBBLE.LATER_S);
    for (const { mesh, stand } of this.landmarkParts) {
      if (stand.state === 'ruined') mesh.position.y = ARCH_FALL.RUBBLE.UNDER_M * (up - 1);
    }
  }

  /**
   * The landmark coming down at High: seconds since the ground changed, and
   * where along the map it stood. Null with none, so a caller that draws the
   * ground behind the truth (risingRock.ts) draws it whole.
   */
  get fall(): { s: number; xM: number } | null {
    const s = this.stones.seconds;
    return s === null ? null : { s, xM: this.fellXM };
  }

  /** A whole ground is handed over: what fell on the way to it is not to be seen falling. */
  forgetShown(): void {
    this.lastStates.clear();
  }

  /** Whether a landmark the last frame showed has stones to fall in: it alone asks a view to keep the old ground. */
  get mayFall(): boolean {
    const shown = [...this.lastStates.values()].includes('intact');
    return shown && this.stoneMeshes.length > 0 && !this.reducedMotion;
  }

  /** The ruin at once, its dust still settling: the ground was built again under it. */
  cutFall(): void {
    if (this.stones.seconds === null) return;
    this.stones.stop();
    for (const mesh of this.stoneMeshes) mesh.visible = false;
    for (const { mesh } of this.landmarkParts) mesh.position.y = 0;
    this.sink(null);
  }

  /**
   * Keep what stands on these cells where it stands, through the rebuilds to
   * come, though the ground there is about to be another: the view goes on
   * drawing the old floor until rock is over it (risingRock.ts). Null lets it
   * go, with the rebuild after.
   */
  leave(cells: ReadonlySet<number> | null): void {
    this.left.clear();
    if (cells === null) return;
    for (const { placement, place } of this.standingOn(cells)) {
      const floorY = this.bedGround!(placement.xM, placement.yM);
      this.left.set(placement, { place, floorY });
    }
  }

  /**
   * Draw what stands on the rising rock as far under its place as the rock has
   * still to come (risingRock.ts), and further, so that a crag stays in the old
   * floor until the rock does come. `null` puts all of it back in its place.
   */
  sink(rock: Pick<RisingRock, 'before' | 'sunkAt'> | null): void {
    if (rock !== null) this.sunk ??= this.standingOn(rock.before.cells);
    for (const { mesh, instance, place } of this.sunk ?? []) {
      const at = TMP_MATRIX.copy(place).elements;
      at[13]! -= rock?.sunkAt(at[12]!, at[14]!, at[13]!) ?? 0;
      mesh.setMatrixAt(instance, TMP_MATRIX);
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (rock === null) this.sunk = null;
  }

  /** Every instance on one of these cells, less the landmark's own parts and what was left there. */
  private standingOn(cells: ReadonlySet<number>): NonNullable<typeof this.sunk> {
    const landmarks = new Set([...this.stoneMeshes, ...this.landmarkParts.map(({ mesh }) => mesh)]);
    const out: NonNullable<typeof this.sunk> = [];
    for (const { mesh, list } of this.shaded) {
      if (landmarks.has(mesh)) continue;
      list.forEach((placement, instance) => {
        if (!cells.has(placement.cellIndex) || this.left.has(placement)) return;
        const place = new Matrix4();
        mesh.getMatrixAt(instance, place);
        out.push({ mesh, instance, placement, place });
      });
    }
    return out;
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    this.plume.setReducedMotion(reduced);
    this.smoke.setReducedMotion(reduced);
    this.haze.setReducedMotion(reduced);
    this.sift.setReducedMotion(reduced);
    if (reduced) {
      // A sequence under way cuts to the ruin (§8), and the lamps settle on
      // the next bucket.
      this.falling = false;
      this.fallStartedMs = null;
      if (this.cloud.motes > 0) {
        this.cloud.clear();
        this.group.remove(this.cloud.points);
      }
      this.dust.clear();
      this.cutFall();
      this.lampBucket = -1;
    }
  }

  /**
   * Take the room's fields. The caller rebuilds: the view owns *when*, as
   * for every other change to what stands on the ground.
   */
  setFields(fields: readonly ResourceNodeInfo[]): void {
    this.fields = fields;
  }

  /**
   * Take the acoustic veil's shade, and re-apply it to everything standing.
   *
   * `null` restores full colour in one pass — the setting turned off, or a
   * view with no field yet. Cheap enough to call on the Echo tick: a colour
   * per instance, and the reservation caps the layer's instance count.
   */
  setShade(shade: ((xM: number, yM: number, out: Color) => void) | null): void {
    this.shade = shade;
    for (const { mesh, list } of this.shaded) this.applyShade(mesh, list);
    for (const { meshes, list } of this.fixtureBatches.values()) {
      for (const mesh of meshes) this.applyShade(mesh, list);
    }
    this.plume.setShade(shade);
    this.smoke.setShade(shade);
    this.haze.setShade(shade);
    this.sift.setShade(shade);
    this.dust.setShade(shade);
  }

  private applyShade(mesh: InstancedMesh, list: readonly PropPlacement[]): void {
    const shade = this.shade;
    for (let i = 0; i < list.length; i++) {
      const placement = list[i]!;
      if (shade === null || placement.motion !== undefined) TMP_COLOR.setRGB(1, 1, 1);
      else shade(placement.xM, placement.yM, TMP_COLOR);
      mesh.setColorAt(i, TMP_COLOR);
    }
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }

  /**
   * Probe telemetry (gate 6): bodies standing, triangles they cost, steam
   * columns and hazed fields, and the public landmarks on their own, as gate
   * 6's study line asks — a landmark is one instance, not a prop count.
   */
  stats(): {
    props: number;
    propTris: number;
    ventPlumes: number;
    fieldHazes: number;
    landmarks: number;
    landmarkTris: number;
    siftMotes: number;
    cloudMotes: number;
    dustPuffs: number;
    stonesFalling: number;
    decorativePhotophores: number;
    lifeGlints: number;
    photophoreLights: number;
    jellyLights: number;
    farLanterns: number;
    combLights: number;
    fixtureAssets: Record<string, number>;
  } {
    return {
      props: this.props,
      propTris: this.propTris,
      // Columns standing, as steam or as smoke: one or the other.
      ventPlumes: this.plume.plumes + this.smoke.plumes,
      fieldHazes: this.haze.fields,
      landmarks: this.landmarksStanding,
      landmarkTris: this.landmarkTris,
      siftMotes: this.sift.motes,
      cloudMotes: this.cloud.motes,
      // Raised at either quality, and drawn at High alone.
      dustPuffs: this.dust.puffs,
      stonesFalling: this.stoneMeshes.some(({ visible }) => visible) ? this.stones.count : 0,
      decorativePhotophores: this.decorativeDots?.dotCount ?? 0,
      // One cloud holds both: a fry's one, and a deep fish's six.
      lifeGlints: this.glow.count - this.seatLights,
      photophoreLights: this.seatLights,
      jellyLights: this.lantern.count,
      // The far bloom's lanterns standing, of the jellies the crater stands.
      farLanterns: [...this.fixtureBatches.values()].reduce(
        (sum, batch) =>
          sum + batch.list.filter((p) => p.far === true && p.disabled !== true).length,
        0
      ),
      // The glow round each comb jelly and its rows' beads (#1858).
      combLights: this.comb.count,
      fixtureAssets: Object.fromEntries(
        [...this.fixtureBatches].map(([slug, batch]) => [
          slug,
          batch.list.filter((p) => p.disabled !== true).length,
        ])
      ),
    };
  }

  /** Whether the collapse's debris is still coming down, for the tests and the probe. */
  get collapsing(): boolean {
    return this.falling;
  }

  /**
   * Flip the study's development switches (above); the pools and the
   * bounce take effect on this call, the glass on the next bucket. `bounce`
   * is the court bounce's gain on the ambient (landmarkLight.ts
   * `BOUNCE_GAIN`), 0 for none: §11's display bound is read by sweeping it,
   * and #1683's diagnosis reads H without it, without the grade and at the
   * props' 0.06 ceiling. The ceiling scales the lit template's materials in
   * place, which the ruined state shares. Returns the switches as they
   * stand, so a harness can read them too.
   */
  setStudySwitches(switches: Partial<StudySwitches>): StudySwitches {
    const ceilingWas = this.switches.ceiling;
    this.switches = { ...this.switches, ...switches };
    setDistanceGradeOn(this.switches.grade);
    for (const { template, stand } of this.litStands) {
      if (template.uniforms === null) continue;
      // The materials are this template's own clones, so the ceiling scales
      // them in place, hue and ratios kept, as the template laid them.
      if (this.switches.ceiling !== ceilingWas) {
        const gain = this.switches.ceiling / ceilingWas;
        for (const { material } of template.states.intact.parts) {
          if (material instanceof MeshStandardMaterial) material.color.multiplyScalar(gain);
        }
      }
      template.uniforms.uPoolCount.value =
        stand.state === 'intact' && this.switches.pools ? lampCount(template.states.intact) : 0;
      bounceIrradiance(this.switches.bounce, template.uniforms.uBounce.value);
      // Gain 0 compiles the term out, so §11's GPU reading times its cost.
      for (const state of [template.states.intact, template.states.ruined]) {
        for (const { material } of state.parts) {
          setCourtBounceCompiled(material, this.switches.bounce > 0);
        }
      }
    }
    this.lampBucket = -1;
    return { ...this.switches };
  }

  /** How many lamps the landmarks standing carry: none before a model lands, nor on a ruin. */
  get landmarkLamps(): number {
    let n = 0;
    for (const { template, stand } of this.litStands) n += lampCount(template.states[stand.state]);
    return n;
  }

  /** Where the lit landmarks' lamps stand, world units: High's lights there, and the probe's. */
  lampPositions(): Vector3[] {
    const out: Vector3[] = [];
    for (const { template, stand } of this.litStands) {
      if (stand.state !== 'intact') continue;
      const { landmark } = stand;
      const originY = depthToWorldY(landmark.originFloorM);
      for (const at of lampCentres(template.states.intact)) {
        const [x, z] = turned(at.x, at.z, landmark.yawRad);
        out.push(new Vector3(landmark.anchorXM + x, originY + at.y, landmark.anchorYM + z));
      }
    }
    return out;
  }

  /**
   * The veil's shade on the first landmark standing, its instance colour, for
   * #1683's diagnosis: the share of the arch's darkness that is the veil's.
   */
  landmarkShade(): [number, number, number] | null {
    const mesh = this.landmarkParts[0]?.mesh;
    if (mesh === undefined || mesh.instanceColor === null) return null;
    const c = new Color();
    mesh.getColorAt(0, c);
    return [c.r, c.g, c.b];
  }

  /** The landmark parts standing, for the study's per-material mask (archMask.ts). */
  maskParts(): readonly MaskLandmarkPart[] {
    return this.landmarkParts;
  }

  /**
   * Model-space points of the first landmark standing, in world units, for
   * the probe to project: §11's windows are named in the model's metres.
   * Null while no landmark stands.
   */
  landmarkPoints(points: readonly (readonly [number, number, number])[]): Vector3[] | null {
    const first = this.landmarkParts[0];
    if (first === undefined) return null;
    const { landmark } = first.stand;
    const originY = depthToWorldY(landmark.originFloorM);
    return points.map(([mx, my, mz]) => {
      const [x, z] = turned(mx, mz, landmark.yawRad);
      return new Vector3(landmark.anchorXM + x, originY + my, landmark.anchorYM + z);
    });
  }

  /**
   * Stand nothing, and let no template still loading stand anything again: a
   * session's ground let go (`PerspectiveView.clearTerrain`, #1460). The next
   * `rebuild` starts the layer afresh.
   */
  reset(): void {
    this.generation++;
    this.clear();
    this.lastStates.clear();
    this.cutFall();
    this.leave(null);
    this.falling = false;
    this.fallStartedMs = null;
    this.cloud.clear();
    this.dust.clear();
  }

  destroy(): void {
    this.reset();
    this.casters.dispose();
    this.plume.dispose();
    this.smoke.dispose();
    this.haze.dispose();
    this.sift.dispose();
    this.cloud.dispose();
    this.dust.dispose();
    this.stones.dispose();
    this.glow.dispose();
    this.lantern.dispose();
    this.comb.dispose();
    this.decorativeDots?.dispose();
  }

  private clear(): void {
    this.casters.clear();
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      // Instance attributes are this layer's own; geometry and material
      // belong to the template cache and must survive the rebuild.
      if (child instanceof InstancedMesh) child.dispose();
    }
    // Emptied, not disposed: their materials outlive the rebuild. The cloud
    // is not emptied here: a rebuild mid-sequence (a second delta in the 14 s)
    // leaves it settling, and the group it is re-added to is this one.
    this.plume.clear();
    this.smoke.clear();
    this.haze.clear();
    this.sift.clear();
    this.lit = [];
    this.litStands = [];
    this.landmarkParts = [];
    this.stoneMeshes = [];
    this.sunk = null;
    this.licensed = [];
    this.lamplit = [];
    this.props = 0;
    this.propTris = 0;
    this.landmarksStanding = 0;
    this.landmarkTris = 0;
    this.swaying = [];
    this.shaded = [];
    this.bedded = [];
    // No lantern of a ground let go lights a hull on the next.
    if (this.fixtureBatches.size > 0) resetLanternSpill();
    this.fixtureBatches.clear();
    this.fixtureGround = null;
    this.matchMs = 0;
    this.decorativeDots?.write(0, () => {});
    this.glow.write(0, () => {});
    this.seatLights = 0;
    this.lantern.clear();
    this.comb.write(0, () => {});
  }
}
