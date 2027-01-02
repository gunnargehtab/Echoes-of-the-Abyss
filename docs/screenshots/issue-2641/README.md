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
| `4404` | *A calling is answered by who crosses*: all sixteen at 00:35, one click on the cell | Four stopped 600 m short and fired on it from 01:25, which broke the order. [There they lay](before-stopped.jpg) until a Sounder took [all four](before-four-lost.jpg) at 12:06. `MISSION COMPLETE`, twelve afloat |
| `5505` | Kept still, read the row at 17:00 for twenty seconds, sent all sixteen, and silenced them again as the fourth row asks | [Four of eight](before-short.jpg) at 20:00, twelve hulls 800 to 1,100 m short. `PARTIAL RESULT` |

Measured headless afterwards:

- A Chorister is 116 to 119 s on the way to the axis awake, and 209 to 212 silent. The row gave 180.
- A right click on a contact is an attack order. The hint line said `RMB move`.
- A Sounder takes only Submersibles, silent or not, in its way or near it. No Chorister was hurt in 25 days.

## What changed

No hull, hour, count or number moved.

- **The cells are nobody to shoot.** An attack order on one is a move to it, at any tier, and the log names it from
  Classification. The rule holds for every sound a mission calls the player's own side's: Baffle's yard was still
  shot at from Bearing. A torpedo ordered at one is launched as before, since a refusal would show.
- **The column's row stands from the first tick** ([the orders](the-orders.jpg)). It says when to go, who, and awake;
  then to go now; then, with eight inside, [to stay](eight-inside.jpg); and from 18:00 who can still be in time.
- **From 09:40 [the second row](keep-the-four.jpg) says what is in danger**, and where to take it.
- Korrin says that the sixteen are silent in the second they go silent.

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `4404` | The twelve at 17:00, in two clicks | Eight inside at 18:57. [`MISSION COMPLETE`](complete.jpg), sixteen afloat |
| `3303` | One Chorister for the third cell, then a box round *seven* of the twelve, as the row is wider than the screen | 7 of 8, `PARTIAL RESULT`, sixteen afloat |
| `3303` | The same click on the same cell as in `4404` before | They go there silent, SIG 5, and [lie beside it](go-there.jpg) |

Obeyed headless by random clicks with up to 47 s of delay: 32 days of 32 complete with sixteen afloat. After a slip, all
sixteen into the axis early, across to the cells, or awake, it was 28 of 28 complete. In three of those a Submersible in
the middle of the crowd could not leave it
([#2621](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2621)), and was lost.

## After a review

A review played that last slip for 72 days and lost 39 Submersibles in them: the row of 09:40 named the four, and a
reader picked those four out of the parked crowd. It boxed four to seven of the twelve, and the first row closed a day
that the four could still win. Both rows changed, and the frames above show the row of 09:40 and the one with eight
inside as they read before.

| Reader, up to 25 s late | Before | After |
| --- | --- | --- |
| All sixteen across early, then the rows | 39 hulls lost in 72 days | 2 in 60 |
| Four to seven of the twelve sent at 17:00, then the rows | 24 of 24 partial | 24 of 24 complete, none lost |

An order on a cell now leaves a hull on `H` at its post, is not taken over by the attack-move it came from, and climbs out
of the trench to it.

## Calls taken

| Call | Taken | The other way |
| --- | --- | --- |
| A right click on the player's own side's sound below Classification | A move to it | Its name from Bearing, which gives away a tier. Or a refusal, which says whose it is |
| The column's row | From 00:00 | At 16:00. Or at 17:00 as it was, with *awake* in it |
| The cells' ring | The terrace's east end | Its middle, where an awake Chorister fires at what passes and breaks the order for half a minute |
| From 18:00 | Who can still be in time | *Too late* for everybody, and a partial over a winning click |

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
