# The Attending 4 — Shallow

> The fourth mission of the Directorate campaign ([campaign.md](campaign.md) §6), specified and
> since built. One of the fourteen documents that complete the bible's campaign, written to the
> pattern [mission-sorrowgate.md](mission-sorrowgate.md) sets and the Directorate documents
> continue: everything here is authored — the forces, the water, the beats, the numbers and the
> text — and code transcribes this document, which `shallow.ts` now does; §13 says where the two
> came apart and which side moved.

**Setting:** the Kell Shoulder — a four-kilometre crossing in the Shelf band between Kell Plateau
and Marr, two kilometres of it bare scoured rock, the Consortium's posted corridor across it, and the Kell slope falling
away to 900 m at its southern edge — 214 PC, the tide after Marr rang its bell off-tide
([world-map.md](world-map.md); [mission-thin-water.md](mission-thin-water.md) §1, §11;
[mission-convocation.md](mission-convocation.md) §1, §7; [timeline.md](timeline.md), 205 PC).

**Mission id:** `attending-shallow` — namespaced by campaign after `attending-the-dome`, per
[campaign.md](campaign.md) §1.

**Premise, for the entry that offers it:** *Marr has rung. The plateaus are turning a second
seeding, garden by garden, and a cohort is on the Kell shoulder at three hundred and forty
metres to hear which of them rings next.*

**This is the first mission the Directorate fights on somebody else's ground, and the first in
which the water itself is the opponent.** Every previous Directorate mission was fought in water
the faction was built for — the galleries at 3,000 m, the banding ground at 1,900, the Fourth's
foot at 2,300. This one is fought at three hundred and forty, above the line their physiology
stops at, and its whole argument is that the most feared army in the Rift arrives there at four
fifths and eighty-five per cent and cannot hear the thing it climbed for from anywhere it is
safe. It is also the first Directorate mission built on ground another campaign has already
used — `kell-shoulder`, unchanged, from [mission-thin-water.md](mission-thin-water.md) §11.

---

## 1. What the Shoulder Is

Two garden terraces, four kilometres apart across scoured rock, and a stair down to Mid-Water
at its southern edge. [mission-thin-water.md](mission-thin-water.md) §1 wrote this ground from
the plateau's side: a bare rise too shallow for the trench country's cold and too swept for kelp,
with the Consortium's grid spur crossing it east to west under a posted closure. All of that
still holds. What changes is who is standing on it.

Three facts about this water decide the mission, and none of them is a fence.

**The shoulder is the only Shelf ground in the Rift with no plateau on it.** North of the
corridor is Marr's approach and the Holdfast gate; east is Kell's replanted face; south the rock
falls away to 900 m and keeps falling. So it is the one stair the Directorate can climb without
standing in a garden — which is the entire reason a cohort is up here rather than anywhere else
above four hundred metres, and the entire reason the 205 PC letter is served again by
presence rather than by paper — as it has been, north of the trenches, since the letter itself
([timeline.md](timeline.md)).

**Eighteen carries eighteen here, and so does everything else.** Thin Water's argument was that a
Commune tender's 18 SIG means 9.9 at home in kelp and 18 on this rock, because the shoulder is
Open Water at PF 1.00 and nothing is taken back ([environments.md](environments.md)). That
argument is now turned on a navy that idles at 16 and cruises at 24. A Chorister under way is
classified by a Corvette at 1,363 m and by a Cruiser at 1,605; a Chorister under Silent Running
is a contact to a Corvette at 829 and to a Cruiser at 976, and nothing at all past that. **Every silent figure here is the hull's own, not
the band's ceiling**: `silentRunningSig` places a hull in the 3–8 band by its idle SIG, so a
Chorister runs silent at **4.3**, a submersible at 4.8, a Cruiser at 7.6 and a Corvette at 5.3,
and only a hull idling at 60 reaches the eight. The column does not get quieter by being
Directorate. It gets quieter by being still.

**The thing the column came for sits in kelp north of the corridor, and the only water on this
map below the four-hundred-metre line is the corridor, the vent under-run and the slope.** The
Marr Approach's floor is 280 m and the Holdfast Gate's 260; the corridor's is 420, the
under-run's 620 and the slope's 900. Every metre a Directorate hull can stand on below the line
is inside a posted closure, or over the vents where no garden is heard except under the
corridor's guns, or six hundred metres south of the last water a garden can be heard from. That is the mission, stated as terrain, and §7 does the
arithmetic.

Nobody on the shoulder says any of this. It is the ground the mission stands on.

---

## 2. Whose Hulls the Player Commands

**The player commands a cohort of the 4th Trench Cohort that came up the Kell slope in the
tide's dark and is lying quiet on the shoulder: one Cruiser hull, two Abyssal Submersibles and
eight Choristers, eleven hulls, all of them already above the line when the stalls open.**

Undermarshal Setha Korrin assigns from Sufficiency and is not present, and the briefing says so
in the passive: born at 2,780 m, she cannot survive above 400 m without a pressure suit
([characters.md](characters.md)), and the water this mission is fought in would kill her in it.
The fact is stated once, by the register's habit of describing a person by the water they came
from, and never explained. **Mara Tessen, 4th Trench Cohort, born 2,900 m**
([habitats.md](habitats.md) §6), is the column's voice on the shoulder and does not command.
Ossary is absent and unmentioned — the Cantorate does not attend a shoulder, and there is no
formula at 00:00 for the second time in the campaign ([mission-intake.md](mission-intake.md) §2).
Adze is at the floor, where the campaign keeps them.

**Engine bound, stated so nobody corrects it into a bug.** Three parties and a court slot: the
column on slot 0 (`Faction.Directorate`); the court on slot 1, reserved and empty; the spur's
frame, the corridor escort, the second element and the Holding's column together on slot 2, one
`Faction.Bathyarch` party, with slots 3 to 5 left standing empty so a later split has its
numbering waiting; the Shelf's voices on slot 6, `Faction.Pelagia`, carrying sounds and no hulls.
**The concern is one owner because hostility here is `Owner.slot` and nothing else** (`combat.ts`),
and a prebuilt Sentinel Turret is spawned armed (`world.ts`): four separately owned formations
would have the frame open fire on Rell's escort at tick zero, `frame-turret-east` standing 159 m
from `corridor-corvette-one` and inside its own 700 m gun (§13). Nothing is lost by the collapse,
because beats address **tags** and not owners — the escort's guns and the closure's guns still
answer to different beats: four formations, four sets of beats, one order. The Drift is not a
party. There is no silence order and no lent array: the Commune's hush at the watch-edge is
courtesy rather than an order ([habitats.md](habitats.md) §8), and a mission that enforced it
here would be pricing somebody else's manners as the Directorate's law.

---

## 3. The Column

| Hull | Count | Stats | Why |
| --- | --- | --- | --- |
| Cruiser hull, in Directorate colours — role `ears` | 1 | **SIG 55 idle / 65 under way / +30 firing · HYD 65 · PR-2 · 1,200 HP · 150 at 900 m every 3.75 s · 45 m/s · 130 m** ([units.md](units.md)) | The column's command ears and the only hull it has that reaches past 650 m. Directorate Cruisers are Adze's precedent, not a new roster row ([mission-standing-wave.md](mission-standing-wave.md) §5). It is also the loudest thing the column owns: 55 while merely sitting, against a SIG budget of 24 |
| Abyssal Submersible — role `ears` | 2 | **SIG 22 / 28 / +20 · HYD 85 · PR-3 · 520 HP · 80 at 650 m every 2.7 s · 60 m/s · 95 m** | The best armed ears in the game, and the only hulls on the map that can hold **five** of Marr's six rows at Bearing from one place on the strip — a Chorister standing in the same water holds three (§7). Every row this mission counts is counted by one of these two or by a Chorister standing closer than a Chorister should |
| Chorister — role `cohort` | 8 | **SIG 16 / 24 / +15 · HYD 75 · PR-2 · 200 HP · 20 at 450 m every 1.5 s · 40 m/s · 50 m** | The cohort hull, fielded for the second mission running and for the first time above the line ([mission-the-dome.md](mission-the-dome.md) §3 fielded six at the Fourth's foot; [mission-intake.md](mission-intake.md) §13 put it in the roster and did not field it). Among the slowest combat hulls in the game before the shallows take a fifth of it |

All eleven are armed and seated **already above the line**, on the shoulder at 340 m between the
frame and the Kell face: Choristers at (3350, 2200) to (3700, 2200) in fifty-metre steps,
submersibles at (3400, 2350) and (3650, 2350), the Cruiser at (3525, 2325). Eleven `silent` beats
at tick 0 put every hull under Silent Running, so the mission's first decision is *whether to
stop being quiet* rather than *whether to start*.

**The seat is 1,070 m from the escort's nearest Corvette, and while the column holds still the
corridor does not have it at all.** A silent Chorister there reads 0.66 against that Corvette's
threshold and 0.74 against the escort Cruiser's; the silent Cruiser hull, loudest of the eleven
at 7.6, reads 0.87 and 0.99 — nothing, in every ear on the map, which is what *lying quiet* means
in the model rather than in the prose. The same Chorister merely idle, at 16, reads 2.45 and 2.73
— Bearing and Classification; the Cruiser hull idle at 55 reads 6.29 and 7.17, which is Track,
exact hull and facing. The column that wakes up loud has opened the corridor warden's book on
itself before it has moved a metre, and §9 and §12 are what the book says.

No structures, no production, no reinforcement, no repair. Whatever comes down the slope at the
close is what came up it, minus fifteen per cent.

### What the column does not carry

1. **Active sonar is carried, live, and unlocked** — mission 3 handed it over
   ([mission-the-dome.md](mission-the-dome.md) §3). The mission refuses nothing here and states
   the price instead: SIG 95, a 900 m Tier-4 reveal, and a self-reveal at 2,400 m to HYD 50 and
   3,344 m to HYD 85 ([systems-echo.md](systems-echo.md) §5). No water on this map is below the
   layer's duct — the deepest floor is the slope's 900 m — so the ×0.3 protects nobody and every
   ear on the Shelf hears it, while the column's own ears already hold the escort's Cruiser at
   Track from 2,376 m. The button buys nothing and costs the mission.
2. **Construction is locked** — *nothing is built on somebody else's shoulder.*
3. **Mines and depth charges are locked** — *nothing is left in water the plateaus tend.*
4. **Weapons, torpedoes and noisemakers are live**; §8 prices what firing them costs rather than
   fencing it.

**Silent Running is present, and this is the mission where it is the right button** — which is
the exact inverse of [mission-thin-water.md](mission-thin-water.md) §3, on the same rock, one
campaign over. It costs 45% of a speed that has already lost 20%: a Chorister walks at 40, at 32
above the line, and at 17.6 above the line and silent. That is the mission's whole tempo problem
in one multiplication, and the player is never told which of the two multipliers is which.

---

## 4. Altitude, as a Cost

The system this mission teaches, per [campaign.md](campaign.md) §2: one system, introduced in
the first three minutes, load-bearing by the last five. The system is the **Directorate's
shallow-water penalty** — the faction's own weakness, handed to the player as arithmetic — and
it lands in four movements.

**1. The line is at four hundred, and it is the same line the depth bands are drawn on.** The
penalty tests `depthBandFor() === Shelf` rather than a hard 400, so moving the band moves the
penalty with it (`constants.ts`, `DIRECTORATE_SHALLOW`; `echo.ts`, `inDirectorateShallows`). The
Shoulder's floor is 340 m, the Marr Approach's 280, the Holdfast Gate's 260. Only the corridor
at 420 m, the vent under-run at 620 and the slope at 900 are under it. **A Directorate hull that drops to the posted
closure's floor is not shallow any more: a Chorister in it walks at forty again, against
thirty-two on the rock above** — the mission's most uncomfortable single fact, and it belongs to
the concern. What the corridor gives back is the speed and only the speed, the bleed being
finished by 00:20 and not refunded on leaving: eight metres a second, bought with a descent at
SIG 72 ([systems-depth.md](systems-depth.md) §2) and with the second asking.

**2. Speed × 0.8, and it follows the hull rather than the map** (`movement.ts`). It stacks
multiplicatively with Silent Running, so the roster reads:

| Hull | Rated | Above the line | Above the line, silent |
| --- | --- | --- | --- |
| Chorister | 40 m/s | **32** | **17.6** |
| Abyssal Submersible | 60 m/s | **48** | **26.4** |
| Cruiser hull | 45 m/s | **36** | 19.8 |

A Consortium Corvette crosses the shoulder at eighty-five and pays nothing while a Chorister
crosses it at thirty-two, and no order the player can give closes that gap.

**3. Fifteen in a hundred, once, and it is running before the player has done anything.** The
hull half is a bleed with a floor, not a debuff: 0.75% of maximum hull per second — derived as
`(1 − 0.85) / 20`, so retuning the twenty seconds retunes the rate and nothing else — clamped at
85%, unhealable, and not refunded on leaving (`pressure.ts`). Every hull is above the line at
tick zero, so:

| Hull | Full | At 00:20, and thereafter |
| --- | --- | --- |
| Chorister | 200 | **170** |
| Abyssal Submersible | 520 | **442** |
| Cruiser hull | 1,200 | **1,020** |
| The column entire | 3,840 | **3,264** |

Twenty seconds after the stalls open, every bar in the panel has a segment that will not come
back and the player has given no order. That is the mission's introduction, and it takes no beat
to deliver.

**4. And the line is also an acoustic fact.** From the Kell Slope, the ground the
column is asked back to, the best any of the ten rows at SIG 12 can do — swept over the whole
withdrawal region, not read off one standing — is **1.03 to a submersible and 0.91 to a
Chorister**, Contact and nothing against 1.50 for Bearing (§7). The column cannot go down to
the slope and listen, and the vent under-run, the other low ground, holds three of Marr's rows at
most, under the corridor's guns. It has to stay up and pay, which is why the withdrawal in §8 is a separate objective from
the transcript.

### The SIG budget

**SIG budget: 24 — one Chorister under way, and the figure is the hull's own cruise number.** A
ceiling ([campaign.md](campaign.md) §10), and the tightest the campaign has authored since
Attendance's 8. It says something exact about the column: **the Cruiser hull idles at 55**, more
than twice the budget, so the budget is the mission saying that the ears travel silent and the
loudest the column may be is one cohort hull moving. A column that crosses at cruise is not
breaking a rule; it is standing at Classification in front of a corridor warden with a book, and
§9 tables the book. The mission is playtested against the player who exceeds it, which here means
one who walks west at 32 instead of 17.6 because the clock is short. From the seat that hull is
already Track to the escort Cruiser, so the second asking is thirty seconds behind the
first order rather than five minutes behind it.

---

## 5. The Parties

| Party | Force | Posture |
| --- | --- | --- |
| **The column, 4th Trench Cohort** — the player | 8 Choristers (`cohort`), 2 Abyssal Submersibles and 1 Cruiser hull (`ears`) | Already above the line, silent, listening. Not asked to be anywhere in particular and asked to come back under it |
| The court | Nothing. Slot 1, reserved and empty | The ledger's other end (`types.ts`, `courtSlot`), unused: this mission has no silence order |
| The spur's frame | 2 Sentinel Turrets, prebuilt | Thin Water's tension frame, left armed on a tensioned spur. Loud at nothing, listening at everything |
| The corridor escort | 1 Cruiser, 2 Corvettes | Corridor Warden Anse Rell's, Klaxon posture, walking the closure. Not hunting, and audible for four minutes before it is anywhere |
| The second element | 2 Corvettes | The closure, on its own clock. Idling at the corridor's western gate, sweeping east from 14:00 |
| The Holding's column | 2 Cruisers, 3 Corvettes | At the wall's gate under Silent Running, a smudge all tide, and moved by nothing but the third asking |
| The Shelf's voices | Ten attendable emitters and two bells | Gardens turning a question, and two plateaus ringing off-tide. Nobody's asset |
| The Drift | 2 Draymaws up the slope's west end from 17:30 | Thin Water's own pack, at Thin Water's own points |

**The frame is Thin Water's frame, seated where `thinWater.ts` seats it**: `frame-turret-west` at
(1850, 1500) and `frame-turret-east` at (2150, 1500), both at 380 m over the spur's 420 — SIG 12
idle and +30 firing, HYD 55, 1,000 HP, 50 damage at 700 m every 2.25 s. A Sentinel Turret
*listens*: it holds a cruising Chorister at Bearing out to 1,990 m and a silent one out to 683,
and its gun fires on what is in range, heard or not ([systems-combat.md](systems-combat.md) §4), so
**seven hundred metres either side of the frame is a turret's water.** Nobody has taken them
down, because nobody takes a closure down.

**The escort is Rell's escort**, standing off the frame's east, two hundred metres short of
where Thin Water's Cruiser ended its tide at (2600, 1500): `corridor-cruiser` (2400, 1500),
`corridor-corvette-one` (2300, 1450), `corridor-corvette-two` (2500, 1550), all at 400 m, with
authored legs west to x 1,200 at 05:00, back at 09:00, east to x 2,750 at 13:00 and back at
16:00. **It never goes below y 1,750** — Rell
discharges a closure at the closure's edge and does not hunt anybody down a slope, which is the
restraint [mission-thin-water.md](mission-thin-water.md) §5 gave him and the reason §8's
withdrawal is survivable. **The second element idles at the corridor's western gate** —
`element-one` (300, 1400) and `element-two` (300, 1550) at 400 m, Thin Water's own west-end
coordinates — and moves east to x 2,500 at 14:00 and x 4,500 at 16:30. It is not hunting; it is
closing a corridor at the end of a tide, exactly as it did the last time this rock was fought
over, and it is why the column's clock ends when it does.

**The Holding's column stands at the wall's gate**, in the shoulder's north-west strip between
Marr's outer rows and the spur: `holding-cruiser-a` (125, 1050), `holding-cruiser-b` (125, 1200),
`holding-corvette-a` (250, 1100), `holding-corvette-b` (375, 1050), `holding-corvette-c`
(375, 1200), all at 340 m and all seated under Silent Running at 00:00. A Cruiser silent at 7.6
is Contact to a submersible on the strip from 1,638 m and a smudge all tide. **It is moved by exactly one
thing, and that thing is the third asking** (§9).

**Naming follows [culture.md](culture.md) §4.** Setha Korrin and Mara Tessen carry
given-plus-cohort-line. **Corridor Warden Anse Rell** has no hyphen — he has not been elevated
and will not be — and speaks three times, all three procedure. The watch at Kell's edge and the
stalls have functions rather than names, which is the register.

**Nobody is stupid and nobody is cruel** ([campaign.md](campaign.md) §2, rule 1). Rell is running
a posted closure with an unidentified formation inside it and a book written for salvage poachers;
the plateaus are turning a question and would rather the water were told; and the Directorate has
come to hear a decision about itself and has no way to ask for it, because asking is the one thing
this faction does not do.

---

## 6. The Rows, and the Bells

**Ten sounds are attendable and two are not, and which is which is the whole design.**

Marr rang off-tide last tide ([mission-convocation.md](mission-convocation.md) §1, §9). This tide
the question is travelling: the rows are being walked, garden by garden, and a walked row is a
low, plural, moving sound at **SIG 12** — Convocation's own figure, and the one the concern's own
Corvettes could hear and could not read ([mission-convocation.md](mission-convocation.md) §7).
Ten of those are authored here, all at 12, all sustained (`periodTicks === onTicks`, 20 s), all
`hp: 5000`, all on the Shelf's voices' party.

| Sound | Where | Depth | SIG | Window | Attendable |
| --- | --- | --- | --- | --- | --- |
| `marr-row-one` … `marr-row-six` | (250, 500) (575, 500) (900, 500) (1225, 500) (1550, 500) (1875, 500) | 260 m | 12 | 01:00 → 16:00 | **Yes** |
| `gate-row-one` … `gate-row-four` | (375, 125) (625, 125) (875, 125) (1125, 125) | 250 m | 12 | 10:00 → 13:00 | **Yes** |
| `bell-kell` | (4400, 2000), in the Kell face | 290 m | 70 | 06:00 → 06:20 | No |
| `bell-teel` | (2875, 125), the shoulder's north edge | 280 m | 70 | 11:00 → 11:20 | No |

**The readings.** Marr's six enter as *"Entered: Marr's [first…sixth] outer row, at twelve, at the
pace of a turning. Whether it is Marr's own question or a neighbour's carried in is not entered,
because the sound does not say."*, and gap as *"Not entered: the [ordinal] row."* The Holdfast's
four enter as *"Entered: the Holdfast, turning it, at twelve. The plateau's own gate, and the
stalls had to stand in the concern's corridor to hear it."*, and gap as *"Not entered: the
Holdfast. The corridor was not stood in, or not long enough."*

Every one of those sentences is worded to be true under all three of Convocation's outcomes: a
plateau that closed its count is turning a neighbour's question, a plateau still turning is
turning its own, and a plateau that was held is being asked again. **The sound does not say
which, and neither does the record** — the register doing the work the continuity needs, rather
than this mission choosing an outcome for somebody else's campaign.

**The bells are not attendable, and the withholding is the mechanism.** An emitter with no
`reading` cannot be counted by `attend` (`types.ts`, `MissionEmitter.reading`;
`missions.test.ts`, the attend bound), so the two loudest things on the map are worth exactly
nothing to the count. At SIG 70 through the real paths, Kell's bell is Bearing to a Chorister on
the strip (3,503 m, ratio 1.84) and Track to a submersible over the slope's middle (2,043 m,
6.81), falling to Classification at x 1,000 (3,482 m, 2.87) and Bearing at the slope's western end; Teel's is
Classification on the strip (2,622 m, 3.68) and Classification over the slope's middle (2,652 m,
3.86). **They are heard everywhere and entered nowhere, by design**: a bell is punctuation the
count does not need, and a transcript that could be filled by standing still under a bell would
not be a transcript.

Kell's bell is rung by a plateau that lost two hundred people to somebody else's containment
order in 197 PC ([world-map.md](world-map.md); [timeline.md](timeline.md)). The stalls enter it
as not entered, in one sentence, and move on.

---

## 7. What Is Heard

**A question, at twelve, from the wrong side of a closure.** The shoulder is the quietest ground
the campaign has put a Directorate hull on and the least forgiving, because at PF 1.00 the
arithmetic is unhedged in both directions.

Detection is `SIG × PF × HYD ÷ 7.35 × (100/d)^1.6` against the tier multipliers, PF being the
path mean over the terrain grid (`echo.ts`; `terrain.ts`, `pathPropagation`; `constants.ts`,
`PROPAGATION_MODEL`). The whole map lies above the thermocline's duct — the deepest floor is the
slope's 900 m against a duct top of 1,100 — so the pair factor is 1.00 everywhere and the layer
is not a lever here.

**What the column hears.**

- **The escort, from the first tick.** The Cruiser idling at the frame at 55 reads **10.34** to a
  submersible at the seat, 1,312 m off — Track, exact hull and facing; in open water a submersible
  holds that Cruiser at Contact from 5,652 m and Track from 2,376. The column knows exactly what
  is in the corridor before it moves, which is why this mission can be about a decision.
- **The frame and the gate.** The turrets idle at 12 and are Bearing to a submersible at the seat
  (1,512 m, 1.66); the closure's two Corvettes read 1.03 and 1.05 from 3,200 m. The column hears
  every gun it must not walk into.
- **The rows.** From the seat, nothing: the nearest of Marr's six reads 0.82 to a submersible
  2,398 m away, under the 1.00 that is Contact. **The transcript has to be walked to**, Intake's
  lesson on a different axis ([mission-intake.md](mission-intake.md) §3).

**What the concern hears, and where the listening ground therefore is.** A row is at Bearing to a
Chorister from y ≤ 1,900 and to a submersible from y ≤ 2,050 — a hundred and fifty metres of
usable water south of a corridor whose southern edge is y 1,750, and three hundred for the ears.
Row six is the exception: the Vent Under-run's west edge lies beneath it and draws its two lines
north, to y 1,863 and y 1,924 (§11). That sliver, to y 2,000, is `the-strip`, and it is
overlooked from both ends. The gate's column is measured to
`element-two` at (300, 1550), the nearer of the closure's two Corvettes, because a hull is held by
the ear that hears it first:

| A silent Chorister at 4.3, on y 1,850 | The closure's gate, at its nearer Corvette | The western turret | The escort at the frame |
| --- | --- | --- | --- |
| x 375 | **Track** (4.84), 309 m | nothing (0.42) | nothing (0.30) |
| x 650 | **Classification** (2.56), 461 m | nothing (0.57) | nothing (0.38) |
| x 900 | Contact (1.40), 671 m | nothing (0.80), 1,012 m | nothing (0.48) |
| x 1,225 | nothing (0.77) | Contact (1.39), **716 m** | nothing (0.69) |
| x 1,550 | nothing (0.50) | **Classification** (2.81), 461 m — inside the gun | Contact (1.10) |

**The band that is quiet in both directions runs from x 659 to x 1,244, and it is five hundred and
eighty-five metres wide.** West of x 659 the closure's gate holds a silent hull at Classification,
and thirty cumulative seconds of that is the second asking. East of x 1,244 the western turret has
it inside seven hundred metres, which is a gun's reach rather than a hearing. Between those two
lines a silent hull is Bearing to the gate out to x 870 and Contact out to x 1,073, and the turret
has it at Contact from x 1,043 — so **no metre of the band is heard by nothing at all**, and what
the band buys is Contact rather than silence. Nothing in it reads the escort at the frame, and from
x 757, as far east as the nearer Corvette's 550 m gun reaches, it is outside every gun.

**And two stations inside that band each hold five rows at once.** From (900, 1850) a submersible
holds rows one to five at Bearing — 1.55, 1.75, 1.83, 1.75, 1.55, the outer two at 1,498 m each —
and from (1225, 1850) it holds rows two to six at the same five figures, the geometry being
symmetric about whichever row it stands under. Either station is `the-transcript`'s five on its
own; both, 325 m and twelve silent seconds apart, are six. A silent submersible is louder
than the Chorister the table is measured on, 4.8 against 4.3, and is Bearing at both: 1.56 to the
gate from the first and 1.55 to the western turret from the second. A Chorister in the same water holds
three, which is the argument for bringing the ears up the slope.

**And the sixth row is the one that costs.** A Chorister directly beneath `marr-row-six`, at
(1875, 1850), holds it at 1.62 — and stands 351 m from the western turret, at Classification,
inside a 700 m gun. The mission never says not to. It prints the distance.
The Chorister's water is the Vent Under-run's west edge, which enters the turret's path to it — a
path mean of 0.725, against 1.000 from (1550, 1850) — but not its path to the row, 0.850 as under
the other five.

**The under-run is a route, not a hide.** Thermal Vein at PF 0.45 and 620 m of floor, lying
*below* the corridor's middle: a silent Chorister at (2250, 2400) reads **0.53** to the Corvette
886 m away at the frame's east — nothing, through a path mean of 0.59. It is Thin Water's *the
quiet way is the deep way* inherited by the navy that sentence was written against, and it is
1,277 m and seventy-three silent seconds off the Cruiser's seat. **And unheard is not out of
reach**: a hundred metres north, at (2250, 2300), the same hull is still heard by nothing and is
843 m from the escort Cruiser's 900 m gun, which fires on it ([systems-combat.md](systems-combat.md) §4).

**And the slope carries at 1.6**, so the column is heard arriving and heard leaving. No hazard
event, no second Drift species, no Sounder: the discipline is Attendance's, kept on noisier
ground, and nothing is in this water that is not the corridor's, the gardens', or the column's
own.

---

## 8. The Objective

**Listen to the Shelf from above the line, and be under it when the tide turns.**

Five objective rows, three of them terminal, stated as the format carries them (`types.ts`):

| Objective | Text | Predicate | Terminal |
| --- | --- | --- | --- |
| `the-transcript` | *The Shelf is listened to. Five of ten is sufficiency. The Undermarshalcy does not round up.* | `{ kind: 'attend', count: 5 }` | **Yes.** Monotone; revealed from 00:00 |
| `the-slope` | *The column is under the line at the tide's turn. Six of eight on the slope is a column.* | `{ kind: 'extract', role: 'cohort', region: 'kell-slope', count: 6 }` | **Yes.** From 00:00, read at the close (`standing`), `markerId: 'slope'` |
| `the-ears` | *Two of three ears on the slope.* | `{ kind: 'extract', role: 'ears', region: 'kell-slope', count: 2 }` | **Yes.** From 00:00, read at the close (`standing`), `markerId: 'slope'` |
| `the-record` | *What is heard of the column is entered by the concern, and read later, elsewhere.* | `{ kind: 'tolerance', ticks: 3600, tier: ResolutionTier.Classification }` | No. Read out, never ranked |
| `the-whole` | *Eight of ten, and the Holdfast among them.* | `{ kind: 'attend', count: 8 }` | No. Read out, never ranked |

**`the-transcript` is five of ten and §7's submersible holds all five from one standing.**
`attend` is monotone — an emitter resolved at Tier 2 while sounding is banked for the rest of the
match (`runtime.ts`) — so the transcript is a *walk*, not a vigil: 2,302 m from the seat, a
hundred and thirty-one seconds silent, a few seconds standing, and back. The mission is tuned
against a player who does not know that yet.

**So the row tells it, by the place and by the hour** (#2626). Until then the one thing said was that the
sounds are north of the corridor, and the first playthrough went there: one click for all eleven, silent,
at 00:03, and the last was sunk at 01:04. The escort's Cruiser had opened fire at 00:19, two hundred metres
south of the closure's edge, and Rell asked for the first time eighteen seconds later.

- **Each line names the hull it orders by where that hull is**: in the strip, on the rock, north of the closure.
  The two are often in two places. A line to *the Submersibles* was an order to both, and it took one from the
  seat straight to the rock, and one that was home already back to the strip, under the corridor's guns. Where the
  two are apart, whoever is under a gun comes first, and then the one behind. They are counted by class: the
  Cruiser is a third ear, and a pair it went along with was read by where the Cruiser lay.
- **From the seat** it sends the two Submersibles and nobody else, to the western slope. One click straight to
  the strip passes under the Cruiser and both frame turrets, and sinks them. The way round is a dive of 560 m,
  which ends their silence, so it asks for that again at once: awake along the slope they were classified for
  forty-six seconds, and silent at the end of the dive for sixteen to twenty-eight. One that is still short of
  the slope has a line of its own, at every hour it can be in time.
- **From the western slope** it sends them up to the rock south of the strip, silent, and not to the strip. An awake
  hull walks twice as fast and climbs no faster, so its way straight up takes the low ground by the vents, under
  the western turret. By the rock no gun reaches a hull, silent or awake. But an awake one is classified on the
  way, and that is what brings the third asking later, with a listener in the closure.
- **From the rock** it sends one of them to each end of the strip. Anywhere in the west end's ring one holds
  Marr's first row, anywhere in the east end's the second to the fifth, and together that is five. One hull holds
  all five as well, §7's way, but only from a circle of 25 m round one point, which is a place to be told of and
  not to click on. So one that is alone, or ahead of one that is too late, holds four in either end and the fifth
  in the other. Both rings lie 40 m and more clear of the closure. Its floor is 80 m deeper than the rock south of
  it, so a click over its edge is no short step: the way goes back down and round by the same vents.
- **From 04:00 to 09:15** it keeps them in the rock's ring, 1,096 m from where the escort stands over the strip. Who
  is on the rock and not in the ring is called into it: most of that rock is in the escort's reach.
- **Once the third asking is made** the escort stands there at any hour, until its next leg takes it off. Made
  before 09:00, that is 09:00. Made before 13:00, it is 13:00. Made before 16:00, it is 16:00, when the rows stop too:
  then the strip is closed to the end, and the row says that. Made after that, by the nine who dive as they come down
  from 16:00, it is the close: then `the-ears` has one that is under it go and one over the rows stay. So the rows ask
  when it was made (`onceFired`).
- **Who is under the escort then is called out, awake, by one line for both places**: from the strip and the rock
  short of its ring to that ring, and from the closure and near the rows to the ring over them. The first gun is in
  reach 14 s after the asking and has fired by 32 s. Straight to the rock, from either end of the strip, a hull is
  whole 18 s late. Out of the closure it is whole 6 s late, hit 12 s late and afloat 18 s late, by either way. 24 s
  late it was sunk in 12 plays of 24 by the north, and in 7 of 8 by the strip's west end, the way it was. One on the
  rock east of that ring has a line of its own after that one, and goes down to the western slope: along to the ring
  it was under the escort's Cruiser all the way, and sunk 14 times of 14 from where one that lay still was not.
- **One that is north of the corridor goes to the rows, and is not called back to hear them from the strip.** From
  the ring over them all ten are heard, and no gun of the corridor reaches it from anywhere one stands, at any hour,
  asked or not. So that is where the row has it wait, and where five are heard. The way home is from there as well, by
  the strip's east end: straight to that from beside the rows, a hull passes the gate's Corvettes or the western turret.
  So one beside that way is spoken to before one in it, and both go to the ring first: *over the rows, or south of them*
  names both, and of fifty such pairs 45 were fired on.
  From 14:15 those two have walked east, and the rock is one click from the rows, whole at every minute to 17:50.
- **And one that went round the guns by the east, as the first playthrough did next,** had been told to go to the
  western slope, through all of them: 24 rows of 24 lost a hull. North of y 700 the way west to the rows is open until
  the third asking is made. Then the Holding's column stands across it for the rest of the day, at (2500, 1100), and
  who is west of x 2,600 is at the rows before it. From farther east the way home is by the edge of the map: out to
  the north-east first, then south to the shoulder the column lay on. Straight back is under the escort from 13:00 to
  16:15, and under the Holding after an asking. By the edge it passes no gun at any hour, from wherever none reaches it,
  but for the map's far corner once the closure's own two are there at 16:54.
- **One that is south of the corridor already goes down to the shoulder's ring.** It had the line above, and that took
  it north again, through the guns and back: 41 hulls of 41 were sunk that had lain out of every gun's reach.
- **The nine who do not listen have a way home as well**, in `the-slope`, and from the first tick. The first playthrough's
  next slip was all eleven by the east in one click. Who then did as every line said had two of them left, for nothing
  spoke to the nine until 16:00, and that sent them straight down. They go by the rows and the north-east, and by the
  western slope from the strip and the rock, awake where the escort is on its way or over it. Once the Holding stands
  across that way, one that is at the rows stays there: no gun reaches it, and it is not on the slope at the close.
  `the-ears` gives the Cruiser its own way then. And from 16:00 the eight that are still on the shoulder are sent first,
  whoever is where: one of the nine over the rows had hidden that order to the close. Nor is one that is on its way round
  called back any more. From x 1,700 to 2,600 it had read the rows' line again, and eight days of eight ended `PARTIAL`.
- **Who is nearer a gun is spoken to first**, and who can wait comes after every order to the other. A row speaks to
  one place at a time, and a line that had a hull wait in the east until 16:15 hid the other's way home.
- **From 13:00 at the seat, 14:15 on the western slope and 15:25 on the rock** it says that who has not set out
  hears no more. A pair that sets out then and reads for ten seconds at every stop still hears five, by 15:55 at
  the latest. Who is on the way is told to go on, and the one ahead goes alone.
- **At 16:00 the last row stops, and one that is short then fails.** So does one with nobody left to hear the
  rest. With both Submersibles lost the row sends nobody and rings nothing: one click into its rings sinks the eight
  Choristers.

**Every line is walked** (#2626). Five reviews each found a place beside those that had been tried. So the three rows are
read from every 200 m of the map that no gun reaches, in each leg of the corridor's day, asked and not, with none, five
and eight heard and the other hull in five places, and the way a line orders is walked against the guns that stand
then, at the speed and with the hull of whoever it is for. Of 71,733 readings none sinks a hull, and six pass a gun for
a moment. They are 9,438 different ways. The lines before the fourth review sank one on 1,104 of 53,743. Until the fifth
the nine were walked as Submersibles are, which hid one place where a Chorister was sunk by its line. Two corners are left out, at the map's two edges, where the closure's own two stand until 14:00 and from
16:54: no line sends anybody there. And it walks one hull on time. Who reads a line twenty seconds late as the guns
come is in the plays below, and not in this.

**The hours are posted** (#2626). An ear resolves where the escort is, Track from the first tick, and never where
it will be. So a row that names 05:00 has to have it from somebody. The stalls read the corridor's own posting at
00:40, its three legs and the hour the rows stop, as The Dome's stalls call the convoy's. The pack is posted by
nobody, and the row says nothing of it: only to go on along the slope.

Obeyed by random clicks in the rings it names, each after a random delay, 64 days of 64 brought eleven home and
nobody was fired on. They began between 00:02 and 13:00 and took up to 25 s over a line. Sixty-three were complete,
and one that began at 12:52 read that it was too late. Sixteen that took up to 48 s were whole and complete as well.
Where the player never asks for silence again, the third asking comes soon after 02:00: sixteen days of sixteen that
began by 05:00 were complete, two of them fired on. Begun after 10:00 and never silent, it is made late: eleven of
sixteen were complete, five found the strip closed or the hour gone, and nobody was fired on. Where both are sent to
one end by one click and then to the other, twelve days of twelve were complete, one of them fired on.

And from any state (#2626): each of the two put anywhere no gun reaches just then, from the seat to the rows and the
far north-east, at any time from 01:00 to 16:00, with none, four, five or eight heard, and the third asking made in
that second, earlier or not at all. The lines were obeyed to the close with up to 25 s over each. As they were before
the third review they lost a hull on 80 such days of 189. These lost one on 3 of 182 of the same days, and on 6 of 190
new ones: three read theirs in the closure more than 20 s late, two lay where the rows had long called them away from,
and the sixth, sent west before it had reached the shoulder, has a place of its own since. Ordinary days that began at
the seat by 11:40 were complete and whole on 80 of 80, and on 40 of 40 where nobody ever asked for silence again.
A reviewer's own player did the same from 300 more, half of them with both under way somewhere, the Cruiser too in
many, and one in seven never silent again. It lost no hull that had not been lost by lying where it was put.

**`the-whole` has a way of its own, and the strip's east end is its door.** Eight are heard from one ring in the
closure, 846 m from the turret and 723 from the gate, while the Holdfast turns. Straight there from the rock the
western hull of two passes the gate's Corvettes. Straight home from there, the way is round by the vents again.
So both go by the east end. Who is over the rows need not go there at all, for all four are heard from among them,
and its line says so. In the closure's ring from 09:15, silent or awake, one or two, nobody was fired on in eighteen
days while there was something to hear. Two that lay there awake after that were asked the third time, and fired on
by 11:15 in six plays of six. And it offers the rock to wait on from 05:00: down to the slope and up again is a dive more, and with that
the third asking came and the escort stood over the ring in nine days of fourteen. Twenty-four days of
twenty-four that set out by 09:20 heard eight, and nobody was fired on. From the seat at 09:20 a listener
that reads for twelve seconds at every stop hears eight by 12:49, and one that reads for twenty-five hears six.
So the row does not offer it there.

**`the-slope` and `the-ears` are two rows because `MissionUnit.role` is singular** — a role is one
string per hull, so *the column came down* over eleven hulls of two kinds is two predicates and
not one. That is a finding in Intake's manner rather than a request (§13).

**Both are asked for from the first tick and read at the close** (#2626). They were revealed at 18:00,
because an `extract` latches Met the first pass it is true: a column that dipped three hundred metres south
at 05:00 to be out of the escort's water and walked back would have satisfied *under the line at the tide's
turn* at five minutes past the hour. `standing` has since been built for that
([mission-standing-wave.md](mission-standing-wave.md) §8), and the late reveal cost more than it saved. Two
of the three things the result is read from were on no panel until sixty seconds before it was: a column
that had spent its Choristers in the corridor learned then that it had needed six, and one 1,850 m north
could not be there. All nine who do not listen are down and on the slope 53 to 78 s after one click from the
seat, so those who set out on the stalls' beat at 18:00 had no time to read it in. From 16:00, when the last
row has stopped, both say to come down now. A row with too few hulls left for it says so and fails.

**The listeners come home by the western slope, and do not stay there** (#2626). One click from the strip to the
Kell Slope's ring passes inside the western turret's 700 m, and in seven plays of twenty-four it fired. Due
south there is nothing. So once five are heard the row rings the western slope. One that is still in the closure
or over the rows comes back to the strip's east end first, or from 14:15 to the rock: the long way from up there is
round by the vents, and lost a hull in twenty days of twenty. Whoever is home stays there, since the line names only
the one it brings. From the western slope it takes them on into the Kell Slope's ring. The pack comes up on that
slope at 17:30, and a dive leaves a hull awake: of forty-two pairs that came down there and lay still, all were
bitten at 18:31 and thirty-four lost a hull. From 17:25 there is no time left for the long way, and from the strip it
names the short one. Until then the long way lost nobody in thirty-two plays and the short one a hull in two of
sixteen. After a third asking one may be on the rock and the other over the rows: at 16:00 the one on the rock goes
down first, since the pack is on that way from 18:15.

The Cruiser is asked to stay where it began until 16:00: sent down at 00:05 it brought the third asking by 02:19.
Then it comes down with the eight, by `the-slope`'s line. While a Submersible has an order of its own `the-ears` has
no word for it, and two of three were asked for with one of them still at the seat.

**Two rows may want the same hull, and then it is the player's choice.** Once five are heard `the-ears` takes the
Submersibles home and `the-whole` would have one stay. Two listeners of three are asked for at the close, and the
Cruiser is one, so a Submersible can be spared. So every line of the optional row says whose sounds it is for
first, and while one is in the closure for them `the-ears` asks for nothing until eight are heard or 13:00. And until
five are heard neither row speaks of a way home before 16:00.

**A tide that nothing can change is read a minute later** (`overCall`, #2626). The playthrough that lost all
eleven at 01:04 had eighteen minutes left to run, and was told at 06:30 by the watch at Kell's edge that it
could be heard.

**The slope is a rectangle and not a depth, and the document says so rather than fencing it.** No
predicate reads a hull's depth (§13). `kell-slope` is ground, not water, so a hull that reaches
it and hovers at 340 m over a 900 m floor has come south for nothing the objective can measure
and is still at four fifths. The fiction and the predicate agree about where the column has to be
and disagree about why, and the honest thing is to print the disagreement.

**`the-record` is sixty seconds of Classification, cumulative, in anybody's ears.** Meeting it is
neither good nor bad: it is a fact about somebody else's registry, and the Directorate enters
facts. So the panel reads it as a record (`record`) and not as a budget to keep (#2626): the dives the other
rows ask for spend more than sixty seconds by themselves, and it asked the player to keep under that.

### Results

| Result | Condition | Korrin's reading |
| --- | --- | --- |
| **The Shelf is listened to** | `the-transcript`, `the-slope` and `the-ears` | "The Shelf was listened to and the column is under the line. Both are entered. Fifteen in a hundred was paid on every hull that went up and it does not come back; that is entered too, against the shoulder, which does not keep accounts." |
| **Sufficient** | One or two of the three | "You were sufficient. The Shelf was entered, or the column came down, and the other is short. A hull left on the shoulder is not a failure of the column; it is the water, and the water was written down before anybody went into it." |
| **Nobody's** | None of the three | "The Shelf was not entered and the column did not come down. The bells rang for a plateau's decision and the Undermarshalcy has it from nobody, which was the arrangement before and is the arrangement again." |

Beneath whichever reading the run earns, the close appends in order: `the-record`'s pair —
*"The column was classified for a minute of the tide by ears that write things down. The
corridor's book was opened on it, and the book has a third page."* / *"The column was heard and
not held. The corridor's book was opened and closed on a bearing."*; `the-whole`'s — *"Eight of
ten. The Holdfast was heard from inside the concern's corridor, which is entered against the
column and not against the plateau."* / *"Fewer than eight. Gaps are entered as gaps."*; then the
ten rows' own `entered`/`gap` lines in authored order.

**No keystone, and the omission is the argument.** A column that entered ten rows and left three
hulls on the shoulder and a column that came down whole with four rows read as the same sentence,
because the Directorate does not price bodies against a record ([mission-intake.md](mission-intake.md)
§8). Two shapes reach *Sufficient* from opposite directions and both are honest: one that never
leaves the shoulder's southern strip meets the slope and the ears on a walk of three hundred
metres and enters nothing; one that went for the Holdfast enters eight and is still on the strip
at the whistle.

### The fight, priced and not asked

**The escort, the closure and the Holding's column are three Cruisers and seven Corvettes, and
the frame is two turret mounts.** Against a column whose entire hull is 3,264 at eighty-five per
cent:

| Gun | Damage per second | Reach |
| --- | --- | --- |
| Consortium Cruiser × 3 | 40 each, **44.8 in the Klaxon band** (SIG > 60) | 900 m |
| Consortium Corvette × 7 | 27.8 each | 550 m |
| Sentinel Turret × 2 | 22.2 each | 700 m |
| **Everything the concern has, together** | **373 a second** | — |
| The column's eleven together | 206 a second | 450–900 m |

Three hundred and seventy-three a second against three thousand two hundred and sixty-four is
**eight and three quarters seconds** of everything the column has; the ten hulls without the frame
are 329 and just under ten seconds; and a Chorister at 170 dies to one Corvette in 6.1 s instead
of 7.2. This
is not [campaign.md](campaign.md) §2 rule 4's third mission — that slot is the Knights'
*Conclave* — because the fight here is not the frame and is not compulsory.
It is a **consequence**: ninety cumulative seconds at Classification inside a posted closure
brings the third asking, and the third asking brings the Holding's column out of the gate. The
arithmetic that avoids it is already in §4 and §7. The mission is won as a listening and a
withdrawal and lost as a fight, and the document says both.

### The failure, and the sounds that precede it

[campaign.md](campaign.md) §10 asks that no mission fail on a timer and that every failure be
audible sixty seconds out. Three failures, each told at least a minute out:

- **The closure walks east from 14:00.** Two Corvettes at 85 m/s to x 2,500 by 14:26 and x 4,500
  by 16:54, at Track from the strip long before they are near it (5.28 at 1,310 m). The crossing
  to the slope is 650 m — twenty seconds cruising, thirty-seven silent — against eight for the
  thing chasing.
- **The Holding's column, if it comes, is told by the second asking**, at thirty cumulative seconds
  of Classification against the ninety that move it, so never less than sixty seconds ahead. Once
  it moves it is quick: the three Corvettes are at x 2,500 in twenty-six seconds and the two
  Cruisers in fifty-three. Silent at the gate it is a smudge; un-silenced at 65 a Cruiser is Track to a submersible out to 2,638 m and Bearing out to
  4,869, so it is Track to anything on the strip from the moment it moves and Bearing at the
  column's own seat, 3,524 m away, at 2.15 through the real path. The Corvettes
  move at 85 m/s and the Cruisers at 45, against a column that walks at 32.
- **The pack comes up the slope's west end at 17:30**, loud, ninety seconds before the turn, onto
  exactly the ground a column coming off the western strip comes down onto. A Draymaw hears a
  Directorate hull at ×0.4 ([bestiary.md](bestiary.md) §2) and commits to a cruising Chorister
  inside 199 m, a cruising submersible inside 220, a firing Chorister
  inside 270 — and to a **descending** hull, at the dive's SIG floor of 72, inside **396 m**. A silent
  Chorister is never loud enough for that: it is noticed inside 107 m, and committed to after
  twenty seconds of it. The order that gets a hull under the line fastest is the order that calls the animals.

The close at 19:00 is **not** a conclusion. The tide turns and the count is read; but this
mission can be lost, and a mission that can be lost is resolved rather than concluded.

---

## 9. Length, SIG Budget, and the Beats

**Length: nineteen minutes.** Inside [campaign.md](campaign.md) §10's 12–25, on the length band
[1080, 1200] s. Nineteen is Convocation's own length, one tide earlier, and it is chosen against
§7's walk: the strip is 2,302 m from the seat, 131 s silent each way, and the Holdfast's window
is three minutes in the middle of the tide — the only span in which a column that wants eight of
ten has to be inside the corridor.

**SIG budget: 24** — §4. **No silence order**: `silenceCeilingSig: 100`, `debtCapS: 0`, no
`arrayTag`, which is Asset Recovery's and Intake's posture and means the ledger never runs.

| Time | Beat |
| --- | --- |
| **00:00** | **Korrin assigns, from Sufficiency** (§12). Sixteen `silent` beats seat the eleven hulls of the column and the five of the Holding's column quiet. The bleed is already running |
| **00:20** | **The stalls**: *"Fifteen in a hundred. It has stopped, and it does not come back."* Every bar in the panel now has a segment that will not heal, and no order has been given |
| 00:40 | The stalls: *"The corridor posts its walk with its closure. The escort is over the strip from the fifth minute to the ninth, goes east at the thirteenth, and is home at the sixteenth. The Shelf turns its rows until the sixteenth."* The rows name those hours from here on (§8) |
| 01:00 | **Mara Tessen, from the shoulder** (§12). **Marr's six outer rows begin** (`fromTick`), at twelve, until 16:00 |
| 03:00 | The stalls: *"The line is at four hundred. What is above it is not attended and is not asked; it is listened to. The rows are at twelve and north of the corridor, and none of them is heard from the slope."* |
| **05:00** | **The escort walks its corridor west** — Cruiser to (1200, 1500), Corvettes to (1100, 1450) and (1300, 1550), twenty-seven seconds of transit. It stands over the strip's middle: a silent hull between x 1,000 and x 1,400 is Track under its keel, Classification from x 800, Bearing at x 650, Contact at the east end and nothing at the west. Both of §7's five-row stations are inside that, so the escort's western leg is four minutes in which the transcript costs what it is worth |
| 06:00 | **`bell-kell` opens**, until 06:20. The stalls: *"Kell's bell, off-tide. Two hundred of that plateau did not get out in 197 PC and the bell is theirs too. It is not entered; a bell does not need entering."* |
| 06:30 | **The watch at Kell's edge, for the plateaus** (§12) |
| **09:00** | The escort returns east to x 2,400. The strip's quiet band is open again, x 659 to x 1,244 |
| **10:00** | **The Holdfast's four rows begin**, until 13:00. The stalls: *"The Holdfast is turning it. It is heard from inside the corridor and from nowhere south of it."* |
| 11:00 | **`bell-teel` opens**, until 11:20. The stalls: *"Teel's bell, off-tide. Two."* |
| **13:00** | The escort walks east to x 2,750 — 924 m from the nearest Chorister's seat, and outside a Cruiser's 900 m gun by twenty-four, Contact to a silent hull still sitting in it and Track to a loud one. **The Holdfast's rows stop** (`untilTick`) |
| **14:00** | **The closure walks.** `element-one` and `element-two` east along the spur to x 2,500, arriving 14:26 |
| 16:00 | The escort returns to x 2,400. **Marr's rows stop** (`untilTick`). The transcript is closed whatever it holds |
| 16:30 | The closure continues east to x 4,500, past the seat the column started in and 650 m north of it |
| **17:30** | **The pack.** Two Draymaws from (1000, 2750) and (850, 2800) at 880 m, driven to (1000, 2550) and (900, 2600) until 18:30, `loud: true` — Thin Water's own points, and the telegraph |
| **18:00** | The stalls: *"The slope is called. The line is at four hundred and the column is asked to be under it."* |
| **19:00** | **The tide turns.** Korrin reads the count. `resolve`, and not a conclusion (§8) |

**Conditional beats**, fired by a predicate rather than by the clock (`types.ts`,
`MissionConditionalBeat`; #282). Two choice groups:

| Group | Condition | Effect |
| --- | --- | --- |
| `first` | `{ kind: 'extract', role: 'cohort', region: 'grid-spur', count: 1 }` | **Rell, the first asking** (§12) |
| `first` | `{ kind: 'extract', role: 'ears', region: 'grid-spur', count: 1 }` | **Rell, the first asking** |
| `first` | `{ kind: 'tolerance', ticks: 1200, tier: ResolutionTier.Bearing }` — 20 s cumulative | **Rell, the first asking** |
| — | `{ kind: 'tolerance', ticks: 1800, tier: ResolutionTier.Classification }` — 30 s | **Rell, the second asking** |
| `third` | `{ kind: 'tolerance', ticks: 5400, tier: ResolutionTier.Classification }` — 90 s | **Rell, the third asking**; `move` the escort Cruiser to (1200, 1450); `silent` *inactive* on all five of the Holding's column; `move` all five east along y 1,100 to (2500, 1100) |

The three first-asking beats share a group so whichever fires retires the other two
(`runtime.ts`, the choice-group sweep): a column that stands into the closure and one merely
heard for twenty seconds are asked the same question once. The third asking's five effects share
one condition and one group, which is legal because the group is swept after everything due on
the pass has fired.

**The twenty seconds is arithmetic, not taste.** `tolerance` counts ticks at its tier *or better*
(`types.ts`), so a force's Bearing clock always reads at least as high as its Classification
clock: thirty seconds of Classification is thirty seconds of Bearing as well. Author the first
asking at two minutes of Bearing against the second's thirty at Classification and a column that
wakes up beside the escort hears *"it is the second time of asking, and there is a third"* with
no first time of asking behind it. Twenty sits under thirty by ten, so the first is due strictly
before the second on every route into the corridor and the third at ninety after both. The
tolerance form is also the loose one — the column's own exposure tally, not a trigger volume
([mission-thin-water.md](mission-thin-water.md) §13) — so the two `extract` forms are the ones
literally inside the closure, and every ear that can hold the column at Bearing belongs to it.

**The corridor's transits are authored, not patrol AI**, for the standing reason
([mission-sorrowgate.md](mission-sorrowgate.md) §9): a mission's beats happen at the time the
document says they happen. The closure is why; the beats are when.

**The mission runs its length** (`MissionDefinition.runsItsLength`): without the flag a column on the
slope with five rows banked would meet all three terminal rows whenever it stood there, and close the
tide at four minutes past the hour ([mission-intake.md](mission-intake.md) §13).

---

## 10. What It Teaches

One system, per [campaign.md](campaign.md) §10: **the shallow-water penalty** — the Directorate's
own weakness, taught by making the player spend a mission inside it. It lands in order across the
beat table: the bleed at 00:00 before an order is given, the speed as a number on the first order
(32 against 40), the line as an acoustic fact at 03:00, and the last five minutes in which a
column that walks at thirty-two has to be six hundred and fifty metres south of where it was
listening before two Corvettes at eighty-five arrive over it.

Underneath it, the campaign's subject continued. **Attendance taught that doing nothing is
sufficient; Intake that the living is loud and has to be walked to; The Dome what a transmission
costs. Shallow teaches that the faction's whole advantage is a property of one band of water, and
that the one thing it cannot hear from home is whether the people above it have decided something
about it.** The Directorate goes shallow for a question it is not allowed to ask, hears it, is
heard hearing it, and comes back down — the 205 PC letter served a second time, by presence, with
nobody in the water saying the word.

What this mission deliberately does not teach:

- **Fauna aggro, Biomass and a call that summons** — mission 5,
  [*Trench Awakening*](mission-trench-awakening.md). The pack here is two authored points on a
  slope, nothing is rendered, and the fifteen per cent goes forward in prose only (§13).
- **Fighting with half an army** — mission 6, [*Conclave*](mission-conclave-attending.md); **the
  rim, and information turned into tempo** — mission 7,
  [*First Arrival*](mission-first-arrival.md), where a column that learned to move at thirty-two
  on somebody else's ground does it at forty on its own.
- **Winning a fight against Consortium heavies.** Nothing here is a combat tutorial, and §8
  prices the fight so a player can decline it.

---

## 11. The Map

`kell-shoulder` · **The Kell Shoulder** · one seat · 5,000 × 3,000 m · cell 250 m · base floor
340 m. **Reused unchanged**, literal for literal, from
[mission-thin-water.md](mission-thin-water.md) §11 (`kellShoulder.ts`).

| Region | Rect (x, y, w, h) | Biome | Floor | What it is |
| --- | --- | --- | --- | --- |
| The Shoulder | 0, 0, 5000, 3000 | Open Water | 340 | The bare rise. Painted first; everything else is cut into it. PF 1.00 — the thin water, and now the column's own |
| The Grid Spur | 0, 1250, 5000, 500 | Open Water | 420 | The posted closure, east to west. **The one Mid-Water ribbon north of the strip**: a Directorate hull that dives to its floor runs at forty again, and standing in it is the offence |
| The Kell Slope | 0, 2500, 5000, 500 | Abyssal Trench | 900 | The southern edge falling away. PF 1.60 — the column is heard arriving and heard leaving. **The withdrawal region** |
| The Vent Under-run | 1750, 1750, 1000, 750 | Thermal Vein | 620 | PF 0.45, the map's one mask, lying below the corridor's middle. The quiet way is the deep way |
| Kell Face | 3750, 1750, 1250, 750 | Kelp Forest | 300 | The replanted terrace's working face. Kell's bell is rung here |
| The Marr Approach | 0, 250, 2000, 750 | Kelp Forest | 280 | Home terrace's outer rows. Six of the ten sounds stand in it |
| The Holdfast Gate | 250, 0, 1000, 250 | Kelp Forest | 260 | The plateau's own gate. Four of the ten, and heard from nowhere south of the corridor |

One spawn, at 4375, 2125, and irrelevant: every party is seated directly. No resources, no hazard
sites, `fauna: false`. Every rectangle lands on the 250 m cell grid and paints exactly the metres
it reads ([maps.md](maps.md), "How a map is written").

**Mission regions**, restating only what a predicate or a reader addresses:

| Region | Rect | What it is |
| --- | --- | --- |
| `grid-spur` | 0, 1250, 5000, 500 | The posted closure. The first asking keys on it |
| `kell-slope` | 0, 2500, 5000, 500 | The withdrawal. `the-slope` and `the-ears` count into it |
| `the-closure` | 0, 550, 1700, 1200 | The closure west of the frame, and the ground over it that the escort reaches from the strip: a listener here goes north to the rows at once when the escort is on its way (#2626) |
| `north-of-the-closure` | 0, 0, 1700, 700 | The gardens where the rows are, with the ring over them, which no gun of the corridor reaches from anywhere it stands (#2626) |
| `north-of-the-frame` | 1700, 0, 900, 700 | And the ground east of them, from which a listener is there before the Holding's column is across the way, and has to be: where that stands it reaches most of this (#2626) |
| `the-way-from-the-rows` | 800, 0, 400, 1750 | From the rows to the strip's east end, clear of the gate's Corvettes on one side and of the western turret on the other (#2626) |
| `west-of-the-way` | 0, 0, 800, 1750 | The water beside that way, on the gate's side. By every way but the one to the rows' ring a hull passes a gun from here (#2626) |
| `east-of-the-way` | 1200, 0, 500, 1750 | And on the frame's side (#2626) |
| `by-the-frame` | 1700, 700, 650, 1050 | The corridor about the frame. The ring over the rows is the nearest place no gun reaches, and from its northern edge the one way that passes none (#2626) |
| `the-way-to-the-rock` | 0, 0, 1200, 1750 | And from the rows to the rock, with everything west of it, once the closure's own two have walked east (#2626) |
| `north-and-east` | 2600, 0, 2400, 700 | And farther east, where a listener comes that goes round the guns that way (#2626) |
| `the-corridor-east` | 2350, 700, 2650, 1050 | The corridor there, with the ground from which the way to the rows is under its guns (#2626) |
| `short-of-the-shoulder` | 2700, 1750, 2300, 450 | And the shoulder's north side, above the ring there. From here that ring is a short step away from every gun, and a hull sent west passes inside the escort's 900 m (#2626) |
| `the-shoulders-corner` | 2700, 2200, 600, 100 | And its western corner, as far as the seats, for the same reason (#2626) |
| `the-western-slope` | 300, 2500, 1600, 500 | The Kell Slope's west end, and the way up to the rock (#2626) |
| `east-of-the-slope` | 1900, 1750, 3100, 1250 | The seat and the way down from it. A Submersible in it is still to be sent (#2626) |
| `the-rock` | 300, 2000, 1400, 500 | That rock alone, 340 m down: nobody dives to stand on it (#2626) |
| `the-way-up` | 0, 2000, 1050, 250 | The part of it between its ring and the strip, all in reach of an escort that stands there (#2626) |
| `the-rocks-far-side` | 1050, 2000, 850, 250 | The same farther east, from where the way to the ring is along under that escort, and down to the western slope is away from it (#2626) |
| `east-of-the-rock` | 700, 2250, 1200, 250 | And the part east of the ring, most of it in that reach too, and the same way out of it (#2626) |
| `the-strip` | 0, 1750, 2000, 250 | The water directly beneath Marr's outer rows, from the closure's southern edge to y 2,000, which falls between §7's two Bearing lines: y 1,900 for a Chorister and 2,050 for a submersible. Its first seven cells, x 0 to 1,750, are the shoulder's Open Water at 340 m and PF 1.00. The last, under the sixth row, is the Vent Under-run's west edge, Thermal Vein at 620 m and PF 0.45, and directly beneath that row it draws both lines north, to y 1,863 and y 1,924. The rows read by it and by those above from `the-closure` on, and nothing is counted into any of them (#2626) |

Nine markers, each shipped while a row names it (#2626):

| Marker | At | Radius | Why there |
| --- | --- | --- | --- |
| `slope` | 2500, 2750 | 250 | The widest circle the 5,000 × 500 m slope holds (#1971), named by `the-slope` and `the-ears` |
| `west-slope` | 1100, 2800 | 125 | The way to the rock and the way home. No farther east: from x 1,400 on, an awake hull's way up climbs by the edge of the vents, inside the western turret's gun |
| `west-end` | 820, 1835 | 45 | Where a Submersible holds Marr's first row, out of the gate's 550 m |
| `east-end` | 1060, 1870 | 60 | Where one holds the second to the fifth |
| `rock` | 560, 2390 | 75 | Out of the escort's 900 m while it stands at x 1,200, with room for the hull that stops behind |
| `closure` | 1020, 1335 | 75 | Where one holds all of Marr's and three of the Holdfast's, between the gate's guns and the turret's |
| `rows` | 950, 300 | 75 | Where one holds all ten, 1,166 m and more from every place the escort stands |
| `north-east` | 3900, 500 | 75 | The way home from the far east, by the edge of the map: 1,000 m and more from every place a gun stands. Once the closure's own Corvettes come this far, at 16:54, the way on from it to the shoulder passes 623 m from them, and they reach 550 |
| `east-shoulder` | 3850, 2400 | 75 | And its end. On the shoulder: bound for the slope, a hull goes down by the vents, from wherever it starts |

**Depth, party by party**, against `requiredPressureRating` — Shelf PR-1, Mid-Water PR-2
([systems-depth.md](systems-depth.md) §1):

| Seated at | Depth | Floor there | Needs | Has |
| --- | --- | --- | --- | --- |
| The column, x 3,350–3,700, y 2,200–2,350 | 340 m | 340 (Shoulder) | PR-1 | Chorister 2, Submersible 3, Cruiser 2 in the roster, and 3 on all eleven from the navy's own floor (`effectivePressureRating`) |
| The frame's two turrets | 380 m | 420 (Spur) | — | Structures do not crush |
| The corridor escort | 400 m | 420 (Spur) | PR-2 | Corvette 2, Cruiser 2 |
| The second element | 400 m | 420 (Spur) | PR-2 | Corvette 2 |
| The Holding's column | 340 m | 340 (Shoulder) | PR-1 | Corvette 2, Cruiser 2 |
| Marr's rows / the Holdfast's | 260 / 250 m | 280 / 260 | — | Emitters |
| `bell-kell` / `bell-teel` | 290 / 280 m | 300 / 340 | — | Emitters |
| The pack, spawned | 880 m | 900 (Slope) | — | Draymaw band 500–1,300 m |

**Why the reuse is the argument.** [campaign.md](campaign.md) §2 rule 5 says the map persists,
and §8 says the convergence is "the same terrain four times and never the same mission". This is
the first time either sentence is applied *across campaigns*: the shoulder Thin Water's column
crossed westward losing tenders is the shoulder the Directorate climbs northward losing fifteen
per cent — same rock, same closure, same warden, same turrets, same pack. Nothing is repainted
and nothing is added, and **the carrying rule 5 actually asks for is built** (#379) **and keyed
by map** (§13), so the shoulder carries between the two campaigns as well as the chart does.

**The Kell Shoulder is a mission map and is not in the public catalogue.** One seat, no
resources, not balanced, resolved by mission id and nothing else ([maps.md](maps.md)).

**Named on the chart** (#1617). *The Kell Slope*, *The western slope*, *The west end*, *The east end*, *The
rock*, *The closure*, *The rows*, *The north-east* and *The eastern shoulder* are printed with their markers' rings
while a row that names them is open
([ui-ux.md](ui-ux.md) §10.5).

---

## 12. The Briefing

Spoken by Undermarshal Setha Korrin from Sufficiency, to a column she cannot join. There is no
formula at the opening: the Cantorate does not attend a shoulder. The Directorate's register is
defined in [culture.md](culture.md) §3 — passive, impersonal, structurally humble, and it does
not shorten its sentences.

**Undermarshal Setha Korrin, assigning from Sufficiency — 00:00**

> A cohort of the Fourth is on the Kell shoulder at three hundred and forty metres. It went up
> the slope in the tide's dark and it is lying quiet, and it is above the line, and it has been
> above the line since before this was said.
>
> The shallows take a fifth of the way a hull moves and fifteen in a hundred of what it is made
> of. The fifteen is taken once, it is taken in twenty seconds, and it is not given back when
> the hull comes down. That is written where it has always been written and it is stated here
> so that nobody performs the arithmetic for the first time while being asked for an asset
> number.
>
> Marr rang off-tide. The plateaus are turning a second seeding, garden by garden, and what a
> garden decides about the deep is not sent to those below and never has been. It is heard, or
> it is not heard. It is at twelve, it is in kelp, and it is north of a corridor that is closed
> to everyone including the people who posted it.
>
> The Undermarshalcy is not present. It cannot be. What is entered will be entered by the stalls
> and read at the turn, and the reading will not be improved by anybody's having been there. Five
> of ten is sufficiency. The Undermarshalcy does not round up.
>
> The column is asked to be under the line at the tide's turn. It is not asked to be anywhere
> else.

### Objective readings, in play

The Directorate states conditions rather than issuing tasks, and every reading is in the passive
or the impersonal:

- *The Shelf is listened to. Five of ten is sufficiency.*
- *Entered: Marr's third outer row, at twelve, at the pace of a turning.*
- *Not entered: the fifth row.*
- *The Shelf is not heard from here. The corridor fires on what is silent as on what is not.* From the seat.
- *The western slope is under the line, and no row is heard from it.*
- *The ears go together, and one is behind.* While one of the two is still short of the western slope. With the
  other lost it reads as from the seat.
- *The rock is out of reach of the corridor. The strip is north of it.*
- *The strip is attended. The rows are turning, north of it.*
- *The strip is heard from its two ends.* With the other lost, or too late.
- *The closure is being walked. The strip is not attended while it is.* From 04:00 until 09:15, and after a
  third asking. And its first sentence alone, over one that is under the escort then.
- *The closure is closed to what listens. The rows are north of it.* In it and north of it, until the escort comes and
  from 13:00.
- *The corridor is closed, and the way west is in it.* East of the frame, in it or past it.
- *The closure is enforced, and the rows are turned until the sixteenth minute.* After a third asking made from 13:00.
- *The rows are turned until the sixteenth minute.* From the last hour to set out at.
- *The Shelf is not listened to further. Nobody is left who was sent for it.*
- *Fewer than five are entered, and no more can be.*
- *The line is at four hundred. Six of eight on the slope is a column.*
- *The rows have stopped. Six of eight on the slope is a column.* From 16:00, and *two of three ears is a column* on
  the other row.
- *Nothing that is left can change the count.* In the last minute of a tide that is read early.
- *Two of three ears on the slope.*
- *Two of three ears on the slope, by the long way.* In the strip, in the closure and north of it, once five are heard.
- *One is north of the closure, and the closure is enforced.* After a third
  asking made from 16:00.
- *Two of three ears on the slope, past its west end.* On the western slope, on the way home.
- *The long way to the slope is over.* In the strip, from 17:25.
- *Two of three ears on the slope, and the way down is clear.* On the rock, from 16:00.
- *The shoulder is the way home, and the corridor is north of it.* On it, short of the ring there.
- *The column lies south of the corridor, and some of it does not.* With one of the nine anywhere else.
- *Six of eight is a column, and six are not left.* And *two of three ears, and two are not left*.
- *Fewer than eight can be entered now.*
- *What is heard of the column is entered by the concern, and read later, elsewhere.*

### The voices in the water

**Mara Tessen, 4th Trench Cohort, on the shoulder — 01:00**

> Three hundred and forty. Nobody in the cohort has been this shallow. The hull bled for twenty
> seconds and has stopped at fifteen, and the water is lit from the wrong side.

**Corridor Warden Anse Rell, three askings** — *(fired by the tally or the closure, not the
clock: the first on a hull standing in the closure or on twenty cumulative seconds at Bearing,
the second on thirty at Classification, the third on ninety — and the Holding's column comes out
of the gate on the third line)*

> Bearing inside a posted closure is asked for an asset number and a charter reference. This is
> the first time of asking.
>
> This is not a threat and it is not a negotiation; it is the second time of asking, and there is
> a third.
>
> The corridor is closed and the order is enforced. Whatever is in it is a matter for the
> registry now, and the registry is patient.

**The watch at Kell's edge, for the plateaus — 06:30**

> We can hear you. We'd rather you knew that we can, so that nobody has to pretend afterwards.
> Nothing out here means you harm, and we'd like to keep saying that.

**Undermarshal Setha Korrin, at the close — 19:00**

> The reading of the count, per §8 — and then one sentence she should not say aloud, and does:
> "The shallows take fifteen and stop. That is written. It was written by people who had never
> lost the fifteen."

Each line fails [culture.md](culture.md) §3 for the other three factions, which is that
document's own test (§6). Korrin states a printed number as a thing read rather than a thing paid
and the Undermarshalcy's absence as a property of the water — the Consortium would cost the
fifteen per cent and the Commune would offer it. Tessen reports her own hull's physiology as a
fact about light and claims nothing, which the Knights could not do without courtesy and the
Consortium would file rather than say. Rell prices a stranger's presence inside a procedure with
three named stages and no adjectives, which is the language of instruments and nothing else. The
watch offers a warning as an offer, in the collective first person, closing on what it would
*like* — the one register in the Rift that cannot use the imperative even to say *leave*. And
Korrin's last is a statement about who wrote a rule, made to nobody, by the person the rule now
belongs to.

**It is the fourth consecutive Directorate mission that ends with Korrin saying one sentence she
should not say aloud** ([mission-attendance.md](mission-attendance.md) §12;
[mission-intake.md](mission-intake.md) §12; [mission-the-dome.md](mission-the-dome.md) §12) — one
on the record, one on the eight per cent, one on a lie, and one on the shallows. The campaign
stops one clause short of the real one in *Conclave* and says nothing at all at the rim.

### Plain lines in the panel

Every row also carries a plain gloss under [ui-ux.md](ui-ux.md) §10.5 (#1883): one sentence beside the reading, saying what to do with which of the player's own hulls, where and by when. The reading stays first and whole.

| Row | Gloss |
| --- | --- |
| `the-transcript` | Hear 5 of the 10 plateau sounds from the strip's west end and east end; each counts once your contact log shows it with a bearing. |
| `the-transcript`, while both Submersibles are east of the western slope | Send only the 2 Submersibles to the western slope, silent after the dive, on the way to the strip's west end: corridor guns reach 900 m. |
| `the-transcript`, while one of them is, until 13:00 | Send the Submersible that is still short of the western slope to it, silent after the dive: corridor guns cover every shorter way to the strip. |
| `the-transcript`, on the western slope | Once they have stopped diving, go silent and send the Submersibles on the western slope up to the rock, on the way to the strip's west end. |
| `the-transcript`, there 04:00–09:15, and before that once the third asking is made | Once they have stopped diving, go silent and send the Submersibles on the western slope up to the rock, and keep them there until T+09:15. |
| `the-transcript`, there 09:15–13:15, with a third asking made from 09:00 to 13:00 | Once they have stopped diving, go silent and send the Submersibles on the western slope up to the rock, and keep them there until T+13:15. |
| `the-transcript`, on the rock, until 04:00 | Send one Submersible, silent, to the strip's west end and one to its east end: together they hear 5, and are out by T+05:00. |
| `the-transcript`, on the rock, 09:15–15:25 | Send one Submersible, silent, to the strip's west end and one to its east end: together they hear 5, before T+16:00. |
| `the-transcript`, in the strip, until 04:00 | Hold one Submersible silent in the west end and one in the east end until 5 are heard: corridor guns come to both at T+05:00. |
| `the-transcript`, in the strip, from 09:15 | Hold one Submersible silent in the west end and one in the east end until 5 are heard: the sounds stop at T+16:00. |
| `the-transcript`, on the rock or in the strip with the other lost, until 04:00 | One Submersible alone hears 5: hold it silent in the west end or the east end until 4 are heard, then in the other for the 5th, and be out by T+05:00. |
| `the-transcript`, the same from 09:15, and with the other too late where it lies | One Submersible alone hears 5: hold it silent in the west end or the east end until 4 are heard, then in the other for the 5th, before T+16:00. |
| `the-transcript`, on the rock 04:00–09:15, and before that once the third asking is made | Until T+09:15 keep any Submersible on the rock in its ring, silent: corridor guns come over the strip's west end and its east end. |
| `the-transcript`, on the rock 09:15–13:15, with a third asking made from 09:00 to 13:00 | Until T+13:15 keep any Submersible on the rock in its ring, silent: corridor guns come over the strip's west end and its east end. |
| `the-transcript`, and `the-ears` once five are heard, in the strip, between it and the rock's ring or in the closure, from 04:00 to 09:15, and from a third asking until the escort's next leg, then about the frame and north of it too; `the-ears` after one made from 16:00, to the close | Guns come: take any Submersible in or just south of the strip to the rock, any in the closure or near the rows to the rows' ring, not silent. |
| The same two rows at the same hours, on the rock east of its ring | Guns come: take any Submersible on the rock, east of its ring, down to the western slope, not silent, and go silent there. |
| `the-transcript`, near the rows at any hour, and in the closure at the others, but for 09:15–13:00 there | Take any Submersible in the closure or near the rows north of it to the ring over the rows, silent, and hold it there: it hears 5, out of every corridor gun. |
| `the-transcript`, farther east, until 14:15 and the third asking | Take any Submersible far to the east, north of the corridor, west to the ring over the rows, silent, and hold it there: it hears 5, out of every gun. |
| `the-transcript`, there from then on, and at any hour in the corridor east of the frame; `the-ears`, in either once five are heard, and from 16:00 whatever is heard | Bring any Submersible in the corridor's east, or north of it, home by the north-east and the eastern shoulder, silent, clear of every gun. |
| The same two rows at the same hours, south of the corridor and short of the shoulder's ring | Take any Submersible on the shoulder, south of the corridor, to the eastern shoulder's ring, silent: no gun reaches it there. |
| `the-ears`, five heard and one near the rows, 03:30–09:15, and before that once the third asking is made | Until T+09:15 keep any Submersible near the rows in the ring over them, silent: corridor guns come between there and the strip. |
| `the-ears`, the same until 13:15, with a third asking made from 09:00 to 13:00: from 13:00, or with eight heard | Until T+13:15 keep any Submersible near the rows in the ring over them, silent: corridor guns come between there and the strip. |
| `the-ears`, the same until 16:15, with one made from 13:00 on, and from 16:00 whatever is heard | Until T+16:15 keep any Submersible near the rows in the ring over them, silent: corridor guns come between there and the strip. |
| `the-transcript`, on the rock, with a third asking made from 13:00 on | Until T+16:00 keep any Submersible on the rock in its ring, silent: corridor guns come over the strip, and no more is heard from it. |
| `the-transcript`, on the slope or short of it, with one made from then on | Corridor guns come over the strip until the sounds stop at T+16:00: no more is heard, so keep the Submersibles silent where they are. |
| `the-transcript`, from 13:00 at the seat or on the way, 14:15 on the western slope, 15:25 on the rock | The sounds stop at T+16:00: a Submersible not on its way to the strip by now hears no more of them, and any on its way goes on. |
| `the-transcript`, with both Submersibles lost | No Submersible is left to hear the rest: keep the Choristers and the Cruiser silent where they began, out of the corridor's guns. |
| `the-transcript`, past saving | Fewer than 5 of the 10 sounds were heard, and no more can be. |
| `the-slope` | Have 6 of your 8 Choristers on the Kell Slope, the map's southern 500 m, at T+19:00, and leave them silent where they began until T+16:00. |
| `the-slope`, one of the nine in the corridor's east or north of it, and over the rows until the third asking is made | Bring any Chorister, or the Cruiser, north of the corridor or in its east home by the north-east and the eastern shoulder, silent, clear of every gun. |
| `the-slope`, one of them in the closure or about the frame, until then | Take any Chorister, or the Cruiser, in the closure or near the rows to the ring over them first, silent: other ways home are under corridor guns. |
| `the-slope`, one of them in either of those or over the rows, from then on | Keep any Chorister, or the Cruiser, in the closure or near the rows in the ring over them, silent: no gun reaches it there, as they do on most ways home. |
| `the-slope`, one of them in the strip or on the rock | Bring any Chorister, or the Cruiser, in the strip or on the rock home by the western slope, silent: straight east to the Kell Slope is under corridor guns. |
| `the-slope`, the same from 04:00 to 09:00, and once the third asking is made | Guns come: bring any Chorister, or the Cruiser, in the strip or on the rock to the Kell Slope by the western slope now, awake. |
| `the-slope`, from 16:00 with one of them north of the shoulder's ring and the third asking made | Take any Chorister, or the Cruiser, north of the eastern shoulder to the ring on it first, silent: from there the Kell Slope is clear of every gun. |
| `the-slope`, from 16:00 with one of the nine away and any of the eight where they began | Send the Choristers on the shoulder to the Kell Slope now: 6 of your 8 have to be on it, the map's southern 500 m, at T+19:00. |
| `the-slope`, from 16:00 | Send the Choristers to the Kell Slope now, and the Cruiser with them: 6 of your 8 have to be on it, the map's southern 500 m, at T+19:00. |
| `the-slope`, past saving | Fewer than 6 Choristers are left to stand on the Kell Slope. |
| `the-ears`, and with one in the closure or near the rows from 09:15 until eight are heard or 13:00 | Have 2 of your 3 listeners, Submersibles and Cruiser, on the Kell Slope at T+19:00, and leave the Cruiser silent where it began until T+16:00. |
| `the-ears`, five heard and one in the strip, until 04:00 | Bring any Submersible in the strip to the western slope now, and go silent there: corridor guns come by T+05:00 and leave at T+09:00. |
| `the-ears`, five heard and one in the strip, from 09:15, and from 16:00 whatever is heard | Bring any Submersible in the strip home by the western slope, and go silent there: straight east to the Kell Slope is under corridor guns. |
| `the-ears`, over the rows or between them and the strip: five heard until the escort's hours and from 13:00, eight in between, and from 16:00 whatever is heard | Bring any Submersible over the rows, or south of them, to the strip's east end, silent: straight to the Kell Slope is under corridor guns. |
| `the-ears`, the same from 14:15 | Bring any Submersible over the rows, or south of them, to the rock, silent: straight on to the Kell Slope it is under corridor guns. |
| `the-ears`, in the closure or near the rows, beside that way, at the same hours and before one that is in it | Take any Submersible in the closure or near the rows to the ring over them first, silent: other ways to the Kell Slope are under corridor guns. |
| `the-ears`, near the rows, with a third asking made from 16:00 on | Leave any Submersible near the rows there, silent, out of corridor guns, and send the others to the Kell Slope now. |
| `the-ears`, five heard and one on the western slope or short of the Kell Slope, and on the first from 16:00 whatever is heard | Take any Submersible on the western slope, or short of the Kell Slope, on to the Kell Slope's ring, silent, and keep it there until T+19:00. |
| `the-ears`, one on the rock, from 16:00 | Send any Submersible on the rock down to the Kell Slope's ring now, and go silent there: it has to be on the slope at T+19:00. |
| `the-ears`, from 16:00 | Send 2 of your 3 listeners, the Submersibles and the Cruiser, to the Kell Slope now: they have to be on it at T+19:00. |
| `the-ears`, from 16:00, with the Cruiser in the strip or on the rock | Send 2 of your 3 listeners to the Kell Slope now, for T+19:00, the Cruiser by the western slope. |
| `the-ears`, with it in the corridor's east, or north of it on the way round | Send 2 of your 3 listeners to the Kell Slope now, for T+19:00, the Cruiser by the north-east and the eastern shoulder. |
| `the-ears`, with it in the closure or about the frame | Send 2 of your 3 listeners to the Kell Slope now, for T+19:00, the Cruiser by the rows, the north-east and the eastern shoulder. |
| `the-ears`, with it in either of those or over the rows, once the third asking is made | Send 2 of your 3 listeners to the Kell Slope now, for T+19:00, the Cruiser only if a Submersible is lost, past corridor guns. |
| `the-ears`, one in the strip, from 17:25 | It is too late to go by the western slope: send any Submersible in the strip straight to the Kell Slope's ring now, under corridor guns. |
| `the-ears`, past saving | Fewer than 2 of your 3 listeners are left to stand on the Kell Slope. |
| `the-record` | How long your hulls have been classified: a dive fills it fast. |
| `the-whole` | Hear 8 of the 10, the Holdfast's among them. |
| `the-whole`, five heard, in the strip or on the rock, until 09:15 | For the Holdfast's, hold a Submersible on the rock, silent, to T+09:15. |
| `the-whole`, on the western slope, 09:15–10:15 | For the Holdfast's, send a Submersible up to the rock first. |
| `the-whole`, on the rock, 09:15–11:30 | For the Holdfast's, send a Submersible to the east end first. |
| `the-whole`, one in the strip, 09:15–12:10, or one in the closure, 09:15–13:00 | For the Holdfast's, hold a Submersible, silent, in the closure's ring. |
| `the-whole`, one near the rows, until 13:00 | For the Holdfast's, hold a Submersible, silent, over the rows. |
| `the-whole`, past saving | Fewer than 8 of the 10 can be heard now. |
| the minute before an early reading | No order can change the count now: it is read when this clock ends. |

---

## 13. Scaffold Status

What exists against this document and what does not, continuing the list
[mission-asset-recovery.md](mission-asset-recovery.md) §13 started. **This mission is built** —
the literal is `shallow.ts` (#394), the map is `kellShoulder.ts` reused literal for literal from
`seeding-thin-water`, and `missionShallow.test.ts` plays it: seventy-three tests, one of which runs
the whole nineteen minutes with no order given and finds the column whole and the count
Nobody's. The headline row held exactly as written — the system this mission teaches was already
built and had never been fired, so the work was authoring rather than engineering, and the format
was asked for nothing new. What the transcription found is below: three figures this document
printed that the shipped model does not hold — all three since corrected in the sections that
printed them — one engine bound in §2 that would have had the frame shoot its own escort on tick
zero, and the same open question, now shipped rather than proposed.

| Requirement | Status |
| --- | --- |
| The mission format — beats, predicates, registry, private rooms | **Built** (#190), and **transcribed asking it for nothing new** (#394), which is what this row predicted. `attend`, `extract`, `tolerance` and the `say`, `move`, `silent`, `creature` and `resolve` beats carry §8 and §9 entire; `MissionEmitter`'s window and optional `reading`, `choiceGroup` and `runsItsLength` all shipped before it. A thousand lines of literal and not one new field |
| **The Directorate's shallow-water penalty** | **Built, and this is the mission that fired it** (#394). `inDirectorateShallows` tests the Shelf band rather than a hard 400 m (`echo.ts`); the speed half is `DIRECTORATE_SHALLOW.SPEED_MULTIPLIER` 0.8, composed multiplicatively with Silent Running in `movement.ts` (40 → 32 → 17.6); the hull half is `DIRECTORATE_SHALLOW_BLEED_PER_S`, derived as `(1 − 0.85) / 20` (`pressure.ts`). All eleven hulls are seated inside the penalty at tick zero, so nothing is scripted — run out with no order given, every hull ends at exactly `maxHp × HULL_FLOOR` and not a point lower: 170, 442, 1,020, and 3,264 for the column. [mission-intake.md](mission-intake.md) §13 recorded it as "built and deliberately untouched"; this is where it was touched |
| **Seating the column already above the line** | **Built as authored** (#394), and still a decision rather than a necessity. The literal seats all eleven at 340 m, which is Shelf, which is the penalty, and the panel shows the bleed by 00:20 whatever the player does. The cost of the decision is unchanged: the column never *chooses* to go shallow, which is a real loss of agency and the reason §4's third movement is a table rather than a sentence |
| **A beat authored at tick zero lands one Echo pass in** | **A finding about the format, not about this mission.** A `silent` beat at `atTick: 0` fires on the first *mission* pass, which is one Echo interval — twelve ticks, a fifth of a second — into the tide, so the column stands at its idle figures before it goes quiet, and at idle the seat is Track to the escort's Cruiser (§3's 7.17). Measured rather than papered over: it is a hundredth of the first asking's twenty seconds, so Rell's book never opens on it, and every mission that seats a party silent has the same seam |
| **Map reuse across campaigns** | **Built, and it is identity rather than transcription** (#394). `ATTENDING_SHALLOW.mapId` is `SEEDING_THIN_WATER.mapId` and `missionMapById` hands both missions the same object, so a repaint for one is a repaint for the other and neither can drift; the test holds the frame's two turrets, the closure's two west-end seats and the pack's two spawn points against `thinWater.ts` itself rather than against figures copied out of §5 and §9. What [campaign.md](campaign.md) §2 rule 5 actually asks for — Drift Health carried from `seeding-thin-water` to `attending-shallow` on the same ground — is **built** (#379, against the [mission-convocation.md](mission-convocation.md) §13 pair) and keyed by map rather than by campaign, so the identity above is exactly what makes it apply here: the same object is the same ground, and this cross-campaign pair is a case the carry already survives without either document asking |
| Ten attendable emitters in windows, and two that cannot be counted | **Built, and spent** (#394). Twelve emitters on the voices' slot: ten carry a `reading` and are counted by `attend`, two do not and are worth nothing, without a single new field. Both bells are Tier 2 or better from ground the mission sends the player to — which is what makes the withholding cost something — and a run that stood under both all tide banks nothing. `attend.count` is bounded by the ten against §8's five and eight |
| The three askings, on conditions, in two choice groups | **Built** (#282) and transcribed at §9's own figures (#394): 1,200 ticks at Bearing, 1,800 and 5,400 at Classification, with the first asking's two `extract` forms keyed on `grid-spur` for `cohort` and for `ears`. Driven through the runtime's own choice-group sweep, the two `extract` forms leave the list unfired on the pass the tally form fires, so a column that stands into the closure and one merely heard for twenty seconds are asked once |
| **A scripted party un-silenced and moved by a condition** | **Built, and this mission is its first spender** (#394). Twelve conditional effects — Rell's third line, the escort's move to (1200, 1450), five `silent: false` and five `move` — hang off one `tolerance` predicate and one group and fire on a single pass. Nothing about the Holding's column is a new mechanism; what is new is that a mission's largest reserve is *authored as a consequence of the player's exposure* rather than of the clock |
| A pursuit that stops at the closure's edge | **Built** — authored legs, nothing new, and now pinned: every escort `move` in the literal, clocked and conditional alike, stands north of y 1,750 because the document says so and not because the runtime stops it |
| **The escort's eastern leg — x 2,750, corrected from x 2,800** | **A figure the transcription moved, and the document is the side that has to follow.** A Consortium Cruiser's gun is 900 m and `engagementRangeM` measures through the water column, so from (2800, 1500) at 400 m the westmost Chorister's seat at (3350, 2200) at 340 m is **892 m** off — inside the gun. A column that never moved and never made a sound would be fired on at 13:00, which makes §3's "while the column holds still the corridor does not have it at all" and §8's "the fight here is not compulsory" both false. The literal stands the leg off at **x 2,750**, 924 m, and the test pins it so a later correction back to 2,800 fails in the suite rather than in a playthrough. §5 and §9 now print the fifty metres, and both of §9's acoustic readings survive them: Contact to a silent hull still sitting in the seat, Track to a loud one |
| Guns that fire on what is in range, and turrets that listen | **Built** (`combat.ts`; `thinWater.ts` is the precedent for Sentinel Turrets on a scripted party). §7's seven-hundred-metre figure is the turret's gun, not its ears, and §5 states both — and that gun is what the row below is about |
| **§2's engine bound — the concern is four formations on one slot** | **A finding against this document, and the code is right.** Hostility in this simulation is `Owner.slot` and nothing else (`combat.ts`), and a prebuilt Sentinel Turret is spawned armed (`world.ts`), so the four separately owned formations §2 first put on slots 2 to 5 would have had the frame open fire on Rell's escort on tick zero: `frame-turret-east` stands 159 m from `corridor-corvette-one`, 251 m from `corridor-cruiser` and 354 m from `corridor-corvette-two`, all inside its 700 m gun. The literal seats all four formations on slot 2 and leaves 3 to 5 standing empty so a later split has its numbering waiting, and **§2 now says so**. Its reason survives the collapse in full, because beats address **tags** and not owners — four formations, four sets of beats, one order |
| **§7's strip table was measured to the further of the closure's two Corvettes** | **A finding against this document, and the largest of them.** §7's five rows as first printed reproduce to the decimal against `element-one` at (300, 1400) — 2.60, 1.82, 1.17, 0.71, 0.47 — but §5 seats `element-two` 150 m south at (300, 1550), nearer to every metre of y 1,850, and a hull is held by the ear that hears it first. Against that hull the table's first two rows each moved a tier: x 375 reads **4.84 at 309 m, which is Track, where §7 printed 2.60 and Classification**, and x 650 reads 2.56 and Classification where §7 printed 1.82 and Bearing. Measured as §7 measures its band — west edge where the gate stops holding at Classification, east edge the western turret's 700 m gun — the water that is quiet in both directions runs **x 659 to x 1,244 and is 585 m wide, not eight hundred**. §7's inner sentence lost more: the gate holds a silent hull at Contact out to x 1,073 and the turret has it at Contact from x 1,043, so **no metre of the band is heard by nothing at all**, where §7 printed forty-seven. **The table, the band and the sentence are now measured to the nearer hull**, which is the largest correction this document has taken. `shallow.ts`'s own header states the finding as "171 m, not eight hundred", which is the gate's Contact line against the gun rather than §7's two edges. The design survives all of it, which is why this is a finding and not a move: (1225, 1850) is nothing to the gate and outside the gun, (900, 1850) is Contact and no more at 674 m against a 550 m gun, and both of §7's five-row stations still hold their five |
| **None of the ten rows at Tier 2 from the slope** | **Built as arithmetic, and the figures moved by a hundredth.** This row asked for the claim to be asserted "by re-deriving it rather than by copying these numbers", and the test sweeps the whole withdrawal region at fifty-metre steps against all ten authored rows through `pathPropagation`: the best a submersible anywhere on the Kell Slope can do is **1.03**, a Chorister **0.91** and the Holdfast's rows **0.72**, against 1.50 for Bearing and 1.00 for Contact. The swept pair is the honest one and **§4 now prints it**, the 1.02 and 0.90 it carried having been read off a single standing at the slope's north edge. What the mission rests on is the tier and not the decimal, and the tier survives: the column cannot go down and listen |
| **Silent Running's SIG is the hull's, not the band's** | **Built, confirmed, and the one place a reader is most likely to mis-derive this document** — it was mis-derived once in authoring already, every silent figure having been taken from the top of the 3–8 band before the arithmetic was re-run (#394). `silentRunningSig` places a hull inside `SILENT_RUNNING`'s band by its idle figure — `3 + 5 x min(1, sigIdle / 60)` (`acoustics.ts`) — so a Chorister runs silent at **4.3**, a submersible at 4.8, a Cruiser at 7.6 and a Corvette at 5.3, and only a hull idling at 60 or more ever reads the eight. The test re-derives the band from `SILENT_RUNNING`'s own two ends rather than importing the private helper, and §3's four seat readings (0.66, 0.74, 0.87, 0.99) and its four awake ones (2.45, 2.73, 6.29, 7.17) reproduce exactly. [mission-radicals.md](mission-radicals.md) §13 records the same trap from the Commune's side |
| **The three askings' thresholds are ordered by arithmetic** | **A finding about `tolerance`, and now a driven one.** The predicate counts ticks at its tier *or better* (`types.ts`), so a force's Bearing tally is always at least its Classification tally, and a first asking authored above the second's threshold can fire after it — Rell saying *"it is the second time of asking"* with no first time of asking behind it. `choiceGroup` retires siblings rather than sequencing them (#282), so the ordering has to be bought in the numbers: 20 s at Bearing, 30 s at Classification, 90 s at Classification. The test walks a column held at Classification pass by pass and finds them due in that order. Still named rather than asked for, because a sequenced conditional — *fire only after beat X has fired* — is a second kind of state in a table that deliberately has none |
| **Two roles for one withdrawal count** | **A finding, not a request, and shipped as one.** `MissionUnit.role` is one string (`types.ts`), so a mission cannot both tally eight Choristers under `cohort` and three ears under `ears` and then ask one question about all eleven. This document wants the two counts separately anyway — six of eight and two of three read better than eight of eleven, and the Undermarshalcy does not round up — so the constraint improves the design and the row is recorded rather than filed. A mission that genuinely needed the union would want a `tags` argument on `extract`, as [mission-intake.md](mission-intake.md) §13 named it. **The other half of the same constraint did cost something** (#2626): `ears` is three hulls of two classes, and a reading that orders the two Submersibles took the Cruiser for one of them. `extract` and `survive` can name a class now (`hull`), which is narrower than tags and is all a reading needs |
| **A withdrawal region that is a rectangle and not a depth** | **A finding, shipped unchanged, and still the one place this document is uncomfortable.** No predicate in the union reads a hull's depth: `extract` names a region, and a region is a rectangle on the floor plan. So "under the line" is authored as *standing over the slope*, and a hull that reaches `kell-slope` at 340 m has satisfied a mission about the four-hundred-metre line without going below it. §8 prints the disagreement rather than hiding it. The shape a genuine need would take is a `depthM` ceiling on `extract` — `{ kind: 'extract'; role; region; count; belowDepthM?: number }` — which is the same query over the observer's own force that the union already permits and would cost one comparison. **This document names it and does not ask for it**, and the transcription did not need it either |
| Unwinnable as a fight | **Not nominated**, and the price is now read off the roster rather than off this table. [campaign.md](campaign.md) §2 rule 4's three missions are *Sorrowgate*'s evacuation, *Thin Water*'s retreat and the Knights' *Conclave*'s refusal. `damageMultiplierFor` puts a Consortium Cruiser at 40 a second and **44.8** in the Klaxon band, which is what §8 now prints rather than the 45 it would round to, against Corvettes at 27.8, turrets at 22.2 and the column's own 206, and a Chorister at 170 dies to one Corvette in 6.1 s instead of 7.2. The fight is a consequence of ninety cumulative seconds of Classification inside a posted closure, and is avoidable by arithmetic the mission has already shown the player |
| `runsItsLength` | **Built for [mission-intake.md](mission-intake.md), needed here for a different reason, and proved by fixture** (#394). All three terminal rows can be true together from about the fourth minute on. They close the tide on that pass without the flag, and run to the authored `resolve` with it: here that is the difference between a tide that turns at 19:00 and one that turns as soon as five are heard and the column is down. Until #2626 two of the three were shown at 18:00, and it was the last sixty seconds |
| `fauna: false` with two authored creatures | **Built** — the flag is Attendance's, the beats are Thin Water's own points, and the reason is Intake's: the default seeder is a skirmish roster and cannot put animals in named places. The transcription found one trap in it: a driven creature holds its species' `workingDepthM` unless the commitment carries a depth, and a Draymaw's is the slope's own 900 m, so both `spawnAt` and `driveTo` carry §11's authored 880 |
| "Already seen" briefing variants | **Built** (#378, shipped in #395) **and this mission authors none.** `MissionHeader.briefingVariants` is an ordered list of `{ scene, briefing }`, first match wins, selected client-side off the progression record's seen-scene set, so the room is never told which text was read — which is exactly what [campaign.md](campaign.md) §1 asks for. Four missions author variants: `seeding-thin-water` and `seeding-convocation` on `marr-plateau-filed`, the scene *Tend*'s sweep latches when it files Marr's gardens, and `ledger-baffle` and `attending-the-dome` on each other's hearing of the Fourth's closure. Shallow has no scene to key on, and the reason is §1's own: the one about a garden is a Commune sweep's filing, and what a garden decides about the deep is not sent to those below. Korrin's five paragraphs are arithmetic and no news, and a variant would have to give her news |
| The region pressure grant, the `ground` beat's, and the held non-tender | **Built** (#391) **and deliberately unspent here.** `MissionRegion.pressureBonus` rates every hull standing in an authored rectangle over its own PR; `pressureBonus` on a `ground` beat turns that grant on, off or up at a tick without repainting the water; `holdsMovement` now honours a held non-tender. This mission spends none of the three, and the map is the reason: the deepest water on it is the slope's 900 m, §11's depth table has no hull standing under its own rating, and there is no freight to hold (`escortRadiusM: 0`). **The Grid Spur is the one Mid-Water ribbon north of the strip and what it gives back is speed, not pressure** — a hull that dives to its 420 m floor leaves the Shelf band and walks at forty again, which is the penalty ending rather than a grant beginning, and needs no field at all |
| Progression — the fifteen per cent carried forward | **The record is built; the carry is not** (#371, #374). `packages/frontend/src/progression/store.ts` keeps a per-mission history and the campaign board reads it, so it is no longer true that nothing remembers a mission was played — cross-mission Drift Health (#379) and permanent attrition (#380) now stand on it ([campaign.md](campaign.md) §11). What is still absent is a hull that arrives at mission 5 carrying what mission 4 took out of it, so §10's sentence about the column reaching *Trench Awakening* at eighty-five per cent is **prose only**, and deliberately not asked for here ([mission-item-nine.md](mission-item-nine.md) §13, the row every campaign leans on and none owns) |
| A silence order | **Not authored, and the absence is a claim.** [habitats.md](habitats.md) §8: the Directorate's hush is written, the court's is enforced, and everybody else's is courtesy — "a mission on a plateau or in the Holding should price them as such". The plateaus' hush at the watch-edge is the loudest example of that in the bible and this mission declines to enforce it, which is the difference between attending somebody's ground and policing it. The literal carries `silenceCeilingSig: 100`, `debtCapS: 0` and no `arrayTag`, so the ledger never runs |
| In-mission character speech, heard | **Heard** (#381) — the channel [mission-sorrowgate.md](mission-sorrowgate.md) §13 records, and the [audio-direction.md](audio-direction.md) §13 hail under every line. Eleven clocked `say` beats and five conditional ones — three of which are Rell's first asking reached three ways — are authored, asserted in their order, and hailed and read: Rell's and the watch at Kell's edge in the plateaus' breath, the rest in the cohorts' ticks |
| The mix — a garden heard from a bare rock, and two bells nobody counts | **Partial.** The water is quiet over the gardens' kelp and not off it ([audio-direction.md](audio-direction.md) §9, "The regions"); the rows and the two bells are not started. §6's whole argument — that the loudest things on the map are worth nothing and the quietest are worth everything — now exists in prose, in a detection table, in a literal and in seventy-three tests, and not yet in the sound of a row or a bell |
| **Where a sound is heard from, and the way there and back** | **Built** (#2626), after three blind days of the earned campaign were lost by sitting still, by going where the briefing puts the sounds, and by going round. No hull, price, gun or hour moved. The first and the third row read by the Submersibles' place and the hour, each place has a ring, and both rows about the slope stand from 00:00 |
| **A reading that asks for two things at once** | **Built** (#2626): `also` on a `states` entry, a second predicate over the player's own force. On the western slope *with five heard* the row takes the listeners home, and without them it sends them up. Place alone could say only one of the two |
| **A reading that asks when a beat was made** | **Built** (#2626): `onceFired` on a `states` entry names a choice group of conditional beats, and may set the hour it has to have fired from. The third asking stands the escort over the strip until its next leg, and which leg that is depends on when it was made. The tally alone could say only that it had been, and a row that read it so kept the listeners out until 13:15 for one made at 03:20 |
| **An `attend` row with nobody left to hear** | **Built** (#2626) into `gapped`, out of [mission-attendance.md](mission-attendance.md) §12. It asked only whether enough sounds were still to come, so the row stood open to the end over a column that had been sunk at 01:04 |

### One question this document does not settle

**Whether a mission may state a depth its predicates cannot read.** §8's `the-slope` says *under
the line* and counts *over the slope*. The two coincide for every route a player would take, the
vent under-run being the one place under the line that is neither the closure nor the slope — but they are not the same
sentence, and a later mission on ground where they diverge (a shelf with a deep pocket, a
corridor that dips) would find the objective saying one thing and scoring another. The two ways
out are the `belowDepthM` row above and a discipline that a withdrawal region is authored only
where its floor and the fiction's line agree. **This document took the second, the literal
shipped it unchanged, and the question is now asked from inside a built mission rather than from
a specification**: `the-slope` is an `extract` over a rectangle in `shallow.ts`, no predicate in
the union reads a hull's depth, and nothing in the transcription or in nineteen minutes of play
wanted one. So the first way out is still there to be argued for by whoever finds the ground
where the two sentences come apart, rather than half-taken here.

---

## Related

- **[campaign.md](campaign.md)** — §6, whose fourth row this specifies; §2 rule 5, applied across campaigns for the first time; §2 and §10, whose rules it is written under
- **[mission-thin-water.md](mission-thin-water.md)** — the same rock from the other side: the map literal, Rell's book, the frame's turrets, the closure's west-end seats and the pack's own points
- **[mission-convocation.md](mission-convocation.md)** — the tide before: the bell rung off-tide, the rows turning at twelve, and the count read at the watch's edge
- **[mission-attendance.md](mission-attendance.md)** — the attend instrument, aimed at the Shelf; "what is above the Lid is not attended", and the line this mission stands on
- **[mission-intake.md](mission-intake.md)** — the Chorister put in the roster and not fielded, the ×0.4 the Drift hears this faction at, and `runsItsLength`
- **[mission-the-dome.md](mission-the-dome.md)** — The Attending 3, which handed the column the ping this mission carries and cannot spend
- **[mission-trench-awakening.md](mission-trench-awakening.md)** — The Attending 5, where the Directorate's own shallow band is 1,800 m and the Rift's is 340
- **[mission-conclave-attending.md](mission-conclave-attending.md)** and **[mission-first-arrival.md](mission-first-arrival.md)** — The Attending 6 and 7: the Chorister sent where a submersible cannot go for a written reason instead of a physiological one, and a column that learned tempo at thirty-two spending it at forty
- **[systems-depth.md](systems-depth.md)** — §1, the bands and the line; §2, the fast loud descent and the slow silent climb; §3, the penalty this mission is made of
- **[systems-echo.md](systems-echo.md)** — §3, PF 1.00 and the layer that is not a lever here; §4, the tier a row is entered at; §5, the button that buys nothing above the line
- **[systems-combat.md](systems-combat.md)** — §4, the gun that fires heard or not, which makes seven hundred metres of the spur a turret's water
- **[bestiary.md](bestiary.md)** — §2, the aggro ladder and the ×0.4 every Directorate hull is heard at; §4, the Draymaw's band and its pursuit
- **[units.md](units.md)** — the Chorister, the Abyssal Submersible, the Cruiser hull and the Sentinel Turret on the other side of the water
- **[habitats.md](habitats.md)** — §6, Mara Tessen and the Fourth's freight galleries; §8, the hush that is courtesy and is priced as such
- **[world-map.md](world-map.md)** — the Kell Shoulder, Kell Plateau's two hundred, and the corridor that runs the air
- **[culture.md](culture.md)** — §1, asking as the thing this faction does not do; §3, the four registers §12 is tested against
- **[characters.md](characters.md)** — Korrin, who cannot come, and the sentence she says anyway
- **[timeline.md](timeline.md)** — 197 PC and the bell that is still theirs; 205 PC, the letter this mission serves a second time
- **[maps.md](maps.md)** — how a mission map is written, and why this one is not in the catalogue
- **[glossary.md](glossary.md)** — mission outcome, the partial that is a result, and the silence order this mission does not impose
