/**
 * surface.mjs draws a navy material's tiling relief, and the conn view reads
 * it at the High graphics quality (#1811). What a reader of the image relies
 * on: it tiles on both axes, since the client repeats it over a hull; level
 * ground is byte 128 in both slope channels, and a slope reads back as the
 * rise the pattern drew; no navy's table clips a slope; the draw is the same
 * every time, since check.mjs compares it with the committed file; and the
 * committed images and the generated scales are the draw's own. Since #1844
 * a pattern that draws along `v` 0 draws a second image without it, for a
 * face that looks abeam, on the first image's own scale. Since #2255 a pattern
 * of raked plates asks the client to turn it over to port, and a navy's table
 * names the edges its materials wear, ground bright or worn to the metal (#2296).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LEVEL, drawSurface, drawsAbeam, hash, surfaceHeight } from '../surface.mjs';
import { decodeRgb, encodeRgb } from '../png.mjs';
import {
  SURFACE_FILE,
  abeamName,
  drawAll,
  navySurfaces,
  renderSource,
  surfacePath,
} from '../surfaces.mjs';
import { UNDER_LEAVES } from '../trim.mjs';

/** Rings alone: a sine along `u`, nothing along `v`. */
const RINGS = {
  pattern: 'banded',
  size: 64,
  tileM: 8,
  slope: 1,
  bands: 2,
  bandM: 0.5,
  driftRad: 0,
  driftCells: 1,
  fibre: [1, 1],
  fibreM: 0,
};

const channel = (drawn, k) => drawn.pixels.filter((_, i) => i % 3 === k);

test('an RGB image comes back from its own bytes', () => {
  const pixels = Uint8Array.from({ length: 5 * 3 * 3 }, (_, i) => (i * 37) % 256);
  const back = decodeRgb(encodeRgb(5, 3, pixels));
  assert.equal(back.width, 5);
  assert.equal(back.height, 3);
  assert.deepEqual(back.pixels, pixels);
});

test('the hash moves as far along its last integer as along its first', () => {
  // trim.mjs `hash` moves a hundredth a step along its last, which is why
  // this file has one of its own: a lattice built on that runs in streaks.
  let first = 0;
  let last = 0;
  for (let i = 0; i < 400; i++) {
    first += Math.abs(hash(7, i + 1, 3) - hash(7, i, 3));
    last += Math.abs(hash(7, 3, i + 1) - hash(7, 3, i));
  }
  // Two uniform draws differ by a third on average.
  for (const mean of [first / 400, last / 400]) assert.ok(mean > 0.28 && mean < 0.39, `${mean}`);
});

test('level ground is byte 128 in both slope channels', () => {
  const flat = drawSurface({ ...RINGS, bandM: 0 });
  assert.ok(channel(flat, 0).every((b) => b === LEVEL));
  assert.ok(channel(flat, 1).every((b) => b === LEVEL));
  assert.equal(flat.reliefM, 0);
});

test('a slope reads back as the rise the pattern drew', () => {
  const drawn = drawSurface(RINGS);
  assert.equal(drawn.clipped, 0);
  // Nothing varies along v, so green is level everywhere.
  assert.ok(channel(drawn, 1).every((b) => b === LEVEL));
  const texelM = RINGS.tileM / RINGS.size;
  const k = (2 * Math.PI * RINGS.bands) / RINGS.tileM;
  for (let x = 0; x < RINGS.size; x++) {
    const u = (x + 0.5) * texelM;
    // The draw takes a central difference over two texels.
    const rise =
      (RINGS.bandM * (Math.sin(k * (u + texelM)) - Math.sin(k * (u - texelM)))) / (2 * texelM);
    const read = ((drawn.pixels[x * 3] - LEVEL) / 127) * RINGS.slope;
    assert.ok(Math.abs(read - rise) < 1 / 127, `column ${x}: ${read} for ${rise}`);
  }
  // Blue spans the relief: a crest at 255, a trough at 0.
  assert.ok(Math.abs(drawn.reliefM - 2 * RINGS.bandM) < 0.01);
  assert.equal(Math.max(...channel(drawn, 2)), 255);
  assert.equal(Math.min(...channel(drawn, 2)), 0);
});

test('a slope past the table is held to it and counted', () => {
  const steep = drawSurface({ ...RINGS, slope: 0.1 });
  assert.ok(steep.clipped > 0);
  assert.equal(Math.max(...channel(steep, 0)), LEVEL + 127);
  assert.equal(Math.min(...channel(steep, 0)), LEVEL - 127);
});

test('an unknown pattern is refused', () => {
  assert.throws(
    () => drawSurface({ ...RINGS, pattern: 'riveted' }),
    /no surface pattern named riveted/
  );
});

test("every navy's surface tiles, clips nothing and draws the same twice", async () => {
  const navies = await navySurfaces();
  assert.ok(navies.has('pelagia'));
  for (const [navy, surface] of navies)
    for (const [material, table] of Object.entries(surface.materials)) {
      const drawn = drawSurface(table);
      assert.deepEqual(
        drawSurface(table).pixels,
        drawn.pixels,
        `${navy}-${material} drew two ways`
      );
      // The second image is held as the first is: a flank repeats it too.
      const images = [[`${navy}-${material}`, drawn, false]];
      assert.equal(drawn.abeam !== null, drawsAbeam(table));
      if (drawn.abeam !== null)
        images.push([abeamName(`${navy}-${material}`), { ...drawn, ...drawn.abeam }, true]);
      for (const [name, image, abeam] of images) {
        assert.equal(image.clipped, 0, `${name} clips ${image.clipped} slopes or heights`);
        // One tile on, either way, the relief is where it was: the client
        // repeats the image over a hull, and a field that did not close would
        // draw its edge down every hull as a crease.
        const height = surfaceHeight(table, abeam);
        const T = table.tileM;
        for (let i = 0; i < 200; i++) {
          const u = hash(1, i) * T;
          const v = hash(2, i) * T;
          const here = height(u, v);
          assert.ok(Math.abs(height(u + T, v) - here) < 1e-9, `${name} seams along u`);
          assert.ok(Math.abs(height(u, v + T) - here) < 1e-9, `${name} seams along v`);
          assert.ok(Math.abs(height(u - T, v - T) - here) < 1e-9, `${name} seams behind 0`);
        }
        const n = image.size;
        // Slopes about level: a tile that closes on itself rises as much as it falls.
        for (const k of [0, 1]) {
          const mean = channel(image, k).reduce((a, b) => a + b, 0) / (n * n);
          assert.ok(Math.abs(mean - LEVEL) < 0.5, `${name} channel ${k} leans: ${mean}`);
        }
      }
    }
});

test('a face that looks abeam reads no line along its axis', async () => {
  // The veined skin draws its midrib along v 0, which is a flank's axis on
  // the plane seen from the side (#1844). Its second image has none: along
  // any line of constant v the field stands no prouder than along another.
  const table = (await navySurfaces()).get('pelagia').materials.chitin_hull;
  assert.ok(drawsAbeam(table));
  const T = table.tileM;
  const along = (height, v) => {
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += height(((i + 0.5) / 512) * T, v);
    return sum / 512;
  };
  const rows = (height) => Array.from({ length: 64 }, (_, j) => along(height, (j / 64) * T));
  const spread = (list) => Math.max(...list) - Math.min(...list);
  const first = rows(surfaceHeight(table));
  const second = rows(surfaceHeight(table, true));
  // The first image's midrib is most of its own height proud of the rest.
  assert.ok(first[0] === Math.max(...first), 'the midrib is not along v 0');
  assert.ok(spread(first) > 0.8 * table.midribM, `the midrib stands ${spread(first)} m`);
  // The second has laterals, a net, growth lines and pits, and no line.
  assert.ok(spread(second) < 0.2 * table.midribM, `a line stands ${spread(second)} m abeam`);
  // Its axis is the leaf's margin. With the laterals alone, they are at
  // their thinnest along it and at their fullest half a tile off it.
  const veins = surfaceHeight({ ...table, netM: 0, growthM: 0, pitM: 0 }, true);
  assert.ok(along(veins, 0) < 0.5 * along(veins, T / 2), 'the axis is not the margin');
  const drawn = drawSurface(table);
  // A byte of blue is the same height in both, and each has its own mean:
  // the second's is lower by the midrib it does not carry.
  assert.ok(drawn.abeam.mean < drawn.mean);
  assert.ok(drawn.mean - drawn.abeam.mean < 0.05);
  // No other pattern draws along v 0, and none has a second image.
  for (const [material, other] of Object.entries((await navySurfaces()).get('pelagia').materials))
    assert.equal(drawsAbeam(other), material === 'chitin_hull', material);
});

test("a table's leaves and its pigment are carried across and never drawn", async () => {
  // Which part is a leaf is its own layout's to say, and what a crest is
  // multiplied by is the client's to do (packages/frontend/src/game/navySurface.ts).
  // Neither moves a texel.
  const { chitin_hull, growth_ridge, algae_membrane } = (await navySurfaces()).get(
    'pelagia'
  ).materials;
  const { pigment, ...skin } = chitin_hull;
  assert.deepEqual(drawSurface(skin).pixels, drawSurface(chitin_hull).pixels);
  const { leaves, ...membrane } = algae_membrane;
  assert.deepEqual(drawSurface(membrane).pixels, drawSurface(algae_membrane).pixels);
  // A leaf is a rim of ridge round a face of membrane, so both finishes ask.
  assert.ok(leaves && growth_ridge.leaves && !chitin_hull.leaves);
  const source = await renderSource(await drawAll());
  const row = (name) => source.match(new RegExp(`${name}: \\{[^}]*\\}?[^}]*\\}`))[0];
  for (const name of ['growth_ridge', 'algae_membrane'])
    assert.match(row(name), new RegExp(`leafV: ${UNDER_LEAVES}\\b`), name);
  assert.match(row('chitin_hull'), /abeamMean: 0\.\d{4}/);
  assert.match(
    row('chitin_hull').replace(/\s+/g, ' '),
    /pigment: \{ fromM: 0\.014, toM: 0\.063, ground: 0\.92, vein: 1\.75 \}/
  );
  // The pigment is a vein's and not the ground's: it starts over the growth
  // lines, the net and the pits, and is whole on a lateral's own crest.
  const { reliefM, mean } = drawSurface(chitin_hull);
  assert.ok(pigment.fromM > chitin_hull.growthM && pigment.fromM > chitin_hull.netM);
  assert.ok(pigment.toM < chitin_hull.lateralM && pigment.toM < (1 - mean) * reliefM);
});

test('laid plates rake aft, stand proud at the after lip and close on their tile', async () => {
  const table = (await navySurfaces()).get('hadron').materials.satin_alloy;
  const { tileM: T, widths, rake, rise, lipM } = table;
  assert.equal(
    widths.reduce((a, b) => a + b, 0),
    T
  );
  // The plates alone, without the brushed grain. `u` runs to the bow, so a plate
  // climbs as `u` falls, from its fore edge to its lip.
  const height = surfaceHeight({ ...table, brushM: 0 });
  const [first] = widths;
  assert.ok(Math.abs(height(-1, 0) - rise) < 1e-9, 'a metre aft of the fore edge');
  const crest = first - lipM;
  assert.ok(Math.abs(height(-crest, 0) - rise * crest) < 1e-9, 'at the lip');
  // The lip falls the whole of what the plate climbed, over its own width.
  assert.ok(height(-(first - 1e-6), 0) < 1e-6, 'the lip does not reach the next plate');
  // A metre out to starboard the same joint stands `rake` metres farther aft.
  for (const out of [1, 5, 13])
    assert.ok(Math.abs(height(-3 - rake * out, out) - height(-3, 0)) < 1e-9, `${out} m out`);
  // Each lip is a line across the tile and there is one a plate: the deepest is the widest's.
  const crests = widths.map((w) => rise * (w - lipM));
  assert.ok(Math.max(...crests) < 0.2, 'a lip stands more than a hand proud');
  // Nothing along `v` 0, so a flank reads the one image.
  assert.equal(drawsAbeam(table), false);
  // Widths that do not close the tile would draw a crease down every hull.
  assert.throws(() => surfaceHeight({ ...table, widths: [9, 6] })(0, 0), /do not close/);
  assert.throws(() => surfaceHeight({ ...table, rake: 0.5 })(0, 0), /do not close/);
});

test("a table's mirror and its navy's edges are carried across and never drawn", async () => {
  const navies = await navySurfaces();
  const { materials, edges } = navies.get('hadron');
  const { mirror, ...bare } = materials.satin_alloy;
  assert.equal(mirror, true);
  assert.deepEqual(drawSurface(bare).pixels, drawSurface(materials.satin_alloy).pixels);
  const source = await renderSource(await drawAll());
  assert.match(source, /satin_alloy: \{ tileM: 18,[^}]*mirror: true/);
  assert.equal(source.match(/mirror: true \}/g).length, 1, 'another surface is turned over');
  for (const [material, { halfM, lift, deg }] of Object.entries(edges))
    assert.ok(
      source.includes(`${material}: { halfM: ${halfM}, lift: ${lift}, deg: ${deg} }`),
      material
    );
  // An edge takes a material by its name. The Knights' are ground and the Consortium's worn, and
  // no other navy's table names any.
  const edged = [...navies].filter(([, surface]) => surface.edges);
  assert.deepEqual(edged.map(([navy]) => navy).sort(), ['bathyarch', 'hadron']);
  for (const [navy, surface] of edged)
    for (const [material, edge] of Object.entries(surface.edges)) {
      assert.equal(edge.worn !== undefined, navy === 'bathyarch', material);
      assert.equal(edge.lift !== undefined, navy === 'hadron', material);
    }
  const { worn, halfM } = navies.get('bathyarch').edges.iron_grey;
  assert.match(
    source,
    new RegExp(
      `iron_grey: \\{ halfM: ${halfM}, deg: 25, worn: \\{ bare: ${worn.bare}, share: ${worn.share}`
    )
  );
});

test('dished plate sinks between its frames, unevenly, and is dented here and there', async () => {
  const table = (await navySurfaces()).get('bathyarch').materials.iron_grey;
  assert.ok(!drawsAbeam(table), 'nothing is drawn along the axis alone');
  // The panels as ruled, with no dent and no tooth: level along a frame, sunk between two.
  const height = surfaceHeight({ ...table, dentM: 0, fineM: 0 });
  const pitch = table.tileM / table.frames;
  const depths = [];
  for (let i = 0; i < table.frames; i++)
    for (let j = 0; j < table.stringers; j++) {
      let low = 0;
      for (let a = 0; a < 12; a++)
        for (let b = 0; b < 12; b++)
          low = Math.min(low, height((i + a / 12) * pitch, (j - 0.5 + b / 12) * pitch));
      depths.push(-low);
    }
  assert.ok(Math.max(...depths) > 0.6 * table.dishM && Math.max(...depths) <= table.dishM);
  const shallow = depths.filter((d) => d < 0.3 * table.dishM).length;
  assert.ok(shallow > depths.length / 2, `${shallow} of ${depths.length} panels hold their line`);
  // A dent is a hollow, and under half the plate has one.
  const struck = surfaceHeight({ ...table, dishM: 0, fineM: 0 });
  let hollow = 0;
  for (let a = 0; a < 48; a++)
    for (let b = 0; b < 48; b++) {
      const at = struck((a / 48) * table.tileM, (b / 48) * table.tileM);
      assert.ok(at <= 0, 'a dent stands proud');
      if (at < 0) hollow++;
    }
  assert.ok(hollow > 0.05 * 48 * 48 && hollow < 0.5 * 48 * 48, `${hollow} of ${48 * 48} struck`);
});

test("a finish that wears another's image draws none of its own", async () => {
  // The Directorate's two shells are one skin in two colours (#2248).
  const rows = await drawAll();
  const own = rows.filter((row) => row.navy === 'directorate').map((row) => row.name);
  assert.deepEqual(own, ['directorate-shell_violet']);
  assert.match(await renderSource(rows), /shell_black: \{[^}]*image: 'shell_violet',? \}/);
});

test("a wing-case's rib on the axis is one of a rank, so a flank needs no second image", async () => {
  const table = (await navySurfaces()).get('directorate').materials.shell_violet;
  assert.ok(!drawsAbeam(table));
  // The ribs as ruled, without the drift and the mottle: the one on v 0 is
  // as tall as the rest, and the ground between two is under all of them.
  const height = surfaceHeight({ ...table, wanderM: 0, swellM: 0, fineM: 0 });
  const pitch = table.tileM / table.ribs;
  const along = (v) => {
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += height(((i + 0.5) / 512) * table.tileM, v);
    return sum / 512;
  };
  for (let k = 0; k < table.ribs; k++) {
    assert.ok(
      Math.abs(along(k * pitch) - table.ribM) < 1e-9,
      `rib ${k} stands ${along(k * pitch)}`
    );
    assert.ok(Math.abs(along((k + 0.5) * pitch) + table.scoreM) < 1e-9, `score ${k}`);
  }
});

test('the accepted numbers of four navies are the ones the bible prints', async () => {
  // docs/art-direction.md, "A navy's surface": SPEC since 23 December 2026 (#2248, #2255), and
  // the Commune's pigment and the Consortium's plate since the 24th (#2280, #2296).
  const doc = readFileSync(new URL('../../../docs/art-direction.md', import.meta.url), 'utf8');
  const from = doc.indexOf('| Material | What | Keys | Value |');
  assert.ok(from >= 0, 'art-direction.md lost the table');
  const rows = doc.slice(from, doc.indexOf('\n\n', from)).split('\n').slice(2);
  assert.equal(rows.length, 21);
  const owner = {
    shell_violet: 'directorate',
    chitin_hull: 'pelagia',
    satin_alloy: 'hadron',
    satin_crystal: 'hadron',
    iron_grey: 'bathyarch',
    hull_black: 'bathyarch',
    oxide_rust: 'bathyarch',
  };
  const navies = await navySurfaces();
  for (const row of rows) {
    const [materials, , keys, value] = row
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim());
    const names = keys.replace(/`/g, '').split(', ');
    // A first key may say where its row's keys are: an edge, ground or worn, or a surface's pigment.
    const [, within] = /^(edge|pigment) /.exec(names[0]) ?? [];
    names[0] = names[0].replace(`${within} `, '');
    for (const material of materials.replace(/`/g, '').split(' and ')) {
      const surface = navies.get(owner[material]);
      const own = (within === 'edge' ? surface.edges : surface.materials)[material];
      const table = within === 'pigment' ? own.pigment : { ...own, ...own.worn };
      assert.equal(names.flatMap((name) => table[name]).join(', '), value, row);
    }
  }
});

test('the committed images and the generated scales are the draw', async () => {
  const rows = await drawAll();
  for (const { name, drawn } of rows) {
    const committed = decodeRgb(readFileSync(surfacePath(name)));
    assert.equal(committed.width, drawn.size);
    assert.deepEqual(committed.pixels, drawn.pixels, `${name}.png is not its draw`);
  }
  assert.equal(readFileSync(SURFACE_FILE, 'utf8'), await renderSource(rows));
});
