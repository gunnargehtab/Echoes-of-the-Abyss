/**
 * What an own blast adds to the High composite (docs/art-direction.md, "UI FX"; #2512):
 * its flash on the ground and in the water, the pressure front and how it bends what
 * stands behind it, and the gas. `ownBlast.ts` says what each is by now, and
 * `highFrame.ts` draws with these only while a blast is lighting the frame, by a program
 * of its own, so a frame with none is drawn by the one it always was.
 *
 * World units are metres in plan and 0.22 of one a metre of depth, so a front that is true
 * to its reach is a low lens and not a ball.
 *
 * It is before the curve and before every mark: a range ring, a lamp and a glyph are drawn
 * after it, so none is bent and none is covered. The water between takes its share of all of
 * it, as of any light (water.ts), so a blast across the map does not burn like one beside the
 * eye. What a surface sends back has lost that already, with the rest of what it sends.
 *
 * Several blasts share a frame, so each pixel goes round them once for what is cheap, and
 * marches one gas body at most, the nearest its sight line enters.
 */

import { Color, Matrix4, Vector4 } from 'three';
import { DEPTH_VISUAL_M_PER_M, HIGH_GRAPHICS } from '@echoes/shared';
import { LIT_IRRADIANCE_GLSL } from './litGround.ts';

const { BLAST } = HIGH_GRAPHICS;
const { FLASH, FRONT, GAS } = BLAST;

const glsl = (value: number): string => {
  const text = value.toFixed(6);
  return text.includes('.') ? text : `${text}.0`;
};
const vectors = (): Vector4[] => Array.from({ length: BLAST.MAX }, () => new Vector4());

/**
 * Every blast alive, a slot each, and how many of them light the frame: those come first.
 * One set for the page, as the searchlights' is (searchlights.ts): the view about to draw
 * writes it.
 */
export const BLAST_UNIFORMS = {
  uBlastLit: { value: 0 },
  /** xyz where, world units; w seconds since. */
  uBlastAt: { value: vectors() },
  /** x its white, y its glow and z the ember its gas keeps, each by its strength; w its strength (gate 3). */
  uBlastGlow: { value: vectors() },
  /** x where the front stands, metres; y what is left of it; z how far its wake trails; w the acoustic veil's shade. */
  uBlastFront: { value: vectors() },
  /** xyz the gas's middle; w its radius, world units. */
  uBlastGas: { value: vectors() },
  /** x how lumpy; y how torn; z how far its skin has turned; w the blast's own turn. */
  uBlastSkin: { value: vectors() },
  /** x where the silt's lip stands, metres; y its height there; z its strength; w how far its churn has rolled. */
  uBlastSilt: { value: vectors() },
  /** x the lowest and y the highest the silt can be, world Y; z half the width of the box that holds it; w how far its clods have joined. */
  uBlastSkirt: { value: vectors() },
  /** How far each does harm, metres: past it no floor gives up its silt. */
  uBlastReach: { value: Array.from({ length: BLAST.MAX }, () => 1) },
  /** The navy's glow. */
  uBlastInk: { value: new Color(1, 1, 1) },
  uBlastViewProj: { value: new Matrix4() },
};

/** The flash at its hottest, as every lamp of the player's own goes to white (gate 3). */
export const BLAST_WHITE_GLSL = 'vec3( 1.0, 0.95, 0.85 )';

/** A smooth noise, 0 to 1, for the gas's skin and the silt. */
export const BLAST_NOISE_GLSL = [
  'float echoesBlastHash( vec3 p ) {',
  '  return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 );',
  '}',
  'float echoesBlastNoise( vec3 p ) {',
  '  vec3 i = floor( p );',
  '  vec3 u = fract( p );',
  '  u = u * u * ( 3.0 - 2.0 * u );',
  '  float a = mix( echoesBlastHash( i ), echoesBlastHash( i + vec3( 1.0, 0.0, 0.0 ) ), u.x );',
  '  float b = mix( echoesBlastHash( i + vec3( 0.0, 1.0, 0.0 ) ), echoesBlastHash( i + vec3( 1.0, 1.0, 0.0 ) ), u.x );',
  '  float c = mix( echoesBlastHash( i + vec3( 0.0, 0.0, 1.0 ) ), echoesBlastHash( i + vec3( 1.0, 0.0, 1.0 ) ), u.x );',
  '  float d = mix( echoesBlastHash( i + vec3( 0.0, 1.0, 1.0 ) ), echoesBlastHash( i + vec3( 1.0, 1.0, 1.0 ) ), u.x );',
  '  return mix( mix( a, b, u.y ), mix( c, d, u.y ), u.z );',
  '}',
].join('\n');

/** Plan metres to a metre of depth, on each axis: what makes a front true to its reach. */
export const BLAST_LENS_GLSL = `vec3( 1.0, ${glsl(1 / DEPTH_VISUAL_M_PER_M)}, 1.0 )`;
const EACH = [`  for ( int i = 0; i < ${BLAST.MAX}; i ++ ) {`, '    if ( i >= uBlastLit ) break;'];

/**
 * The composite's half. `echoesBlastBend` says where a pixel reads the world from.
 * `echoesBlastLight` gives what the water shows of the blasts, and leaves what the world's
 * own surface takes of them in `echoesBlastOnWorld`.
 */
export const BLAST_LIGHT_GLSL = [
  'uniform int uBlastLit;',
  ...['At', 'Glow', 'Front', 'Gas', 'Skin'].map(
    (name) => `uniform vec4 uBlast${name}[ ${BLAST.MAX} ];`
  ),
  'uniform vec3 uBlastInk;',
  'uniform mat4 uBlastViewProj;',
  LIT_IRRADIANCE_GLSL,
  BLAST_NOISE_GLSL,
  'vec3 echoesBlastOnWorld = vec3( 0.0 );',
  // What the water leaves of a light so far from the eye.
  'float echoesBlastSwim( float far ) {',
  '  return uReachM > 0.0 ? exp( - ( far * far ) / ( uReachM * uReachM ) ) : 1.0;',
  '}',
  // A front's shell, `thick` metres through and `r` out, where a sight line crosses it on
  // its way in and on its way out: x how much of the shell it passes through at each, 1 at
  // the most, and y and z how far along the line the two are.
  'vec3 echoesBlastShell( vec3 from, vec3 ray, float r, float thick ) {',
  `  vec3 o = from * ${BLAST_LENS_GLSL};`,
  `  vec3 d = ray * ${BLAST_LENS_GLSL};`,
  '  float a = dot( d, d );',
  '  float b = dot( o, d );',
  '  float c = dot( o, o );',
  '  float outer = b * b - a * ( c - r * r );',
  '  if ( outer <= 0.0 ) return vec3( 0.0, - 1.0, - 1.0 );',
  '  float within = max( 0.0, r - thick );',
  '  float inner = max( 0.0, b * b - a * ( c - within * within ) );',
  '  float s = sqrt( outer );',
  '  return vec3( ( s - sqrt( inner ) ) / sqrt( a * max( 1.0, r * r - within * within ) ), ( - b - s ) / a, ( - b + s ) / a );',
  '}',
  'vec2 echoesBlastOnScreen( vec3 p ) {',
  '  vec4 at = uBlastViewProj * vec4( p, 1.0 );',
  '  return at.xy / at.w * 0.5 + 0.5;',
  '}',
  // How far the gas's skin stands off, for a point `p` from its middle: lobes, and where it
  // is torn the skin falls back to almost nothing.
  'float echoesBlastGas( vec3 p, vec4 gas, vec4 skin ) {',
  '  float far = length( p );',
  '  vec3 dir = p / max( far, 1e-4 );',
  '  float lobes = 0.65 * echoesBlastNoise( dir * 2.1 + vec3( 0.0, - skin.z, 3.7 ) ) + 0.35 * echoesBlastNoise( dir * 5.3 + vec3( skin.z * 1.3, 9.1, 0.0 ) );',
  '  float whole = smoothstep( skin.y - 0.22, skin.y + 0.12, echoesBlastNoise( dir * 3.1 + vec3( 17.0, skin.z * 0.4, 5.0 ) ) + 0.25 );',
  '  return far - gas.w * ( 1.0 + skin.x * ( lobes * 2.0 - 1.0 ) ) * mix( 0.12, 1.0, whole );',
  '}',
  // Where the pixel reads the world from: every front and every gas body is a lens in front of it.
  'vec2 echoesBlastBend( vec2 uv, vec3 eye, vec3 ray, float tWorld ) {',
  '  vec2 seen = uv;',
  ...EACH,
  '    vec4 front = uBlastFront[ i ];',
  '    vec3 from = eye - uBlastAt[ i ].xyz;',
  '    if ( front.y > 0.0 ) {',
  `      vec3 shell = echoesBlastShell( from, ray, front.x, ${glsl(FRONT.THICK_M * 2)} );`,
  '      float hit = shell.y > 0.0 && shell.y < tWorld ? shell.y : ( shell.z > 0.0 && shell.z < tWorld ? shell.z : - 1.0 );',
  '      if ( hit > 0.0 ) {',
  '        vec3 p = eye + ray * hit;',
  `        vec3 outward = normalize( ( p - uBlastAt[ i ].xyz ) * ${BLAST_LENS_GLSL} * ${BLAST_LENS_GLSL} );`,
  `        seen += echoesBlastOnScreen( p - outward * ( ${glsl(FRONT.BEND_M)} * front.y * shell.x ) ) - uv;`,
  '      }',
  '    }',
  '    float r = uBlastGas[ i ].w * 0.9;',
  '    if ( r > 0.0 ) {',
  '      vec3 o = eye - uBlastGas[ i ].xyz;',
  '      float b = dot( o, ray );',
  '      float disc = b * b - dot( o, o ) + r * r;',
  '      float t = disc > 0.0 ? - b - sqrt( disc ) : - 1.0;',
  '      if ( t > 0.0 && t < tWorld ) {',
  '        vec3 n = ( o + ray * t ) / r;',
  '        float edge = 1.0 - abs( dot( n, ray ) );',
  '        seen += echoesBlastOnScreen( eye + ray * t + n * ( r * 0.9 * edge * edge ) ) - uv;',
  '      }',
  '    }',
  '  }',
  '  return clamp( seen, vec2( 0.001 ), vec2( 0.999 ) );',
  '}',
  // `lit` is the surface's light as it stands under the Lid, which says how pale it is.
  'vec3 echoesBlastLight( vec3 lit, vec3 eye, vec3 ray, vec3 ground, vec3 normal, bool solid, float tWorld ) {',
  '  vec3 medium = vec3( 0.0 );',
  '  vec3 onWorld = vec3( 0.0 );',
  `  vec3 edge = mix( uBlastInk, vec3( 1.0 ), ${glsl(FRONT.PALE)} );`,
  '  float swash = 0.0;',
  '  vec3 churnIn = vec3( 0.0 );',
  '  vec3 churnOut = vec3( 0.0 );',
  '  float churnMost = 0.0;',
  '  float churn = 0.0;',
  '  float gasAt = tWorld;',
  '  float gasTo = 0.0;',
  '  int gas = - 1;',
  ...EACH,
  '    vec3 heart = uBlastAt[ i ].xyz;',
  '    vec4 glow = uBlastGlow[ i ];',
  '    vec3 from = eye - heart;',
  `    vec3 flash = ${BLAST_WHITE_GLSL} * glow.x + uBlastInk * glow.y;`,
  '    if ( solid ) {',
  '      vec3 to = heart - ground;',
  '      float d = length( to );',
  `      float window = max( 0.0, 1.0 - d / ${glsl(FLASH.REACH_M)} );`,
  '      float facing = 0.3 + 0.7 * max( 0.0, dot( normal, to / max( d, 1.0 ) ) );',
  `      onWorld += flash * ( ${glsl(FLASH.GROUND)} * window * window * facing / ( 1.0 + d * d / ${glsl(FLASH.CORE_M ** 2)} ) );`,
  '    }',
  // The same light scattered in the water between the eye and the world, summed along the
  // line: a hard core and a wide veil.
  '    float b = dot( from, ray );',
  '    float h = sqrt( max( 0.0, dot( from, from ) - b * b ) + 30.0 );',
  '    float seen = ( atan( ( tWorld + b ) / h ) - atan( b / h ) ) / h;',
  `    medium += flash * ( echoesBlastSwim( clamp( - b, 0.0, tWorld ) ) * ${glsl(FLASH.WATER)} * seen * ( exp( - h / ${glsl(FLASH.WATER_M[0])} ) + ${glsl(FLASH.VEIL)} * exp( - h / ${glsl(FLASH.WATER_M[1])} ) ) );`,
  // The front: a lip that shows most at its rim, the churned water it drags, and its wash
  // over the ground.
  '    vec4 front = uBlastFront[ i ];',
  '    if ( front.y > 0.0 ) {',
  '      float shows = glow.w * front.y;',
  `      vec3 lip = echoesBlastShell( from, ray, front.x, ${glsl(FRONT.THICK_M)} );`,
  '      float near = lip.y > 0.0 ? lip.x * smoothstep( 0.0, 12.0, tWorld - lip.y ) : 0.0;',
  '      float far = lip.z > 0.0 ? lip.x * smoothstep( 0.0, 12.0, tWorld - lip.z ) : 0.0;',
  `      medium += edge * ( ${glsl(FRONT.LIGHT)} * shows * ( near * near * echoesBlastSwim( lip.y ) + far * far * echoesBlastSwim( lip.z ) ) );`,
  '      vec3 wake = echoesBlastShell( from, ray, front.x, front.z );',
  '      if ( wake.z > 0.0 ) {',
  '        float trails = shows * wake.x * ( smoothstep( 0.0, 30.0, tWorld - wake.y ) * echoesBlastSwim( max( wake.y, 0.0 ) ) + smoothstep( - 20.0, 50.0, tWorld - wake.z ) * echoesBlastSwim( min( wake.z, tWorld ) ) );',
  '        churn += trails;',
  '        if ( trails > churnMost ) {',
  '          churnMost = trails;',
  '          churnIn = eye + ray * max( wake.y, 0.0 );',
  '          churnOut = eye + ray * min( wake.z, tWorld );',
  '        }',
  '      }',
  '      if ( solid ) {',
  `        float x = length( ( ground - heart ) * ${BLAST_LENS_GLSL} ) - front.x;`,
  `        swash += x > 0.0 ? 0.0 : shows * exp( x / front.z ) * ( 1.0 - exp( x / ${glsl(FRONT.THICK_M * 2.5)} ) );`,
  '      }',
  '    }',
  // The gas body this line enters first, by the ball that holds it.
  '    vec4 body = uBlastGas[ i ];',
  '    if ( body.w > 0.0 ) {',
  '      vec3 o = eye - body.xyz;',
  '      float bo = dot( o, ray );',
  '      float bound = body.w * ( 1.02 + uBlastSkin[ i ].x );',
  '      float disc = bo * bo - dot( o, o ) + bound * bound;',
  '      if ( disc > 0.0 ) {',
  '        float half_ = sqrt( disc );',
  '        float enters = max( 0.0, - bo - half_ );',
  '        if ( enters < gasAt && - bo + half_ > 0.0 ) {',
  '          gasAt = enters;',
  '          gasTo = min( tWorld, - bo + half_ );',
  '          gas = i;',
  '        }',
  '      }',
  '    }',
  '  }',
  // Its grain is the strongest front's, read where the line enters it and where it leaves.
  '  if ( churn > 0.0 ) {',
  '    float grain = 0.5 * ( echoesBlastNoise( churnIn * vec3( 0.05, 0.2, 0.05 ) ) + echoesBlastNoise( churnOut * vec3( 0.05, 0.2, 0.05 ) + 7.0 ) );',
  `    medium += edge * ( ${glsl(FRONT.HAZE)} * churn * ( 0.3 + 1.4 * grain * grain ) );`,
  '  }',
  '  if ( solid ) {',
  // The surface's own paleness, read back from the light it stands in.
  '    float under = dot( echoesLitIrradiance( vec3( 0.0, 1.0, 0.0 ), ground.y ), vec3( 0.2126, 0.7152, 0.0722 ) ) * 0.3183;',
  '    vec3 pale = clamp( lit / max( under, 1e-4 ), 0.03, 0.6 );',
  `    if ( swash > 0.0 ) onWorld += edge * ( ${glsl(FRONT.GROUND)} * swash * ( 0.6 + 0.8 * echoesBlastNoise( vec3( ground.xz * 0.08, 3.0 ) ) ) );`,
  '    onWorld = pale * onWorld;',
  '  }',
  '  echoesBlastOnWorld = onWorld;',
  // The gas: a torn, lobed skin found by a short march inside its own ball, lit from within
  // while it is hot and by the water above after.
  '  if ( gas >= 0 ) {',
  '    vec4 body = uBlastGas[ gas ];',
  '    vec4 skin = uBlastSkin[ gas ];',
  '    vec4 glow = uBlastGlow[ gas ];',
  '    vec3 o = eye - body.xyz;',
  '    float r = body.w;',
  '    float t = gasAt;',
  '    float hit = - 1.0;',
  '    float close = 0.0;',
  '    float off = 0.0;',
  '    for ( int k = 0; k < 18; k ++ ) {',
  '      if ( t >= gasTo ) break;',
  '      off = echoesBlastGas( o + ray * t, body, skin );',
  '      close = max( close, exp( - max( off, 0.0 ) / ( 0.12 * r ) ) );',
  '      if ( off < 0.015 * r ) { hit = t; break; }',
  '      t += max( off * 0.55, 0.02 * r );',
  '    }',
  '    float swim = echoesBlastSwim( hit > 0.0 ? hit : gasAt );',
  `    vec3 hot = ( ${BLAST_WHITE_GLSL} * glow.x + uBlastInk * ( glow.y + glow.z ) ) * swim;`,
  '    if ( hit > 0.0 ) {',
  '      vec3 p = o + ray * hit;',
  '      float e = 0.05 * r;',
  '      vec3 n = normalize( vec3( echoesBlastGas( p + vec3( e, 0.0, 0.0 ), body, skin ), echoesBlastGas( p + vec3( 0.0, e, 0.0 ), body, skin ), echoesBlastGas( p + vec3( 0.0, 0.0, e ), body, skin ) ) - off );',
  // Held to 1: a hair over it and the rim is a power of a number under 0, which is no number.
  '      float facing = clamp( - dot( n, ray ), 0.0, 1.0 );',
  '      float rim = pow( 1.0 - facing, 2.5 );',
  '      float lobe = smoothstep( - 0.9, 0.7, ( length( p ) / r - 1.0 ) / max( 0.05, skin.x ) );',
  '      float mottle = 0.45 + 1.1 * echoesBlastNoise( normalize( p ) * 7.0 + skin.z * 2.0 );',
  // The gas shows hottest where the skin is thinnest: down in the folds between its lobes.
  `      medium += hot * ( ${glsl(GAS.HEART)} * ( 0.15 + 0.85 * facing * facing ) * ( 1.55 - 1.3 * lobe ) * mottle );`,
  '      vec3 above = echoesLitIrradiance( n, body.y ) * 0.3183;',
  `      medium += ( edge * ( ${glsl(GAS.SKIN)} * ( 0.05 + rim ) * lobe * ( 0.55 + 0.45 * n.y ) * ( 0.25 * glow.w + glow.y + glow.z ) ) + above * ( ( 0.5 + 2.0 * rim ) * lobe ) ) * swim;`,
  '    } else {',
  `      medium += hot * ( ${glsl(GAS.HEART * 0.35)} * close * close );`,
  '    }',
  '  }',
  '  return medium;',
  '}',
].join('\n');
