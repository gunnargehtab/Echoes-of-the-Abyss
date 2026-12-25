/**
 * Settings, v1 — docs/ui-ux.md §14's table, exactly and only.
 *
 * Every control here wires to behaviour that already exists: the per-bus
 * trims and mono mode in the audio engine, the visual-first timing table in
 * the renderer, the binding table the rebinder edits, and §11's three
 * accessibility controls — the colour-vision palettes, the HUD scale and
 * reduced motion. Nothing is listed until it works — a settings screen
 * offering a control that does nothing is the shell lying, which is the one
 * thing a settings screen must not do.
 *
 * Writes go through the settings store on every change; the match applies
 * them at mount, and live when the esc menu (#187) opens this screen
 * mid-match — same screen, either door, one store.
 */

import { useState, useSyncExternalStore, type CSSProperties } from 'react';
import { CONTACT_BOOST_MAX_DB } from '../audio/engine.ts';
import { PALETTE_LABEL, PALETTE_NAMES, type PaletteName } from '../game/palette.ts';
import {
  lampHaloStatus,
  lampHaloUnavailableReason,
  subscribeLampHaloStatus,
} from '../game/lampHaloStatus.ts';
import {
  graphicsQualityStatus,
  graphicsQualityUnavailableReason,
  subscribeGraphicsQualityStatus,
} from '../game/graphicsQuality.ts';
import {
  loadSettings,
  saveSettings,
  UI_SCALE_MAX,
  UI_SCALE_MIN,
  type Settings,
} from '../settings/store.ts';
import type { TrimBus } from '../audio/engine.ts';
import { heldUiScale } from '../game/uiScale.ts';
import { MenuPanel } from './MenuPanel.tsx';

/** The window's height, as a store `useSyncExternalStore` can read. */
const subscribeResize = (listener: () => void) => {
  window.addEventListener('resize', listener);
  return () => window.removeEventListener('resize', listener);
};
const windowHeight = () => window.innerHeight;

export interface SettingsScreenProps {
  onBack(): void;
  /** Open the rebinder (#191). Its own screen: §9's table does not fit here. */
  onControls(): void;
}

/** Display order and label per bus — the mix's own vocabulary. */
const BUS_ROWS: Array<{ bus: TrimBus; label: string; note: string }> = [
  { bus: 'contact', label: 'Contacts', note: 'What you hear of them' },
  { bus: 'speech', label: 'Speech', note: 'Lines in the water — the log is the caption' },
  { bus: 'self', label: 'Own fleet', note: 'What they hear of you, played back to you' },
  { bus: 'world', label: 'World', note: 'Biomes, residue, the past' },
  { bus: 'music', label: 'Music', note: 'Always ducks under contacts' },
  { bus: 'ui', label: 'Interface', note: 'Confirmations and alerts' },
];

/**
 * What each palette is *for*, in one line.
 *
 * Named by the deficiency rather than by the colours, because a player looking
 * for this control knows which one they have and does not know which hues this
 * game happened to pick. The full tables are in docs/style-neon-noir.md.
 */
const PALETTE_NOTE: Record<PaletteName, string> = {
  standard: 'The palette the art direction specifies',
  deuteranopia: 'Red-green: green becomes sky blue, red becomes amber',
  protanopia: 'Red-green, with reds dimmed: the same axis, every hot colour lifted',
  tritanopia: 'Blue-yellow: amber becomes bone, violet becomes instrument teal',
};

export function SettingsScreen({ onBack, onControls }: SettingsScreenProps) {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  // What the water is showing, against what the player chose: the view
  // refuses the halo on a display that fails its capability check and keeps
  // the choice, and this screen is where the SPEC has it say so.
  const haloState = useSyncExternalStore(subscribeLampHaloStatus, lampHaloStatus, lampHaloStatus);
  const haloUnavailable = lampHaloUnavailableReason(haloState);
  // And for the Graphics quality: a view High does not reach, or a display
  // that fails its check, draws Low and keeps the choice.
  const qualityState = useSyncExternalStore(
    subscribeGraphicsQualityStatus,
    graphicsQualityStatus,
    graphicsQualityStatus
  );
  const highUnavailable = graphicsQualityUnavailableReason(qualityState);
  // The same for the UI scale: a window too short for the setting draws less
  // of it and keeps the setting (docs/ui-ux.md §11), and a value that read
  // 200% over a HUD drawn at 112% would hide the difference rather than say it.
  const drawnScale = heldUiScale(
    settings.uiScale,
    useSyncExternalStore(subscribeResize, windowHeight, windowHeight)
  );

  const patch = (change: Partial<Omit<Settings, 'version'>>) => {
    setSettings(saveSettings(change));
  };

  const percent = (value: number) => `${Math.round(value * 100)}%`;
  /**
   * How full a slider's tube is drawn (App.css, `.menu-slider-row`): a share of
   * its range, since WebKit has no part of a range input that stops at its value.
   */
  const filled = (share: number) => ({ '--fill': percent(share) }) as CSSProperties;

  return (
    <div className="menu-screen" role="dialog" aria-label="Settings">
      <MenuPanel className="menu-panel-settings">
        <header className="menu-head">
          <h2>Settings</h2>
          <p className="menu-subtitle">Saved on this device. Whatever is live takes it live.</p>
        </header>

        <div className="menu-settings">
          <h3 className="menu-settings-head">Sound</h3>
          <label className="menu-slider-row">
            <span className="menu-slider-label">Master</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.masterVolume * 100)}
              style={filled(settings.masterVolume)}
              onChange={(event) => patch({ masterVolume: Number(event.target.value) / 100 })}
            />
            <span className="menu-slider-value">{percent(settings.masterVolume)}</span>
          </label>

          {BUS_ROWS.map(({ bus, label, note }) => (
            <label key={bus} className="menu-slider-row" title={note}>
              <span className="menu-slider-label">{label}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.busVolumes[bus] * 100)}
                style={filled(settings.busVolumes[bus])}
                onChange={(event) =>
                  patch({
                    busVolumes: {
                      ...settings.busVolumes,
                      [bus]: Number(event.target.value) / 100,
                    },
                  })
                }
              />
              <span className="menu-slider-value">{percent(settings.busVolumes[bus])}</span>
            </label>
          ))}

          <label className="menu-slider-row" title="Information may be boosted above the mix">
            <span className="menu-slider-label">Contact boost</span>
            <input
              type="range"
              min={0}
              max={CONTACT_BOOST_MAX_DB}
              value={settings.contactBoostDb}
              style={filled(settings.contactBoostDb / CONTACT_BOOST_MAX_DB)}
              onChange={(event) => patch({ contactBoostDb: Number(event.target.value) })}
            />
            <span className="menu-slider-value">+{settings.contactBoostDb} dB</span>
          </label>

          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.contactTimbre}
              onChange={(event) => patch({ contactTimbre: event.target.checked })}
            />
            <span className="menu-toggle-label">Contact timbre</span>
            <span className="menu-toggle-note">
              Whether a classified contact is heard as what it is — the Consortium&rsquo;s beat, the
              Directorate&rsquo;s clicks. Off by default. Off, a contact still sounds and still
              reports bearing and range; it just stops saying what it is. The mark and the log say
              it either way.
            </span>
          </label>

          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.interfaceCues}
              onChange={(event) => patch({ interfaceCues: event.target.checked })}
            />
            <span className="menu-toggle-label">Interface cues</span>
            <span className="menu-toggle-note">
              A soft tap when an order paints its marker, a structure is placed or a press is
              refused. Off by default, because here a sound means something is in the water. The tap
              says the interface took the click, not that it worked; the marker and the hint bar say
              the same either way.
            </span>
          </label>

          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.speakerProfile}
              onChange={(event) => patch({ speakerProfile: event.target.checked })}
            />
            <span className="menu-toggle-label">Speaker profile</span>
            <span className="menu-toggle-note">
              For phone and laptop speakers. Carries the low band on its harmonics instead of
              sending it to a driver that answers it with rattle. On by default on a phone.
            </span>
          </label>

          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.mono}
              onChange={(event) => patch({ mono: event.target.checked })}
            />
            <span className="menu-toggle-label">Mono audio</span>
            <span className="menu-toggle-note">
              Bearing stays on the scope and in the log — nothing becomes unknowable.
            </span>
          </label>

          <button type="button" className="menu-subscreen" onClick={onControls}>
            Controls
            <span className="menu-subscreen-note">
              Rebind every key, or switch to the one-handed layout
            </span>
          </button>
          <h3 className="menu-settings-head">Sight</h3>
          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.visualFirst}
              onChange={(event) => patch({ visualFirst: event.target.checked })}
            />
            <span className="menu-toggle-label">Visual-first</span>
            <span className="menu-toggle-note">
              Marks arrive within 30 ms instead of fading in behind the sound.
            </span>
          </label>

          <fieldset className="menu-choice">
            <legend className="menu-slider-label">Colour vision</legend>
            <p className="menu-choice-note">
              Tiers already differ in size, alpha and shape before they differ in colour. These
              change the ink, never the encoding.
            </p>
            <div className="menu-choice-row">
              {PALETTE_NAMES.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={`menu-choice-option${settings.palette === name ? ' active' : ''}`}
                  aria-pressed={settings.palette === name}
                  onClick={() => patch({ palette: name })}
                >
                  {PALETTE_LABEL[name]}
                </button>
              ))}
            </div>
            <p className="menu-choice-note">{PALETTE_NOTE[settings.palette]}</p>
          </fieldset>

          <label
            className={drawnScale < settings.uiScale ? 'menu-slider-row held' : 'menu-slider-row'}
            title="The interface only — the map keeps its own zoom, and a window too short for it draws it smaller"
          >
            <span className="menu-slider-label">UI scale</span>
            <input
              type="range"
              min={UI_SCALE_MIN * 100}
              max={UI_SCALE_MAX * 100}
              step={5}
              value={Math.round(settings.uiScale * 100)}
              style={filled((settings.uiScale - UI_SCALE_MIN) / (UI_SCALE_MAX - UI_SCALE_MIN))}
              onChange={(event) => patch({ uiScale: Number(event.target.value) / 100 })}
            />
            <span className="menu-slider-value">
              {drawnScale < settings.uiScale
                ? `${percent(settings.uiScale)} → ${percent(drawnScale)}`
                : percent(settings.uiScale)}
            </span>
          </label>

          <label
            className="menu-slider-row"
            title="The ground only — no mark, no contact and no reading is ever dimmed"
          >
            <span className="menu-slider-label">Acoustic veil</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(settings.acousticVeil * 100)}
              style={filled(settings.acousticVeil)}
              onChange={(event) => patch({ acousticVeil: Number(event.target.value) / 100 })}
            />
            <span className="menu-slider-value">{percent(settings.acousticVeil)}</span>
          </label>
          <p className="menu-choice-note">
            The water goes cold where none of your hulls can hear. It hides nothing — every contact
            you earned draws through it at full strength — so turning it down costs you no
            information.
          </p>

          <label
            className="menu-slider-row"
            title="How much the water hides with distance. Depth still reads as darkness at every setting"
          >
            <span className="menu-slider-label">Water density</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(settings.waterDensity * 100)}
              style={filled(settings.waterDensity)}
              onChange={(event) => patch({ waterDensity: Number(event.target.value) / 100 })}
            />
            <span className="menu-slider-value">{percent(settings.waterDensity)}</span>
          </label>
          <p className="menu-choice-note">
            Distance fades into the water, and marine snow drifts through it. Turning it down only
            ever shows you more of your own force, never less — the deep still reads as darker,
            because that is the water's depth and not this setting.
          </p>

          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.reducedMotion}
              onChange={(event) => patch({ reducedMotion: event.target.checked })}
            />
            <span className="menu-toggle-label">Reduced motion</span>
            <span className="menu-toggle-note">
              The scope sweep, the exposure flash and the crush badge go still — each replaced by a
              mark carrying the same thing it said.
            </span>
          </label>

          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.lampHalos}
              onChange={(event) => patch({ lampHalos: event.target.checked })}
            />
            <span className="menu-toggle-label">Lamp halos</span>
            <span className="menu-toggle-note">
              {haloUnavailable !== null && settings.lampHalos
                ? `Not available on this display: ${haloUnavailable}. Your choice is kept.`
                : 'The soft light a loud lamp of yours spreads into the water, a second reading of ' +
                  'how loud you are. Off, the lamp and the collar still say it all.'}
            </span>
          </label>

          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.graphicsQuality === 'high'}
              onChange={(event) =>
                patch({ graphicsQuality: event.target.checked ? 'high' : 'low' })
              }
            />
            <span className="menu-toggle-label">High graphics</span>
            <span className="menu-toggle-note">
              {highUnavailable !== null && settings.graphicsQuality === 'high'
                ? `Not drawn here: ${highUnavailable}. Your choice is kept.`
                : 'A lit ocean: the ground and the water take light, at a higher cost to the ' +
                  'graphics card. Every mark, ring and lamp you command by is drawn the same ' +
                  'either way.'}
            </span>
          </label>

          <label className="menu-toggle-row">
            <input
              type="checkbox"
              checked={settings.edgeScroll}
              onChange={(event) => patch({ edgeScroll: event.target.checked })}
            />
            <span className="menu-toggle-label">Edge scrolling</span>
            <span className="menu-toggle-note">
              The camera pans while the pointer rests on an edge of the water. The arrow keys and
              the middle button pan either way.
            </span>
          </label>
        </div>

        <footer className="menu-foot">
          <button type="button" className="menu-back" onClick={onBack} autoFocus>
            Back
          </button>
        </footer>
      </MenuPanel>
    </div>
  );
}
