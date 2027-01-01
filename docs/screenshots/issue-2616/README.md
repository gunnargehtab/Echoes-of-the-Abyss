# Intake — a warning that named the one place it was safe

Twelve hulls of one year hunt the animals on a trench's walls for their living. At 15:00 something too big to
shoot comes up the trench, straight over the ground the year was mustered on. At 19:00 the ground is asked
whether one of them goes on a roll.

![After: the year stands where it began, in a ring that says to get out of it, and what is coming is on the scope already](the-warning.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `c98a5815f`. The frames
after add this fix. Both saves were earned from Title: the prologue and Attendance, one complete and one
partial. No debug camera, save edits or privileged orders. A session-only clock held the server between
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

Measured headless afterwards: on the bench's floor a hull is 300 m under the thing, and is not touched
anywhere along its line. The muster is the only place it kills.

## What changed

No hull, creature or price moved.

- **The warning names the muster**, in the water, on the row and on the chart, from 15:00 until it is clear.
  Hulls stood [just outside the ring](it-crosses.jpg), and anywhere else along the line, all live.
- **The call is heard at 15:00** (#2503), a minute before the thing moves. It came with it, at 16:00.
- **The finding is asked and not ordered.** [The row](the-finding.jpg) is a `RECORD`. It says what each answer
  files, and [what was entered](entered.jpg). It was `OPEN`, *Bring 1 Submersible*, and then `MET`.
- **The hunt's line says how.** Threes by attack-move were never scratched, over ten random hunts. Threes sent
  by a plain order lost up to nine hulls of twelve, because a hull under way holds its fire.
- **`12 of 9` reads `12, 9 needed`**, here and wherever a count has more than it asks for.
- **The card** counts *nine or more*, and no longer says that an idle ground was worked.

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `3303` | Threes by attack-move, out of the ring at 15:02 and back at 18:22, one to the ascent | Twelve whole, one entered. [`MISSION COMPLETE`](complete.jpg) |
| `5505` | Nothing but the warning, obeyed, and nobody filed | [`PARTIAL RESULT`](partial.jpg), *None. That is also entered* |
| `4404` | Left [on the line](left-on-the-line.jpg) | `BROKEN 6 of 9` at 17:55, over a row that had said so for three minutes |

What is left is a design call, and it is the owner's: the hunt that should last until 13:40 is over in one or
two minutes ([#2617](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2617)).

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
