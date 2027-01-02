/**
 * The words a row's status is said in — docs/ui-ux.md §10.5, #1883.
 *
 * One table for the orders panel and the mission's close, because the two read
 * the same row and must not disagree about what it means. The server sends a
 * status and two codes (`ObjectiveForm`, `ObjectiveWeight`); the words are the
 * shell's own, as every other line about the player's own hulls is.
 *
 * Why three vocabularies rather than one: *met* meant *done* on a task, *true
 * right now* on a rule, and *spent* on a budget, and the panel said *met* in
 * success teal for all three. Sorrowgate's silence order read *met* at 0:21, and
 * Exposure's classification budget turned *met* at the moment the survey was
 * recalled.
 */

import {
  ObjectiveForm,
  type BriefingOrder,
  ObjectiveStatus,
  ObjectiveWeight,
  type ObjectiveView,
} from '@echoes/shared';

type Words = Record<ObjectiveStatus, string>;

const TASK: Words = {
  [ObjectiveStatus.Pending]: 'open',
  [ObjectiveStatus.Met]: 'met',
  [ObjectiveStatus.Failed]: 'failed',
};

/**
 * A rule holds now and can stop holding, so *kept*, never *met*. The runtime
 * returns a rule that stopped holding to Pending rather than to Failed, so
 * Pending is *broken* here: a breached silence order read *open* in the first
 * cut of #1883, which is the word for a row nobody has started.
 */
const RULE: Words = {
  [ObjectiveStatus.Pending]: 'broken',
  [ObjectiveStatus.Met]: 'kept',
  [ObjectiveStatus.Failed]: 'broken',
};

/**
 * A budget is something not to spend. *Open* invited the player to fill it, and
 * *met* in teal congratulated them when they had.
 */
const BUDGET: Words = {
  [ObjectiveStatus.Pending]: 'budget',
  [ObjectiveStatus.Met]: 'spent',
  [ObjectiveStatus.Failed]: 'spent',
};

const formOf = (objective: ObjectiveView): ObjectiveForm => objective.form ?? ObjectiveForm.Task;

/**
 * A rule that does not bind just now, and is not met: nobody has broken it, and it is still
 * there to keep (#2587). The close judges it whenever it binds.
 */
const standsDown = (objective: ObjectiveView, closed: boolean): boolean =>
  objective.standsDown === true && !closed && objective.status === ObjectiveStatus.Pending;

/**
 * A task the result counted and nobody finished, on the card of a mission that was lost: it is
 * what lost it, and *open* said it could still be done (#2581).
 */
const lostBy = (objective: ObjectiveView, lost: boolean): boolean =>
  lost &&
  formOf(objective) === ObjectiveForm.Task &&
  objective.status === ObjectiveStatus.Pending &&
  objective.weight !== ObjectiveWeight.Optional;

/**
 * The status word, lower-case; the panel's type sets the case. `closed` is the
 * mission's close, where a row read at the close finally says met or not, and
 * `lost` is whether it closed on a loss.
 */
export function statusWord(objective: ObjectiveView, closed = false, lost = false): string {
  if (lostBy(objective, lost)) return 'failed';
  switch (formOf(objective)) {
    case ObjectiveForm.Rule:
      return standsDown(objective, closed) ? 'open' : RULE[objective.status];
    case ObjectiveForm.Budget:
      return BUDGET[objective.status];
    // A count the document grades in neither direction: named, never judged.
    case ObjectiveForm.Record:
      return 'record';
    // Its hulls may start in the region, so it claims nothing until the close,
    // but for a loss that no close can undo. At the close it is met or it has
    // failed: *open* stood on the card of a mission this row had lost (#2581).
    case ObjectiveForm.Close:
      if (objective.status === ObjectiveStatus.Failed) return 'failed';
      if (closed) return objective.status === ObjectiveStatus.Met ? 'met' : 'failed';
      return objective.watches ? 'at close' : 'open';
    case ObjectiveForm.Task:
      return TASK[objective.status];
  }
}

/**
 * The class a row is drawn in. `met` dims the reading, because a finished task
 * can be skimmed past; `kept` does not, because a rule is still in force; and
 * `spent` warns.
 */
export type StatusClass = 'pending' | 'met' | 'kept' | 'failed' | 'budget' | 'spent' | 'record';

export function statusClass(objective: ObjectiveView, closed = false, lost = false): StatusClass {
  if (lostBy(objective, lost)) return 'failed';
  const form = formOf(objective);
  if (form === ObjectiveForm.Record) return 'record';
  if (form === ObjectiveForm.Budget) {
    return objective.status === ObjectiveStatus.Pending ? 'budget' : 'spent';
  }
  if (form === ObjectiveForm.Close && objective.status !== ObjectiveStatus.Failed) {
    if (!closed) return 'pending';
    return objective.status === ObjectiveStatus.Met ? 'met' : 'failed';
  }
  if (form === ObjectiveForm.Rule) {
    if (standsDown(objective, closed)) return 'pending';
    return objective.status === ObjectiveStatus.Met ? 'kept' : 'failed';
  }
  if (objective.status === ObjectiveStatus.Pending) return 'pending';
  if (objective.status === ObjectiveStatus.Failed) return 'failed';
  return 'met';
}

/**
 * The status icon's shape (§10.5, #2182). A dashed ring while the row is still
 * in play, a ring round a dot once it holds or is done, and a ring crossed once
 * it is lost. It stands at the row's left in the status word's own ink, so a
 * row's state is a shape as well as a word and a colour (§11).
 */
export type StatusMark = 'open' | 'held' | 'lost';

export function statusMark(cls: StatusClass): StatusMark {
  switch (cls) {
    case 'met':
    case 'kept':
      return 'held';
    case 'failed':
    case 'spent':
      return 'lost';
    case 'pending':
    case 'budget':
    case 'record':
      return 'open';
  }
}

/**
 * Whether the row decides the result. Required rows are the plain case and
 * carry no word; a critical row loses the mission when it is missed, and an
 * optional one is read at the close and counted by nothing.
 */
export function weightWord(objective: Pick<ObjectiveView, 'weight'>): string | undefined {
  switch (objective.weight) {
    case ObjectiveWeight.Critical:
      return 'critical';
    case ObjectiveWeight.Optional:
      return 'optional';
    default:
      return undefined;
  }
}

/**
 * The words beside an order on the briefing (docs/ui-ux.md §14, "The orders"):
 * the row's weight, and its form where the form is not an order at all — a
 * budget is something not to spend, and a record is counted and graded by
 * nothing. A task, a rule and a row read at the close are orders as written,
 * and their status words (`statusWord`) describe a running match, which the
 * briefing is not.
 */
export function orderWords(order: BriefingOrder): string[] {
  const words: string[] = [];
  const weight = weightWord(order);
  if (weight !== undefined) words.push(weight);
  if (order.form === ObjectiveForm.Budget) words.push('budget');
  if (order.form === ObjectiveForm.Record) words.push('record');
  return words;
}

/**
 * `3 of 4`, `12, 9 needed`, or `12 of 30 s` on a budget, which the server counts in seconds.
 *
 * Nothing on a named lift. A named receipt is binary: "0 of 1" beside a running
 * cut reads as no work done.
 */
export function progressWords(objective: ObjectiveView): string | undefined {
  if (objective.progress === undefined || objective.lift !== undefined) return undefined;
  const { done, of } = objective.progress;
  const seconds =
    formOf(objective) === ObjectiveForm.Budget || formOf(objective) === ObjectiveForm.Record;
  if (seconds) return `${done} of ${of} s`;
  // A muster asks for fewer than it has, and *12 of 9* is no number of anything (#2616).
  return done > of ? `${done}, ${of} needed` : `${done} of ${of}`;
}
