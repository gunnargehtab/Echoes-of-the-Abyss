/**
 * The chart's sprite reads a finish where the mesh reads it (#2158): its share
 * of ink comes off the finish map, each material's authored colour drawn
 * without the navy's trim sheet, and not off the albedo, where the sheet is
 * multiplied in (docs/asset-prompts-3d.md, Block 2b, "Chroma falls as value
 * rises"). Held here against the maps tools/hull-maps/build.mjs commits:
 *
 *  - every albedo has a finish beside it, on the same plan;
 *  - a model whose materials wear no sheet is drawn the same in both, so its
 *    sprite does not move, and one that wears a sheet is not;
 *  - a finish the sheet moved the sprite's ink on wears its mesh's share at
 *    every pixel, through the sprite's own code: the Responsory's pale alloy,
 *    which the sheet darkened out of pale, and the Caisson's dark hull, whose
 *    saturation the sheet's rounding moved; and a finish no sheet is laid on,
 *    the Clarion's alloy, reads alike off either map.
 *
 * In `.mjs` because it reads the maps with tools/hull-models/png.mjs, which is
 * outside the package's TypeScript program.
 */

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { Faction } from '@echoes/shared';
import { STRUCTURES, UNITS } from '../../../tools/hull-maps/models.mjs';
import { decodeRgba } from '../../../tools/hull-models/png.mjs';
import { channel, inkModelAlbedo } from '../src/game/bake.ts';
import {
  INK_SHARE_PALE,
  inkShare,
  linearLuminance,
  linearSaturation,
} from '../src/game/claddingInk.ts';
import { FACTION_PALETTE } from '../src/game/palette.ts';

const ASSETS = new URL('../src/assets/', import.meta.url);
const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);

/** Every baked model, with the directory build.mjs writes its maps to. */
const BAKED = [
  ...UNITS.map((entry) => ({ ...entry, dir: 'hulls/maps/' })),
  ...STRUCTURES.map((entry) => ({ ...entry, dir: 'structures/maps/' })),
];

const decoded = new Map();
/** `{ width, height, pixels }` of one committed map, four bytes a pixel. */
function map(entry, pass) {
  const key = `${entry.dir}${entry.slug}-${pass}.png`;
  if (!decoded.has(key)) decoded.set(key, decodeRgba(readFileSync(new URL(key, ASSETS))));
  return decoded.get(key);
}

/** The names of a model's materials its navy's trim sheet is laid on: trim.mjs tags each. */
function sheeted(entry) {
  const bytes = readFileSync(new URL(entry.model, MODELS));
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
  return (json.materials ?? [])
    .filter((m) => typeof m.extras?.trim === 'string')
    .map((m) => m.name);
}

const same = (a, b) => Buffer.from(a.pixels).equals(Buffer.from(b.pixels));

describe('the finish map beside every albedo', () => {
  it('is baked for every model in the table, on the albedo plan', () => {
    assert.ok(BAKED.length > 100, `${BAKED.length}`);
    for (const entry of BAKED) {
      const albedo = map(entry, 'albedo');
      const finish = map(entry, 'finish');
      assert.equal(`${finish.width}×${finish.height}`, `${albedo.width}×${albedo.height}`);
      let parted = 0;
      for (let i = 3; i < albedo.pixels.length; i += 4)
        if (albedo.pixels[i] !== finish.pixels[i]) parted += 1;
      assert.equal(parted, 0, `${entry.slug}: ${parted} pixels of its plan differ`);
    }
  });

  it('draws a model that wears no sheet as its albedo, and one that wears a sheet not', () => {
    const worn = [];
    for (const entry of BAKED) {
      const tags = sheeted(entry);
      const alike = same(map(entry, 'albedo'), map(entry, 'finish'));
      if (tags.length === 0) assert.ok(alike, `${entry.slug} wears no sheet, and its maps differ`);
      else {
        assert.ok(
          !alike,
          `${entry.slug} wears the sheet on ${tags.join(', ')}, and no pixel shows it`
        );
        worn.push(entry.slug);
      }
    }
    // The Consortium's roster and one hull in each other navy (#1005).
    for (const slug of ['responsory', 'reed', 'caisson', 'bastion'])
      assert.ok(worn.includes(slug), `${slug} should wear its navy's sheet`);
  });
});

describe("the chart's sprite inks a finish as its mesh does", () => {
  /** A material's base colour as the bake's sRGB target stores it, one byte a channel. */
  const byte = (c) =>
    Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));

  /**
   * One material of a model: the share its mesh wears (claddingInk.ts reads
   * the factor), and the share each opaque pixel of it wears on the sprite,
   * through the sprite's own inking, off the finish map and off the albedo.
   * A pixel is the material's where the finish map holds its colour exactly,
   * so the edges, where two finishes blend, are left out. The livery is the
   * primary at the share and its luma for the rest, so the share is read on
   * the channel where the two stand furthest apart.
   */
  function finishOf(slug, name, faction) {
    const entry = BAKED.find((e) => e.slug === slug);
    const bytes = readFileSync(new URL(entry.model, MODELS));
    const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
    const [r, g, b] = json.materials.find((m) => m.name === name).pbrMetallicRoughness
      .baseColorFactor;
    const mesh = inkShare(linearLuminance(r, g, b), linearSaturation(r, g, b));
    const own = [byte(r), byte(g), byte(b)];

    const albedo = map(entry, 'albedo').pixels;
    const finish = map(entry, 'finish').pixels;
    const mask = new Uint8Array(albedo.length / 4);
    for (let i = 0; i < mask.length; i++) mask[i] = albedo[i * 4 + 3];
    const primary = FACTION_PALETTE[faction].primary;
    const ink = [channel(primary, 16), channel(primary, 8), channel(primary, 0)];
    const luma = 0.299 * ink[0] + 0.587 * ink[1] + 0.114 * ink[2];
    const c = [0, 1, 2].reduce((a, b) =>
      Math.abs(ink[b] - luma) > Math.abs(ink[a] - luma) ? b : a
    );
    const read = (from) => {
      const { livery } = inkModelAlbedo(albedo, from, mask, faction);
      const shares = [];
      for (let i = 0; i < mask.length; i++) {
        const j = i * 4;
        if (mask[i] < 255 || own.some((v, k) => finish[j + k] !== v)) continue;
        shares.push((livery[j + c] - luma) / (ink[c] - luma));
      }
      return shares;
    };
    return { mesh, sprite: read(finish), offAlbedo: read(albedo) };
  }

  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  /** The shares more than a byte's rounding off the mesh's. */
  const parted = (xs, mesh) => xs.filter((x) => Math.abs(x - mesh) > 0.01).length;

  it("inks the Responsory's pale alloy at its mesh's 0.20, where off its albedo it wore 0.29", () => {
    const alloy = finishOf('responsory', 'satin_alloy', Faction.Hadron);
    assert.ok(Math.abs(alloy.mesh - INK_SHARE_PALE) < 1e-12);
    assert.ok(alloy.sprite.length > 10000, `${alloy.sprite.length} pixels`);
    assert.equal(parted(alloy.sprite, alloy.mesh), 0);
    // The Knights' sheet made the alloy darker than it was authored, plate
    // and seam, so read off the albedo it wore the ink of a darker steel.
    const off = mean(alloy.offAlbedo);
    assert.ok(Math.abs(off - 0.29) < 0.01, `off the albedo it wore ${off}`);
  });

  it("inks every pixel of the Caisson's dark hull at its mesh's 0.57, where off its albedo most moved", () => {
    // hull_black is dark and grey enough to sit on the grey curve's ease, so
    // a sheet's multiply, rounded to a byte, moved each pixel's saturation.
    const hull = finishOf('caisson', 'hull_black', Faction.Bathyarch);
    assert.ok(Math.abs(hull.mesh - 0.567) < 5e-3, `${hull.mesh}`);
    assert.ok(hull.sprite.length > 5000, `${hull.sprite.length} pixels`);
    assert.equal(parted(hull.sprite, hull.mesh), 0);
    const moved = parted(hull.offAlbedo, hull.mesh) / hull.offAlbedo.length;
    assert.ok(moved > 0.4, `off the albedo ${moved} of its pixels stood off the mesh`);
  });

  it("inks the Clarion's alloy alike off either map, at its mesh's 0.20: it wears no sheet", () => {
    const alloy = finishOf('clarion', 'satin_alloy', Faction.Hadron);
    assert.ok(alloy.sprite.length > 1000, `${alloy.sprite.length} pixels`);
    assert.deepEqual(alloy.sprite, alloy.offAlbedo);
    assert.equal(parted(alloy.sprite, alloy.mesh), 0);
  });
});
