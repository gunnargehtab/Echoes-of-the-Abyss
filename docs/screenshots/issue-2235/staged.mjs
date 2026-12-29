// The drive for stage.ts, whose header has the command: the held creatures close to, then
// from the height a player watches a fight from.
export default async ({ page, shot }) => {
  const row = page.locator('.contact-log-row:has-text("Draymaw roused")').last();
  await row.waitFor({ timeout: 60_000 });
  await row.click();
  await page.waitForTimeout(1500);
  const { focus } = await page.evaluate(() => window.__perspectiveProbe());
  console.log(await row.textContent(), JSON.stringify(focus));
  for (const [name, distance] of [
    ['close', 420],
    ['survey', 1800],
  ]) {
    await page.evaluate(
      ([x, z, distance]) =>
        window.__perspectiveCamera(x, z, distance, { pitchDeg: 62, focusDepthM: null }),
      [focus.xM - 60, focus.zM, distance]
    );
    await page.waitForTimeout(2500);
    await shot(name);
  }
};
