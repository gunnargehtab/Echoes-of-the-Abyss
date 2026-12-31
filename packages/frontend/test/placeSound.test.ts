/**
 * The sound of a place Orders sends the player to — docs/ui-ux.md §10.5, "A place that
 * sounds is no target" (#2567), and audio-direction.md §3's lock, through the real renderer.
 *
 * Baffle's yard is heard by its failing plant, an authored sound with no name of its own.
 * It was drawn as a hostile track with a hull bar on the middle of the ring the player is
 * sent to, and the right click that means "go there" shot it.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Container, Graphics } from 'pixi.js';
import { ResolutionTier, UnitKind, type Contact } from '@echoes/shared';
import type { ContactAudioFrame } from '../src/audio/contactMixer.ts';
import type { ContactLogEntry } from '../src/game/EchoRenderer.ts';
import { TIER_STYLE, UI } from '../src/game/palette.ts';
import { cannedSnapshot } from './support/cannedMatch.ts';
import { boot, type Booted, selectHull } from './support/rendererSmoke.ts';

const ID = 960;
const YARD = 'The Deep Yard';

/** The canned match with one heard place on it, as `over` has it, and nothing else. */
async function heard(over: Partial<Contact>) {
  const world = await boot();
  world.frame(2);
  const snapshot = cannedSnapshot();
  const contact: Contact = {
    id: ID,
    tier: ResolutionTier.Track,
    x: 2000,
    y: 2000,
    depth: 1640,
    tick: snapshot.tick,
    ...over,
  };
  snapshot.contacts = [contact];
  world.chart.applySnapshot(snapshot);
  world.conn.applySnapshot(snapshot);
  world.frame(2);
  return { world, snapshot, contact };
}

/** Both of them in hand, and the right button pressed and let go on the contact. */
async function ordered(over: Partial<Contact>, ctrlKey = false) {
  const { world, snapshot, contact } = await heard(over);
  try {
    const gun = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
    const freight = snapshot.units.find((unit) => unit.kind === UnitKind.Harvester)!;
    selectHull(world, gun);
    selectHull(world, freight, true);
    world.conn.setReducedMotion(true);
    world.chart.focusOn(contact.x, contact.y);
    world.frame(2);
    const at = world.conn.projectPoint(contact.x, contact.y, contact.depth ?? null);
    assert.ok(at.visible, 'the premise: the camera is on it');
    world.log.calls.length = 0;
    for (const type of ['pointerdown', 'pointerup']) {
      world.app.canvas.dispatch(type, {
        button: 2,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: at.x,
        clientY: at.y,
        shiftKey: false,
        ctrlKey,
        metaKey: false,
      });
    }
    return {
      both: [gun.id, freight.id].sort((a, b) => a - b),
      moved: [...((world.log.first('onMoveOrder')?.[0] as number[] | undefined) ?? [])].sort(
        (a, b) => a - b
      ),
      attacked: world.log.first('onAttackOrder')?.[1],
      launched: world.log.first('onLaunchTorpedo')?.[1],
    };
  } finally {
    world.teardown();
  }
}

/** How often the scope's own pass drew in this ink, once its marks have faded in. */
function scopeUses(world: Booted, color: number): number {
  world.frame(60);
  const { minimapOverlayG } = world.chart as unknown as { minimapOverlayG: Graphics };
  return minimapOverlayG.context.instructions.filter(
    (instruction) =>
      (instruction.action === 'fill' || instruction.action === 'stroke') &&
      instruction.data.style.color === color
  ).length;
}

describe('a place that sounds is no target (#2567)', () => {
  it('takes a right click on it as a move for every hull in hand, its freight included', async () => {
    const { both, moved, attacked } = await ordered({ place: YARD });
    assert.deepEqual(moved, both);
    assert.equal(attacked, undefined, 'and nothing is told to shoot it');
    // The control: the same mark with no name is what it always was.
    const unnamed = await ordered({});
    assert.equal(unnamed.attacked, ID);
    assert.deepEqual(unnamed.moved, []);
  });

  it('launches nothing at it', async () => {
    assert.equal((await ordered({ place: YARD }, true)).launched, undefined);
    assert.equal((await ordered({}, true)).launched, ID, 'the control');
  });

  it('is told by name in the log, and marked in the ink of its ring', async () => {
    for (const tier of [ResolutionTier.Classification, ResolutionTier.Track] as const) {
      // The scope's rings wear a tier's red too, so its return is told by the difference.
      const onScope: number[] = [];
      const { world } = await heard({ tier, place: YARD });
      try {
        const rows = world.log.calls
          .filter((call) => call.name === 'onContactEvent')
          .map((call) => call.args[0] as ContactLogEntry)
          .filter((row) => row.id.includes(`:${ID}:`));
        assert.deepEqual(
          rows.map((row) => row.label),
          [YARD]
        );
        const overlay = world.app.stage.children[0] as Container;
        const symbols = overlay.children[5] as Container;
        const mark = symbols.children.filter((child) => child.visible).at(-1) as Graphics;
        const inks = mark.context.instructions.flatMap((instruction) =>
          instruction.action === 'fill' || instruction.action === 'stroke'
            ? [instruction.data.style.color as number]
            : []
        );
        assert.ok(inks.length > 0, 'the premise: it is marked');
        assert.ok(inks.includes(UI.accent), 'in the ink its ring is drawn in');
        assert.ok(!inks.includes(TIER_STYLE[tier].color), `and not in tier ${tier}'s own`);
        assert.ok(!inks.includes(UI.threat), 'nor bracketed as a lock');
        onScope.push(scopeUses(world, TIER_STYLE[tier].color));
      } finally {
        world.teardown();
      }
      const { world: unnamed } = await heard({ tier });
      try {
        onScope.push(scopeUses(unnamed, TIER_STYLE[tier].color));
      } finally {
        unnamed.teardown();
      }
      const [named, control] = onScope;
      assert.equal(control! - named!, 2, 'the disc and its rim leave the tier ink on the scope');
    }
  });

  it('is never acquired, by the tone any more than by the brackets', async () => {
    const locked = async (over: Partial<Contact>): Promise<boolean> => {
      const { world } = await heard(over);
      try {
        const told = world.log.calls
          .filter((call) => call.name === 'onContactAudio')
          .flatMap((call) => (call.args[0] as ContactAudioFrame).entries)
          .filter((entry) => entry.id === ID);
        assert.ok(told.length > 0, 'the premise: the mix is told of it');
        return told.some((entry) => entry.lockInS !== undefined);
      } finally {
        world.teardown();
      }
    };
    assert.equal(await locked({ place: YARD }), false);
    assert.equal(await locked({}), true, 'the control: the same track with no name is');
  });
});
