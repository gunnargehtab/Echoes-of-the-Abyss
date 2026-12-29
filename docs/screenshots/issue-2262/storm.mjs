// #2262 evidence, a drive.mjs --steps module: the opening fleet is sent into the storm in the
// corner nearest its base on the Abyssal Rift Corridor. What is waited for is each row in
// turn, since the log is DOM, and then the frame. That storm first gathers at about 0:29 and has
// subsided by 1:19, so the fleet goes in behind it, and is there when it gathers again at about 2:59.
//
//   VIEW_W=1280 VIEW_H=760 VIEW_DPR=2 SETTINGS_JSON='{"graphicsQuality":"low"}' \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 1 \
//     --url 'http://localhost:5173/?map=abyssal-rift-corridor' \
//     --steps docs/screenshots/issue-2262/storm.mjs
//
// Low quality, because a software rasteriser takes seconds over a frame at High.
const C = { x: 640, y: 380 };
const STORM = { x: 600, z: 600 };
const ROWS = { gathering: ' in a gathering storm', caught: ' caught in a storm' };

export default async ({ page, shot }) => {
  const look = ({ x, z }, distance, pitchDeg) =>
    page.evaluate(
      ([x, z, distance, pitchDeg]) =>
        window.__perspectiveCamera(x, z, distance, { pitchDeg, focusDepthM: null }),
      [x, z, distance, pitchDeg]
    );
  const rows = () =>
    page.$$eval('.contact-log-row', (found) => found.map((row) => row.textContent));

  await page.waitForTimeout(85_000);
  await page.mouse.move(C.x - 230, C.y - 110);
  await page.mouse.down();
  await page.mouse.move(C.x + 260, C.y + 130, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await look(STORM, 1500, 70);
  await page.waitForTimeout(800);
  await page.mouse.click(C.x, C.y, { button: 'right' });
  await page.waitForTimeout(1000);

  const deadline = Date.now() + 4 * 60_000;
  for (const [name, said] of Object.entries(ROWS)) {
    let row;
    while (row === undefined && Date.now() < deadline) {
      await page.waitForTimeout(120);
      row = (await rows()).findLast((text) => text.includes(said));
    }
    const { selfCues } = await page.evaluate(() => window.__audioProbe());
    console.log(name, '|', row, JSON.stringify(selfCues));
    await look(STORM, 2600, 62);
    await page.waitForTimeout(1500);
    await page.evaluate((said) => {
      const found = [...document.querySelectorAll('.contact-log-row')];
      found.findLast((row) => row.textContent.includes(said))?.scrollIntoView({ block: 'center' });
    }, said);
    await page.waitForTimeout(100);
    await shot(name);
  }
};
