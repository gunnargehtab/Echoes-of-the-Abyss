// What a cheaper bend would cost, at Home with a pair in hand. split.mjs found the bend is all
// of the glass's cost, so this keeps the glass and changes the bend alone: how many panes bend,
// and what each one's SVG filter does. Every mode starts from the panes as built.
import { writeFileSync } from 'node:fs';
import { aim, hold, middle, pair } from './hold.mjs';

const MODES = ['as built', 'one map read', 'no tone after', 'strip bends', 'console bends', 'none bends', 'as built, again'];

export default async ({ page, shot }) => {
  await hold(page);
  await page.mouse.move(960, 500);
  await pair(page);
  await aim(page, await middle(page), 6000, 0, 55);
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding);
  await page.waitForTimeout(4000);
  const panes = await page.evaluate(() => {
    window.bendPanes = [...document.querySelectorAll('.glass-pane')].map((pane) => {
      const lens = pane.querySelector('.glass-lens');
      const filter = pane.querySelector('filter[id$="-f"]');
      const box = pane.getBoundingClientRect();
      return { lens, filter, css: lens.style.backdropFilter, svg: filter.innerHTML, box };
    });
    return window.bendPanes.map(({ box }) => [box.x, box.y, box.width, box.height].map(Math.round));
  });
  const rows = [];
  for (const [i, name] of MODES.entries()) {
    await page.evaluate((mode) => {
      for (const { lens, filter, css, svg, box } of window.bendPanes) {
        const flat = css.replace(/url\([^)]*\)\s*/, '');
        const strip = box.y < 40 && box.width > 1000;
        const console_ = box.y > 860;
        let style = css;
        let body = svg;
        if (mode === 'one map read') {
          const [image, first] = [filter.querySelector('feImage'), svg.match(/scale="([\d.]+)"/)];
          body =
            image.outerHTML +
            `<feDisplacementMap in="SourceGraphic" in2="map" scale="${first[1]}" ` +
            `xChannelSelector="R" yChannelSelector="G"/>`;
        }
        if (mode === 'no tone after') style = css.match(/url\([^)]*\)/)[0];
        if (mode === 'none bends') style = flat;
        if (mode === 'strip bends' && !strip) style = flat;
        if (mode === 'console bends' && !console_) style = flat;
        if (filter.innerHTML !== body) filter.innerHTML = body;
        lens.style.backdropFilter = style;
      }
    }, name);
    await page.waitForTimeout(900);
    await page.evaluate((label) => window.__perspectiveStation(label), name);
    await page.waitForFunction(() => window.__perspectiveProbe().stationFrames >= 200, null, {
      timeout: 60000,
    });
    const { avgFrameMs, worstFrameMs, avgGpuMs } = await page.evaluate(() =>
      window.__perspectiveProbe()
    );
    rows.push({ name, avgFrameMs, worstFrameMs, avgGpuMs });
    console.log(JSON.stringify(rows.at(-1)));
    if (process.env.UNPACED !== '1') await shot(`bend-${i}`);
  }
  const record = { unpaced: process.env.UNPACED === '1', panes, rows };
  writeFileSync(`${process.env.CROPS}/bend.json`, `${JSON.stringify(record, null, 2)}\n`);
};
