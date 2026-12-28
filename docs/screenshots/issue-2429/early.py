"""In a private copy of the repository, bring the fall of Sorrowgate's arch from T+10:40 to
T+0:30, so that a run of fall.mjs need not wait for it. The copy is never committed.

  python3 docs/screenshots/issue-2429/early.py <the copy>
"""

import sys

missions = f"{sys.argv[1]}/packages/backend/src/sim/missions/"


def edit(name, old, new, times):
    text = open(missions + name).read()
    assert text.count(old) == times, (name, old, text.count(old))
    open(missions + name, "w").write(text.replace(old, new))


# The transit, and everything else the mission does on that tick.
edit("sorrowgate.ts", "T(10, 40)", "T(0, 30)", 15)
# The runtime reads its beats in the order they are written, which is by time until then.
edit(
    "runtime.ts",
    "const beats = this.definition.beats;\n    while",
    "const beats = [...this.definition.beats].sort((a, b) => a.atTick - b.atTick);\n    while",
    1,
)
