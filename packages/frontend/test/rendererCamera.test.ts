/**
 * The camera through the real renderer: the free camera, the free-water flight, the
 * wheel's two axes, and the ear that turns with it.
 *
 * One of the renderer smoke files: `rendererSmoke.test.ts` says what the stand-ins
 * are and why every budget here is counted rather than timed.
 */

import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { Graphics, type GraphicsPath } from 'pixi.js';
import {
  CAMERA_FEEL,
  DEPTH,
  BellCall,
  FOLLOW_FLOOR,
  FREE_WATER_OPENING,
  HazardPhase,
  MOVEMENT,
  onTheGround,
  ORDNANCE,
  OrdnanceKind,
  ResolutionTier,
  SelfEventKind,
  StructureKind,
  structureStatsFor,
} from '@echoes/shared';
import { FOCUS_STEP_M, HOME_DOLLY_M, HOME_PITCH_DEG } from '../src/game/PerspectiveView.ts';
import { depthToWorldY } from '../src/game/perspectiveTerrain.ts';
import { homeKeyBox } from '../src/game/consoleLayout.ts';
import { swayAt } from '../src/game/cameraSway.ts';
import type { MovePreviewReading } from '../src/game/movePreview.ts';
import { dispatchWindow, fireResizeObservers, textContents } from './support/headless.ts';
import { cannedSnapshot, cannedTerrain, CELL_M, COLS, ROWS } from './support/cannedMatch.ts';
import { panFor } from '../src/audio/contactVoice.ts';
import { lcg } from '../src/audio/menuBed.ts';
import type { TunedInputs } from '../src/audio/tunedBed.ts';
import type { ContactAudioFrame } from '../src/audio/contactMixer.ts';
import type { SelfAudioFrame } from '../src/audio/selfMixer.ts';
import { ONE_HANDED_BINDINGS } from '../src/input/bindings.ts';
import { ShaderMaterial, Vector3 } from 'three';
import { barLabel, type Booted, boot } from './support/rendererSmoke.ts';

describe('free-water camera integration', () => {
  it('never turns a stored Enter NAV binding into preview confirmation', async () => {
    const world = await boot({ controlsStudy: true });
    const nav = () =>
      (
        world.log.calls.filter((call) => call.name === 'onFlight').at(-1)?.args[0] as {
          navigating: boolean;
        }
      ).navigating;
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.chart.setBindings({ ...ONE_HANDED_BINDINGS, toggleNav: 'Enter' });
      world.chart.armDestination();
      world.chart.setDestinationPlan('x', 2000);
      world.chart.setDestinationPlan('y', 2000);
      world.chart.setDestinationDepth(900);
      world.chart.pinDestination(true);
      dispatchWindow('keydown', { code: 'Enter' });
      assert.equal(nav(), true);
      assert.equal(world.log.names().includes('onMoveOrder'), false);
      dispatchWindow('keydown', { code: 'Enter' });
      assert.equal(nav(), false);
      assert.equal(world.log.names().includes('onMoveOrder'), false);
      dispatchWindow('keydown', {
        code: 'Enter',
        target: { closest: (selector: string) => (selector.includes('input') ? {} : null) },
      });
      assert.equal(
        world.log.calls.filter((call) => call.name === 'onMoveOrder').length,
        1,
        'a focused depth field still owns explicit confirmation'
      );
    } finally {
      world.teardown();
    }
  });
  it('uses the north-up scope without moving the camera and keeps queueing separate from Shift-wheel', async () => {
    const world = await boot({ controlsStudy: true });
    const reading = () =>
      world.log.calls.filter((call) => call.name === 'onDestination').at(-1)
        ?.args[0] as MovePreviewReading | null;
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame();
      world.chart.armDestination();
      const before = world.conn.frame;
      const scope = (
        world.chart as unknown as {
          minimapRect(): { x: number; y: number; size: number };
        }
      ).minimapRect();
      const press = {
        button: 0,
        buttons: 1,
        pointerId: 1,
        clientX: scope.x + scope.size / 2,
        clientY: scope.y + scope.size / 2,
      };
      world.app.canvas.dispatch('pointerdown', press);
      world.app.canvas.dispatch('pointerup', { ...press, buttons: 0 });
      assert.ok(Math.abs(reading()!.point!.x - 2000) < 1e-6);
      assert.ok(Math.abs(reading()!.point!.y - 2000) < 1e-6);
      assert.equal(reading()!.pinned, true);
      const depth = reading()!.depthM;
      world.app.canvas.dispatch('wheel', { deltaY: 0, deltaX: -1, shiftKey: true });
      assert.equal(reading()!.depthM, depth - DEPTH.CONTROL_STEP_M);
      assert.equal(reading()!.queued, false);
      assert.deepEqual(world.conn.frame, before);
      const engage = barLabel(world, 'ENGAGE');
      world.app.canvas.dispatch('pointerdown', { ...press, clientX: engage.x, clientY: engage.y });
      assert.equal(reading(), null, 'a command-card mode replaces the preview too');
      assert.equal(world.log.names().includes('onMoveOrder'), false);
    } finally {
      world.teardown();
    }
  });

  it('pins an independent destination, keeps it through camera motion, and confirms one fixed move', async () => {
    const world = await boot({ controlsStudy: true });
    const reading = () =>
      world.log.calls.filter((call) => call.name === 'onDestination').at(-1)
        ?.args[0] as MovePreviewReading | null;
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.chart.armDestination();
      assert.ok(reading());
      world.chart.setDestinationPlan('x', 2000);
      world.chart.setDestinationPlan('y', 2000);
      world.chart.pinDestination(true);
      world.chart.setDestinationDepth(900);
      world.chart.queueDestination(true);
      const pinned = structuredClone(reading());
      world.chart.toggleNavigation();
      world.chart.stepFlight('rollLeft');
      world.chart.stepFlight('flyRight');
      // NAV takes the keys, never the mouse (docs/free-camera.md §4, decision
      // 4): Enter is NAV's while it is latched, so it confirms nothing.
      dispatchWindow('keydown', { code: 'Enter', target: { closest: () => null } });
      assert.equal(world.log.names().includes('onMoveOrder'), false, 'NAV owns Enter');
      dispatchWindow('keydown', { code: 'Escape' });
      assert.deepEqual(reading(), pinned, 'leaving NAV preserves preview and depth');
      world.app.canvas.dispatch('wheel', { deltaY: 1, shiftKey: true });
      assert.equal(reading()!.depthM, 1050);
      assert.equal(reading()!.queued, true);
      dispatchWindow('keydown', { code: 'Enter', target: { closest: () => null } });
      world.chart.confirmDestination();
      const commands = world.log.calls.filter((call) => call.name === 'onMoveOrder');
      assert.equal(commands.length, 1);
      assert.deepEqual(commands[0]!.args, [pinned!.unitIds, 2000, 2000, true, 1050, true]);
      assert.equal(reading(), null);
    } finally {
      world.teardown();
    }
  });

  it('uses canonical flight scale and carries snow with the eye, not the recovery focus', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      world.conn.setReducedMotion(true);
      let first: typeof world.conn.eyePosition | undefined;
      for (const distance of [1000, 18000]) {
        world.chart.homeCamera();
        world.conn.focusWorld(2000, 2000, distance);
        world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
        world.frame();
        world.chart.toggleNavigation();
        world.frame();
        if (first === undefined) first = world.conn.eyePosition;
        else assert.deepEqual(world.conn.eyePosition, first);
        assert.equal(
          world.conn.hullDrawScale(),
          1,
          'saved survey dolly must not enlarge flight hulls'
        );
      }
      world.conn.flyLocal(600, 0, 0);
      world.frame();
      const { snow } = world.conn as unknown as { snow: import('../src/game/water.ts').MarineSnow };
      assert.ok(snow.points.material instanceof ShaderMaterial);
      const anchor = snow.points.material.uniforms.uFocus!.value;
      assert.equal(anchor.x, world.conn.eyePosition.x);
      assert.equal(anchor.y, world.conn.eyePosition.y);
    } finally {
      world.teardown();
    }
  });

  it('refuses invalid preview rays, solids and depths without issuing or clamping an order', async () => {
    const world = await boot({ controlsStudy: true });
    const reading = () =>
      world.log.calls.filter((call) => call.name === 'onDestination').at(-1)
        ?.args[0] as MovePreviewReading | null;
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.chart.armDestination();
      world.chart.setDestinationPlan('x', 2000);
      world.chart.setDestinationPlan('y', 2000);
      world.chart.pinDestination(true);
      world.chart.setDestinationDepth(3100);
      world.chart.confirmDestination();
      assert.equal(reading()!.depthM, 3100);
      assert.equal(reading()!.reason, 'DEPTH OUTSIDE WATER INTERVAL');
      const terrain = cannedTerrain();
      terrain.ceiling.fill(500);
      terrain.floor.fill(500);
      world.chart.setTerrain(terrain);
      world.chart.setDestinationDepth(500);
      world.chart.confirmDestination();
      assert.equal(reading()!.reason, 'NO WATER COLUMN');
      world.chart.setTerrain(cannedTerrain());
      world.chart.pinDestination(false);
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      world.chart.toggleNavigation();
      assert.notEqual(world.conn.pickPlane(640, 360, 500), null, 'forward control reaches water');
      const horizonTurn = (HOME_PITCH_DEG * Math.PI) / 180;
      world.conn.turnFlight(0, horizonTurn, 0);
      const camera = (world.conn as unknown as { camera: import('three').PerspectiveCamera })
        .camera;
      const direction = camera.getWorldDirection(new (await import('three')).Vector3());
      assert.ok(Math.abs(direction.y) < 1e-10, 'the centre ray is parallel to the depth plane');
      assert.equal(world.conn.pickPlane(640, 360, 500), null);
      world.app.canvas.dispatch('pointermove', { clientX: 640, clientY: 360, buttons: 0 });
      assert.equal(reading()!.reason, 'NO WATER TARGET');
      world.chart.confirmDestination();
      assert.equal(world.log.names().includes('onMoveOrder'), false);
      world.conn.turnFlight(0, Math.PI - horizonTurn, 0);
      world.app.canvas.dispatch('pointermove', { clientX: 640, clientY: 360, buttons: 0 });
      assert.equal(reading()!.reason, 'NO WATER TARGET');
      world.chart.confirmDestination();
      assert.equal(world.log.names().includes('onMoveOrder'), false);
      // Escape's chain (docs/free-water-slice.md §6): NAV first, keeping the
      // preview, then the preview, even from an input.
      dispatchWindow('keydown', { code: 'Escape', target: { closest: () => ({}) } });
      assert.equal(reading()!.reason, 'NO WATER TARGET', 'leaving NAV keeps the preview');
      dispatchWindow('keydown', { code: 'Escape', target: { closest: () => ({}) } });
      assert.equal(reading(), null, 'Escape owns preview even from an input');
      assert.equal(world.log.names().includes('onOpenMenu'), false);
    } finally {
      world.teardown();
    }
  });

  it('keeps MENU clickable in NAV and releases held camera movement immediately', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 1000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      world.frame();
      world.chart.toggleNavigation();
      dispatchWindow('keydown', { code: 'KeyA' });
      now += 100;
      world.frame();
      const { barButtons } = world.chart as unknown as {
        barButtons: { label: string; x: number; y: number; w: number; h: number }[];
      };
      const menu = barButtons.find((button) => button.label === 'MENU');
      assert.ok(menu);
      world.app.canvas.dispatch('pointerdown', {
        button: 0,
        clientX: menu.x + menu.w / 2,
        clientY: menu.y + menu.h / 2,
        pointerId: 1,
      });
      assert.ok(world.log.names().includes('onOpenMenu'));
      const eye = world.conn.eyePosition;
      now += 100;
      world.frame();
      assert.deepEqual(world.conn.eyePosition, eye);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('flies all local axes, crosses poles, rolls, picks through the shared camera and recovers Home', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      const saved = world.conn.frame;
      world.chart.toggleNavigation();
      assert.equal(world.conn.flying, true);
      const camera = (world.conn as unknown as { camera: import('three').PerspectiveCamera })
        .camera;
      const initialQ = camera.quaternion.clone();
      for (const [x, y, z] of [
        [10, 0, 0],
        [0, 10, 0],
        [0, 0, 10],
      ]) {
        const before = camera.position.clone();
        const expected = new (await import('three')).Vector3(x, y, -z).applyQuaternion(
          camera.quaternion
        );
        world.conn.flyLocal(x!, y!, z!);
        assert.ok(camera.position.clone().sub(before).distanceTo(expected) < 1e-6);
      }
      world.conn.turnFlight(0, 0, Math.PI);
      assert.equal(world.conn.flightReading().inverted, true);
      const eye = world.conn.eyePosition;
      const target = camera.position
        .clone()
        .add(new (await import('three')).Vector3(0, 0, -100).applyQuaternion(camera.quaternion));
      const p = world.conn.projectPoint(target.x, target.z, -target.y / 0.22);
      assert.ok(p.visible && Math.abs(p.x - 640) < 1e-5 && Math.abs(p.y - 360) < 1e-5);
      const picked = world.conn.pickPlane(p.x, p.y, -target.y / 0.22);
      assert.ok(picked !== null && Math.hypot(picked.x - target.x, picked.y - target.z) < 1e-5);
      const behind = camera.position.clone().sub(target.clone().sub(camera.position));
      assert.equal(world.conn.projectPoint(behind.x, behind.z, -behind.y / 0.22).visible, false);
      // Move from the initial downward gaze through both vertical poles.
      for (let i = 0; i < 360; i++) {
        world.conn.turnFlight(0, Math.PI / 180, 0);
        assert.ok(camera.quaternion.toArray().every(Number.isFinite));
        assert.deepEqual(world.conn.eyePosition, eye, 'rotation does not translate');
        for (const corner of world.conn.groundQuad()) {
          assert.ok(Number.isFinite(corner.x) && Number.isFinite(corner.y));
          assert.ok(corner.x >= -1e-6 && corner.x <= 4000 + 1e-6);
        }
      }
      world.conn.turnFlight(0, 0, Math.PI);
      assert.ok(camera.quaternion.angleTo(initialQ) < 1e-6, 'full roll restores orientation');
      world.conn.turnFlight(0, (55 * Math.PI) / 180 + Math.PI / 2, 0);
      assert.equal(
        world.conn.flightReading().bearingDeg,
        null,
        'vertical is not a fabricated north'
      );
      assert.deepEqual(world.conn.groundQuad(), [], 'upward gaze has no ground footprint');
      assert.equal(world.conn.pickPlane(640, 360, 2500), null, 'behind-plane pick refused');
      world.chart.homeCamera();
      assert.equal(world.conn.flying, false);
      assert.equal(world.conn.frame.yawDeg, 0);
      assert.equal(world.conn.frame.pitchDeg, HOME_PITCH_DEG);
      assert.equal(world.conn.frame.distanceM, saved.distanceM);
      assert.equal(world.conn.frame.xM, saved.xM);
    } finally {
      world.teardown();
    }
  });

  it('owns NAV keys and gestures, clears holds on blur/menu, and preserves fleet shortcuts outside NAV', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 1000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame();
      world.log.calls.length = 0;
      dispatchWindow('keydown', { code: 'F9' });
      dispatchWindow('keydown', { code: 'KeyW' });
      const before = world.conn.eyePosition;
      now += 100;
      world.frame();
      assert.notDeepEqual(world.conn.eyePosition, before);
      world.app.canvas.dispatch('pointerdown', {
        button: 2,
        buttons: 2,
        clientX: 640,
        clientY: 360,
        pointerId: 1,
      });
      dispatchWindow('keydown', { code: 'Escape' });
      world.app.canvas.dispatch('pointerup', {
        button: 2,
        buttons: 0,
        clientX: 640,
        clientY: 360,
        pointerId: 1,
      });
      assert.ok(!world.log.names().some((name) => /Order$|onDepthOffset|onOpenMenu/.test(name)));
      const left = world.conn.eyePosition;
      now += 100;
      world.frame();
      assert.deepEqual(world.conn.eyePosition, left, 'release does not resume a held key');
      dispatchWindow('keydown', { code: 'KeyS' });
      assert.ok(world.log.names().includes('onDepthOffset'), 'S is fleet Rise outside NAV');
      dispatchWindow('keydown', { code: 'F9' });
      dispatchWindow('keydown', { code: 'KeyA' });
      dispatchWindow('blur', {});
      const blurred = world.conn.eyePosition;
      now += 100;
      world.frame();
      assert.deepEqual(world.conn.eyePosition, blurred);
      dispatchWindow('keydown', { code: 'KeyA' });
      world.chart.setMenuOpen(true);
      assert.equal(world.conn.flying, false, 'the menu leaves NAV, and flight with it');
      const menued = world.conn.eyePosition;
      world.chart.setMenuOpen(false);
      now += 100;
      world.frame();
      assert.deepEqual(world.conn.eyePosition, menued, 'menu never resumes motion');
      world.chart.toggleNavigation();
      const focusedButton = { closest: () => ({}) };
      dispatchWindow('keydown', { code: 'Escape', target: focusedButton });
      dispatchWindow('keydown', { code: 'Home', target: focusedButton });
      assert.equal(world.conn.flying, false);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('selects and queues orders through a rolled view in NAV, refusing a sky pick', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      const hull = cannedSnapshot().units[0]!;
      world.conn.setReducedMotion(true);
      world.conn.focusWorld(hull.x, hull.y, 100);
      world.conn.raiseFocusBy(world.conn.focusDepth() - hull.depth);
      // NAV is the one way into flight, and it takes the keys but not the
      // mouse (docs/free-camera.md §4, decision 4), so the clicks below land.
      world.chart.toggleNavigation();
      world.conn.turnFlight(0, 0, Math.PI);
      world.frame();
      const at = world.conn.projectPoint(hull.x, hull.y, hull.depth);
      assert.ok(at.visible);
      const click = (button: number, x: number, y: number, shiftKey = false) => {
        for (const type of ['pointerdown', 'pointerup']) {
          world.app.canvas.dispatch(type, {
            button,
            clientX: x,
            clientY: y,
            shiftKey,
            pointerId: 1,
            pointerType: 'mouse',
          });
        }
      };
      click(0, at.x, at.y);
      click(2, at.x + 120, at.y + 40, true);
      const order = world.log.first('onMoveOrder');
      assert.ok(order, `rolled order missing: ${world.log.names()}`);
      assert.deepEqual(order[0], [hull.id]);
      assert.equal(order[3], true, 'queue survives the rolled projection');
      world.log.calls.length = 0;
      world.conn.turnFlight(0, -Math.PI, 0);
      click(2, 640, 360);
      world.frame();
      assert.equal(world.log.first('onMoveOrder'), undefined);
      assert.ok(textContents(world.app.stage).some((text) => text.includes('NO WATER TARGET')));
    } finally {
      world.teardown();
    }
  });
});

/**
 * docs/free-camera.md §4, "The camera's feel" (#1775), through the real
 * classes: steps ease and arrive, drags keep up with the hand and coast when
 * let go moving, a right drag orbits, a double-click follows, reduced motion
 * takes the motion out, and leaving NAV glides home to the orbit it left.
 */
describe("the camera's feel, every match's since #2370 (#1775)", () => {
  /** Count of orders of any kind the shell was asked to send. */
  const orders = (world: Booted) => world.log.names().filter((name) => /Order$/.test(name)).length;
  /** The selected hulls' ids, off the renderer's own selection. */
  const selection = (world: Booted) =>
    (world.chart as unknown as { selectedUnits(): Array<{ id: number }> })
      .selectedUnits()
      .map((unit) => unit.id);
  const press = (world: Booted, type: string, button: number, x: number, y: number) => {
    const buttons = type === 'pointerup' ? 0 : button === 1 ? 4 : button === 2 ? 2 : 1;
    world.app.canvas.dispatch(type, { button, buttons, clientX: x, clientY: y, pointerId: 1 });
  };

  it('eases a wheel notch in every match and arrives exactly, and cuts with no hand on it', async () => {
    // The crater's alone until #2370. The board's view, and a travel's, have no
    // hand on them and keep the instant camera.
    for (const match of ['the crater', 'a shipped map', 'the board']) {
      const world = await boot({
        controlsStudy: match === 'the crater',
        cameraFeel: match !== 'the board',
      });
      assert.equal(world.feelByDefault, true, `${match}: a match's camera has the feel`);
      let now = 10_000;
      const clock = mock.method(performance, 'now', () => now);
      try {
        world.frame();
        const before = world.conn.frame.distanceM;
        world.app.canvas.dispatch('wheel', { deltaY: -1, clientX: 640, clientY: 360 });
        const goal = before / 1.1;
        if (match === 'the board') {
          assert.ok(Math.abs(world.conn.frame.distanceM - goal) < 1e-6, 'a cut');
          continue;
        }
        assert.equal(world.conn.frame.distanceM, before, 'the notch moves where the dolly goes');
        const steps: number[] = [];
        let last = before;
        for (let i = 0; i < 120; i++) {
          now += 16;
          world.frame();
          assert.ok(world.conn.frame.distanceM >= goal - 1e-9, 'closing, never overshooting');
          steps.push(last - world.conn.frame.distanceM);
          last = world.conn.frame.distanceM;
        }
        assert.ok(Math.abs(last - goal) < 1e-6, `arrives: ${last} of ${goal}`);
        assert.ok(steps[0]! > 0 && steps[0]! < (before - goal) / 2, 'eased, not cut');
        assert.ok(
          steps.every((step) => step >= 0),
          'never backing away'
        );
        assert.equal(steps.at(-1), 0, 'and then still: a settled ease repaints nothing (#1032)');
      } finally {
        clock.mock.restore();
        world.teardown();
      }
    }
  });

  it('keeps a middle drag under the hand, coasts it let go moving, and not held still', async () => {
    for (const still of [false, true]) {
      const world = await boot({ controlsStudy: true });
      let now = 10_000;
      const clock = mock.method(performance, 'now', () => now);
      try {
        world.frame();
        const start = world.conn.frame.xM;
        press(world, 'pointerdown', 1, 600, 360);
        for (let i = 1; i <= 5; i++) {
          now += 16;
          press(world, 'pointermove', 1, 600 + i * 8, 360);
        }
        const held = world.conn.frame.xM;
        assert.notEqual(held, start, 'the drag moved the camera before any frame (rule 1)');
        if (still) now += CAMERA_FEEL.COAST_STILL_MS + 20;
        press(world, 'pointerup', 1, 640, 360);
        for (let i = 0; i < 120; i++) {
          now += 16;
          world.frame();
        }
        const rest = world.conn.frame.xM;
        if (still) assert.equal(rest, held, 'held still before the release: no coast');
        else {
          assert.ok(
            Math.sign(rest - held) === Math.sign(held - start) && rest !== held,
            'the release carried on the way the hand was going (rule 2)'
          );
          now += 16;
          world.frame();
          assert.equal(world.conn.frame.xM, rest, 'and the water stopped it');
        }
      } finally {
        clock.mock.restore();
        world.teardown();
      }
    }
  });

  it('orbits on a right drag past the slop in every match, and still orders on a right click', async () => {
    for (const study of [true, false]) {
      const world = await boot({ controlsStudy: study });
      try {
        dispatchWindow('keydown', { code: 'Digit0' });
        world.frame();
        const yaw = world.conn.frame.yawDeg;
        press(world, 'pointerdown', 2, 640, 360);
        press(world, 'pointermove', 2, 700, 360);
        press(world, 'pointerup', 2, 700, 360);
        assert.notEqual(world.conn.frame.yawDeg, yaw, 'the drag turned the camera');
        assert.equal(orders(world), 0, 'and gave no order');
        const before = orders(world);
        const turned = world.conn.frame.yawDeg;
        press(world, 'pointerdown', 2, 640, 360);
        press(world, 'pointermove', 2, 643, 362);
        press(world, 'pointerup', 2, 643, 362);
        assert.equal(orders(world), before + 1, 'inside the slop a right press is still the click');
        assert.equal(world.conn.frame.yawDeg, turned);
      } finally {
        world.teardown();
      }
    }
  });

  it('looks up, and orders on the focus plane from below', async () => {
    // docs/free-camera.md §4. The focus plane is where a click into open water
    // lands, and it is the same plane seen from under it.
    const world = await boot();
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.conn.focusWorld(2000, 2000, 400);
      world.conn.raiseFocusBy(900);
      settle(world);
      const plane = world.conn.focusDepth();
      world.conn.orbitBy(0, -5000);
      settle(world);
      assert.equal(world.conn.looksPastGround, true);
      const lookY = world.gl.lastCamera!.getWorldDirection(new Vector3()).y;
      assert.ok(lookY > 0.3, `the premise: the view looks up, ${lookY.toFixed(2)}`);
      assert.equal(world.conn.resolveWater(640, 240).depthM, plane, 'the plane, from below');
      press(world, 'pointerdown', 2, 640, 240);
      press(world, 'pointerup', 2, 640, 240);
      assert.equal(orders(world), 1, 'and an order lands on it');

      // Sunk back to the seabed there is no looking up, so every click answers,
      // as it always has.
      world.conn.raiseFocusBy(-3000);
      settle(world);
      assert.ok(Math.abs(world.conn.frame.pitchDeg - 10) < 1e-6, 'and the tilt levels off');
      assert.equal(world.conn.looksPastGround, false);
      assert.equal(world.conn.refusesPick(640, 200), false);
    } finally {
      world.teardown();
    }
  });

  it('refuses a move, a rally and a site into water with nothing in it', async () => {
    // Looking up from a followed hull there is no plane (decision 5), and a
    // rally or a site is ground whatever the plane. Each used to be sent to the
    // map's edge.
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const glide = () => {
      for (let t = 0; t <= 1000; t += 50) {
        now += 50;
        world.frame();
      }
    };
    try {
      const [hull] = cannedSnapshot().units;
      dispatchWindow('keydown', { code: 'Digit0' });
      world.conn.focusWorld(hull!.x, hull!.y, 300);
      world.conn.follow([hull!.id]);
      glide();
      world.conn.orbitBy(0, -5000);
      world.frame();
      assert.equal(world.conn.looksPastGround, true, 'the premise: it looks up');
      const click = (x: number, y: number) => {
        press(world, 'pointerdown', 2, x, y);
        press(world, 'pointerup', 2, x, y);
      };
      assert.equal(world.conn.refusesPick(400, 200), true, 'nothing is up there');
      click(400, 200);
      assert.equal(orders(world), 0, 'so no order is given');

      // The wheel then dollies on the focus, and not toward the map's edge.
      world.conn.panBy(1, 0);
      const before = { ...world.conn.frame };
      world.app.canvas.dispatch('wheel', { deltaY: -1, clientX: 400, clientY: 200 });
      glide();
      const after = world.conn.frame;
      assert.ok(after.distanceM < before.distanceM, 'it zoomed');
      assert.ok(Math.hypot(after.xM - before.xM, after.yM - before.yM) < 1e-6);

      // A raised focus has a plane, and still neither takes it for a place.
      world.conn.raiseFocusBy(300);
      world.conn.orbitBy(0, -5000);
      glide();
      assert.equal(world.conn.refusesPick(400, 200), false, 'the plane takes a move');
      assert.equal(world.conn.refusesPick(400, 200, true), true, 'and no place');
      const chart = world.chart as unknown as {
        selected: Set<number>;
        pendingBuild: StructureKind | null;
        commandPlace(x: number, y: number): void;
      };
      const yard = cannedSnapshot().structures.find((s) => s.kind === StructureKind.Bastion)!;
      chart.selected.clear();
      chart.selected.add(yard.id);
      click(400, 200);
      chart.pendingBuild = StructureKind.SentinelTurret;
      chart.commandPlace(400, 200);
      assert.deepEqual(
        world.log.names().filter((name) => name === 'onRallyOrder' || name === 'onBuild'),
        [],
        'a rally or a site went to the edge of the map'
      );
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('tilts no lower than level from the seabed, and turns back at the first pixel', async () => {
    // Every shipped match opens with its focus on the seabed. A quick drag up
    // ran the tilt on to -55 while the eye slid along the floor into the rock,
    // and 168 px of drag back moved nothing.
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const reach = () => {
      const eye = world.gl.lastCamera!.position;
      const { xM, yM } = world.conn.frame;
      const focus = new Vector3(xM, depthToWorldY(world.conn.seabedDepthAt(xM, yM)), yM);
      return eye.distanceTo(focus);
    };
    try {
      world.conn.setReducedMotion(false);
      world.frame();
      const dolly = world.conn.frame.distanceM;
      world.conn.orbitBy(0, -120);
      world.conn.coastOrbit(0, -4000);
      for (let t = 0; t <= 3000; t += 50) {
        now += 50;
        world.frame();
      }
      assert.ok(Math.abs(world.conn.frame.pitchDeg - 10) < 1e-6, `${world.conn.frame.pitchDeg}`);
      assert.ok(Math.abs(reach() - dolly) < dolly * 0.02, `the eye is ${reach().toFixed(0)} m off`);
      world.conn.orbitBy(0, 56);
      world.frame();
      assert.ok(world.conn.frame.pitchDeg > 24, `${world.conn.frame.pitchDeg} after 56 px back`);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('levels off with a focus sunk to the seabed, and leaves Home its 55°', async () => {
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const run = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        now += 16;
        world.frame();
      }
    };
    const low = () => {
      world.conn.aimFrame(
        { xM: 2000, yM: 2000, distanceM: 260, yawDeg: 90, pitchDeg: -45 },
        world.conn.seabedDepthAt(2000, 2000) - 1600
      );
      run(100);
      assert.ok(world.conn.frame.pitchDeg < -30, `the premise: ${world.conn.frame.pitchDeg}`);
    };
    try {
      world.conn.setReducedMotion(false);
      low();
      world.conn.stepFocusBy(-5000);
      run(1600);
      assert.ok(Math.abs(world.conn.frame.pitchDeg - 10) < 0.01, 'a notch to the seabed levels');
      // `Home` is still on its way when the notch lands: it used to end at 10.
      for (const waitMs of [0, 48, 160]) {
        low();
        world.conn.home();
        run(waitMs);
        world.conn.stepFocusBy(-150);
        run(1600);
        const { pitchDeg } = world.conn.frame;
        assert.ok(Math.abs(pitchDeg - 55) < 0.01, `Home ended at ${pitchDeg.toFixed(1)}`);
      }
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('gives a low tilt way over the ground as the camera draws back, and never under level from the seabed', async () => {
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const run = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        now += 16;
        world.frame();
      }
    };
    const clears = (what: string) => {
      const eye = world.conn.eyePosition;
      const { xM, yM, distanceM } = world.conn.frame;
      const over = world.conn.seabedDepthAt(eye.x, eye.y) - eye.depthM;
      assert.ok(over > 24, `${what}: ${over.toFixed(0)} m of water under the eye`);
      const planM = Math.hypot(eye.x - xM, eye.y - yM);
      const pitch = (world.conn.frame.pitchDeg * Math.PI) / 180;
      const outM = planM / Math.cos(pitch);
      assert.ok(Math.abs(outM - distanceM) < distanceM * 0.02, `${what}: ${outM.toFixed(0)} m out`);
    };
    try {
      world.conn.setReducedMotion(false);
      const floor = world.conn.seabedDepthAt(2000, 2000);
      world.conn.aimFrame(
        { xM: 2000, yM: 2000, distanceM: 300, yawDeg: 0, pitchDeg: -5 },
        floor - 700
      );
      world.conn.orbitBy(0, -5000);
      run(100);
      const near = world.conn.frame.pitchDeg;
      clears('close in');
      for (let i = 0; i < 16; i++) world.conn.zoomAt(640, 360, 1 / 1.1);
      run(1600);
      assert.ok(world.conn.frame.pitchDeg > near + 10, 'the premise: drawing back pushed it up');
      clears('drawn back');
      // Out of a trench, drawn back over its ledge, the ground pushes it to level.
      // Sunk to the seabed there and panned out from under it, the tilt asked for
      // before that used to come back, from a focus on the seabed.
      world.conn.aimFrame(
        { xM: 2875, yM: 2875, distanceM: 260, yawDeg: 180, pitchDeg: 5 },
        world.conn.seabedDepthAt(2875, 2875) - 100
      );
      world.conn.orbitBy(0, -5000);
      run(100);
      assert.ok(world.conn.frame.pitchDeg < 0, 'the premise: it looks up from the trench');
      for (let i = 0; i < 8; i++) world.conn.zoomAt(640, 360, 1 / 1.1);
      run(1600);
      assert.ok(Math.abs(world.conn.frame.pitchDeg - 10) < 0.01, 'the premise: pushed to level');
      world.conn.stepFocusBy(-5000);
      run(1600);
      world.conn.panBy(0, 200);
      run(1600);
      const { pitchDeg } = world.conn.frame;
      assert.ok(pitchDeg > 10 - 0.01, `${pitchDeg.toFixed(1)} from a focus on the seabed`);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('gives a low tilt back after a wheel out and in, with the motion reduced too', async () => {
    const world = await boot({ cameraFeel: true });
    try {
      world.conn.setReducedMotion(true);
      world.conn.aimFrame(
        { xM: 2875, yM: 2875, distanceM: 260, yawDeg: 180, pitchDeg: 5 },
        world.conn.seabedDepthAt(2875, 2875) - 100
      );
      world.conn.orbitBy(0, -5000);
      world.frame();
      const asked = world.conn.frame.pitchDeg;
      assert.ok(asked < 0, 'the premise: it looks up from the trench');
      // Over open water, so each notch dollies about the focus and stays in place.
      const notches = (factor: number) => {
        for (let i = 0; i < 8; i++) {
          world.conn.zoomAt(640, 20, factor);
          world.frame();
        }
      };
      notches(1 / 1.1);
      const pushed = world.conn.frame.pitchDeg;
      assert.ok(pushed > asked + 5 && pushed < 10, `the premise: the ledge pushed it to ${pushed}`);
      notches(1.1);
      const back = world.conn.frame.pitchDeg;
      assert.ok(Math.abs(back - asked) < 0.5, `${asked.toFixed(1)} asked, ${back.toFixed(1)} back`);
    } finally {
      world.teardown();
    }
  });

  it('comes to level by degrees when a turn or a notch meets a focus on its way down', async () => {
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    /** The most the tilt moves in one frame, degrees, over `ms`. */
    const run = (ms: number): number => {
      let most = 0;
      for (let t = 0; t < ms; t += 16) {
        const was = world.conn.frame.pitchDeg;
        now += 16;
        world.frame();
        most = Math.max(most, Math.abs(world.conn.frame.pitchDeg - was));
      }
      return most;
    };
    const lookUp = () => {
      world.conn.aimFrame(
        { xM: 2000, yM: 2000, distanceM: 260, yawDeg: 90, pitchDeg: -45 },
        world.conn.seabedDepthAt(2000, 2000) - 1600
      );
      run(100);
    };
    try {
      world.conn.setReducedMotion(false);
      // The right button is turning the view as `Home` brings the focus down.
      lookUp();
      world.conn.home();
      run(48);
      const was = world.conn.frame.pitchDeg;
      world.conn.orbitBy(3, 0);
      const turned = Math.abs(world.conn.frame.pitchDeg - was);
      assert.ok(turned < 0.5, `3 px across tilted it ${turned.toFixed(1)} degrees`);
      // An ease's own first frame takes 15% of what is left (rule 3): 8 of 55.
      const levelling = run(1600);
      assert.ok(levelling < 9, `${levelling.toFixed(1)} degrees in one frame`);
      assert.ok(world.conn.frame.pitchDeg > 9.9, 'and it is level on the seabed');
      // A press on the scope, and notches to the seabed inside its glide.
      for (const waitMs of [48, 160, 320]) {
        lookUp();
        world.conn.glideTo(2600, 2300);
        run(waitMs);
        world.conn.stepFocusBy(-5000);
        const most = run(1600);
        assert.ok(most < 9, `${most.toFixed(1)} degrees in one frame, ${waitMs} ms into a glide`);
        assert.ok(world.conn.frame.pitchDeg > 9.9, 'and it is level on the seabed');
      }
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('leaves a tilt to its ease as the focus lands, under a pulling hand and a scope press', async () => {
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const run = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        now += 16;
        world.frame();
      }
    };
    /** Over the ground at (atM, atM), its focus `upM` off it. */
    const raise = (atM: number, pitchDeg: number, upM: number) => {
      const floorM = world.conn.seabedDepthAt(atM, atM);
      const at = { xM: atM, yM: atM, distanceM: 260, yawDeg: 90, pitchDeg };
      world.conn.aimFrame(at, floorM - upM);
      run(100);
    };
    try {
      world.conn.setReducedMotion(false);
      // The right button still pulling the view up as `Home` lands the focus.
      raise(2875, -45, 1600);
      world.conn.home();
      let most = 0;
      for (let t = 0; t < 1200; t += 16) {
        run(16);
        const was = world.conn.frame.pitchDeg;
        world.conn.orbitBy(3, -8);
        most = Math.max(most, world.conn.frame.pitchDeg - was);
      }
      assert.ok(most < 1, `one pull upward turned the view ${most.toFixed(1)} degrees down`);
      run(1600);
      assert.ok(world.conn.frame.pitchDeg > 9.9, 'let go, it comes to level');
      // A look up just before `Home` lands, then a press on the scope just after.
      raise(2000, 30, 400);
      world.conn.home();
      run(480);
      world.conn.orbitBy(0, -500);
      assert.ok(world.conn.frame.pitchDeg < 0, 'the premise: it looks up');
      run(128);
      const caught = world.conn.frame.pitchDeg;
      assert.ok(caught > 0 && caught < 9, `the premise: caught on its way, at ${caught}`);
      world.conn.glideTo(2600, 2300);
      run(1600);
      const { pitchDeg } = world.conn.frame;
      assert.ok(pitchDeg > 9.9, `it rests at ${pitchDeg.toFixed(1)} degrees on the seabed`);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('stops looking up where the eye meets the ground, with its whole dolly', async () => {
    const world = await boot();
    try {
      world.conn.focusWorld(2000, 2000, 900);
      world.conn.raiseFocusBy(500);
      settle(world);
      const depthM = world.conn.focusDepth();
      world.conn.orbitBy(0, -5000);
      settle(world);
      const { pitchDeg } = world.conn.frame;
      assert.ok(pitchDeg < 0 && pitchDeg > -60, `${pitchDeg}: short of the band's end`);
      const eye = world.gl.lastCamera!.position;
      const { xM, yM } = world.conn.frame;
      const apart = eye.distanceTo(new Vector3(xM, depthToWorldY(depthM), yM));
      assert.ok(Math.abs(apart - 900) < 20, `the dolly reads ${apart.toFixed(0)} m`);
      const over = world.conn.seabedDepthAt(eye.x, eye.z) - world.conn.eyePosition.depthM;
      assert.ok(over > 24 && over < 80, `${over.toFixed(0)} m of water under the eye`);
      world.conn.orbitBy(0, 20);
      assert.ok(world.conn.frame.pitchDeg > pitchDeg + 5, 'and turns back at once');
    } finally {
      world.teardown();
    }
  });

  it('leaves what a click orders alone when it follows, on a shipped map', async () => {
    // docs/free-camera.md §4, decision 5. The follow raised the click plane to
    // the hull, so after a double-click a move onto the ground became a hold at
    // that hull's depth, and stayed one after the pan that ended the follow.
    for (const look of ['standard', 'free-water'] as const) {
      const world = await boot({ look, cameraFeel: true });
      let now = 10_000;
      const clock = mock.method(performance, 'now', () => now);
      const glide = () => {
        for (let t = 0; t <= 1000; t += 50) {
          now += 50;
          world.frame();
        }
      };
      try {
        const [hull] = cannedSnapshot().units;
        world.conn.focusWorld(hull!.x, hull!.y, 1200);
        glide();
        const floor = world.conn.focusDepth();
        assert.ok(floor > hull!.depth + 200, 'the premise: water under the hull');
        world.conn.follow([hull!.id]);
        if (look === 'free-water') {
          assert.equal(world.conn.focusDepth(), hull!.depth, 'the study’s plane goes with it');
          continue;
        }
        assert.ok(Math.abs(world.conn.focusDepth() - floor) < 1, 'at once');
        assert.equal(world.conn.raisedFocusDepthM(), null);
        glide();
        const goal = world.conn.feelReading!.goal;
        assert.equal(goal.depthM, hull!.depth, 'the picture is at the hull');
        assert.equal(world.conn.raisedFocusDepthM(), null, 'and the plane is not');
        // Past the rim too, where a click meets nothing: it was read at the hull's
        // depth, and a move landed up to a kilometre from a rally there.
        world.conn.orbitBy(0, -80);
        world.frame();
        assert.ok(!world.conn.looksPastGround, 'the premise: from 10 degrees up');
        for (let x = 40; x < 1280; x += 60) {
          for (let y = 60; y < 700; y += 40) {
            const [move, place] = [world.conn.resolveWater(x, y), world.conn.resolveGround(x, y)];
            const apart = Math.hypot(move.x - place.x, move.y - place.y);
            assert.ok(apart < 1, `at ${x},${y} a move lands ${apart.toFixed(0)} m from a rally`);
          }
        }
        // By the hand's own click, over the rim at the top of the frame.
        dispatchWindow('keydown', { code: 'Digit0' });
        press(world, 'pointerdown', 2, 60, 90);
        press(world, 'pointerup', 2, 60, 90);
        const ordered = world.log.calls.filter((call) => call.name === 'onMoveOrder').at(-1)!;
        const rally = world.conn.resolveGround(60, 90);
        const off = Math.hypot(
          Number(ordered.args[1]) - rally.x,
          Number(ordered.args[2]) - rally.y
        );
        assert.ok(off < 1, `the order went ${off.toFixed(0)} m from there`);
        world.conn.panBy(40, 0);
        glide();
        assert.equal(world.conn.raisedFocusDepthM(), null, 'nor once a pan has let go');

        // The hand still raises it, from where the picture stands.
        world.conn.raiseFocusBy(100);
        assert.ok(Math.abs(world.conn.raisedFocusDepthM()! - (hull!.depth - 100)) < 1e-6);
        // And a plane the hand set outlives a follow.
        world.conn.follow([hull!.id]);
        glide();
        assert.ok(Math.abs(world.conn.raisedFocusDepthM()! - (hull!.depth - 100)) < 1e-6);
      } finally {
        clock.mock.restore();
        world.teardown();
      }
    }
  });

  it('leaves what a click orders alone under a scope press inside a glide, and a scrub over a shelf', async () => {
    // docs/free-camera.md §4, rule 2: an order reads the depth the hand last set.
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const run = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        now += 16;
        world.frame();
      }
    };
    const { conn } = world;
    const plane = () => conn.raisedFocusDepthM();
    try {
      conn.setReducedMotion(false);
      // A double click on the scope, and a press while `Home` is landing the focus.
      conn.focusWorld(2000, 2000, 900);
      run(100);
      conn.glideTo(3000, 2600);
      run(160);
      conn.glideTo(3000, 2600);
      run(1000);
      assert.equal(plane(), null, `a second press raised a click plane to ${plane()} m`);
      conn.raiseFocusBy(400);
      conn.home();
      run(160);
      conn.glideTo(2000, 2000);
      run(1000);
      assert.equal(plane(), null, `a press on the way Home left one at ${plane()} m`);
      // A plane the hand did raise is kept through a second press.
      conn.stepFocusBy(450);
      run(600);
      const raisedM = plane()!;
      conn.glideTo(2000, 2100);
      run(160);
      conn.glideTo(2000, 2000);
      run(1000);
      assert.equal(plane(), raisedM, 'and one the hand raised stays where it was');
      // Scrubbed from the deepest ground to the shallowest, it is raised with the ground.
      const grid = [500, 1000, 1500, 2000, 2500, 3000, 3500];
      const spots = grid.flatMap((x) =>
        grid.map((y) => ({ x, y, floorM: conn.seabedDepthAt(x, y) }))
      );
      spots.sort((a, b) => a.floorM - b.floorM);
      const [shelf, deep] = [spots[0]!, spots.at(-1)!];
      assert.ok(deep.floorM > shelf.floorM + 300, 'the premise: a shelf and a deep');
      conn.home();
      run(1000);
      conn.focusWorld(deep.x, deep.y, 900);
      conn.stepFocusBy(150);
      run(800);
      conn.focusWorld(shelf.x, shelf.y);
      assert.ok(plane()! <= shelf.floorM, `the plane is at ${plane()} m, under ${shelf.floorM} m`);
      conn.stepFocusBy(150);
      run(800);
      assert.ok(plane() !== null, 'a notch up over the shelf set the focus down on it');
      assert.ok(Math.abs(shelf.floorM - 150 - plane()!) < 1, `it stands at ${plane()} m`);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('keeps the ear over the focus while it looks up', async () => {
    // docs/audio-direction.md: "The ear is over the camera's focus". Read off
    // the ground under the screen's centre, it went to the map's edge, and a
    // track beside a followed hull panned to the middle.
    const world = await boot();
    try {
      const [hull] = cannedSnapshot().units;
      const ear = () =>
        (world.chart as unknown as { earPosition(): { x: number; y: number } }).earPosition();
      for (const pitchDeg of [55, 10, -30]) {
        world.conn.aimFrame(
          { xM: hull!.x, yM: hull!.y, distanceM: 400, yawDeg: 40, pitchDeg },
          hull!.depth
        );
        world.frame();
        const { x, y } = ear();
        assert.ok(Math.hypot(x - hull!.x, y - hull!.y) < 1, `at ${pitchDeg}: ${x}, ${y}`);
      }
    } finally {
      world.teardown();
    }
  });

  it('follows a double-clicked hull at its depth through its moves, until a pan lets go', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const depth = () => world.conn.feelReading!.goal.depthM!;
    try {
      const snapshot = cannedSnapshot();
      const [hull, ...rest] = snapshot.units;
      world.conn.focusWorld(hull!.x + 150, hull!.y + 150, 1200);
      world.frame();
      const at = world.conn.projectPoint(hull!.x, hull!.y, hull!.depth);
      assert.ok(at.visible);
      // A double-click: two clicks inside DOUBLE_CLICK_MS.
      for (let click = 0; click < 2; click++) {
        press(world, 'pointerdown', 0, at.x, at.y);
        press(world, 'pointerup', 0, at.x, at.y);
        now += 100;
      }
      assert.deepEqual(world.conn.following, [hull!.id]);
      assert.ok(selection(world).includes(hull!.id), 'and selected');
      assert.equal(depth(), hull!.depth, 'the picture is on its way to the hull’s depth');
      const mid: number[] = [];
      for (let t = 0; t <= 1000; t += 50) {
        now += 50;
        world.frame();
        mid.push(world.conn.frame.xM);
      }
      assert.ok(mid[0]! > hull!.x && mid[0]! < hull!.x + 150, 'glided there, not cut (rule 4)');
      assert.ok(Math.abs(world.conn.frame.xM - hull!.x) < 1e-6);
      assert.ok(Math.abs(world.conn.frame.yM - hull!.y) < 1e-6);
      assert.ok(Math.abs(depth() - hull!.depth) < 1e-6, 'at its depth');

      const moved = { ...hull!, x: hull!.x + 200, y: hull!.y + 100, depth: hull!.depth + 150 };
      const next = { ...cannedSnapshot(snapshot.tick + 1), units: [moved, ...rest] };
      world.conn.applySnapshot(next);
      world.chart.applySnapshot(next);
      for (let t = 0; t <= 1000; t += 50) {
        now += 50;
        world.frame();
        // Every frame of the glide between ticks, not just its end: the goal
        // is the hull where it is drawn, and the focus is held on it exactly.
        const goal = world.conn.feelReading!.goal;
        assert.equal(world.conn.frame.xM, goal.x, `held on the drawn hull at ${t} ms`);
        assert.equal(world.conn.frame.yM, goal.z);
      }
      assert.ok(Math.abs(world.conn.frame.xM - moved.x) < 1e-6, 'the focus moved with the hull');
      assert.ok(Math.abs(depth() - moved.depth) < 1e-6, 'and dived with it');

      // The wheel dollies toward the hull, not the cursor, and keeps it.
      const dolly = world.conn.frame.distanceM;
      world.app.canvas.dispatch('wheel', { deltaY: -1, clientX: 100, clientY: 100 });
      for (let t = 0; t <= 1000; t += 50) {
        now += 50;
        world.frame();
      }
      assert.ok(Math.abs(world.conn.frame.distanceM - dolly / 1.1) < 1e-6, 'zoomed in');
      assert.ok(Math.abs(world.conn.frame.xM - moved.x) < 1e-6, 'toward the hull, not the cursor');
      assert.deepEqual(world.conn.following, [hull!.id], 'and still following');

      world.conn.orbitBy(40, 0);
      assert.deepEqual(world.conn.following, [hull!.id], 'turning about it keeps the follow');
      world.conn.panBy(30, 0);
      assert.deepEqual(world.conn.following, [], 'a pan lets go');

      // Followed again, it leaves the snapshot, sunk or carried: the follow ends.
      world.conn.follow([hull!.id]);
      assert.deepEqual(world.conn.following, [hull!.id]);
      const gone = { ...cannedSnapshot(snapshot.tick + 2), units: rest };
      world.conn.applySnapshot(gone);
      world.chart.applySnapshot(gone);
      now += 50;
      world.frame();
      assert.deepEqual(world.conn.following, [], 'the hull left the snapshot');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('lands an order where the focus depth is going, not where the picture has got to', async () => {
    // docs/free-camera.md §4, decision 5: a click in the window an ease takes
    // lands at the depth the hand set.
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const probe = () =>
      (
        globalThis as unknown as {
          window: { __perspectiveProbe: () => { focus: { depthM: number } } };
        }
      ).window.__perspectiveProbe();
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.conn.focusWorld(2000, 2000, 1200);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 600);
      world.frame();
      world.app.canvas.dispatch('wheel', {
        deltaY: -1,
        shiftKey: true,
        clientX: 640,
        clientY: 360,
      });
      now += 16;
      world.frame();
      assert.ok(probe().focus.depthM > 500, `the picture is on its way: ${probe().focus.depthM} m`);
      assert.equal(world.conn.focusDepth(), 450, "the ribbon's tick reads where it is going");
      press(world, 'pointerdown', 2, 640, 300);
      press(world, 'pointerup', 2, 640, 300);
      const order = world.log.calls.filter((call) => call.name === 'onMoveOrder').at(-1);
      assert.ok(order, `no move order: ${world.log.names()}`);
      assert.equal(order.args[4], 450, "the order lands at the notch's depth");
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('lets two jumps in quick succession both arrive, whichever comes first (#2388)', async () => {
    // docs/free-camera.md §4, rule 5: a jump moves what it names, and the rest goes on.
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const run = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        now += 16;
        world.frame();
      }
    };
    const { conn } = world;
    const north = { yaw: 0, pitch: (55 * Math.PI) / 180 };
    const placed = { x: 3000, z: 2600 };
    const hull = cannedSnapshot().units[0]!;
    const press = () => conn.glideTo(placed.x, placed.z);
    try {
      conn.setReducedMotion(false);
      for (const [what, first, second, where] of [
        ['a press, then Home', press, () => conn.home(), placed],
        ['Home, then a press', () => conn.home(), press, placed],
        ['Home, then a hull', () => conn.home(), () => conn.follow([hull.id]), hull],
      ] as const) {
        for (const apartMs of [48, 150, 300]) {
          conn.home();
          run(1000);
          conn.focusWorld(1400, 1200, 900);
          conn.orbitBy(270, -120);
          run(1000);
          const turned = conn.feelReading!.goal;
          assert.ok(Math.abs(turned.yaw) > 1, 'the premise: turned well off north');
          first();
          run(apartMs);
          second();
          run(1000);
          const { goal, gliding } = conn.feelReading!;
          const at = `${what}, ${apartMs} ms apart`;
          assert.ok(!gliding, at);
          assert.equal(goal.yaw, north.yaw, `${at}: north`);
          assert.ok(Math.abs(goal.pitch - north.pitch) < 1e-6, `${at}: 55°`);
          const z = 'z' in where ? where.z : where.y;
          assert.ok(Math.hypot(conn.frame.xM - where.x, conn.frame.yM - z) < 1, `${at}: the place`);
          assert.equal(goal.distance, 900, `${at}: the dolly nobody named`);
        }
      }
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('leaves no click plane under the ground a glide arrives over (#2388)', async () => {
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const run = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        now += 16;
        world.frame();
      }
    };
    const { conn } = world;
    try {
      conn.setReducedMotion(false);
      const grid = [500, 1000, 1500, 2000, 2500, 3000, 3500];
      const spots = grid.flatMap((x) =>
        grid.map((y) => ({ x, y, floorM: conn.seabedDepthAt(x, y) }))
      );
      spots.sort((a, b) => a.floorM - b.floorM);
      const [shelf, deep] = [spots[0]!, spots.at(-1)!];
      conn.home();
      run(1000);
      conn.focusWorld(deep.x, deep.y, 900);
      conn.glideTo(shelf.x, shelf.y);
      run(64);
      // The left + right drag, up and down again inside the glide.
      conn.raiseFocusBy(60);
      run(1000);
      const plane = conn.raisedFocusDepthM()!;
      assert.ok(plane <= shelf.floorM, `it hangs at ${plane} m, under ground at ${shelf.floorM}`);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('follows a control group recalled twice', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      dispatchWindow('keydown', { code: 'Digit1', ctrlKey: true });
      dispatchWindow('keydown', { code: 'Digit1' });
      assert.deepEqual(world.conn.following, [], 'one recall selects');
      dispatchWindow('keydown', { code: 'Digit1' });
      const hulls = selection(world).sort();
      assert.ok(hulls.length > 1);
      assert.deepEqual([...world.conn.following].sort(), hulls, 'two follow the group');
    } finally {
      world.teardown();
    }
  });

  it('glides on a scope press that wobbles inside the click slop, and scrubs past it', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.frame();
      const scope = (
        world.chart as unknown as { minimapRect(): { x: number; y: number; size: number } }
      ).minimapRect();
      const at = { x: scope.x + scope.size * 0.25, y: scope.y + scope.size * 0.25 };
      const toWorld = (px: number) => ((px - scope.x) * 4000) / scope.size;
      const before = world.conn.frame.xM;
      press(world, 'pointerdown', 0, at.x, at.y);
      press(world, 'pointermove', 0, at.x + 2, at.y);
      // Inside the slop the wobble is not a scrub: nothing has cut the focus
      // to the pointer, and the glide still runs to the point pressed.
      assert.equal(world.conn.frame.xM, before, 'no cut to the wobble');
      assert.ok(
        Math.abs(world.conn.feelReading!.goal.x - toWorld(at.x)) < 1e-6,
        'gliding to the press'
      );
      press(world, 'pointerup', 0, at.x + 2, at.y);
      assert.equal(world.conn.feelReading!.gliding, true, 'a 2 px wobble is still a press');
      now += 100;
      world.frame();
      const mid = world.conn.frame.xM;
      const goal = toWorld(at.x);
      assert.ok(
        (mid - before) * (goal - before) > 0 && Math.abs(mid - before) < Math.abs(goal - before),
        `between the two points: ${before} → ${mid} → ${goal}`
      );
      // Past the slop it is a scrub, and the focus goes under the hand at once.
      press(world, 'pointerdown', 0, at.x, at.y);
      press(world, 'pointermove', 0, at.x + 20, at.y);
      assert.ok(Math.abs(world.conn.frame.xM - toWorld(at.x + 20)) < 1e-6, 'under the hand');
      press(world, 'pointerup', 0, at.x + 20, at.y);
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('glides to a group of structures recalled twice, which has no hull to follow', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      const bastion = cannedSnapshot().structures[0]!;
      world.conn.focusWorld(bastion.x + 400, bastion.y + 400, 1500);
      world.frame();
      const at = world.conn.projectPoint(bastion.x, bastion.y, bastion.depth);
      assert.ok(at.visible);
      press(world, 'pointerdown', 0, at.x, at.y);
      press(world, 'pointerup', 0, at.x, at.y);
      assert.deepEqual(
        [...(world.chart as unknown as { selected: Set<number> }).selected],
        [bastion.id]
      );
      dispatchWindow('keydown', { code: 'Digit2', ctrlKey: true });
      dispatchWindow('keydown', { code: 'Digit2' });
      dispatchWindow('keydown', { code: 'Digit2' });
      assert.deepEqual(world.conn.following, [], 'a structure is not followed');
      assert.equal(world.conn.feelReading!.gliding, true, 'it is glided to, not cut to');
      assert.equal(world.conn.feelReading!.goal.x, bastion.x);
    } finally {
      world.teardown();
    }
  });

  it('keeps every input and takes the motion out under reduced motion', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.conn.setReducedMotion(true);
      world.frame();
      const before = world.conn.frame.distanceM;
      world.app.canvas.dispatch('wheel', { deltaY: -1, clientX: 640, clientY: 360 });
      assert.ok(
        Math.abs(world.conn.frame.distanceM - before / 1.1) < 1e-6,
        'a step arrives at once'
      );
      world.conn.orbitBy(120, -60);
      world.conn.home();
      assert.equal(world.conn.frame.yawDeg, 0, 'Home cuts');
      assert.equal(world.conn.frame.pitchDeg, HOME_PITCH_DEG);
      press(world, 'pointerdown', 1, 600, 360);
      for (let i = 1; i <= 5; i++) {
        now += 16;
        press(world, 'pointermove', 1, 600 + i * 8, 360);
      }
      press(world, 'pointerup', 1, 640, 360);
      const released = world.conn.frame.xM;
      for (let i = 0; i < 10; i++) {
        now += 16;
        world.frame();
      }
      assert.equal(world.conn.frame.xM, released, 'nothing coasts');
      const hull = cannedSnapshot().units[0]!;
      world.conn.follow([hull.id]);
      assert.ok(Math.abs(world.conn.frame.xM - hull.x) < 1e-6, 'a followed hull is held at once');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  /** The hint line as drawn, and the parts of the renderer that put words on it first. */
  const hints = (world: Booted) =>
    world.chart as unknown as {
      selectionLabel: { text: string };
      hintCapsule: object | null;
      pendingAttackMove: boolean;
      pendingBuild: StructureKind | null;
      refuse(reason: string): void;
      refusal: object | null;
      scopeButtons: Array<{ x: number; y: number; w: number; h: number }>;
      minimapRect(): { x: number; y: number; size: number };
    };
  const PAUSE = 'Pause before releasing to stop  \u00b7  Home restores north and floor';
  const LET_GO = 'Stops when you let go  \u00b7  Home restores north and floor';

  it('says how to stop a turn while it is held and while it coasts, behind a refusal and an armed order', async () => {
    // docs/ui-ux.md §9, "A turn of the view says how to stop it" (#2477).
    for (const button of [2, 1] as const) {
      const world = await boot({ cameraFeel: true });
      const chart = hints(world);
      // With no hull silent, the line is the selection's wherever the pointer rests. Under a
      // silent one it also warns of a dive, and a drag ends over other water (§7, #2573).
      const { tick, ...canned } = cannedSnapshot();
      const units = canned.units.map((unit) => ({ ...unit, silentRunning: false }));
      world.chart.applySnapshot({ ...canned, tick: tick + 1, units });
      let now = 10_000;
      const clock = mock.method(performance, 'now', () => now);
      const drag = (type: string, x: number, buttons: number) =>
        world.app.canvas.dispatch(type, {
          button,
          buttons,
          clientX: x,
          clientY: 360,
          pointerId: 1,
          shiftKey: button === 1,
        });
      const held = button === 2 ? 2 : 4;
      const frames = (count: number) => {
        for (let i = 0; i < count; i++) {
          now += 16;
          world.frame();
        }
      };
      try {
        dispatchWindow('keydown', { code: 'Digit0' });
        frames(1);
        const before = chart.selectionLabel.text;
        assert.match(before, /RMB move/, 'the premise: a selection says what it can do');
        world.log.calls.length = 0;
        drag('pointerdown', 600, held);
        for (let i = 1; i <= 5; i++) {
          now += 16;
          drag('pointermove', 600 + i * 12, held);
        }
        world.frame();
        assert.equal(chart.selectionLabel.text, PAUSE);
        assert.equal(chart.hintCapsule, null, 'bare on its row: it asks for no click');
        chart.refuse('No torpedoes left');
        world.frame();
        assert.equal(chart.selectionLabel.text, 'No torpedoes left', 'a refusal first');
        chart.refusal = null;
        chart.pendingAttackMove = true;
        world.frame();
        assert.match(chart.selectionLabel.text, /^ATTACK-MOVE armed/, 'and an armed order');
        assert.notEqual(chart.hintCapsule, null);
        chart.pendingAttackMove = false;
        chart.pendingBuild = StructureKind.Refinery;
        world.frame();
        assert.match(chart.selectionLabel.text, /^placing /, 'a structure to place too');
        chart.pendingBuild = null;
        // Let go moving: the line outlives the drag by as long as the view turns.
        drag('pointerup', 660, 0);
        const released = world.conn.frame.yawDeg;
        frames(1);
        assert.notEqual(world.conn.frame.yawDeg, released, 'the premise: it coasts');
        assert.equal(chart.selectionLabel.text, PAUSE);
        chart.pendingAttackMove = true;
        world.frame();
        assert.match(chart.selectionLabel.text, /^ATTACK-MOVE armed/, 'first through the coast');
        chart.pendingAttackMove = false;
        chart.pendingBuild = StructureKind.Refinery;
        world.frame();
        assert.match(chart.selectionLabel.text, /^placing /);
        chart.pendingBuild = null;
        frames(200);
        assert.equal(chart.selectionLabel.text, before, 'and the selection has its line back');
        // Held still first, the turn ends with the drag, and so does the line.
        drag('pointerdown', 600, held);
        now += 16;
        drag('pointermove', 660, held);
        now += CAMERA_FEEL.COAST_STILL_MS + 20;
        drag('pointerup', 660, 0);
        world.frame();
        assert.equal(chart.selectionLabel.text, before);
        assert.equal(orders(world), 0, 'and no drag gave an order');
      } finally {
        clock.mock.restore();
        world.teardown();
      }
    }
  });

  it('promises no coast where a drag has none: under reduced motion, and in flight', async () => {
    for (const where of ['reduced motion', 'flight'] as const) {
      const world = await boot({ controlsStudy: true, cameraFeel: true });
      try {
        world.conn.setReducedMotion(where === 'reduced motion');
        world.frame();
        if (where === 'flight') world.chart.toggleNavigation();
        press(world, 'pointerdown', 2, 600, 360);
        press(world, 'pointermove', 2, 640, 360);
        world.frame();
        assert.equal(world.conn.flying, where === 'flight');
        assert.equal(hints(world).selectionLabel.text, LET_GO, where);
        press(world, 'pointerup', 2, 640, 360);
      } finally {
        world.teardown();
      }
    }
  });

  it('turns the view home from the key beside the scope, keeping place and zoom and ordering nothing', async () => {
    // docs/ui-ux.md §5, "Home's key stands in the scope's corner" (#2477).
    const world = await boot({ cameraFeel: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    const frames = (count: number) => {
      for (let i = 0; i < count; i++) {
        now += 16;
        world.frame();
      }
    };
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.conn.focusWorld(2000, 2200, 900);
      world.conn.stepFocusBy(300);
      world.conn.orbitBy(270, -60);
      frames(120);
      const turned = world.conn.frame;
      assert.ok(Math.abs(turned.yawDeg) > 20 && turned.pitchDeg !== HOME_PITCH_DEG);
      assert.notEqual(world.conn.raisedFocusDepthM(), null);
      world.log.calls.length = 0;
      const [key] = hints(world).scopeButtons;
      assert.ok(key !== undefined);
      const [x, y] = [key.x + key.w / 2, key.y + key.h / 2];
      // Resting on it says what it does.
      world.app.canvas.dispatch('pointermove', { button: -1, buttons: 0, clientX: x, clientY: y });
      frames(1);
      assert.ok(hints(world).selectionLabel.text.startsWith('HOME  \u00b7  Home key'));
      // A right click there is no order either (#2375).
      press(world, 'pointerdown', 2, x, y);
      press(world, 'pointerup', 2, x, y);
      frames(60);
      assert.equal(world.conn.frame.yawDeg, turned.yawDeg, 'and only the left button presses it');
      press(world, 'pointerdown', 0, x, y);
      press(world, 'pointerup', 0, x, y);
      frames(60);
      const home = world.conn.frame;
      assert.ok(Math.abs(home.yawDeg) < 1e-6, `north: ${home.yawDeg}`);
      assert.ok(Math.abs(home.pitchDeg - HOME_PITCH_DEG) < 1e-6);
      assert.equal(world.conn.raisedFocusDepthM(), null, 'on the seabed');
      for (const part of ['xM', 'yM', 'distanceM'] as const) {
        assert.ok(Math.abs(home[part] - turned[part]) < 1e-6, part);
      }
      assert.equal(orders(world), 0);
      assert.ok(selection(world).length > 0, 'the selection stands');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('keeps what the player still holds through a press on the key, as the Home key does', async () => {
    // docs/ui-ux.md §5: "a press does what `Home` does", and in a match that lets go of nothing.
    const world = await boot({ cameraFeel: true });
    const held = world.chart as unknown as { previewPing: boolean; arrowsDown: Set<string> };
    try {
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame();
      dispatchWindow('keydown', { code: 'AltLeft' });
      dispatchWindow('keydown', { code: 'ArrowLeft' });
      const [key] = hints(world).scopeButtons;
      assert.ok(key !== undefined);
      const [x, y] = [key.x + key.w / 2, key.y + key.h / 2];
      for (const way of ['the Home key', 'the needle']) {
        if (way === 'the Home key') dispatchWindow('keydown', { code: 'Home' });
        else {
          press(world, 'pointerdown', 0, x, y);
          press(world, 'pointerup', 0, x, y);
        }
        assert.equal(held.previewPing, true, `${way}: the ping preview`);
        assert.deepEqual([...held.arrowsDown], ['ArrowLeft'], `${way}: the arrow`);
      }
    } finally {
      world.teardown();
    }
  });

  it('leaves the whole of the scope’s map to the map, in every navy’s dress', async () => {
    for (const faction of [0, 1, 2, 3] as const) {
      const world = await boot();
      try {
        world.chart.setIdentity(0, faction);
        world.frame();
        const map = hints(world).minimapRect();
        const [key] = hints(world).scopeButtons;
        assert.ok(key !== undefined);
        assert.ok(key.w >= 44 && key.h >= 44, '§11’s floor');
        assert.ok(key.x > map.x + map.size || key.y + key.h < map.y, `navy ${faction}`);
      } finally {
        world.teardown();
      }
    }
  });

  it('points the needle in Home’s key at the north of the view', async () => {
    // docs/ui-ux.md §5 (#2477): with the eye turned east of its focus, the view looks west.
    const world = await boot();
    const chart = world.chart as unknown as {
      homeKeyG: Graphics;
      consoleBlocks(): Parameters<typeof homeKeyBox>[0];
    };
    try {
      for (const [yawDeg, x, y] of [
        [0, 0, -1],
        [90, 1, 0],
        [180, 0, 1],
        [270, -1, 0],
      ] as const) {
        world.conn.setFrame({ ...world.conn.frame, yawDeg });
        world.frame();
        const { face } = homeKeyBox(chart.consoleBlocks());
        const [mx, my] = [face.x + face.w / 2, face.y + face.h / 2];
        const filled = chart.homeKeyG.context.instructions.find((each) => each.action === 'fill');
        assert.ok(filled !== undefined);
        const { bounds } = (filled.data as { path: GraphicsPath }).path;
        // The filled half reaches from the middle to its tip, and no farther the other way.
        const tip = [(bounds.minX + bounds.maxX) / 2 - mx, (bounds.minY + bounds.maxY) / 2 - my];
        assert.ok(tip[0]! * x + tip[1]! * y > 3, `${yawDeg}°: ${tip}`);
        const drawn = chart.homeKeyG.getLocalBounds();
        assert.ok(drawn.left > face.x && drawn.right < face.x + face.w, `${yawDeg}°`);
        assert.ok(drawn.top > face.y && drawn.bottom < face.y + face.h, `${yawDeg}°`);
      }
    } finally {
      world.teardown();
    }
  });

  it('glides from the flight eye back to the orbit NAV left, and NAV still takes clicks', async () => {
    const world = await boot({ controlsStudy: true });
    let now = 10_000;
    const clock = mock.method(performance, 'now', () => now);
    try {
      world.conn.focusWorld(2000, 2000, 1000);
      world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
      // Selected before NAV, which suspends fleet keys, the army's `0` among them.
      dispatchWindow('keydown', { code: 'Digit0' });
      world.frame();
      const orbit = world.conn.frame;
      const orbitEye = world.conn.eyePosition;
      world.chart.toggleNavigation();
      world.conn.flyLocal(0, 0, 400);
      // Entering glides too: the orbit's eye stood out of the water, which
      // flight cannot keep, so it starts where the orbit drew it and arrives.
      const entered = world.conn.eyePosition;
      assert.ok(
        Math.hypot(entered.x - orbitEye.x, entered.y - orbitEye.y) < 10,
        'entry leaves from the orbit eye'
      );
      for (let t = 0; t <= CAMERA_FEEL.GLIDE_S * 1000 + 100; t += 50) {
        now += 50;
        world.frame();
      }
      const flightEye = world.conn.eyePosition;
      const apart = Math.hypot(flightEye.x - orbitEye.x, flightEye.y - orbitEye.y);
      assert.ok(apart > 300, 'flight carried the eye away');

      // NAV takes the keys, never the mouse (decision 4): the preview's
      // CONFIRM, a mouse route, still commands while it is latched.
      world.chart.armDestination();
      world.chart.setDestinationPlan('x', 2000);
      world.chart.setDestinationPlan('y', 2000);
      world.chart.pinDestination(true);
      world.chart.setDestinationDepth(900);
      world.chart.confirmDestination();
      assert.equal(world.log.calls.filter((call) => call.name === 'onMoveOrder').length, 1);

      world.chart.toggleNavigation();
      assert.equal(world.conn.flying, false);
      const away = (eye: { x: number; y: number }) =>
        Math.hypot(eye.x - orbitEye.x, eye.y - orbitEye.y);
      // Sway translates the eye a few metres either way; the flight was 400 m off.
      assert.ok(away(world.conn.eyePosition) > apart - 10, 'it leaves from the flight eye');
      const trail: number[] = [];
      for (let t = 0; t <= CAMERA_FEEL.GLIDE_S * 1000 + 100; t += 50) {
        now += 50;
        world.frame();
        trail.push(away(world.conn.eyePosition));
      }
      assert.ok(trail[1]! < apart && trail[1]! > 10, 'partway: neither there nor cut');
      assert.ok(trail.at(-1)! < 10, 'and home on the orbit it left');
      assert.deepEqual(world.conn.frame, orbit, "the orbit's own pose was kept for it");
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });
});

describe('the ear turns with the camera (#1324)', () => {
  it('pans a contact where it is drawn, so east sounds left with the camera turned round', async () => {
    // docs/audio-direction.md §3 matches spatialisation to the rendered
    // position. Turned round, a contact east of the ear is drawn on the left of
    // the screen, and it used to sound on the right.
    type Camera = {
      __perspectiveCamera: (
        x: number,
        z: number,
        distance: number,
        aim: { yawDeg?: number; pitchDeg?: number }
      ) => void;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Camera }).window;
      const template = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      let tick = 1000;
      const panAt = (yawDeg: number, at = { x: 2600, y: 2000 }): number => {
        probes.__perspectiveCamera(2000, 2000, 1500, { yawDeg, pitchDeg: HOME_PITCH_DEG });
        world.frame(2);
        world.log.calls.length = 0;
        tick += 12;
        world.chart.applySnapshot({
          ...cannedSnapshot(tick),
          contacts: [{ ...template, id: 7777, x: at.x, y: at.y }],
        });
        const sent = world.log.calls.filter((call) => call.name === 'onContactAudio').at(-1);
        assert.ok(sent !== undefined, 'the snapshot reached the mix');
        const entry = (sent.args[0] as ContactAudioFrame).entries.find((e) => e.id === 7777);
        assert.ok(entry !== undefined && entry.bearing !== undefined, 'the contact has a bearing');
        return panFor(ResolutionTier.Track, entry.bearing);
      };
      assert.ok(panAt(0) > 0.7, 'facing the top of the map, east is right');
      assert.ok(panAt(180) < -0.7, 'turned round, east is drawn left and sounds left');
      // A quarter turn is the case that pins which way the yaw runs: a turned
      // and an unturned sign agree at 0 and 180 for a contact due east.
      assert.ok(panAt(90, { x: 2000, y: 2600 }) < -0.7, 'a quarter turn: south is drawn left');
      // How far across the picture, and not merely which side of it. The ear is
      // the camera's focus, so a contact the player had just centred used to be
      // hard in one ear, and crossing the middle by a hull's length swung it to
      // the other (#2229).
      const nearly = panAt(0, { x: 2020, y: 2000 });
      assert.ok(Math.abs(nearly) < 0.1, `drawn in the middle, it sounded at ${nearly}`);
      const edge = panAt(0, { x: 4000, y: 2000 });
      assert.ok(edge > 0.95, `drawn off the side of the screen, it sounded at ${edge}`);
    } finally {
      world.teardown();
    }
  });

  it('pans a ping return where its contact is drawn, turned with the camera', async () => {
    // §5's returns are ranged from the hull that pinged, and panned like every
    // other sound in the mix: on the screen's axis, not world east's.
    type Camera = {
      __perspectiveCamera: (
        x: number,
        z: number,
        distance: number,
        aim: { yawDeg?: number; pitchDeg?: number }
      ) => void;
    };
    const world = await boot();
    try {
      const probes = (globalThis as unknown as { window: Camera }).window;
      const template = cannedSnapshot().contacts.find((c) => c.tier === ResolutionTier.Track)!;
      const own = cannedSnapshot().units[0]!;
      let tick = 1000;
      let sounded = 0;
      const returnPan = (yawDeg: number, dx: number, dy: number, from = own): number => {
        probes.__perspectiveCamera(from.x, from.y, 1500, { yawDeg, pitchDeg: HOME_PITCH_DEG });
        world.frame(2);
        world.log.calls.length = 0;
        tick += 12;
        world.chart.applySnapshot({
          ...cannedSnapshot(tick),
          contacts: [{ ...template, id: 7777, x: own.x + dx, y: own.y + dy }],
          selfEvents: [{ kind: SelfEventKind.Ping, unitId: own.id }],
        });
        const sent = world.log.calls.filter((call) => call.name === 'onSelfAudio').at(-1);
        assert.ok(sent !== undefined, 'the snapshot reached the mix');
        const { returns } = sent.args[0] as SelfAudioFrame;
        assert.equal(returns.length, 1, 'one contact answered, and one contact was there');
        assert.ok(Math.abs(returns[0]!.rangeM - Math.hypot(dx, dy)) < 1e-6, 'ranged from the hull');
        const heard = world.log.calls.filter((call) => call.name === 'onContactAudio').at(-1);
        const entry = (heard!.args[0] as ContactAudioFrame).entries.find((e) => e.id === 7777);
        sounded = panFor(ResolutionTier.Track, entry!.bearing);
        return returns[0]!.pan;
      };
      assert.ok(returnPan(0, 600, 0) > 0.7, 'facing the top of the map, east returns right');
      assert.ok(returnPan(180, 600, 0) < -0.7, 'turned round, east returns left');
      assert.ok(returnPan(90, 0, 650) < -0.7, 'a quarter turn: south returns left');
      // Wherever the camera is, a contact and its echo are one thing in one
      // place. Panned from the hull, one east of it and left of the middle of the
      // screen answered in the right ear and sounded in the left (#2229).
      const away = { ...own, x: own.x + 1200, y: own.y + 300 };
      const echo = returnPan(0, 600, 0, away);
      assert.ok(echo < 0, 'the contact is drawn on the left');
      assert.ok(Math.abs(echo - sounded) < 1e-6, `the echo at ${echo}, its contact at ${sounded}`);
    } finally {
      world.teardown();
    }
  });

  it('pans everything that has a place where a contact there is, however the camera stands', async () => {
    // The corridor is the player's own line in one match and somebody else's in the other: a
    // line that has gone from the water stays in the picture for a while.
    for (const ownLine of [true, false]) {
      // §3: a sound is placed by how far across the picture it is drawn. In flight a charge, a
      // vent, a storm and a corridor were each taken to be level with the eye in turn, and one
      // almost straight below was hard in one ear (#2512, #2524). There the picture is the
      // referee of the contact too, or a fault in every sound at once would pass.
      type Camera = {
        __perspectiveCamera: (
          x: number,
          z: number,
          distance: number,
          aim: { yawDeg: number; pitchDeg: number }
        ) => void;
      };
      const world = await boot({ controlsStudy: true });
      try {
        const probes = (globalThis as unknown as { window: Camera }).window;
        const random = lcg(2524);
        const between = (low: number, high: number) => low + random() * (high - low);
        const canned = cannedSnapshot();
        const [hull] = canned.units;
        const [building] = canned.structures;
        const track = canned.contacts.find((c) => c.tier === ResolutionTier.Track)!;
        const spire = { kind: StructureKind.SoundingSpire, buildProgress: 1 };
        const { sigActive: sig } = structureStatsFor(spire.kind);
        const FLOOR = 7777;
        const WATER = 7778;
        let tick = 1000;
        let seen = 0;
        /** How far across the picture a point is drawn, as a pan, or null behind the eye. */
        const drawnAt = (x: number, y: number, depthM: number): number | null => {
          const point = world.conn.projectPoint(x, y, depthM);
          if (!point.visible) return null;
          const { fov } = (world.conn as unknown as { camera: { fov: number } }).camera;
          const { innerWidth: width, innerHeight: height } = window;
          const lensPx = height / 2 / Math.tan((fov * Math.PI) / 360);
          const across = (point.x - width / 2) / lensPx;
          return across / Math.hypot(1, across, (point.y - height / 2) / lensPx);
        };
        /** One of each at a place, each held to the contact beside it; and the floor's own pan. */
        const pansAt = (x: number, y: number): number => {
          const floor = world.conn.drawnDepthAt(x, y);
          const depth = between(300, floor - 200);
          const at = { x, y, depth: floor };
          const hazard = { x, y, radiusM: 400, progress: 0, remainingS: 5 };
          const ends = [-300, 300].map((dx, i) => ({ ...at, id: 90 + i, x: x + dx }));
          const line = ends.map((end) => ({ ...building!, ...spire, ...end, sig }));
          const theirs = ends.map((end) => ({ ...track, ...end, structure: spire.kind }));
          const id = tick;
          const heard = new Set<string>();
          let contact = 0;
          // Asleep, waking, and going off: a burst is heard on the one snapshot.
          for (const phase of [HazardPhase.Dormant, HazardPhase.Warning, HazardPhase.Active]) {
            tick += 12;
            world.frame(2);
            world.log.calls.length = 0;
            const ring = ORDNANCE.DEPTH_CHARGE.SIG_DETONATION;
            const charge = { id: tick, kind: OrdnanceKind.DepthCharge, heading: 0, remainingS: 0 };
            world.chart.applySnapshot({
              ...cannedSnapshot(tick),
              units: [{ ...hull!, x, y }],
              contacts: [
                { ...track, ...at, id: FLOOR },
                { ...track, ...at, id: WATER, depth },
                ...(ownLine ? [] : theirs),
              ],
              structures: ownLine ? line : [],
              hazards: [
                { ...hazard, id, kind: 'geothermal-eruption', phase },
                { ...hazard, id: id + 1, kind: 'resonance-storm', phase },
              ],
              ordnance: [{ ...charge, x, y, depth, sig: ring }],
              // Rung on the first and tolling on through the others.
              ...(phase === HazardPhase.Dormant
                ? { bells: { call: BellCall.Altered, rows: [{ x, y, depth }] } }
                : {}),
              selfEvents: [{ kind: SelfEventKind.Ping, unitId: hull!.id }],
            });
            const told = <T>(name: string): T =>
              world.log.calls.filter((call) => call.name === name).at(-1)!.args[0] as T;
            const self = told<SelfAudioFrame>('onSelfAudio');
            const { entries } = told<ContactAudioFrame>('onContactAudio');
            const panOf = (contactId: number): number =>
              panFor(
                ResolutionTier.Track,
                entries.find((entry) => entry.id === contactId)!.bearing
              );
            const echo = (contactId: number) => self.returns.find((r) => r.contactId === contactId);
            contact = panOf(FLOOR);
            for (const [contactId, depthM] of [
              [FLOOR, floor],
              [WATER, depth],
            ] as const) {
              const drawn = world.conn.flying ? drawnAt(x, y, depthM) : null;
              if (drawn === null) continue;
              seen++;
              const pan = panOf(contactId);
              assert.ok(Math.abs(pan - drawn) < 1e-6, `heard at ${pan}, and drawn at ${drawn}`);
            }
            const pans: [string, number | undefined, number][] = [
              ['echo off the floor', echo(FLOOR)?.pan, contact],
              ['echo above it', echo(WATER)?.pan, panOf(WATER)],
              ['charge', self.bangs?.[0]?.pan, panOf(WATER)],
              ['bell', self.bells?.bells[0]?.pan, panOf(WATER)],
              ['bell still tolling', self.tolling?.[0]?.pan, panOf(WATER)],
              ['vent', self.vent?.pan, contact],
              ['storm', self.storm?.pan, contact],
              ['burst', self.bursts?.[0]?.pan, contact],
              ['corridor', told<TunedInputs>('onTunedAudio').corridor?.pan, contact],
            ];
            for (const [name, pan, there] of pans) {
              if (pan === undefined) continue;
              heard.add(name);
              const off = Math.abs(pan - there);
              assert.ok(off < 1e-6, `the ${name} at ${pan}, and a contact there at ${there}`);
            }
          }
          assert.equal(heard.size, 9, `the premise: only ${[...heard].join(', ')} was heard`);
          return contact;
        };
        const anywhere = () => pansAt(between(700, 3300), between(700, 3300));

        world.conn.setReducedMotion(true);
        for (let i = 0; i < 10; i++) {
          const aim = { yawDeg: between(-180, 180), pitchDeg: between(15, 80) };
          probes.__perspectiveCamera(
            between(700, 3300),
            between(700, 3300),
            between(300, 2500),
            aim
          );
          anywhere();
        }
        world.conn.focusWorld(2000, 2000, 1000);
        world.conn.raiseFocusBy(world.conn.focusDepth() - 300);
        world.chart.toggleNavigation();
        assert.equal(world.conn.flying, true);
        // Far under the eye and a little to one side of it is nearly in the middle of what it sees.
        const eye = world.conn.eyePosition;
        const below = pansAt(eye.x + 50, eye.y);
        assert.ok(Math.abs(below) < 0.3, `${below} for one almost straight below`);
        for (let i = 0; i < 16; i++) {
          world.conn.turnFlight(between(-2, 2), between(-1, 1), between(-1, 1));
          world.conn.flyLocal(between(-300, 300), between(-80, 80), between(-300, 300));
          world.frame(2);
          // Under some point of the screen, where this view has ground in it.
          const at = world.conn.pickPlane(between(100, 1180), between(60, 660), 1800);
          if (at === null) anywhere();
          else pansAt(at.x, at.y);
        }
        assert.ok(seen > 30, `the premise: only ${seen} of them were in front of the eye`);
      } finally {
        world.teardown();
      }
    }
  });

  it('flashes a strike on the edge it is heard from, turned with the camera', async () => {
    // §11: the strike "also renders as a screen-edge flash on the bearing of
    // the pinging emitter". Its pan turns with the camera, so the flash must:
    // turned round, a strike from due east flashes on the left edge.
    type Camera = {
      __perspectiveCamera: (
        x: number,
        z: number,
        distance: number,
        aim: { yawDeg?: number; pitchDeg?: number }
      ) => void;
    };
    const probes = (globalThis as unknown as { window: Camera }).window;
    const flashAt = async (yawDeg: number): Promise<{ x: number; y: number }> => {
      const world = await boot();
      try {
        probes.__perspectiveCamera(2000, 2000, 1500, { yawDeg, pitchDeg: HOME_PITCH_DEG });
        world.frame(2);
        const own = cannedSnapshot().units[0]!;
        world.chart.applySnapshot({
          ...cannedSnapshot(1012),
          selfEvents: [{ kind: SelfEventKind.Exposed, unitId: own.id, bearing: 0 }],
        });
        world.frame(1);
        // The flash is the largest disc the HUD draws, at the edge it points to.
        const hud = (world.chart as unknown as { hudGraphics: Graphics }).hudGraphics;
        let widest = { x: Number.NaN, y: Number.NaN, r: -1 };
        for (const instruction of hud.context.instructions) {
          if (instruction.action !== 'fill') continue;
          const path = (instruction.data as { path?: GraphicsPath }).path;
          for (const step of path?.instructions ?? []) {
            if (step.action !== 'circle') continue;
            const [x, y, r] = step.data as number[];
            if (r! > widest.r) widest = { x: x!, y: y!, r: r! };
          }
        }
        assert.ok(widest.r > 0, 'the premise: a flash was drawn');
        return { x: widest.x, y: widest.y };
      } finally {
        world.teardown();
      }
    };
    const facingTop = (await flashAt(0)).x;
    const turnedRound = (await flashAt(180)).x;
    assert.ok(
      turnedRound < facingTop / 4,
      `turned round, east flashes on the left edge (${turnedRound} against ${facingTop})`
    );
    // A half turn cannot tell which way the yaw runs, and reads one axis. With
    // the camera a quarter turn round, facing west, east is the screen's foot.
    const quarter = await flashAt(90);
    assert.ok(
      quarter.y > 720 * 0.75 && Math.abs(quarter.x - 640) < 160,
      `a quarter turn: east flashes on the bottom edge, not at (${quarter.x}, ${quarter.y})`
    );
  });
});

/**
 * The free camera — docs/free-camera.md.
 *
 * The rig is the one piece of this renderer with no pixels in it: a focus, a
 * yaw, a pitch and a dolly, resolved into a camera position by arithmetic.
 * That makes it the part of the revision a headless test can hold whole, and
 * the part it most needs to — the retired no-rotation rule was protecting real
 * things, and what replaced each one is a property rather than a look.
 */
/** Frames at 60 a second until an ease or a glide has run out (`CAMERA_FEEL`). */
function settle(world: Awaited<ReturnType<typeof boot>>): void {
  let now = performance.now();
  const clock = mock.method(performance, 'now', () => now);
  try {
    for (let i = 0; i < 90; i++) {
      now += 16;
      world.frame();
    }
  } finally {
    clock.mock.restore();
  }
}

describe('renderer smoke test: the free camera', () => {
  /** The rig's own state, off the harness probe. */
  const rig = (): {
    yawDeg: number;
    pitchDeg: number;
    distance: number;
    focus: { xM: number; zM: number; depthM: number | null };
    eye: { xM: number; zM: number; depthM: number };
    sway: 'on' | 'held';
  } =>
    (
      globalThis as unknown as {
        window: { __perspectiveProbe: () => Record<string, unknown> };
      }
    ).window.__perspectiveProbe() as never;

  it('opens on the frame the yaw lock used to make permanent, and homes back to it', async () => {
    const world = await boot({ cameraFeel: true });
    try {
      world.frame(3);
      const opening = rig();
      assert.equal(opening.yawDeg, 0, 'every match still opens looking north');
      assert.equal(opening.pitchDeg, HOME_PITCH_DEG, 'at the pitch the screenshots settled');
      assert.equal(opening.focus.depthM, null, 'with the focus on the seabed');

      world.conn.orbitBy(300, -120);
      world.conn.raiseFocusBy(600);
      const turned = rig();
      assert.notEqual(turned.yawDeg, 0, 'the camera turned');
      assert.ok(turned.pitchDeg < HOME_PITCH_DEG, 'and tilted toward the horizontal');
      assert.notEqual(turned.focus.depthM, null, 'and the focus left the seabed');

      world.conn.home();
      assert.notEqual(rig().yawDeg, 0, 'Home glides there, and does not cut (§4, rule 4)');
      settle(world);
      const homed = rig();
      assert.equal(homed.yawDeg, 0, 'Home is north');
      assert.equal(homed.pitchDeg, HOME_PITCH_DEG, 'Home is 55°');
      assert.equal(homed.focus.depthM, null, 'Home is the seabed');
      // The dolly and the plan position are deliberately not Home's business:
      // a player who presses it is lost in angle, and throwing away the zoom
      // and the place they navigated to would answer a question they did not
      // ask (docs/free-camera.md §4).
      assert.equal(homed.distance, turned.distance, 'and Home keeps the zoom');
      assert.deepEqual(
        { x: homed.focus.xM, z: homed.focus.zM },
        { x: turned.focus.xM, z: turned.focus.zM },
        'and keeps the place'
      );
    } finally {
      world.teardown();
    }
  });

  it('opens the free-water study low behind the fleet, and Home still restores north, 55° and the seabed', async () => {
    // docs/free-water-slice.md §9, Opening view: the orbit, not flight, with
    // its focus ahead of the force's centroid along the heading toward A at
    // the hulls' depth, pitched 15°, at the opening dolly.
    const world = await boot({ controlsStudy: true, studySlice: true, look: 'free-water' });
    try {
      world.frame(3);
      const snapshot = cannedSnapshot();
      const force = [...snapshot.units, ...snapshot.structures];
      const cx = force.reduce((n, e) => n + e.x, 0) / force.length;
      const cy = force.reduce((n, e) => n + e.y, 0) / force.length;
      const yaw = (FREE_WATER_OPENING.YAW_DEG * Math.PI) / 180;
      const opening = rig();
      assert.equal(opening.yawDeg, (FREE_WATER_OPENING.YAW_DEG + 360) % 360, 'toward A');
      assert.equal(opening.pitchDeg, FREE_WATER_OPENING.PITCH_DEG, 'inside the band, low');
      assert.equal(opening.distance, FREE_WATER_OPENING.DOLLY_M, 'at the opening dolly');
      assert.equal(opening.focus.depthM, FREE_WATER_OPENING.FOCUS_DEPTH_M, "at the hulls' depth");
      assert.deepEqual(
        { x: opening.focus.xM, z: opening.focus.zM },
        {
          x: Math.round(cx - Math.sin(yaw) * FREE_WATER_OPENING.AHEAD_M),
          z: Math.round(cy - Math.cos(yaw) * FREE_WATER_OPENING.AHEAD_M),
        },
        'the focus ahead of the centroid along the heading, so the hulls fall in the lower third'
      );
      assert.equal(world.conn.flying, false, 'the orbit, not flight');
      assert.ok(
        world.log.names().includes('onFlight'),
        'the panel is told where the camera stands'
      );

      // In the study Home glides (docs/free-camera.md §4, rule 4): partway
      // through, the camera stands between the opening and home rather than
      // cutting, and at the glide's end it is home.
      let now = 10_000;
      const clock = mock.method(performance, 'now', () => now);
      try {
        world.frame();
        world.conn.home();
        now += 100;
        world.frame();
        const mid = rig();
        assert.ok(
          mid.pitchDeg > FREE_WATER_OPENING.PITCH_DEG && mid.pitchDeg < HOME_PITCH_DEG,
          `partway home, not cut there: ${mid.pitchDeg}°`
        );
        for (let t = 0; t < CAMERA_FEEL.GLIDE_S * 1000; t += 100) {
          now += 100;
          world.frame();
        }
      } finally {
        clock.mock.restore();
      }
      const homed = rig();
      assert.equal(homed.yawDeg, 0, 'Home is north');
      assert.equal(homed.pitchDeg, HOME_PITCH_DEG, 'Home is 55°');
      assert.equal(homed.focus.depthM, null, 'Home is the seabed');
      assert.equal(
        homed.distance,
        FREE_WATER_OPENING.DOLLY_M,
        'and keeps the dolly, as it keeps any'
      );
    } finally {
      world.teardown();
    }
  });

  it('opens on the home frame over the force with the study off, as it did', async () => {
    const world = await boot({ controlsStudy: true });
    try {
      world.frame(3);
      const opening = rig();
      assert.equal(opening.yawDeg, 0);
      assert.equal(opening.pitchDeg, HOME_PITCH_DEG);
      assert.equal(opening.focus.depthM, null);
      assert.equal(opening.distance, HOME_DOLLY_M);
    } finally {
      world.teardown();
    }
  });

  it('holds the pitch inside the spec band however hard it is pushed', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.orbitBy(0, -5000);
      assert.equal(rig().pitchDeg, 10, 'level is the floor from a focus on the seabed');
      world.conn.focusWorld(2000, 2000, 250);
      world.conn.raiseFocusBy(1700);
      world.conn.orbitBy(0, -5000);
      assert.equal(rig().pitchDeg, -60, 'and from a raised one, -60, and not past it');
      world.conn.raiseFocusBy(-3000);
      world.conn.orbitBy(0, 5000);
      assert.equal(rig().pitchDeg, 88, 'the ceiling, two degrees short of the gimbal');

      // Yaw has no ends, so it wraps rather than clamping: a heading is a
      // direction, and there is no such thing as turning too far.
      world.conn.home();
      world.conn.orbitBy(640 * 3, 0);
      assert.ok(rig().yawDeg >= 0 && rig().yawDeg < 360, 'three full turns is a heading');
    } finally {
      world.teardown();
    }
  });

  it('keeps the ground under the hand at every heading', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      world.conn.focusWorld(2000, 2000);

      // At the home yaw, dragging right walks the focus west: the water
      // follows the hand, which is the rule the locked rig implemented by
      // subtracting from world X.
      const start = rig().focus;
      world.conn.panBy(120, 0);
      const west = rig().focus;
      assert.ok(west.xM < start.xM - 100, `the focus went west: ${start.xM} -> ${west.xM}`);
      assert.ok(Math.abs(west.zM - start.zM) <= 1, 'and nowhere north or south');

      // A quarter turn later the same drag walks it along the other axis,
      // because "right" belongs to the camera rather than to the map. This is
      // the whole of what freeing the yaw cost the pan, and the reason the
      // locked rig's simpler expression could not survive it.
      world.conn.home();
      world.conn.focusWorld(2000, 2000);
      world.conn.orbitBy(160, 0);
      assert.equal(rig().yawDeg, 90, 'a quarter turn, in pixels of orbit drag');
      const before = rig().focus;
      world.conn.panBy(120, 0);
      const after = rig().focus;
      assert.ok(after.zM > before.zM + 100, `the focus went south: ${before.zM} -> ${after.zM}`);
      assert.ok(Math.abs(after.xM - before.xM) <= 1, 'and nowhere east or west');
    } finally {
      world.teardown();
    }
  });

  it('never puts the eye inside the seabed, at any angle', async () => {
    const world = await boot();
    try {
      // At the bottom of the sway's heave (cameraSway.ts, 8.25 s into an 11 s
      // period), so every clamped aim below also tests the sway's own lift:
      // a heave that would dip a clamped eye under its clearance lifts it.
      const clock = mock.method(performance, 'now', () => 8_250);
      world.frame(3);
      clock.mock.restore();
      // Read off the camera itself rather than the probe's whole metres: one
      // cell from an 840 m wall, half a metre of rounding is metres of ground,
      // and the sway (#1003) puts the eye wherever that rounding is unkind.
      const camera = world.gl.lastCamera;
      assert.ok(camera !== null, 'the frame was drawn through a camera');
      let clamped = 0;
      // The invariant over the whole rig, rather than at one flattering
      // configuration: the eye keeps its clearance wherever it is aimed.
      for (const yawPx of [0, 80, 160, 240, 320, 400, 480, 560]) {
        for (const pitchPx of [-5000, -120, 0, 120, 5000]) {
          for (const distance of [250, 900, 3000]) {
            world.conn.home();
            world.conn.focusWorld(2700, 2600, distance);
            world.conn.orbitBy(yawPx, pitchPx);
            const { eye, focus, pitchDeg } = rig();
            const at = camera.position;
            const eyeDepth = -at.y / 0.22;
            const groundDepth = world.conn.seabedDepthAt(at.x, at.z);
            assert.ok(
              eyeDepth <= groundDepth - 24,
              `eye at ${eyeDepth.toFixed(1)} m under ground at ${groundDepth.toFixed(1)} m ` +
                `(yaw ${yawPx}px, pitch ${pitchDeg}°, dolly ${distance} m)`
            );
            const focusDepth = focus.depthM ?? world.conn.seabedDepthAt(focus.xM, focus.zM);
            const unclamped = focusDepth - (Math.sin((pitchDeg * Math.PI) / 180) * distance) / 0.22;
            if (eye.depthM < unclamped - 1) clamped += 1;
          }
        }
      }
      // And the clamp is load-bearing rather than decorative: the focus above
      // sits in the canned trench, one cell from an 840 m wall of rock, so
      // some of those aims put the eye through it.
      assert.ok(clamped > 0, 'at least one aim was saved from the inside of the terrain shell');
    } finally {
      world.teardown();
    }
  });

  it('still answers with a footprint when the camera looks past the horizon', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      world.conn.orbitBy(0, -5000);

      const quad = world.conn.groundQuad();
      assert.equal(quad.length, 4, 'the scope still gets its four corners');
      // At the bottom of the pitch band the top screen corners are above the
      // horizon and meet the ground plane behind the eye. Answering with the
      // eye's own position — which is what `Math.max(1, t)` did — collapsed
      // the scope's camera box to a dot at exactly the pitch where a player
      // most needs to know which way they are facing.
      const spreadX = Math.max(...quad.map((c) => c.x)) - Math.min(...quad.map((c) => c.x));
      const spreadY = Math.max(...quad.map((c) => c.y)) - Math.min(...quad.map((c) => c.y));
      assert.ok(spreadX > CELL_M, `the box has width: ${spreadX.toFixed(0)} m`);
      assert.ok(spreadY > CELL_M, `and depth: ${spreadY.toFixed(0)} m`);
      for (const corner of quad) {
        assert.ok(
          Number.isFinite(corner.x) && Number.isFinite(corner.y),
          'and no corner ran off to infinity'
        );
      }
    } finally {
      world.teardown();
    }
  });

  /**
   * A click is a point in the water — docs/ui-ux.md §9 (#1132): the first of
   * the ground and the plane at the focus depth, along the cursor's ray, at a
   * depth held to the cell's water. Measured on the canned ground, whose floor
   * falls from a 1,100 m shelf in the north-west to a 3,200 m trench in the
   * south-east.
   */
  it('lands a click on the first thing its ray meets: the ground, or the focus plane', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      const terrain = cannedTerrain();
      const floorAt = (x: number, y: number): number =>
        terrain.floor[
          Math.min(ROWS - 1, Math.floor(y / CELL_M)) * COLS +
            Math.min(COLS - 1, Math.floor(x / CELL_M))
        ]!;

      // Over the trench, with the focus lifted 400 m into the water above it.
      world.conn.focusWorld(3500, 3500);
      world.conn.raiseFocusBy(400);
      const plane = world.conn.focusDepth();
      assert.ok(plane > 2450 && plane < DEPTH.MAX_M, `the premise: a plane at ${plane} m`);

      // Ground deeper than the plane is behind it: the click hangs at the focus
      // depth, in open water, rather than falling to the trench floor.
      const trench = world.conn.projectPoint(3500, 3500, null);
      assert.ok(trench.visible, 'the trench floor is on screen');
      const overTrench = world.conn.resolveWater(trench.x, trench.y);
      assert.ok(
        Math.abs(overTrench.depthM - plane) < 1,
        `a click over the trench ordered ${overTrench.depthM} m, not the plane's ${plane}`
      );
      assert.equal(
        onTheGround(floorAt(overTrench.x, overTrench.y), overTrench.depthM),
        false,
        'and that is open water, so the move holds it'
      );

      // Ground shallower than the plane is in front of it: a click on the
      // 2,450 m ground north of the trench is on that ground, at its floor.
      const rise = world.conn.projectPoint(3125, 2375, null);
      assert.ok(rise.visible, 'the ground north of the trench is on screen');
      const onRise = world.conn.resolveWater(rise.x, rise.y);
      // On it, not behind it: the plane alone would carry the click on past
      // the ground to where the ray crosses the focus depth, and clamp it back
      // to a floor tens of metres further north.
      assert.ok(
        Math.hypot(onRise.x - 3125, onRise.y - 2375) < 20,
        `the click landed ${Math.hypot(onRise.x - 3125, onRise.y - 2375).toFixed(0)} m from the ground it was on`
      );
      assert.equal(onRise.depthM, floorAt(onRise.x, onRise.y), 'the floor of the cell it hit');
      assert.ok(onRise.depthM < plane, 'which the plane is below');
      assert.ok(onTheGround(floorAt(onRise.x, onRise.y), onRise.depthM), 'so the move follows it');

      // Home puts the focus back on the seabed: a click there is on the ground,
      // and over ground deeper than an order may name it orders DEPTH.MAX_M.
      world.conn.home();
      const centre = world.conn.projectPoint(3500, 3500, null);
      const atHome = world.conn.resolveWater(centre.x, centre.y);
      assert.equal(atHome.depthM, DEPTH.MAX_M, 'the trench floor, held to the column');
      assert.ok(onTheGround(floorAt(atHome.x, atHome.y), atHome.depthM));

      // On the seabed there is no plane: a click at home on ground 270 m below
      // the seabed under the focus is on that ground, where a plane at the
      // focus's depth would have caught it short of the cursor and hung it in
      // open water.
      world.conn.focusWorld(2000, 1500);
      const southward = world.conn.projectPoint(2000, 2400, null);
      assert.ok(southward.visible, 'the deeper ground south of the focus is on screen');
      const deeper = world.conn.resolveWater(southward.x, southward.y);
      assert.ok(
        Math.hypot(deeper.x - 2000, deeper.y - 2400) < 20,
        `the click landed ${Math.hypot(deeper.x - 2000, deeper.y - 2400).toFixed(0)} m short`
      );
      assert.ok(
        deeper.depthM > world.conn.focusDepth() + FOLLOW_FLOOR.ENGAGE_WITHIN_M,
        `the premise: ground well below the focus's ${world.conn.focusDepth()} m`
      );
      assert.ok(onTheGround(floorAt(deeper.x, deeper.y), deeper.depthM), 'and the move follows it');

      // A closed roof stops the ray, and the move holds the water just under it:
      // the canned passage's 1,600 m ceiling over a 2,600 m floor, too tall a
      // passage for that water to count as the floor's.
      world.conn.focusWorld(3250, 1500);
      const lid = world.conn.projectPoint(3250, 1500, 1500);
      assert.ok(lid.visible, 'the passage is on screen');
      const onRoof = world.conn.resolveWater(lid.x, lid.y);
      assert.equal(onRoof.depthM, 1600, 'the water just under the roof');
      assert.equal(
        onTheGround(floorAt(onRoof.x, onRoof.y), onRoof.depthM),
        false,
        'which is open water, a thousand metres over the passage floor'
      );
    } finally {
      world.teardown();
    }
  });

  /**
   * A roof's sides stand on cell edges, so a click on one lands on the edge
   * itself, and the cell grid's floor puts some of those clicks in the water
   * across it, whose ceiling is the surface. Whichever side the arithmetic
   * falls, the click is on the roof and means the water under it (§9): the
   * depth, and the point too, which the server's follow test reads the floor
   * under. The point is drawn deeper into the roof's cell than a hull's arrival
   * tolerance, because a hull that stops short of it from the open side is the
   * one whose station reads the cell it stopped in (#1227).
   */
  it('reads a click on a roof wall as the water under that roof', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      const inset = 2 * MOVEMENT.ARRIVAL_EPSILON_M;
      // The canned passage covers rows 5–6 and columns 12–13 under a 1,600 m
      // ceiling. Its south wall stands on y 1,750 m over water deeper than
      // that ceiling, so it is a lintel, and it faces the home camera.
      world.conn.focusWorld(3250, 2250);
      for (const x of [3030, 3100, 3170, 3240, 3310, 3380, 3450]) {
        const face = world.conn.projectPoint(x, 1750, 1560);
        assert.ok(face.visible, `the lintel at x ${x} is on screen`);
        const click = world.conn.resolveWater(face.x, face.y);
        const inside = 1750 - click.y;
        assert.ok(
          inside >= 0 && inside <= inset + 1,
          `the premise: the click at x ${x} hit the wall, not y ${click.y.toFixed(1)}`
        );
        assert.equal(
          click.depthM,
          1600,
          `a click on the lintel at x ${x} ordered ${click.depthM} m`
        );
        assert.equal(
          Math.floor(click.y / CELL_M),
          6,
          `and the point at x ${x} lies in the roof's own row, not y ${click.y}`
        );
        assert.ok(
          inside > MOVEMENT.ARRIVAL_EPSILON_M,
          `far enough in that a hull arriving short of it is under the roof: ${inside} m`
        );
      }

      // The east wall, on x 3,500 m over the same deeper water, seen with the
      // camera turned to face west at it.
      const aim = (
        globalThis as unknown as {
          window: {
            __perspectiveCamera: (
              x: number,
              z: number,
              d?: number,
              a?: { yawDeg?: number }
            ) => void;
          };
        }
      ).window.__perspectiveCamera;
      aim(4250, 1500, undefined, { yawDeg: 90 });
      for (const z of [1300, 1400, 1500, 1600, 1700]) {
        const face = world.conn.projectPoint(3500, z, 1560);
        assert.ok(face.visible, `the east lintel at y ${z} is on screen`);
        const click = world.conn.resolveWater(face.x, face.y);
        const inside = 3500 - click.x;
        assert.ok(
          inside >= 0 && inside <= inset + 1,
          `the premise: the click at y ${z} hit the east wall, not x ${click.x.toFixed(1)}`
        );
        assert.equal(click.depthM, 1600, `a click on the east lintel ordered ${click.depthM} m`);
        assert.equal(
          Math.floor(click.x / CELL_M),
          13,
          `and the point at y ${z} lies in the roof's own column, not x ${click.x}`
        );
      }
    } finally {
      world.teardown();
    }
  });

  it('lets the focus leave the seabed, and keeps it in water', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      world.conn.focusWorld(2000, 2000);
      const seabed = world.conn.seabedDepthAt(2000, 2000);

      world.conn.raiseFocusBy(FOCUS_STEP_M * 4);
      assert.ok(
        Math.abs((rig().focus.depthM ?? 0) - (seabed - FOCUS_STEP_M * 4)) <= 1,
        'four notches up is four notches off the seabed'
      );

      // The column has two ends and the focus honours both. Nothing here is a
      // cost — the Lid and the crush depth are a hull's problem, never the
      // camera's (docs/free-camera.md §4) — it is only that water is where
      // looking makes sense.
      world.conn.raiseFocusBy(10_000);
      assert.equal(rig().focus.depthM, 0, 'the focus stops at the surface');
      // Sunk to the seabed it lands there, back to following the ground the
      // way it does from Home (#1132) — `null`, not a number that happens to
      // equal the seabed here and stops equalling it the moment the camera pans.
      world.conn.raiseFocusBy(-20_000);
      assert.equal(rig().focus.depthM, null, 'and lands on the seabed');
    } finally {
      world.teardown();
    }
  });

  /**
   * A raised focus a pan has pushed onto shallower ground stays raised at that
   * depth and keeps its plane (docs/ui-ux.md §9). The pan leaves it exactly on
   * the seabed there. The left + right drag used to send a step of nothing on
   * every sideways move; it now moves the focus only when the pointer moved
   * up or down, and a zero step reading as no landing is the backstop behind
   * that check.
   */
  it('keeps a raised focus that a pan pushed onto shallower ground', async () => {
    const world = await boot();
    try {
      world.frame(3);
      world.conn.home();
      world.conn.focusWorld(3500, 3500);
      world.conn.raiseFocusBy(400);
      const raised = rig().focus.depthM;
      assert.ok(raised !== null && raised > 2500, `the premise: a focus raised to ${raised} m`);

      // North-west onto the shelf, whose ground stands above that depth. The
      // probe rounds the focus to the metre, so it is held to the metre, as
      // the test above holds its notches.
      world.conn.focusWorld(500, 500);
      const shelf = world.conn.seabedDepthAt(500, 500);
      assert.ok(shelf < raised, `the premise: the shelf's ${shelf} m is above the focus`);
      const pushed = rig().focus.depthM;
      assert.ok(
        pushed !== null && Math.abs(pushed - shelf) <= 1,
        `the ground raises the focus to its own depth, not ${pushed}`
      );

      world.conn.raiseFocusBy(0);
      const after = rig().focus.depthM;
      assert.ok(
        after !== null && Math.abs(after - shelf) <= 1,
        `a step of nothing leaves it there, not ${after}`
      );
    } finally {
      world.teardown();
    }
  });

  it('sways by translation alone, and holds still under reduced motion (#1003)', async () => {
    const world = await boot();
    // The frame reads the clock once and applies the camera at it, so a held
    // clock makes the sway's phase the test's to name.
    let nowMs = 0;
    const clock = mock.method(performance, 'now', () => nowMs);
    try {
      world.conn.home();
      world.conn.focusWorld(2000, 2000, 3000);
      // Home glides the focus down to the ground there: at rest before the sway
      // is read, since a glide moves the picture too.
      for (nowMs = 16; nowMs < 1_600; nowMs += 16) world.frame(1);
      const camera = world.gl.lastCamera;
      assert.ok(camera !== null, 'the frame was drawn through a camera');
      const aim = camera.quaternion.clone();
      const sway = { right: 0, up: 0 };
      let furthest = 0;
      for (const at of [2_000, 6_500, 13_250]) {
        nowMs = at;
        world.frame(1);
        // Gate 8: an effect may not turn the camera. The aim is the player's.
        assert.deepEqual(
          camera.quaternion.toArray(),
          aim.toArray(),
          `the sway turned the camera at ${at} ms`
        );
        // A translation in the camera's own plane carries the focus off the
        // centre of the 1280x720 frame by exactly the sway, in shares of the
        // frame's height: the overlay projects through this camera, so a ring
        // drawn there moves with the water rather than over it.
        swayAt(at, sway);
        const focus = world.conn.projectPoint(2000, 2000, null);
        assert.ok(Math.abs(focus.x - (640 - sway.right * 720)) < 1e-4, `across at ${at} ms`);
        assert.ok(Math.abs(focus.y - (360 + sway.up * 720)) < 1e-4, `up and down at ${at} ms`);
        furthest = Math.max(furthest, Math.hypot(focus.x - 640, focus.y - 360));
      }
      assert.ok(furthest > 1, `the camera does sway: ${furthest.toFixed(2)} px at most`);
      assert.ok(furthest < 4, `and only slightly: ${furthest.toFixed(2)} px at most`);

      // Reduced motion holds it at rest at once, not on the next frame, and
      // keeps it there however long the clock runs.
      world.conn.setReducedMotion(true);
      const settled = world.conn.projectPoint(2000, 2000, null);
      assert.ok(Math.hypot(settled.x - 640, settled.y - 360) < 1e-4, 'held before any frame');
      for (const at of [13_250, 21_000]) {
        nowMs = at;
        world.frame(1);
        const focus = world.conn.projectPoint(2000, 2000, null);
        assert.ok(Math.hypot(focus.x - 640, focus.y - 360) < 1e-4, `held at ${at} ms`);
        assert.deepEqual(camera.quaternion.toArray(), aim.toArray(), 'and aimed where it was');
      }
      assert.equal(rig().sway, 'held', 'and the probe says so');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });

  it('leaves the chart’s ground and nodes alone while the camera holds still (#1032)', async () => {
    const world = await boot();
    // The sway reads the frame's clock, so a held clock names its phase.
    let nowMs = 1_000;
    const clock = mock.method(performance, 'now', () => nowMs);
    // Two of the three layers keyed on the view revision, counted where they
    // repaint. The third, the force layer, also keys on ordnance in the water,
    // which this snapshot has, so it stays on the frame cadence regardless.
    const chart = world.chart as unknown as { drawBlockedGround(): void; drawNodes(): void };
    const ground = mock.method(chart, 'drawBlockedGround');
    const nodes = mock.method(chart, 'drawNodes');
    const repaints = (): { ground: number; nodes: number } => ({
      ground: ground.mock.callCount(),
      nodes: nodes.mock.callCount(),
    });
    const settle = (): void => {
      ground.mock.resetCalls();
      nodes.mock.resetCalls();
    };
    const frames = (times: readonly number[]): void => {
      for (const at of times) {
        nowMs = at;
        world.frame(1);
      }
    };
    try {
      world.frame(2);

      // The control: a swaying camera moves every frame, and the layers that
      // are projected through it move with it.
      settle();
      frames([2_000, 6_500, 13_250]);
      assert.deepEqual(repaints(), { ground: 3, nodes: 3 }, 'the sway repaints every frame');

      // Reduced motion holds the sway (docs/ui-ux.md §11), and GameCanvas
      // tells both painters. The eye comes to rest once, and then holds.
      world.chart.setReducedMotion(true);
      world.conn.setReducedMotion(true);
      world.frame(1);
      const revision = world.conn.viewRevision;
      settle();
      frames([13_250, 21_000, 34_500, 34_500]);
      assert.equal(world.conn.viewRevision, revision, 'a still camera keeps its revision');
      assert.deepEqual(repaints(), { ground: 0, nodes: 0 }, 'and the chart keeps both layers');

      // A skip, not a freeze: one pan is one revision and one repaint.
      world.conn.panBy(40, 0);
      frames([40_000]);
      assert.equal(world.conn.viewRevision, revision + 1, 'a pan is a change');
      assert.deepEqual(repaints(), { ground: 1, nodes: 1 }, 'and repaints both once');
      frames([41_000, 52_000]);
      assert.deepEqual(repaints(), { ground: 1, nodes: 1 }, 'and only once');

      // The viewport is a change too, even at the same aspect: the projection
      // matrix holds, and only the CSS size `projectPoint` scales by moves.
      for (const host of [world.connHost, world.chartHost]) {
        host.clientWidth = 640;
        host.clientHeight = 360;
      }
      world.app.resize(640, 360);
      fireResizeObservers();
      frames([60_000, 61_000, 72_000]);
      assert.equal(world.conn.viewRevision, revision + 2, 'a resize is a change');
      assert.deepEqual(repaints(), { ground: 2, nodes: 2 }, 'and repaints both once');
    } finally {
      clock.mock.restore();
      world.teardown();
    }
  });
});

describe('the wheel reads the axis it turned on (#1338)', () => {
  it('moves the focus with Shift + wheel sent sideways, and zooms on no sideways scroll', async () => {
    // docs/ui-ux.md §9: Shift + wheel raises and sinks the focus, the wheel
    // zooms. macOS sends Shift + wheel on `deltaX` with `deltaY` at 0, which
    // read as down whichever way the wheel turned; a sideways swipe zoomed out.
    const world = await boot();
    try {
      world.frame(2);
      const canvas = world.app.canvas;
      const conn = world.conn as unknown as { distance: number };
      const wheel = (init: Record<string, unknown>) =>
        canvas.dispatch('wheel', { clientX: 640, clientY: 360, deltaX: 0, deltaY: 0, ...init });
      const seabed = world.conn.focusDepth();

      wheel({ shiftKey: true, deltaX: -100 });
      assert.equal(world.conn.focusDepth(), seabed - FOCUS_STEP_M, 'a notch up raises the focus');
      wheel({ shiftKey: true, deltaX: 100 });
      assert.equal(world.conn.focusDepth(), seabed, 'and a notch down sinks it back');
      // And the same gesture sent on its own axis, as everywhere but macOS.
      wheel({ shiftKey: true, deltaY: -100 });
      assert.equal(world.conn.focusDepth(), seabed - FOCUS_STEP_M, 'a vertical notch up raises it');
      wheel({ shiftKey: true, deltaY: 100 });
      assert.equal(world.conn.focusDepth(), seabed, 'and a vertical notch down sinks it back');

      const distance = conn.distance;
      wheel({ deltaX: 100 });
      settle(world);
      assert.equal(conn.distance, distance, 'a sideways scroll zoomed');
      wheel({ deltaY: -100 });
      settle(world);
      assert.ok(conn.distance < distance, 'the premise: the wheel itself still zooms');
    } finally {
      world.teardown();
    }
  });
});
