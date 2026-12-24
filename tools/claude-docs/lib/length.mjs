/**
 * How long the prose a session loads unasked is, against the ceiling its reader
 * sets: each `CLAUDE.md`, and each repo-authored skill's `description`.
 *
 * A `CLAUDE.md` is context a session pays for before it reads a line of code:
 * the root file at every start, a nested one on entering its directory.
 * Anthropic's guidance puts the file under 200 lines, because a longer one
 * costs more context and is followed less closely. #899 found the root at 252
 * lines, six more than two days before; nothing measured it, so nothing pushed
 * back. The cap makes a new rule pay for its lines with an old one, or move
 * down into the directory it binds — the trade the root file's layering already
 * asks for.
 *
 * Lines rather than words because lines are the unit the guidance states, and
 * every one of these files wraps prose at the same width, so the two move
 * together.
 */

/** A `CLAUDE.md` must stay under this many lines. */
export const CLAUDE_MD_LINE_LIMIT = 200;

/**
 * A repo-authored skill's `description` may run to this many words (#1186).
 *
 * The description is the one part of a skill every session loads; the body
 * loads only when the skill runs. Its job is choosing: what the skill does and
 * when to reach for it. #1186 found six authored descriptions at 65–111 words,
 * most of the excess a closing sentence on why the skill exists, which helps
 * only once the body is open and belongs there. Sixty leaves room for a scope
 * line and a list of trigger phrases: the design skills sit near forty and say
 * both. Words rather than lines because a description is one line.
 *
 * The cap is also why those six stay six (#1187). Merged under `art-direction`
 * they would save about 180 words a session, but one description would then
 * carry six skills' triggers in sixty words, and "audit this map" or "texture
 * budget" would be the first phrases cut.
 */
export const SKILL_DESCRIPTION_WORD_LIMIT = 60;

/**
 * The rules one unattended change is worked under, from choosing the issue to the
 * merge, and how many words the four files may hold between them.
 *
 * The owner had them cut once, on 25 September, from 15,341 words (`wc -w`) to
 * 7,949. By 24 December they stood at 11,774 again, and nobody had decided that:
 * each addition was a few lines, and none paid for itself. So a new rule pays here
 * as it does in a `CLAUDE.md`, by replacing an old one.
 *
 * One total rather than four, because a rule moves between these files and the
 * reader is the same. What only some runs need goes in a file beside the skill,
 * read when its branch comes up, and is not counted: `LOOK-WORK.md` is one.
 */
export const LOOP_RULES = [
  '.claude/skills/work-issue/SKILL.md',
  '.claude/skills/dev-loop/SKILL.md',
  '.claude/skills/steward/SKILL.md',
  '.claude/agents/loop-critic.md',
];
export const LOOP_RULES_WORD_LIMIT = 9000;

/** Lines in `text`, where a final newline ends a line rather than starting one. */
export function lineCount(text) {
  if (text === '') return 0;
  const lines = text.split('\n');
  return text.endsWith('\n') ? lines.length - 1 : lines.length;
}

/**
 * Words in `text`: whitespace-separated tokens holding a letter or a digit, so
 * a spaced em dash is punctuation rather than a word. `tools/prose-budget`
 * counts GitHub bodies by the same rule.
 */
export function wordCount(text) {
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

/**
 * The `description` in a skill's YAML frontmatter, or null when there is none
 * to read.
 *
 * Every skill here writes it as one plain or quoted line, and that is all this
 * reads. A block scalar (`>` or `|`) or a description folded onto a second line
 * returns null rather than a guess, so a reformat fails the gate loudly instead
 * of measuring a fragment and passing.
 */
export function skillDescription(text) {
  const front = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
  if (front === null) return null;
  const lines = front[1].split('\n');
  const at = lines.findIndex((line) => line.startsWith('description:'));
  if (at === -1) return null;
  const value = lines[at].slice('description:'.length).trim();
  if (value === '' || /^[>|][+-]?$/.test(value)) return null;
  if (/^\s/.test(lines[at + 1] ?? '')) return null;
  const quoted = /^(["'])([\s\S]*)\1$/.exec(value);
  return quoted === null ? value : quoted[2];
}

/**
 * The `CLAUDE.md` files among `documents` at or over `limit` lines, with their
 * counts. Every other gated document is left alone: `CONTRIBUTING.md` and the
 * skills' bodies are read on demand, not loaded into every session.
 */
export function overlongClaudeFiles(documents, limit = CLAUDE_MD_LINE_LIMIT) {
  return documents
    .filter(({ file }) => file === 'CLAUDE.md' || file.endsWith('/CLAUDE.md'))
    .map(({ file, text }) => ({ file, lines: lineCount(text) }))
    .filter(({ lines }) => lines >= limit);
}

/**
 * The skills among `documents` whose description runs past `limit` words, or
 * that has none this can read (`words: null`). Only a skill's own `SKILL.md`
 * is measured, and only the ones `documents` carries: check.mjs passes the
 * repo-authored skills, never the vendored copies, which are read-only.
 */
export function overlongSkillDescriptions(documents, limit = SKILL_DESCRIPTION_WORD_LIMIT) {
  return documents
    .filter(({ file }) => /^\.claude\/skills\/[^/]+\/SKILL\.md$/.test(file))
    .map(({ file, text }) => {
      const description = skillDescription(text);
      return { file, words: description === null ? null : wordCount(description) };
    })
    .filter(({ words }) => words === null || words > limit);
}

/**
 * The words `LOOP_RULES` hold between them, and any of the four that `documents` does
 * not carry: a renamed file would otherwise leave the total and pass.
 */
export function loopRules(documents) {
  const text = new Map(documents.map((document) => [document.file, document.text]));
  return {
    words: LOOP_RULES.reduce((sum, file) => sum + wordCount(text.get(file) ?? ''), 0),
    missing: LOOP_RULES.filter((file) => !text.has(file)),
  };
}

/**
 * A label's `description` in `.github/labels.yml` may run to this many
 * characters: GitHub's own cap, not a style choice.
 *
 * The sync workflow's labeler reports a longer one as an error and still
 * passes, so the label silently keeps whatever GitHub already had. `fable-5.1`
 * ran at 112 characters and never applied; when #1652 renamed it, the rename
 * failed the same way and only the run log said so (#1654). Characters are
 * counted as code points, as GitHub counts them: `automerge`'s 99, an em dash
 * among them, applied.
 */
export const LABEL_DESCRIPTION_CHAR_LIMIT = 100;

/**
 * Each label in a `labels.yml` that states a description, with the description
 * or null when there is none to read.
 *
 * Every entry here is a `- name:` line and two-space keys, the description one
 * plain or quoted line. A block scalar (`>` or `|`) or a description continued
 * onto a deeper-indented line reads as null, as `skillDescription` does, so a
 * reformat fails loudly instead of measuring a fragment. A two-space comment
 * under the key is a sibling, not a continuation.
 */
export function labelDescriptions(text) {
  const lines = text.split('\n');
  const labels = [];
  let name = null;
  lines.forEach((line, at) => {
    const entry = /^- name:\s*(.+?)\s*$/.exec(line);
    if (entry !== null) {
      name = entry[1];
      return;
    }
    if (name === null || !line.startsWith('  description:')) return;
    const value = line.slice('  description:'.length).trim();
    const continued = /^ {3,}\S/.test(lines[at + 1] ?? '');
    if (value === '' || /^[>|][+-]?$/.test(value) || continued) {
      labels.push({ name, description: null });
      return;
    }
    const quoted = /^(["'])([\s\S]*)\1$/.exec(value);
    labels.push({ name, description: quoted === null ? value : quoted[2] });
  });
  return labels;
}

/**
 * The labels in a `labels.yml` whose description runs past `limit`
 * characters, or that has none this can read (`chars: null`).
 */
export function overlongLabelDescriptions(text, limit = LABEL_DESCRIPTION_CHAR_LIMIT) {
  return labelDescriptions(text)
    .map(({ name, description }) => ({
      name,
      chars: description === null ? null : [...description].length,
    }))
    .filter(({ chars }) => chars === null || chars > limit);
}
