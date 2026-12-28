// #2235 evidence: the match server with three creatures held beside slot 0's first Light
// Scout, two of them after it and one at rest. The rest of the server is the one that ships.
//
//   TSX_TSCONFIG_PATH=packages/backend/tsconfig.json \
//     node --import tsx docs/screenshots/issue-2235/stage.ts   (from the repository root)
//   npm -w packages/frontend run dev
//   VIEW_W=1280 VIEW_H=760 VIEW_DPR=2 SETTINGS_JSON='{"graphicsQuality":"low"}' \
//     node .claude/skills/run-game/scripts/drive.mjs --out <dir> --faction 0 \
//     --url 'http://localhost:5173/?map=ventfront-divide' \
//     --steps docs/screenshots/issue-2235/staged.mjs
import { FaunaSpecies, FaunaStage, UnitKind } from '@echoes/shared';
import { defineQuery } from 'bitecs';
import { Fauna, Health, Owner, Position, Unit } from '../../../packages/backend/src/sim/components.ts';
import { Match } from '../../../packages/backend/src/sim/match.ts';
import { spawnFauna } from '../../../packages/backend/src/sim/world.ts';

/** From the scout, metres east and south; and whether it turns. */
const HELD = [
  { species: FaunaSpecies.Draymaw, x: 70, y: -20, roused: true },
  { species: FaunaSpecies.Draymaw, x: 70, y: 45, roused: false },
  { species: FaunaSpecies.Ashgrazer, x: -75, y: 10, roused: true },
];
const hulls = defineQuery([Unit, Owner, Position]);
const held = new WeakMap<Match, number[]>();
const update = Match.prototype.update;

Match.prototype.update = function (this: Match, elapsedMs: number) {
  const scout = hulls(this.world).find(
    (eid) => Owner.slot[eid] === 0 && Unit.kind[eid] === UnitKind.LightScout
  );
  if (scout !== undefined) {
    const at = (i: number) => ({
      x: Position.x[scout]! + HELD[i]!.x,
      y: Position.y[scout]! + HELD[i]!.y,
    });
    if (!held.has(this)) {
      held.set(
        this,
        HELD.map(({ species }, i) => spawnFauna(this.world, { species, ...at(i) }))
      );
    }
    held.get(this)!.forEach((eid, i) => {
      const { x, y } = at(i);
      Position.x[eid] = x;
      Position.y[eid] = y;
      Position.depth[eid] = Position.depth[scout]!;
      // The fleet shoots at them.
      Health.hp[eid] = Health.max[eid]!;
      Fauna.homeDepth[eid] = Position.depth[scout]!;
      Fauna.senseS[eid] = 60;
      Fauna.quietS[eid] = 0;
      Fauna.interestS[eid] = 0;
      Fauna.interestedS[eid] = 0;
      Fauna.heard[eid] = 0;
      // At rest for the first five seconds, so that the turn is seen to happen.
      const turned = HELD[i]!.roused && this.tick > 300;
      Fauna.stage[eid] = turned ? FaunaStage.Interested : FaunaStage.Ambient;
      Fauna.targetEid[eid] = turned ? scout : 0;
    });
  }
  return update.call(this, elapsedMs);
};

await import('../../../packages/backend/src/index.ts');
