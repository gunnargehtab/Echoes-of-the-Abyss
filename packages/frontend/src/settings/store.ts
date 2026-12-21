/**
 * Player settings — the shell's persistence layer (docs/ui-ux.md §14).
 *
 * `localStorage`, because these are *device preferences*: which volumes suit
 * these speakers, whether this player needs marks before sound. The
 * reconnection token stays in `sessionStorage` over in GameClient and is not
 * a setting — a held seat is per-tab state, not a preference.
 *
 * Storage throws in some privacy modes and lies in others, so every touch of
 * it is defensive: a missing, corrupt or foreign-versioned record loads as
 * the defaults, never as an error. Losing settings is a shrug; a shell that
 * cannot boot because JSON.parse threw is a bug.
 */

import {
  DEFAULT_BINDINGS,
  resolveBindings,
  type Bindings,
  type LayoutName,
} from '../input/bindings.ts';
import { PALETTES, type PaletteName } from '../game/palette.ts';
import { LAMP_HALOS_DEFAULT } from '../game/lampHalo.ts';
import {
  GRAPHICS_QUALITY_DEFAULT,
  graphicsQualityOf,
  type GraphicsQuality,
} from '../game/graphicsQuality.ts';
import type { TrimBus } from '../audio/engine.ts';
import { FLIGHT_CAMERA } from '@echoes/shared';
import { prefersSpeakerProfile } from '../audio/speakerProfile.ts';

/** docs/ui-ux.md §11: "UI scale 75%-200%". */
export const UI_SCALE_MIN = 0.75;
export const UI_SCALE_MAX = 2;

export interface Settings {
  version: 1;
  /** Sent to the server on join; it truncates and defaults, we just remember. */
  profileName: string;
  /** User master volume, 0–1, composed under the engine's fixed headroom. */
  masterVolume: number;
  /** Per-bus user volume, linear 0–1 (docs/audio-direction.md §11). */
  busVolumes: Record<TrimBus, number>;
  /** Contact boost in dB, 0–12 — §11's one above-reference allowance. */
  contactBoostDb: number;
  /** Mono spatialisation — a rendering choice, never a loss (ui-ux.md §11). */
  mono: boolean;
  /** Visual-first preset — marks arrive at ≤ 30 ms, audio follows (§11). */
  visualFirst: boolean;
  /**
   * Which of §11's layouts the player started from, or `custom` once they
   * have moved something. It names the table rather than holding it, but every
   * save — of any setting — writes the whole table to `bindings`, so a build
   * that retunes a layout reaches nobody whose settings were ever saved. Only
   * an action the stored table lacks takes its layout's key, or for `custom`
   * the fill `resolveBindings` describes.
   */
  bindingLayout: LayoutName;
  /**
   * Every action's binding: a save writes the whole table. An action a stored
   * record lacks is filled on load from `bindingLayout`'s table; for `custom`,
   * from whichever of the standard and one-handed keys the table leaves free
   * (`resolveBindings`, #1343, #1352).
   */
  bindings: Bindings;
  /** Colour-vision palette (ui-ux.md §11, tables in style-neon-noir.md). */
  palette: PaletteName;
  /** HUD magnification, 0.75-2. Never touches the world camera. */
  uiScale: number;
  /**
   * Reduced motion (§11) — static equivalents for the sweep, the exposure
   * flash and the crush badge.
   *
   * Defaults to the OS preference rather than to `false`: a player who has
   * already told their system they want less movement should not have to tell
   * this game too. The default only applies until they touch the control —
   * once written, an explicit `false` is honoured over the OS.
   */
  reducedMotion: boolean;
  /**
   * Whether the player set `reducedMotion` themselves, on `lampHalosChosen`'s
   * pattern. Every save writes the whole record, so a stored value alone could
   * not tell a choice from the OS's answer it was saved at, and any slider
   * moved here pinned the setting to it (#1344).
   */
  reducedMotionChosen: boolean;
  /**
   * The acoustic veil's strength in the conn view, 0-1 (docs/ui-ux.md §4.5
   * and §11).
   *
   * A contrast-reduced overlay, so §11 owes it a control. It is the one
   * accessibility setting here that cannot cost or gain a player anything,
   * because the veil is presentation only: it dims the ground and never a
   * mark, so a player at 0 sees exactly the same information as a player
   * at 1.
   */
  acousticVeil: number;
  /**
   * How much the water hides with distance, 0-1 (docs/ui-ux.md §11 and
   * docs/art-direction.md "Reading the Water").
   *
   * A control for the reason the veil above has one: distance fog is a
   * contrast reduction, and §11 makes that a setting. It costs nothing to
   * turn down for the same reason too — the water hides only *distance*, and
   * the only things distance hides are the player's own hulls and the ground
   * they stand on, both of which turning this down reveals more of. The depth
   * ramp does not move with it: water at 2,000 m is the same colour at every
   * setting, because "depth is luminance" is a reading rather than an effect.
   */
  waterDensity: number;
  /**
   * Screen-edge scrolling (§9): the camera pans while the pointer rests on
   * an edge of the water. On by default, as every RTS has it; a toggle
   * because a trackpad or a small window makes the edge a place the pointer
   * lands by accident.
   */
  edgeScroll: boolean;
  flightSpeed: number;
  /**
   * §11's speaker profile — the small-speaker mix (docs/audio-direction.md
   * §11, docs/audio-direction.md §12's scaffold status).
   *
   * Defaults to what the device already implies rather than to `false`, for
   * the reason `reducedMotion` defaults to the OS preference: a player on a
   * phone should not have to discover a setting before the game is bearable.
   * The default applies only until they touch the control — once written, an
   * explicit `false` is honoured over the device.
   */
  speakerProfile: boolean;
  /**
   * Whether the player set `speakerProfile` themselves, as `lampHalosChosen`,
   * migration included (#1344).
   */
  speakerProfileChosen: boolean;
  /**
   * Whether a classified contact is heard as *what it is* — §8's timbre
   * families (docs/audio-direction.md §8, docs/ui-ux.md §14, #731).
   *
   * The one setting here that defaults to **off**, and the only one whose
   * default is an admission rather than a preference: the families are built
   * and do not yet sound like the materials §8 names them from. It is a
   * setting rather than a build flag because §8's acceptance test is an ear on
   * a device, so the redesign has to be auditionable where it is judged.
   *
   * Off costs no information. The tier still sounds, pans and reports range;
   * the class is on the mark and in the contact log either way (§11).
   */
  contactTimbre: boolean;
  /**
   * Whether the interface taps when an order paints its marker, a structure
   * is placed or a press is refused (docs/audio-direction.md §12, docs/ui-ux.md
   * §14, #1600).
   *
   * Off by default, `contactTimbre`'s precedent: in this game a sound means
   * something is in the water, so a cue on every click is opt-in. Off costs
   * nothing — the marker, the placement ghost going and the hint bar say all three.
   */
  interfaceCues: boolean;
  /**
   * The lamp halo, the soft light a loud own lamp spreads into the water
   * (docs/art-direction.md "Lamp halo — SPEC", docs/ui-ux.md §14, #1001).
   *
   * A toggle rather than a quality slider because the SPEC gives it one
   * reading, loudness, and one cost, a few passes after the canvas; there
   * is no half of it to offer. Off withholds nothing: the lamp core and the
   * loudness collar carry every loudness fact without it. The default is
   * `LAMP_HALOS_DEFAULT`, on since the owner approved the halo's frames; the
   * view may still refuse it on a display that fails its capability check,
   * and then keeps this choice and says so in Settings.
   */
  lampHalos: boolean;
  /**
   * Whether the player set `lampHalos` themselves. Every save writes the whole
   * record, so a stored `lampHalos` alone cannot tell a choice from the
   * default it was saved at: without this, the default turning on would never
   * reach a player who had saved any other setting while it was off.
   */
  lampHalosChosen: boolean;
  /**
   * The Graphics quality (docs/graphics-standards.md gate 6, docs/ui-ux.md
   * §14, #1801): Low, the renderer on counted budgets, or High, the lit
   * world layer.
   *
   * The build's default unless the player chose, as `lampHalos` is: High
   * since the owner accepted the slice whole (#2175). The tactical layer is the
   * same at both, so neither costs a player any information; a display that
   * fails High's check keeps the choice and draws Low, and the row says so.
   */
  graphicsQuality: GraphicsQuality;
  /**
   * Whether the player set `graphicsQuality` themselves, on `lampHalosChosen`'s
   * pattern, so the default moving to High reaches a player whose record only
   * carries the Low it was saved at.
   */
  graphicsQualityChosen: boolean;
}

/**
 * The OS-level answer, when the record has not got one.
 *
 * Guarded twice over: `matchMedia` does not exist under the test runner, and
 * some privacy modes throw on it rather than answering.
 */
function prefersReducedMotion(): boolean {
  try {
    return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}

export const DEFAULT_SETTINGS: Settings = {
  version: 1,
  profileName: '',
  masterVolume: 1,
  busVolumes: { music: 1, world: 1, contact: 1, speech: 1, self: 1, ui: 1 },
  contactBoostDb: 0,
  mono: false,
  visualFirst: false,
  bindingLayout: 'default',
  bindings: { ...DEFAULT_BINDINGS },
  palette: 'standard',
  uiScale: 1,
  reducedMotion: false,
  reducedMotionChosen: false,
  acousticVeil: 1,
  waterDensity: 1,
  edgeScroll: true,
  flightSpeed: FLIGHT_CAMERA.SPEED_M_S,
  speakerProfile: false,
  speakerProfileChosen: false,
  contactTimbre: false,
  interfaceCues: false,
  lampHalos: LAMP_HALOS_DEFAULT,
  lampHalosChosen: false,
  graphicsQuality: GRAPHICS_QUALITY_DEFAULT,
  graphicsQualityChosen: false,
};

const STORAGE_KEY = 'echoes.settings';

type Listener = (settings: Settings) => void;
const listeners = new Set<Listener>();

const clamp01 = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;

/**
 * Coerce whatever storage held into a valid Settings.
 *
 * Field-by-field rather than shape-validated whole: a record from a newer
 * build that added a field should keep everything this build understands.
 * An unknown *version* is different — the meaning of a field may have
 * changed, so it loads as defaults.
 */
function sanitise(raw: unknown): Settings {
  if (typeof raw !== 'object' || raw === null) return defaults();
  const record = raw as Record<string, unknown>;
  if (record.version !== 1) return defaults();
  const buses = (record.busVolumes ?? {}) as Record<string, unknown>;
  // A record from before the flag (#1344): its stored `true` counts as chosen,
  // since reduced motion keeps every fact on screen (docs/ui-ux.md §11) and a
  // player who turned it on must not get the motion back; its `false` follows
  // the OS, since every save wrote one whether or not anyone chose it.
  const motionChosen =
    record.reducedMotionChosen === true ||
    (record.reducedMotionChosen === undefined && record.reducedMotion === true);
  // The same for the Graphics quality (#2175): before the flag the default was
  // Low and High was offered as in development, so a stored `high` was always
  // the player's pick, and a stored `low` may be only the default it was saved at.
  const qualityChosen =
    record.graphicsQualityChosen === true ||
    (record.graphicsQualityChosen === undefined && record.graphicsQuality === 'high');
  return {
    version: 1,
    profileName: typeof record.profileName === 'string' ? record.profileName : '',
    masterVolume: clamp01(record.masterVolume, DEFAULT_SETTINGS.masterVolume),
    busVolumes: {
      music: clamp01(buses.music, 1),
      world: clamp01(buses.world, 1),
      contact: clamp01(buses.contact, 1),
      // A record written before the speech bus existed loads it at unity,
      // like every bus: a player who never touched the slider hears the lines.
      speech: clamp01(buses.speech, 1),
      self: clamp01(buses.self, 1),
      ui: clamp01(buses.ui, 1),
    },
    contactBoostDb:
      typeof record.contactBoostDb === 'number' && Number.isFinite(record.contactBoostDb)
        ? Math.min(12, Math.max(0, record.contactBoostDb))
        : 0,
    mono: record.mono === true,
    visualFirst: record.visualFirst === true,
    bindingLayout: layoutOf(record.bindingLayout),
    bindings: sanitiseBindings(record.bindings, layoutOf(record.bindingLayout)),
    palette:
      typeof record.palette === 'string' && record.palette in PALETTES
        ? (record.palette as PaletteName)
        : 'standard',
    uiScale:
      typeof record.uiScale === 'number' && Number.isFinite(record.uiScale)
        ? Math.min(UI_SCALE_MAX, Math.max(UI_SCALE_MIN, record.uiScale))
        : 1,
    // The OS's answer unless the player chose, as the lamp halos below are the
    // build's: a value saved beside some other setting is not a choice, bar a
    // pre-flag on, read above.
    reducedMotionChosen: motionChosen,
    reducedMotion:
      motionChosen && typeof record.reducedMotion === 'boolean'
        ? record.reducedMotion
        : prefersReducedMotion(),
    acousticVeil: clamp01(record.acousticVeil, DEFAULT_SETTINGS.acousticVeil),
    waterDensity: clamp01(record.waterDensity, DEFAULT_SETTINGS.waterDensity),
    edgeScroll: typeof record.edgeScroll === 'boolean' ? record.edgeScroll : true,
    flightSpeed:
      typeof record.flightSpeed === 'number' && Number.isFinite(record.flightSpeed)
        ? Math.min(
            FLIGHT_CAMERA.MAX_SPEED_M_S,
            Math.max(FLIGHT_CAMERA.MIN_SPEED_M_S, record.flightSpeed)
          )
        : FLIGHT_CAMERA.SPEED_M_S,
    speakerProfileChosen: record.speakerProfileChosen === true,
    speakerProfile:
      record.speakerProfileChosen === true && typeof record.speakerProfile === 'boolean'
        ? record.speakerProfile
        : prefersSpeakerProfile(),
    // No device default to fall back on, unlike the two above: a record
    // written before this field existed loads it off, which is where a build
    // that has never offered the control would have left it anyway.
    contactTimbre: record.contactTimbre === true,
    // As `contactTimbre`: a record older than the control loads it off.
    interfaceCues: record.interfaceCues === true,
    // The build default unless the player chose: a record that only carries
    // the default it was saved at follows the default when it moves, since
    // that player never chose otherwise. An explicit choice is kept either way.
    lampHalosChosen: record.lampHalosChosen === true,
    lampHalos:
      record.lampHalosChosen === true && typeof record.lampHalos === 'boolean'
        ? record.lampHalos
        : LAMP_HALOS_DEFAULT,
    // The build default unless the player chose, as the lamp halos are.
    graphicsQualityChosen: qualityChosen,
    graphicsQuality: qualityChosen
      ? graphicsQualityOf(record.graphicsQuality)
      : GRAPHICS_QUALITY_DEFAULT,
  };
}

/**
 * The defaults as this device would have them — everything in
 * `DEFAULT_SETTINGS`, plus whatever the OS and the hardware have already said.
 */
function defaults(): Settings {
  return {
    ...DEFAULT_SETTINGS,
    reducedMotion: prefersReducedMotion(),
    speakerProfile: prefersSpeakerProfile(),
  };
}

/** A stored layout name, or the standard layout for anything else. */
function layoutOf(raw: unknown): LayoutName {
  return raw === 'oneHanded' || raw === 'custom' ? raw : 'default';
}

/**
 * Coerce a stored binding table.
 *
 * Every missing action falls back to a default, so a record written
 * before an action existed gains that action's default rather than leaving it
 * unbound — an unbound action is a control the player cannot reach and cannot
 * see is missing. Non-string values are simply ignored: storage is a place
 * other code writes to, and a number where a code belongs should cost the
 * player one binding, not the whole settings record.
 *
 * The default is the record's own layout's — the fill `resolveBindings` does,
 * so there is one copy of it to disagree with. A one-handed record from before
 * Engine Off existed was given the standard `Q`, which that layout gives to the
 * ping, and `Q` cut the drive while the ping had no key (#1343).
 *
 * A `custom` record does not store the layout it started from, so its fill
 * takes the standard key if the table leaves it free, else the one-handed key
 * if free, else the standard key; each fill counts the keys earlier fills took
 * (#1352).
 */
function sanitiseBindings(raw: unknown, layout: LayoutName): Bindings {
  const stored = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Bindings>;
  return resolveBindings(layout, stored);
}

export function loadSettings(): Settings {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (stored === null || stored === undefined) return defaults();
    return sanitise(JSON.parse(stored));
  } catch {
    return defaults();
  }
}

export function saveSettings(patch: Partial<Omit<Settings, 'version'>>): Settings {
  // A patch that names a setting with a default of its own is the player
  // choosing it.
  const chosen = {
    ...(patch.lampHalos === undefined ? {} : { lampHalosChosen: true }),
    ...(patch.reducedMotion === undefined ? {} : { reducedMotionChosen: true }),
    ...(patch.speakerProfile === undefined ? {} : { speakerProfileChosen: true }),
    ...(patch.graphicsQuality === undefined ? {} : { graphicsQualityChosen: true }),
  };
  const next: Settings = sanitise({ ...loadSettings(), ...patch, ...chosen, version: 1 });
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage refused — the settings still apply for this session.
  }
  for (const listener of listeners) listener(next);
  return next;
}

/**
 * Change notification, for whoever holds live audio/renderer handles when a
 * setting moves — the settings screen writes here, the match applies it.
 * Returns the unsubscribe.
 */
export function subscribeSettings(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
