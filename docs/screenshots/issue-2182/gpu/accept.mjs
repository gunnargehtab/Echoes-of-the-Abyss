// #2182's frames for acceptance: Home, Close and Survey with a pair in hand, then the pair
// silent and an attack-move armed at Home, HUD on. BARE=1 adds the same three cameras with the
// HUD hidden and the snow and fog off, the control that the world under the glass is unmoved.
// The fleet's middle drifts with the harvester, so the control stands on the nearest 200 m.
import { writeFileSync } from 'node:fs';
import { aim, hold, middle, pair } from './hold.mjs';

const CAMERAS = [
  ['home', 6000, 55],
  ['close', 1800, 55],
  ['survey', 18000, 88],
];

export default async ({ page, shot }) => {
  await hold(page);
  const renderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  });
  if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) {
    throw new Error('a software rasteriser drew this: not evidence for acceptance');
  }
  await page.mouse.move(960, 500);
  const at = await middle(page);
  await pair(page);
  const readings = [];
  const take = async (name) => {
    await page.waitForTimeout(1500);
    const file = await shot(name);
    const p = await page.evaluate(() => window.__perspectiveProbe());
    const { drawCalls, triangles, graphicsQuality } = p;
    readings.push({ name, quality: graphicsQuality.drawn, drawCalls, triangles });
    return file;
  };
  for (const [name, distance, pitch] of CAMERAS) {
    await aim(page, at, distance, 0, pitch);
    await take(name);
  }
  await aim(page, at, 6000, 0, 55);
  await page.keyboard.press('Space');
  await take('silent');
  await page.keyboard.press('KeyW');
  await take('armed');
  if (process.env.BARE === '1') {
    await page.keyboard.press('Escape');
    await page.keyboard.press('Space');
    await page.evaluate(async () => {
      (await import('/src/settings/store.ts')).saveSettings({ waterDensity: 0 });
      const [world, ...over] = document.querySelectorAll('canvas');
      for (const canvas of over) canvas.style.visibility = 'hidden';
      for (const el of document.body.querySelectorAll('*'))
        if (el !== world && !el.contains(world) && el.tagName !== 'CANVAS')
          el.style.visibility = 'hidden';
    });
    const pinned = { x: Math.round(at.x / 200) * 200, z: Math.round(at.z / 200) * 200 };
    console.log(`bare: ${JSON.stringify(pinned)}`);
    for (const [name, distance, pitch] of CAMERAS) {
      await aim(page, pinned, distance, 0, pitch);
      await take(`bare-${name}`);
    }
  }
  const record = { renderer, readings };
  writeFileSync(`${process.env.CROPS}/reading.json`, `${JSON.stringify(record, null, 2)}\n`);
  console.log(JSON.stringify(readings));
};
