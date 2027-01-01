// #2494 evidence, a drive.mjs --steps module. The opening fleet's three guns lay until the
// Consortium's 12 mines are out. `M` is refused during a lay, and again at the cap.
//
//   VIEW_W=1280 VIEW_H=720 node .claude/skills/run-game/scripts/drive.mjs \
//     --out <dir> --steps docs/screenshots/issue-2494/mine.mjs
//
// The frame is cut to the console. Only the cap has one: a 3 s lay is over before a software
// rasteriser hands a screenshot back, so its refusal is read off the hint line and printed.
export default async ({ page, shot }) => {
  const refused = async (words) => {
    for (let i = 0; i < 90; i++) {
      await page.keyboard.press('KeyM');
      await page.waitForTimeout(300);
      const text = await page.evaluate(() => window.__echoHint().text);
      if (text.includes(words)) return text;
    }
    return `never said "${words}"`;
  };

  await page.keyboard.press('Digit0');
  await page.mouse.move(700, 60);
  await page.waitForTimeout(1500);
  console.log('during a lay |', await refused('still laying'));
  console.log('at the cap |', await refused('at your limit'));
  await page.keyboard.press('KeyM');
  await shot('cap');
};
