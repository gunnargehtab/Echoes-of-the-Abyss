/**
 * What #2333's drivers share: where staging.patch stands a navy, models handed to the page in place of the
 * committed ones, and the order to go silent.
 *
 * `MODELS=<revision>` serves the navy's models as they were at that revision. `GLASS=0.9` serves them with
 * the glass of every lamp at that roughness, a trial: nothing is baked. Give both and the old ones are
 * reglazed. With neither the page loads what is committed.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { NAVY } from '../issue-2258/match.mjs';

const { MODELS, GLASS } = process.env;

/** A model with every lamp's glass at `roughness`: a GLB's list rewritten, its block as it was. */
function reglazed(bytes, roughness) {
  const end = 20 + bytes.readUInt32LE(12);
  const list = JSON.parse(bytes.subarray(20, end).toString('utf8'));
  let lamps = 0;
  for (const material of list.materials ?? []) {
    if (!(material.emissiveFactor ?? []).some((c) => c > 0)) continue;
    material.pbrMetallicRoughness.roughnessFactor = roughness;
    lamps++;
  }
  let text = JSON.stringify(list);
  text += ' '.repeat((4 - (Buffer.byteLength(text) % 4)) % 4);
  const head = Buffer.from(bytes.subarray(0, 20));
  head.writeUInt32LE(Buffer.byteLength(text), 12);
  const glb = Buffer.concat([head, Buffer.from(text), bytes.subarray(end)]);
  glb.writeUInt32LE(glb.length, 8);
  return { glb, lamps };
}

/** `prepare` for `open`, and `said`, what it stood in for: null where the page loads what is committed. */
export function standIns(navy) {
  if (!MODELS && !GLASS) return { prepare: undefined, said: () => null };
  const served = new Map();
  const prepare = (page) =>
    page.route(/\.glb(\?|$)/, async (route) => {
      const url = new URL(route.request().url());
      const file = url.pathname.split('/').pop();
      // The dev server is asked twice: for a module that says where the file is, and for the file.
      if (url.search.includes('import') || !file.endsWith(`-${NAVY[navy].slug}.glb`))
        return route.continue();
      const path = `docs/concept-art/models/${file}`;
      let body = MODELS
        ? execFileSync('git', ['show', `${MODELS}:${path}`], { maxBuffer: 1 << 28 })
        : readFileSync(path);
      let lamps = 0;
      if (GLASS) ({ glb: body, lamps } = reglazed(body, Number(GLASS)));
      served.set(file, lamps);
      return route.fulfill({ body, contentType: 'model/gltf-binary' });
    });
  const said = () => {
    const lamps = [...served.values()].reduce((sum, n) => sum + n, 0);
    return `served ${served.size} models${MODELS ? ` of ${MODELS}` : ''}${GLASS ? `, ${lamps} lamps' glass at ${GLASS}` : ''}`;
  };
  return { prepare, said };
}

/**
 * Where the staging stands each yard: x, z, depth, and how far off it fills a frame. The Knights' are
 * issue-2258's, whose own yards stand taller. `Own` is the navy's own kind.
 */
export const yardsOf = (navy) => {
  const spire = navy === 'knights';
  return {
    Bastion: [1200, 1200, 300, 400],
    Foundry: [1650, 1200, 300, 340],
    Refinery: spire ? [940, 3270, 420, 360] : [940, 3300, 500, 300],
    Turret: [1460, 3300, 500, 220],
    Own: spire ? [1980, 3300, 380, 380] : [1980, 3300, 500, 260],
    Slipway: spire ? [940, 3780, 500, 380] : [940, 3780, 500, 300],
    VentTap: [1460, 3780, 500, 230],
    BioReactor: [1050, 1760, 300, 260],
  };
};

/** How far a hull is from the nearest place on the grid the staging stands them on. */
const strayed = ({ xM, zM }) =>
  Math.hypot(
    xM - 620 - 360 * Math.round((xM - 620) / 360),
    zM - 2040 - 230 * Math.round((zM - 2040) / 230)
  );
/** The staging's own twenty, each by its name: a carrier brings craft of its own, which stand off the grid. */
export async function hullsOf(page) {
  const own = new Map();
  for (const unit of await page.evaluate(() => window.__perspectiveLamps().units))
    if (!own.has(unit.name) || strayed(unit) < strayed(own.get(unit.name)))
      own.set(unit.name, unit);
  if (own.size !== 20) throw new Error(`${own.size} hulls, not 20: is STAGE=roster set?`);
  return own;
}

/**
 * Every hull is ordered silent by the player's own key. The chart the HUD reads knows each by its id, and a
 * match that is not live yet drops the key, so it is pressed until the server has them so.
 */
export async function hush({ page, showHud }) {
  await showHud(true);
  await page.evaluate(async () => {
    const { EchoRenderer } = await import('/src/game/EchoRenderer.ts');
    const { applySnapshot } = EchoRenderer.prototype;
    EchoRenderer.prototype.applySnapshot = function (snapshot) {
      window.hudChart = this;
      return applySnapshot.call(this, snapshot);
    };
  });
  await page.waitForFunction(() => window.hudChart !== undefined);
  let hushed = false;
  for (let i = 0; i < 8 && !hushed; i++) {
    await page.evaluate(() => {
      const { selected, units } = window.hudChart;
      selected.clear();
      for (const { id } of units) selected.add(id);
      window.hudChart.onSelectionChanged();
    });
    await page.keyboard.press('Space');
    hushed = await page
      .waitForFunction(() => window.hudChart.units.every((unit) => unit.silentRunning), null, {
        timeout: 12000,
      })
      .then(Boolean, () => false);
  }
  if (!hushed) throw new Error('the order to go silent never took');
  await page.waitForTimeout(6000);
}
