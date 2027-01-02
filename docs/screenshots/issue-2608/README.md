# Radicals — a column that gets there without you, and a card that thanks you for it

Four hulls with thirty-three aboard go south through a drowned city on somebody else's clock. Three guns
are yours. The lane passes everything that hunts, by a little.

![Before: no order was given, and the card says you took them, louder than they were, with the guns beside them](before-complete.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `d409eeab2`. The frames
after add this fix. The save was earned from Title: the prologue and the Commune's first five, all
complete. No debug camera, save edits or privileged orders. A session-only clock held the server between
decisions and ran waits faster, up to 40×. Every simulation step still ran. Times are mission times. This
is an automated playthrough, not a human playtest.

Before the first run I had read the briefing. From tests and a search I knew two row names, the SIG
budget, where the hulls start, and that a dive at 09:00 goes between two Hollows.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `3303` | Nothing | `MISSION COMPLETE` at 11:05, every hull whole. The guns never left the Concourse |
| `4404` | Everything, one click in the ring; then the column ordered on every 20 s | The barge in the far water at 06:27. Ordered north again at 06:30, and lost. The row read `OPEN 3 of 4` to [15:00](before-partial.jpg) |
| `5505` | The three guns beside the barge, by hand, all the way | Complete at 11:01. Nothing heard them, and nothing came |
| `6606` | The guns ahead, and one ping | The pack came to the guns and was shot at 02:42. At 04:30 the watch priced it alive, as five |

## What changed

No hull, rate, clock or creature moved.

![After: a hull that is through is left there, and the row says what the lane is](one-through.jpg)

- **The [Orders](opening.jpg) say what the column's own route is for**, and what an order of yours does to
  it: it takes them off it for 30 s. They read *holds them*.
- **Anholt's orders pass by a hull that is through.**
- **A lost hull fails the row**, and the count is read [a minute](minute.jpg) after nobody else can come.
  The frame is from [the review](../issue-2615/README.md): in the first one Anholt spoke from a barge that
  was gone.
- **The watch counts one where there is one**, and prices no pack that is dead.
- **[The card](complete.jpg) says what is so** on a day nobody gave an order.

## Replay

| Seed | What I did | Result |
| --- | --- | --- |
| `3303` | What the row says: nothing | `MISSION COMPLETE` at 11:05, kept in the Record after a reload, and The Second Seeding opened |
| `4404` | The column ordered on every 20 s | Turned back 180 m short by the 06:30 order, the barge lost at 07:12, and the row said so. Three through. `PARTIAL RESULT` at 12:06 |
| `4404` | The barge alone, just after Anholt's own orders | In the far water at 06:26, and left there at 06:30. The colossus its dive had woken took it at 06:53. Partial at 12:04 |
| `4404` | All four, just after Anholt's own orders | All through at 06:26, `MISSION COMPLETE` |

That the mission wins itself is what its document means, and it leaves the guns, the ping and the basin's
rise unused. That is the owner's call
([#2609](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2609)).

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–7 all outcomes | — |
| Commune | Tend to Radicals | The Second Seeding, before Descend |
| Directorate, Knights | Board only | All seven each, starting at Attendance and Aptitude |

## Related

- [The lane, the basin and the count](../../mission-radicals.md)
- [The tide before this one](../issue-2604/README.md)
