/**
 * The objectives panel (#494) — docs/ui-ux.md §10.5.
 *
 * §10.5 is a list of promises about what a mission may say to the player and
 * how, and every one of them is a rule rather than a look: the panel announces
 * changes in place rather than re-reading its backlog, it renders a mission's
 * own words verbatim, it sends the camera only where the mission named a
 * place, and it may only ever show the player's own force. Nothing was
 * checking any of it.
 *
 * These are assertions about those promises, never about the markup. What the
 * rows look like is a screenshot's business (docs/graphics-standards.md); that
 * an order with nowhere to fly to is still readable is this file's.
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createElement } from 'react';
import type { ReactTestInstance } from 'react-test-renderer';
import {
  LEDGER_TOLERANCE_HEADER,
  MovementHoldReason,
  ObjectiveForm,
  ObjectiveStatus,
  ObjectiveWeight,
  SIM,
  type AbilityLock,
  type BoundSig,
  type CommanderAbilityView,
  type MissionView,
  type ObjectiveView,
  UnitKind,
} from '@echoes/shared';
import { clearStorage, installStorage } from './support/headless.ts';
import { click, render, type Rendered } from './support/screen.ts';
import {
  APP_CSS,
  borderBoxWidth,
  boxRulesFor,
  columnFloors,
  columnSpanOf,
  columnTracks,
  parseCss,
  resolveBox,
  rulesTargeting,
  uaBoxSizing,
  wordBreaking,
} from './support/cssBox.ts';
import { MissionPanel } from '../src/game/MissionPanel.tsx';

/** The Concourse, in the words mission-sorrowgate.md §12 uses for it. */
const CONCOURSE = { id: 'concourse', label: 'Upper Concourse', x: 4200, y: -1800, radiusM: 300 };

function objective(over: Partial<ObjectiveView> = {}): ObjectiveView {
  return {
    id: 'get-them-out',
    text: 'Both tenders reach the Upper Concourse.',
    status: ObjectiveStatus.Pending,
    ...over,
  };
}

function missionView(over: Partial<MissionView> = {}): MissionView {
  return {
    missionId: 'sorrowgate',
    tick: 1200,
    objectives: [objective()],
    markers: [CONCOURSE],
    locks: [],
    held: [],
    sigBudget: 20,
    debtS: 0,
    ...over,
  };
}

interface Calls {
  focused: Array<[number, number]>;
  rung: number;
}

async function panel(
  view: MissionView,
  boundSig?: BoundSig,
  tick?: number
): Promise<{ rendered: Rendered; calls: Calls }> {
  const calls: Calls = { focused: [], rung: 0 };
  const rendered = await render(
    createElement(MissionPanel, {
      view,
      ...(boundSig === undefined ? {} : { boundSig }),
      ...(tick === undefined ? {} : { tick }),
      onFocus: (x, y) => calls.focused.push([x, y]),
      onCommanderAbility: () => calls.rung++,
    })
  );
  return { rendered, calls };
}

/**
 * Every string *and number* a node renders, joined.
 *
 * `Rendered.text()` collects strings, which is right for prose and wrong for
 * every line in this panel that interpolates a count — an objective's `3 of
 * 5` puts numbers in the tree, and a text walker that dropped them would let
 * the assertions pass on a panel showing no number at all.
 */
function reads(instance: { props: { children?: unknown } }): string {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (typeof node === 'string' || typeof node === 'number') out.push(String(node));
    else if (Array.isArray(node)) node.forEach(walk);
  };
  walk(instance.props.children);
  return out.join('');
}

/**
 * Every string a subtree *renders*, descending through its elements.
 *
 * `reads` above stops at a node's own children, which is what the chip
 * assertions want and is exactly wrong for "is this text inside the live
 * region?" — a walker that does not descend answers "no" for every node with
 * an element between it and the words, which is a guard that cannot fail.
 */
function deepText(instance: ReactTestInstance): string {
  const out: string[] = [];
  const walk = (node: ReactTestInstance | string): void => {
    if (typeof node === 'string' || typeof node === 'number') out.push(String(node));
    else node.children.forEach(walk);
  };
  instance.children.forEach(walk);
  return out.join('');
}

describe('the objectives panel: how it announces itself', () => {
  it('is a status region and not a log, because its rows change in place', async () => {
    const { rendered } = await panel(missionView());
    try {
      const body = rendered.byClass('objectives-body');
      assert.equal(
        body.props.role,
        'status',
        '§10.5: a log role would re-announce the whole panel every time a counter moved'
      );
      assert.equal(body.props['aria-live'], 'polite');
      // The contact log next door is the one that appends. If these two ever
      // agree, one of them is announcing the wrong thing.
      assert.notEqual(body.props.role, 'log');
    } finally {
      await rendered.unmount();
    }
  });

  it('states a mission’s SIG budget as a budget, never as a rule', async () => {
    // #623 criterion 10, and the twenty-four missions that lend no array are
    // its population. `sigBudget` is design metadata — docs/campaign.md §10
    // keeps it in a mission's design notes, nothing fails for crossing it, and
    // missions are playtested against players who exceed it. The chip carried
    // a `≤` until now, which states a threshold the game does not enforce.
    //
    // Intake's 50 rather than the prologue's 20, for two reasons. Intake is
    // one of the missions this form is *about* — its own §3 says the figure
    // "is a description, not a ceiling" — where Sorrowgate's budget and
    // its order are the same number and the distinction does not show. And 50
    // is two digits, so it exercises the padding this form inherits.
    const { rendered } = await panel(missionView({ sigBudget: 50 }));
    try {
      const chip = reads(rendered.byClass('objectives-ceiling'));
      assert.match(chip, /^SIG budget 050$/);
      assert.equal(/≤|<=/.test(chip), false, 'a design note is not stated as a threshold');
    } finally {
      await rendered.unmount();
    }
  });

  it('names the bound set where the mission worded it, and not otherwise', async () => {
    // #623 criterion 9. The word tells the player *which* hulls the figure is
    // over, and without it a compliant flight reads as being in breach of its
    // own freight — the meter in the top bar is the peak across the whole
    // force while the court's order binds the flight alone
    // (docs/mission-sorrowgate.md §4).
    //
    // The unworded half is the half worth holding. Four of the five orders
    // shipping today have no authored word, and the tempting fallback is the
    // `silenceRole` the ledger indexes by — an internal id, which renders as
    // `called SIG 022 / 025` and names nothing a player can act on. So the
    // fallback is *no name*: the same two numbers, claiming nothing about
    // whose they are. The server settles which of the two arrives; this holds
    // that the panel draws each as §10.5 writes it.
    const worded = await panel(missionView(), { peak: 6, ceiling: 20, setName: 'flight' });
    const unworded = await panel(missionView(), { peak: 22, ceiling: 25 });
    try {
      assert.match(reads(worded.rendered.byClass('objectives-ceiling')), /^flight SIG 006 \/ 020$/);
      assert.match(reads(unworded.rendered.byClass('objectives-ceiling')), /^SIG 022 \/ 025$/);
    } finally {
      await worded.rendered.unmount();
      await unworded.rendered.unmount();
    }
  });

  it('carries the order’s own reading beside the ceiling it is enforced against', async () => {
    // #623 criterion 8. The ceiling alone left the player nothing to check the
    // one numeric rule of the mission against, and the instrument nearest to
    // hand — the SIG meter — is a fleet instrument measuring a set the order
    // does not bind.
    //
    // The budget and the ceiling are deliberately different numbers here,
    // because in three of the five ledger missions they are: Attendance's
    // budget of 8 is "a description rather than a ceiling" in its own §4 while
    // its order is 25. A reading drawn against the budget would read as a
    // breach of a rule nobody is enforcing, so when an order is in force the
    // budget is not what is shown.
    const { rendered } = await panel(missionView({ sigBudget: 9 }), {
      peak: 6,
      ceiling: 25,
      setName: 'flight',
    });
    try {
      const chip = reads(rendered.byClass('objectives-ceiling'));
      assert.match(chip, /flight SIG 006 \/ 025/);
      assert.equal(/9/.test(chip), false, 'the budget is not the rule and is not shown as one');
    } finally {
      await rendered.unmount();
    }
  });

  it('says nothing false at the one moment the rule is broken', async () => {
    // The chip is a *value against its limit*, in §3's `SIG 042 / 100` form,
    // and never a relation. A relation is a claim, and in breach the claim is
    // false — `flight SIG 26 ≤ 25` asserts something untrue at exactly the
    // moment the player most needs to read it, which CLAUDE.md calls confusion
    // rather than dread. This is the case the compliant readings above cannot
    // see, and the reason the form is what it is.
    const { rendered } = await panel(missionView({ debtS: 1.2 }), {
      peak: 26,
      ceiling: 25,
      setName: 'flight',
    });
    try {
      const chip = reads(rendered.byClass('objectives-ceiling'));
      assert.match(chip, /flight SIG 026 \/ 025/);
      assert.equal(/≤|<=/.test(chip), false, 'a breach is not written as an inequality');
    } finally {
      await rendered.unmount();
    }
  });

  it('never lets the reading shuffle the header under itself', async () => {
    // §3 spends a whole spec row on zero-padding "so the digit count never
    // shifts", and it earns it here: the Dome's watch reads 22 on its first
    // pass and 5 for the rest of the mission, inside a `space-between` header.
    // Unpadded, the row would move every time a digit came or went.
    const wide = await panel(missionView(), { peak: 22, ceiling: 30 });
    const narrow = await panel(missionView(), { peak: 5, ceiling: 30 });
    try {
      assert.equal(
        reads(wide.rendered.byClass('objectives-ceiling')).length,
        reads(narrow.rendered.byClass('objectives-ceiling')).length,
        'a one-digit reading is the same width as a two-digit one'
      );
    } finally {
      await wide.rendered.unmount();
      await narrow.rendered.unmount();
    }
  });

  it('keeps that reading out of the region that reads itself aloud', async () => {
    // It moves on the Echo tick. §10.5's body is `role="status"` with
    // `aria-live="polite"` so a row changing in place is announced; a number
    // changing five times a second inside it would talk over every objective
    // the panel exists to read out. The header is not live, and that is where
    // this belongs.
    const { rendered } = await panel(missionView(), { peak: 6, ceiling: 20, setName: 'flight' });
    try {
      assert.match(reads(rendered.byClass('objectives-ceiling')), /flight SIG 006 \/ 020/);
      assert.equal(
        /flight SIG/.test(deepText(rendered.byClass('objectives-body'))),
        false,
        'the live region does not carry the reading'
      );
    } finally {
      await rendered.unmount();
    }
  });

  it('says so when a mission is asking nothing of the player yet', async () => {
    const { rendered } = await panel(missionView({ objectives: [] }));
    try {
      assert.ok(rendered.shows('no orders'), 'an empty panel still says what it is');
    } finally {
      await rendered.unmount();
    }
  });
});

describe('the objectives panel: whose words these are', () => {
  it('renders a mission’s own sentence verbatim, never templated', async () => {
    // §10.5: "The court says *the flight stays under twenty*; a shared string
    // would say 'maintain SIG below 20', which is a sentence no faction in
    // this setting speaks."
    const authored = 'The flight stays under twenty. The court is listening.';
    const { rendered } = await panel(
      missionView({ objectives: [objective({ id: 'quiet', text: authored })] })
    );
    try {
      assert.ok(
        rendered.text().includes(authored),
        'the authored line is one string in the tree, whole and unedited'
      );
    } finally {
      await rendered.unmount();
    }
  });

  it('prints the plain gloss beside the authored line and never instead of it', async () => {
    // §10.5's gloss rule, and the decision on #720: the court still says what
    // the court says, and a plainly-worded line sits beside it. Both halves are
    // authored strings and this file templates neither — the assertion is that
    // each survives into the tree *whole*, which is what "verbatim" means and
    // what a reworded or assembled line would fail.
    const reading = 'The flight stays under twenty.';
    const plain = 'Hold every escort under SIG 20 — the reading in this panel’s header.';
    const { rendered } = await panel(
      missionView({
        objectives: [objective({ id: 'silence', text: reading, gloss: plain })],
        markers: [],
      })
    );
    try {
      const strings = rendered.text();
      assert.ok(strings.includes(reading), 'the court’s line is one string, whole and unedited');
      assert.ok(strings.includes(plain), 'the gloss is one string, whole and unedited');
      // Beside, never instead. A gloss that replaced the reading would still
      // pass a test that only looked for the gloss.
      assert.equal(
        reads(rendered.byClass('objectives-text')),
        reading,
        'the reading’s own span carries the reading and nothing else'
      );
    } finally {
      await rendered.unmount();
    }
  });

  it('keeps the authored line first, and the gloss after it and inside the same row', async () => {
    // Two promises at once, and they are the two §10.5 makes about where a
    // gloss may go.
    //
    // *Secondary in the reading order*: the authored sentence comes first, so a
    // player who wants the fiction reads it and can stop. Asserted on the row's
    // rendered text rather than on the markup — §11's concern is the order the
    // words are announced in, which is the order they are in the tree.
    //
    // *Inside the row*: the status region changes in place (the first test in
    // this file), and a gloss that were its own row would make the panel grow
    // and shrink under a live region every time a mission revealed an
    // objective. Inside the row it is also part of a button row's accessible
    // name for free, which is the other half of what §11 asks.
    const reading = 'Tender One is loaded. Tender One does not move without ears.';
    const plain = 'Tender One only moves while one of your escorts is within 400 m of it.';
    const { rendered } = await panel(
      missionView({
        objectives: [objective({ id: 'tender-one', text: reading, gloss: plain })],
        markers: [],
      })
    );
    try {
      const row = deepText(rendered.byClass('objectives-row'));
      assert.ok(
        row.indexOf(reading) < row.indexOf(plain),
        'the court speaks first and the gloss explains it second'
      );
      assert.equal(
        rendered.allByClass('objectives-row').length,
        1,
        'one rule is one row, whether or not it carries a second sentence'
      );
      assert.ok(
        deepText(rendered.byClass('objectives-row')).includes(plain),
        'and the gloss is inside that row rather than beside it'
      );
    } finally {
      await rendered.unmount();
    }
  });

  it('puts the gloss inside the accessible name of a row that is a button', async () => {
    // §10.5 says the gloss "is part of that row's accessible name rather than
    // a second unannounced thing on screen", and this is the only form where a
    // row *has* an accessible name — a `p` has none, and the two rows that
    // actually carry a gloss and a marker in the shipped prologue are both
    // buttons. Asserting this on the `p` branch alone, which is what the tests
    // above do, tests the claim on the one shape it cannot be made about.
    //
    // A button's accessible name is its rendered contents, so the assertion is
    // that the gloss is in them — and that being in them has not cost the row
    // the gesture, since the gloss's own sentence is a claim about exactly
    // that affordance.
    const reading = 'Tender One is loaded. Tender One does not move without ears.';
    const plain =
      'Tender One only moves while an escort is within 400 m. This row sends the camera to the Concourse.';
    const { rendered, calls } = await panel(
      missionView({
        objectives: [
          objective({ id: 'tender-one', text: reading, gloss: plain, markerId: CONCOURSE.id }),
        ],
      })
    );
    try {
      const row = rendered.byClass('objectives-row');
      assert.equal(row.type, 'button', 'a row with somewhere to go is a button');
      const name = deepText(row);
      assert.ok(name.includes(reading), 'the reading is in the button’s accessible name');
      assert.ok(name.includes(plain), 'and so is the gloss, rather than sitting outside it');
      await rendered.act(() => {
        (row.props as { onClick?: () => void }).onClick?.();
      });
      assert.deepEqual(
        calls.focused,
        [[CONCOURSE.x, CONCOURSE.y]],
        'and the gesture the gloss describes still works'
      );
    } finally {
      await rendered.unmount();
    }
  });

  it('draws no gloss at all for a mission that authors none', async () => {
    // Absent is the ordinary case. A panel that rendered an empty span would
    // put a second grid cell under every reading in the game for nothing, and
    // would announce an empty string to a screen reader.
    const { rendered } = await panel(missionView({ objectives: [objective()], markers: [] }));
    try {
      assert.equal(rendered.allByClass('objectives-gloss').length, 0);
    } finally {
      await rendered.unmount();
    }
  });

  it('keeps the escort reference readable with its camera control and without a briefing', async () => {
    const reading =
      'The Choirmaster reads alone. The room is dry and the cases are sealed a season at a time.';
    const gloss =
      'Keep an escort within 600 m of your tender so it can reach the sealed room at 2,900 m.';
    const room = { id: 'the-room', label: 'The sealed room', x: 2750, y: 2250, radiusM: 250 };
    const { rendered, calls } = await panel(
      missionView({
        missionId: 'chord-the-three',
        objectives: [objective({ id: room.id, text: reading, gloss, markerId: room.id })],
        markers: [room],
      })
    );
    try {
      const row = rendered.byClass('objectives-row');
      const name = deepText(row);
      assert.ok(
        name.indexOf(reading) < name.indexOf(gloss),
        'the house speaks before the reference'
      );
      assert.match(
        name,
        /escort within 600 m of your tender/,
        'who to escort and the tether distance'
      );
      assert.match(name, /sealed room at 2,900 m/, 'the destination and working depth');
      assert.ok(deepText(rendered.byClass('objectives-body')).includes(gloss));
      assert.equal(row.type, 'button');
      assert.notEqual(row.props.tabIndex, -1, 'the named room stays keyboard reachable');
      await rendered.act(() => row.props.onClick());
      assert.deepEqual(calls.focused, [[room.x, room.y]]);
    } finally {
      await rendered.unmount();
    }
  });

  it('shows the counters the server sent and does no arithmetic of its own', async () => {
    // The INVARIANT on `ObjectiveView.progress`: `done` and `of` come off the
    // observer's own resolved snapshot. The panel's job is to print them.
    const { rendered } = await panel(
      missionView({
        objectives: [objective({ progress: { done: 1, of: 2 } })],
      })
    );
    try {
      assert.match(reads(rendered.byClass('objectives-progress')), /1 of 2/);
    } finally {
      await rendered.unmount();
    }
  });

  it('carries status as a word, not only as a colour', async () => {
    // §11: the scale has to survive a colour-vision difference and a screen
    // reader both, so the class is never the only carrier.
    const statuses = [ObjectiveStatus.Pending, ObjectiveStatus.Met, ObjectiveStatus.Failed];
    const { rendered } = await panel(
      missionView({
        objectives: statuses.map((status, i) => objective({ id: `o${i}`, status })),
        markers: [],
      })
    );
    try {
      const words = rendered.allByClass('objectives-status').map((s) => s.props.children);
      assert.deepEqual(words, ['open', 'met', 'failed']);
    } finally {
      await rendered.unmount();
    }
  });

  it('draws the row’s state as a shape beside its word (§10.5, #2182)', async () => {
    // A dashed ring while the row is in play, a ring round a dot once it is
    // met, a crossed ring once it is lost: a third way to tell the states
    // apart beside the word and the ink, which §11 asks never to be the only
    // one. Hidden from the screen reader, which already hears the word.
    const statuses = [ObjectiveStatus.Pending, ObjectiveStatus.Met, ObjectiveStatus.Failed];
    const { rendered } = await panel(
      missionView({
        objectives: statuses.map((status, i) => objective({ id: `o${i}`, status })),
        markers: [],
      })
    );
    try {
      const icons = rendered.allByClass('objectives-icon');
      assert.equal(icons.length, 3, 'one icon a row');
      const shape = (icon: ReactTestInstance): string => {
        const parts = icon.children.filter(
          (child): child is ReactTestInstance => typeof child !== 'string'
        );
        const ring = parts.find((part) => part.type === 'circle' && part.props.r === '5.5');
        assert.ok(ring !== undefined, 'every state draws the ring');
        if (ring.props.strokeDasharray !== undefined) return 'dashed';
        if (parts.some((part) => part.type === 'circle' && part.props.r !== '5.5')) return 'dot';
        if (parts.some((part) => part.type === 'path')) return 'cross';
        return 'bare';
      };
      assert.deepEqual(icons.map(shape), ['dashed', 'dot', 'cross']);
      for (const icon of icons) assert.equal(icon.props['aria-hidden'], 'true');
    } finally {
      await rendered.unmount();
    }
  });

  it('says a rule is kept, never met, and does not dim it', async () => {
    // §10.5 (#1883): a rule is true now and can stop being true. Sorrowgate's
    // silence order read *met* twenty-one seconds in, and dimmed like a task
    // the player could stop thinking about.
    const statuses = [ObjectiveStatus.Pending, ObjectiveStatus.Met, ObjectiveStatus.Failed];
    const { rendered } = await panel(
      missionView({
        objectives: statuses.map((status, i) =>
          objective({ id: `r${i}`, status, form: ObjectiveForm.Rule })
        ),
        markers: [],
      })
    );
    try {
      const words = rendered.allByClass('objectives-status').map((s) => s.props.children);
      // The runtime returns a breached rule to Pending, so Pending reads broken.
      assert.deepEqual(words, ['broken', 'kept', 'broken']);
      const rows = rendered.allByClass('objectives-row').map((r) => String(r.props.className));
      assert.ok(rows[1]!.split(' ').includes('kept'), 'a kept rule has its own class');
      assert.ok(!rows[1]!.split(' ').includes('met'), 'a kept rule is not dimmed as done');
    } finally {
      await rendered.unmount();
    }
  });

  it('counts a budget in seconds and calls it spent, never met', async () => {
    // §10.5 (#1883): thirteen missions turned their classification budget *met*
    // in success teal at the moment the survey was caught.
    const { rendered } = await panel(
      missionView({
        objectives: [
          objective({ id: 'b0', form: ObjectiveForm.Budget, progress: { done: 12, of: 30 } }),
          objective({
            id: 'b1',
            form: ObjectiveForm.Budget,
            status: ObjectiveStatus.Met,
            progress: { done: 30, of: 30 },
          }),
        ],
        markers: [],
      })
    );
    try {
      const words = rendered.allByClass('objectives-status').map((s) => s.props.children);
      assert.deepEqual(words, ['budget', 'spent']);
      const counters = rendered.allByClass('objectives-progress').map((c) => reads(c));
      assert.deepEqual(counters, ['12 of 30 s', '30 of 30 s']);
    } finally {
      await rendered.unmount();
    }
  });

  it('names a record without grading it, and opens a row read at the close until then', async () => {
    // §10.5 (#1883): a record is a count the document grades in neither
    // direction, and a row read at the close claims nothing before it.
    const { rendered } = await panel(
      missionView({
        objectives: [
          objective({
            id: 'r0',
            form: ObjectiveForm.Record,
            status: ObjectiveStatus.Met,
            progress: { done: 30, of: 30 },
          }),
          objective({
            id: 'c0',
            form: ObjectiveForm.Close,
            status: ObjectiveStatus.Met,
            progress: { done: 2, of: 2 },
          }),
        ],
        markers: [],
      })
    );
    try {
      const words = rendered.allByClass('objectives-status').map((s) => s.props.children);
      assert.deepEqual(words, ['record', 'open']);
      const counters = rendered.allByClass('objectives-progress').map((c) => reads(c));
      assert.deepEqual(counters, ['30 of 30 s', '2 of 2']);
    } finally {
      await rendered.unmount();
    }
  });

  it('says what a count has and what it needs, where it has more (#2616)', async () => {
    // §10.5: nine of a year of twelve are a muster, and the row read *12 of 9*.
    const row = (id: string, done: number, form = ObjectiveForm.Rule) =>
      objective({ id, form, status: ObjectiveStatus.Met, progress: { done, of: 9 } });
    const { rendered } = await panel(
      missionView({
        objectives: [row('a', 12), row('b', 9), row('c', 8), row('d', 12, ObjectiveForm.Budget)],
        markers: [],
      })
    );
    try {
      const counters = rendered.allByClass('objectives-progress').map((c) => reads(c));
      assert.deepEqual(counters, ['12, 9 needed', '9 of 9', '8 of 9', '12 of 9 s']);
    } finally {
      await rendered.unmount();
    }
  });

  it('fails a row read at the close as soon as it cannot be met (#2574)', async () => {
    // §10.5. It read OPEN to the close whatever had happened: Exposure's return stood OPEN
    // over a sentence saying that no Corvette was left to make it.
    const { rendered } = await panel(
      missionView({
        objectives: [
          objective({ id: 'c1', form: ObjectiveForm.Close, status: ObjectiveStatus.Failed }),
          objective({ id: 't1', status: ObjectiveStatus.Failed }),
        ],
        markers: [],
      })
    );
    try {
      const words = rendered.allByClass('objectives-status').map((s) => s.props.children);
      assert.deepEqual(words, ['failed', 'failed']);
      const rows = rendered.allByClass('objectives-row').map((row) => row.props.className);
      assert.equal(rows[0], rows[1], 'and it is drawn as any lost row is');
    } finally {
      await rendered.unmount();
    }
  });

  it('says which rows decide the result, and leaves the required ones plain', async () => {
    // §10.5 (#1883): a keystone is CRITICAL and a row the result does not count
    // is OPTIONAL. Required is the plain case and carries no word.
    const { rendered } = await panel(
      missionView({
        objectives: [
          objective({ id: 'w0' }),
          objective({ id: 'w1', weight: ObjectiveWeight.Critical }),
          objective({ id: 'w2', weight: ObjectiveWeight.Optional }),
        ],
        markers: [],
      })
    );
    try {
      const tags = rendered.allByClass('objectives-weight').map((w) => reads(w).trim());
      assert.deepEqual(tags, ['critical', 'optional']);
      const texts = rendered.allByClass('objectives-text').map((n) => deepText(n));
      assert.match(texts[1]!, /critical$/, 'the word sits at the foot of the reading');
    } finally {
      await rendered.unmount();
    }
  });
});

describe('the objectives panel: a hold that ends on its own', () => {
  // §10.5 (#1611): a newcomer told to hold at the arch did not know for how
  // long, and could not tell holding from waiting for something they missed.
  // The server sends the tick the hold ends on; the panel counts down to it.
  const HZ = SIM.TICK_HZ;
  const ENDS = (10 * 60 + 40) * HZ;
  const hold = (over: Partial<ObjectiveView> = {}) =>
    objective({ id: 'station', text: 'The flight holds at the arch.', endsAtTick: ENDS, ...over });

  it('counts the time left down against the match clock, in whole seconds', async () => {
    for (const [tick, reading] of [
      [30 * HZ, '10:10'],
      [ENDS - HZ / 2, '00:01'],
      [ENDS, '00:00'],
      // The row goes met within an Echo pass of its end, and holds at zero
      // across it rather than counting on past it.
      [ENDS + HZ, '00:00'],
    ] as const) {
      const { rendered } = await panel(missionView({ objectives: [hold()] }), undefined, tick);
      try {
        assert.equal(deepText(rendered.byClass('objectives-clock')).split('until')[0], reading);
      } finally {
        await rendered.unmount();
      }
    }
  });

  it('keeps the moving figure out of the live region and says the end once', async () => {
    // A live region announces every change inside it, and this figure changes
    // every second: in the tree it would read the countdown aloud over every
    // objective. So it is hidden there, and the row's accessible name carries
    // the end instead, in the strip clock's own form.
    const { rendered } = await panel(missionView({ objectives: [hold()] }), undefined, 30 * HZ);
    try {
      const clock = rendered.byClass('objectives-clock');
      const hidden = clock.findAll(
        (node) => (node.props as { 'aria-hidden'?: string })['aria-hidden'] === 'true'
      );
      assert.equal(hidden.length, 1, 'the countdown is hidden from assistive tech');
      assert.equal(deepText(hidden[0]!), '10:10');
      const end = rendered.byClass('objectives-clock-end');
      assert.equal(deepText(end), 'until T+10:40');
      // Clipped, never `display: none`: the end has to stay in the tree.
      const rules = rulesTargeting(
        parseCss(APP_CSS),
        { tag: 'span', classes: ['objectives-clock-end'], ancestors: [] },
        new Set(['clip-path', 'display', 'visibility'])
      ).flatMap((rule) => rule.declarations);
      assert.ok(
        rules.some(([property]) => property === 'clip-path'),
        'the end is not clipped'
      );
      assert.ok(
        !rules.some(
          ([property, value]) => /display|visibility/.test(property) && /none|hidden/.test(value)
        ),
        'the end was taken out of the accessible tree'
      );
    } finally {
      await rendered.unmount();
    }
  });

  it('puts the countdown on the status word’s line, never in the reading’s', async () => {
    // #1622: in the counter's old track the figure narrowed the reading, and
    // the line that cost overflowed Sorrowgate's panel during a silence debt
    // and Convocation's during a stalled walk. Since #2182 the status word has
    // a line of its own over the reading, and the figure stands on it after
    // the counter, so it adds no line whether the row has a gloss or not
    // (§10.5).
    const rules = parseCss(APP_CSS);
    const PLACEMENT = new Set(['grid-column', 'grid-row', 'margin-top']);
    const placed = (classes: string[]) => {
      const last = new Map<string, string>();
      for (const rule of rulesTargeting(
        rules,
        { tag: 'span', classes, ancestors: [] },
        PLACEMENT
      )) {
        for (const [property, value] of rule.declarations) {
          if (PLACEMENT.has(property)) last.set(property, value);
        }
      }
      return Object.fromEntries(last);
    };
    // The word, the counter and the clock on the first line, in that order;
    // the reading and the gloss under them from the word's column to the end.
    assert.deepEqual(placed(['objectives-status']), { 'grid-column': '2', 'grid-row': '1' });
    assert.deepEqual(placed(['objectives-progress']), { 'grid-column': '3', 'grid-row': '1' });
    assert.deepEqual(placed(['objectives-clock']), { 'grid-column': '4', 'grid-row': '1' });
    assert.deepEqual(placed(['objectives-text']), { 'grid-column': '2 / -1', 'grid-row': '2' });
    assert.deepEqual(placed(['objectives-gloss']), {
      'grid-column': '2 / -1',
      'grid-row': '3',
      'margin-top': '2px',
    });

    // One rule for the clock, whatever the row holds: the `glossed` variant
    // that moved it beside the gloss is gone with the column it sat in.
    const { rendered } = await panel(
      missionView({
        objectives: [hold({ gloss: 'Hold under the arch until it falls.' })],
      }),
      undefined,
      30 * HZ
    );
    try {
      const clock = rendered.byClass('objectives-clock');
      assert.equal((clock.props as { className: string }).className, 'objectives-clock');
    } finally {
      await rendered.unmount();
    }
  });

  it('counts nothing on a row that is not a hold, or once the hold is met', async () => {
    const { rendered } = await panel(
      missionView({
        objectives: [
          objective({ id: 'silence' }),
          hold({ status: ObjectiveStatus.Met, endsAtTick: undefined }),
        ],
      }),
      undefined,
      30 * HZ
    );
    try {
      assert.equal(rendered.allByClass('objectives-clock').length, 0);
    } finally {
      await rendered.unmount();
    }
  });
});

describe('the objectives panel: where a row may send the camera', () => {
  it('keeps the filed plan visible and marks the pass without a new mission view', async () => {
    const view = missionView({
      objectives: [
        objective({
          form: ObjectiveForm.Close,
          watches: [
            { callsign: 'Barge Three', releaseTick: 660 * SIM.TICK_HZ, phase: 'held', souls: 20 },
          ],
        }),
      ],
    });
    for (const [minute, active] of [
      [0, false],
      [5, true],
      [8, false],
      [11, true],
      [14, false],
    ] as const) {
      const { rendered } = await panel(view, undefined, minute * 60 * SIM.TICK_HZ);
      try {
        assert.ok(rendered.shows('04:00–06:30'));
        assert.ok(rendered.shows('10:00–13:00'));
        assert.equal(rendered.shows('NOW'), active);
        assert.ok(rendered.shows('T+11:00'));
        assert.ok(rendered.shows('at close'));
      } finally {
        await rendered.unmount();
      }
    }
  });

  it('words the pour of Tolerance’s casting, and not Face Six’s lifts (#2576)', async () => {
    // docs/mission-tolerance.md §12: the first row reads the pour's live state.
    for (const [lift, said, set = ObjectiveStatus.Pending] of [
      [{ phase: 'waiting' }, /^Hold the Casting Barge/],
      [
        { phase: 'cutting', sig: 70 },
        /^Casting pouring at SIG 70 — keep it in the casting yard\.$/,
      ],
      [{ phase: 'paused', remainingS: 45 }, /^Pour paused, 45 s left — .*Silent Running off\.$/],
      [{ phase: 'delivered' }, /^Casting aboard — it seals the root aperture or .*, not both\.$/],
      [
        { phase: 'delivered' },
        /^Casting set — the yard pours no second one\.$/,
        ObjectiveStatus.Met,
      ],
      [{ phase: 'lost' }, /^Casting lost — the writ closes at T\+17:00\.$/],
      // Poured, and then gone with its barge: the pour's own row stays met.
      [{ phase: 'delivered' }, /^Casting lost — the writ closes at .*$/, ObjectiveStatus.Failed],
    ] as const) {
      const { rendered } = await panel(
        missionView({
          missionId: LEDGER_TOLERANCE_HEADER.id,
          objectives: [
            objective({
              gloss: 'Hold the Casting Barge in the casting yard for 90 s to pour the casting.',
              lift: { callsign: 'Casting Barge', ...lift },
            }),
            objective({ id: 'the-root', status: set }),
          ],
          markers: [],
        })
      );
      try {
        assert.match(deepText(rendered.byClass('objectives-gloss')).trim(), said);
      } finally {
        await rendered.unmount();
      }
    }
  });

  it('says where each of a row’s loads stands, hull by hull, once one is begun (#2587)', async () => {
    // docs/ui-ux.md §10.5. Stamps and no countdown: the panel is a live region.
    const load = (unitId: number, over: object) =>
      ({
        unitId,
        kind: UnitKind.Harvester,
        callsign: `Tender ${['One', 'Two', 'Three'][unitId]}`,
        objectiveId: 'share',
        doing: 'Loading',
        done: 'Loaded',
        at: 'The Gardens',
        to: 'The Holdfast',
        phase: 'waiting',
        ...over,
      }) as NonNullable<MissionView['loads']>[number];
    const until = { phase: 'working', endsAtTick: 126 * SIM.TICK_HZ };
    const silent = { phase: 'stopped', by: 'silent', leftS: 66 };
    const aboard = { phase: 'aboard' };
    // The one load its row counts, and one the chart rings no place for.
    const alone = { alone: true };
    const unringed = { ...alone, at: undefined, to: undefined };
    const OWN = 'Hold each Harvester in the Gardens for 90 s to load.';
    for (const [loads, said] of [
      [[load(0, {}), load(1, {})], OWN],
      [
        [load(0, until), load(1, { phase: 'aboard' }), load(2, silent)],
        'Loading at the Gardens: Tender One until T+02:06, Tender Two loaded, Tender Three stopped by Silent Running.',
      ],
      [
        [load(0, { phase: 'away', leftS: 30 }), load(1, {})],
        'Loading at the Gardens: Tender One 30 s short, Tender Two not begun.',
      ],
      [[load(0, aboard), load(1, aboard)], 'Both Harvesters loaded: bring them to the Holdfast.'],
      [
        [load(0, aboard), load(1, aboard), load(2, aboard)],
        'All 3 Harvesters loaded: bring them to the Holdfast.',
      ],
      // Nobody is sent where it is: not one of several, nor the last of two whose other is lost.
      [
        [load(0, { ...aboard, there: true }), load(1, aboard)],
        'Tender Two loaded: bring it to the Holdfast.',
      ],
      [[load(0, aboard)], 'Tender One loaded: bring it to the Holdfast.'],
      [[load(0, { ...aboard, there: true })], OWN],
      [
        [load(0, { ...until, ...alone })],
        'Tender One — loading: keep it inside the ring at the Gardens.',
      ],
      [
        [load(0, { ...silent, ...alone })],
        'Tender One has stopped with 66 s left: the work needs drive on and Silent Running off.',
      ],
      [[load(0, { ...aboard, ...alone })], 'Tender One — loaded: take it to the Holdfast.'],
      // With no ring on its place, the row's own sentence is the one that says where that is.
      [[load(0, { ...until, ...unringed })], OWN],
      [[load(0, { phase: 'away', leftS: 30, ...unringed })], OWN],
      [[load(0, { ...aboard, ...unringed })], OWN],
      [
        [load(0, { ...silent, ...unringed })],
        'Tender One has stopped with 66 s left: the work needs drive on and Silent Running off.',
      ],
      [[load(0, { ...until, at: undefined }), load(1, { at: undefined })], OWN],
      // Another row's load is no business of this one's.
      [[load(0, { ...until, objectiveId: 'gift' })], OWN],
    ] as const) {
      const { rendered } = await panel(
        missionView({ loads, objectives: [objective({ id: 'share', gloss: OWN })], markers: [] })
      );
      try {
        assert.equal(deepText(rendered.byClass('objectives-gloss')).trim(), said);
      } finally {
        await rendered.unmount();
      }
    }
  });

  it('reads a rule that does not bind just now as open, and never as broken (#2587)', async () => {
    // docs/ui-ux.md §10.5, "A rule can bind part of the time".
    for (const [standsDown, status, word] of [
      [true, ObjectiveStatus.Pending, 'open'],
      [true, ObjectiveStatus.Met, 'kept'],
      [undefined, ObjectiveStatus.Pending, 'broken'],
      [undefined, ObjectiveStatus.Met, 'kept'],
    ] as const) {
      const { rendered } = await panel(
        missionView({
          objectives: [objective({ form: ObjectiveForm.Rule, status, standsDown })],
        })
      );
      try {
        assert.equal(deepText(rendered.byClass('objectives-status')), word);
      } finally {
        await rendered.unmount();
      }
    }
  });

  it('looks at where a row’s loads are worked until every one of them is aboard (#2587)', async () => {
    const gardens = { ...CONCOURSE, id: 'gardens', x: 1125, y: 625 };
    for (const phase of ['waiting', 'aboard'] as const) {
      const { rendered, calls } = await panel(
        missionView({
          markers: [gardens, CONCOURSE],
          objectives: [objective({ markerId: CONCOURSE.id, viaMarkerId: gardens.id })],
          loads: [
            {
              unitId: 1,
              kind: UnitKind.Harvester,
              objectiveId: 'get-them-out',
              doing: 'Loading',
              done: 'Loaded',
              phase,
            },
          ],
        })
      );
      try {
        const row = rendered.byClass('objectives-row');
        await rendered.act(() => (row.props as { onClick: () => void }).onClick());
        const expected = phase === 'waiting' ? gardens : CONCOURSE;
        assert.deepEqual(calls.focused, [[expected.x, expected.y]]);
      } finally {
        await rendered.unmount();
      }
    }
  });

  it('looks at a named lift’s loading place until it can be delivered', async () => {
    const edge = { ...CONCOURSE, id: 'working-edge', x: 2000, y: 2375 };
    for (const phase of ['waiting', 'loaded'] as const) {
      const { rendered, calls } = await panel(
        missionView({
          markers: [edge, CONCOURSE],
          objectives: [
            objective({
              markerId: CONCOURSE.id,
              viaMarkerId: edge.id,
              lift: { callsign: 'Lift Two', phase },
            }),
          ],
        })
      );
      try {
        const row = rendered.byClass('objectives-row');
        await rendered.act(() => (row.props as { onClick: () => void }).onClick());
        const expected = phase === 'waiting' ? edge : CONCOURSE;
        assert.deepEqual(calls.focused, [[expected.x, expected.y]]);
      } finally {
        await rendered.unmount();
      }
    }
  });

  it('looks at the place its reading names, where the row has none of its own (#2612)', async () => {
    const approach = { ...CONCOURSE, id: 'the-approach', x: 2500, y: 3300 };
    const { rendered, calls } = await panel(
      missionView({ markers: [approach], objectives: [objective({ viaMarkerId: approach.id })] })
    );
    try {
      const row = rendered.byClass('objectives-row');
      assert.equal(row.type, 'button', 'a ring off the screen, and no way to it');
      await rendered.act(() => (row.props as { onClick: () => void }).onClick());
      assert.deepEqual(calls.focused, [[approach.x, approach.y]]);
    } finally {
      await rendered.unmount();
    }
  });

  it('recentres on the marker the mission named, not on anything detected', async () => {
    const { rendered, calls } = await panel(
      missionView({ objectives: [objective({ markerId: CONCOURSE.id })] })
    );
    try {
      const row = rendered.byClass('objectives-row');
      assert.equal(row.type, 'button');
      await rendered.act(() => {
        (row.props as { onClick?: () => void }).onClick?.();
      });
      assert.deepEqual(
        calls.focused,
        [[CONCOURSE.x, CONCOURSE.y]],
        'an authored place — never an entity, never a contact'
      );
    } finally {
      await rendered.unmount();
    }
  });

  it('leaves an order with nowhere to go as text rather than as a dead button', async () => {
    // The source comment's reason, and it is an accessibility one: a disabled
    // button is out of the tab order and skipped by some screen readers in
    // browse mode, which would put the order *itself* out of reach. The rule
    // the mission is stating does not stop being content because there is
    // nowhere to fly to.
    const { rendered } = await panel(missionView({ objectives: [objective()], markers: [] }));
    try {
      const row = rendered.byClass('objectives-row');
      assert.equal(row.type, 'p', 'still readable');
      assert.equal(
        rendered.root.findAll((node) => node.type === 'button').length,
        0,
        'and not a disabled button standing in for it'
      );
    } finally {
      await rendered.unmount();
    }
  });

  it('marks a row that sends the camera at rest, and leaves a row that does not unmarked', async () => {
    // §10.5: a row with a marker looks like one (#1585). The prologue's tender
    // rows were its only route to the Concourse, and a newcomer read them as
    // static text. Read off the shipped stylesheet for the reading inside each
    // row the panel actually rendered, at rest — a hover rule does not count,
    // because a touch screen never hovers.
    const { rendered } = await panel(
      missionView({
        objectives: [objective({ id: 'go', markerId: CONCOURSE.id }), objective({ id: 'stay' })],
      })
    );
    try {
      const rules = parseCss(APP_CSS);
      const DECORATION = new Set(['text-decoration', 'text-decoration-line']);
      const underlined = rendered.allByClass('objectives-row').map((row) => {
        const text = row.find(
          (node) =>
            String((node.props as { className?: string }).className ?? '') === 'objectives-text'
        );
        const element = {
          tag: String(text.type),
          classes: ['objectives-text'],
          ancestors: [
            { tag: 'section', classes: ['objectives'] },
            { tag: 'div', classes: ['objectives-body'] },
            {
              tag: String(row.type),
              classes: String((row.props as { className: string }).className).split(/\s+/),
            },
          ],
        };
        const decorations = rulesTargeting(rules, element, DECORATION)
          .filter((rule) => rule.condition === null)
          .flatMap((rule) => rule.declarations.filter(([property]) => DECORATION.has(property)));
        return {
          tag: String(row.type),
          underlined: decorations.some(([, v]) => /underline/.test(v)),
        };
      });
      assert.deepEqual(underlined, [
        { tag: 'button', underlined: true },
        { tag: 'p', underlined: false },
      ]);
    } finally {
      await rendered.unmount();
    }
  });

  it('ignores a markerId the mission never placed rather than sending the camera nowhere', async () => {
    const { rendered } = await panel(
      missionView({ objectives: [objective({ markerId: 'a-place-that-is-not-on-the-chart' })] })
    );
    try {
      assert.equal(rendered.byClass('objectives-row').type, 'p');
    } finally {
      await rendered.unmount();
    }
  });
});

describe('the objectives panel: the affordances a mission withholds', () => {
  it('names a locked action and attaches its reason, before the player reaches for it', async () => {
    // §10.5 and §7: the lock is continuous state, not a reply to a click,
    // "because a refusal delivered afterwards teaches nothing".
    const { rendered } = await panel(
      missionView({
        locks: [
          { ability: 'weapons', reason: 'the hardpoints are on the table' },
          { ability: 'activeSonar', reason: 'disabled — silence order' },
        ],
      })
    );
    try {
      const names = rendered.allByClass('objectives-lock-name').map((n) => n.props.children);
      assert.deepEqual(names, ['weapons', 'active sonar'], 'named as the command bar names them');
      const reasons = rendered.allByClass('objectives-lock-reason').map((n) => n.props.children);
      assert.deepEqual(reasons, ['the hardpoints are on the table', 'disabled — silence order']);
    } finally {
      await rendered.unmount();
    }
  });

  it('states a shared reason once and names every action it covers', async () => {
    // docs/ui-ux.md §10.5, and §2's no-scroll rule is why: Sorrowgate strikes
    // four buttons under two reasons, and a row apiece pushed the rows beneath
    // them off a panel that has to fit. A player reading `weapons cold` for the
    // fourth time learns nothing the first did not tell them.
    const { rendered } = await panel(
      missionView({
        locks: [
          { ability: 'weapons', reason: 'weapons cold' },
          { ability: 'torpedoes', reason: 'weapons cold' },
          { ability: 'noisemakers', reason: 'disabled — silence order' },
          { ability: 'mines', reason: 'weapons cold' },
        ],
      })
    );
    try {
      const names = rendered.allByClass('objectives-lock-name').map((n) => n.props.children);
      assert.deepEqual(
        names,
        ['weapons · torpedoes · mines', 'noisemakers'],
        'one row per reason, in the order the mission first states each'
      );
      const reasons = rendered.allByClass('objectives-lock-reason').map((n) => n.props.children);
      assert.deepEqual(reasons, ['weapons cold', 'disabled — silence order']);
    } finally {
      await rendered.unmount();
    }
  });

  it('draws no lock list at all when a mission withholds nothing', async () => {
    const { rendered } = await panel(missionView({ locks: [] }));
    try {
      assert.equal(rendered.allByClass('objectives-locks').length, 0);
    } finally {
      await rendered.unmount();
    }
  });

  it('does not leak a held hull’s reason into the panel — that line is the inspector’s', async () => {
    // §10.5 puts `held — no ears in range` on the inspector line and in the
    // hint bar. The panel carries the mission's orders; a second place saying
    // it would be a second thing to keep in agreement.
    const { rendered } = await panel(
      missionView({ held: [{ unitId: 7, reason: MovementHoldReason.Unescorted }] })
    );
    try {
      assert.equal(/held/.test(rendered.text().join(' ')), false);
    } finally {
      await rendered.unmount();
    }
  });
});

describe('the objectives panel: the withheld list, on one line and foldable', () => {
  /** Sorrowgate's own seven locks under five reasons — the panel #1532 measured. */
  const SORROWGATE_LOCKS: AbilityLock[] = [
    { ability: 'weapons', reason: 'weapons cold — the hardpoints are on the table' },
    { ability: 'torpedoes', reason: 'weapons cold — the hardpoints are on the table' },
    { ability: 'mines', reason: "weapons cold — nothing of yours is left in the court's water" },
    {
      ability: 'depthCharges',
      reason: "weapons cold — nothing of yours is left in the court's water",
    },
    { ability: 'noisemakers', reason: 'disabled — silence order' },
    { ability: 'activeSonar', reason: 'disabled — the array was pulled with the hardpoints' },
    { ability: 'construction', reason: "the court's water is not yours to build in" },
  ];

  const element = (view: MissionView) =>
    createElement(MissionPanel, { view, onFocus: () => {}, onCommanderAbility: () => {} });

  it('writes each reason on one line, after the names it covers', async () => {
    // §10.5: `MINES · DEPTH CHARGES: weapons cold`. Names then reason inside
    // one row, and the colon is what keeps the reason from reading as one more
    // ability in a copied or spoken line.
    const { rendered } = await panel(missionView({ locks: SORROWGATE_LOCKS }));
    try {
      const rows = rendered.allByClass('objectives-lock');
      assert.equal(rows.length, 5, 'one row per reason');
      assert.equal(
        deepText(rows[1]!),
        "mines · depth charges: weapons cold — nothing of yours is left in the court's water"
      );
    } finally {
      await rendered.unmount();
    }
    // And on screen as well as in the text: neither half of the row is a block
    // of its own, so the reason is not pushed onto a second line under the
    // names. Read off the shipped stylesheet, because that is where a stacked
    // row came from.
    const rules = parseCss(APP_CSS);
    const ancestors = [
      { tag: 'div', classes: ['game-root'] },
      { tag: 'div', classes: ['game-under'] },
      { tag: 'section', classes: ['objectives'] },
      { tag: 'div', classes: ['objectives-body'] },
      { tag: 'div', classes: ['objectives-locks'] },
      { tag: 'ul', classes: ['objectives-lock-list'] },
      { tag: 'li', classes: ['objectives-lock'] },
    ];
    for (const half of ['objectives-lock-name', 'objectives-lock-reason']) {
      const display = boxRulesFor(
        rules,
        { tag: 'span', classes: [half], ancestors },
        new Set(['display'])
      )
        .flatMap((rule) => rule.declarations)
        .filter(([property]) => property === 'display')
        .at(-1)?.[1];
      assert.ok(
        display === undefined || display.startsWith('inline'),
        `.${half} is \`display: ${display}\`, which stacks the row`
      );
    }
  });

  it('opens on the list, and folds it to a count of what is withheld', async () => {
    const { rendered } = await panel(missionView({ locks: SORROWGATE_LOCKS }));
    try {
      const toggle = rendered.button('7 actions withheld');
      assert.equal(toggle.props['aria-expanded'], true, 'open at the start of the mission');
      const list = rendered.byClass('objectives-lock-list');
      assert.equal(toggle.props['aria-controls'], list.props.id);
      assert.notEqual(list.props.hidden, true);

      await click(rendered, '7 actions withheld');
      assert.equal(rendered.button('7 actions withheld').props['aria-expanded'], false);
      assert.equal(rendered.byClass('objectives-lock-list').props.hidden, true);
      // Hidden, not unmounted: every reason is still in the document.
      assert.equal(rendered.allByClass('objectives-lock').length, 5);
      assert.ok(rendered.shows("the court's water is not yours to build in"));
    } finally {
      await rendered.unmount();
    }
  });

  it('counts actions, not reasons, and says one as one', async () => {
    const { rendered } = await panel(
      missionView({ locks: [{ ability: 'activeSonar', reason: 'disabled — silence order' }] })
    );
    try {
      assert.equal(rendered.button('1 action withheld').props['aria-expanded'], true);
    } finally {
      await rendered.unmount();
    }
  });

  it('opens again on its own when the withheld set changes, and not otherwise', async () => {
    // §10.5: a lock that arrives or lifts is a rule the player has not read.
    const view = missionView({ locks: SORROWGATE_LOCKS });
    const { rendered } = await panel(view);
    try {
      await click(rendered, '7 actions withheld');
      // The same locks on a later tick: the view is re-sent, the fold holds.
      await rendered.update(element({ ...view, tick: view.tick + 60, debtS: 3 }));
      assert.equal(rendered.button('7 actions withheld').props['aria-expanded'], false);

      // A lock lifts.
      await rendered.update(element({ ...view, locks: SORROWGATE_LOCKS.slice(0, 6) }));
      assert.equal(rendered.button('6 actions withheld').props['aria-expanded'], true);
      assert.notEqual(rendered.byClass('objectives-lock-list').props.hidden, true);

      // A reason changes under the same abilities.
      await click(rendered, '6 actions withheld');
      const reworded = SORROWGATE_LOCKS.slice(0, 6).map((lock) =>
        lock.ability === 'noisemakers'
          ? { ...lock, reason: 'disabled — the court is listening' }
          : lock
      );
      await rendered.update(element({ ...view, locks: reworded }));
      assert.equal(rendered.button('6 actions withheld').props['aria-expanded'], true);
    } finally {
      await rendered.unmount();
    }
  });

  it('never carries a fold into the next mission, even on a device that remembers', async () => {
    installStorage();
    try {
      const first = await panel(missionView({ locks: SORROWGATE_LOCKS }));
      try {
        await click(first.rendered, '7 actions withheld');
      } finally {
        await first.rendered.unmount();
      }
      const next = await panel(missionView({ locks: SORROWGATE_LOCKS }));
      try {
        assert.equal(next.rendered.button('7 actions withheld').props['aria-expanded'], true);
      } finally {
        await next.rendered.unmount();
      }
    } finally {
      clearStorage();
    }
  });
});

describe('the objectives panel: the commander’s one act', () => {
  const ability = (over: Partial<CommanderAbilityView> = {}): CommanderAbilityView => ({
    id: 'sounding',
    label: 'Call the sounding',
    description: 'Every hull in the flight answers at once. Once, and there is no second.',
    available: true,
    spent: false,
    remainingS: 0,
    ...over,
  });

  it('is not rendered at all in a mission that grants none', async () => {
    // The source's rule: "an affordance that could never work is not an
    // affordance with a reason, it is furniture."
    const { rendered } = await panel(missionView());
    try {
      assert.equal(rendered.allByClass('objectives-act').length, 0);
    } finally {
      await rendered.unmount();
    }
  });

  it('rings once when it is available', async () => {
    const { rendered, calls } = await panel(missionView({ ability: ability() }));
    try {
      const button = rendered.byClass('objectives-act-button');
      assert.notEqual((button.props as { disabled?: boolean }).disabled, true);
      await rendered.act(() => {
        (button.props as { onClick?: () => void }).onClick?.();
      });
      assert.equal(calls.rung, 1);
    } finally {
      await rendered.unmount();
    }
  });

  it('dims rather than removes a spent act, and says why it is dead', async () => {
    // §7 again: greyed out *with a reason attached*. What the plateau has
    // already done is part of what the panel is for.
    const { rendered, calls } = await panel(
      missionView({
        ability: ability({ available: false, spent: true, reason: 'rung — there is no second' }),
      })
    );
    try {
      const button = rendered.byClass('objectives-act-button');
      assert.equal((button.props as { disabled?: boolean }).disabled, true);
      assert.match(String(button.props.className), /spent/);
      assert.equal(
        rendered.byClass('objectives-act-reason').props.children,
        'rung — there is no second',
        'the reason replaces the description while the button is dead'
      );
      // Not that clicking it does nothing: this renderer has no event system,
      // so calling `onClick` by hand walks straight past `disabled` the way no
      // browser would. `disabled` being set is the component's whole share of
      // that promise, and it is what is asserted above.
      assert.equal(calls.rung, 0, 'nothing rang from rendering it');
    } finally {
      await rendered.unmount();
    }
  });

  it('reads the description while the act is still to be taken', async () => {
    const live = ability();
    const { rendered } = await panel(missionView({ ability: live }));
    try {
      assert.equal(rendered.byClass('objectives-act-reason').props.children, live.description);
    } finally {
      await rendered.unmount();
    }
  });

  it('counts the act down only while it is running', async () => {
    const quiet = await panel(missionView({ ability: ability({ remainingS: 0 }) }));
    try {
      assert.equal(quiet.rendered.allByClass('objectives-act-running').length, 0);
    } finally {
      await quiet.rendered.unmount();
    }

    const running = await panel(missionView({ ability: ability({ remainingS: 12 }) }));
    try {
      assert.match(
        reads(running.rendered.byClass('objectives-act-running')),
        /ringing · 12s/,
        'whole seconds, as the panel reads it'
      );
    } finally {
      await running.rendered.unmount();
    }
  });
});

describe('the objectives panel: ground that is failing (#2232)', () => {
  const TEXT = 'The dome is groaning. It falls at T+20:00.';
  const met = objective({
    id: 'station',
    text: 'The flight holds at the arch.',
    status: ObjectiveStatus.Met,
    weight: ObjectiveWeight.Optional,
    gloss: 'Hold under the arch until it falls.',
  });
  const kept = objective({
    id: 'silence',
    text: 'The flight stays under twenty.',
    status: ObjectiveStatus.Met,
    form: ObjectiveForm.Rule,
    weight: ObjectiveWeight.Optional,
    gloss: 'Keep every escort under SIG 20.',
  });
  // Asset Recovery's first lift, home: the second is loaded "the same way" as it.
  const counted = objective({
    id: 'asset-114',
    status: ObjectiveStatus.Met,
    gloss: 'Hold your Harvesters on the Working Edge for 120 s each to load.',
  });
  const open = objective({ gloss: 'Order both to the Concourse.' });
  const glosses = (rendered: Rendered) => rendered.allByClass('objectives-gloss').map(reads);

  it('says it verbatim, inside the region that is read out', async () => {
    const { rendered } = await panel(missionView({ complaint: { level: 2, text: TEXT } }));
    try {
      assert.equal(reads(rendered.byClass('objectives-complaint')), TEXT);
      const live = rendered.byClass('objectives-body');
      assert.equal(live.props.role, 'status');
      assert.ok(deepText(live).includes(TEXT));
    } finally {
      await rendered.unmount();
    }
  });

  it('takes its room from a met, optional task’s gloss, and from no row still asking for something', async () => {
    // §2 has every row on screen at once and no scrolling, and §10.5 says whose
    // room this line has. A rule that holds can still be broken, so its gloss stays.
    const objectives = [met, kept, counted, open];
    const failing = await panel(missionView({ objectives, complaint: { level: 1, text: TEXT } }));
    const holding = await panel(missionView({ objectives }));
    try {
      assert.deepEqual(glosses(failing.rendered), [kept.gloss, counted.gloss, open.gloss]);
      assert.deepEqual(glosses(holding.rendered), [
        met.gloss,
        kept.gloss,
        counted.gloss,
        open.gloss,
      ]);
      assert.equal(holding.rendered.allByClass('objectives-complaint').length, 0);
    } finally {
      await failing.rendered.unmount();
      await holding.rendered.unmount();
    }
  });
});

describe('the objectives panel: silence owed', () => {
  it('shows the debt only while it is owed, rounded up to the second the player must pay', async () => {
    // docs/mission-sorrowgate.md §4. A permanent zero would be a number
    // nobody reads, so the row is absent rather than showing one.
    const clear = await panel(missionView({ debtS: 0 }));
    try {
      assert.equal(clear.rendered.allByClass('objectives-debt').length, 0);
    } finally {
      await clear.rendered.unmount();
    }

    const owed = await panel(missionView({ debtS: 3.2 }));
    try {
      assert.match(
        reads(owed.rendered.byClass('objectives-debt')),
        /silence owed · 4s/,
        'ceiling, not rounding — a debt of 3.2s is not paid off by 3 seconds of quiet'
      );
      assert.equal(owed.rendered.allByClass('objectives-debt-note').length, 0);
    } finally {
      await owed.rendered.unmount();
    }
  });

  it('says under the clock what the debt took, where the mission has a line for it (#2612)', async () => {
    // docs/ui-ux.md §10.5: Attendance's rows are about what was heard, so neither can say it.
    const debtNote = 'The dome lends no hearing until all 4 have kept under it.';
    const { rendered } = await panel(missionView({ debtS: 14, debtNote }));
    try {
      const [clock, note] = ['objectives-debt', 'objectives-debt-note'].map((name) =>
        rendered.byClass(name)
      );
      assert.equal(reads(note!), debtNote);
      const lines = clock!.parent!.children;
      assert.equal(lines.indexOf(note!), lines.indexOf(clock!) + 1, 'not under its own clock');
    } finally {
      await rendered.unmount();
    }
  });
});

describe('the objectives panel: a row fits the panel that holds it', () => {
  /**
   * `.objectives-body` measured 340 CSS px in a live client on `main` at
   * `4d87c0a`, holding rows of 356 — 16 px of overflow, which put all three
   * `.objectives-progress` right edges outside the panel and cut every
   * `n of m` the mission was counting with (#752).
   *
   * It is the width to lead with because it is the one that was measured, not
   * because it is any kind of bound — the panel is `min(288px, 32vw /
   * --ui-scale)` unconditionally since #2182 and 46vw over the scale and its
   * type under `@media (max-width: 900px)`, so it is *wider* than 340 at a
   * 900 px viewport and narrower on a large one. The fault does not depend on the number either way: under
   * `content-box` a row overflows its body by the sum of its padding whatever
   * that body measures, and under `border-box` it fits for the same reason.
   * The last test here holds that independence rather than leaving it as an
   * argument.
   */
  const BODY_WIDTH = 340;

  /**
   * Where a row sits, so a descendant rule can be resolved rather than refused.
   *
   * `MissionPanel` renders `section.objectives > div.objectives-body > row`;
   * `GameCanvas` mounts that inside `div.game-under` — the wrapper one `inert`
   * silences for the esc menu (§9.5) — inside `div.game-root`, which carries
   * `--ui-scale`. `.game-under` is easy to leave out and matters: `App.css`
   * already styles a `p` by its wrapper elsewhere, so a chain missing a link
   * would answer such a rule wrongly rather than loudly.
   */
  const ANCESTORS = [
    { tag: 'div', classes: ['game-root'] },
    { tag: 'div', classes: ['game-under'] },
    { tag: 'section', classes: ['objectives'] },
    { tag: 'div', classes: ['objectives-body'] },
  ];

  /** Every row shape a mission can put in the panel, in one view. */
  const shapes = (): MissionView =>
    missionView({
      objectives: [
        // What #752 was measured on: no marker, so a `p`, with a counter in
        // the third column for the overflow to cut.
        objective({ id: 'markerless', progress: { done: 4, of: 3 } }),
        // A marker makes the row a `button`, which the UA boxes the other way.
        objective({ id: 'marker', markerId: CONCOURSE.id, progress: { done: 1, of: 2 } }),
        // A gloss is a second line *inside* the row, so it changes the row's
        // height and must not change its width (§10.5).
        objective({
          id: 'glossed',
          gloss: 'Both tenders, out through the lock.',
          progress: { done: 0, of: 3 },
        }),
        objective({ id: 'met', status: ObjectiveStatus.Met }),
        objective({ id: 'failed', status: ObjectiveStatus.Failed }),
      ],
    });

  /** The tag and classes of every row the panel rendered, in document order. */
  async function rowElements(): Promise<Array<{ tag: string; classes: string[] }>> {
    const { rendered } = await panel(shapes());
    try {
      return rendered.allByClass('objectives-row').map((row) => ({
        tag: String(row.type),
        classes: String((row.props as { className: string }).className).split(/\s+/),
        ancestors: ANCESTORS,
      }));
    } finally {
      await rendered.unmount();
    }
  }

  it('boxes every row shape inside the body, so no progress counter is cut', async () => {
    const rows = await rowElements();
    assert.equal(rows.length, 5, 'all five shapes rendered');

    for (const element of rows) {
      const width = borderBoxWidth({ css: APP_CSS, element, containerContentWidth: BODY_WIDTH });
      assert.ok(
        width <= BODY_WIDTH,
        `a ${element.tag}.${element.classes.join('.')} row is ${width}px in a ${BODY_WIDTH}px body`
      );
    }
  });

  it('boxes the two host tags identically, which is what hid the fault', async () => {
    // The markerless row is a `p` and the marker row is a `button`, and the UA
    // stylesheet gives only the second `border-box`. That is the whole reason
    // #752 survived: the shapes sat side by side in the same panel under the
    // same author CSS, and one of them fitted. They agree now, and a test that
    // only ever rendered a marker row would still have seen nothing.
    const rows = await rowElements();
    const tags = new Set(rows.map((row) => row.tag));
    assert.deepEqual([...tags].sort(), ['button', 'p'], 'both shapes are under test');
    assert.equal(uaBoxSizing('p'), 'content-box');
    assert.equal(uaBoxSizing('button'), 'border-box');

    const widths = new Set(
      rows.map((element) =>
        borderBoxWidth({ css: APP_CSS, element, containerContentWidth: BODY_WIDTH })
      )
    );
    assert.equal(widths.size, 1, `every row shape is one width, got ${[...widths].join(', ')}`);
  });

  it('keeps the counter inside the row, so a row that fits is a counter that fits', async () => {
    // The arithmetic above is about the row. What §10.5 promises is about the
    // number in it — "an objective may say *get both tenders out*" — so this
    // is the step that connects them: the counter is a child of the row and
    // has no width of its own, which is why the row's box is the thing to fix.
    const { rendered } = await panel(shapes());
    try {
      const counters = rendered.allByClass('objectives-progress');
      assert.equal(counters.length, 3, 'three of the five shapes count something');
      for (const counter of counters) {
        assert.equal(
          resolveBox(parseCss(APP_CSS), {
            tag: 'span',
            classes: ['objectives-progress'],
            ancestors: [...ANCESTORS, { tag: 'p', classes: ['objectives-row', 'pending'] }],
          }).width,
          undefined,
          'the counter is sized by its content, so only the row can clip it'
        );
        assert.match(reads(counter), /^\d+(?: of \d+|, \d+ needed)$/);
      }
    } finally {
      await rendered.unmount();
    }
  });

  it('does not depend on the UI scale, at either end of §11’s 75–200%', async () => {
    // §11's scale is applied as `zoom` on `.objectives` as a
    // whole, so the row and the body it sits in are scaled by one factor and
    // the overflow — a difference between two lengths in the same space —
    // scales with them. Two things have to hold for that to be true, and both
    // are read off the stylesheet rather than asserted about it.
    const rules = parseCss(APP_CSS);
    const row = { tag: 'p', classes: ['objectives-row', 'pending'], ancestors: ANCESTORS };

    // One: nothing in the row's own box depends on the scale variable.
    for (const rule of boxRulesFor(rules, row)) {
      for (const [property, value] of rule.declarations) {
        assert.doesNotMatch(
          value,
          /--ui-scale/,
          `${rule.selector} { ${property}: ${value} } would make the row scale twice`
        );
      }
    }

    // Two: no conditional rule puts the row back on `content-box` at some
    // viewport. The panel does narrow under `@media (max-width: 900px)`, and a
    // row that stopped counting its padding there would overflow again.
    const conditional = rulesTargeting(rules, row).filter((rule) => rule.condition !== null);
    for (const rule of conditional) {
      for (const [property, value] of rule.declarations) {
        if (property !== 'box-sizing') continue;
        assert.equal(
          value,
          'border-box',
          `${rule.condition} { ${rule.selector} } re-boxes the row`
        );
      }
    }

    // And the arithmetic itself, at the width that media query brings and at
    // an absurdly narrow one. 46vw of a 900px viewport is 414, and that is the
    // body's content width rather than 414 less the panel's 1px borders:
    // `.objectives` sets no `box-sizing` either, so it is content-box and its
    // border sits outside the width it declares. The live client agreed — the
    // unconditional `min(340px, …)` read back as a body of 340, not 338 — and
    // 288 is that rule's width since #2182.
    for (const containerContentWidth of [BODY_WIDTH, 288, 414, 120]) {
      assert.ok(
        borderBoxWidth({ css: APP_CSS, element: row, containerContentWidth }) <=
          containerContentWidth,
        `a row overflows a ${containerContentWidth}px body`
      );
    }
  });
  it('gives a mission’s own words a track that cannot widen the row', async () => {
    // #752 fitted the row's border box into the body. The grid inside the row
    // is a separate axis and was untouched by it: a `1fr` track's automatic
    // minimum is min-content, so one long unbreakable token in a mission's own
    // sentence sets a floor the middle track cannot shrink under (#760).
    //
    // The row's own box does not move — `width: 100%` and `border-box` pin it.
    // What moves is everything to the right of that track: in a live drive the
    // progress counter's layout box lands outside the panel body, which is a
    // scroll container on both axes (`overflow-y: auto` computes the other to
    // `auto`), so the counter is scrolled out of view rather than drawn past
    // the panel — §2's "invisible rather than absent".
    //
    // Which track to ask about is read off the stylesheet rather than assumed.
    // §10.5 puts the authored sentence and its gloss in one column, and an
    // edit that moved either would move this check with it instead of leaving
    // it guarding a column with nothing in it.
    const rules = parseCss(APP_CSS);
    const rows = await rowElements();
    assert.equal(rows.length, 5, 'all five shapes rendered');

    for (const row of rows) {
      const floors = columnFloors(rules, row);
      const tracks = columnTracks(rules, row);
      for (const authored of ['objectives-text', 'objectives-gloss']) {
        const span = columnSpanOf(
          rules,
          {
            tag: 'span',
            classes: [authored],
            ancestors: [...ANCESTORS, { tag: row.tag, classes: row.classes }],
          },
          tracks.length
        );
        assert.notEqual(span, undefined, `.${authored} is placed in a column of its own`);
        // Since #2182 the reading spans from the status word's track to the
        // row's end. The `auto` tracks it crosses are content-floored, and that
        // is safe only because it also spans a flexible track floored at 0: the
        // grid sizes its other tracks without an item that spans a flexible
        // one, so the token reaches neither the word's track nor the counter's.
        const flexible = (span as number[]).filter((c) =>
          /^minmax\(0,\s*[\d.]+fr\)$/.test(tracks[c - 1]!)
        );
        assert.equal(flexible.length, 1, `.${authored} spans one flexible track floored at 0`);
        assert.equal(
          floors[flexible[0]! - 1]!.kind,
          'definite',
          `a ${row.tag} row puts .${authored} over a track floored by ${JSON.stringify(floors)}`
        );
      }
    }
  });

  it('lets every child of a row shrink to its track, which the track alone does not', async () => {
    // The track's floor and the item's are two floors, and a grid item's
    // automatic minimum is min-content as well — so `minmax(0, 1fr)` on its
    // own still leaves the span inside it refusing to shrink. Both halves or
    // neither, which is the pair `.contact-log-row` carried from when its own
    // columns overran each other until #1893 made it a wrapping flex row.
    //
    // Read off the rendered tree rather than from a list of class names here,
    // because the failure is about whatever the panel actually puts in a row:
    // a child added later with no `min-width` is exactly the regression, and a
    // hand-written list would not see it.
    const rules = parseCss(APP_CSS);
    const { rendered } = await panel(shapes());
    try {
      const rows = rendered.allByClass('objectives-row');
      assert.equal(rows.length, 5, 'all five shapes rendered');

      let checked = 0;
      for (const row of rows) {
        const parent = {
          tag: String(row.type),
          classes: String((row.props as { className: string }).className).split(/\s+/),
        };
        const children = row.children.filter(
          (child): child is ReactTestInstance => typeof child !== 'string'
        );
        assert.ok(children.length >= 2, 'a row is at least a status word and a sentence');

        for (const child of children) {
          const element = {
            tag: String(child.type),
            classes: String((child.props as { className?: string }).className ?? '')
              .split(/\s+/)
              .filter(Boolean),
            ancestors: [...ANCESTORS, parent],
          };
          assert.equal(
            resolveBox(rules, element).minWidth,
            '0',
            `a ${element.tag}.${element.classes.join('.')} in a ${parent.tag} row can push its track`
          );
          checked += 1;
        }
      }
      // An icon and two spans in every row, a gloss in one of the five and a
      // counter in three: the arithmetic is here so that a shape quietly
      // dropping out of `shapes()` fails rather than shrinking what this walks.
      assert.equal(checked, 19, 'every child of every shape was asked');
    } finally {
      await rendered.unmount();
    }
  });

  it('breaks a word a mission authors too long for its cell, so the counter still reads', async () => {
    // The third axis, and #774. The two floors above are about how wide a
    // *box* is, and a word with no break opportunity in it is laid out on one
    // line whatever its box measures — so flooring the track stopped the
    // counter being carried out of the panel and did nothing about its being
    // covered where it sits.
    //
    // Driven in Chromium against this panel's own markup and the shipped
    // sheet, with a 64-character token written into an authored objective: the
    // token's glyphs cover 457 px² of the counter's own glyphs at 100% UI
    // scale, 257 at 75% and 970 at 200%, and 134 px of ink leaves the body's
    // padding edge. All of it goes to zero with the declaration in. Only the
    // rows where the token lands on the counter's *line* are covered — #774's
    // body draws that distinction and it is why the measurement compares ink
    // with ink rather than ink with the counter's box, which is a grid item at
    // `grid-row: 1` and stretches the whole row.
    //
    // Walked off the rendered tree rather than a list of class names, for the
    // reason the test above gives, and every child is classified rather than
    // filtered: a cell added later that this does not recognise fails here
    // instead of being skipped in silence.
    const rules = parseCss(APP_CSS);
    const { rendered } = await panel(shapes());
    try {
      const rows = rendered.allByClass('objectives-row');
      assert.equal(rows.length, 5, 'all five shapes rendered');

      let authored = 0;
      let counters = 0;
      let templated = 0;
      let icons = 0;
      for (const row of rows) {
        const parent = {
          tag: String(row.type),
          classes: String((row.props as { className: string }).className).split(/\s+/),
        };
        for (const child of row.children) {
          if (typeof child === 'string') continue;
          const classes = String((child.props as { className?: string }).className ?? '')
            .split(/\s+/)
            .filter(Boolean);
          const element = { tag: String(child.type), classes, ancestors: [...ANCESTORS, parent] };
          const verdict = wordBreaking(rules, element);

          // The mission's own words, printed verbatim and therefore unbounded.
          if (classes.includes('objectives-text') || classes.includes('objectives-gloss')) {
            assert.equal(
              verdict.kind,
              'permits',
              `a .${classes.join('.')} in a ${parent.tag} row cannot break a token it cannot fit`
            );
            authored += 1;
            continue;
          }

          // The status icon (§10.5, #2182) holds no words to break.
          if (classes.includes('objectives-icon')) {
            icons += 1;
            continue;
          }

          // The counter is the one cell that must *not* break. `4 of 3` split
          // over three lines is the same illegibility one column along, and it
          // is also what lets the third track be `auto` at all.
          if (classes.includes('objectives-progress')) {
            assert.equal(verdict.kind, 'refuses', 'the counter may wrap');
            counters += 1;
            continue;
          }

          // The status word is templated (`STATUS_WORD`). Until #2182 it sat
          // in a `calc(3.2rem * var(--panel-type, 1))` track that shrank above
          // 100% UI scale while the word's `0.58rem` did not. It must not
          // break either, for the counter's reason, and asserting it is what
          // stops this declaration being written on `.objectives-row > *`
          // again: there it reached this cell too and broke `PENDING` into
          // `PENDIN` / `G` from about 119% up, on shipping content with no
          // token in it.
          assert.deepEqual(
            classes,
            ['objectives-status'],
            `unclassified cell .${classes.join('.')}`
          );
          assert.equal(wordBreaking(rules, element).kind, 'refuses', 'the status word may break');
          templated += 1;
        }
      }
      // A sentence in every shape and a gloss in one; a counter in three; a
      // status word in every shape. The arithmetic is here so that a shape
      // quietly dropping out of `shapes()` fails rather than shrinking what
      // this walks.
      assert.deepEqual(
        { authored, counters, templated, icons },
        { authored: 6, counters: 3, templated: 5, icons: 5 }
      );
    } finally {
      await rendered.unmount();
    }
  });
});
