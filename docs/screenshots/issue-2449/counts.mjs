/**
 * What the worn ground changes on the Ventfront Divide, counted (#2449), with the
 * Kelp Labyrinth beside it where the mesh is its too.
 *
 *   node --import tsx --import ./packages/frontend/test/support/viteAssets.mjs \
 *     docs/screenshots/issue-2449/counts.mjs
 */
import {
  BLOOM_SHARE,
  CRYSTAL,
  DEPTH_VISUAL_M_PER_M,
  ECONOMY,
  ResourceKind,
} from '../../../packages/shared/dist/index.js';
import {
  KELP_LABYRINTH,
  terrainFor,
  VENTFRONT_DIVIDE,
} from '../../../packages/backend/src/sim/maps/index.ts';
import { FACE_DEG, kelpBeds, placeProps } from '../../../packages/frontend/src/game/environment.ts';
import {
  authoredFloorAtM,
  buildHeightGrid,
  depthToWorldY,
  rockTopDepthM,
  seabedDepthAtM,
} from '../../../packages/frontend/src/game/perspectiveTerrain.ts';
import { erodedGroundAtM, seabedSeed } from '../../../packages/frontend/src/game/seabed.ts';

const ground = (map) => {
  const terrain = terrainFor(map).serialize();
  const [seed, rockTopM] = [seabedSeed(terrain), rockTopDepthM(terrain)];
  return {
    terrain,
    seed,
    rockTopM,
    cells: (x, y) => authoredFloorAtM(terrain, x, y),
    worn: (x, y) => erodedGroundAtM(terrain, rockTopM, x, y).floorM,
  };
};
const percent = (part, whole) => `${((100 * part) / whole).toFixed(0)} %`;
const divide = ground(VENTFRONT_DIVIDE);
const both = [
  ['cells', divide.cells],
  ['worn', divide.worn],
];

const { cellM, ceiling, cols, rows } = divide.terrain;
/** The two tunnels' cells, `[col, row]`. */
const roofed = ceiling.flatMap((depthM, i) =>
  depthM > 0 ? [[i % cols, Math.floor(i / cols)]] : []
);
/** How far a point lies from the nearest roofed cell, metres. */
const offRoofM = (x, y) =>
  Math.min(
    ...roofed.map(([c, r]) => {
      const past = (at, cell) => Math.max(0, cell * cellM - at, at - (cell + 1) * cellM);
      return Math.hypot(past(x, c), past(y, r));
    })
  );

/** Of the line where the floor stands at 1,200 m, over a quarter of the map: its length, and what runs along the grid. */
function rims(floorM) {
  const [step, side] = [10, 400];
  const over = Array.from(
    { length: (side + 1) ** 2 },
    (_, i) => floorM((i % (side + 1)) * step, Math.floor(i / (side + 1)) * step) - 1200
  );
  let [length, ruled, roofs, edge] = [0, 0, 0, 0];
  for (let i = 0; i < side * side; i++) {
    const a = i + Math.floor(i / side);
    const round = [
      [0, 0, over[a]],
      [1, 0, over[a + 1]],
      [1, 1, over[a + side + 2]],
      [0, 1, over[a + side + 1]],
    ];
    const cut = round.flatMap(([x, y, v], k) => {
      const [u, w, next] = round[(k + 1) % 4];
      const f = v / (v - next);
      return v < 0 === next < 0 ? [] : [[x + (u - x) * f, y + (w - y) * f]];
    });
    if (cut.length !== 2) continue;
    const [run, rise] = [0, 1].map((k) => Math.abs(cut[1][k] - cut[0][k]));
    length += Math.hypot(run, rise) * step;
    if (Math.atan2(Math.min(run, rise), Math.max(run, rise)) < Math.PI / 60) {
      const metres = Math.hypot(run, rise) * step;
      const [x, y] = [(i % side) * step, Math.floor(i / side) * step];
      ruled += metres;
      if (offRoofM(x, y) <= 250) roofs += metres;
      else if (Math.min(x, y) <= 750) edge += metres;
    }
  }
  return (
    `${(length / 1000).toFixed(1)} km, ${percent(ruled, length)} within 3 degrees of the grid; ` +
    `of that ${percent(roofs, ruled)} within 250 m of a tunnel, ${percent(edge, ruled)} more within 750 m of the map's edge`
  );
}
for (const [name, floorM] of both) console.log(`rims, ${name}: ${rims(floorM)}`);

/** How far the mesh lies off the ground it is of, in the middle of a square as steep as a wall, drawn metres. */
for (const map of [VENTFRONT_DIVIDE, KELP_LABYRINTH]) {
  const { terrain, seed, rockTopM } = ground(map);
  const { vertsX, vertsZ, stepM, turned, y } = buildHeightGrid(
    terrain,
    seed,
    rockTopM,
    true,
    false,
    true
  );
  let [steep, oneWay, flatter] = [0, 0, 0];
  for (let i = 0; i < (vertsX - 1) * (vertsZ - 1); i++) {
    const [ix, iz] = [i % (vertsX - 1), Math.floor(i / (vertsX - 1))];
    const a = iz * vertsX + ix;
    const [ya, yb, yc, yd] = [a, a + 1, a + vertsX, a + vertsX + 1].map((v) => y[v]);
    if (Math.max(ya, yb, yc, yd) - Math.min(ya, yb, yc, yd) < stepM) continue;
    const [x, z] = [(ix + 0.5) * stepM, (iz + 0.5) * stepM];
    const there = depthToWorldY(seabedDepthAtM(terrain, seed, rockTopM, x, z, true, false));
    steep++;
    oneWay += Math.abs((yb + yc) / 2 - there);
    flatter += Math.abs((turned[a] === 1 ? ya + yd : yb + yc) / 2 - there);
  }
  const [was, is] = [oneWay, flatter].map((sum) => (sum / steep).toFixed(1));
  console.log(
    `mesh, ${map.id}: ${steep} steep squares, ${was} m off split one way, ${is} m as built`
  );
}

/** Loose props on ground of `FACE_DEG` or more, as each ground draws it. */
const fields = VENTFRONT_DIVIDE.resources.map((node, i) => ({
  id: i + 1,
  x: node.x,
  y: node.y,
  depth: 0,
  kind: node.kind,
  initialAmount:
    node.amount ??
    (node.kind === ResourceKind.ResonanceCrystal
      ? CRYSTAL.FIELD_STARTING_AMOUNT
      : ECONOMY.NODE_STARTING_AMOUNT),
}));
const beds = kelpBeds([
  ...VENTFRONT_DIVIDE.hazards,
  ...VENTFRONT_DIVIDE.blooms.map(({ x, y }) => ({
    x,
    y,
    radiusM: BLOOM_SHARE.TEND_RADIUS_M,
    kind: 'kelp-entanglement',
  })),
]);
const slope = (floorM, x, y) =>
  (Math.atan(
    (Math.hypot(floorM(x + 12, y) - floorM(x - 12, y), floorM(x, y + 12) - floorM(x, y - 12)) *
      DEPTH_VISUAL_M_PER_M) /
      24
  ) *
    180) /
  Math.PI;
const stood = (floorM) =>
  placeProps(divide.terrain, undefined, 'standard', fields, [], { beds, high: true, floorM });
for (const [name, props, floorM] of [
  ['cells', stood(), divide.cells],
  ['worn, had none moved', stood(), divide.worn],
  ['worn', stood(divide.worn), divide.worn],
]) {
  const all = props.map(({ xM, yM }) => slope(floorM, xM, yM));
  const steep = all.filter((degrees) => degrees >= FACE_DEG);
  console.log(
    `props, ${name}: ${steep.length} of ${all.length} on a face, to ${Math.max(...all).toFixed(0)} degrees`
  );
}

/** How much of the ground under each opening building, a square as wide as it, lies 50 m or more under its plateau. */
for (const [building, off, half] of [
  ['Bastion', 0, 220],
  ['Foundry', 450, 160],
]) {
  for (const [name, floorM] of both) {
    const seats = VENTFRONT_DIVIDE.spawns.map(({ x, y }) => {
      let [all, low] = [0, 0];
      for (let dy = -half; dy <= half; dy += 10) {
        for (let dx = -half; dx <= half; dx += 10) {
          all++;
          if (floorM(x + Math.sign(4000 - x) * off + dx, y + dy) > 750) low++;
        }
      }
      return percent(low, all);
    });
    console.log(
      `ground under the ${building}, ${name}: ${seats.join(', ')} of it falls away, seat by seat`
    );
  }
}

/** How much of each tunnel's floor lies within 25 m of the 1,400 m it is authored at, and how wide that is half way through. */
for (const [tunnel, x0] of [
  ['west', 2250],
  ['east', 5000],
]) {
  for (const [name, floorM] of both) {
    const level = (x, y) => Math.abs(floorM(x, y) - 1400) <= 25;
    let [all, flat, wide] = [0, 0, 0];
    for (let y = 3755; y < 4250; y += 10) {
      for (let x = x0 + 5; x < x0 + 750; x += 10) {
        all++;
        if (level(x, y)) flat++;
      }
      if (level(x0 + 375, y)) wide += 10;
    }
    console.log(
      `the ${tunnel} tunnel, ${name}: ${percent(flat, all)} of its floor level, ${wide} m of its 500 wide`
    );
  }
}
