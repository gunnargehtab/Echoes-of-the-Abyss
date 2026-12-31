# Prologue — Sorrowgate

> The mission in [campaign.md](campaign.md) §3, specified. Everything here is authored: the
> forces, the water, the beats, the numbers and the text. Code transcribes this document.

**Setting:** Arbiter Mosk Halloran's court, a collapsed transit dome, 214 PC
([timeline.md](timeline.md); [characters.md](characters.md), Neutrals).

The tutorial is the first [staged visual-reboot slice](visual-reboot.md). That brief owns
its runtime surface treatment, not its mechanics: the forces, beats, map and teaching
below remain unchanged.

---

## 1. What Sorrowgate Is

The gate is the terminus of a pre-collapse civic transit line, and the line ran out over a
deep basin. The city committed its dead through it — all four cultures still do the same
thing for four incompatible reasons ([culture.md](culture.md)), and this is the ground they
inherited the practice from. The dome fell in some year nobody kept, the line went with it,
and what is left is an arch, a chamber, a service lock, and the water underneath.

Two facts about that water decide the whole mission.

**The court is under the thermocline.** The chamber sits at 1,500 m, and the layer sits at
1,200 m ([systems-echo.md](systems-echo.md) §3). Nothing said in the chamber carries upward
and nothing above carries down. That is not an accident of the ruin — it is why a court is
possible here at all. Arbitration requires a room the rest of the Rift cannot hear, and the
Rift has exactly one.

**The basin below is Sounder water.** A Sounder's band is 1,300–2,700 m
([bestiary.md](bestiary.md)). The court's own protection is what puts it inside a colossus's
reach, and nobody arranged that; it is simply true, and has been true and quiet for
forty-nine years. The court's whole practice — the struck hardpoints, the silence order, the
count read aloud instead of transmitted — is two centuries of people not disturbing something,
formalised into a procedure and then forgotten as a reason.

Nobody in the chamber says any of this. It is the ground the mission stands on.

---

## 2. Whose Craft the Player Commands

**The player commands the court's escort flight: four hulls, unmarked, crewed by the court,
built by the Commune.**

Halloran's authority rests on nothing but the fact that everybody needs somewhere to swap
prisoners ([characters.md](characters.md)). A man with that much authority does not have a
navy. He has four hulls that were given to him, and every party in the chamber can hear whose
engines they are.

They are Commune-built because the Commune is the only faction whose gift of warcraft nobody
reads as a fleet posture — beloved and militarily irrelevant in the same breath
([culture.md](culture.md)). The Consortium has never let the court forget it. The court has
never pretended otherwise. This is the state of Sorrowgate's neutrality: a fiction all four
powers maintain because the alternative is having nowhere to swap prisoners, and the player is
inside that fiction from the first tick, flying hulls that are not as neutral as the order they
are under.

The court's craft carry numbers and no marks, because a mark is a claim and the court has
none. The flight is **Escort One through Four**. The court's two hulls are **Tender One** and
**Tender Two**.

**Engine bound, stated so nobody corrects it into a bug.** Faction is a four-member
enumeration with no neutral member, and faction uniqueness is enforced across the lobby
roster. The flight therefore carries the Commune's faction value, and so does the Commune
delegation standing across the chamber from it. They are two parties with one faction, which
is legal because a mission seats its own parties and does not go through the lobby. The court
itself is given no faction at all, in the doc and in the data, because it has none — its one
asset is the gate, and the gate belongs to nobody.

---

## 3. The Four Escort Craft

**Four Light Scouts, court-refitted, hardpoints struck.**

| Property | Value | Why |
| --- | --- | --- |
| Hull | Light Scout ×4 | The Commune's own hull ([units.md](units.md)). HYD 70 — the best mobile ears outside the Directorate, and this is a mission about hearing |
| SIG | 6 idle / 12 cruise | The quietest hull in the roster, and the one whose SIG the *player* moves furthest — it doubles, off a floor of 6, where the Abyssal Submersible's 22 → 28 is a quarter and the Corvette emits 28 whatever it does ([units.md](units.md)). A ceiling teaches nothing unless moving is audibly a decision, and on this hull it is |
| Pressure Rating | **2**, by refit | PR-1 covers the Shelf only ([systems-depth.md](systems-depth.md)), and the court is at 1,500 m. The Commune's refits are poor — so the court's hulls hold Mid-Water and stop there. They cannot enter the basin, which needs PR-3. That is the mission's floor and it is authored, not incidental |
| Weapons | **None** | Below |
| Countermeasures | **None** | Below |
| Active sonar | **None** | Below |

### What "unarmed" means, exactly

The court does not disable weapons. It **strikes the hardpoints**, in the chamber, in front of
all four parties, and leaves the tools on the table. A silence order taken on trust is not one.

Three prohibitions, and code should read them as three:

1. **No weapon.** No gun, no torpedo. The hull carries no attack capability of any kind.
2. **No countermeasure.** No mines, no depth charges, no noisemakers. A noisemaker on a
   silence-ordered hull is doubly forbidden, and this clause exists because "weapons" read
   narrowly would leave a stripped hull still able to seed the court's water with ordnance and
   still able to shout.
3. **No transmit.** The active array is pulled with the hardpoints. This is not only the
   [campaign.md](campaign.md) §10 rule that active sonar is withheld until mission 3 — it is
   the reason the mission's central event is something the player cannot answer. The ping is
   shown here, fired by somebody else, and the player has no button to fire back with. That is
   the design working.

**A fourth lock, which is not a prohibition.** The court struck the hardpoints; it said nothing
about masonry. But there is no economy in this mission and nothing to build (§11), so the
command bar's build and unit pages are not offered at all and the build keys refuse with a
reason — *the court's water is not yours to build in* — rather than arming a placement ghost
for a click the server drops on cost. [ui-ux.md](ui-ux.md) §7 rules out the silent refusal, and
a ghost that follows the cursor to nothing is worse than silent: it looks like it worked right
up until it did not. It is carried as a seventh entry in the same lock list as the six above,
because a dead affordance with its reason attached is the pattern this mission already uses.

**Every hull admitted to the chamber is admitted weapons-cold, not only the flight.** This is
the court's whole procedure applied evenly, and it is also the only honest way to stage the
scene: hostility in this simulation is ownership, and there is no neutrality in it, so five
armed parties parked around one exchange would open fire on the first tick. Admission on cold
tubes is *why it is a court*, and it makes "nothing here is solved by shooting" a property of
the data rather than a rule someone has to remember.

Nothing in this mission is trying to destroy the flight. Nothing shoots at it, it is rated for
every depth the mission sends it to, and the one thing on the map that could kill it does not
notice it. This is deliberate and should not be "improved" later: the player is safe and
useless, and the stake is fourteen other people.

The flight is not, however, *invulnerable*, and the doc used to say it was. The Commit's floor
is 2,400 m and the refit rates these hulls to 1,800; the depth control will happily order the
band below that, and a player who does it watches four PR-2 scouts take crush until they are
gone. That is [systems-depth.md](systems-depth.md) §2 working exactly as written, and the
mission does not special-case it — depth is the one system the prologue deliberately does not
teach (§10), so the water it does not send you into is not fenced off, only unvisited. The
consequence is real: a flight lost in the basin cannot escort anything, and both tenders stay
where they are until the court adjourns.

---

## 4. The Silence Order

The order is a **ceiling of SIG 20 per hull, for the whole mission**, and its consequence is
**deafness, never failure**.

The Rift's one universal courtesy is that when someone else is listening, you are quiet, and
interrupting a listener is the local equivalent of shoving ([culture.md](culture.md) §5). The debt
that creates is a real ledger, repaid by staying quiet the next time that person listens.
Sorrowgate is the place that counts it in seconds.

### The three clauses

1. **The ceiling.** SIG 20, per hull, for the duration. The simulation does not clamp your
   loudness; it notices it. A Light Scout is **6 standing and 12 under way** — two states and
   nothing between them, at any speed ([systems-echo.md](systems-echo.md) §2) — so speed
   never puts a hull of the flight over the ceiling. There is no faster gear to find and no
   way to shove by steering.

   **The ceiling is therefore a reading, not a lever, and that is deliberate.** What would
   cross it is **descent**, which floors SIG at 72 whatever else a hull is doing — including
   the descent a move along the seabed makes where the ground falls away
   ([systems-depth.md](systems-depth.md) §2, "Steering along the ground") — and §10
   refuses to teach depth here; every other loud thing an escort could do — the guns, the
   mines, the noisemakers, the ping — is struck at the arch and refused by the server (§3, and
   the mission's own locks). What the player watches is the flight's own reading against the
   ceiling, and the lesson is what breaching it would *cost* rather than how to breach it.
   §9's *What the lines stop short of, and why* records why the guidance beats never name a
   way over.
2. **The court's array.** The gate mounts the transit line's civic hydrophone array — larger
   than anything any faction has built since, because the Rift lost things. By the arbitration
   protocol the court shares its readings with every admitted party, which is the only reason
   anybody trusts the place. While the flight is compliant, every hull of the flight listens at
   **+25 HYD within 1,200 m of the gate**, capped at 95. A Light Scout hears at 70 outside that
   circle and at the cap inside it.
3. **Silence-debt.** Every second any hull spends over the ceiling adds a second of debt to the
   flight — the party owes it, not the hull. While the flight is in debt the array is withdrawn
   from all four hulls. Debt repays one second for one second of compliance, and caps at
   **60 seconds**, so one catastrophic breach cannot black out the rest of the mission. Dread,
   not confusion.

The array's grant, its radius and its cap are the Cantor's, unchanged
([units.md](units.md), Cantor; [systems-echo.md](systems-echo.md) §8). The court did not build a
second kind of instrument and this document does not invent a second set of numbers for one.

### Why this and not the alternatives

Forced Silent Running was considered and rejected: it removes the decision, and on a hull with
no weapons, no shields and no dredge it costs a Commune hull a little speed and nothing else —
a trade with no cost teaches nothing. A ceiling that fails the mission was rejected against
[campaign.md](campaign.md) §10: failure is specific and audible, and a number crossing a line is
neither.

What the ceiling teaches instead is the inversion the mix already makes
([audio-direction.md](audio-direction.md)) — get louder and the world gets quieter — promoted
from a mix behaviour to a rule with a name. It is Silent Running's whole argument without Silent
Running's button, which is why the prologue does not teach the button.

**The order binds the flight and not the tenders.** The order is a condition of admission, and
the court cannot admit itself. The tenders sit at SIG 18 idle and 40 under way — the Harvester's
own cruise figure, which this document does not get to restate differently — and are the loudest
thing in the convoy. With HYD 30 that makes them the loudest deaf object on the map, and is
exactly why they need ears.

**The order does not lift when the gate falls.** Halloran does not lift it, because the array is
the only thing still working and the order is what keeps it pointed at you.

**The silence order cannot fail this mission.** Stated flatly so it stays true.

---

## 5. The Parties

Five parties and the court. All are correct from inside ([campaign.md](campaign.md) §2).

| Party | Force | Faction | Standing |
| --- | --- | --- | --- |
| **The court's flight** — the player | 4 × Light Scout, struck, PR-2 | Commune | Admitted |
| **The court** | The gate, the array; Tender One and Tender Two | none | Not a party |
| **Consortium delegation** — Underwriter Sela Drenn | 1 × Cruiser, 2 × Corvette | Consortium | Admitted, holding the east |
| **Commune delegation** — Warden Juno Teel | 3 × Light Scout | Commune | Admitted, holding the west |
| **Directorate observer** — Sende | 1 × Abyssal Submersible | Directorate | Admitted, and has not moved since it arrived |
| **Voice Ren Kalliso**, Hadron Knights | 2 × Corvette | Knights | Neither invited nor refused |

Naming follows [culture.md](culture.md): Drenn takes given-plus-family with no hyphen because
she is not Board; Teel is the Warden of the Kell evacuation ([timeline.md](timeline.md)), and
Sorrowgate is the second chamber in her life where the boats are not big enough; Sende carries
one name, which the Directorate regards as an honour; Kalliso is the Order's most ordinary
person and its best field officer ([characters.md](characters.md)).

### What is being exchanged

Fourteen people. Nine Commune plateau-hands taken off a nodule face two parties have called
theirs; five Consortium survey crew who went into plateau water and did not come out. Nine for
five is not a fair count and both delegations have said so for three tides. Halloran closed it.
It stays closed.

They come out in two loads because the chamber has two ways out and only one of them is wide,
and after the transit the wide one is gone.

---

## 6. Who Fires the Ping, and Why

**Underwriter Sela Drenn, Bathyarch Consortium, at 09:00. One emission.**

Kalliso arrives uninvited and behaves impeccably. She holds at the arch, takes no part, and
offers to be elsewhere within the tide if the court would rather. She is the most courteous
party in the chamber and she is also a Knight, and Knight emissions are directional — loud in
the cone, quiet on the flank ([systems-echo.md](systems-echo.md) §8). To the Consortium's
listeners she is an intermittent Tier-1 that will not climb: present, then gone, then briefly
Tier 2 as she turns, then gone again.

Drenn is being asked to sign for fourteen people with an unresolved contact on her approach. The
Consortium does not price uncertainty by ignoring it. An exposure that cannot be graded cannot
be signed for, and there is exactly one instrument in the Rift that grades a contact the instant
it is fired. She uses it. In her register that is not panic; it is diligence, and the record will
show she logged it.

She takes responsibility at 08:59 and transmits at 09:00. The second belongs to the
decision: her name appears in the mission log and the concern's 600 ms hail finishes
before the exposure strike. Nothing is heard early on the contact channel. A passive
track from the opening is not this alarm, nor proof that the flight broke silence.

[systems-echo.md](systems-echo.md) §5 delivers the verdict without anybody in the chamber being
stupid: *bad players ping when they're nervous, which is how the Rift eats them.* Drenn was
nervous, and being nervous is what diligence feels like from inside.

The ping is SIG 95, omnidirectional, for three seconds, and for those three seconds it resolves
the chamber to Tier 4. It carries down the basin, which is Abyssal Trench and carries sound far
along its axis. The Sounder reads an active emission inside its corridor as a challenge call and
alters course toward the emitter ([bestiary.md](bestiary.md)).

Nobody is wrong. The Knight causes the disaster by being quiet and polite. The Underwriter
causes it by being procedurally correct. The court causes it by having built its neutrality
directly over the thing it depends on not being disturbed.

---

## 7. What Arrives

**A Sounder. It is not coming for the player, and it never notices the player at all.**

The bestiary is explicit and so is the simulation: a Sounder destroys structures by transit,
hulls large enough to be in the way are hit the same, and small ones are ignored because a
Sounder does not notice them ([bestiary.md](bestiary.md)). The player's force is four Light
Scouts. They are beneath its attention for the entire mission.

That is not a problem to be worked around. It is the mission.

It comes for the emitter, and the emitter was standing in the middle of the exchange. It takes
the arch, the array, and whatever is large enough to be in the arch when it goes through — a
Cruiser is; a tender is not. It holds the course toward the emitter, turns at the far end of the
basin, and comes back through, because that is what the corridor is.

The player is never in danger and cannot help. Four hulls that cannot shoot, cannot ping, and
cannot be seen, stationed at an arch, hearing a thing they can do nothing about. This is what
[campaign.md](campaign.md) §1 means by *no combat you can win*, and it is what §2 means by
*losing is content* — the mission is unwinnable as a fight and winnable as an evacuation.

**Design intent, restated from [bestiary.md](bestiary.md):** the button that lets you see
everything also calls the largest thing on the map. Nobody needs to explain the ping's cost
twice. The prologue is the once.

---

## 8. The Objective

**Get both tenders from the chamber to the Upper Concourse.**

Tender One carries nine, Tender Two carries five. Both are Harvester hulls with the dredge gear
stripped, PR-2, HYD 30, slow — a poor court's freight, which is what Halloran has.

The selection card names each tender. Its row in Orders counts **that hull alone**, not the
first or second arrival. If Tender Two reaches the Concourse first, Tender One is still open.
The result keeps those same names even though the court does not read a number for a partial.

**A tender moves only while a hull of the flight is within 400 m of it.** The tenders are deaf
(HYD 30 is below the floor for reading even a battle's residue,
[systems-echo.md](systems-echo.md) §7), the route out is Coral Ruins with hard acoustic shadows,
and a deaf hull in a drowned district does not move without ears. This is the escort, and it is
made entirely of listening and position. Nothing is shot at.

**The hold is a pause and it says so.** *While* is the load-bearing word: a tender whose ears fly
off stops where it stands and takes its route back the moment they return, with nothing to
re-issue — the flight scouting ahead costs the freight the seconds it was away, never its whole
plan. And the tender says which hold it is under, on its own inspector line and on the hint bar
when it is ordered anyway: `held — not released yet` before it is loaded, `held — no ears in
range` after. That is [ui-ux.md](ui-ux.md) §10.5's rule about a locked ability applied to an
order, and it is the difference between the mission's one rule and a hull that appears broken.

**The flight keeps the freight's pace when it is sent with it.** A Light Scout is quicker than a
Harvester, so a flight sent north in one order with a tender left it inside a minute: past
400 m the tender stopped where it stood, and the flight waited on the Concourse for a hull that
was not coming (#1594). So a hull ordered in the same move as a tender that takes the order
travels at that tender's speed, or the slowest one's when the move sends several, for as long as
that order stands, and a queued leg keeps the pace it was given with. Any newer order of its own
ends it, so sending an escort ahead to listen is still one order. A tender the hold refuses sets
no pace: a flight held to the speed of a hull that stays put would strand both. The rule is the
mission format's, so every mission with an escort rule has it — Thin Water, Baffle, Second Chord
and The Three as well as this one.

**A tender's ears are drawn round it.** From its load until the mission ends, each tender has a
400 m ring on the chart — the escort radius, which every mission with the rule draws at its own. It is steady cyan while a hull of the flight is inside it, and the
interface's magenta while the tender is held for want of one, because that ring is asking for an
escort. The rule is a distance, and a distance is easier to see than to read; the glosses (§12)
still say it. The ring is an instrument ([map-visuals.md](map-visuals.md) §5, rung 6): the
player's own freight and an authored number, and nothing about anybody else.

**A held tender says so on its hull.** While a tender is held for want of an escort it wears two
short upright bars, the pause sign, in the ring's magenta with a dark edge (#2476). A tender with
an escort in range wears none, and neither does one that is not released yet, since no escort
would free it. So which tender to go to is read off the hulls, without following a ring back to
its middle, and it is read by shape as well as by colour. The bars hold one size on screen and do
not move or glow: glow on the chart is noise ([ui-ux.md](ui-ux.md) §3.5).

**The ring of a selected tender is the heavier line**, 2.5 px at 80 % opacity where the others
are 1.5 px at 45 %, in the same cyan or magenta. The others stay, because one escort can cover
several tenders and where their rings overlap is where it can stand. When there are two or more
tenders and every one is selected, the rings are all drawn alike: there is none to pick out, and
Thin Water's ten would bury the chart.

The card says *escort in range* rather than counting ore on a loaded, covered tender.
The hint under the selection teaches the order, not mining. Bring a Light Scout inside the
ring, select the tender, then Shift-click the scout. A cyan ring alone is not a pair: the
scout giving cover might not be selected. Only when every selected tender can go and has a
selected scout in range does the hint offer one right-click to move together. The tender's
row in Orders centres the Concourse; it does not send the hulls. A hold still says why, and
the throttle key still works. There is no automatic escort.

**Four escorts, two tenders, one colossus, and you cannot be in both places.** Split the flight
and both tenders crawl with two hulls of cover each; commit all four to one and the other sits
in a chamber that is about to stop existing. That is the mission's single decision and the
player makes it with their ears.

### Results

| Result | Condition | The court's reading |
| --- | --- | --- |
| **Fourteen out** | Both tenders reach the Upper Concourse | "Fourteen out. Nothing about this is finished, and the court has no part in the rest of it. The record is closed. The court adjourns." |
| **One tender out** | One tender reaches it | "One tender is through. The rest are in the record. The count will be read in this chamber when there is a chamber, and until then it stands as read." |
| **The gate is closed** | Neither reaches it | "The gate is closed. Fourteen are behind it. The record will be read, and then the court will adjourn, and this court will not open again." |

The partial reading names no number, and that is deliberate rather than vague: either tender may
be the one that gets through, so a court that said "nine are out" would be reading a count it had
not taken. It reads what it knows — one is through, the rest are in the record — and leaves the
arithmetic to the people who have to live with it.

A partial result **ends the mission and is a result.** It is not a soft failure and the player is
not asked to replay it. Three missions across the campaign are winnable only as evacuations
([campaign.md](campaign.md) §2); this is the first, and it is where the game teaches that a
number it read out loud is the whole outcome.

### The failure, and the sounds that precede it

There is one failure condition and it is not a timer. **A tender still inside the chamber when
the court adjourns is inside a collapsing dome**, and the dome comes down because the colossus
came back through it.

The precursor is diegetic, free, and enormous. Times are mission time, on the same clock as §9's
beat table; the court adjourns at 20:00.

| When | What the player hears |
| --- | --- |
| 00:00 | The basin. A slow, non-directional presence at the very edge of hearing, from the moment the flight is admitted. The mission never names it and no character mentions it |
| 14:30 | **The second calling voice.** SIG 100, non-directional, from the far end of the basin — the colossus has turned. [audio-direction.md](audio-direction.md) §5 already owns this sound: *the only sound in the game that means you have made a mistake that is now coming* |
| 19:00 | **The gate.** The transit took the arch and the array and left the dome standing ([bestiary.md](bestiary.md)). A wounded dome under 1,500 m of water complains, continuously, and gets louder as it fails, at 19:20 and at 19:40. The colossus is why; the beats are when, since the colossus has been at the gate since 15:30 ([audio-direction.md](audio-direction.md) §9, "Ground that is coming down") |

Five and a half minutes of warning against a run north that takes three (§9), delivered twice, by
two different sounds, one of which the player has already learned the meaning of — and the second
of them lands with a minute left, for a player who ignored the first. [campaign.md](campaign.md)
§10 is satisfied with margin. The first sound is the mix's for any Sounder, and the second is a bed
it shares with [Asset Recovery](mission-asset-recovery.md).

---

## 9. Length, SIG Budget, and the Beats

**Length: twenty minutes.** Inside [campaign.md](campaign.md) §10's 12–25.

**SIG budget: 20.** The budget and the silence order are the same number, and that is the point.
This is the first of the two missions in the bible where they are one figure — the Directorate's
Conclave is the other ([mission-conclave-attending.md](mission-conclave-attending.md) §4) — and
§10's promise still holds, because exceeding it costs the player their hearing and never the
mission.

| Time | Beat |
| --- | --- |
| 00:00 | The flight is admitted at the arch, 1,450 m. Hardpoints struck. Array live. Ceiling 20 |
| 00:00–04:00 | The approach. Nothing arrives and nothing is decided, on purpose. The meter and the array are the only instruments, and the court is the only voice |
| 00:20 | **Halloran — the flight.** Four hulls, and the water inside the arch is the flight's own to hold |
| 01:00 | **Halloran — the count.** Six, against a ceiling of twenty. Read aloud and left sitting |
| 01:50 | **Halloran — what moving costs.** Six standing, twelve under way. The difference is the whole of the first lesson |
| 02:40 | **Halloran — what the ceiling costs.** The court does not enforce it. The array does, and it is withdrawn from all four hulls for as long again |
| 04:00 | The delegations take station — Consortium east, Commune west. The Directorate observer was already here and does not move. Halloran asks what the flight can sign for on a bearing alone |
| 06:20 | Kalliso arrives from the north-west, states her position, and holds — quiet, at an interval, and inaudible from the arch. She does not climb |
| 06:20–09:00 | The exchange runs. The flight's job is to hold and listen. Kalliso flickers — nothing, then Tier 2 for a few seconds as she turns, then nothing again. She never climbs past Tier 2, so the flight never learns whose she is |
| 08:59 | Drenn puts the emission on her own authority |
| **09:00** | **Drenn pings.** SIG 95. Three seconds in which everything is exact, and the flight's first active exposure |
| 09:20 | **The calling voice.** The flight still holds at the arch. The order to get clear belongs to the return at 14:30 |
| **10:40** | **The transit.** The arch goes, and the court's array goes with it. The dome holds. The delegations scatter; not one of them engages, because nothing can. The service lock is now the only way out, and the flight is on its own ears from here |
| 11:20 | Tender One is loaded |
| 13:40 | Tender Two is loaded |
| **14:30** | **The second calling voice.** The colossus has turned |
| 16:00–19:00 | The run north and the climb. Crossing 1,200 m, the disaster behind falls away to almost nothing — ascent is slow and silent ([systems-depth.md](systems-depth.md) §2), the layer is a wall, and the player leaves without being told how it finished |
| 19:00 | **The dome complains**, and gets louder at 19:20 and at 19:40 (§8) |
| **20:00** | **The court adjourns.** The dome comes down on whatever is still inside it, and the record closes on whatever count the player earned |

The array is lost to an authored beat rather than to the colossus's pathing, because a mission's
beats have to happen at the time the document says they happen. The colossus is why; the beat is
when.

### The court, in the opening window

The first four minutes used to be silent, and the silence was load-bearing: §10's first lesson
is a meter and a ceiling, and a player with something to fight has never once looked at either.
That argument survives. What did not survive contact with a first-time player is the assumption
underneath it — that a flight which has been *given* a meter will work out that the meter is
about them. #720 is the report that they do not.

So the window keeps its emptiness and loses its silence. Nothing arrives, nothing is decided and
nobody else speaks; the court reads four lines into the record across four minutes, and they are
the only thing in the window that is not an instrument.

**Why the court and not a tutor.** §12's argument is that the court states facts about the room
and they function as instructions, and that no other register in the Rift can do it. That is
exactly the shape guidance needs, and it is already the voice this mission opens in.

The standing decision it rests on is narrower than "no tutorials", and worth quoting exactly.
[campaign.md](campaign.md) §3 and [ui-ux.md](ui-ux.md) §14 refuse a **separate tutorial
mission** — "a second first mission teaching the same four systems" — which is why Tutorial and
the campaign's first slot launch this one behind two doors. Neither refuses guidance *inside*
the prologue; what they establish is that it has to happen here, in this mission, because there
is nowhere else for it to happen. #720's own decision then rules out a client-side hint layer
over the HUD, which is what leaves beats in §9's own schedule as the shape.

**The lines name no control, and this is forced twice over.** Halloran speaks in the third
person and the perfect tense about things that have been done by named parties
([culture.md](culture.md) §3); "right-click the water" is not a sentence the register can
produce, and a court that started issuing button prompts would stop being the court in the
first four minutes of the game. The same conclusion arrives from the other direction: the
mission log is read on a device with no keyboard, and a line naming a key there is the lie
that #722 spent an item on. So the beats say what is **true about the room** — whose the
hulls are, what the array reads, what the numbers are, what being heard costs — and the
binding stays where bindings live — on the command bar and in the hint line under the
selection, which are [ui-ux.md](ui-ux.md) §2's layout and §9's bindings.

**Where 01:00 points, and why it is the panel and not the meter.** The mission carries two
numbers that could be called the flight's SIG and they are not the same number. The headline
meter is `EchoSnapshot.peakSig`, a max over the player's **units** since #623 — which in this
mission is the two tenders at §4's 18 idle, not the flight's 6, because the court's freight is
the player's too. The reading the court's line is about is the **objectives panel's**, which
[ui-ux.md](ui-ux.md) §10.5 requires beside the ceiling and which renders `flight SIG 006 / 020`
off `boundSig` — the peak over the hulls the order actually binds, against the ceiling it binds
them to, latched from the same ledger that charges the debt ([invariants.md](invariants.md)
row 21). That is the instrument the line means, it is on screen for the whole window, and it is
the only place in the mission where both of the court's two numbers appear together. The
meter's second line reads `all 6 units` while the order is in force ([ui-ux.md](ui-ux.md) §3),
so the strip says which of the two it is (#1586).

**Four lines, not more.** One per thing the window has to land: the flight is yours, here is the
number, moving moves it, and here is the price. A fifth would be teaching a fifth system, which
§10 forbids in as many words.

**They are not a gate.** Every one is a `say`. No objective keys on them, no beat is conditional
on the player having heard one, and a player who reads none of them finishes the mission on
exactly the terms §8 gives. Guidance that can be failed is a tutorial, and this is not one.

**What the lines stop short of, and why.** Two things, and they fail for different reasons.

The first is the **gesture**. No line says how to select a hull or how to order it somewhere,
because the register cannot form the sentence — see above. The beats establish that the four
hulls are the flight's, that the water inside the arch is theirs to choose and what choosing
costs; the *how* stays on the command bar and the hint line under the selection —
[ui-ux.md](ui-ux.md) §9 for the bindings, §2 for where they are on the screen. A player who never
works out the gesture is not stuck — §8's adjournment closes the record either way — but they
are also not taught it here, and this document should not pretend otherwise.

The second is the **lever**, and it is settled: there is not one, on purpose. None of the four
lines says how to cross twenty because nothing the flight does *under way* crosses it. A Light
Scout has two SIG states and nothing between them — 6 standing, 12 under way at any speed —
and every other loud thing an escort owns is locked at the arch. One thing does cross it:
**descent**, at a floor of 72. It is not locked, so a player who orders the band below can
breach the ceiling — but §10 refuses to teach depth here, so no line names it.

**Reaching it by accident takes no doing at all**, which this section used to deny. The flight
is seated near the floor, so a plain move is a move onto the ground and follows it
([systems-depth.md](systems-depth.md) §2), and where the ground falls away the follow is a
dive at 72. A newcomer's walk found it twice (#1586): two `went loud` rows at T+12:29 and
T+12:32 from escorts following the floor, and a plain move at 16:26 that put the flight in
debt. The ledger charged each one, and `silenceUnderWay.test.ts` holds that it charges every
run over the ceiling in six scripted minutes of moves along the seabed; the order read met
again by T+12:41 because the debt had paid itself off. So the silence row's debt gloss says what a dive is here, at the one moment the
player is asking: it explains the breach that just happened and teaches no way to make one.

This used to be recorded as an open question, because §4 read a flank band out of
[systems-echo.md](systems-echo.md) §2 that the simulation has never modelled. The decision on
issue #741 is that the **code is right and the docs overstated**: §2's bands describe the
roster rather than bind it, the flank row is gone, and §4's flank sentence with it. No hull's
SIG moved, so nothing about the mission's difficulty changed — what changed is that the
document now says the same thing the simulation does.

So the first lesson is a reading and a cost rather than a lever, and the four lines are
authored to that: they state the ceiling and what breaching it costs, and never a way to
breach it. #726 carries the measurement.

### The arch, as ground

"The service lock is now the only way out" is a claim about the map, so it is written into the
map. Two beats fire at 10:40, in order, exactly as the map literal paints later regions over
earlier ones: **the span goes solid** across the whole width of the map at the chamber's
northern row, and **the lock is cut back through it**. Two writes rather than one shaped
rectangle, because that is what happened — the city fell in and the maintenance passage did
not — and because a single rect would have to know where the lock is and would stop agreeing
with §11 the first time either moved.

The span is one 250 m cell row, 2,000–2,250 m. That row is what separates the chamber (from
2,250 m) from the Descent and the Concourse above it, so collapsing it leaves the lock's two
columns as the only way north. A cell belongs to the rectangle that contains its centre
([maps.md](maps.md), "How a map is written"), so a band one cell tall laid on the row boundary
is that row and nothing else. Under the touch rule this mission was first written against it
would have reached into the next row and sealed the court inside its own dome, which is why
the span used to be authored 200 m tall against a 250 m grid.

**The Commune's withdrawal moved with it.** All three of their 10:40 orders used to point into
that row or the one above it, which is how a delegation ends up stranded in rock instead of
scattering; they now withdraw onto the southern end of the vein they came in over. The east is
untouched — the Consortium scatters at the chamber's own depth and never crosses the span.

**Ground that closes over a hull does not hold it.** A hull caught in the span at 10:40 can
still move out, because the ground stops a step being taken *into* it and not a hull already
inside. Without that a flight parked on the arch would be entombed for the remaining nine
minutes, with nothing on screen to say why. Nor does the rock lift it into the Lid: closing
rock keeps its floor at 200 m, below the Lid's 150 m, so the seabed's veto
([systems-depth.md](systems-depth.md) §2) raises a hull deeper than that to 200 m and stops,
and a hull already shallower stays where it was (#1271). Until it is up, or out, it is drawn
beside the new wall at its own depth ([sorrowgate-arch-study.md](sorrowgate-arch-study.md) §12).

---

## 10. What It Teaches, In Order

[campaign.md](campaign.md) §10 permits one system per mission. **The prologue is the stated
exception and the only one** — it teaches four, because none of the four is a system the player
can be handed separately. Each is the prerequisite for the next, and the last is what the
mission is decided on.

| Order | Teach | Where it lands | Load-bearing by |
| --- | --- | --- | --- |
| 1 | **SIG** | 00:00–04:00. A ceiling, a meter, and a flight that has to move under a number — and, since #726, the court's four lines saying so, because a meter nobody has been told is theirs teaches nothing (§9) | Every minute after 10:40 |
| 2 | **Listening (HYD)** | 04:00–06:20. Halloran's question turns the flight to the contact log. Compare a bearing with a track. The court promises no particular contact: what the flight can hear depends on where it is and whether it still has the array | The tender runs, where being deaf is being lost |
| 3 | **Resolution tiers** | 06:20–09:00. Kalliso holds the interval quiet and is simply not there; twice she turns, and for a few seconds she is a Tier 2 that names nobody. The player learns what a tier is by watching a contact refuse to become one | 09:00, when someone else raises it for everyone at once |
| 4 | **What hearing is worth** | 10:40–20:00. The colossus is a SIG-100 emitter in a PF-1.6 basin, so it is a Tier-4 track from the moment it turns and it stays one through the climb — exact position, exact heading, all the way out. The lesson is the inverse of the first three: the player has finally been given perfect information, and there is nothing whatever they can do with it | The last three minutes, entirely |

The prologue does **not** teach Silent Running, and this closes an open question between
[audio-direction.md](audio-direction.md) and [campaign.md](campaign.md) §5. On a hull with no
weapons, no shields and no dredge, the toggle costs a Commune hull a little speed and nothing
else — a trade with no cost is not a lesson. The ceiling is Silent Running's argument with the
price attached. The button stays with Commune mission 1, *Tend*, where there is something to
give up.

The prologue does **not** teach depth. Crush attrition is a fifth system and would kill the
flight; the refit exists so that depth is felt as a *floor* — there is water below the gate that
the court's hulls cannot enter — rather than as a bleed.

---

## 11. The Map

`sorrowgate` · **Sorrowgate** · one seat · 5,000 × 4,000 m · cell 250 m · base floor 1,600 m.

Coral Ruins, per [campaign.md](campaign.md) §10 — the human biome, and this is the most human
ground in the setting. Built to the shape of [maps.md](maps.md) Map Type 5, *Sunken Metropolis*:
multi-layered ruins, collapsed domes, a tunnel beneath the main lane.

| Region | Shape | Biome | Floor | Ceiling | What it is |
| --- | --- | --- | --- | --- | --- |
| The Districts | rect 0, 0, 5000, 4000 | Coral Ruins | 1,600 | — | The drowned city. Painted first; everything else is cut into it |
| The Upper Concourse | rect 1500, 0, 2000, 750 | Coral Ruins | **340** | — | The passenger terminus, above the layer. **The extraction point** |
| The Descent | polygon (2000, 500) (3250, 500) (3250, 750) (2750, 1750) (2000, 1750) | Coral Ruins | 900 | — | The step between the Concourse and the city. Where 1,200 m is crossed. A ramp, narrowing from under the Concourse to its foot at the lock's mouth |
| The West Approach | polygon (0, 2000) (1000, 1250) (1500, 1250) (1500, 2500) (500, 2500) (0, 2250) | Thermal Vein | 1,600 | — | PF 0.45. The one road where the flight can be loud and get away with it. Nothing tells the player this. A vein that widens from the west edge toward the arch |
| The Service Lock | rect 1750, 1750, 500, 750 | Coral Ruins | 1,500 | **1,300** | Roofed water joining the chamber to the districts. After the arch goes, the only way out. A route nobody can be watched taking |
| The Gate | ellipse 1750, 2250, 1500, 1000 | Coral Ruins | 1,500 | — | The dome and the chamber. The court. The Commit, painted after it, cuts away its southern quarter |
| The Commit | rect 1500, 3000, 2000, 1000 | Abyssal Trench | **2,400** | — | The basin the city committed its dead into. PF 1.6 — which is how the ping got down there. Needs PR-3, and nothing the player owns is rated to follow it down (§3) |

One spawn, at the arch: 2550, 2150. No resources. No hazard sites. There is no economy in this
mission and nothing to build.

Drawn in shapes since issue #1140, a box of #1139. Every number in the table is a whole
250 m cell, and a cell is its region's when the region's shape holds the cell's centre
([maps.md](maps.md), "How a map is written"). The Descent is a ramp, narrowing from its top row
under the Concourse to its foot at the lock's mouth. The West Approach is a vein, widening from
the west edge to the arch's row. The Gate is the dome, an ellipse whose southern quarter the
basin cuts away.

Four regions stay boxes, each for a reason. The Districts are the whole map, painted first. The
Upper Concourse and the Service Lock are built: a terminus and a maintenance passage. Every
cell centre of the Concourse also lies in the region the tenders' count is read in, and the Lock is
the region the 10:40 beat cuts back through the span. The Commit is held on every side: the
far water along its whole southern row, a Hollow near either end of its northern row, the
colossus 250 m inside its western edge, and the colossus's 12:00 drive ending in its eastern
column ([mission-radicals.md](mission-radicals.md) §6).

The reshape is new map content, never a balance lever. Fourteen of the 320 cells changed. Seven
cells of vein at the Approach's western end became city, PF 0.45 to 0.80. No line from a place
either mission seats or orders the flight to any party crosses them, but a flight that strays
into the vein's western end is now heard by Kalliso's seat through city water. Four cells of the Descent's east flank and one of the
dome's north-east corner went to the city's 1,600 m floor; the dome took two cells of city on
its west flank at 1,500 m. No biome changed anywhere else. Every spawn, hull, structure, order,
creature and mission region in this mission and in [Radicals](mission-radicals.md) stands on
the ground it stood on in rectangles.

The cells under the boxes are the ones issue #157 restated when the centre rule replaced the
touch rule. The Service Lock reads 500 m rather than the 300 m it used to: two 250 m columns is
what this grid can hold, and two columns is what it has always painted.

**Sorrowgate is a mission map and is not in the public catalogue.** It has one seat, no
resources and no second spawn, so it is not an archetype, is not balanced, and is not
selectable in a skirmish. It is resolved by mission id and by nothing else
([maps.md](maps.md)).

**On the Coral Ruins state change that [environments.md](environments.md) specifies, and three
shipped missions now spend:** the prologue does not rely on it and does not implement it. Its state
change is the gate coming down — a structure, on a slot that is not the player's. The biome
repaint is built elsewhere and is not owed here.

---

## 12. The Briefing

Read into the record by Arbiter Mosk Halloran, 214 PC. The court's register is defined in
[culture.md](culture.md) §3.

> Four hulls have been admitted. Their hardpoints were struck in this chamber in front of all
> four parties and the tools are on the table where they were struck. Nobody has to take
> anybody's word for anything today. That is the whole of what this court is.
>
> Fourteen people are in the record. Nine were taken off a face that two parties have called
> theirs. Five went into plateau water and did not come out of it. The count is closed. It was
> closed two tides ago and it does not reopen because somebody has since thought of a better
> argument.
>
> The flight holds at the arch and the flight stays under twenty. The court's array is on, and
> while your hulls are quiet you hear what the court hears. Be loud and you are shoving, and the
> court will not hear past you — it will hear you, and you will hear nothing else until it is
> paid back.
>
> There is deep water under this gate, and something in it that the city put there before the
> count started and has never had a reason to disturb. Nobody in this chamber transmits today.
> If anybody does, the court will strike their hulls as well, and it will not matter, because it
> will already be too late to matter.
>
> The parties are admitted. The record is open.

### Objective readings, in play

The court states facts about the room and they function as instructions. No other register can do
this: the Commune cannot command, the Consortium would price it, the Directorate would put it in
the passive, and the Knights would be courteous about it.

- *The flight holds at the arch. The flight stays under twenty.*
- *The arch has fallen.* — the station once the watch ends
- *The flight owes the court a silence.* — while in debt
- *Tender One is loaded. Tender One does not move without ears.*
- *Tender Two is loaded. The gate is open, and it will not be open twice.*
- *The Concourse is above the layer. Nothing follows you up.*

They work as instructions inside the fiction, but none of them names a hull, an order or a
place on the chart that a newcomer could find. So the objectives panel puts a plain gloss of one
sentence beside each objective ([ui-ux.md](ui-ux.md) §10.5). The station names the four
Light Scouts the player can move. At the fall, the same row records the end of the watch
and tells the player what the forty seconds before the first load are for: move the scouts,
not the Harvesters. Once Tender One loads, its own row takes over. Each tender's row says
to order the tender and an escort within 400 m to the Concourse together, which is the one
order that keeps them together (§8). A held
tender refuses an order, and once its hold lifts it still waits for one. The tender rows are the
panel's route to the Concourse: each sends the camera there.

Two places are named on the chart as well as in the panel (#1611). Nothing in the ground marks
the arch before it falls (§9), and a newcomer told to hold at it held under it for ten minutes
without knowing it was there. So the station row carries a marker on the span, at 2,550, 2,125,
whose 350 m ring takes in the escorts' seats. Its name is *The arch*, and its line is *The arch.
The flight's water is under its south face.* The chart draws it until the station is met at
10:40. The Concourse's marker is named *The Concourse*, and is drawn from 11:20, when the tender
rows that name it arrive. From then the chart names *The service lock* too, at 2,000, 2,125,
with a 250 m ring, while a tender row is open (#1594). Each tender row names the lock as the
place on its way and still sends the camera to the Concourse. Hulls find the lock by themselves,
because movement routes round ground, so the name says why the freight turns west before it
turns north; it is not a waypoint to steer by. Its line is *The service lock. The only way north
since the arch fell.* The station row also counts down to the transit
([ui-ux.md](ui-ux.md) §10.5): a hold with no end in sight reads as a mission that has stalled.

### The four voices in the water

**Voice Ren Kalliso, arriving — 06:20**

> I have not been invited and I have not been refused. I will hold the interval at the arch and
> take no part. If the court would rather I were elsewhere, the court has only to say so, and I
> am elsewhere within the tide.

**Underwriter Sela Drenn, at 08:59**

> There is an unquantified contact on my approach and I am being asked to sign for fourteen
> people. I do not sign for an exposure I cannot grade. One emission. Log it as taken on my
> authority.

**The observer, Sende, at 09:20**

> It has been answered. Nothing further is required of anyone here. It will pass, and then it
> will pass again.

**Warden Juno Teel, after the transit**

> We're not asking anybody to move. We're saying the water has changed and we'd rather everyone
> were somewhere else while we finish turning it.

Each line fails [culture.md](culture.md) §3 for the other three factions, which is that
document's own test (§6): Drenn's would be sentiment from a Commune mouth and discourtesy from a
Knight's; Teel's is unusable by anybody who can give an order; Sende's claims nothing and
therefore cannot be Consortium; Kalliso's offers a way out of a confrontation, which the
Directorate has no grammar for.

### The court, in the opening window

Four lines, 00:20 to 02:40, read into the record by Halloran while nothing else is happening
(§9). The register's own constraints do most of the authoring here: third person, perfect
tense, no collective first person, and instructions that arrive as statements of fact about the
room. The numbers are read aloud and left sitting, which is the court's characteristic move
([culture.md](culture.md) §3) and, conveniently, also how you teach somebody a meter.

**00:20 — whose the hulls are**

> Escort One through Four are admitted and they are the flight. The flight holds at the arch.
> Which water it holds inside the arch is the flight's own affair, and the court does not
> record it.

**01:00 — the count**

> The flight was entered at six when the hardpoints came off, and the ceiling at twenty. Both
> numbers are on the record, and both are in front of whoever is flying.

**01:50 — what moving costs**

> A hull of the flight standing in this water reads six. The same hull under way reads twelve.
> The court has recorded that difference at every sitting it has held and has never yet had to
> explain it twice.

**02:40 — what the ceiling costs**

> The court does not enforce the ceiling. The array does. A hull of the flight above twenty is shoving, and
> for every second it shoves the court's readings are withdrawn from all four hulls for a
> second afterwards. The court stops counting at a minute. The flight would be deaf in the
> court's own water, and the record has heard that before.

[culture.md](culture.md) §3 does not define this register by one refusal but by **four, one per
faction**: the court states a cost without pricing it, which the Consortium cannot do; it
closes a question, which the Commune cannot do; it claims no humility before anything, which
the Directorate cannot do; and it is entirely without courtesy, which the Knights cannot be.
§3 is explicit that §6's test returns all four for this voice, "which is how the voice was
built rather than something it happens to pass" — so a line of Halloran's that only cleared
§6's bar of *one* register would not be in register, it would merely be unlike one faction.

Every line below inherits all four, which is what makes it the court's. What each bullet adds
is the refusal that bites **hardest** on that particular line, and for 01:50 that is the whole
of why it survives:

- **00:20** — an admission stated, and a thing the court declines to record. The Commune could
  not close a question that way; the plateaus offer it back, in the collective first person, and
  treat every statement as an opening position. The concern would grade the admission or attach
  an exposure to it rather than simply enter it and stop. The Directorate would put the
  admitting in the passive and decline to say whose the hulls are. And a Knight would ask leave
  before telling another party what its own water is for.
- **01:00** — the two numbers entered and left sitting, with nothing asked of anybody. The
  concern would attach a tolerance or a grade to a figure rather than simply enter it, and the
  Order would ask leave before stating a number about somebody else's hulls.
- **01:50** — six standing, twelve under way, *recorded* and not explained. This is the line
  closest to another register, and the one that most needs the test: the Consortium is the
  language of instruments and would say the first two sentences almost as they stand. What
  refuses them is the third — the concern does not have a register in which a difference is
  filed and then nothing follows from it. It would cost the difference, or grade it, or write
  it down as an exposure. The court files it and stops.
- **02:40** — the shoving, and whose it is. The Directorate would put it in the passive and
  decline to say whose; a Knight would be courteous about the ceiling before stating it; and
  the Commune has no imperative mood to withdraw an array with.

None of the four could read a count aloud and leave it sitting, which is what §3 gives the
court as its characteristic move and what all four lines are built on.

**Six and twelve are the Light Scout's own figures** (§3), not a second set invented here, and
twenty is §4's ceiling. A line that stated a number this simulation does not produce would be
the court getting a fact about its own room wrong, in the one register whose entire authority
is that everybody afterwards agrees what was said.

### The delegations take station

**04:00 — what the flight can sign for**

> The court has asked for a name. If the contact log gives only a bearing, whose name can
> the flight sign for?

The four opening lines are over. This is the first question of the exchange, not another
order. A bearing can go unnamed even when other hulls are tracked. The flight has the same
question to answer as Drenn, without the means to answer it for her.

### Plain lines in the panel

The glosses described above, verbatim, so that the literal transcribes them from here as it
does the readings (#1883):

| Row | Gloss |
| --- | --- |
| `station` | Select one of your 4 Light Scouts and listen under the arch until it falls. |
| `station`, from the fall | Move a Light Scout within 400 m of each Harvester; Tender One loads at T+11:20. |
| `station`, from the first load | The service lock is the only way north. |
| `silence` | Keep scouts under SIG 20 in Orders (dives go over); the top bar includes tenders. |
| `silence`, while the debt runs | An escort dived — following the floor down is a dive. The debt pays itself off. |
| `tender-one` | Order Tender One and an escort within 400 m to the Concourse together, through the service lock. |
| `tender-two` | The same for Tender Two: order it and an escort within 400 m to the Concourse together, through the service lock. |

The dome's complaint (§8) has a line of its own under the rows, for a player who cannot hear it
([ui-ux.md](ui-ux.md) §10.5):

| From | Line |
| --- | --- |
| 19:00 | The dome is groaning. It falls at T+20:00. |
| 19:20 | The dome groans louder. It falls at T+20:00. |
| 19:40 | The dome is giving way. It falls at T+20:00. |

---

## 13. Scaffold Status

What is built against this document, so nobody re-implements what exists or assumes what does
not.

| Requirement | Status |
| --- | --- |
| The map, its seven regions, the roofed service lock | Implemented (#190) |
| The arch closing at the transit, making the lock the only way out | Implemented (#197) — two `ground` beats at 10:40: the span goes solid across the map's width and the lock is cut straight back through it. A flood-fill test asserts that removing the lock leaves no route north at all |
| The arch itself, standing over the flight until it falls | Implemented (#2265) — Sorrowgate's public landmark, drawn in the state its cells give: whole until the 10:40 `ground` beat turns them to rock, then the ruin. The travel from the campaign board stands a still copy, always whole. It is dressing, which the simulation never reads ([sorrowgate-arch-study.md](sorrowgate-arch-study.md) §7) |
| The flight, admitted weapons-cold, PR-2 | Implemented (#190) |
| Every party admitted weapons-cold | Implemented (#190) |
| The silence order — ceiling, array, silence-debt | Implemented (#190) |
| The beat schedule, including Drenn's ping and the transit | Implemented (#190) |
| Objectives, results, and the failure at adjournment | Implemented (#190) |
| The briefing and the objective readings | Implemented (#190) |
| The arch and the Concourse named on the chart, and the station's countdown | Implemented (#1611) — two named markers, drawn while a row that names them is open, and the station row counting down to 10:40 ([ui-ux.md](ui-ux.md) §10.5) |
| The way north: the flight keeping the freight's pace, a tender's ears on the chart, the service lock named | Implemented (#1594) — a hull sent in one move with a tender takes the tender's speed while that order stands; each tender's 400 m ring is drawn from its load, cyan while escorted and magenta while held; the lock is a named marker each tender row names as its way |
| The court's four lines in the opening window | **Built** (#726) — four `say` beats at 00:20, 01:00, 01:50 and 02:40, authored in §12 and transcribed by the literal, in the court's register and signed by Halloran, who until now spoke only in the briefing. They name no control, for the two reasons §9 gives, and they are `say` beats and nothing else, so no objective and no conditional beat keys on one. `missionRuntime.test.ts` plays the mission and asserts all four arrive at their minute, that the four in the water still arrive at theirs, and that a run which ignores every one of them still resolves on §8's terms |
| The four voices in the water | **Built** (#381) — the `say` beat carries speaker and line to the mission log beside the orders panel at the times §12 gives, and the mix now hails each on the speech bus [audio-direction.md](audio-direction.md) §13 owns: 600 ms of signature in the speaker's register's material, then a murmur bed for the reading. The four are four registers by construction — Kalliso in the Order's note at 06:20, Drenn in the concern's beat at 08:59, Sende in the cohorts' ticks at 09:20, Teel in the plateaus' breath at 10:40 — and `missionRuntime.test.ts` plays the mission and asserts they arrive as four different voices. Under the silence order the hail whispers (−6 dB, the top octave gone, the bed half as long) and never mutes; the log stays the caption, so a player with their eyes on the water now hears that somebody spoke and which of the four it was. Under the cast (#403) Kalliso and Teel are signed — the Order's own note at a soldier's pace, and the warden's breath — and Drenn and Sende, who have no entry in [characters.md](characters.md), speak as the grid and as those below: still four registers, and now four speakers |
| Ghost markers as a taught system | **Not taught here, and [campaign.md](campaign.md) §3 now says so.** §10's fourth beat was written for a fading twenty-second trail; measured, the colossus holds Tier 4 from 09:00 to the adjournment in every drive — passive, escorted, and escorted-with-the-climb — because SIG 100 through PF 1.6 stays four times over threshold even across the thermocline. §10 row 4 has been rewritten to what the phase does teach. Whether the lesson moves to another mission or the colossus is made quieter is a campaign-level decision, not this document's |
| The wounded dome's complaint, 19:00 to the close | **Built** (#2232) — three `complaint` beats twenty seconds apart, voiced by the mix and printed in the orders panel. `missionRuntime.test.ts` plays the mission and asserts each at its time and none after the close |
| Mid-match Coral Ruins state change | Built, and spent by three other missions; not relied on here ([environments.md](environments.md)) |
| Campaign progression, and recording that the prologue was played | Built (#371) — the prologue is still replayable, and the shell now knows whether it has been played ([campaign.md](campaign.md) §11) |

---

## Related

- [Tutorial walkthrough](screenshots/issue-2480/README.md) — the listening gap, the escort order and the count
- **[campaign.md](campaign.md)** — §3, which this specifies, and §10, whose exception this is
- **[culture.md](culture.md)** — §3, the court's register, and the silence-debt this mission is built on
- **[characters.md](characters.md)** — Halloran, Teel, Kalliso
- **[systems-echo.md](systems-echo.md)** — SIG, tiers, ghost markers, and the ping's price
- **[systems-depth.md](systems-depth.md)** — the thermocline the court hides under, and the pressure floor the refit sets
- **[bestiary.md](bestiary.md)** — the Sounder, which answers pings and ignores you
- **[audio-direction.md](audio-direction.md)** — the calling voice, and what deafness sounds like
- **[maps.md](maps.md)** — Map Type 5, the archetype the gate is cut from
- **[glossary.md](glossary.md)** — mission, objective, briefing, silence order
