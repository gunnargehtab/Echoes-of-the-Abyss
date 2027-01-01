# Thin Water — two rings under the guns, and a count that closed on the sixth

Ten loaded tenders, two Corvettes that hear for them, and a closed line between them and home. The
Orders ringed two places, and the straight way to either was the same death.

![Before: two tenders out of a Corvette's hearing at the first second, and three red marks unexplained](before.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `862ec1312`. The
frames after add this fix. The save was earned from Title: the prologue, and Tend unfiled. No debug
camera, save edits or privileged orders. A session-only clock held the server between decisions and
ran waits faster, up to 40×. Every simulation step still ran. Times are mission times. This is an
automated playthrough, not a human playtest.

Before the first run I had read the briefing, both ways it can open, and single lines of the
document: an escort of a Cruiser and two Corvettes, and a closure that can strike hulls from the
count.

## Before the script

| Seed | What I did, and expected | What happened |
| --- | --- | --- |
| `598078847` | Everybody in hand, one click on the gate. I expected to be challenged, then shot at | No word at all. Both Corvettes lost by 00:56, the last tender that could move by 01:42. Two stood at the load-out, held, until 14:00. At 01:30, over three hulls: *Ten hulls* |
| `154714015` | The same in Silent Running, with every tender in hearing | SIG 5, and the guns at 01:20 all the same. 13 of 14 gone by 01:48 |
| `1047136321` | Off the chart's red marks: round by the south and west | Nobody in a tender lost. [`MISSION COMPLETE` at 02:45](sixth.jpg), on the sixth, with four more sailing. The card mourned *the ones who didn't* |

Then headless. A click on *The corridor*, which the Orders named as the way, lost the first hull at
00:57. Guns fire at whatever is in reach, heard or not, so quiet does not help here.

## What changed

No gun, hull, speed, price or beat of the corridor's moved.

![After: a third ring, on the way the ground already had](road.jpg)

- **The south road is on the chart and in the Orders.** The watch says at 00:10 how far the guns
  reach, and that there is a way round until the first pass at 06:30. From then it is under guns too,
  and the watch says that as it happens. The Orders say to leave by 05:00.
- **One Corvette starts at the column's head and one at its tail.** Nobody is held at the start, and
  a route of several legs no longer strands the last five.
- **The count waits for whoever can still come.** With six in and the rest unable to move,
  [a row with a clock](lastcall.jpg) says so for a minute, and a Corvette sent back stops it.
- **A column that cannot come is [told so](stranded.jpg)**, and the count is read a minute later. It
  was twelve.
- **The rows say who is at the gate now**, until the count is read. Called back out of it, a column
  is no longer home.
- **All ten can be met**, and then [nobody is mourned](ten.jpg).
- *Ten hulls* is said at 00:30, while there are ten, and *the last of the green* where the green ends.
- **A hull counts where it was sent** once it has come to rest
  ([#2595](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2595)). A click in the gate's
  lower half had parked six of ten past the line. Six more rows in five other missions had the same.

## Replay, on the words alone

| Seed | Route | Result |
| --- | --- | --- |
| `598078847` | One selection, a click in each ring | All ten home at 02:51, nobody lost |
| `1047136321` | Three left behind, the last call at 02:53, and a Corvette back for them | The clock stopped. All ten home at 06:57 |
| `154714015` | The straight click again | Both Corvettes lost at 01:12, every row `FAILED` or `BROKEN`, and `MISSION LOST` at 02:12 |

Two saves stand from here, one with Tend filed and one without.

The guns still open before anyone is challenged, and a column that knows the road is home in three
minutes of fourteen. That is a design call, and it is the owner's:
[#2592](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2592).

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–7 all outcomes | — |
| Commune | Tend, Thin Water | Convocation, before Descend |
| Directorate, Knights | Board only | All seven each, starting at Attendance and Aptitude |

## Related

- [The road, the count and the last call](../../mission-thin-water.md)
- [A hull counts where it was sent, and a count that waits says until when](../../ui-ux.md)
