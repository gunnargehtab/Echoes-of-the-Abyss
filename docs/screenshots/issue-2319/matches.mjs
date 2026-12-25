/**
 * What a frame at Low would draw in a match nobody staged: four computer commanders on Ventfront,
 * no screen, each seat's own snapshot read at every Echo tick (#2319).
 *
 *   cd packages/frontend && node --import tsx --import ./test/support/viteAssets.mjs \
 *     ../../docs/screenshots/issue-2319/finishes.mjs /tmp/calls.json
 *   cd ../backend && for seed in 1 2 3 4 5 6 7 8; do echo $seed; done | xargs -P 4 -n 1 node \
 *     --import tsx ../../docs/screenshots/issue-2319/matches.mjs /tmp/calls.json
 *
 * A model is a call a finish however many hulls wear it, so a seat asks for each kind it has in the
 * water, each kind of yard commissioned, each site under construction, and each kind of enemy hull or
 * structure it holds at Track, which the conn view draws as its model (graphics-standards.md gate 5).
 * REST is the frame's other calls: the map, the water, the props, the marks and the halo, as the
 * staged readings leave them (README.md). It counts the whole map as if seen from the survey camera,
 * so it is the most a seat could have seen. One match a process: bitecs keeps its ids for the page.
 */
import { readFileSync } from 'node:fs';
import { AiDifficulty, Faction, ResolutionTier, SIM } from '../../../packages/shared/dist/index.js';
import { AiSeat, briefingFor } from '../../../packages/backend/src/ai/seat.ts';
import { mapById } from '../../../packages/backend/src/sim/maps/index.ts';
import { Match } from '../../../packages/backend/src/sim/match.ts';

const REST = 44;
const MINUTES = 25;
const [file, given] = process.argv.slice(2);
const calls = JSON.parse(readFileSync(file, 'utf8'));
const seed = Number(given);
// The seating turns with the seed, since the corner a navy starts in tells on its match.
const navies = [0, 1, 2, 3].map((slot) => (slot + seed) % 4);
const match = new Match(mapById('ventfront-divide'), { seed: 4000 + seed, fauna: true });
const seats = navies.map((faction, slot) => {
  match.addPlayer(slot, faction);
  return new AiSeat(match, briefingFor(match, slot, faction, AiDifficulty.Veteran));
});
const most = navies.map(() => ({ own: 0, frame: 0, ticks: 0, over150: 0 }));

for (let tick = 0; tick < MINUTES * 60 * SIM.TICK_HZ && match.result === null; tick++) {
  const snapshots = match.update(1000 / SIM.TICK_HZ);
  if (snapshots === null) continue;
  for (const seat of seats) {
    const own = snapshots.get(seat.slot);
    if (own === undefined) continue;
    seat.observe(own);
    const [mine, theirs, navy] = [new Set(), new Set(), navies[seat.slot]];
    for (const { kind } of own.units) mine.add(`unit:${kind}:${navy}`);
    const stands = own.structures.filter(({ buildProgress }) => buildProgress >= 1);
    for (const { kind } of stands) mine.add(`structure:${kind}:${navy}`);
    for (const { tier, kind, structure, faction } of own.contacts) {
      if (tier !== ResolutionTier.Track || faction === undefined) continue;
      if (structure !== undefined) theirs.add(`structure:${structure}:${faction}`);
      else if (kind !== undefined) theirs.add(`unit:${kind}:${faction}`);
    }
    const ask = (keys) => [...keys].reduce((sum, key) => sum + calls[key], 0);
    const row = most[seat.slot];
    const [fleet, tracks] = [ask(mine), ask(theirs)];
    const frame = REST + fleet + tracks + (own.structures.length - stands.length);
    row.own = Math.max(row.own, fleet);
    row.ticks++;
    if (frame > 150) row.over150++;
    if (frame > row.frame) Object.assign(row, { frame, tracks, trackedKinds: theirs.size });
  }
}
for (const [slot, { own, frame, tracks, trackedKinds, ticks, over150 }] of most.entries()) {
  const share = `${((100 * over150) / ticks).toFixed(1)} %`;
  console.log(
    `${4000 + seed} ${Faction[navies[slot]]}: own models ${own} at most; dearest frame ${frame}, ${tracks} of it ${trackedKinds} tracked kinds; over 150 for ${share} of the match`
  );
}
