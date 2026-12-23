// Which part of the glass costs what, at Home with a pair in hand: the panes as built, then
// with one part of them switched off by a style sheet at a time, read in one page. The GPU time
// is the conn view's own query; the frame's interval, unpaced, is the whole page's, the
// browser's compositor in it, which is where a backdrop filter is drawn.
import { writeFileSync } from 'node:fs';
import { aim, hold, middle, pair } from './hold.mjs';

const OFF = 'backdrop-filter:none!important';
const MODES = [
  ['as built', ''],
  ['no bend', '.glass-lens{backdrop-filter:blur(.6px) saturate(1.7) brightness(1.08)!important}'],
  ['no lens', `.glass-lens{${OFF}}`],
  ['no frost', `.glass-field{${OFF}}`],
  ['no lens, no frost', `.glass-lens,.glass-field{${OFF}}`],
  ['no cap', '.glass-cap{display:none!important}'],
  ['no glass', '.glass-pane{display:none!important}'],
  ['as built, again', ''],
];

export default async ({ page }) => {
  await hold(page);
  await page.mouse.move(960, 500);
  await pair(page);
  await aim(page, await middle(page), 6000, 0, 55);
  await page.waitForFunction(() => !window.__perspectiveProbe().programHold.holding);
  await page.waitForTimeout(4000);
  await page.evaluate(() => document.head.append((window.__split = document.createElement('style'))));
  const rows = [];
  for (const [name, css] of MODES) {
    await page.evaluate((text) => (window.__split.textContent = text), css);
    await page.waitForTimeout(700);
    await page.evaluate((label) => window.__perspectiveStation(label), name);
    await page.waitForFunction(
      () => {
        const p = window.__perspectiveProbe();
        return p.stationFrames >= 240 && p.gpuFrames >= 120;
      },
      null,
      { timeout: 60000 }
    );
    const p = await page.evaluate(() => window.__perspectiveProbe());
    const { avgFrameMs, worstFrameMs, avgGpuMs, avgConnMs, avgOverlayMs } = p;
    rows.push({ name, avgFrameMs, worstFrameMs, avgGpuMs, avgConnMs, avgOverlayMs });
    console.log(JSON.stringify(rows.at(-1)));
  }
  const panes = await page.evaluate(() =>
    [...document.querySelectorAll('.glass-pane')].map((pane) => {
      const { width, height } = pane.getBoundingClientRect();
      return Math.round(width * height);
    })
  );
  const record = { unpaced: process.env.UNPACED === '1', panes, rows };
  writeFileSync(`${process.env.CROPS}/split.json`, `${JSON.stringify(record, null, 2)}\n`);
};
