/**
 * A navy's surface on a model's cladding, as the High graphics quality puts
 * it there, for inspect.html's lit table (#1811): the conn view's own shader
 * patch and the scales the draw wrote, imported from packages/frontend rather
 * than written a second time.
 *
 * inspect.mjs bundles this with esbuild when a run asks for `--surface` and
 * serves it as /surface.js, as render.mjs serves frame.mjs. three stays
 * external, so the page's importmap hands this bundle and the page one three.
 * @echoes/shared resolves to its build output, so `npm run build:shared` runs
 * before such a run, as before any workspace script.
 *
 * The conn view merges a model's parts by material, which bakes each part's
 * transform into its vertices, and the patch reads a fragment's place from
 * those: the model's own frame, in metres. A file's parts are still under
 * their nodes here, so `wearNavySurface` bakes them the same way first, with
 * the client's own `bakeTransform`, which keeps a mirrored part's faces
 * towards the eye (#1812). Each part keeps its name for a `--view` to frame.
 *
 * Three things follow the client besides. A surface whose pattern drew a second
 * image for a face that looks abeam has it loaded beside the first (#1844). A
 * material its navy gives a ground edge has each part carry its own creases,
 * by the client's `groundEdges`, whether or not it wears a surface (#2255). And
 * a yard its navy names lays both larger than a ship does (#2258).
 */
import {
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  TextureLoader,
} from 'three';
import { bakeTransform } from '../../packages/frontend/src/game/bakeTransform.ts';
import { groundEdges, installGroundEdge } from '../../packages/frontend/src/game/groundEdge.ts';
import { installNavySurface } from '../../packages/frontend/src/game/navySurface.ts';
import {
  NAVY_EDGES,
  NAVY_SURFACE_SCALES,
  NAVY_YARD_SIZES,
} from '../../packages/frontend/src/game/navySurfaces.generated.ts';

/**
 * Bake every part of `root` into the root's frame and put `navy`'s surface
 * on each cladding material it has one drawn for, `urlOf(name)` saying where
 * the driver serves the image, and its ground edges on each it has one for.
 * `root` is at its final yaw and has not been scaled, so a unit of its frame
 * is a metre, as an approved file's is. `slug` is the model's file without its
 * extension, which says at what size it lays both.
 */
export async function wearNavySurface(root, navy, urlOf, { anisotropy = 1, slug = '' } = {}) {
  const scales = NAVY_SURFACE_SCALES[navy];
  if (scales === undefined) throw new Error(`no navy named ${navy} has a surface drawn`);
  const size = NAVY_YARD_SIZES[slug] ?? 1;
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh) meshes.push(o);
  });
  const flat = [];
  for (const mesh of meshes) {
    mesh.geometry = bakeTransform(mesh.geometry.clone(), mesh.matrixWorld);
    flat.push(mesh);
  }
  for (const mesh of flat) {
    mesh.removeFromParent();
    mesh.position.set(0, 0, 0);
    mesh.quaternion.identity();
    mesh.scale.set(1, 1, 1);
  }
  root.clear();
  root.rotation.set(0, 0, 0);
  root.add(...flat);
  root.updateMatrixWorld(true);

  const materials = new Set(
    flat.flatMap((m) => (Array.isArray(m.material) ? m.material : [m.material]))
  );
  const load = async (name) => {
    const texture = await new TextureLoader().loadAsync(urlOf(name)).catch(() => null);
    if (texture === null) return null;
    texture.name = `navy-surface-${name}`;
    texture.colorSpace = NoColorSpace;
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.magFilter = LinearFilter;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.anisotropy = anisotropy;
    texture.flipY = false;
    return texture;
  };
  const worn = [];
  const missing = [];
  for (const material of materials) {
    const drawn = scales[material.name];
    // A material that brings a normal map of its own keeps it, as in the game.
    if (drawn === undefined || !material.isMeshStandardMaterial || material.normalMap) continue;
    const scale = { ...drawn, tileM: drawn.tileM * size };
    // Two finishes may share one image (navySurfaces.ts), so its name is the scale's to give.
    const name = `${navy}-${scale.image ?? material.name}`;
    const texture = await load(name);
    const abeam = scale.abeamMean === undefined ? null : await load(`${name}-abeam`);
    if (texture === null || (abeam === null && scale.abeamMean !== undefined)) {
      missing.push(texture === null ? name : `${name}-abeam`);
      continue;
    }
    if (!installNavySurface(material, { name, texture, abeam, scale }, 1)) continue;
    worn.push(material.name);
  }
  const edged = [];
  for (const material of materials) {
    const line = NAVY_EDGES[navy]?.[material.name];
    if (line === undefined) continue;
    const edge = { ...line, halfM: line.halfM * size };
    // After the surface, as the client installs them, so the two chain alike.
    if (!installGroundEdge(material, edge, 1)) continue;
    edged.push(material.name);
    for (const mesh of flat)
      if (mesh.material === material) mesh.geometry = groundEdges(mesh.geometry, edge);
  }
  return { worn, missing, edged };
}
