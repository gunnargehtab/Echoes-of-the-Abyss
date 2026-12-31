# Baffle — the road that works

Following the game's own advice lost the plant at the first bend, on every seed I tried. The
right order brought four hulls home. Then I sent them to the Deep Yard, and they opened fire
on it.

![Before: the click on the yard is an attack, drawn as a hostile with a hull bar](shotyard.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 31 December 2026. The frames before are `main` at
`e9337b7a7`. The frames after are this fix with `main` at `44eb58ee0` merged in. Fresh storage:
the prologue, Asset Recovery and Shift Change were earned again from Title, to the state
[Shift Change](../issue-2553/README.md) left. No debug camera, save edits or privileged
orders. A session-only clock held the server between decisions and ran waits faster. Every
simulation step still ran. Before the fix the first fights ran at normal speed; the replays below
ran theirs at 3× to 5×. Times are mission times.
This is an automated playthrough, not a human playtest.

## Before the script

| When | What I expected | What happened |
| --- | --- | --- |
| Briefing | Two stations I can find, named or marked | Two amber squares on the scope. The chart names the yard and nothing else. A click says *Baffle Barge, online*, and not what it does or how far |
| 00:00 | The picket comes to a convoy that waits | It holds its water. Nothing came in 50 s |
| 00:20, seed `806869693` | Guns ahead win the first mouth | On ENGAGE both watch hulls were down by 00:42 and nobody was lost. The [earlier loss](../issue-2562/README.md) was a plain move |
| 01:10–02:37 | A held plant tells me what to do | [One line for two states](heldbefore.jpg): a move that was refused, and a route that resumed by itself when the Cruiser came back |
| 03:08 | *RMB to move together* to the second lay-by | Three hulls parked. The Cruiser went round them into the corridor for 25 s, under fire, and was lost at 04:15 |
| 04:27 | A late ping shows what is ahead | It returned nothing new. Both watches had been tracks since 00:00 |
| 03:21, seed `2937505301` | One order to the middle of the yard's ring | The escorts sank the yard's own plant, 03:35 to 03:57. The barge stayed where it was. Orders and the result said nothing |
| 13:00, same seed | The northern station goes | [It went](station13.jpg): the loss, the mark and the picket's line, all stamped 13:00. No attacker is seen, as written |
| 14:50 | The plant in, two escorts 1 km behind | [Complete, at cost](straggler.jpg), with nobody lost. The order never said the count would not wait |

`packages/backend` agrees on seeds 7, 41 and 755187885. A plain move into the first lay-by loses
the Cruiser and the plant, and at some clicks a Corvette too. ENGAGE there loses nobody. A hull
under way does not fire back. Only four mission documents said that. It is
[a rule](../../systems-combat.md#4-guns--the-floor) now, and this mission says it.

## What changed

Words, the chart, and what one click means. No hull, gun, clock, beat or detection number moved.

![After: the order that fires back, the first station and its reach, and whose sound that is](opening.jpg)

- Orders and the hint bar send the escorts first, on ENGAGE. The plant follows.
- The chart names the next station and rings its 400 m of quiet water. At the
  [south station](southstation.jpg) that ring crosses the plant's own 450 m one, in the same ink.
- The yard's sound is *The Deep Yard* once classified, in the ring's cyan where the watch is red.
  [A click there](yardafter.jpg) moved all four hulls, and nobody fired at it.
- A held plant says whether its [route goes on](heldroute.jpg) or the
  [order must be given again](heldnoroute.jpg).
- The column's order says the plant's arrival ends the mission. Since these frames it also says
  *a station at a time* (below).

Tolerance had the same trap on two markers. They are named too. That mission is not played yet.

## Replay

**By the order**, seed `354026128`. First watch down by 00:30, second by 02:46, no hull lost. The
plant then waited alone at the north station until 06:03, held, because my click had missed its
escort. [All four berthed at 10:07](result.jpg), three of three. The Record kept the reading
through a reload, and Exposure's briefing opened.

**Against it**, seed `1400773091`: all four on one plain move from the south station, with the
second watch alive. I stopped them after 3 s. The plant and a Corvette were gone 6 s later. The
hint had said *no return fire*.

**In one order**, the escorts by ENGAGE straight to the yard. `packages/backend` lost both Corvettes
at all 18 mixes of start time, click and depth tried, and the seed changes nothing. They reach the
second watch 1,450 m ahead of the Cruiser. Seed `1809166703` showed one of them in play. Station by
station the first ring cost nobody, and the second kept all three about half the time. So the order
now says *a station at a time*.

A plant sent in beside its last escort can still cross the line first, by 77 m on seed
`3893332225`. The column is then entered at cost with nobody lost. The order warns of that. Neither
the count nor the fight was changed.

## What still needs ears

At 04:00 the picket's hail can land on a fight. `tools/audio-meter`, 600 ms from the hail after
3 s of settling, loudest 400 ms in LUFS, speech / self / both: calm at SIG 65, −26.0 / −27.8 /
−24.1. With the Cruiser being hit, −26.0 / −20.0 / −19.6. The words stay in the log. Would a
listener know the closure had been announced? No claim about recognition.

The mission can be over in five minutes, before most of its beats. A convoy that waits hears one
line between 01:30 and 13:00. The closure is announced at 04:00 even when both watches are gone.

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–3 all outcomes | 4 Exposure briefing only; 4–7 unplayed |
| Commune, Directorate, Knights | Board only | All seven each, starting at Tend, Attendance and Aptitude |

Resume at Exposure, before Descend: Sorrowgate, Asset Recovery, Shift Change and Baffle complete,
Baffle whole, `fourth-closure-convoy` witnessed, no spent cadre. From Title choose Campaign, Tab to
Sorrowgate, Down four times, Enter.

## Related

- [The writ, the stations and the berth](../../mission-baffle.md)
- [The loss on the same water](../issue-2562/README.md)
- [What a place's sound is on the chart](../../ui-ux.md)
