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
  then to go now; then, with eight inside, [to stay](eight-inside.jpg); and at the end that it is too late.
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

## After a second review

It obeyed the rows in states the first had not reached. Two failed there:

- **The last two minutes asked for the twelve, or for the four, by how many were at home.** With seven on the way, and
  one Chorister left on the south terrace or one Submersible lost, it went on asking for Choristers that could not come:
  no day won of 32. From 17:45 it asks for [every hull](second-every-hull.jpg), in one click. From ten such states that
  won 88 plays of 88.
- **The second row asked the four to lie silent while the first sent them off awake.** Both obeyed, in that order, made 30
  partial days of 30. Under the first row's *every hull* it asks for the twelve of sixteen, and no more.

Live, seed `6101`: two Submersibles in the trench since 00:42, five Choristers sent at 17:05, every hull at 17:57.
Sixteen inside or near it, `MISSION COMPLETE`, all afloat. The Orders fit with a debt on them too, which they did not by
7 px. This page gave 120 days of 120 here, from a reader that had taken the line of 16:59 for news, sent all twelve
before 17:24, and so never read the line it was there to try.

And two orders are right now that were not. A hull called to a cell while it dives climbs to it. On `H`, an order on a
phantom stands as one on a true return does
([#2666](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2666)).

## After a third review

- **The rows turned back as the last Chorister left.** *Every hull, awake* stood while one was at home. Obeyed, it gave
  way to *the twelve* and *keep the four silent*, over four just sent awake: 10 days of 40 were partial. Korrin calls for
  all of it once now, at 17:40, and both rows go by that to the close.
- **The fourth row asked for SIG 25 over a column that dives at 72.** Kept too, it put the column to sleep on its way, in
  34 days of 80. From 17:00 it says that the way to the axis comes first, and the first row says that the four go over.
- **Too late is told by the Choristers at home**, nine of the twelve at 18:10, and not by thirteen hulls.

By the review's own reader, 2 to 25 s late at every line, all four rows kept, from six states: 110 days of 110 complete,
nobody lost. At 15 to 25 s late every time, 60 of 60.

## Calls taken

| Call | Taken | The other way |
| --- | --- | --- |
| A right click on the player's own side's sound below Classification | A move to it | Its name from Bearing, which gives away a tier. Or a refusal, which says whose it is |
| The column's row | From 00:00 | At 16:00. Or at 17:00 as it was, with *awake* in it |
| The cells' ring | The terrace's east end | Its middle, where an awake Chorister fires at what passes and breaks the order for half a minute |
| From 17:40, with a Chorister at home | Every hull, and it stays so | The twelve, or the four, by who is gone: fewer hulls, and wrong in four states |
| The order of 25, once the calling closes | It gives way, in words | It stands, and costs the column to who keeps it |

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
