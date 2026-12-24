/**
 * The Directorate's lapped shell (#2268; factions/directorate.mjs `lappedShell`):
 * plates that each flare to a lip over the plate astern, their after corners
 * drawn out to points. The owner picked that shape from a frame, and a hull
 * script says it in a table of stations, so what the shape owes is held here
 * and not by eye: every lip shows, every join is a waist, no plate is hollow,
 * and what a hull seats its fittings and lights by is the shell as it is cut.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { THREE } from '../kit.mjs';
import { beamAt, isClosed, readGlb, sceneParts, topAt, topDown, windingFault } from '../glb.mjs';
import {
  LAPPED,
  crescentShield,
  cut,
  lappedPlates,
  lappedShell,
  photophores,
  pointRank,
  rimPhotophores,
} from '../factions/directorate.mjs';

/** Four plates and a rounded head, stern first, as a hull hands them over: `[x, sx, sy, sz]`. */
const BODY = [
  [-20, 6, 4, 9],
  [-10, 6, 5, 11],
  [0, 6, 5.8, 13],
  [10, 6, 6.4, 14.5],
  [22, 8, 7, 16],
];
/** The same body as a 16 m craft, where a plate is a couple of metres long. */
const CRAFT = BODY.map((station) => station.map((v) => v * 0.27));
/** Widest amidships, behind a head smaller than the plate it laps, as most of the navy's hulls are. */
const SPINDLE = [
  [-20, 6, 3.5, 8],
  [-10, 6, 5, 12],
  [0, 6, 6.2, 15, { spur: 0.15 }],
  [10, 6, 5, 11],
  [21, 7, 3.4, 7],
];
const SHIELD = { nose: 32, lip: 8, tip: -4, beam: 18, tall: 8 };

const skin = (name) => new THREE.MeshStandardMaterial({ name });

function build(opts) {
  const shell = lappedShell({ cut: cut(), ...opts });
  const root = new THREE.Group();
  lappedPlates(root, { violet: skin('violet'), black: skin('black'), lip: skin('lip') }, shell);
  return { shell, root, parts: sceneParts(root).parts };
}

/** A plate's own parts, its skin and lip and whatever else it is painted in, as the one solid they are. */
function solid(parts, plate) {
  const of = new RegExp(`^tergite_(?:[a-z]+_)?${plate}$`);
  const own = parts.filter(({ name }) => of.test(name));
  const positions = Float32Array.from(own.flatMap((part) => [...part.positions]));
  return { ...own[0], name: `tergite_${plate}`, positions };
}

/** The heights a solid's faces cross the keel at, at a station. */
function reach({ positions: v }, x) {
  const at = [];
  for (let i = 0; i < v.length; i += 9)
    for (let e = 0; e < 3; e++) {
      const [a, b] = [i + 3 * e, i + 3 * ((e + 1) % 3)];
      if ((v[a] - x) * (v[b] - x) >= 0) continue;
      const f = (x - v[a]) / (v[b] - v[a]);
      if (Math.abs(v[a + 2] + f * (v[b + 2] - v[a + 2])) < 1.5)
        at.push(v[a + 1] + f * (v[b + 1] - v[a + 1]));
    }
  return at;
}

test('every lip stands over the plate astern of it, from the keel to where that plate ends', () => {
  for (const segments of [BODY, CRAFT, SPINDLE]) {
    const { shell, parts } = build({ segments });
    for (let astern = 0; astern + 1 < segments.length; astern++) {
      const [x, sx] = segments[astern + 1];
      const lip = x - sx;
      const step = 0.02 * sx;
      for (const share of [0, 0.3, -0.3]) {
        const z = share * segments[astern][3];
        const over = shell.over(lip + step, z);
        assert.deepEqual([over.plate, over.role], [astern + 1, 'lip'], `join ${astern}, z ${z}`);
        const under = topAt(solid(parts, astern), lip + step, z).point[1];
        assert.ok(over.y > under, `join ${astern}: the lip at ${over.y} is not over ${under}`);
        // One step aft of the lip the plate astern shows, and lower: the shadow is there to fall.
        const aft = shell.over(lip - step, z);
        assert.equal(aft.plate, astern, `join ${astern} is a gap or the wrong plate`);
        assert.ok(aft.y < over.y);
      }
    }
  }
});

test('every join is a waist the silhouette law counts, and every after corner a point past its lip', () => {
  const { shell } = build({ segments: BODY });
  const STEP = 0.1;
  for (let astern = 0; astern + 1 < BODY.length; astern++) {
    const [from, to] = [astern, astern + 1].map((k) => BODY[k][0] - BODY[k][1]);
    let neck = Infinity;
    for (let x = from; x <= to; x += STEP) neck = Math.min(neck, shell.half(x));
    const depth = 1 - neck / Math.min(BODY[astern][3], BODY[astern + 1][3]);
    // docs/factions.md, "The bands": 10 to 35 % deep, or it is no join or a stem.
    assert.ok(
      depth >= 0.1 && depth <= 0.35,
      `join ${astern} is ${(100 * depth).toFixed(0)} % deep`
    );
  }
  for (const { plate, aft } of shell.plates) {
    const [x, sx, , sz] = BODY[plate];
    assert.ok(aft < x - sx - 0.1 * sz, `plate ${plate}'s corners end at its lip`);
    // Only the corners reach there: by the point there is no plate left on the keel.
    assert.ok(shell.half(aft + 0.05, plate) > 0.8 * sz);
    assert.notEqual(shell.over(aft + 0.05, 0)?.plate, plate);
  }
});

test('no plate is hollow, and every one faces out, whatever a hull turns off', () => {
  const sets = {
    'a body': { segments: BODY },
    'a 16 m craft': { segments: CRAFT },
    'behind a small head': { segments: SPINDLE },
    'behind a shield': { segments: [...BODY.slice(0, 4), crescentShield(SHIELD)] },
    'bow first': { segments: [...BODY].reverse() },
    'a square head, for a scoop': { segments: BODY, nose: 0 },
    'no pale lip': { segments: BODY, lip: 0 },
    'no neck': { segments: BODY, neck: 0 },
    'lifted and renumbered': { segments: BODY, y: 2.6, first: 3 },
    'a belly that keeps its depth': { segments: BODY, trough: 1 },
    'a deck, near the height of the plate ahead': { segments: BODY, fit: 0.97, low: 0.97 },
    'a tail that widens at once': { segments: [[...BODY[0], { early: 0.7 }], ...BODY.slice(1)] },
  };
  for (const [name, opts] of Object.entries(sets)) {
    const { shell, parts } = build(opts);
    for (const { plate } of shell.plates) {
      const part = solid(parts, plate);
      assert.ok(isClosed(part), `${name}: plate ${plate} is open`);
      assert.equal(windingFault(part), null, `${name}: plate ${plate}`);
    }
  }
});

test('a hull whose plates do not lap is refused, and told so', () => {
  const [stern, , , fore, head] = BODY;
  const refused = (segments, why) =>
    assert.throws(() => lappedShell({ segments, cut: cut() }), /lap/, why);
  refused([stern, fore, head], 'open water between two plates');
  refused([...BODY.slice(0, 4), [15, 2, 7, 16]], 'a head the plate astern stands out ahead of');
  assert.doesNotThrow(() => lappedShell({ segments: BODY, cut: cut() }));
});

test('a plate laps underneath too, or is refused (#2270)', () => {
  // Deeper than the plate ahead, its fore wall would hang in the open and face the bow.
  const deep = (own) => () => lappedShell({ segments: SPINDLE, cut: cut(), ...own });
  assert.throws(deep({ trough: 1 }), /tergite_\d does not lap under tergite_\d underneath/);
  assert.doesNotThrow(deep({ trough: 0 }));
  for (const opts of [{ segments: BODY, trough: 1 }, { segments: SPINDLE }]) {
    const { shell, parts } = build(opts);
    for (const { plate, aft } of shell.plates.slice(0, -1)) {
      const [fore, ahead] = [shell.plates[plate].fore, shell.plates[plate + 1]];
      assert.ok(aft < fore && ahead.plate === plate + 1);
      const under = (k) => Math.min(...reach(solid(parts, k), fore - 0.01));
      assert.ok(under(plate) > under(plate + 1), `plate ${plate} comes out below the one ahead`);
    }
  }
});

test('a refusal gives a remedy that works', () => {
  // The plate astern starts too far forward under the head: the message says by how much.
  const [body, head] = [
    [4, 9, 6, 14],
    [12, 6, 6, 13],
  ];
  const build = (first) => lappedShell({ segments: [first, head], cut: cut() });
  let said = '';
  assert.throws(
    () => build(body),
    ({ message }) => Boolean((said = message))
  );
  const by = Number(said.match(/apart, by ([\d.]+) m/)?.[1]);
  assert.ok(by > 0, said);
  assert.doesNotThrow(() => build([body[0] - by - 0.01, ...body.slice(1)]), 'moved apart');
  assert.doesNotThrow(() => build([body[0], body[1] - by - 0.01, 6, 14]), 'shortened');
  assert.doesNotMatch(said, /lengthen/i, 'a longer head starts further forward, and is worse');
});

test('a plate that folds back over itself is refused, and either remedy it names mends it', () => {
  // Every edge of it closes, so no other check sees it: a wide plate behind a narrow one, its corners long.
  const drawn = (own) => () => {
    const segments = SPINDLE.map((station, k) =>
      k === 2 ? [...station.slice(0, 4), own] : station
    );
    return lappedShell({ segments, cut: cut() });
  };
  let said = '';
  assert.throws(drawn({ spur: 0.4 }), ({ message }) => Boolean((said = message)));
  const most = Number(said.match(/tergite_2 folds over itself.*drawn ([\d.]+) of its beam/)?.[1]);
  assert.ok(most > 0 && most < 0.4, said);
  assert.doesNotThrow(drawn({ spur: most }), 'corners as long as it says');
  assert.throws(drawn({ spur: most + 0.01 }), /folds/, 'and no longer');
  assert.doesNotThrow(drawn({ spur: 0.4, early: 1 }), 'widening sooner');
});

test('a lifted series lifts its shield with it', () => {
  const segments = [...BODY.slice(0, 4), crescentShield(SHIELD)];
  const [low, high] = [0, 2.6].map((y) => build({ segments, y }).shell);
  for (const x of [-18, 0, 12, 24, 30])
    assert.ok(Math.abs(high.crown(x, 0) - low.crown(x, 0) - 2.6) < 1e-6, `at x = ${x}`);
});

test('port is starboard turned over, corner for corner and facet for facet', () => {
  const { shell, parts } = build({ segments: [...BODY.slice(0, 4), crescentShield(SHIELD)] });
  // A quad cut on the other diagonal has the same corners, and stands higher or lower between them.
  for (let x = -27; x <= 30; x += 0.9)
    for (let z = 0.4; z <= 17; z += 1.1) {
      const [port, starboard] = [shell.crown(x, -z), shell.crown(x, z)];
      assert.ok(
        port === starboard || Math.abs(port - starboard) < 1e-6,
        `(${x}, ${z}): ${port}, ${starboard}`
      );
    }
  const key = (x, y, z) => [x, y, z].map((v) => Math.round(v * 1e3) + 0).join(',');
  for (const { name, positions } of parts) {
    const corners = new Set();
    for (let i = 0; i < positions.length; i += 3) corners.add(key(...positions.slice(i, i + 3)));
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = positions.slice(i, i + 3);
      assert.ok(corners.has(key(x, y, -z)), `${name}: (${x}, ${y}, ${z}) has no other side`);
    }
  }
});

test('what a fitting is seated by is the shell as cut, lips included', () => {
  for (const opts of [{ segments: BODY }, { segments: BODY, y: 2.6 }]) {
    const { shell, parts } = build(opts);
    let read = 0;
    for (let x = -27; x <= 30; x += 1.7)
      for (let z = -17; z <= 17; z += 1.9) {
        const top = topAt(parts, x, z)?.point[1] ?? -Infinity;
        const crown = shell.crown(x, z);
        if (top === -Infinity)
          assert.equal(crown, -Infinity, `a crown over open water at ${x}, ${z}`);
        else assert.ok(Math.abs(crown - top) < 1e-3, `(${x}, ${z}): ${crown} is not ${top}`);
        read++;
      }
    for (let x = -25; x <= 28; x += 1.3)
      for (const y of [-1.5, 0.3, 2]) {
        const drawn = beamAt(parts, x, y, 1)?.point[2] ?? 0;
        assert.ok(Math.abs(shell.flank(x, y) - drawn) < 1e-3, `flank at (${x}, ${y})`);
      }
    assert.ok(read > 500);
    // And what a root is buried in, on the plates' own stations and off them alike.
    for (const shape of shell.shapes)
      for (const { p } of shape.points)
        for (const off of [0, 0.013]) {
          const [x, z] = [p[0] - off, 0.6 * p[2]];
          const top = shell.crown(x, z);
          // At the point of the nose the shell has no thickness to be inside of.
          if (top === -Infinity || x > 29.5) continue;
          assert.ok(!shell.inside(x, top + 0.01, z), `over the crown at (${x}, ${z})`);
          assert.ok(shell.inside(x, top - 0.01, z), `just under the crown at (${x}, ${z})`);
        }
  }
});

test('a light lies on the skin of one plate, or is refused', () => {
  const lamp = new THREE.MeshStandardMaterial({ emissive: 0xc2465e });
  const lay = (x, z, count = 3) => {
    const { shell, root } = build({ segments: BODY });
    root.updateMatrixWorld(true);
    const points = pointRank({ size: count === 1 ? 0.5 : 1.3, count, shell });
    photophores(root, lamp, { spots: [['photophore_s0', x, 12, z]], points, rest: shell.rest });
    return ['', '_mid', '_aft']
      .map((end) => root.getObjectByName(`photophore_s0${end}`)?.position)
      .filter(Boolean);
  };
  const rank = lay(-0.5, 6);
  assert.ok(rank[0].x > rank[1].x && rank[1].x > rank[2].x, 'the name is not foremost');
  // A lone point goes where a rank does, and is small enough to lie wholly on a lip: not there either.
  assert.equal(lay(-0.5, 6, 1).length, 1);
  assert.throws(() => lay(4.45, 0, 1), /the lip of tergite_3/);
  // On the lip of plate 3, half under it, and off the shell altogether.
  assert.throws(() => lay(4.2, 6), /skin of one plate/);
  assert.throws(() => lay(3.2, 6), /skin of one plate/);
  assert.throws(() => lay(-0.5, 30), /skin of one plate/);
});

test('a rank laid by a rule steps off a lip, aft to starboard and forward to port', () => {
  const { shell, root } = build({ segments: BODY });
  root.updateMatrixWorld(true);
  const lamp = new THREE.MeshStandardMaterial({ emissive: 0xc2465e });
  const lip = BODY[3][0] - BODY[3][1] + 0.2;
  rimPhotophores(root, lamp, {
    rim: (x) => shell.half(x, shell.over(x, 0)?.plate ?? null),
    crown: shell.crown,
    ranks: { s: { count: 1, from: lip, pitch: 9 }, p: { count: 1, from: lip, pitch: 9 } },
    at: 0.55,
    rest: shell.rest,
    points: pointRank({ size: 1.1, shell }),
  });
  const at = (side) => root.getObjectByName(`photophore_${side}0_mid`)?.position.x;
  assert.ok(at('s') < lip - 0.3, `starboard stands at ${at('s')}`);
  assert.ok(at('p') > lip + 0.3, `port stands at ${at('p')}`);
});

test('a rule lays a lone point where it fits, though a rank of three would not', () => {
  const { shell, root } = build({ segments: BODY });
  root.updateMatrixWorld(true);
  const lamp = new THREE.MeshStandardMaterial({ emissive: 0xc2465e });
  // 0.35 m aft of where plate 2's skin begins: room for a point, and none for the one ahead of it.
  const x = shell.deck(2, 0)[1] - 0.35;
  rimPhotophores(root, lamp, {
    rim: () => 0.4,
    crown: shell.crown,
    ranks: { s: { count: 1, from: x, pitch: 9 } },
    at: 0.84,
    rest: shell.rest,
    points: pointRank({ size: 0.5, count: 1, shell }),
  });
  const laid = root.getObjectByName('photophore_s0').position.x;
  // A mark stands off a sloped plate along its normal, a centimetre here; a berth steps by ten.
  assert.ok(Math.abs(laid - x) < 0.05, `moved ${(laid - x).toFixed(2)} m`);
});

test('the proportions the doc prints are the ones a plate takes unless its hull gives its own', () => {
  const doc = readFileSync(new URL('../../../docs/asset-prompts-3d.md', import.meta.url), 'utf8');
  const from = doc.indexOf("### The Directorate's lapped shells");
  assert.ok(from >= 0, 'no section for the lapped shells');
  const section = doc.slice(from, doc.indexOf('\n### ', from + 1));
  const rows = [...section.matchAll(/^\| [^|]+ \| `(\w+)` \| ([\d.]+) \|$/gm)];
  assert.deepEqual(Object.fromEntries(rows.map(([, name, value]) => [name, Number(value)])), {
    ...LAPPED,
  });
});

/** The shipped hulls that wear the plate, one more with each of #2269 to #2271. */
const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
const WORN = readdirSync(MODELS)
  .filter((file) => file.endsWith('-directorate.glb'))
  .map((file) => [file, readGlb(fileURLToPath(new URL(file, MODELS))).parts])
  .filter(([, parts]) => parts.some(({ name }) => /^tergite_lip_\d+$/.test(name)));

test('on every shipped hull that wears the plate, none is hollow and no lip is buried', () => {
  assert.ok(WORN.length > 0, 'no hull wears the lapped plate');
  for (const [file, parts] of WORN) {
    const lips = parts.filter(({ name }) => /^tergite_lip_\d+$/.test(name));
    // By the dark parts, which every plate has: the Succentor's deck plates have no lip.
    const plates = parts.filter(({ name }) => /^tergite_shade_\d+$/.test(name));
    assert.ok(plates.length >= lips.length, `${file}: a lip on no plate`);
    for (const { name } of plates) {
      const part = solid(parts, name.replace('tergite_shade_', ''));
      assert.ok(isClosed(part), `${file}: ${part.name} is open`);
      assert.equal(windingFault(part), null, `${file}: ${part.name}`);
    }
    // Step 1 left lips inside the next plate, where the pale edge drew in scraps or not at all.
    const { owner } = topDown(parts, 10);
    const shown = new Map();
    for (const i of owner)
      if (i >= 0) shown.set(parts[i].name, (shown.get(parts[i].name) ?? 0) + 1);
    for (const lip of lips) {
      const alone = topDown([lip], 10).owner.filter((i) => i >= 0).length;
      const share = (shown.get(lip.name) ?? 0) / alone;
      assert.ok(share > 0.6, `${file}: ${lip.name} shows ${(100 * share).toFixed(0)} % of itself`);
    }
  }
});
