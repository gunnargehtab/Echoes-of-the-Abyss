/**
 * The Thurible, the Order's — 105 m. HEADER PENDING (#2031).
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 105;
const BOW = L / 2;
const STERN = -L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
const seam = hadron.ink.crystalSeam();
const dark = hadron.ink.darkSteel();

const root = new THREE.Group();
root.name = 'hadron_thurible';

// The shield: one blade laid flat and drawn through five knuckles, stern
// first. The step that rakes in to the tail, the after run out to the
// shoulder, the fore run in to the nose, the nose, and the rostrum drawn to
// its point, which is the bow.
const shield = hadron.knuckleBlade(root, alloy, {
  names: ['shield_step', 'shield_aft', 'shield_fore', 'shield_nose', 'rostrum'],
  stations: [
    [-11, 4],
    [-9, 15],
    [12, 21],
    [40, 8],
    [46, 2],
    [BOW, 0],
  ],
  height: 6,
});

// The tail: one blade rooted in the shield and drawn down astern, and the
// crystal telson on its end, whose point is the stern. `tailBlade` throws
// if the root stands out of the shield.
const TELSON = { length: 7, inset: 0.4, sink: 0.5 };
const tail = hadron.tailBlade(
  root,
  { alloy, crystal },
  {
    stations: [
      [STERN + TELSON.length - TELSON.sink, 2.5],
      [-7, 4.75],
    ],
    height: 2.4,
    host: shield,
    telson: TELSON,
  }
);

// The accents on the back: the spine's ridge in three runs, two on the
// shield either side of its shoulder and one down the tail, and the fin
// standing in the tail's.
const RIDGE = { size: [0.5, 0.8], proud: 0.3 };
hadron.ridgeRun(root, 'spine_ridge_tail', shadow, tail, {
  from: -44,
  to: -13,
  size: [0.5, 0.7],
  proud: 0.25,
});
hadron.ridgeRun(root, 'spine_ridge_aft', shadow, shield, { from: -8.5, to: 12, ...RIDGE });
hadron.ridgeRun(root, 'spine_ridge_fore', shadow, shield, { from: 12, to: 30.4, ...RIDGE });
hadron.finAndKeel(root, alloy, {
  fin: { x: -27, y: tail.crown(-27) + 1.7, length: 8, height: 4.0 },
  t: 0.6,
});

// The spine-gun on the centreline ahead of the rack, laid forward: the
// mount on the ridge at the breech, the barrel level over the nose's fall,
// a rail either side of it. Shadow indigo on the alloy shield.
hadron.spineGun(root, shadow, {
  x: 31,
  y: shield.crown(31),
  host: shield,
  mount: { size: [2.4, 1.8, 2.4], sink: 0.8 },
});

// The charge rack: eight cells in two mirrored ranks of four, each seated
// on the flank's facet where it is. `chargeWells` throws on a collar whose
// foot shows or a floor the facet comes through.
hadron.chargeWells(
  root,
  { collar: crystal, floor: dark, lid: shadow },
  {
    crown: shield.skin,
    belly: shield.belly,
    proud: 2.4,
    wall: 0.8,
    pairs: [25, 15, 5, -5].map((x) => ({ x, z: 7.5 })),
  }
);

// The ribbed pressure keel: a four-facet alloy spar sheared under the belly
// of the shield and the tail, with five alloy hoops.
const KEEL = [1.1, 0.45];
const belly = (x) => Math.min(shield.belly(x, 0) || 0, tail.belly(x, 0) || 0);
const keelAxis = (x, under = 0.9) => belly(x) - under;
const KEEL_STATIONS = [-36, -12, -11, -10.5, -10, -9.5, -9, 12, 30];
const KEEL_PROFILE = [
  [-39, 0.3, keelAxis(-39, 0.2)],
  ...KEEL_STATIONS.map((x) => [x, 1.6, keelAxis(x)]),
  [33, 0.3, keelAxis(33, 0.2)],
];
hadron.spar(root, 'keel', alloy, { profile: KEEL_PROFILE, flat: KEEL });
hadron.pressureRibs(root, alloy, {
  stations: [24, 12, 0, -20, -30].map((x) => [x, 1.6, keelAxis(x)]),
  tube: 0.35,
  lift: 0.1,
  flat: KEEL,
  facets: 4,
});

// "Rows of photophores on the plates' flanks near their rims": six mirrored
// pairs of crystal_seam marks, four on the shield's flanks and two on the
// tail's, each dropped onto the facet under it.
const MARK = [1.2, 0.3, 1.2];
hadron.rimMarkPairs(root, seam, {
  name: 'rim_mark',
  on: ['shield_aft', 'shield_fore'],
  spots: [30, 20, 8, -4].map((x) => [x, 0.8 * shield.halfBeam(x)]),
  size: MARK,
});
hadron.rimMarkPairs(root, seam, {
  name: 'tail_mark',
  on: 'tail_blade',
  spots: [-20, -34].map((x) => [x, 0.5 * tail.halfBeam(x)]),
  size: MARK,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'thurible-hadron.glb');
