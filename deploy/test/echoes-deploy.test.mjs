/**
 * The deploy key's forced command (deploy/echoes-deploy.sh, TM-008 in
 * docs/threat-model.md): it runs three verbs and refuses everything else, and
 * deploy.yml sends no verb it lacks. Docker is a stub on PATH that logs each
 * call, so the test runs wherever bash, gzip and sha256sum do.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const script = join(repo, 'deploy', 'echoes-deploy.sh');
const FILES = ['docker-compose.yml', 'deploy/compose.playtest.yml', 'deploy/Caddyfile'];

/** A scratch host: the root-owned tree with its three files, and a docker that logs. */
function host() {
  const dir = mkdtempSync(join(tmpdir(), 'echoes-deploy-'));
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  const root = join(dir, 'opt-echoes');
  for (const file of FILES) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), `${file}\n`);
  }
  writeFileSync(
    join(bin, 'docker'),
    '#!/usr/bin/env bash\n' +
      'echo "$*" >> "$STUB_LOG"\n' +
      'if [ "$1" = load ]; then cat > /dev/null; printf "%b" "${STUB_LOADED:-}"; fi\n'
  );
  chmodSync(join(bin, 'docker'), 0o755);
  return { dir, bin, root, log: join(dir, 'docker.log'), env: join(dir, 'echoes.env') };
}

function run(h, command, { input, loaded } = {}) {
  const result = spawnSync('bash', [script], {
    input,
    env: {
      PATH: `${h.bin}:${process.env.PATH}`,
      HOME: h.dir,
      ECHOES_DEPLOY_ROOT: h.root,
      ECHOES_DEPLOY_ENV: h.env,
      SSH_ORIGINAL_COMMAND: command,
      STUB_LOG: h.log,
      STUB_LOADED: loaded ?? '',
    },
  });
  const calls = existsSync(h.log) ? readFileSync(h.log, 'utf8').trim().split('\n') : [];
  return { status: result.status, stdout: result.stdout.toString(), calls };
}

describe('the deploy key runs three verbs and nothing else', () => {
  it('refuses a shell, an unknown verb and a verb with extra words', () => {
    for (const command of [
      '',
      'bash',
      'docker run -v /:/host alpine',
      'load; sh',
      'sums extra',
      // Shipping the compose files is a person's, never the key's.
      'files',
      'up play.example.org abc1234 extra',
      'gunzip | docker load',
    ]) {
      const h = host();
      const { status, calls } = run(h, command);
      assert.equal(status, 2, command);
      assert.deepEqual(calls, [], `[${command}] reached docker`);
    }
  });

  it('starts the root-owned files under a host name and a commit sha', () => {
    const h = host();
    const { status, calls } = run(h, 'up play.example.org 1a2b3c4');
    assert.equal(status, 0);
    assert.equal(
      readFileSync(h.env, 'utf8'),
      'ECHOES_DOMAIN=play.example.org\nECHOES_BUILD=1a2b3c4\n'
    );
    assert.equal(existsSync(join(h.root, '.env')), false, 'nothing written into the tree');
    assert.deepEqual(calls, [
      `compose --env-file ${h.env} -f docker-compose.yml -f deploy/compose.playtest.yml ` +
        'up -d --no-build --remove-orphans',
      'image prune -f',
    ]);
  });

  it('refuses a host name or a build that could carry anything else into the env file', () => {
    for (const command of [
      "up play.example.org' 1a2b3c4",
      'up -evil.org 1a2b3c4',
      'up play.example.org dev',
      'up play.example.org 1a2b3c4$(id)',
    ]) {
      const h = host();
      const { status, calls } = run(h, command);
      assert.equal(status, 2, command);
      assert.deepEqual(calls, [], command);
      assert.equal(existsSync(h.env), false, command);
    }
  });

  it('prints the sums deploy.yml checks its own copies against', () => {
    const h = host();
    const { status, stdout, calls } = run(h, 'sums');
    assert.equal(status, 0);
    const want = FILES.map((f) => `${createHash('sha256').update(`${f}\n`).digest('hex')}  ${f}`);
    assert.deepEqual(stdout.trim().split('\n'), want);
    assert.deepEqual(calls, [], 'reading the sums touches no docker');
  });

  it('loads the two playtest images, and removes any other an archive brings', () => {
    const input = gzipSync('an image archive');
    const ok = host();
    const loaded =
      'Loaded image: echoes-backend:playtest\\nLoaded image: echoes-frontend:playtest\\n';
    assert.equal(run(ok, 'load', { input, loaded }).status, 0);

    const stray = host();
    const { status, calls } = run(stray, 'load', {
      input,
      loaded: 'Loaded image: echoes-backend:playtest\\nLoaded image: caddy:2.10-alpine\\n',
    });
    assert.equal(status, 2);
    assert.deepEqual(calls, ['load', 'image rm -f caddy:2.10-alpine']);
  });
});

describe('deploy.yml', () => {
  it('sends the host only the verbs the forced command runs', () => {
    const workflow = readFileSync(join(repo, '.github', 'workflows', 'deploy.yml'), 'utf8');
    const sent = [...workflow.matchAll(/\bssh playtest\b\s*(.*)$/gm)].map(
      (m) => m[1].split(/\s+/)[0]
    );
    assert.deepEqual(sent.sort(), ['load', 'sums', 'up']);
  });
});
