// #2234 evidence, a drive.mjs --steps module: the opening fleet is sent to the middle of
// the Ventfront Divide's north vent, which wakes 48 s into the match and goes off at 73 s.
// What is waited for is each row in turn, since the log is DOM, and then the frame.
//
//   VIEW_W=1280 VIEW_H=760 VIEW_DPR=2 SETTINGS_JSON='{"graphicsQuality":"low"}' \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 1 \
//     --url 'http://localhost:5173/?map=ventfront-divide' \
//     --steps docs/screenshots/issue-2234/vent.mjs
//
// Low quality, and the camera at home but for the first frame: a software rasteriser takes
// seconds over a frame of the vents. At home it is out of earshot of both of them.
const C = { x: 640, y: 380 };
const VENT = { x: 4000, z: 3100 };
const HOME = { x: 1200, z: 6800 };
const ROWS = {
  waking: ' over a waking vent',
  caught: ' caught in an eruption',
  lost: ' lost — eruption',
};

export default async ({ page, shot }) => {
  const look = ({ x, z }, distance, pitchDeg) =>
    page.evaluate(
      ([x, z, distance, pitchDeg]) =>
        window.__perspectiveCamera(x, z, distance, { pitchDeg, focusDepthM: null }),
      [x, z, distance, pitchDeg]
    );
  const rows = () =>
    page.$$eval('.contact-log-row', (found) => found.map((row) => row.textContent));

  await page.waitForTimeout(3000);
  await page.mouse.move(C.x - 230, C.y - 110);
  await page.mouse.down();
  await page.mouse.move(C.x + 260, C.y + 130, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(400);
  await look(VENT, 1500, 70);
  await page.waitForTimeout(800);
  await page.mouse.click(C.x, C.y, { button: 'right' });
  await page.waitForTimeout(1500);
  await look(HOME, 900, 80);

  const deadline = Date.now() + 5 * 60_000;
  for (const [name, said] of Object.entries(ROWS)) {
    let row;
    while (row === undefined && Date.now() < deadline) {
      await page.waitForTimeout(120);
      row = (await rows()).findLast((text) => text.includes(said));
    }
    const { selfCues } = await page.evaluate(() => window.__audioProbe());
    console.log(row, JSON.stringify(selfCues));
    if (name === 'waking') {
      await look(VENT, 2600, 62);
      await page.waitForTimeout(1500);
    }
    // Scrolled to the row, last of all: a vent draws half the Drift, and its rows come fast.
    await page.evaluate((said) => {
      const found = [...document.querySelectorAll('.contact-log-row')];
      found.findLast((row) => row.textContent.includes(said))?.scrollIntoView({ block: 'center' });
    }, said);
    await page.waitForTimeout(100);
    await shot(name);
    if (name === 'waking') await look(HOME, 900, 80);
  }
};
