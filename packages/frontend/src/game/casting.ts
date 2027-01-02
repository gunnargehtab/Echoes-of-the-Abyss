/**
 * Tolerance's one casting, in the shell's words — docs/mission-tolerance.md §3 and §12 (#2576).
 *
 * The server sends it the phases it sends Face Six's lifts (`recovery.ts`). This one is poured
 * where its barge stands and carried to one of two places, so none of that file's places is
 * true of it.
 */
import { ObjectiveStatus, type ObjectiveView, type OwnUnit } from '@echoes/shared';

type Lift = NonNullable<ObjectiveView['lift']>;

/**
 * What became of the casting once it was poured, read off the two rows that would take it:
 * the pour's own is met for good, whatever happens to its barge after.
 */
export type CastingFate = 'carried' | 'set' | 'lost';
export function castingFate(rows: readonly ObjectiveView[]): CastingFate {
  const apertures = rows.filter((row) => row.lift === undefined);
  if (apertures.some((row) => row.status === ObjectiveStatus.Met)) return 'set';
  const gone = (row: ObjectiveView): boolean => row.status === ObjectiveStatus.Failed;
  return apertures.length > 0 && apertures.every(gone) ? 'lost' : 'carried';
}

const LOST = 'Casting lost — the writ closes at T+17:00.';

/** The pour's row, while the casting has a state of its own: §12's second table. */
export function castingGloss(
  lift: Lift,
  fate: CastingFate,
  opening: string | undefined
): string | undefined {
  switch (lift.phase) {
    case 'waiting':
      return opening;
    case 'cutting':
      return `Casting pouring at SIG ${lift.sig} — keep it in the casting yard.`;
    case 'paused':
      return `Pour paused, ${lift.remainingS} s left — it resumes in the casting yard with drive on and Silent Running off.`;
    case 'loaded':
    case 'delivered':
      if (fate === 'lost') return LOST;
      return fate === 'set'
        ? 'Casting set — the yard pours no second one.'
        : "Casting aboard — it seals the root aperture or Sector Vayle's frame, not both.";
    case 'lost':
      return LOST;
  }
}

/** The card's state line. */
export function castingCard(lift: Lift, fate: CastingFate): [string, string] {
  switch (lift.phase) {
    case 'waiting':
      return ['NOT POURED', 'move to the casting yard'];
    case 'cutting':
      return ['POURING', 'see Orders for time'];
    case 'paused':
      return ['PAUSED', `${lift.remainingS} s left to pour`];
    case 'loaded':
    case 'delivered':
      return fate === 'set'
        ? ['SET', 'nothing left to carry']
        : ['ABOARD', 'one casting, one aperture'];
    case 'lost':
      return ['LOST', ''];
  }
}

/**
 * The hint line with the barge in hand. `engage` is the key the attack-move is on, while there is an
 * escort to send ahead and a Draymaw heard to send it at (§12, #2577): the click this line ends on
 * lost the barge to any newcomer who gave it first. It names the two rings and not the animals. A
 * click on one over the shaft lands behind it, which from the north can be under the works' roof.
 */
export function castingHint(
  lift: Lift,
  fate: CastingFate,
  barge: OwnUnit,
  engage: string | null
): string {
  if (lift.phase === 'loaded' || lift.phase === 'delivered') {
    if (fate === 'set') return 'Casting set  ·  Nothing left to carry';
    const first =
      engage === null
        ? ''
        : `Escorts first: select them alone, ${engage}, then the throat's edge or the frame  ·  `;
    return `Casting aboard  ·  ${first}RMB inside the ring at the root aperture or Sector Vayle's frame`;
  }
  if (lift.phase === 'cutting') return 'Casting pouring  ·  Keep it in the casting yard';
  const left = lift.phase === 'paused' ? `Pour paused, ${lift.remainingS} s left` : 'Not poured';
  // Either of the two stops a pour, so the click alone would not start it again.
  return barge.engineOff || barge.silentRunning
    ? `${left}  ·  Needs drive on and Silent Running off  ·  RMB inside the casting yard`
    : `${left}  ·  RMB inside the casting yard to pour`;
}
