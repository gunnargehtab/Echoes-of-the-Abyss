# Shallow — three ways into the corridor, and eleven hulls lost in sixty-five seconds

Eight Choristers, two Submersibles and a Cruiser lie at 340 m, four hundred metres from a closed corridor.
Ten sounds turn on the far side of it. Five have to be heard, and at 19:00 the column has to be on the slope
below.

![After: two Submersibles hold the strip's two ends, five sounds are heard, and the rows say the way home](five-heard.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `29a313e19`. Both saves were
earned from Title: the prologue, Attendance, Intake and The Dome, one complete and one partial. No debug
camera, save edits or privileged orders. A session-only clock held the server between decisions and ran waits
faster, up to 40×. Every simulation step still ran. Times are mission times. This is an automated playthrough,
not a human playtest.

Before the first run I had read the briefing, and knew from other documents that the first row asks for five of
ten, that there is a limit on being classified, and that shallow water costs a Directorate hull its speed and
15 % of its hull.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `3303` | Nothing: the column *is lying quiet* | 0 of 10 heard. [Two more rows](before-the-call.jpg) came at 18:00 and were read at 19:00. `MISSION LOST` |
| `4404` | North, where the briefing puts the sounds: [all eleven, silent, one click](before-north.jpg) at 00:03 | Under fire at 00:19, asked for the first time at 00:37, [the last one sunk](before-none-left.jpg) at 01:04. The day ran on to 19:00 |
| `5505` | Round the guns by the east, then west | Seven lost, three sounds heard. The six Choristers asked for at 18:00 had been spent. `MISSION LOST` |

Nothing had said that the corridor shoots, how far, where a sound is heard from, or that a second half of the
result waits on the slope.

Measured headless afterwards:

- The corridor's guns reach 900 m, silent or not. Five sounds are heard from two places south of it, out of
  every gun, and nowhere near the way the briefing suggests.
- The straight way there is sunk. So is the straight way home in 7 plays of 24.
- On the western slope, where the long way comes down, a pack rises at 17:30. 42 pairs left awake there were
  all bitten.

## What changed

No hull, price, gun or hour moved.

- **The first row says where to go next**, by where the Submersibles are and by the hour: from
  [the seat](the-seat.jpg) to the western slope, to [the rock](the-rock.jpg), to the strip's two ends, and when
  to keep out of them. Each place has its ring.
- **Both rows about the slope are there from 00:00**, in [the briefing](the-orders.jpg) too, and are read at
  the close. Once five are heard they give [the way home](the-west-slope.jpg), and not before.
- **Too late, too few, nobody left**: each is said when it is true, and [a day that nothing can change](north.jpg)
  is read a minute later.
- A reading can ask for two things at once (`also`): on the western slope, and five heard.

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `3303` | Each line as it stood | Five heard at 02:47, home at 04:33, nobody fired on. [`MISSION COMPLETE`](complete.jpg) |
| `4404` | All eleven north again | [`MISSION LOST`](lost.jpg), read at 02:04 |
| `5505` | Never silent again after the first dive: [the third asking](third-asking.jpg) at 02:06. Then both to one end | [Four of five](four-of-five.jpg) by 16:00, and the column home. [*You were sufficient*](sufficient.jpg) |

Obeyed headless by random clicks with up to 25 s of delay, 114 days of 114 were complete with eleven hulls
afloat. With the silence forgotten it was 24 of 24, two of them a hull short. After a reload the Record holds
the day, and Trench Awakening is open.

What is left is a design call, and it is the owner's: after 04:33 nothing is asked until 16:00
([#2632](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2632)).

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger, Commune | 1–7 all outcomes | — |
| Directorate | 1–4 all outcomes | 5, Trench Awakening |
| Knights | Board only | All seven, starting at Aptitude |

## Related

- [The line, the corridor and the strip](../../mission-shallow.md)
- [The mission before this one](../issue-2618/README.md)
