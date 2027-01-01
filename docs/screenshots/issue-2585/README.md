# Item Nine — an agenda read out at once, and a question answered before it is asked

Nine items are struck in turn, and the player recognises them. I saw all nine in the first second, as
nine enemies, and could tell none of them from another for twelve minutes.

![Before: 00:00, nothing struck yet, nine tracked contacts and `0 of 9`](agenda.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `e6b4e462e` with
[Prospect's fix](../issue-2581/README.md) on it. The frames after add this one. The save was earned
from Title, to the state that page left. No debug camera, save edits or privileged orders. A
session-only clock held the server between decisions and ran waits faster, up to 60×. Every simulation
step still ran. Times are mission times. This is an automated playthrough, not a human playtest.

Before the first run I had read the briefing, a line of `docs/ui-ux.md` that calls the choice a
record, and six lines of its document that a search for that word turned up.

## Before the script

| Seed | What I did, and expected | What happened |
| --- | --- | --- |
| `1780149141` | Sit still and listen. I expected to hear nine different things | [Nine `TRACKED contact` rows at 00:00](agenda.jpg), gone within the minute. Then one each seventy seconds, [all alike](unnamed.jpg). 9 of 9 and `MISSION COMPLETE` without a key pressed. The card named them |
| `2581222845` | `P` when the Clerk asks | The chair answers in two seconds. Nothing on the key had said so. The barge's card read `HARVESTER`, and its hint offered a field and a throttle |
| `1817130312` | `P` at 00:15 | The chair reads Item Nine in at 00:17. The Clerk opens the session at 00:30, and asks her for the motion at 10:20 |
| `556951478` | One hull off the rail, then all three for the rest | No word. [`MISSION COMPLETE`](gone.jpg), and below the fold of that card `MET` *Hold the flight at the rail* |

## What changed

No length, SIG, item, ending or the choice's two seconds moved.

![After: every item by name, and what the ping does, on its key and in the hint](asked.jpg)

- No sound is heard before its own window opens ([the same second now](opening.jpg)). Six missions
  had this, and a test holds all twenty-nine
  ([#2584](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2584)).
- The log names each item as it is classified. The card names the Chair's barge.
- `PING` carries `reads Item Nine` until it has. A barge with no field on its map is offered none.
- The Clerk opens at 00:00, and does not ask for what is done. Orders say until when to choose.
- With a hull off the rail [the row says so](off.jpg), and so does the card. Nothing is lost by it.

## Replay

| Seed | Route | Result |
| --- | --- | --- |
| `2581222845` | Asked, and answered at 10:26 | *Item Nine is unsealed.* The Record kept it through a reload |
| `2976181950` | The same save, and silence | *The continuance carried.* Both stand in the Record |
| `1817130312` | `P` at 00:15, and off the rail for good | Not asked at 10:20. `MET` *The session runs its length, with the rail unheld.* |

A Corvette sent 600 m west was classified for a second on the way: `1 of 2 s`. The document means it
to be, and the row now says it can happen.

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–7 all outcomes | — |
| Commune, Directorate, Knights | Board only | All seven each, starting at Tend, Attendance and Aptitude |

Resume at Tend, before Descend, from a save with the prologue complete. From Title choose Campaign,
Tab to Sorrowgate, and take the second campaign's first mission.

## Related

- [The sitting, its items and the choice](../../mission-item-nine.md)
- [What a key warns of, and how a sound is named](../../ui-ux.md)
- [A rule held over every mission](../../invariants.md)
