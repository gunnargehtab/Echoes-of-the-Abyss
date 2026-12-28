"""In a private copy of the repository, let a drive say which of the first seat's own hulls or
buildings is lost, and when, so that a loss need not wait three minutes for the sour water. The
copy is never committed.

  python lose.py <the copy>

With LOSE_FILE set for the server, a file of that name holding `Caisson` or `Caisson,Foundry`
takes one living entity of each kind on the next tick, by the match's own reaping: the `Lost`
that reaches the page is a real one. The file is removed as it is read.
"""

import sys

backend = f"{sys.argv[1]}/packages/backend/src/"


def edit(name, old, new):
    text = open(backend + name, newline="").read()
    assert text.count(old) == 1, (name, old, text.count(old))
    open(backend + name, "w", newline="").write(text.replace(old, new))


edit(
    "sim/match.ts",
    "    const alive = this.healthQuery(this.world);\n    for (let i = 0; i < alive.length; i++) {\n",
    """    const alive = this.healthQuery(this.world);
    const fs = process.getBuiltinModule('node:fs');
    const file = process.env.LOSE_FILE;
    if (file !== undefined && globalThis.newestMatch === this && fs.existsSync(file)) {
      const names = fs.readFileSync(file, 'utf8').trim().split(',');
      fs.unlinkSync(file);
      for (const name of names) {
        for (let i = 0; i < alive.length; i++) {
          const eid = alive[i]!;
          if (Owner.slot[eid] !== 0 || Health.hp[eid]! <= 0) continue;
          const kind = hasComponent(this.world, Structure, eid)
            ? StructureKind[Structure.kind[eid]!]
            : hasComponent(this.world, Unit, eid)
              ? UnitKind[Unit.kind[eid]!]
              : undefined;
          if (kind !== name) continue;
          Health.hp[eid] = 0;
          break;
        }
      }
    }
    for (let i = 0; i < alive.length; i++) {
""",
)
# The room of a page that has closed runs on for a while, so only the newest match listens.
edit(
    "sim/match.ts",
    "    this.recorder?.addPlayer(slot, faction);\n",
    "    this.recorder?.addPlayer(slot, faction);\n    globalThis.newestMatch = this;\n",
)
# Several drives on one server: a player's address holds two matches.
edit("rooms/admission.ts", "  ADMISSION.MAX_ROOMS_PER_ADDRESS\n);", "  40\n);")
