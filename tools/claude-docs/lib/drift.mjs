/**
 * Which documents nobody has touched while the code they name moved.
 *
 * Nothing fails when a sentence stops being true, so the weekly `/upkeep` run has
 * to choose what to read. A document names the files it describes in backticks, and
 * git knows how much of each file's history came after the document last changed.
 * That share is the score: a file mostly rewritten since counts for nearly one,
 * and one that has not moved for nothing.
 *
 * A share rather than a count of commits, because a few files are touched by
 * everything: `packages/shared/src/constants.ts` alone put every document that
 * cites it at the top of a plain count.
 *
 * It orders a reading list and proves nothing. A document can score high and be
 * right, and one that names no file scores nothing whatever it says. Nor can it see
 * a busy one, since an edit to any line counts for the whole file. Replayed on the
 * days ten past findings were filed (#1249, #1277, #1367, #1392, #1416, #1469, #1728,
 * #1782, #1940, #1986), it ranked three of the ten documents, at 4th, 15th and 21st.
 * What it finds is the quiet ones, which nobody meets by chance.
 */

const NAMED = /`([\w@./-]+\.\w{1,5})(?::\d+(?:-\d+)?)?`/g;

/**
 * The tracked files a document names: by path, or by the end of a path when only one
 * tracked file has that ending, with or without a line number. Other markdown is left
 * out, since prose citing prose is a link and not a description of code.
 */
export function namedFiles(text, tracked) {
  const paths = new Set(tracked);
  const byEnding = new Map();
  for (const path of tracked) {
    for (let at = path.indexOf('/'); at !== -1; at = path.indexOf('/', at + 1)) {
      const ending = path.slice(at + 1);
      byEnding.set(ending, byEnding.has(ending) ? null : path);
    }
  }
  const named = new Set();
  for (const [, span] of text.matchAll(NAMED)) {
    const path = paths.has(span) ? span : byEnding.get(span);
    if (path && !path.endsWith('.md')) named.add(path);
  }
  return named;
}

/**
 * `history` maps a path to the times it changed, newest first or not. Only a
 * document's last edit counts, wherever in it that edit was.
 */
export function rank(documents, tracked, history) {
  return documents
    .map(({ file, text }) => {
      const last = Math.max(0, ...(history.get(file) ?? []));
      const moved = [...namedFiles(text, tracked)]
        .map((path) => {
          const times = history.get(path) ?? [];
          const since = times.filter((time) => time > last).length;
          return { path, since, share: times.length === 0 ? 0 : since / times.length };
        })
        .filter(({ since }) => since > 0)
        .sort((a, b) => b.share - a.share || a.path.localeCompare(b.path));
      return { file, last, score: moved.reduce((sum, { share }) => sum + share, 0), moved };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));
}

/** `git log --format=@%ct --name-only`, as path to the times it changed. */
export function parseHistory(log) {
  const history = new Map();
  let time = 0;
  for (const line of log.split('\n')) {
    if (line.startsWith('@')) time = Number(line.slice(1));
    else if (line !== '') {
      if (!history.has(line)) history.set(line, []);
      history.get(line).push(time);
    }
  }
  return history;
}
