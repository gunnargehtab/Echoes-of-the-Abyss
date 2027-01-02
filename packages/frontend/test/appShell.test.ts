/**
 * The shell's doors (#494).
 *
 * `App.tsx` is a hand-rolled screen machine with no router, and
 * docs/ui-ux.md §14 is explicit about why: "browser back is still not a door".
 * What replaces a router is a `from` field on the one screen reachable by two
 * routes, and the rule it exists for — **Back returns through the door it came
 * in by** — is the thing this file holds. Nothing else was checking it, and a
 * wrong answer is not a crash: the player simply ends up somewhere they did
 * not come from.
 *
 * These are assertions about the doc's rules, not about the markup. Which
 * button says what is a screenshot's business; where pressing it lands is
 * this file's.
 */

import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { createElement } from 'react';
import {
  Faction,
  MatchPhase,
  MissionOutcome,
  ObjectiveStatus,
  PROLOGUE_SORROWGATE_HEADER,
  SERVER_MSG,
} from '@echoes/shared';
import { PALETTES, setActivePalette, type PaletteName } from '../src/game/palette.ts';
import { recordMissionResult } from '../src/progression/store.ts';
import { StubClient, StubRoom, stubCallbacks } from './support/colyseusStub.ts';
import {
  clearStorage,
  dispatchWindow,
  HeadlessApplication,
  HeadlessWebGLRenderer,
  installStorage,
  pumpAnimationFrames,
  setSearch,
} from './support/headless.ts';
import { installHeadlessAudio, uninstallHeadlessAudio } from './support/headlessAudio.ts';
import { click, render, type Rendered } from './support/screen.ts';
import App from '../src/App.tsx';
import { worldView } from '../src/game/worldView.ts';
import { reloadForRetry, reopenedFrom } from '../src/menu/launch.ts';
import { hasStoredSession } from '../src/net/GameClient.ts';
import { saveSettings } from '../src/settings/store.ts';

/** Mount the shell on a given query string. */
async function shell(search = ''): Promise<Rendered> {
  setSearch(search);
  return render(createElement(App));
}

/** What the match writes as the prologue ends, which is what opens the board's other doors. */
function endPrologue(outcome = MissionOutcome.Partial): void {
  recordMissionResult({
    missionId: PROLOGUE_SORROWGATE_HEADER.id,
    outcome,
    epilogue: 'The court adjourns.',
    objectives: [],
  });
}

/** Wait, a few milliseconds at a time, for the shell to reach a state. */
async function until(view: Rendered, done: () => boolean, what: string): Promise<void> {
  for (let waited = 0; waited < 5_000; waited += 20) {
    if (done()) return;
    await view.act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  }
  assert.fail(`timed out waiting for ${what}`);
}

/** The heading each screen is recognisable by. */
const TITLE = 'In the abyss, every echo is a warning.';

beforeEach(() => {
  installStorage();
  installHeadlessAudio();
});

afterEach(() => {
  clearStorage();
  uninstallHeadlessAudio();
  setSearch('');
});

describe('the shell: where it opens', () => {
  it('opens on the title screen with no query string', async () => {
    const view = await shell();
    try {
      assert.ok(view.shows(TITLE), 'the title screen is the front door');
    } finally {
      await view.unmount();
    }
  });

  it('closes Multiplayer on a page with no server, says why, and leaves every other door (#2515)', async () => {
    process.env.VITE_SOLO_PAGE = 'true';
    const view = await shell();
    try {
      const shut = view.allByClass('title-entry').filter((entry) => entry.props.disabled === true);
      assert.equal(shut.length, 1);
      assert.equal(shut[0], view.button('Multiplayer'));
      assert.ok(view.shows('this page has no game server'), '§14: the reason is attached');
    } finally {
      await view.unmount();
      delete process.env.VITE_SOLO_PAGE;
    }
    const served = await shell();
    try {
      assert.ok(served.allByClass('title-entry').every((entry) => entry.props.disabled !== true));
    } finally {
      await served.unmount();
    }
  });

  it('offers no Resume on a page with no server, whatever seat its tab holds elsewhere (#2515)', async () => {
    // One site can serve both pages, and a tab's storage belongs to the site.
    window.sessionStorage.setItem('echoes.reconnection', 'a-seat-on-a-server');
    const served = await shell();
    try {
      assert.equal(served.allByClass('menu-resume').length, 1, 'the premise: a served page does');
    } finally {
      await served.unmount();
    }
    process.env.VITE_SOLO_PAGE = 'true';
    const view = await shell();
    try {
      assert.equal(view.allByClass('menu-resume').length, 0);
    } finally {
      await view.unmount();
      delete process.env.VITE_SOLO_PAGE;
    }
  });

  it('goes straight into the water for `?map=` and `?mission=`', async () => {
    // The developer's door and the harness's, deliberately skipping the
    // fiction — App.tsx says so, and the run-game skill depends on it.
    for (const search of ['?map=smoke-basin', `?mission=${PROLOGUE_SORROWGATE_HEADER.id}`]) {
      const view = await shell(search);
      try {
        assert.equal(view.shows(TITLE), false, `${search} skipped the title`);
      } finally {
        await view.unmount();
      }
    }
  });

  it("reopens on the board after a board launch's load-failure Retry, once (§7.6)", async () => {
    // A browser keeps a failed module fetch for the page's life, so Retry
    // reloads; the board launch's note brings it back to the board.
    const g = globalThis as unknown as { window: { location: { reload?: () => void } } };
    let reloads = 0;
    g.window.location.reload = () => void (reloads += 1);
    try {
      reloadForRetry(PROLOGUE_SORROWGATE_HEADER.id);
      assert.equal(reloads, 1, 'Retry reloads the page');
      const view = await shell();
      try {
        assert.ok(view.allByClass('campaign-slot').length > 0, 'on the board, not the title');
      } finally {
        await view.unmount();
      }
      const again = await shell();
      try {
        assert.ok(again.shows(TITLE), 'the note was one-shot: the next load is the title');
      } finally {
        await again.unmount();
      }
      // Any other launch's Retry reloads with no note: a direct link's own
      // address re-enters its match, and a title launch opens on the title.
      reloadForRetry(PROLOGUE_SORROWGATE_HEADER.id);
      reloadForRetry(undefined);
      assert.equal(reloads, 3);
      const plain = await shell();
      try {
        assert.ok(plain.shows(TITLE));
      } finally {
        await plain.unmount();
      }
      reloadForRetry(PROLOGUE_SORROWGATE_HEADER.id);
      const linked = await shell(`?mission=${PROLOGUE_SORROWGATE_HEADER.id}`);
      try {
        assert.equal(linked.shows(TITLE), false, 'a direct link still goes into the water');
        assert.equal(linked.allByClass('campaign-slot').length, 0, 'not the board');
      } finally {
        await linked.unmount();
      }
    } finally {
      delete g.window.location.reload;
    }
  });
});

/**
 * The colour-vision palette is module state (palette.ts), and the board, its
 * chart and the briefing read it at render. A page that has mounted no match
 * yet must still be in the player's palette (docs/ui-ux.md §11, §14).
 */
describe('the shell: the colour-vision palette off the water', () => {
  /** The board's column heads' inks, in board order. */
  const heads = (view: Rendered): string[] =>
    view.allByClass('campaign-head').map((head) => head.props.style['--faction']);
  /** The four columns' glows in one palette, in the same order. */
  const glows = (name: PaletteName): string[] =>
    [Faction.Bathyarch, Faction.Pelagia, Faction.Directorate, Faction.Hadron].map(
      (faction) => `#${PALETTES[name].faction[faction].glow.toString(16).padStart(6, '0')}`
    );

  afterEach(() => setActivePalette('standard'));

  it('inks the board in the stored palette on a fresh page', async () => {
    saveSettings({ palette: 'deuteranopia' });
    // A fresh page: nothing has applied the stored choice yet.
    setActivePalette('standard');
    endPrologue();
    const view = await shell();
    try {
      await click(view, 'Campaign');
      assert.deepEqual(heads(view), glows('deuteranopia'));
      // The first Ledger slot's briefing, spoken in a navy's register.
      const slot = view.allByClass('campaign-slot').at(1);
      assert.ok(slot !== undefined, 'the board has a Ledger slot');
      await view.act(() => {
        (slot.props as { onClick?: () => void }).onClick?.();
      });
      const speaker = view.byClass('briefing-speaker').props.style['--faction'];
      assert.ok(glows('deuteranopia').includes(speaker), `the briefing's ink ${speaker}`);
    } finally {
      await view.unmount();
    }
  });

  it('inks the board in a palette chosen in Settings, with no match between', async () => {
    const view = await shell();
    try {
      await click(view, 'Campaign');
      assert.deepEqual(heads(view), glows('standard'));
      await click(view, 'Back');
      await click(view, 'Settings');
      await click(view, 'Tritanopia');
      await click(view, 'Back');
      await click(view, 'Campaign');
      assert.deepEqual(heads(view), glows('tritanopia'));
    } finally {
      await view.unmount();
    }
  });
});

/**
 * docs/campaign.md §1's one rung, through the shell the player presses (#2473).
 * The rule had a function and a test of its own, and no door asked it.
 */
describe('the shell: the prologue is finished before a faction slot opens', () => {
  /** Press every slot of a board opened now, and say which reached a briefing. */
  async function opened(): Promise<number[]> {
    const reached: number[] = [];
    for (let i = 0; i < 29; i++) {
      const view = await shell();
      try {
        await click(view, 'Campaign');
        const slot = view.allByClass('campaign-slot').at(i)!;
        await view.act(() => (slot.props as { onClick?: () => void }).onClick?.());
        if (view.allByClass('campaign-slot').length === 0) reached.push(i);
      } finally {
        await view.unmount();
      }
    }
    return reached;
  }
  const all = Array.from({ length: 29 }, (_, i) => i);

  it('opens Sorrowgate alone in a new browser profile', async () => {
    assert.deepEqual(await opened(), [0]);
  });

  for (const outcome of [MissionOutcome.Complete, MissionOutcome.Partial, MissionOutcome.Lost]) {
    it(`opens all of them once it has ended ${MissionOutcome[outcome]}`, async () => {
      endPrologue(outcome);
      assert.deepEqual(await opened(), all);
    });
  }

  it('leaves them shut to a player who opened the prologue and came back', async () => {
    const view = await shell();
    try {
      await click(view, 'Tutorial');
      await click(view, 'Back');
    } finally {
      await view.unmount();
    }
    assert.deepEqual(await opened(), [0]);
  });
});

describe('the shell: Back returns through the door it came in by', () => {
  it('opens saved conclusions from the board without starting another mission', async () => {
    const epilogue = 'The continuance carried.\n\nThe record has a gap.';
    recordMissionResult({
      missionId: 'ledger-item-nine',
      outcome: MissionOutcome.Complete,
      epilogue,
      objectives: [],
    });
    const view = await shell();
    try {
      await click(view, 'Campaign');
      await click(view, 'The record');
      assert.equal(view.byClass('record-conclusion-reading').props.children, epilogue);
      await click(view, 'Back');
      await click(view, 'The record');
      assert.equal(view.byClass('record-conclusion-reading').props.children, epilogue);
    } finally {
      await view.unmount();
    }
  });

  /**
   * The prologue is one mission behind two doors (docs/campaign.md §3): the
   * title's Tutorial entry, and the board's first slot. Both land on the same
   * briefing, and the *only* difference is where Back goes — which is exactly
   * the rule a router would have got wrong for free.
   */
  it('sends the briefing back to the title when the title opened it', async () => {
    const view = await shell();
    try {
      await click(view, 'Tutorial');
      assert.equal(view.shows(TITLE), false, 'the briefing replaced the title');

      await click(view, 'Back');
      assert.ok(view.shows(TITLE), 'and Back returned to the title');
    } finally {
      await view.unmount();
    }
  });

  it('sends the briefing back to the board when the board opened it', async () => {
    const view = await shell();
    try {
      await click(view, 'Campaign');
      assert.equal(view.shows(TITLE), false, 'the board replaced the title');
      const board = view.text().join(' ');

      // The board's first slot is the same prologue the Tutorial entry opens.
      const slot = view.allByClass('campaign-slot').at(0);
      assert.ok(slot !== undefined, 'the board has a first slot');
      await view.act(() => {
        (slot.props as { onClick?: () => void }).onClick?.();
      });

      await click(view, 'Back');
      assert.equal(
        view.text().join(' '),
        board,
        'Back from a board-opened briefing returns to the board, not the title'
      );
      assert.equal(view.shows(TITLE), false, 'and certainly not to the title');
    } finally {
      await view.unmount();
    }
  });

  it('sends the controls screen back to settings, which is where it came from', async () => {
    const view = await shell();
    try {
      await click(view, 'Settings');
      const settings = view.text().join(' ');
      await click(view, 'Controls');
      assert.notEqual(view.text().join(' '), settings, 'the controls screen opened');

      await click(view, 'Back');
      assert.equal(view.text().join(' '), settings, 'and Back returned to settings');
    } finally {
      await view.unmount();
    }
  });

  it('sends the record back to the board, the one door it has', async () => {
    // §14: "No `from` field, because the result screen it may have come from
    // is gone with the room by the time Back is pressed, and the title is not
    // where a player between missions is."
    const view = await shell();
    try {
      await click(view, 'Campaign');
      const board = view.text().join(' ');
      await click(view, 'The record');
      assert.notEqual(view.text().join(' '), board, 'the record opened');

      await click(view, 'Back');
      assert.equal(view.text().join(' '), board, 'and it leads back to the board');
    } finally {
      await view.unmount();
    }
  });

  it('sends every other screen back to the title', async () => {
    for (const entry of ['Multiplayer', 'Credits']) {
      const view = await shell();
      try {
        await click(view, entry);
        assert.equal(view.shows(TITLE), false, `${entry} opened`);
        await click(view, 'Back');
        assert.ok(view.shows(TITLE), `${entry} returns to the title`);
      } finally {
        await view.unmount();
      }
    }
  });
});

/**
 * A launch from the board (docs/world-map.md §7.6, #1462), by its end states.
 * No WebGL here, so the world is not drawn and a travel arrives at once: the
 * order of a travel is `launch.ts`'s and worldTravel.test.ts's to hold. What
 * this holds is that every door still reaches the water, and which screens
 * the world is drawn behind.
 */
describe('the shell: the world behind the board', () => {
  /** The match screen, as a runner with no WebGL draws it. */
  const inMatch = (view: Rendered) =>
    view.shows('Listening…') || view.shows('No light in the water');

  async function boardBriefing(view: Rendered): Promise<void> {
    await click(view, 'Campaign');
    const slot = view.allByClass('campaign-slot').at(0)!;
    await view.act(() => {
      (slot.props as { onClick?: () => void }).onClick?.();
    });
  }

  it("reaches the water from the board's prologue, by way of its travel", async () => {
    const view = await shell();
    try {
      await boardBriefing(view);
      await click(view, 'Descend');
      await until(view, () => inMatch(view), 'the join');
      assert.equal(view.allByClass('travel-bar').length, 0, 'the travel is over');
    } finally {
      await view.unmount();
    }
  });

  it("reaches the water from the Tutorial door's briefing, with no travel", async () => {
    const view = await shell();
    try {
      await click(view, 'Tutorial');
      await click(view, 'Descend');
      assert.equal(view.allByClass('travel-bar').length, 0, 'no travel from the title');
      await until(view, () => inMatch(view), 'the join');
    } finally {
      await view.unmount();
    }
  });

  it('returns to the board from a board launch, and to the title from the Tutorial door', async () => {
    // §7.6 step 4: Return to port goes back where the mission was launched.
    // On this runner the match has no WebGL, and its Return to port is the
    // same exit the result's and the menu's are.
    const view = await shell();
    try {
      await boardBriefing(view);
      await click(view, 'Descend');
      await until(view, () => inMatch(view), 'the join');
      await click(view, 'Return to port');
      assert.ok(view.allByClass('campaign-slot').length > 0, 'back on the board');
      assert.ok(view.allByClass('app-over-world').length > 0, 'over the world');

      await click(view, 'Back');
      await click(view, 'Tutorial');
      await click(view, 'Descend');
      await until(view, () => inMatch(view), 'the join');
      await click(view, 'Return to port');
      assert.ok(view.shows('Campaign'), 'the title, as before');
      assert.equal(view.allByClass('campaign-slot').length, 0);
    } finally {
      await view.unmount();
    }
  });

  it('reopens the board on the slot left from, with focus, by every way back', async () => {
    // docs/ui-ux.md §14, "Keyboard": an entry lands on the first slot that
    // opens and takes no focus; a return lands on its slot, lit, and takes it.
    const litOn = (shown: Rendered) =>
      shown.byClass('campaign-chart-reading-lit').findByProps({ className: 'campaign-chart-title' })
        .props.children as string;
    const lit = () => litOn(view);
    const focused = () => view.focused()?.name ?? '';
    // The first Ledger slot, which the board titles without its campaign's name.
    const ledger = { id: 'ledger-asset-recovery', name: 'Asset Recovery' };
    const prologue = PROLOGUE_SORROWGATE_HEADER.name;
    endPrologue();
    const view = await shell();
    try {
      await click(view, 'Campaign');
      assert.equal(lit(), prologue, 'an entry lands on the first slot that opens');
      assert.equal(focused().includes(prologue), false, 'and takes no focus');

      // The record is not a slot: its Back lands as an entry does, and gives
      // focus back to the door that opened it.
      await click(view, 'The record');
      await click(view, 'Back');
      assert.equal(lit(), prologue, "the record's Back lands as an entry does");
      assert.equal(focused(), 'The record', "and focuses the record's door");

      // A briefing's Back, from the first Ledger slot.
      const slot = view.allByClass('campaign-slot').at(1)!;
      await view.act(() => {
        (slot.props as { onClick?: () => void }).onClick?.();
      });
      await click(view, 'Back');
      assert.equal(lit(), ledger.name, "the briefing's Back lands on its slot");
      assert.ok(focused().includes(ledger.name), `focus on it, not ${focused()}`);

      // Return to port, from the prologue's board launch. A travel's Cancel
      // and a failure's Back call the same way back; the shell's travel ends
      // before either can be pressed here, so the GPU drive presses them.
      await click(view, 'Back');
      await boardBriefing(view);
      await click(view, 'Descend');
      await until(view, () => inMatch(view), 'the join');
      await click(view, 'Return to port');
      assert.equal(lit(), prologue);
      assert.ok(focused().includes(prologue), `Return to port focuses it, not ${focused()}`);
    } finally {
      await view.unmount();
    }

    // A load failure's Retry reloads onto the slot its launch left from.
    const g = globalThis as unknown as { window: { location: { reload?: () => void } } };
    g.window.location.reload = () => undefined;
    try {
      reloadForRetry(ledger.id);
      const reopened = await shell();
      try {
        assert.equal(litOn(reopened), ledger.name);
        assert.ok((reopened.focused()?.name ?? '').includes(ledger.name));
      } finally {
        await reopened.unmount();
      }
    } finally {
      delete g.window.location.reload;
    }
  });

  it('runs the hydrophone behind every screen the world is not behind, and one at a time', async () => {
    // docs/ui-ux.md §14, "The listening room": a menu's glass bends whichever
    // it is, so a screen with neither stands on nothing. Never both, and never
    // in a match, whose water is real.
    const view = await shell();
    const falls = () => view.allByClass('port-fall').filter((node) => node.type === 'div').length;
    const dressed = () => view.shows('090');
    try {
      assert.equal(falls(), 1, 'behind the title');
      assert.ok(dressed(), 'where it is the instrument it is');
      for (const [door, screen] of [
        ['Settings', 'settings'],
        ['Credits', 'the credits'],
        ['Solo game', 'match setup'],
        ['Multiplayer', 'the browser'],
        ['Tutorial', "the Tutorial door's briefing"],
      ] as const) {
        await click(view, door);
        assert.equal(falls(), 1, `behind ${screen}`);
        assert.equal(dressed(), false, `with no axis over ${screen}`);
        await click(view, 'Back');
      }
      await boardBriefing(view);
      assert.equal(falls(), 0, "the board's briefing has the world");
      await click(view, 'Back');
      assert.equal(falls(), 0, 'and so has the board');
      await click(view, 'The record');
      assert.equal(falls(), 1, 'behind the record');
    } finally {
      await view.unmount();
    }
    const match = await shell('?map=smoke-basin');
    try {
      assert.equal(match.allByClass('port-fall').length, 0, 'and never in a match');
    } finally {
      await match.unmount();
    }
  });

  it('draws the world behind the board and its briefing only', async () => {
    const view = await shell();
    try {
      const overWorld = () => view.allByClass('app-over-world').length > 0;
      assert.equal(overWorld(), false, 'not behind the title');
      await click(view, 'Tutorial');
      assert.equal(overWorld(), false, "not behind the Tutorial door's briefing");
      await click(view, 'Back');
      await boardBriefing(view);
      assert.ok(overWorld(), "behind the board's briefing");
      await click(view, 'Back');
      assert.ok(overWorld(), 'behind the board');
      await click(view, 'The record');
      assert.equal(overWorld(), false, 'not behind the record');
    } finally {
      await view.unmount();
    }
  });
});

/**
 * docs/ui-ux.md §14, "Resume": the title offers a seat only while this tab
 * holds one, and a seat left on purpose is not held (#2539). The match is the
 * real one, in a stub room and on stand-ins for the devices this runner lacks,
 * so the client writes and clears the token itself, as it does in play.
 */
describe('the shell: the title offers a seat only while one is held', () => {
  interface Dive {
    view: Rendered;
    room: StubRoom;
    net: StubClient;
    gl: HeadlessWebGLRenderer;
  }
  /** A button the player presses, by its name, or something that happens to them. */
  type Step = string | ((dive: Dive) => void | Promise<void>);

  /** The match the last press opened is joined, and its room seats the player. */
  const joined: Step = async ({ view, room, net }) => {
    await until(view, () => net.calls.length > 0, 'the join');
    await view.act(() => {
      room.emit(SERVER_MSG.assigned, { slot: 0, faction: Faction.Bathyarch });
    });
    assert.ok(hasStoredSession(), 'the premise: in the match, this tab holds its seat');
  };
  const phase =
    (to: MatchPhase): Step =>
    ({ room }) =>
      room.changeState({
        phase: to,
        mapId: 'smoke-basin',
        winnerSlot: -1,
        players: new Map([['seat-1', { sessionId: 'seat-1', name: 'Marr' }]]),
      });
  const concluded: Step = ({ room }) => {
    room.emit(SERVER_MSG.missionOver, {
      missionId: PROLOGUE_SORROWGATE_HEADER.id,
      outcome: MissionOutcome.Complete,
      epilogue: '',
      objectives: [],
    });
  };
  const escape: Step = () => dispatchWindow('keydown', { code: 'Escape' });
  /** The display loses its graphics, and gets back a context that cannot draw a match. */
  const dark: Step = ({ gl }) => {
    gl.domElement.dispatchEvent({ type: 'webglcontextlost' });
    gl.extensionNames.delete('EXT_color_buffer_float');
    gl.domElement.dispatchEvent({ type: 'webglcontextrestored' });
  };
  /** The match screen crashes: a render throws, here on an order whose words are no text. */
  const crash: Step = ({ room }) => {
    // React prints what a boundary catches. `go` gives the console back.
    mock.method(console, 'error', () => {});
    room.emit(SERVER_MSG.mission, {
      missionId: PROLOGUE_SORROWGATE_HEADER.id,
      tick: 1,
      objectives: [{ id: 'order', text: {}, status: ObjectiveStatus.Pending }],
      markers: [],
      locks: [],
      held: [],
      sigBudget: 8,
      debtS: 0,
    });
  };
  const firstSlot: Step = ({ view }) => {
    (view.allByClass('campaign-slot').at(0)!.props as { onClick?: () => void }).onClick?.();
  };

  const solo: Step[] = ['Solo game', 'Descend', joined];
  const match: Step[] = [...solo, phase(MatchPhase.Playing)];
  const result: Step[] = [...solo, phase(MatchPhase.Ended)];
  const debrief: Step[] = ['Tutorial', 'Descend', joined, concluded, phase(MatchPhase.Ended)];
  const abandon: Step[] = [escape, 'Return to port', 'Abandon the water'];

  /** From the title and back to it: out of a match by each of its doors, or from a failed join. */
  const WAYS: Record<string, Step[]> = {
    'the ready room, by the menu': [...solo, phase(MatchPhase.Lobby), ...abandon],
    'the ready room, as the display fails': [
      ...solo,
      phase(MatchPhase.Lobby),
      dark,
      'Return to port',
    ],
    'a match, by the menu': [...match, ...abandon],
    'a match, as the display fails': [...match, dark, 'Return to port', 'Abandon the water'],
    'a match, as the room fails': [
      ...match,
      ({ room }) => room.raiseError(4212, 'room is locked'),
      'Return to port',
    ],
    'a match, as the room closes': [
      ...match,
      ({ room }) => room.finishLeave(4002),
      'Return to port',
    ],
    'a match, as its screen crashes': [...match, crash, 'Back'],
    'a match taken back after a reload': [
      'Resume match',
      joined,
      phase(MatchPhase.Playing),
      ...abandon,
    ],
    'a mission launched from the board': [
      'Campaign',
      firstSlot,
      'Descend',
      joined,
      phase(MatchPhase.Playing),
      ...abandon,
      'Back',
    ],
    'a result': [...result, 'Return to port'],
    'a result, by the menu': [...result, escape, 'Return to port The match is decided'],
    "a mission's result": [...debrief, 'Return to port'],
    "a mission's result, by the record": [...debrief, 'The record', 'Back', 'Back'],
    'a join nobody answered': [
      ({ net }) => net.fail('create'),
      'Solo game',
      'Descend',
      ({ view }) => until(view, () => view.shows('No signal'), 'the failure'),
      'Back',
    ],
  };

  /** Go one way from a fresh page's title, and read the title it ends on. */
  async function go(steps: Step[], read: (title: Rendered) => void): Promise<void> {
    const room = new StubRoom();
    const net = new StubClient(room);
    const app = new HeadlessApplication();
    const gl = new HeadlessWebGLRenderer();
    // A page reloaded in a match still has the token of its seat.
    if (steps[0] === 'Resume match') {
      window.sessionStorage.setItem('echoes.reconnection', room.reconnectionToken);
    }
    const view = await render(
      createElement(App, {
        harness: {
          application: () => app.asApplication(),
          glRenderer: () => gl.asRenderer(),
          environment: gl.environment,
          netClient: () => net as unknown as never,
          callbacks: stubCallbacks,
        },
      })
    );
    try {
      for (const step of steps) {
        if (typeof step === 'string') await click(view, step);
        else await view.act(() => step({ view, room, net, gl }));
        // A turn for the socket to answer in, and a frame for the HUD to dress in.
        await view.act(async () => {
          await new Promise((resolve) => setTimeout(resolve, 10));
          pumpAnimationFrames();
          app.frame();
        });
      }
      read(view);
    } finally {
      // A match left mounted keeps this file from exiting, and a mission's world
      // view outlives its match by design (#1458).
      await view.unmount();
      worldView.dispose();
      mock.restoreAll();
    }
  }

  it('offers no seat once it is left, whichever way out is taken (#2539)', async () => {
    const offered: string[] = [];
    for (const [way, steps] of Object.entries(WAYS)) {
      await go(steps, (title) => {
        assert.ok(title.shows(TITLE), `${way}: ends on the title`);
        assert.equal(hasStoredSession(), false, `${way}: this tab holds no seat`);
        if (title.buttonNames().some((name) => name.startsWith('Resume'))) offered.push(way);
        else assert.equal(title.button('Tutorial').props.autoFocus, true, `${way}: the focus`);
      });
    }
    assert.deepEqual(offered, [], 'after these the title still offers the seat');
  });

  it('reloads from a failed join on a page with no server, back to where it was launched (#2515)', async () => {
    const g = globalThis as unknown as { window: { location: { reload?: () => void } } };
    const reopened: Array<string | null> = [];
    g.window.location.reload = () => void reopened.push(reopenedFrom());
    process.env.VITE_SOLO_PAGE = 'true';
    let asked: unknown;
    const failed: Step = async ({ view, net }) => {
      await until(view, () => view.shows('No signal'), 'the failure');
      asked = (net.calls[0]!.options as { missionId?: string }).missionId;
    };
    const unanswered: Step = ({ net }) => {
      net.fail('create');
      net.fail('joinOrCreate');
    };
    try {
      await go([unanswered, 'Solo game', 'Descend', failed, 'Retry'], () => {});
      assert.deepEqual(reopened, [null], 'to the title, where a skirmish starts');
      await go([unanswered, 'Campaign', firstSlot, 'Descend', failed, 'Retry'], () => {});
      assert.ok(asked);
      assert.deepEqual(reopened, [null, asked], 'and to the board, on the slot it left from');
    } finally {
      delete process.env.VITE_SOLO_PAGE;
      delete g.window.location.reload;
    }
  });
});
