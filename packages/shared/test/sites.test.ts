/**
 * Where a structure may stand, as far as its own commander can know — sites.ts, against
 * docs/units.md's construction rules and docs/mission-standing-wave.md §8 (#2657).
 *
 * The server refuses by this and the client words it, so what is held here is that each reason is
 * given for the fault it names, that a mission's own come first, and that what the asker does not
 * say is not held against a site: a client that does not know a field is mined out asks without it.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  Biome,
  CONSTRUCTION,
  StructureKind,
  siteRefusal,
  structureStatsFor,
  type SiteAsk,
} from '../dist/index.js';

const BASTION = { kind: StructureKind.Bastion, x: 2000, y: 2000 };
const TURRET = structureStatsFor(StructureKind.SentinelTurret);
const open = { widthM: 4000, heightM: 4000, biome: Biome.OpenWater, admits: true };

/** A Turret that may stand where it is asked, with whatever is wrong about it put on top. */
const ask = (wrong: Partial<SiteAsk> = {}): SiteAsk => ({
  kind: StructureKind.SentinelTurret,
  x: 2000,
  y: 2600,
  chart: open,
  hulls: [],
  structures: [BASTION],
  nodes: [],
  ...wrong,
});
const why = (wrong: Partial<SiteAsk>): string | undefined => siteRefusal(ask(wrong))?.why;

describe('siteRefusal', () => {
  it('gives each reason for the fault it names, and none for a good site', () => {
    assert.equal(siteRefusal(ask()), null);
    assert.equal(why({ x: TURRET.radiusM - 1, structures: [{ ...BASTION, x: 600 }] }), 'edge');
    assert.equal(why({ chart: { ...open, admits: false } }), 'ground');
    assert.equal(why({ y: BASTION.y + CONSTRUCTION.BUILD_RADIUS_M + 1 }), 'reach');
    assert.equal(why({ y: BASTION.y + CONSTRUCTION.BUILD_RADIUS_M }), undefined, 'at the limit');
    assert.equal(why({ y: BASTION.y + 100 }), 'crowded');
    assert.equal(why({ nodes: [{ x: 2000, y: 2620 }] }), 'field');
    // The one structure that stands on one ground alone.
    assert.equal(why({ kind: StructureKind.VentTap }), 'biome');
    assert.equal(
      why({ kind: StructureKind.VentTap, chart: { ...open, biome: Biome.ThermalVein } }),
      undefined
    );
  });

  it('holds nothing against a site that the asker has not said', () => {
    assert.equal(why({ chart: undefined, nodes: undefined }), undefined);
  });

  it('asks a mission for a hull beside the site, at its own distance', () => {
    const works = { hullRadiusM: 400 };
    assert.equal(why({ works }), 'unattended');
    assert.equal(why({ works, hulls: [{ x: 2000, y: 2999 }] }), undefined);
    assert.equal(why({ works, hulls: [{ x: 2000, y: 3001 }] }), 'unattended');
  });

  it("takes one structure to each of a mission's places, and the last in its turn", () => {
    const place = (x: number, inTurn?: true) => ({
      x,
      y: 2400,
      widthM: 300,
      heightM: 400,
      ...(inTurn === undefined ? {} : { inTurn }),
    });
    const works = { sites: { places: [place(1600), place(2200), place(1900, true)], reason: 'R' } };
    const at = (x: number, ...has: number[]): string | undefined =>
      why({
        x,
        works,
        structures: [BASTION, ...has.map((h) => ({ kind: ask().kind, x: h, y: 2600 }))],
      });
    assert.equal(at(1700), undefined);
    assert.equal(at(2300), undefined, 'either of the two first');
    assert.equal(at(1700, 1750), 'order', 'the same place again');
    assert.equal(at(2000, 1750), 'order', 'the third before the second');
    assert.equal(at(2050, 1700, 2400), undefined, 'and after it');
    assert.equal(at(2900), 'order', 'nowhere the order is for');
    // Its own words, and before any other reason: the rest may be true of a place as well.
    assert.deepEqual(siteRefusal(ask({ x: 2900, works: { ...works, hullRadiusM: 1 } })), {
      why: 'order',
      reason: 'R',
    });
  });
});
