/**
 * One jelly's points of light as the card hangs them: the points' own program
 * (jellyLight.ts `JELLY_LIGHT_GLSL`), run off its text over the points it draws and
 * its row of the strand table. Places are in the jelly's own frame, before its bell's
 * matrix.
 */
import { Vector3 } from 'three';
import { HIGH_GRAPHICS } from '@echoes/shared';
import {
  JELLY_LIGHT_GLSL,
  jellyLightPoints,
  strandTable,
  type JellyShape,
} from '../../src/game/jellyLight.ts';
import { glslProgram } from './glslRun.ts';

const { STRANDS, STAGGER_S, PULSE } = HIGH_GRAPHICS.LIFE.JELLY;

const program = glslProgram(
  ['uniform float uJellyMoves;', 'uniform vec3 uJellyShape;', JELLY_LIGHT_GLSL].join('\n')
);

/** The program's functions for a jelly of this shape, moving or held. */
export function jellyProgram(shape: JellyShape, moves: boolean) {
  const { lipY, crownY, lipR } = shape;
  return program({ uJellyMoves: moves ? 1 : 0, uJellyShape: [lipY, crownY, lipR] }).call;
}

export interface JellyLight {
  at: Vector3;
  sizeM: number;
  level: number;
}

/** Every light of the jelly at `index` in its list, in the order they are drawn. */
export function jellyLights(
  shape: JellyShape,
  seats: readonly Vector3[],
  index: number,
  timeS: number,
  moves: boolean,
  gain: number = PULSE.GAIN
): JellyLight[] {
  const { position, aGlow, aHung } = jellyLightPoints(shape, seats);
  const table = strandTable(index + 1);
  const row = table.subarray((table.length / (index + 1)) * index);
  const { jellyLight } = jellyProgram(shape, moves);
  return Array.from({ length: aGlow.length / 2 }, (_, i) => {
    const bead = aHung[i * 2 + 1]!;
    // The two texels the program fetches: the bead's strand, and its own share.
    const strandAt = Math.floor(bead / STRANDS.BEADS) * 4;
    const strand = bead < 0 ? [0, 0, 0, 0] : [...row.subarray(strandAt, strandAt + 4)];
    const own = bead < 0 ? 1 : row[STRANDS.COUNT * 4 + bead]!;
    const [x, y, z, lit] = jellyLight!(
      [...position.subarray(i * 3, i * 3 + 3)],
      [aHung[i * 2]!, bead],
      strand,
      own,
      timeS + index * STAGGER_S,
      gain
    ) as [number, number, number, number];
    return { at: new Vector3(x, y, z), sizeM: aGlow[i * 2]!, level: aGlow[i * 2 + 1]! * lit };
  });
}
