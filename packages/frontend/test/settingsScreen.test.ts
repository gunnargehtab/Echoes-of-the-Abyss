/**
 * The settings screen (#494).
 *
 * docs/ui-ux.md §11 opens by saying accessibility here is "a correctness
 * requirement, not a feature tier", and this screen is where four of its
 * commitments are actually implemented: UI scale 75–200%, three colour-vision
 * palettes beyond the standard one, the visual-first preset, and reduced
 * motion. A commitment with nothing holding it is a promise, so what this file
 * checks is that each control exists, spans the range §11 states, and reaches
 * the store — not what any of them looks like.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { createElement } from 'react';
import { clearStorage, installStorage } from './support/headless.ts';
import { render, type Rendered } from './support/screen.ts';
import { SettingsScreen } from '../src/menu/SettingsScreen.tsx';
import { loadSettings, UI_SCALE_MAX, UI_SCALE_MIN } from '../src/settings/store.ts';
import { LAMP_HALOS_DEFAULT } from '../src/game/lampHalo.ts';
import { publishLampHaloStatus } from '../src/game/lampHaloStatus.ts';
import { publishGraphicsQualityStatus } from '../src/game/graphicsQuality.ts';
import { PALETTE_LABEL, PALETTE_NAMES } from '../src/game/palette.ts';
import { CONTACT_BOOST_MAX_DB } from '../src/audio/engine.ts';

async function settings(): Promise<Rendered> {
  return render(createElement(SettingsScreen, { onBack: () => {}, onControls: () => {} }));
}

/** Drive a range input the way a slider drag does. */
async function slide(view: Rendered, node: { props: Record<string, unknown> }, value: number) {
  await view.act(() => {
    (node.props.onChange as (e: unknown) => void)({ target: { value: String(value) } });
  });
}

/**
 * The one range input inside the `<label>` carrying this text. Named rather
 * than picked out by its bounds, because two sliders can honestly share a
 * range and only the label says which control a §-number is owed.
 */
function sliderLabelled(view: Rendered, label: string) {
  const rows = view.root.findAll(
    (node) =>
      node.type === 'label' &&
      node.findAll((child) => child.type === 'span' && child.props.children === label).length === 1
  );
  assert.equal(rows.length, 1, `expected exactly one control labelled "${label}"`);
  return rows[0]!.findAll((node) => node.type === 'input' && node.props.type === 'range')[0]!;
}

/** Every `<input type="range">` on the screen, with its label. */
function sliders(view: Rendered) {
  return view.root
    .findAll((node) => node.type === 'input' && node.props.type === 'range')
    .map((node) => ({ node, min: Number(node.props.min), max: Number(node.props.max) }));
}

beforeEach(() => {
  installStorage();
});

afterEach(() => {
  clearStorage();
});

describe('the settings screen: §11 commitments', () => {
  it('offers UI scale across exactly the range §11 states', async () => {
    const view = await settings();
    try {
      const scale = sliders(view).find(
        (s) => s.min === UI_SCALE_MIN * 100 && s.max === UI_SCALE_MAX * 100
      );
      assert.ok(scale !== undefined, '§11: "UI scale 75%–200%"');

      await slide(view, scale.node, 200);
      assert.equal(loadSettings().uiScale, UI_SCALE_MAX, 'the top of the range reaches the store');
      await slide(view, scale.node, 75);
      assert.equal(loadSettings().uiScale, UI_SCALE_MIN, 'and the bottom');
    } finally {
      await view.unmount();
    }
  });

  it('says when the window draws less of the scale than was asked for (#1634)', async () => {
    // §11 holds the scale so the chrome takes at most half the window, and the
    // stub window is 720 px tall: 200% is drawn at 107% there. The setting is
    // kept, and the screen says both rather than the one the HUD is not using.
    const view = await settings();
    try {
      const scale = sliders(view).find((s) => s.max === UI_SCALE_MAX * 100)!;
      await slide(view, scale.node, 200);
      assert.ok(view.shows('200% → 107%'), view.text().join(' | '));
      assert.equal(loadSettings().uiScale, 2, 'the setting is kept');
      await slide(view, scale.node, 100);
      assert.ok(
        view.shows('100%') && !view.shows('→'),
        'and a scale the window carries reads alone'
      );
    } finally {
      await view.unmount();
    }
  });

  it('lets the acoustic veil all the way down, because down costs nothing', async () => {
    // §11 owes a control to any contrast-reduced overlay, and §4.5 is one.
    // The range has to reach 0: the veil hides no information — every
    // contact the player earned draws through it at full strength — so a
    // player who cannot read a drained chart is entitled to switch it off
    // without giving anything up for it.
    const view = await settings();
    try {
      const veil = sliderLabelled(view, 'Acoustic veil');
      assert.equal(Number(veil.props.min), 0, '§4.5: the veil reaches off');
      assert.equal(Number(veil.props.max), 100);

      await slide(view, veil, 0);
      assert.equal(loadSettings().acousticVeil, 0, 'off is reachable');
      await slide(view, veil, 100);
      assert.equal(loadSettings().acousticVeil, 1, 'and so is the full wash');
    } finally {
      await view.unmount();
    }
  });

  it('ships every colour-vision palette, not just the standard one', async () => {
    // §11: "Three additional palettes ship regardless: deuteranopia,
    // protanopia, tritanopia." Four in total with the art direction's own.
    const view = await settings();
    try {
      assert.ok(PALETTE_NAMES.length >= 4, 'the standard palette and the three §11 requires');

      // Found by the label a player reads, not by a class name: the promise is
      // that each palette is offered *by name*, and that is the thing to hold.
      for (const name of PALETTE_NAMES) {
        const option = view.button(PALETTE_LABEL[name]);
        await view.act(() => {
          (option.props as { onClick?: () => void }).onClick?.();
        });
        assert.equal(loadSettings().palette, name, `${PALETTE_LABEL[name]} reaches the store`);
      }
    } finally {
      await view.unmount();
    }
  });

  it('carries the two presets §11 names, and they persist', async () => {
    const view = await settings();
    try {
      const toggles = view.root.findAll(
        (node) => node.type === 'input' && node.props.type === 'checkbox'
      );
      assert.ok(toggles.length >= 3, 'reduced motion, visual-first and mono are all toggles');

      for (const toggle of toggles) {
        await view.act(() => {
          (toggle.props.onChange as (e: unknown) => void)({ target: { checked: true } });
        });
      }
      const saved = loadSettings();
      assert.equal(saved.reducedMotion, true, '§11: a reduced-motion mode');
      assert.equal(saved.visualFirst, true, '§11: the visual-first preset');
      assert.equal(
        saved.mono,
        true,
        '§11: spatialisation is a rendering choice, never information'
      );
    } finally {
      await view.unmount();
    }
  });

  it('offers High graphics, on by default, and says when the view draws Low', async () => {
    // graphics-standards.md gate 6: "A Graphics quality control joins
    // ui-ux.md's Settings with High's first increment", and since the slice
    // was accepted whole "the control no longer names it as in development".
    // A view High does not reach, or a display that fails its check, keeps
    // the choice and draws Low; the view publishes which (graphicsQuality.ts),
    // driven by hand here as the lamp halo's is below.
    publishGraphicsQualityStatus('low');
    const view = await settings();
    try {
      const row = view.root.findAll(
        (node) =>
          node.type === 'label' &&
          node.findAll((n) => n.type === 'span' && n.children.join('').startsWith('High graphics'))
            .length > 0
      )[0];
      assert.ok(row, '§14: a Graphics quality row');
      const text = () => row.findAll((n) => n.type === 'span').map((n) => n.children.join(''));
      assert.ok(
        !text().some((line) => line.includes('in development')),
        'no longer named as in development'
      );
      const toggle = () =>
        row.findAll((n) => n.type === 'input' && n.props.type === 'checkbox')[0]!;
      assert.equal(toggle().props.checked, true, 'High by default');
      await view.act(() => {
        (toggle().props.onChange as (e: unknown) => void)({ target: { checked: false } });
      });
      assert.equal(loadSettings().graphicsQuality, 'low', 'the toggle reaches the store');
      await view.act(() => {
        (toggle().props.onChange as (e: unknown) => void)({ target: { checked: true } });
      });
      assert.equal(loadSettings().graphicsQuality, 'high');
      assert.ok(!text().some((line) => line.includes('Not drawn here')), 'nothing refused yet');
      await view.act(() => {
        publishGraphicsQualityStatus('unavailable: no EXT_color_buffer_float');
      });
      assert.ok(
        text().some(
          (line) => line.includes('Not drawn here') && line.includes('no EXT_color_buffer_float')
        ),
        'a refusal is named, with its reason'
      );
      assert.equal(loadSettings().graphicsQuality, 'high', 'and the choice is kept');
      await view.act(() => {
        (toggle().props.onChange as (e: unknown) => void)({ target: { checked: false } });
      });
      assert.equal(loadSettings().graphicsQuality, 'low');
    } finally {
      await view.unmount();
      publishGraphicsQualityStatus('low');
    }
  });

  it('offers the lamp halos as a toggle, and says when the display refused them', async () => {
    // art-direction.md "Lamp halo — SPEC", "Off, and when it is unavailable":
    // a toggle in Settings; a view that fails its capability check keeps the
    // choice and Settings says "Not available on this display". The screen
    // learns the outcome through lampHaloStatus, which the view publishes.
    // The status is driven by hand here, since this is the screen's test;
    // that a refusal in the view reaches the module, and is asked again only
    // on a context restore, is rendererConnView.test.ts, "turns the lamp halo on
    // and off, says why when the view cannot draw it, and checks again after
    // a context restore".
    publishLampHaloStatus('off');
    const view = await settings();
    try {
      const row = view.root.findAll(
        (node) =>
          node.type === 'label' &&
          node.findAll((n) => n.type === 'span' && n.children.join('') === 'Lamp halos').length > 0
      )[0];
      assert.ok(row, '§14: a Lamp halos row');
      const toggle = row.findAll((n) => n.type === 'input' && n.props.type === 'checkbox')[0];
      assert.equal(toggle.props.checked, LAMP_HALOS_DEFAULT, 'the toggle shows the build default');
      // Away from the default and back, so each flip is a change the store saw.
      for (const checked of [!LAMP_HALOS_DEFAULT, true]) {
        await view.act(() => {
          (toggle.props.onChange as (e: unknown) => void)({ target: { checked } });
        });
        assert.equal(loadSettings().lampHalos, checked, 'the toggle reaches the store');
      }
      const note = () => row.findAll((n) => n.type === 'span').map((n) => n.children.join(''));
      assert.ok(
        !note().some((text) => text.includes('Not available')),
        'nothing refused yet, so no refusal is shown'
      );
      await view.act(() => {
        publishLampHaloStatus('unavailable: no half-float colour target');
      });
      assert.ok(
        note().some(
          (text) =>
            text.includes('Not available on this display') &&
            text.includes('no half-float colour target')
        ),
        'a refused display is named, with its reason'
      );
      assert.equal(loadSettings().lampHalos, true, 'and the choice is kept');
    } finally {
      await view.unmount();
      publishLampHaloStatus('off');
    }
  });

  it('lets contacts be boosted and atmosphere only turned down', async () => {
    // audio-direction.md §11, enforced in the engine and offered here: the
    // contact bus is the one a user trim may take above unity.
    const view = await settings();
    try {
      const boost = sliders(view).find((s) => s.max === CONTACT_BOOST_MAX_DB);
      assert.ok(boost !== undefined, `a contact boost that reaches +${CONTACT_BOOST_MAX_DB} dB`);
      await slide(view, boost.node, CONTACT_BOOST_MAX_DB);
      assert.equal(loadSettings().contactBoostDb, CONTACT_BOOST_MAX_DB);

      const volumes = sliders(view).filter((s) => s.max === 100);
      assert.ok(volumes.length > 0, 'and the atmosphere buses stop at unity');
    } finally {
      await view.unmount();
    }
  });
});

describe('the settings screen: reading what is stored', () => {
  it('opens showing what was saved, not the defaults', async () => {
    const first = await settings();
    const scale = sliders(first).find((s) => s.max === UI_SCALE_MAX * 100)!;
    await slide(first, scale.node, 150);
    await first.unmount();

    const second = await settings();
    try {
      const reopened = sliders(second).find((s) => s.max === UI_SCALE_MAX * 100)!;
      assert.equal(
        Number(reopened.node.props.value),
        150,
        'the slider came back where it was left'
      );
    } finally {
      await second.unmount();
    }
  });
});
