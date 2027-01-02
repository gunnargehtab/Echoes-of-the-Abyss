/**
 * The build gate on the page that plays with no server (#2515,
 * `vite/soloCondition.mjs`): what it refuses, and that what it reads is there.
 *
 * `npm run build` runs it for real. This holds the half a passing build cannot
 * show: that it would have said so.
 */

import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { describe, it } from 'node:test';
import { serverHalves, soloConditionGate } from '../vite/soloCondition.mjs';

/** Run the gate over a build that holds these modules, and hand back what it said. */
function gateOver(modules) {
  let said = null;
  soloConditionGate().buildEnd.call({
    getModuleIds: () => modules,
    error: (message) => void (said = message),
  });
  return said;
}

describe('the solo page’s build gate', () => {
  it('knows the server’s half of every swap the two packages make', () => {
    const halves = serverHalves();
    assert.deepEqual(halves.map((file) => basename(file)).sort(), [
      'handleCrypto.ts',
      'host.ts',
      'noSoloWorker.ts',
    ]);
    for (const file of halves) assert.ok(existsSync(file), `${file} is there to be swapped out`);
  });

  it('refuses a build that holds one, by name, and passes one that holds none', () => {
    const [half] = serverHalves();
    assert.match(gateOver(['/src/main.tsx', half]) ?? '', new RegExp(`holds ${half}`));
    assert.equal(gateOver(['/src/main.tsx']), null);
  });

  it('takes a swap from the table that makes it, and leaves an unconditional import be', () => {
    const directory = mkdtempSync(join(tmpdir(), 'solo-condition-'));
    try {
      const imports = {
        '#swapped': { solo: './browser.ts', default: './server.ts' },
        '#alias': './same-everywhere.ts',
      };
      writeFileSync(join(directory, 'package.json'), JSON.stringify({ imports }));
      assert.deepEqual(serverHalves([directory]), [join(directory, 'server.ts')]);
    } finally {
      rmSync(directory, { recursive: true });
    }
  });
});
