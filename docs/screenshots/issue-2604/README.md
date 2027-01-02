# In Writing — sixteen people, and an order that drowned them

Three Harvesters lie in a garden under a dome that hears everything. Three beds hide them, and the beds
die one at a time. The one way out is held, and is empty for three minutes.

![Before: the one order the mission gives by voice, obeyed as it is spoken. All three were gone by 13:15](before-call.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `5fbf1d4dd`. The frames
after add this fix. The save was earned from Title: the prologue and the Commune's first four, all
complete. No debug camera, save edits or privileged orders. A session-only clock held the server between
decisions and ran waits faster, up to 30×. Every simulation step still ran. Times are mission times. This
is an automated playthrough, not a human playtest.

Before the first run I had read the briefing. From tests and other documents I knew the depth every hull
starts at, that eight Directorate hulls stand on the sill, and the map, from Deep Furrow.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `3303` | What the row said at [00:00](before-opening.jpg): all three to the Foot, silent | Lost at 00:36, 00:48 and 00:59. None of my hulls was on the first screen ([#2605](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2605)) |
| `4404` | Nothing, under the beds | The 30 s budget was spent at 00:30, over hulls nobody had moved. Two Harvesters were shot ten seconds before anybody spoke. `MISSION LOST` |
| `5505` | All three under the last bed by 01:40, and up *down the middle* on the watch's word at 12:30 | All three lost by 13:15 |
| `6606` | All three in the throat at 11:50, to be nearer | Lost by 12:50, as the word came |
| `7707` | All three midway between the doorkeepers from 10:00, by guess | Home at 14:40. [`MISSION COMPLETE`](before-result.jpg), *nobody fired at all*, over two scouts and a bed that were shot |

The Orders read *bring all 3 Harvesters to the Foot* from 00:00 to 16:00.

## What changed

No hull, rate or creature changed, and no beat's time. Seven seats and one gun's station moved, and the
document gives the reasons.

![After: what the row says while it is so, and the ring it means](empty.jpg)

- **The Orders go by the hour**: wait in the last bed's ring, [the doorway is coming down](twelve.jpg),
  it is empty and go by [the way up](way-up.jpg), it is held again.
- **It says when it is [too late to set out](too-late.jpg)**, and at 15:00 it [calls back](come-back.jpg)
  whoever went. It had sent them on, into the guns. It called back some that were nearly home as well, and
  since [its review](../issue-2615/README.md) it lets those go on.
- **Two places are ringed**, where a silent hull is heard by nobody and no gun reaches, in a crowd of three.
- **The two Light Scouts live.** No row speaks of them, and they lay under the bed that dies at 12:00.
- **The watch speaks at 12:00**, twenty seconds before the first shot and not ten after it.
- **The budget counts hulls.** It counted the three beds, which the dome holds all day.
- **The last bed dies at 15:00**, by its clock. A gun's station had it in reach at 13:05.
- **Once [one is lost](one-lost.jpg)** the second row says the same to whoever is left, and the count is
  read [a minute](minute.jpg) after nobody else can come.
- **The camera opens on [the player's own hulls](opening.jpg)** (#2605), here and in three later missions.

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `8808` | What each line said | All three whole at the Foot by 14:28. [`MISSION COMPLETE`](complete.jpg) at 16:00, *not one of ours fired at all*. Kept in the Record after a reload, and Radicals opened |
| `8808` | All three straight for the Foot | Lost by 02:03, and read at 03:03 |
| `9909` | One straight for the Foot, the other two by the words | Two home whole, *nine people aboard*, `PARTIAL RESULT` at 15:27 |
| `4747` | All three held until 14:30 and sent then, against the row, and back on its word at 15:01 | `MISSION LOST`, with all three afloat under the last bed |

In the day's own test all three come home whole from five points of both rings, and did from twenty-four
random ones, sent as late as 13:29. The optional budget was spent every time: eight seconds on the Sower's
way past the dome, and the rest on the crossing. That, and three minutes of waiting between each event,
are the owner's call ([#2606](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2606)).

The first review of this fix found four of its own lines sinking Harvesters. The frames after, and the
replay, are on the build that answers it.

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–7 all outcomes | — |
| Commune | Tend to In Writing | Radicals, before Descend |
| Directorate, Knights | Board only | All seven each, starting at Attendance and Aptitude |

## Related

- [The beds, the doorway and the Orders by the hour](../../mission-in-writing.md)
- [Where a launch's travel ends](../../world-map.md)
- [The day before this one, in the same water](../issue-2600/README.md)
