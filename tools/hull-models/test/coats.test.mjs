/**
 * coats.mjs draws a navy's plate as three coats and lays a model on it (#2296).
 * What a reader of that file relies on: the sheet holds shares and is the same
 * twice; plate comes in three ages told apart by their light; rust runs back from
 * a seam the way the half it is on says, which is aft on a hull and down on a yard;
 * a figure's cell reads as its figure; a hazard strip lies on the bars and gear
 * painted whole does not; a number cut into its plate moves no surface and leaves a
 * closed part closed, or is refused.
 *
 * And of the Consortium's 28 committed models, read off the files: each has one
 * number, no two alike, whose every figure shows square on and to a player at the
 * camera's home, with no lamp on it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import {
  FIGURES_FROM,
  HEIGHT,
  WIDTH,
  bandsOf,
  drawCoats,
  layoutCoats,
  paintPlate,
  panelOf,
  stencil,
} from '../coats.mjs';
import { boundsOf, readGlb, topDown } from '../glb.mjs';
import { decodeRgb } from '../png.mjs';
import { COATS_FILE, navyTrims, renderCoats, repo, sheetPath } from '../sheets.mjs';
import { TRIM, YARD_TRIM } from '../factions/bathyarch.mjs';

const sheet = drawCoats(TRIM);
const [LIGHT, RUST, WORN] = [0, 1, 2];
/** A coat's share at a texel. */
const at = (x, y, coat) =>
  sheet.pixels[(y * WIDTH + (((x % WIDTH) + WIDTH) % WIDTH)) * 3 + coat] / 255;
const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;

const material = (name) => Object.assign(new THREE.MeshStandardMaterial(), { name });
const part = (root, name, geometry, finish, place = [0, 0, 0]) => {
  const mesh = new THREE.Mesh(geometry, finish);
  mesh.name = name;
  mesh.position.set(...place);
  root.add(mesh);
  return mesh;
};
/** Every triangle of a laid mesh: its corners in the world, their UVs and its normal. */
function faces(mesh) {
  mesh.updateMatrixWorld(true);
  const { index, attributes } = mesh.geometry;
  const count = (index ?? attributes.position).count;
  return Array.from({ length: count / 3 }, (_, t) => {
    const ids = [0, 1, 2].map((k) => (index ? index.getX(t * 3 + k) : t * 3 + k));
    const at = ids.map((i) =>
      new THREE.Vector3().fromBufferAttribute(attributes.position, i).applyMatrix4(mesh.matrixWorld)
    );
    const cross = at[1].clone().sub(at[0]).cross(at[2].clone().sub(at[0]));
    return {
      at,
      uv: ids.map((i) => [attributes.uv.getX(i), attributes.uv.getY(i)]),
      area: cross.length() / 2,
      normal: cross.normalize(),
    };
  });
}
/** Which way a laid face's `coordinate` (0 u, 1 v) grows along a world axis: 1, -1, or 0 for neither. */
function grows({ at, uv }, axis, coordinate) {
  let sign = 0;
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    const [d, e] = [at[j][axis] - at[i][axis], uv[j][coordinate] - uv[i][coordinate]];
    if (Math.abs(d) > 1e-6 && Math.abs(e) > 1e-6) sign += Math.sign(d * e);
  }
  return Math.sign(sign);
}

test('the sheet is three shares a texel, the same twice, and the one sheets.mjs wrote', async () => {
  assert.deepEqual(drawCoats(TRIM).pixels, sheet.pixels);
  const committed = decodeRgb(readFileSync(sheetPath('bathyarch')));
  assert.deepEqual([committed.width, committed.height], [WIDTH, HEIGHT]);
  assert.ok(Buffer.from(committed.pixels).equals(Buffer.from(sheet.pixels)));
  assert.equal(await renderCoats(), readFileSync(COATS_FILE, 'utf8'));
  const [light, rust, worn] = sheet.mean;
  // It takes a quarter of a plate's light back, which `TRIM_SHEET.COATS` allows for.
  assert.ok(light > 0.7 && light < 0.78, `light ${light}`);
  assert.ok(rust > 0.15 && rust < 0.3 && worn > 0.35 && worn < 0.5, `rust ${rust}, worn ${worn}`);
  assert.deepEqual(
    [...(await navyTrims())].filter(([, t]) => t.coats).map(([n]) => n),
    ['bathyarch']
  );
});

test('the accepted numbers are the ones the bible prints', () => {
  // docs/art-direction.md, "The Consortium's coats": SPEC since 24 December 2026.
  const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
  const from = doc.indexOf('| What | Key in `TRIM` | Value |');
  assert.ok(from >= 0, 'art-direction.md lost the table');
  const rows = doc.slice(from, doc.indexOf('\n\n', from)).split('\n').slice(2);
  assert.equal(rows.length, 10);
  for (const row of rows) {
    const [, keys, value] = row
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim());
    // A first key of two words names the group its row's keys are in.
    const [, group, names] = /^(?:(\w+) )?(.+)$/.exec(keys.replace(/`/g, ''));
    const table = group ? TRIM[group] : TRIM;
    assert.equal(
      names
        .split(', ')
        .flatMap((name) => table[name])
        .flat()
        .join(', '),
      value,
      row
    );
  }
});

test('plate comes in three ages, each its own light, and the old has rusted and worn most', () => {
  // The four-strake band of each half: a strake's middle rows, plate by plate between its seams.
  const plates = [];
  for (const flow of ['along', 'across']) {
    const band = bandsOf(flow).find((b) => b.rows === 4);
    const [from, tall] = [band.v0 * HEIGHT, ((band.v1 - band.v0) * HEIGHT) / 4];
    for (let s = 0; s < 4; s++) {
      const y = Math.round(from + (s + 0.5) * tall);
      const seams = [];
      for (let x = 0; x < WIDTH; x++)
        if (at(x, y, LIGHT) < 0.45 * at(x - 6, y, LIGHT) + 0.02) seams.push(x);
      const starts = seams.filter((x) => !seams.includes(x - 1));
      starts.forEach((start, i) => {
        const end = i + 1 < starts.length ? starts[i + 1] : starts[0] + WIDTH;
        const inside = Array.from(
          { length: Math.max(0, end - start - 24) },
          (_, k) => start + 12 + k
        );
        if (inside.length < 40) return;
        plates.push([LIGHT, RUST, WORN].map((c) => mean(inside.map((x) => at(x, y, c)))));
      });
    }
  }
  assert.ok(plates.length > 20, `${plates.length} plates`);
  const aged = [
    plates.filter(([light]) => light > 0.79),
    plates.filter(([light]) => light <= 0.79 && light > 0.58),
    plates.filter(([light]) => light <= 0.58),
  ];
  for (const [i, age] of aged.entries())
    assert.ok(age.length >= 3, `${age.length} plates of age ${i}`);
  const [fresh, middling, old] = aged.map((age) =>
    [RUST, WORN].map((c) => mean(age.map((p) => p[c])))
  );
  assert.ok(fresh[0] < middling[0] && middling[0] < old[0], 'rust does not rise with age');
  assert.ok(fresh[1] < old[1], 'an old plate has kept its paint');
});

test('rust runs back from the seam ahead of it, down u on one half and down v on the other', () => {
  const along = bandsOf('along').filter((b) => b.rows === 1);
  let [behind, ahead] = [[], []];
  for (const band of along)
    for (let y = Math.round(band.v0 * HEIGHT) + 8; y < band.v1 * HEIGHT - 8; y++)
      for (let x = 0; x < WIDTH; x++)
        if (at(x, y, LIGHT) < 0.36 && at(x - 1, y, LIGHT) >= 0.36) {
          behind.push(at(x - 8, y, RUST));
          ahead.push(at(x + 14, y, RUST));
        }
  assert.ok(behind.length > 40);
  assert.ok(mean(behind) > mean(ahead) + 0.15, `${mean(behind)} behind, ${mean(ahead)} ahead`);
  [behind, ahead] = [[], []];
  const band = bandsOf('across').find((b) => b.rows === 4);
  const tall = ((band.v1 - band.v0) * HEIGHT) / 4;
  for (let s = 0; s < 4; s++)
    for (let x = 0; x < WIDTH; x += 3) {
      behind.push(at(x, Math.round(band.v0 * HEIGHT + (s + 1) * tall - 5), RUST));
      ahead.push(at(x, Math.round(band.v0 * HEIGHT + s * tall + 5), RUST));
    }
  assert.ok(mean(behind) > mean(ahead) + 0.15, `${mean(behind)} under, ${mean(ahead)} over`);
});

/** What a figure's cell reads as, off seven places on it, the way a seven-segment display does. */
function figureIn(cell) {
  const [wide, tall] = [WIDTH / 10, HEIGHT - FIGURES_FROM];
  // A place on the figure itself, in its own height: its margins are a tenth of that.
  const isPaint = (x, y) =>
    at(
      Math.round(((x + 0.1) / 0.82 + cell) * wide - 0.5),
      Math.round(FIGURES_FROM + 1.5 + ((y + 0.1) / 1.2) * (tall - 3) - 0.5),
      WORN
    ) < 0.5;
  const strokes = {
    a: [0.2, 0.085],
    b: [0.535, 0.28],
    c: [0.535, 0.72],
    d: [0.2, 0.915],
    e: [0.085, 0.72],
    f: [0.085, 0.28],
    g: [0.2, 0.5],
  };
  const on = Object.keys(strokes).filter((s) => isPaint(...strokes[s]));
  const known = [
    'abcdef',
    '',
    'abdeg',
    'abcdg',
    'bcfg',
    'acdfg',
    'acdefg',
    'abc',
    'abcdefg',
    'abcdfg',
  ];
  // A 1 stands in the middle of its cell, where no other figure has both.
  if (isPaint(0.31, 0.28) && isPaint(0.31, 0.72)) return 1;
  return known.indexOf(on.join(''));
}

test('each figure reads as itself, on a cell that is bare all round it', () => {
  assert.deepEqual(
    Array.from({ length: 10 }, (_, n) => figureIn(n)),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
  );
  for (let x = 0; x < WIDTH; x++)
    for (const y of [FIGURES_FROM, FIGURES_FROM + 4, HEIGHT - 5, HEIGHT - 1])
      assert.ok(at(x, y, WORN) > 0.95, `paint at the edge of a cell, ${x}, ${y}`);
});

test('a hull rusts aft and a yard down, along a face and across it', () => {
  const steel = material('iron_grey');
  const lay = (table) => {
    const root = new THREE.Group();
    const slab = part(root, 'slab', new THREE.BoxGeometry(40, 9, 18), steel);
    const mast = part(root, 'mast', new THREE.CylinderGeometry(3, 3, 20, 10), steel, [60, 0, 0]);
    layoutCoats(root, table);
    return { slab: faces(slab), mast: faces(mast) };
  };
  const looks = (list, axis) => list.filter(({ normal }) => Math.abs(normal[axis]) > 0.9);
  // The trail runs back down `u` on the `along` half and back down `v` on the other.
  const half = ({ uv }) => (uv.every(([, v]) => v <= bandsOf('along').at(-1).v1) ? 0 : 1);
  const hull = lay(TRIM);
  for (const face of [...looks(hull.slab, 'y'), ...looks(hull.slab, 'z')])
    assert.equal(grows(face, 'x', half(face)), 1, 'a hull trails its rust the wrong way');
  const yard = lay(YARD_TRIM);
  for (const face of [...looks(yard.slab, 'x'), ...looks(yard.slab, 'z')])
    assert.equal(grows(face, 'y', half(face)), 1, 'a yard trails its rust the wrong way');
  for (const face of yard.mast.filter(({ normal }) => Math.abs(normal.y) < 0.1)) {
    assert.equal(half(face), 1);
    assert.equal(grows(face, 'y', 1), 1);
  }
});

test('parts of one size start on different plates, and the layout moves nothing', () => {
  const root = new THREE.Group();
  const [black, lamp] = [material('hull_black'), material('amber_lamp')];
  lamp.emissive.set(0xffaa00);
  const same = new THREE.BoxGeometry(40, 9, 18);
  const decks = Array.from({ length: 12 }, (_, i) =>
    part(root, `deck_${i}`, same, black, [0, 0, 40 * i])
  );
  part(root, 'lamp', new THREE.BoxGeometry(1, 1, 1), lamp, [0, 9, 0]);
  part(root, 'glass', new THREE.BoxGeometry(1, 1, 1), material('amber_lamp_unlit'), [0, 9, 4]);
  const corners = (mesh) => Array.from(mesh.geometry.toNonIndexed().attributes.position.array);
  const before = corners(decks[0]);
  const laid = layoutCoats(root, TRIM);
  const looks = new Set(decks.map((deck) => JSON.stringify(faces(deck).map(({ uv }) => uv))));
  assert.ok(looks.size >= 3, `twelve decks wear ${looks.size} stretches of plate`);
  for (const deck of decks) assert.deepEqual(corners(deck), before, `${deck.name} moved`);
  assert.deepEqual([...laid.materials], ['hull_black']);
  assert.equal(black.userData.trim, 'bathyarch');
  assert.equal(lamp.userData.trim, undefined);
});

test('a hazard strip lies on the bars, true to the metre, and gear painted whole lies on plate', () => {
  const root = new THREE.Group();
  const paint = material('hazard_amber');
  const strip = part(root, 'strip', new THREE.BoxGeometry(24, 0.2, 1.2), paint);
  const beam = paintPlate(part(root, 'beam', new THREE.BoxGeometry(24, 2, 3), paint, [0, 0, 9]));
  layoutCoats(root, TRIM);
  const top = faces(strip).filter(({ normal }) => normal.y > 0.9);
  const bars = bandsOf('across').at(-1).v1;
  for (const { uv, at: corners } of top) {
    assert.ok(uv.every(([, v]) => v > bars && v < FIGURES_FROM / HEIGHT));
    const run = (i, j) => Math.abs(corners[i].x - corners[j].x) / TRIM.wrapM;
    for (const [i, j] of [
      [0, 1],
      [1, 2],
    ])
      // prettier-ignore
      assert.ok(Math.abs(Math.abs(uv[i][0] - uv[j][0]) - run(i, j)) < 1e-6, 'a bar is stretched');
  }
  assert.ok(faces(beam).every(({ uv }) => uv.every(([, v]) => v < bars + 1e-9)));
});

/** How often each side of a mesh is met: twice each on a closed one, by corners a hundredth of a millimetre apart. */
function sides(mesh) {
  const met = new Map();
  const key = (p) =>
    p
      .toArray()
      .map((c) => Math.round(c * 1e5))
      .join();
  for (const { at: corners } of faces(mesh))
    for (let i = 0; i < 3; i++) {
      const [a, b] = [key(corners[i]), key(corners[(i + 1) % 3])].sort();
      met.set(`${a}|${b}`, (met.get(`${a}|${b}`) ?? 0) + 1);
    }
  return [...met.values()];
}
const isFigure = ({ uv }) => uv.every(([, v]) => v > FIGURES_FROM / HEIGHT);

test('a number is cut into its plate: no surface moves, and a closed part stays closed', () => {
  const root = new THREE.Group();
  const [steel, black] = [material('iron_grey'), material('hull_black')];
  const deck = part(root, 'deck', new THREE.BoxGeometry(60, 4, 20), steel);
  const patch = part(root, 'patch', new THREE.BoxGeometry(4, 0.4, 3), steel, [2, 2.1, 1]);
  const far = part(root, 'deck', new THREE.BoxGeometry(60, 4, 20), steel, [0, 0, -40]);
  const drum = part(root, 'drum', new THREE.CylinderGeometry(9, 9, 50, 14), black, [0, 0, 60]);
  drum.rotation.z = Math.PI / 2;
  const before = [deck, drum].map((m) =>
    faces(Object.assign(m, {})).reduce((s, f) => s + f.area, 0)
  );
  stencil(root, { on: ['deck', 'patch'], text: '407', at: [3, 0], tall: 6 });
  stencil(root, { on: 'drum', text: '160', at: [-4, 60], tall: 8, turn: 20 });
  stencil(root, { on: 'drum', text: '160', at: [5, 0], tall: 7, side: 'starboard' });
  layoutCoats(root, TRIM);
  [deck, drum].forEach((mesh, i) => {
    const now = faces(mesh);
    assert.ok(
      Math.abs(now.reduce((s, f) => s + f.area, 0) - before[i]) < 1e-3,
      `${mesh.name} moved`
    );
    assert.ok(
      sides(mesh).every((n) => n === 2),
      `${mesh.name} has a side met once`
    );
    assert.ok(
      now.every(({ area }) => area > 1e-7),
      `${mesh.name} has a sliver`
    );
  });
  const area = (mesh) =>
    faces(mesh)
      .filter(isFigure)
      .reduce((s, f) => s + f.area, 0);
  const [long, tall] = panelOf('407', 6);
  assert.ok(Math.abs(area(deck) - long * tall) < 1e-3, `${area(deck)} m² for ${long * tall}`);
  assert.ok(area(patch) > 11.9, 'the paint stops at the patch');
  assert.equal(faces(far).length, 12, 'a plate of that name with no number on it was cut');
});

test('a number is refused that runs off its plate, stands on another or has no part to stand on', () => {
  const lay = (place) => () => {
    const root = new THREE.Group();
    part(root, 'deck', new THREE.BoxGeometry(20, 4, 10), material('iron_grey'));
    part(root, 'foam', new THREE.BoxGeometry(20, 4, 10), material('baffle_foam'), [0, 0, 30]);
    stencil(root, { text: '160', tall: 6, at: [0, 0], ...place });
    layoutCoats(root, TRIM);
  };
  assert.doesNotThrow(lay({ on: 'deck' }));
  assert.throws(lay({ on: 'deck', at: [6, 0] }), /2\.48 of its 3 cells lie on deck/);
  assert.throws(lay({ on: 'hatch' }), /no part named hatch/);
  assert.throws(lay({ on: 'foam', at: [0, 30] }), /wears no plate/);
  assert.throws(() => {
    const root = new THREE.Group();
    part(root, 'deck', new THREE.BoxGeometry(40, 4, 10), material('iron_grey'));
    for (const x of [-6, 4]) stencil(root, { on: 'deck', text: '160', at: [x, 0], tall: 6 });
    layoutCoats(root, TRIM);
  }, /another number stands there on deck/);
  assert.throws(
    () => stencil(new THREE.Group(), { on: 'deck', text: '16A', at: [0, 0], tall: 6 }),
    /not a number/
  );
});

/** The three ways a number is read: the side's name, its axis and which way along it the reader is. */
const SIDES = [
  ['deck', 1, 1],
  ['starboard', 2, 1],
  ['port', 2, -1],
];
/** The pitch the camera opens on and goes home to: `HOME_PITCH_DEG` in the client's PerspectiveView.ts. */
const HOME_PITCH = 55;

/**
 * What a view shows of a number: of each figure's paint the share nothing stands in front of, and
 * whether anything lit stands before its panel, or before a figure's own paint. `right` runs along
 * the screen and `toward` points to the eye; a figure is its triangles, `{ owner, t, uv, corners }`,
 * of the `parts` they came from.
 */
function shown(parts, figures, right, toward) {
  const down = right.clone().cross(toward);
  const mine = new Set(figures.flat().map(({ owner, t }) => `${owner}:${t}`));
  const turned = parts.flatMap(({ positions, ...rest }, owner) => {
    const split = { number: [], rest: [] };
    for (let i = 0; i < positions.length; i += 3) {
      const p = new THREE.Vector3().fromArray(positions, i);
      const list = split[mine.has(`${owner}:${Math.floor(i / 9)}`) ? 'number' : 'rest'];
      list.push(p.dot(right), p.dot(toward), p.dot(down));
    }
    return Object.entries(split)
      .filter(([, list]) => list.length)
      .map(([name, list]) => ({ ...rest, name, positions: Float32Array.from(list) }));
  });
  const { min, max } = boundsOf(turned);
  const ppm = Math.max(4, 900 / (max[0] - min[0]));
  const view = topDown(turned, ppm);
  const inFront = (p) =>
    turned[
      view.owner[
        Math.floor((p.dot(down) - min[2]) * ppm) * view.w +
          Math.floor((p.dot(right) - min[0]) * ppm)
      ]
    ];
  const lit = { panel: false, paint: false };
  const shares = figures.map((faces) => {
    const cell = Math.floor(mean(faces[0].uv.map(([u]) => u)) * 10);
    let [paint, seen] = [0, 0];
    for (let i = 0.5; i < 16; i++)
      for (let j = 0.5; j < 24; j++) {
        const [u, v] = [(cell + i / 16) / 10, 1 - (1 - j / 24) * (1 - FIGURES_FROM / HEIGHT)];
        const isPaint = at(Math.floor(u * WIDTH), Math.floor(v * HEIGHT), WORN) < 0.5;
        if (isPaint) paint++;
        for (const {
          uv: [a, b, c],
          corners,
        } of faces) {
          const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
          const s = ((u - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (v - a[1])) / area;
          const r = ((b[0] - a[0]) * (v - a[1]) - (u - a[0]) * (b[1] - a[1])) / area;
          if (s < 0 || r < 0 || s + r > 1) continue;
          const p = corners[0].clone().multiplyScalar(1 - s - r);
          const front = inFront(p.addScaledVector(corners[1], s).addScaledVector(corners[2], r));
          if (front?.finish?.emissive?.some((e) => e > 0)) {
            lit.panel = true;
            if (isPaint) lit.paint = true;
          }
          if (isPaint && front?.name === 'number') seen++;
          break;
        }
      }
    return seen / paint;
  });
  return { shares, lit };
}

/**
 * What is stencilled on a file, read off its UVs, a side at a time, and what its reader and a
 * player see of it. Faces laid on the figures that share corners are one piece, a scrap on a patch
 * goes with the nearest, and the pieces that face one side are that side's number.
 */
function register(file) {
  const { parts } = readGlb(file);
  const marks = [];
  parts.forEach(({ positions, uv0 }, owner) => {
    for (let t = 0; t < positions.length / 9; t++) {
      const uv = [0, 1, 2].map((k) => [uv0[t * 6 + k * 2], uv0[t * 6 + k * 2 + 1]]);
      if (!uv.every(([, v]) => v > FIGURES_FROM / HEIGHT)) continue;
      const corners = [0, 1, 2].map((k) => new THREE.Vector3().fromArray(positions, t * 9 + k * 3));
      const cross = corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0]));
      marks.push({ owner, t, uv, corners, cross, middle: corners[0].clone().add(corners[1]).add(corners[2]).divideScalar(3) }); // prettier-ignore
    }
  });
  const group = marks.map((_, i) => i);
  const top = (i) => (group[i] === i ? i : (group[i] = top(group[i])));
  const met = new Map();
  marks.forEach(({ owner, corners }, i) => {
    for (const c of corners) {
      const key = `${owner}:${c.toArray().map((v) => Math.round(v * 1e4)).join()}`; // prettier-ignore
      if (met.has(key)) group[top(i)] = top(met.get(key));
      else met.set(key, i);
    }
  });
  const pieces = new Map();
  marks.forEach((mark, i) => pieces.set(top(i), [...(pieces.get(top(i)) ?? []), mark]));
  const sum = (list, of) => list.reduce((v, m) => v.add(of(m)), new THREE.Vector3());
  const sized = [...pieces.values()].map((list) => ({
    list,
    area: list.reduce((s, { cross }) => s + cross.length(), 0),
    middle: sum(list, ({ middle }) => middle).divideScalar(list.length),
  }));
  const most = Math.max(...sized.map(({ area }) => area));
  const large = sized.filter(({ area }) => area > 0.3 * most);
  const away = ({ middle }, to) => middle.distanceTo(to.middle);
  for (const scrap of sized.filter(({ area }) => area <= 0.3 * most))
    large.reduce((a, b) => (away(scrap, a) < away(scrap, b) ? a : b)).list.push(...scrap.list);
  // A hull and a plate that lies on it can each hold most of one number.
  const written = new Map();
  for (const { list } of large) {
    const facing = sum(list, ({ cross }) => cross).toArray();
    const side = SIDES.reduce((a, b) => (facing[a[1]] * a[2] > facing[b[1]] * b[2] ? a : b));
    written.set(side, [...(written.get(side) ?? []), ...list]);
  }

  const out = new Map();
  for (const [[side, axis, sign], list] of written) {
    // The way it reads is the way u grows across the plane its reader sees, and how fast it grows
    // says how wide a cell is: least squares over every side of every face.
    const flat = (p) => (axis === 1 ? [p.x, p.z] : [p.x, p.y]);
    const [m, r] = [[0, 0, 0], [0, 0]]; // prettier-ignore
    for (const { uv, corners } of list)
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3;
        const [from, to] = [flat(corners[i]), flat(corners[j])];
        const [x, y, u] = [to[0] - from[0], to[1] - from[1], uv[j][0] - uv[i][0]];
        [m[0], m[1], m[2]] = [m[0] + x * x, m[1] + x * y, m[2] + y * y];
        [r[0], r[1]] = [r[0] + x * u, r[1] + y * u];
      }
    const det = m[0] * m[2] - m[1] * m[1];
    const grow = [(m[2] * r[0] - m[1] * r[1]) / det, (m[0] * r[1] - m[1] * r[0]) / det];
    const steep = Math.hypot(...grow);
    const cell = 0.1 / steep;
    const along = (p) => (flat(p)[0] * grow[0] + flat(p)[1] * grow[1]) / steep;
    const starts = new Map();
    for (const mark of list) {
      const u = mean(mark.uv.map(([v]) => v)) * 10;
      const from = along(mark.middle) - (u - Math.floor(u)) * cell;
      const known = [...starts.keys()].find((at) => Math.abs(at - from) < 0.3 * cell);
      if (known === undefined) starts.set(from, { figure: Math.floor(u), faces: [mark] });
      else starts.get(known).faces.push(mark);
    }
    const figures = [...starts].sort((a, b) => a[0] - b[0]).map(([, one]) => one);
    // Its reader looks square at it, and a player down on it from the side its reader stands on.
    const right = new THREE.Vector3(sign, 0, 0);
    const square = new THREE.Vector3().setComponent(axis, sign);
    const pitch = (HOME_PITCH * Math.PI) / 180;
    const home = new THREE.Vector3(0, Math.sin(pitch), sign * Math.cos(pitch));
    const faces = figures.map((one) => one.faces);
    out.set(side, {
      text: figures.map(({ figure }) => figure).join(''),
      reader: shown(parts, faces, right, square),
      player: shown(parts, faces, right, home),
    });
  }
  return out;
}

test('every model of the Consortium wears a number of its own, whole, and in plain sight', () => {
  const models = join(repo, 'docs/concept-art/models');
  const files = readdirSync(models).filter((f) => f.endsWith('-bathyarch.glb'));
  assert.equal(files.length, 28);
  const taken = new Map();
  const yards = new Set(
    readdirSync(join(repo, 'tools/hull-models/structures')).map((f) => f.replace('.mjs', '.glb'))
  );
  for (const file of files) {
    const sides = register(join(models, file));
    const want = yards.has(file) ? ['deck'] : ['deck', 'port', 'starboard'];
    assert.deepEqual([...sides.keys()].sort(), want, file);
    const texts = new Set([...sides.values()].map(({ text }) => text));
    assert.equal(texts.size, 1, `${file} wears ${[...texts]}`);
    const [text] = texts;
    assert.match(text, /^\d{3}$/, `${file} wears ${text}`);
    assert.equal(taken.get(text), undefined, `${file} and ${taken.get(text)} both wear ${text}`);
    taken.set(text, file);
    for (const [side, { reader, player }] of sides) {
      const [square, home] = [reader, player].map(({ shares }) =>
        shares.map((share) => `${Math.round(100 * share)} %`).join(', ')
      );
      assert.ok(Math.min(...reader.shares) > 0.9, `${file}: ${square} of its ${side} number shows`);
      assert.ok(Math.min(...player.shares) > 0.8, `${file}: ${home} of its ${side} number is met`);
      assert.ok(!reader.lit.panel, `${file}: a lamp stands on its ${side} number`);
      assert.ok(!player.lit.paint, `${file}: a lamp hides some of its ${side} number from home`);
    }
  }
});
