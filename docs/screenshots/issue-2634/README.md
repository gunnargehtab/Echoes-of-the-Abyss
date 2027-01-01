# Trench Awakening — the half of the band that is announced as *get clear*

Two Submersibles and six Choristers, a plant, a dome and a grower. 260 Biomass have to be banked. The animals
of the two walls hold 210. What comes up the trench at 10:00 holds the rest.

![After: the row says to keep clear until 14:30, and rings the place where it has stopped](keep-clear.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 1 January 2027. The frames before are `6f0671b6e`. Both saves were
earned from Title: the prologue, Attendance, Intake, The Dome and Shallow, one complete and one partial. No
debug camera, save edits or privileged orders. A session-only clock held the server between decisions and ran
waits faster, up to 40×. Every simulation step still ran. Times are mission times. This is an automated
playthrough, not a human playtest.

Before the first run I had read the briefing. From work on other missions I knew that the row names two walls,
and that Biomass is paid on the kill.

## Before the script

| Seed | What I did | What happened |
| --- | --- | --- |
| `3303` | Both walls, all eight together | 210 at 05:32. The row went on [sending me to two empty walls](before-empty-walls.jpg). [35 s of fire](before-in-vain.jpg) on what came, for nothing. It took the grower, and I shot it there. Complete, 470 |
| `4404` | Both walls at once, four to each | 210 at 02:25. At 10:00 the log said *something is coming — get clear*, and I did. [210 of 260](before-short.jpg) |
| `5505` | Sat still, bought two hulls, pinged | Three and a half minutes of fire for nothing. Complete, 455, and *thirty-five against the band* said over an animal worth 260 |

In none of them was a hull lost, and in none of them did a line say when the animal can be harmed. Measured
headless afterwards:

- No gun harms the first before 14:30, nor the second before 18:30. From then on all eight need about a minute.
- By attack-move they stop at gun range and lose nobody. By a plain move the two heavies come to rest under it.
- All eight at rest north of the grower wear that ground out by 11:08. The animal then pays 195, not 260.

## What changed

No hull, price, gun, animal or hour moved.

- **The row reads by the hour and by the bank.** [The walls are empty](walls-empty.jpg), and what comes, and when
  it can be harmed. Keep clear until 14:30. Then attack-move at it, at the Foundry. Each place has its ring.
- **It does not say that the animal goes to the grower.** That is the mission's turn, at 13:38.
- **A row that guards its grower** is [sent to the walls](the-guard.jpg) at 10:00. One that stayed is told
  [where the rest is](worn-ground.jpg).
- **The second animal** is read only once 260 is banked, and has the hulls [wait north of it](the-second.jpg).
- The other lines say, [in the briefing](the-orders.jpg) too, that a bought hull is not counted and that Biomass
  spent is off the count. Two voices no longer say what is not so.
- After a click on an order's line [the keys work](the-keys.jpg) (#2633).

## Replay, on the words alone

| Seed | What I did | Result |
| --- | --- | --- |
| `3303` | Both walls, kept clear, attacked at 14:32 | 470 at 16:40, eight afloat |
| `6606` | Guarded the grower, went to the west wall at 10:06, then the first and the second | 330, then 590. [`MISSION COMPLETE`](complete.jpg), eight afloat |
| `5505` | Guarded the grower, and stayed under it | Two lost, 195 for the animal. At 16:32 to the west wall: 265 at 18:28. [`MISSION COMPLETE`](complete-short.jpg), six afloat |

After a reload the Record holds all five missions. The Orders fit at every reading. The tests run the same days
headless. A second attempt opens on whole ground (#2637): after a guard's day had worn the yard's to 59, *Again*
and a new descent from the board both opened it at 88.

## After the first review

An outside critic obeyed the rows in states the replay had not reached. Three were wrong:

- **Two Choristers bought with the walls' 210 sent the row back to two empty walls.** It took the bank for the
  walls. It reads by which animals are alive now, [whatever is bought](second-bought.jpg).
- **A guard was told of the second animal, which six Choristers cannot kill by the close.** The line turns as the first
  dies, at 16:11 and not 16:30, and names what is left. Forty seconds late at every line he had ended at 230. Now it is
  265, in four plays of four.
- **Who kept clear at home lay under the animal from 13:38, and lost a heavy hull to the order of 14:30,** in 5 of 12
  homes. From 13:40 the row says to [stand off](second-stand-off.jpg): 0 of 12.

Live, seed `7707`: both walls, two hulls bought, stood off at 13:46, attacked at 14:36. 430 banked, ten afloat,
`MISSION COMPLETE`.

A clicked control no longer wears the focus ring while its keys are the match's. `Tab` brings it back.

## What is left

The mission completes itself without an order, and waits nine minutes between its two halves. Both are in #2635,
for the owner. So is the strip's clock, which goes at this size once Biomass is banked, while the rows name hours
(#2644).
