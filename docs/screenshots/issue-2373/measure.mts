// #2373's numbers, read off the map literals and the client's own placement: how far a
// prop stands from its third neighbour at Low, and what the world's light reaches at High.
//
//   cd packages/backend
//   node --import tsx --import ../frontend/test/support/viteAssets.mjs \
//     ../../docs/screenshots/issue-2373/measure.mts [<checkout>]
//
// With no argument it reads this checkout. A checkout of the commit before, installed and
// with `npm run build:shared` run in it, gives the before column.
import { pathToFileURL } from 'node:url';

const root = process.argv[2] ?? new URL('../../..', import.meta.url).pathname;
const load = (path: string) => import(pathToFileURL(`${root}/${path}`).href);
const { MAPS, MISSION_MAPS, terrainFor } = await load('packages/backend/src/sim/maps/index.ts');
const env = await load('packages/frontend/src/game/environment.ts');
const { worldLightsOf, poolIrradiance } = await load('packages/frontend/src/game/worldLights.ts');
const { seabedSeed, ventEmbers } = await load('packages/frontend/src/game/seabed.ts');
const { CRYSTAL, ECONOMY, HIGH_GRAPHICS, ResourceKind } = await load(
  'packages/shared/dist/index.js'
);

/** What one map stands, at a quality, from what the room publishes. */
function placed(map: any, terrain: any, high: boolean): any[] {
  const fields = map.resources.map((node: any, i: number) => ({
    id: i + 1,
    x: node.x,
    y: node.y,
    kind: node.kind,
    depth: 0,
    initialAmount:
      node.amount ??
      (node.kind === ResourceKind.ResonanceCrystal
        ? CRYSTAL.FIELD_STARTING_AMOUNT
        : ECONOMY.NODE_STARTING_AMOUNT),
  }));
  const gardens = (map.blooms ?? []).map((bloom: any) => ({
    ...bloom,
    radiusM: 400,
    kind: 'kelp-entanglement',
  }));
  // The commit before knew no beds.
  const beds = env.kelpBeds?.([...map.hazards, ...gardens]);
  return env.placeProps(terrain, env.ENVIRONMENT_PROPS, 'standard', fields, [], { beds, high });
}

/** The median distance from a prop to its third neighbour, ore fields left out: they always gathered. */
function thirdNeighbourM(props: any[]): number {
  const stone = props.filter((p) => p.slug !== 'env-nodule-bed');
  const thirds = stone.map(
    (a) => stone.map((b) => Math.hypot(a.xM - b.xM, a.yM - b.yM)).sort((x, y) => x - y)[3]!
  );
  return Math.round(thirds.sort((x, y) => x - y)[thirds.length >> 1]!);
}

/** The world lights High draws for a map, as the view builds them (`PerspectiveView`). */
function lightsOf(terrain: any, props: any[]): any[] {
  const sites = ventEmbers(terrain, seabedSeed(terrain)).map(({ xM, yM }: any) => ({
    family: 'vent',
    xM,
    yM,
    scale: HIGH_GRAPHICS.WORLD_LIGHT.EMBER_SHARE,
  }));
  for (const { slug, xM, yM, scale, glow } of props) {
    const family = env.propSpec(slug)?.worldLight ?? 'none';
    if (family === 'none' || glow === 0) continue;
    sites.push({ family, xM, yM, scale: scale * (glow ?? 1) });
  }
  return worldLightsOf(sites, () => 0);
}

/** Share of the ground a source lights, the mean over all of it, and each seat's opening view. */
function light(map: any, terrain: any, lights: any[]) {
  const [widthM, heightM] = [terrain.cols * terrain.cellM, terrain.rows * terrain.cellM];
  let [lit, sum, points] = [0, 0, 0];
  for (let y = 12.5; y < heightM; y += 25) {
    for (let x = 12.5; x < widthM; x += 25) {
      let here = 0;
      for (const one of lights) {
        const away = Math.hypot(one.x - x, one.z - y);
        const luminance = 0.2126 * one.r + 0.7152 * one.g + 0.0722 * one.b;
        if (away < one.radiusM) here += poolIrradiance(one, away) * luminance;
      }
      points++;
      sum += here;
      if (here > 0.02) lit++;
    }
  }
  const seats = map.spawns.map((spawn: any) => {
    const x = spawn.x + spawn.foundryOffsetX / 2;
    const y = spawn.y + spawn.foundryOffsetY / 2;
    const seen = lights.filter(
      (one) =>
        one.family !== 'ore' && Math.abs(one.x - x) < 1250 && one.z > y - 800 && one.z < y + 330
    );
    return Math.floor(seen.reduce((n, one) => n + one.radiusM ** 2 * (one.g + one.r), 0) / 1000);
  });
  const families: Record<string, number> = {};
  for (const { family } of lights) families[family] = (families[family] ?? 0) + 1;
  return {
    litPercent: Number(((100 * lit) / points).toFixed(1)),
    meanX1000: Number(((1000 * sum) / points).toFixed(1)),
    families,
    seats,
  };
}

for (const map of [...MAPS, MISSION_MAPS.find(({ id }: any) => id === 'marr-plateau')]) {
  const terrain = terrainFor(map).serialize();
  console.log(map.id, 'third neighbour at Low', thirdNeighbourM(placed(map, terrain, false)), 'm');
  if (!MAPS.includes(map)) continue;
  console.log(
    '  ',
    JSON.stringify(light(map, terrain, lightsOf(terrain, placed(map, terrain, true))))
  );
}
