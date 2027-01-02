/**
 * The prologue on both of `MatchRoom`'s hosts (#2515): `soloRoom.test.ts` says
 * why, and `support/soloPair.ts` why it is a file of its own.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CLIENT_MSG, MatchPhase, PROLOGUE_SORROWGATE_HEADER, SERVER_MSG } from '@echoes/shared';
import { Pair, seeded } from './support/soloPair.ts';

describe('one mission on two hosts', () => {
  it('sends a player the same mission, to its end and into another attempt', async () => {
    await seeded(async () => {
      const pair = await Pair.join({ missionId: PROLOGUE_SORROWGATE_HEADER.id });
      try {
        // A mission has no lobby to ready in: it starts as its player sits down.
        assert.equal(pair.phase, MatchPhase.Playing);
        pair.play(10);
        const hulls = pair.snapshot!.units.map((unit) => unit.id);
        await pair.order(CLIENT_MSG.silent, { unitIds: hulls, active: true });
        await pair.order(CLIENT_MSG.depth, { unitIds: hulls, depth: -50, relative: true });
        for (let minutes = 0; minutes < 40 && pair.phase === MatchPhase.Playing; minutes++) {
          pair.play(60);
        }
        assert.equal(pair.phase, MatchPhase.Ended, 'the prologue came to its end');
        assert.equal(pair.agreed.get(SERVER_MSG.missionOver), 1);
        assert.ok(pair.agreed.get(SERVER_MSG.mission)! > 1, 'its orders moved');
        assert.ok(pair.agreed.get(SERVER_MSG.missionLine)! > 1, 'and somebody spoke');
        await pair.order(CLIENT_MSG.ready, { ready: true });
        pair.play(5);
        assert.equal(pair.phase, MatchPhase.Playing);
      } finally {
        await pair.end();
      }
    });
  });
});
