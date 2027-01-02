# Intake — a warning that named the one place it was safe

Twelve hulls of one year hunt the animals on a trench's walls for their living. At 15:00 something too big to
shoot comes up the trench, straight over the ground the year was mustered on. At 19:00 the ground is asked
whether one of them goes on a roll.

![After: the year stands where it began, in a ring that says to get out of it, and what is coming is on the scope already](the-warning.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `c98a5815f`. The frames
after add this fix. Both saves were earned from Title: the prologue and Attendance, one complete and one
partial. The frames from 15:00 on were taken again with [#2622's](../issue-2622/README.md) corrections, which a
review of this one asked for. No debug camera, save edits or privileged orders. A session-only clock held the server between
decisions and ran waits faster, up to 40×. Every simulation step still ran. Times are mission times. This
is an automated playthrough, not a human playtest.

Before the first run I had read the briefing, and knew from other documents that a Sounder crosses at 16:00
and that the mission closes at 20:00.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `3303` | All twelve by attack-move, down one wall and up the other, and then nothing | The band in at 05:45, nobody scratched. A third row came at 19:00 and I did not know what it was for. Complete |
| `4404` | Four groups of three | The band in at 00:55. At 19:01 I sent the nearest hull as [the row ordered](before-an-order.jpg), and it was 130 m short at 20:00 |
| `5505` | No order at all | *Its line is the bench*, [said the ground](before-warning.jpg), and nothing was called that. [Six of twelve](before-six-lost.jpg) were lost at 17:44, where the mission had put them |

Measured headless afterwards: the thing runs at 1,900 m, the muster's own depth. On the bench's floor a hull is
300 m under it, and is not touched anywhere along its line. It kills at the muster, and it kills a hull that
goes to it anywhere, or that stops in its way to shoot.

## What changed

No hull, creature or price moved.

- **The warning names the muster**, in the water, on the row and on the chart, from 15:00 until it is clear. It
  says to leave by a plain move, because an attack-move stops to shoot. The ring has room for twelve sent to one
  place [just past it](it-crosses.jpg): 36 single clicks and 12 days in threes lost nobody (#2622).
- **At 18:30 it [calls the year back](called-back.jpg)**, for 19:00 (#2622). From either wall nobody can be at the
  ascent in the last minute, and a hunt ends at the walls. Since that frame the line says *to its middle* (#2631):
  from the south of the ring, which lies over the trench, 14 years of 80 could enter nobody. And the hour to be out
  by is 17:00, which a click on the ring's south side needs: one at 17:07 was too late for two hulls.
- **The call is heard at 15:00** (#2503), a minute before the thing moves. It came with it, at 16:00.
- **The finding is asked and not ordered.** [The row](the-finding.jpg) is a `RECORD`. It says what each answer
  files, and [what will be entered](entered.jpg), until the close and no sooner. It was `OPEN`, *Bring 1
  Submersible*, and then `MET`.
- **The hunt's line says how.** Threes by attack-move were never scratched, over ten random hunts. Threes sent
  by a plain order lost up to nine hulls of twelve, because a hull under way holds its fire.
- **`12 of 9` reads `12, 9 needed`**, here and wherever a count has more than it asks for.
- **The card** counts *nine or more*, and no longer says that an idle ground was worked.

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `3303` | Threes by attack-move, at the walls until 18:31, back with one key and one click, one to the ascent | Twelve whole, one entered. [`MISSION COMPLETE`](complete.jpg) |
| `5505` | Nothing but the warning, obeyed with one key and one click, and nobody filed | [`PARTIAL RESULT`](partial.jpg), *None. That is also entered* |
| `4404` | Left [on the line](left-on-the-line.jpg) | `BROKEN 6 of 9` at 17:55, over a row that had said so for three minutes |

What is left is a design call, and it is the owner's: the hunt that should last until 13:40 is over in one or
two minutes ([#2617](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2617)).

## Calls taken

- **The finding is a record that is asked, and not an order.** The other side: keep the order. But it told a player to
  denounce somebody, and then graded it as done.
- **The warning names an hour and a ring wide enough for twelve.** The other side: a later hour with more room. At 17:10
  one click past the ring's south side still lost two hulls.
- **The year is called back at 18:30.** The other side: leave it at the walls, where the hunt is. From there nobody is
  at the ascent in the last minute, and the row is missed by who did everything else.

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger, Commune | 1–7 all outcomes | — |
| Directorate | 1–2 all outcomes | 3, The Dome |
| Knights | Board only | All seven, starting at Aptitude |

## Related

- [The year, the walls and the roll](../../mission-intake.md)
- [The watch before this one](../issue-2612/README.md)
