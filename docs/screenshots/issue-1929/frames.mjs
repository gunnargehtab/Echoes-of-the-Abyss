// Use #1799's fixed stations, the existing cast/timing harness and its Home-to-Close
// clip. Only the extra dock camera and this read of the staged source are #1929's.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export default async (ctx) => {
  process.env.HULLS = '3';
  process.env.MODELS = '4';
  process.env.POSE ??= 'dock,860,1960,310,15,18,540';
  process.env.FRAMES ??= 'home,close,low,survey,dock';
  const expected = Number(process.env.EXPECT_WORK ?? 1);
  assert.ok(expected === 0 || expected === 1, 'EXPECT_WORK=0 on the base, 1 on the branch');
  // POSE is read when the module loads.
  const { default: capture } = await import('../issue-1928/frames.mjs');
  const stations = [];
  await capture({
    ...ctx,
    shot: async (label) => {
      const { count, lights, structures } = await ctx.page.evaluate(() => ({
        count: window.__perspectiveProbe().graphicsQuality.searchlights,
        lights: window.__perspectiveSearchlights().lights,
        structures: window.__perspectiveLamps().structures.map(({ id, name, sig, screen }) => ({
          id, name, sig, screen,
        })),
      }));
      const low = label.startsWith('low-');
      const work = lights.filter((beam) => beam.lamp === 'work');
      assert.equal(structures.length, 1, 'apply the Bastion staging patch to both revisions');
      assert.equal(structures[0].name, 'Bastion');
      assert.equal(work.length, low ? 0 : expected, `${label}: unexpected fixture count`);
      // The four fleet lamps are the same in both revisions; the dock replaces none.
      assert.equal(count, low ? 0 : 4 + expected, `${label}: other beams changed`);
      if (!low) {
        assert.deepEqual(lights.filter((beam) => beam.hull !== undefined).map((beam) => beam.lamp),
          ['bow', 'bow', 'mast', 'mast']);
      }
      if (work.length) assert.equal(work[0].structure, structures[0].id);
      const file = await ctx.shot(label);
      stations.push({ label, count, structures, work });
      writeFileSync(join(dirname(file), 'fixtures.json'), JSON.stringify(stations, null, 2) + '\n');
      return file;
    },
  });
};
