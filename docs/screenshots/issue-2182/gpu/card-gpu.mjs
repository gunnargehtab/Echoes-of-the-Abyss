// A card's steps module, `CARD` (`card.mjs` by default), on a real GPU: it names the
// rasteriser, refuses a software one, and keeps the reading beside the crops, so a frame
// says what drew it and at which quality.
import { writeFileSync } from 'node:fs';

const { default: card } = await import(`../${process.env.CARD ?? 'card.mjs'}`);

export default async (ctx) => {
  const { page } = ctx;
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3, null, {
    timeout: 120000,
  });
  const drew = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { renderer, width: innerWidth, height: innerHeight, dpr: devicePixelRatio };
  });
  console.log('renderer:', drew.renderer);
  if (/swiftshader|llvmpipe|software|basic render/i.test(drew.renderer)) {
    throw new Error('a software rasteriser drew this: not evidence for acceptance');
  }
  await card(ctx);
  const { drawn } = await page.evaluate(() => window.__perspectiveProbe().graphicsQuality);
  console.log('quality:', drawn);
  writeFileSync(`${process.env.CROPS}/reading.json`, JSON.stringify({ ...drew, drawn }, null, 2));
};
