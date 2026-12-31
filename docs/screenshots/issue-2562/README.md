# Baffle — no escort left

At 01:08 the last escort sank. For another **18:52** the game asked me to
bring it back. There is no yard to build another. The result still said OPEN.

![The last loss in the log, both orders open](gap.png)

Scripted Edge, 1280 × 720, muted, 31 December 2026. Two separate copies of the
[earned Shift Change save](../issue-2553/README.md), Title → Campaign → Baffle.
No debug camera. The opening and fight ran at normal speed. A session-only
clock repeated server updates for the stranded wait. The gap is mission time,
not a human assessment of pacing.

## Before the script

On `34f723d8e`, seed `755187885`, I expected the bottom hull to carry the plant.
At 00:25 I selected it. [Zero cargo and a mining hint](plant.png) made it
look like I needed to load it. I expected the guns to clear the first mouth
and return inside the 450 m ring. At 00:26 I sent just the three escorts south.
The first warning of fire came at 00:33. The Corvettes went at 00:43 and
00:46. After the Cruiser went I tried moving the plant and recalling the
escort. The ring stayed magenta. The [20:00 receipt](end.png) never
distinguished impossible from unfinished.

## Replay

On the #2562 patch, seed `1277124415`, the [plant alone](fixed.png) named
the escort types and range at 00:07. [Shift-clicking the Cruiser](pair.png)
changed the hint to one joint move. I repeated the escort-only mistake.
The last hull went at 00:50. [Both losses were explicit by 01:02](stranded.png).
The [20:00 receipt](receipt.png) agreed. The Record kept the yard loss and
the exchange at cost. Reloading retained the closure scene and I opened
Exposure. The clock stays: the 04:00 challenge matters even on a lost run.

**Simulated separately:** with escorts alive but outside the ring, the plant
was held, not failed. Losing one escort cost only the whole-column objective.
No claim about hearing the missing beat, recognising a station or winning
the exchange. Would a new player know whether to wait for the challenge?

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–2 all outcomes; 3 loss only | Retry Baffle from the clean at-grade save (#2563). Exposure briefing only; 4–7 unplayed |
| Commune, Directorate, Knights | Board only | All seven each, starting at Tend, Attendance and Aptitude |

The alternate save has the first three completions, Baffle lost and
`fourth-closure-convoy` witnessed. Do not overwrite the pre-Baffle save.
The remaining checks, including a live escort recovery, are on #2557 and #2559.

## Related

- [The writ and its two readings](../../mission-baffle.md)
- [Earlier route and save](../issue-2553/README.md)
