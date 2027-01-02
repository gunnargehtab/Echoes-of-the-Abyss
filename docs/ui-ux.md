# UI/UX — Reading the Echo Layer

> [systems-echo.md](systems-echo.md) §9 lists five non-negotiables and defers the rest here. This document is the rest.

**Glossary:** See [Glossary](glossary.md) for authoritative term definitions (SIG, PF, HYD, PR, Resolution Tiers, Active Sonar, Silent Running, Echo Marks).

---

## 1. Principles

1. **Fidelity law — pixel precision equals information precision.** A Tier-1 return is drawn as a haze because a haze is genuinely what the server sent. Any UI that renders a low tier crisply is telling a lie on the server's behalf.
2. **The client cannot know more than the player earned.** Detection is server-authoritative and per-player ([tech-stack.md](tech-stack.md)); the client never holds enemy state it is not rendering. The UI has no hidden layer to leak.
3. **Ear leads eye.** Visual marks fade in on a delay so audio always arrives first ([audio-direction.md](audio-direction.md) §2), and every audio-only cue has a visual mirror (§11).
4. **Own loudness is always on screen.** Never a submenu, never a toggle.
5. **Nothing that costs you information may be an accident.** The ping is previewed before commit, always.

---

## 2. Screen Layout

```text
┌────────────────────────────────────────────────────────────────────────┐
│ SIG ▓▓░ band · NODULES · CRYSTAL · BERTHS · DRAW · TRACKED  map T+ · n │
│ ┌──┐┌──────────────────┐                          ┌──────────────────┐ │
│ │D ││ ORDERS   SIG …   │                          │ CONTACT LOG    ▾ │ │
│ │E ││ open  …          │                          │ T+04:12 …        │ │
│ │P ││ 7 withheld     ▸ │        world view        └──────────────────┘ │
│ │T │└──────────────────┘                                               │
│ │H │                                              ┌──────────────────┐ │
│ └──┘                                              │ IN THE WATER   ▾ │ │
│                                                   │ T+09:00 …        │ │
│                                                   └──────────────────┘ │
│                                                                 ┌MENU┐ │
│                      hint line — why a press did nothing               │
│ ┌───────┬───────────┬──────────┬───────────────┬─────────────────────┐ │
│ │ SCOPE │ SELECTION │ FLEET  n │ BUILD FOUNDRY…│ PRODUCTION          │ │
│ │       │ name  PR2 │ ▢▢   ▢▢  │ ┌──┬──┬──┬──┐ │ BASTION HARVEST 14s │ │
│ │(scope)│ hull ▓▓▓▓ │ 1 2 3 4 5│ ├──┼──┼──┼──┤ │ ▓▓▓▓▓▓▓░░░░░░░░░░░░ │ │
│ │       │ six stats │ IDLE     │ └──┴──┴──┴──┘ │ FOUNDRY idle      — │ │
│ └───────┴───────────┴──────────┴───────────────┴─────────────────────┘ │
└────────────────────────────────────────────────────────────────────────┘
```

The world view is the whole screen above the console; every panel floats on it as
glass ([art-direction.md](art-direction.md) "UI Direction"), and the centre of the water
stays clear — contacts appear in the world, not in a list.

**A mission with nothing to build drops the strip's readouts that cannot move.** Where a
mission has locked construction (§10.5's lock list), `NODULES` stands only while the player
holds some or has seen a Nodule field, which is `CRYSTAL`'s rule; `BERTHS` only while
something grants a berth; and `DRAW` only while draw is made or asked for. Sorrowgate's strip
read `NODULES 0`, `DRAW 0/0` and `BERTHS 6/0` in threat ink on a mission with no economy, and
a newcomer read the red berths as an error (#1586). Shift Change's quota is in Nodules, and
its fields keep that readout on the strip.

**Nothing on the HUD states a figure before the room's first snapshot.** Until one lands,
every figure a snapshot carries is a default nobody has sent. So the SIG figure and its band
word, the stockpiles, `BERTHS`, `DRAW`, the contact count, the clock, the unit count,
the fleet block's counts and all the production block says but its title (§12.5) are held
back. The SIG meter itself stays, in §3's pre-snapshot form, and the contact count's place shows
the connection status. A resumed match read `SIG 000`, a zero economy, `0 HULLS` and `T+00:00`
for about 1.5 s, and three fixes held them (#1693, #1697, #1719). Until a match is under way the
HUD has nothing to report at all, so it is put away, its floating panels with it, while a join
waits or has failed and in the ready room (§14). A wait lasts until the seat and the match's own
state are both in, since they follow the join in messages of their own, and until the HUD has
drawn in its navy's glass. The notice stands until then, and the HUD and its panels come up
together, with the result beside them where the match ended while its player was away.

Three panels float above the console, each anchored to a corner so it scales from that
corner (§11): the orders panel (§10.5) top-left, clear of the depth ribbon and the band
labels beside it (#1650), 288 px wide at 100% UI scale, its glass's band within that, so it
stands from x 96 to 384; the contact log (§10) top-right, 340
px wide and at most 30% of the screen's height; and the mission log bottom-right, clear of
MENU (§12.5), 340 px wide and at most 18%. In a window of 900 px and under the log runs from
the orders panel's left edge to 10 px from the right. Its foot stands over the depth
readout as well as over MENU, so it covers neither the depth ladder nor its readout
(#2222). Its head stands at least 8 units under the orders panel's foot as that panel is
drawn, so no objective is covered: the log is a text box and scrolls, so it gives up height
first, and only as much as the orders on screen need, down to a title, a speaker and one
line, and keeps its newest line in sight as it does. The orders panel there takes 46% of the
window's width and its glass's band, more above 100% and as its type yields (§11), and ends
at least 10 units from the right edge. Its height has no share there either: it is as tall
as what it holds, up to the room over that least log, which is the window's height in HUD
units less 426, and never under 100 (#2341). Orders that outgrow that room at the smallest
type scroll. With every row revealed, an objective is then out of sight at 100% on 5 of 29
missions at 480 × 800 and 2 at 800 × 900, and at 200% on about half at 480 × 1,376. A window
under about 390 px tall does not hold both panels, and there the log's head stands over the
orders panel's foot. The orders panel is the narrow one because it is the tall one: in the
frames the glass was taken from, about 5,000 px of a 340 px orders panel lay in the centre
of the water, and at 288 px its edge stops at x 384 of 1,920, a fifth of the way across
(#2182).
Those caps are the panels'
whole claim on the water, and they were cut from 40% and 24% (#1532) because at 1440 × 900
the three together covered a third of what the console leaves. The orders panel has no
share of its own: it is as tall as what it holds, up to the room between the strip and the
hint line, because every objective in it has to be on screen at once (§10.5). Its foot also
stops above the depth ribbon's readout, which stands 42 units taller over the console than
the hint line does: a preview such as `DIVE · BREAKS SILENCE` runs under the panel, and a cap
read off the hint line alone covered its top (#1668). A 38% share hid
Sorrowgate's withheld list under the panel's foot from 13:40 at 1440 × 900 (#1593).

**The depth readout and a passing hint stand on glass** (§12.5, #2182). The readout is a
capsule 44 units tall at the ribbon's foot, 18 clear of the console, as wide as its line and
144 at the least, rimmed `#8CF0E1`. Its words are set at 20 px in the glass's text ink,
`1,140 m`, after the lead hull's bead, a ring round a dot in the friendly ink, red while the
hull is crushing; a preview while Alt is held (§8) keeps its own inks. The ribbon's pane ends 8
above the capsule. The hint line takes a capsule of its own, 44 tall and 8 clear of the
console, centred over it and rimmed `#FFA0E6` over a field lit faintly in the asks ink, its
words in the asks ink, only while it carries a refusal or a prompt an armed key puts there, a structure being
placed or an attack-move waiting on its click: the player just pressed something, or is
asked for the next click. The rest of the time the hint stands bare on its row beside the
scope, since it stands all match and a capsule there would stand over the water all match.
The capsule is as wide as its line, centred, and keeps 156 units from each edge of the
screen, clear of MENU, or 8 from the readout's capsule where that reaches further, since a
preview at 20 px runs it to about 380 to 420 by navy. The mission log's foot stands over the
capsule's row, so the two never meet, however wide the line (#2223). The line drops its last
clause until it fits, as the bare
line does, so a prompt leads with what the next click does, and the attack-move's ends
with the count of hulls it moves; a line that still does not fit, a long refusal having
no clause to drop, stands bare rather than on the capsule's band. Bare, a refusal, or a
prompt down to its last clause, still longer than its row wraps at a word onto rows above it,
no word of it dropped: up to four rows in all, which stop under the orders panel's cap, each
ending short of MENU and of any floating panel beside it (#2219). Where four rows cannot hold it, it
stays one line and runs off the screen. On 1,280 px that takes one of the longest previews of a
held Alt at 200%, such as `DIVE 72 SIG · FLOOR · PR EDGE`, and letting go of Alt wraps it. The owner took both
capsules from the glass frames on 20 December 2026: "a refusal or a prompt", which is read
here as every prompt a key armed in the asks ink, since the capsule is lit in that ink and
the frames' own capsule held a prompt to fire (#2182). On 21 December 2026 the owner took the
rest of both as the frames draw them: the readout wholly, at 20 px after a ring round a dot,
in the frames' row 18 over the console, and the asks ink for every line in the hint's
capsule, a refusal's too, over the asks ink for a prompt and the label ink for a refusal
(#2182).

**The console is a deliberate break with this section's old 22% chrome budget, and the
argument is written down rather than assumed.** The budget was set against a HUD of
floating panels and an 80 px command bar, where everything not on screen was one tab away.
The console spends more — 16% of a 1080p frame for itself, and about 37% once the
strip, the logs, the orders panel and the ribbon were counted in the frames the glass was
taken from (#2182), whose console was 74 px taller — and buys permanence with
it: nothing sits behind a tab, so production is a fact the screen carries rather than
something a commander goes looking for, and a command cell never moves, which is the one
thing muscle memory can hold. The three directions this was chosen from, and what each of
them broke, are in [concept-art/hud-mockups/](concept-art/hud-mockups/README.md).

Two rules the break does **not** touch, and may not. The centre of the world view stays
clear: the console is resident chrome at the foot of the screen, never over the water, and
the two capsules that stand on the water over it, the depth readout and MENU, keep to its ends.
They share a row, and in a window under 577 units a long preview would run the one into the
other, so its words step down until 8 units are clear between them.
And every block shows own force only — the production block reads the player's own yards,
and a hostile count anywhere in this console would be §10.5's maphack in a numeral.

**A block is dropped rather than squeezed** when the window is too narrow for it, because
a block narrower than its content lies about holding it. The order is what each costs to
lose: the fleet block first, since the hulls in hand are also on the selection card and the
groups are also the digits; then production, reluctantly, since its being visible without a
tab is the console's whole argument; then selection, since the world view carries a hull's
state on the hull. The scope and the command card never go — one is the only view of the
whole map, the other is the mouse's route to every order.

**Nothing scrolls except a text box.** A panel is not a page. An objective under the fold
is an objective the player has not been given, and a screen that runs off the bottom hides
a control behind a gesture the game never taught. So a screen and a panel **fit what they
hold** — at every width the game supports and across §11's 75–200% UI scale — by dropping a
block (above), by grouping what repeats, or by being written shorter, and the orders panel
also by its type yielding to its room (§11). When something will
not fit, what it holds is cut down; a scrollbar is not the answer, because it makes the
part that did not fit invisible rather than absent, and the player cannot tell the
difference.

The exception is a **text box**: a region whose content is prose to read or an append-only
feed whose newest line is the one that matters, where going back through the rest is a real
activity the game means to support. There are four — the contact log (§10), the mission log,
the briefing and the record's pages (§14) — and each scrolls inside its own box while the
screen around it does not. The objectives panel (§10.5) is deliberately not one: it states
what is being asked *now*, and every objective in it has to be on screen at once.

**A panel may fold, and a fold is not a scroll.** A scrollbar hides the part that did not
fit and says nothing about it; a fold is a control the player pressed, and it keeps saying
what it holds. Three things fold, each to a form that still reads: the contact log and the
mission log to their title and their newest two rows (§10), and the orders panel's list of
withheld actions to its count — `7 actions withheld` (§10.5). Nothing else folds, and the
objectives themselves never do. Four rules bind every fold:

- **It is a real button in the panel's title strip** — in the tab order, carrying
  `aria-expanded`, so a screen reader announces the state it moved to.
- **The player folds it, never a timer and never the pointer.** An idle auto-fold that
  opened on hover was weighed and refused: a panel that grows under the cursor while the
  player is giving orders on the water catches clicks meant for the water, and a fold
  that happens on its own is a change the player did not make and may not see happen.
- **A fold never hides a row the moment it arrives.** The newest row is the one a folded
  log keeps, so a line that lands while it is folded is on screen; an older one leaves the
  screen only when a newer one has taken its place.
- **What is folded stays in the document.** It is hidden, not unmounted, so the live
  regions keep announcing and the text is still there to copy the moment it is opened.

A log's fold is remembered on the device, as a convenience to whoever sits at it, because
nothing in a log is a rule. The orders fold is not remembered, for the reason §10.5 gives.

**A console row is a pointer target.** Its rows are what set the console's height rather than
taste. The command card is a grid, four columns wide and three rows deep, so that a cell is one
size at any width the console itself fits on, and the production rows and the fleet's chips
stand three deep beside it. The row the grid replaced gave each button as much width as its
label wanted, so a long roster ran off a narrow screen and the fix was to truncate the labels.
A row is 36 px tall. It was 44, §11's floor for a target, until 25 December 2026, when the owner
took smaller targets for a console 24 px lower (#2365); §11 says what that costs and what gives
it back. So a block is 164 px tall, its glass's rim band, its title and three rows, none of
their words on the band (§12.5, rule 3), and the console is 172 px, a block and the 8 px under it.

**The tabs have no row of their own.** Until December 2026 they had: a row of 44 px capsules
over the blocks, the tabs at one end and MENU at the other, which made the console 246 px.
On a 1,920 px screen that row was 500 px of capsules and 1,400 of water that took every left
click: no hull could be picked there, no selection box begun and no armed order placed. The
owner asked for a lower console, so that more of the screen is the game's.
The tabs now stand in the command card, where the other blocks have their title, over the
page they turn. MENU stands on the water over the console's far end, as the depth readout
does over the near one, and the water between them is the player's again. A tab and MENU both
keep §11's 44 px (§12.5, "The tabs and MENU"). What went is the card's own title and the line
beside it: the lit tab names the page, and the selection card names what the orders go to.

One more way to a lower console was weighed and refused: two rows of cells in place of three.
They make a command card 559 px wide, which costs a 1,440 px window its fleet block, and leave
the fleet and production cards a row short.

---

## 3. The SIG Meter

The permanent element. Top-left, 240 × 12 px at 1080p, in the strip with its readout beside
it: the value to the tube's left and the second line to its right, so the meter and both
lines share the strip's one row (#2182). On the glass the value stands at 30 px between
`SIG` and `/ 100`, a scale stands over and under the tube, and the mix's word follows the
second line (§12.5, "What stands on the glass"). Where the strip runs short `/ 100` goes,
then the tube is half as long and, last of all, the second line goes. The value, the tube and
its stops never do, and none of it turns on what the meter reads.

| Property | Spec |
| --- | --- |
| Value shown | **Peak SIG across the player's units**, not the average — the loudest unit is the one that gets you found |
| Numeric readout | `SIG 042 / 100`, monospaced, zero-padded so the digit count never shifts. The glass sets its three parts in three sizes, and its control speaks them as one line |
| Colour stops | 0–29 `#3FA86A` · 30–64 `#F2B233` · 65–100 `#E0452F` |
| Transition | Snap at the boundary, do not blend. A threshold crossing is an event and must read as one |
| Spikes | Firing and ping bursts render as a lighter overlay bar that decays over the burst duration, so the player sees the transient separately from their baseline |
| Second line | `n UNITS · m LOUD` where *loud* means SIG > 60 — the number that predicts trouble. While a mission's silence order is in force, read in §10.5's header, it is `ALL n UNITS · m LOUD`: the order binds an authored set, the meter still counts every hull, and the word says which of the two this is (#1586) |
| Before the first snapshot | Per §2, an empty bar over `SIG --- / 100` in dim ink, with no second line. The meter stays on screen, as §1.4 requires, and states no figure; `---` holds the three digits' width |

When a unit crosses into the red band, the meter flashes once and the contact log records it. Players must be able to answer *"why did they find me?"* after the fact.

---

## 3.5 Loudness on the Hull

§3 is a **fleet** instrument. It reports a peak, which is the right number for *"is my force
loud"* and cannot answer either of the two questions a player asks next: **which** hull, and
**how far does that carry**. A max says nothing about the hull under it, and SIG says nothing
about the water around it.

Two marks answer them, and both are drawn on the hull rather than in the corner, because
that is where the question is asked.

### The collar

A gauge ring around every own hull, **outside every other mark about that figure** — past
the crush ring and past the selection ring, clearing the latter by **12% of the figure's own
radius**, never less than 4 m.

A share and not a flat metre count, because the renderer draws figures from a **7 m**
half-extent (a 14 m craft) to a **220 m** one (a Bastion's footprint), and no fixed gap
serves a 31× range: at a flat +6 and +8 the collar and the selection ring sat 29% of a craft
apart and **1.8% of a Bastion** apart, which on screen is one circle. Outside rather than
between, for a second reason — a collar that crossed the selection ring as the figure grew
would be exactly coincident with it at the size where it crossed, which is a rule that
guarantees the collision it was written to remove.

**It rings the figure as drawn.** A hull hangs by its centre (#955), so its position is the
middle of its model. A structure stands on the seabed, so at the 55° home frame its roof
climbs the screen from its footing, and a ring about the footing ran across the roof (#1583).
So a structure's collar and its selection ring both sit about the centre of its model, and
move together: at the home frame a structure's centre stands further up the screen than the
collar clears the selection ring by (a Foundry's by about 39 m, against a 19 m clearance), so
moving one alone would cross the other. The build and health bars and the rally course stay
on the footing, which is where the structure meets the seabed. The ring keeps its radius
rule, so a footprint wider than its half-length still grazes the collar at its corners.

| Property | Spec |
| --- | --- |
| Track | The full circle, in chrome at low alpha. A gauge is unreadable without the dial it sweeps — and a dial drawn under the selection ring is a dial the player never sees |
| Ink | [style-neon-noir.md](style-neon-noir.md)'s glow recipe: a core at full opacity under two halo layers, which is that section's hard cap. Neon is edges and strokes, so the sweep is lit rather than filled |
| Glow | **The halo rides SIG**, narrowing and dimming together, so a fleet running silent barely lights the chart and the hull that opened its drives is the only thing burning. The core never fades — the halo is atmosphere, the core is the reading. A halo of equal weight on every emitter turned a base into a light show and made the loudest hull no easier to find, which is that doc's own named failure mode |
| Crackle | Radial noise on the sweep, on the 200 ms Echo grid, **its width riding SIG** — sub-pixel in Silent Running, widest at the top of the red band. It is in the mark because it reports loudness a second way, not because it is pretty; see that doc's "Motion and FX timing". Frozen, not removed, under reduced motion (§11) — the width is the information and the width does not move |
| Sweep | `SIG / 100` of a turn, from **12 o'clock, clockwise**. SIG 100 closes the circle |
| Ink | §3's stops, snapping at 30 and 65 — the same ramp, so the hull and the meter never disagree about which band a hull is in |
| Drawn for | Every own hull **and every own structure**, every zoom, selected or not. It is the permanent element §1.4 makes of the meter, per emitter |
| Never | Animated, and never a count of anything hostile |

![Four hulls and two structures at the fleet's own base, each wearing a track circle with
an amber sweep from twelve o'clock; the quiet scout on the left wears a short green
one](screenshots/issue-731/collars.png)

![The same fleet with one hull in Silent Running: its collar is a green sliver at twelve
o'clock and the meter still reads the fleet's peak of 64](screenshots/issue-731/silent.png)

![The same hull one ping later, its collar closed to a near-complete red circle with the
meter at SIG 095](screenshots/issue-731/ping.png)

Those three are one hull across three states, and they are the argument for the mark: §3's
meter reads 64, 64 and 95 through all of them, because it is a peak and a peak is not an
attribution. The collar says *which*.

**The sweep is the information and the colour is the confirmation.** An arc length reads
without hue at all, which is what makes this mark survive §11's palettes rather than depend
on them — a player who cannot separate the amber stop from the red one still sees three
quarters of a turn.

![A selected Bastion: its white selection ring and, clearly outside it, the collar's track
with an amber sweep about a third of the way round, matching the card's SIG
35](screenshots/issue-731/selected-structure.png)

**A structure wears the same collar as a hull**, by the same rule rather than at a lane of
its own — the share above is measured off whatever figure the collar captions, and only the
selection ring it clears differs (a hull's is at +8, a structure's at +14). It is the same
question about the same scale: an anchored array is an emitter, and a base is the loudest
thing most players own. One mark for it and another for hulls would be the HUD saying
loudness two ways. It is also the one figure §3's meter deliberately leaves out — the meter
is a peak across the player's **units**, structures excluded since #623 — so without the
collar a base's loudness has no permanent readout at all.

### The reach ring

The audible circle already drawn for a **selected** hull is drawn for **any** hull at or
above §3's amber stop, at lower ink.

A fleet in Silent Running draws none at all: §7 floors a silent hull at SIG 8, two stops
under the gate. A fleet that opened its drives draws one circle per hull, overlapping, and
**the clutter is the point** — going loud puts your own exposure on the water, at the size
the water gives it.

| Property | Spec |
| --- | --- |
| Radius | `maxAudibleRangeM` at the hull's own SIG and local PF, against baseline HYD — the same figure, the same maths and the same isotropy compromise as the selected ring and as §4.5's veil |
| Gate | SIG ≥ §3's amber stop. A hull below it draws the collar and nothing on the ground |
| Envelope | **One boundary for the fleet, not one circle per hull.** An arc is drawn only where it bounds water no *other* own hull can already hear into, so a hull whose reach sits wholly inside another's draws nothing |
| Not drawn for | Structures, at any loudness. A base is loud, anchored and permanent, so its ring would be a permanent circle that never says anything new; the collar is the whole of what a structure's loudness has to report |
| Ink | §3's stops again, at lower alpha than a selected hull's, so selection still reads as selection |
| Shape | Projected onto the terrain vertex by vertex, like every ring: a distance measured through water climbs a ridge |
| At the rim | Cut there, like every mark on the ground ([map-visuals.md](map-visuals.md) §5). A fleet whose reach holds the whole map has no arc left on it, so the rim is stroked in the loudest ringed hull's ink, at the selected alpha when a ringed hull is selected (#1556) |

**A ring is drawn exactly where it adds exposure.** Reach is kilometres and a fleet's
spacing is hundreds of metres, so hulls near each other have nested reach almost always —
on the renderer's own fixture, one of the three hulls over the stop is entirely inside
another's. Drawn in full that is a circle per hull of which one or two bound anything, and
twenty of them for a squad under way; drawn as an envelope it is one shape at any fleet
size, and the shape is the answer to the question the mark asks. Nothing is lost with the
interior arcs: a hull that bounds no water adds no exposure, it keeps its collar, and the
water it is audible in is inside the envelope the others draw.

The union is taken over **every** ring, selected hulls included. Selection sets the ink
rather than the membership — exempting it would put the clutter back at select-all, which
is the most ordinary thing a player does. The **ping preview** is outside the rule and stays
a circle of its own: its radius is a fact about the transmission rather than about this
hull's reach, and it is an answer to a question the player asked by holding a key.

**Why a second mark and not a bigger collar.** The collar is a number *about the hull*; the
ring is a distance *through the water*, and SIG alone does not give it. A hull at SIG 50 in
a Thermal Vein that swallows sound at PF 0.45 and the same hull in an Abyssal Trench that
carries it at 1.6 wear the identical collar and draw wildly different circles. §4.5 already
settled this argument for the ground: a flat radius "would be **a lie the player could
learn**", and a field priced against the actual propagation factor is wrong in neither
biome. The same holds a ring.

**It computes from own data only.** SIG, depth and the public biome map are all the radius
takes, which is why the client is allowed to draw it at all — §12 below, and
[systems-echo.md](systems-echo.md) §9. It asks nothing
about the enemy and so can leak nothing about them — and it is deliberately **not** a threat
indicator. Nothing about the ring says anyone is inside it. It is the reach of your own
noise, and whether that reach is a mistake is the player's to judge.

**Neither mark moves**, so §11's reduced-motion setting has nothing to replace here.

---

## 4. Contacts

The rendering contract, matching `TIER_STYLE` in the client scaffold:

| Tier | Mark | Colour | Alpha | Radius | Never drawn |
| --- | --- | --- | --- | --- | --- |
| **1 — Contact** | Soft filled haze with a faint rim | `#4A7A8C` | 0.18 | 90 m | Any edge sharp enough to point at |
| **2 — Bearing** | Filled blob at the blurred position | `#6FA8BF` | 0.32 | 46 m | Unit type, count, faction colour |
| **3 — Classification** | Dot plus outer count ring, faction-coloured | `#A8D0E0` → faction | 0.55 | 26 m | Health, facing |
| **4 — Track** | Crisp dot, heading line, health bar, and a ranked hull's chevrons | `#FF6B5B` → faction | 0.90 | 16 m | — |

Rules that apply to all tiers:

- **Ghosts fade, they do not vanish.** Contacts decay over 20 s with alpha tracking freshness. A stale contact is still information — just less of it ([systems-echo.md](systems-echo.md) §4). One exception, in the world view only: a hull or structure track that ghosts shows nothing there, not even an edge mark, and the north-up and section scopes keep its last-known place (#1993). Nothing in the world view picks it either: a click or a key on that place acts as on empty water, so a right-click gives a move, a `Ctrl` + right-click launches nothing and `C` sets the band station (#2001).
- **No interpolation below Tier 4.** The server sends positions at 5 Hz; smoothing a Tier-2 blob between snapshots invents a velocity the player was never told. Tier 4 may interpolate, because at Tier 4 heading is known. The player's **own** hulls are not contacts and are drawn gliding between the last two snapshots (§12) — nothing is invented by drawing a hull where it must have been between two positions the player was told in full.
- **The 5 Hz is also the unit a fight is measured in.** A rule about drawing is a rule about deciding: the enemy half of an engagement arrives as a run of discrete snapshots, so a combat band is only as deep as the number of them the losing side can act inside. [systems-combat.md](systems-combat.md) §9.5 counts them per band and lists what a player can change in each, and the rate stays 5 Hz in contact deliberately — a faster tick while fighting would tell the map that fighting was happening.
- **Faction colour is earned at Tier 3.** Below that, contacts are scope-blue for everyone, because the player does not know whose they are.
- **Count is an estimate and must look like one.** Tier 3 renders `~4`, never `4`.
- **A rank is chevrons beside the health bar** ([systems-progression.md](systems-progression.md)
  §3): one to three, stacked and pointing up, off the bar's right end in the bar's own ink. An own
  hull wears them whether or not its bar is showing, since a whole veteran is still one. A
  contact wears them only when the server sent the rank, which it does at Tier 4 alone, so the
  client never infers a rank from a maximum. Shape carries it, not hue (§11).
- **The Fields' lie is drawn as a bound.** A contact whose line from the player's nearest
  listening hull crosses scattered cells carries a **scatter envelope**: a soft wedge of ±30°
  about that line and 15% beyond the reported range, in the Tier-1 haze's ink, behind the mark
  ([systems-echo.md](systems-echo.md) §3). It is computed on the client from what the client
  already holds — its own hulls, the public map, the reported point — and it collapses when two
  of the player's own hulls in listening range of the point stand 30° apart from it, because
  that is the rule the server applies and the player is entitled to know it. Whether a given
  contact *was* solved is never sent: a solved contact is simply a contact at its true position.
  The envelope is the uncertainty, not the contact, so it can never be clicked, and it is never
  drawn on the scope, where the mark's own size already says how much to trust it (§5).

---

## 4.5 The Acoustic Veil

The world view's ground goes **cold** where nothing of yours can hear. Not blurred, not
blacked out — *drained*: a kelp shelf and a vent field both converge on the blue-grey the
water already is, while every ridge, terrace and biome boundary the chart draws survives
intact. Colour goes; shape stays. Water nobody is listening to, drawn as water nobody is
listening to.

![The same water at survey zoom with the veil on, the fleet's own basin in full colour and
the far shelves gone cold](screenshots/issue-472/veil-on.png)

![The same frame with the veil off, every shelf and vent field at full
colour](screenshots/issue-472/veil-off.png)

**Presentation only, and it buys nothing.** Detection is already resolved per player
server-side ([tech-stack.md](tech-stack.md)), so the client holds no privileged data for a
fog to filter — there is none. This is a drawing rule over data the room has always sent,
and it must never be argued for as if the anti-maphack rule depended on it. That rule is
upstream and unaffected. What the veil buys is the game's own thesis, stated by the
picture: the chart is knowledge, and the water on it is not.

**It is drawn from your own ears, and nothing else.** For every own hull and own structure
— they are anchored hydrophone arrays — the propagation model answers one question at any
point on the chart: *how loud would something have to be for you to register it here?*
That is the relationship in §4 and [systems-echo.md](systems-echo.md) §2 solved for
loudness instead of for distance, over the player's own HYD ratings and the public biome
map. The best ear wins, and the answer shades the ground between two numbers the game
already fixes:

| Anchor | Value | Why that number |
| --- | --- | --- |
| **Clear** | SIG 8 | The loudest a hull in Silent Running can be (§7). Water you hold completely is water nothing can *try* to sneak through |
| **Floor** | SIG 100 | The top of the SIG scale. Water where only a 100 would register is water you have no ear in at all |

Neither is invented for the veil, and that is deliberate: a flat listening radius would
need a reference SIG nobody specified, and would be **a lie the player could learn**. It
would also draw the same circle in a Thermal Vein that swallows sound at PF 0.45 and in an
Abyssal Trench that carries it at 1.6. A field priced against the actual propagation factor
is wrong in neither, and it draws the design's central lever rather than hiding it: the
biome shapes your ear, visibly, and moving a picket into a vein costs you the water you
thought you had.

### What fades, and what never does

The veil touches **ground only** — the seabed, its props and the vent embers standing on
it. Everything the player earned draws at full strength over it:

| Never dimmed | Because |
| --- | --- |
| Contacts, at every tier | The server resolved them. Dimming a mark would price the same information twice, and §4 already forbids the renderer editing what it was sent |
| Echo Marks | Residue is the past, and the past you heard is still yours (§5) |
| Own force, its rings, bars, routes and depth cues | Gate 5's Asymmetric Fidelity Law: the own force is never in question |
| Hazard warnings and their countdowns | A hazard announces itself ([hazards.md](hazards.md)); dread requires seeing it coming |
| The chart register — tunnel routes, map rim, skirt | Instrument lines drawn *on* the water rather than things standing in it. An instrument does not go quiet because you stopped listening |
| Survey ink — the coastlines | Drawn along the seabed, but it is the survey both navies own rather than anything heard ([map-visuals.md](map-visuals.md) §4, rule 5) |
| Every HUD element, the scope, the log | §3's rule: own loudness is always on screen |

It is a fog of the **present tense**, and this is the load-bearing distinction. A hull that
leaves stops hearing, and the water it held goes cold behind it. Nothing is remembered,
nothing is "explored", and the veil never interpolates between two states — §4 and §12
forbid smoothing a *contact* between snapshots, and a fog that crept would break the same
rule by another route. It moves on the 5 Hz Echo tick with everything else.

Two consequences worth writing down. A force of **nobody** is not a dark map: the veil
comes off with the fleet rather than closing over the whole chart, because a player who has
lost their last hull has been told so already, and a black map at that moment reads as a
broken renderer rather than as dread. And the veil is **wrong in two known places** —
a Cantor lending HYD makes it under-draw its own coverage, a spore veil blinding a hull
makes it over-draw — because both are server-side auras the client cannot see without
enemy structure state crossing the wire, which is the one thing this feature may not do.
That is survivable precisely because of the table above: a wrong field costs atmosphere and
never information.

---

## 5. The Minimap Is a Sonar Scope

Not a map with markers on it. A scope.

- **Sweep** — a slow rotating sweep line, one revolution per 4 s, purely cosmetic and clearly out of phase with the 5 Hz detection tick so no player ever believes the sweep is what finds things. The line is inked at 42% and trails a wedge of phosphor 12° wide at 9%, as the committed scope mockup draws it (`docs/concept-art/hud-mockups/chrome.mjs`), and it sits with the rings under everything the player earned, so it never tints a hull or a return it passes. Line, wedge and rings all stop at the scope's edge: they are centred on the Bastion, which is rarely mid-map, and an instrument that draws past its own glass reads as a broken one (#1086).
- **Range rings** — concentric, labelled at 900 m and 2,400 m, the ping's two radii. The two numbers that matter are permanently drawn. The 900 m ring is the interface cyan at 30%; the 2,400 m ring is threat-red at 32%, because every enemy listener inside it resolves the pinger ([style-neon-noir.md](style-neon-noir.md) gives neon-red the ping's reveal radius). Each number is text-dim at 7.5 px beside its ring's top, as the committed mockup sets them. A ring the frame cuts keeps its number inside the frame, beside where the ring comes in (#1096).
- **The glass is round; the map is not.** Under the glass (§12.5) the scope's block is a disc of its own, 164 units across, as tall as the blocks beside it, with no title, and the map's square is inscribed in the disc's field, about 29 % smaller than a square that fills it. The square is the whole map still: a disc cut to it would drop the map's corners, and §2 makes this the only view of the whole map. Sweep, rings, returns and the camera box stop at the square as they stopped at the block, the exposure wedge keeps to its edge, and a press anywhere on it is a press on the map; the field between the square and the rim is glass and nothing else. The owner took this on 20 December 2026 over the glass frames' bearing scope, which shows 2,800 m round its centre and not the map (#2182). The disc's rim band is 4 units wider than its navy's and bends 1.2 times as hard, as the frames draw it, which the owner took on 21 December 2026 over each navy's own (#2182). The plate VI card keeps the square block and its title.
- **Terrain** — biome wash only, at the desaturated fills in `palette.ts`. No structures, no roads, no detail that competes with returns.
- **Returns** — same tier fidelity as the world view, scaled down. A Tier-1 haze on the scope is a large soft smear, and a player must not be able to click one to select it.
- **Echo Marks** — a separate dimmer layer, drawn beneath returns, in a colder hue. Past and present must never share an ink.
- **The camera box is the compass.** The scope stays north-up, always; the world camera does not ([free-camera.md](free-camera.md)). So the box — the view's true ground footprint, a trapezoid — turns with the camera, and its far edge is drawn heavier to say which way that is. A view that runs past the map's edge is cut there as a polygon, never clamped corner by corner, so the box keeps its true sides and stops at the frame; when the far edge is off the map, the heavy edge is the box's side on the rim the view leaves by (#1558). This is where the correspondence the old yaw lock enforced now lives: the player reads their heading off the instrument built for measuring, rather than off a frame that can no longer be assumed. Where a view looks up past the ground (#2370) there is no footprint to draw, so the eye and the way it faces are marked instead.
- **Home's key stands in the scope's corner** (#2477). `Home` was the only way back from a turned view, and a hand on the mouse had none. So a round key 26 units across stands in the corner the disc leaves at the head of its block, on glass of its own, and a press does what `Home` does: north, 55° and the seabed, with the place and the zoom kept ([free-camera.md](free-camera.md) §4). It gives no order. Its needle points where north is in the view, the end toward north filled, so a glance says whether there is anything to put right; the camera box above says it on the map. The control round it is §11's 44 units each way and stops short of the map's square, so a press on the map is still a press on the map; it stands 11 over the console, as a tab's stands 6. The hint line reads `HOME · Home key · turns the view back to north and 55°, its focus on the seabed · keeps your place and zoom` while the pointer rests on it. The plate VI card, whose square block leaves no corner, has none.
- **The section scope is the study's second reading.** In the free-water study only, a vertical slice along the camera's heading stands beside this scope, in the same ink rules: the plan scope picks a position, the section picks a depth (§9, "Vertical command").
- **No fog.** There is no explored/unexplored state anywhere in this game. Terrain is always fully drawn; what is hidden is *occupancy*, and occupancy is drawn only as returns. Any "unexplored black" would be the wrong game. §4.5's acoustic veil is not a counter-example and is not drawn here: it is present tense rather than memory, it drains the ground rather than withholding it, and it stays in the world view — this instrument's promise is own force at full clarity, and a mark's own size already says how much to trust it.

Implemented: terrain wash, tier-fidelity returns, the sweep, the two labelled range rings,
and the camera viewport. Returns are sized *inversely* to tier — a Tier-1 return is the largest and
softest mark on the scope, because its size is the uncertainty rather than the contact,
while a Tier-4 track is a tight point. They were previously uniform dots, which drew a
Tier-1 haze as crisply as a Tier-4 track: the scope asserting precision the server never
sent. The Echo Marks layer is drawn too (#213), over the terrain and under everything the
player earned — the own force as well as the returns — in the same ink the world view uses,
so residue cannot change colour between the two views a player reads the same water in. It
goes under the own force and not merely under the returns because residue is ground and own
force is fact: this instrument's promise is own force at full clarity, and a stain drawn
over a hull dot dulls the one thing on the scope the player has fully earned. Three things the scope settles differently. A stain has a
**floor of 3 px**, because a mark legible in the world and invisible on the scope has not
been drawn, and the opacity it lost to the shrink comes back capped at **0.15 a disc** —
solved from the Tier-1 haze's 0.22 so no residue ever out-inks the faintest return.
**Torpedo wakes keep their line.** A wake dot is sized at a quarter of
`ECHO_MARKS.MERGE_RADIUS_M`, the span inside which two marks of one kind reinforce instead
of accumulating and therefore the closest two distinct wake marks can ever be: half the gap
between them stays open at every zoom, so a run reads as the dotted track it is rather than
the bar a floored stain would smear it into. Where even that dot cannot hold its gap, wakes
are dropped rather than drawn — a scope that smears is worse than one that stays quiet.

### Attention on the scope

The interface epic (#187) asks the scope to *call for the player's attention*, and the
scope may — under the same law as everything else it draws: attention is a return, and a
return is something the server actually sent.

- **The exposure strike lands on the scope too.** §11's screen-edge flash gets a
  scope-space twin: a wedge on the scope's rim at the same bearing, decaying over the same
  two seconds. On the rim and never at a position, because the server sent a bearing and
  nothing else.
- **A hull losing hull is a fact about your own force**, which the snapshot carries in
  full — so the scope pulses at that hull's position when violence lands on it, and the
  contact log records the first blow of an engagement rather than every round of it: a
  hull hit again within ten seconds is the same fight (`PERSISTENCE.UNDER_FIRE_REARM_S`).
  Violence means a gun, ordnance, or fauna — never crush attrition or the shallow bleed,
  which are §8's to draw, and never a hazard, which announces itself: an eruption and a
  storm have rows of their own, below. What no cue may ever do is point back at the shooter: the hit is yours
  to know; the firer is still only whatever tier your listeners earned.
- **A loss is said once and named** (#2233). A hull or a building that is gone writes a row in
  the contact log and leaves a cross on the scope where it went down. The cross holds for eight
  seconds where the pulses take two, because a pulse stands on something still there to be
  looked at afterwards and a cross stands on nothing. The row says what took it when that was
  the water, the depth or the hull it was aboard: `Harvester lost — eruption`,
  `Corvette lost — crushed`, `Light Scout lost — still aboard`, and `Corvette lost — your own line`
  where the player raised the Standing Wave it stood in (#2657). Of anything else, another
  commander's line among it, it says `lost`
  and no more. A gun or a torpedo is somebody's, and no cue points back at them (above). Nor
  does the row say `under fire`, which the first blow has said already: a building that a spore
  ate went in silence ([systems-combat.md](systems-combat.md) §9), and it would be the one whose
  row had no word for what took it. Two things are no loss: a deck's craft, which its carrier
  builds again, and what is scuttled when a commander is out
  ([game-identity.md](game-identity.md), "Scuttling"), which is the end of the match for them and
  not thirty losses. In the conn view at High the hull itself is seen going: it settles and
  goes dark over about two seconds ([art-direction.md](art-direction.md), "UI FX", #2259).
- **A mine or a depth charge of the player's that goes off is said** (#2512): `Mine went off`,
  or `3 mines went off` for all that go on one snapshot, and the row goes to where it was, or to
  the middle of them. It is all that stays on the screen of one that no hull of theirs is
  near: the battle site it leaves is on the chart only where one of them can hear it
  ([systems-echo.md](systems-echo.md) §7). It says nothing of what was hit, which is the target's
  own bar to show. Its sound is [audio-direction.md](audio-direction.md) §4's, "Your own charge
  going off".
- **The player's own bells are said** (#2464), which one mission has
  ([mission-convocation.md](mission-convocation.md) §7): `Bell rang — work stops`,
  `5 bells rang — the walk starts over`, `7 bells rang — every row at once`. One row for
  all that ring on one snapshot, with the count, and it goes to the middle of them. They are own
  noise and no contact, so nothing on the chart marks one.
- **A held tone is shown while it is held, and said when it ends** (#2465). A mission's sounding is
  twenty seconds or more of holding, and a break starts it again from nothing
  ([mission-aptitude.md](mission-aptitude.md) §4). While any hull holds one the strip's mix word is
  `TONE 12 s`, the seconds left of the hold nearest its end, and that hull's card says
  `TONE — 12 s to go · turning away breaks it` (§12.5). The end has a row:
  `Corvette held its tone for 20 s — the crystal answers`, or without the answer where nothing
  answers, or `Corvette broke its tone at 12 s of 20`. One that breaks inside its first second has
  no row. The seconds are the server's. Its sounds are [audio-direction.md](audio-direction.md) §4's,
  "A held tone". **A mission with its own word for the work has it said everywhere** (#2600).
  [Deep Furrow](mission-deep-furrow.md)'s is *sowing*, and a count that called it a tone was a word
  its player had never met. So the strip reads `SOWING 45 s`, and the log `Sower finished sowing` or
  `Sower stopped sowing at 12 s of 60`.
- **A vent waking under a hull is said while there is time to leave** (#2234), and it is the
  hull that is told of: `Harvester over a waking vent — 25 s to clear`, as the ring begins to
  close on it or as it sails in, with whatever time is left. If it is still there when the vent
  goes off, or sails in while it is going off, `Harvester caught in an eruption`. One row covers
  however many hulls are over it, `3 hulls over a waking vent — 25 s to clear`, because it is one
  thing to do. A hull that joins one already named has no row until it is the one left there, and
  then it is named, with the time it has. A building and a deck's craft have neither, since neither
  can be told to move. The client works this one out, and it is no guess: the ring and the hulls
  are both on the snapshot, and what the server burns is what stands inside that ring. Its sounds
  are [audio-direction.md](audio-direction.md) §4's, "An eruption".
- **A storm is said the same way, and says how long it lasts** (#2262):
  `Harvester in a gathering storm — 12 s to clear`, then, if it is still there or sails in later,
  `Harvester caught in a storm — it lasts 38 s`. That is all the time the storm has left to take
  hull, the eight seconds it subsides over included, because every second a hull stays in it
  costs hull, and a harvester has less than a whole one takes. Who is named, and when, is the vent's rule. Its sounds are
  [audio-direction.md](audio-direction.md) §4's, "A storm".
- **A harvester with nothing to do is a chore, not a threat**, and the scope says so in
  the interface's own ink: a dim breathing marker on the hull while the stall lasts, and
  one log row naming the reason the server actually has — the water is mined out, or no
  yard is left to land the load. A harvester the player *throttled* or parked raises
  nothing, because a chosen quiet is not a stall. Its notice speaks on the ui bus and
  claims no precedence rung: a chore may not duck the water.
- **No player-to-player markers, yet.** There are no allies in the water to signal — and
  when team play exists, a marker is a message, and messages will be server state for §9's
  reason exactly: two clients watching one slot cannot disagree about what was marked.
  [competitive.md](competitive.md) §5 designs team play, and its markers reach allies only.

Every cue here but the vent's, the storm's and the mine's is a server-sent event, and none is a guess — a falling hp number
cannot tell a shell from crush attrition. The wedge is the one that needed no new sound: it is the
exposure strike's own mark moved onto the scope, and that strike has been the loudest thing in the
game since §11's flash. The seven genuinely new facts — a blow landing, a harvester stalling, a hull
lost, a mine or a charge going off, a held tone ending, and a vent waking or a storm gathering on a hull — each shipped with their audio half in the same change, because
§1.3 says the ear leads. Under reduced motion the wedge holds, the pulse becomes a steady ring, and
the idle marker stops breathing; each still says what it said. The cross never moved.

---

## 6. Active Sonar

The one interaction the UI is allowed to be pushy about.

| Stage | UI |
| --- | --- |
| **Hover / preview** | Two rings on the terrain at the emitting unit: 900 m reveal in friendly cyan, 2,400 m self-reveal in threat-red `#FF3B30`, plus a live count of enemy contacts currently known inside the outer ring |
| **Commit** | Explicit press. Never bound to a bare click on the world; never fires from a double-tap of another ability |
| **Transmit** | 3 s emission, the reveal's own window ([systems-echo.md](systems-echo.md) §5): the SIG meter pegs to 95 and glows, and the noise goes out as a threat-red ring that reaches 2,400 m in 1.5 s and stays there, fading, until the emission ends ([style-neon-noir.md](style-neon-noir.md), "Motion and FX timing", #2237) |
| **Reveal** | 3 s of Tier-4 rendering for everything inside 900 m, with a hard countdown ring so the player can see their knowledge expiring |
| **After** | Every revealed contact drops to its earned tier and begins normal ghost decay. The drop is instant and visible — the player must watch certainty end |
| **Being pinged** | Screen-edge flash on the emitter's bearing, log entry, and the SIG meter's frame turns red for 2 s. You always know you were lit |

**Preview is mandatory.** A ping that happened by accident is the single worst UX failure available in this design, and the outer ring exists to make the cost impossible to not-see.

---

## 7. Silent Running

Silent Running trades away most of what a unit can do ([systems-echo.md](systems-echo.md) §6), so its state must be unmissable and its cost must be legible at the moment of the trade.

- Silent units render at **0.45 alpha** — quiet is a visible state.
- An action that would end the silence says so **before the press**, never after it. The server does not refuse a silent hull its ping, its gun, its dive, its mine or its charge: it serves the order and ends the silence, and a shot or a charge adds the +40 SIG spike to its own (`SILENT_RUNNING.BREAK_SILENCE_SIG_SPIKE`). So `PING`, `DIVE`, `MINE` and `CHARGE` stay live, and a key whose press would break a selected hull's silence carries `silent running` as its second line, in the asks ink, in place of its price or its depth. A key warns only for the hulls its press sends: the one hull `PING` sends, the hulls that would drop one for `CHARGE`, every selected hull for `DIVE`, and for `MINE` a hull that would lay one from its gun's rack, since a grown mine keeps the silence. The hint over a warned key says the press breaks silent running, and on a charge that the break adds +40 SIG. `RISE`, `DECOY` and `SCREEN` keep the silence and carry no warning. The owner took this on 20 December 2026 over greying the keys, which would refuse an order the server serves (#2182).
- **`ENGAGE` is live too, and ends no silence** (#2619). An attack-move names nothing to shoot, and a silent hull never fires on its own ([systems-combat.md](systems-combat.md) §4): it goes, and holds its fire. So with a silent hull with a gun in hand the key's second line is `holds fire`, or `2 of 4 hold fire` while the others would shoot, its hint says to end `SILENT` first, and its armed prompt says `silent hulls hold their fire` wherever the click is no dive, since a dive does end it. It said the first shot would break the silence until two Submersibles in [The Dome](mission-the-dome.md) were shot down under it without one. A right click on the hull is an order to fire, and is served. `HOLD` ends no silence either, and it promised `fire, go nowhere`: four Submersibles on it, silent, let a convoy stop among them without a shot (#2627). So it says `holds fire` on the same terms, and on, `ON — holds fire` where all of them do.
- **The dive a player gives most has no key**: a right click on the ground below a silent hull. So the hint bar carries the warning. While the pointer is on water the click would take a silent hull in hand down to, the line opens `RMB here is a dive: breaks silent running`, ahead of what it says otherwise (#2573). An armed `ENGAGE` says it in its own prompt, `a dive here: breaks silent running`, since its click is a move as well. The hint reads the click as the press does. A harvest, an attack, and ground the hull is not rated for dive nobody, and so say nothing, unless the way to that ground is deeper and within the rating. It foresees the dive a click asks for and none that the way there makes by itself, because the client plans no routes: over a sill and down its other side, under a roof to shallower ground ([systems-depth.md](systems-depth.md) §2), round to ground past the rating, or after a transport that is itself on its way down. Nor does it speak for one hull of a squad that comes to rest over an edge. Over the skirmish maps that left 4 of 834 clicks unsaid, and on ground past a hull's rating 2 of 99 warned of in vain. Inside a ring that waits for the hull (§10.5) it judges the ring's own ground, where the click sends it. It used to say `RMB move`, and [Exposure](mission-exposure.md)'s survey went from SIG 5 to 72 on it.
- **The click that opens fire on a party that has held its own says so** (#2596). Some missions field a party nobody is to fight, and every gun on either side holds until one is ordered to fire ([systems-combat.md](systems-combat.md) §4). An attack-move comes to rest beside such a hull and does nothing, and one right click ends the truce for every hull of theirs. Nothing said either: in [Convocation](mission-convocation.md) three Corvettes stood 80 m from the hull they had been sent at without a shot, and the click that did open fire read `RMB move`. So with the pointer on one and an armed hull in hand the line opens `RMB opens fire and ends the truce with all of theirs`, then `your guns hold until you do`. It does not say that they fire back: some are seated with no gun to, and that is theirs to find out. An armed `ENGAGE` says `your guns hold on this hull: RMB opens fire on it`. The server marks such a contact from Classification up, as a fact about the player's own guns, and the mark is gone at the first blow. An animal a mission leaves alone is marked the same way until it turns on somebody, and has no side to end a truce with: over one the line opens `RMB opens fire, and it answers` ([mission-nineteen.md](mission-nineteen.md) §4, #2668).
- **`SILENT` and `DRIVE OFF` read the whole selection.** The key is on when every selected hull is. While only some are it counts them, `2 of 3 silent`, and a press brings in the rest. Both read the first hull alone until #2573: a squad with one loud hull in it said `ON`, and a press took the silence off the others.
- **Both stop a load, and say so before the press** (#2587). While a selected hull is working a mission's load (§10.5), `SILENT` and `DRIVE OFF` carry `stops the load` as their second line, in the asks ink. [Tend](mission-tend.md) is the mission the button was saved for, and its price there is the work: nothing on the key, the card or the row said the load had stopped.
- **In [Item Nine](mission-item-nine.md) the ping is the choice** (#2585). Until it is made, `PING`
  says so in place of its range, or of `silent running` on a silent hull, because it cannot be taken
  back: `reads Item Nine` while the hull that pings is at the rail, and `may read it in` from anywhere
  else, where the chamber hears some pings and not others. The hint opens with it, by its name: the
  bar is trimmed from its end in a narrow window. Only the row in Orders said that one
  press of `P` ends the mission's only question. A dive makes the same choice by accident: from the
  seats one is one of the two seconds, and from some of the chamber one press of `DIVE` is both. So
  there `DIVE` carries `may read it in` too, and a click that is a dive opens the line with `RMB here
  is a loud dive: it counts toward the 2 s`. Under a silent hull each says that it breaks silent
  running as well.
- A key a mission's rule withholds greys out **with a reason attached**, never silently: `withheld` on its own line, the word §10.5's list uses, and a press puts the lock's own authored reason in the hint bar.
- **A place a structure may not stand is refused before the press, with its reason** (#2657). With
  the pointer on one, the prompt of an armed structure leads with it: `no hull of yours within 400 m:
  send one beside the place first · placing Sounding Spire · ESC cancel`. A press there says the same
  and leaves the structure in the hand, as a price that has run short does. The client asks the rule the
  server refuses by, of what the player already knows: the chart's edge, water that does not reach
  the depth a structure stands at, the Vent Tap's vein, the 1,500 m from the nearest of their own,
  one of their own in the way, and a mission's own rules for its works, in the mission's words. Two
  reasons stay the server's, and unsaid. A field is in the way only until it is mined out, which no
  client is told. Another commander's structure is for the Echo Layer to tell and for no refusal.
  Until then the click was dropped and the structure with it: in
  [Standing Wave](mission-standing-wave.md) five in a row, with nothing on the screen to say why.
- A hull its mission seats weapons-cold has no gun, decoy, mine or charge, and its class does not say so, so the server marks it for its owner alone (#2218). `DECOY`, `MINE` and `CHARGE` pass over a cold hull as they pass over a hull with no gun (#2283). With a cold hull selected and no armed one, `DECOY` and `CHARGE` grey, and so does `MINE` unless a grown magazine is selected, and then that hull decides it, by the next bullet's rule. A press on any of them says `no hull selected is armed in this mission`. An armed hull beside a cold one is served as it would be alone, its recharge included. A mission's lock on the key comes first, with its own reason.
- `MINE` is lit exactly where the server would lay one (#2494). It greys while every hull that could lay is still laying its last ([systems-combat.md](systems-combat.md) §6), with `ready in 3 s` on the key, and at the navy's cap, arming mines counted, where a press says `at your limit of 12 mines — one must go off or run out first`. Where two reasons hold, the press gives the one that stays: an empty magazine, then the cap, then the lay. A press sends only the hulls that will lay: near the cap, the first of them in the order the fleet is listed, as many as the cap has room for. The seconds are sent for the player's own hulls alone.
- The selection card shows the live speed penalty as a number — `−45% silent` in its SPEED cell, while the hull runs silent with its engine on — and shows the Commune's reduced penalty as the same number with its doctrine mark (§12.5), `−20% silent` — no faction reads a different number in a different place. A mission commander's silence immunity lifts the penalty on the server without telling the client, so the card still prints it then.
- Issuing an attack order to a silent unit raises a **break-silence confirmation** the first three times per match, showing the +40 SIG spike it will produce. After that it is trusted and the confirmation stops.

---

## 8. Depth and Pressure

The vertical axis needs permanent, glanceable representation ([systems-depth.md](systems-depth.md)).

- **Depth ribbon** — a vertical strip on the left showing Shelf / Mid-Water / Abyssal, band boundaries at 400 m and 1,800 m, the **thermocline** at 1,200 m with its duct hatched around it, and a marker per selected unit. The layer is not a fourth band and must not read as one: bands are about pressure and what a hull survives, the thermocline is about who can hear whom, so it takes the cyan passive-readout ink rather than the rim's, which the band bounds take (§11, §12.5, [style-neon-noir.md](style-neon-noir.md)). Drawing it reveals nothing — the boundary is a published constant, identical on every map — but the *factor* may never be drawn, because it depends on the listener's depth, which is the enemy's.
- **PR badge** — each unit carries its Pressure Rating; when it is under-rated for its current depth the badge inverts and pulses.
- **Hull the deep keeps must not look like damage.** Crush attrition below a unit's Pressure Rating, and the shallow-water poisoning that costs the Directorate 15% above 400 m, both ignore repair, so they render differently: the lost portion of the health bar is hatched and does not refill, making the permanence visible rather than discovered later. One hatch for both, because the player asks one question of it — how much of this bar is gone for good.
- **Descent and ascent** — descending shows the SIG cost as a live spike on the meter; ascending shows a time-to-surface estimate, because the ascent is the part players underestimate.
- **The Lid is drawn as what it is** — the ribbon's top 150 m carries a threat-red hatch ([systems-depth.md](systems-depth.md) §2, [world.md](world.md)): sour water, priced for everyone. A selected hull inside it shows its sour state on the card's state line (§12.5) — `SOUR — 12 s of grace` counting down, its word in amber, then `SOUR — bleeding · dive below 150 m` in threat red once the water starts keeping the hull. The countdown is the player's own timer on their own hull; it reveals nothing about anyone else.
- **Floor-following reads as a mode, not a depth** — a hull following the floor (§9: any move onto the ground) shows `FOLLOWING FLOOR` on its card and keeps its ribbon marker, because the marker reports where the hull *is* while the mode explains why that keeps changing. Disengaging at the PR edge (§2's rule) flips the card to the PR badge's warning register, so a hull that stopped following says why it stopped.
- **The next order's depth is on the ribbon before it is given** — a tick at the depth a click into open water would order: the camera's focus depth, once the hand has raised it (§9). Following a hull never lifts it to the hull. With the focus left on the seabed it marks the seabed under the screen's centre, wherever that goes, and a click there is on the ground. Depth is ordered with the click now, so the depth a click would give has to be readable without giving it.

Implemented in the client scaffold: the ribbon runs down the left edge with a marker per
selected hull, a ghost marker at its ordered depth and that depth beside it, `→ 1,200 m`
(§12.5, "The depth ladder", is how the glass draws them); the PR badge sits in the selection
card and shows a Sounding Spire's grant as `PR2+1` so a rented rating reads as rented,
while a bought Pressure Refit is owned and reads in the base, `PR3`, as the server rates
the hull; the unrecoverable portion of the health bar is hatched, and its texture rather than its hue is
what distinguishes it, so it survives colour-vision differences (§11). The focus tick is a
chevron on the ribbon's right edge in the plain text ink: a camera reading, so neither a hull's
marker nor the cyan of a rule about the water. Holding `Alt` previews the click under the
cursor: its depth, marked on the ribbon, and what getting there costs — `DIVE 72 SIG`, or the
climb's seconds for a rise, or `LEVEL` when the click's depth is within 2 m of the lead hull's
own, which a depth order reaches at once and so never charges the descent —
`DIVE · BREAKS SILENCE` instead when that mark is in open water, deeper, and the lead hull is
running silent, since a deeper open-water order breaks Silent Running. Whichever first word it
reads, the readout adds `· CRUSH` when an open-water depth is below the selection's rating, and
`FLOOR` when the click is on the ground and will follow it. The first word prices the mark
against the lead hull's depth, not the way there, so `FLOOR` marks a path it does not price. Over a floor below a selected hull's rating the readout adds
`· PR EDGE`: following stops where the ground falls past the rating rather than crushing
([systems-depth.md](systems-depth.md) §2), so the mark is a depth that hull will not reach. The
duct is one more depth the focus can be put at, which is how a player buys its 1.2× range now
that no Dive rung stands there for them (#1132). The readout names the selection's own zone
when it is somewhere other than the default: `DUCT` inside the layer, `UNDER` below it.

The duct is a fixed 6.67% of the strip, so on a short window it collapses to a few pixels; below
that it is drawn as its centre line alone rather than as a smear pretending to have width.

---

## 9. Selection, Orders, Controls

Implemented in the client scaffold today (`packages/frontend/src/game/EchoRenderer.ts`):

| Input | Action |
| --- | --- |
| Left click | Select nearest own unit; `Shift` adds, `Ctrl` subtracts. On a carrier's craft, its carrier (below) |
| Left drag | Box select own units; `Shift` adds, `Ctrl` subtracts. A box passes over buildings and a carrier's craft |
| Double click | Select every visible unit of that class (`Alt`-click does the same). It also glides to the hull clicked and follows it, until a pan or a focus step lets go ([free-camera.md](free-camera.md) §4, "The camera's feel"). On a carrier's craft, both read its carrier (below) |
| Right click | Context order — move, attack a contact, or work a field — given on release. In a ring that asks for the hull in hand it is the move into it (§10.5). None on the console, the scope included (below). A move lands at a depth as well as a place (below), and a hull on one does not stop to fight or fire back ([systems-combat.md](systems-combat.md) §4). With a yard and nothing else selected: its rally point, where every hull it launches goes first |
| `Shift` + right click | Queue the order behind the unit's current plan |
| Right drag | Orbit the camera, as `Shift` + middle drag does, once the press has moved past the 6 px click slop; no order is given. **This gesture gave the order at the press point before #2370**, and it is written down here for the reason `Shift` + wheel's row gives. Under the slop a right press is still the click above. Let go while moving, the view coasts on; the hint line says how to stop it (below) |
| `W`, then click | Attack-move: go there, and stop to fight whatever is met on the way, then carry on. The one order that advances a force into water it cannot hear — which is most of it. `Esc` disarms; `Shift` + click queues it |
| `X` | Stop: drop the plan, the route, the chase and the posture, and stand. Depth is a commitment and is left alone, floor-following included |
| `S` / `D` | Rise / dive the selected hulls by 150 m, without moving the camera or cancelling their horizontal orders. The SQUAD card offers the same two controls |
| `H` | Hold position: fire at what comes into range, chase nothing, go nowhere. Any move releases it. An attack order given to a held hull stands, and is taken up once the hold is off |
| `1`–`9` | Recall control group; `Ctrl` + digit assigns; `Shift` + digit adds the selection; recall twice to glide there and follow the group. A hull aboard a transport stays in its group, and is in hand again when it lands; it counts at its transport when the group is centred (#1337) |
| `0` | Select the army — every hull that fights, wherever it is. A carrier is in it and its craft are not |
| Middle drag | Pan |
| Left + right drag | Move the camera: across pans sideways, up and down raises and sinks the focus through the water column, the water moving with the hand. Either button may land first, and once both are down neither click fires ([free-camera.md](free-camera.md) §4) |
| Arrows, screen edge | Pan. Edge scrolling is a setting (§14), because a trackpad makes the edge a place the pointer lands by accident |
| Wheel | Zoom about the cursor |
| `Shift` + middle drag | Orbit the camera — horizontal yaws, vertical pitches, within 10°–88°, and on up to −60° from a focus off the seabed ([free-camera.md](free-camera.md) §4) |
| `Shift` + wheel | Raise / sink the camera's focus through the water column, 150 m a notch: the one-button route beside the left + right drag. **This gesture zoomed before the camera was freed**, and the reassignment is written down here because a mouse interaction that silently changes meaning is the one thing §9 will not do |
| `Home` | Home the camera — north, 55°, focus back on the seabed. The frame every match opens on, one press away from anywhere. The needle beside the scope does the same for the mouse (§5) |
| `Space` | Toggle Silent Running for the selection |
| `Q` | Toggle Engine Off — cut the drive. Quieter than silence and stopped ([systems-echo.md](systems-echo.md) §6) |
| `P` | Active sonar ping from the first selected unit |
| `V` | Harvest throttle — cycle the dredge rate ([economy.md](economy.md) §3) |
| `N` / `M` / `C` | Noisemaker, mine, depth charge — a decoy, laid at the hull, dropped into the band below |
| `R` / `F` / `T` / `G` / `B` | Arm a Refinery / Foundry / Turret / Vent Tap / faction structure |
| Hold `Alt` | Ping-cost preview rings, and what the click under the cursor would cost (§8) |

**A turn of the view says how to stop it** (#2477). A quick right drag let go while moving
coasts on, by just over half a turn at most, and a player who meant to stop there had nothing on
screen saying that a pause first prevents it. So while an orbit is held, and while the view it let
go still turns, the hint line reads `Pause before releasing to stop · Home restores north and floor` in place of what the
selection can do. A refusal and an armed order's prompt still come first (§2), since each is about
an order, and once the drag is let go so do the words of a control the pointer rests on. The line stays through the coast because a flick is over before it can be read. Under
reduced motion, and in the study's flight, nothing coasts, and it opens `Stops when you let go`.
It stands bare on its row and takes no capsule: nothing was refused, and no click is waited on.
The coast itself is as it was: its length is the camera's weight, and the words are tried first.

Still planned: a repeat-last-order binding, and ping-at-cursor — which needs a key that is
not `F`, since that arms the Foundry.

A held key acts once: the keyboard's repeat is not a second press, so holding `Space` does not
flip Silent Running back and forth, holding `M` does not lay mines until the magazine runs out,
and holding `Esc` does not open and close the menu. The two holds are holds by design: `Alt`
keeps the ping preview up and the arrows pan for as long as they are down (#1348).

A command's key with `Ctrl` or `Cmd` held runs nothing and keeps the browser's own meaning, so
`Ctrl` + `C` copies a log entry and drops no charge
([#2383](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2383)). `Ctrl` keeps its own
rows above: with a digit, and with a click.

**Every key in that table is a default, not a fact.** §11 owes full rebinding, and the
bindings are data (`packages/frontend/src/input/bindings.ts`) that the Controls screen
edits — so the table above is what a player starts with rather than what they are stuck
with. Five things are deliberately *not* rebindable, and each is the resolved half of a
conflict this document settled — or, for `Home`, the recovery a freed camera owes:

| Fixed | Why it cannot move |
| --- | --- |
| `0`–`9` | Nothing else assigns a control group, or recalls `6` to `9`: the fleet card's keys recall `1` to `5` and no more (§12.5). Production has the card's yard pages. `0` is the army |
| Arrows | Pan, with the screen edge; a rebind that took an arrow would take half the camera |
| `Home` | Homes the camera. A free camera's failure mode is a player who cannot find their fleet, and the way back may not be something they can lose |
| `Shift` | Queues an order, and adds to a selection |
| `Ctrl` | Subtracts from a selection, and assigns a control group |
| `Esc` | Drops a pending build, and is handled before every other key; with nothing left to drop, it opens the esc menu (§9.5) |

The point is not tidiness. Each of those loses to a *mouse* interaction, so a player who
rebound one would not find a key that stopped working — they would find that clicking had
quietly changed meaning, with nothing to press and notice.

### The card names a mission's hull

The selection card's first line is the hull's class, and in a mission it is the hull's name
first: `THE FIRST · CORVETTE`, `TENDER THREE · HARVESTER`. Without the name, a gloss that says
*keep the First afloat* points at nothing when four Corvettes all read `CORVETTE` (#1886).
With several selected, the card names the first and counts the rest, as it does for a mixed
selection: `THE FIRST · CORVETTE +2`, `CORVETTE +2`. Several hulls of one class and no name
read as a count, `3 × CORVETTE`, as the glass frames draw it (§12.5).

Two sources name a hull, and nothing else does. **A hull that carries a cadre is always
named by it**: the six [mission-nineteen.md](mission-nineteen.md) §8 names, from one table for
every mission that seats them, so the First reads *The First* in each of them, whether or not
a gloss there needs the name. An Order hull with no cadre, such as Aptitude's Voice, has no
name from this source. **Any other hull is named only
where its mission's literal authors a name**, and its document says so in §3. A mission
authors one when a gloss must point at one hull among several of its class, and then names
the class's others too, so no hull of the set reads as the odd one out: Tend names its three
tenders and both watch scouts because the gift rides one and the jellies another. Or it names the
one hull its orders are all about, where the class would say a trade the hull is not at: Baffle's
*Plant* and Tolerance's *Casting Barge* are Harvesters that mine nothing. A hull with neither
reads its class alone. Only the player's own hulls are named.
The name rides the own-force list beside the class and the hull's health, so nothing on the
wire tells a player which of another party's hulls is which.

**The contact log calls a hull what its card does** (#2600): `Sower lost — crushed`. Three
Harvesters went down and one of them carried the seed, and the row said only that a Harvester was
gone.

### A craft is ordered through its carrier

A carrier's craft takes no order ([systems-combat.md](systems-combat.md) §15), so it is never in
the selection, and no key and no right click is offered for one (#2495). A craft used to be picked
like any hull: its keys lit, and the server dropped every order in silence, which §7 forbids.

A click on a craft picks the carrier that launched it, the hull that does take the order, and the
selection card names it. `Shift`, `Ctrl`, `Alt` and a double click read the carrier the same way: a
double click takes every visible carrier of that class and this one, on the screen or off it, and
glides to this one. The server tells the owner which carrier that is, since two decks of a class
can be in the water together.

`0` and a box pass over craft. `0` has the carrier already. A box does not reach for it: a flight
ranges 1,200 m from its deck, so a box round the escorts at the front would put the hull kept
behind them in hand, and the next move would send it forward.

### A click is a point in the water

Depth is ordered with the click rather than beside it (#1132). The cursor's ray is followed
into the scene, and a move lands on the first thing it meets: the **ground** — the seabed, or
a closed roof — or, once the focus is raised into the column, the **plane at the camera's
focus depth** ([free-camera.md](free-camera.md) §4). Its depth is then held to the water at
that point, between the ceiling and the floor and no deeper than `DEPTH.MAX_M`.

- **On the seabed**, the move follows it: the hull holds 30 m over whatever floor is under it,
  all the way there ([systems-depth.md](systems-depth.md) §2). So does a point in the water
  within 100 m of the floor.
- **On a closed roof**, the move holds the water just under the roof, and follows the floor
  only if that water is within 100 m of it. The rock is what the player pointed at, and a
  passage's floor can lie far below it.
- **In open water**, the move holds the plane's depth, and ends any floor-following the hull
  was doing.

While the focus is attached to the seabed — from `Home` or a fit to the map, or sunk back to
it — there is no plane: a click is on the ground under the cursor, wherever the cursor points,
so every move from the home frame onto the seabed follows the floor, and one on a closed roof
holds under it. A raised focus that a pan pushes onto shallower ground stays raised at that
depth and keeps its plane, as terrain raises a hull without making it follow the floor.
Following a hull moves the picture and not the plane, so a click means what it meant before
the double-click ([free-camera.md](free-camera.md) §4). Cruising at a depth starts with
raising the focus — the left + right drag, or `Shift` + wheel — until §8's focus tick sits
where the hull should go. Attack-move lands the same way, and a queued leg keeps the depth it
was given. A rally point stays a place on the map: the ground under the cursor, whatever the
focus.

A structure's footprint holds every hull out at every depth: the simulation gives it no height
to pass over or under, whatever height the art draws it at (#1214). The Kelp Labyrinth is the
one shipped map where it does, and there a hull may hold its point over or under one
([systems-depth.md](systems-depth.md) §2). On every other the water above a structure is a
point the hull cannot reach, and a move or an attack-move there is taken to the footprint's
edge nearest the point, where it ends. A hull coming straight through the centre is taken 0.1
rad (17 m for a Light Scout at a Refinery) to one side of the point, so it has a side to go
round. The depth order still runs from the edge, and a leg queued behind the move begins. An
edge against the map's edge can still hold the hull off its point. Two footprints closer than a
hull is wide close the water between them (#1361): a hull pressed into the notch where both
hold it out has no side to go round, so its move ends there, short of the point, and the next
leg begins.

The right button acts on **release**, not on press, and so does a left click that an armed
attack-move or a pending build is waiting for, so that a press can still become the left +
right drag. One click is armed at a time, the last one armed: a build key or button disarms an
attack-move, and `W` drops a pending build (#1335). The order goes to where the press was, with
the press's modifiers. What the click asked for is drawn where it asked (§12): the ring that
acknowledges it closes on the point at its depth, with a plumb line to the ground below it.

**A right click on the console gives no order** (#2375), with `Shift` or `Ctrl` or without: not
on a card, not on `MENU` or Home's key, not on the space between the cards and not on the scope. An order to
the water behind them is one nobody aimed. The water beside `MENU` is the player's (§2) and
takes the order. On the scope a click is the left button's, and moves the view: a place there
has no depth to give a move, and a move reads its depth off the click. The press decides, so one
that begins on the console gives nothing wherever it ends. `Alt` held with the pointer there
prices no click (§8), and still draws the ping's rings. A right drag that begins there still
turns the camera, as one from the water does.

The browser's own menu is held back over the water, the console and the strip, and for a right
press that began on the water or the console, wherever it ends (#2370). A right drag turns the camera
and can end over a panel, where Windows asks for that menu as the button comes up. Held back
over the whole screen, it took with it copying a room code, an order or a log entry (§10) by the
mouse; not held at all, it would open over the match.

A press on the water lets go of any text the page has selected (#2623). Orders and log entries can be
selected, for copying, and a browser answers Shift + click by carrying its selection on from wherever it
last stood, over water or not: the third hull added to a selection turned the text of every panel blue.

**Independent rise and dive (#1694).** Keeping depth only on the camera's focus is the
smaller control scheme, but makes looking and commanding inseparable. The chosen first
increment restores direct rise and dive alongside the existing click: `S` and `D`, also
on the SQUAD card, move each selected hull's own depth target by **150 m** (TUNABLE).
These are metre offsets, not jumps between bands. The server offsets an active target
rather than the last displayed depth, so quick presses accumulate and mixed-depth hulls
keep their separation until one reaches the 0–3,000 m order limits. At a limit the target
stops there; the card and keys refuse a selection already at that limit with a reason.
Mission movement holds still apply. A roof or floor holds travel by the ordinary terrain
rules, never by teleporting the hull.

The order ends floor-following but keeps the horizontal order, hold-position posture and queued legs;
a later queued move still takes its own depth. Descent remains loud, ascent remains slow,
and pressure is still paid. The card warns of those costs before the press, and the depth
ribbon and selection readout report the server's resulting target. Both bindings fit the
one-handed layout. `A` remains its engine-off key.

The depth charge drops into the band below by default
([systems-combat.md](systems-combat.md) §8): 1,000 m from the Shelf and 2,400 m from Mid-Water,
read off the hull's own depth wherever it is headed, since a charge set inside its dropper's band
is refused. So is one its dropper's rating cannot carry there, and CHARGE greys with that reason
when no selected hull's charge would be taken. CHARGE prints the set depth and its band as a
second line, `1,000 m MID` or `2,400 m ABYSS`, where ENGAGE prints its price ("What a shot
costs"), so the band a charge must cross is read before the press. From the Abyssal it prints
none, and while a hull that would drop runs silent §7's `silent running` stands there instead.
The owner chose it on 28 November 2026 (#1754).

A charge comes off the suite `DECOY` uses, on the same clock, so a hull with no gun, a hull its
mission seats weapons-cold and one whose suite is recharging drop none (#2283). The first selected
hull with a suite sets the depth, ready or recharging, so the depth does not move as suites come
back. A press sends only the hulls whose charge the server takes there, so CHARGE can grey while
another selected hull, in another band, could drop at a different depth. With no suite selected
CHARGE greys, prints no depth and says `no armed hull selected — only a gun carries the suite`, or
§7's words where a cold hull is among them. When only the wait is in the way it prints
`ready in 9 s` in the depth's place, as DECOY does.

`C` with the pointer on a classified hull or structure, a Tier 3 or 4 contact whose depth the
listener has earned, sets the charge to that contact's depth instead: a Bastion on a 1,500 m
floor is under no band station. Fauna, ordnance and Tier 2 returns are passed over, and the
nearest classified hull or structure in reach is taken; with none under the pointer, and from the
button, the band station holds. The server's two tests are unchanged, so a contact inside the
dropper's band, or past its rating, greys CHARGE with the reason, `CHARGE: contact at 900 m is
in this hull's band` or `CHARGE: a PR-2 charge implodes before 2,200 m`. While the pointer rests
on such a contact, CHARGE's second line prints the contact's depth and band, the depth `C` would
set. The owner chose it on 28 November 2026 (#1994).

### Opt-in free-water controls

[free-water-slice.md](free-water-slice.md) §6 is the implementation contract for #1706
and the rest of #1707. The bounded orbit remains the default. Development-only
`?freeWaterControls=1` enables flight through a visible F9/NAV keyboard latch (F8/FLIGHT
was retired in #1775),
local translation and unrestricted quaternion rotation including roll; Home returns
to the saved orbit frame. NAV owns its keys and suspends fleet shortcuts, not the
simulation and, since #1775, not the mouse: clicks still select and order through the
rolled view. A click into open water reads the focus depth the hand set, not the one the
eased picture is passing through ([free-camera.md](free-camera.md) §4, decision 5).
Outside NAV, S/D still commands hulls, never the camera. Focusable controls,
keyboard look, conflict-checked rebinding and blur/menu release implement that contract.
W/S, A/D and R/F translate in the camera's local axes; Q/E roll and arrows look.
The upright EYE readout includes world up, INVERTED and VERTICAL feedback. Controls
sets flight speed over 50–800 rendered m/s, initially 200; rotation is 60 degrees/s.
Motion buttons step for a quarter-second, so navigation also has a mouse-only route.
Home and Escape remain reserved. No camera movement emits a fleet order. The panel
stands over the console's command block, clear of the hint line and of MENU, on the block's
left edge, read off the console's own layout, and grows upward in flight and in NAV
([free-water-slice.md](free-water-slice.md) §9). The crater fixture's decorative-life
disclosure is one line in the bottom-right corner, on the hint line's row and under MENU.

The opt-in MOVE 3D preview lives beside the depth ribbon, not in another crowded
SQUAD cell. It pins plan position, edits a numeric depth, then confirms one fixed-depth
move, with a separate queue toggle. Invalid rays and solid columns refuse with a reason;
the scope offers a plan-picker alternative. It does not silently change ordinary
right-click or claim a 3D route through obstacles. It starts unbound. Map-coordinate
fields and a PIN POSITION button offer a keyboard-only placement route; Enter confirms
the pinned destination even from its depth field. Shift-wheel changes only a pinned
preview's numeric depth when NAV and focused fields do not own input; it never queues.
Enter is reserved for confirmation while the study is enabled, not in ordinary Controls.
Existing camera bindings on Enter are flagged rather than silently rewritten: outside
focused controls, their navigation action takes precedence over confirmation until rebound.
The preview reports the water interval, maximum rise/dive time across the selection,
descent SIG, silence-breaking and pressure risk. Its tether runs to the ground.
These additions were recommended in
[the #1705 contract](free-water-slice.md); the owner's approval was of the experience,
not this particular input.

**Vertical command, in the crater study only** (`?study=free-water`,
[free-water-slice.md](free-water-slice.md) §9, "Vertical command", #1753). A
three-dimensional order is two two-dimensional readings, and three instruments carry the
vertical one without flight:

- **The command plane** is the lead selected hull's depth, which MOVE 3D arms with; with
  nothing selected, a raised focus's depth; with the focus on the seabed there is no plane
  ([free-camera.md](free-camera.md) §4).
- **No foot rings.** Nothing marks the plane in the world (#1993); the section scope
  shows which side of it each hull stands, by place and never by colour (§11). No line
  joins a hull to the plane, and in the study no hull, structure, shot or track hangs on
  a plumb: each keeps its ground shadow alone (#1772).
- **The section scope** stands beside the north-up scope in the console, a block of the
  scope's own size that never yields, so at 1,440 px it costs the fleet block. It is a
  vertical slice along the camera's horizontal heading through the command focus, as wide
  as the scope's range, forward to the right, its heading read out as a compass bearing.
  It draws the public floor and roof profile off the terrain payload, the band hairlines
  at 400 m and 1,800 m, the Lid and the thermocline in the ribbon's inks (§8), a range
  scale along its top edge with a tick every 500 m from the focus and each of the ping's two
  radii the span reaches in that ring's ink, which is the range the world's rings lose
  within 10° of level ([free-camera.md](free-camera.md) §4): on the 4 km crater the slice
  runs ±2,000 m, so it names the 900 m radius and not the 2,400 m one. It then draws the
  command plane, own hulls and structures,
  Tier 3+ contacts at their depths, and a Tier 2 contact as a tick down its public water
  interval, marked `DEPTH UNKNOWN`. Every own hull and
  contact is placed by its distance along the heading; the ground is the slice through the
  focus alone, so a hull over other ground can stand off its own floor there. In flight at
  a vertical gaze it holds the last heading and says `HELD`.
- **Depth picking.** With MOVE 3D pinned, a press or scrub on the section sets the
  destination depth: the alternate depth picker, as the north-up scope is the alternate
  plan picker. Armed but unpinned, the press refuses with `PIN POSITION FIRST`; the
  preview's rules above apply unchanged.
- **Edge marks.** An earned contact outside the view marks the frame's edge, except a hull
  or structure track gone to ghost, which marks nothing (#1993). The mark stands inset inside
  the world view between the top strip and the console, as far short of MENU (§12.5), and
  right of the depth ribbon while a selection draws it, with a chevron in its ink; a panel
  standing on the frame's edge may cover one. A
  Tier 3+ contact says `ABOVE` or `BELOW` with its metres to the plane, `LEVEL` within the
  arrival epsilon, or, with no plane, the depth it already carries; a Tier 2 contact marks
  its bearing only; a Tier 1 contact marks nothing, since its report carries the listener's
  own position. Only a contact in front of the eye is marked: nothing behind the eye is
  mirrored.

Everything drawn comes from own state, public terrain or a contact the client received;
no new order, wire field or simulation change. Shipped maps draw none of it.

### The one-handed layout

§11 owes a one-handed layout, and the default is not one: `P`, `N`, `M`, `B` and `H` sit under
a right hand that is on the mouse, and `X` is the mine's once `M` has moved. The alternative
layout moves those, and the one key they displace on the way — Engine Off, because the ping
lands on its `Q` — and leaves the rest alone, because a layout that also shuffles the keys a
player knows is a worse layout.

| Action | Standard | One-handed |
| --- | --- | --- |
| Stop | `X` | `` ` `` — `X` is the mine's in this layout |
| Hold position | `H` | `Tab` |
| Active sonar | `P` | `Q` |
| Engine off | `Q` | `A` — `Q` is the ping's in this layout, and `A` sits beside it |
| Harvest throttle | `V` | `E` |
| Noisemaker | `N` | `Z` |
| Mine | `M` | `X` |
| Faction structure | `B` | `V` |

Everything else — `Space`, `W`, `S`, `D`, `C`, `R`, `F`, `T`, `G` and `Alt` — is unchanged.
Control groups are the one thing this cannot fix: the digits are fixed for the reason above,
and `6`–`9` are out of reach. That is a real limitation of playing one-handed rather than
something the layout is hiding.

**Two bindings this table settles, because the document previously specified both sides of
a conflict.** Order queueing and the ping-cost preview were both assigned to `Shift`;
queueing keeps it, as the RTS convention and by far the more frequent action, and the
preview moved to `Alt`. Control groups and unit production were both assigned to the digits;
control groups keep them, because production also has the command bar's yard pages, and
nothing but a digit assigns a group or recalls `6` to `9`. The fleet card's keys (§12.5) are
a pointer's way to recall `1` to `5`, beside the digits and not in place of them.

Every added binding must respect §1.5 — no destructive-to-information action lands on a
single unmodified click.

**Order queues are server state.** A queued route is a *plan about sound* — the player is
buying quiet with travel time — so it lives in the simulation rather than the renderer: a
reconnecting player gets their plan back, and two clients watching one slot cannot disagree
about what a fleet is doing. Each queued order is drawn at the position it was *issued* at.
For a queued attack that matters: the player is entitled to where they saw the contact when
they gave the order, not to a live feed of where it is now.

### The production card is a page per yard

Production's route is the console's command card, and that card is 4 × 3 (§2). A whole navy's
roster does not fit in twelve cells: the Bathyarch Consortium, the Pelagia Commune and the Hadron
Knights each offer fifteen hulls and five refits (nineteen hulls until #1582 locked four Biomass
hulls to the Directorate), and since the carriers of
[units.md](units.md)'s eighth wave the Abyssal Directorate's thirteen do not fit as one list
either — it was the one navy whose roster ever did. Both of the usual escapes are already closed — §2 does not let a panel scroll, and the digits
belong to control groups rather than to production (above).

So the page is the unit of the answer, and the line is the page. Production is **one page per
production line** — BASTION, FOUNDRY and SLIPWAY — in place of the single UNITS tab, and each page
fits what it holds:

| Page | Consortium | Commune | Directorate | Knights |
| --- | --- | --- | --- | --- |
| BASTION | 1 | 1 | 1 | 1 |
| FOUNDRY | 10 | 10 | 8 | 9 |
| SLIPWAY, with the refits | 9 | 9 | 8 | 10 |

Two placements make those figures fit rather than a wider grid, and both follow from what the yard
is. The **Harvester** is on the Bastion's line as well as the Foundry's and the Bastion always
stands, so it belongs to the page of the yard that never has to be built — which is what took the
Foundry's thirteen down to twelve, before #1582 took the Acolyte and the Verger off three navies'
pages. The **refits** sit on the Slipway's page because the Slipway's
line is what they compete for ([systems-progression.md](systems-progression.md) §1).

The Bastion's page is the Harvester by itself, and it is the one page with no *standing*
tab: it is lit only while it is the open page, because a strip that lit nothing would be
lying about which page the card is showing. FOUNDRY and SLIPWAY are the standing tabs,
because they are the two a commander may not have.

Selecting the Bastion is what opens its page, and that is always a route: losing the Bastion
is elimination, so a commander with a yard to produce at has one. The alternative reading —
the Harvester on *every* page, being the one hull no rung gates — was rejected because it
left the Foundry at thirteen, which is the count this section exists to bring down.

A page opens by selection: picking a yard shows that yard's. Both *yards'* pages stay reachable
with the yard not standing, because a Slipway hull greyed for *no Slipway standing* is how a
commander finds out what the rung is for, and §7's rule is that a disabled action names its reason
rather than going quiet.

**A mission that withholds the base leaves one page and one entry** (#2657): BUILD, with the navy's
own structure on it. No yard has a tab, the production card's rows read `withheld` and list nothing
as not built, the hint names no key for what is not there, and such a key pressed gives the mission's
reason. [Standing Wave](mission-standing-wave.md) §3 had asked for "exactly one entry" since it was
written, and offered seven: a base raised first, as every other match teaches, cost the mission.

**A cell names what it makes when the pointer rests on it.** Twelve cells leave room for a code
over its price — `SUB` over `260+80c`, `BAF` over `600+120c` — and a newcomer met those with
nothing saying what they built or what the `c` was (#1589). So the hint line, while the pointer is on a priced cell
of the production pages or the build page, reads its whole name and the price in words:
*Baffle Barge — 600 nodules, 120 crystal*. A hull's cell adds what the hull does, as a clause
of its own after the price: *Weaver — 150 nodules  ·  Lays 3 decoys that sound like a hull at
SIG 45 for 25 s.* The code and the name said what to call a hull and not what it is for (#1886),
so the line is the hull's role line from [units.md](units.md), "The role line", in plain words.
It is the last clause because the price is the one a press is refused on: a narrow window drops
the role and keeps the price. A refusal still takes the line first, for the four
seconds §7 gives it. Hover rather than a key, because the card is the mouse's route (§2) and the
hand on it is the one asking.

**A key's words stay inside the key.** The price is the key's second line, as a shot's is
(below): on the code's 12 px line, `DRG 450+40c+60b` ran 108 px in the Directorate's face, and
90 even at 10 px, past the edge of the 86.5 px key it then had (#2182). A structure armed for
placement turns its key to `CANCEL` over the same code and price, `FND 400`. A word still wider
than the key's room steps down a pixel at a time, to 10 px at the least for a name and 9 for its
line: the four navies' data faces run 0.54 to 0.61 em, so `2,400 m ABYSS` fits a narrow key at
one size in one navy and at another in the next. What stands on a key, and what a narrow one
gives up, is §12.5's ("The command card").

**A code names one thing.** Every hull, structure and refit code, and the throttle's `THR`,
is unique across all of them (#1886). A code sits beside any other its navy can field, and
one rule across every navy is simpler to hold than one per navy. The Knights' Herald read
`HLD`, which is their Hold refit, and the Directorate's Thurible read `THR`, which is the
harvest throttle beside its Harvester. The hull took the new code in both cases, `HER` and
`THU`: the buttons' codes abbreviate what they do, and a hull's code is only its name cut
short.

### What yields when the card is full

A squad page can be offered more than twelve entries too, without a roster in sight: a mixed
selection holding a screen hull, a transport and a harvester offers fifteen with rise and dive. **Which entries yield
is written here**, rather than being whatever the model happened to push last. That was the bug
in #815 — the depth charge went on every hull carrying torpedoes, which is ten of them, because
the torpedo readout made them the thirteenth and the charge was pushed after it.

This is §2's block-drop order one level down, and for §2's reason: *the order is what each costs to
lose*. What it is **not** is an order sorted by whether a key reaches the same action. §2 makes this
card the mouse's route to every order, and a hand on the mouse is not on the keys — so a binding buys
an entry nothing here. What decides rank is whether the card is the only route.

Lowest yields first:

| Rank | What it holds | What it costs to lose |
| --- | --- | --- |
| Deselect | `deselect` | Nothing: a click on empty water clears the selection |
| Depth shortcut | `RISE`, `DIVE` | The direct shortcut; its key and the existing depth-bearing click remain |
| Situational | `DECOY`, `MINE`, `CHARGE`, the harvest throttle | An order reached for occasionally, never in the same breath as a move |
| Core | Every other order on the page | An order given all match |
| Only route | `SCREEN`, `LAND`, and every production button | The action itself — no key and no gesture reaches it |

Within a rank the later entry yields, so the page's own order decides among equals. Survivors keep
that order, so a cell moves only when something above it actually left.

**A readout is not an order, and does not hold a cell.** The torpedo count used to. It sits on the
selection card now, a chip beside the hull's rating (§12.5), where this hull's other numbers already
are — and a launch was never on the card anyway, being `Ctrl` + right-click on a contact. That one
move is what made a torpedo hull's squad page fit its twelve, with the deselect the only thing
yielding. Direct rise and dive use the two cells freed in #1132. On a crowded mixed
selection they yield before existing situational orders: preserving the existing mouse
routes is preferable to dropping throttle or ordnance to make room for the new shortcuts.

### What a shot costs

`ENGAGE` carries its price as a second line, as a production button carries its own: not in
nodules but in loudness, `+25 SIG`, save while a hull with a gun runs silent, when §7's
`holds fire` stands in its place. Firing is a trade of sound for damage, and §7's rule is that
a trade's cost is legible at the moment it is made. The figure is the selection's loudest shot,
because the meter reads the loudest hull (§3), and it is read through the same `firingSigFor`
combat charges, so the cell and the burst cannot disagree. A selection with nothing that fights
prints no price, the cell being greyed already. The Knights' energy shot is `+10 SIG`, and it
wears their doctrine mark (§12.5).

---

## 9.5 The Esc Menu

In-match chrome, and the one piece of it that is about the player rather than the water
(#187). It is numbered 9.5 for §10.5's reason exactly: §10 and §11 are cited by number
from other documents, and renumbering them would break those citations to no purpose.

**`Esc` opens it only when `Esc` has nothing left to cancel.** §9 fixes the key as the way
out of a pending thing, handled before every other key, and the menu does not change that:
the first press drops a pending build, the next abandons a live box select, and only a
press with nothing to cancel opens the menu. One key, one meaning — the way out — applied
to the nearest thing that can be gotten out of. Inside the menu the same key steps back the
way it came: controls to settings, settings to the menu, the menu to the water. A player
mashing `Esc` ends up in the water with nothing pending, never somewhere surprising.

**The key is a door, not the door.** A `MENU` button stands over the console's far end,
because a hand on the mouse should not have to go looking for a key to leave the water,
and the console is where the pointer already reaches every other order. Same menu, two doors,
and neither is the menu's name for itself. On the glass the button wears the other door's key,
`ESC`, while that key would open the menu (§12.5, "The tabs and MENU").

**There is no pause.** The simulation is one shared clock on the server
([tech-stack.md](tech-stack.md)), and a menu that stopped it for one commander would have
to stop it for every commander — so the menu does not pretend otherwise. It is a pane of the
seat's own glass over a live match (§12.5, "The menus' glass"), the world still visible
through it and the mix still audible, and it says so on its face: *the water does not wait*. That is §1.5 read in the other direction — a player who
opens a menu believing the game is paused is paying a cost they were never shown.

**While it is open, the water cannot hear the keyboard.** Every game binding is suspended —
a slider adjusted mid-match must not also ping — and pointer input dies on the menu's own
glass. The fleet is not suspended with it: order queues are server state (§9), so the plan
the player already bought keeps executing while they are in the menu.

The entries:

| Entry | What it does |
| --- | --- |
| **Return to the water** | Closes the menu. Autofocused — the cheapest exit is the default one |
| **Settings** | §14's screen, the same one, opened over the match. Every control applies live: the settings subscription does not care which door a write came through |
| **Controls** | The rebinder (§11), likewise live — a binding you cannot try is a binding you cannot judge |
| **Resign** | Ends the match as your loss and shows the result. Only in a skirmish of two commanders, and armed — see below |
| **Return to port** | Leaves the match. Armed, never instant — see below |

**Return to port is armed, never instant.** A seat left on purpose is not held (§14,
"Resume"): the token is cleared, and there is no banner to come back to. That is a real
cost, and §1.5 forbids paying it by accident — so the first press arms the entry and names
the cost, the second press leaves, and arming moves focus to **Stay**, so the `Enter` that
armed it cannot also be the `Enter` that leaves. The result screen's own "Return to port"
stays un-armed, because a resolved match has already spent everything the button could
cost. The one on the notice of a display that fails in a match (§14) is armed in the same
words, because that match has not.

**Resign ends at a result** (#1588). Walking out of a live match already resigns
([tech-stack.md](tech-stack.md), "Match lifecycle"), but it gives the seat up in the same
act, so the result never reaches the player who left. A losing newcomer had no way to a
result short of waiting to be sunk. Resign is the same resignation with the seat kept: the
room resigns the slot, the match resolves, and the result screen shows the loss, whose own
Return to port then leaves. It is not the offer of surrender
[game-identity.md](game-identity.md) refuses, because nobody is offered anything and nobody
can decline it. It is offered only where it decides the match: a skirmish with two
commanders seated. There, Return to port's warning says that leaving ends the match as your
loss without showing the result, and that Resign shows it. Anywhere else the warning says
only that you will not see how the match ends, because that holds whether or not leaving
ends it: with a third commander seated and one of them already beaten, a walk-out decides
the match too, and the client is never told who is still standing. A mission does not offer
Resign, because a mission concludes on its own authored terms. It is armed like Return to
port and for the same reason: the first press names the cost, *the match is lost*, the
second pays it, and arming moves focus to **Stay**.

The menu is DOM, for §10's reasons — a modal dialog, focus moved into it, every entry
reachable by keyboard, and everything under its glass made inert so focus cannot wander
back out onto a live control. And it is available in every phase of the match screen, the
ready room included: until it existed, the ready room had no exit at all except closing
the tab, which is not an exit so much as an evacuation. The room carries a `MENU` of its own
at the far end of its foot, since the console's stands behind it, out of the pointer's reach.
Once a room is joined it is the way out of a wait too (§2), whose notice steps aside for it.

Three things outrank it, and each closes it. **A lost signal**: the reconnect overlay is
information the player must see, so the menu steps aside and will not open until the
signal returns. **A display that can no longer draw the match**: the notice that says so
(§14) takes the menu's place. **A result**: one coming up closes the menu, because an outcome must be seen
the moment it exists: as the match resolves, or, on a seat resumed into a match already over,
as its wait ends (§2). Opened again over the result, the menu drops
the arming from Return to port and stops claiming the water is running — a resolved match
has already spent everything the button could cost, and §1.5 cuts both ways: a confirmation
for a cost that no longer exists is the same lie as no warning for one that does.

---

## 10. The Contact Log

A scrolling, timestamped feed of every detection event at the fidelity earned. It is a first-class UI element, not a debug view, and it is the accessible mirror of the audio channel.

```text
T+04:12  HEARD       contact              bearing unknown
T+04:09  CLASSIFIED  ~4 Consortium        bearing 118°   ~2,100 m
T+04:07  ---         you were pinged      bearing 070°
T+04:02  ---         they have your bearing
T+03:59  ---         Corvette went loud   bearing 034°   1,050 m
T+03:58  BEARING     contact              bearing 245°   ~1,400 m
T+03:51  MARK        industrial hum       bearing 310°   decaying
```

**The second column names what you hold, in the words the rest of the screen uses.** A
detection row reads `HEARD`, `BEARING`, `CLASSIFIED` or `TRACKED` for Tiers 1 to 4
([glossary.md](glossary.md), "Resolution Tiers"). Those are the words of the rows that point
the other way (`you were heard`, `they have you classified`), of the strip's `TRACKED ×n`, and
of every objective gloss that asks for a contact "with a bearing" or counts how long a hull
"has been classified". A tier number is the Echo Layer's word, not the player's: `TIER 3`
told a first-time player nothing a gloss could point at (#1886).

Entries are click-to-focus (camera moves to the last known position) and copy-pasteable, because post-match analysis of *"when did they hear me"* is a real activity this game should support.

**The log is DOM, not canvas, and that is a design decision rather than an implementation
detail.** §11 makes it the accessible mirror of the audio channel and the line above makes
it copy-pasteable; a Pixi-drawn log could be neither, because canvas text is not selectable
and not reachable by a screen reader. It is marked up as an `aria-live` log region so
detections are announced as they happen, and it follows the tail only while the player has
not scrolled up to read something. Nothing else stops it: not two rows landing together, not
the oldest row leaving a full log, not its box changing size. The mission log follows on the
same terms.

**The log folds to its newest two rows, and its fold is the player's** (§2's four rules). The
title strip is the button: `CONTACT LOG`, with `aria-expanded` saying which way it stands.
Folded, the panel keeps its title and the two most recent rows and gives the rest of its
height back to the water. Two rows rather than one because detections arrive in pairs as
often as not — a contact and the tier it settled on, a ping and the exposure it caused —
and one row would split the pair at the moment it is read. The rows above them are hidden,
not removed, so the region stays one `aria-live` log: a detection that lands while the log is
folded becomes one of the two rows on screen and is announced like any other, which is what
§11's mute play needs from this channel whatever the panel looks like. The fold is kept on
the device between matches, since a player who reads the world rather than the list will
want it folded every time. The mission log folds on the same terms and for the same
reasons: a spoken line is the newest row, so it is never folded out of sight as it is said.

An entry is written when a contact is first heard and again whenever its tier *changes* —
not every 5 Hz tick, which would bury the events that matter. Entries are never rewritten:
a log that sharpened its own history when a better resolution arrived would let a player
reconstruct positions they never earned, and would destroy what the log is for.

The `you were pinged` row is implemented (#206, alongside the own-force rows it shares a
shape with): it writes from the server-sent exposure flag at the fidelity sent — a bearing, never a position, and, on a tick that carries no bearing, one `bearing unknown` row — a fallback, since every tick that tells a side it was lit now carries its one bearing (#1290, #1300) — under the `---` tier the log
reserves for events that are not detections. The log also carries the own-force rows §5
licenses, in the same form: `Corvette under fire`, `Corvette in your own line`, `Harvester idle — mined out`,
`Harvester lost — eruption`, `Harvester over a waking vent — 25 s to clear`,
`Harvester in a gathering storm — 12 s to clear`, `Mine went off`, each focusable
because the hull is the player's own, a lost one to where it went down, several over one vent
or in one storm to the middle of it, and a mine to where it lay. For the same reason an own-force row prints its
range exact, in whole metres and with no tilde (`1,050 m`), while a contact's range is rounded
to 100 m and tilded (`~1,400 m`): the tilde marks a resolution, and the player's own hull was
never resolved (#1937). Tier-3 rows currently name the hull and
faction rather than estimating a count, because the Echo Layer does not model counts.
A creature or a piece of ordnance is named alone from Tier 3, `Draymaw` or `Torpedo`,
because the server sends no navy for either (#2240). A mission's fixture, which the server
classifies as nothing, stays `contact`.

**A creature that has turned writes a row of its own**, `Draymaw roused — after a noise`, under
the tier it is held at, with its bearing and range, and focusable like any detection
([bestiary.md](bestiary.md) §3, #2235). It says *a* noise. The server does not say whose it was,
so a row that said yours would be guessing. It is written once a turn, and a creature that lets
go and takes hold again inside 30 s has not turned again, unless its ghost had left the chart
in between. One held below `CLASSIFIED` for 30 s is told again on being classified, since what it
did meanwhile was not heard.

**The rows that point the other way** — what the rest of the map holds on *you* — are
implemented too (#623), and they are the half that makes "when did they hear me" answerable
rather than only "what did I hear". `you were pinged` was the only one of them for a long
while, and it covers active sonar alone: the loudest and rarest way to be found. Everything
quieter left no trace at all. So the exposure report now writes a row each time the best
tier anyone holds on the player settles on a new value, in either direction — `you were
heard`, `they have your bearing`, `they have you classified`, `they have you tracked`,
`they lost you` — and `Corvette went loud` records the other end of the same question, the
moment one of the player's own hulls crossed §3's red stop and made itself findable.

**One row is about neither.** `something is coming — get clear` is the Sounder's answering call
([audio-direction.md](audio-direction.md) §5), written for the player the call is sent to. It is
no detection, so it sits under `---`, and it reads `bearing unknown` because there is something
out there and the player has not been told where. It cannot be focused (#2231).
At Sorrowgate, while the arch order is open, it reads `something is coming — hold at
the arch`. The return keeps `get clear`. The first watch also explains that a quiet hull
can be tracked. A scout's `went loud` row records the dive: the court has removed every
other way that hull can cross the red stop ([mission-sorrowgate.md](mission-sorrowgate.md) §4).

Three things the exposure rows may not do, and the reasons are the same three this section already
gives. They carry **no bearing, no range and no focus**: the report is a tier and a count,
so a row that pointed somewhere would be inventing a listener the Echo Layer never resolved,
and §10.5's rule holds on this channel exactly as on the others. They are **never
rewritten**, so a tier that deepens writes a second row rather than sharpening the first.
And a tier has to **hold** before the log claims it — the pass recomputes it at 5 Hz, and
the rule three paragraphs up is already that an entry is written when a tier changes and
*not* every tick, which a hull parked on a detection threshold would otherwise defeat by
flickering across it.

The `MARK` row is implemented (#214), and the one thing it had to settle is that a mark is
not an event. Every other line here has a moment, and `T+` is when it happened; residue is
simply present on the wire, then fainter, then gone. So the log derives the event by
diffing the mark set by id, which fixes two readings on purpose rather than by accident:

- **`T+` on a `MARK` row means "when you first heard it", not "when it happened".** Residue
  a scout swims into is minutes old and logs as new. That is the honest reading — the log
  is a record of what *you* heard, which is the only thing that makes *"when did they hear
  me"* analysis mean anything.
- **A mark is logged once per id per match.** Residue re-enters audibility whenever a hull
  leaves and returns, and a row on every re-entry would turn the log into a proximity meter
  pointed at the player's own movement.

The row names the residue in [systems-echo.md](systems-echo.md) §7's own words — `battle
site`, `destroyed structure`, `industrial hum`, `torpedo wake` — and never who left it,
because §7's first rule is that a mark reports that something happened and never what or to
whom. It focuses like any other row, since the stain's position is already drawn in the
world view and on the scope. It spends the range column on `decaying` rather than a
distance: how far away a stain is says little, while its intensity falling is the reading —
for the hum, that fade is an economy winding down. And it takes the residue layer's dim
ink rather than a rung of the tier ramp, because §5's *past and present must never share an
ink* holds in the log exactly as it does on the scope.

---

## 10.5 The Objectives Panel

It sits here, next to the log, because it is the log's argument applied a second time; and
it is numbered 10.5 rather than 11 because §10, §11 and the rest are cited by number from
other documents ([audio-direction.md](audio-direction.md),
[playtest-checklist.md](playtest-checklist.md)) and renumbering them would break those
citations to no purpose.

A mission states what it wants of the player ([campaign.md](campaign.md) §10), and the panel
is where it says so. It is in-match chrome, present while a mission is running. A
skirmish has no objectives, and the panel carries a row in their place: the rule that
wins it, *destroy the enemy Bastion*, glossed *lose yours and you are out*
([game-identity.md](game-identity.md), "Destroy"). With three or four commanders seated it
reads *every enemy Bastion*; with one, it says nothing ends the match but leaving. Behind a
result the row stays as it last read in play, though the other commanders have since left the
room, and it never says that nobody was seated (#2518). A
newcomer met a skirmish with nothing on screen saying what wins (#1588). The win row has no
marker and its status word never moves, because the server sends nothing about any other
Bastion and the row may not imply that it does.

A second row is about the harvester, because Solo game is reachable having been taught nothing
of harvesting — the prologue has no economy ([campaign.md](campaign.md)) — and nothing on
screen named the one hull that pays for the rest (#1589). It has two forms, and reads only the
player's own hulls:

- **While the player's one harvester is working a field**, it names it: *your harvester is
  working a field*, glossed *the nodules it hauls home buy hulls and structures; build more at
  the Bastion*. The opening kit's harvester is sent to the nearest field at spawn, so this is
  the row a skirmish opens on.
- **While a new harvester waits for a field**, it points at it: *a new harvester is waiting for
  a field*, glossed *select it, then right-click a nodule field*. A yard launches a harvester
  with no field, so the second one a newcomer buys sits where it rolled out, or at the yard's
  rally point. A harvester the client has seen work is not new: parked after that, it is a
  chosen quiet, and the row does not nag a commander buying silence. One parked before its
  first field still reads as waiting, because the server sends the same state for a hull that
  rolled out and one that was moved. Nor is one stalled on a mined-out map or a lost yard
  waiting, for §5's scope marker speaks for it.

The waiting form takes precedence; with two or more harvesters and none waiting, the row is gone.

**DOM, not Pixi, for §10's reasons exactly.** A canvas objective is not selectable and not
reachable by a screen reader, and an objective the player cannot copy into a bug report or
have read aloud is worse than no objective at all. Where the contact log is a `role="log"`
region because its entries *append*, the panel is `role="status"` with `aria-live="polite"`,
because its rows change **in place** — a status going pending to met is one row saying
something new, and a log role would re-announce the whole panel every time a counter moved.

- **Rows are focusable, and focusing one recentres the camera on its marker** — the same
  gesture click-to-focus already teaches in the log. A marker is an authored place (the
  Concourse, the service lock), never an entity, so the camera moves to somewhere the mission
  named and never to something the player has not detected. **A row with a marker looks like
  one**: its reading is underlined, dotted, which is the mark for text that goes somewhere,
  and a row with no marker is not. The row was the only route to Sorrowgate's Concourse and
  looked like static text, so a newcomer never took it (#1585). An underline adds no line and
  no column, which is what §2's no-scroll rule asks of anything added to this panel.
- **A named marker is drawn on the chart while an open row names it.** A mission gives each
  marker a short place name — *The arch*, *The Concourse* — and the world view then draws it
  where it is: a ring of the marker's radius on the seabed, and the name with the ring, held
  at screen size where the next bullet's rule places it: over the ring's far side, off the
  hulls the ring is drawn round. A row may name a
  second marker: the place on its way, Sorrowgate's service lock for its tenders (#1594) or
  the Working Edge for Asset Recovery's lifts, or the other of two places the row sends the
  player to, Trench Awakening's east wall (#1886). The chart draws it beside the row's own, and
  focusing the row goes to the row's own unless the mission reports a named lift still to
  load. Then it goes to the loading place until the load is aboard. A row with no place of its
  own goes to the one its reading names for now: Attendance's approach, while an arrival the
  seats cannot hear is called (#2612). The cut clock counts down
  only while working and stays out of live announcements, like a hold's clock.
  A result lists only orders revealed by the deciding tick: an early finish must not
  introduce a later order as unfinished work.
  The row that names it going met or failed takes it off the chart, so the chart says where
  the mission is sending the player now, never where it once did. A rule that is kept is not done:
  a place its reading names for now stays ringed, as the muster does while Intake's year is to be out
  of it (#2616). Nor is a count that is taken at the close. It reads *OPEN* until then however many
  are there, and its ring stands as long (#2618), as does a record's, which is never done (#2622). The ring is an instrument
  ([map-visuals.md](map-visuals.md) §5, rung 6): it is the player's own orders drawn on the
  ground, in the interface's cyan, and like every rung-6 mark it ends at the rim. A row's other
  readings may each name a place on the way of their own, and the chart draws the one in force:
  Baffle's plant is sent to its north station, then its south, then the yard (#2568). One may also
  move the row's own place, where the work itself has moved: Trench Awakening's from its two walls,
  once they are empty, to where the trench's animal stands (#2634). Or take it away, where nobody is
  left to send there: a ring over Shallow's strip would sink the Choristers in the Submersibles'
  place (#2626). The scope
  draws none: §5 keeps it a scope. A marker without a name would be a camera jump and nothing
  more, so every marker carries one since #1617 and `missions.test.ts` fails one without. A
  newcomer told to hold *at the arch* stood under it for ten minutes without knowing
  it was there, because nothing on screen said so (#1611).
- **A row that counts hulls in a region rings that region, inside it** (#1971). An `extract`
  row counts a hull only while it stands in the row's rectangle, so the row's own ring is the
  widest circle that rectangle holds about the marker's point, and every point of the ring is
  water a hull is counted in. A ring past the rectangle draws water where a hull parked on its
  rim is counted for nothing, and nothing on screen says why. The cost is a ring smaller than
  the place: Shallow's 250 m ring on a 5,000 m slope. A place the row sends the player through
  first, a corridor to cross, is its second marker, never its own. Until #1971, 40 of 45 rings
  reached past their rectangle, and 75% of First Arrival's terraces ring lay outside it;
  `missions.test.ts` holds every row. Rim Deposits' *The faces* was the last exception, a ring
  round the cut rather than the staging, and since #1923 it is the first load row's second marker.
- **A hull counts where it was sent, once it has come to rest there** (#2595). Hulls sent together to
  one point push each other off it: fourteen come to lie up to 225 m out. The ring is drawn right up
  to its region's edge, so a column clicked into the lower half of Thin Water's gate lay with six of
  its ten past the line, and the row read `4 of 10` over a full gate. So a row counts a hull whose
  last order was to a point in the region, from when it has stopped or has pressed at the crowd for a
  second without getting nearer, while it lies within 250 m of that point. It stays counted until it
  is sent somewhere else. One on its way, held on it, stopped short of it or fighting is where it is.
  Where a building stands on the point, the hull comes to rest at the building's edge, and the 250 m
  are from there: the works' Bastion stands in the ring [Standing Wave](mission-standing-wave.md)
  counts its six in. Of the 45 counted rings, seven fell short of their count on a click inside them.
- **Ground that has to be stood on says how it stands, and until when** (#2596).
  [Convocation](mission-convocation.md)'s rows turn in sixty seconds under a quiet hull, and ninety
  seconds stalled start the walk over. Played without a clock on either, a row that was turning read
  like one nobody was on, and a player's own guard stalled one like a stranger's. So the row's
  reading says which it is: turning, stalled by a hull of the player's, or stalled by another
  party's, and the clock beside its word is the one that ends that. The player's own noise is told
  first. *Another party's hull* is as much as is ever said. A quiet hull of their own on a stalled
  row had told them that already, and with nobody of theirs there the walk would, ninety seconds
  later, by starting over. The Holdfast does the same while somebody stands on it, since that minute
  loses the mission. Where several such places are live at once, as they are once every bell has
  rung, the chart rings every one of them, and the clock runs to the next. When none of those is
  turning the reading says what stops the one they wait in.
- **A count that waits says until when** (#2591). A mission that counts more hulls than it needs reads
  the count when nobody else can come ([mission-thin-water.md](mission-thin-water.md) §8), and gives
  a minute where somebody still might. For that minute it has a row of its own at the top of the
  panel: what would stop the clock, and the clock. It is not on the card, since it is what the card
  was waiting for. And while the count waits, its rows are not met for good: they say who is there
  now, `MET` while enough are and `OPEN` once one has been called away (`counted` on the literal).
- **A place that sounds is no target** (#2567). A mission may send the player to somewhere they
  can hear: Baffle's yard by its failing plant, Tolerance's sector by its breach alarm. Such a
  sound is no hull, structure or creature, so Classification names nothing
  ([systems-echo.md](systems-echo.md) §4), and it was drawn as a hostile track with a hull bar on
  the middle of the ring. A right click within 160 m of it was an attack, so *go there* shot the
  people the writ was for. Now the marker names the sound that is its own. From Classification,
  and no sooner, the log gives the place's name. Its mark, in the world and on the scope, is in the
  ring's cyan with no hull to read, and no brackets ever close on it (§11). The log's tier word
  keeps the tier's ink, since a place is heard no better or worse than anything else. A click on it
  is a click on the water: every hull in hand moves there, and no torpedo is launched at it. At
  Bearing the shell cannot tell it from any other return, so the click is an attack order, and the
  server sends the hulls there and lets none of them fire ([systems-combat.md](systems-combat.md)
  §4, #2641). A torpedo ordered at it there is launched, since a refusal would show in the tubes. Only a
  sound of the player's own navy may be named so, by a marker the orders name from the start;
  `missions.test.ts` holds both, and that every such sound in reach of a ring that armed hulls are
  sent to is named. Or the sound is a thing of its own and no place, and its mission names it:
  [Item Nine](mission-item-nine.md)'s nine items, struck in turn in the player's own chamber
  (#2585). It reads the same way, and the same rule holds it to the player's own navy. Any other
  authored sound stays the unnamed contact it was.
- **A place where one hull is to hold a tone is ringed until it has** (#2581). A mission that sends a
  hull to sound several places ([mission-prospect.md](mission-prospect.md) §6) rings each one at the
  reach it is sounded from and names it, beside the row's own marker. The ring goes when that tone is
  held, when the row has enough, and when the one hull that takes it is lost. With that hull in hand
  the hint names the rings that are its, and on the chart only those keep their names (#2668): over
  [Nineteen](mission-nineteen.md)'s one line of rings the four it listed stood among nineteen. Inside one and holding no tone it says what to do: go down to
  it or come up, leave the posture that stops it, or turn the bow. The card's state line says the same
  (§12.5). Prospect had six such places and showed none. A reader parked 139 m from its face, bow
  away, was told nothing for fifty seconds. [Aptitude](mission-aptitude.md) rings its six since #2649,
  and [Nineteen](mission-nineteen.md) its nineteen since #2668. [Deep Furrow](mission-deep-furrow.md)
  rings its sowing so, and offers it as the Sower's own only once the Sower is in the furrows
  (#2600): a click in it from home is a dive past the walls.
- **A right click inside such a ring is the order to hold the tone there** (#2581). The hull it
  waits for goes by a point 200 m out on the side it came from, and from there straight in, to rest
  60 m short of the middle. So its bow is on the place whichever way the ground made its route run:
  a reader up from Prospect's lip by one leg lay bow off two times in five. Where its own navy's hull or
  building lies in that way, it takes the nearest side that has room, and farther out where none has
  (#2622): a bed stands in the middle of [The Second Seeding](mission-second-seeding.md)'s ring and the
  rest of the column round it, and a Sower shoved off either lay bow off in 25 returns of 60. It asks
  after its own navy's alone, since where the order ends would give anybody else's away, and after those at
  rest: clicked back together, a squad may still crowd the Sower off it, in 17 first clicks of 80, and the next
  click turned every one of them (#2631). A hull already holding
  the tone stays as it lies, and the same click again breaks nothing. A hull lies the way it last
  travelled, no order turns one, and a click ten metres off the middle left the place off the bow two
  times in three. A queued click is read from where the plan before it ends, and only the last ring
  of a queue is held: the hull passes through the others. With the camera's focus raised (§9) a click
  is into open water and names a depth, so it is a plain move. Any other hull in the selection goes
  where the click says. Where the place lies deeper than the hull is rated for, the click takes it down
  there, which following the floor never does ([systems-depth.md](systems-depth.md) §2): that is what
  the order is, and the row it is for says what that ground costs (#2600).
- **A ring may be where to stand, and not the place itself** (#2668). A mission whose place may not be
  gone up to rings the spot its hull is to lie in instead: a smaller ring inside the reach of the tone,
  with the place's name on it, since that is what the hull is there for. A click in it lays the hull
  from the ring's own side, whichever side it came from: 45 m past the middle, away from the place, and in
  again to rest 20 m nearer than the middle, with its bow on the place. Where its own navy lies there it
  takes the nearest room to either side, as far as three quarters of the way to the edge of the cone.
  Any other hull in the selection lies 300 m to one side, the side it is on: sent to the click with it, five
  shoved it off its bow on more than half the clicks. The hint and the card are as for any such ring,
  and *turn the bow to it* means the place. [Nineteen](mission-nineteen.md) §6 has nineteen, down the middle of
  a trench whose walls strike at 500 m.
- **And it is that order whatever sounds beside it** (#2668, #2674). Anywhere else a right click within 160 m
  of a contact is an attack on it (§9). In the ring of a hull in hand it sends that hull into the ring,
  and the hint and the press read it alike: no warning stands there that the click opens fire. A mission may
  say the same of a ring that any hull is asked into under guns (`into`), and
  [Conclave](mission-conclave-chord.md) does of its six: a cutter stands 98 m from the middle of the Alto's, and
  the two that were to run in stopped short to fire at it. Nineteen's rings are 100 m across, with seven
  animals beside them and a watch that stops on three, and a reader of the hint sent eight hulls at one of
  them in 176 days. A contact in such a ring is attacked from outside it, or by `ENGAGE`. With the
  camera's focus raised the click is into open water (§9), and no ring takes it.
- **Rows that repeat are one row while they hold** (#2668). A mission that asks one thing of each of several
  hulls has a row for each, and the panel has to have every objective on screen at once (§2): Nineteen's
  six left two of its eight rows under the panel's foot at 1280 × 720. So while two or more of them hold, the
  panel and the briefing read those as one, in words the mission wrote for all of them and for some, with
  the count of the ones that hold. One that is broken leaves for a row of its own, in its own place, and is
  read alone. A rule and a task never share a roll: what is asked would hide behind what is
  kept. The result card lists every row.
- **And tasks that repeat are one row while they are open** (#2674).
  [Conclave](mission-conclave-chord.md) asks a hull into each of five places, and with the other four rows
  three of its nine were under the panel's foot. While two or more are open their row says how many have
  a hull in place, its line is the next thing to do for any of them, in the mission's own words by where the hulls
  are and at what hour, and the chart rings every one. Two or more that are met are one row as well. One
  that is left open alone is read alone, and so is one that the result is lost without, until it is met.
- **A row may stand on the panel before it is read** (#2674). Where a mission counts something at an hour,
  the row is there from the start, `OPEN`, with a counter that says who is in place, and nothing done sooner is
  counted. Kept back until the hour, it says what the day was for when the day is over.
- **A line gives way once it is obeyed** (#2674). A reading may ask whether a hull is on its way to a place, by
  the player's own order, and not only whether it has come. *Now send a hull into the ring* stood on after
  the click, and a second hull was sent after the first.
- **A marker's name stands over the far side of its ring, on clear water** (#1662). The far
  side is the arc the camera sees run left to right over the top of the ring. The name stands
  4 px outside that line, at its highest point where the whole name fits on the water: the
  screen the top strip, the console and its hint line, MENU, the depth ribbon's column and the
  floating panels leave clear. So a ring wider than the view is named beside where it comes
  in, as the scope names a ring its frame cuts (§5), and a ring the map's rim cuts is named
  over the line where it meets the rim rather than astride its own line at one side. The name
  never crosses its own ring or an earlier marker's name, and it keeps off the hulls: the
  player's own hulls and structures with their collars and bars, and every contact drawn at a
  depth once its mark has finished arriving. That last condition keeps the name from stepping
  aside for a contact before the mark is drawn, which would show the contact ahead of its
  sound ([audio-direction.md](audio-direction.md) §2). Blocked, the name moves along the far
  side to the next point with room, off other markers' rings where it can. It holds the point
  it has rather than hopping between two that stand level on the screen as the camera sways.
  Where no point is clear it sits on a hull rather than vanish, because a place the row names
  and the chart does not is #1611 again. Where the far side has no room on the water, a view
  standing inside the ring names it at the head of the water, since everything on screen is
  in that place; a view outside it names it on the outside of the near side, as high on the
  water as there is room. Outside a ring with none of its line on the water, or with no room
  for the name beside it on either side, the chart draws no name, and its row still names it.
- **A row's status word says what kind of row it is.** A **task** reads `OPEN`, then `MET`
  or `FAILED`, and a met task's reading dims because it is done. A **rule** — a silence
  order or a muster, a `quiet` or `survive` row the runtime re-reads every pass — reads
  `KEPT` while it holds and `BROKEN` when it does not, and is never dimmed, because it can
  still be broken; the runtime returns a breached rule to Pending, and Pending on a rule is
  `BROKEN`. A row **read at the close** — authored `standing` on any other predicate, such as
  a column that must be home when the mission ends — reads `OPEN` until the close, because its
  hulls may start in the region and `KEPT` at 00:00 claimed something the player had not done.
  Where its mission names the hulls it cannot do without, it reads `FAILED` the moment they are
  lost, since no close can undo that (#2574). [Exposure](mission-exposure.md)'s return does;
  the rows that name none keep the word they had until the close (#2579).
  A **budget** — the seconds of classification a mission tolerates — reads `BUDGET`, counts in
  seconds (`12 of 30 s`), and reads `SPENT` in amber once it is gone. A **record** is a
  tolerance the mission's document reads as a fact rather than a budget — Item Nine's choice,
  the counts on the rim that fill by design — authored `record` on the literal: it reads
  `RECORD`, counts in seconds and grades nothing. A choice filed by where a hull stands can be one
  too, with no counter at all: [Intake](mission-intake.md)'s finding read `OPEN 0 of 1`, and `MET`,
  over an answer its document takes no side on (#2616). All of these read `MET` until #1883, which is
  how Sorrowgate's silence order read *met* twenty-one seconds in, and how thirteen missions
  greeted a spent classification budget with the colour of a success. The server sends the
  kind as a code (`ObjectiveForm`) read off the literal's own shape, and the shell words it.
- **A rule can bind part of the time, and is broken only then** (#2587).
  [Tend](mission-tend.md)'s stillness binds while the sweep is on the lane. Outside those spans it
  reads `KEPT` while it is met and `OPEN` while it is not, and it counts the hulls that are keeping
  it: `OPEN 4 of 5`, with the fifth forgotten on the far side of the map. From the tick the mission calls the next
  span, a clock beside the word counts down to it, and once it binds, to its end. A span nobody has
  called has no clock. Where the rule is for the sake of somebody else's hearing, nothing before the
  close says whether they heard: after the last span the row is `OPEN`, and the card reads it
  `KEPT` or `BROKEN` off what they did.
- **An order that is right for part of a cycle says *now* in it, and counts down to it before** (#2649).
  [Aptitude](mission-aptitude.md)'s picket stands out of the way for one minute in two, and the line named
  the minute and left the player to find it. One who was twenty seconds late for it every time closed the
  day a voice short. So the row has a hull kept where it waits, with a clock beside the word to when it may
  go, and then reads *now* for as long as going is cheap.
- **The result card lists the rows the panel last showed.** Each row stands as it did on the
  tick that decided the mission: the same reading, status word and counter. So Item Nine's
  choice reads `RECORD` with its seconds whichever way the chair went, `0 of 2 s` or
  `2 of 2 s`, and a silence order that held reads `KEPT`. Two kinds of row change their word
  there. One read at the close is judged only then: `MET`, or `FAILED` and never `OPEN`. And on the
  card of a **lost** mission, a row the result counts that was never met reads `FAILED`, because it
  is what lost it. Left idle, sixteen of the twenty-nine missions closed on `MISSION LOST` over such
  a row still `OPEN`, in six of them the critical one (#2581). On a partial result it stays `OPEN`:
  a partial is a result and not a failure. A named lift shows no counter on either, because
  a receipt is delivered or it is not. Until #2474 the close sent no kind and no counter, so
  the card read every row as a task: keeping Item Nine's secret read `OPEN`, telling it read
  `MET`, and Sorrowgate's kept silence turned from `KEPT` to `MET`.
- **A count that asks for fewer than there are says both.** `KEPT 12, 9 needed`, over a year of twelve
  of whom nine are a muster. It read *12 of 9* (#2616). A count that falls short reads *8 of 9*, as any
  other does.
- **A row met for good keeps the count that met it.** A tender that reached the gate reads
  `MET 1 of 1` after it leaves, and a band that was banked stays full after it is spent, on
  the panel and on the result card. A recount read `MET 0 of 1` (#2474). Where the row's
  own sentence says what stands now, as Standing Wave's *One voice* does, neither number is
  right beside it, and the count goes once it falls short. A rule and a row read at the close
  count what is there now.
- **A row says whether it decides the result.** A keystone — missed, it loses the mission
  whatever else came home — carries `CRITICAL` at the foot of its reading, and a row the
  result does not count carries `OPTIONAL`. A required row carries nothing, because it is
  the plain case. Nor does a budget whose end settles a row that counts: Aptitude's thirty seconds
  close its chord, and read `OPTIONAL` until #2649. Nothing said which was which until #1883, and a cold read of ten missions
  could not tell a must-not-fail row from flavour. The code is `ObjectiveWeight`; at the
  foot of the reading it costs no line of its own on any row authored today.
- **A row that runs on a clock says how long is left.** A hold that ends on its own — the
  flight holding at the arch, a sitting, a tide — shows the time remaining beside its status
  word, `OPEN 10:10`, until the row is met. A player told to hold and not told for how
  long cannot tell holding from waiting for something they missed (#1611). A row that waits for a
  sounding has one while a hull holds it, since a minute of `0 of 1` is a minute in which nothing
  seems to happen (#2600). A row's status
  word stands on a line of its own over its reading, so the figure beside the word adds no
  line, and §2's rule holds for it as for the underline. A counter's `n of m` stands on the
  same line, between the word and the figure, where it took a column of its own at the
  row's right until the panel narrowed to 288 px (#2182). A row's status icon, 14 px in its
  status ink, stands at the row's left, and its word, reading and gloss stand 22 px from the icon's left
  edge, 8 px clear of its right: the only column the row keeps. The icon is a dashed ring
  while the row is in play, a ring round a dot once it is met or kept, and a crossed ring
  once it has failed, is broken or is spent, so a row's state is a shape as well as a word
  and an ink (§11). Until December 2026 the word stood in a 3.2rem column
  beside the reading with the figure under it, which the 288 px orders panel could not
  spare (#2182). It reads without "left" because the figure is seen counting down, and the
  screen reader is told the end. The countdown first took the counter's
  column, which narrowed the reading and cost a line, and with a silence debt or a stalled
  walk on screen that line overflowed Sorrowgate's panel by 10 px and Convocation's by 11
  (#1622, `docs/screenshots/issue-1611/`). The server sends the tick the
  row ends at, once, and the client counts down against the match clock, so the view is not
  resent every second. The changing figure is hidden from the live region, which would
  otherwise announce it every second over every objective. In its place the row's accessible
  name carries the end once, in the clock's own form: `until T+10:40`. A clock is not a
  failure: [campaign.md](campaign.md) §10 forbids failing a mission on a timer alone. Where one does
  end in a loss, as [Convocation](mission-convocation.md)'s Holdfast does, it runs only while somebody
  stands there, and its gloss says both how it ends and what ends it (#2596). The minute before an
  early reading is none of these: the result is settled before it starts. Nor are the thirty seconds
  [Standing Wave](mission-standing-wave.md) waits over a day whose rows are all met (#2657). It closes
  on its rows, and the last is met on the tick its line comes up, so the line, and what two people
  say of it, went under the result. A hull that leaves stops that clock.
- **Objective text is authored per mission and rendered verbatim.** Never templated. The
  court says *the flight stays under twenty* ([mission-sorrowgate.md](mission-sorrowgate.md)
  §12); a shared string would say "maintain SIG below 20", which is a sentence no faction in
  this setting speaks, and three of the four would have to be broken to make one template fit.
- **Every objective carries a plain gloss beside its reading, and the gloss never replaces it.**
  The verbatim rule above is exactly why the panel needs one. *The flight stays under twenty*
  is a sentence the court speaks and not one a first-time player can act on: they do not know
  what the flight is, which hulls are in it, that *twenty* is a SIG reading rather than a count
  of anything, or what *ears* means. So a second, plainly-worded line sits **beside** the
  authored one and says what is being asked, which of the player's own numbers or hulls it is
  about, and where to look. The authored line stays first and stays whole, in the reading order
  and in the visual hierarchy — a player who wants the fiction gets the fiction. This is the
  decision taken on 13 September (#720): the argument above stands, the reading is not
  rewritten, and §10.5 permits the gloss rather than replacing anything. Until #1883 the gloss
  was optional and 7 of 121 rows carried one; a cold read of ten missions could not say what
  most of the rest asked. So it is **required** now, on every row and on every alternate
  reading a row authors (`debtGloss`, and the one inside each of `stands`, `states` and a hold's `reading`). A gloss names
  the action, the player's own hulls by class (*Harvester*, *Corvette*) or by the name the
  selection card prints for one (*the First*, §9), the number with its
  unit (*SIG 20*, *400 m*, *60 s*, *T+14:00*) and the place by its marker's name. A row with no
  counter states its number in the gloss: a silence order its `SIG n`, a hold when it ends.
  Each mission document lists its glosses in §12's *Plain lines in the panel* table, and the
  literal transcribes that table. `missions.test.ts` holds that every row has one, that it is
  the document's sentence, that a silence row names its `SIG n`, that a hold says when it
  ends and that a row's gloss names each marker the row points at (#1922); whether a gloss
  is *true* of the runtime is review, as the anti-reveal rule is.
  **A gloss never gives an order to a hull the player has already lost for the campaign.**
  Where a hull lost in one mission is not seated in a later one, or in the same one opened
  again, a row authors a gloss for every loss that makes its own one wrong (`spentGlosses`), in
  the same §12. A row that names or counts its hulls has one for each set of them that can be
  missing. A row that any one of several hulls can answer keeps its own while one of them sails,
  and has one for the party with none left. Each names the lost hull and either asks for the
  hulls that sailed or says the row cannot be met. A loss can also leave nobody who could break a
  row, and such a row is kept by itself. Its gloss then says what the row asks and that nobody is
  left to break it: without the Voice, [Conclave](mission-conclave-chord.md)'s tone *must not play
  before T+14:30, and nothing can play it*. The second half alone reads as a failure. A party that
  can only end lost is told that instead, on a row the briefing lists. Where every loss says the
  same thing to a row, one gloss serves them all, and the rows that count the hulls one by one name
  them: no party short of a hull can play [Nineteen](mission-nineteen.md)'s nineteen tones, whoever
  it is short of. A row with a reading for a hull lost in this mission gives that reading the same
  choice: one lost in an earlier run was not lost here (#2668). The choice is made once, when the
  mission is fielded, and still among authored sentences. [The Rim Deposits](mission-rim-deposits.md) told a player to keep all 3 cutters
  afloat beside `KEPT 2 of 2` (#2475), and was the first to author them. The other four of the
  Order's that seat a hull the campaign can lose do now (#2566). The reading, the counter and the
  status word keep their own rules: a load nobody can bring stays `OPEN`, and a roll call with
  nobody left reads `BROKEN`.
  In [Asset Recovery](mission-asset-recovery.md) the opening gloss gives way to that
  lift's live work reading. Its clock is time left to load, not time left to deliver.
  The header calls out that SIG 65 is not a limit: a working lift exceeds it.
  [Tolerance](mission-tolerance.md)'s pour does the same, in words of its own (#2576).
- **A load says where it stands** (#2587). A mission's load is work a hull does by being somewhere,
  so nothing moved on the screen while it ran. Three tenders stood ninety seconds in
  [Tend](mission-tend.md)'s Gardens under `0 of 3`, and one in Silent Running stood there for
  nothing. From the moment one of a row's loads is begun, the row's gloss gives way to where each
  of them stands, hull by hull: *Loading at the Gardens: Tender One until T+02:06, Tender Two
  loaded, Tender Three stopped by Silent Running.* A row with one load carries its clock as well.
  The times are stamps and not countdowns, because the panel is read aloud. The hull's card counts
  down (§12.5), and the hint says what starts the load, what keeps it going and where to take it.
  The two verbs are the mission's own where it authors them: Tend's watch is `MOVING THE JELLIES`.
  A place is its marker's name, and it is named only where the whole ring lies on it, because
  *inside the ring* has to be true of all of it. Where no ring does, the row keeps its own sentence,
  which says where in words, and the hint sends nobody: the one ring by Rim Deposits' faces crosses
  all three, and a cutter loads only on its own. The hint names a ring only where it is right for
  every hull in hand. A hull already home with its load is not sent there again, and a row written
  for two loads reads as two when one of them is lost. Every mission with a row that counts loads
  has this, but for the two in the bullet above, which keep their own words. A load no row counts,
  a seed aboard from the first tick, is the mission's to speak of: the shell would be guessing where
  it goes, and would say `LOADED` after it was sown.
- **A gloss is one sentence, and the panel fits without one being cut.** §2's no-scroll rule
  binds here hardest, because this panel is the one that grows: a mission reveals objectives
  as it runs, a silence order adds a debt row, and every locked ability adds another. A gloss
  is therefore held to a single short sentence saying what to do and which of the player's
  own numbers to read it against — the colour belongs in the authored line above it and in
  the mission log, both of which have room for it. Where a mission locks several abilities
  for the **same** reason, the panel states that reason once and names the abilities it
  covers together, because four rows reading `weapons cold` teach nothing the first one did
  not and cost the rows underneath their place on screen. That row is **one line**, the
  names and then the reason — `MINES · DEPTH CHARGES: weapons cold` — and wraps only where
  the two together outrun the panel. Stacking the reason under the names spent two lines on
  every reason to say one thing. The colon, rather than a third `·`, is what keeps the
  reason from reading as one more ability, in a copied line and a spoken one as on screen.
- **The gloss is authored per mission and is never templated either.** A shared string fails
  here for the reason it fails above, and four registers would have to be broken to make one
  fit; what is shared is the **slot**, not the sentence. Three rules bind a gloss exactly as
  they bind the reading it accompanies. The anti-reveal rule below: a gloss may name the
  player's own hulls, their own numbers and an authored place, and never a contact the player
  has not detected or a count of anything hostile. The status region's promise to change in
  place: a gloss joins its row rather than becoming a row of its own, and is part of that row's
  accessible name rather than a second unannounced thing on screen (§11).
  And it **names no key** — the same panel is read on a device with no keyboard, where naming
  one is the same lie as hiding a working one (#722); a gloss points at what is on screen, and
  §7's affordances carry their own bindings.
- **Ground that is failing has a line of its own, under the rows** (#2232). Two missions end
  when a dome or a mine face comes down, and the player hears it groan first
  ([audio-direction.md](audio-direction.md) §9, "Ground that is coming down"). The line is that
  warning for a player who does not: what is failing and when it goes, in the mission's own
  authored words (§12 of its document), changing in place as the sound does. Its ink climbs with
  the sound, dim, amber, then red, and the words say it without the ink. It is one short line, and
  while it is up a **met, optional task's gloss is put away** to make its room (§2): that gloss says
  how to do a thing that is done. A row the result counts keeps its own, because the next row may
  lean on it. Without that, Sorrowgate's panel would run past a 1280 × 720 window with no debt owed.
- **A silence owed says what it has taken, and how it is paid.** The panel's `silence owed · 14s`
  stands under the rows while there is one. Where a row of the mission is the order itself, its
  reading and its gloss change with it. Where none is, the mission authors one plain line that
  stands under the clock for as long (#2612): Attendance's two rows count what the watch heard, and
  neither says a word of the silence, met or open.
- **A silence order states both of its numbers, and both come off the ledger.** Where a
  mission lends an array against a SIG ceiling, the panel carries the loudest hull the order
  binds beside the ceiling it is actually held to — both read from the ledger that charges
  for the breach, never from the SIG meter, which is a fleet instrument on §3's fixed stops
  and measures a set the order does not bind
  ([mission-sorrowgate.md](mission-sorrowgate.md) §4). A ceiling with no reading beside it
  leaves the player nothing to check the one numeric rule of the mission against. It is
  written in §3's form — `SIG 006 / 020`, zero-padded so the digit count never
  shifts — and deliberately **not** as an inequality: a relation is a claim, and in breach
  the claim would be false at exactly the moment the player most needs to read it. The
  padding is load-bearing rather than decorative, because this figure moves inside a
  header laid out end to end.
- **The bound set is named only where the mission has authored a word for it**, and the
  reading reads `flight SIG 006 / 020` where it has. The word is what tells the player
  *which* hulls the figure is over, so getting it wrong is worse than omitting it: the set
  the ledger measures is identified internally by a role id, and those ids are a mission's
  own private vocabulary rather than prose — rendering one directly gives `called SIG 022 /
  025`, which names nothing a player can act on. So a mission authors a display word or the
  panel shows none, and the figure falls back to §3's bare form. Sorrowgate authors
  **flight**, which is the word its own §4 uses for the four hulls the order binds
  ([mission-sorrowgate.md](mission-sorrowgate.md) §4), and Attendance **watch**, for its own §3's
  reason (#2612); the other three courts hold a *watch*, the *called* and a *cohort*, and each can
  be worded whenever somebody writes the line. An unworded court states its numbers correctly in the meantime, which is the half
  that matters.
- **Where no order is in force the panel states the mission's SIG budget, labelled as one.**
  It is written `SIG budget 050` — the same zero-padded figure, under a word that says what
  it is, and again **not** an inequality. [campaign.md](campaign.md) §10 keeps the budget in
  a mission's design notes: it is the loudness the mission was tuned to expect, nothing
  fails for crossing it, and missions are playtested against players who exceed it. A `≤`
  states a rule, so putting one there renders a note in the margin as a threshold the game
  does not enforce — the same false claim the form above refuses, told about a number that
  is not even being watched. The budget is also not the ceiling: three of the five orders
  shipping today are held to a different figure than the budget their mission was tuned
  for, which is why the two cannot share a field or a form. The reading sits in the header
  rather than in the status region, because it moves on the Echo
  tick and a live region would announce it over every objective.
- **A locked ability shows its reason**, in the §7 form: `withheld` on the affordance, and
  the lock's whole authored reason, such as the Sorrowgate's `disabled — silence order`, in
  the panel and in the hint bar. The lock is continuous state, not a reply to a
  click — the player learns the rule before pressing, because a refusal delivered afterwards
  teaches nothing and §1.5 forbids finding out what something cost by paying it.
- **The withheld list may fold to its count, and it opens on its own whenever there is
  something new to learn.** It is the one part of this panel that may fold (§2), because it
  is the part a player stops needing once read: Sorrowgate withholds seven actions under five
  reasons for the whole mission, and after the first minute those five rows are chrome over
  the water and nothing more. Folded, it reads `7 actions withheld ▸` — a count of the player's own
  actions, never of anything hostile — so the player always knows that something is being
  withheld and that one press shows what. That count is load-bearing rather than a nicety
  for two abilities: construction's reason and the base's are written nowhere but here, because a
  mission that locks either takes its tabs and entries off the command card instead of offering a
  menu of refusals (§9). Its default is decided against the rule above, that the player learns the rule
  before pressing:
  - **Open at the start of every mission**, and never remembered between missions. A fold
    carried into the next mission would put that mission's own rules behind a count before
    the player had read them, which is exactly the refusal-after-the-fact the bullet
    above forbids.
  - **Folded only by the player**, never on a timer. "Open for the first minute" was
    weighed and refused: the minute a player spends on the briefing, the water or a paused
    menu is a minute in which the rules folded themselves away unread.
  - **Opened again whenever the withheld set changes.** A lock that arrives or lifts is a
    rule the player has not read yet, and so is a reason that changes; a fold taken over the
    old set does not hold over the new one.

  Folded rows are hidden rather than unmounted: the text stays in the document, whole and
  in order, so opening the list is one press and never a fetch or a rebuild.
- **A hull the mission is holding still shows its reason on the same terms**, on the inspector
  line and in the same form: `held — no ears in range`, `held — not released yet`. A hull is the
  affordance here, and the rule is stricter than for a button because there is nothing to grey
  out — a hull that declines every order and says nothing does not read as held, it reads as
  broken. An order given to a mixed selection still moves everything the mission is not holding,
  and the hint bar distinguishes the free hulls from the held ones and says why; nothing is painted for a hull that is not
  going anywhere, because §12's order marker may only ever say what was actually asked. A tender
  held on its way keeps its route, and one held before it was sent has none, because a refused
  order is never queued. The hold says which, so the hint can promise the route or ask for the
  order again (#2568).
  A hull held for want of an escort also wears the held mark in the world view, selected or
  not: two short upright bars on the hull
  ([mission-sorrowgate.md](mission-sorrowgate.md) §8, #2476).
  In [Shift Change](mission-shift-change.md) the three watches have names and release times,
  not three identical refusals. The audit schedule is public from muster. A watch reaching
  the transfer says nothing about whether its crossing was filed until the close.

**The panel may only ever show the player's own force and what they have resolved.** A row
reading `3 of 5 hostiles remaining` is a maphack in a numeral: it is precisely the map-wide
unit count that opaque contact handles exist to withhold ([tech-stack.md](tech-stack.md)),
handed over in a friendlier font. Progress counters are computed from the observer's own
resolved snapshot and from nothing else, which is why an objective may say *get both tenders
out* and may never say how many of anybody else's hulls are left.

---

## 11. Accessibility

Audio carries primary information, so accessibility here is a correctness requirement, not a feature tier. The full audio-side commitments are in [audio-direction.md](audio-direction.md) §11; the UI owes:

- **Full playability muted** — the contact log plus tier marks carry everything the mix carries.
- **Visual-first preset** — one toggle removes the fade-in delay from §1.3 so marks arrive at ≤ 30 ms.
- **Tier encoding is never hue-alone.** Tiers differ in size, alpha, edge hardness and shape before they differ in colour, so the whole scale survives any colour vision deficiency. Three additional palettes ship regardless: deuteranopia, protanopia, tritanopia.
- **Faction colour is never the only identifier.** Tier-3+ contacts carry a faction glyph as well as a colour.
- **UI scale** 75%–200%, independent of world zoom, with the SIG meter and ping preview scaling first.
  Above 100% the orders panel's own type grows by the **square root** of the scale rather than
  by the scale, and the panel keeps its width in panel units instead of narrowing. The reason is
  §2: the strip and the console scale too, so at 200% the room between them halves while a panel
  that magnified everything needed four times the area — the orders panel wanted 444 units of rows
  in 182 units of screen, which is arithmetic rather than a layout to tune. Under the square root
  a reader still gets type about 1.4x the size at 200%, and the panel holds roughly twice the
  rows. That alone did not make the orders panel fit: from 13:40 Sorrowgate's rows outgrew the
  room by 55 px at 150% on a 1440 × 900 screen and by 77 px at 125% on 1366 × 768 (#1634).
  So the orders panel's type **yields to its room**. It takes the square root's size where
  that fits, and otherwise the largest size at which every row is on screen, but never
  smaller than the 75% setting draws it, the smallest size a player can ask for and so the
  smallest the game calls legible. In a window of 900 px and under a row's status word, counter
  and countdown yield with it, because the narrowest column has no room for them at a fixed size
  (#2341). That has a cost, stated rather than hidden: in a short
  window a raised setting can draw the orders smaller than 100% does, because the console it
  raised took their room — 0.9x at 125% on 1366 × 768. A floor at 100%'s size was weighed and
  refused, because 1280 × 720 overflows by 40 px at 100% itself, where no scale can be held.
  A panel is never allowed past the console to buy the difference; the console is not the
  water, but it is not spare room either.
  **The contact log and the mission log do not take the square root.** Each magnifies whole,
  type and box, and keeps its share of the screen's width rather than its width in panel units:
  at 200% on a 1,440 × 1,400 window a log is 461 px wide, where the orders panel's rule would
  make it 652 px and run the contact log into the orders panel across the top of the water. The
  rule was written for rows that must all be on screen at once (§10.5). The logs' rows need not
  be: each log is a text box that scrolls and folds (§2), and a contact row that cannot share
  one line gives its detail a second line rather than printing over it (#1893). So a log holds
  fewer, larger rows at 200%, which is the magnification a player asked for, and the orders
  panel keeps its room (#1898).
  **The free-water study's camera panel does take it.** Its rows, NAV's motion buttons among
  them, must all be on screen at once, and it neither scrolls nor folds, so it is the orders
  panel's case rather than the logs': its type is about 1.4x at 200% (#1934).
  **The MOVE 3D preview does not.** It is a form under a height cap that scrolls, so its rows
  need not all be on screen, which is the logs' case: it magnifies whole from its bottom-left
  corner, type, controls and box, and its height cap keeps its top 215 units down at every
  scale. That has a cost: at 200% on a 1,376 px window the box shows about 300 of its 477 units
  of rows, so CONFIRM is a scroll away, and Enter confirms a pinned destination without it
  (#1969).
  **And the scale the HUD draws at is held to what the window can carry.** The strip and the
  console grow with the scale while the window does not: at 200% on a 1366 × 768 screen they
  once left 92 units for the water, where no legible type fits the orders panel. So a window
  keeps at least 688 units of height at the largest scale it draws. The HUD draws the setting
  where that holds and the largest scale that keeps it where it does not: 200% needs a window
  1,376 px tall, so a 1080 px one draws at most 157%, a 900 px one 131% and a 768 px one 112%.
  The 688 is what a window kept before the console came down, when the chrome was 344 units and
  might take half of it. The chrome is 314 now, the strip's 74 and the console's 240 with what
  stands over it, so it is under half of any window from 471 px up. A lower console is no reason
  to raise the scale. The height §2 gave back is the water's at every scale, and the esc menu's
  Settings needs 681 of the 688 to fit a 16:10 window (§12.5, "A menu fits its window"). What
  that costs is in the floor below. The setting is kept rather than rewritten,
  a taller window draws what was asked for, and the settings screen shows both — `200% → 112%`.
  One held factor moves the
  Pixi HUD, the pointer hits and every DOM panel together; holding the console alone was
  refused, because the panels are anchored to it and would no longer line up (#1634).
- **A control reached by `Tab` owns the keys, and one that was clicked gives them back** (#2633). `Enter`, `Space` and the arrows are how a keyboard works the button it stands on, so while it stands there no key is an order. A click has done what it was for when it lands: a player who clicks an order's line looks at the place it names and gives the next order with the next key. Until #2633 the clicked line kept every key, and the hint bar offered `W attack-move` to a hand whose `W` did nothing until the water was clicked. It holds for every button over the water: the orders, the log's rows, the arrows that fold them, the strip's readouts. `Space` on one is the order alone and no second press of the button, `Esc` still closes a readout's line first (§9.5), and a text field keeps its keys however it was reached. Nor does a clicked control wear the focus ring while its keys are the match's: a browser draws it at the first key after a click, which says that the key went there, and a readout opened its line again with it.
- **Full rebinding**, including a one-handed layout, and no timing-critical chords. The left + right camera drag (§9) is a chord of buttons rather than of keys, and not a timing-critical one: either button may land first, at any interval. `Shift` + wheel moves the same focus with one button, for a player who cannot hold two.
- **A 44 px target floor, and 36 px for a console row.** The console's controls are at least 44 px on the short side at 100% UI scale, because a target sized to its label is one a player with an unsteady hand misses. A strip cell's spans the strip's 66 px, a tab's takes the 6 px over its card with the card's head (§12.5), and MENU's is its capsule. A console row is the exception, by the owner's call of 25 December 2026 (#2365): a command cell, a production row and a fleet chip are 36 px tall, for a console 24 px lower (§2). Each is 44 px or more across, and clears the 24 px that WCAG 2.2 asks of any target (success criterion 2.5.8). What it costs is a hand that needs the 44, and the UI scale gives it back: at 125% a row is 45 px, in a window 860 px tall or more. A 768 px window is held to 112%, which draws a row at 40, so no setting gives one the 44 back. The mix's word takes the line it stands on, as the map's name and the clock do while both stand, 32 px at the least (§13).
- **Motion and flash limits** — a reduced-motion mode replaces the sonar sweep, screen-edge exposure flash and meter pulse with static equivalents that carry the same information. Own blasts flash white no more than three times in any second, one mine's or a whole field's, and never under reduced motion, which stands a blast's front at its reach and lets it fade ([art-direction.md](art-direction.md#ui-fx), #2512).
- **The acoustic veil is a slider, 0–100%.** §4.5 drains contrast over the ground, and a contrast-reduced overlay owes a control the same way the colour-vision palettes do. It is the one setting here that can reach *off* without argument: the veil hides no information, so a player at 0% and a player at 100% are looking at the same facts.
- **Water density is a slider, 0–100%.** The water is a medium now ([art-direction.md](art-direction.md), "Reading the Water"), and distance fading into it is a contrast reduction, so it owes a control on the same terms the veil does. It reaches *off* without argument for a stronger reason than the veil's: the only things distance hides are the player's own hulls and the ground they stand on, so turning it down can only ever show more. What does not move with it is the depth ramp — water at 2,000 m is the same colour at every setting, because depth-is-luminance is a reading rather than an effect.

### Audible cue to visual equivalent

The parity table. Every row is a claim that the mix tells the player nothing the screen does not, and it is the artefact to check when a cue is added — an audible fact with no row here is a bug, not a backlog item.

| Audible cue | Visual equivalent |
| --- | --- |
| Tier-1 thump — mono, centred, level-locked | Directionless haze drawn on the *listener's* position, and a contact-log row reading `bearing unknown` |
| Tier-2 wash, panned at partial authority | Blurred blob at the reported position; log row carries bearing and approximate range |
| Tier-3 voice half out from behind the water, and with §14's toggle on its faction drive signature | Faction-coloured mark with its glyph; log row names the faction and unit class |
| Tier-4 voice with nothing in front of it | Resolved silhouette with heading; log row in threat colour |
| **Tier-4 lock tone** — one short tone on acquisition | **Acquisition brackets** that close onto the contact over 700 ms, once per acquisition, plus the log row for the tier change. One rule times both: found by the player's own ping, they come with its echo, and a contact the water has lost by then gets neither (#2229). A place's own sound gets neither at any range (§10.5, #2567). A hull that only the ping was hearing leaves the world view when the ping's three seconds are up, so one found past about 700 m takes the end of its brackets with it (§4, #1993) |
| A first thump struck harder than the rest — a contact that has just arrived | The mark fading in and the log row for the detection; for one heard again after ten seconds, its marker back at full (below) |
| That voice standing back once the contact is no longer news, and all of them coming forward when a hull goes quiet | The log row scrolling down under what came after it; that hull dimming, and `SILENT RUNNING – open` when it is all of them |
| **A classified creature's voice quickening** — it has turned on something it heard | **Its hackles**: eight short strokes standing out round its dots for as long as it is after something ([map-visuals.md](map-visuals.md) §8), and a log row for the turn, `Draymaw roused — after a noise` (§10, #2235) |
| A voice fading as its contact goes stale | Ghost marker fading on the same clock, `PERSISTENCE.GHOST_MARKER_DECAY_S` |
| A voice snapping back to full level | The marker returning to full alpha on the same tick |
| Biome colouring of a return, and the tail its water gives it | Biome tint under the contact, the propagation overlay on the player's own units, and §4.5's veil — water that masks is water the chart draws you holding less of |
| The water itself — a noise floor for the biomes around the camera | The biome tint of that ground |
| Whose water it is — the West Wall's works, a settlement's hush, the drowned city's walls, the Mouth's indraught | The place's name on the top strip, and its ground, its region and whose water it is on the campaign chart (§14) |
| Self-noise bed rising with your SIG | The SIG meter, plus a band label naming what the plant is doing (`DRIVE HUM`, `FULL PLANT`). A strip too short for the label (§12.5) says it in the meter's own explanation (§7) |
| The world bus giving way to your own noise | `– masking` beside that label, or in that explanation: you are drowning yourself out, and it says so |
| Hull creaks, cavitation and rattle | The same band label: `HULL CREAK`, `FULL PLANT` |
| Silent Running's inversion — the world opening up | `SILENT RUNNING – open`, on the strip or in that explanation, and the dimmed hulls already drawn for the mode |
| The world swelling for three seconds as one hull goes quiet | That hull dimming, or its collar falling where it is the drive that was cut |
| **Exposure strike** — you have been lit, and softer for a contact that has only just done it before | **Screen-edge flash on the bearing of the emitter**, decaying over the same two seconds as the tail, a log row each time, and the contact itself on that bearing |
| Unpanned exposure strike — a tick with no bearing, which no server tick sends since #1300 | A `you were pinged` row reading `bearing unknown`; #1306's edge flash has nothing to mark |
| Breaking silence to fire | An expanding ring on the hull that broke it, so the player knows *which* one gave the ambush away |
| Active sonar transmit and its returns | The wavefront, a red ring that leaves with the sweep and reaches 2,400 m as it ends (#2237), with the SIG meter and the hull's collar at the ping's 95. A contact it newly acquires closes its brackets on its own echo. One already held stands on the chart at the range its echo gives, and nothing marks the moment: the wavefront is the noise going out, and has passed a contact before its echo is heard |
| A picket's own ping, small and unanswered | The same collar, at 80 |
| Your own guns | The muzzle flash and the hull's collar |
| Echo Mark beds — the sound of the past | Residue stains on the seabed, sized and faded by intensity |
| Industrial hum in the mix | The same stain in a cooler colour and a wider radius, so an economy reads differently from a fight at a glance |
| **Hull impact** — a blow on your own plating, once per engagement | **Scope pulse on the hull that was hit** and a log row for the first blow; the world view already carries the health bar |
| **Your own mine or depth charge going off** — a crack and two softer thuds, on its side of the picture | **A log row that says which and goes to where it was**, `Mine went off` (§5), the battle site on the chart where a hull hears it, and the blast itself ([art-direction.md](art-direction.md#ui-fx), #2512) |
| **The player's own bells** — one stroke for each row that rang, or all of them at once | **A log row that counts them and says what for**, `5 bells rang — the walk starts over` (§5), and it goes to the middle of them (#2464) |
| A Tier-3 or Tier-4 voice gone dull — the thermocline is between the contact and the hull in hand | The depth each is at. The contact's mark stands at its own in the water, where one not yet classified is a column from the Lid to the seabed ([art-direction.md](art-direction.md#camera--projection)), and the depth readout says `DUCT` or `UNDER` for a hull in the layer or below it (§8). A hull's or a structure's track has no mark there once it is lost (§4, #1993), and is heard by the depth it was last drawn at |
| The hull in hand crossing the thermocline — a soft *whoomp* all round, the same down and up | The depth readout, which gives the hull's depth and says `DUCT` in the layer and `UNDER` below it, and the hull's marker passing the dashed line on the depth ribbon (§8) |
| **A held tone** — one tone in the plant's place, cut off if the hold breaks, and the crystal's reply after one that is held | **The seconds left**, in the strip's mix word (`TONE 12 s`) and on the hull's card, and a log row for how it ended (§5, #2465) |
| **A loss** — a hull or a building breaking up, one sound however many went | **A cross on the scope where it went down**, and a log row for each that names it, and what took it when that was the water, the depth or a sinking carrier |
| **A vent waking under a hull** — a breath of bubbles, then a boil that swells until the hull is clear | **The closing ring** round the vent, and a log row naming the hull and the seconds it has |
| **A vent going off** — whole under a hull of the player's, and as weather near the ear | The plume filling the ring on the chart, and under a hull a log row that it was caught |
| **A storm on a hull** — dry arcs that gather, then one unbroken sheet that stands until the hull is clear | The closing ring round the storm and the fill once it stands, both in threat red, and a log row for each: the seconds the hull has, and then how long the storm lasts |
| **Ground groaning before it comes down** — a mission's dome or mine face, a register up as it gets worse | The orders panel's own line for it (§10.5), which changes with it, inside one Echo tick, and says when it goes |
| **The Sounder's answering call** — two long low notes from nowhere: the player's noise has turned it on them, or a mission has sent one | A log row, `something is coming — get clear` (`hold at the arch` during Sorrowgate's watch), reading `bearing unknown`. The call says nothing of where, how far or what, so neither does the row, and nothing is marked on the chart or the scope (#2231) |
| **Idle notice** — two soft taps in the interface's voice, on the ui bus | The dim scope marker holding on the stalled harvester, and its log row naming the reason |
| **Interface cues** — off by default; a tap for an order, a placement or a refusal, on the ui bus | The order's contracting marker (§12), the `placing` line leaving the hint bar with the site going up where it was pressed, and the hint bar's reason (§7), each drawn by the same click ([audio-direction.md](audio-direction.md) §12) |

Thirteen rows are genuinely *new* information in the mix — the Tier-4 lock tone, the exposure strike, the hull impact, your own mine or charge going off, your own bells, a held tone, the loss, a vent waking and going off under a hull, a storm on one, the Sounder's call, ground about to come down, and a creature turning — and each ships with the visual half in the same change. The idle notice is the odd one out in the other direction: the interface speaking rather than the water, and the first sound the ui bus has ever carried. Everything else restates something the renderer already draws. That is the intended ratio.

The exposure strike is the harder of the two, and [audio-direction.md](audio-direction.md) §5 says why: "there is no visual equivalent that arrives sooner." Sooner is not the same as never. The flash arrives *with* the sound rather than before it, on the same bearing and the same two-second decay, and it is drawn in screen space rather than world space on purpose — a world-space marker would sit at a position, which is exactly what the server did not send.

**Mono is a rendering choice, never a loss.** Collapsing every pan to centre costs the convenience of hearing where something is; bearing remains in the contact log and on the sonar scope, so nothing becomes unknowable.

**A cue switched off does not break a row.** The rule runs one way — every audible fact owes
a visual one — so silencing the Tier-3 timbre while §8's families are redesigned
([#731](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/731), §14) costs a
convenience and no information: the faction-coloured mark and the log row that names the
class are what the row was always pointing at, and both are unchanged. The two rows that
could not survive it are the exposure strike and the hull impact, which is why neither is
switchable.

**Own loudness is the one fact the screen carries twice**, and deliberately: §3's meter for
the fleet and §3.5's collar for the hull. "Being loud makes you deaf"
([audio-direction.md](audio-direction.md) §4) is a mix behaviour the player feels before
they understand it, and a player at −18 dB of master has to be able to *read* it instead.

---

## 12. Latency and Feedback

- The client predicts **its own units only** — its own movement, its own SIG, its own detection rings. `packages/shared/src/echo.ts` exists so the client can compute those honestly with the same maths the server uses.
- Own hulls are drawn **interpolated, one Echo interval behind the server**: each glides from its previous reported position to its latest, arriving as the next snapshot is due (`ownMotion.ts`). The conn view and every chart mark about a hull — selection ring, SIG tick, health bar, route — read the same interpolated position, so nothing drifts off the hull it captions. Where a wall is drawn over that position, the hull and its marks stand beside the wall by one rule ([art-direction.md](art-direction.md#camera--projection), "A hull beside a wall is drawn beside it"). A jump no hull can make in one interval (a mission lift, a respawn) snaps rather than glides. Interpolation rather than extrapolation on purpose: a predicted hull has to be walked back after a stop the client did not see coming, and a hull that reverses is a lie the interpolated one never tells.
- The client **never** extrapolates or interpolates a contact. Not for smoothness, not for feel. A contact beside a wall is set aside by the same rule as a hull, and by the wall alone: as Sorrowgate's rock closes over one it goes with the drawn rock, and the place it was heard at does not move.
- Detection arrives at 5 Hz and the UI shows that rhythm rather than hiding it. Freshness fade is permitted because it represents decaying confidence; positional smoothing of a contact is not, because it represents knowledge.
- Order feedback is immediate and local while the result is server-confirmed: a right-click paints a contracting ring at the point ordered — at its depth, since a click is a point in the water (§9), and beside a wall drawn over that point, where a hull there is drawn — and the route line to it, before the server has heard the order; the server's own plan replaces the local one within two snapshots. Input latency is never traded for information honesty — the marker says what was *asked*, and only the snapshot says what the hull is doing.

---

## 12.5 Faction Dress

The interface epic (#187) asked for individual design for each faction. Until December 2026
this section answered with one sentence, *the instrument does not change, the hand holding
it does*, and gave a navy its ink, its silhouette, its timbre and its register and nothing
on the chrome. The owner then asked for four interfaces, one per navy (#2178). Four
material dresses, from the directions in
[concept-art/hud-materials/](concept-art/hud-materials/README.md), were built and not
accepted. On 20 December 2026 the owner took one interface of liquid glass instead, on the
Console's seats, tinted for each navy (#2182). This section is written from the frames it
was taken from, in [concept-art/hud-liquid-glass/](concept-art/hud-liquid-glass/README.md).

**The reading does not change. The tint of the glass does.** A player who has learned to
read the water on one navy has learned it for all four: that promise stands, and it is what
the first list below protects. The glass's tint, its corners, how hard it bends and its two
faces say whose console it is.

**What no navy changes.** These are identical across the four, and a dress that moved one
would be a different interface rather than a different tint:

- **Layout** (§2). Every panel, block, cell and readout stands where the Console puts it,
  at the size the Console gives it. A command cell never moves, which is the one thing
  muscle memory can hold, and §11's floors are measured on that shared geometry.
- **Every value, stop and word.** `SIG 042 / 100` and its stops at 30 and 65 (§3), the
  band depths on the ladder (§8), the tier scale and its shapes (§4, §11), the binding
  defaults (§9), every label and every refusal.
- **The inks.** The SIG bands, the threat red, the friendly teal, the tier inks, the
  resource inks and the price ink are the active colour-vision palette's
  ([style-neon-noir.md](style-neon-noir.md)). The glass's own seven, for text, titles,
  labels, a chip's words, a greyed control, what tells and what asks, are one set for all
  four. Red warns on every
  console.
- **The glass.** One material: a lens that magnifies the water behind a pane and bends it
  outward across a clear rim, over a frosted field that every text in the pane stands on.
  Its parts and numbers are in [style-neon-noir.md](style-neon-noir.md), "Navy dress".
- **The body face.** Labels, a key's words and prose are set in one face for all four,
  Saira.
- **The laws.** §1's five principles, no hostile total anywhere, the clear centre of the
  water, the fold and scroll rules of §2, reduced motion (§11).

**What a navy's glass owns.**

- **A tint**: the colour the glass is stained, at 15 to 17 %, and the colour of its rim.
- **Its corners**: round, lobed or chamfered.
- **How hard it bends**: the rim's width, the bend across it, how much the pane magnifies
  and how much the field is frosted.
- **Type**: one display face for titles and one tabular data face for every readout.
- **Ornament in the glass**: bolts, a titanium edge, a ruled staff, pins. Ornament carries
  no light.
- **Its doctrine's mark** (below), and for two navies one engraved legend.

| Navy | Glass | Corners | Rim | Magnified | Frost | Titles | Data |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Consortium | Smoked bronze, a bolt in each top corner | 12 px round | 12 px | 1.16 times | 1.2 px | Oxanium 700 | Share Tech Mono |
| Commune | Sea glass, the most liquid | 24 px round, 40 px at the bottom right | 13 px | 1.22 times | 1.5 px | Audiowide | Space Mono |
| Directorate | Slate water glass, one titanium edge | 5 px round, 14 px chamfers at top left and bottom right | 11 px | 1.14 times | 1 px | Saira Stencil One | Kode Mono |
| Knights | Cyanotype, a ruled staff and two pins | 8 px round | 10 px | 1.12 times | 0.6 px | Bruno Ace SC | Geist Mono |

The tints keep the four material directions' colours: the Consortium's brass, the
Commune's reef, the Directorate's gunmetal, the Knights' Prussian blue. The faces follow
each navy's *Visual Identity* ([factions.md](factions.md)) and the brief in
[art-direction.md](art-direction.md), "Fonts".

Seven rules bind the glass:

1. **Glass draws inside the Console's rectangles.** A pane's outline is its panel's box,
   so the glass costs no more of the water than §2's budget. Only its shadow falls
   outside, below the pane, and it is cut away under the glass, since a shadow left there
   dimmed the water behind every pane to about a third.
2. **Ornament carries no light.** Glow is spent on information only: a toggled key, an
   armed order, a live value. The rim's sheen and the bolts' highlight are reflections in
   white at low alpha, never an ink. This is "neon is information, never decoration"
   ([style-neon-noir.md](style-neon-noir.md)), held by all four.
3. **Text holds its contrast whatever lies behind the glass.** Body and title ink at least
   7:1, labels 4.5:1, the tells and asks inks 3:1, a key's label 7:1 live and 4.5:1
   greyed, a greyed key's second line 4.5:1 as well, since it says what the order needs
   (§7), and every information ink the lesser of 3:1 and four fifths of its contrast on
   the plate VI card, in every colour-vision palette. The floors hold over the brightest
   water the game draws behind that pane, a lamp's core or a searchlight's pool: the field
   caps how bright the water shows through it, so the floors hold over any of it. The rim's
   sheen lies on the band and stops at the field's edge, since laid over the field it
   broke the floors at any strength (style-neon-noir.md, "The pane", #2182). No text
   stands on the rim's bent band.
4. **A pane keeps the scale it houses.** The SIG meter is a straight 0 to 100 bar of §3's
   240 by 12 px, or half as long in a strip that has run short ("What stands on the glass"),
   and the ladder keeps §8's depths. The lens bends the water behind a meter and never the
   meter.
5. **Own navy only, and only in a match.** The glass is the navy the player commands. A
   contact is never tinted: it wears its tier and, from Tier 3, its navy's ink and glyph
   (below). The menu (§9.5) and a result stand over a match, so they are cut from the
   glass of the console round them. The port (§14) and the ready room wear a fifth glass
   that is nobody's, because the port belongs to no navy and a lobby's seat changes with
   every card a commander tries. A match's HUD is in its navy's glass from its first frame,
   its figures still to come (§2), so no screen wears the plate VI card.
6. **The glass adds no motion** and no sound. A pane's bend is fixed to the pane: what
   moves in it is the water, which moves behind it anyway, so reduced motion (§11) has
   nothing to hold still.
7. **Where the lens cannot run, the field stands alone.** The lens bends the world under
   a pane and never a tactical mark, and nothing a player reads is in the bend. Wherever a
   browser cannot run the lens, the field, frosted and tinted,
   stands under the same rim. The browser's backdrop filter bends the water, the owner's
   call of 20 December 2026 (#2182): Chrome and Edge bend it, and Firefox and Safari draw
   the field alone. The filter takes whatever the world's canvas draws under a pane, a
   contact's model and its lamps among them; the HUD's own chart marks are cut out under
   every pane, so none is bent. They are cut to the pane's outline and not its box: the
   corners outside a round or cut one are water, and keep the marks and the tint the water
   round them has.

**Not adopted: moving an instrument.** The material directions also re-seat four
instruments. Brass hangs SIG as a fan gauge from the top centre, the Reef coils it, and the
CIC and the Atlas stand the ladder on the right edge. On 18 December the owner asked for
those seats with the frames whole, and on 20 December took the Console's layout in glass in
their place (#2182). So none is taken. Each is a layout call about a permanent instrument,
argued in §2 and §8 before it is drawn.

Where faction identity reached the interface before the glass, it still does:

- **Ink** — each navy's primary, accent and glow ([factions.md](factions.md), transcribed
  into `palette.ts` and re-derived per colour-vision palette), carried by hulls,
  structures and Tier-3+ contacts — never alone: the glyph rides beside it (§11, #207).
  It is drawn from Tier 3 up — at Tier 3 because the mark is otherwise a dot wearing a
  colour, and at Tier 4 because the silhouette a track earns names the *hull class* and
  not the navy: every faction sails the same five shapes, so without the glyph the fill
  colour would be the only thing saying whose it is. Its geometry never moves with the
  colour-vision palette, because shape is what survives one, and it carries a minimum size
  in screen space so a pulled-back camera cannot shrink it back into hue alone.
- **Silhouette** — rectangles and cylinders, leaves and seed-pods, chitin, blades: the
  hull is the faction sprite ([factions.md](factions.md), "Visual identity").
- **Timbre** — the Tier-3 drive signature and the faction voicing of the mix
  ([audio-direction.md](audio-direction.md)).
- **Register** — authored text is spoken in the speaker's own voice, verbatim (§10.5):
  the court says *the flight stays under twenty*, and no template flattens four navies
  into one sentence.

### Doctrine marks — the accent's argument

The faction accent on the selection card and the command card's rule line was left open
until somebody argued it in sound or depth. Ownership was never that argument: the player
knows which navy they chose. The argument is the exception to this section's own promise.
A player who learned to read the water on one navy has learned it for all four, *except
where their doctrine bends the number*. Every doctrine is such a bend
([factions.md](factions.md)), and each one is a number the player decides against: go
loud, go silent, go shallow, fire.

| Navy | The bend | Where the mark stands | When |
| --- | --- | --- | --- |
| Consortium | The Klaxon: +12% damage while the hull's SIG is over 60 | Beside the selection's SIG | While that SIG reads over 60, on anything with a gun: never on a Harvester or a Bastion |
| Commune | Silent Running costs −20% speed, not −45% | Beside §7's speed penalty | While silent |
| Directorate | Above 400 m: −20% speed, and the hull bleeds to 85% | Beside the selection's depth | While above 400 m |
| Knights | A shot is +10 SIG, not a kinetic +25 | Beside `ENGAGE`'s SIG price (§9) | Always |

A **doctrine mark** is the navy's glyph, drawn in its console accent at the size of the
line's own type ([style-neon-noir.md](style-neon-noir.md), "Console accent"), half a
character clear of the bent value and never in place of its ink. The accent is the navy's
ink and not its glass's tint, so it stays the colour-vision palette's. The SIG bands, the depth ladder and the price ink keep their
own colours, because the accent is identity and those are information. The two rule lines
take the same ink and are the marks' legend: they say which ink means *yours*.

Three rules bound it:

- **Own force only.** A mark never stands on a contact. A hostile hull's doctrine state is
  the server's to resolve and never crosses the wire (§1).
- **Live only.** A mark shows while its bend is in effect and is gone when it is not. The
  Consortium's mark lit is the Klaxon paying for the noise, which is the point of reading
  it at the moment of the trade (§7).
- **A mark, not a layout.** No panel moves for one. A mark sits in the space beside a
  value the console already prints, or it waits.

`ENGAGE` prints a shot's price in loudness (§9, "What a shot costs"), and the Knights' mark
stands beside it.

**Two legends.** The Consortium's and the Directorate's bends turn on a number the player
steers by, SIG 60 and 400 m, and the glass states each once in plain words, unlit, where
that number lives. The Consortium's is `KLAXON · over 60: +12% damage` under the census in
the strip, with a dashed line at 60 on the SIG tube. The Directorate's is a dashed line at
400 m out of the depth ladder, and `above 400 m: −20% speed` and `hull bleeds to 85%` beside
the depth readout. A legend stands whether or not the bend is live, because it says where
the line is before the player crosses it, and the mark beside the value still shows only
while the bend is. It is set in the glass's label ink, never an accent or an information
ink, and its dashed line in the navy's rim colour. Where the Directorate's stands, and what it
gives way to, is in "The Directorate's legend" below.

### What stands on the glass

The glass frames draw more on each pane than the client did when they were taken. The owner
took that on 21 December 2026: each card is written here from the frames, then built, one
card at a time, the strip first (#2182). A card not yet written here keeps the client's own
lines until it is built. The HUD wears its navy's glass throughout a match (rule 5), so the
selection card is the frames' in every one.

**The strip** is one pane 60 units tall, 6 under the screen's top and 8 in from each side, so
it takes 66 units and a floating panel opens 8 under it. Its readouts are cells read left to
right, each an icon and a label over a value. The label is in the body face at 12 px in the
label ink, spaced. The value is in the data face at 18 px in the text ink. The icon is
17 units square, in the readout's own ink:

| Cell | Icon, in | Label | Value |
| --- | --- | --- | --- |
| SIG | none | `SIG`, the title face at 15 px | the peak at 30 px in its band's ink, then `/ 100` at 14 px in the label ink |
| The meter | none | none | §3's tube: a tick every 5 over it, longer every 10, a mark over each stop, `0`, `30`, `65` and `100` under it at 12 px, and the two bands the peak is not in as unlit enamel under it |
| The second line | none | `n UNITS · m LOUD · BAND`: §3's second line and the mix's word on one line | none |
| Nodules | a nodule, the nodule ink | `NODULES` | the stockpile |
| Crystal | a crystal, the crystal ink | `CRYSTAL` | the stockpile |
| Biomass | a leaf, the biomass ink | `BIOMASS` | the stockpile |
| Berths | a dock, the label ink | `BERTHS` | used over granted, in threat ink at the ceiling |
| Draw | a bolt, the label ink | `DRAW` | made over asked, in threat ink short of it, then §2's segments |
| Tracked | an eye, threat | none | `TRACKED ×n` in threat at 15 px, in a well lit in threat |
| The map and the clock | a clock, the label ink | the map's name, the title face at 13 px | the clock |
| Contacts | none | `CONTACTS`, at the right edge | the count, or the connection's state before the first snapshot |

The Consortium's legend from the list above stands under the second line. A thin rule
stands before every cell, the clock's and the count's included, and the alert stands in its
well instead. A readout the strip drops (§2) leaves no gap.

The line a readout opens (§7) is a gloss under its cell, in the body face at 12 px in the label
ink, rimmed in its navy's rim colour at 30 %. It opens over another panel's words, so it stands
on the veil's own ink, opaque, and not on glass.

Two things on the strip are lit, as rule 2 lets a live value be, by the glow recipe of
[style-neon-noir.md](style-neon-noir.md#the-glow-recipe). The peak glows in its band's ink,
14 px soft at 35 %. The alert's words glow in threat, 10 px soft, and its well takes the
recipe's second stroke, 3 px wide at 18 %, since a drawn shape has no blur for the frames'
12 px. Nothing else on the strip is lit.

A cell is as wide as its icon and its longer line, never the frames' 124 units. The frames
were drawn at 1,920 px, and fixed cells would run off a 1,440 px window at 100%. The second
line holds room for the count and for the mix's word at their longest, so the cells after
it stand still when either changes.

When the strip runs short it gives up nine things, one at a time, each step keeping what
the one before gave up:

1. The room held for the mix's word. The cells after it move when the word changes.
2. The map's name.
3. Every cell's label, `CONTACTS` among them. A cell keeps its icon, and its value stands
   on the field's middle, the clock's with them.
4. The room held for the count. The cells after it move when the count changes. Under a
   mission's order `ALL` fills that room, so the next step goes with this one.
5. The draw's segments. The cell keeps made over asked, in threat ink short of it.
6. `/ 100`. The scale under the tube still ends there.
7. The clock. The log still stamps each row with the time.
8. Half the meter's length. The tube is then 120 units long, with its ticks, its stops and
   its four numerals.
9. The second line, and the Consortium's legend under it. The legend's dashed line stays on
   the tube at 60. The meter's own explanation (§7) quotes the two counts in any window, and
   here it says the mix's word and the legend too, so §11's table still holds.

Nothing gives way after that, since every mark left is a live number.

What the second line says changes nothing that stands past the words. The first three steps are
measured with the mix's word as it is: the owner put its held room before the name and the
labels, so a short word may keep what a long one costs. A strip with no room for the longest
word even without the labels is measured with the second line at its widest from there on: that
word, and two figures in each count. A mission's `ALL` widens it by 27 units more, but an order
is in force for a whole mission or not at all. The plant and the counts then move the cells and
nothing else. Measured with the line as it stood, the tube went to half its length as the peak
passed 40, or as a tenth hull passed 60, and a louder fleet showed a shorter bar. The price is
a quiet fleet's: late in a match it has no clock at 1,440 px and half a tube at 1,280, and at
1,280 it opens without the draw's segments, where its own short line would have left them room.
The cells still take steps as their own figures grow, `BERTHS` at the tenth berth or a
stockpile at 1,000, and as the alert comes up.

The owner set the order in three calls (#2182). Two, on 21 December 2026, put the word's
held room first, then the name, the cells' words and the clock: a narrow window loses words
before numbers. The third, on 23 December, put the count's room and the two marks that
repeat a number (5 and 6) before the clock, and the meter's length and its second line after
it. Until then nothing went after the clock, and late in a match the alert ran under the
contact count in a 1,440 px window and off the glass in a 1,280 px one. With two stockpiles
in hand and the alert up, all nine bring the strip down to 925 units in the widest navy's
faces, so a 1,024 px window at 100% holds every number left (§13).

The spoken name of a readout is its label and its value, `NODULES 600`, as it was before the
glass. It keeps the label once the strip has given that up, and the meter's keeps `/ 100`.

Three things moved from the client's strip, each as the frames draw it. A stockpile's value
is in the text ink, and its resource's ink is on its icon. The leaf takes the biomass ink
where the frames' was in the label ink, which they drew before the client had one.
`TRACKED` left the second row for a cell of its own, and the second row is gone. A cell's
control now spans the strip's height, 66 units, which clears §11's 44 px floor; the mix's
word, the map's name and the clock take the line they stand on.
The cost is 14 units of chrome, so the held scale (§11) reaches 200% in a window 56 px
taller than it did.

**The selection card** stands in the console's selection block, 340 units wide as the frames
draw it, where the client's block was 300. Under the block's title and rule it holds a name
row, a hull bar, six cells in two rows and a state line:

| Part | What stands |
| --- | --- |
| Group | `GROUP 1` at the title's right, in the body face at 12 px in the label ink, spaced, while the selection is the whole of a control group (§9), the lowest such group |
| Name | an icon 20 units square in the label ink, a hull's or a structure's, then the name (§9) in the body face at 20 px, weight 600, in the text ink. A name too long for its room is set smaller, down to 14 px, and past that cut short with an ellipsis: the class first, then a mission's name, and never the count, which is what makes HULL's sum read as several hulls'. A cut class keeps the form `THE FIRST · CORV… +2`, and a mission's name cut in its turn the form `THE FIRST… +2`, wherever the face's widths put the ellipsis. The words are fitted to the narrowest navy's room, so all four read the same name |
| Chips | at the name row's right, the rating as §8 has it, `PR2`, and before it `TORP 2` on a hull that carries torpedoes. Each is a capsule, its words in the body face at 12 px, weight 600 |
| Hull bar | the card's width inside its margins, 8 units tall with round ends: friendly up to the hull's share in a dark well, and the share the deep keeps hatched at its far end in the label ink (§8) |
| Cells | two rows of three, each a label over a value: the label in the body face at 12 px in the label ink, spaced, and the value in the data face at 14 px in the text ink. A value too long for its cell is set smaller, down to 12 px |
| State | one line under the cells: the state's words in capitals, then ` — ` and what they mean, in the label ink |

| Cell | Value |
| --- | --- |
| HULL | the hull left over the hull whole, `742 / 840`; past 9,999 in thousands to one place, `12.6k / 13.4k`, so a sum fits its cell at 12 px |
| SIG | the value, `8` |
| DEPTH | `1,140 m`, then `DUCT` or `UNDER` after a dot in the tells ink while the hull is in the layer or under it, as the depth readout says it (§8): `1,140 m · DUCT` |
| SPEED | what silence costs while the hull runs silent with its drive on, `−45% silent` (§7); `drive off` with its drive off; otherwise `—` |
| ORDERED | the depth it is diving or rising to, `1,200 m`; otherwise `—` |
| QUEUE | the plan the chart draws for it (§9), each leg by its kind, `move`, `engage`, `attack` or `field`, joined by arrows: two legs and a count of the rest while they fit 15 characters, `move → field +2`, or else one leg and the count, `engage +2`. A budget in characters, so every navy reads the same words. A structure's is its production queue by short name. Otherwise `—` |

The doctrine marks stand where the table above puts them: the Consortium's beside SIG, the
Commune's beside SPEED's penalty and the Directorate's beside DEPTH. A structure has no
speed, order or rating, so its SPEED and ORDERED read `—` and it has no chips.

The state line says the first of these that is true, its words in the tells ink unless they
warn, in amber, or threaten, in threat red:

| State | The line |
| --- | --- |
| A structure | `CONSTRUCTING — 64% built`, `PRODUCING — 3 queued` or `ONLINE` |
| A dive or a rise | `DIVING — to 1,200 m · 4 s · loud` in threat, or `RISING — to 600 m · 12 s` |
| Under its rating | `CRUSHING — rise or lose the hull`, in threat. At work a mission sent it down there to do, the work and both clocks, in threat too: `SOWING — 45 s to go · hull for 56 s`. At the place and not at it, what stops it: `NOT SOWING — Silent Running stops it · hull for 56 s` (#2600) |
| In the Lid | `SOUR — 12 s of grace` in amber, then `SOUR — bleeding · dive below 150 m` in threat |
| Holding a tone | `TONE — 12 s to go · turning away breaks it`, or the mission's own word for the work (§5) |
| At a place for its tone, and holding none | `NO TONE — turn the bow to West face 3` in amber, or what else stops it: `1,200 m over West face 3` or `under` it, `Silent Running stops it`, `its drive is off` (§10.5) |
| Held by a mission | its words, as §10.5 has the mission give them |
| Landed below its rating | `LANDED — +1 PR for 8 s` |
| A tender | `HOLD 2/4 — empty`, or what is aboard |
| A struck dredge | `DREDGE STRUCK` |
| A mission's load | where its work stands (§10.5): `LOADING — 74 s to go`, `STOPPED — Silent Running stops a load, 74 s left` or `STOPPED — its drive is off, 74 s left` in amber, `PAUSED — 74 s left at the Gardens`, then `LOADED — for the Holdfast`. Two missions have words of their own: `LOADING — see Orders for time` in [Asset Recovery](mission-asset-recovery.md), `POURING — see Orders for time`, `PAUSED — 45 s left to pour`, `ABOARD — one casting, one aperture` and `SET — nothing left to carry` in [Tolerance](mission-tolerance.md) |
| A hull over the floor, but for one that sets a throttle | `FOLLOWING FLOOR` |
| A Harvester, on a map with a field to work | `THROTTLE STANDARD — cargo 40 crystal`. Nowhere else has `THR` a key either, since there is nothing for it to set (#2585). [Sorrowgate](mission-sorrowgate.md)'s tenders keep both by that mission's own word (§8), though they set nothing there |
| Otherwise | `SILENT RUNNING` or `SYSTEMS LIVE`, then what the player's own noise does to their hearing, as the strip's mix word says it (§3): `open · the world got louder` or `masking · your noise covers theirs`, or nothing |

With several selected, HULL and its bar are the whole selection's, as the frames sum two
Corvettes into `742 / 840`, and SIG is its loudest. The rest is the first selected's, the
hull the depth readout reads (§8). The client's card printed three lines in the data face;
the frames' cells replaced them, and the speed penalty left its line for SPEED (§7).

**The fleet card** stands in the console's fleet block, 258 units wide, where the frames
draw 260 and the client's block was 230. The frames' five group keys need 260 at their
12-unit margins. At 258 they are still 44 units wide, §11's floor, inside 11-unit margins,
and the block still stands on a 1,440 px window, which 260 would cost it by 2 units (§2's
order). The census stands in the title row, with no rule under it, as the frames draw none.
Then come three rows 36 units tall and 4 apart, each the card's width inside its margins:

| Part | What stands |
| --- | --- |
| Census | `3 HULLS · 2 STRUCTURES` at the title's right, in the body face at 12 px in the label ink, spaced. It counts the player's own hulls and structures and nothing else. Two digits of each fit beside the title in every navy's face, and the 40 berths hold a fleet to two ([economy.md](economy.md) §10) |
| Hulls in hand | two chips side by side, 6 apart. Each holds a hull's icon 16 units square in the label ink, then its short class as the production rows print it, `CRV`, in the body face at 13 px, weight 600, spaced, in the text ink. Under the class is a bar 6 units tall with round ends: friendly up to the hull's share, in threat ink while the hull is under half, where the frames use the red of a high SIG: a SIG band's ink reads a SIG. While the hull runs silent, an `S` stands at the chip's right, in the data face at 12 px in the tells ink, in a capsule of its own. A press selects that hull alone |
| Groups | five keys, `1` to `5`, 44 units by 36 and 4 apart: the digit in the data face at 16 px, and under it the count, `×2`, in the data face at 12 px in the label ink. A key holding a group is live, with its digit in the text ink. The count is the group's living members, a hull in a hold among them. A press recalls the group as its digit does, and a second in quick succession centres on it (§9). A key with nobody left in its group is an empty one, a dim well, its digit in the label ink and `–` under it, and a press says in the hint line how to fill it |
| Idle | one row across the card. While an own hull waits on the player, it is a control lit in the asks ink, `IDLE — 1 WAITING`, its words 10 px soft in that ink as the strip's alert is, and a press selects the next waiting hull and centres on it, round them all in turn. With none waiting it is a dim well reading `IDLE — NONE` in the label ink |

The frames draw two Corvettes in hand and one waiting hull. The rest is read here:

| Case | Reading |
| --- | --- |
| One hull in hand | its chip, and a dim well beside it where the second stands |
| More than two hulls in hand | the first chip is the lead, the first selected, which the selection card reads. The second stands for the rest: `+4`, its bar their summed hull, its `S` while every one of them runs silent. That chip is a well, not a control |
| No hull in hand | one dim well across the row, `NO HULL SELECTED` in the label ink |
| What waits | a Harvester the server reports idle, mined out or without a yard: §5's idle notice. Its mark breathes on the scope and its row stands in the log, and this row is the press that goes to it |
| The frames' rows, 44 units tall, and their 18 px digits | 36 and 16, as every console row is lower than the frames draw it (§11) |
| The frames' `I` key | not bound: the row is pressed. The owner took this on 21 December 2026. Its hover line says what the press does |
| Before the first snapshot | the census and the idle row's words are held back, as §2 holds every figure a snapshot carries |

Every control here says what a press does in the hint line while the pointer rests on it,
as a command cell does (§7).

**The command card** stands in the console's command block at one of two widths: 484 units,
as the frames draw it, wherever every block of the console stands beside it, which at 100%
is a window of 1,544 px, and 380 under that, where 484 would cost the fleet block. It never
stands between the two, so a key has two forms and not a range of them. Its head is the tabs
("The tabs and MENU", below), where every other block has its title. Under the rule are twelve
cells, four across and three down, 36 units tall, 5 apart across and 2 down, 12 in from the
block's sides and 38 from its top in every navy, so a cell stands in one place in all four. A
cell with no order in it is a faint well.

| Part | What stands |
| --- | --- |
| Name | the order at the key's upper left, in the body face at 13 px, weight 600, spaced, in the text ink; in the tells ink while the order is on, in the asks ink while it waits on a click, and in the off ink greyed. A hull, a structure or a refit is its code (§9) |
| Key cap | the bound key at the upper right, in the data face at 12 px in the label ink, in a small dark well: the live binding (§9), so a rebound key says its new one, `SPC` for the space bar. An order with no key has no cap, and neither has a name that leaves it no room, nor any key while the study's NAV flies on the keyboard (§9) |
| Line | one line under the name, 12 px, the first of these that is so: why the key is greyed (§7), what the press breaks (§7), what it costs or where it sends what it drops, the state it is in, or what the press does |
| Deselect | a cross and `deselect`, in the body face at 14 px |

A price, a reach and a depth stand in the data face, a shot's price among them, and every
other line in the body face. A key that is on, or waits on a
click, is lit by the glow recipe, its words 10 px soft in its ink, as rule 2 lets a toggled
key and an armed order be.

| Order | Its line |
| --- | --- |
| `SILENT` | `quiet, slower`; on, `ON — open` or `ON — masking`, the mix's word as the selection card's state line has it, or `ON` where the mix is neither; with only some of the selection silent, `2 of 3 silent` (§7) |
| `DRIVE OFF` | `cut the drive`; on, `ON — stopped`, or `ON — gliding` for the Glider, the one hull that keeps way on with its drive cut ([units.md](units.md)); with only some, `2 of 3 off` (§7) |
| `PING` | `2,400 m`, how far off a ping is heard in open water, in the asks ink: what the press costs |
| `RISE`, `DIVE` | `up 150 m`, `down 150 m` |
| `ENGAGE` | its shot's `+25 SIG` (§9), weight 600 in the text ink, with the Knights' mark. Over silent hulls, `holds fire` or `2 of 4 hold fire` (§7) |
| `STOP`, `HOLD` | `drop the plan`; `fire, go nowhere`, and on, `ON — in place`. Over silent hulls `HOLD` says `holds fire`, or `2 of 4 hold fire`, and on, `ON — holds fire` (§7) |
| `DECOY` | `SIG 70 for 8 s`; recharging, `ready in 12 s` |
| `SCREEN 3` | `lay a decoy` |
| `MINE` | `laid at the hull`; while every hull that could lay is still laying its last, `ready in 3 s`; greyed, with its reason on a press, for a selection that can lay none: no hull with a gun its mission armed and no grown magazine with a mine in it, or the navy's cap met (§7) |
| `CHARGE` | the depth it is set to and its band, `1,000 m MID` (§9); recharging, `ready in 9 s` |
| `THR` | the throttle's setting, `standard` |
| `LAND 2/4` | `unload here`; empty, `hold is empty` |
| A hull, a structure, a refit | its price, `450+40c+60b`, or `FITTED` |
| `CANCEL` | what is armed and its price, `FND 400` |

**The narrow key**, 85 units wide, gives up what the hint line can say instead. It has no
key cap, and no line that only says what the press does: with those gone the name stands on
the key's middle. A reason, a warning, a price, a depth and a state all stay. A line too
long for the key is set smaller, down to 9 px, as §9 has it. `deselect` is set at 12 px
beside a cross 12 units square. The hint line reads every order out while the pointer rests
on its key, with the key it is bound to, at either width. An armed key is the exception: its
prompt stands there instead, since it says what the next click does (§2). Each hint is
written in clauses, the most useful first, because a narrow window or a raised UI scale
drops the last clause until the line fits (§2). Nothing is dropped from a refusal (§2),
because one that names a remedy ends on it.

The frames leave these open, or part from the game:

| Case | Reading |
| --- | --- |
| The frames' `COMMANDS`, and `SQUAD · 2 CORVETTE` at its right | gone since the tabs stand there (§2). The lit tab names the page, and the selection card beside it what the orders go to. In a window under 926 units, which drops that card, the hint line counts the hulls in hand |
| The frames' keys, 44 units tall | 36 (§11): the name and its line stand closer, in the frames' sizes |
| The frames' `25` under `DECOY` | not a price: a decoy costs no nodules, only the wait for the next one. The line says how loud the decoy is and for how long |
| `MINE` and `CHARGE` greyed in silence | live, with the warning, as the owner took it on 20 December 2026 (§7) |
| `RISE`, `DIVE`, `SCREEN`, `LAND` and `THR` | orders the frames' two Corvettes do not show, each with a line in the frames' words |
| The build page and the yards' pages | the same keys: a code, its cap where it has one, and its price in the data face in the label ink |
| A greyed key with no reason on its line | it keeps its price or its depth, which stay true, and drops the line that says what a press does, which does not. A press puts the reason in the hint line (§7) |

**The production card** stands in the console's production block, which takes the width the
other blocks leave, 240 units at the least (§2). A yard is one build line, so each yard has
one row and there are three, on the command card's own grid: 36 units tall, 2 apart, the
first 38 from the block's top. The card has three forms by its width, and says the same of a
yard in each:

| Width | What stands |
| --- | --- |
| 580 units or more, as the frames draw it | the rows at 372 units, a hairline, and what production runs on in a column at its right |
| 392 to 579 | the rows alone, across the card |
| Under 392 | the rows alone, in codes: a hull or a refit is its code (§9), the words `building`, `fitting` and `queue` are gone, and `under construction` is `going up` |

| Part | What stands |
| --- | --- |
| Count | `2 YARDS RUNNING` at the title's right, in the body face at 12 px in the label ink, spaced, and `2 RUNNING` under 392 units. A yard runs while its line makes a hull or a refit. The count shows while the player holds any yard at all, `0 YARDS RUNNING` among them |
| Yard | a well holding the yard's icon 16 units square in the label ink, its name in the body face at 13 px, weight 600, spaced, in the text ink, and what its line is doing after it at 12 px, the words in the label ink and the hull or the refit in the text ink |
| Time | the seconds left at the row's right, in the data face at 16 px, `14s`, and past 99 of them `1:40`, stepped down to fit from ten minutes. It is divided by the Thermal Draw's satisfaction ([economy.md](economy.md) §2), and in threat ink while the draw is short, since the line is slower than it was bought |
| Bar | 96 units by 6 under the name, with round ends, friendly up to what is done. 60 units under 392 |
| Queue | what waits behind it, each class once as a capsule in the order it is made, `CORVETTE` or `CORVETTE ×2`. The classes stand whole while all of them fit, and otherwise as codes; the hulls past the row's room are counted, `+2` |

The rows stand in the order the command card pages its yards (§9), and two yards of a kind
keep one order. A press on a row selects its yard and opens that yard's page there,
dropping a placement that was armed. A line that is not making a hull says so, because an
idle line is the thing worth noticing:

| The line | Its row |
| --- | --- |
| Making a hull | `building CORVETTE` |
| Fitting a refit | `fitting PRESSURE REFIT`: a refit takes the line in place of a hull ([systems-progression.md](systems-progression.md) §2), and what was queued waits behind it |
| Idle | `idle`, an empty bar and `—` for the time. In a mission that withholds building it is `withheld`, as the command card's keys say, since no press could start it |
| Still under construction | `under construction`, the bar and `64%` at how far its hull stands, since it can run no line yet |
| A kind of yard not standing | no well: the icon, the name and `not built` in the off ink, while a row is spare and the mission lets the player build |

The column sets a word at 12 px in the label ink over its value at 13 px in the text ink,
both in the body face, beside an icon 14 units square. It stands only while the mission lets
the player build: in one that withholds it no line runs, and the strip keeps what is banked:

| In the column | What it says |
| --- | --- |
| `BERTHS` | `6 / 24`, then `— 2 queued` for the hulls on the lines, or `— full` once a hull has no berth to come to ([economy.md](economy.md) §10) |
| `DRAW` | `6 / 4 covered`, or in threat ink `4 / 6 short, lines at 67%` |
| `CRYSTAL` | `40 banked`, or `none banked` |
| `RALLY` | where the selected yard sends what it launches, `1,240 m at 045°` from it, or `none set`; of several, the one selected last; with no yard selected, how many have one, `1 of 2 yards` |

The frames leave these open, or part from the game:

| Case | Reading |
| --- | --- |
| More yards than rows | the third row stands for the rest, `+2 YARDS`, and says how many run, how many are idle and how many are still under construction, with the soonest time. A press selects them in turn. The client's block left the fourth yard out and said nothing |
| The frames' rows, 44 units tall, and their 18 px time | 36 and 16 (§11): in a lower row a time at 18 px would stand on the queue's capsules |
| The frames' `no refinery` under `CRYSTAL` | not so here: crystal comes home to any depot, a Bastion among them. The line says what is banked |
| The frames' `the vent shelf` under `RALLY` | a point in the water has no name to give, so the line says how far and which way |
| The frames' `MINE ×2` in a queue | no yard makes a mine. The capsule's form is kept for hulls of one class |
| No yard, and no leave to build one | one dim well across the first row, `NO YARD` |
| Before the first snapshot | the title alone: every row and figure waits (§2) |

**The tabs and MENU.** The frames draw them as two capsules on one line over the blocks, and
they were built so. Since December 2026 the tabs are the command card's head and MENU stands
alone over the console, on the water, so that line costs no height (§2):

| Part | What stands |
| --- | --- |
| Tab | the page's word, on the line where the other blocks have their title, in the title face at 13 px, 12 in the Commune's and the Knights' wider faces, spaced, in the label ink |
| Its width | the word's, and an even share of what all five tabs leave of the card inside its margins, whichever of them stand. So `BUILD`, `FOUNDRY` and `SLIPWAY` never move. An even split would set the Knights' words at 9 px on the 380 card; shared so, they are 11 there, and every other navy's keep their size |
| Its control | 44 units tall: the head's 38 and the 6 over the block, as a strip readout's takes the 6 over its pane. 52 wide at the least |
| The tab on show | its word in the text ink, on a white pill 19 units tall, a unit clear of the rim band and of the rule ([style-neon-noir.md](style-neon-noir.md), "The pane"). It is a place and not an order that is on, so it takes no tells ink and no glow |
| MENU | a capsule 140 units by 44, 8 in from the screen's right edge and 20 over the console, so that the hint line keeps the whole of its row under it (§2): three lines, 16 units square, then `MENU` in the body face at 14 px, weight 600, spaced, both in the text ink |
| Its key cap | `ESC` at the right, in the data face at 12 px in the label ink, in the command keys' dark well. It stands while a press of `Esc` opens the menu (§9.5), and goes while an order is armed, a destination is being set or the study's NAV flies, since the press then lets go of that first |

MENU's whole capsule is the control, and the water beside it is the player's. While the pointer
rests on it the hint line reads
`MENU · ESC key · settings and controls · the way out of the match`, with the key on the cap's
own terms, and second, because a narrow window drops the line's last clause until it fits (§2).

At 578 units, the least the scope and the command card fit side by side, the tabs and MENU are
whole. In a narrower window the card runs off the screen's right edge, and the tabs close up to
what shows of it: their words step down together, to 9 px at the least, and no tab is under
§11's 44 wide. All five are on the screen down to 463 units in the Knights' face, the widest.

The frames leave these open, or part from the game:

| Case | Reading |
| --- | --- |
| The Bastion's page | a tab of its own, before `SQUAD`, while it is the page the card would return to (§9) |
| A mission with no economy | `SQUAD` alone, at the head's left |
| A selection box being dragged | the cap stays, though `Esc` lets go of the box first (§9.5): a box lasts one drag, and the cap would blink on each |
| A strip readout's line held open | the cap stays, though a press of `Esc` on that readout closes its line first (§9.5): the press is the readout's own while it has the focus, and the next one opens the menu |
| The menu the key opens | a pane of the same glass (rule 5, "The menus' glass" below), which the frames do not draw |

**The depth ladder** (§8) is what stands in the ribbon's pane and on the water beside it,
while a hull is in hand:

| Part | What stands |
| --- | --- |
| Its pane | 30 units wide, 8 in from the window's edge, its top level with the orders panel's and its foot 8 over the readout's capsule. The tube is 12 wide down its middle with round ends, 14 in from the pane's top and foot, and runs from 0 to 3,000 m |
| The water | each band its own, over the tube's dark glass: `#4696AA` at 42 % on the Shelf, `#28608C` at 46 % in the Mid-Water, `#162C56` at 60 % in the Abyssal, and the threat ink at 10 % in the Lid. A pale sheen runs down the tube's left side and a shade down its right |
| The bounds | at 150, 400 and 1,800 m, a line 20 across, 4 past the tube each side, in the rim's colour at 65 % |
| The Lid | hatched in the threat ink at 85 %, stripes 1.8 wide every 5, falling to the left |
| The duct | hatched the other way in the tells ink at 90 %, stripes 1.4 wide every 4. The thermocline is a line 16 across at 1,200 m, in the same ink, dashed 3 on and 2 off |
| A hull | a ring of 8.5 round a dot of 3.5, over a dark well, in the friendly ink, and in the threat ink while the water crushes it |
| Its order | a ring of 8 in the friendly ink at 90 %, dashed 3 on and 2.4 off, at the depth ordered |
| The depth ordered | `→ 1,200 m` beside that ring, 12 under its middle, in the data face at 12 px in the friendly ink |
| The names | `LID` at 75 m, `SHELF` at 275, `MID` at 800, `ABYSS` at 2,400, and `DUCT` 16 over the thermocline. They stand on the open water 6 clear of the pane, in the body face at 12 px and weight 600, in the label ink, with `LID` in the threat ink and `DUCT` in the tells ink. They and the depth ordered wear the soft dark shadow the legend below does |

The two hatches fall opposite ways and stand in two inks, so the Lid and the duct are told
apart without their colours (§11). No tint carries a reading alone: a bound and a name say
where each band is, in every colour-vision palette.

The frames leave these open, or part from the game:

| Case | Reading |
| --- | --- |
| Under the water | the SIG tube's dark glass, where the frames have none. Without it the Lid's hatch falls to 2.4:1 over the brightest water in the deuteranopia palette, under rule 3's 3:1, so the four waters are a little deeper than drawn |
| The duct | from 1,100 to 1,300 m, the game's bounds, where the frames hatch 1,120 to 1,290. Its hatch stops 2.5 short of the thermocline each side, since in the frames the line's dashes are lost in stripes of the same ink |
| More hulls than one in hand | each has its ring and dot, and its order's ring. Every dot is drawn over every ring, and of each a crushed hull's last, so no hull hides another's warning. The first hull in hand, whose depth the readout gives, alone wears the frames' soft light round its ring |
| Orders to more depths than one | each has its ring, and one figure stands: the first hull's in hand that has an order |
| A hull far from its order | a hairline runs from ring to ring in the friendly ink at 45 %, as one ran from bar to bar before the glass |
| The figure over a name | it moves up or down, the shorter way, until it is 13 clear of every name |
| The figure under a panel | it loses its arrow where the orders panel or another would cover its end: `1,200 m` ends clear of the panel at x 96 in all four data faces. It is 12 px for that, where the frames' is 12.5 |
| A short window | the names keep 13 from each other: `LID` moves up from `SHELF`, and `DUCT` down from `MID` towards its line. In a duct under 20 units tall the hatch stops an eighth of its height short of the thermocline, not 2.5, and one under 6 draws the thermocline alone, with no hatch and no name (§8). A tube under 75 units tall, where two names could not keep 13, is not drawn, nor its readout: that takes a window under 315 px tall |
| A depth ordered just above the Directorate's line | is written over that line, 8 clear of it, in a window 848 px tall or more: so its 400 m line (the legend, below) stays whole, and the order reads on its own side of it. At 1,080 px that is any order from 319 m to the line, and none of them reads more than 12 from its ring. In a shorter window `SHELF` stands too near the line for it (the owner's call, 23 December 2026, #2182) |
| A word on that line, in a shorter window | the line breaks round a name or a depth ordered whose middle is within 8 units of it, 4 clear each side. A depth ordered with its arrow takes the line to its end, so while one stands there only the line's start is left, at the tube: the bound still marks 400 m, and the legend's words still say what it costs. In a window of 768 px that is any order from 195 to 370 m. The line breaks and the figure stays: an order at 260 m there reads 15 units from its ring, and moved off the line it would read 28, under the line it is above |
| The focus tick and the `Alt` preview (§8) | as they were: the tick a chevron in the text ink, its point just clear of a hull's ring, and the preview a bar across the tube in its own ink. The frames draw neither |

**The orders panel stands from x 96**, where the frames have it, since the names at 12 px take
the room it stood in at 67. It is 288 units wide from rim to rim, so its edge stays at x 384,
clear of the centre of the water (§2). Its rows are 266 to 270 units wide by navy, where
they were 288 while the band stood outside that width, so some wrap to a line more. With
every row a mission has shown at once and its withheld list open, 108 of 116 panels keep their
full type at 1,920 × 1,080, as many as would at the old width; at 1,366 × 768, 46 do and 56
would (§11, `docs/screenshots/issue-2182/orders-fit.mjs`). They were 103 and 16 until the
console came down (§2). The owner kept it there on 23 December 2026,
over rows as wide as before, which end the panel at x 402 to 406 (#2182).

**The Directorate's legend** stands with the depth ladder, which a hull in hand draws, and
at any depth that hull is at:

| Part | What stands |
| --- | --- |
| Its line | at 400 m, dashed 2 units on and 2 off, from the ladder's tube to 4 short of the orders panel's edge, in the rim's colour at 55 % |
| The short dash | the same line again, 18 units of it at 70 %, level with the depth readout and 10 clear of its capsule: the line's key |
| Its words | 6 past the short dash, `above 400 m: −20% speed` over `hull bleeds to 85%`, 16 apart about the readout's middle, in the body face at 12 px in the label ink. They stand on the open water with no pane, so they take a soft dark shadow |

The frames leave these open, or part from the game:

| Case | Reading |
| --- | --- |
| The figures | in the body face with their words, as the Consortium's legend has them, where the frames set them in the data face |
| A wider readout | the short dash and the words keep 10 clear of the capsule, so they move out as `· DUCT`, `· UNDER` or an `Alt` preview (§8) widens it |
| A refusal or an armed key's prompt | the short dash and the words go where the hint's capsule (§2) would come within 8 units of them, or where a bare hint wraps onto the rows they stand on, and come back when it goes: the capsule answers a press and is brief, and the words never change |
| What else stands over the water | they go too while MENU or a floating panel (§2) stands within 8 units of them, and where the window ends within 8 of them. MENU is the one that does, in a window under about 490 units. The mission log's foot stands over the readout and so over them, and they stand with the log up or without it |
| The line | stays on the ladder through all of these. In a window under 848 px tall it gives way to a word that stands on it, and a depth ordered there leaves its start alone ("The depth ladder", above) |

### The menus' glass

Every menu kept the plate VI card until December 2026, when the owner asked for them in the
HUD's liquid glass. A menu is the console's own material: a pane that bends what is behind it,
and keys that are wells in its field ([style-neon-noir.md](style-neon-noir.md), "The pane").
Rule 5 says which glass it is cut from, and each has something of its own to bend:

| Menu | Glass | What is behind it |
| --- | --- | --- |
| The esc menu (§9.5) with its Settings and its Controls, a match's result and a mission's | the seat's navy's | the live match |
| The port's screens (§14) | the port's | the hydrophone's fall, or the board's world |
| The ready room, a wait, a failure | the port's | the match's water, once there is any |

**A dialog puts the HUD's words away under it.** The esc menu, a result and the notice of a display
that cannot draw the match (§14) are the only panes that stand over the console, and a field frosted
by a pixel would print the HUD's words through
theirs. So the canvas HUD is cut to the dialog's outline, marks and words alike (rule 7), and a
floating panel (§2) the dialog meets is hidden whole until it goes. The world stays, and so does
the HUD's glass, so what shows through a menu is the match. Of two dialogs, the one on top puts
the other away. A mission's result stands clear of the mission log, whose last line is the one
that decided the run ([audio-direction.md](audio-direction.md) §13, "captions are the log"): it
gives the log its room, and stands in the middle of a window that holds both. A window of 900 px
and under runs the log across it (§2), and there the log is put away with the rest.
On a mission result keyboard focus starts on the scrollable report, not on a contact
behind it. Its three exits stand below the scroll, visible even on a long report.

**A verdict is read whole, in its own ink.** The canvas writes a match's across the middle of the
window, and its card stands clear below, in any window 400 px tall or more: in a short one the
water under the card gives way first. A mission's card lists the objectives, so it covered that
line or ran through its letters, by how much the ending had to say. A mission's outcome is its
card's heading, then, and the canvas writes none. A heading is in the friendly teal for a mission
complete, in red for a match or a mission lost, and in the tells ink for a match won and for a
partial result, which is a result and not a failure ([mission-sorrowgate.md](mission-sorrowgate.md)
§8). A match that ends with no commander standing ([tech-stack.md](tech-stack.md), "The result,
and the rematch") is one too, on the canvas and on the card.

**The water round a menu is shaded, and the water under it is not.** The shade is `abyss-void`,
cut away under the pane for its shadows' reason (rule 1): 42 % round the esc menu, 35 % in the
port and the ready room, 55 % round a wait or a failure. The title has none, since its
instrument is there to be seen, and neither has a result, which ends on the water it was
fought in.

**Its controls are the command card's keys**, in the same four states and on the same floors
(rule 3):

| State | In a menu |
| --- | --- |
| Live | every door and button. The pointer lifts its white and its rim, and a ring in the tells ink says where the keyboard is |
| On | what the player has picked, or commits with: a map, `DESCEND`, `READY`, `REMATCH` |
| Waiting | what is asked of them: a held seat (§14, "Resume"), the opponent an empty room needs, a key being rebound, a clash |
| Greyed | what a press will not do, its words in the `off` ink: a full room, a mission not built, a page not entered |

One choice of a few, a key layout or a palette, is a row of tabs: a capsule, and a white pill
under the one on show. A slider is the SIG tube, and a switch a short one. A cost about to be
paid (§9.5) is a well lit in threat, its words in the text ink: the red holds 3:1, and this is
the line that has to be read.

**A navy's name is set in the glass's ink, and its glyph and its rule in the navy's.** That is the
board's column heads, a briefing's register and the ready room's four cards; the chart's marks and
region names are the only other place a menu wears a navy's colour. Over the brightest water the
Directorate's crimson falls short of 3:1 on a field and further short on a key, and a name is read,
so it takes the ink that holds 7:1.

**Type.** A title stands in its glass's display face over a rule, a value in its data face, and
every label, note and line of prose in Saira at 12 px or more. The port's two are the logo's
face and the system's monospace.

**A menu fits its window** (§2). One that runs out of height is set tight: its title and the line
under it share a row, its rows close up, and a long list takes another column. So from
1,280 × 720 up every screen of the port fits its window, and so does every face of the esc menu
at 100 %. At the largest UI scale a window holds (§11) the esc menu still fits a window of 16:10
or wider, and in a squarer one its Settings and Controls may scroll. Until the glass, Settings ran
35 to 115 px past a window of 900 px or less, and part of that was off its top, where no scroll
reached it.

**A menu's bend is kept small**, because the bend is what a frame pays for on a graphics card
(#2264) and Settings is larger than all of the console's panes together. A pane over
200,000 px² is bent by a map of half its size each way, which draws the same bend. While the esc
menu is up, the HUD's own panes, shaded behind it, keep their frost and give up theirs. So at
1,440 × 900 a frame bends 208,000 px² under the menu and 885,000 under its Settings, where the
HUD alone bends 407,000 to 492,000 as the contact log fills.

---

## 13. Scaffold Status

What the current client implements against this spec, so nobody re-implements what exists or assumes what does not:

| Requirement | Status |
| --- | --- |
| SIG meter, peak value, colour stops | Implemented — 240 × 12 at 1080p with its readout beside it in one row, centred on the strip: the value, the tube, then the second line, whose slot is held at `ALL 00 UNITS · 00 LOUD` so a changing count shifts nothing after it, as the mix's word's is at its longest. A strip that runs short gives up both rooms and `/ 100`, and past the clock half the tube and that line (§12.5, #2182). It stood above a two-line readout until the glass, whose rim band the second line reached. The readout is `SIG 042 / 100`, zero-padded so the digit count never shifts, and the stops snap at 30 and 65 rather than blending. The strip is the glass's 60 px pane and its 6 px margin, and the meter leads the strip: §3 puts it top-left and §1.4 makes it the one permanent element, so the stockpiles follow it. The value is the peak across the player's **units**: structures were folded in until #623, which pinned the meter at the loudest building a base owned, and the self-noise bed refused that figure and recomputed its own |
| The meter's transient (§3) | Implemented — peak SIG is drawn solid and the burst it just came off as a lighter overlay that decays over 2.2 s, inked for the level it represents rather than the live one, so a ping's 95 reads as having entered the red band even once the bar has fallen back to amber |
| `n units · m loud` (§3) | Implemented — *loud* is SIG over 60, counted from the player's own hulls |
| §3's red-band crossing | Implemented (#623) — the meter flashes once on entry, with a static equivalent under reduced motion (§11), and the log records it: a `WentLoud` self-event, raised on the crossing edge by the loop that computes every hull's SIG and latched so a hull idling above the stop raises nothing after the first tick. Server-sent rather than derived on the client, because `peakSig` is a max and a second hull going loud under a louder one never moves it — the row names the hull that crossed, which the bar cannot |
| Tier-graded contact rendering, ghost decay | Implemented |
| Detection ring, selected and loud (§3.5) | Implemented — `maxAudibleRangeM` at the hull's own SIG and local PF against baseline HYD, projected onto the terrain. Drawn for a selected hull at full ink and for any hull at or above §3's amber stop at half it, so a fleet in Silent Running draws none. Merged into **one envelope**: an arc survives only where no other own hull's reach already covers it, which is what keeps a twenty-hull squad from drawing twenty circles of which one or two bound anything (`insideAnotherReach`) |
| The loudness collar (§3.5) | Implemented — a gauge on every own hull and every own structure, its track the full circle and its sweep `SIG / 100` of a turn from 12 o'clock, inked on §3's stops, and about the model's centre on a structure (#1583). It replaces a tick whose radius was `6 + sig × 0.35` metres on a hull and `10 + sig × 0.35` on a structure: a made-up distance in a view where every other radius is a real one, drawn at alpha 0.25 where nothing could read it, and a *radius* for a quantity that is not a distance at all |
| Ping preview rings, ping commit | Implemented (hold `Alt`, `P`) |
| The ping's wavefront (§6, Transmit) | Implemented (#2237), for a ping the player ordered |
| Silent-running dimming | Implemented |
| Depth ribbon, PR badge, unrecoverable-hull hatching | Implemented (the focus tick, and a click's depth since #1132; hold `Alt` to preview the click's cost) |
| Thermocline on the ribbon, and the duct as a depth the focus can be put at (§8, #1132) | Implemented — cyan line at 1,200 m, dashed, the duct hatched in the same ink, `DUCT` / `UNDER` in the readout |
| Sonar-scope minimap | Implemented — terrain, tier-fidelity returns, Echo Marks under them, sweep, range rings. Under the glass the block is a round glass 164 units across with no title, and the map's square is inscribed in its field (§5, #2182); the plate VI card keeps the square block |
| Contact log | Implemented — DOM, live region, click-to-focus, every row including `MARK` (#214) |
| Contact voices, per-tier | Implemented — pan authority by tier, biome voicing, faction timbre at Tier 3+. The **timbre is off by default** pending #731: the §8 families are built and do not yet sound like the materials §8 names, so a classified contact keeps the tier's thump and stops saying what it is. Everything the tiers carry besides identity — pan, range, freshness, the Tier-4 lock tone — is unchanged, and the class was never audio-only (§11's table) |
| Self-noise bed, SIG band label, masking readout | Implemented — server-sent, never inferred |
| Exposure strike and screen-edge flash | Implemented — fires from `EchoSnapshot.selfEvents`, bearing only. A strike with no bearing has its log row, a fallback no server tick reaches since #1300, so #1306's edge flash has nothing to mark |
| Active sonar transmit, returns ordered by range | Implemented |
| Break-silence transient and its per-hull ring | Implemented |
| Precedence Law — mark fade-in, ducking chain | Implemented — the visual-first preset is a settings toggle (§14) |
| Echo Mark residue, drawn and voiced | Implemented — server-resolved against HYD, so a client only holds what it could hear |
| Tier-4 acquisition brackets | Implemented — the visual half of the lock tone |
| Accessibility presets and palettes | Implemented (#192) — mono, visual-first, the three colour-vision palettes, UI scale and reduced motion are all settings (§14) |
| Full rebinding, and the one-handed layout | Implemented (#191) — bindings are data, the Controls screen edits them, reserved codes refuse capture |
| Box select, control groups, order queue | Implemented |
| The shell — title, browse, setup, briefing, settings, credits | Implemented (§14) |
| Mission runtime and the prologue | Implemented (#190) — one mission when it shipped, thirteen now; the campaign entry is a live door onto the board (#374) rather than the disabled placeholder it was |
| The campaign board | Implemented (#374) — twenty-nine slots in four states (locked since #2473), the prologue lane spanning four columns of seven, one tab stop with a roving `tabindex`, and every locked or unbuilt slot `aria-disabled` and announced with its reason. The slot titles and teaching lines are transcribed from [campaign.md](campaign.md) §1 and §4–§7; which slots have a mission is read off the shipped mission catalogue rather than written down, so a mission lights its own slot. `played` and `locked` read the progression record (#371, [campaign.md](campaign.md) §11) through two lookups the board is handed |
| Objectives panel | Implemented (§10.5) — 288 px wide since #2182, its glass's band within that and from x 96 since the depth ladder's names took 12 px, each row a status icon and its word on a line of their own, with the counter and the countdown beside the word, over the reading and its gloss — DOM, `role="status"`, focusable rows, own-force counters only, and a silence order's own reading beside the ceiling it is held to (#623). A clock row counts down to its end, and a named marker is drawn on the chart while an open row names it (#1611) |
| Settings persistence and per-bus volume | Implemented (§14) — `localStorage`, applied at match mount |
| Match browser, private rooms, join by code | Implemented (#193) — a listing names the water and the seat count and nothing else; solo and missions are private |
| Menu music | Implemented (#194) — the port's own bed on the `music` bus, a different piece from the score |
| The esc menu | Implemented (§9.5, #187) — settings and the rebinder open over a live match, in the seat's glass; leaving is armed |
| The menus' glass (§12.5) | Implemented — one panel (`MenuPanel.tsx`) for every screen and every face of the esc menu, a pane each for the results, the ready room, the travel's bar and a notice, and `standOver.ts` for what a dialog puts away under it. The port's glass is `hudDress.ts`'s `PORT_DRESS`. Read on the GTX 1070 on 25 December 2026: no menu slows a match ([menu-glass](screenshots/menu-glass/README.md), #2352) |
| Attention on the scope | Implemented (§5, #206, #209, #2233) — exposure wedge, under-fire pulse, idle marker, loss cross, each with its audio half and its reduced-motion equivalent |
| The held mark (§10.5) | Implemented (#2476) — `heldMark.ts`, on each own hull the server reports held for want of an escort, in the magenta of the ring that asks |
| Rank chevrons (§4) | Implemented (#1785) — `rankChevrons.ts`, on every own hull with a rank and on a Track contact that carries one, in the ink of the bar they sit beside |
| Faction glyphs | Implemented (§12.5, #207) — one glyph per navy beside the mark's ink at Tier 3 and Tier 4, in the world view; the scope names no faction, so it owes none |
| Navy dress (§12.5) | Implemented (#2182), and accepted by the owner on 23 December 2026 on the GTX 1070's frames — the glass replaces the four material dresses of #2178, which were built and not accepted. Built: the panes of the strip, the ribbon and its readout's capsule, MENU, the console's blocks and the scope's round glass, and the hint's capsule while it carries a refusal or an armed key's prompt, lit faintly in asks, with their lens, field, cap and rim (`glassLayer.ts`); the inks and faces (`hudDress.ts`); what stands on the glass (`hudDressKit.ts`); the DOM panels' panes; and §2's console, 246 px as the frames draw it and 172 since its tabs lost their row and its rows came down to 36 px. The rim's sheen lies on the band alone. The browser's backdrop filter bends the water in Chrome and Edge, whatever the world's canvas draws under a pane, a contact's model and its lamps among them, while the chart's marks are cut out under every pane; Firefox and Safari draw the field alone. Each pane reads the water once, with no fringe of colour, so a match holds the display's 60 frames a second on the GTX 1070, where three reads held it to 20 ([#2264](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2264)). Built since 21 December 2026: the strip's cells, what the strip gives up when it runs short, the selection, fleet, command and production cards, the tabs and MENU, the depth ladder's marks and the Directorate's legend (§12.5, "What stands on the glass"). `rendererGlassEdges.test.ts` holds the last three ("the tabs and MENU on the glass", "the depth ladder's marks", "the Directorate's legend on the water"). Not adopted: an instrument that moves (the fan gauge, the ladder on the right edge) |
| Doctrine marks (§12.5) | Implemented — `FactionInk.consoleAccent` carries each navy's accent in all four palettes, held to the style guide's floors by `palette.test.ts`. The selection and command rules take it. The selection card draws the Consortium's mark beside its SIG cell over 60 and the Directorate's beside its DEPTH cell above 400 m, through the same `damageMultiplierFor` and `inDirectorateShallows` the server reads. DEPTH prints where the hull is and ORDERED where it is going, so the mark stands beside the first, also while the state line says SOUR, and never on that line's `150 m`. The card prints §7's speed penalty in its SPEED cell while a hull runs silent, through the `silentSpeedMultiplierFor` movement reads, and the Commune's `−20%` wears its mark before `silent`. Both legends §12.5 adds are built, the Consortium's in the strip and the Directorate's at the depth ladder and beside its readout (#2182). `ENGAGE` prints the selection's loudest shot through `firingSigFor`, and the Knights' `+10 SIG` wears theirs (`firesEnergy`), except while §7's `silent running` stands in the price's place. `rendererGlassCards.test.ts` ("doctrine marks") holds all four |
| The match clock | Implemented (#208) — the log's T+ axis live in the top strip, from the server tick both share |
| Own-force log rows | Implemented (§10, #206, #209, #623, #2233) — `you were pinged`, `under fire`, #2657's `in your own line`, `idle — mined out`, `went loud`, `lost`, #2234's `over a waking vent` and `caught in an eruption`, #2262's `in a gathering storm` and `caught in a storm`, #2512's `went off`, #2464's `rang`, #2465's `held its tone` and `broke its tone`, and #2231's `something is coming` |
| The passive exposure record (§10) | Implemented (#623) — an edge detector on the server-sent `ExposureReport` writes a row each time the best tier anyone holds on the player settles on a new value, in both directions: `you were heard`, `they have your bearing`, `they have you classified`, `they have you tracked`, `they lost you`. Under the `---` tier and carrying no bearing, range or focus, because the report is a tier and a count and a row that pointed anywhere would be inventing a listener. A tier has to hold for `PERSISTENCE.EXPOSURE_SETTLE_S` before the log claims it — the pass recomputes it at 5 Hz, and a hull parked on a detection threshold would otherwise write ten rows a second saying nothing |
| The log's `MARK` row | Implemented (§10, #214) — residue derived by diffing the mark set by id, once per mark per match |
| The console (§2) | Implemented — the 80 px bar is a 172 px console of five blocks: scope, selection, fleet, a 4 × 3 command card, and production. It was 208 px until the glass (#2182) and 246 with it, until the tabs moved from a row of their own into the command card's head and MENU onto the water, and the rows came down from 44 px to 36 (#2365). Production is no longer behind a tab at all, and what its block says of each yard is the production card's row below. The selection card moved inside its block, which is what ends its collision with the hint line |
| The strip's readouts, explained (§2, §7) | Implemented (#724) — each readout on the permanent strip carries a line in §7's register: the quantity, what it is measured against, and what moves it. DOM rather than Pixi, for §10 and §11's reason — canvas text reaches no screen reader — so the renderer reports where each readout ended up and one transparent control is laid over each, reached by hover, by Tab and by a click. The lines quote no figure of their own: the grants are `BERTHS`, the stops are `SIG_BANDS`, the deficit is the draw report's own satisfaction, and the spoken name is the string the strip drew. Reported only when the strip changes, so the surface costs the frame nothing. A readout in the strip's right half opens its line leftwards, and a line takes half the window at most, so none runs off it. Since the glass gave `TRACKED` a cell after the draw's, its line had been cut in every window up to 1,440 px (#2182). A control took its whole row band rather than the height of its glyphs, since §11's 44 px floor was not reachable inside a 52 px strip holding two rows. Since the glass's cells (§12.5, "What stands on the glass", #2182) a cell's control spans the strip's 66 px, with its word or without it, and the mix's word takes the line it stands on, as the map's name and the clock do while both stand, 32 px at the least. That row is about 250 px wider at 100% than the meter column it replaced, so every scale below comes earlier. The row was taken from frames drawn at 1,920 px, where it fits. A readout the strip has laid out off the canvas, or on top of another, is given no control at all — so the surface is silent about a number rather than wrong about it. Until #743 that happened well inside §11's range for a reason that was not the layout's: the rule dropping the map name and the clock measured the *second* row's right edge while the row that collided was the stockpile row, so the two readouts the strip permits to yield — an order authored in `EchoRenderer.drawHud` rather than here, §2 having a drop order for the console's blocks and none for this strip — were printed over the stockpile row rather than yielding. Since #743 the rule measures the row it governs: the last cell's own right edge, the last draw segment included. Re-swept in a live match on the Ventfront Divide, on the 1,440 px canvas the browser drive opens, where nine readouts are on the strip: all nine are explained from 75% to **135%**, the map name goes at **150%** and the clock goes at **200%**. One residual the refusal could not see, because it was not a readout, is closed since #757: the draw meter's segments are `Graphics` rather than a recorded number, nothing recorded them, and so `acceptStrip` could refuse nothing for them — at 200% they print through the contact count, which kept a control over glyphs reading `███ontacts`, in the committed frame's 200% pair, before and after alike. The bar is part of the `DRAW` readout's own box now, the way §3's meter is part of the SIG readout's and for the same reason — [economy.md](economy.md) §2 makes the draw a rate that is never banked and the bar is how it says so — so the existing comparison sees it. Two consequences, both the rule this surface already had rather than a new one: a hover anywhere on the bar answers for the rate it belongs to, and where the bar and another readout are laid over each other **both** are refused, so the sweep's earlier clause — every readout still on the strip keeping its control at every scale — no longer holds at the scales where the strip overruns itself. On the 1,920 px canned strip of `rendererStrip.test.ts`, where `DRAW 40/34` carries twelve segments, that was 140%. Since 23 December 2026 the strip gives the bar up before it reaches anything, as below. The same sweep before the change kept both readouts to 150% and then lost the explanations instead — six readouts at 175% and four at 200%, the rest drawn on top of one another. Which readouts are present at all is a fact about the fixture rather than about the product — `BIOMASS`, `CRYSTAL` and `TRACKED` each render only conditionally — so a fuller strip is wider than this one: the eleven-readout fixture's row overran a 1,920 px canvas at 200% until the strip had nine things to give up. What a strip that cannot fit its own row should give up was a design call about a permanent instrument, recorded with frames under `docs/screenshots/issue-724/` and `docs/screenshots/issue-743/`. The owner answered it in three calls, on 21 and 23 December 2026 (§12.5, "What stands on the glass", #2182): nine steps, from the room held for the mix's word to the meter's second line. Each is taken where the strip no longer fits without it, so how wide that is follows the cells. In Chromium, late in a match with 22 hulls, twelve of them loud, two stockpiles, the berths, a twelve-segment draw and the alert up (`docs/screenshots/issue-2182/strip.mjs`), the widest of the four navies takes them under 1,936, 1,925, 1,784, 1,697, 1,671, 1,545, 1,495, 1,360 and 1,240 units of HUD width. Under 925 its cells close on the count, and under 885 the alert's well reaches it. So at 100% a 1,440 px window and a 1,366 px one have given up seven things, a 1,280 px one eight and a 1,024 px one all nine, however loud the fleet is; in the middle game, with no alert, a 1,440 px one has given up four or five and keeps its clock. The second and third are the two a short word can delay: a fleet at SIG 40 keeps the name to 1,853 units and the labels to 1,712. On the canned 1,920 px strip of `rendererStrip.test.ts`, with every readout up, the nine go at 103%, 104%, 105%, 111%, 113%, 122%, 126%, 137% and 150% |
| The plate VI card, in match | Superseded by the glass (§12.5, rule 5), and kept by a HUD with no seat, which no screen shows — one `plate()` draws glass, one bevel, one halo, the header rule and corner registration ticks, and the top strip, console, blocks, selection card and ribbon all go through it. Rule 5's diagonal texture is one layer over the strip and the console, off the playfield (#1559), rebuilt only when the viewport or the palette changes |
| The fleet block (§2) | Implemented — the glass frames' fleet card (§12.5, "The fleet card", #2182), 258 units wide: the census in the title row, then two hull chips, the keys of groups 1 to 5 and the idle row, each 36 units tall. Each that acts is a control hit-tested with the command card's, so a press and a hover take one route. Until the card the chips were drawn and a press on them did nothing, since the console takes every press on its glass. The census counts own hulls and structures and nothing else. `rendererGlassCards.test.ts` ("the fleet card on the glass") holds it |
| The command card (§2, §9) | Implemented — the glass frames' command card (§12.5, "The command card", #2182): 484 units wide where every block stands, from a 1,544 px window at 100%, and 380 under it, with its tabs in the title row. A key carries its name, its bound key's cap and one line: why it is greyed, what a press breaks or costs, the state it is in, or what it does. The narrow key has no cap and no line of the last kind, and the hint line says both at either width. The names stood centred in the data face until the card, with a second line only for a price, a reason or a warning, and the deselect was a bare `✕`. `rendererGlassCards.test.ts` ("the command card on the glass") holds it |
| The production card (§2) | Implemented — the glass frames' production card (§12.5, "The production card", #2182): three rows of 36 units, one a yard and each a control that selects it, in codes under 392 units, in words from there, and from 580 with what production runs on in a column beside them. A yard fitting a refit or still under construction says so, and past three yards the last row counts the third and the rest. The block read a yard still under construction as idle, a refit as idle or as the hull waiting behind it, and left every yard past the third out. A line's time is divided by the Thermal Draw's satisfaction, so a starved line's slip is visible rather than silent |
| The acoustic veil | Implemented (§4.5, #472) — a min-audible-SIG field over the player's own hulls and structures, shading the seabed, its props and its embers per vertex or instance on the mesh that was already there, so the effect spends no draw call and no triangle. World view only; the scope keeps §5's promise. A slider in Settings (§14) |
| The scatter envelope on a contact reported from crystal (§4) | Not implemented — the rule it draws shipped server-side with #438 (two ears at 30° tell the truth); the wedge and its collapse are the client's half and are owed |
| Priced buttons, and the reason a greyed one gives | Implemented (#351) — a button carries its whole price from the sum the server charges, under its code (`SUB` over `260+80c`), greys when any account falls short, and a press on it says which — *Abyssal Submersible: 80 crystal short* — on the hint bar, the way a locked key does (§7). A key a mission's rule greys also says `withheld` on its own line, in its label's ink, in place of a price or a charge's depth (#2182). No key greys for silent running: under it the server pings, fires, dives, lays a mine or drops a charge and ends the silence, so `PING`, `ENGAGE`, `DIVE`, `MINE` and `CHARGE` stay live with `silent running` on their line in the asks ink, for the hulls the press sends, and the hint over each says the press breaks the silence (§7, #2182). Biomass is the third column ([economy.md](economy.md) §8), and it is spent like the other two now — seven hulls carry a `biomassCost` and `Match.produce` refuses a hull short in Biomass alone exactly as it refuses one short in Nodules |

---

## 14. The Shell

Everything before a room is joined and after one is left. The in-match interface above ends
at the hull; the shell is the port. Everything on it a player can operate is DOM, for the
same reasons §10 gives for the contact log — focus rings, keyboard traversal, screen
readers — and it draws every colour from the tokens transcribed out of
[style-neon-noir.md](style-neon-noir.md): cyan tells you, magenta asks you, red warns you.
One canvas exists in the shell beside the board's world, the hydrophone's, and nothing on it is
operable or readable by a machine: see "The listening room" below. Every screen is a pane of the
port's glass (§12.5, "The menus' glass"). The reflection glow that document licenses "on
key art and menus only" belongs to the title screen; the in-match HUD still may not use it.

### Screens

```text
title ──▶ setup (solo) ────────────────▶ match (in-room lobby ▶ playing ▶ result)
  │  ▲                                       │
  │  ├── browse ──▶ setup (host) ────────────┤   └── "Return to port" ▶ title
  │  │       └──── join a listing, or a code ┤
  │  ├── settings · credits · controls ── back
  │  ├── campaign ──▶ briefing ─────────▶ mission (playing ▶ result)
  │  │       └─────▶ record ◀───────────────────────────────┘ "The record"
  │  ├── tutorial ──▶ briefing ─────────▶ mission (playing ▶ result)
  └── resume banner ────────────────────▶ match (seat resumed)
```

One more door exists mid-match and is deliberately absent from the chart: the esc menu
(§9.5) opens Settings and Controls over a live match — the same screens, in the seat's
glass rather than the port's, and without leaving the room.

`briefing` sits on two lines for the reason `setup` does: one screen, two doors into it.
Tutorial opens it on the prologue directly, and the campaign board opens it on whichever
slot was activated. On the prologue's own slot those are the same content behind two doors,
because a separate tutorial would be a second first mission ([campaign.md](campaign.md) §3,
§10).

The screen state is a plain discriminated union in `App.tsx` — no router, no history
integration. Browser back mid-match would mean "leave the match" as an accident, and §1.5
forbids exactly that class of accident. Two deep links exist and both are kept: `?map=<id>`
boots straight into a match, and `?mission=<id>` boots straight into a mission the same way,
past the briefing. That is what keeps the headless harness and dev muscle memory working,
and it is a machine's door rather than a player's — a player reaches a mission through the
title screen, and reads the briefing on the way in.

- **Title** — the vertical logo lockup from [naming.md](naming.md) (mark, wordmark, one
  tagline), and the entries:
  Resume (only while a seat is held, see below), Tutorial, Campaign, Solo Game,
  Multiplayer, Settings, Credits. There is no Quit; this is a browser. Its dress is **the
  listening room**, specified below: the port runs a hydrophone, and the screen shows it
  running.
  **Tutorial leads the list**, above Campaign, because the prologue is the authored
  teaching this game opens with, and Solo Game and Multiplayer below it both assume a
  player who has already had it. Its length is
  [mission-sorrowgate.md](mission-sorrowgate.md) §9's and is not repeated here. Resume
  stays above it when a seat is held, for the reason "Resume" below already gives: a held
  seat is a match still in the water, and it is offered first and autofocused. The order
  is the only thing this says — the door is unchanged, and Tutorial still opens the
  briefing on the prologue directly, one mission behind two doors. With no seat held the
  focus starts on Tutorial as well, so a first run's Enter goes where the list points
  ([#1587](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1587)).
- **Campaign** — the board of four campaigns and their slots. A board rather than a list
  because the order is free after the prologue ([campaign.md](campaign.md) §1): a list
  would assert a sequence the campaign refuses to have, and mission ids are namespaced by
  campaign precisely so that nothing implies a mission 2. It is the one screen in the port
  that renders progression, and both halves of that now exist: the record
  ([campaign.md](campaign.md) §11) and the screen that reads it (#374). Specified in full
  there. Beside the board is **the chart** — Plate VII, with every slot drawn on the ground
  its mission is played on — and under the board is the door to **the record**, the setting
  read between missions; both are specified below.
- **Setup** — shared by Solo and hosting: a commander-name field and one card per map
  archetype (name, seats and size, and the plain line [maps.md](maps.md) writes for its
  setup card), from the shared catalogue. The card does not print the archetype's *Ideal
  Use*: that line is a designer's shorthand, and a newcomer read "high-skill micro +
  positioning" as a warning rather than a description. Faction choice and AI
  opponents stay in the in-room ready room, because faction uniqueness is enforced by the
  room and a pick is a request the room may refuse ([tech-stack.md](tech-stack.md)) — the
  shell does not promise what the server may deny. Hosting adds one control the solo path
  does not have: whether the room is **listed or private**. Solo has no such choice, because
  a solo game is always private (see below).
- **Browse** — the multiplayer door. Open rooms, a field for a room code, and a button to
  host one. A row says **the water and the seat count, and nothing else**: not who is in
  there, not which navies they hold, not their names
  ([tech-stack.md](tech-stack.md), "Finding a match"). Quick match is still there and still
  the fastest way in — picking a map is picking a queue — but it is now one of three doors
  rather than the only one. Rooms that have started are absent rather than greyed out,
  because a started room is not a thing you can ask to join.
- **Briefing** — a mission's own setup: its name, its premise, its opening orders in plain
  words (see "The orders" below), and the briefing text read verbatim in the register of
  whoever is speaking it
  ([mission-sorrowgate.md](mission-sorrowgate.md) §12). It is a screen and not an overlay on
  the match, because the match opens a socket and a simulation and a briefing has no
  business holding either. The shell does hold an audio context of its own now (#194), but
  it is the shell's and it is released on the way in — the briefing is still in the port,
  and it still sounds like it. It commits with the same "Descend" the setup screen uses. The
  screen names **who is reading it, and in which register** — the court for the prologue,
  the faction's own word for itself everywhere else — see "Who is speaking" below.
- **Settings** — see below.
- **Credits** — static, and honest: the technology roll from
  [tech-stack.md](tech-stack.md) and a note that every sound is synthesised. No invented
  names.

**Disabled entries are visible, with the reason attached.** Tutorial is no longer one of
them: it launches the prologue, *Sorrowgate*
([mission-sorrowgate.md](mission-sorrowgate.md)), which is the same content the campaign's
first slot will launch — one mission behind two doors, because a separate tutorial would be
a second first mission teaching the same four systems ([campaign.md](campaign.md) §10).
Campaign is no longer one of them either, and this screen now has none. Dimming it was
always a statement about the build rather than about the game — it waited first on a
mission runtime and then on the missions themselves — and neither is what a *board* waits
on. The board exists, so Campaign is a live entry onto it, and a door there that does not
open yet is greyed and says why ("The four states a slot can be in", below). That is the same
rule doing the same work one screen further in. Its note line is [campaign.md](campaign.md)'s own subtitle, `Four wars, one
question`, because a note that counted what was finished would be a number to maintain in
two places. The shape of the finished game is still on screen; a menu that hid its missing
rooms would still misrepresent the build.

### When something fails

**A failure is said to the player, not to whoever runs the server**
([#1613](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1613)). It says what
happened, whether it is on the player's side, and what to try, and the try is a button. It
never names a command, a file or a port: a stranger cannot start the game server, and a line
telling them how reads as the game blaming them for its own outage. The heading keeps the
port's register; the sentence under it is plain.

A raw error is not a sentence. Where the client can tell what failed, it says so in its own
words and shows nothing else. Only a failure it cannot explain — a match screen that crashed,
an error the room raised mid-match — keeps the error's own text, small, under the sentence,
as something the player can quote in a report.

**Whether the server answered decides the sentence.** A join that got an answer and was
turned down was refused. The room's reason is shown only for a refusal from the room's own
join check, whose reasons are written for the player (*This match is full.*). A room code
that names no open room, the refusal a player meets most, is said in the client's words: the
room is not open, and its match may have started, filled or closed. Any other refusal gets a
plain sentence and none of the matchmaker's text, which is written for whoever runs the
server. A join that got no answer — no connection, the socket closed before the room spoke,
or a gateway saying the server behind it is down (502, 503, 504) — was not answered, and the
player is told the server is not answering and that nothing they did caused it.

| What failed | Heading | What it says, and offers |
| --- | --- | --- |
| A join the server did not answer | No signal | The game server is not answering, it may be down or restarting, and to try again. It names no time to wait, because the seat a reload asks for is held for 90 s at most. Retry and Back (§7.6 of [world-map.md](world-map.md)) |
| A join the room refused | Turned away | The room would not take the seat, and its reason; or the room is not open; or the server would not seat the player. Retry and Back |
| An error the room raised once joined | No signal | The connection to the match failed, and the error's text. Return to port |
| The room closed on the player | Connection closed | The room has closed, or the signal was gone too long to hold the seat. Return to port |
| No WebGL, or a display that cannot draw the lit world ([graphics-standards.md](graphics-standards.md) gate 6) | No light in the water | The browser could not start the 3D view the game draws the water with, and the two usual fixes. Return to port |
| A display that loses the lit world in a match | No light in the water | The browser lost that 3D view and could not start it again, the match goes on, and a reload may bring it back with the seat held for 90 s. Reload and Return to port |
| The match screen crashed, or did not load outside a board launch | The match stopped | Something went wrong with the match screen, Retry reloads the game and usually clears it, and the error's text. Retry and Back |
| The match browser got no answer | (in the list) | The server is not answering, so no rooms can be listed. The code field and both doors stay |

**A display that fails in a match costs a seat only if the player gives it up.** It loses its
graphics there and gets them back without what the lit world needs. A fresh page may have them, so
**Reload** comes first and has the focus, and the room holds the seat meanwhile ("Resume", below).
Return to port is armed (§9.5). The HUD stays under the notice and hears no key and no click, as
under the esc menu. The notice stands aside for a result, which needs no water behind it, and for a
lost signal and a closed room, whose own notices say what is left of the seat. It goes by itself if
the display loses its graphics once more and gets them back whole. Before the match
begins a reload keeps no seat ([tech-stack.md](tech-stack.md), "Reconnection"), so a display that
fails in the ready room gets the first of the two notices.

### The listening room

**The port has a sound, and now it has a picture of one.** A hydrophone display runs the whole
window behind the port's screens, and the glass of every menu bends it (§12.5, "The menus'
glass"). It is the only moving thing in the shell and, the board's world aside, the only canvas.
One stays up from screen to screen, so a door opens onto the same room. It was adopted 2026-09
out of five concepts, as a column down the title's left, and took the window in December 2026
with the glass, which needs something behind it to bend. The four concepts set aside are named
at the end of this section, because a rejected direction is worth recording once and never again.

**On the title it is dressed as the instrument it is.** A strip of the match's own size and place
names it, with its gain and its band, and the fall comes out from under that strip, a bearing
axis along its head and elapsed time down its right-hand edge. Three standing ridges drift in
the noise floor and they are the port's own machinery: a real hydrophone floor carries
stationary lines, and an even field of hiss reads as television snow rather than as water.

**The noise falls silent round the logo.** The mark stands on the blacks and on nothing else
([naming.md](naming.md), "Rules"), so the lockup has a void of its own in the middle of the
fall, with the faint violet rise at the void's foot. The lockup keeps the reflection glow this
section licenses it.

**What it shows is an empty channel, and it says so.** This is the browse listing's anti-reveal
rule doing the same work one screen out. **The port
has no water in it**, so its instrument may not imply one. Cyan is the ink that tells and it
tells you nothing here. The one mark that is not noise is magenta, the ink that asks, and it
falls only under the entry your pointer or your focus is on — that mark is your hand on the
console. Nothing on this screen is a contact, and nothing on it can become one.

**One row every 200 ms**, which is `SIM.ECHO_HZ`: the port ticks at the rate the water will.
A row is 2.4 px of ink over a 1 px gap, so how much history is on screen is a function of
the panel's height, and the gutter is labelled from what the canvas is actually holding
rather than from a number maintained in two places.

**It is decoration and it is marked as such.** The whole display is `aria-hidden`, holds
no focusable element, and carries nothing the title's strip does not. §11 makes
accessibility a correctness requirement, and an instrument that read "000 090 180 270 359"
aloud would be spending a player's attention on nothing. What the port's state actually is —
channel, contacts, room — is a readable list in that strip, where assistive technology can
reach it, and `CONTACTS` ends it as it ends the match's.

**Reduced motion stops the fall and keeps it.** §11 asks for information parity, and a
display carrying no information has none to preserve, so the honest reduction is to stop the
motion rather than to replace it: the fall holds one primed frame of history and stops
advancing. A still spectrogram is still a reading, and removing it outright would change
what the screen *is* for one player and not another.

**A narrow window keeps the menu.** Under 760 px the strip gives up the gain and the band, which
say nothing, and keeps the port's state. A short window sets the lockup smaller before it
touches a door: the instrument and the brand are dress, and dress yields first.

**The entries are keys in one pane**, each with its name and its note on a line. They were rules
on the void while a card was the in-match voice and this screen was not the instrument it
belonged to. The glass is both screens' voice now, so the port's doors are pressed as the
match's keys are.

#### Considered and set aside

Four concepts were built against this screen and rejected, 2026-09. Each was a real
argument; none of them is a direction to revisit without a reason this list does not already
answer.

- **Sounding** — the mark as an emitter, a front leaving the throat every four seconds and
  lighting each entry as it passed. The smallest change of the five, and the only one that
  fixed nothing about the frame it left empty.
- **Thermocline** — depth as layout, entries descending through drifting strata beside a
  ribbon of the §1 bands. The most build for the least identity, and the first thing to
  break in portrait.
- **Silent running** — the menu at the noise floor, each row brightening with how near the
  pointer was to it. The strongest statement of what this game is about and the worst menu
  in the set: a screen that dims when you stop touching it is a bet on a player who has not
  learned the game yet.
- **The Mouth** — the mark at frame scale, one door per band, labels cut into the arcs. The
  best key art and a reading order that ran backwards, because the bands brighten downward
  ([naming.md](naming.md)) and the list had to descend into the light to obey it.

### The campaign board

**The shape is [campaign.md](campaign.md) §1's table, rendered rather than restated.** One
prologue lane across the top, and four columns of seven beneath it — *The Ledger*, *The
Second Seeding*, *The Attending*, *The Second Chord*. Twenty-nine slots, which is the count
that document gives. Slots inside a column carry the numbers §4–§7 give them, 1 to 7; the
columns carry no number against each other, because nothing orders them.

The prologue is one slot spanning the four rather than a first slot repeated in each,
because that is what it is: §1 lists it as a part of the campaign in its own right, and §3
has the title screen's Tutorial entry and the campaign's first slot launching the same
content. Drawing it four times would draw a mission that does not exist three times.

A column head names its campaign, carries its commander line from §4–§7, and takes its
navy's glyph and ink (§12.5, "The menus' glass"). That is §12.5's licensed dress — ink on
chrome, on a screen that is not the instrument — and it is the only place a faction colour
appears here. The slots themselves stay the port's keys, or the board becomes four boards.

**What a slot shows** is its number and its mission title. Each slot also *carries* one
line, quoted from material that already exists — the teaching target from §4–§7 for a slot
with no mission behind it, the mission's own premise for one that has — and never written for
the board. Missions introduce themselves in the voice of whoever is speaking
([campaign.md](campaign.md) §10, "Briefings are in-register"), so a board that summarised
twenty-nine of them in one template voice would flatten the thing the briefing exists to
protect.

**The board does not draw that line; the chart's caption draws it, for the one slot the
board is lighting.** Twenty-nine lines drawn at once is 1,117 px of board against an 852 px
screen, and §2 does not let a board scroll. Nothing is cut. The line stays inside the slot's
button, so the accessible name is exactly what it was and §11's reader loses nothing; it is
simply taken off screen, the same way the state word already is. The caption beside the
chart already follows hover and focus and already reads the lit slot's ground, so the line
joins it there — at a reading size, one at a time, beside the water it is on. What the board
gives up is being readable as twenty-nine paragraphs at once, which is not something anybody
does with a picker; what it gains is fitting on the screen it is picked from.

**The caption keeps room for the longest line, so lighting a slot moves nothing.** Every slot's
reading stands in the caption's one cell and only the lit one is drawn, which makes the caption
as tall as the tallest of them whichever slot is lit, at every width a window gives it. The board
stands in the middle of its window, so a caption that grew with a long line moved every key on
it: under a pointer that was still, the key moved off, the next one lit and the board came back
([#2529](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2529)). What the room costs
is an empty band: at 1,440 × 900 the caption stands 238 px for *Radicals*, the tallest, and ends
41 px below the last row of slots. Before the prologue each locked reading also says what
opens it, and there the same caption stands 256 px and ends 59 px below.

#### The four states a slot can be in

| State | When a slot is in it | Treatment |
| --- | --- | --- |
| **Available** | the mission exists and the runtime can launch it | A live key (§12.5, "The menus' glass"), lifted under the pointer and the focus |
| **Played** | available, and the record says this mission has been finished | Available's treatment, plus one registration tick in the tells ink. Cyan tells you; a played mission stays playable, so its key stays live |
| **Locked** | the mission exists, and the prologue has not been finished ([campaign.md](campaign.md) §1) | Unbuilt's greyed key, with what opens it said in the caption and in the slot's name |
| **Unbuilt** | there is no mission behind the door | A greyed key, its words in the `off` ink, which holds 4.5:1 — a dead console still has phosphor in it — with the reason attached |

**Locked is the player's to undo, so it says how.** *Locked. Finish the prologue first. Any
result counts.* The caption draws it for the lit slot, run in ahead of the premise so that it
costs one line of height at most, and the board still fits its window (§12.5), and
every locked slot's accessible name carries it in the state's place, so hover, focus and a
reader each explain the door without a press. It is one sentence for all twenty-eight because
one thing opens them all. The rest of the slot is unchanged: its title, its premise and its
ground stay on the board from the first visit. A mission finished before the prologue was, which
a build that did not ask could leave in a history, is locked like the others, and its tick
returns with its door.

**Unbuilt is one state, not two.** A slot with a document of record and no mission
definition, and a slot that is still a title, a teaching target and a beat, are the same
object to a player: a door with nothing behind it. (Which of the twenty-eight are which is
[campaign.md](campaign.md) §11's count to keep, not this section's to copy.) The difference
between them is a fact about this repository, and §13 is where facts about this repository
go. Putting
the build's filing system on a player's screen would be the confusion this game's
[CLAUDE.md](../CLAUDE.md) target emotion rules out — dread is partial information you can
reason about, and *specified but unbuilt* is not something a player can do anything with.

**An unbuilt slot's reason line has to be true**, which is the same rule the title screen's Campaign entry
already obeys with `Awaits the faction campaigns`. Each is the mission's own teaching target
rather than one sentence repeated twenty-eight times: a board that said `Not yet built`
twenty-eight times would read as a loading screen for a game that is not loading. That rule
is about what the line *says*, and it survives the line not being drawn — a reader and the
caption both get the teaching target, and neither gets a stock sentence.

**Dimmed is not unreachable, and this is where the board differs from the title screen.**
The title screen carries its one disabled entry on a DOM `disabled` button, which is
survivable there because five live entries surround it. A board cannot: `disabled` takes an
element out of the tab order and out of most of what a screen reader will let a user do with
it, so twenty-eight of twenty-nine slots would vanish for exactly the players §10 and §11
put this whole shell in the DOM for. **On the board a slot is `aria-disabled="true"` and
never `disabled`** — focusable, announced with its reason, inert on activation. "Visible with
the reason attached" has to mean audible too, or the rule only serves the people who can see
the phosphor.

**No new motion.** The board inherits the port's chrome and adds nothing to it. Twenty-nine
keys each carrying a light is precisely the bloom-everything failure mode
[style-neon-noir.md](style-neon-noir.md) names, so none is lit, and the lift belongs to hover
and focus, one slot at a time. Nothing on this screen needs a reduced-motion equivalent, because nothing on
it moves.

#### What commits, and what comes back

Activating an available slot commits to the **briefing**, never to a match. §14 above is
explicit that a player reaches a mission through the briefing and that `?mission=` skipping
it is a machine's door; the board is one more door of the player's kind, so it opens onto the
same screen. *Descend* is the briefing's word and stays there.

The briefing returns to whatever opened it — the title screen when Tutorial did, the board
when the board did. That is one field on the `briefing` arm of the union in `App.tsx`, not
history: the no-router rule holds, and browser back is still not a door.

#### What the board reads, and what it must not decide

Whether a slot is `unbuilt` is a property of what has shipped, and the board settles it from the
mission catalogue the shell already holds. `played` and `locked` are not: they are the two
things on this screen that are facts about the player, and **the record they are read from now
exists** ([campaign.md](campaign.md) §11).

So the board **consumes** a progression record it does not define, and that record was
designed to the shape specified here rather than the other way round. Where it lives was not
this screen's ruling and was settled by the progression work: a third `localStorage` key,
`echoes.progression`, beside the settings the commander name persists in and apart from the
reconnection token, which stays per-tab because a seat is neither a preference nor a memory.
The board asks it two questions. The first is whether this mission has ever been finished, and
any of the three readings answers yes, because all three of them happened.

The second is whether a slot may be opened yet: §1's unlock rule is one rung, the prologue, and
after it nothing is locked. A slot that is `unbuilt` is refused by not having a mission behind
it, never by being locked. This section once concluded from that that the board had no fourth
state to render, so it never asked the second question, and a new profile could open every
finale first ([#2473](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2473)).

The board now renders all twenty-nine slots against a mission that exists. For a while it
rendered twenty-eight, with the twenty-ninth — *Standing Wave*, the Order's second — against
nothing, which was the state the `unbuilt` rendering was written for and had never actually
been asked to show mixed in among live ones. What that proved is the thing worth having: the
dimming is a property of the slot rather than of the board's emptiness, so a campaign column
with one hole in the middle of it reads correctly — and when the hole
closed (#382) the slot lit itself off the catalogue, with nothing on this screen touched.

#### Keyboard

The board is two-dimensional, so its traversal is: **one tab stop for the whole board**, with
a roving `tabindex` inside it. Left and Right move between columns, Up and Down between slots
in a column, Home and End to the ends of one. A column head is not a stop — it names a
campaign, it does not open one. Tab leaves the board for the back control rather than walking
twenty-nine slots to reach it, which is the reason the board is one stop and not twenty-nine.

Entering the board lands on the first available slot — the prologue, today — because the
first thing a keyboard reaches should be a door that opens. Every other slot is still
reachable with an arrow key and still announces why it will not.

Coming back to the board lands on the slot the player left from instead, and takes focus
there. A briefing's Back, a travel's Cancel, a failure's Back and every Return to port from a
board launch are each a return from one slot, so the board reopens on it, lit, with its
caption reading its ground. The screen the player came back from is gone, so focus would
otherwise fall to the page, and a reader would hear nothing until a Tab found the board. An
entry from the title keeps the board's rule of never pulling focus as it mounts. A board
reopened by a load failure's Retry is a return from that slot too. The record is not a slot,
so its Back lands as an entry does, on the first slot that opens, and gives focus back to
the board's own record door, the control that opened it.

#### The chart

**The board sits beside Plate VII** ([world-map.md](world-map.md), the chart that document
calls the canonical map of the setting), and every one of the twenty-nine slots is drawn on
it as a mark, on the ground its mission is played on. The table says which mission; the chart
says **where in the Rift, how deep, and in whose water**, which is what a player choosing a
mission had no way to know — the board was built from campaign and ordinal alone, and none of
the bible's geography reached it.

What is drawn is the plate's anatomy, transcribed from its own paths rather than redrawn to
resemble it: the Lid hatched across the top, the valley's five contours narrowing from the
shallow north to the Mouth, the thermocline at 1,200 m as a dashed contour, the old transit
line through the drowned city, the Mouth's rings, and the plate's depth rail down the right
margin with its own ticks. The plate's survey text is *not* transcribed — at a board's scale
it would be noise — so the chart carries the six region names and nothing else, and reads the
ground of the lit slot in DOM text under it at a reading size: the place, the depth, and whose
water, as *Sorrowgate, the drowned city · 1,500 m · nobody's water — all four deny using it*.
The place, its depth and its water are all [world-map.md](world-map.md) §3's — the depth is
the *place's*, the reading a player would give the ground, and not the map's base floor from
the mission document's §11, which differs on eight grounds and is what the mission is played
over rather than what the chart names (#422; `riftChart.test.ts` holds every row to §3). A mission on a ground the chart does not know fails a
test rather than drawing nowhere.

**Whose water and whose mission are two facts, and the chart keeps them apart.** A region is
labelled in the ink of the navy whose water it is, as the plate does — faction accents only
where the world itself is that faction's — and a mark is inked in its **campaign's** navy,
the same ink as its column head. A Directorate slot on the Kell Shoulder is a red mark on the
plateaus' country, which is that mission in one glance; the prologue's mark is chrome, because
the court is nobody's. Five missions share the Rim and two share Marr Plateau, so marks on one
ground are fanned in a small ring around it rather than drawn on top of one another. Inks are
`FACTION_PALETTE`'s glow, read at render so the colour-vision palettes apply; every other
stroke is chrome from the tokens. No new hexes. The chart's language is
[art-direction.md](art-direction.md)'s Pressure Cartography, because it *is* the plate.

**One mark is lit at a time** — the hovered slot, else the focused one — with a halo in its
ink and a tick on the depth rail at its depth, so the keyboard and the mouse read the same
chart and the pointer's last position never pins it. Pressing a mark moves the board's focus
to its slot; it does not open anything, because the chart is a reading of the board and not a
second board. The halo belongs to the one lit mark for the reason the lift belongs to one
slot, and nothing else on the chart moves.

**The chart is decorative to a screen reader, and loses nothing by it.** Every fact on it is
also in the slot's accessible name, after the state: *Available · The Kell Shoulder · 340 m ·
the plateaus' water*. Hiding two hundred SVG paths costs nobody a fact; announcing them would
gain nobody one. Below the width the chart and four readable columns need, the chart goes
above the board rather than beside it and stops holding its place, so it never covers the
slots it is meant to sit beside.

Review screenshots live in `docs/screenshots/issue-410/`: the board with the chart beside it,
and the chart lit on the Kell Shoulder and on the Rim.

**The continuous world puts the atlas behind the board, not in place of it.** In the Sorrowgate
pilot ([world-map.md](world-map.md) §7) the board stays the control and the accessible reading,
and every fact above stays in DOM text; the 3D atlas is drawn behind it, and the board's pane
bends it. Launching the prologue
from the board travels the camera to the mission and joins its room only after travel and
loading finish, with cancel, retry, reconnection, resume, return and reduced motion as §7.6
of that document gives them. The Tutorial door, a `?mission=` link and Resume run the same mission
in the same world, entered at the home frame with no travel. Every other slot launches as it does
today.

### Who is speaking

The briefing names its reader. About 28,000 words of authored prose ship across the campaign's
briefings, readings and lines, every one in-register ([campaign.md](campaign.md) §10), and
until #410 the briefing screen rendered the text under a fixed heading with no attribution at
all — so a player never learned whose voice the prologue is in, though
[characters.md](characters.md) says Halloran is heard at length exactly once, there.

**The header of the briefing carries two things**: the register, in the faction's own word for
itself — *the concern*, *the plateaus*, *the cohorts*, *the Order*, *the court*
([culture.md](culture.md) §3) — and the reading's attribution, quoted from the mission
document's §12: *Read into the record by Arbiter Mosk Halloran, 214 PC*; *Tidespeaker Ysolde
Marr, at dawn tide*; *The recovery writ, read to the column. Signed for the Ninth Board*. It is
the same hail [audio-direction.md](audio-direction.md) §13 gives the `say` channel, on the
screen instead of the bus: the register first, then whose. A writ signed for the Board has no
single reader and is attributed to the concern, exactly as an unnamed `say` line is the
register's chorus.

The register takes its navy's glyph and ink (§12.5, "The menus' glass"), a dress licensed on a
screen that is not the instrument; the court has no navy and takes chrome, because it is the one voice in
the Rift that is not heard through water. The "already seen" variant is attributed identically
and stays unmarked, as [campaign.md](campaign.md) §1 requires: the reader does not change with
what the player has already witnessed, only the reading.

**Both facts are on the public header, never on the room.** `MissionHeader.speaker` is a
`MissionSpeaker` and `spokenBy` the quoted line; the register is derived, and the shared test
holds every briefing's speaker to its campaign's register — the court for the prologue, and
Halloran nowhere else. A fact about authored text the player is about to read discloses
nothing about the water.

Review screenshots: `docs/screenshots/issue-410/` has the prologue's briefing in the court's
register and *Tend*'s in the plateaus'.

### The orders

The briefing says what the mission asks, in plain words, before the player commits to it.
Until #1886 it showed only prose, so a stranger could read a whole briefing and descend
without being told one thing to do.

**At the top of the briefing, under the heading *Orders*, sits the gloss of every objective row
the mission opens with**: the rows the orders panel (§10.5) shows at T+00:00, in the same
order, each in the row's own sentence. A row that reads by the hour or by the place says its
next step in the panel instead, from the first second of some missions (#2627). Beside each gloss stand the panel's
own words for whether the row decides the result, *critical* or *optional*, and, for a row that
is no order at all, *budget* or *record*; a gloss alone cannot tell a must-not-fail row from
flavour, which is §10.5's finding. The reader's name and the prose follow, unchanged. The list
scrolls with the reading inside the briefing's text box, and the orders panel restates every
row at T+00:00, so a list longer than the box loses nothing a player needs. A row revealed
later in the mission is absent, as it is from the panel until its time: listing it would put
the mission's later beats on a screen read before the drop, which is the leak a revealed row
exists to prevent. A withheld briefing withholds its orders too, because a mission's asks can
leak what its prose would. A gloss listed here is read off its row, so it may not lean on the
panel around it: it names the orders panel by name rather than as *this panel*, says what meets
it rather than *this row*, and a budget states its limit, since no counter stands beside it
here.

The orders are a copy on the public header, `MissionHeader.orders`, because the briefing is
read before a room exists and the mission's literal is never sent. A copy drifts, so the
backend's mission suite holds every header's list to its literal's opening rows: each gloss and
its two codes. A briefing variant changes the prose and never the orders
([campaign.md](campaign.md) §1). The campaign's lost hulls do the reverse: they
change the glosses and never the prose. The briefing reads the same record the join presents
to the room, so a loss that changes one of these orders is on the screen before *Descend*, in
the sentence the panel then opens with (§10.5, `spentGlosses`). *Descend* is never withheld for
it.

### The record

**A surface in the fifth register, between missions.** The bible answers every question the
world asks — why humanity is underwater, why nobody goes back, where the Rift is and who holds
it — and none of it reached the player: the campaign's text, by design, uses only the
registers' self-descriptions, so a campaign player is never told there are four powers or what
they are called, and *the Sounding*, *Halvard*, *Sector Kell*, *the Salinity Collapse* and *the
Lid* had zero occurrences in player-facing text. The record is where those words are said.

It is read in the court's voice ([culture.md](culture.md) §3), the one register built to
describe a room without joining it: third person, perfect tense, named parties at stated times,
the count read aloud and left to sit. That register is what makes the surface possible without
breaking [campaign.md](campaign.md) §2 rule 3. **This is not a codex.** The Mouth is on the
record as it is in [timeline.md](timeline.md)'s anomaly log — a cycle measured at forty-three
hours and then thirty-nine, a reply that came forty-one seconds early, thirty-six years of text
nobody can read — and no line on it says what the Mouth is. The court enters what was filed
and does not say what it means; it does not say who was right, because the court never does.
Every line was held to §6's register test, and the test is also the constraint list: the
surface is *before*, not *above* (nothing on any page wants the water to clear); every fact
is public canon from [world.md](world.md) and [timeline.md](timeline.md), never match state.

**One page per era of [timeline.md](timeline.md)** — the Surface Age, Year 0, the Descent, the
Settlement, the Long Arrangement, the Present Crisis — **entered as the campaign is played.**
The record derives what it reads from the progression record and stores nothing of its own:

| Page | Entered when |
| --- | --- |
| The Surface Age · Year 0 · The Descent | the prologue has been finished — the drowned city is the Surface Age's, and the player has stood in it |
| The Settlement | one mission of any faction campaign has been finished — the player has been one of the four powers |
| The Long Arrangement | missions in two campaigns have been finished — parity was four powers each able to hear the other, and the player has stood on two sides |
| The Present Crisis | any mission on the Rim has been finished — 214 PC is the rim week |

The pages need not be entered in order. A Ledger player who reaches the rim has the Present
Crisis and not the Long Arrangement, and the gap is shown rather than closed: a page not yet
entered is greyed as the board's unbuilt slots are — never removed, its condition
attached in the register (*Not yet entered. Entered when a second party has appeared — missions
finished in two campaigns.*). The count is read at the top: *Six pages. Three entered.*

**Two doors in, one door out.** The record is reached from the board's footer and from a
mission's result screen, beside *Return to port*; Back returns to the board either way,
because the board is where the next mission is chosen and the record is what sits between two
of them. The result screen it may have come from is gone with the room by then, and the title
is not where a player between missions is. No new storage key, no new state on the union
beyond the screen itself.

Review screenshots: `docs/screenshots/issue-410/` has the record read to a history of three
missions, with the Long Arrangement withheld and its reason attached.

#### Witnessed conclusions

Above the era pages, **Witnessed conclusions** keeps the readings this player has actually
received at a mission's close. This is a personal collection, separate from the court's
historical pages: **Readings kept as received. Different tellings stand beside one another.**
Every mission may contribute, including partial and lost conclusions. A mission appears only
after a reading has been kept; there are no slots for unseen alternatives, grades, completion
percentages, or claims that one telling is the true history.

The existing progression record stores the complete server-delivered epilogue, including its
appended objective readings and transcript, verbatim. Distinct text within one mission is a
distinct reading; an identical replay or reconnect adds nothing. Contradictory readings remain
side by side in first-received order, independent of the best completion outcome the board
already remembers. Nothing is inferred from that outcome, from a mission catalogue, or from
hidden world state. Old records start with no collected readings; the client cannot reconstruct
a conclusion it did not keep. The collection is local to this browser, like the rest of
progression, and clearing browser storage removes it.

Each witnessed mission has a native disclosure headed by its mission title, operable by
keyboard, with selectable plain text inside. Line breaks survive; markup in a reading is text,
not executable HTML. Opening a disclosure never joins a room or replays a mission. The empty
collection says **No conclusions have been kept yet. Finish a mission to keep its reading.**
The six historical pages and their admission rules remain unchanged.

### Rooms, and who may see them

A room is listed unless it says otherwise, and two kinds always say otherwise. **A solo game
is private** — until this shipped it used the same matchmaking multiplayer did, so choosing
Solo could drop you into a stranger's lobby and a stranger into yours. **A mission is
private** for the same structural reason: it seats one commander and writes its own
opposition. Neither offers a toggle, because neither has a question to ask.

The host's room code is shown in the ready room, and only there: it is the one piece of a
private room worth handing to somebody, and the ready room is where the host is standing
when they want to.

### The ready room

A room's lobby, where navies are picked and AI commanders seated. Two of its defaults are
written for the player who has not played yet
([#1587](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1587)).

- **An added opponent starts at Recruit.** It plays slower and plainer and knows exactly
  what a Veteran knows ([tech-stack.md](tech-stack.md), "Difficulty is decision quality"),
  so it is the one a first match should meet. Its difficulty is shown as both choices side
  by side, the current one pressed, so it reads as the control it is, and its name is in the
  tells ink (§12.5), which a person's never is.
- **Alone, the room says so and offers an opponent first.** While no other seat is filled,
  Add opponent is the emphasised button and takes the focus, and the line beside it says
  that readying now goes into the water alone. Neither button moves: Ready keeps its place
  beside it, so a second click meant for another opponent never lands on Ready. Readying alone is still allowed —
  `LIFECYCLE.MIN_PLAYERS` is 1, and a host may want to try the water before anyone joins
  — so an empty match is said rather than refused.

The room stands over the water it opens on. The HUD is put away until the match begins (§2), so
the room has a `MENU` key of its own (§9.5). A navy's card is a key rimmed in its ink, its glyph
in the same.

### Resume

A held seat survives a reload (the reconnection token in `sessionStorage`, inside the
server's grace window), so the title screen surfaces it as its first entry, autofocused —
one keypress back into the match. Resuming is offered, never automatic: the player may be
reloading precisely because they are done. Leaving on purpose — "Return to port" — clears
the token, so a stale banner never offers a seat that is gone. A resume the server does not
answer keeps it: Retry asks for the same seat again, and Back leaves Resume on the title (#2538).

### The port has a sound

The shell holds an audio context while it is on screen and fades it out on the way into a
match, so the two hold the device together for under half a second. What plays on it is the menu bed of
[audio-direction.md](audio-direction.md) §10 — a different piece from the in-game score,
because the score is a function of a match and a menu has none. Nothing sounds before the
first click or keypress, which is autoplay policy rather than a choice.

One consequence is worth naming: the Master and Music sliders below are now audible *while
you move them*, on the screen you move them on, and so are Mono and the speaker profile. Every other
control in the table changes something you can only hear in the water.

### Settings, v1

Only what wires to behaviour that exists. Each control names its effect in the mix or on
the screen, not a technology.

| Control | Range | Wires to |
| --- | --- | --- |
| Master volume | 0–100% | Master gain, composed under the −18 LUFS / −1 dBTP targets in [audio-direction.md](audio-direction.md) §12 |
| Music · World · Self · Speech · UI | 0 dB max | Per-bus trims ([audio-direction.md](audio-direction.md) §11 — independent buses; Speech is the voice in the water, §13) |
| Contacts | up to **+12 dB** | The one boostable bus, per the same section; the boost trades headroom for audibility and is capped so the true-peak target survives |
| Mono audio | toggle | The mix's existing mono spatialisation — a rendering choice, never a loss (§11) |
| Speaker profile | toggle | [audio-direction.md](audio-direction.md) §11's small-speaker mix: the low band carried on its harmonics, for a phone's or a laptop's own speaker. **On by default** where the device implies one, and until the player touches it |
| Visual-first | toggle | Removes the §1.3 fade-in delay so marks arrive at ≤ 30 ms (§11) |
| Colour vision | standard · deuteranopia · protanopia · tritanopia | The four palettes in [style-neon-noir.md](style-neon-noir.md); tier *shape* never moves, only its ink (§11) |
| UI scale | 75–200% | One factor on the HUD layer and the DOM panels, never on the world, held where the window is too short for it (§11) |
| Reduced motion | toggle | Static equivalents for the scope sweep, the exposure flash and the crush badge — same information, no movement (§11). The camera stops when it is let go and cuts where it would glide ([free-camera.md](free-camera.md) §4), and the row says so |
| Acoustic veil | 0–100% | How cold the ground goes where nothing of yours is listening (§4.5). Reaches off, because the veil dims no mark and withholds nothing — a player who cannot read a drained chart gives up no information by turning it down |
| Water density | 0–100% | How much the water hides with distance, and how much marine snow drifts through it (art-direction.md, "Reading the Water"). Reaches off, because distance hides only your own force and the ground it stands on — turning it down reveals, never withholds. The depth ramp does not move |
| Edge scrolling | toggle | The camera pans while the pointer rests on an edge of the water (§9). On by default; off for the trackpad player whose pointer lands there by accident. The arrows and the middle button pan either way |
| Contact timbre | toggle | Whether a classified contact is heard as *what it is* — [audio-direction.md](audio-direction.md) §8's families ([#731](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/731)). **Off by default** while those families are redesigned; the control exists so the redesign can be auditioned on a real speaker without a rebuild, which is the one way §8 can be judged. Off, a contact still sounds and still reports bearing, range and freshness — it stops carrying identity, which the mark and the log carry anyway |
| Interface cues | toggle | A soft tap on the UI bus when an order paints its marker (§12), a structure is placed, or a press is refused with its reason on the hint bar (§7) — [audio-direction.md](audio-direction.md) §12 ([#1600](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1600)). **Off by default**, because in this game a sound means something is in the water. On, the cue says the interface took the click, never that the room accepted it, and each thing it says is already drawn |
| Lamp halos | toggle | The soft light a loud own lamp spreads into the water, a second reading of loudness ([art-direction.md](art-direction.md) "Lamp halo — SPEC"). **On by default** since its reading on the named GPU met gate 6 and the owner approved its frames ([#1001](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1001)). Off withholds nothing: the lamp core and the collar carry every loudness fact. A display that fails the halo's capability check keeps the choice, and the row says "Not available on this display" |

User volume lives on trim nodes *beside* the ducking chain, never on the ducked gains —
the Precedence Law's ducking writes those every tick, and a user slider fighting it would
turn the mix's grammar into noise. The commander name and every setting persist in
`localStorage` as a device preference; the reconnection token stays per-tab, because a seat
is not a preference.

Everything §11 asks for is now on that list. The last three arrived with #192 and are
renderer work rather than mixer work, so each names what it moves:

- **Colour vision** swaps the ink of the tier scale, the four navies, the SIG ramp, the
  resource fields and the fauna colour. It does not swap chrome, biome fills, or any part
  of the fidelity encoding — size, alpha, edge hardness and shape are how a tier is read
  before colour is consulted at all.
- **UI scale** multiplies the HUD layer and the three DOM panels — by the setting, or by the
  scale §11 holds it to in a short window — and leaves the world transform alone, so zooming the interface never zooms the map or changes what is on
  screen. The scope, the command bar and the depth ribbon re-lay out against the scaled
  viewport rather than sliding off it, and pointer hits are divided back through the same
  factor — a button that has moved must still be where the click lands. §11 names the SIG
  meter and the ping preview as the two to scale first; the meter rides the HUD layer, and
  the preview is the one element that had to be split — its *radii* stay world-space,
  because 2,400 m is a fact about the water and not about the interface, while its strokes
  take the scale like every other line on an instrument.
- **Reduced motion** is an information-parity requirement, so it replaces rather than
  removes: the sweep becomes a fixed cross-hair on the scope's anchor, the exposure flash
  becomes a held wedge on the same bearing for the same two seconds, and the crush badge
  becomes a filled badge with a rule under it. The ping wavefront, the acquisition
  brackets and the ghost decay keep moving, because in those three the motion *is* the
  message.

---

## Related

- **[systems-echo.md](systems-echo.md)** — the five non-negotiables this document expands
- **[audio-direction.md](audio-direction.md)** — the other half of the information channel
- **[art-direction.md](art-direction.md)** — glass panels, palette, and the visual language
- **[systems-combat.md](systems-combat.md)** — the fight this document's 5 Hz is the clock of; §9.5 counts the snapshots each band contains
- **[systems-depth.md](systems-depth.md)** — depth bands and pressure, as surfaced in §8
- **[free-camera.md](free-camera.md)** — the freed camera §9's three new verbs drive, and why §5's scope box became the compass
- **[campaign.md](campaign.md)** — the twenty-nine missions §14's board is a rendering of
- **[concept-art/hud-mockups/](concept-art/hud-mockups/README.md)** — three directions for the in-match interface, each measured against the rules above: what it keeps, what it breaks, and what the break buys
- **[concept-art/hud-materials/](concept-art/hud-materials/README.md)** — the second round: four materials for the chosen Console moment (brass, nacre, gunmetal, cyanotype), each keeping every information law and breaking the same four style rules; built one per navy as §12.5's dress (#2178) and not accepted
- **[concept-art/hud-liquid-glass/](concept-art/hud-liquid-glass/README.md)** — the third direction, drawn over five rounds: one glass on the Console's seats, each navy a tint; taken as §12.5's dress on 20 December 2026 (#2182)
- **[tech-stack.md](tech-stack.md)** — why the client is allowed so little
