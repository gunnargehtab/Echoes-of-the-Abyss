// Hold the decorative clock 2,885 s into the authored orbits. No entity is
// moved: this is a real pass of the manta by the second near lantern.
import assert from 'node:assert/strict';

export default async ({ page, shot }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked >= 3);
  assert.equal(await page.evaluate(() => window.__perspectiveQuality('high')), 'high');
  await page.waitForFunction(() => {
    const p = window.__perspectiveProbe();
    return p.fixtureAssets['env-rim-manta'] > 0 && p.jellyLights > 0 && !p.programHold.holding;
  }, null, { timeout: 120000 });
  await page.evaluate(async () => {
    const url = performance.getEntriesByType('resource').find(
      (r) => new URL(r.name).pathname.endsWith('/game/environmentLayer.ts')
    ).name;
    const { EnvironmentLayer } = await import(url);
    const tick = EnvironmentLayer.prototype.tick;
    EnvironmentLayer.prototype.tick = function (now, reach) {
      // Camera sway and snow remain held. Only the decorative layer is sampled mid-orbit.
      this.setReducedMotion(false);
      tick.call(this, 2885000, reach, 2885000);
    };
    window.__perspectiveCamera(391, 2064, 105, 65, 12, 166);
  });
  await page.waitForTimeout(1200);
  await shot('high-manta');
};
