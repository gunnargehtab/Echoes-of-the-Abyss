/**
 * draft
 */
import { THREE, metreTrue, exportGlb } from '../kit.mjs';
import * as hadron from '../factions/hadron.mjs';

const L = 100;
const BOW = L / 2;

const shadow = hadron.ink.shadowIndigo();
const alloy = hadron.ink.paleAlloy();
const crystal = hadron.ink.resonanceCrystal();
const seam = hadron.ink.crystalSeam();
const unlit = hadron.ink.crystalSeamUnlit();

const root = new THREE.Group();
root.name = 'hadron_lure';

// The blade: slim the whole length, widest 6 m ahead of amidships, a true
// point on the bow, which is the rostrum. Its after end is inside the hub.
const blade = hadron.kiteBlade(root, alloy, {
  bow: BOW,
  shoulder: { x: 6, half: 6.5, height: 2.5 },
  stern: { x: -30, half: 3 },
});

// The hub the fan is rooted in, and on its table the bladder's dome in a
// well: a cut stone six round, a point fore and aft as the hub has, dark.
const HUB = { x: -30, half: [6.6, 5.716], height: 2.1, chamfer: 0.8 };
const hub = hadron.domeHousing(
  root,
  { alloy, shadow },
  { name: 'bladder', ...HUB, well: { inset: 2.858, coaming: [0.5, 0.5], floor: 0.12 } }
);
hadron.listeningDome(
  root,
  { crystal, seam },
  { name: 'bladder_dome', x: HUB.x, y: hub.top - 0.6, r: 3.0, press: 0.5, boss: null }
);

// The sounding fan, spread: the telson on the keel line to the stern at −50,
// the inner pair yawed 24° out and the outer 60°, each an alloy kite with a
// squared end and an unlit crystal rib. The plan the fan had before #2031,
// to the number; `hub` throws if a root stands out of it.
hadron.soundingBlades(
  root,
  { alloy, rib: unlit },
  {
    at: [-32, 0],
    t: 0.9,
    telson: { length: 18, root: 2.0, tip: 3.4, end: 1.6, y: 1.25 },
    pairs: [
      { length: 17, root: 2.2, tip: 4.2, end: 2.0, spread: 0.4189, dz: 2.2, y: 0 },
      { length: 20, root: 2.4, tip: 4.8, end: 2.4, spread: 1.0472, dz: 3.6, dx: 1, y: -1.25 },
    ],
    hub,
  }
);

// The file: a toothed alloy rail astride the after blade's ridge, its after
// end inside the hub, and on it one crystal crest of twelve teeth.
hadron.fileRail(
  root,
  { alloy, crystal },
  {
    crown: blade.crown,
    from: -1.5,
    to: -24.5,
    teeth: 12,
    tooth: { t: 0.6, height: 1.2, sink: 0.2, rake: 0.3, from: -3, to: -21 },
  }
);

// The plectrum: a swept blade a side, raised, a crystal pick on each tip.
hadron.plectrumBlades(
  root,
  { alloy, crystal },
  {
    outline: [
      [-3.23, 2.5],
      [11.92, 2.5],
      [0, 18],
      [-8, 18],
    ],
    chamfer: [0, 2.5, 1.2, 1.5],
    half: 0.55,
    raise: 0.3,
    pick: { width: 1.6, half: 0.8, chamfer: 0.7 },
    host: blade,
  }
);

// The accents on the fore body: the spine's ridge and the fin standing in it.
hadron.ridgeRun(root, 'spine_ridge', shadow, blade, {
  from: 9,
  to: 40,
  size: [0.5, 0.7],
  proud: 0.3,
});
hadron.finAndKeel(root, alloy, {
  fin: { x: 20, y: 2.9, length: 8, height: 3.2 },
  t: 0.6,
});

// The ribbed pressure keel under the fore body: a four-facet alloy spar
// sheared under the blade's lower ridge, with five alloy hoops.
const KEEL = [1.1, 0.45];
const keelAxis = (x, under = 0.9) => -blade.crown(x) - under;
const KEEL_PROFILE = [
  [-4, 0.3, keelAxis(-4, 0.3)],
  [-1, 1.6, keelAxis(-1)],
  [6, 1.6, keelAxis(6)],
  [11, 1.6, keelAxis(11)],
  [18, 1.6, keelAxis(18)],
  [25, 1.6, keelAxis(25)],
  [33, 1.6, keelAxis(33)],
  [36, 0.3, keelAxis(36, 0.3)],
];
hadron.spar(root, 'keel', alloy, { profile: KEEL_PROFILE, flat: KEEL });
hadron.pressureRibs(root, alloy, {
  stations: [32, 25, 18, 11, 4].map((x) => [x, 1.6, keelAxis(x)]),
  tube: 0.35,
  lift: 0.1,
  flat: KEEL,
  facets: 4,
});

// "Nearly black at rest, photophores": three mirrored pairs of crystal_seam
// marks, each dropped onto the facet under it.
const MARK = [1.3, 0.3, 1.3];
hadron.rimMarkPairs(root, seam, {
  name: 'photophore_fore',
  on: 'blade_fore',
  spots: [[26, 1.7]],
  size: MARK,
});
hadron.rimMarkPairs(root, seam, {
  name: 'photophore_blade',
  on: ['plectrum_blade_s', 'plectrum_blade_p'],
  spots: [[-2.6, 14.5]],
  size: MARK,
});
hadron.rimMarkPairs(root, seam, {
  name: 'photophore_aft',
  on: 'blade_aft',
  spots: [[-12, 2.6]],
  size: MARK,
});

metreTrue(root, L, { drawn: L });
await exportGlb(root, 'lure-hadron.glb');
