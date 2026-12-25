/**
 * #2321's frames: the models whose lamps something hides most, held at SIG 80 in the live client.
 *
 *   git apply docs/screenshots/issue-2321/staging.patch     # never committed: -R takes it off
 *   .claude/skills/run-game/scripts/dev.sh start
 *   TAG=after OUT_DIR=<dir> REDUCED_MOTION=1 VIEW_DPR=1.5 \
 *     SETTINGS_JSON='{"graphicsQuality":"low"}' \
 *     node .claude/skills/run-game/scripts/drive.mjs --faction 3 --out <dir> \
 *     --url 'http://localhost:5173/?map=ventfront-divide' \
 *     --steps docs/screenshots/issue-2321/capture.mjs
 *
 * `--faction` picks the navy and so the models (`VIEWS`), and `TAG` names the frames. The before
 * frames are the same run with `packages/frontend/src/game/` as `main` had it. Start the servers
 * again before each run: a page that has closed keeps its seat for 90 s, and the server refuses a
 * third match to one connection.
 *
 * Each view is the conn canvas after the halo and the mask of what the halo skips, both of one
 * frame (`__perspectiveHaloFrame`). A control is taken before it and after it: the same view with
 * every opaque lamp drawn last, and every closed roof, and every undimmed sprite where it is at
 * half strength or more, taking back the marks it covers, whatever the tree under test does.
 * `hidden` counts the pixels the tree marked and the control did not: the hole. `lost` counts the
 * other way about, a lamp that shows and has no mark. Neither counts a lamp under way, which sails
 * on between two takes; `marked` is the one frame's, and does. `over` counts the draws that hide
 * what they cover, follow the first lamp and leave its marks, off three's own draw lists; before
 * the fix it goes by the order the models loaded in, so it differs from run to run. A software
 * rasteriser drew every frame.
 *
 * The Light Scout's view refuses that hull's model and reloads the page, which takes its seat back,
 * so the scout stays the flat sprite a hull wears without its model. The drive then ends on the
 * refused file, a console error of its own.
 */
import { writeFileSync } from 'node:fs';

/** By navy: the model, then dolly, yaw and pitch, and the model file to refuse, if any. */
const VIEWS = {
  0: [['Vent Tap', 420, 30, 35]],
  1: [['Foundry', 700, 0, 40]],
  2: [['Verger', 250, 30, 35]],
  3: [
    ['Bastion', 700, 0, 55],
    ['Reciter', 420, -90, 35],
    ['Light Scout', 250, 0, 45, 'light-scout-hadron'],
  ],
};
const TAG = process.env.TAG ?? 'after';

async function install() {
  const source = await (await fetch('/src/game/rosterBatches.ts')).text();
  const three = await import(source.match(/from "([^"]*deps\/three\.js[^"]*)"/)[1]);
  const seen = (window.__holes = { scene: null, over: 0 });
  const isOwn = (o) => o.name.startsWith('own_');
  const wipes = (m) => m.stencilWrite && m.stencilRef === 0;
  /** Blended, and hiding what it covers: a closed roof, or a hull's flat sprite undimmed. */
  const hides = ({ isMesh, isInstancedMesh, geometry, material: m }) =>
    isMesh &&
    m.transparent &&
    (m.depthWrite ||
      (!isInstancedMesh && geometry.type === 'PlaneGeometry' && m.map !== null && m.opacity === 1));
  three.Scene.prototype.onAfterRender = (renderer, scene) => {
    if (!scene.children.some((c) => c.isGroup && c.children.some(isOwn))) return;
    seen.scene = scene;
    const { opaque, transparent } = renderer.renderLists.get(scene, 0);
    const first = opaque.findIndex((d) => d.material.stencilWrite);
    if (first < 0) return;
    seen.over =
      opaque.slice(first).filter((d) => !d.material.stencilWrite).length +
      transparent.filter((d) => hides(d.object) && !wipes(d.material)).length;
  };
  seen.control = async (take) => {
    const undo = [];
    const set = (it, values) => {
      undo.push([it, Object.fromEntries(Object.keys(values).map((k) => [k, it[k]]))]);
      Object.assign(it, values);
    };
    const { AlwaysStencilFunc: stencilFunc, ReplaceStencilOp: stencilZPass } = three;
    seen.scene.traverse((o) => {
      if (isOwn(o) && !o.material.transparent && o.material.emissive.getHex() !== 0)
        set(o, { renderOrder: 1 });
      else if (o.visible && hides(o)) {
        const alphaTest = o.material.depthWrite ? 0 : 0.5;
        const wipe = { stencilWrite: true, stencilRef: 0, stencilFunc, stencilZPass };
        set(o.material, { ...wipe, alphaTest });
        o.material.needsUpdate = true;
      }
    });
    const frame = await take();
    for (const [it, was] of undo) {
      Object.assign(it, was);
      if (it.isMaterial) it.needsUpdate = true;
    }
    return frame;
  };
}

/** One view's canvas, as a PNG, and its counts. */
async function read() {
  const take = window.__perspectiveHaloFrame;
  const { control } = window.__holes;
  // A hauler sails on between two takes, so a pixel counts only where it holds still: `hidden` in
  // the tree's takes either side of a control, `lost` in the controls either side of the tree's.
  const first = await control(take);
  const { width, height, state, after, mask } = await take();
  const { over } = window.__holes;
  const second = await control(take);
  const again = await take();
  let marked = 0;
  let hidden = 0;
  let lost = 0;
  for (let i = 0; i < mask.length; i += 4) {
    if (mask[i] > 0) marked++;
    if (Math.min(mask[i], again.mask[i]) > second.mask[i]) hidden++;
    if (Math.min(first.mask[i], second.mask[i]) > mask[i]) lost++;
  }
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const image = new ImageData(width, height);
  for (let y = 0; y < height; y++)
    image.data.set(
      after.subarray((height - 1 - y) * width * 4, (height - y) * width * 4),
      y * width * 4
    );
  canvas.getContext('2d').putImageData(image, 0, 0);
  return {
    png: canvas.toDataURL('image/png').split(',')[1],
    counts: { state, marked, hidden, lost, over },
  };
}

/** Every model drawn but those of `refused` hulls, and no program still linking. */
const ready = (page, refused = 0) =>
  page.waitForFunction(
    (sprites) => {
      const p = window.__perspectiveProbe?.();
      const all = p && p.units + p.structures;
      return p && p.structures > 1 && p.modelBacked >= all - sprites && !p.programHold.holding;
    },
    refused,
    { timeout: 120000 }
  );

export default async ({ page }) => {
  await ready(page);
  await page.evaluate(install);
  const own = await page.evaluate(() => window.__perspectiveLamps());
  for (const [name, distance, yawDeg, pitchDeg, refuse] of VIEWS[own.faction]) {
    const named = [...own.units, ...own.structures].filter((e) => e.name === name);
    if (named.length === 0) throw new Error(`no ${name}: is staging.patch applied?`);
    if (refuse) {
      await page.route(`**/${refuse}.glb*`, (route) => route.abort());
      await page.reload({ waitUntil: 'domcontentloaded' });
      await ready(page, named.length);
      await page.evaluate(install);
    }
    const [it] = named;
    await page.evaluate(
      ([x, z, d, aim]) => window.__perspectiveCamera(x, z, d, aim),
      [it.xM, it.zM, distance, { yawDeg, pitchDeg, focusDepthM: it.depthM }]
    );
    await page.waitForTimeout(1200);
    const { png, counts } = await page.evaluate(read);
    const file = `${process.env.OUT_DIR}/${TAG}-${name.toLowerCase().replace(' ', '-')}.png`;
    writeFileSync(file, Buffer.from(png, 'base64'));
    console.log(`${name} at SIG ${Math.round(it.sig)}: ${JSON.stringify(counts)} ${file}`);
  }
};
