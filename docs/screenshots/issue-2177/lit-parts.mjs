// Every lit part of every hull model a navy fields, and the one each searchlight
// starts at (#2177): the list the owner asked for first, written out whole so a
// row of docs/asset-prompts-3d.md, "The lamp each beam starts at", can be judged
// against what its model draws. Read from the committed GLBs through the
// client's own template code, so a seat here is the seat a beam starts at.
//
//   cd packages/frontend && node --import tsx --import ./test/support/viteAssets.mjs \
//     ../../docs/screenshots/issue-2177/lit-parts.mjs > ../../docs/screenshots/issue-2177/lit-parts.md
//
// A place is metres ahead of the model's middle, over it, and to starboard of
// it, at the class's design length. A part's place is the middle of its box.
import { readFileSync } from 'node:fs';
import { stripImages } from '../../../tools/hull-models/images.mjs';
import { Faction, statsFor, UnitKind, unitAvailableTo } from '@echoes/shared';
import {
  HULL_LAMP_PARTS,
  HULL_LAMPS,
  NOT_A_LAMP,
  lightOf,
} from '../../../packages/frontend/src/game/hullLampSeats.ts';
import { ACTIVE_PALETTE } from '../../../packages/frontend/src/game/palette.ts';
import { buildTemplate, slugFor } from '../../../packages/frontend/src/game/rosterModels.ts';

// The client's own copy of three, by its path: the repository root holds an
// older one, and a part parsed by one copy is no `Mesh` of the other's.
const THREE = new URL('../../../packages/frontend/node_modules/three/', import.meta.url);
const { Box3, Group, Mesh, Vector3 } = await import(new URL('build/three.module.js', THREE).href);
const { GLTFLoader } = await import(new URL('examples/jsm/loaders/GLTFLoader.js', THREE).href);

const MODELS = new URL('../../concept-art/models/', import.meta.url);
const NAVY = [
  [Faction.Bathyarch, 'Consortium'],
  [Faction.Pelagia, 'Commune'],
  [Faction.Directorate, 'Directorate'],
  [Faction.Hadron, 'Knights'],
];
const NEEDS = { bow: 1, mast: 2, port: 4, starboard: 4 };
// The lamps a class was given when the list was written, by idle SIG (#1845).
// The client throws one beam a hull since #2186, and the list keeps the rest.
const hullLamps = (unit) => {
  const { sigIdle, launchedFrom } = statsFor(unit);
  return launchedFrom !== undefined || sigIdle <= 15 ? 1 : sigIdle <= 35 ? 2 : 4;
};
const kinds = (e) => Object.values(e).filter((v) => typeof v === 'number');
const at = (v) => `${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)}`;

async function parse(slug) {
  const bytes = readFileSync(new URL(`${slug}.glb`, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(stripImages(buffer), '')).scene;
}

const lines = [
  '# Every lit part of every hull model (#2177)',
  '',
  'Written by [lit-parts.mjs](lit-parts.mjs) from the committed models; do not edit it by',
  'hand. Each row is one model: the lit part each of its beams starts at, with the point the',
  'beam leaves it, and then every lit part the model draws. A place is metres ahead of the',
  "model's middle, over it, and to starboard of it, at the class's design length. A dash is",
  'a beam the class does not carry, and `none` is one this model draws no lamp for',
  '([asset-prompts-3d.md](../../asset-prompts-3d.md#the-lamp-each-beam-starts-at)).',
];
// One record a model, for "Where the rows stand" at the foot.
const models = [];
for (const [faction, navy] of NAVY) {
  lines.push('', `## ${navy}`, '');
  lines.push(
    '| Class | Half length, half height | Bow | Mast | Port flood | Starboard flood | Every lit part |'
  );
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  const slugs = Object.keys(HULL_LAMP_PARTS);
  const fielded = kinds(UnitKind)
    .filter((unit) => unitAvailableTo(unit, faction))
    .sort(
      (a, b) =>
        slugs.indexOf(slugFor({ unit: a, faction })) - slugs.indexOf(slugFor({ unit: b, faction }))
    );
  for (const unit of fielded) {
    const key = { unit, faction };
    const slug = slugFor(key);
    const template = buildTemplate(await parse(slug), key, 'standard', ACTIVE_PALETTE, true);
    const scale = template.baseScale;
    const seats = template.hullLamps;
    const cells = HULL_LAMPS.map((lamp) => {
      if (hullLamps(unit) < NEEDS[lamp]) return '—';
      const part = HULL_LAMP_PARTS[slug][lamp];
      if (part === undefined) return 'none';
      return `\`${part}\` (${at(seats[lamp].clone().multiplyScalar(scale))})`;
    });
    // A template merges its parts by material, so the parts are read from the
    // file again, through the yaw, the scale and the centring a template gives
    // it (rosterModels.ts `normalise`).
    const scene = await parse(slug);
    const raw = new Box3().setFromObject(scene).getSize(new Vector3());
    if (raw.z > raw.x) scene.rotation.y = Math.PI / 2;
    const yawed = new Group();
    yawed.add(scene);
    const middle = new Box3().setFromObject(yawed).getCenter(new Vector3());
    const lit = [];
    const places = [];
    yawed.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      if (
        !materials.some((m) => m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0)
      )
        return;
      const box = new Box3().setFromObject(child, true);
      const place = box.getCenter(new Vector3()).sub(middle);
      const name = child.name || child.parent?.name || '?';
      lit.push(`\`${name}\` (${at(place.multiplyScalar(scale))})`);
      places.push({ name, place, ahead: (box.max.x - middle.x) * scale });
    });
    models.push({
      name: `${navy} ${statsFor(unit).name}`,
      parts: HULL_LAMP_PARTS[slug],
      carries: hullLamps(unit),
      halfLength: template.lengthM / 2,
      halfHeight: template.heightM / 2,
      seats: Object.fromEntries(
        HULL_LAMPS.filter((lamp) => seats[lamp] !== undefined).map((lamp) => [
          lamp,
          seats[lamp].clone().multiplyScalar(scale),
        ])
      ),
      places,
    });
    lines.push(
      `| ${statsFor(unit).name} | ${(template.lengthM / 2).toFixed(1)}, ${(template.heightM / 2).toFixed(1)} | ${cells.join(' | ')} | ${lit.join(' · ')} |`
    );
  }
}

// Where the rows stand on their hulls: what the list does, counted, so the
// rule docs/asset-prompts-3d.md writes can be read against every row.
const list = (rows) => (rows.length === 0 ? 'none' : rows.join(' · '));
const of = (lamp) => models.filter((m) => m.seats[lamp] !== undefined);
const metres = (v) => `${v.toFixed(0)} m`;
const place = (m, lamp) => m.places.find((p) => p.name === m.parts[lamp]).place;

const bows = of('bow');
const setBack = bows
  .map((m) => ({ m, by: m.halfLength - m.seats.bow.x }))
  .filter((row) => row.by >= 10)
  .sort((a, b) => b.by - a.by);
// A bow lamp's rivals: every lit part that is no exhaust, by its forward face.
const lamps = (m) => m.places.filter((p) => !NOT_A_LAMP.test(p.name));
const notFirst = bows
  .map((m) => {
    const first = lamps(m).reduce((a, b) => (b.ahead > a.ahead ? b : a));
    return { m, first, by: first.ahead - m.places.find((p) => p.name === m.parts.bow).ahead };
  })
  .filter((row) => row.by > 1);
const abaft = bows.filter((m) => m.seats.bow.x <= 0);
const offKeel = bows.filter((m) => Math.abs(m.seats.bow.z) >= 2);

const masts = of('mast');
// A mast lamp's rivals: every lit part that is neither the bow's nor exhaust.
// A light drawn as a rank of points is one lamp (#2248), so the bow's goes whole.
const rivals = (m) =>
  m.places.filter((p) => lightOf(p.name) !== lightOf(m.parts.bow ?? '') && !NOT_A_LAMP.test(p.name));
const top = (m) => Math.max(...rivals(m).map((p) => p.place.y));
const notHighest = masts.filter((m) => top(m) - place(m, 'mast').y > 1);
const notForemost = masts.filter((m) => {
  const high = rivals(m).filter((p) => top(m) - p.place.y <= 1);
  const fore = high.reduce((a, b) => (b.place.x > a.place.x ? b : a));
  return lightOf(fore.name) !== lightOf(m.parts.mast);
});
const low = masts
  .map((m) => ({ m, share: m.seats.mast.y / m.halfHeight }))
  .filter((row) => row.share < 0.5)
  .sort((a, b) => a.share - b.share);
const aft = masts.filter((m) => m.seats.mast.x < 0);
const offCentre = masts.filter((m) => Math.abs(m.seats.mast.z) >= 2);

const pairs = of('port');
const unmatched = pairs.filter((m) => {
  const p = place(m, 'port');
  const s = place(m, 'starboard');
  return Math.abs(p.x - s.x) > 1 || Math.abs(p.y - s.y) > 1 || Math.abs(p.z + s.z) > 1;
});
const NAMES = { bow: 'bow', mast: 'mast', port: 'port flood', starboard: 'starboard flood' };
const none = models.flatMap((m) =>
  HULL_LAMPS.filter((lamp) => m.carries >= NEEDS[lamp] && m.parts[lamp] === undefined).map(
    (lamp) => `${m.name}, ${NAMES[lamp]}`
  )
);

lines.push(
  '',
  '## Where the rows stand',
  '',
  'Counted from the tables above by the same script. A seat is the point a beam leaves its',
  'lamp, and where a row stands is read at its seat. A row is compared with the other parts',
  'of its model by the middle of each part, or by its forward face for the bow.',
  '',
  `- **Bow, ${bows.length} rows.** A seat that is not ahead of amidships: ${list(abaft.map((m) => m.name))}.`,
  `  With exhaust set aside, a row that is not the foremost lit part its model draws, to 1 m:`,
  `  ${list(notFirst.map((row) => `${row.m.name}, ${row.by.toFixed(1)} m behind \`${row.first.name}\``))}.`,
  `  ${setBack.length} seats stand 10 m or more abaft the stem:`,
  `  ${list(setBack.map((row) => `${row.m.name} ${metres(row.by)}`))}.`,
  `  ${offKeel.length} seats stand 2 m or more off the keel line:`,
  `  ${list(offKeel.map((m) => `${m.name} ${metres(Math.abs(m.seats.bow.z))}`))}.`,
  `- **Mast, ${masts.length} rows.** With the bow's lamp and exhaust set aside, a row that is`,
  `  not within 1 m of the highest lit part its model draws: ${list(notHighest.map((m) => m.name))}.`,
  `  A row that is not the foremost of the parts that high: ${list(notForemost.map((m) => m.name))}.`,
  `  ${low.length} seats stand under half way from the model's middle to its top:`,
  `  ${list(low.map((row) => `${row.m.name} ${(Math.round(row.share * 100) / 100 || 0).toFixed(2)}`))}.`,
  `  ${aft.length} seats stand abaft amidships: ${list(aft.map((m) => m.name))}.`,
  `  ${offCentre.length} seats stand 2 m or more off the centreline:`,
  `  ${list(offCentre.map((m) => `${m.name} ${metres(Math.abs(m.seats.mast.z))}`))}.`,
  `- **Floods, ${pairs.length} pairs.** Each lamp is on its own flank. A pair that is no mirror of`,
  `  itself to 1 m: ${list(unmatched.map((m) => m.name))}.`,
  `- **No lamp, ${none.length} beams.** ${list(none)}.`
);
console.log(lines.join('\n'));
