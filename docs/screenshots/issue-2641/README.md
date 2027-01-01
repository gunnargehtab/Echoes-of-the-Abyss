# Conclave — the click that shot at a sleeping cohort, and a column asked for too late

Sixteen hulls lie silent on the north terrace at 2,700 m. Across the trench the second cohort sleeps in its cells.
Eight of the sixteen have to be in *The axis*, south of it all, when the calling is counted at 20:00.

![After: two Submersibles sent at a cell lie beside it, silent, and the log calls it by its row](go-there.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `00e4b2aba`. Both saves were earned
from Title: the prologue and the Directorate's first five missions, one save complete and one partial. No debug
camera, save edits or privileged orders. A session-only clock held the server between decisions and ran waits
faster, up to 40×. Every simulation step still ran. Times are mission times. This is an automated playthrough,
not a human playtest.

Before the first run I had read the card and the briefing. From earlier fixes I knew that an array of the player's own
enters two of six cells at the start.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `3303` | Three Submersibles across at 02:04 to hear the cells. At 17:00 a new row; five Choristers and the three to its ring at 17:10 | The three stopped 600 m short and fired on a cell. Eight inside at 19:12. `MISSION COMPLETE` |
| `4404` | *A calling is answered by who crosses*: all sixteen at 00:35, one click on the cell | [Four fired on it](before-firing.jpg) from 01:25 and broke the order. At 12:06 a Sounder took [all four](before-four-lost.jpg). `MISSION COMPLETE`, twelve afloat |
| `5505` | Kept still, read the row at 17:00 for twenty seconds, sent all sixteen, and silenced them again as the fourth row asks | [Four of eight](before-short.jpg) at 20:00, twelve hulls 800 to 1,100 m short. `PARTIAL RESULT` |

Measured headless afterwards:

- A Chorister is 116 to 119 s on the way to the axis awake, and 209 to 212 silent. The row gave 180.
- A right click on a contact is an attack order. The hint line said `RMB move`.
- A Sounder takes only Submersibles, silent or not, in its way or near it. No Chorister was hurt in 25 days.

## What changed

No hull, hour, count or number moved.

- **The cells are nobody to shoot.** An attack order on one is a move to it, at any tier, and the log names it from
  Classification. The rule holds for every sound a mission calls the player's own side's: Baffle's yard was still
  shot at from Bearing.
- **The column's row stands from the first tick** ([the orders](the-orders.jpg)). It says when to go, who, and awake;
  then to go now; then, with eight inside, [to stay](eight-inside.jpg); and from 18:00 that it is too late.
- **From 09:40 [the second row](keep-the-four.jpg) says what is in danger**, and where it is not.
- Korrin says that the sixteen are silent in the second they go silent. Three untrue sentences are true.

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `4404` | The twelve at 17:00, in two clicks | Eight inside at 18:57. [`MISSION COMPLETE`](complete.jpg), sixteen afloat |
| `3303` | One Chorister for the third cell, then a box round *seven* of the twelve, as the row is wider than the screen | 7 of 8, `PARTIAL RESULT`, sixteen afloat |
| `3303` | The same click on the same cell as in `4404` before | They go there silent, SIG 5, and [lie beside it](go-there.jpg) |

Obeyed headless by random clicks with up to 47 s of delay: 32 days of 32 complete with sixteen afloat. After a slip, all
sixteen into the axis early, across to the cells, or awake, it was 28 of 28 complete. In three of those a Submersible in
the middle of the crowd could not leave it
([#2621](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2621)).

The board opens First Arrival after a reload, and the Record holds the day.

What is left is the owner's: the day cannot be lost, and nothing is asked between 02:32 and 17:00
([#2642](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2642)).

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger, Commune | 1–7 all outcomes | — |
| Directorate | 1–6, every outcome that can be reached | 7, First Arrival, and the ending |
| Knights | Board only | All seven, starting at Aptitude |

## Related

- [The calling, the crossing and the axis](../../mission-conclave-attending.md)
- [The mission before this one](../issue-2634/README.md)
