// What the strip gives up in a short window (docs/ui-ux.md §12.5, "What stands on the
// glass"): one crop of it a width and navy, and on the console the step each took and the
// width under which it takes each, then the least it stands clear in. A late match's
// figures with the alert up at every width; the same with a quiet fleet, whose plant says a
// shorter word and changes nothing that stands; then the middle game's and the opening's.
// One match wears each navy's dress in turn, and the figures are set in each snapshot the
// page receives.
const LATE = { nodules: 3260, crystal: 840, berths: [44, 48], draw: [22, 24], tracked: 4 };
const STATES = {
  late: LATE,
  quiet: { ...LATE, peak: 40 },
  middle: { nodules: 1840, crystal: 260, berths: [18, 32], draw: [14, 10], tracked: 0 },
  opening: { nodules: 700, crystal: 0, berths: [4, 24], draw: [6, 4], tracked: 0 },
};
const WINDOWS = [
  [1920, 1080, ['late']],
  [1440, 900, ['late', 'quiet', 'middle']],
  [1366, 768, ['late', 'quiet']],
  [1280, 720, ['late', 'quiet']],
  [1024, 768, ['late', 'opening']],
];
const NAVIES = ['Consortium', 'Commune', 'Directorate', 'Knights'];

export default async ({ page }) => {
  await page.waitForTimeout(2500);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const { applySnapshot, stripStage } = EchoRenderer.prototype;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.stripChart = this;
      const s = window.stripState;
      if (!s) return applySnapshot.call(this, snapshot);
      const [capacity, demand] = s.draw;
      return applySnapshot.call(this, {
        ...snapshot,
        peakSig: s.peak ?? snapshot.peakSig,
        units: snapshot.units.map((unit) => ({ ...unit, sig: Math.min(unit.sig, s.peak ?? 100) })),
        nodules: s.nodules,
        crystal: s.crystal,
        berths: { used: s.berths[0], granted: s.berths[1] },
        draw: { capacity, demand, satisfaction: Math.min(1, capacity / demand) },
        exposure: { ...snapshot.exposure, tier: s.tracked ? 4 : 0, trackedCount: s.tracked },
      });
    };
    EchoRenderer.prototype.stripStage = function (width, ...rest) {
      const step = stripStage.call(this, width, ...rest);
      // Measured as `stripStage` measures: the word at its longest, but for two steps.
      const needs = Array.from({ length: 10 }, (_, k) =>
        Math.ceil(this.stripNeeds(k, ...rest, k !== 1 && k !== 2))
      );
      window.stripTook = { step, needs };
      return step;
    };
  });
  const took = [];
  for (const [width, height, states] of WINDOWS) {
    await page.setViewportSize({ width, height });
    for (const state of states) {
      for (const [faction, navy] of NAVIES.entries()) {
        await page.evaluate(
          ([s, f]) => {
            window.stripState = s;
            window.stripChart?.setIdentity(0, f);
          },
          [STATES[state], faction]
        );
        await page.waitForTimeout(500);
        await page.screenshot({
          path: `${process.env.CROPS ?? '.'}/${width}-${state}-${navy}.png`,
          clip: { x: 0, y: 0, width, height: 72 },
        });
        // Read after the crop, which waits for the frame it shows.
        const { step, needs } = await page.evaluate(() => window.stripTook);
        took.push([width, state, navy, `step ${step}`, `needs ${needs.join(' ')}`]);
      }
    }
  }
  for (const row of took) console.log(row.join(' | '));
};
