# Deep Furrow — a seed nobody was told about, on ground with no name

Three Harvesters go down a cleft to sow a second furrow. One of them carries the seed. The ground it
sows kills it in seventy-five seconds, and the sowing takes sixty.

![Before: the right hull, doing the right thing, under a card that tells it to leave](before.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `33f7193d0`. The
frames after add this fix. Both saves were earned from Title: the prologue, Tend, Thin Water and
Convocation, one with Convocation complete and one with Tend filed and Convocation lost. No debug
camera, save edits or privileged orders. A session-only clock held the server between decisions and
ran waits faster, up to 40×. Every simulation step still ran. Times are mission times. This is an
automated playthrough, not a human playtest.

Before the first run I had read the briefing. From other documents I knew that the hull that sows
starts loaded, that one click in the ring had lost it in a test of mine, and how deep the floor is.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `4242` | All three, one click in [the only ring](before-opening.jpg) | A Hollow in the wall had all three by 00:46. The row read `OPEN 0 of 1` to 18:00, and two people spoke of hulls sitting in a garden |
| `5150` | The dive at the mouth, then silent down the middle, as the briefing says | Sown at 02:50, by the Harvester I guessed at. In its minute the row read `0 of 1`, and the card *rise or lose the hull*. Complete, on a card that had *people in both* furrows, with all three in one |
| `6001` | The same way down, and the Harvester beside it | 288 hull became 96 on the rock, and nothing said that this one carries no seed |

## What changed

No hull, rate, clock or creature moved. The furrow's ring is the 250 m the sowing counts in, where it
was 400 m.

![After: the row, the card and the strip count the same minute, and the card says what the hull can take](sowing.jpg)

- **The three cards have names**: Sower, Tender Two, Tender Three. The log uses them too.
- **The Orders say [what to do next](opening.jpg)**, by where the Sower is, and the chart rings the
  place: the mouth, then [the garden](garden.jpg), then the rock.
- **The sowing is counted** on the row, the card, the hint and the strip, under the mission's own
  word. It was a *tone*, in one corner.
- **The card puts it beside the hull's seconds.** It also says [what stops it](silent.jpg).
- **The sowing is on the rock.** A sower sent silent from the mouth hung [430 m over it](over-the-rock.jpg)
  and sowed for nothing, under *leave it there*. The row says what starts it, and one click in the ring
  takes the Sower down.
- **A lost Sower fails the row**, and so does [one too worn to last](worn.jpg), which was told to go back
  and was lost 0.2 s short. [A day nothing can change](too-few.jpg) is read a minute later.
- **A day that went home is [asked back by the west wall](asked-back.jpg).** The way it had been taught
  ends between two Hollows from 15:00, and obeying lost all three. Two may go and the worn Sower stay.
- **Nobody speaks of a garden with nobody in it**, and the close is true of the day it reads.

## Replay, on the words alone

| Seed | Save | What I did | Result |
| --- | --- | --- | --- |
| `5150` | Complete | What each line said | The garden at 01:22, sown at 02:45, three afloat. [`MISSION COMPLETE`](complete.jpg) at 18:00. Kept in the Record after a reload, and In Writing opened |
| `4242` | Lost | All three, one click in the furrow's ring | Lost by 00:46, and read at 01:38 |
| `6001` | Lost | Tender Two on the rock, then the Sower in Silent Running | The card said whose it was, and then why nothing ran. Left there, the Sower was lost at 04:07 and the row failed |
| `4242` | Lost | The Sower by that one click, the others by the words | [`PARTIAL RESULT`](partial.jpg) at 16:30, two asleep below |
| `4242` | Complete | The Sower straight to the furrow, sown, home by 06:00, and back by the wall at 15:31 | `MISSION COMPLETE`, the Sower with 40 hull |
| `4242` | Lost | Sown at 02:54, all three home, and two of them back by the wall at 15:31 with the Sower, at 46 hull, left at the Foot | `MISSION COMPLETE`, three afloat |
| `5150` | Complete | The Sower taken off the rock after 9 s | The row failed at 239 hull, with the Sower afloat |

From nine points each of the mouth's ring, the garden's and the west wall's, all three come through whole.
The last three runs, and the frames of them, are on the builds that answer the two reviews.

What is left is a design call, and it is the owner's: after 03:00 nothing is asked until 15:30
([#2601](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2601)).

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–7 all outcomes | — |
| Commune | Tend to Deep Furrow | In Writing, before Descend |
| Directorate, Knights | Board only | All seven each, starting at Attendance and Aptitude |

## Related

- [The sowing, the garden and the Orders](../../mission-deep-furrow.md)
- [A held tone, and a mission's own word for it](../../ui-ux.md)
