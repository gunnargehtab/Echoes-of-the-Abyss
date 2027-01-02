/**
 * The renderer smoke test (#443).
 *
 * `EchoRenderer` and `PerspectiveView` are the two largest files in the client
 * and between them carry the whole of the shipped picture, and until this file
 * neither had a single automated assertion on it — the argument being that
 * both end in a GL context and CI has no GPU. That argument covers *pixels*,
 * which stay the screenshot gates in docs/graphics-standards.md. It never
 * covered the rest: the layer wiring, the HUD build, the snapshot apply, the
 * pooling, the input attach, the teardown. Those are ordinary JavaScript, and
 * this file boots the real classes and holds them to the promises they make.
 *
 * It was one file until December 2026, and seven more now hold the parts of the
 * picture: `rendererConnView`, `rendererCamera`, `rendererStrip`,
 * `rendererCommandCard`, `rendererMarkers`, `rendererGlassCards` and
 * `rendererGlassEdges`. A README under `docs/screenshots/` that names this file for
 * a suite it does not hold means one of those.
 *
 * Only the two rasterisers are stand-ins (test/support/headless.ts). Everything
 * else here is the shipped code path, including the vector-art fallback the
 * client runs on before its concept art decodes.
 *
 * Every budget below is asserted on **counted work** — display objects, draw
 * instructions, scene-graph identities — never on a stopwatch, for the reason
 * packages/backend/test/match.test.ts spells out at length: a maximum of a
 * wall-clock sample is the noisiest statistic available on a shared runner,
 * while a count is a property of the algorithm and is the same everywhere.
 */

import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { Container, Graphics, Text, type GraphicsPath } from 'pixi.js';
import {
  ACTIVE_SONAR,
  DEPTH,
  DRIFT_ROSTER,
  ECHO_MARKS,
  FaunaSpecies,
  MovementHoldReason,
  priceOf,
  ResolutionTier,
  SIM,
  SelfEventKind,
  StructureKind,
  structureStatsFor,
  UnitKind,
  EchoMarkKind,
  CADENCE_PING,
  type Contact,
  type OwnStructure,
  type OwnUnit,
  type EchoSnapshot,
  ORDNANCE,
  OrdnanceKind,
  PLACED_GROUND,
  paintGround,
} from '@echoes/shared';
import { FOCUS_DRAG_M_PER_PX } from '../src/game/PerspectiveView.ts';
import { HIT_PARTICLES_MIN } from '../src/game/hullHit.ts';
import {
  dispatchWindow,
  drawInstructions,
  carryRasterised,
  HeadlessApplication,
  pageSelection,
  textContents,
  textCount,
  textRasterisations,
  textSaying,
  textStyleKeys,
  treeIdentities,
  treeSize,
  windowListenerCount,
} from './support/headless.ts';
import { cannedMap, cannedNodes, cannedSnapshot, CELL_M, COLS } from './support/cannedMatch.ts';
import { APP_CSS, parseCss } from './support/cssBox.ts';
import { BANG_FAR_M } from '../src/audio/chargeBang.ts';
import { LOCK_GAP_S, type ContactAudioFrame } from '../src/audio/contactMixer.ts';
import { NOBODYS } from '../src/audio/region.ts';
import type { SelfAudioFrame } from '../src/audio/selfMixer.ts';
import { TUNED, tunedMixFor, type TunedInputs } from '../src/audio/tunedBed.ts';
import { ONE_HANDED_BINDINGS } from '../src/input/bindings.ts';
import {
  CONSOLE_HEIGHT,
  HINT_LINE_HEIGHT,
  PANEL_CAP_UNITS,
  RIBBON_LABEL_ROOM,
  RIBBON_LABEL_X,
  RIBBON_TOP,
  RIBBON_UNITS,
} from '../src/game/uiScale.ts';
import { AGENT_STIPPLE_LABEL } from '../src/game/faunaAgentStipple.ts';
import { FAUNA_COLOR, TIER_STYLE, UI } from '../src/game/palette.ts';
import { RING_FAR_ALPHA, RING_NEAR_ALPHA } from '../src/game/scopeSweep.ts';
import { Points, type Scene } from 'three';
import { barLabel, type Booted, boot, selectHull } from './support/rendererSmoke.ts';

/**
 * How many pooled symbols each overlay layer is holding, by the layer order
 * the class doc-comment fixes: structures under contacts under own units under
 * ordnance.
 */
function symbolCounts(app: HeadlessApplication): {
  structures: number;
  contacts: number;
  units: number;
  ordnance: number;
} {
  const overlay = app.stage.children[0] as Container;
  const at = (index: number): number => (overlay.children[index] as Container).children.length;
  return { structures: at(3), contacts: at(5), units: at(6), ordnance: at(7) };
}

/**
 * The probes every test below reads the HUD through, held to the one promise
 * that separates them (#826): a budget counts every label the client pays
 * for, and a contract quotes only the ones on the glass. Hand-built rather
 * than booted, so a failure here is the probe's and not the renderer's.
 */
describe('renderer smoke test: the scene-graph probes', () => {
  it('quotes the labels that are drawn, and counts the ones that are not', () => {
    const stage = new Container();
    const drawn = new Text({ text: 'DRAWN' });
    // A pooled label the strip has retired: `drawCommandBar` leaves the last
    // string on it, which is what made it answer for a live one.
    const retired = new Text({ text: 'RETIRED' });
    retired.visible = false;
    // And a label that is visible itself, inside a panel that is not. Pixi's
    // render pass stops at the panel, so the walk has to as well.
    const closedPanel = new Container();
    closedPanel.visible = false;
    closedPanel.addChild(new Text({ text: 'INSIDE A CLOSED PANEL' }));
    stage.addChild(drawn, retired, closedPanel);

    assert.deepEqual(textContents(stage), ['DRAWN']);
    assert.equal(textSaying(stage, 'RETIRED'), null, 'a retired label answered for a live one');
    assert.equal(
      textSaying(stage, 'INSIDE A CLOSED PANEL'),
      null,
      'a label in a closed panel answered — the walk did not stop at the panel'
    );

    // The counters deliberately disagree with the quote above. A retired
    // label still holds its texture whether or not the strip draws it, so a
    // budget that stopped counting it would be understating what is spent.
    assert.equal(textCount(stage), 3, 'the label budget stopped counting what it still pays for');
    assert.equal(treeSize(stage), 5, 'the tree probe stopped seeing a node that is still there');
  });

  it('bills a repaint only while the label is on the glass, and once when it returns', () => {
    // The clock was the live instance of this (#846): `EchoRenderer.drawHud`
    // stamped `clockLabel.text` every frame and then hid the clock when the
    // top strip was too narrow for it. Since #857 a dropped clock keeps its
    // last stamp unless the stamp changes length, but the property is Pixi's
    // and holds for any label.
    // Hand-built rather than booted so the sequence is the one under test
    // rather than whatever width the canned host happens to be.
    const stage = new Container();
    const onGlass = new Text({ text: 'T+00:00' });
    const clock = new Text({ text: 'T+00:00' });
    stage.addChild(onGlass, clock);

    let carried = textStyleKeys(stage);
    const frame = (): number => {
      const sample = textStyleKeys(stage);
      const rasters = textRasterisations(carried, sample);
      carried = carryRasterised(carried, sample);
      return rasters;
    };

    // The control, so a probe that counts nothing at all cannot pass this.
    onGlass.text = 'T+00:01';
    assert.equal(frame(), 1, 'a drawn label that changed was not counted');

    // Under the width threshold, still stamping. Pixi regenerates no glyph
    // canvas for any of these: `collectRenderables` returns on
    // `globalDisplayStatus < 7` (`collectRenderablesMixin.mjs:4`), so
    // `CanvasTextPipe.addRenderable` never runs for the node and the texture
    // is never rebuilt.
    clock.visible = false;
    for (let second = 1; second <= 10; second++) {
      clock.text = `T+00:${String(second).padStart(2, '0')}`;
      assert.equal(frame(), 0, 'a hidden label billed for a canvas Pixi never regenerated');
    }

    // And back. One repaint for all ten changes, at the frame it reappears:
    // showing the label sets `structureDidChange`, so that frame rebuilds and
    // does reach `addRenderable`, which compares against
    // `batchableText.currentKey` — not against the last value the label held
    // while nobody was looking at it.
    clock.visible = true;
    assert.equal(frame(), 1, 'the label returned repainted and nothing counted it');
    assert.equal(frame(), 0, 'and it was billed again while nothing had changed');

    // A label that returns saying exactly what it last said is free, because
    // the key Pixi holds for it still matches.
    clock.visible = false;
    clock.text = 'T+00:99';
    assert.equal(frame(), 0, 'hidden churn was billed');
    clock.text = 'T+00:10';
    clock.visible = true;
    assert.equal(frame(), 0, 'a label that came back unchanged was billed for a repaint');
  });
});

describe('renderer smoke test: the chart', () => {
  it('runs on a clock that moves with its frames, never with the machine (#2303)', async () => {
    const world = await boot();
    try {
      const at = performance.now();
      await new Promise((resolve) => setTimeout(resolve, 20));
      assert.equal(performance.now(), at, 'time stands still between frames');
      world.frame(60);
      assert.ok(Math.abs(performance.now() - at - 1000) < 1e-6, 'and 60 frames are a second');
    } finally {
      world.teardown();
    }
  });

  it('boots against a canned match and builds the layers it promises', async () => {
    const world = await boot();
    try {
      // The scene graph the class doc-comment describes: overlay, then HUD.
      assert.equal(world.app.stage.children.length, 2, 'stage is overlay + hud, in that order');
      const [overlay, hud] = world.app.stage.children;
      assert.equal(overlay!.children.length, 9, 'the nine overlay layers are wired');
      assert.ok(hud!.children.length >= 6, 'the HUD graphics layers are wired');

      // The HUD's labels are built once, at init, before any snapshot lands.
      assert.ok(
        textCount(world.app.stage) >= 10,
        `expected the HUD's labels to exist, saw ${textCount(world.app.stage)}`
      );
      assert.ok(world.app.renderer !== null, 'the application reports an initialised renderer');
    } finally {
      world.teardown();
    }
  });

  it('draws the canned snapshot: ink on every layer, and no exception', async () => {
    const world = await boot();
    try {
      assert.equal(drawInstructions(world.app.stage), 0, 'nothing is drawn before the first frame');
      world.frame(3);

      const [overlay, hud] = world.app.stage.children;
      assert.ok(
        drawInstructions(overlay as never) > 0,
        'the overlay drew the contacts, rings and ground it was given'
      );
      assert.ok(drawInstructions(hud as never) > 0, 'the HUD drew its panels');
    } finally {
      world.teardown();
    }
  });

  it('pools its marks: a repeated frame reuses every display object', async () => {
    const world = await boot();
    try {
      // Warm up first. The first frames legitimately allocate — the pools are
      // empty and the layer caches are cold — and a pooling test that counted
      // those would be measuring the warm-up rather than the steady state.
      world.frame(5);
      const size = treeSize(world.app.stage);
      const identities = treeIdentities(world.app.stage);

      world.frame(30);

      assert.equal(treeSize(world.app.stage), size, 'the tree neither grew nor shrank');
      // Identity, not just count: a frame that rebuilds its marks from scratch
      // holds its size while replacing every object in it, and that churn is
      // exactly what pooling exists to prevent. There is ordnance in the water
      // in this snapshot, so the force layers are on the frame cadence and
      // genuinely repainting — this is not a test of a renderer asleep.
      assert.deepEqual(
        treeIdentities(world.app.stage),
        identities,
        'thirty frames allocated no new display object'
      );
    } finally {
      world.teardown();
    }
  });

  it('re-rasterises a HUD label when its value moves, and never once a frame', async () => {
    const world = await boot();
    try {
      // Warm up: the first frames legitimately build every label.
      world.frame(5);

      // A match that is not moving. `drawHud` runs on the frame cadence by
      // design (#432 — contact freshness and the scope sweep have to keep
      // moving) and re-assigns almost every label unchanged as it goes. That
      // costs nothing, because pixi.js 8.19 guards both setters: `set text`
      // returns on an equal string (`AbstractText`), `set fill` on an equal
      // value (`TextStyle`).
      //
      // Frame by frame with the same fold as the moving loop below, rather
      // than one sample either end of the window. A label that hides and
      // returns inside the window has no entry in a drawn-only `before`, so a
      // two-sample compare would read the repaint as a first build and this
      // assertion — which asserts zero — could only be loosened by it.
      let keys = textStyleKeys(world.app.stage);
      let still = 0;
      for (let frame = 0; frame < 60; frame++) {
        world.frame();
        const next = textStyleKeys(world.app.stage);
        still += textRasterisations(keys, next);
        keys = carryRasterised(keys, next);
      }
      assert.equal(still, 0, 'a second of frames over a still match rasterised no text at all');

      // And a match that is moving: sixty frames a second with a fresh Echo
      // pass every twelfth, which is the 5 Hz the room resolves at, and the
      // two readouts that move on every pass actually moving.
      // Drawn labels, not every label the tree holds. The premise below is
      // what a HUD *pays*, and Pixi pays nothing for a hidden one (#846) — so
      // a whole-tree `textCount` here would divide a drawn numerator by a
      // retired-inclusive denominator and loosen the budget by the difference.
      const labels = textContents(world.app.stage).length;
      let rasters = 0;
      // `keys` carries over from the still window rather than being re-sampled.
      // A fresh sample is drawn-only, so a label that hid during that window
      // would lose the key it was last painted with, and its repaint here
      // would read as a first build and go uncounted — the same blind spot the
      // fold above exists to close, one seam along.
      for (let frame = 0; frame < 600; frame++) {
        if (frame % 12 === 0) {
          const snapshot = cannedSnapshot(600 + frame);
          snapshot.peakSig = 30 + (frame % 60);
          snapshot.nodules = 120 + frame;
          world.chart.applySnapshot(snapshot);
          world.conn.applySnapshot(snapshot);
        }
        world.frame();
        const next = textStyleKeys(world.app.stage);
        rasters += textRasterisations(keys, next);
        // Carried, not replaced: a label that hides keeps the key it was last
        // painted with, so the repaint when it comes back is still counted.
        keys = carryRasterised(keys, next);
      }

      // Each of those is one glyph canvas re-rendered and one texture
      // uploaded — `styleKey` carries the string, so `CanvasTextPipe`
      // regenerates on any change — and it is the cost
      // `.claude/skills/pixijs-performance` argues `BitmapText` exists to
      // avoid. The budget is that argument's own premise: a HUD updating its
      // labels per frame would pay `labels x frames`. This one pays under a
      // fiftieth of it, because it pays per *change* instead, which is what
      // the same skill asks of canvas `Text` where `BitmapText` is not used.
      //
      // The number is a budget rather than a fact about today's draw loop: it
      // is here to fail if a label is ever stamped with the clock, a counter
      // or anything else that genuinely differs every frame, because that is
      // the point at which the `BitmapText` argument would start to apply to
      // this HUD. See `.claude/VENDORED-SKILLS.md`.
      const perFrame = labels * 600;
      assert.ok(
        rasters < perFrame / 50,
        `expected far under the per-frame cost of ${perFrame}, saw ${rasters}`
      );
      assert.ok(rasters > 0, 'and the probe can still see a rasterisation when one happens');
    } finally {
      world.teardown();
    }
  });

  it('sweeps the force pools the frame after the force goes, and keeps the ghosts', async () => {
    const world = await boot();
    try {
      world.frame(5);
      const before = symbolCounts(world.app);
      assert.deepEqual(
        before,
        { structures: 2, contacts: 7, units: 4, ordnance: 2 },
        'one pooled symbol per entity in the snapshot'
      );
      const size = treeSize(world.app.stage);

      const gone = cannedSnapshot(360);
      gone.units = [];
      gone.structures = [];
      gone.ordnance = [];
      gone.contacts = [];
      world.chart.applySnapshot(gone);
      world.conn.applySnapshot(gone);
      world.frame(5);

      const after = symbolCounts(world.app);
      assert.equal(after.units, 0, 'own hulls that left the snapshot returned their symbols');
      assert.equal(after.structures, 0, 'and so did own structures');
      assert.equal(after.ordnance, 0, 'and own ordnance');
      // Contacts are the exception, and it is a designed one: a contact that
      // stops being reported leaves "a fading trail of last-known positions"
      // for PERSISTENCE.GHOST_MARKER_DECAY_S. A frame count cannot outrun
      // twenty seconds of wall clock, so the ghosts are still here — and a
      // renderer that dropped them the moment the return stopped would be
      // deleting information the player is entitled to.
      assert.equal(after.contacts, 7, 'the contact ghosts outlive the contacts');

      const back = cannedSnapshot(420);
      world.chart.applySnapshot(back);
      world.conn.applySnapshot(back);
      world.frame(5);
      assert.deepEqual(symbolCounts(world.app), before, 'the force came back to the same pools');
      assert.equal(
        treeSize(world.app.stage),
        size,
        'and cost the same objects it cost the first time'
      );
    } finally {
      world.teardown();
    }
  });

  it('survives the awkward snapshots: an empty match, and a match with no ground', async () => {
    const world = await boot();
    try {
      const blank = cannedSnapshot(500);
      blank.units = [];
      blank.structures = [];
      blank.ordnance = [];
      blank.contacts = [];
      blank.marks = [];
      blank.hazards = [];
      blank.shoals = [];
      blank.jellies = [];
      blank.selfEvents = [];
      world.chart.applySnapshot(blank);
      world.conn.applySnapshot(blank);
      world.frame(3);

      // A renderer that has been told nothing at all. `resetForNewMatch` drops
      // the world; the frames after it are the ones between two matches.
      world.chart.resetForNewMatch();
      world.conn.resetForNewMatch();
      world.frame(3);
    } finally {
      world.teardown();
    }
  });

  it('takes a ground delta mid-match and keeps drawing', async () => {
    const world = await boot();
    try {
      world.frame(3);
      // A span of the shelf falls in: the collapse the missions author.
      const cells = [];
      for (let col = 6; col <= 9; col++) {
        cells.push({ index: 4 * COLS + col, floorM: 2900, ceilingM: 0, biome: 3 });
      }
      world.chart.applyGround(cells);
      world.conn.applyGround(cells);
      world.frame(3);

      assert.ok(drawInstructions(world.app.stage) > 0, 'the chart still has ink after the delta');
      assert.ok(world.gl.ledger.calls > 0, 'the conn still has a scene after the delta');
    } finally {
      world.teardown();
    }
  });

  it('keeps the sweep and the range rings inside the scope, all the way round (#1086)', async () => {
    const world = await boot();
    const chart = world.chart as unknown as {
      minimapOverlayG: Graphics;
      minimapRect(): { size: number };
    };
    let nowMs = 0;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      // The canned Bastion stands 600 m into a 4 km map, so the 2,400 m ring
      // reaches 1,800 m past two of the scope's edges, and a sweep as long as
      // the scope is wide leaves it for most of a turn. Every canned return and
      // hull sits well inside the frame, so anything the scope holds past it
      // is one of those two.
      for (const reduced of [false, true]) {
        world.chart.setReducedMotion(reduced);
        // Sixteen bearings, a quarter-second apart: one 4 s revolution.
        for (let step = 0; step < 16; step++) {
          nowMs = 100_000 + step * 250;
          world.frame(1);
          const { size } = chart.minimapRect();
          // The geometry handed to Pixi, not its stroke-padded bounds: a miter
          // on the camera box's corner pads further than any ink reaches.
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const instruction of chart.minimapOverlayG.context.instructions) {
            if (instruction.action !== 'fill' && instruction.action !== 'stroke') continue;
            const extent = (instruction.data as { path: GraphicsPath }).path.bounds;
            minX = Math.min(minX, extent.minX);
            minY = Math.min(minY, extent.minY);
            maxX = Math.max(maxX, extent.maxX);
            maxY = Math.max(maxY, extent.maxY);
          }
          const where = `${reduced ? 'reduced motion' : `sweep at ${step * 22.5}°`}: ink spans `;
          const span = `x ${minX.toFixed(1)}–${maxX.toFixed(1)}, y ${minY.toFixed(1)}–${maxY.toFixed(1)}`;
          assert.ok(
            minX >= -1e-6 && minY >= -1e-6 && maxX <= size + 1e-6 && maxY <= size + 1e-6,
            `${where}${span} on a ${size} px scope`
          );
        }
      }
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('labels both range rings inside the scope, and inks the far one threat-red (#1096)', async () => {
    const world = await boot();
    const chart = world.chart as unknown as {
      minimapOverlayG: Graphics;
      scopeRingLabels: Text[];
      minimapRect(): { x: number; y: number; size: number };
    };
    try {
      world.frame(1);
      // The canned Bastion stands 600 m from two edges, which cuts the top of
      // both rings: both labels are ones that have to come in through the frame.
      const { x, y, size } = chart.minimapRect();
      assert.deepEqual(
        chart.scopeRingLabels.map((label) => label.text),
        ['900m', '2400m']
      );
      for (const label of chart.scopeRingLabels) {
        assert.ok(label.visible, `${label.text} is drawn`);
        const inside =
          label.x >= x &&
          label.y >= y &&
          label.x + label.width <= x + size + 1e-6 &&
          label.y + label.height <= y + size + 1e-6;
        assert.ok(inside, `${label.text} at (${label.x}, ${label.y}) on the scope at (${x}, ${y})`);
      }
      const strokes = chart.minimapOverlayG.context.instructions
        .filter((instruction) => instruction.action === 'stroke')
        .map(
          (instruction) => (instruction.data as { style: { color: number; alpha: number } }).style
        );
      const ink = (color: number, alpha: number): boolean =>
        strokes.some((style) => style.color === color && Math.abs(style.alpha - alpha) < 1e-9);
      assert.ok(ink(UI.accent, RING_NEAR_ALPHA), 'the 900 m ring is the interface cyan');
      assert.ok(ink(UI.threat, RING_FAR_ALPHA), 'the 2,400 m ring is threat-red');
    } finally {
      world.teardown();
    }
  });
});

/**
 * The overlay's contact symbols, in the order they were first drawn: the
 * canned match's seven first, then whatever a test forges, in its order.
 */
function contactSymbols(app: HeadlessApplication): Graphics[] {
  const overlay = app.stage.children[0] as Container;
  return (overlay.children[5] as Container).children as Graphics[];
}

/** A symbol's stipple body, if it has one, and whether it is on the glass. */
function stippleOf(symbol: Graphics): Graphics | null {
  const found = symbol.children.find((child) => child.label === AGENT_STIPPLE_LABEL);
  return (found as Graphics | undefined) ?? null;
}

const showsStipple = (symbol: Graphics): boolean => stippleOf(symbol)?.visible === true;

/**
 * Everything a symbol puts on screen, as one string: where it stands, the
 * ink it queued, and which children it shows. Two contacts that draw the same
 * thing give the same string, whatever their ids.
 */
function inkOf(symbol: Graphics): string {
  return JSON.stringify({
    visible: symbol.visible,
    at: [symbol.position.x, symbol.position.y, symbol.scale.x],
    ink: symbol.context.instructions.map((instruction) => {
      const style = instruction.data.style as { color: number; alpha: number };
      const path = (instruction.data as { path?: GraphicsPath }).path;
      return {
        action: instruction.action,
        color: style.color,
        alpha: style.alpha,
        shapes: path?.shapePath.shapePrimitives.map(({ shape }) => shape),
      };
    }),
    shows: symbol.children.filter((child) => child.visible).map((child) => child.label),
  });
}

/** How many of public life's stipple clouds the conn scene holds. */
function publicStippleClouds(scene: Scene | null): number {
  assert.ok(scene !== null, 'the conn rendered at least once');
  let found = 0;
  scene.traverse((object) => {
    if (object instanceof Points && object.geometry.getAttribute('aDot') !== undefined) found++;
  });
  return found;
}

describe('renderer smoke test: classified fauna (#868)', () => {
  // docs/map-visuals.md §8: at Tier 3 a fauna contact is its species' shape in
  // dots and at Tier 4 the same shape denser, drawn in the overlay's contact
  // symbols (rung 7). The pure half — the shapes, the counts, the look — is
  // faunaAgentStipple.test.ts. This half is the renderer's: the gate below
  // Tier 3, the conn scene left alone, and a frame that allocates nothing.

  it('draws a sub-Tier-3 fauna contact exactly as it draws a hull', async () => {
    // The server never attaches `fauna` below Tier 3, so a real snapshot
    // proves nothing about this gate. The payload is forged: an animal at
    // Tier 1 and Tier 2, each beside a hull at the same tier and the same
    // place, which it must be indistinguishable from (docs/bestiary.md §3).
    const world = await boot();
    try {
      world.frame(3);
      const forged = cannedSnapshot(360);
      const tick = forged.tick;
      forged.contacts = [
        {
          id: 901,
          tier: ResolutionTier.Contact,
          x: 1400,
          y: 1300,
          fauna: FaunaSpecies.Ashgrazer,
          tick,
        },
        { id: 902, tier: ResolutionTier.Contact, x: 1400, y: 1300, tick },
        {
          id: 903,
          tier: ResolutionTier.Bearing,
          x: 2200,
          y: 2000,
          depth: 1500,
          fauna: FaunaSpecies.Sounder,
          tick,
        },
        { id: 904, tier: ResolutionTier.Bearing, x: 2200, y: 2000, depth: 1500, tick },
      ];
      world.chart.applySnapshot(forged);
      world.conn.applySnapshot(forged);
      world.frame(2);

      const [faunaT1, hullT1, faunaT2, hullT2] = contactSymbols(world.app).slice(-4);
      assert.ok(faunaT1 && hullT1 && faunaT2 && hullT2, 'four forged symbols drawn');
      assert.ok(faunaT1.context.instructions.length > 0, 'the Tier-1 animal is its column');
      assert.equal(inkOf(faunaT1), inkOf(hullT1), 'a Tier-1 animal draws what a Tier-1 hull does');
      assert.ok(faunaT2.context.instructions.length > 0, 'the Tier-2 animal is its blob');
      assert.equal(inkOf(faunaT2), inkOf(hullT2), 'a Tier-2 animal draws what a Tier-2 hull does');
      for (const symbol of [faunaT1, faunaT2]) {
        assert.ok(stippleOf(symbol) === null, 'no dots were ever made for it');
      }

      // The positive control: the canned match's Tier-3 Draymaw, a ghost now,
      // is its shape in dots, so the probe above can see a stipple at all.
      const draymaw = contactSymbols(world.app)[5]!;
      assert.ok(showsStipple(draymaw), 'a Tier-3 animal is drawn as stipple');
    } finally {
      world.teardown();
    }
  });

  it('hides a creature’s dots the frame it is demoted below Tier 3', async () => {
    const world = await boot();
    const real = performance.now.bind(performance);
    let skew = 0;
    const clock = mock.method(performance, 'now', () => real() + skew);
    try {
      world.frame(3);
      const at = (tier: ResolutionTier, tick: number) => {
        const snapshot = cannedSnapshot(tick);
        const hollow: Contact = { id: 905, tier, x: 2000, y: 2000, depth: 1800, tick };
        if (tier >= ResolutionTier.Classification) hollow.fauna = FaunaSpecies.Hollow;
        snapshot.contacts = [hollow];
        world.chart.applySnapshot(snapshot);
        world.conn.applySnapshot(snapshot);
      };

      at(ResolutionTier.Classification, 360);
      // A second past its arrival, so the mark is faded in and a twentieth
      // of the way to a ghost.
      skew += 1000;
      world.frame(1);
      const hollow = contactSymbols(world.app).at(-1)!;
      const dots = stippleOf(hollow);
      assert.ok(dots !== null && dots.visible, 'classified: the shape in dots');
      assert.equal(dots.tint, FAUNA_COLOR, 'in the palette’s fauna colour');
      const alpha = TIER_STYLE[ResolutionTier.Classification].alpha;
      assert.ok(
        Math.abs(dots.alpha - alpha * 0.95) < 0.01,
        `at the contact's own alpha, saw ${dots.alpha}`
      );

      // The server now resolves it only to a bearing, and drops `fauna`.
      at(ResolutionTier.Bearing, 365);
      world.frame(1);
      assert.equal(showsStipple(hollow), false, 'demoted: the dots go the same frame');

      at(ResolutionTier.Classification, 370);
      world.frame(1);
      // Identity as a boolean: a failed `equal` on two Pixi objects has the
      // reporter inspect both whole scene graphs, which never finishes.
      assert.ok(stippleOf(hollow) === dots, 'and the same body comes back when it is earned');
      assert.ok(dots.visible);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('draws a whole roster at Tier 4 without touching the conn scene', async () => {
    const world = await boot();
    try {
      // The whole map in shot, so every creature below is on the glass.
      world.conn.focusWorld(CELL_M * COLS * 0.5, CELL_M * COLS * 0.5, 9000);
      const bare = cannedSnapshot(360);
      bare.contacts = bare.contacts.filter((contact) => contact.fauna === undefined);
      world.chart.applySnapshot(bare);
      world.conn.applySnapshot(bare);
      world.frame(5);
      const calls = world.gl.ledger.calls;
      const triangles = world.gl.ledger.triangles;
      assert.equal(publicStippleClouds(world.gl.lastScene), 2);

      // Every creature a full map seeds, of the roster's mix, all tracked.
      const species = DRIFT_ROSTER.flatMap((row) =>
        new Array<FaunaSpecies>(row.count).fill(row.species)
      );
      assert.equal(species.length, 48);
      const teeming = cannedSnapshot(365);
      teeming.contacts = [
        ...bare.contacts,
        ...species.map((fauna, i): Contact => ({
          id: 2000 + i,
          tier: ResolutionTier.Track,
          x: 500 + (i % 8) * 430,
          y: 500 + Math.floor(i / 8) * 520,
          depth: 900,
          hp: 40,
          maxHp: 100,
          fauna,
          tick: 365,
        })),
      ];
      world.chart.applySnapshot(teeming);
      world.conn.applySnapshot(teeming);
      world.frame(5);

      const creatures = contactSymbols(world.app).slice(-48);
      assert.equal(creatures.filter(showsStipple).length, 48, 'every creature is its dots');
      // Gate 6's counted half, and gate 5's conn half: the animals are overlay
      // ink, so the conn scene draws exactly what it drew without them. The
      // public clouds are still the two, and no probe key names a contact.
      assert.equal(world.gl.ledger.calls, calls, 'no draw call for any creature');
      assert.equal(world.gl.ledger.triangles, triangles, 'and no triangle');
      assert.equal(publicStippleClouds(world.gl.lastScene), 2, 'public life is still two draws');
      const probe = (
        globalThis as unknown as { window: { __perspectiveProbe: () => Record<string, unknown> } }
      ).window.__perspectiveProbe();
      assert.equal(
        Object.keys(probe).some((key) => key.includes('contact')),
        false
      );

      // A held camera: thirty frames build nothing and swap no pattern. A
      // frame picks a shared pattern and writes a tint and an alpha.
      const identities = treeIdentities(world.app.stage);
      const patterns = creatures.map((symbol) => stippleOf(symbol)!.context);
      world.frame(30);
      assert.deepEqual(treeIdentities(world.app.stage), identities, 'no display object allocated');
      assert.ok(
        creatures.every((symbol, i) => stippleOf(symbol)!.context === patterns[i]),
        'every body kept its pattern'
      );
    } finally {
      world.teardown();
    }
  });

  it('recycles a swept creature’s body rather than destroying it', async () => {
    // A body draws a shared pattern and Pixi's destroy leaves it subscribed to
    // it, so the pool keeps swept bodies for the next creature instead.
    const world = await boot();
    try {
      world.frame(3);
      const draymaw = contactSymbols(world.app)[5]!;
      const body = stippleOf(draymaw)!;
      assert.ok(body.visible);

      // The contact ghosts out: twenty seconds of wall clock, forged.
      const real = performance.now.bind(performance);
      const clock = mock.method(performance, 'now', () => real() + 21_000);
      try {
        const gone = cannedSnapshot(360);
        gone.contacts = [];
        world.chart.applySnapshot(gone);
        world.frame(2);
        assert.equal(body.destroyed, false, 'the body outlives its symbol');
        assert.ok(body.parent === null, 'but leaves the tree with it');

        const back = cannedSnapshot(420);
        world.chart.applySnapshot(back);
        world.frame(2);
      } finally {
        clock.mock.restore();
      }
      const returned = contactSymbols(world.app).find((symbol) => stippleOf(symbol) !== null);
      assert.ok(
        returned !== undefined && stippleOf(returned) === body,
        'the next creature wears it'
      );
    } finally {
      world.teardown();
    }
  });
});

describe('a held key acts once (#1348)', () => {
  it('takes no second toggle from a held key', async () => {
    // docs/ui-ux.md §9. Auto-repeat ran the action again on every repeat, and
    // the toggles read the selection off the last snapshot: a held Space flipped
    // Silent Running at the snapshot rate and ended wherever the release landed.
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      const toggles = () => world.log.calls.filter((call) => call.name === 'onToggleSilent').length;
      dispatchWindow('keydown', { code: 'Space', repeat: false });
      assert.equal(toggles(), 1, 'the premise: a press toggles');
      for (let i = 0; i < 3; i++) dispatchWindow('keydown', { code: 'Space', repeat: true });
      assert.equal(toggles(), 1, 'the key, held, toggled again');
    } finally {
      world.teardown();
    }
  });

  it('takes no second recall from a held digit, nor a second menu from a held Esc', async () => {
    // A repeat lands inside the double tap's window, so a held digit centred
    // the camera; and a held Esc opened the menu on every repeat.
    const world = await boot();
    try {
      const conn = world.conn as unknown as { target: { x: number; z: number } };
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      dispatchWindow('keydown', { code: 'Digit1', ctrlKey: true });
      world.chart.focusOn(500, 500);
      dispatchWindow('keydown', { code: 'Digit1' });
      const at = { x: conn.target.x, z: conn.target.z };
      for (let i = 0; i < 3; i++) dispatchWindow('keydown', { code: 'Digit1', repeat: true });
      assert.deepEqual({ x: conn.target.x, z: conn.target.z }, at, 'a held digit centred');

      const menus = () => world.log.calls.filter((call) => call.name === 'onOpenMenu').length;
      dispatchWindow('keydown', { code: 'Escape' });
      for (let i = 0; i < 3; i++) dispatchWindow('keydown', { code: 'Escape', repeat: true });
      assert.equal(menus(), 1, 'a held Esc opened the menu again');
    } finally {
      world.teardown();
    }
  });
});

describe('a letter with Ctrl or Cmd held is the browser’s (#2383)', () => {
  it('runs no command and is left to the browser, while Ctrl still assigns a group', async () => {
    // docs/ui-ux.md §9. Ctrl + C over a selected hull dropped a depth charge, and made its noise.
    const world = await boot();
    const orders = () => world.log.names().filter((name) => name !== 'onOpenMenu');
    try {
      // A gun with a band under it, so that C has a charge to drop.
      const snapshot = cannedSnapshot();
      const corvette = snapshot.units.find((unit) => unit.torpedoes !== undefined)!;
      Object.assign(corvette, { pressureRating: 3, depth: 900 });
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      selectHull(world, corvette);
      const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((letter) => `Key${letter}`);
      for (const held of [{ ctrlKey: true }, { metaKey: true }]) {
        for (const code of [...letters, 'Space']) {
          world.log.calls.length = 0;
          let kept = true;
          dispatchWindow('keydown', { code, ...held, preventDefault: () => (kept = false) });
          assert.deepEqual(orders(), [], `${JSON.stringify(held)} + ${code}`);
          assert.ok(kept, `${JSON.stringify(held)} + ${code} was taken from the browser`);
        }
      }
      const armed = world.chart as unknown as { pendingAttackMove: boolean; pendingBuild: unknown };
      assert.ok(!armed.pendingAttackMove && armed.pendingBuild === null, 'nor does it arm a click');

      dispatchWindow('keydown', { code: 'KeyC' });
      assert.ok(orders().includes('onDepthCharge'), 'the premise: C alone drops one');
      const chart = world.chart as unknown as { selected: Set<number> };
      const hull = [...chart.selected];
      dispatchWindow('keydown', { code: 'Digit3', ctrlKey: true });
      chart.selected.clear();
      dispatchWindow('keydown', { code: 'Digit3' });
      assert.deepEqual([...chart.selected], hull, 'Ctrl + 3 still assigns the group');
    } finally {
      world.teardown();
    }
  });
});

describe('renderer smoke test: input and teardown', () => {
  /**
   * The mission hold, through the input path rather than through the predicate.
   *
   * `movementHolds.test.ts` holds `heldWholly` and `movableIn`, which is the
   * rule; this is the wiring, and the wiring is what #708 got wrong twice. The
   * harvest branch of the context order handed its harvesters straight to the
   * server without ever consulting the hold, so the one gesture that reaches a
   * held hull was the one nobody filtered — and because a harvest order
   * republishes `MoveOrder` at 60 Hz against a 5 Hz clamp, the hull did not
   * twitch, it left. Asserted on the callbacks because those are what crosses
   * the wire: an order not sent is an order the server never has to refuse.
   */
  it('sends no order at all for a hull the mission is holding', async () => {
    /**
     * Both gestures, in one drive, with the hold on or off.
     *
     * The second right-click is the one #722's own review found missing. With
     * only a harvester selected and the click on a node, `handleContextOrder`
     * takes the harvest branch and `rest` — everything in the selection that is
     * *not* a harvester — is empty either way, so the `onMoveOrder` assertion
     * below used to hold whether the guard was there or not. The open-water
     * click reaches `movable` on the move branch instead, which is the path
     * that can actually fail.
     *
     * And the free leg is what proves the water click is open water: if the
     * offset happened to land on a node, the harvest branch would swallow it
     * again and the held leg would pass for the old reason. Ordered and named
     * rather than asserted only as an absence.
     */
    const drive = async (held: boolean): Promise<string[]> => {
      const world = await boot();
      try {
        const snapshot = cannedSnapshot();
        const harvester = snapshot.units.find((unit) => unit.throttle !== undefined);
        assert.ok(harvester !== undefined, 'the canned match has no harvester to hold');
        if (held) {
          world.chart.setMissionHolds([
            { unitId: harvester.id, reason: MovementHoldReason.Unreleased },
          ]);
        }
        world.chart.focusOn(harvester.x, harvester.y);
        world.frame(2);

        const canvas = world.app.canvas;
        const at = world.conn.projectPoint(harvester.x, harvester.y, harvester.depth);
        assert.ok(at.visible, 'the camera is looking at the hull we are about to click');
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
        }
        world.frame(1);

        // Right-click the field. This is the branch that used to bypass the
        // hold; a harvest order is a movement order and the shell may not send
        // one for a hull that is going nowhere.
        const node = cannedNodes()[0]!;
        const onField = world.conn.projectPoint(node.x, node.y, node.depth);
        // A right click is a press and a release: the order is given on release
        // (docs/ui-ux.md §9), so the press can still become the left + right drag.
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 2,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: onField.x,
            clientY: onField.y,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
          });
        }

        // Right-click open water, the same screen offset the plain move-order
        // case below uses to clear this very node.
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 2,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x + 120,
            clientY: at.y + 40,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
          });
        }

        return world.log.names();
      } finally {
        world.teardown();
      }
    };

    // The control, and it is load-bearing twice over: it proves both branches
    // are reachable in this arrangement, and it proves the water click is not
    // quietly landing on the field.
    const free = await drive(false);
    assert.ok(free.includes('onHarvestOrder'), `no harvest order at all, saw ${free.join(', ')}`);
    assert.ok(free.includes('onMoveOrder'), `no move order at all, saw ${free.join(', ')}`);

    const sent = await drive(true);
    assert.ok(!sent.includes('onHarvestOrder'), 'a held hull was sent to a field');
    assert.ok(!sent.includes('onMoveOrder'), 'a held hull was sent anywhere');
  });

  /**
   * The `W` key, which armed attack-move over a held selection — #722.
   *
   * ENGAGE, the *button* for the same action, has carried the hold as its
   * refusal since #708; the key never asked. §10.5 is about the action rather
   * than the affordance — the player "learns the rule before pressing, because
   * a refusal delivered afterwards teaches nothing" — so an armed mode whose
   * click the server throws away is that refusal deferred, whichever hand
   * reached it.
   *
   * It was worse on the key than on the button and #719 is why: the held hint
   * line replaced the movement bindings, and `ATTACK-MOVE armed` is one of
   * them, so the mode was armed with nothing on screen saying so or saying
   * that ESC cancels it.
   *
   * Hence the shape — arm, then *lift* the hold, then act. Asserting while the
   * hold is up would pass with the bug in, because the hold owns both the bar
   * and the order path either way.
   *
   * **What is asserted is the order, not the bar.** The refusal this fix adds
   * occupies the hint line for `REFUSAL_MS` (`hintLine`'s first branch), so a
   * bar that fails to say `ATTACK-MOVE armed` proves only that something else
   * is written there — a later change that armed the mode *and* refused would
   * read as a pass. The armed mode's one real effect is what a left click on
   * the water becomes, so that is the assertion; the bar is checked second,
   * for the half of the defect that is about what the player can see.
   */
  it('arms no attack-move on a selection the mission is holding whole', async () => {
    const armed = async (
      held: boolean
    ): Promise<{ ordered: boolean; bar: string | null; reason: string | null }> => {
      const world = await boot();
      try {
        const snapshot = cannedSnapshot();
        // A hull with no throttle: `hintLine` answers for a harvester before
        // it ever reaches the armed branch, so a harvester cannot see this.
        const fighter = snapshot.units.find((unit) => unit.throttle === undefined);
        assert.ok(fighter !== undefined, 'the canned match has no fighter to arm');
        if (held) {
          world.chart.setMissionHolds([
            { unitId: fighter.id, reason: MovementHoldReason.Unreleased },
          ]);
        }
        world.chart.focusOn(fighter.x, fighter.y);
        world.frame(2);

        const canvas = world.app.canvas;
        const at = world.conn.projectPoint(fighter.x, fighter.y, fighter.depth);
        assert.ok(at.visible, 'the camera is looking at the hull we are about to select');
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
        }
        world.frame(1);

        dispatchWindow('keydown', { code: 'KeyW' });
        // The hold comes off, so nothing downstream can refuse on its own
        // account and what happens next is the mode's doing alone. Nothing
        // re-presses the key.
        world.chart.setMissionHolds([]);
        world.frame(1);
        const bar = textSaying(world.app.stage, 'ATTACK-MOVE armed');
        // `movementHolds.ts`'s own `HOLD_TEXT` for `Unreleased`, which is
        // §10.5's wording rather than this component's markup. Read after the
        // hold is lifted on purpose: `refuse` parks its reason on the bar for
        // `REFUSAL_MS`, so what is on screen here is the press answering for
        // itself rather than the steady-state held line.
        const reason = textSaying(world.app.stage, 'held — not released yet');

        // The water, left button: the one thing an armed mode does.
        // Press and release: an armed click is given on release, as a right
        // click is, so the press can still become the left + right drag (§9).
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x + 140,
            clientY: at.y + 60,
            shiftKey: false,
          });
        }
        return { ordered: world.log.first('onAttackMoveOrder') !== undefined, bar, reason };
      } finally {
        world.teardown();
      }
    };

    // The control first, because it is what makes the case below mean
    // anything: the key does arm, the click does become an attack-move, and
    // this test can see both when they happen.
    const free = await armed(false);
    assert.ok(free.ordered, 'the control never armed at all, so the case below proves nothing');
    assert.ok(free.bar !== null, 'the control armed without the bar ever saying so');
    assert.equal(free.reason, null, 'nothing was refused, so nothing should be giving a reason');

    const held = await armed(true);
    assert.equal(
      held.ordered,
      false,
      'the W key armed an attack-move over a selection the mission is holding'
    );
    assert.equal(held.bar, null, 'and the bar announced a mode that should not have armed');
    // The other half of the fix, and the half an absence cannot hold: §7 wants
    // the refusal *stated*, and ENGAGE's mirror is its `refusal`, not merely
    // its greying. Without this, deleting `this.refuse(held)` and keeping the
    // bare `return` leaves the whole suite green — the press would fail
    // silently, which is the half of #722 item 3 that made the key worse than
    // the button rather than merely different.
    assert.equal(held.reason, 'held — not released yet', 'the refused press never said why');
  });

  /**
   * Both routes to attack-move under a weapons lock — #989.
   *
   * ENGAGE greyed under the lock with no `refusal`, so a press said nothing,
   * and `W` armed anyway: the click painted an attack-move for what
   * `orderAttackMove` turns into a plain move. §7 wants the grey-out "with a
   * reason attached", never silently, and the mission's reason is the one.
   *
   * The #722 test's shape, for its reason: arm, *lift* the lock, then click,
   * so the order is the press's doing alone. The button is pressed where its
   * label is drawn — `paintCommandBar` centres the label on the cell, and
   * `pressBarButton` hit-tests the same cell.
   */
  it('arms no attack-move under a weapons lock, from the key or ENGAGE', async () => {
    const reason = 'weapons cold — the hardpoints are on the table';
    const armed = async (
      route: 'key' | 'button',
      locked: boolean
    ): Promise<{ ordered: boolean; bar: string | null; reason: string | null }> => {
      const world = await boot();
      try {
        const fighter = cannedSnapshot().units.find((unit) => unit.throttle === undefined);
        assert.ok(fighter !== undefined, 'the canned match has no fighter to arm');
        if (locked) world.chart.setMissionLocks([{ ability: 'weapons', reason }]);
        world.chart.focusOn(fighter.x, fighter.y);
        world.frame(2);

        const canvas = world.app.canvas;
        const at = world.conn.projectPoint(fighter.x, fighter.y, fighter.depth);
        assert.ok(at.visible, 'the camera is looking at the hull we are about to select');
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
        }
        world.frame(1);

        if (route === 'key') {
          dispatchWindow('keydown', { code: 'KeyW' });
        } else {
          const engage = barLabel(world, 'ENGAGE');
          canvas.dispatch('pointerdown', {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: engage.x,
            clientY: engage.y,
          });
        }
        world.chart.setMissionLocks([]);
        world.frame(1);
        const bar = textSaying(world.app.stage, 'ATTACK-MOVE armed');
        const said = textSaying(world.app.stage, reason);

        // Press and release: an armed click is given on release, as a right
        // click is, so the press can still become the left + right drag (§9).
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x + 140,
            clientY: at.y + 60,
            shiftKey: false,
          });
        }
        return {
          ordered: world.log.first('onAttackMoveOrder') !== undefined,
          bar,
          reason: said,
        };
      } finally {
        world.teardown();
      }
    };

    for (const route of ['key', 'button'] as const) {
      // The control: unlocked, this route arms and the click is an attack-move.
      const free = await armed(route, false);
      assert.ok(
        free.ordered,
        `${route}: the control never armed, so the case below proves nothing`
      );
      assert.ok(free.bar !== null, `${route}: the control armed without the bar saying so`);
      assert.equal(free.reason, null, `${route}: nothing was refused, yet a reason is showing`);

      const locked = await armed(route, true);
      assert.equal(locked.ordered, false, `${route}: armed an attack-move under a weapons lock`);
      assert.equal(locked.bar, null, `${route}: the bar announced a mode that should not arm`);
      assert.equal(locked.reason, reason, `${route}: the refused press never said why`);
    }
  });

  it('lets go of the text a panel had selected, on any press on the water (#2623)', async () => {
    // A browser answers Shift + click by carrying its selection on to there: with two hulls in hand
    // the third turned every panel's text blue. It can carry on nothing that is not selected.
    const world = await boot();
    try {
      for (const [button, shiftKey] of [
        [0, false],
        [0, true],
        [2, true],
      ] as const) {
        pageSelection.rangeCount = 1;
        const press = { button, shiftKey, pointerId: 1, pointerType: 'mouse', clientX: 640 };
        world.app.canvas.dispatch('pointerdown', { ...press, clientY: 300 });
        assert.equal(pageSelection.rangeCount, 0, `button ${button}, Shift ${shiftKey}`);
        world.app.canvas.dispatch('pointerup', { ...press, clientY: 300 });
      }
    } finally {
      world.teardown();
      pageSelection.rangeCount = 0;
    }
  });

  it('gives the keys back once a control is clicked, and leaves them to one reached by Tab (#2633)', async () => {
    // docs/ui-ux.md §11. A click on an order's line looks at the place it names, and the next key is
    // the next order: `W` did nothing there, and nor did `0`, until the water was clicked.
    const world = await boot();
    const control = (kind: string) => {
      const marks = new Set<string>();
      const self = {
        closest: (selector: string): unknown => (selector.includes(kind) ? self : null),
        setAttribute: (name: string) => void marks.add(name),
        removeAttribute: (name: string) => void marks.delete(name),
        // What App.css reads to leave the focus ring off it.
        pressed: () => marks.has('data-pressed'),
      };
      return self;
    };
    const [row, other, field] = [control('button'), control('button'), control('input')];
    /** Whether the match took the key from the page as it went down, and as it came up. */
    const press = (code: string, target?: object) =>
      ['keydown', 'keyup'].map((type) => {
        let taken = false;
        const preventDefault = () => void (taken = true);
        dispatchWindow(type, { code, preventDefault, ...(target ? { target } : {}) });
        return taken;
      });
    const click = (target: object) => dispatchWindow('pointerdown', { target });
    const armsOn = (target?: object): boolean => {
      press('KeyW', target);
      const armed = (world.chart as unknown as { pendingAttackMove: boolean }).pendingAttackMove;
      if (armed) press('Escape', target);
      return armed;
    };
    const silences = () => world.log.names().filter((name) => name === 'onToggleSilent').length;
    try {
      press('Digit0');
      assert.equal(armsOn(), true, 'the premise: an army in hand, and W arms');
      assert.equal(armsOn(row), false, 'reached by Tab, the button keeps its keys');
      click(row);
      assert.equal(armsOn(row), true, 'clicked, it gives them back');
      assert.equal(row.pressed(), true, 'and is marked, so that no ring says they are its own');
      assert.equal(armsOn(other), false, 'and one reached by Tab from there has its own');
      const before = silences();
      // A browser presses a button as Space comes up, unless both are taken from it.
      assert.deepEqual(press('Space', row), [true, true]);
      assert.equal(silences(), before + 1, 'and is one order');
      press('Tab', row);
      assert.equal(armsOn(row), false, 'walked back to by Tab, it is the keyboard’s again');
      assert.equal(row.pressed(), false, 'and wears its ring');
      click(row);
      click(other);
      assert.deepEqual([row.pressed(), other.pressed()], [false, true], 'one at a time');
      // Under a menu every key is the keyboard's, so the button that opened it wears its ring again.
      world.chart.setMenuOpen(true);
      press('ArrowDown', other);
      world.chart.setMenuOpen(false);
      assert.equal(other.pressed(), false, 'a key under the menu takes the mark off');
      assert.equal(armsOn(other), false, 'and the button has its keys');
      click(field);
      assert.equal(armsOn(field), false, 'a text field keeps its keys however it was reached');
    } finally {
      world.teardown();
    }
  });

  it('turns a click and a right-click into a move order', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const hull = snapshot.units[0]!;
      world.chart.focusOn(hull.x, hull.y);
      world.frame(2);

      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
      assert.ok(at.visible, 'the camera is looking at the hull we are about to click');

      canvas.dispatch('pointerdown', {
        button: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: at.x,
        clientY: at.y,
      });
      canvas.dispatch('pointerup', {
        button: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: at.x,
        clientY: at.y,
      });
      world.frame(1);

      // A right click is a press and a release: the order is given on release
      // (docs/ui-ux.md §9), so the press can still become the left + right drag.
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 2,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x + 120,
          clientY: at.y + 40,
          shiftKey: false,
          ctrlKey: false,
          metaKey: false,
        });
      }

      const order = world.log.first('onMoveOrder');
      assert.ok(order !== undefined, `expected a move order, saw ${world.log.names().join(', ')}`);
      assert.deepEqual(
        order[0],
        [hull.id],
        'the hull that was clicked is the hull that was ordered'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * A right click is given on release — docs/ui-ux.md §9, "A click is a point
   * in the water" (#1132). On release, so the press can still become the left
   * + right drag; from where it was pressed, with the press's modifiers, so a
   * hand that drifts or lets go of Shift before letting go of the button does
   * not move the order.
   */
  it('gives a right click on release, from the press, at the depth it landed on', async () => {
    const world = await boot();
    try {
      const hull = cannedSnapshot().units[0]!;
      world.chart.focusOn(hull.x, hull.y);
      world.frame(2);
      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
      assert.ok(at.visible, 'the camera is looking at the hull we are about to click');
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);

      const press = { x: at.x + 120, y: at.y + 40 };
      canvas.dispatch('pointerdown', {
        button: 2,
        buttons: 2,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: press.x,
        clientY: press.y,
        shiftKey: true,
        ctrlKey: false,
        metaKey: false,
      });
      assert.equal(world.log.first('onMoveOrder'), undefined, 'nothing is ordered on the press');

      canvas.dispatch('pointerup', {
        button: 2,
        buttons: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: press.x + 30,
        clientY: press.y - 20,
        shiftKey: false,
        ctrlKey: false,
        metaKey: false,
      });
      const order = world.log.first('onMoveOrder');
      assert.ok(order !== undefined, `expected a move order, saw ${world.log.names().join(', ')}`);
      const water = world.conn.resolveWater(press.x, press.y);
      assert.deepEqual(
        order,
        [[hull.id], water.x, water.y, true, water.depthM],
        'the press’s point, its depth and its Shift — not the release’s'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * The left + right drag is the camera, and the chord is not timing-critical
   * (docs/ui-ux.md §9, §11): either button may land first. A browser reports
   * the second button as a move whose `buttons` mask holds both, which is how
   * this drives it. Neither click the presses were about to make is given.
   */
  it('turns a left + right press into the camera, in either order, and gives no click', async () => {
    const rig = (): { focus: { xM: number; zM: number; depthM: number | null } } =>
      (
        globalThis as unknown as {
          window: { __perspectiveProbe: () => Record<string, unknown> };
        }
      ).window.__perspectiveProbe() as never;

    for (const first of [0, 2] as const) {
      const world = await boot();
      try {
        const hull = cannedSnapshot().units[0]!;
        world.chart.focusOn(hull.x, hull.y);
        world.frame(2);
        const canvas = world.app.canvas;
        const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
        for (const type of ['pointerdown', 'pointerup']) {
          canvas.dispatch(type, {
            button: 0,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: at.x,
            clientY: at.y,
          });
        }
        world.frame(1);
        world.log.calls.length = 0;
        const before = rig().focus;
        assert.equal(before.depthM, null, 'the premise: the focus starts on the seabed');

        const x = at.x + 120;
        const y = at.y + 40;
        const press = (type: string, button: number, buttons: number, dx = 0, dy = 0) =>
          canvas.dispatch(type, {
            button,
            buttons,
            pointerId: 1,
            pointerType: 'mouse',
            clientX: x + dx,
            clientY: y + dy,
            shiftKey: false,
            ctrlKey: false,
            metaKey: false,
          });
        press('pointerdown', first, first === 0 ? 1 : 2);
        press('pointermove', first === 0 ? 2 : 0, 3); // the other button joins
        press('pointermove', -1, 3, 40, 60); // across 40 px, and 60 px down
        press('pointermove', first, first === 0 ? 2 : 1, 40, 60); // one lets go
        press('pointerup', first === 0 ? 2 : 0, 0, 40, 60); // then the other

        world.frame(1);
        const after = rig().focus;
        assert.ok(after.xM < before.xM, `first ${first}: the drag across did not pan sideways`);
        assert.ok(after.depthM !== null, `first ${first}: the drag down did not raise the focus`);
        // Off the seabed under where the pan left the focus, which is where the
        // rise was measured from.
        const seabed = world.conn.seabedDepthAt(after.xM, after.zM);
        assert.ok(
          Math.abs(after.depthM - (seabed - 60 * FOCUS_DRAG_M_PER_PX)) <= 1,
          `first ${first}: 60 px down is ${60 * FOCUS_DRAG_M_PER_PX} m up, not ` +
            `${(seabed - after.depthM).toFixed(0)}`
        );
        for (const name of ['onMoveOrder', 'onAttackOrder', 'onHarvestOrder', 'onRallyOrder']) {
          assert.equal(world.log.first(name), undefined, `first ${first}: a click gave ${name}`);
        }
        assert.ok(
          textSaying(world.app.stage, '1 selected') !== null,
          `first ${first}: the left press resolved as a marquee and changed the selection`
        );
      } finally {
        world.teardown();
      }
    }
  });

  /**
   * docs/ui-ux.md §2 puts the orders panel top-left, "clear of the depth
   * ribbon". The panel's `left` is `RIBBON_UNITS`, so the ribbon's labels have
   * to end inside that claim, or `SHELF` is drawn under the panel as it was at
   * x = 40 (#1650). Measured from the labels the ribbon actually drew.
   */
  it("keeps the ribbon's labels inside the edge the orders panel stands clear of (#1650)", async () => {
    const world = await boot();
    try {
      const corvette = cannedSnapshot().units.find((unit) => unit.id === 11)!;
      world.chart.focusOn(corvette.x, corvette.y);
      world.frame(2);
      const at = world.conn.projectPoint(corvette.x, corvette.y, corvette.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);

      const labels: Text[] = [];
      const walk = (node: Container): void => {
        if (!node.visible) return;
        if (node instanceof Text && ['LID', 'SHELF', 'MID', 'ABYSS', 'DUCT'].includes(node.text)) {
          labels.push(node);
        }
        for (const child of node.children) walk(child as Container);
      };
      walk(world.app.stage);
      assert.deepEqual(
        labels.map((label) => label.text).sort(),
        ['ABYSS', 'DUCT', 'LID', 'MID', 'SHELF'],
        'the premise: a selection draws the ribbon and all five of its names'
      );

      const column = RIBBON_LABEL_X;
      for (const label of labels) {
        assert.equal(label.x, column, `${label.text} left the label column`);
        assert.ok(
          label.x + label.width <= column + RIBBON_LABEL_ROOM,
          `${label.text} ends at ${label.x + label.width}, past the ${column + RIBBON_LABEL_ROOM} the panel clears`
        );
      }
      assert.ok(RIBBON_UNITS > column + RIBBON_LABEL_ROOM, 'the panel stands on the labels');
    } finally {
      world.teardown();
    }
  });

  /**
   * The same promise at the panel's foot. `.objectives` stands 74 units down
   * and is capped at the screen less `PANEL_CAP_UNITS`, so at its cap its foot
   * has to stay above the ribbon's depth readout, whose previews run under the
   * panel's left edge. Capped off the hint line alone, the foot covered the
   * readout's top 8 units (#1668). Since the glass the readout stands in a
   * capsule 44 units tall (docs/ui-ux.md §2, #2182), so the foot clears the
   * capsule's top, measured from the readout the ribbon drew inside it.
   */
  it("keeps the orders panel's cap clear of the ribbon's depth readout (#1668)", async () => {
    const world = await boot();
    try {
      const corvette = cannedSnapshot().units.find((unit) => unit.id === 11)!;
      world.chart.focusOn(corvette.x, corvette.y);
      world.frame(2);
      const at = world.conn.projectPoint(corvette.x, corvette.y, corvette.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);

      const readouts: Text[] = [];
      const walk = (node: Container): void => {
        if (!node.visible) return;
        // The ribbon's own column: the scope's range rings read in metres too.
        if (node instanceof Text && /^[\d,]+ m/.test(node.text) && node.x < RIBBON_UNITS) {
          readouts.push(node);
        }
        for (const child of node.children) walk(child as Container);
      };
      walk(world.app.stage);
      assert.equal(readouts.length, 1, 'the premise: a selection draws the depth readout');
      const readout = readouts[0]!;
      // The capsule the readout stands in, read off the renderer: its words
      // inside it, and its top what the panel's foot has to clear.
      const capsule = (
        world.chart as unknown as {
          readoutCapsule: { x: number; y: number; w: number; h: number } | null;
        }
      ).readoutCapsule;
      assert.ok(capsule !== null, 'the readout stands in its capsule');
      assert.ok(
        readout.y >= capsule.y && readout.y + readout.height <= capsule.y + capsule.h,
        `the readout at ${readout.y} stands outside its capsule at ${capsule.y}`
      );

      // App.css's `top`, the strip and its gap, then the content-box
      // max-height as App.css writes it, with the glass's padding and the 1 px
      // border top and bottom outside it; the scale is 100%. Read rather than
      // assumed: each navy's glass pads the panel by its small band (#2182),
      // and a cap that did not take the padding back stood on the readout.
      const rules = parseCss(APP_CSS);
      const declared = (selector: string, property: string): string => {
        const found = rules
          .filter((rule) => rule.condition === null && rule.selector === selector)
          .flatMap((rule) => rule.declarations)
          .filter(([name]) => name === property);
        assert.ok(found.length > 0, `App.css gives ${selector} a ${property}`);
        return found[found.length - 1]![1];
      };
      const cap = declared('.objectives', 'max-height');
      assert.equal(declared('.objectives', 'top'), `${RIBBON_TOP}px`);
      assert.equal(declared('[data-dress] .objectives', 'padding'), 'var(--dress-pad)');
      assert.equal(declared('[data-dress] .objectives', '--dress-pad'), 'var(--dress-band-small)');
      const pads = [
        0,
        ...['bronze', 'seaglass', 'slate', 'cyanotype'].map((dress) =>
          Number.parseFloat(declared(`[data-dress='${dress}']`, '--dress-band-small'))
        ),
      ];
      const footAt = (capUnits: number, pad: number): number => {
        const sum = cap
          .replace(/var\(--ui-scale(?:,\s*[^)]*)?\)/g, '1')
          .replace(/var\(--panel-cap-units(?:,\s*[^)]*)?\)/g, String(capUnits))
          .replace(/var\(--dress-pad(?:,\s*[^)]*)?\)/g, String(pad))
          .replace(/(\d+(?:\.\d+)?)vh/g, (_, n: string) =>
            String((Number(n) / 100) * world.app.screen.height)
          )
          .replace(/(\d+(?:\.\d+)?)px/g, '$1')
          .replace(/^calc\(([\s\S]*)\)$/, '$1');
        assert.match(sum, /^[\d.\s+\-*/()]+$/, `\`${cap}\` reads as arithmetic`);
        return RIBBON_TOP + (Function(`return (${sum});`)() as number) + 2 * pad + 2;
      };
      const hintLineAlone = RIBBON_TOP + CONSOLE_HEIGHT + HINT_LINE_HEIGHT + 4;
      for (const pad of pads) {
        assert.ok(
          footAt(PANEL_CAP_UNITS, pad) < capsule.y,
          `padded by ${pad}, the panel's foot at ${footAt(PANEL_CAP_UNITS, pad)} covers the readout's capsule at ${capsule.y}`
        );
        assert.ok(
          footAt(hintLineAlone, pad) > capsule.y,
          "the control: a cap off the hint line alone reaches past the capsule's top"
        );
      }
    } finally {
      world.teardown();
    }
  });

  /**
   * Holding `Alt` previews the click under the cursor (docs/ui-ux.md §8): a
   * climb into open water says how long it takes, and a click on ground below a
   * selected hull's rating says the hull will stop short of it — following
   * stops where the ground falls past the rating, and never crushes
   * (docs/systems-depth.md §2).
   */
  it('previews the click under Alt, and says where following stops short of the floor', async () => {
    const world = await boot();
    try {
      // The Corvette, PR-2 through the Consortium's baseline, at 1,200 m.
      const corvette = cannedSnapshot().units.find((unit) => unit.id === 11)!;
      world.chart.focusOn(corvette.x, corvette.y);
      world.frame(2);
      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(corvette.x, corvette.y, corvette.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      dispatchWindow('keydown', { code: 'AltLeft' });
      const hover = (x: number, y: number) => {
        canvas.dispatch('pointermove', {
          button: -1,
          buttons: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: x,
          clientY: y,
        });
        world.frame(1);
      };

      // Home, over the trench: 3,200 m ground the Corvette is not rated for.
      world.conn.home();
      world.conn.focusWorld(3500, 3500);
      const trench = world.conn.projectPoint(3500, 3500, null);
      hover(trench.x, trench.y);
      const dive = textSaying(world.app.stage, 'DIVE');
      assert.ok(dive !== null, 'no dive preview over the trench');
      assert.match(dive, /FLOOR · PR EDGE/, `the preview read ${dive}`);
      assert.doesNotMatch(dive, /CRUSH/, 'following stops at the rating; it never crushes');

      // The same ground in the hull's own ring, for a place as deep: the click takes it down there
      // (docs/ui-ux.md §10.5, #2600), and §8 has the price of that said before the press.
      const ring = { id: 'furrow', label: 'Bare rock.', name: 'The second furrow', radiusM: 250 };
      const mission = {
        missionId: 'seeding-deep-furrow',
        tick: 0,
        markers: [{ ...ring, x: 3500, y: 3500, taker: { unitId: corvette.id, depthM: 3200 } }],
        objectives: [],
        locks: [],
        held: [],
        sigBudget: 45,
        debtS: 0,
      };
      world.chart.setMissionMarkers(mission);
      hover(trench.x, trench.y);
      const down = textSaying(world.app.stage, 'DIVE');
      assert.match(down ?? '', /CRUSH · FLOOR$/, `the preview in the ring read ${down}`);
      world.chart.setMissionMarkers({ ...mission, markers: [] });

      // Raised into open water above the Corvette: a climb, and its seconds.
      world.conn.focusWorld(2000, 2000);
      world.conn.raiseFocusBy(1500);
      const centre = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(centre.x, centre.y);
      const rise = textSaying(world.app.stage, 'RISE');
      assert.ok(rise !== null, 'no climb preview in open water');
      assert.match(rise, /^RISE \d+s$/, `the preview read ${rise}`);

      // A metre above the Corvette's own depth: a climb inside the arrival
      // epsilon, which the depth system snaps to at once, so the move has no
      // vertical part to price, and the readout says so rather than `RISE 0s`.
      world.conn.raiseFocusBy(world.conn.focusDepth() - (corvette.depth - 1));
      const own = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(own.x, own.y);
      const level = textSaying(world.app.stage, 'LEVEL');
      assert.equal(level, 'LEVEL', `the preview at the hull's own depth read ${level}`);

      // A metre below it snaps too, so it is never charged the descent's SIG,
      // and a hull that is not silent pays nothing for it (#1246).
      world.conn.raiseFocusBy(-2);
      const below = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(below.x, below.y);
      const shallow = textSaying(world.app.stage, 'LEVEL');
      assert.equal(shallow, 'LEVEL', `a metre below a hull that is not silent read ${shallow}`);

      // Silent, the same metre costs the silence a deeper depth order breaks,
      // and the readout names that rather than a SIG it will not pay.
      const silent = cannedSnapshot();
      silent.units.find((unit) => unit.id === 11)!.silentRunning = true;
      world.chart.applySnapshot(silent);
      world.conn.applySnapshot(silent);
      world.frame(1);
      hover(below.x, below.y);
      const breaks = textSaying(world.app.stage, 'DIVE');
      assert.equal(breaks, 'DIVE · BREAKS SILENCE', `a metre below a silent hull read ${breaks}`);

      // A metre above it keeps the silence: only a deeper order breaks it.
      world.conn.raiseFocusBy(2);
      const above = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(above.x, above.y);
      const kept = textSaying(world.app.stage, 'LEVEL');
      assert.equal(kept, 'LEVEL', `a metre above a silent hull read ${kept}`);

      // Past the snap it is a dive, charged as one.
      world.conn.raiseFocusBy(-12);
      const past = world.conn.projectPoint(2000, 2000, world.conn.focusDepth());
      hover(past.x, past.y);
      const deeper = textSaying(world.app.stage, 'DIVE');
      assert.match(deeper ?? '', /^DIVE \d+ SIG$/, `eleven metres below the hull read ${deeper}`);

      // On the ground, a follow mark inside the snap breaks nothing, silent or
      // not: the follow mode holds its station without a depth order
      // (`depth.ts`). The silent Corvette a metre above the trench's follow
      // depth, which is the deepest a hull may be ordered.
      const deep = cannedSnapshot();
      const sunk = deep.units.find((unit) => unit.id === 11)!;
      sunk.silentRunning = true;
      sunk.depth = DEPTH.MAX_M - 1;
      world.chart.applySnapshot(deep);
      world.conn.applySnapshot(deep);
      world.frame(1);
      world.conn.home();
      world.conn.focusWorld(3500, 3500);
      const ground = world.conn.projectPoint(3500, 3500, null);
      hover(ground.x, ground.y);
      const held = textSaying(world.app.stage, 'LEVEL');
      assert.equal(held, 'LEVEL · FLOOR · PR EDGE', `a follow mark a metre down read ${held}`);

      // And a climb that ends below the rating still says so (§8): `CRUSH`
      // follows every first word, as the threat colour does.
      world.conn.raiseFocusBy(world.conn.focusDepth() - 2500);
      const climb = world.conn.projectPoint(3500, 3500, world.conn.focusDepth());
      hover(climb.x, climb.y);
      const crushed = textSaying(world.app.stage, 'RISE');
      assert.match(crushed ?? '', /^RISE \d+s · CRUSH$/, `a climb to 2,500 m read ${crushed}`);
    } finally {
      world.teardown();
    }
  });

  /**
   * The PR badge and the crush warning read the band the server says the hull
   * owns (docs/ui-ux.md §8). A bought refit is that band
   * (docs/systems-progression.md §2), and the roster alone read a refitted
   * hull one band low, with `PR EDGE` over ground its rating holds (#1245).
   */
  it("reads a refitted hull's own band, and rents nothing it owns (#1245)", async () => {
    const world = await boot();
    try {
      // The Corvette is PR-2 on the roster, at 1,200 m; refitted, it owns PR-3.
      const refitted = cannedSnapshot();
      const corvette = refitted.units.find((unit) => unit.id === 11)!;
      corvette.pressureRating = 3;
      world.chart.applySnapshot(refitted);
      world.conn.applySnapshot(refitted);
      world.chart.focusOn(corvette.x, corvette.y);
      world.frame(2);
      const canvas = world.app.canvas;
      const at = world.conn.projectPoint(corvette.x, corvette.y, corvette.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      const badge = () => textContents(world.app.stage).filter((line) => /^PR\d/.test(line));
      assert.deepEqual(badge(), ['PR3'], 'owned, so it reads in the base and not as PR2+1');

      // Over the trench's 3,200 m ground the PR-2 Corvette stops short; the
      // refitted one follows the floor all the way down.
      dispatchWindow('keydown', { code: 'AltLeft' });
      world.conn.home();
      world.conn.focusWorld(3500, 3500);
      const trench = world.conn.projectPoint(3500, 3500, null);
      canvas.dispatch('pointermove', {
        button: -1,
        buttons: 0,
        pointerId: 1,
        pointerType: 'mouse',
        clientX: trench.x,
        clientY: trench.y,
      });
      world.frame(1);
      const dive = textSaying(world.app.stage, 'DIVE');
      assert.ok(dive !== null, 'no dive preview over the trench');
      assert.match(dive, /· FLOOR$/, `the refitted Corvette's preview read ${dive}`);

      // A Spire's grant on top is still rented, and still reads as rented.
      corvette.pressureBonus = 1;
      world.chart.applySnapshot(refitted);
      world.conn.applySnapshot(refitted);
      world.frame(1);
      assert.deepEqual(badge(), ['PR3+1'], 'the owned band, then the rented one');
    } finally {
      world.teardown();
    }
  });

  /**
   * The digits are the game's (docs/ui-ux.md §9): `1`–`9` recall a group,
   * `Ctrl` + digit assigns one, and `0` selects the army. The browser binds
   * the same chords to switching tabs and resetting the zoom, so a digit the
   * renderer handled must cancel the browser's default (#1220).
   */
  it('cancels the browser default on every digit it handles', async () => {
    const world = await boot();
    try {
      world.frame(2);
      let prevented = 0;
      const cancels = (code: string, held: Record<string, boolean> = {}): boolean => {
        const before = prevented;
        const preventDefault = (): void => {
          prevented += 1;
        };
        dispatchWindow('keydown', { code, ...held, preventDefault });
        dispatchWindow('keyup', { code, ...held });
        return prevented > before;
      };
      assert.ok(cancels('Digit2', { ctrlKey: true }), 'Ctrl + 2 assigns, and keeps the tab');
      assert.ok(cancels('Digit2', { metaKey: true }), 'so does Cmd + 2 on a Mac');
      assert.ok(cancels('Digit2'), 'a recall is the game’s too');
      assert.ok(cancels('Digit0', { ctrlKey: true }), 'Ctrl + 0 selects the army, not the zoom');
    } finally {
      world.teardown();
    }
  });

  it('detaches every listener it attached', async () => {
    const before = windowListenerCount();
    const world = await boot();
    world.frame(2);

    const canvas = world.app.canvas;
    assert.ok(canvas.listenerCount() > 0, 'the canvas is listening while mounted');
    assert.ok(windowListenerCount() > before, 'so is the window');

    world.teardown();

    assert.equal(canvas.listenerCount(), 0, 'the canvas listeners are gone');
    assert.equal(windowListenerCount(), before, 'and so are the window listeners');
    assert.equal(world.app.destroyed, true, 'the application was destroyed');
    assert.equal(world.gl.disposed, true, 'and the GL renderer was disposed');

    // A key pressed after teardown reaches nothing. This is the leak that
    // survives a StrictMode double-mount and drives the next match's camera.
    dispatchWindow('keydown', { code: 'KeyW' });
  });
});

describe('one click is armed at a time (#1335)', () => {
  it('gives the click to a build armed over an armed attack-move', async () => {
    // docs/ui-ux.md §9: the last one armed. `W` already dropped a pending
    // build, but a build key left an armed attack-move standing, and the click
    // the hint bar promised the Refinery went out as an attack-move.
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      dispatchWindow('keydown', { code: 'KeyW' });
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'ATTACK-MOVE armed') !== null, 'the premise: armed');
      dispatchWindow('keydown', { code: 'KeyR' });
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'placing ') !== null, 'the premise: a build armed');

      // The water, pressed and released: an armed click is given on release.
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: 700,
          clientY: 400,
        });
      }
      assert.equal(world.log.first('onAttackMoveOrder'), undefined, 'the click attack-moved');
      assert.equal(world.log.first('onBuild')?.[0], StructureKind.Refinery, 'and placed nothing');
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/audio-direction.md §12, "Three interface cues" (#1600): the renderer
 * says which of the three a click was, where the thing it says is drawn.
 * Whether it sounds is the engine's setting, asserted in audioEngine.test.ts.
 */
describe('the interface cues the renderer reports (#1600)', () => {
  const cues = (world: Booted): unknown[] =>
    world.log.calls.filter((call) => call.name === 'onInterfaceCue').map((call) => call.args[0]);

  it('reports an order where its marker paints, and nothing for a selection', async () => {
    const world = await boot();
    try {
      const hull = cannedSnapshot().units[0]!;
      world.chart.focusOn(hull.x, hull.y);
      world.frame(2);
      const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      assert.deepEqual(cues(world), [], 'selecting a hull is not an order');

      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 2,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x + 120,
          clientY: at.y + 40,
        });
      }
      assert.ok(world.log.first('onMoveOrder') !== undefined, 'the premise: a move was sent');
      assert.deepEqual(cues(world), ['order'], 'one move, one order cue');
    } finally {
      world.teardown();
    }
  });

  it('reports a placement when the armed build is sent', async () => {
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'KeyR' });
      world.frame(1);
      assert.deepEqual(cues(world), [], 'arming is not placing');
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: 700,
          clientY: 400,
        });
      }
      assert.equal(world.log.first('onBuild')?.[0], StructureKind.Refinery, 'the premise: placed');
      assert.deepEqual(cues(world), ['placed']);
    } finally {
      world.teardown();
    }
  });

  it('yields the hint line to a panel standing on its row, a clause at a time', async () => {
    // docs/free-water-slice.md §9: the study's legend takes the hint row's
    // right end, and at a raised UI scale a hint run under it reads as
    // covered. The shell hands the legend across as a floating panel, in
    // canvas px (panelRects.ts); the host here is 1280 by 720 at scale 1.
    const world = await boot();
    try {
      world.frame(2);
      const hint = (): Text => {
        let found: Text | undefined;
        const walk = (node: Container): void => {
          if (node instanceof Text && node.visible && node.text.includes('\u00b7')) found = node;
          for (const child of node.children) walk(child as Container);
        };
        walk(world.app.stage);
        assert.ok(found !== undefined, 'the premise: the hint line is drawn');
        return found;
      };
      const whole = hint().text;
      const rowTop = 720 - CONSOLE_HEIGHT - HINT_LINE_HEIGHT;
      // The floating panels over the water take nothing, wherever they stand:
      // they are handed over on their own path, and App.css stands them clear
      // of the row (panelRects.test.ts holds their feet, #1762), so even one
      // handed over across it is not read.
      world.chart.setPanelRects([
        { x: 800, y: 300, width: 470, height: 40 },
        { x: 800, y: 720 - 220 - 150, width: 470, height: 150 },
      ]);
      world.frame(2);
      assert.equal(hint().text, whole, 'the floating panels take nothing');
      // A hint-row panel clear of the row takes nothing either.
      world.chart.setHintRowPanels([{ x: 800, y: 300, width: 470, height: 40 }]);
      world.frame(2);
      assert.equal(hint().text, whole, 'a panel off the row takes nothing');
      // The legend's place: the row's right end.
      const legend = { x: 800, y: rowTop + 3, width: 470, height: 16 };
      world.chart.setHintRowPanels([legend]);
      world.frame(2);
      const yielded = hint();
      assert.notEqual(yielded.text, whole, 'the hint gave up a clause');
      assert.ok(whole.startsWith(yielded.text), 'and only from its end');
      assert.ok(yielded.x + yielded.width <= legend.x - 12, 'clear of the legend, with a gap');
      world.chart.setHintRowPanels([]);
      world.frame(2);
      assert.equal(hint().text, whole, 'and takes it back when the row is free');
    } finally {
      world.teardown();
    }
  });

  it('reports a refusal when the hint bar is handed its reason', async () => {
    const world = await boot();
    try {
      const broke = cannedSnapshot();
      broke.nodules = 0;
      world.chart.applySnapshot(broke);
      world.frame(2);
      dispatchWindow('keydown', { code: 'KeyR' });
      world.frame(1);
      const stats = structureStatsFor(StructureKind.Refinery);
      const refusal = `${stats.name}: ${priceOf(stats).nodules} nodules short`;
      assert.ok(textSaying(world.app.stage, refusal) !== null, 'the premise: the bar says why');
      assert.deepEqual(cues(world), ['refused'], 'the refusal the bar names, and only it');
    } finally {
      world.teardown();
    }
  });
});

describe('a control group keeps its hulls through a hold (#1337)', () => {
  it('keeps a hull aboard a transport in its group, and has it in hand when it lands', async () => {
    // docs/ui-ux.md §9. The recall pruned every member missing from the map's
    // hulls as dead, and a hull aboard is not on the map: a group recalled
    // while its hulls were aboard was deleted, and gone when they landed.
    const world = await boot();
    try {
      type Chart = { selected: Set<number>; controlGroups: Map<number, number[]> };
      const chart = world.chart as unknown as Chart;
      const conn = world.conn as unknown as { target: { x: number; z: number } };
      const units = cannedSnapshot().units;
      const army = units.filter((unit) => unit.throttle === undefined).map((unit) => unit.id);
      const carrier = units.find((unit) => unit.throttle !== undefined)!;
      assert.ok(army.length > 0 && carrier !== undefined, 'the premise: hulls and a carrier');
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      dispatchWindow('keydown', { code: 'Digit1', ctrlKey: true });

      // Aboard: the carrier holds them, and each hull is reported at its
      // carrier, as the server reports it.
      world.chart.applySnapshot({
        ...cannedSnapshot(1012),
        units: units.map((unit) =>
          unit.id === carrier.id
            ? { ...unit, hold: { berths: 6, used: army.length } }
            : army.includes(unit.id)
              ? { ...unit, aboard: carrier.id, x: carrier.x, y: carrier.y, depth: carrier.depth }
              : unit
        ),
      });
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual(
        [...(chart.controlGroups.get(1) ?? [])].sort(),
        [...army].sort(),
        'the group lost the hulls in the hold'
      );
      // Recalled twice, a group wholly aboard centres on its carrier.
      world.chart.focusOn(carrier.x + 1500, carrier.y + 1500);
      dispatchWindow('keydown', { code: 'Digit1' });
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual(
        { x: conn.target.x, y: conn.target.z },
        { x: carrier.x, y: carrier.y },
        'recalled twice, the group centred nowhere'
      );

      // Landed, and recalled again over another selection: the carrier alone.
      world.chart.applySnapshot(cannedSnapshot(1024));
      world.chart.focusOn(carrier.x, carrier.y);
      world.frame(2);
      const at = world.conn.projectPoint(carrier.x, carrier.y, carrier.depth);
      for (const type of ['pointerdown', 'pointerup']) {
        world.app.canvas.dispatch(type, {
          button: 0,
          pointerId: 1,
          pointerType: 'mouse',
          clientX: at.x,
          clientY: at.y,
        });
      }
      world.frame(1);
      assert.deepEqual([...chart.selected], [carrier.id], 'the premise: another selection');
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual([...chart.selected].sort(), [...army].sort(), 'the group came back short');
    } finally {
      world.teardown();
    }
  });
});

describe('independent unit depth (#1694)', () => {
  it('explains a depth limit and respects a mission movement hold', async () => {
    const world = await boot();
    try {
      const snapshot = cannedSnapshot();
      const hull = snapshot.units[0]!;
      hull.depthOrder = DEPTH.MIN_M;
      world.chart.applySnapshot(snapshot);
      world.conn.applySnapshot(snapshot);
      world.frame(1);
      selectHull(world, hull);
      dispatchWindow('keydown', { code: 'KeyS' });
      world.frame(1);
      assert.equal(world.log.first('onDepthOffset'), undefined);
      assert.ok(textSaying(world.app.stage, 'already at the surface target') !== null);
      world.chart.setMissionHolds([{ unitId: hull.id, reason: MovementHoldReason.Unreleased }]);
      dispatchWindow('keydown', { code: 'KeyD' });
      assert.equal(world.log.first('onDepthOffset'), undefined);
      world.chart.setMissionHolds([]);
      dispatchWindow('keydown', { code: 'KeyD' });
      assert.deepEqual(world.log.first('onDepthOffset'), [[hull.id], DEPTH.CONTROL_STEP_M]);
    } finally {
      world.teardown();
    }
  });

  it('routes rise and dive without a move or camera change, including a rebind', async () => {
    const world = await boot();
    try {
      world.frame(2);
      dispatchWindow('keydown', { code: 'Digit0' });
      const focus = world.conn.focusDepth();
      dispatchWindow('keydown', { code: 'KeyS' });
      dispatchWindow('keydown', { code: 'KeyD' });
      const ids = world.log.first('onDepthOffset')?.[0];
      assert.ok(Array.isArray(ids) && ids.length > 0, 'rise commands the selected fleet');
      assert.deepEqual(
        world.log.calls.filter((call) => call.name === 'onDepthOffset').map((call) => call.args[1]),
        [-DEPTH.CONTROL_STEP_M, DEPTH.CONTROL_STEP_M]
      );
      assert.equal(world.log.first('onMoveOrder'), undefined);
      assert.equal(world.conn.focusDepth(), focus);
      world.chart.setBindings({ ...ONE_HANDED_BINDINGS, rise: 'KeyK' });
      dispatchWindow('keydown', { code: 'KeyK' });
      dispatchWindow('keydown', { code: 'KeyK', repeat: true });
      assert.equal(world.log.calls.filter((call) => call.name === 'onDepthOffset').length, 3);
      world.frame(1);
      assert.ok(textSaying(world.app.stage, 'RISE') !== null);
      assert.ok(textSaying(world.app.stage, 'DIVE') !== null);
    } finally {
      world.teardown();
    }
  });
});

describe('a live track flashes and sprays when its hp falls (#1517)', () => {
  type Hits = { trackHits: { fired: number; count: number } };
  /** Two snapshots of one Tier-4 track, the second with less hp; the frames' draw count after each. */
  const strike = async (reduced: boolean) => {
    const world = await boot();
    try {
      world.chart.setReducedMotion(reduced);
      const hits = (world.chart as unknown as Hits).trackHits;
      const template = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const at = (tick: number, hp: number) => ({
        ...cannedSnapshot(tick),
        contacts: [{ ...template, id: 7777, hp, tick }],
      });
      world.chart.applySnapshot(at(1000, 120));
      world.frame(1);
      const before = drawInstructions(world.app.stage);
      world.chart.applySnapshot(at(1001, 120));
      assert.equal(hits.fired, 0, 'an unchanged track is not hit');
      world.chart.applySnapshot(at(1002, 80));
      world.frame(1);
      const after = drawInstructions(world.app.stage);
      // Another snapshot at the new hp: the blow is not thrown twice.
      world.chart.applySnapshot(at(1003, 80));
      return { fired: hits.fired, count: hits.count, added: after - before };
    } finally {
      world.teardown();
    }
  };

  it('fires once on the drop and draws its spray on the chart', async () => {
    const { fired, count, added } = await strike(false);
    assert.equal(fired, 1);
    assert.equal(count, 1);
    assert.ok(added > HIT_PARTICLES_MIN, `the spray is drawn (${added} more draws)`);
  });

  it('keeps the flash and drops the spray under reduced motion', async () => {
    const { fired, added } = await strike(true);
    assert.equal(fired, 1);
    assert.equal(added, 1, 'the flash alone');
  });
});

/**
 * What the chart tells the mix about a snapshot (#2229).
 *
 * The mix knows only what it is handed here, so what it may not say has to be
 * left out here too.
 */
describe('what the mix is told', () => {
  /** Apply a snapshot, and hand back what one of the mix's callbacks was given for it. */
  function telling<Frame>(world: Booted, name: string): (over: Partial<EchoSnapshot>) => Frame {
    let tick = 1000;
    return (over) => {
      tick = over.tick ?? tick + SIM.TICK_HZ / SIM.ECHO_HZ;
      world.log.calls.length = 0;
      world.chart.applySnapshot({ ...cannedSnapshot(tick), ...over, tick });
      return world.log.calls.filter((call) => call.name === name).at(-1)!.args[0] as Frame;
    };
  }

  it('hears the hum of someone else’s economy, and not the player’s own', async () => {
    // Marks carry no owner, a depot hums at every delivery, and the listener
    // nearest it is the player whose depot it is.
    const world = await boot();
    try {
      const hears = telling<Map<EchoMarkKind, number>>(world, 'onMarkAudio');
      const bastion = cannedSnapshot().structures.find((s) => s.kind === StructureKind.Bastion)!;
      const mark = (kind: EchoMarkKind, x: number, y: number) => [
        { id: 900, kind, x, y, intensity: 0.7 },
      ];
      const home = hears({ marks: mark(EchoMarkKind.IndustrialHum, bastion.x + 90, bastion.y) });
      assert.equal(home.get(EchoMarkKind.IndustrialHum), undefined, 'the player’s own depot');
      const theirs = hears({ marks: mark(EchoMarkKind.IndustrialHum, 3200, 3000) });
      assert.equal(theirs.get(EchoMarkKind.IndustrialHum), 0.7);
      // What was fought over the depot is still news of the past.
      const fought = hears({ marks: mark(EchoMarkKind.Battle, bastion.x, bastion.y) });
      assert.equal(fought.get(EchoMarkKind.Battle), 0.7);
    } finally {
      world.teardown();
    }
  });

  it('tells a picket’s own cadence from an order to ping', async () => {
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const picket = { ...cannedSnapshot().units[0]!, id: 4242, kind: UnitKind.Beacon };
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const near = [{ ...track, id: 7777, x: picket.x + 300, y: picket.y }];
      // The event says which it was, and the hull's own SIG does not: 80 for the
      // cadence and 95 for the button, then kelp's cutters on top, or a Spore Veil's
      // four tenths. Read off that, a picket in kelp was the commander's ping and the
      // commander's in a veil was a picket's (docs/systems-echo.md §5).
      const sent = (sig: number, routine: boolean) =>
        own({
          units: [{ ...picket, sig }],
          contacts: near,
          selfEvents: [
            { kind: SelfEventKind.Ping, unitId: picket.id, ...(routine ? { routine } : {}) },
          ],
        });
      for (const sig of [CADENCE_PING.EMITTER_SIG, 100, 38]) {
        assert.deepEqual(sent(sig, true).returns, [], 'nobody asked, so nothing answers');
        assert.equal(sent(sig, false).returns.length, 1, `an order heard at SIG ${sig}`);
      }
    } finally {
      world.teardown();
    }
  });

  it('hears its own mine go off once, from where it lay', async () => {
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const mine = (id: number, x: number, sig: number = ORDNANCE.MINE.SIG_DETONATION) => ({
        id,
        kind: OrdnanceKind.Mine,
        x,
        y: 3000,
        depth: 600,
        heading: 0,
        sig,
        remainingS: 0,
      });
      world.conn.aimFrame({ xM: 2500, yM: 3000, distanceM: 400, yawDeg: 0, pitchDeg: 55 }, null);
      world.frame();
      const armed = ORDNANCE.MINE.SIG_ARMED;
      assert.deepEqual(own({ ordnance: [mine(9001, 2500, armed)] }).bangs, [], 'an armed one');
      const [here] = own({ ordnance: [mine(9001, 2500)] }).bangs!;
      assert.ok(here!.near > 0.9 && Math.abs(here!.pan) < 0.1, JSON.stringify(here));
      // It is listed for as long as it rings, and it went off the once.
      assert.deepEqual(own({ ordnance: [mine(9001, 2500)] }).bangs, []);
      const [east] = own({ ordnance: [mine(9002, 3700)] }).bangs!;
      assert.ok(east!.pan > 0.3 && east!.near < here!.near, JSON.stringify(east));
      // Off the far side of the map it is still told.
      assert.equal(own({ ordnance: [mine(9003, 2500 + 3 * BANG_FAR_M)] }).bangs![0]!.near, 0);
    } finally {
      world.teardown();
    }
  });

  it('says whose water the ear is in, by the map and by where on it the camera is', async () => {
    // docs/audio-direction.md §9, "The regions": the galleries' hush, heard on the way in
    // from the axis, and nobody's water on a map the atlas does not place.
    const world = await boot();
    try {
      const water = telling<TunedInputs>(world, 'onTunedAudio');
      const from = (x: number, y: number): TunedInputs['region'] => {
        world.conn.aimFrame({ xM: x, yM: y, distanceM: 400, yawDeg: 0, pitchDeg: 55 }, null);
        world.frame();
        return water({}).region;
      };
      assert.deepEqual(from(2500, 700), NOBODYS, 'the canned map is a skirmish’s');
      world.chart.setMap({ ...cannedMap(), id: 'attending-galleries' });
      const [axis, near, city] = [from(2500, 3600), from(2500, 1800), from(2500, 700)];
      assert.ok(axis.hush < 0.1 && near.hush > axis.hush && city.hush === 1, `${near.hush}`);
    } finally {
      world.teardown();
    }
  });

  it('hears the First’s chord in its rooms, and the Third’s where its ground rises', async () => {
    // docs/audio-direction.md §9: the third is heard as a share of the root it stands on.
    const world = await boot();
    try {
      const water = telling<TunedInputs>(world, 'onTunedAudio');
      const third = (x: number, y: number): number => {
        world.conn.aimFrame({ xM: x, yM: y, distanceM: 400, yawDeg: 0, pitchDeg: 55 }, null);
        world.frame();
        const mix = tunedMixFor(water({}));
        assert.ok(mix.root > 0, `no crystal is in earshot of (${x}, ${y})`);
        return mix.third / mix.root / TUNED.THIRD_LEVEL;
      };
      const on = (id: string): void => {
        world.chart.setMap({ ...cannedMap(), id });
        const { cols, rows, cellM, biomes, floor, ceiling } = paintGround(PLACED_GROUND[id]!);
        world.chart.setTerrain({
          cols,
          rows,
          cellM,
          biomes: [...biomes],
          floor: [...floor],
          ceiling: [...ceiling],
        });
      };
      on('the-first');
      for (const [room, x] of [
        ['the hospice', 1250],
        ['the Chord', 2000],
        ['the sealed room', 2750],
      ] as const) {
        assert.ok(Math.abs(third(x, 2250) - 1) < 1e-9, `${room} has no chord`);
      }
      assert.equal(third(2000, 400), 0, 'the Foot is open crystal');
      assert.equal(third(2000, 1400), 0, 'the Approach is the way in');
      on('outer-formations');
      assert.ok(Math.abs(third(4400, 500) - 1) < 1e-9, 'the Third’s Approach lost its chord');
      assert.equal(third(1500, 1500), 0, 'the Fields around it are a dyad');
    } finally {
      world.teardown();
    }
  });

  it('knows its own depot’s hum for its own after the depot has gone', async () => {
    // A hum outlives what made it by up to 45 seconds. Read off the structures of
    // the moment, a refinery the player had never heard began to hum as somebody
    // else's on the tick it was destroyed.
    const world = await boot();
    try {
      const hears = telling<Map<EchoMarkKind, number>>(world, 'onMarkAudio');
      const bastion = cannedSnapshot().structures.find((s) => s.kind === StructureKind.Bastion)!;
      const depot = { ...bastion, id: 5150, x: bastion.x + 1500, y: bastion.y + 1500 };
      const marks = [
        { id: 900, kind: EchoMarkKind.IndustrialHum, x: depot.x, y: depot.y, intensity: 0.7 },
      ];
      const hum = (tick: number, structures: OwnStructure[]) =>
        hears({ tick, structures, marks }).get(EchoMarkKind.IndustrialHum);
      // A site is nobody's depot yet, so what hums beside it is an enemy's.
      assert.equal(hum(1000, [{ ...depot, buildProgress: 0.4 }]), 0.7);
      assert.equal(hum(1012, [depot]), undefined, 'the premise');
      assert.equal(hum(1024, []), undefined, 'the refinery was heard as it died');
      const gone = 1024 + ECHO_MARKS.HUM_DECAY_S * SIM.TICK_HZ;
      assert.equal(hum(gone, []), 0.7, 'and an enemy working there later is heard');
    } finally {
      world.teardown();
    }
  });

  it('acquires a track once, and again only after it has really been lost', async () => {
    // A contact at the edge of Tier 4 crosses it for as long as it is there.
    const world = await boot();
    try {
      const heard = telling<ContactAudioFrame>(world, 'onContactAudio');
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const at = (tier: ResolutionTier, tick: number): number | undefined =>
        heard({ tick, contacts: [{ ...track, id: 7777, tier }] }).entries.find((e) => e.id === 7777)
          ?.lockInS;
      const s = SIM.TICK_HZ;
      assert.equal(at(ResolutionTier.Track, 2000), 0);
      assert.equal(at(ResolutionTier.Track, 2000 + s), undefined, 'held, not acquired again');
      assert.equal(at(ResolutionTier.Bearing, 2000 + 2 * s), undefined);
      assert.equal(at(ResolutionTier.Track, 2000 + 3 * s), undefined, 'a flicker locked again');
      assert.equal(at(ResolutionTier.Bearing, 2000 + 4 * s), undefined);
      assert.equal(at(ResolutionTier.Bearing, 2000 + 12 * s), undefined);
      assert.equal(at(ResolutionTier.Track, 2000 + 14 * s), 0, 'lost for ten seconds, and won');
    } finally {
      world.teardown();
    }
  });

  it('locks a ping’s finds on their echoes, and closes the brackets with the tone', async () => {
    // docs/ui-ux.md §11 makes the brackets the tone's visual half, so they are
    // one event: on the echo where a ping found the contact, in turn where
    // several are simply there.
    const world = await boot();
    try {
      const heard = telling<ContactAudioFrame>(world, 'onContactAudio');
      const flash = (world.chart as unknown as { lockFlash: Map<number, number> }).lockFlash;
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const hull = { ...cannedSnapshot().units[0]!, sig: ACTIVE_SONAR.EMITTER_SIG };
      const found = (id: number, dx: number) => ({ ...track, id, x: hull.x + dx, y: hull.y });
      const locks = (frame: ContactAudioFrame, ids: number[]) =>
        ids.map((id) => frame.entries.find((e) => e.id === id)!.lockInS!);
      const near = locks(
        heard({
          units: [hull],
          contacts: [found(801, 150), found(802, 800)],
          selfEvents: [{ kind: SelfEventKind.Ping, unitId: hull.id }],
        }),
        [801, 802]
      );
      assert.ok(near[0]! > 0.5 && near[1]! > near[0]! + 1, `${near.join(' s and ')} s`);
      const closes = (flash.get(802)! - flash.get(801)!) / 1000;
      assert.ok(
        Math.abs(closes - (near[1]! - near[0]!)) < 1e-6,
        'the brackets kept their own time'
      );

      const there = locks(heard({ contacts: [found(803, 300), found(804, 600)] }), [803, 804]);
      assert.deepEqual(there, [0, LOCK_GAP_S], 'two tones at once are one twice as loud');
    } finally {
      world.teardown();
    }
  });

  it('calls off the lock of a hull that is lost before its echo, and locks it when it is back', async () => {
    // Found at 700 m and gone from the water a second later, a hull was told as a
    // track by a tone with no brackets to it, another second after that.
    const world = await boot();
    try {
      const heard = telling<ContactAudioFrame>(world, 'onContactAudio');
      const flash = (world.chart as unknown as { lockFlash: Map<number, number> }).lockFlash;
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const hull = { ...cannedSnapshot().units[0]!, sig: ACTIVE_SONAR.EMITTER_SIG };
      const found = (id: number, dx: number) => ({ ...track, id, x: hull.x + dx, y: hull.y });
      const lockIn = (frame: ContactAudioFrame, id: number) =>
        frame.entries.find((e) => e.id === id)!.lockInS;
      const both = [found(821, 700), found(822, 800)];
      heard({
        units: [hull],
        contacts: both,
        selfEvents: [{ kind: SelfEventKind.Ping, unitId: hull.id }],
      });
      assert.ok(flash.has(821) && flash.has(822), 'the premise: both wait for their echo');
      assert.deepEqual(heard({ units: [hull], contacts: [both[1]!] }).calledOff, [821]);
      assert.ok(!flash.has(821), 'its brackets still close on empty water');
      assert.ok(flash.has(822), 'and the other waits for its own');
      const back = heard({ units: [hull], contacts: both });
      assert.equal(lockIn(back, 821), 0, 'nobody was ever told it is a track');
      assert.equal(lockIn(back, 822), undefined);
      assert.deepEqual(back.calledOff, []);
    } finally {
      world.teardown();
    }
  });

  it('hears no echo off water its ping has just shown to be empty', async () => {
    // A ping resolves everything in its radius on the tick it goes out, so a track
    // still fading on the chart and missing from that snapshot has gone. To ask
    // whether it had is the usual reason to ping it.
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const hull = { ...cannedSnapshot().units[0]!, sig: ACTIVE_SONAR.EMITTER_SIG };
      const at = (id: number, dx: number) => ({ ...track, id, x: hull.x + dx, y: hull.y });
      own({ units: [hull], contacts: [at(811, 300), at(812, 600)] });
      // Two snapshots never share an instant, and the returns are told apart by it.
      world.frame(1);
      const { returns } = own({
        units: [hull],
        contacts: [at(811, 300)],
        selfEvents: [{ kind: SelfEventKind.Ping, unitId: hull.id }],
      });
      assert.deepEqual(
        returns.map((echo) => echo.contactId),
        [811]
      );
    } finally {
      world.teardown();
    }
  });

  it('says whose ping a strike was, where the chart has it on the bearing', async () => {
    // The server names nobody, and the chart nearly always can. Told by the bearing
    // alone, a second enemy in the same quarter is the first one again.
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const hull = cannedSnapshot().units[0]!;
      const at = (id: number, dx: number, dy: number, tier = ResolutionTier.Track) => ({
        ...track,
        id,
        tier,
        x: hull.x + dx,
        y: hull.y + dy,
      });
      const bearing = Math.atan2(300, 400);
      const by = (...contacts: Contact[]): number | undefined =>
        own({
          units: [hull],
          contacts,
          selfEvents: [{ kind: SelfEventKind.Exposed, unitId: hull.id, bearing }],
        }).events[0]!.contactId;
      assert.equal(by(at(831, 380, 320), at(832, 400, 300)), 832);
      assert.equal(by(at(831, 380, 320)), undefined, 'one beside the bearing is not who pinged');
      assert.equal(by(at(832, -400, -300)), undefined, 'nor one behind it');
      assert.equal(by(at(832, 1600, 1200)), undefined, 'nor one further off than a ping reaches');
      const smudge = at(832, 400, 300, ResolutionTier.Bearing);
      assert.equal(by(smudge), undefined, 'nor one that is not where it is drawn');
    } finally {
      world.teardown();
    }
  });

  it('says when the hull the depth readout names crosses the layer, and the readout does', async () => {
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const [first, second] = cannedSnapshot().units;
      selectHull(world, first!);
      /** The two hulls at these depths: whether the mix is told, and what the readout says. */
      const at = (one: number, two: number) => {
        const { crossed } = own({
          units: [
            { ...first!, depth: one },
            { ...second!, depth: two },
          ],
        });
        world.frame();
        // The card gives the bare depth as well, so the readout is the longest that begins with it.
        const metres = `${one.toLocaleString('en-US')} m`;
        const said = textContents(world.app.stage).filter((text) => text.startsWith(metres));
        return [crossed, said.sort((a, b) => b.length - a.length)[0]];
      };
      own({ units: [first!, second!] });
      at(1050, 1050);
      assert.deepEqual(at(1060, 1350), [false, '1,060 m'], 'the other hull is in nobody’s hand');
      assert.deepEqual(at(1190, 1350), [false, '1,190 m · DUCT']);
      assert.deepEqual(at(1210, 1350), [true, '1,210 m · DUCT']);
      assert.deepEqual(at(1310, 1350), [false, '1,310 m · UNDER']);
      assert.deepEqual(at(1190, 1350), [true, '1,190 m · DUCT'], 'and on the way up');
    } finally {
      world.teardown();
    }
  });

  it('says which contacts are across the layer from the hull in hand, and none it was sent no depth for', async () => {
    const world = await boot();
    try {
      const heard = telling<ContactAudioFrame>(world, 'onContactAudio');
      const [first, second] = cannedSnapshot().units;
      const track = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const { Contact, Bearing, Classification, Track } = ResolutionTier;
      /** Of a contact that deep, whether the mix is told that it is across, by the hulls' depths. */
      const across = (depth: number, one: number, two = one, tier = Track) => {
        const { entries } = heard({
          units: [
            { ...first!, depth: one },
            { ...second!, depth: two },
          ],
          contacts: [{ ...track, id: 7777, tier, depth }],
        });
        return entries.find((each) => each.id === 7777)!.across;
      };
      assert.equal(across(1500, 600), undefined, 'with no hull in hand there is no side to be on');

      selectHull(world, first!);
      assert.equal(across(1500, 600), true);
      assert.equal(across(600, 1500), true, 'nor does it matter which of the two is under it');
      assert.equal(across(1500, 600, 600, Classification), true);
      assert.equal(across(900, 600), undefined);
      assert.equal(across(1500, 2000), undefined);
      assert.equal(across(1500, 2000, 600), undefined, 'the other hull is in nobody’s hand');
      // Of a group it is the one the readout names, which is the first of it.
      selectHull(world, { ...second!, depth: 600 }, true);
      const both = textContents(world.app.stage).some((text) => text.includes('2 selected'));
      assert.ok(both, 'the premise: there are two in hand');
      assert.equal(across(1500, 600, 2000), true, 'the other of a group was the one in hand');
      assert.equal(across(1500, 2000, 600), undefined, 'the other of a group was the one in hand');
      selectHull(world, { ...first!, depth: 2000 });
      // The duct is on neither side, for the one in hand as for the contact.
      for (const edge of [1100, 1200, 1300]) {
        assert.equal(across(edge, 600), undefined, `a contact at ${edge} m, from above`);
        assert.equal(across(edge, 2000), undefined, `a contact at ${edge} m, from below`);
        assert.equal(across(1500, edge), undefined, `a hull in hand at ${edge} m`);
        assert.equal(across(600, edge), undefined, `a hull in hand at ${edge} m`);
      }
      // The server sends neither a depth, and the mix does not lean on that.
      for (const tier of [Contact, Bearing]) {
        assert.equal(across(1500, 600, 600, tier), undefined, `Tier ${tier} was told apart`);
      }
    } finally {
      world.teardown();
    }
  });

  it('says when a hull goes quiet, on the snapshot it does', async () => {
    const world = await boot();
    try {
      const own = telling<SelfAudioFrame>(world, 'onSelfAudio');
      const [first, second] = cannedSnapshot().units;
      const off = { silentRunning: false, engineOff: true };
      const quieted = (over: Partial<OwnUnit>): boolean =>
        own({ units: [{ ...first!, ...over }, second!] }).quieted === true;
      quieted({ silentRunning: false, sig: 48 });
      assert.equal(quieted({ silentRunning: true, sig: 5 }), true);
      assert.equal(quieted({ silentRunning: true, sig: 5 }), false, 'staying so is not going so');
      // §4: quiet is the posture "and being quiet in it". A hull diving at 72 cut its
      // drive, and the sea opened over a plant and a label at full.
      quieted({ silentRunning: false, sig: 48 });
      assert.equal(quieted({ ...off, sig: 72 }), false, 'the order is not the quiet');
      assert.equal(quieted({ ...off, sig: 4 }), true);
      assert.equal(quieted({ ...off, sig: 34 }), false, 'a stopped hull may fire');
      assert.equal(quieted({ ...off, sig: 4 }), false, 'and each shot is not another order');
      // Cutting the drive ends the silent running, and is quieter than it.
      const dark = own({
        units: [
          { ...first!, ...off },
          { ...second!, silentRunning: true },
        ],
      });
      assert.equal(
        dark.silentRunning,
        true,
        'a fleet that went a step further heard the sea close'
      );
    } finally {
      world.teardown();
    }
  });

  it('labels a fleet silent only while it is, whatever posture it is in', async () => {
    // docs/audio-direction.md §4: the plant, the HUD and the score agree. A stopped
    // flight round a singing Cantus reads SIG 80, and the label said the sea was open.
    const world = await boot();
    try {
      const label = (world.chart as unknown as { bandLabel: { text: string } }).bandLabel;
      const reads = (sig: number, engineOff: boolean): string => {
        const units = cannedSnapshot().units.map((unit) => ({
          ...unit,
          sig,
          engineOff,
          silentRunning: false,
        }));
        world.chart.applySnapshot({ ...cannedSnapshot(2000 + sig), units, peakSig: sig });
        world.frame(1);
        return label.text;
      };
      assert.match(reads(4, true), /^SILENT RUNNING .*open/);
      assert.match(reads(80, true), /^FULL PLANT .*masking/);
      assert.match(reads(4, false), /^HULL CREAK/);
    } finally {
      world.teardown();
    }
  });
});
