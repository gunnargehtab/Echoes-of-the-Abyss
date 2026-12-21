/**
 * The selection card's first line — docs/ui-ux.md §9, "The card names a
 * mission's hull".
 *
 * Its own module so a test can hold the line to the section without booting a
 * renderer: the class alone in a skirmish, the mission's name for the hull
 * before the class in a mission that names it, and the rest of a selection
 * counted after either, or the whole of it before a class it shares.
 * Uppercase here, because the card's name is set in capitals (§12.5) and
 * canvas text has no text-transform.
 *
 * The name comes from the server's own-force list (`OwnUnit.callsign`) and is
 * never looked up here: a mission's literal is the server's, and the client
 * names only what it was told is its own.
 */
export function cardTitle(
  className: string,
  callsign: string | undefined,
  selected: number,
  oneClass = false
): string {
  const { name, cls, count } = cardTitleParts(className, callsign, selected, oneClass);
  return name + cls + count;
}

/**
 * The same line in its three parts, so the card can cut the class where the
 * whole will not fit and keep what the line is for (§12.5): `name` is a
 * mission's name with its dot, or a count of one class (`2 × `), `cls` the
 * class, and `count` the rest of a selection (` +2`). Any may be empty but
 * the class.
 */
export function cardTitleParts(
  className: string,
  callsign: string | undefined,
  selected: number,
  oneClass = false
): { name: string; cls: string; count: string } {
  const cls = className.toUpperCase();
  // Several hulls of one class and no name read as a count, as the glass
  // frames draw the card (`2 × CORVETTE`): there is no first to tell apart.
  if (oneClass && callsign === undefined && selected > 1) {
    return { name: `${selected} \u00d7 `, cls, count: '' };
  }
  return {
    name: callsign === undefined ? '' : `${callsign.toUpperCase()} · `,
    cls,
    count: selected > 1 ? ` +${selected - 1}` : '',
  };
}
