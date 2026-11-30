// run-game steps. Reduced motion holds each body at its authored starting phase.
// Order the same scout on main and the branch; never move a lantern for the picture.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const goal = { x: 328, z: 2048, depth: 190 };
const bell = { x: 319, z: 2041, depth: 190 };
const camera = (page, x, z, distance, yawDeg, pitchDeg, focusDepthM) =>
  page.evaluate((a) => window.__perspectiveCamera(...a), [
    x, z, distance, { yawDeg, pitchDeg, focusDepthM },
  ]);
const units = (page) => page.evaluate(() => window.__perspectiveLamps().units);

export default async ({ page, shot }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3);
  assert.equal(await page.evaluate(() => window.__perspectiveQuality('high')), 'high');
  await page.waitForFunction(() => {
    const p = window.__perspectiveProbe();
    return p.jellyLights > 0 && p.farLanterns > 0 && !p.programHold.holding;
  }, null, { timeout: 120000 });
  const scout = (await units(page)).find((u) => u.name === 'Light Scout');
  assert.equal(scout.depthM, 300);
  await camera(page, scout.xM, scout.zM, 350, 0, 55, scout.depthM);
  await page.waitForTimeout(500);
  const { screen } = (await units(page)).find((u) => u.id === scout.id);
  await page.mouse.click((screen.x0 + screen.x1) / 2, (screen.y0 + screen.y1) / 2);
  await page.getByRole('button', { name: 'MOVE 3D', exact: true }).click();
  await page.getByLabel('Map x (m)').fill(String(goal.x));
  await page.getByLabel('Map y (m)').fill(String(goal.z));
  await page.getByRole('button', { name: 'PIN POSITION' }).focus();
  await page.keyboard.press('Space');
  await page.getByLabel('Destination depth (m)').fill(String(goal.depth));
  await page.getByRole('button', { name: 'CONFIRM' }).click();
  await page.waitForFunction(({ id, goal }) => {
    const u = window.__perspectiveLamps().units.find((u) => u.id === id);
    return u && u.sig === 6 && Math.hypot(u.xM - goal.x, u.zM - goal.z) < 6 &&
      Math.abs(u.depthM - goal.depth) < 2;
  }, { id: scout.id, goal }, { timeout: 90000 });

  // Look back at the illuminated flank rather than through it from the dark side.
  await camera(page, goal.x, goal.z, 190, -100, 8, goal.depth);
  await page.waitForTimeout(1200);
  const hull = (await units(page)).find((u) => u.id === scout.id);
  const { xM, zM, depthM, sig, screen: box } = hull;
  const rangeM = Math.hypot(xM - bell.x, zM - bell.z, depthM - bell.depth);
  assert.ok(rangeM < 30, `scout is ${rangeM} m from the held bell`);
  const dir = dirname(await shot('high-reach'));
  writeFileSync(join(dir, 'reach.json'), JSON.stringify({ bell, goal, xM, zM, depthM, sig, rangeM, box }, null, 2) + '\n');
};
