/**
 * The settings store (#186).
 *
 * Everything here defends one promise: storage can be absent, hostile or
 * stale, and the shell still boots with usable settings. The store's error
 * handling is not a nicety — a player whose localStorage holds last year's
 * JSON must get defaults, not a blank screen.
 */
import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LAMP_HALOS_DEFAULT } from '../src/game/lampHalo.ts';
import {
  conflictsIn,
  DEFAULT_BINDINGS,
  ONE_HANDED_BINDINGS,
  resolveBindings,
  type Bindings,
} from '../src/input/bindings.ts';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  subscribeSettings,
  UI_SCALE_MAX,
  UI_SCALE_MIN,
} from '../src/settings/store.ts';

/** A minimal in-memory localStorage, installed per test. */
function installStorage(): Map<string, string> {
  const backing = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => void backing.set(key, value),
    removeItem: (key: string) => void backing.delete(key),
  };
  return backing;
}

describe('the settings store', () => {
  let backing: Map<string, string>;

  beforeEach(() => {
    backing = installStorage();
  });

  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it('loads defaults from empty storage, and with no storage at all', () => {
    assert.deepEqual(loadSettings(), DEFAULT_SETTINGS);
    delete (globalThis as { localStorage?: unknown }).localStorage;
    assert.deepEqual(loadSettings(), DEFAULT_SETTINGS);
  });

  it('round-trips a save', () => {
    saveSettings({ profileName: 'Ahab', masterVolume: 0.7, mono: true });
    const loaded = loadSettings();
    assert.equal(loaded.profileName, 'Ahab');
    assert.equal(loaded.masterVolume, 0.7);
    assert.equal(loaded.mono, true);
    // Untouched fields keep their defaults.
    assert.equal(loaded.visualFirst, false);
    assert.deepEqual(loaded.busVolumes, DEFAULT_SETTINGS.busVolumes);
  });

  it('treats corrupt JSON as defaults, not as an error', () => {
    backing.set('echoes.settings', '{not json');
    assert.deepEqual(loadSettings(), DEFAULT_SETTINGS);
    backing.set('echoes.settings', '"a string"');
    assert.deepEqual(loadSettings(), DEFAULT_SETTINGS);
  });

  it('refuses a foreign version whole, but tolerates unknown extra fields', () => {
    // A version bump means field meanings may have changed — defaults.
    backing.set('echoes.settings', JSON.stringify({ version: 2, masterVolume: 0.1 }));
    assert.equal(loadSettings().masterVolume, 1);
    // Same version with a field from a newer build: keep what we understand.
    backing.set(
      'echoes.settings',
      JSON.stringify({ version: 1, masterVolume: 0.4, futureField: 'x' })
    );
    const loaded = loadSettings();
    assert.equal(loaded.masterVolume, 0.4);
    assert.ok(!('futureField' in loaded));
  });

  it('clamps hostile numbers into range', () => {
    backing.set(
      'echoes.settings',
      JSON.stringify({
        version: 1,
        masterVolume: 4,
        contactBoostDb: 900,
        busVolumes: { music: -2, contact: Number.NaN },
      })
    );
    const loaded = loadSettings();
    assert.equal(loaded.masterVolume, 1);
    assert.equal(loaded.contactBoostDb, 12);
    assert.equal(loaded.busVolumes.music, 0);
    assert.equal(loaded.busVolumes.contact, 1);
  });

  it('loads a record written before the speech bus with speech at unity', () => {
    // The trim exists so the channel can be turned down with nothing lost —
    // the log is the caption (docs/audio-direction.md §13). A record that
    // predates it must not load the bus muted: a player who never had the
    // slider never turned it down.
    backing.set(
      'echoes.settings',
      JSON.stringify({
        version: 1,
        busVolumes: { music: 0.5, world: 1, contact: 1, self: 1, ui: 1 },
      })
    );
    const loaded = loadSettings();
    assert.equal(loaded.busVolumes.speech, 1);
    assert.equal(loaded.busVolumes.music, 0.5);
    assert.equal(DEFAULT_SETTINGS.busVolumes.speech, 1);

    saveSettings({ busVolumes: { ...loaded.busVolumes, speech: 0 } });
    assert.equal(loadSettings().busVolumes.speech, 0, 'and it can be taken to zero');
    backing.set('echoes.settings', JSON.stringify({ version: 1, busVolumes: { speech: 7 } }));
    assert.equal(loadSettings().busVolumes.speech, 1, 'but never above unity');
  });

  it('loads the contact timbre off, from any record and from none', () => {
    // The one setting that defaults to off (#731), and the only one whose
    // default is an admission rather than a preference: §8's families are
    // built and do not yet sound like the materials §8 names. A record written
    // before the control existed loads it off, which is where a build that
    // never offered it left the player anyway.
    assert.equal(DEFAULT_SETTINGS.contactTimbre, false);
    assert.equal(loadSettings().contactTimbre, false);
    backing.set('echoes.settings', JSON.stringify({ version: 1, masterVolume: 0.5 }));
    assert.equal(loadSettings().contactTimbre, false);
    // Off is the default, never a floor: the point of the control is that the
    // redesign can be auditioned on the device that judges it.
    saveSettings({ contactTimbre: true });
    assert.equal(loadSettings().contactTimbre, true);
    // And a stored value that is not a boolean is off rather than truthy.
    backing.set('echoes.settings', JSON.stringify({ version: 1, contactTimbre: 'yes' }));
    assert.equal(loadSettings().contactTimbre, false);
  });

  it('loads the interface cues off, from any record and from none (#1600)', () => {
    // docs/audio-direction.md §12: off is the game §1 describes, where a sound
    // means something is in the water. A record older than the control loads
    // it off, and a choice of on is kept.
    assert.equal(DEFAULT_SETTINGS.interfaceCues, false);
    assert.equal(loadSettings().interfaceCues, false);
    backing.set('echoes.settings', JSON.stringify({ version: 1, masterVolume: 0.5 }));
    assert.equal(loadSettings().interfaceCues, false);
    saveSettings({ interfaceCues: true });
    assert.equal(loadSettings().interfaceCues, true);
    backing.set('echoes.settings', JSON.stringify({ version: 1, interfaceCues: 1 }));
    assert.equal(loadSettings().interfaceCues, false);
  });

  it('loads the lamp halos at the build default, and keeps an explicit choice', () => {
    // art-direction.md "Lamp halo — SPEC": the halo is on by default since the
    // owner approved its frames. The default is the build's, not a hard-coded
    // value, so a record whose player never chose follows the default when it
    // moves; a choice the player made is honoured either way.
    assert.equal(LAMP_HALOS_DEFAULT, true, 'on by default (SPEC)');
    assert.equal(DEFAULT_SETTINGS.lampHalos, LAMP_HALOS_DEFAULT);
    assert.equal(loadSettings().lampHalos, LAMP_HALOS_DEFAULT);
    backing.set('echoes.settings', JSON.stringify({ version: 1, masterVolume: 0.5 }));
    assert.equal(loadSettings().lampHalos, LAMP_HALOS_DEFAULT);
    // Saved while the default was off, by a player who changed another setting.
    backing.set(
      'echoes.settings',
      JSON.stringify({ version: 1, masterVolume: 0.5, lampHalos: !LAMP_HALOS_DEFAULT })
    );
    assert.equal(loadSettings().lampHalos, LAMP_HALOS_DEFAULT, 'an unchosen value follows');
    saveSettings({ masterVolume: 0.4 });
    assert.equal(loadSettings().lampHalos, LAMP_HALOS_DEFAULT, 'another save is no choice');
    saveSettings({ lampHalos: !LAMP_HALOS_DEFAULT });
    assert.equal(loadSettings().lampHalos, !LAMP_HALOS_DEFAULT);
    saveSettings({ masterVolume: 0.3 });
    assert.equal(loadSettings().lampHalos, !LAMP_HALOS_DEFAULT, 'a choice outlives other saves');
    // A stored value that is not a boolean is the default, never truthy.
    backing.set(
      'echoes.settings',
      JSON.stringify({ version: 1, lampHalos: 'yes', lampHalosChosen: true })
    );
    assert.equal(loadSettings().lampHalos, LAMP_HALOS_DEFAULT);
  });

  it('loads the Graphics quality at High unless the player chose, and keeps a choice', () => {
    // graphics-standards.md gate 6: "A player who never chose takes the
    // default. A Low stored before 21 December 2026 cannot be told from the old
    // default, so it turns to High; a High stored then, and a pick of either
    // made since, is kept."
    assert.equal(DEFAULT_SETTINGS.graphicsQuality, 'high');
    assert.equal(loadSettings().graphicsQuality, 'high');
    backing.set('echoes.settings', JSON.stringify({ version: 1, masterVolume: 0.5 }));
    assert.equal(loadSettings().graphicsQuality, 'high', 'a record older than the control');
    // Every save wrote the whole record, so a Low stored before the flag is
    // the old default, not a pick; a High stored then was always a pick.
    backing.set('echoes.settings', JSON.stringify({ version: 1, graphicsQuality: 'low' }));
    assert.equal(loadSettings().graphicsQuality, 'high', 'the old default follows the new one');
    backing.set('echoes.settings', JSON.stringify({ version: 1, graphicsQuality: 'high' }));
    assert.equal(loadSettings().graphicsQuality, 'high');
    assert.equal(loadSettings().graphicsQualityChosen, true, 'a pre-flag High was a pick');
    saveSettings({ graphicsQuality: 'low' });
    assert.equal(loadSettings().graphicsQuality, 'low');
    assert.equal(loadSettings().graphicsQualityChosen, true);
    saveSettings({ masterVolume: 0.3 });
    assert.equal(loadSettings().graphicsQuality, 'low', 'a choice of Low outlives other saves');
    // A stored value this build does not know is the default, never a third quality.
    backing.set(
      'echoes.settings',
      JSON.stringify({ version: 1, graphicsQuality: 'ultra', graphicsQualityChosen: true })
    );
    assert.equal(loadSettings().graphicsQuality, 'high');
  });

  it('fills an action a one-handed record never heard of from that layout (#1343)', () => {
    // A record from before Engine Off: the one-handed table whole, less that
    // action. Filled from the standard table, Engine Off took the `Q` this
    // layout gives the ping, and `Q` cut the drive while the ping had no key.
    const older: Partial<Bindings> = { ...ONE_HANDED_BINDINGS };
    delete older.engineOff;
    backing.set(
      'echoes.settings',
      JSON.stringify({ version: 1, bindingLayout: 'oneHanded', bindings: older })
    );
    const loaded = loadSettings();
    assert.equal(
      loaded.bindings.engineOff,
      ONE_HANDED_BINDINGS.engineOff,
      'Engine Off took the standard key'
    );
    assert.deepEqual(
      conflictsIn(resolveBindings(loaded.bindingLayout, loaded.bindings)),
      [],
      'two actions loaded on one key'
    );
  });

  it('fills a custom table that started one-handed off the keys it uses (#1352)', () => {
    // A one-handed player from before Engine Off who moved one key: `custom`,
    // the ping still on `Q`. Filled from the standard table, Engine Off took
    // `Q` too, and in a match the ping was lost.
    const older: Partial<Bindings> = { ...ONE_HANDED_BINDINGS, mine: 'KeyJ' };
    delete older.engineOff;
    assert.equal(older.ping, DEFAULT_BINDINGS.engineOff, 'the clash this guards needs Q');
    backing.set(
      'echoes.settings',
      JSON.stringify({ version: 1, bindingLayout: 'custom', bindings: older })
    );
    const loaded = loadSettings();
    assert.equal(loaded.bindings.ping, 'KeyQ', 'the ping kept its key');
    assert.equal(loaded.bindings.engineOff, ONE_HANDED_BINDINGS.engineOff);
    assert.deepEqual(conflictsIn(resolveBindings(loaded.bindingLayout, loaded.bindings)), []);
  });

  it('clamps the UI scale to the range §11 specifies', () => {
    for (const [stored, expected] of [
      [5, UI_SCALE_MAX],
      [0.1, UI_SCALE_MIN],
      [1.35, 1.35],
      [Number.NaN, 1],
      ['big', 1],
    ] as const) {
      backing.set('echoes.settings', JSON.stringify({ version: 1, uiScale: stored }));
      assert.equal(loadSettings().uiScale, expected, `uiScale ${String(stored)}`);
    }
  });

  it('falls back to the standard palette rather than to a name it cannot draw', () => {
    backing.set('echoes.settings', JSON.stringify({ version: 1, palette: 'tritanopia' }));
    assert.equal(loadSettings().palette, 'tritanopia');
    for (const junk of ['monochrome', '', 7, null]) {
      backing.set('echoes.settings', JSON.stringify({ version: 1, palette: junk }));
      assert.equal(loadSettings().palette, 'standard', `palette ${String(junk)}`);
    }
  });

  it('takes reduced motion from the OS until the player has answered for themselves', () => {
    const media = (matches: boolean) => {
      (globalThis as { matchMedia?: unknown }).matchMedia = (query: string) => ({
        matches: query.includes('reduce') && matches,
      });
    };
    try {
      // No record at all, and a record that predates the setting: the OS answers.
      media(true);
      assert.equal(loadSettings().reducedMotion, true);
      backing.set('echoes.settings', JSON.stringify({ version: 1, masterVolume: 0.5 }));
      assert.equal(loadSettings().reducedMotion, true);

      // An explicit answer outranks the OS in *both* directions — a player who
      // turned it off should not have it turned back on every reload.
      saveSettings({ reducedMotion: false });
      assert.equal(loadSettings().reducedMotion, false);

      media(false);
      backing.delete('echoes.settings');
      assert.equal(loadSettings().reducedMotion, false);
    } finally {
      delete (globalThis as { matchMedia?: unknown }).matchMedia;
    }
  });

  it('keeps following the OS after a save that names neither device default (#1344)', () => {
    // Every save writes the whole record, and a stored answer used to win: one
    // slider moved here pinned reduced motion and the speaker profile to
    // whatever the OS and the device said at that moment.
    let reduce = false;
    let phone = false;
    (globalThis as { matchMedia?: unknown }).matchMedia = (query: string) => ({
      matches: query.includes('reduce') ? reduce : query.includes('coarse') && phone,
    });
    try {
      saveSettings({ masterVolume: 0.5 });
      reduce = true;
      phone = true;
      const loaded = loadSettings();
      assert.equal(loaded.reducedMotion, true, 'a volume change pinned reduced motion off');
      assert.equal(loaded.speakerProfile, true, 'a volume change pinned the speaker profile off');

      // The player's own answer still outranks the OS, in either direction.
      saveSettings({ reducedMotion: false, speakerProfile: false });
      assert.equal(loadSettings().reducedMotion, false, 'the choice of reduced motion was lost');
      assert.equal(loadSettings().speakerProfile, false, 'the choice of profile was lost');
      reduce = false;
      phone = false;
      saveSettings({ reducedMotion: true, speakerProfile: true });
      assert.equal(loadSettings().reducedMotion, true, 'reduced motion chosen on was lost');
      assert.equal(loadSettings().speakerProfile, true, 'the profile chosen on was lost');

      // And the other way: a save made while the OS asks for reduced motion
      // writes it on, and that is not a choice either.
      backing.delete('echoes.settings');
      reduce = true;
      saveSettings({ masterVolume: 0.5 });
      reduce = false;
      assert.equal(loadSettings().reducedMotion, false, 'a volume change pinned reduced motion on');
    } finally {
      delete (globalThis as { matchMedia?: unknown }).matchMedia;
    }
  });

  it('keeps a pre-flag reduced motion on, and lets a pre-flag off follow (#1344)', () => {
    // docs/ui-ux.md §11: reduced motion keeps every fact on screen, so a stored
    // `true` from before the flag is kept as the player's; a stored `false`,
    // which any save wrote unasked, follows the OS.
    let reduce = false;
    (globalThis as { matchMedia?: unknown }).matchMedia = (query: string) => ({
      matches: query.includes('reduce') && reduce,
    });
    try {
      backing.set('echoes.settings', JSON.stringify({ version: 1, reducedMotion: true }));
      assert.equal(loadSettings().reducedMotion, true, 'an old record lost its reduced motion');
      reduce = true;
      backing.set('echoes.settings', JSON.stringify({ version: 1, reducedMotion: false }));
      assert.equal(loadSettings().reducedMotion, true, 'an old off pinned the OS out');
    } finally {
      delete (globalThis as { matchMedia?: unknown }).matchMedia;
    }
  });

  it('survives a browser that throws on matchMedia instead of answering', () => {
    (globalThis as { matchMedia?: unknown }).matchMedia = () => {
      throw new Error('blocked');
    };
    try {
      assert.equal(loadSettings().reducedMotion, false);
    } finally {
      delete (globalThis as { matchMedia?: unknown }).matchMedia;
    }
  });

  it('notifies subscribers on save, and unsubscribe stops it', () => {
    let seen = 0;
    const unsubscribe = subscribeSettings(() => seen++);
    saveSettings({ mono: true });
    assert.equal(seen, 1);
    unsubscribe();
    saveSettings({ mono: false });
    assert.equal(seen, 1);
  });
});
