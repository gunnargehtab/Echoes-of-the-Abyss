/**
 * Path-integrated propagation (issue #37): the water *between* emitter and
 * listener prices the sound, not the emitter's cell alone.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  Biome,
  DEPTH,
  Faction,
  MAX_MODIFIED_PROPAGATION_FACTOR,
  MAX_PROPAGATION_FACTOR,
  PROPAGATION_FACTOR,
  ResolutionTier,
  STANDING_WAVE,
  UnitKind,
  maxAudibleRangeM,
} from '@echoes/shared';
import { MAPS, MISSION_MAPS, terrainFor } from '../src/sim/maps/index.ts';
import { SOLID, Terrain, shapeContains, type Shape } from '../src/sim/terrain.ts';
import { EchoLayer } from '../src/sim/systems/echoLayer.ts';
import { Acoustic, Position } from '../src/sim/components.ts';
import { createSimWorld, spawnUnit } from '../src/sim/world.ts';

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

describe('Terrain.pathPropagation', () => {
  it('reduces to the point sample in uniform water', () => {
    const t = new Terrain(4000, 4000, 250);
    assert.ok(close(t.pathPropagation(100, 100, 3900, 3900), PROPAGATION_FACTOR[Biome.OpenWater]));
    assert.ok(close(t.pathPropagation(100, 100, 100, 100), t.propagationAt(100, 100)));
  });

  it('weights each biome by the length of path crossing it', () => {
    const t = new Terrain(4000, 1000, 250);
    // Kelp painted to x=2000, on a cell boundary, so the covered span is
    // exactly [0, 2000): a cell is claimed when its centre is inside the
    // rectangle (#157), and a rectangle on the grid paints what it asks for.
    t.fillRect(0, 0, 2000, 1000, Biome.KelpForest);
    const kelpM = 2000;
    const expected =
      (PROPAGATION_FACTOR[Biome.KelpForest] * kelpM +
        PROPAGATION_FACTOR[Biome.OpenWater] * (4000 - kelpM)) /
      4000;
    const mean = t.pathPropagation(0, 500, 4000, 500);
    assert.ok(Math.abs(mean - expected) < 0.02, `expected ~${expected}, got ${mean}`);
  });

  it('a trench carries sound down its axis far more than across it', () => {
    const t = new Terrain(8000, 8000, 250);
    // North-south trench, like the demo map's acoustic highway. 3,800 m is
    // mid-cell, so the 500 m of trench lands on the two cells whose centres it
    // covers: [3750, 4250).
    t.fillRect(3800, 0, 500, 8000, Biome.AbyssalTrench);
    const along = t.pathPropagation(4050, 500, 4050, 7500); // down the axis
    const across = t.pathPropagation(2500, 4000, 5600, 4000); // straight over it
    assert.ok(
      close(along, PROPAGATION_FACTOR[Biome.AbyssalTrench], 1e-6),
      'axis path is all trench'
    );
    assert.ok(
      across < 1.2,
      `a crossing picks up only the trench's width (got ${across.toFixed(3)})`
    );
    assert.ok(along > across + 0.4, 'the axis must out-carry the crossing decisively');
  });
});

describe('Terrain.peakPf — the live ceiling (#372)', () => {
  // The Standing Wave corridor is specified at PF 2.0, above every biome. The
  // biome ceiling `MAX_PROPAGATION_FACTOR` stays derived at 1.6; what carries
  // the corridor is a ceiling the grid reports about itself, so every bound
  // sized from "the loudest water on the map" widens only while a corridor
  // stands and a match without one pays nothing.
  it('is the loudest painted biome until something modifies the grid', () => {
    const t = new Terrain(2000, 2000, 250);
    assert.equal(t.peakPf, PROPAGATION_FACTOR[Biome.OpenWater]);
    t.fillRect(0, 0, 1000, 2000, Biome.KelpForest);
    assert.equal(
      t.peakPf,
      PROPAGATION_FACTOR[Biome.OpenWater],
      'kelp is quieter than the open water beside it'
    );
    t.fillRect(1000, 0, 1000, 2000, Biome.AbyssalTrench);
    // Compared with a tolerance here and below: the grid is a Float32Array and
    // the peak bounds what is stored, so it carries float32's rounding.
    assert.ok(
      close(t.peakPf, MAX_PROPAGATION_FACTOR, 1e-6),
      'a trench is the loudest biome there is'
    );
  });

  it('carries a corridor at PF 2.0 rather than truncating it, and only while it stands', () => {
    const t = new Terrain(2000, 2000, 250);
    t.fillRect(0, 0, 2000, 2000, Biome.AbyssalTrench);
    const lift = STANDING_WAVE.CORRIDOR_PF / PROPAGATION_FACTOR[Biome.AbyssalTrench];
    t.applyPropagationModifiers([{ x: 1000, y: 1000, radiusM: 400, scale: lift }]);
    assert.ok(
      close(t.propagationAt(1000, 1000), STANDING_WAVE.CORRIDOR_PF, 1e-6),
      `the corridor cell holds the doc figure, not the biome ceiling (${t.propagationAt(1000, 1000)})`
    );
    assert.ok(
      close(t.peakPf, STANDING_WAVE.CORRIDOR_PF, 1e-6),
      'and the live ceiling rises to meet it'
    );
    assert.ok(
      t.propagationAt(100, 100) <= MAX_PROPAGATION_FACTOR + 1e-6,
      'the water outside is untouched'
    );

    t.applyPropagationModifiers([]);
    assert.ok(
      close(t.peakPf, MAX_PROPAGATION_FACTOR, 1e-6),
      'and falls back the moment the corridor comes down'
    );
  });

  it('never exceeds the loudest anything is specified to make a cell', () => {
    const t = new Terrain(2000, 2000, 250);
    t.fillRect(0, 0, 2000, 2000, Biome.AbyssalTrench);
    t.applyPropagationModifiers([{ x: 1000, y: 1000, radiusM: 900, scale: 10 }]);
    assert.ok(t.propagationAt(1000, 1000) <= MAX_MODIFIED_PROPAGATION_FACTOR + 1e-6);
    assert.ok(t.peakPf <= MAX_MODIFIED_PROPAGATION_FACTOR + 1e-6);
  });

  it('is rescanned when a mission repaints the ground that was the peak', () => {
    const t = new Terrain(2000, 2000, 250);
    t.fillRect(0, 0, 2000, 2000, Biome.AbyssalTrench);
    t.fillGround(0, 0, 2000, 2000, { biome: Biome.KelpForest });
    assert.ok(
      close(t.peakPf, PROPAGATION_FACTOR[Biome.KelpForest], 1e-6),
      'a trench repainted as kelp is no longer the loudest cell'
    );
  });

  it("keeps the walk's early-out honest through a corridor cell", () => {
    // `pathPropagation` gives up once even all-ceiling water for the rest of
    // the walk could not reach the caller's bar. With the ceiling static at
    // 1.6, a corridor cell at 2.0 sits above what the early-out assumes, and
    // a walk through one would abandon a pair the exact test accepts. Open
    // water with a 2,000 m corridor across the middle: 16 samples, eight at
    // 2.0 and eight at 1.0, a true mean of 1.5 — and a bar of 1.49 that a 1.6
    // headroom abandons after the fourth sample (4 + 1.6 × 12 = 23.2 < 23.84).
    const t = new Terrain(4000, 1000, 250);
    t.applyPropagationModifiers([
      { x: 2000, y: 500, radiusM: 1000, scale: STANDING_WAVE.CORRIDOR_PF },
    ]);
    const exact = t.pathPropagation(100, 500, 3900, 500);
    assert.ok(
      exact > MAX_PROPAGATION_FACTOR * 0.9 && exact < STANDING_WAVE.CORRIDOR_PF,
      `mean ${exact}`
    );
    const bar = exact - 0.01;
    assert.ok(
      t.pathPropagation(100, 500, 3900, 500, bar) >= bar,
      'a bar only the corridor can reach is reached, not abandoned'
    );
  });
});

describe('painting a rectangle onto the grid', () => {
  /**
   * The rule, written down (#157): a cell belongs to the rectangle that
   * contains its **centre**.
   *
   * It replaced one that claimed every cell a rectangle so much as grazed,
   * which was not a rounding detail — biome is PropagationFactor, so an
   * over-painted cell is a cell carrying sound at a rate no map file
   * describes, and `pathPropagation` prices every one of them.
   */
  const CELL_M = 250;

  /** Metres of a biome along a row, counted a cell at a time. */
  const spanOf = (t: Terrain, biome: Biome, y: number, from = 0, to = 4000): number => {
    let metres = 0;
    for (let x = from + CELL_M / 2; x < to; x += CELL_M) {
      if (t.biomeAt(x, y) === biome) metres += CELL_M;
    }
    return metres;
  };

  it('paints exactly the metres a rectangle on the grid asks for', () => {
    const t = new Terrain(4000, 4000, CELL_M);
    t.fillRect(1000, 0, 1500, 4000, Biome.KelpForest);
    assert.equal(spanOf(t, Biome.KelpForest, 2000), 1500);
    assert.equal(t.biomeAt(999, 2000), Biome.OpenWater, 'the cell west of it is not kelp');
    assert.equal(t.biomeAt(2500, 2000), Biome.OpenWater, 'nor the cell east of it');
  });

  it('refuses a cell the rectangle only grazes', () => {
    // The issue's own example: a band 1,600 m tall on a 250 m grid. Six whole
    // cells have their centres inside it and the two it merely reaches into do
    // not, so it paints 1,500 m — not the 2,000 m the touch rule painted.
    const t = new Terrain(4000, 4000, CELL_M);
    t.fillRect(0, 1200, 4000, 1600, Biome.ThermalVein);
    let metres = 0;
    for (let y = CELL_M / 2; y < 4000; y += CELL_M) {
      if (t.biomeAt(2000, y) === Biome.ThermalVein) metres += CELL_M;
    }
    assert.equal(metres, 1500);
    assert.equal(t.biomeAt(2000, 1210), Biome.OpenWater, 'the grazed cell above went to it');
    assert.equal(t.biomeAt(2000, 2790), Biome.OpenWater, 'the grazed cell below went to it');
  });

  it('lets neighbouring regions tile, whichever order they are painted in', () => {
    // The property that makes the rule worth having. Two bands meeting at
    // 2,000 m divide the grid between them exactly once, so the boundary is a
    // fact about the geometry rather than about which line of the map literal
    // came last.
    const westFirst = new Terrain(4000, 4000, CELL_M);
    westFirst.fillRect(0, 0, 2000, 4000, Biome.KelpForest);
    westFirst.fillRect(2000, 0, 2000, 4000, Biome.CoralRuins);

    const eastFirst = new Terrain(4000, 4000, CELL_M);
    eastFirst.fillRect(2000, 0, 2000, 4000, Biome.CoralRuins);
    eastFirst.fillRect(0, 0, 2000, 4000, Biome.KelpForest);

    for (const t of [westFirst, eastFirst]) {
      assert.equal(spanOf(t, Biome.KelpForest, 2000), 2000);
      assert.equal(spanOf(t, Biome.CoralRuins, 2000), 2000);
      assert.equal(t.biomeAt(1875, 2000), Biome.KelpForest, 'the last cell west of the seam');
      assert.equal(t.biomeAt(2125, 2000), Biome.CoralRuins, 'the first cell east of it');
    }
  });

  it('paints nothing for a sliver that falls between two centres', () => {
    // The hazard the rule introduces, and the reason `maps.test.ts` refuses a
    // region that claims no cells: a rectangle narrower than a cell can miss
    // every centre and paint nothing at all, silently.
    const t = new Terrain(4000, 4000, CELL_M);
    t.fillRect(1900, 1900, 200, 200, Biome.AbyssalTrench);
    assert.equal(t.biomeAt(2000, 2000), Biome.OpenWater);
    // Slide the same sliver onto a centre and it claims that one cell.
    t.fillRect(2100, 2100, 200, 200, Biome.AbyssalTrench);
    assert.equal(t.biomeAt(2125, 2125), Biome.AbyssalTrench);
  });

  it('claims the same cells for ground as it does for biome', () => {
    // A floor that reached a row the biome did not would be a shelf with no
    // biome to explain it — and the map literal paints both from one rect.
    const t = new Terrain(4000, 4000, CELL_M, { floorM: 2000 });
    t.fillRect(1000, 1000, 1500, 1500, Biome.CoralRuins);
    t.fillGround(1000, 1000, 1500, 1500, { floorM: 380 });
    for (let y = CELL_M / 2; y < 4000; y += CELL_M) {
      for (let x = CELL_M / 2; x < 4000; x += CELL_M) {
        const coral = t.biomeAt(x, y) === Biome.CoralRuins;
        assert.equal(t.floorAt(x, y) === 380, coral, `ground and biome disagree at ${x},${y}`);
      }
    }
  });
});

describe('painting an ellipse or a polygon onto the grid (#1106)', () => {
  // The same centre rule as a rectangle, asked of a shape that is not a box:
  // the sim keeps its 250 m grid, so an edge still steps at the cell, but a
  // plateau stops being a rectangle. What is new is the outline. A centre
  // exactly on one is inside, so a mirrored map paints mirrored cells.
  const CELL_M = 250;

  /** Every cell centre on a grid that holds `biome`, as "x,y" in metres. */
  const painted = (t: Terrain, biome: Biome): Set<string> => {
    const cells = new Set<string>();
    for (let y = CELL_M / 2; y < t.heightM; y += CELL_M) {
      for (let x = CELL_M / 2; x < t.widthM; x += CELL_M) {
        if (t.biomeAt(x, y) === biome) cells.add(`${x},${y}`);
      }
    }
    return cells;
  };

  it('rounds a box off: an ellipse keeps the cells whose centres it holds', () => {
    // Four cells by four, framed by the same numbers a rectangle would state.
    // The rectangle paints all sixteen; the circle inscribed in it loses the
    // four corners, whose centres sit 530 m from its centre on a 500 m radius.
    const t = new Terrain(1000, 1000, CELL_M);
    t.fillShape({ shape: 'ellipse', x: 0, y: 0, widthM: 1000, heightM: 1000 }, Biome.KelpForest);
    const kelp = painted(t, Biome.KelpForest);
    assert.equal(kelp.size, 12);
    for (const corner of ['125,125', '875,125', '125,875', '875,875']) {
      assert.ok(!kelp.has(corner), `the corner cell at ${corner} is outside the circle`);
    }
  });

  it('puts a centre that lies exactly on an ellipse inside it', () => {
    // A circle of 1,250 m about the cell centre 1375,1375. The cell centre
    // 750 m east and 1,000 m south of it is exactly 1,250 m away, on the
    // outline, and so is its mirror image across the circle's centre.
    const t = new Terrain(3000, 3000, CELL_M);
    t.fillShape(
      { shape: 'ellipse', x: 125, y: 125, widthM: 2500, heightM: 2500 },
      Biome.KelpForest
    );
    assert.equal(t.biomeAt(2125, 2375), Biome.KelpForest, 'on the outline, south-east');
    assert.equal(t.biomeAt(625, 375), Biome.KelpForest, 'on the outline, north-west');
    assert.equal(t.biomeAt(2375, 2375), Biome.OpenWater, 'one cell further out is not');
  });

  it('paints a 45° edge the same way from both sides of a mirror', () => {
    // A right triangle and its mirror image across x = 1,000. The hypotenuse
    // runs through four cell centres. Handing those to the shape on the east,
    // as a rectangle's half-open edge would, gives the west triangle none of
    // them and the east one all four: a symmetric map, asymmetric by four
    // cells. A closed outline gives both triangles theirs.
    const t = new Terrain(2000, 1000, CELL_M);
    const west: Shape = {
      shape: 'polygon',
      points: [
        [0, 0],
        [1000, 0],
        [0, 1000],
      ],
    };
    const east: Shape = {
      shape: 'polygon',
      points: [
        [2000, 0],
        [1000, 0],
        [2000, 1000],
      ],
    };
    t.fillShape(west, Biome.KelpForest);
    t.fillShape(east, Biome.CoralRuins);
    const kelp = painted(t, Biome.KelpForest);
    const coral = painted(t, Biome.CoralRuins);
    // Ten cells under x + y <= 1,000, four of them on the line itself.
    assert.equal(kelp.size, 10);
    assert.ok(
      kelp.has('875,125') && kelp.has('125,875'),
      'the hypotenuse belongs to the west shape'
    );
    for (const cell of kelp) {
      const [x, y] = cell.split(',').map(Number);
      assert.ok(coral.has(`${2000 - x!},${y}`), `${cell} has no mirror image in the east`);
    }
    assert.equal(coral.size, kelp.size);
  });

  it('paints a rectangle written as four points exactly as the rectangle', () => {
    // A rectangle is a polygon whose edges never meet a centre, so the closed
    // outline and the half-open rectangle agree on every cell of the grid.
    const asRect = new Terrain(3000, 3000, CELL_M);
    asRect.fillRect(500, 750, 1500, 1000, Biome.ThermalVein);
    const asPolygon = new Terrain(3000, 3000, CELL_M);
    asPolygon.fillShape(
      {
        shape: 'polygon',
        points: [
          [500, 750],
          [2000, 750],
          [2000, 1750],
          [500, 1750],
        ],
      },
      Biome.ThermalVein
    );
    assert.deepEqual(painted(asPolygon, Biome.ThermalVein), painted(asRect, Biome.ThermalVein));
    assert.equal(painted(asRect, Biome.ThermalVein).size, 24);
  });

  it('paints a concave outline by what it holds, not by its hull', () => {
    // A U, opening north: the notch between its arms is outside the shape
    // although it is inside every box drawn around it.
    const t = new Terrain(1500, 1500, CELL_M);
    t.fillShape(
      {
        shape: 'polygon',
        points: [
          [0, 0],
          [500, 0],
          [500, 1000],
          [1000, 1000],
          [1000, 0],
          [1500, 0],
          [1500, 1500],
          [0, 1500],
        ],
      },
      Biome.CoralRuins
    );
    assert.equal(t.biomeAt(750, 500), Biome.OpenWater, 'the notch');
    assert.equal(t.biomeAt(250, 500), Biome.CoralRuins, 'the west arm');
    assert.equal(t.biomeAt(1250, 500), Biome.CoralRuins, 'the east arm');
    assert.equal(t.biomeAt(750, 1250), Biome.CoralRuins, 'the floor of the U');
    // 36 cells, less the notch's two by four.
    assert.equal(painted(t, Biome.CoralRuins).size, 28);
  });

  it('agrees with shapeContains at every centre, off the map edge too', () => {
    // The grid searches only the cells near a shape's bounds; this is the
    // check that the search never drops a cell the shape holds, here for an
    // outline that runs off two edges of the map.
    const shapes: Shape[] = [
      {
        shape: 'polygon',
        points: [
          [-500, 250],
          [1750, -250],
          [2250, 1500],
          [750, 2250],
        ],
      },
      { shape: 'ellipse', x: -750, y: 500, widthM: 2250, heightM: 1750 },
    ];
    for (const shape of shapes) {
      const t = new Terrain(2000, 2000, CELL_M);
      t.fillShape(shape, Biome.ResonanceField);
      for (let y = CELL_M / 2; y < 2000; y += CELL_M) {
        for (let x = CELL_M / 2; x < 2000; x += CELL_M) {
          assert.equal(
            t.biomeAt(x, y) === Biome.ResonanceField,
            shapeContains(shape, x, y),
            `${shape.shape} at ${x},${y}`
          );
        }
      }
    }
  });

  it('claims the same cells for ground as it does for biome', () => {
    const t = new Terrain(3000, 3000, CELL_M, { floorM: 2000 });
    const plateau: Shape = { shape: 'ellipse', x: 500, y: 250, widthM: 2000, heightM: 2500 };
    t.fillShape(plateau, Biome.KelpForest);
    t.fillGroundShape(plateau, { floorM: 700 });
    for (let y = CELL_M / 2; y < 3000; y += CELL_M) {
      for (let x = CELL_M / 2; x < 3000; x += CELL_M) {
        const kelp = t.biomeAt(x, y) === Biome.KelpForest;
        assert.equal(t.floorAt(x, y) === 700, kelp, `ground and biome disagree at ${x},${y}`);
      }
    }
  });
});

describe('Terrain bounds', () => {
  /**
   * Direct cover for `clampXM`/`clampYM`, the single authority every system
   * that displaces a hull now writes through — separation, eruption knockback
   * and `Match.orderMove`.
   *
   * These are API tests, not regression tests: the methods are new, so there is
   * no older behaviour for them to fail against. They exist because the clamps
   * are otherwise only ever observed as a side effect three systems downstream,
   * where a wrong answer arrives as a strange unit position rather than as a
   * failing bound.
   *
   * Deliberately not square. With widthM === heightM a `clampYM` that consulted
   * widthM would be indistinguishable from a correct one.
   */
  const t = new Terrain(4000, 3000, 250);

  it('leaves a position already inside the map alone', () => {
    assert.equal(t.clampXM(1234.5), 1234.5);
    assert.equal(t.clampYM(1234.5), 1234.5);
  });

  it('counts both edges as part of the map', () => {
    // Inclusive, because being pinned against the wall has to be a legal place
    // to be — that is the whole outcome the knockback clamp is aiming for — and
    // because the biome grid already floors widthM into its last cell rather
    // than off the end.
    assert.equal(t.clampXM(0), 0);
    assert.equal(t.clampYM(0), 0);
    assert.equal(t.clampXM(t.widthM), t.widthM);
    assert.equal(t.clampYM(t.heightM), t.heightM);
  });

  it('pulls anything past an edge back onto it', () => {
    assert.equal(t.clampXM(-0.5), 0);
    assert.equal(t.clampYM(-0.5), 0);
    assert.equal(t.clampXM(t.widthM + 0.5), t.widthM);
    assert.equal(t.clampYM(t.heightM + 0.5), t.heightM);
    // However hard it was thrown. Knockback scales with plume falloff, so the
    // overshoot is not bounded by anything the clamp gets to assume.
    assert.equal(t.clampXM(-1e6), 0);
    assert.equal(t.clampYM(1e6), t.heightM);
  });

  it('clamps each axis against its own dimension', () => {
    assert.equal(t.clampXM(3500), 3500, 'inside the width');
    assert.equal(t.clampYM(3500), t.heightM, 'and past the height');
  });
});

describe('Terrain water column', () => {
  // The design these pin is docs/systems-depth.md §1: a hull at depth D fits
  // where ceiling <= D <= floor. Nothing enforces it in the simulation yet —
  // this slice is the data and the accessors — so these are API tests, not
  // regressions.

  it('is a flat map at the ruleset floor until something says otherwise', () => {
    const t = new Terrain(4000, 4000, 250);
    // The behaviour every existing map had before floors were authorable, and
    // the reason adding the arrays changes no test that came before them.
    assert.equal(t.floorAt(2000, 2000), DEPTH.MAX_M);
    assert.equal(t.ceilingAt(2000, 2000), 0);
    assert.ok(t.admits(2000, 2000, 0));
    assert.ok(t.admits(2000, 2000, DEPTH.MAX_M));
    assert.ok(!t.admits(2000, 2000, DEPTH.MAX_M + 1));
  });

  it('takes a base seabed from the map', () => {
    const t = new Terrain(4000, 4000, 250, { floorM: 1200 });
    assert.equal(t.floorAt(10, 10), 1200);
    assert.ok(t.admits(10, 10, 1200));
    assert.ok(!t.admits(10, 10, 1201), 'a hull cannot be deeper than the ground');
  });

  it('refuses a hull too deep for a plateau, and admits the same hull shallower', () => {
    const t = new Terrain(4000, 4000, 250, { floorM: 2800 });
    t.fillGround(1000, 1000, 1000, 1000, { floorM: 380 });

    // The plateau is ground to a deep hull and open water to a shallow one,
    // which is the whole reason "blocked" is derived rather than authored.
    assert.ok(!t.admits(1500, 1500, 600));
    assert.ok(t.admits(1500, 1500, 300));
    // Off the plateau the same hull is fine at the same depth.
    assert.ok(t.admits(3000, 3000, 600));
  });

  it('admits nothing where the ceiling is deeper than the floor', () => {
    const t = new Terrain(4000, 4000, 250, { floorM: 2800 });
    // Solid rock, spelled as an empty interval rather than a flag.
    t.fillGround(1000, 1000, 500, 500, { floorM: 300, ceilingM: 900 });
    for (const depth of [0, 300, 600, 900, 2800]) {
      assert.ok(!t.admits(1200, 1200, depth), `solid ground admitted a hull at ${depth}m`);
    }
  });

  it('names the next ground up from a depth, and the shallowest on a line (#2391)', () => {
    const t = new Terrain(2000, 1000, 250, { floorM: 2600 });
    t.fillGround(500, 0, 250, 1000, { floorM: 1800 });
    t.fillGround(1500, 0, 250, 1000, { floorM: 700 });
    assert.equal(t.nextGroundUp(2570), 1800);
    // Level with ground a hull fits over it already: the next is the one above.
    assert.equal(t.nextGroundUp(1800), 700);
    assert.ok(Number.isNaN(t.nextGroundUp(700)), 'there is none above the highest');
    assert.equal(t.shallowestAlong(100, 100, 400, 900, 670), 2600);
    assert.equal(t.shallowestAlong(100, 100, 1200, 900, 670), 1800);
    assert.equal(t.shallowestAlong(100, 100, 1600, 900, 670), 700);
  });

  it('takes a line past a corner by the cell beside it that lets the hull by (#2391)', () => {
    // From one cell's middle to that of the next but diagonal, through the corner at
    // (500, 500). A wall is on one side of the corner, and on the other what `beside` is.
    const past = (beside: { floorM: number }) => {
      const t = new Terrain(1000, 1000, 250, { floorM: 2600 });
      t.fillGround(250, 500, 250, 250, { floorM: 450 });
      t.fillGround(500, 250, 250, 250, beside);
      return {
        t,
        admits: (depthM: number) => t.segmentAdmits(375, 375, 625, 625, depthM),
        shallowestM: (depthM: number) => t.shallowestAlong(375, 375, 625, 625, depthM),
        aheadM: (depthM: number) => t.groundAhead(375, 375, 625, 625, depthM),
      };
    };
    const water = past({ floorM: 2600 });
    assert.ok(water.admits(1770), 'the wall is slid off');
    assert.equal(water.shallowestM(1770), 2600, 'and is no part of the way');
    const sill = past({ floorM: 1400 });
    assert.ok(sill.admits(1370));
    assert.equal(sill.shallowestM(1370), 1400, 'the way is over the sill');
    assert.ok(!sill.admits(1770), 'and to a deeper hull there is none');
    assert.equal(sill.aheadM(1770), 1400, 'the lower of the two is what it climbs for');
    sill.t.fillGround(500, 500, 250, 250, { floorM: 2600, ceilingM: 1900 });
    assert.equal(sill.aheadM(1770), Infinity, 'but not where the cell past them asks for a dive');
  });

  it('names the first ground in a hull’s way that it can climb over (#2394)', () => {
    const t = new Terrain(2000, 500, 250, { floorM: 2600 });
    t.fillGround(1000, 0, 250, 500, { floorM: 1800 });
    t.fillGround(1250, 0, 250, 500, { floorM: 700 });
    const ahead = (depthM: number): number => t.groundAhead(100, 100, 1900, 100, depthM);
    assert.equal(ahead(2570), 1800, 'the first of the two');
    assert.equal(ahead(1770), 700);
    assert.equal(ahead(600), Infinity, 'nothing stops it');
    t.fillGround(500, 0, 250, 500, { floorM: 2600, ceilingM: 1000 });
    assert.equal(ahead(2570), 1800, 'a 1,000 m roof before it is no matter');
    assert.equal(ahead(1770), Infinity, 'that roof stops a climb to 700 m');
    assert.equal(ahead(600), Infinity, 'and is rock to a hull above it');
  });

  it('says where a climb gets a hull on toward its order, and where none does (#2394)', () => {
    // Along the middle of a channel, from 100 m to 1,900 m, past what is in it.
    const climbs = (
      inIt: readonly (readonly [number, { floorM: number; ceilingM?: number }])[],
      depthM: number,
      risesToM: number
    ): boolean => {
      const t = new Terrain(2000, 250, 250, { floorM: 1800 });
      for (const [x, ground] of inIt) t.fillGround(x, 0, 250, 250, ground);
      return t.canRiseOver(100, 125, 1900, 125, depthM, risesToM);
    };
    const wall = [1000, { floorM: 450 }] as const;
    const roof = (x: number, ceilingM: number) => [x, { floorM: 1800, ceilingM }] as const;
    assert.ok(climbs([wall], 1770, 0), 'a wall');
    assert.ok(climbs([roof(500, 400), wall], 1770, 0), 'a wall behind a higher roof');
    assert.ok(!climbs([roof(500, 520), wall], 1770, 0), 'a wall behind a deeper one');
    assert.ok(climbs([roof(500, 520), wall], 1770, 600), 'that wall, by an order to 600 m');
    assert.ok(!climbs([[1000, SOLID]], 1770, 0), 'rock');
    assert.ok(climbs([[1000, SOLID]], 1770, 300), 'rock, by a depth order: no place is better');
    assert.ok(climbs([[1000, SOLID]], 1770, Infinity), 'rock, for a hull that keeps its depth');
    assert.ok(climbs([roof(1000, 800)], 600, 0), 'a roof to dive under');
    const ledge = [750, { floorM: 700 }] as const;
    assert.ok(!climbs([ledge, roof(1000, 800)], 600, 0), 'one deeper than the ground before it');
    const under = [roof(0, 520), roof(1000, 800)];
    assert.ok(!climbs(under, 520, 0), 'the same, for one held at a roof');
    assert.ok(climbs(under, 520, Infinity), 'and for one there that keeps its depth');
  });

  it('makes a roofed passage reachable only from below its roof', () => {
    const t = new Terrain(4000, 4000, 250, { floorM: 2800 });
    t.fillGround(1000, 1000, 1000, 1000, { floorM: 380 });
    // A tunnel bored through the plateau: painted after it, narrower than it.
    // This is the case a single seabed depth cannot express — it would draw
    // this as an open ditch and lose the roof entirely.
    t.fillGround(1400, 1000, 260, 1000, { ceilingM: 420, floorM: 900 });

    assert.ok(!t.admits(1500, 1500, 300), 'the roof is ground to a shallow hull');
    assert.ok(t.admits(1500, 1500, 600), 'and open water to one that dove under it');
    // Its neighbours are still plateau, so the passage really is a passage.
    assert.ok(t.admits(1200, 1500, 300));
    assert.ok(!t.admits(1200, 1500, 600));
  });

  it('paints ground in call order, later over earlier', () => {
    const t = new Terrain(4000, 4000, 250, { floorM: 2800 });
    t.fillGround(0, 0, 4000, 4000, { floorM: 1000 });
    t.fillGround(1000, 1000, 500, 500, { floorM: 2400 });
    assert.equal(t.floorAt(1200, 1200), 2400, 'the later region wins where they overlap');
    assert.equal(t.floorAt(3000, 3000), 1000);
  });

  it('leaves the column alone for a region that only paints biome', () => {
    const t = new Terrain(4000, 4000, 250, { floorM: 2800 });
    t.fillGround(1000, 1000, 500, 500, { floorM: 400 });
    // Biome and ground are independent: kelp is kelp on a plateau or in a
    // trench, so painting one must not silently restate the other.
    t.fillRect(1000, 1000, 500, 500, Biome.KelpForest);
    assert.equal(t.floorAt(1200, 1200), 400);
    assert.equal(t.biomeAt(1200, 1200), Biome.KelpForest);
  });

  it('ships the column to the client alongside the biomes', () => {
    const t = new Terrain(1000, 1000, 250, { floorM: 900 });
    t.fillGround(0, 0, 250, 250, { ceilingM: 100, floorM: 600 });
    const wire = t.serialize();
    // Terrain is public information — it is the map — so the column travels
    // with it rather than being resolved per player.
    assert.equal(wire.floor.length, wire.cols * wire.rows);
    assert.equal(wire.ceiling.length, wire.cols * wire.rows);
    assert.equal(wire.floor[0], 600);
    assert.equal(wire.ceiling[0], 100);
    assert.equal(wire.floor[wire.cols * wire.rows - 1], 900);
    assert.equal(wire.ceiling[wire.cols * wire.rows - 1], 0);
  });
});

describe('a step is tested where it will be stored (#2389)', () => {
  it('takes no mover from water into rock, at any edge of any shipped map', () => {
    // `Position` is an f32. A step that ends a hair short of an edge is stored on
    // it, and the edge is the next cell's: rock the step was never tested against.
    const out = { x: 0, y: 0 };
    let refusals = 0;
    const slipped: string[] = [];
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const terrain = terrainFor(map);
      const { cols, rows, cellM } = terrain;
      for (let cell = 0; cell < cols * rows; cell++) {
        const [cx, cy] = [cell % cols, Math.floor(cell / cols)];
        // A cell's water is one interval, so a neighbour that refuses any depth that
        // fits here refuses the floor's own or the ceiling's.
        for (const depthM of [terrain.floorOfCell(cell), terrain.ceilingOfCell(cell)]) {
          if (!terrain.admitsCell(cx, cy, depthM)) continue;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as const) {
            const [nx, ny] = [cx + dx, cy + dy];
            if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
            if (terrain.admitsCell(nx, ny, depthM)) continue;
            refusals++;
            // Half a metre inside, stepping to within every hair of the edge.
            const edgeX = dx === 0 ? (cx + 0.37) * cellM : Math.max(cx, nx) * cellM;
            const edgeY = dy === 0 ? (cy + 0.37) * cellM : Math.max(cy, ny) * cellM;
            const fromX = Math.fround(edgeX - dx * 0.5);
            const fromY = Math.fround(edgeY - dy * 0.5);
            for (const hairM of [1e-2, 1e-3, 1e-4, 1e-5, 1e-7]) {
              const [toX, toY] = [edgeX - dx * hairM, edgeY - dy * hairM];
              terrain.resolveStep(fromX, fromY, toX, toY, depthM, out);
              if (terrain.admits(Math.fround(out.x), Math.fround(out.y), depthM)) continue;
              slipped.push(`${map.id}: ${toX}, ${toY} at ${depthM} m`);
            }
          }
        }
      }
    }
    assert.ok(refusals > 2000, `the premise: ${refusals} refusals at the edges of the maps`);
    assert.equal(slipped.length, 0, `${slipped.length} steps into rock, the first ${slipped[0]}`);
  });
});

describe('a hull put out by another is put in open water (#2390)', () => {
  const RING_M = 200;
  const out = { x: 0, y: 0 };

  it('from every place on every shipped map: clear of its carrier, with water all the way', () => {
    let rock = 0;
    const wrong: string[] = [];
    for (const map of [...MAPS, ...MISSION_MAPS]) {
      const terrain = terrainFor(map);
      // Three places a cell: hard in one corner, off its middle, and hard in the other.
      const lattice = [2, 110, 248].map((m) => (m * terrain.cellM) / 250);
      for (let cell = 0; cell < terrain.cols * terrain.rows; cell++) {
        const cx = (cell % terrain.cols) * terrain.cellM;
        const cy = Math.floor(cell / terrain.cols) * terrain.cellM;
        // The floor's own depth and the roof's: a neighbour that refuses any depth
        // that fits here refuses one of them.
        for (const depthM of [terrain.floorOfCell(cell), terrain.ceilingOfCell(cell)]) {
          if (!terrain.admits(cx, cy, depthM)) continue;
          for (const at of lattice) {
            const [x, y] = [Math.fround(cx + at), Math.fround(cy + at)];
            for (let i = 0; i < 6; i++) {
              const bearing = (i / 6) * Math.PI * 2;
              const [tx, ty] = [x + Math.cos(bearing) * RING_M, y + Math.sin(bearing) * RING_M];
              if (!terrain.admits(tx, ty, depthM)) rock++;
              terrain.openPlace(x, y, RING_M, bearing, depthM, out);
              const awayM = Math.hypot(out.x - x, out.y - y);
              if (awayM > RING_M / 2 - 1 && terrain.segmentAdmits(x, y, out.x, out.y, depthM)) {
                continue;
              }
              wrong.push(`${map.id}: from ${x}, ${y} at ${depthM} m to ${out.x}, ${out.y}`);
            }
          }
        }
      }
    }
    assert.ok(rock > 5000, `the premise: ${rock} places on a ring are rock`);
    assert.equal(wrong.length, 0, `${wrong.length} put out wrong, the first ${wrong[0]}`);
  });

  it('takes the place it is asked for, or the nearest round the ring', () => {
    // A wall 100 m thick from x 1000, which the ring reaches past.
    const terrain = new Terrain(2000, 2000, 100, { floorM: 1600 });
    terrain.fillGround(1000, 0, 100, 2000, SOLID);
    terrain.openPlace(500, 500, RING_M, 0, 900, out);
    assert.deepEqual([out.x, out.y], [500 + RING_M, 500], 'in open water it is that place');
    // 100 m from the wall and straight at it: the ring clears it past 60 degrees, and
    // three sixteenths of the way round is 67.5.
    terrain.openPlace(900, 500, RING_M, 0, 900, out);
    const degrees = (Math.atan2(out.y - 500, out.x - 900) * 180) / Math.PI;
    assert.ok(Math.abs(degrees - 67.5) < 0.01, `it is ${degrees.toFixed(1)} degrees round`);
    // Hard in a corner, with the map's edge for its other wall. The bearing is a hair
    // off the axis, as a cosine leaves it.
    terrain.openPlace(995, 5, RING_M, -Math.PI / 2, 900, out);
    assert.ok(out.x < 995 && out.y >= 0, `it ended at ${out.x}, ${out.y}`);
    assert.equal(Math.round(Math.hypot(out.x - 995, out.y - 5)), RING_M);
    // A place a hair short of the wall is stored on its edge, which is the wall's.
    terrain.openPlace(800, 500, RING_M - 1e-6, 0, 900, out);
    assert.ok(out.x < 1000, `a hair short of the wall it ended at x ${out.x}`);
    // A place somebody has is passed over while there is another, and taken where all
    // of them are.
    const south = (_x: number, y: number) => y < 500;
    terrain.openPlace(500, 500, RING_M, Math.PI / 2, 900, out, south);
    assert.ok(out.y < 500, `it ended at ${out.x}, ${out.y}`);
    assert.equal(
      terrain.openPlace(500, 500, RING_M, 0, 900, out, () => false),
      0
    );
    assert.deepEqual([out.x, out.y], [500 + RING_M, 500]);
    // Too tight for the ring any way: half of it.
    terrain.fillGround(0, 0, 2000, 2000, SOLID);
    terrain.fillGround(500, 500, 200, 200, { floorM: 1600, ceilingM: 0 });
    terrain.openPlace(600, 600, RING_M, 0, 900, out);
    assert.equal(Math.round(Math.hypot(out.x - 600, out.y - 600)), RING_M / 2);
  });

  it('from under a roof its depth is above goes out past the roof, up to twice as far', () => {
    const terrain = new Terrain(2000, 2000, 50, { floorM: 1600 });
    // The roof's half width: past the first ring, then past the second.
    for (const [halfM, wayM] of [
      [250, 300],
      [350, 400],
    ] as const) {
      const from = 1000 - halfM;
      terrain.fillGround(from, from, 2 * halfM, 2 * halfM, { floorM: 1600, ceilingM: 520 });
      terrain.openPlace(1000, 1000, RING_M, 0, 300, out);
      assert.ok(terrain.admits(out.x, out.y, 300), `it ended at ${out.x}, ${out.y}`);
      assert.equal(Math.round(Math.hypot(out.x - 1000, out.y - 1000)), wayM);
    }
  });
});

describe('Echo Layer path integration', () => {
  /** Two hostile corvettes 1,500 m apart on a chosen terrain. */
  function resolveAcross(terrain: Terrain): ResolutionTier {
    // The seed is passed because `createSimWorld` asks for one. This call used
    // to hand a three-argument signature two arguments and lean on `Rng`'s
    // `seed >>> 0` turning the missing one into 0; tests are not type-checked,
    // so nothing objected. Nothing on this path draws from the RNG and both
    // calls below were already getting the same generator, so this fixes no
    // divergence — it just stops the fixture depending on a coercion.
    const world = createSimWorld(terrain, 1 / 60, 7);
    spawnUnit(world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 500,
      y: 500,
    });
    spawnUnit(world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 2000,
      y: 500,
    });
    const echo = new EchoLayer();
    const contacts = echo.run(world, [0, 1]).contactsBySlot.get(1) ?? [];
    return contacts[0]?.tier ?? ResolutionTier.Silent;
  }

  it('searches for a contact only a corridor brings into range (#372)', () => {
    // The broadphase sizes each emitter's search from the loudest water on the
    // map, before any path is walked. Sized from the static biome ceiling, a
    // listener that only a corridor's 2.0 brings into range is never walked
    // and the contact is silently missed — the exact test would accept it.
    // Sized from the live peak it is found, and a map with no corridor
    // searches no wider than it did.
    const terrain = new Terrain(8000, 1000, 250);
    const world = createSimWorld(terrain, 1 / 60, 7);
    const emitter = spawnUnit(world, {
      kind: UnitKind.Corvette,
      slot: 0,
      faction: Faction.Bathyarch,
      x: 500,
      y: 500,
    });
    const listener = spawnUnit(world, {
      kind: UnitKind.Corvette,
      slot: 1,
      faction: Faction.Pelagia,
      x: 500,
      y: 500,
    });
    const sig = Acoustic.sig[emitter]!;
    const hyd = Acoustic.hyd[listener]!;
    // Just past the reach the biome ceiling allows, well inside the corridor's.
    const atCeiling = maxAudibleRangeM(sig, MAX_PROPAGATION_FACTOR, hyd);
    const inCorridor = maxAudibleRangeM(sig, STANDING_WAVE.CORRIDOR_PF, hyd);
    const distance = atCeiling * 1.03;
    assert.ok(
      distance < inCorridor && 500 + distance < 7500,
      `fixture: ${atCeiling} / ${inCorridor}`
    );
    Position.x[listener] = 500 + distance;

    const heard = () => (new EchoLayer().run(world, [0, 1]).contactsBySlot.get(1) ?? []).length > 0;
    const everywhere = (scale: number) =>
      terrain.applyPropagationModifiers([{ x: 4000, y: 500, radiusM: 8000, scale }]);

    assert.equal(heard(), false, 'open water: out of reach');
    everywhere(MAX_PROPAGATION_FACTOR);
    assert.equal(heard(), false, 'trench-loud water: still out of reach, by construction');
    everywhere(STANDING_WAVE.CORRIDOR_PF);
    assert.equal(heard(), true, 'a corridor: in reach, and searched for');
  });

  it('a kelp bank between emitter and listener is cover you can hide behind', () => {
    const open = new Terrain(2500, 1000, 250);

    const banked = new Terrain(2500, 1000, 250);
    // A kelp bank across the middle of the path — neither unit stands in it.
    banked.fillRect(875, 0, 750, 1000, Biome.KelpForest);

    const heardOpen = resolveAcross(open);
    const heardBanked = resolveAcross(banked);
    assert.ok(heardOpen > ResolutionTier.Silent, 'baseline: audible across open water');
    assert.ok(
      heardBanked < heardOpen,
      `the bank must cost resolution (open ${heardOpen}, banked ${heardBanked})`
    );
  });
});
