# What two reviews found in the lines themselves

Two readers who had not written them obeyed the Orders of six missions, and lost hulls.

![Over the furrow: three Corvettes hang 1,530 m above the lip, and the row says so and sends them down](over-it.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027, on saves earned from Title. No debug camera, save
edits or privileged orders. A session-only clock held the server between decisions and ran waits faster, up to
40×. Every simulation step still ran. This is an automated playthrough, not a human playtest. The counts are
headless plays of the same build, by the same clicks a player gives.

## Each line, before and after

| Mission | Obeyed as it read | Now |
| --- | --- | --- |
| [The Second Seeding](../../mission-second-seeding.md) | Three Corvettes sent to the lip's ring crowd each other out of the furrow: 1 of 141 plays sank one, and 8 left one with a fifth of its hull | *To the middle*: 73 plays, none below 392 of 420 |
| | Sent as the sowing began, they hung over the furrow. The row read `MET 3 of 3`, and Teel said that they had come down | [The row says so](over-it.jpg), the same click [takes them down](down-in-it.jpg), and she speaks then. The two frames are two takes |
| | A Sower clicked back into the ring lay bow off and sowed nothing, in 25 returns of 60 | [Sown by the first click](came-back.jpg), 60 of 60 |
| | After 22:00 it asked for 60 s that were not left | [It says that it is too late](too-late.jpg) |
| [Deep Furrow](../../mission-deep-furrow.md) | A day at the mouth too late to sow was told to keep out of the middle, and lay awake in the doorway: 9 plays of 60 lost all three | *Go silent where you are*: 60 plays, none lost. Since #2631 only those not yet past the mouth stay, and any past it go on to the garden, silent |
| | A pair on its way to the furrows was told that it could not reach them. 56 of 57 did | Who is on the way goes on |
| [In Writing](../../mission-in-writing.md) | *Past the way up* sent out a Harvester that still lay there | *Already climbing out past the way up* |
| [Attendance](../../mission-attendance.md) | After three gaps the one open row no longer said where the rest are. It read *the watch is seated* over empty seats | It carries both calls, and reads by who is seated |
| [Intake](../../mission-intake.md) | The muster's warning, obeyed by one click, still lost somebody in 23 plays of 120 | See [its page](../issue-2616/README.md) |

The tests that hold them fail on the build before, `1242eb0a1`: 22 in the backend and two in the client.

## And one that was in every mission

![Before: the text of every panel is highlighted, as if somebody had pressed Ctrl+A](before-text-selected.jpg)

Shift + click is how a hull is added to a selection. The browser answers it by extending the page's own text
selection, and from the third hull every panel turned blue
([#2623](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2623)). [Now it does not](six-in-hand.jpg).

## Related

- [Intake](../issue-2616/README.md) · [Attendance](../issue-2612/README.md) · [The Dome](../issue-2618/README.md)
- [The Orders panel](../../ui-ux.md)
