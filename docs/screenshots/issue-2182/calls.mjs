// The owner's five calls of 20 December 2026, built: a hull selected, so the
// depth readout stands in its capsule beside the round scope; silent running,
// so the keys that end it warn (CHARGE only inside its band); then a Foundry
// armed, and then an attack-move, so the hint takes its capsule for each
// prompt. Each frame also writes a crop of the console's foot.
export default async ({ page, shot }) => {
  await page.waitForTimeout(6000);
  const w = page.viewportSize().width;
  const h = page.viewportSize().height;
  // The foot of the screen: the scope, the capsules and the command card,
  // 330 px tall at 100% and as much taller as the stored UI scale makes it.
  const scale = await page.evaluate(
    () => JSON.parse(localStorage.getItem('echoes.settings') ?? '{}').uiScale ?? 1
  );
  const tall = Math.min(h, Math.round(330 * scale));
  const foot = { x: 0, y: h - tall, width: Math.min(w, 1280), height: tall };
  const crop = (name) =>
    page.screenshot({ path: `${process.env.CROPS ?? '.'}/${name}-foot.png`, clip: foot });
  // drive.mjs's own smoke picks up an escort south-west of the hub at 1,440 × 900.
  await page.mouse.click(Math.round((655 / 1440) * w), Math.round((484 / 900) * h));
  await page.waitForTimeout(1200);
  await shot('hull');
  await crop('hull');
  // Silent running: PING, ENGAGE, DIVE, MINE and CHARGE warn on their line.
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await shot('silent');
  await crop('silent');
  // A Foundry armed: its placement prompt stands in the hint's capsule.
  await page.keyboard.press('KeyF');
  await page.waitForTimeout(800);
  await shot('placing');
  await crop('placing');
  // An attack-move armed: `W` drops the placement and arms the move. The
  // capsule's room is narrower than the row's, so at a raised UI scale this is
  // the frame that shows which clause the trimmed prompt keeps.
  await page.keyboard.press('KeyW');
  await page.waitForTimeout(800);
  await shot('armed');
  await crop('armed');
  const info = await page.evaluate(() => ({
    bends: CSS.supports('backdrop-filter', 'url(#a)'),
    dress: document.querySelector('[data-dress]')?.getAttribute('data-dress') ?? null,
    panes: [...document.querySelectorAll('.glass-pane')].map((p) => {
      const r = p.getBoundingClientRect();
      return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
    }),
  }));
  console.log('GLASS', JSON.stringify(info));
};
