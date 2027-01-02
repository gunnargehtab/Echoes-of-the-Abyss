/**
 * One room, two hosts (#2515, docs/tech-stack.md "Solo play with no server").
 *
 * `MatchRoom` runs on Colyseus on the server and on a stand-in in the browser of
 * somebody playing alone. The compiler holds the stand-in to what the room calls
 * (`tsconfig.solo.json`). What it cannot see is what the calls do: a message sent
 * late, a state never patched, a step at the wrong pace. So the same skirmish is
 * played on both here, and the same mission in `soloMission.test.ts`.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AiDifficulty,
  CLIENT_MSG,
  HarvestThrottle,
  LIFECYCLE,
  MatchPhase,
  PROLOGUE_SORROWGATE_HEADER,
  SERVER_MSG,
  SIM,
} from '@echoes/shared';
import { Pair, seeded } from './support/soloPair.ts';
import { SoloWorkerRealm } from './support/soloWorker.ts';

describe('one room on two hosts', () => {
  it('sends a player the same skirmish, from the lobby to a rematch', async () => {
    await seeded(async () => {
      const pair = await Pair.join({ mapId: 'ventfront-divide', private: true });
      try {
        await pair.order(CLIENT_MSG.addAi, { difficulty: AiDifficulty.Recruit });
        await pair.order(CLIENT_MSG.addAi, { difficulty: AiDifficulty.Veteran });
        await pair.order(CLIENT_MSG.removeAi, { sessionId: 'ai:1' });
        await pair.order(CLIENT_MSG.ready, { ready: true });
        assert.equal(pair.phase, MatchPhase.Playing);
        pair.play(20);

        // The player's own hand, over the economy, the guns and the postures.
        const { units, structures } = pair.snapshot!;
        const all = units.map((unit) => unit.id);
        assert.ok(all.length > 2 && structures.length > 1, 'there is a base to command');
        await pair.order(CLIENT_MSG.throttle, {
          unitIds: all,
          throttle: HarvestThrottle.Overburden,
        });
        await pair.order(CLIENT_MSG.ping, { unitId: all[0] });
        await pair.order(CLIENT_MSG.attackMove, { unitIds: all, x: 6000, y: 6000, queued: false });
        pair.play(20);
        await pair.order(CLIENT_MSG.silent, { unitIds: all, active: true });
        // A message that fails its shape is refused by both, in silence.
        await pair.order(CLIENT_MSG.move, { unitIds: all, x: Number.NaN, y: 0 });
        pair.play(20);

        await pair.order(CLIENT_MSG.resign, {});
        pair.play(1);
        assert.equal(pair.phase, MatchPhase.Ended);
        assert.equal(pair.agreed.get(SERVER_MSG.gameOver), 1);
        await pair.order(CLIENT_MSG.ready, { ready: true });
        assert.equal(pair.phase, MatchPhase.Playing, 'the rematch is under way');
        pair.play(10);
        assert.ok(pair.agreed.get(SERVER_MSG.echo)! > 60 * SIM.ECHO_HZ);
      } finally {
        await pair.end();
      }
    });
  });
});

/** Play on a little: a step takes no more than a few ticks, however late it comes. */
function play(worker: SoloWorkerRealm, seconds: number): void {
  for (let ms = 0; ms < seconds * 1000; ms += 50) worker.advance(50);
}

/** A player alone in a mission, which starts as they sit down. */
async function alone(): Promise<SoloWorkerRealm> {
  const worker = await SoloWorkerRealm.start();
  await worker.request({
    kind: 'join',
    options: { missionId: PROLOGUE_SORROWGATE_HEADER.id },
  });
  return worker;
}

const count = (worker: SoloWorkerRealm, type: string): number =>
  worker.posted.filter((event) => event.kind === 'message' && event.type === type).length;

describe('a solo room', () => {
  it('turns away what the server does, and says whose refusal it is', async () => {
    const lost = await SoloWorkerRealm.start();
    await lost.request({ kind: 'join', options: { missionId: 'no-such-mission' } });
    assert.deepEqual(lost.posted, [
      { kind: 'refused', byRoom: false, reason: 'unknown mission: no-such-mission' },
    ]);
    // No server log has it, and the player is not shown it.
    assert.match(lost.errors.join('\n'), /onCreate[^]*unknown mission: no-such-mission/);

    // A record nobody's play could have written.
    const forged = await SoloWorkerRealm.start();
    await forged.request({
      kind: 'join',
      options: { missionId: PROLOGUE_SORROWGATE_HEADER.id, spent: [7] },
    });
    assert.deepEqual(
      forged.posted.map((event) => event.kind),
      ['refused']
    );
    assert.match(forged.errors.join('\n'), /onCreate[^]*malformed spent roster/);
  });

  it('seats one player, once', async () => {
    const worker = await alone();
    const before = worker.posted.length;
    await worker.request({ kind: 'join', options: {} });
    assert.equal(worker.posted.length, before);
  });

  it('keeps the result up for as long as the player looks at it', async () => {
    const worker = await SoloWorkerRealm.start();
    await worker.request({ kind: 'join', options: { mapId: 'ventfront-divide' } });
    await worker.request({ kind: 'order', type: CLIENT_MSG.addAi, payload: {} });
    await worker.request({ kind: 'order', type: CLIENT_MSG.ready, payload: {} });
    play(worker, 1);
    await worker.request({ kind: 'order', type: CLIENT_MSG.resign, payload: {} });
    play(worker, 1);
    assert.equal(count(worker, SERVER_MSG.gameOver), 1);

    // The server closes a room nobody rematches in, to have its place back.
    worker.advance(2 * LIFECYCLE.POST_MATCH_S * 1000);
    assert.ok(!worker.posted.some((event) => event.kind === 'closed'));
    await worker.request({ kind: 'order', type: CLIENT_MSG.ready, payload: {} });
    const before = count(worker, SERVER_MSG.echo);
    play(worker, 1);
    assert.ok(count(worker, SERVER_MSG.echo) > before, 'and a rematch is still to be had');
  });

  it('loses the one order whose handler throws, and plays on', async () => {
    const worker = await alone();
    worker.tearNextOrder('the handler tore');
    await worker.request({ kind: 'order', type: CLIENT_MSG.stop, payload: { unitIds: [] } });
    assert.match(worker.errors.join('\n'), /onMessage stop .*message dropped/);
    const before = count(worker, SERVER_MSG.echo);
    play(worker, 1);
    assert.ok(count(worker, SERVER_MSG.echo) > before);
  });

  it('ends over a step that throws, saying why, and says nothing after it', async () => {
    const worker = await alone();
    worker.advance(50);
    worker.tearNextStep('the step tore');
    worker.advance(50);
    assert.deepEqual(worker.posted.at(-1), { kind: 'closed', reason: 'the step tore' });
    const last = worker.posted.length;
    worker.advance(1000);
    await worker.request({ kind: 'order', type: CLIENT_MSG.ability, payload: {} });
    assert.equal(worker.posted.length, last);
  });

  it('says it has ended, and over what, where letting go of the match throws as well', async () => {
    const worker = await alone();
    worker.tearNextStep('the step tore');
    worker.tearDispose('and so did letting go');
    worker.advance(50);
    assert.deepEqual(worker.posted.at(-1), { kind: 'closed', reason: 'the step tore' });
    assert.match(worker.errors.at(-1)!, /onDispose .*dropped[^]*and so did letting go/);
  });
});
