/**
 * What a frame at Low would draw in a match nobody staged: four computer commanders on Ventfront,
 * no screen, each seat's own snapshot read at every Echo tick (#2319).
 *
 *   cd packages/frontend && node --import tsx --import ./test/support/viteAssets.mjs \
 *     ../../docs/screenshots/issue-2319/finishes.mjs /tmp/costs.json
 *   cd ../backend && for seed in 1 2 3 4 5 6 7 8; do echo $seed; done | xargs -P 4 -n 1 node \
 *     --import tsx ../../docs/screenshots/issue-2319/matches.mjs /tmp/costs.json
 *
 * A model is a call a finish however many hulls wear it, and its triangles for each. So a seat asks
 * for what it has in the water, each yard commissioned, and each enemy hull or structure it holds at
 * Track or held one Echo pass before: the conn view draws a track as its model for two
 * (graphics-standards.md gate 5). A site under construction is two calls, a flat sprite drawn back and
 * front. REST is the frame's others: the map, the water, the props, the marks and the halo, as the
 * staged readings leave them (README.md). It counts the whole map as if seen from the survey camera,
 * and leaves out a fight's own calls, twelve at most, and a working Harvester's two. One match a
 * process: bitecs keeps its ids for the page.
 */
import { readFileSync } from 'node:fs';
import { AiDifficulty, Faction, ResolutionTier, SIM } from '../../../packages/shared/dist/index.js';
import { AiSeat, briefingFor } from '../../../packages/backend/src/ai/seat.ts';
import { mapById } from '../../../packages/backend/src/sim/maps/index.ts';
import { Match } from '../../../packages/backend/src/sim/match.ts';

const REST = { calls: 44, triangles: 152_000 };
const MINUTES = 25;
const [file, given] = process.argv.slice(2);
const costs = JSON.parse(readFileSync(file, 'utf8'));
const seed = Number(given);
// The seating turns with the seed, since the corner a navy starts in tells on its match.
const navies = [0, 1, 2, 3].map((slot) => (slot + seed) % 4);
const match = new Match(mapById('ventfront-divide'), { seed: 4000 + seed, fauna: true });
const seats = navies.map((faction, slot) => {
  match.addPlayer(slot, faction);
  return new AiSeat(match, briefingFor(match, slot, faction, AiDifficulty.Veteran));
});
const most = navies.map(() => ({ own: 0, frame: 0, heaviest: 0, ticks: 0, over150: 0, last: [] }));
// A call a finish of each kind, and the triangles of every model.
const calls = (keys) => [...new Set(keys)].reduce((sum, key) => sum + costs[key].calls, 0);
const triangles = (keys) => keys.reduce((sum, key) => sum + costs[key].triangles, 0);

for (let tick = 0; tick < MINUTES * 60 * SIM.TICK_HZ && match.result === null; tick++) {
  const snapshots = match.update(1000 / SIM.TICK_HZ);
  if (snapshots === null) continue;
  for (const seat of seats) {
    const own = snapshots.get(seat.slot);
    if (own === undefined) continue;
    seat.observe(own);
    const [navy, row] = [navies[seat.slot], most[seat.slot]];
    const stands = own.structures.filter(({ buildProgress }) => buildProgress >= 1);
    const mine = [
      ...own.units.map(({ kind }) => `unit:${kind}:${navy}`),
      ...stands.map(({ kind }) => `structure:${kind}:${navy}`),
    ];
    const heard = [];
    for (const { id, tier, kind, structure, faction } of own.contacts) {
      if (tier !== ResolutionTier.Track || faction === undefined) continue;
      if (structure !== undefined) heard.push([id, `structure:${structure}:${faction}`]);
      else if (kind !== undefined) heard.push([id, `unit:${kind}:${faction}`]);
    }
    const theirs = [...new Map([...row.last, ...heard]).values()];
    row.last = heard;
    const [fleet, tracks] = [calls(mine), calls(theirs)];
    const sites = 2 * (own.structures.length - stands.length);
    const frame = REST.calls + fleet + tracks + sites;
    row.heaviest = Math.max(row.heaviest, REST.triangles + triangles(mine) + triangles(theirs));
    row.own = Math.max(row.own, fleet);
    row.ticks++;
    if (frame > 150) row.over150++;
    const trackedKinds = new Set(theirs).size;
    if (frame > row.frame) Object.assign(row, { frame, tracks, trackedKinds });
  }
}
for (const [slot, row] of most.entries()) {
  const { own, frame, tracks, trackedKinds, heaviest, ticks, over150 } = row;
  const share = `${((100 * over150) / ticks).toFixed(1)} %`;
  console.log(
    `${4000 + seed} ${Faction[navies[slot]]}: own models ${own} at most; dearest frame ${frame}, ${tracks} of it ${trackedKinds} tracked kinds; over 150 for ${share} of the match; ${heaviest} triangles at most`
  );
}
