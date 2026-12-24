# Nothing eligible: file the next sub-issues off an epic

[`work-issue`](SKILL.md) §4 sends a run here when §3 found nothing to take. The section
numbers below are that file's.

1. Take the oldest open `epic` the owner filed. Read its **linked sub-issues**: that list,
   not the checkbox ticks, records what is filed. Ticks are display, and the loop keeps
   them: tick each box whose linked sub-issue is closed.
2. Walk its unchecked, unfiled boxes in order. Take **up to three** you can scope:
   acceptance criteria, the files or docs each touches, one pull request each. A box that
   needs a scoping call is not a reason to skip it: decide per §7, with the options in the
   new issue's body.
3. Open a normal issue per box: epic constraints restated where they bind, the box it came
   from named, labelled by nature (`enhancement`, `docs`, `infra`, `bug`), **never `epic`**,
   and **unassigned**. Look work is the exception: it takes `look-work` and the owner as
   assignee (`dev-loop`, "Look work").
4. Link each to the epic with the sub-issue API, and put its number on its box, unticked.
   Without the link the next firing files the same box again.
5. **Stop.** Do not work what you filed: the gap to the next firing is a person's window
   to adjust the scope.

Three is a ceiling, not a quota. When no box can be scoped even with a decision, such as a
prose document the design bible has not started, comment on the epic naming the box and end
the run.

In the epic comment, list every open issue you considered and why each was excluded, a line
each. From outside, a correct skip and a broken rule look the same.
