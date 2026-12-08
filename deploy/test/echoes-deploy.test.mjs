/**
 * The deploy key's forced command (deploy/echoes-deploy.sh, TM-008 in
 * docs/threat-model.md): it runs three verbs and refuses everything else, and
 * deploy.yml sends no verb it lacks. Docker is a stub on PATH that logs each
 * call, so the test runs wherever bash, tar and gzip do.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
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

/** A scratch host: a home with no echoes/ yet, and a docker that logs. */
function host() {
  const dir = mkdtempSync(join(tmpdir(), 'echoes-deploy-'));
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  const log = join(dir, 'docker.log');
  writeFileSync(
    join(bin, 'docker'),
    '#!/usr/bin/env bash\n' +
      'echo "$*" >> "$STUB_LOG"\n' +
      'if [ "$1" = load ]; then cat > /dev/null; printf "%b" "${STUB_LOADED:-}"; fi\n'
  );
  chmodSync(join(bin, 'docker'), 0o755);
  return { dir, bin, log, root: join(dir, 'echoes') };
}

function run(h, command, { input, loaded } = {}) {
  const result = spawnSync('bash', [script], {
    input,
    env: {
      PATH: `${h.bin}:${process.env.PATH}`,
      HOME: h.dir,
      ECHOES_DEPLOY_ROOT: h.root,
      SSH_ORIGINAL_COMMAND: command,
      STUB_LOG: h.log,
      STUB_LOADED: loaded ?? '',
    },
  });
  const calls = existsSync(h.log) ? readFileSync(h.log, 'utf8').trim().split('\n') : [];
  return { status: result.status, stderr: result.stderr.toString(), calls };
}

/** A tar of `entries` (name -> text), made by the system's tar as the runner's is. */
function tarOf(h, entries, links = {}) {
  const src = mkdtempSync(join(h.dir, 'src-'));
  for (const [name, text] of Object.entries(entries)) {
    mkdirSync(dirname(join(src, name)), { recursive: true });
    writeFileSync(join(src, name), text);
  }
  for (const [name, target] of Object.entries(links)) {
    mkdirSync(dirname(join(src, name)), { recursive: true });
    symlinkSync(target, join(src, name));
  }
  const names = [...Object.keys(entries), ...Object.keys(links)];
  return spawnSync('tar', ['-c', '-C', src, '--', ...names]).stdout;
}

describe('the deploy key runs three verbs and nothing else', () => {
  it('refuses a shell, an unknown verb and a verb with extra words', () => {
    for (const command of [
      '',
      'bash',
      'docker run -v /:/host alpine',
      'load; sh',
      'files extra',
      'up play.example.org abc1234 extra',
      'gunzip | docker load',
    ]) {
      const h = host();
      const { status, calls } = run(h, command);
      assert.equal(status, 2, command);
      assert.deepEqual(calls, [], `[${command}] reached docker`);
    }
  });

  it('starts the stack under a host name and a commit sha', () => {
    const h = host();
    mkdirSync(h.root);
    const { status, calls } = run(h, 'up play.example.org 1a2b3c4');
    assert.equal(status, 0);
    assert.equal(
      readFileSync(join(h.root, '.env'), 'utf8'),
      'ECHOES_DOMAIN=play.example.org\nECHOES_BUILD=1a2b3c4\n'
    );
    assert.deepEqual(calls, [
      'compose -f docker-compose.yml -f deploy/compose.playtest.yml up -d --no-build --remove-orphans',
      'image prune -f',
    ]);
  });

  it('refuses a host name or a build that could carry anything else into .env', () => {
    for (const command of [
      "up play.example.org' 1a2b3c4",
      'up -evil.org 1a2b3c4',
      'up play.example.org dev',
      'up play.example.org 1a2b3c4$(id)',
    ]) {
      const h = host();
      mkdirSync(h.root);
      const { status, calls } = run(h, command);
      assert.equal(status, 2, command);
      assert.deepEqual(calls, [], command);
      assert.equal(existsSync(join(h.root, '.env')), false, command);
    }
  });

  it('installs the three files and nothing else an archive carries', () => {
    const h = host();
    const entries = Object.fromEntries(FILES.map((f) => [f, `${f}\n`]));
    const input = tarOf(h, { ...entries, '.ssh/authorized_keys': 'a key\n', 'x.sh': 'rm\n' });
    const { status } = run(h, 'files', { input });
    assert.equal(status, 0);
    for (const f of FILES) assert.equal(readFileSync(join(h.root, f), 'utf8'), `${f}\n`);
    assert.equal(existsSync(join(h.root, '.ssh')), false);
    assert.equal(existsSync(join(h.root, 'x.sh')), false);
    assert.equal(existsSync(join(h.dir, '.ssh')), false);
  });

  it('refuses an archive missing a file, or holding a link in place of one', () => {
    const missing = host();
    const two = Object.fromEntries(FILES.slice(0, 2).map((f) => [f, 'x\n']));
    assert.equal(run(missing, 'files', { input: tarOf(missing, two) }).status, 2);
    assert.equal(existsSync(join(missing.root, FILES[0])), false, 'nothing installed');

    // A link inside the archive's own tree, since some tars save a link that
    // leads outside it as a plain file; the script refuses either kind.
    const linked = host();
    const input = tarOf(linked, two, { 'deploy/Caddyfile': 'compose.playtest.yml' });
    assert.equal(run(linked, 'files', { input }).status, 2);
    assert.equal(existsSync(join(linked.root, 'deploy/Caddyfile')), false);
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
    assert.deepEqual(sent.sort(), ['files', 'load', 'up']);
  });
});
