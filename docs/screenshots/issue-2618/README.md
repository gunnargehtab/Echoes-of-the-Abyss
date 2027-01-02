# The Dome — three choices, and each of them lost the picket

Four Submersibles keep a closed trench while a convoy with three guns comes down it. The briefing lets
them sit still, engage, or yield the water. At 20:00 two of them have to be in the trench's mouth.

![After: all four wait 620 m deep while the convoy stands in the trench below, and the row says why](beneath.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `b16ce4f44`. The frames
after add this fix and #2619's. Both saves were earned from Title: the prologue, Attendance and Intake, one
complete and one partial. No debug camera, save edits or privileged orders. A session-only clock held the
server between decisions and ran waits faster, up to 40×. Every simulation step still ran. Times are mission
times. This is an automated playthrough, not a human playtest.

Before the first run I had read the briefing, and knew from other documents that a row at 19:00 asks for two
hulls in the mouth, that the Call sounds from 13:00 to 15:00, and where the Sounder lies.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `3303` | Nothing: [*they are not required to move*](before-the-order.jpg) | Hit at 02:39. Both northern hulls gone at 02:55, all four by 11:02, and nine minutes more to `MISSION LOST` |
| `4404` | *May engage*: [`ENGAGE` and a click](before-silent.jpg) at 02:31 | The two were silent. They never fired, and both were gone by 02:59 |
| `5505` | *Yields the water*: south at 02:31 | Saved, until the convoy's next halt took two at 09:36. [The mouth was asked for](before-asked.jpg) at 19:00, past the convoy. The last two were lost on the way |

Measured headless afterwards:

- A gun reaches 900 m through the water, up as well as across, and does not have to hear what it reaches.
- 600 m deep above the mouth, nobody is hit in 20 minutes.
- All four together by attack-move, not silent, sank the three guns in 54 fights of 54 and kept three or more
  hulls in 51. By a plain order they were all lost in 11 of 14, and so were two alone.
- The Cruiser stopped 85 m short of its berth, behind its own escorts, and its gun covered the lip that the
  stalls send the watch to.

## What changed

No hull or price moved. Three seats of the 17:00 leg did, so that the Cruiser reaches the berth the document gives
it: its escorts stand 150 m off either side and the barge 150 m astern. `the-mouth` begins 250 m further north for
it, 750 m long for 500, and its ring with it.

- **The row says where to be and by when**, [from the first second](the-order.jpg) and
  [for each leg](the-next-order.jpg), and is its own again once the guns are sunk. The briefing gives the
  guns' reach. The stalls call both legs a minute ahead.
- **The mouth is asked for at 17:00**, as the convoy leaves it, and it was at 19:00. Its ring is
  [the lip](in-the-ring.jpg), and it stays on the chart while the row is `OPEN`: wherever four hulls were
  sent in it, in 24 plays, none was shot.
- **The debt's line stands under its clock.** It took the row's place, and the next order with it.
- **A picket with one hull left is read [a minute later](the-last-minute.jpg)**, and no row gives it an order.
- **`ENGAGE` says [`2 of 4 hold fire`](two-silent.jpg)** (#2619). It promised a first shot.

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `3303` | The northern two down to the southern two at 00:20, all four up at 01:06 | Nobody hit. [`MISSION COMPLETE`](complete.jpg) |
| `4404` | All four, not silent, [by `ENGAGE`](in-the-fight.jpg) at 03:06 | Three guns sunk by 04:22, four hulls left, `MISSION COMPLETE` |
| `5505` | All four past the yard, up at 17:05, [back over the convoy](back-over-it.jpg) at 18:37 | `MISSION COMPLETE` |
| `5505` | The same, and not back | [`PARTIAL RESULT`](partial.jpg) |
| `3303` | Nothing | [`MISSION LOST`](lost.jpg) at 11:47 |

Obeyed headless from 42 random places and times, the two lines kept all four every time. After a reload the
Record holds each result, and Shallow's briefing opens.

## After the first review

A review obeyed the lines above to the letter, and four of them still cost the picket (#2627). The frames above
show the words as they were then, and this table its own day's.

| Obeyed as it read | Lost | Now |
| --- | --- | --- |
| *As four hulls and not as two*, from their two seats by one order | Two or more in 17 plays of 20 | The briefing says *gathered beforehand*: [all four at the first seat](review-gathered.jpg) sank the three guns in 40 plays of 40 and lost nobody |
| *Or attack-move at it together*, from 600 m deep after 10:24 | All four in 44 plays of 61 | The fight is offered until 08:30, and nobody in one is called off |
| South at 02:31 and stopped on the way, told nothing until 10:00 | The two, in 12 plays of 24 | [Told at 03:00](review-short.jpg) to go on: 36 plays of 40 kept all four, and four lost one |
| Down into the mouth's ring at 17:00, after waiting 600 m deep on both sides of it | A hull or more in 23 plays of 24: the waiting hulls had stopped the convoy there | [600 m deep, over the mouth](review-over.jpg), and nowhere else: 32 plays, none lost |
| `HOLD`, silent | All four. It promised *fire, go nowhere* | [`holds fire`](review-keys.jpg), as `ENGAGE` says |

Yielded by the new lines, from anywhere in the first 02:40 and with up to 25 s of delay at each, 60 plays of 60
kept all four. Fought from the southern seats between 03:00 and 08:30, the guns were sunk in 40 of 40: nobody was
lost in 24, one hull in 15, and two in one.

Replayed live on them: `5505`, south at 02:31 and stopped short, called on at 03:00, `MISSION COMPLETE` with all
four. `4404`, the southern two up to the northern two at 00:20, by `ENGAGE` at 02:34: three guns sunk by 02:58,
and all four afloat.

## After the second review

A second review played both halves of each line, and two halves were wrong. The frames from here on show the
words as they are now.

| Obeyed as it read | Lost | Now |
| --- | --- | --- |
| *Bring them down, or attack-move with all four*, with the first watch stopped at y 2,000 to 2,600 | Two or more in 34 plays of 39: two arrived, and then two | To [the southern seats](second-seats.jpg), which have a ring, and *attack-move only from there* |
| *Attack-move with every Submersible in the north together*, with the second watch still on its way up | Two or more in 23 of 24 | From 02:10: [*your Submersibles are apart*](second-apart.jpg), and all go back |
| The same, with all four 600 m deep | Two or more in 27 of 30 | [They stay up there](second-above.jpg). Coming down is a dive through the guns |
| *The mouth is attended from its north lip*, said at 19:00 | Every hull sent, in 8 of 8 | *From over its north lip* |
| Nothing, in Lay-by One | Both hulls, in 14 of 14 | The same lines as in the trench beside it |

Read and obeyed headless with up to 25 s of delay at each line, 84 yields of 84 from the seats, the north and the
pocket kept all four. In [240 fights](second-fight.jpg) from the southern seats the guns were sunk 238 times, and
three or more came home in 231.

Replayed live, all three `MISSION COMPLETE`. `5505` stopped short at y 2,400, went to the seats at 03:07 and fought
from there: three left. `4404` sent the second watch up at 01:58, called both back at 02:14 and yielded: all four.
`3303` waited 470 m deep over the northern half from 02:14 to 17:06, and sent two
[over the mouth](second-over.jpg) with the focus raised: all four. The first try drew no ring, because the row is a
rule and the chart rings a kept rule by another field. A test holds that now.

## After the third review

A third review read the lines to pickets of three and to a pair that waits, which the first two had not.

| Obeyed as it read | Lost | Now |
| --- | --- | --- |
| *Attack-move with every Submersible in the north together*, with three there | The picket short of three on 46 days of 63, all lost on ten | [*Three lose a hull in this fight*](third-three.jpg), which the frame has in its older words: south instead, 40 of 40 kept |
| *Keep them no deeper than 600 m*, to a pair above the north, while the other lay in its seats | One of those, on 30 days of 41 that read the next line 25 to 40 s late | From 08:30 [both pairs are spoken to](third-above.jpg): 54 days of 54 whole, never hit |
| *Bring them south*, to the first of four on their way to a fight the row had offered | Nobody. But the page said that no fight is called back | Every such line says that a fight goes on, since a fourth review those of 02:30 to 03:00 and from 09:00 too, and since a fifth one *begun by four* |
| *Bring your northern Submersibles south*, over one that waited 600 m above the north, with three afloat | It dived through the guns: the third hull, and the row, on 20 days of 78 | It asks for those on the seabed: 78 of 78 whole |

Replayed live on them, both on the same save. `5505` kept the first watch 470 m deep over the trench from 01:06 and
sent the second up at 08:33: `MISSION COMPLETE`, all four. `6606` had three half way at 02:32, sent them south, and
attacked from there at 03:12: three guns sunk by 04:12, all four afloat.

What is left is a design call, and it is the owner's: yielding takes two orders in twenty minutes, and the
Call is entered without anybody deciding it
([#2620](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2620)).

## Calls taken

- **The fight is offered to four, from the southern seats, until 08:30.** The other side: to whoever is left, at any
  hour. Three sink the guns and lose a hull, and a fight from above goes down one at a time.
- **A fight begun by four goes on, whatever the row reads.** The other side: call it off at the hour the convoy moves.
  Breaking off is what costs the hulls. Two or three that fire by themselves are sent south: they lose it.
- **The mouth is attended from 600 m deep, over it.** The other side: on its floor, as the document had it. Four hulls
  that wait above can stop the convoy in the mouth itself, and then no part of its floor is safe.
- **Three seats of the convoy's last leg moved.** The other side: leave them, and the Cruiser never reaches the
  berth the document gives it.

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger, Commune | 1–7 all outcomes | — |
| Directorate | 1–3 all outcomes | 4, Shallow |
| Knights | Board only | All seven, starting at Aptitude |

## Related

- [The closure, the guns and the lie](../../mission-the-dome.md)
- [What a silent hull does on an attack-move](../../ui-ux.md)
- [The ground before this one](../issue-2616/README.md)
