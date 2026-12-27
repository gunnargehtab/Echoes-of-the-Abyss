/**
 * Ribs on a worn wall: what the lit ground carves in the steep faces of the
 * maps `ERODED_MAPS` names (docs/art-direction.md, "Ribs on a worn wall";
 * #2424).
 *
 * It is drawn in the light and not in the ground. A face is steep, so few of
 * the heightfield's vertices land on it and none could carry a crack; and a
 * face the drawing moved would lift the hulls beside it. So it costs no
 * triangle, and only a face's own pixels pay for it.
 *
 * The bake says where a wall is (`wallShare`, in the albedo's alpha), since
 * the drawn slope alone cannot: a reef's square blocks are as steep.
 */

/**
 * TUNABLE — in development until the owner accepts the look (#2424). They stand
 * beside their one reader, as `ROUNDED_CELLS` and `REEF` do.
 */
export const WALL_RIBS = {
  /**
   * The noise's cell along a face, metres. A crack is where the noise crosses
   * zero, so two stand about twice this apart.
   */
  WIDTH_M: 46,
  /** How many times longer than wide a buttress is, down the face. */
  CLIMB: 22,
  /** How far a crack leans off the plumb as it climbs, in widths, and over how many metres. */
  LEAN: 0.16,
  LEAN_M: 52,
  /** How narrow the cracks are, and the seams that cross a buttress: more is narrower. */
  CRACK_SHARP: 3.4,
  SEAM_SHARP: 3.8,
  /** How much finer the seams run than the cracks: along the face, and down it. */
  SEAM_FINER: [2.4, 3.6],
  /** How deep each is cut, in `STANDS_M`. */
  CRACK: 1.25,
  SEAM: 0.7,
  /** How far a buttress stands out of its cracks, metres: what turns the light at their sides. */
  STANDS_M: 7,
  /** How much of its light a cut of 1 takes, and the least that any crack keeps. */
  SHADE: 0.57,
  LEAST: 0.11,
  /** Metres of face to a pixel over which the seams fade to their mean, and the cracks. */
  SEAM_FADE_M: [4.6, 18.4],
  CRACK_FADE_M: [14, 46],
  /**
   * The height of the ground's unit normal at which a slope starts to be a
   * wall, and at which it is one whole. The normal is the one the light reads,
   * steepened by `HIGH_GRAPHICS.GROUND.RELIEF_GAIN`: 7 and 15 degrees as drawn.
   */
  STEEP: [0.72, 0.42],
} as const;

/**
 * What the cracks and the seams each take on average, of the most they do, so
 * that a face too far off to show them is as bright as it is near
 * (test/wallRibs.test.ts measures both).
 */
export const WALL_RIBS_MEAN = { CRACK: 0.18, SEAM: 0.17 } as const;

/**
 * How much more of the world's light a wall's face takes than the bare wall
 * did, about 1.24: what the cracks take of a face on average, its buttresses
 * give back, so a whole face keeps the light it had. Derived, so a crack cut
 * deeper lifts the stone beside it, and no wall goes paler or darker by it.
 * It is the Lid's glow and the pools', and never a beam's (litGround.ts).
 */
export const WALL_RIBS_LIFT =
  1 /
  (1 -
    WALL_RIBS.SHADE *
      (WALL_RIBS.CRACK * WALL_RIBS_MEAN.CRACK + WALL_RIBS.SEAM * WALL_RIBS_MEAN.SEAM));

/**
 * How much of a wall the ground is where its unit normal, as the light reads
 * it, stands this high: 0 on a level floor, 1 on a scarp. Asked of the ground
 * with no relief on it, so a block or a boulder is no wall.
 */
export function wallShare(normalY: number): number {
  const [none, whole] = WALL_RIBS.STEEP;
  const t = Math.min(1, Math.max(0, (none - normalY) / (none - whole)));
  return t * t * (3 - 2 * t);
}

const f = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};

/**
 * `echoesWallCut`: how much of the stone is cut away at a point of a face, 0 on
 * a buttress. `echoesWallRibs`: the share of its light a pixel keeps, never
 * over 1, with the normal turned to the crack's side for a beam to find.
 * `wall` is the bake's share.
 */
export function wallRibsGlsl(): string {
  const r = WALL_RIBS;
  const [along, down] = r.SEAM_FINER;
  return `float echoesWallHash( vec3 p ) {
  p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
  p += dot( p, p.yxz + 33.33 );
  return fract( ( p.x + p.y ) * p.z );
}
float echoesWallNoise( vec3 p ) {
  vec3 i = floor( p );
  vec3 t = fract( p );
  t = t * t * ( 3.0 - 2.0 * t );
  vec4 near = vec4( echoesWallHash( i ), echoesWallHash( i + vec3( 1, 0, 0 ) ),
                    echoesWallHash( i + vec3( 0, 1, 0 ) ), echoesWallHash( i + vec3( 1, 1, 0 ) ) );
  vec4 far = vec4( echoesWallHash( i + vec3( 0, 0, 1 ) ), echoesWallHash( i + vec3( 1, 0, 1 ) ),
                   echoesWallHash( i + vec3( 0, 1, 1 ) ), echoesWallHash( i + vec3( 1, 1, 1 ) ) );
  vec4 a = mix( near, far, t.z );
  vec2 b = mix( a.xy, a.zw, t.y );
  return mix( b.x, b.y, t.x ) * 2.0 - 1.0;
}
float echoesWallCut( vec3 at, float cracks, float seams ) {
  vec3 q = vec3( at.x, at.y / ${f(r.CLIMB)}, at.z ) / ${f(r.WIDTH_M)};
  q.xz += ${f(r.LEAN)} * vec2( echoesWallNoise( at / ${f(r.LEAN_M)} + 31.0 ), echoesWallNoise( at / ${f(r.LEAN_M)} + 57.0 ) );
  float crack = 1.0 - sqrt( min( 1.0, ${f(r.CRACK_SHARP)} * abs( echoesWallNoise( q + 7.0 ) ) ) );
  float seam = 1.0 - sqrt( min( 1.0, ${f(r.SEAM_SHARP)} * abs( echoesWallNoise( q * vec3( ${f(along)}, ${f(down)}, ${f(along)} ) + 19.0 ) ) ) );
  return ${f(r.CRACK)} * mix( ${f(WALL_RIBS_MEAN.CRACK)}, crack, cracks ) + ${f(r.SEAM)} * mix( ${f(WALL_RIBS_MEAN.SEAM)}, seam, seams );
}
float echoesWallRibs( inout vec3 normal, vec3 at, float wall ) {
  // Taken outside the branch, where a derivative has no value.
  float mpp = length( fwidth( at ) );
  if ( wall <= 0.0 ) return 1.0;
  float cracks = 1.0 - smoothstep( ${f(r.CRACK_FADE_M[0])}, ${f(r.CRACK_FADE_M[1])}, mpp );
  float seams = 1.0 - smoothstep( ${f(r.SEAM_FADE_M[0])}, ${f(r.SEAM_FADE_M[1])}, mpp );
  // Two more reads, along the face and down it: the cut's slope, which turns
  // the normal. No nearer than a pixel, so a side narrower than one is shared.
  float reach = max( 1.5, mpp );
  vec3 along = normalize( vec3( normal.z, 0.0, - normal.x ) + vec3( 1e-5, 0.0, 0.0 ) );
  vec3 down = cross( normal, along );
  float cut = echoesWallCut( at, cracks, seams );
  float cutAlong = echoesWallCut( at + along * reach, cracks, seams ) - cut;
  float cutDown = echoesWallCut( at + down * reach, cracks, seams ) - cut;
  normal = normalize( normal + wall * ${f(r.STANDS_M)} / reach * ( along * cutAlong + down * cutDown ) );
  return mix( 1.0, max( ${f(r.LEAST)}, 1.0 - ${f(r.SHADE)} * cut ), wall );
}`;
}
