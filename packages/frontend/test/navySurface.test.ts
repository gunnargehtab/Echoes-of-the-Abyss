/**
 * A navy material's surface is worn by a hull's cladding at the High
 * graphics quality and nowhere else (docs/art-direction.md, "What is built
 * at High"; #1811). What that section promises: the Low quality's template
 * is built, patched and keyed as it always was; at High each cladding
 * material its navy has a surface drawn for wears it, by the material's own
 * name; a lamp never does, and its light is what it was (gate 3); the ink is
 * what the recolour wrote (gate 4); and a navy's surface is one texture for
 * the page, read as data. The loader cannot decode an image here, so what is
 * held is ownership, not pixels; a frame through run-game holds the program.
 *
 * And what the section says of a flank (#1844): a face that looks abeam reads
 * the second image of a pattern that drew one. Of a pattern that leans (#2255):
 * the Knights' plates are read at one place on both sides of the keel, and only
 * a surface that asks is. And of the Commune's leaves and veins (#2280): a leaf
 * is level, told by its own layout, and a vein is paler than the skin by one
 * number times the ink.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import {
  BoxGeometry,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  ShaderLib,
  Texture,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Faction, HIGH_GRAPHICS, TRIM_SHEET, UnitKind } from '@echoes/shared';
import { buildTemplate, highVariant } from '../src/game/rosterModels.ts';
import { ACTIVE_PALETTE } from '../src/game/palette.ts';
import {
  NAVY_SURFACE_ANCHORS,
  installNavySurface,
  navyPigmentUniform,
  navySurfaceUniform,
  patchNavySurface,
} from '../src/game/navySurface.ts';
import {
  NAVY_SURFACE_NAMES,
  hasNavySurface,
  navySurface,
  navyYardSize,
} from '../src/game/navySurfaces.ts';
import { NAVY_SURFACE_SCALES, NAVY_YARD_SIZES } from '../src/game/navySurfaces.generated.ts';

const COMMUNE = ['chitin_hull', 'growth_ridge', 'spore_pod', 'algae_membrane'];

/** A hull in the Commune's four clad materials, a fitting of steel and a lamp. */
function hull(): Group {
  const root = new Group();
  const part = (name: string, color: number, emissive = 0x000000) => {
    const material = new MeshStandardMaterial({ color, emissive });
    material.name = name;
    root.add(new Mesh(new BoxGeometry(20, 4, 6), material));
    return material;
  };
  part('chitin_hull', 0x0b241e);
  part('growth_ridge', 0x14382c);
  part('spore_pod', 0xe8f0a3);
  part('algae_membrane', 0x1fa67a);
  part('grown_steel', 0x6a7a74);
  part('bio_light', 0x0b241e, 0x7dff6a);
  return root;
}

const materialsOf = (root: Group): MeshStandardMaterial[] => {
  const out: MeshStandardMaterial[] = [];
  root.traverse((o) => {
    if (o instanceof Mesh && o.material instanceof MeshStandardMaterial) out.push(o.material);
  });
  return out;
};

const KEY = { unit: UnitKind.Corvette, faction: Faction.Pelagia };
const build = (high: boolean, raw = hull()) =>
  materialsOf(buildTemplate(raw, KEY, 'standard', ACTIVE_PALETTE, high).root);

const MODELS = new URL('../../../docs/concept-art/models/', import.meta.url);
async function committed(file: string): Promise<Group> {
  const bytes = readFileSync(new URL(file, MODELS));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  return (await new GLTFLoader().parseAsync(buffer, '')).scene;
}

/** Three's own standard program, as a hook is handed it. */
const program = () => ({
  uniforms: {} as Record<string, { value: unknown }>,
  vertexShader: ShaderLib.physical.vertexShader,
  fragmentShader: ShaderLib.physical.fragmentShader,
});

describe("a navy's surface on a roster model", () => {
  it('ships the Commune four, each once, as repeating data', () => {
    assert.deepEqual(Object.keys(NAVY_SURFACE_SCALES.pelagia!).sort(), [...COMMUNE].sort());
    for (const material of COMMUNE) {
      assert.ok(NAVY_SURFACE_NAMES.includes(`pelagia-${material}`), `${NAVY_SURFACE_NAMES}`);
      const surface = navySurface('pelagia', material);
      assert.ok(surface);
      assert.equal(navySurface('pelagia', material), surface, 'a second ask made a second');
      // Slopes and a height, never decoded as colour.
      assert.equal(surface.texture.colorSpace, NoColorSpace);
      assert.equal(surface.texture.wrapS, RepeatWrapping);
      assert.equal(surface.texture.wrapT, RepeatWrapping);
      // v 0 is the image's first row, as the draw has it.
      assert.equal(surface.texture.flipY, false);
      assert.equal(surface.texture.anisotropy, HIGH_GRAPHICS.HULL_SURFACE.ANISOTROPY);
      // Only the veined skin draws along v 0, so only it has a second image
      // for a face that looks abeam, read as the first is (#1844).
      const second = material === 'chitin_hull';
      assert.equal(NAVY_SURFACE_NAMES.includes(`pelagia-${material}-abeam`), second, material);
      assert.equal(surface.abeam !== null, second, material);
      assert.equal(surface.scale.abeamMean !== undefined, second, material);
      if (surface.abeam !== null) {
        assert.notEqual(surface.abeam, surface.texture);
        assert.equal(surface.abeam.colorSpace, NoColorSpace);
        assert.equal(surface.abeam.wrapT, RepeatWrapping);
        assert.equal(surface.abeam.flipY, false);
      }
    }
    assert.equal(navySurface('pelagia', 'grown_steel'), null);
    assert.ok(hasNavySurface('pelagia'));
    assert.ok(!hasNavySurface('env'));
  });

  it("gives the Consortium's four finishes one dented plate and one texture (#2296)", () => {
    const finishes = NAVY_SURFACE_SCALES.bathyarch!;
    // The finishes its sheet of coats is laid on, and no other.
    assert.deepEqual(
      Object.keys(finishes).sort(),
      Object.keys(TRIM_SHEET.COATS.bathyarch!.FINISH).sort()
    );
    const { iron_grey: steel, ...others } = finishes;
    for (const [name, scale] of Object.entries(others)) {
      assert.deepEqual({ ...scale, image: undefined }, { ...steel, image: undefined }, name);
      const [worn, plain] = [navySurface('bathyarch', name), navySurface('bathyarch', 'iron_grey')];
      assert.ok(worn && plain);
      assert.equal(worn.texture, plain.texture, `${name} loaded the plate a second time`);
    }
    assert.deepEqual(
      NAVY_SURFACE_NAMES.filter((name) => name.startsWith('bathyarch-')),
      ['bathyarch-iron_grey']
    );
    // Foam, unlit glass and the silt a yard has settled into are no plate.
    for (const plain of ['baffle_foam', 'amber_lamp_unlit', 'ground_rust'])
      assert.equal(navySurface('bathyarch', plain), null, plain);
  });

  it("gives the Directorate's two shells one image and one texture, and its pale and its steel none (#2248)", () => {
    const { shell_violet: violet, shell_black: black, ...more } = NAVY_SURFACE_SCALES.directorate!;
    assert.deepEqual(more, {}, 'the navy has a third surface');
    assert.deepEqual({ ...black, image: undefined }, { ...violet, image: undefined });
    const shells = ['shell_violet', 'shell_black'].map((name) => navySurface('directorate', name));
    assert.ok(shells[0] && shells[1]);
    assert.equal(shells[1].texture, shells[0].texture, 'one skin was loaded twice');
    assert.deepEqual(
      NAVY_SURFACE_NAMES.filter((name) => name.startsWith('directorate-')),
      ['directorate-shell_violet']
    );
    // The edge and the steel are plain, and so is the black that is brim, rock and ground.
    for (const plain of ['horn_pale', 'dull_steel', 'brim_black', 'ground_black'])
      assert.equal(navySurface('directorate', plain), null, plain);
  });

  it('asks for a template of its own wherever High draws, whatever the navy', () => {
    // Since #1814 the High template is also what the world pass lights, so a
    // navy with no surface drawn takes one too (test/hullLight.test.ts).
    assert.equal(highVariant('standard', true, true), true);
    assert.equal(highVariant('free-water', true, true), true);
    assert.equal(highVariant('standard', false, true), false);
    // Sorrowgate keeps its laminate, and High does not reach it.
    assert.equal(highVariant('sorrowgate', true, true), false);
    // A contact's model keeps Low's template at High: it casts no shadow
    // and no light (art-direction.md, limit 2; #1814).
    assert.equal(highVariant('standard', true, false), false);
    assert.equal(highVariant('free-water', true, false), false);
  });

  it("ships the Knights' alloy, the one surface read turned over to port", () => {
    assert.deepEqual(Object.keys(NAVY_SURFACE_SCALES.hadron!), ['satin_alloy']);
    const alloy = navySurface('hadron', 'satin_alloy');
    assert.ok(alloy && hasNavySurface('hadron'));
    // Raked plates, one image: nothing in them runs along a flank's axis.
    assert.equal(alloy.abeam, null);
    // The strips and the fittings are plain.
    assert.equal(navySurface('hadron', 'satin_indigo'), null);
    assert.equal(navySurface('hadron', 'satin_steel'), null);
    const mirrored = Object.values(NAVY_SURFACE_SCALES).flatMap((navy) =>
      Object.entries(navy).flatMap(([name, scale]) => (scale.mirror ? [name] : []))
    );
    assert.deepEqual(mirrored, ['satin_alloy']);

    const plate = new MeshStandardMaterial();
    assert.equal(installNavySurface(plate, alloy, 1), true);
    assert.match(plate.customProgramCacheKey(), /:navy-surface-3-mirror$/);
    const shader = program();
    plate.onBeforeCompile(shader as never, null as never);
    assert.match(shader.fragmentShader, /#define NAVY_MIRROR\n/);
  });

  it("lays the opening base's larger, over the ship's own texture (#2258)", () => {
    for (const slug of [
      'bastion-hadron',
      'foundry-hadron',
      'bastion-directorate',
      'foundry-directorate',
    ])
      assert.equal(navyYardSize(slug), 10 / 3, slug);
    for (const slug of [
      'refinery-hadron',
      'clarion-hadron',
      'cantor-directorate',
      'bastion-pelagia',
    ])
      assert.equal(navyYardSize(slug), 1, slug);
    const files = readdirSync(new URL('../../../docs/concept-art/models/', import.meta.url));
    for (const slug of Object.keys(NAVY_YARD_SIZES))
      assert.ok(files.includes(`${slug}.glb`), `${slug} is no model`);

    const yard = navySurface('hadron', 'satin_alloy', 10 / 3)!;
    const ship = navySurface('hadron', 'satin_alloy')!;
    assert.equal(yard.texture, ship.texture, 'one image was loaded twice');
    // The same slopes over more metres, so the same look and only larger.
    assert.ok(Math.abs(yard.scale.tileM - 60) < 1e-9);
    assert.deepEqual({ ...yard.scale, tileM: 18 }, ship.scale);
  });

  it('reads a surface that leans at one place either side of the keel, its slope turned', () => {
    const patched = (mirror: boolean): string => {
      const shader = program();
      patchNavySurface(shader, mirror ? { mirror } : {});
      return shader.fragmentShader;
    };
    // One word apart, so a navy that does not lean compiles what it compiled.
    assert.equal(patched(true).replace('\n#define NAVY_MIRROR', ''), patched(false));
    assert.doesNotMatch(patched(false), /#define NAVY_MIRROR/);
    const source = patched(true);
    const branch = source.slice(source.indexOf('#ifdef NAVY_MIRROR'));
    const body = branch.slice(0, branch.indexOf('#endif'));
    assert.match(body, /navyHand\.y = navyAt\.z < 0\.0 \? - 1\.0 : 1\.0;/);
    assert.match(body, /navyAt\.z = abs\( navyAt\.z \);/);
    // The beam is `v` on the two planes that hold it. The third holds the height.
    assert.match(source, /vec2 navySlopeX = [^;]*\* navyHand;/);
    assert.match(source, /vec2 navySlopeY = [^;]*\* navyHand;/);
    assert.match(source, /vec2 navySlopeZ = [^;]*uNavyScale\.y;/);
    // And it is read before any tap is taken.
    assert.ok(source.indexOf('#ifdef NAVY_MIRROR') < source.indexOf('texture2D( uNavySurface'));
  });

  it("leaves the Low quality's template as it was built before any surface", () => {
    // What every caller before #1811 built: no fifth argument.
    const before = materialsOf(buildTemplate(hull(), KEY, 'standard', ACTIVE_PALETTE).root);
    build(false).forEach((material, i) => {
      // Cladding carries no hook at all on the standard surface; a lamp
      // carries gate 3's, and the same ones either way.
      if (material.emissive.getHex() === 0)
        assert.equal(material.onBeforeCompile, Material.prototype.onBeforeCompile, material.name);
      assert.equal(material.customProgramCacheKey(), before[i]!.customProgramCacheKey());
      assert.doesNotMatch(material.customProgramCacheKey(), /navy-surface/);
      assert.equal(material.userData.navySurface, undefined);
    });
  });

  it('puts each surface on its own cladding at High, and never on a lamp', () => {
    const low = build(false);
    const high = build(true);
    assert.equal(high.length, low.length, 'the surface added a material bucket');
    high.forEach((material, i) => {
      const worn = COMMUNE.includes(material.name);
      assert.equal(
        material.userData.navySurface,
        worn ? `pelagia-${material.name}` : undefined,
        material.name
      );
      assert.equal(
        material.customProgramCacheKey().includes(':navy-surface-3'),
        worn,
        material.name
      );
      // A leaf's face is membrane and its rim is ridge, so those two programs
      // ask a part whether it is one. The skin's veins alone are pigment.
      const asks = (trait: string): boolean =>
        new RegExp(`:navy-surface-3[-a-z]*-${trait}`).test(material.customProgramCacheKey());
      assert.equal(
        asks('leaf'),
        ['algae_membrane', 'growth_ridge'].includes(material.name),
        material.name
      );
      assert.equal(asks('pigment'), material.name === 'chitin_hull', material.name);
      // Gate 4: the ink is the recolour's. Gate 3: so is the light.
      assert.deepEqual(material.color, low[i]!.color, `${material.name} changed its ink`);
      assert.deepEqual(material.emissive, low[i]!.emissive);
      assert.equal(material.emissiveIntensity, low[i]!.emissiveIntensity);
      assert.equal(material.map, low[i]!.map);
      assert.equal(material.normalMap, null);
    });
    const lamp = high.find((m) => m.name === 'bio_light');
    const lowLamp = low.find((m) => m.name === 'bio_light');
    assert.ok(lamp && lowLamp && lamp.emissive.getHex() !== 0);
    assert.equal(lamp.customProgramCacheKey(), lowLamp.customProgramCacheKey());
  });

  it('leaves a material that brings a normal map of its own with that one', () => {
    const raw = hull();
    const baked = new Texture();
    for (const material of materialsOf(raw))
      if (material.name === 'chitin_hull') material.normalMap = baked;
    const skin = build(true, raw).find((m) => m.name === 'chitin_hull');
    assert.ok(skin);
    assert.equal(skin.normalMap, baked);
    assert.equal(skin.userData.navySurface, undefined);
  });

  it('refuses a lamp, and chains onto the hook a material already carries', () => {
    const surface = navySurface('pelagia', 'chitin_hull')!;
    const lamp = new MeshStandardMaterial({ emissive: 0x7dff6a });
    assert.equal(installNavySurface(lamp, surface, 1), false);
    assert.equal(lamp.onBeforeCompile, Material.prototype.onBeforeCompile);

    const skin = new MeshStandardMaterial();
    let earlier = 0;
    skin.onBeforeCompile = () => {
      earlier++;
    };
    skin.customProgramCacheKey = () => 'earlier';
    assert.equal(installNavySurface(skin, surface, 2), true);
    assert.equal(skin.customProgramCacheKey(), 'earlier:navy-surface-3-pigment');
    const shader = program();
    skin.onBeforeCompile(shader as never, null as never);
    assert.equal(earlier, 1, 'the earlier hook did not run');
    assert.equal(shader.uniforms.uNavySurface!.value, surface.texture);
    assert.equal(shader.uniforms.uNavyMetres!.value, 2);
    assert.deepEqual(shader.uniforms.uNavyScale!.value, navySurfaceUniform(surface.scale));
    // The skin's flank reads its second image, about that image's own mean.
    assert.equal(shader.uniforms.uNavyAbeam!.value, surface.abeam);
    assert.equal(shader.uniforms.uNavyAbeamMean!.value, surface.scale.abeamMean);
    const { pigment, reliefM } = surface.scale;
    assert.deepEqual(shader.uniforms.uNavyPigment!.value, navyPigmentUniform(pigment!, reliefM));
    assert.equal(shader.uniforms.uNavyLeafV, undefined);

    // A surface with one image reads it on all three planes, about one mean.
    const ridge = navySurface('pelagia', 'growth_ridge')!;
    const ring = new MeshStandardMaterial();
    installNavySurface(ring, ridge, 1);
    const ringed = program();
    ring.onBeforeCompile(ringed as never, null as never);
    assert.equal(ringed.uniforms.uNavyAbeam!.value, ridge.texture);
    assert.equal(ringed.uniforms.uNavyAbeamMean!.value, ridge.scale.mean);
    assert.equal(ringed.uniforms.uNavyLeafV!.value, ridge.scale.leafV);
    assert.equal(ringed.uniforms.uNavyPigment, undefined);
  });

  it("finds every anchor it patches in three's own standard program", () => {
    const shader = program();
    for (const anchor of NAVY_SURFACE_ANCHORS.vertex)
      assert.ok(shader.vertexShader.includes(anchor), `vertex: ${anchor}`);
    for (const anchor of NAVY_SURFACE_ANCHORS.fragment)
      assert.ok(shader.fragmentShader.includes(anchor), `fragment: ${anchor}`);
    // The normal is leaned after three has settled it, and the indirect
    // light is shaded after three has summed it.
    const settled = shader.fragmentShader.indexOf('#include <normal_fragment_maps>');
    const summed = shader.fragmentShader.indexOf('#include <aomap_fragment>');
    assert.ok(settled < summed);
    patchNavySurface(shader);
    assert.match(shader.vertexShader, /vNavyAt = position \* uNavyMetres;/);
    assert.match(shader.fragmentShader, /normal = normalize\( normal - faceDirection \*/);
    assert.match(shader.fragmentShader, /reflectedLight\.indirectDiffuse \*= navyShade;/);
    // Each plane's v is what puts the image's v 0 where the section says:
    // the beam from above and from ahead, the height from the side.
    assert.match(shader.fragmentShader, /navyAcross = texture2D\( uNavySurface, navyAt\.yz \)/);
    assert.match(shader.fragmentShader, /navyAbove = texture2D\( uNavySurface, navyAt\.xz \)/);
    // The plane seen from the side is the one whose v 0 is a flank's axis,
    // so it alone reads the image drawn without what runs along v 0 (#1844).
    assert.match(shader.fragmentShader, /navyAbeam = texture2D\( uNavyAbeam, navyAt\.xy \)/);
    assert.equal(shader.fragmentShader.match(/texture2D\( uNavy/g)?.length, 3, 'a fourth tap');
  });

  it('leaves a leaf level and pales a vein, each only where the scale asks', () => {
    const bare = program();
    patchNavySurface(bare);
    for (const source of [bare.vertexShader, bare.fragmentShader])
      assert.doesNotMatch(source, /#define NAVY_/);

    const leaf = program();
    patchNavySurface(leaf, { leafV: 0.5 });
    // Both stages, since the layout crosses between them. three declares `uv`
    // for every built-in material, whether or not it carries a map.
    assert.match(leaf.vertexShader, /#define NAVY_LEAF\n/);
    assert.match(leaf.fragmentShader, /#define NAVY_LEAF\n/);
    assert.match(leaf.vertexShader, /vNavyV = uv\.y;/);
    // The weights are the one thing the lean, the shade and the pigment share, so
    // a leaf is level in all three. Settled before any of them is summed.
    const level = leaf.fragmentShader.indexOf('navyWeight *= step( vNavyV, uNavyLeafV );');
    assert.ok(level > leaf.fragmentShader.indexOf('navyWeight /='));
    assert.ok(level < leaf.fragmentShader.indexOf('vec3 navyRise = navyWeight.x'));
    assert.ok(level < leaf.fragmentShader.indexOf('navyHeight = dot( navyWeight'));

    const skin = program();
    patchNavySurface(skin, NAVY_SURFACE_SCALES.pelagia!.chitin_hull!);
    assert.match(skin.fragmentShader, /#define NAVY_PIGMENT\n/);
    // Gate 4: the one line that writes colour multiplies it by a number, so hue
    // stays the ink's. It is after the height is settled and before any light.
    const writes = skin.fragmentShader.match(/diffuseColor[^;]*navy[^;]*;/gi) ?? [];
    assert.equal(writes.length, 1);
    assert.match(
      writes[0]!.replace(/\s+/g, ' '),
      /^diffuseColor\.rgb \*= mix\( uNavyPigment\.z, uNavyPigment\.w, smoothstep\( uNavyPigment\.x, uNavyPigment\.y, navyHeight \) \);$/
    );
    const at = skin.fragmentShader.indexOf(writes[0]!);
    assert.ok(at > skin.fragmentShader.indexOf('navyHeight = dot('));
    assert.ok(at < skin.fragmentShader.indexOf('#include <lights_physical_fragment>'));
  });

  it("keeps the veins' pigment inside the relief and near the ink the recolour gave", () => {
    const { pigment, reliefM, mean } = NAVY_SURFACE_SCALES.pelagia!.chitin_hull!;
    assert.ok(pigment);
    const [from, to, ground, vein] = navyPigmentUniform(pigment, reliefM);
    assert.ok(Math.abs(from - pigment.fromM / reliefM) < 1e-12);
    // A height is a share of the relief about the mean, so no crest stands over
    // 1 less the mean: a pigment that ended past it would never be whole.
    assert.ok(0 < from && from < to && to < 1 - mean, `${from} to ${to} over a mean of ${mean}`);
    assert.ok(ground < 1 && vein > 1 && vein < 2, 'a vein is paler than its skin and no lamp');
  });

  it('tells every leaf of the Commune by its layout, and nothing else', async () => {
    // A leaf is a rim of ridge and, unless it stands on edge, a face of membrane
    // over it (tools/hull-models/factions/pelagia.mjs). Both are laid out over
    // `leafV` whole, and every other part of the two finishes is under it whole,
    // so no part is half level.
    const { algae_membrane: face, growth_ridge: rim } = NAVY_SURFACE_SCALES.pelagia!;
    assert.equal(face!.leafV, rim!.leafV);
    const over = face!.leafV!;
    const files = readdirSync(MODELS).filter((file) => file.endsWith('-pelagia.glb'));
    assert.equal(files.length, 28);
    let leaves = 0;
    for (const file of files) {
      const parts = new Map<string, { finish: string; leaf: boolean }>();
      (await committed(file)).traverse((o) => {
        if (!(o instanceof Mesh)) return;
        const finish = (o.material as Material).name;
        if (finish !== 'algae_membrane' && finish !== 'growth_ridge') return;
        const uv = o.geometry.getAttribute('uv');
        const v = Array.from({ length: uv.count }, (_, i) => uv.getY(i));
        const leaf = v.every((at) => at > over - 1e-6) && v.some((at) => at > over + 1e-3);
        if (!leaf)
          assert.ok(
            v.every((at) => at < over + 1e-6),
            `${file} ${o.name}: half over the line`
          );
        parts.set(o.name, { finish, leaf });
      });
      for (const [name, { finish, leaf }] of parts) {
        const isFace = /_face(_[sp])?$/.test(name);
        if (isFace) {
          assert.ok(leaf && finish === 'algae_membrane', `${file} ${name}`);
          const plate = parts.get(name.replace(/_face(_[sp])?$/, ''));
          assert.ok(plate?.leaf && plate.finish === 'growth_ridge', `${file} ${name} has no rim`);
          leaves++;
        } else if (leaf) assert.equal(finish, 'growth_ridge', `${file} ${name}`);
      }
    }
    assert.ok(leaves > 40, `${leaves} leaves`);
  });

  it('reads an image by the scale its draw wrote', () => {
    const scale = { tileM: 16, slope: 1.2, reliefM: 0.14, mean: 0.16 };
    const [tiles, reach, cavity, mean] = navySurfaceUniform(scale);
    assert.equal(tiles, 1 / 16);
    // A channel's full reach, 127 levels of 255, stands for the table's slope.
    assert.ok(Math.abs(reach * (127 / 255) - 1.2 * HIGH_GRAPHICS.HULL_SURFACE.RELIEF) < 1e-12);
    assert.equal(cavity, HIGH_GRAPHICS.HULL_SURFACE.CAVITY);
    assert.equal(mean, 0.16);
  });
});
