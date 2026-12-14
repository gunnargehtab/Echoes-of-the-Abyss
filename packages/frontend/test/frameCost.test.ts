/**
 * The gate-6 measurement instrument (#286).
 *
 * Gate 6's review drive reads avg and worst frame cost at each of five
 * stations on one page load. Before this class the probe could not express
 * that read: the worst case was raised and never lowered, so station five
 * reported station one's loading hitch, and the average ran on a fixed window
 * with no station boundary, so a station shorter than the window silently
 * blended the one before it.
 *
 * These are counted assertions in the strict sense the smoke test's header
 * argues for — sample counts and arithmetic over supplied numbers, no
 * stopwatch anywhere. `FrameCost` never reads a clock; it is handed
 * durations, which is what makes the window semantics testable at all.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { FrameCost, FrameParts, ms } from '../src/game/frameCost.ts';

/** The window the class documents, restated here so a change to it fails. */
const WINDOW = 240;

describe('frame cost: the station', () => {
  it('averages the window and counts the station, and says which is which', () => {
    const cost = new FrameCost();
    for (let i = 0; i < WINDOW + 60; i++) cost.add(i < WINDOW ? 100 : 10);

    assert.equal(cost.count, WINDOW + 60, 'every frame since the boundary is counted');
    assert.equal(cost.frames, WINDOW, 'the average covers a windowful and no more');
    // The last 240 samples are the final 60 tens and the 180 hundreds before
    // them: the ring dropped the oldest sixty, exactly as many as it took.
    assert.equal(ms(cost.avg), ms((180 * 100 + 60 * 10) / WINDOW), 'and averages those samples');
  });

  it('reports a worst case that belongs to this station and not the last one', () => {
    const cost = new FrameCost();
    cost.add(900); // The loading hitch, at station one.
    for (let i = 0; i < 10; i++) cost.add(12);
    assert.equal(cost.worst, 900, 'while the station that paid it is still running');

    cost.reset();
    assert.equal(cost.worst, 0, 'a new station inherits no worst case');
    assert.equal(cost.avg, 0, 'nor an average');
    assert.equal(cost.count, 0, 'nor a frame count');
    assert.equal(cost.frames, 0, 'nor a window');

    for (let i = 0; i < 10; i++) cost.add(12);
    assert.equal(cost.worst, 12, 'the second station reports its own worst frame');
    assert.equal(cost.avg, 12, 'and its own average');
  });

  it('keeps the average exact after the ring has wrapped many times', () => {
    // The sum is carried rather than recomputed, so a wrap subtracts the
    // sample it overwrites. Drift here would be invisible in a short test and
    // wrong by the time a station had run for a minute.
    const cost = new FrameCost();
    for (let i = 0; i < WINDOW * 7; i++) cost.add(16);
    assert.equal(ms(cost.avg), 16, 'a constant frame time averages to itself, however long');
    assert.equal(cost.frames, WINDOW, 'and the window never grows past itself');
  });
});

describe('frame parts: where the worst frame went', () => {
  const none = { programs: 0, textures: 0, geometries: 0 };

  it('splits the worst frame by its sections and keeps what it added', () => {
    const parts = new FrameParts();
    // A quick frame, then a stall in the world pass that linked a program.
    parts.begin(0);
    parts.mark('setup', 1);
    parts.end('world', 5, none);
    parts.begin(20);
    parts.mark('setup', 21);
    parts.mark('decor', 22.5);
    parts.end('world', 180, { programs: 1, textures: 0, geometries: 0 });
    // A slower frame than the first and quicker than the stall is not kept.
    parts.begin(200);
    parts.end('world', 230, none);
    assert.deepEqual(parts.worst, {
      ms: 160,
      parts: { setup: 1, decor: 1.5, world: 157.5 },
      added: { programs: 1, textures: 0, geometries: 0 },
    });
  });

  it('sums a section marked twice, so the parts add up to the frame', () => {
    const parts = new FrameParts();
    parts.begin(0);
    parts.mark('scene', 2);
    parts.mark('world', 3);
    parts.mark('scene', 7);
    parts.end('split', 8, none);
    const worst = parts.worst!;
    assert.deepEqual(worst.parts, { scene: 6, world: 1, split: 1 });
    const sum = Object.values(worst.parts).reduce((a, b) => a + b, 0);
    assert.equal(sum, worst.ms, 'every millisecond of the frame is in a section');
  });

  it('starts over at a station boundary', () => {
    const parts = new FrameParts();
    parts.begin(0);
    parts.end('world', 300, none);
    parts.reset();
    const inherited = parts.worst;
    assert.equal(inherited, null, 'a new station inherits no worst frame');
    parts.begin(400);
    parts.end('world', 404, none);
    assert.equal(parts.worst?.ms, 4, 'the next station reports its own');
  });
});
