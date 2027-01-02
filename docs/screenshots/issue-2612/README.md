# Attendance — a watch nobody had to keep

Four listening hulls sit at the edge of a city and wait for something that comes up the trench nine times.
Five heard is enough. Two of the nine are too far off to hear from the seats, and the mission is whether you
send anybody.

![Before: every hull is two kilometres off. The dome stands alone, and the row reads MET 5 of 5, over the words the watch is seated](before-nobody-seated.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `0fd722d17`, and the
frames after add this fix. The save was earned from Title: the prologue and nothing else. No debug camera,
save edits or privileged orders. A session-only clock held the server between decisions and ran waits
faster, up to 40×. Every simulation step still ran. Times are mission times. This is an automated
playthrough, not a human playtest.

Before the first run I had read the briefing. From tests and other documents I knew that a sound counts
once the player's side has a bearing on it, and that the close reads nine entries back.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `3303` | Nothing at all | Seven of nine. The sixth and the eighth went by, and nothing ever said they could not be heard from there. Partial |
| `4404` | Two hulls to the ring at once | Eight. A red `silence owed` stood at the foot of the panel, and nothing said what it was |
| `5505` | And one more on, when the eighth was called "furthest yet" | [Nine, and closed at 15:40](before-nine.jpg), with "so is what it cost" over no cost. The two watches that heard less heard the stalls wake at 17:00 |
| `6606` | All four always under way | Nine, at the cap of the debt. The loudest watch there is, and the best result |

Then, still before reading the script, every hull sent two kilometres off: [five of
nine](before-sufficient.jpg), and *You were sufficient*. The dome had heard them by itself.

## What changed

No hull, rate or arrival moved, and no seat.

- **The dome lends its ears and has none of its own.** What counts is what a hull of the watch heard, as the
  document had it. A watch that leaves the stalls is [lost](lost.jpg).
- **The sixth call says it is past what the seats hear**, [and the row says where to go](the-sixth-called.jpg),
  by when and with how many. It is a button to [the approach](the-approach.jpg), a ring from which both far
  arrivals are heard. Neither stands before the call, because where an arrival will be is not known before it.
- **A missed arrival says so.** [The cycle's row fails](a-gap.jpg) at the first gap, and the other at the fifth.
- **A silence owed says what it took** and how it is paid, [under its own clock](silence-owed.jpg).
- **The watch runs to 18:00 whatever it heard**, so the best one hears [the record read](the-record-read.jpg).
- **The close reads the debt first**: [one was owed](complete.jpg), or [none was](sufficient.jpg).

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `3303` | One hull sent to the ring at the sixth call, and left there | Nine of nine, with a silence owed. `MISSION COMPLETE` at 18:00 |
| `4404` | Nothing at all | Seven, with none owed. `PARTIAL RESULT` |
| `5505` | All four to where the ring will be, at 00:03 | Two. `MISSION LOST` |
| `6606` | The same as `3303`, in Silent Running | Nine of nine, and [no silence owed](no-silence-owed.jpg) |

After a reload the Record keeps all three readings with their entries, and Intake is open after each.

What is left is a design call, and it is the owner's: that last watch. The document says the whole cycle
costs a breach, and a hull sent in silence does not pay one
([#2613](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2613)).

## Calls taken

- **The dome's own hearing counts for nothing.** The other side: let it count, as it did, and the row cannot be lost by
  anybody. The document says *what a hull of the watch heard*.
- **The sixth call's place is shown as the call comes, and not before.** The other side: from the start, which tells
  the player where an arrival will be before anything has been heard of it.
- **A missed arrival fails the cycle's row at once.** The other side: leave it open to the close, over a count that can
  no longer be made.
- **The watch runs to 18:00 whatever it heard.** The other side: close once all nine are in. Then the best watch is the
  only one that never hears the record read.

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger, Commune | 1–7 all outcomes | — |
| Directorate | 1 all outcomes | 2, Intake |
| Knights | Board only | All seven, starting at Aptitude |

## Related

- [The watch, the dome and the nine](../../mission-attendance.md)
- [The Commune's ending](../issue-2610/README.md)
