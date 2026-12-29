/**
 * The beams of the player's own hulls and working structures at the High
 * graphics quality (docs/art-direction.md, "An own hull's searchlight" and
 * "A structure lights its approach"; #1836, #1929).
 *
 * The world's own sources are placed by the map and never move
 * (worldLights.ts). A searchlight is the other kind the law licenses: agent
 * light, thrown by an own hull, in its navy's glow. It pools on the ground,
 * lights the cladding of another own hull it crosses, scatters in the water
 * as a cone (searchlightVolumes.ts), and is the first light at High with a
 * direction, so it is the first to cast a shadow.
 *
 * Three limits shape it, and each holds by construction.
 *
 * - **Limit 5, own light never contradicts gate 3.** A beam's strength is the
 *   lamp halo's own gain at the hull's live SIG (glow.ts `haloGain`): nothing
 *   through SIG 15, so a hull on Silent Running, which the server holds to 3
 *   to 8, throws none, and gate 3's curve above that. It is capped lower than
 *   the halo, since a pool is ground a mark stands on (limit 6).
 * - **Limit 2, nothing unresolved is drawn.** `searchlightsOf` is handed own
 *   hulls and structures only; a contact has no searchlight and occludes none.
 * - **Limit 3, hue.** The colour is the navy's glow token, as the lamps' is.
 *
 * The ground's shadow is read, not rendered. The ground is a height field, so
 * a point asks the ground's own heights whether the line to the lamp clears
 * them. A hull's and a structure's shadow is drawn (searchlightCast.ts,
 * #1928): each beam's lamp looks down its cone and draws the nearest own
 * model's distance and id into a tile of one target, by the one camera gate
 * 8 licenses a light, and a point asks its beam's tile. As accepted a hull
 * was read too, as a capsule about its keel line. Standing props use the same map.
 *
 * The uniforms are a view's and a material outlives a view, so every patched
 * material reads the one set here, which a view writes before its world pass
 * draws (hullLight.ts does the same with the pools).
 *
 * Every number is SPEC since the owner accepted this step's frames on
 * 19 November 2026 (`HIGH_GRAPHICS.SEARCHLIGHT`, packages/shared/src/constants.ts;
 * docs/art-direction.md, "An own hull's searchlight", prints each).
 *
 * That step threw one beam a hull, off the bow, and a hull throws one
 * (docs/art-direction.md, "A beam from each lamp"): the owner decided it for
 * now on 18 December 2026 (#2186), on a class's one, two or four (#1845).
 * A Harvester's is a work light, from a lamp at its bow at the floor below
 * it ("A Harvester's work light"; #2197). The second beam, a mast
 * lamp's that looks ahead and up, and the flood to port and to starboard
 * are kept here and no class throws them. The count is the class's, written
 * a class at a time in docs/asset-prompts-3d.md, and a beam's strength is
 * the hull's live SIG whatever the count, so limit 5 holds. Those numbers
 * are SPEC since 20 December 2026 (`HIGH_GRAPHICS.LAMPS`), but `MAST` and
 * `FLOOD.SHARE`, which no hull throws.
 *
 * Each beam starts at a lamp the hull's model draws (hullLampSeats.ts; "A
 * beam starts at a drawn lamp"; #2177). Through #1845 each started at a
 * point this file worked out beside the model, 3 m off the bow or a beam
 * end, where no lamp stood, and the owner sent that step back on
 * 17 December 2026. A model that draws no lamp for a beam throws none. The
 * hull it stands on takes the beam and shadows it, past the lamp's own
 * housing ("A hull stands in its own beam"; #2185; searchlightCast.ts).
 */

import {
  ClampToEdgeWrapping,
  Color,
  DataTexture,
  DataUtils,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  NearestFilter,
  RedFormat,
  RGFormat,
  Vector2,
  Vector4,
  type Texture,
} from 'three';
import { HIGH_GRAPHICS, statsFor, UnitKind } from '@echoes/shared';
import type { TerrainPayload } from '../net/GameClient.ts';
import { haloGain } from './glow.ts';
import type { CellRect } from './seabed.ts';

const SPEC = HIGH_GRAPHICS.SEARCHLIGHT;
const LAMPS = HIGH_GRAPHICS.LAMPS;
const CAST = HIGH_GRAPHICS.CAST;

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

type At = { x: number; y: number; z: number };
type Source = { id: number; sig: number; x: number; z: number };

export type SearchlightLamp = 'bow' | 'mast' | 'port' | 'starboard' | 'work';

/** A lamp a hull throws a beam from. */
export type HullLamp = Exclude<SearchlightLamp, 'work'>;

/** What a view knows of one own hull this frame, in the scene's drawn metres. */
export interface SearchlightHull extends Source {
  /** Plan heading, radians: 0 looks along +x. */
  heading: number;
  /** Beams its class throws (`hullLamps`): the bow's, the mast's, then the flood pair. */
  lamps: number;
  /** Its bow lamp is a work lamp and looks at the floor below it (`isWorkLit`). */
  work: boolean;
  /**
   * Where the lamp each beam starts at stands as its model is drawn now, the
   * readability scale and the heading in it (hullLampSeats.ts). A beam whose
   * lamp the model does not draw has no seat here, and is not thrown.
   */
  seats: Partial<Record<HullLamp, At>>;
  /** Its id among the casters (rosterBatches.ts), or `NO_CASTER`: its own cladding's. */
  caster: number;
  /** How near a lamp its plate is the lamp's housing, drawn metres (`LAMPS.FITTING_M`). */
  fittingM: number;
}

/** A commissioned own building and the actual lip of its drawn fixture. */
export interface SearchlightStructure extends Source {
  at: At;
}

type Thrower =
  | { lamp: HullLamp; hull: number; structure?: never }
  | { lamp: 'work'; structure: number; hull?: never };

/** One beam: where it leaves the model, where it looks, and its light. */
export type Searchlight = Thrower & {
  x: number;
  y: number;
  z: number;
  /** Unit direction. */
  dx: number;
  dy: number;
  dz: number;
  /** The thrower's id among the casters, or `NO_CASTER`: a hull's, never a yard's. */
  caster: number;
  /** How near the lamp the thrower's plate casts nothing, drawn metres; 0 for a yard's. */
  fittingM: number;
  /** Linear RGB of the navy's glow, times the beam's power at this SIG. */
  r: number;
  g: number;
  b: number;
};

/**
 * How much of a searchlight a hull throws at a live SIG: the lamp halo's
 * gain, so the beam and the halo come on together and climb gate 3's curve
 * together, held at `GAIN_SIG_CAP`. 0 through SIG 15.
 */
export function searchlightGain(sig: number): number {
  return haloGain(Math.min(sig, SPEC.GAIN_SIG_CAP));
}

/**
 * Beams a hull class throws: its glow band's, by its idle SIG, and a
 * carrier's craft's (docs/asset-prompts-3d.md, "Searchlights a hull class
 * throws"), each of them one for now (#2186). The class's own stats, so a
 * refit that moves a hull's SIG moves how bright it burns and never how many.
 */
export function hullLamps(kind: UnitKind): number {
  const stats = statsFor(kind);
  if (stats.launchedFrom !== undefined) return LAMPS.CRAFT;
  const band = LAMPS.BANDS.find(([top]) => stats.sigIdle <= top);
  return band === undefined ? LAMPS.BANDS[LAMPS.BANDS.length - 1]![1] : band[1];
}

/**
 * Whether a class's one beam is a work light: the Harvester's, whose bow lamp
 * is the work lamp hung under it (hullLampSeats.ts `WORK_LAMP`).
 */
export const isWorkLit = (kind: UnitKind): boolean => kind === UnitKind.Harvester;

const squared = (ax: number, az: number, bx: number, bz: number): number =>
  (ax - bx) * (ax - bx) + (az - bz) * (az - bz);

const radians = (deg: number): number => (deg * Math.PI) / 180;

/**
 * The beams a frame draws, from the player's own models alone. `groundY` is
 * the drawn ground's height at a plan point. Hulls that throw none are left
 * out, and of the rest the `MAX` nearest the camera's focus throw, ties by
 * id, so the choice is the same on every frame of a still camera.
 *
 * A beam starts at the lamp its hull's model draws for it (`seats`), and a
 * hull with no such lamp for a beam throws none of that kind.
 *
 * The frame's `MAX` is shared in rounds. Every one of those hulls takes its
 * first beam before a yard takes its working lamp (#1929): the bow's, the
 * accepted one, or a Harvester's work light (#2197). Past a count
 * of one, which no class has now (#2186), come the mast lamps, nearest first;
 * then the flood pairs, a pair whole or not at all. So `MAX` loud hulls draw
 * exactly what one beam a hull draws, and a hull's first beam leads the list,
 * which a capture finding it relies on (docs/screenshots/issue-1836/frames.mjs).
 */
export function searchlightsOf(
  hulls: readonly SearchlightHull[],
  glow: number,
  focus: { x: number; z: number },
  groundY: (x: number, z: number) => number,
  structures: readonly SearchlightStructure[] = []
): { lights: Searchlight[] } {
  const nearer = (a: Source, b: Source): number =>
    squared(a.x, a.z, focus.x, focus.z) - squared(b.x, b.z, focus.x, focus.z) || a.id - b.id;
  const nearest = [...hulls].sort(nearer);
  const color = new Color(glow);
  // Where a beam starts: at its lamp, and never in the ground. A hull
  // skimming the floor at a far dolly is drawn several times its size, and
  // a lamp under its keel line with it; one beside a wall may have its bow in
  // it (besideWall.ts). So the start goes to the nearest place over the ground,
  // up or back along the hull. On a level floor that is straight up, and in a
  // wall it is where the hull comes out of it, not on the cliff above.
  const hangAt = (hull: SearchlightHull, lamp: At): At => {
    const liftAt = (x: number, z: number): number =>
      Math.max(0, groundY(x, z) + SPEC.LAMP_CLEAR_M - lamp.y);
    const start = { x: lamp.x, y: lamp.y + liftAt(lamp.x, lamp.z), z: lamp.z };
    let nearest = start.y - lamp.y;
    const [alongX, alongZ] = [hull.x - lamp.x, hull.z - lamp.z];
    const lengthM = Math.hypot(alongX, alongZ);
    for (let backM = 1; backM < Math.min(nearest, lengthM); backM++) {
      const [x, z] = [lamp.x + (alongX * backM) / lengthM, lamp.z + (alongZ * backM) / lengthM];
      const lift = liftAt(x, z);
      const off = Math.hypot(backM, lift);
      if (off >= nearest) continue;
      nearest = off;
      Object.assign(start, { x, y: lamp.y + lift, z });
    }
    return start;
  };
  // One beam, along the plan direction `(ax, az)` and `rise` radians over the
  // level, at `share` of what the bow's lamp throws at this hull's live SIG.
  const beam = (
    source: Source,
    lamp: SearchlightLamp,
    at: At,
    ax: number,
    az: number,
    rise: number,
    share: number
  ): Searchlight => {
    const power = SPEC.POWER * searchlightGain(source.sig) * share;
    return {
      ...(lamp === 'work' ? { structure: source.id, lamp } : { hull: source.id, lamp }),
      caster: 'caster' in source ? (source as SearchlightHull).caster : NO_CASTER,
      fittingM: 'fittingM' in source ? (source as SearchlightHull).fittingM : 0,
      ...at,
      dx: ax * Math.cos(rise),
      dy: Math.sin(rise),
      dz: az * Math.cos(rise),
      r: color.r * power,
      g: color.g * power,
      b: color.b * power,
    };
  };
  // A lamp that looks at the ground `throwM` out along `(ax, az)`, so its
  // pool leads it at any height, held between two angles under the level.
  const atGround = (
    source: Source,
    lamp: SearchlightLamp,
    at: At,
    ax: number,
    az: number,
    throwM: number,
    depressionDeg: readonly number[],
    share: number
  ): Searchlight => {
    const [shallowest, steepest] = depressionDeg.map(radians);
    const fall = at.y - groundY(at.x + ax * throwM, at.z + az * throwM);
    const pitch = Math.min(steepest!, Math.max(shallowest!, Math.atan2(fall, throwM)));
    return beam(source, lamp, at, ax, az, -pitch, share);
  };
  // A hull's first beam, from its bow lamp at the ground ahead, or at the
  // floor under the bow where that is a work lamp. That floor is near, so its
  // light stops climbing sooner.
  const bow = (hull: SearchlightHull, seat: At): Searchlight => {
    const { THROW_M, DEPRESSION_DEG, GAIN_SIG_CAP } = hull.work ? LAMPS.WORK : SPEC;
    return atGround(
      { ...hull, sig: Math.min(hull.sig, GAIN_SIG_CAP) },
      'bow',
      hangAt(hull, seat),
      Math.cos(hull.heading),
      Math.sin(hull.heading),
      THROW_M,
      DEPRESSION_DEG,
      1
    );
  };
  // A second beam, from the highest lamp the model draws, looking ahead and up: over
  // level ground it meets none, so it throws a cone and no pool, and under a
  // wall it lights the rock that stands over the hull.
  const mast = (hull: SearchlightHull, seat: At): Searchlight =>
    beam(
      hull,
      'mast',
      hangAt(hull, seat),
      Math.cos(hull.heading),
      Math.sin(hull.heading),
      radians(LAMPS.MAST.RISE_DEG),
      LAMPS.MAST.SHARE
    );
  // From a lamp on a flank, looking abeam at the ground beside the hull.
  // `side` is 1 to starboard, the heading turned a quarter toward +z, and -1
  // to port.
  const flood = (hull: SearchlightHull, seat: At, side: 1 | -1): Searchlight =>
    atGround(
      hull,
      side === 1 ? 'starboard' : 'port',
      hangAt(hull, seat),
      -Math.sin(hull.heading) * side,
      Math.cos(hull.heading) * side,
      LAMPS.FLOOD.THROW_M,
      LAMPS.FLOOD.DEPRESSION_DEG,
      LAMPS.FLOOD.SHARE
    );
  // The lamps past it that a hull has both the count and a drawn lamp for. A
  // pair or neither: a hull lit to one side alone would read as a turn.
  const mastOf = (hull: SearchlightHull): At | undefined =>
    hull.lamps >= 2 ? hull.seats.mast : undefined;
  const floodsOf = (hull: SearchlightHull): [At, At] | undefined => {
    const { port, starboard } = hull.seats;
    return hull.lamps >= 4 && port !== undefined && starboard !== undefined
      ? [port, starboard]
      : undefined;
  };
  // A loud hull whose model draws no lamp its count reaches throws nothing,
  // and takes no place among the frame's throwers.
  const throws = (hull: SearchlightHull): boolean =>
    searchlightGain(hull.sig) > 0 &&
    (hull.seats.bow !== undefined || mastOf(hull) !== undefined || floodsOf(hull) !== undefined);
  const lit = nearest.filter(throws).slice(0, SPEC.MAX);
  const lights: Searchlight[] = [];
  for (const hull of lit) {
    if (hull.seats.bow !== undefined) lights.push(bow(hull, hull.seats.bow));
  }
  if (structures.length > 0 && lights.length < SPEC.MAX) {
    for (const structure of [...structures].sort(nearer)) {
      const { at } = structure;
      if (searchlightGain(structure.sig) <= 0 || at.y <= groundY(at.x, at.z)) continue;
      const dx = at.x - structure.x;
      const dz = at.z - structure.z;
      const out = Math.hypot(dx, dz);
      if (out === 0) continue;
      lights.push(
        atGround(
          structure,
          'work',
          at,
          dx / out,
          dz / out,
          LAMPS.FLOOD.THROW_M,
          LAMPS.FLOOD.DEPRESSION_DEG,
          HIGH_GRAPHICS.STRUCTURE_BEAM_SHARE
        )
      );
      if (lights.length === SPEC.MAX) break;
    }
  }
  for (const hull of lit) {
    if (lights.length === SPEC.MAX) break;
    const seat = mastOf(hull);
    if (seat !== undefined) lights.push(mast(hull, seat));
  }
  for (const hull of lit) {
    if (lights.length + 2 > SPEC.MAX) break;
    const seats = floodsOf(hull);
    if (seats !== undefined) lights.push(flood(hull, seats[0], -1), flood(hull, seats[1], 1));
  }
  return { lights };
}

/**
 * Plan pixels a cell of the ground's heights: 15.6 m a pixel on a 250 m cell,
 * finer than the drawn mesh's 31 m, so a shadow's edge is the mesh's own.
 */
export const GROUND_HEIGHT_PX_PER_CELL = 16;

/**
 * The drawn ground's height as a plan texture, for a beam to ask what stands
 * between a point and its lamp: one half-float a pixel, row 0 the north edge,
 * filtered. Static as the ground is; a ground delta reads what it moved again
 * (`patchGroundHeights`).
 */
export function groundHeightTexture(
  terrain: TerrainPayload,
  groundY: (xM: number, yM: number) => number
): DataTexture {
  const width = terrain.cols * GROUND_HEIGHT_PX_PER_CELL;
  const height = terrain.rows * GROUND_HEIGHT_PX_PER_CELL;
  const data = new Uint16Array(width * height);
  const texture = new DataTexture(data, width, height, RedFormat, HalfFloatType);
  texture.name = 'searchlight-ground';
  texture.flipY = false;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  const all = { col0: 0, row0: 0, col1: terrain.cols - 1, row1: terrain.rows - 1 };
  patchGroundHeights(data, terrain, all, groundY);
  texture.needsUpdate = true;
  return texture;
}

/** Read one rectangle of cells into its pixels again: those whose heights a ground delta moved. */
export function patchGroundHeights(
  data: Uint16Array,
  terrain: TerrainPayload,
  cells: CellRect,
  groundY: (xM: number, yM: number) => number
): void {
  const width = terrain.cols * GROUND_HEIGHT_PX_PER_CELL;
  const mPerPx = terrain.cellM / GROUND_HEIGHT_PX_PER_CELL;
  for (
    let row = cells.row0 * GROUND_HEIGHT_PX_PER_CELL;
    row < (cells.row1 + 1) * GROUND_HEIGHT_PX_PER_CELL;
    row++
  ) {
    for (
      let col = cells.col0 * GROUND_HEIGHT_PX_PER_CELL;
      col < (cells.col1 + 1) * GROUND_HEIGHT_PX_PER_CELL;
      col++
    ) {
      data[row * width + col] = DataUtils.toHalfFloat(
        groundY((col + 0.5) * mPerPx, (row + 0.5) * mPerPx)
      );
    }
  }
}

/**
 * No ground anywhere, far below any beam: what a material reads until a view
 * hands its own over. Only the shadow walk reads the heights, so a capture's
 * control hands this over in place of the ground's and keeps every beam: the
 * pair then differs by what the walk cuts (docs/screenshots/issue-1836, #1842).
 */
export const NO_GROUND = new DataTexture(
  new Uint16Array([DataUtils.toHalfFloat(-60000)]),
  1,
  1,
  RedFormat,
  HalfFloatType
);
NO_GROUND.needsUpdate = true;

/**
 * No caster: the id of a point that is on no own model, of a tile's texel
 * nothing was drawn into, and of an instance no batch has named.
 */
export const NO_CASTER = 0;

/** The most casters a frame names: a half-float holds a whole number that far. */
export const CASTERS = 2047;

/** The tiles of the cast target, a beam a tile, left to right and then down. */
export const CAST_COLS = 3;
export const CAST_ROWS = Math.ceil(SPEC.MAX / CAST_COLS);

/**
 * No shadow anywhere: what a beam's readers ask until a view has drawn its
 * casters (searchlightCast.ts). Nothing nearer than the reach, and no id.
 */
export const NO_CAST = new DataTexture(
  new Uint16Array([DataUtils.toHalfFloat(1), DataUtils.toHalfFloat(NO_CASTER)]),
  1,
  1,
  RGFormat,
  HalfFloatType
);
NO_CAST.magFilter = NO_CAST.minFilter = NearestFilter;
NO_CAST.needsUpdate = true;

const vectors = (count: number): Vector4[] => Array.from({ length: count }, () => new Vector4());

/**
 * What every searchlit material and the cone pass read. One set for the
 * page: `setSearchlights` writes it, each frame, for the view about to draw.
 */
export const SEARCHLIGHT_UNIFORMS = {
  uSearchCount: { value: 0 },
  /**
   * xyz where the beam leaves the hull; w its thrower's id among the casters,
   * `NO_CASTER` for a yard's, so a hull's cladding knows its own beams.
   */
  uSearchAt: { value: vectors(SPEC.MAX) },
  /** xyz the beam's direction; w unused. */
  uSearchAim: { value: vectors(SPEC.MAX) },
  /** rgb the navy's glow times the beam's power; w unused. */
  uSearchGlow: { value: vectors(SPEC.MAX) },
  /** The world to a beam's own tile: its lamp's view down its cone (searchlightCast.ts). */
  uSearchCast: { value: Array.from({ length: SPEC.MAX }, () => new Matrix4()) },
  /** r how far from its lamp the nearest caster stands, of the reach; g its id. */
  tSearchCast: { value: NO_CAST as Texture },
  tSearchGround: { value: NO_GROUND as Texture },
  uSearchMap: { value: new Vector2(1, 1) },
};

/**
 * Hand the world pass this frame's beams, and the heights of the ground it is
 * about to draw over. No beams, or no ground, lights nothing. What the own
 * models cast is drawn after this, from these beams (searchlightCast.ts).
 */
export function setSearchlights(
  lights: readonly Searchlight[],
  ground: Texture | null,
  widthM = 1,
  heightM = 1
): void {
  const u = SEARCHLIGHT_UNIFORMS;
  const count = ground === null ? 0 : Math.min(lights.length, SPEC.MAX);
  u.uSearchCount.value = count;
  for (let i = 0; i < count; i++) {
    const light = lights[i]!;
    u.uSearchAt.value[i]!.set(light.x, light.y, light.z, light.caster);
    u.uSearchAim.value[i]!.set(light.dx, light.dy, light.dz, 0);
    u.uSearchGlow.value[i]!.set(light.r, light.g, light.b, 0);
  }
  u.tSearchGround.value = ground ?? NO_GROUND;
  u.uSearchMap.value.set(widthM, heightM);
}

/** Beams the uniforms hold now: what the cone pass draws, and what a probe reports. */
export function searchlightCount(): number {
  return SEARCHLIGHT_UNIFORMS.uSearchCount.value;
}

const COS_INNER = Math.cos((SPEC.INNER_DEG * Math.PI) / 180);
const COS_OUTER = Math.cos((SPEC.OUTER_DEG * Math.PI) / 180);

/**
 * The light of one beam on a face square to it at `distanceM` along its axis,
 * in the renderer's linear units at gain 1: `POWER` at `REF_M`, falling by
 * the square of the distance, softened inside `CORE_M` so the lamp itself is
 * finite, and cut by a compact window at `REACH_M`. The shader's own
 * function, for the tests that hold a pool's level.
 */
export function beamIrradiance(distanceM: number): number {
  const reach = distanceM / SPEC.REACH_M;
  if (reach >= 1) return 0;
  const window = (1 - reach * reach) ** 2;
  return (
    (SPEC.POWER * window * SPEC.REF_M * SPEC.REF_M) /
    (distanceM * distanceM + SPEC.CORE_M * SPEC.CORE_M)
  );
}

type Point = { x: number; y: number; z: number };

const smoothstep = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * What the ground leaves of a beam at `at`: the shader's own walk, for the
 * tests that hold a shadow. `steps` reads of `groundY` along the line to the
 * lamp, each asking how far the line clears the ground: whole `SOFT_M` over
 * it, gone `SOFT_M` under it. The edge is a width in metres and not a ratio
 * of clearance to distance, which dimmed every beam whose lamp skims the
 * floor: the ground beside the lamp is near the line and casts nothing.
 *
 * Until #1888 the reads stood at the line's `steps + 1` parts, the same for
 * every point. Now they span the same stretch, from the first of those to the
 * last, cut in `steps` steps, and `first` is where in the first step the first
 * read falls, 0 to under 1: 0.5, the middle, when a test names none. The rest
 * follow a step apart, so no read stands nearer the point or the lamp than one
 * did before. Beside a steep face the heights are filtered up the wall, and a
 * read nearer the point than the old first shadowed the face itself.
 */
export function groundShade(
  groundY: (x: number, z: number) => number,
  at: Point,
  lamp: Point,
  first = 0.5,
  steps: number = SPEC.SHADOW.STEPS
): number {
  const { LIFT_M, SOFT_M } = SPEC.SHADOW;
  let open = 1;
  for (let i = 1; i <= steps; i++) {
    const t = (1 + (i - 1 + first) * ((steps - 1) / steps)) / (steps + 1);
    const y = at.y + (lamp.y - at.y) * t;
    const ground = groundY(at.x + (lamp.x - at.x) * t, at.z + (lamp.z - at.z) * t);
    open = Math.min(open, smoothstep(-SOFT_M, SOFT_M, y - ground + LIFT_M));
  }
  return open;
}

/**
 * Interleaved gradient noise's three constants (Jimenez, "Next Generation
 * Post Processing in Call of Duty: Advanced Warfare", 2014): a scale, then
 * the weights of a pixel's x and y.
 */
export const SEARCH_FIRST_NOISE = [52.9829189, 0.06711056, 0.00583715] as const;

const fract = (value: number): number => value - Math.floor(value);

/**
 * Where in the first step a pixel's first read of the ground falls, 0 to under 1,
 * from its centre in the target's pixels: the shader's `echoesSearchFirst`.
 * A line to the lamp from ground beside a corner's shadow crosses a sliver of
 * the rock, and reads a step apart caught it in runs of pixels together, so
 * the edge drew teeth (#1888). Each pixel's own offset catches it by its
 * share of a step, so the edge is grain, at the same twelve reads. This noise
 * spreads the pixels round any one across the whole step, which white noise
 * would clump, so they average to the share where an eye sees them together.
 */
export function searchFirst(px: number, py: number): number {
  const [scale, wx, wy] = SEARCH_FIRST_NOISE;
  return fract(scale * fract(wx * px + wy * py));
}

/**
 * One read of a beam's tile, as the shader has it: whether a point `reach`
 * from the lamp, of the beam's reach and less the bias, is open. `held` is
 * what the tile holds there: how far the nearest caster stands, and its id.
 * A point is open when nothing stands nearer, or when what does is the model
 * the point is on (`self`): a model shadows itself in no beam but the one it
 * throws, where its cladding asks as the ground does (hullLight.ts).
 */
export function castTap(held: { reach: number; id: number }, reach: number, self: number): number {
  return held.reach >= reach || Math.abs(held.id - self) < 0.5 ? 1 : 0;
}

/** What a shadow leaves of a beam, from the share of a point's taps that are open. */
export function castShare(open: number): number {
  return CAST.SHARE + (1 - CAST.SHARE) * open;
}

/**
 * The ground's shadow on the line from `at` to a lamp, in `steps` reads of
 * its heights. With `offset` the function takes `first`, where in the first
 * step the first read falls (`searchFirst`), as `groundShade` does; without,
 * the reads stand at the line's `steps + 1` parts, as each did before #1888.
 */
const groundShadowGlsl = (name: string, steps: number, offset: boolean): string =>
  [
    `float ${name}( vec3 at, vec3 lamp${offset ? ', float first' : ''} ) {`,
    '  vec3 span = lamp - at;',
    '  float open = 1.0;',
    `  for ( int i = 1; i <= ${steps}; i ++ ) {`,
    // Never at the point itself, nor at the lamp, which hangs in open water,
    // and with an offset never nearer either than the fixed reads stand.
    offset
      ? `    float t = ( 1.0 + ( float( i ) - 1.0 + first ) * ${glsl((steps - 1) / steps)} ) / ${glsl(steps + 1)};`
      : `    float t = float( i ) / ${glsl(steps + 1)};`,
    '    vec3 p = at + span * t;',
    '    float ground = textureLod( tSearchGround, p.xz / uSearchMap, 0.0 ).r;',
    // How far the line clears the ground: whole a soft edge over it, gone
    // a soft edge under it. A width, so the ground beside a lamp that skims
    // the floor casts nothing.
    `    open = min( open, smoothstep( ${glsl(-SPEC.SHADOW.SOFT_M)}, ${glsl(SPEC.SHADOW.SOFT_M)}, p.y - ground + ${glsl(SPEC.SHADOW.LIFT_M)} ) );`,
    '  }',
    '  return open;',
    '}',
  ].join('\n');

/**
 * The beams, as GLSL for any program that knows a point in the world's
 * frame. `echoesSearchBeam` is one beam's light square to itself at a point,
 * unshadowed. `echoesSearchShade` multiplies the ground's share by what the map
 * leaves behind own models and standing props; the coarse version takes fewer
 * reads for the cone pass. `echoesSearchlight` sums the beams on a face using
 * the same two shares, reading the map with the face's own id.
 *
 * The surfaces' walk takes `first`, where its first read falls, and a
 * fragment program hands it `echoesSearchFirst( gl_FragCoord.xy )` (#1888).
 * The chunk never names the pixel itself: it compiles into vertex programs
 * too (beamMotes.ts), which have none, and the coarse walk keeps its reads.
 */
export const SEARCHLIGHT_GLSL = [
  `#define ECHOES_SEARCHLIGHTS ${SPEC.MAX}`,
  'uniform int uSearchCount;',
  'uniform vec4 uSearchAt[ ECHOES_SEARCHLIGHTS ];',
  'uniform vec4 uSearchAim[ ECHOES_SEARCHLIGHTS ];',
  'uniform vec4 uSearchGlow[ ECHOES_SEARCHLIGHTS ];',
  'uniform mat4 uSearchCast[ ECHOES_SEARCHLIGHTS ];',
  'uniform sampler2D tSearchCast;',
  'uniform sampler2D tSearchGround;',
  'uniform vec2 uSearchMap;',
  'vec3 echoesSearchBeam( int i, vec3 at, out vec3 toLamp ) {',
  '  vec3 span = uSearchAt[ i ].xyz - at;',
  '  float d2 = dot( span, span );',
  '  toLamp = span * inversesqrt( max( d2, 1e-6 ) );',
  `  float cone = smoothstep( ${glsl(COS_OUTER)}, ${glsl(COS_INNER)}, dot( - toLamp, uSearchAim[ i ].xyz ) );`,
  `  float window = max( 0.0, 1.0 - d2 / ${glsl(SPEC.REACH_M * SPEC.REACH_M)} );`,
  `  return uSearchGlow[ i ].rgb * ( cone * window * window * ${glsl(SPEC.REF_M * SPEC.REF_M)} / ( d2 + ${glsl(SPEC.CORE_M * SPEC.CORE_M)} ) );`,
  '}',
  // Where in the first step a pixel's first read falls, from its centre: the JS
  // copy's `searchFirst`, which says why.
  'float echoesSearchFirst( vec2 pixel ) {',
  `  return fract( ${SEARCH_FIRST_NOISE[0]} * fract( dot( pixel, vec2( ${SEARCH_FIRST_NOISE[1]}, ${SEARCH_FIRST_NOISE[2]} ) ) ) );`,
  '}',
  groundShadowGlsl('echoesSearchGround', SPEC.SHADOW.STEPS, true),
  groundShadowGlsl('echoesSearchGroundCoarse', SPEC.SHADOW.VOLUME_STEPS, false),
  // What an own model casts (#1928): one read of beam `i`'s tile at `uv` in
  // it. Open when nothing stands nearer the lamp than `reach`, or when what
  // does is the model the point is on. An id is a whole number a varying may
  // have carried here, so it is matched by half.
  'float echoesSearchCastTap( int i, vec2 uv, float reach, float self ) {',
  `  vec2 cell = vec2( float( i - ${CAST_COLS} * ( i / ${CAST_COLS} ) ), float( i / ${CAST_COLS} ) );`,
  `  vec2 held = textureLod( tSearchCast, ( cell + clamp( uv, ${glsl(0.5 / CAST.SIZE)}, ${glsl(1 - 0.5 / CAST.SIZE)} ) ) * vec2( ${glsl(1 / CAST_COLS)}, ${glsl(1 / CAST_ROWS)} ), 0.0 ).rg;`,
  '  return ( held.r >= reach || abs( held.g - self ) < 0.5 ) ? 1.0 : 0.0;',
  '}',
  // Where `at` falls in beam `i`'s tile, and how far from its lamp it stands,
  // of the beam's reach and less the bias.
  'vec3 echoesSearchCastAt( int i, vec3 at ) {',
  '  vec4 clip = uSearchCast[ i ] * vec4( at, 1.0 );',
  `  return vec3( clip.xy / max( clip.w, 1e-4 ) * 0.5 + 0.5, ( distance( at, uSearchAt[ i ].xyz ) - ${glsl(CAST.BIAS_M)} ) / ${glsl(SPEC.REACH_M)} );`,
  '}',
  // What the casters leave of beam `i` on a surface at `at`: the mean of
  // five taps, and never less than the share a shadow leaves. `self` is the
  // id of the model the point is on, or `NO_CASTER`.
  'float echoesSearchCast( int i, vec3 at, float self ) {',
  '  vec3 p = echoesSearchCastAt( i, at );',
  `  vec2 d = vec2( ${glsl(CAST.SOFT_TEXELS / CAST.SIZE)}, ${glsl(-CAST.SOFT_TEXELS / CAST.SIZE)} );`,
  '  float open = echoesSearchCastTap( i, p.xy, p.z, self )',
  '    + echoesSearchCastTap( i, p.xy + d.xx, p.z, self )',
  '    + echoesSearchCastTap( i, p.xy + d.xy, p.z, self )',
  '    + echoesSearchCastTap( i, p.xy + d.yx, p.z, self )',
  '    + echoesSearchCastTap( i, p.xy + d.yy, p.z, self );',
  `  return mix( ${glsl(CAST.SHARE)}, 1.0, open * 0.2 );`,
  '}',
  // The same in one tap, for a point in the water and a mote of snow.
  'float echoesSearchCastCoarse( int i, vec3 at ) {',
  '  vec3 p = echoesSearchCastAt( i, at );',
  `  return mix( ${glsl(CAST.SHARE)}, 1.0, echoesSearchCastTap( i, p.xy, p.z, ${glsl(NO_CASTER)} ) );`,
  '}',
  'float echoesSearchShade( int i, vec3 at, float first ) {',
  `  return echoesSearchGround( at, uSearchAt[ i ].xyz, first ) * echoesSearchCast( i, at, ${glsl(NO_CASTER)} );`,
  '}',
  'float echoesSearchShadeCoarse( int i, vec3 at ) {',
  '  return echoesSearchGroundCoarse( at, uSearchAt[ i ].xyz ) * echoesSearchCastCoarse( i, at );',
  '}',
  // Every beam's light on a face at `at` looking along `normal`, both in the
  // world's frame. A face in no beam reads nothing past the cone's test.
  // `self` is the face's model's id, `NO_CASTER` on none; `first` its pixel's.
  'vec3 echoesSearchlight( vec3 at, vec3 normal, float self, float first ) {',
  '  vec3 sum = vec3( 0.0 );',
  '  for ( int i = 0; i < ECHOES_SEARCHLIGHTS; i ++ ) {',
  '    if ( i >= uSearchCount ) break;',
  '    vec3 toLamp;',
  '    vec3 beam = echoesSearchBeam( i, at, toLamp ) * max( 0.0, dot( normal, toLamp ) );',
  '    if ( beam.r + beam.g + beam.b <= 0.0 ) continue;',
  '    sum += beam * echoesSearchGround( at, uSearchAt[ i ].xyz, first ) * echoesSearchCast( i, at, self );',
  '  }',
  '  return sum;',
  '}',
].join('\n');
