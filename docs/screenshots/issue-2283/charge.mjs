// #2283 evidence, a drive.mjs --steps module: the opening Harvester asked for a charge, then the
// opening fleet raised into the Shelf, where a PR-2 hull has a band below it, and asked twice.
//
//   VIEW_W=1600 VIEW_H=900 VIEW_DPR=2 SETTINGS_JSON='{"graphicsQuality":"low"}' \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> \
//     --steps docs/screenshots/issue-2283/charge.mjs
//
// Low quality, because a software rasteriser takes seconds over a frame at High.
const FROM = { x: 1010, y: 420 };
const TO = { x: 1100, y: 500 };

export default async ({ page, shot }) => {
  const press = async (code) => {
    await page.keyboard.press(code);
    await page.waitForTimeout(600);
  };
  // `C` until its refusal stands in the hint line: a slow frame can lag the press.
  const refused = async () => {
    for (let i = 0; i < 12; i++) {
      await press('KeyC');
      const text = await page.evaluate(() => window.__echoHint().text);
      if (text.startsWith('CHARGE:')) return text;
    }
    return 'never refused';
  };

  await page.waitForTimeout(4000);
  await page.mouse.move(FROM.x, FROM.y);
  await page.mouse.down();
  await page.mouse.move(TO.x, TO.y, { steps: 6 });
  await page.waitForTimeout(300);
  await page.mouse.up();
  await page.waitForTimeout(600);
  await page.mouse.move(700, 60);
  console.log('harvester |', await refused());
  await shot('harvester');

  await press('Digit0');
  await press('KeyS');
  await press('KeyS');
  await page.waitForTimeout(30_000);
  console.log('fleet, after its drop |', await refused());
  await shot('recharging');
};
