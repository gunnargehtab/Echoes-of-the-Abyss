// #2283 evidence, a drive.mjs --steps module. The opening fleet is raised into the Shelf, where a
// PR-2 hull has a band below it. On the way up the Harvester is asked for a charge; at the top
// the fleet drops one, and is asked again.
//
//   VIEW_W=1600 VIEW_H=900 VIEW_DPR=2 SETTINGS_JSON='{"graphicsQuality":"low"}' \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> \
//     --steps docs/screenshots/issue-2283/charge.mjs
//
// Low quality, because a software rasteriser takes seconds over a frame at High. The last shot can
// still land after the 12 s recharge, and is then taken again. Both frames are cut to the console.
const HARVESTER = { x: 1066, y: 455 };
const CLIMB_MS = 32_000;

export default async ({ page, shot }) => {
  const press = async (code) => {
    await page.keyboard.press(code);
    await page.waitForTimeout(600);
  };
  const hint = () => page.evaluate(() => window.__echoHint().text);
  // `C` until its refusal stands in the hint line: a slow frame can lag the press.
  const refused = async () => {
    for (let i = 0; i < 8; i++) {
      await press('KeyC');
      const text = await hint();
      if (text.startsWith('CHARGE:')) return text;
    }
    return 'never refused';
  };

  await page.waitForTimeout(3000);
  await press('Digit0');
  await press('KeyS');
  await press('KeyS');
  const climbing = Date.now();

  // It works a field and moves a few pixels, so the click is tried along its path.
  for (const dx of [0, 12, -12, 24]) {
    await page.mouse.move(HARVESTER.x + dx, HARVESTER.y);
    await page.waitForTimeout(400);
    await page.mouse.down();
    await page.waitForTimeout(150);
    await page.mouse.up();
    await page.waitForTimeout(1200);
    if ((await hint()).startsWith('harvester')) break;
  }
  await page.mouse.move(700, 60);
  console.log('harvester |', await refused());
  await shot('harvester');

  await press('Digit0');
  await page.waitForTimeout(Math.max(0, CLIMB_MS - (Date.now() - climbing)));
  console.log('fleet, after its drop |', await refused());
  await shot('recharging');
};
