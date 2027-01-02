# Conclave, the Knights' — an order that came at 13:30, for a place nobody reaches from there

The Knights' fourth mission. At the fourteenth minute a hull stands at each of six formations, while a survey's column
works between them, and the Cruiser does not play the tone.

![After: at 14:00 the panel says who goes now, and from where](fourteen.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 2 January 2027. The frames before are `3544f4179`. The save was earned
from Title: the prologue, Aptitude, Standing Wave and Nineteen, all complete, and a second with one hull lost in
Nineteen. No debug camera, save edits or privileged orders. A session-only clock held the server between decisions and
ran waits up to 8× faster. Every simulation step still ran. Times are mission times. This is an automated
playthrough, not a human playtest.

Before the first run I had read the briefing and written down what I expected: six hulls, one to a voice, a ring for
each, and a row that counts them before fourteen. I knew the ground from Aptitude, and I had seen the names of the six
rows that come at 13:30.

## Before the script

Seed `8101`.

| Time | What I did | What happened |
| --- | --- | --- |
| 00:02 | Read the two orders | [No ring and no name on the chart](before-start.jpg), and one of them forbids something at *one of the six markers* |
| 00:22 | Took all six silent | 30 s of the record were spent at 00:30. No hull of mine had been heard |
| 00:45 | One hull to each of six tall towers, from the speech | |
| 01:26 | | The Cruiser held the tone at the nearest for 19 s of 20. At 20 the day is lost |
| 02:45, 05:05 | | The hulls at the two western voices sunk by the column |
| to 13:20 | Waited to be told | Nothing |
| 13:30 | | [Two rows became nine](before-reveal.jpg), three of them under the panel's foot. The critical one was for the Drone, whose hull was gone |
| 14:30 | | [`MISSION LOST`](before-card.jpg), four of six |

Measured headless afterwards:

- Every natural way of obeying the speech was lost: 32 plays of 32, in four ways.
- A Corvette lives 0.6 to 3.4 s at the Drone, and had to be there at the last moment. No hull alone reaches the Alto: 0 of
  13 bearings.
- The record counted the six formations, which the column has classified from its seats.

## What changed

No hull, hour, reach or tolerance moved.

- **[The six voices are on the panel and the chart from the start](the-start.jpg)**, five as one row and the Drone by
  itself. [The briefing](the-briefing.jpg) reads them so. Who stands in each ring is counted all along, and read from 14:00.
- **A voice is stood by whoever is in its ring between 14:00 and the close**, and no longer at the close alone. The
  document had said both.
- **The panel says where to be and when.** Three rings are safe all day. [The Bass is from 05:50, once the column has gone
  on, and a hull waits for the Drone](the-waiting-place.jpg) out of reach of the guns over it. At 14:00 two run into the
  Alto together, for one alone is sunk on the way.
- **Bramm reads the writ's hours aloud at 00:30**, and the panel's are his.
- **The Cruiser's line says when the tone is playing**, with what is left of it.
- **The record counts the party**, and not the formations.
- **[In the last minute every row is on the screen](the-last-minute.jpg)**, and a voice that is stood joins the others.
- **A right click in a ring is the order into it**, whatever sounds beside it. Obeyed to the letter, two live days ended
  `PARTIAL`. A cutter stands 98 m from the middle of the Alto's ring, and the click was an attack on it.
- A hull lost here sails again in the next mission. Nineteen had just said the opposite of its own, so the line says so.

## Replay

| Seed | What I did | Result |
| --- | --- | --- |
| `8106`, `8110` | Every line as it came, the second on the text as it is now | Six of six by 14:20 in both, with hulls sunk doing it. [`MISSION COMPLETE`](the-card.jpg) |
| `8108` | The same with five hulls, the Third lost in Nineteen | The Alto left alone, as its line says. Five of six at 14:08, one hull sunk. [`PARTIAL RESULT`](five-hulls-card.jpg) |

After a reload the board showed the day as played and The Three open. The Record held its conclusion, and the three
hulls were not entered as spent.

Headless, by a reader who clicks anywhere in a ring:

| Reader | Result |
| --- | --- |
| Acts 2 to 8 s after a line comes | 14 of 16 complete, and two partial: the Alto not reached |
| Acts 8 to 20 s after it | 11 of 16, and five partial |
| Sends one hull to every ring at once, or two to each | 16 of 16. Each line then calls back who is where the column is about to be |
| With five hulls | 10 of 10 partial, on five of six. The Alto takes two |

## Calls taken

- **A voice is stood by a hull that was there in the interval.** The other side: at the close alone, as it was played from
  #1886. That asks for a hull alive where nothing lives three and a half seconds.
- **The hours are read aloud by the survey.** The other side: let the player hear the column come. An ear has where it is
  now, and never where it will be.
- **Five open rows read as one.** The other side: nine rows, and three of them under the foot.
- **The fight is left as it is.** Five Corvettes waiting at the Bass from 02:00 win it, and the speech says nobody will
  ([#2675](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2675), the owner's).

Left to the owner as well: between 01:15 and 14:00 the panel asks for two moves
([#2679](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2679)).

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger, Commune, Directorate | 1–7 | — |
| Knights | Aptitude, Standing Wave, Nineteen, Conclave: complete, partial and lost | The Three |

## Related

- [The hours, the ways in and the rings](../../mission-conclave-chord.md)
- [A click in a ring](../../ui-ux.md), §10.5
- [The mission before this one](../issue-2668/README.md)
