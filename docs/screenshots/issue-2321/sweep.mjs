/**
 * #2321 on every roster model: the lamp mask the halo's composite skips, beside what shows.
 *
 *   .claude/skills/run-game/scripts/dev.sh start
 *   node docs/screenshots/issue-2321/sweep.mjs [slug ...]
 *
 * The page builds each committed model with the client's own code (`buildTemplate`,
 * `RosterBatches`), draws it at Low from 24 sides, 12 round it at the home pitch of 55° and
 * 12 at 24°, and reads the canvas stencil the halo's composite skips
 * (`LampHaloPass.drawLampMask`). The control is the same model with its lamps painted white
 * and the rest black, which is what the camera sees whatever order it is drawn in. A lamp and
 * a plate in one plane have no right order, so the control is drawn both ways round and
 * `tied` is where the two differ.
 *
 * `hole` is what the mask holds and the camera does not see, `missed` the other way about,
 * each as a share of the lamp that shows. `moved` counts the canvas pixels that change, halo
 * off, when the lamps are drawn last instead of as built. A software rasteriser draws it, in
 * about a minute. It is a reading and not a gate: `rosterBatches.test.mjs` holds the order.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require(`${execSync('npm root -g', { encoding: 'utf8' }).trim()}/playwright`);
const DIR = new URL('../../concept-art/models/', import.meta.url);
const FILES = readdirSync(DIR).filter((f) => f.endsWith('.glb') && !f.startsWith('env-'));

const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(`page: ${e.message}`));
await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });

const rows = await page.evaluate(
  async ({ files, asked, size }) => {
    // The modules the client runs on, by the addresses Vite gives them.
    const source = await (await fetch('/src/game/rosterModels.ts')).text();
    const at = (part) => source.match(new RegExp(`from "([^"]*${part}[^"]*)"`))[1];
    const three = await import(at('deps/three\\.js'));
    const { GLTFLoader } = await import(at('GLTFLoader'));
    const shared = at('shared/dist/index\\.js');
    const { Faction, StructureKind, UnitKind } = await import(shared);
    const models = `${shared.split('/packages/')[0]}/docs/concept-art/models`;
    const { buildTemplate, instantiate, slugFor } = await import('/src/game/rosterModels.ts');
    const { RosterBatches } = await import('/src/game/rosterBatches.ts');
    const { LampHaloPass } = await import('/src/game/lampHaloPass.ts');

    const kinds = (e) => Object.values(e).filter((v) => typeof v === 'number');
    const keys = kinds(Faction)
      .flatMap((faction) => [
        ...kinds(UnitKind).map((unit) => ({ unit, faction })),
        ...kinds(StructureKind).map((structure) => ({ structure, faction })),
      ])
      .filter((key) => files.includes(`${slugFor(key)}.glb`))
      .filter((key) => asked.length === 0 || asked.includes(slugFor(key)));

    const renderer = new three.WebGLRenderer({ antialias: true, stencil: true });
    renderer.setSize(size, size, false);
    const gl = renderer.getContext();
    const read = () => {
      const px = new Uint8Array(size * size * 4);
      gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    };
    const halo = new LampHaloPass();
    const camera = new three.PerspectiveCamera(40, 1, 1, 10000);
    const loader = new GLTFLoader();
    const out = [];
    for (const key of keys) {
      const slug = slugFor(key);
      const raw = (await loader.loadAsync(`${models}/${slug}.glb`)).scene;
      const template = buildTemplate(raw, key);
      const batches = new RosterBatches();
      batches.attach(instantiate(template));
      batches.markLamps('all');
      const scene = new three.Scene();
      scene.add(new three.AmbientLight(0xffffff, 1), batches.group);
      const parts = [...batches.group.children];
      const lamps = new Set(template.emissives.map((e) => e.material));
      const built = parts.map((part) => [part.material, part.renderOrder]);
      const flat = parts.map(({ material: m }) => {
        const { side, transparent, depthWrite } = m;
        const color = lamps.has(m) ? 0xffffff : 0x000000;
        return new three.MeshBasicMaterial({ color, side, transparent, depthWrite });
      });
      const ordered = (lampOrder) =>
        parts.forEach((part, i) => {
          part.renderOrder = lamps.has(built[i][0]) && !built[i][0].transparent ? lampOrder : 0;
        });
      const wear = (painted) =>
        parts.forEach((part, i) => (part.material = painted ? flat[i] : built[i][0]));
      const asBuilt = () => parts.forEach((part, i) => (part.renderOrder = built[i][1]));
      const sum = { slug, lamp: 0, hole: 0, missed: 0, tied: 0, moved: 0 };
      const far = (template.boundM / Math.sin((20 * Math.PI) / 180)) * 1.02;
      for (const pitch of [55, 24])
        for (let yaw = 0; yaw < 360; yaw += 30) {
          const [y, p] = [yaw, pitch].map((d) => (d * Math.PI) / 180);
          camera.position
            .set(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p))
            .multiplyScalar(far);
          camera.lookAt(0, 0, 0);
          renderer.render(scene, camera);
          const canvas = read();
          halo.drawLampMask(renderer, camera);
          const mask = read();
          ordered(1);
          renderer.render(scene, camera);
          const last = read();
          wear(true);
          renderer.render(scene, camera);
          const seen = read();
          ordered(-1);
          renderer.render(scene, camera);
          const under = read();
          wear(false);
          asBuilt();
          for (let i = 0; i < mask.length; i += 4) {
            sum.lamp += seen[i];
            sum.hole += Math.max(0, mask[i] - seen[i]);
            sum.missed += Math.max(0, under[i] - mask[i]);
            sum.tied += Math.abs(seen[i] - under[i]);
            if (
              canvas[i] !== last[i] ||
              canvas[i + 1] !== last[i + 1] ||
              canvas[i + 2] !== last[i + 2]
            )
              sum.moved++;
          }
        }
      out.push(sum);
      batches.dispose();
      for (const m of flat) m.dispose();
    }
    return out;
  },
  { files: FILES, asked: process.argv.slice(2), size: 300 }
);
await browser.close();

const share = (part, whole) => `${((100 * part) / whole).toFixed(1)} %`;
rows.sort((a, b) => b.hole / b.lamp - a.hole / a.lamp);
for (const { slug, lamp, hole, missed, tied, moved } of rows.filter(
  (r) => r.hole + r.missed + r.moved > 0
))
  console.log(
    slug.padEnd(28),
    `hole ${share(hole, lamp)}`.padEnd(14),
    `missed ${share(missed, lamp)}`.padEnd(14),
    `tied ${share(tied, lamp)}`.padEnd(13),
    `moved ${moved} px`
  );
const over = (least) => rows.filter((r) => r.hole > least * r.lamp).length;
console.log(
  `${rows.length} models: ${over(0)} with a hole, ${over(0.05)} over a twentieth of the lamp that shows; ` +
    `${rows.filter((r) => r.missed > 0).length} with a lamp unmarked, ${rows.filter((r) => r.moved > 0).length} whose canvas moves`
);
