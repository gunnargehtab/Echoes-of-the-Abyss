/**
 * Getting the device open — docs/audio-direction.md §12, and
 * packages/frontend/src/audio/unlock.ts for why it takes more than one press.
 *
 * Which event a browser accepts is the browser's, so what is held here is the
 * half that is ours: every gesture is offered, none of them is the last, and a
 * page that has been touched is not asked to be touched again.
 */
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { act, create } from 'react-test-renderer';
import { createElement } from 'react';
import { installHeadlessAudio, uninstallHeadlessAudio } from './support/headlessAudio.ts';
import {
  clearStorage,
  dispatchWindow,
  installHeadlessDom,
  installStorage,
} from './support/headless.ts';
import { keepUnlocked } from '../src/audio/unlock.ts';
import { useMenuAudio } from '../src/audio/useMenuAudio.ts';

/** A device that opens when `ready`, and counts how often it was asked. */
class Device {
  state = 'idle';
  asked = 0;
  ready = true;
  async unlock(): Promise<void> {
    this.asked++;
    if (this.ready) this.state = 'running';
  }
}

/** Put the page in a state of having been touched, or not; null is a browser that cannot say. */
function touched(hasBeenActive: boolean | null): void {
  Object.defineProperty(globalThis.navigator, 'userActivation', {
    configurable: true,
    value: hasBeenActive === null ? undefined : { hasBeenActive, isActive: hasBeenActive },
  });
}

describe('keeping the device open', () => {
  beforeEach(() => installHeadlessDom());
  afterEach(() => touched(null));

  it('waits to be touched, and takes the first gesture that works', () => {
    touched(null);
    const device = new Device();
    device.ready = false;
    const undo = keepUnlocked(device);
    assert.equal(device.asked, 0, 'asked for a device nobody had touched the page for');
    // A finger going down is not yet a tap. It is refused, and that is not the end.
    dispatchWindow('pointerdown', {});
    assert.equal(device.state, 'idle');
    device.ready = true;
    dispatchWindow('pointerup', {});
    assert.equal(device.state, 'running', 'the press was the only thing listened for');
    undo();
  });

  it('does not ask on a press the browser says has not counted', () => {
    touched(false);
    const device = new Device();
    const undo = keepUnlocked(device);
    dispatchWindow('pointerdown', {});
    assert.equal(device.asked, 0, 'a refusal, and a warning in the console');
    touched(true);
    undo();
  });

  it('opens at once on a page already touched', () => {
    // The click that opened a match is over before the match is on screen.
    touched(true);
    const device = new Device();
    keepUnlocked(device)();
    assert.equal(device.state, 'running', 'a player who sat and listened heard nothing');
  });

  it('asks again when the device is taken away, and leaves a running one alone', () => {
    touched(null);
    const device = new Device();
    const undo = keepUnlocked(device);
    dispatchWindow('click', {});
    assert.equal(device.asked, 1);
    dispatchWindow('click', {});
    assert.equal(device.asked, 1, 'a running device was asked to run');
    // A call, another app, a headset pulled out.
    device.state = 'suspended';
    dispatchWindow('touchend', {});
    assert.equal(device.state, 'running', 'nothing the player did brought the sound back');
    undo();
    device.state = 'suspended';
    dispatchWindow('click', {});
    assert.equal(device.asked, 2, 'still listening after the screen that asked has gone');
  });
});

describe('the port, on a phone', () => {
  it('starts on the release of the first tap (#2229)', async () => {
    const context = installHeadlessAudio();
    // Chrome's way of refusing: the promise is simply never settled.
    context.state = 'suspended';
    context.locked = true;
    installStorage();
    touched(null);
    type Probe = { __menuAudioProbe: () => { state: string; playing: boolean } };
    const probe = () => (window as unknown as Probe).__menuAudioProbe();
    function Port(): null {
      useMenuAudio(true);
      return null;
    }
    let tree: ReturnType<typeof create> | null = null;
    try {
      act(() => {
        tree = create(createElement(Port));
      });
      dispatchWindow('pointerdown', {});
      await new Promise((resolve) => setTimeout(resolve, 0));
      assert.equal(probe().playing, false, 'the premise: the press was refused');
      context.locked = false;
      dispatchWindow('pointerup', {});
      await new Promise((resolve) => setTimeout(resolve, 0));
      assert.equal(probe().state, 'running');
      assert.equal(probe().playing, true, 'the title screen is silent for the whole first visit');
    } finally {
      act(() => {
        tree?.unmount();
      });
      touched(null);
      clearStorage();
      uninstallHeadlessAudio();
    }
  });
});
