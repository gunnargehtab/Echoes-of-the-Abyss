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
 * frame (`__perspectiveHaloFrame`). A control follows: the same view with every opaque lamp drawn
 * last and every solid blended mesh taking back the marks it covers, whatever the tree under test
 * does. `hidden` counts the pixels the tree marked and the control did not: the hole. `over` counts
 * the solid draws that follow the first lamp and leave its marks, off three's own draw lists. A
 * software rasteriser drew every frame.
 */
import { writeFileSync } from 'node:fs';

/** By navy: the model, then dolly, yaw and pitch. */
const VIEWS = {
  0: [['Vent Tap', 420, 30, 35]],
  1: [['Foundry', 700, 0, 40]],
  2: [['Verger', 250, 30, 35]],
  3: [
    ['Bastion', 700, 0, 55],
    ['Reciter', 420, -90, 35],
  ],
};
const TAG = process.env.TAG ?? 'after';

async function install() {
  const source = await (await fetch('/src/game/rosterBatches.ts')).text();
  const three = await import(source.match(/from "([^"]*deps\/three\.js[^"]*)"/)[1]);
  const seen = (window.__holes = { scene: null, over: 0 });
  const isOwn = (o) => o.name.startsWith('own_');
  const wipes = (m) => m.stencilWrite && m.stencilRef === 0;
  /** Solid, and blended: a closed roof. A line blends too and hides nothing. */
  const isRoof = (o) => o.isMesh && o.material.transparent && o.material.depthWrite;
  three.Scene.prototype.onAfterRender = (renderer, scene) => {
    if (!scene.children.some((c) => c.isGroup && c.children.some(isOwn))) return;
    seen.scene = scene;
    const { opaque, transparent } = renderer.renderLists.get(scene, 0);
    const first = opaque.findIndex((d) => d.material.stencilWrite);
    if (first < 0) return;
    seen.over =
      opaque.slice(first).filter((d) => !d.material.stencilWrite).length +
      transparent.filter((d) => isRoof(d.object) && !wipes(d.material)).length;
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
      else if (isRoof(o))
        set(o.material, { stencilWrite: true, stencilRef: 0, stencilFunc, stencilZPass });
    });
    const frame = await take();
    for (const [it, was] of undo) Object.assign(it, was);
    return frame;
  };
}

/** One view's canvas, as a PNG, and its counts. */
async function read() {
  const take = window.__perspectiveHaloFrame;
  const { width, height, state, after, mask } = await take();
  const { over } = window.__holes;
  const control = await window.__holes.control(take);
  // A hauler sails on between two takes, so a pixel counts only where it holds still.
  const again = await take();
  let marked = 0;
  let hidden = 0;
  for (let i = 0; i < mask.length; i += 4) {
    if (mask[i] > 0) marked++;
    if (Math.min(mask[i], again.mask[i]) > control.mask[i]) hidden++;
  }
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const image = new ImageData(width, height);
  for (let y = 0; y < height; y++)
    image.data.set(after.subarray((height - 1 - y) * width * 4, (height - y) * width * 4), y * width * 4);
  canvas.getContext('2d').putImageData(image, 0, 0);
  return {
    png: canvas.toDataURL('image/png').split(',')[1],
    counts: { state, marked, hidden, over },
  };
}

export default async ({ page }) => {
  await page.waitForFunction(
    () => {
      const p = window.__perspectiveProbe?.();
      return p && p.structures > 1 && p.modelBacked >= p.units + p.structures && !p.programHold.holding;
    },
    null,
    { timeout: 120000 }
  );
  await page.evaluate(install);
  const own = await page.evaluate(() => window.__perspectiveLamps());
  for (const [name, distance, yawDeg, pitchDeg] of VIEWS[own.faction]) {
    const it = [...own.units, ...own.structures].find((e) => e.name === name);
    if (!it) throw new Error(`no ${name}: is staging.patch applied?`);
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
