# Audio Direction — The Mix Is the Fog of War

> [systems-echo.md](systems-echo.md) §9 states it as a requirement: *"Audio mix is the primary channel. A Tier-1 contact should be heard before it is seen."* This document is that requirement, specified.

**Glossary:** See [Glossary](glossary.md) for authoritative term definitions (SIG, PF, HYD, PR, Resolution Tiers, Active Sonar, Silent Running, Echo Marks).

---

## 1. Premise

In most games audio is confirmation — the explosion you already saw. Here it is **delivery**. The Echo Layer resolves what each player is allowed to know ([systems-echo.md](systems-echo.md) §4), and the mix is the first place that knowledge arrives. Muting the game does not make it prettier and harder; it makes it a different, worse game, and the design accepts that trade openly by requiring a full visual mirror for accessibility (§11).

Three laws govern everything below.

1. **Audio leads.** A detection is audible before it is visible, and where one tick brings several, the one worth most is (§2).
2. **Fidelity is honest.** The mix may never sound more certain than the server is. A directionless contact must not be pannable, because panning is a claim about bearing.
3. **Your own noise is audible to you.** Players must *hear* themselves being loud, not read it off a meter and take it on trust.

---

## 2. The Precedence Law

The Echo Layer ticks at **5 Hz** ([tech-stack.md](tech-stack.md)), so a detection can be up to 200 ms old before the client ever learns about it. Within a tick, the ear must beat the eye:

| Event | Timing, relative to snapshot applied |
| --- | --- |
| Contact voice onset, the first of a tick's | ≤ 30 ms |
| Minimap mark begins to fade in | ≥ 150 ms |
| Minimap mark reaches full opacity | ≥ 400 ms |
| World-space contact mark begins to fade in | ≥ 250 ms |

The fade-in is not decoration; it is the budget that keeps the precedence law true on every machine. A mark that pops instantly races the audio device's own output latency and will sometimes win.

**Several arrivals are said in turn** (#2229). A ping, or a match's first snapshot, resolves everything on one tick, and struck together seven contacts were one blow, louder than the exposure strike that §5 keeps for the loudest thing in the game. So the one worth most is heard inside the 30 ms and the rest follow 50 ms apart.

That bends the first law for a crowd, and this is how far. The fourth is heard as its minimap mark begins to show and the eighth as that mark is nearly full, and a ninth on that tick is seen and not heard while the eight are news, because the bus holds eight (§12). In counted skirmishes three or four first detections in a hundred are heard after their mark has begun. As many again come while the bus is full of other news, and are said when a voice comes free, within two and a half seconds. The other way out was to hold a crowd's marks back for its thumps, and every one of them would have been known later for it.

**Failure mode this prevents:** if the eye leads, players stop listening within one match, the mix becomes ambience, and the Echo Layer degrades into a conventional fog-of-war with a nice soundtrack.

---

## 3. Sonifying the Resolution Tiers

Each tier gets a **voice** — a looping or one-shot sound bound to that contact, eight contacts at a time by §12's order, and kept through the 20 s ghost decay ([systems-echo.md](systems-echo.md) §4) unless something worth more wants it. A fixture's is let go sooner ("Decay", below).

| Tier | Sound | Spatialisation | What it must never do |
| --- | --- | --- | --- |
| **1 — Contact** | A low pressure-thump, 40–90 Hz, irregular period 1.2–2.5 s | **None.** Dead centre, no distance attenuation | Pan. Change pitch with range. Sound like a specific thing |
| **2 — Bearing** | Thump plus a filtered wash, and the tail of the water it is in (§9) | Panned to bearing; low-pass and level track distance | Carry class information in its timbre |
| **3 — Classification** | Drive signature of the unit's family (§8), still lightly veiled | Full azimuth, distance-filtered | Reveal health or exact position |
| **4 — Track** | Full drive loop, cavitation detail, and a single short lock tone on acquisition | Full azimuth and distance, matched to the rendered position | Sustain the lock tone — it fires once |

### A thump is an event

The voice of Tier 1 and Tier 2 is a thump with water either side of it: under half a second of pressure, and next to nothing of it until the next one. It was built as a tone, held for as long as the contact was tracked and wobbling by 3 dB, and seven of those are a chord of hum. *Hum* is the word the mix was reported in, three times (#663, #2229).

The wait to the next is drawn, by each contact for itself. Worked out from the clock, as it was, a train came to repeat itself every eight thumps and every contact came to the same round, so that a third of all pairs took strict turns for minutes on end, like the two halves of one machine (#2229). That is a beat, and a beat is the Consortium's (§8).

With §8's families switched off, which is how the game ships, the same thump carries every tier, a little higher from Tier 2 up, and what tells the tiers apart is the water in front of it. Tier 2 adds the wash, and with it the tail of the water it is in (§9, "The tails"). Tier 3 lifts half the veil off them and Tier 4 the rest. From Tier 2 up, where the server sent a range, the low-pass comes down with distance as well as the level, and stops above the thump's own partials: a contact a small speaker can no longer find is not further off, it is gone. From Tier 3 up, where it sent a depth, the low-pass comes down for a contact across the thermocline too (§9, "Crossing the layer").

**The lock is one event, on the screen and in the ear.** The tone and the acquisition brackets ([ui-ux.md](ui-ux.md) §11) are timed by one rule. A track is acquired when it is first held at Tier 4, and again only after ten seconds without it, since a contact at the edge of the tier crosses it for as long as it is there. Found by the player's own ping, both wait for its echo (§5), and a contact the water has lost by then gets neither: a lock says that this became exact, and of a hull already gone it would be the mix sounding surer than the server is (§1). A place's own sound is never acquired, however well it is held: it is where the orders send the player and nobody to shoot, and brackets closing on the middle of its ring would draw it as a target again ([ui-ux.md](ui-ux.md) §10.5, #2567). The tone is no part of the contact's voice, because not every track has one (§12).

### News

A contact is **news** when it is first heard, when it is resolved further than it ever has been, and when it is heard again after ten seconds of fading. So is a creature that has turned (below). It stays news for two and a half. News takes a voice from something else (§12), and speaks at once.

The first and the last of those are the contact **arriving**. An arrival is also what the score, the water and a line give way to (§10, §13), and what is struck harder, the first of several for all of them (§2). A contact made out better is one the player already has, and what is new about it is in its own voice: the wash, the veil lifting, the lock.

**A contact that is no longer news stands back 5 dB** (#2229). What an arrival has to be heard over is not the water or the score but the other contacts. Range alone puts six decibels between two of them, so struck three harder a new one would still be under something the player has known for minutes, half of the time, and a mix like that is a knocking that never stops and never says anything new. Stood back, it is one in nine. Going quiet brings them all forward again with the water (§4): that is what it is for.

Being *tracked* is not news, and three rules had treated it as though it were. A skirmish tracks some twenty contacts from its first minutes to its last, most of them creatures, so whatever gave way for as long as one was tracked had given way for good: counted, the score was 20 dB down, the water 10 and the crew 5 in 99 ticks of every hundred (#2229). Nor is being made out better an arrival. More than half the news in a match is that, and with the water giving way to all of it the water was down for two thirds of one. For arrivals it is under half.

### A creature that has turned

**A classified creature that is after something thumps more than twice as often** (#2235, [bestiary.md](bestiary.md) §3): every 0.6 to 1.1 s, still drawn, where nothing else waits under 1.2. So two thumps are enough to tell, and it is no beat (§8). It goes on for as long as the creature is after something, and the last of it is the last snapshot that said so: an echo of one slows like any other.

**The turn is news, and not an arrival.** It takes a voice, speaks at once and is heard in full for two and a half seconds, and nothing gives way to it, since the player has that contact already. It is news once a turn, by the bestiary's rule for what one is. A creature that lets go and takes hold again inside that rule is no news, and still thumps at once, or 0.6 s after its last thump if that is later, because its mark on the chart comes up again and §2 has the ear first. The mark waits out that 0.6 s. With §8's families on the mark can still lead: the swell may be 3.4 s off, and there is no room to hurry it (§8.1).

It says what the creature is *doing*, so it sounds with §8's families off too. With them on, the family's own swell quickens instead (§8.1), and sounds at once when a roused creature is news, for its turn or for either of the other reasons one already known can be. It never says whom it heard, and neither does its log row.

### Panning is information

This is the rule the whole section exists to protect. Stereo position is the player's ear reporting a bearing, and at Tier 1 the server has not given them one. A Tier-1 voice is therefore **mono, centred, and level-locked**, and it is the only thing in the water with that treatment: the water itself, the noise in the residue, the crystal and the score all have width (§6, §9, §10), and what else stands in the middle is aboard, your own hull and the channel (§4, §13). That is what makes it instantly identifiable as *"something is out there and I do not know where."*

**The ear faces the way the camera faces.** The right ear is the screen's right, not world east, so a sound is heard on the side its contact, flash or line is drawn, however the camera is turned ([free-camera.md](free-camera.md) §4). Every pan in the mix used to be measured from world east, which matched the screen only with the camera facing the top of the map: turned round, a contact drawn on the left sounded on the right (#1324).

**A sound is placed by how far across the picture it is drawn**, and not merely by which side. The ear is over the camera's focus, raised by a third of the camera's distance from it. On the ground, where it used to be, a direction is all or nothing: the contact a player had just centred was hard in one ear, and five metres across the middle of the screen swung it to the other (#2229). A contact, its tail, its echo and its lock are placed by the one rule, and an echo and a lock are moved with the contact until they sound, so they are never in two places: a player who has just pinged looks round while the answers come in.

**In flight the ear is the eye**, so how far above or below it a sound is counts as well. Flight is still a development study ([free-camera.md](free-camera.md), "Opt-in six-degree flight"). A mine or a charge going off is at its own depth, and a corridor at its nodes'. A vent and a storm have none on the wire, and are on the ground, where their rings are drawn. Each of those was once taken to be level with the eye, and one almost straight below was hard in one ear (#2524). A Tier 2 contact has earned no depth, and is panned to its bearing, level with the eye.

### Decay

Ghost markers decay over 20 s. Their voices decay with them: level falls on the same curve as marker alpha, and the loop's period lengthens by up to 40% so a fading contact audibly slows rather than simply thinning. Contacts refreshed by a new detection snap back to full level in 80 ms — the return of a sound that was dying is itself a warning.

**What the server names as nothing is let go between strikes** (#2236). A pump housing, a struck tap and a sounding are fixtures of a mission: at Tier 3 they resolve to no hull, no creature and no ordnance. Their rhythm is the news they carry, and the rhythm stopping is the warning ([mission-thin-water.md](mission-thin-water.md) §7). On the curve above, a machine heard for one second in five fell under 2 dB between strikes and took twenty seconds to go once it had stopped. So from Tier 3 up such a contact thumps when it is heard, goes on thumping at its tier's irregular wait for as long as it is, and falls silent within a second of the last snapshot that held it, its tail apart (§9). The chart keeps its ghost for the 20 s as before, and the marker comes back to full on each strike. One at the edge of hearing, coming and going several times a second, still waits 1.2 s from one thump to the next, as any contact does. An arrival waiting its turn behind four or more others (§2) is let go unsaid if its strike has ended by then, and is heard on the next.

Hulls and creatures keep the decay: theirs is a sound that was lost, and a fixture's is one that ended. Below Tier 3 nothing has been named, so a fixture there decays like anything else. The interval is the machine's own, sent by the server, and no mechanism of the mix (§8.1).

**A picture that stops is let go.** The mix hears contacts only on a snapshot, and a voice stops only on one that leaves its contact out or gives its voice to another, so when the picture ends — the match is over, or the signal is lost — every contact voice fades out as a contact leaving does, the echoes and locks still to come are let go, and the residue beds begin §6's slow fade, rather than holding their last level. The plant, the Lid, a vent working up, a storm on a hull, a held tone and the score go with them. All six follow the fleet, no snapshot is coming to say what it is doing, and a plant held at full under the result card is the mix sounding surer than the server is (#2229). What is left is the water. A snapshot follows every mission's result, the deciding tick's: the chart draws it, and the mix lets it go, but for one thing. A tone held to its end can be what decides a mission, as the last of a tuning's six does, and the crystal's reply to it (§4) is heard over the card: the hold is finished, and nothing later can make that untrue. A skirmish's result follows its last snapshot instead, at most a fifth of a second after the Bastion fell, so the loss that decided the match is heard and rings out over the card (#2233). The chart's ghosts fade on their own clock, for up to 20 s, so the screen says more than the ear for that time and never less, which is the direction §11 allows. A reconnection's first snapshot brings back every live contact the chart still tracks, in turn (§2), and none of its ghosts: an echo is the end of a sound, and one with no voice of its own would be a contact announced on leaving. A rematch's first is heard as the new match's (#1326). Tuned water (§9) is narrowed rather than let go: the crystal and the player's own corridor stay true with nothing ticking, so they keep sounding, and a corridor read off tracked Spires drops with the picture, since its tracks fade off the chart (#1332).

---

## 4. Your Own Loudness

The SIG meter ([ui-ux.md](ui-ux.md) §3) is the readout. The **self-noise bed** is the feeling.

| Your peak SIG | Self-noise bed | Effect on the rest of the mix |
| --- | --- | --- |
| 0–15 | Hull creak, distant water movement | World bus open, contacts clearly audible |
| 16–40 | Drive hum enters, low harmonic | Neutral |
| 41–65 | Machinery layer, rhythmic | World bus −3 dB: you are starting to drown yourself out |
| 66–100 | Full plant noise, cavitation, structural rattle | World bus −8 dB, contact band partially masked |

**Being loud makes you deaf.** This is not a simulated hydrophone limitation applied to detection maths — detection is unaffected — it is a mix behaviour that makes the cost of noise felt before it is understood. A player at SIG 80 is, correctly, having trouble hearing.

Each row is made of what it names, so a player hears which band they are in and not only how loud they are. The creaks stop when anything starts, the drive's tone is absent below 16 because it *enters*, and the machinery's strokes, the cavitation and the rattle each arrive with their row (#2229).

**The last two rows are climbed into.** What each names is what it comes to, at SIG 55 and at SIG 85. At its edge it is the row before it, with the machinery's strokes in it or the first of the cavitation. Those are the two edges a fleet stands on with no fight on and nobody meaning it to. A harvester sails at 40 and cuts at 45, and a Consortium fleet is at 64 with a Caisson in it and at 68 while a harvester cuts at Overburden. Stepped over, the whole mix rose and fell by 4 to 6 dB with either, every few seconds (#2229). The strokes, the water and the label still turn at the edge.

**A band is entered at once and left after a second and a half.** SIG is a maximum over a fleet that starts, stops and fires, so it stands on an edge as often as inside a band, and the plant, the water and the score changed with it up to five times a second. The HUD's label keeps to the number. Inside a band the plant is let go of at 3 SIG a second, and a band that is dropped into is entered at its top. A gun is twenty or so of SIG for two seconds, and followed down as fast as up, every shot of a fleet idling in full plant would lift the whole mix by nearly 4 dB and let it drop again.

Silent Running inverts it: the plant drops to **−18 dB** over 600 ms, 19 dB under full plant and 3 under a hull at rest, and the world bus opens **+6 dB**. The contacts the player already knows come forward with it (§3, "News"). The world gets louder because you got quieter, and the first time a player toggles it the map audibly fills with things that were always there (§9, "The water itself"). That moment is the sales pitch for the entire system.

**A hull going quiet is heard whatever the rest are doing** (#2229). The inversion belongs to a force that is quiet all together, so that the plant, the HUD and the score agree about it, and in eighty thousand counted ticks of skirmish that never once happened: something is always harvesting. So one hull going quiet swells the world bus by the same 6 dB for three seconds and brings the known contacts forward with it, and then the mix agrees with the HUD again. A contact that arrives meanwhile is heard over the open water and does not shut it. The swell is heard once for each order, and when the hull has gone quiet rather than when it is told to: with a shot still ringing it is as loud as it was.

**Quiet is running silent, or having no drive on at all, and being quiet in it.** Cutting the drive ends the silent running, and a fleet that went that step further used to hear the ocean close. But neither posture hushes a hull that is loud for another reason: a stopped one still fires, sings and dives ([systems-echo.md](systems-echo.md) §6). So a force in either that reads over the table's first row is mixed, scored and labelled as what it reads. The mix waits about four and a half seconds before it is silent again, which is longer than the slowest gun is quiet between two shots, or a gunfight between stopped hulls would shut the sea and open it with every shot. An order ends the wait.

### The Lid — sour exposure

The self bus carries one more fact about your own force, and it is not loudness at all. A hull above 150 m is in the sour water the Salinity Collapse left behind: twenty seconds of grace, then unhealable bleed until it dives back under ([systems-depth.md](systems-depth.md) §2). It is here because the self bus is where facts about *your own* force live — the Lid is not the interface talking, and it is not a detection.

It is three sounds because the mechanic is three states, and the split matters more than the timbres do.

| State | What the mix does | Why |
| --- | --- | --- |
| **Souring** — the grace running | A thin, dry, upper-mid texture ramped in over ~1 s, level rising with the grace **spent** | State, not news. Drifting up into the Lid is heard as the mix changing, not as an alert, and the rise *is* the countdown |
| **The bite** — the grace expiring | One short descending figure on the self rung, 1.5 s | News, and the only transient the Lid gets while the hull lives. It is the moment the ledger opens |
| **Bleeding** — the grace gone | The same texture at full level, pulsing at 0.6 Hz | State again. A pulse rather than a tone, because a bleed is being *paid* — but a soft attack, so it never reads as a fresh event |

**The souring texture claims no precedence rung.** It is bed, and a bed that ducked the contact bus would make the Lid deafen you — the bands above already own "being loud makes you deaf", and sour exposure is not loudness. The player in the Lid is bleeding, not deaf. Only the bite ducks, and it ducks on the ordinary `self` rung, below the exposure strike: being lit is still the loudest thing that can happen to you.

**§11 is already half paid, and the bite pays the rest.** The screen has carried the Lid since Phase 4 — the ribbon's threat hatch, the card's grace countdown, the `SOUR — BLEEDING` line — so the *states* have their visual equivalents. What had none was the moment, and a player looking at a different hull's card would never have learned it happened. The bite therefore writes an own-force row into the contact log ([ui-ux.md](ui-ux.md) §10) naming the hull, exactly as a blow on the plating does. The ear gets one sound for a simultaneous crossing, as with every cue of the player's own (§5), and the log gets a row per hull — see the paragraph below for why.

**It keys to the worst hull in the fleet, like the bed keys to fleet SIG.** Twelve stacked textures would be mud, and the question the bed answers is "is my force in the sour", not "how is hull seven". The bite is per hull, because losing a *particular* hull's grace is news about that hull — but several hulls crossing on the same Echo tick sound once. Six copies of one sound at one instant is not six pieces of news; it is one piece of news at six times the amplitude, which would spend the headroom §12 reserves for exposure.

### How it relates to the crush cue

**There is no crush cue.** `Damaged` fires for violence only and excludes attrition explicitly (§12), so the bottom of the column is silent until it has taken a hull ("A loss", below) — and sour exposure is therefore the first attrition the mix has ever voiced. That makes this section a reservation as much as a decision.

If crush is ever given a voice, it **may not be this one**, and not a variant of it. The two share a ledger and nothing else: they are opposite instructions. Crush says *rise*; sour says *dive*. A cue the player cannot resolve into a direction is worse than silence, because it spends their attention and then declines to say what for — and a hull that answers a crush cue by rising into the Lid has been actively misled by the mix.

So the register is claimed here: **sour descends** — the bite falls, the texture is thin and high and asks to be got away from downward. A crush cue must **rise**, and must live in the low band the hull already occupies, where the sour texture deliberately does not go. Neither may be built from the other's material.

### A loss

A hull or a building of the player's that is gone is the largest thing that can happen to their own force, and the mix said nothing of it (#2233). In nine counted matches 592 were lost. 545 of them went on a hit whose knock the fight had already spent, and 27 on no hit at all: the deep took them, or an eruption did.

**It is a hull breaking up.** Seven bulkheads fold one after another in a little over a second, each a run of small creases and then a large one, through steel that rings for a moment after it, and the air goes out. It is several breaks where a blow is one knock, and nothing in it holds. No two of the breaks fold alike and no two losses do. It is as much the tearing as the ringing: nearly all tearing, as it first was, its creases are blunt and it comes near to static, and all ringing it comes near to a drum. It stands between a blow and a broken silence in level as a rule (§12), and is an own cue like either (§13). It is not panned, for the blow's reason: the log and the scope say which it was, and where.

**It neither falls nor rises.** Falling says *dive*, rising is owed to *rise*, and about a hull that is gone there is nothing left to do. So its breaks are out of order, high and low, and end where they began, and no pitch in it slides. It is not the crush cue the section above reserves. That would be a warning, and this is a death.

**What the deep takes is heard when it has taken it.** The bleeding makes no sound, still, and three missions are built on that ([mission-deep-furrow.md](mission-deep-furrow.md), [mission-radicals.md](mission-radicals.md) and [mission-second-seeding.md](mission-second-seeding.md), §8 in each): a cost being paid has no moment to announce. The end of it has one, and it is the same as any other hull's.

**One sound, whatever took it and however many went.** A Freighter takes its hold down with it on one tick, and a fight being lost loses hulls seconds apart, so a second loss inside the first's second and a half is the first one still (§5). The log has a row for each, and says what took it where the player may be told ([ui-ux.md](ui-ux.md) §5). A sound for each cause would be five to learn, for news that has no answer.

### Your own charge going off

A mine or a depth charge of the player's goes off at SIG 90 or 85, where a ping is 95, and the mix said nothing of it (#2512). It is seen ([art-direction.md](art-direction.md#ui-fx)), and the log has a row for it that goes to where it was ([ui-ux.md](ui-ux.md) §5).

**It is a crack, and then the gas.** The crack is over in a tenth of a second. Under it the water is thrown back, and falls in on the gas and is thrown back again: two softer thuds, 0.55 and 0.95 s after the crack, when the gas in the picture falls in. Then what is left of it goes up in bubbles. The three do not keep time, since a beat is the Consortium's (§8), and no part of them slides, since falling is the Lid's *dive* and rising is owed to *rise*.

| Where it goes off | What the mix does | Why |
| --- | --- | --- |
| **Beside the ear** | Whole, on its side of the picture. It stands under a broken silence and over a blow | News, and the player's own: they laid it |
| **Farther off** | On its side still, and duller: the crack goes first and the thuds last. It is never under half of what it is beside the ear | It is told wherever it is, because a mine has gone off somewhere the player is not looking more often than not |

**It says that one went off, and where.** What it hit is the target's to say, on the health bar of a contact held at Track ([ui-ux.md](ui-ux.md) §4). A torpedo's end has no sound, because its launcher is never told what it found ([systems-combat.md](systems-combat.md) §5).

**A field is one sound for each moment of it.** Those that go off on one tick are one bang, the nearest's, and another is not begun inside 0.3 s of the last: the ones between are in the next. The first is with the picture. One that begins within 1.1 s of the last strays from its snapshot by up to 0.15 s, as the player's guns do (§5), or a field going off was an exact beat too. Struck once for each, twelve charges on one tick came to 10 dB over the one, and over the exposure strike, which nothing may be (§12).

### The bells of a convocation

A plateau's bells are own noise, and own noise is no contact, so in [mission-convocation.md](mission-convocation.md) the player who rang them heard none (#2464). The server says which of the player's rows rang and what for, and one bell is struck for each.

| What rang | What the mix does |
| --- | --- |
| **The opening**, off-tide | One stroke |
| **A walk that has returned altered** | One for each row that had turned, in the order they turned, half to three quarters of a second apart. Five rows is five strokes, and how many there are is what it cost |
| **The act** | Every bell at once, and more than one bell: 3 dB over it, and not seven times it (§5) |

**Every bell is the same bell**, on one note with a minor third over it, and it dies away in about two seconds. The rows are not told apart by pitch: a run of falling notes is the Lid's *dive* and a rising one is owed to *rise*. They stand on their own sides of the picture, each where its row is drawn as its turn comes, since the player looks round while a toll goes on (§3), and duller the farther off, never under half of what one is beside the ear. The waits are drawn, since a beat is the Consortium's (§8).

**It is told and not worked out.** The log has a row with the count in it and what it was for ([ui-ux.md](ui-ux.md) §5). It says nothing of the hull that stalled the walk.

### A held tone

A hull taking a sounding holds one tone for twenty seconds, thirty or sixty, and a broken hold starts again from nothing ([mission-aptitude.md](mission-aptitude.md) §4). Seven missions ask for one or forbid it, and the mix played it as plant noise, because all it was told was the SIG (#2465). The server now says which hull is holding, for how long, and how each hold ended.

| State | What the mix does | Why |
| --- | --- | --- |
| **Holding** | One tone in place of that hull's plant. It starts with the hold and swells by 4 dB as it goes | State. The swell is the countdown, as the vent's is |
| **Broken** | It is cut off, on the snapshot the hold breaks on | News. A tone interrupted is a tone not played |
| **Held** | It rings off over about a second and a half | News, and the opposite of being cut off |
| **The reply**, where what was sounded is crystal | Nine tenths of a second after, the same notes come back higher and softer, and die away in about three seconds | The crystal answering in its own time, a beat behind |

**It is a fifth**, 220 Hz and 330, with 440, 660 and 880 over them. Those are the notes crystal country already rings on, an octave or two down (§9, "Tuned water"), so a tone played there is in tune with the ground. It does not slide, since falling is the Lid's *dive* and rising is owed to *rise*, and it has no pulse, since a beat is the Consortium's (§8). Its middle is still and a fainter copy at each side wanders by four cents, which keeps it from being an alarm.

**A name has an interval of its own** (#2571). The Order plays over each of its dead the interval the name resolves to, and the same one again where the name repeats ([mission-nineteen.md](mission-nineteen.md) §6). So a mission may say which interval a sounding is, and the server says it with the hold. There are five: the third, the fourth, the fifth, the sixth and the octave, 5:4, 4:3, 3:2, 5:3 and 2:1. The lower note is 220 Hz in every one, with 440 and 880 over it, and the upper is what moves, with an octave of its own. Nothing else about them differs, their loudness included. A sounding whose mission says nothing is the fifth.

**It is as loud as the hold is.** At SIG 80 it ends as loud as the full plant it stands for, and it is 0.15 dB more or less for each SIG either way. The Second Chord's, at SIG 100, is 3 dB over a tuning's, and a sowing's, at 45, is 5 dB under one. It stands back for a strike or a ping as the plant does (§13), and it deafens as any SIG does: only the plant's place is taken, and the table above still sets the water.

**The rest of the fleet keeps its plant.** The bed follows the loudest hull that is not holding, and does not creak under a tone. Several hulls holding are one tone, as loud as the loudest, and it is cut off and comes in again when one of theirs breaks.

**Two names are two tones** (#2571). Names held side by side are still heard one at a time, and it is the loudest that is heard, which at one SIG is the one nearest its end. All of them at once would be a chord, and no name resolves to one. But the one that is heard stops when its own hull does, whoever still holds another: it rings off if it was finished, and is cut off if it broke or the hull was lost. The next comes in at once, over the ringing if there is any. After a break it waits for a short gap. So does a name that follows the last on its own surname, begun already or not, or two Tessalys would run together into one long tone, where the Order plays a tone for each. What it costs is that a name begun beside another is heard only for what is left of it, and one begun on the same tick not at all. Nor is a break heard of a name that was not: that is the log's to tell, and the name that is heard goes on.

**Only crystal answers.** The server looks at the ground the sounding is aimed at. A tuning's formations and a survey's faces stand in Resonance Field, and they reply. The Rest is a trench with names in it ([mission-nineteen.md](mission-nineteen.md)), a furrow is bare rock, and the Second Chord is aimed at the Mouth, whose reply is not shown ([mission-second-chord.md](mission-second-chord.md) §6). After those there is the ringing off, and then the water.

### An eruption

A vent takes hull from whatever stands over it, and gives twenty-five seconds' warning first ([hazards.md](hazards.md) §1). The warning was to the eye alone: a ring closing on a part of the chart the player may not be looking at (#2234). In three counted matches on the Ventfront Divide, vents took twelve hulls. Of 336 warnings, one for each commander each time, 75 were to a commander with a hull in the ring, and 40 of those still had one there when it went off.

| State | What the mix does | Why |
| --- | --- | --- |
| **A vent waking under a hull** | The **stir**: water coming to the boil, a few bubbles and then all of them, swelling by 9 dB as the ring closes. It is heard on the side the vent is, and stops when the hull is clear | State. The swell *is* the countdown, and the silence is the all-clear |
| **The first of it** | A breath of bubbles together, which the water stands back for, and again when none of the hulls left there has been named | News, and the only news here with something to be done about it |
| **The burst, under a hull** | The ground going up, whole, wherever the player is looking, and the stir at its height until the vent subsides | News, and then state: the hull is in it |
| **The burst, near the ear** | The same through the water: 6 dB down beside it, in Silent Running too, then softer and darker with distance and gone by 2,000 m. A fleet at full plant does not hear it | Weather. Nobody of the player's is in it |

**It swells and does not rise.** A crush cue is owed the rising gesture (above), so what grows is how much of it there is, and never how high it is. No part of the stir or of the burst slides. Nor is it a tune: every bubble rings at a pitch of its own, because at a few fixed ones a warning was twenty-five seconds of notes in no order. Nor does it keep time: a beat is the Consortium's (§8), and one that quickened would be a fuse, which is a machine.

**It is the hull that is told of, and not the vent.** A vent wakes every minute and a half, which was about 28 warnings a match for each commander counted. One is the player's business when they have a hull over it, and nothing else of theirs counts: a building cannot leave, and a deck's craft is not theirs to move. What a vent takes of either is a loss like any other, or the carrier's to build again.

**One vent is heard at a time, and it is the one last told of.** So with hulls over two of them each row in the log has its breath or its burst, on its own side. The stir stays with that vent until there is news of another or its hulls are clear. But one that subsides gives way to one that does not, once any breath of its own is over, because the stir would go quiet with it, and quiet is the all-clear. It was the one going off first until #2491, and a hull that sailed over the later one had a row and no sound. Two told of on one snapshot are one breath, from the one going off sooner, and two that go off on one are one burst. One that wakes as another goes off is the one that breathes, because the other has its burst.

**It follows the phase the snapshot carries** and keeps no clock of its own. A Knight is told six seconds early ([hazards.md](hazards.md) §1), so the stir is theirs for thirty-one.

### A storm

A resonance storm takes hull too ([hazards.md](hazards.md) §5): 12 a second for thirty seconds and half that for eight more, which is 408, and a harvester has 300. It gathers for twelve seconds first, and only the eye was told (#2262). The rules are the vent's: hulls only, state while one is in the ring, one breath of it as news, and silence as the all-clear. The sound is not, because the answer differs. An eruption is over in four seconds, and a hull too late to leave has only to live through it. A storm goes on taking hull for as long as one stays, so leaving late is still worth doing.

| State | What the mix does | Why |
| --- | --- | --- |
| **A storm gathering on a hull** | **Arcs**: short runs of dry snaps, apart from one another, and nearly four times as many of them by the end of the twelve seconds. Heard on the side the storm is, until the hull is clear | State, and the countdown |
| **The first of it, and its setting in** | A breath of arcs together, which the water stands back for, and again when none of the hulls left there has been named | News |
| **The storm standing** | The same arcs with a torn sheet of noise filling the gaps, at **one level** for all thirty seconds | State. There is no gap to wait for |
| **The storm subsiding** | The sheet goes and the arcs draw apart, and the last of them stops when the storm does | It still takes hull, so it is still heard |

**It strikes as often as it is seen to.** The lightning in the water reads the same number, 1.6 arcs a second as the storm starts to gather and 6 once it stands ([art-direction.md](art-direction.md#a-storm), #2643). The moments are not shared: the mix throws its snaps by chance, so that they keep no beat, and none is the sound of one bolt.

**It has no bang.** After a bang a player waits for it to be over. Nor does it swell once it stands, which would promise a top to it. The log says the rest: `caught in a storm — it lasts 38 s`.

**It is dry where the vent is wet**, and that is how the two are told apart: snaps with no ring to them from 620 Hz to 1,900, where a vent's bubbles ring between 230 and 850. Like the stir it neither rises nor falls, has no note and keeps no beat, for the reasons above. The Lid's texture is the other thing in that band, and it is narrow, even and has no snap in it.

**A storm with nobody in it is silent.** An eruption near the ear is heard as weather because it is an event. A storm with none of the player's hulls in it stays a place on the chart, and the ring says so.

**One storm is heard at a time, and it is the one last told of,** as with vents. Half a minute of one that stands would hide the whole warning of another. So each row in the log has its breath, on its own side, and the sound stays with that storm until there is news of another or its hulls are clear. Two told of on one snapshot are one breath (§5).

**No other hazard is voiced.** A current and a kelp bed take no hull.

---

## 5. Active Sonar

The ping is the game's signature decision ([systems-echo.md](systems-echo.md) §5) and it needs **three distinct audio events**, none of which may be confused for another.

- **Transmit** — a 1.5 s outgoing sweep, dry, loud, unmistakably *yours*. It is a commitment sound: it must feel like slamming a door.
- **Return** — echoes arriving over the following 3 s, ordered by range so near contacts return first. The player literally hears the sweep resolve the map. Each comes back when its *range* says, 0.6 s after the transmission for a contact alongside and 3 s for one at the edge of the reveal, whatever else was found: spread against the furthest, a lone contact answered at three seconds from 850 m and from 50 (#2229). Only what the ping found answers. A track still fading on the chart and gone from the water says nothing, which is usually what the ping was asking. In a **Resonance Field** the returns arrive from wrong bearings and one to three of them are false ([environments.md](environments.md)) — audibly wrong, so the terrain teaches its own rule. Both are *sent*, not synthesised: the server reports the scattered bearing and the phantom as contacts ([systems-echo.md](systems-echo.md) §3, "Scattered water"), so the mix renders them exactly as it renders a true return and has nothing to add.
- **Exposure** — what an *enemy* ping sounds like when it resolves you: a hard, close, panned strike, followed by a two-second tail. There is no visual equivalent that arrives sooner. **If you have been lit, you know.** The rest of the mix stands back for the first second of it and comes up through the tail: held down for both, there was a second with nothing in it, in the moment a player most needs to hear what is near (#2229). A hull is lit by the transmission's first pass, the pulse going out: one that sails into the radius later in the same ping is resolved by the pinger like any other but told nothing, since the pass on which it crosses the published radius would place the pinger (#1300).

What waits for an echo is the echo, and the lock that comes with it. The contact's own voice does not: it opens in its turn, as every contact's does (§2).

**A ping nobody ordered is not the player's ping.** A picket's own set goes round with nobody at the button ([systems-echo.md](systems-echo.md) §5), for as long as the picket lives, and the commander's cue for each would teach the commander to stop hearing their own. It has a small sound of its own, claims no rung and is not answered: what it finds is news like anything else. Which of the two a ping was, the server says (§12).

**An enemy who goes on pinging is not news each time** (#2229). The next ping of a contact that has lit the player within the last 45 s strikes 6 dB softer. A picket's set lights a base every twenty seconds for as long as the siege lasts, and the loudest thing in the game on a clock is the same mistake as the commander's cue for every routine ping, from the other end. Any other enemy strikes in full. Which it was, the server does not say (§12), and the chart does: a ping gives its sender away, and the contact that stands on the strike's bearing is the one who sent it. Where none does, because the water hides it, the strike is in full.

**Your guns.** The player's own guns are heard through the hull, low, round and short, under a ping, a blow and the strike, with a crack at the front that a contact has not, or a shot and somebody arriving are both one low thump in the middle. They are noise you are making, which §1's third law says you must hear, and they are not news, so nothing gives way to them. A shot is heard as its snapshot arrives. What is fired in the 0.45 s after it is saved for the next sound, which is heavier for it. Each strays from its snapshot by up to 0.15 s, because kept to them a fight was an exact beat, and that is the Consortium's (§8).

**One thing that happens is one sound** (#2229). A cue sounds once on a tick however many hulls it happened to, for the reason §4 gives about the bite, and a second broken silence, bite or loss within a second and a half is the first one still. An ambush is four hulls breaking silence together, or eight one after another, and as eight copies of one sound it went through the ceiling. The screen keeps them apart, with a ring, a pulse or a row in the log for every hull. A vent's row counts them instead, because there is one thing to do about it (§4).

Every unit that pings also triples its fauna aggro contribution ([bestiary.md](bestiary.md) §2). The Sounder's answering call is a distinct, extremely low, non-directional sound that says the Sounder has turned on you, which nothing on the chart does, or that a mission has sent one — the only sound in the game that means *you have made a mistake that is now coming.*

**That sentence is now load-bearing.** [campaign.md](campaign.md) §10 forbids a mission failing on a timer alone: every failure state must be something the player can hear coming for at least sixty seconds, and this is the sound that pays that debt. It is built to be useless as intelligence and complete as a warning. Non-directional, so it cannot be plotted; below any tier, so it cannot be tracked. The player is told exactly one fact and handed the time to act on it, which is the difference between dread and confusion.

It therefore has to survive §4. A player at full plant noise is having trouble hearing contacts by design, and this is the one voice that must not be a casualty of that: it is the **world**'s, on the world's own slider, and past the gain that §4's −8 dB and §13's duck are written on, because a warning masked by the player's own loudness is a mission lost to the mix. §11 binds it the same way — the call needs its visual equivalent or the sixty seconds are only granted to players who can hear. [mission-sorrowgate.md](mission-sorrowgate.md) §8 is the first failure state built on this, and the lead it gives is longer than the rule asks for.

**The player whose noise woke it hears the call, and nobody else** (#2231, the owner's call). In a skirmish that is whoever owns what the Sounder is steering at. Told to everyone, it would announce that somebody had pinged. A mission's player hears it when a beat marked loud drives one, whosever noise it is answering: Sorrowgate's is Drenn's. The beats marked loud are the ones the mission's own document says are heard. A beat that only turns an animal already calling need not be one, as Sorrowgate's 10:40 is not, nor Trench Awakening's 13:00, though that turn is through the player's yard ([mission-trench-awakening.md](mission-trench-awakening.md) §8).

**It calls as it turns, which is before it charges.** [bestiary.md](bestiary.md) §2 has a creature turn toward a source when it is Interested, and that is when the Sounder goes from 45 SIG to 100. The commit can be twenty seconds behind that.

**It is seldom the first the player has heard of the animal.** A Sounder at rest is 45 SIG, and a player hears it from much further off than it takes an interest in them, so in a skirmish the contact is as a rule on the chart already. What the call is first with is that the thing has *turned on you*, which nothing on the chart says. It is ahead of the contact itself, by one Echo tick, where a mission's beat puts the animal in the water. Twelve of the fifteen beats do. Sorrowgate's 09:20 is one, and its 14:30, which turns the same animal round, is not.

**Once for each time it turns on them.** It answers the loudest thing it hears, twice a second, so between two loud fleets it changes its mind as often, and at the end of a pass it lets go and takes hold again. Neither is a new mistake. It is one when the Sounder has been off them for the thirty seconds it takes to lose interest.

**It is two long notes, eight seconds of them**, sinking and coming back to the note they began on. Falling says *dive* and rising is owed to the crush cue (§4), so it says neither. It has no beat, which would be the Consortium's (§8). It is in the middle, at one level, every time: a call that was louder for a nearer Sounder would be a range. The plant stands back for it, since it lies in the plant's own octaves, and only the score is ducked (§13).

---

## 6. Echo Marks — The Sound of the Past

Echo Marks are residue, not presence ([systems-echo.md](systems-echo.md) §7), and the mix must say so. Their rule is simple: **no transients.** A mark's sound is reverb-only — the tail of an event with the event removed, band-limited to 120–800 Hz, and always at least 6 dB below the live contact bus. The faintest contact there is has less than that over it, about 4 (below).

| Mark | Sound | Duration |
| --- | --- | --- |
| Battle site | Overlapping metallic decay, no strikes | ~90 s |
| Destroyed structure | Slow settling groan, descending | ~3 min |
| Industrial hum | Steady, tonal, unhurried — the sound of someone else's economy | Slow decay |
| Torpedo wake | Churned water closing: bright, wide, and no note in it at all | ~45 s |

If a player can mistake a mark for a contact, the mark is mixed wrong. If a player can mistake a mark for *nothing*, it is mixed wrong in the other direction, and the scouting economy dies.

**Implemented as four continuous beds, one per mark kind, rather than a voice per mark.** A voice per mark would have onsets, and an onset is a transient: the moment a scout drifted into range of a ninety-second-old battle site, the mix would announce it like a detection. The past does not announce itself. Each bed's level follows the summed intensity of that kind of residue the player can currently read, saturating rather than adding linearly, on a ramp far too slow to be heard as an attack.

The beds ride the **world** bus, not the contact bus. Residue is the environment remembering, not a detection — which also means §4's own-noise attenuation makes a loud player deaf to the past exactly as it does to the present. They carry no pan: a bed that panned would claim a bearing the mark layer never resolved. Where residue *is* lives on the screen, which is where [ui-ux.md](ui-ux.md) §11 wants it.

**The 6 dB is held by one ceiling over all four beds**, against a Tier 1 contact that is no longer news, at rest and with the water open (§4). It comes to about 7 there, least for the hum by itself, and to about 4 under the faintest contact there is in clear water, made out better and six kilometres off (§12). Held to 6 under that one too, the ceiling would be two decibels lower, and marks that only just stand out of open water would not. One in water that masks it has less, since nothing masks the residue. It used to be kept with the help of the duck a contact put on the water, which held only while anything tracked was a duck (§3, "News"). One ceiling, and not one for each: a razed base leaves wreck, battle and wake in one place, and it is their sum that has to stay under the contact standing in them.

**One mark at full strength is nine tenths of that ceiling.** The two ways of getting a mark wrong pull against each other, and a ceiling low enough for a pile of them would, on a gentler curve, make one of them nothing. A fallen structure is laid at full strength. A battle site is met at about a fifth of it, which is two fifths of the ceiling, and it is in its rings that it stands out of the water. The hum has two of its four notes above 500 Hz, clear of the player's own hull, which would hide a field being worked, at rest or with the drive on, if it had only the lower two. A wake is fainter by design and is the same sort of noise as the sea it was cut through: in open water the stain on the chart says more of it than the mix does. How much there is, is told at the faint end, where one hauler's hum is still well under four's.

**The player's own depot is not in the hum** (#2229). A depot hums at every delivery, the listener nearest it is the player whose depot it is, and a mark carries no owner ([systems-echo.md](systems-echo.md) §7), so most of the hum anybody heard, 79 to 100% of it by seat in counted skirmishes, was the one economy they need no telling about. A hum within a mark's reach of somewhere the player's haulers unload is left to its stain on the chart, and goes on being for as long as a hum can outlive its depot, or a refinery nobody had heard would start to sound as somebody else's in the moment it was lost.

---

## 7. Fauna

Fauna share the Tier-1 sound space **on purpose**. A thump at 40–90 Hz may be a Hollow drifting past a trench wall or a Consortium column at the edge of hearing, and at Tier 1 the game will not tell you which. This is where dread comes from: the ambiguity is real, generous, and constant, rather than rare and punishing.

Fauna voices resolve upward like any other contact — at Tier 3 a Rasp swarm is unmistakably not a fleet. Full behaviour, thresholds and per-species tells are in [bestiary.md](bestiary.md).

**What a creature resolves *to* is a voice of its own, not the absence of one.** At Tier 3 it carries the organic-mass family of §8.1: a low tonal body and a swell so unhurried no navy could be mistaken for it — one event every four to eight seconds, wandering. That is what makes "unmistakably not a fleet" a positive claim. An anonymous voice meets the sentence only in the weak sense, which a quiet room also meets.

One family for the whole bestiary, not one per species. The per-species tells stay visual and behavioural ([bestiary.md](bestiary.md)); the ear is told *creature*, and which creature is the screen's to say.

---

## 8. Faction Timbre Families

A player must identify a faction at Tier 3 by ear alone, with no visual. Each family owns a distinct mechanism of sound production, not just a distinct EQ curve.

| Faction | Sound of | Core material | Signature |
| --- | --- | --- | --- |
| **Bathyarch Consortium** | Machinery under load | Steel, reciprocating, rhythmic | Repeating mechanical period; the only faction with a *beat*. Audible from absurd range and completely unbothered about it |
| **Pelagia Commune** | Breathing | Muscle, fluid, arrhythmic | No periodicity. Pulses that never quite repeat. Under 20 SIG they are found late, and are no softer once found |
| **Abyssal Directorate** | Many small things agreeing | Chitin ticks, layered voices | Clicks that phase into unison as cohorts converge — you hear them *organise* |
| **Hadron Knights** | Pure tone | Crystal, sustained, harmonic | Narrow-band pitched drones. Their SIG is directional, and the cone is heard as the tier it earns: a smudge on the flank is classified in the cone |

The Knights' entry is the one that must not be softened. Their emissions are a cone ([factions.md](factions.md)), and **the cone is heard as the tier it earns**, never as a level (#2238). A Knight that is a bare Tier-1 thump to the hull listening on its flank is at least classified by that hull once it turns its bow on it. The thump gains a side and a wash, half its veil lifts, and a contact resolved further than it ever has been is news and speaks at once (§3). Turned away, it goes back down the same ladder, or falls off it and fades. That climb *is* the tell. A Knight already tracked from its flank has no rung left, so its turn is not heard: a Track sends its heading, and the turn is the screen's to show.

**The families are built and are switched off** ([#731](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/731)). Two of the four mechanisms above — the Consortium's stroke and return, the Directorate's converging cluster — were transcribed from this table and, on the reporting phone, read as "alien sounds out of this world" rather than as steel or chitin. The section's own acceptance test is an ear on a device, so the gate is a player toggle rather than a flag: **Contact timbre**, off by default ([ui-ux.md](ui-ux.md) §14). Off, a classified contact keeps the unidentifying thump of the tiers below and every other thing its tier earned — pan authority, range, its side of the thermocline (§9), freshness, the Tier-4 lock tone. What it stops carrying is *identity*, which is the one part of it §11's parity table never left to the ear alone: the mark is faction-coloured and the log row names the class either way.

Switching it off is **not** a verdict on this table. The mechanisms stay specified here and stay built, because the redesign is a listening exercise and a listening exercise needs something to audition. What it says is that a sound the player cannot name is worse than a sound the player does not get, and that the second is reversible in one checkbox.

**The mix has no decibels of its own for any of this.** [systems-echo.md](systems-echo.md) §8 spec's the directional term as ×1.00 in the cone, ×0.35 on the flank and ×0.10 in the wake. The server multiplies it into what each listener hears and sends the tier that comes of it. A contact carries neither its loudness nor its sector, so its voice is as loud as its range, its water, its age and its news make it. Two Knights alike in all of those and in tier, and on one side of the thermocline (§9), sound alike, one bow-on and one beam-on, and a quiet Commune hull is no softer than a loud one. This section used to place a Knight off its axis at up to −20 dB. The mix never did, and short of a Track, the one tier that sends a heading, it has nothing to do it from: guessed, it would sound surer than the server is (§1).

Sending the *received* level from Tier 3 up would let a voice say how loud its hull is. That is a decision about what a tier earns ([systems-echo.md](systems-echo.md) §4) before it is one about the mix, and it has not been taken.

### 8.1 Non-Navy Families

A contact can belong to no navy. The Echo Layer sends no faction for a creature or a piece of ordnance on purpose — a creature belongs to nobody, and a meaningless slot would let a client infer fauna one tier before it earned it. So the table above has nothing to say about either, and a mix that borrowed a row from it would be asserting a fact the server never sent (§2).

Two families, on the same terms as the four above: each owns a mechanism, and the mechanism is what the player learns.

| Family | Sound of | Core material | Signature |
| --- | --- | --- | --- |
| **Creature** | Organic mass, moving | Muscle and water, very large | A low tonal body and a slow arrhythmic swell, one event every four to eight seconds. The slowest mechanism in the mix by a wide margin, and that is the tell — nothing a navy owns is that unhurried |
| **Ordnance** | A small screw, running | Machined, thin, turning fast | A hard tone a register above every drive signature, pulsing about four times a second, close to regular and never quite. Fast where the creature is slow |

**Two, not fifteen.** A voice per species and per kind would put eleven new signatures into the 40–160 Hz octave §11 already flags as the one laptop and phone speakers do not reproduce, and a distinction the target hardware cannot render is not a distinction. Fifteen learnable signatures is also the confusion half of dread-not-confusion.

**The beat stays the Consortium's.** Both families wander, and the screw is the one that had to be made to: four events a second on an exact period is a beat, whatever the row it sits in is called. Each voice draws its own wander, as a thump draws its wait (§3). Worked out from the clock, as it was, a torpedo repeated itself every seven events and two could fall into step (#2246), which is a beat again.

**Separation is a property, not a preference.** No two mechanisms in this game may produce the same interval between events. Each family's period band — its rate, widened by its own wander — is disjoint from every other's, with the slower band's shortest interval at least 1.2× the faster band's longest. Each family's fundamental sits at least 10 Hz clear of every navy fundamental and of every octave of one inside the audible band, so no family is heard as another detuned.

The creature is separated from the Commune by **scale**, not by arrhythmia. Both wander; the creature's shortest swell is longer than the Commune's longest breath. **Roused**, it swells every 3.4 to 4.3 s and wanders less (#2235). That is the whole of the gap between its own shortest wait at rest and the 1.2× it has to stand clear of the Commune by, so each wait says which of the two it is, and none says a navy. The screw is separated from the Directorate the same way and in the other direction: a screw faster than the Directorate's clicks would be the same mechanism heard at a different rate, and the mix already renders the Directorate as the fastest thing on the bus.

---

## 9. Biome Acoustics — PF as Signal Processing

PropagationFactor is a number in the detection maths and a **DSP chain** in the mix. The two must agree; a biome that masks you mechanically but sounds open is a lie.

| Biome | PF | Filter | Space | Special |
| --- | --- | --- | --- | --- |
| Open mid-water | 1.0 | Neutral | Medium tail, ~2.5 s | Reference |
| Thermal Vein | 0.45 | Broadband vent roar raises the noise floor +12 dB | Short, chaotic | Masking is *audible as masking* — you can hear that you cannot hear |
| Kelp Forest | 0.55 | Steep HF absorption above 2 kHz | Very short tail, ~0.8 s | Everything sounds close and dead |
| Abyssal Trench | 1.6 axial | Neutral on-axis, HF loss off-axis | Long delay taps along the axis, 180–400 ms | Contacts arrive *twice*; the second arrival is the trench, not a second unit |
| Resonance Field | 0.7 scattered | Comb filtering, slow phase drift | Diffuse, unlocatable | Returns from wrong bearings; false contacts sound identical to true ones |
| Coral Ruins | 0.8 occluded | Hard occlusion behind geometry | Strong early reflections | Acoustic shadows are sharp — one step sideways restores a contact |
| Thermocline boundary | 0.3 across / 1.2 along | Heavy low-pass across the layer | — | Crossing it is a *whoomp*: the map changes state in the mix |

### The tails

The *Space* column is what the water does with a contact once it has sounded. Until #2239 all there
was of it was the trench's second arrival and one reflection in the ruins. What hung in the water
after a thump was the wash of Tier 2, and it died away at one rate in all six, 60 dB in 2.2 s: a
contact in kelp rang on for as long as one in the open. So the wash falls in three quarters of a
second everywhere now. In kelp and the ruins it is the last there is of a contact, and in the other
four what is heard after it is the water's.

| Water | Falls 60 dB in | Before it falls |
| --- | --- | --- |
| Open mid-water | 2.5 s | Swells behind the thump, and holds until 0.4 s |
| Thermal Vein | 1.2 s | Torn into gusts for half a second, and never the same way twice |
| Kelp Forest | 0.8 s | None of its own, which was never heard over the wash. This is the wash: close and dead |
| Abyssal Trench | 2.5 s | Nothing for 180 ms, and then it swells until 0.4 s. The trench answers late |
| Resonance Field | 2.5 s | Swells as in the open, and from all round |
| Coral Ruins | 0.8 s | Four hard reflections inside 150 ms, and after them only the wash |

Six rules keep it from costing what the voice is for:

- **It is not the thump, and none of it is in the contacts' band.** It is noise from 300 Hz up, and
  each ear has its own. The thump's own reverberation would be 72 Hz held for two seconds by every
  contact on the bus, which is the hum §3 did away with.
- **It is heard as far over as its contact**, by §3's one rule. As loud in one ear as the other it
  covered the wash, which is what says the bearing: the side a contact stood on fell from 8 dB to 1.
  Only the Fields do that, because *unlocatable* is what they are.
- **It comes through what its contact comes through**, the same low-pass, so far water, a lower
  tier and the thermocline (below) dull it too, and its top goes first. It is never brighter than
  1,800 Hz: let through whole, they brought eight tracks close by to within half a decibel of being
  lit (§12).
- **Tier 1 has none.** The wash is Tier 2's and this is made of the same thing, and a Tier-1 voice is
  the one sound that stands alone in the middle (§3). It lies under every filter in the table as well,
  so what tells a player their water there is the water (below).
- **A contact that is no longer news stands back 10 dB in its tail**, where its thump stands back 5.
  Tails are what fills the water between thumps, and a skirmish keeps eight contacts sounding: at
  five, eight in the open put 4 dB on everything between 300 Hz and 3 kHz. At ten the mix is as full as
  it was, to within one, and emptier where little rings on: by one in the ruins and two in kelp. An
  arrival rings, and so does all of it for a player gone quiet (§4).
- **None gives its water more than a thump does.** What strikes oftener than one leaves less each
  time: the quicker families (§8), and a creature that has turned and thumps more than twice as often
  (§3). The Knights' drone strikes nothing and leaves nothing.

It is written out and not reverberated, as the score's is (§10), and §12 has the price of the other
way. Read back off the mix (`tools/audio-meter`, `tail:*`), the long ones fall in 2.4 to 2.6 s and the
vein's in 1.1 to 1.3. What kelp leaves is gone in 0.7 to 0.8, and what the ruins do in 0.6 to 0.8. The
noise is a new one each time, so a reading moves by a tenth. All six had read alike, to within one.

Only a contact has one. What is aboard is dry, the ping by name (§5), and so are the ping's echoes.
The exposure strike has a tail of its own, and residue is nothing but tail already (§6).

With Contact timbre on (§8) a classified contact has no wash, so in kelp it leaves nothing at all. That
is deader than the table asks, and is left for whoever listens to those families next.

### Crossing the layer

The table's last row is a depth and not a place, and what it says of crossing had no sound (#2463). The thermocline stands at 1,200 m, and it decides who can hear a hull at all ([systems-depth.md](systems-depth.md) §1).

**It is a *whoomp***: water closing round the hull, swelling for a seventh of a second and gone in about one. A blow, a loss and a charge strike, and this has no edge to it, which is how it is told from them. It is all round, each ear with noise of its own, because it is the water the hull is in that changed. It is cut below 220 Hz, which leaves less than a hundredth of it in the contacts' band.

**It is the same down and up**, and no part of it slides: falling is the Lid's *dive* and rising is owed to *rise* (§4). The depth readout says which it was.

**It is the hull in hand's, and no other's**: the one whose depth the readout gives ([ui-ux.md](ui-ux.md) §8). In nine counted matches (#2463) hulls that are not harvesters crossed 308 times, nearly all of them the Directorate's, and a sound for each would be a noise about depths nobody was reading. So a group that crosses together is one sound, and with nothing in hand there is none. A hull picked up on the far side has not crossed, nor has one that was carried across aboard another. One that crosses while the last is still sounding is the same crossing, for a player going through a group hull by hull.

**A hull that holds the layer is heard once.** It is told as it passes 1,200 m, and not again until it has been out of the duct, 1,100 to 1,300 m. One that turns back inside the duct is told as it leaves by the side it came in on, so for a hull that is out of the duct the last crossing heard is the one that put it there.

It is an own cue (§13), and the water standing back for it and coming up again is half of what it says. It stands two decibels under a blow and three over the plant of a dive, which is 72 SIG (§12).

**What is on the far side is dull** (#2527). The table's low-pass stands before a contact at Tier 3 or 4 that is across the duct from the hull in hand, one of them above 1,100 m and the other below 1,300. It brings the top of the contact down to 0.3 of where its water, its tier and its range have it, which is the factor the layer has in the detection maths, and stops where range does, over the thump (§3). A track 900 m off in open water is cut at 800 Hz and not at 2,670. It is as loud as it was, to within a decibel, and what it loses is most of its wash and its tail: the twentieth of it that was over 2 kHz is gone (`tools/audio-meter`, `contact:tier4-known-across`). A gentler cut would hide the layer: at 0.45 that track has the top a contact at Tier 2 has, and would pass for one.

**A contact no depth was sent for is never dulled by it.** At Tier 2 one on the far side sounds as one on this side does, or the mix would be telling a depth the server had not (§1). So a contact that is classified there goes duller as it is made out, where any other comes out from behind the water (§3). That is the news of it: it is on the other side. Its echo off a ping is not dulled, since a ping's reveal goes straight through the layer ([systems-echo.md](systems-echo.md) §5).

**The side is the hull in hand's**, as the whoomp is, and the two together are the table's *the map changes state in the mix*. On the way down what lies under the layer clears at 1,100 m, the whoomp comes at 1,200, and what lies over it goes dull at 1,300. Whatever is inside the duct is across from nothing, as in the detection maths ([systems-echo.md](systems-echo.md) §3), and with no hull in hand nothing is dull. A contact that has been lost goes by the last depth it had, as its range does by its last place.

### The water itself

The table is what a biome does to a *contact*. What a biome sounds like with nothing in it was
digital silence, until #2229: §12 has always drawn the world bus as the ocean's, and in open water
with no residue about there was nothing on it, so §4's best moment opened a bus by 6 dB onto
nothing. A vent could be heard not to hear only once something in it had been heard.

So each biome has a noise floor, and what plays is the mix of them that stands within a kilometre
of the ear.

| Water | What it is |
| --- | --- |
| Open mid-water | The reference. Slow, dull and mostly distance, with a current wandering through it |
| Thermal Vein | A roar, **+12 dB** over open water, and torn rather than moved. Masking is audible as masking |
| Kelp Forest | Close and dead, with no top at all, and the whole of it rising and sinking as the strands do |
| Abyssal Trench | The lowest, turning over about four times a minute |
| Resonance Field | Thin, through a comb whose teeth stand on the crystal's root and fifth (below), and quiet, because the crystal is the sound here |
| Coral Ruins | Hollow: water among standing walls, with the first reflection still in it |

Five rules keep it from being mistaken for anything, or from covering it:

- **It stays out of 40–160 Hz**, which §10 gives to contacts for good. A noise floor in that band
  would be the mix masking its own primary channel.
- **It has no onsets and no period.** Whatever moves in it moves on a random walk. A swell arrives
  the way weather does, and an ocean with a beat would be a Consortium hull (§8).
- **It is wide and nowhere.** Each ear is given noise of its own, which has no direction to hear.
  A pan would be a bearing nobody resolved.
- **It says only what the chart does.** The shares are the public terrain around the ear.
- **It never covers a contact.** The vent is the loudest of them, and it roars above the band a
  thump is in. A contact two and a half kilometres off in one, long after it is news, stands 20 dB
  out of everything else where it is strongest with the force running silent, and 7 or more at any
  speed.

It rides the world bus, so everything the bus does reaches it: your own noise drowns it (§4), an
arrival hushes it (§13), and going quiet brings it up. A voice does not reach it that way, because
the bus carries more than water: what is too loud to be spoken over stands back by itself (§13).
Open water stands a little under a hull at rest and well over one running silent. That crossing is
the whole of what its level is for.

### The regions

*A place is its sound* ([world-map.md](world-map.md)), and a biome is not a place. Mixed by biome
alone, the Holding's wall and a vent in nobody's water were one water (#2239). The atlas says where a
mission's map stands in the Rift and where the named places are on it
([world-map.md](world-map.md) §7.2), so the water is also the water of wherever the ear is.

| Region | What the gazetteer hears | In the mix | Where |
| --- | --- | --- | --- |
| The West Wall | *The loudest region in the setting, permanently. The wall hums* | **The works.** Pumps, each with a beat of its own and none with a note, coming and going | The Holding to the Ninefold Vein, but for Face Six (below), and first heard 7 km off, which is four minutes to the slowest hull ([habitats.md](habitats.md) §8) |
| The Plateaus | *The quietest inhabited water* | **The hush.** The water stands back 9 dB | Over the kelp, and not off a terrace's edge |
| The Trench Country | *The ambient hush deepens* | **The hush**, 13 dB | Round Sufficiency, its terraces and its galleries, and gone out on the axis |
| Its shallow band | *Work that does not stop, and nobody in it is loud* | **The works**, 8 dB down | Round the rendering row |
| The Drowned City | *Occluded and untrustworthy* | **The shadow.** A wall stands between one ear and the sea, and then the other | All of it |
| The Resonance Fields | *The ring* | It was there already: tuned water, below | Where the crystal is |
| The Mouth | *The return* | **The indraught.** The water draws in for some seconds, faster and brighter, and stops, and nothing was struck. It is a tail (above) the wrong way round | The Rim, and more of it toward the Lip |

All of it is the water's and keeps the water's rules above, but for three things that are what they
are. The works have beats, because the Wall is the Consortium's and a beat is theirs (§8). The
rendering row has them too, as *the one posting in the Directorate that resembles the debt-berth they
despise* ([habitats.md](habitats.md) §6). An indraught ends at once. And a wall leans the sea toward
the other ear, by about 6 dB and for some seconds. That is a side, which no other sea has, and it is
nobody's bearing: a contact's own is not touched by it. Seven more rules are its own:

- **The works are not a hum.** The Wall is said to, and *hum* is the word this mix was reported in
  three times (§3). So there is no note in them. A pump is two bands of noise, each wider than the
  ear's own filter, that turn together, and turning together is what the ear makes one thing of, over
  ground that is mostly vents and roars.
- **Nor are they a hull.** They are four at once, in no direction, over the band a thump is in, and
  steady, where a thump draws each wait (§3). Each turns at an interval that neither a family nor a
  creature's roused thump has. They stand 3 to 11 % clear of the nearest, where §8.1 keeps the
  families 20 % from each other: at that, slower than a flutter, there is room for one steady beat
  and not for four.
- **None run where the ground is failing.** *A sector that goes quiet is a sector that has been
  sealed* ([habitats.md](habitats.md) §3). They are in the rock's own register too, and its groan
  (below) would be 3 dB less clear for them to a force running silent. Face Six groans from its first
  tick, so it has its vents and no pumps.
- **The Commune's hush is the kelp's.** It is over the rows and not off them. The edge is what
  [habitats.md](habitats.md) §2 calls a plateau's *hush*, and there it is the watch that is quiet,
  because *the bare slope carries*. So a garden is quiet beside the cleft it is in, and ground goes
  quiet on the tick it is sown ([mission-deep-furrow.md](mission-deep-furrow.md) §4).
- **The two quietest waters are as quiet as each other.** [world-map.md](world-map.md) §3 has the
  plateaus *the quietest inhabited water in the setting*, and [mission-attendance.md](mission-attendance.md)
  §7 has the Ninth *the quietest authored water in the bible*. More is taken from the Directorate's,
  because cut stone is louder water than kelp. Either is heard on the way in or not at all, and is
  taken from the water alone: the past, the crystal and the contacts are what a quiet city can hear.
- **The indraught is not the return.** That is a contact: a mission sounds it, the chart marks it and
  an objective enters it. This is what the water there does, about twice a minute, and no row of the
  log says so.
- **Nobody's water stays nobody's.** A skirmish map has no place in the atlas, and no one is at home on
  it, so it is its biomes and nothing else. So are the two mission maps the atlas does not place.
  Sector Kell, which is sealed, and Halvard, whose sound is *none*, are not among the works. And what
  is an event on a map, a bell, a klaxon or a stall dreaming, is that mission's to strike.

### Ground that is coming down

Two missions end when the ground does: [Sorrowgate](mission-sorrowgate.md)'s dome and the mine face
of [Asset Recovery](mission-asset-recovery.md) (§8 in both). Each document has the ground complain
first, and until #2232 neither was heard to, so both losses read as a timer, which
[campaign.md](campaign.md) §10 forbids.

| Level | What it is |
| --- | --- |
| **1 — groaning** | Rock under load, sticking and slipping. It comes and goes and never quite stops |
| **2 — a register up** | The same a fifth higher, 6 dB louder, with less between one groan and the next |
| **3 — giving way** | A fifth higher again, 5 dB louder, held and no longer let go, with the shoring splitting through it |

The mission's beats say which level it is at. The mix says what a level sounds like, and crosses
from one to the next in about two seconds.

- **It is nowhere.** Both ears have it alike and nothing pans it. It is no contact: no mark, no
  tier, no ghost, and nothing in the water hears it.
- **Nothing the player does moves it.** It goes past the world bus's gain, so neither full plant nor
  an arrival buries it and Silent Running does not lift it. The World slider still does. A warning
  masked by the player's own loudness is a mission lost to the mix (§5), and Asset Recovery is
  played loud from end to end.
- **It climbs in steps and never slides.** A rising glide is the crush cue's (§4) and a falling one
  says *dive*, and about a dome there is nothing to do by changing depth. Within a level the pitch
  wanders both ways.
- **It keeps no time.** Its slips and its swells are on random walks, since a beat is the
  Consortium's (§8).
- **It stays above 160 Hz**, for the water's reason (above), which is also what a phone can play.
- **It claims no rung** (§13). It is a state and lasts up to eighteen minutes.

It stops with the picture, as the plant does (§3). A player who cannot hear it reads it in the orders
panel ([ui-ux.md](ui-ux.md) §10.5). Its levels are measured (§12). Nobody has heard it on a device yet,
and whether it says *rock* is for an ear to judge.

### Tuned water — the Fields' bed

The table at the head of this section is six colours. Every row of it changes how a contact *sounds*, and not one of
them has a pitch in it, because a colour cannot be out of tune.

The Resonance Fields are the exception, and they are the first water in the bible that is. Crystal
formations resonate under any pressure change — a storm, a passing hull, a distant detonation — so
crystal country sounds faintly and never quite settles, and the Order reads that chime the way the
Directorate reads silence ([mission-aptitude.md](mission-aptitude.md) §7). The Fifth is named for
the interval its walls ring at, by people who meant it literally
([mission-standing-wave.md](mission-standing-wave.md) §1). **So the Fields get a bed with notes in
it**, and once the water has a pitch, a thing standing in the water can be *sharp* or *flat*
against it. That is what the rest of this section spends.

**The pitches are just, not tempered.** A chapter-house is "a physical instrument tuned over
generations" ([mission-aptitude.md](mission-aptitude.md) §1), and nothing tuned by ear over
generations lands on equal temperament. The fifth is exactly 3:2 and the third exactly 5:4, which
is also what gives *goes flat* a number to be measured against.

| Voice | Pitch | Level | When |
| --- | --- | --- | --- |
| **Root** | 880 Hz | Bed ceiling × crystal share | Wherever crystal is within earshot |
| **Fifth** | 1,320 Hz — 3:2 | 0.70 of the root | With it, always. This is the canyon |
| **Third** | 1,100 Hz — 5:4 | 0.55 of the root, × rise | Where the formation stands proud of its slope, or in the rooms of a house the map names |
| **Corridor** | 1,320 Hz, panned | Corridor ceiling × range | While a Standing Wave stands (§4 below) |

**Register, and why it is up there.** §6 confines residue to 120–800 Hz and §10 gives 40–160 Hz to
contacts permanently. Every voice of this bed is above both — 880 Hz is also where the port's cold
partials start (§10, "The port"), which is not a coincidence but a decision already made: this game
has settled what crystal sounds like, and it is thin and high and pure, the same material §8 gives
the Knights. **The one cost is that the bed shares the register the in-game score uses.** The score
leaves the fifth alone, and the root and third with it, in the same way it already leaves the
contact band alone (§10, "The score").

**Level.** The bed sits 12 dB under a contact that is no longer news, running silent or not, and no
louder than the memory of one (§6), which is the right order — the ocean is the least urgent true
thing in the mix, and it is still true. Those are loudnesses, read off rendered audio (§12). They
used to be gains, halved from the residue's, and a gain on two pure tones is not to be compared with
one on a band of noise: full crystal came out level with a contact, over it under Silent Running,
and 17 dB over the residue (#2229). It rides the **world bus** beside the residue, so §2's chain
ducks it under a contact arriving and under the player's own cues, though not under a line (§13), and
§4's own-noise attenuation makes a loud player deaf to the crystal exactly as it makes them deaf to
the past. It never pans: the Fields are "diffuse, unlocatable" by the table above, and a bed that
panned would claim a direction the water is defined by not having. It has width instead, and that is where its unrest is: each note holds
still in the middle, with a fainter copy at either side that wanders four cents.

**The chord, and how the mix finds a chapter-house.** A chapter-house is cut into the formation
that stands proudest of its slope, so the third arrives where the ground *rises*: measured against
the deepest crystal cell on the map, fully in at 250 m of rise. Two maps already author exactly
that — the Third's Approach stands 250 m over the Fields around it, and the North Gallery stands
250 m over the defile — so the chord is the Third's own country on both, and neither map had to be
asked. Crystal that rises by less has a part of it, and flat crystal has none. The one settlement in the game whose ambient signature is a chord
([mission-aptitude.md](mission-aptitude.md) §7) is therefore a fact about the ground rather than an
authored point, which is the same choice the formations themselves were given.

**A map may name its house instead, and the First does** (#2466). The Order founded deep, and the
First does not stand proud of anything: its three rooms lie at 2,900 m, as deep as the deepest
crystal on its map, and the open crystal before it stands 200 m higher. By the rise the house had no
third and the Foot had most of one. So a map's regions may say which of them are a chapter-house's
rooms, and on that map the rise is not asked. The third is whole in those rooms and silent
everywhere else. The First's are the three [mission-the-three.md](mission-the-three.md) §1 counts:
the Chord, the hospice and the sealed room. The Approach is the way in, and has the canyon's two
notes and no third, so the chord comes in at the hall's own door.

### A corridor written over it, and an interval that goes flat

A Standing Wave is two paired Sounding Spires holding an interval between them, and the water
between them carries at 2.00 ([mission-standing-wave.md](mission-standing-wave.md) §4). **In the
mix it is a second fifth, placed on the canyon's own root and panned to the line's midpoint.** So
the megaphone is heard as the thing the ground was already ringing at, made louder and given a
bearing the Fields never had — which is also what it *is*: an absolute PF write, water tuned by
hand, and the one place in their own country where a Knight's instruments do not lie (§13 of that
document). It does not scale with the crystal around it, because tuned water is exactly as loud
wherever it was laid. It fades to nothing at four kilometres, because a megaphone you can only hear
from inside is not one.

It starts the tick both nodes are singing and stops when either falls.

**The flat.** A paired node under `STANDING_WAVE.DETUNE_HP_FRACTION` — 40% of hull — drags the
corridor's fifth flat, twelve cents at the crossing and widening to fifty (a quarter-tone) at zero.

- **Fifty, because a quarter-tone is the widest error that is still unambiguously *this interval,
  wrong*.** Anything narrower reads as beating and nothing more; anything wider reads as a
  different interval — the party having retuned rather than the party being shot — and §8 of that
  document needs the player to hear a fifth failing, not a tritone arriving.
- **Twelve at the crossing, not zero**, because a flat that grew from nothing would make the
  crossing silent, and the crossing is the warning. Twelve cents against 1,320 Hz beats at about
  9 Hz.
- **The flat is on the corridor's fifth alone and never on the canyon's.** That is not a mixing
  convenience; it is what is happening. The ground goes on ringing true and the player's instrument
  stops agreeing with it, so what is actually heard is the *beat* between the two, widening as the
  node falls. It is a slide rather than a step: §8 wants the line heard failing, and a step would
  report a threshold instead.
- **A line that is failing brings the note it is failing** (#2229). The flat is heard as a beat
  against a fifth that is true, and off crystal, which is most water, there was none: the warning
  was a slow slide with nothing to judge it by. In crystal it was the other way about. The canyon's
  whole fifth swayed, so a line in perfect health beat against it as deeply as a dying one. Now the
  middle of every note is still, a whole line does not beat, and a failing one does anywhere.

**Of several lines, the loudest at the ear is the one voiced, and a failing one counts for four
times what it is heard at.** The question the sound answers is whether a line is failing, so a
failure is heard over a whole line that is nearer. It has to be able to be heard, though: the
flattest used to win outright, and one with a scratch on it at the edge of earshot silenced the
one beside the player.

**Who hears it.** The owner always, off their own `OwnStructure.hp`. Anyone else at **Tier 4 and
not before** — a track is the tier that carries hull, so it is the tier at which somebody else's
line can be heard failing. Classification tells you a Spire is there; it does not tell you how it
is. [mission-standing-wave.md](mission-standing-wave.md) §8 says so now; it used to say "everyone
on the map", which the wire never carried and which would have handed the column a free reading of
a structure it had not earned a track on.

**The corridor is an inference, and the mix is not allowed to be coy about it.** `paired` is not on
the wire and neither is the PF grid, so the mix never learns that two Spires are a pair. What it
has is the pairing rule and the geometry: two completed, singing nodes of one commander inside
`STANDING_WAVE.PAIR_RANGE_M`.

It leaks nothing in either direction — own structures are the player's own, and the other pool is
Tier-4 tracks, which already carry position and hull. Arithmetic over facts the player was handed
is what an instrument is. Own and tracked nodes are two pools and never one, because pairing is
per-commander and a pool that mixed them would sound a corridor nobody built.

**What it can get wrong is a false positive, twice over, and both come from the same place.** A
Spire sings at 80 when "the depth grant is load-bearing **or** an interval is held"
([units.md](units.md)), and the client cannot tell those two apart. So a *prebuilt* lattice, whose
nodes never pair and are lit by the grant ([mission-rim-deposits.md](mission-rim-deposits.md) §4),
reads as a line; and a node still paired to a dead partner, with a third standing nearby, reads as
a line to the wrong pair. Both sound a fifth reinforced where a lattice stands. That is the cheap
direction for this to be wrong in — nothing here is an alarm, nothing here fires a one-shot, and
the accessible half is the panel's *sour* reading, which is server-resolved and unaffected. **A
`paired` flag on `OwnStructure` would close it**, and is not proposed here: it would be the first
field on the wire that exists for the mix.

**Nothing feeds back.** §12's determinism note holds: the bed reads the snapshot and the public
terrain grid, and writes nothing. And the accessible half is already built and stays the panel's —
the interval objective reads *The interval is sour* while a node is under the threshold
([mission-standing-wave.md](mission-standing-wave.md) §13), so the one fact this section makes
audible has a caption that arrives with it.

---

## 10. Music

The score is dread, not action, and it is subordinate to information. Rules:

- Music occupies **above 800 Hz and below 40 Hz**. The 40–160 Hz contact band belongs to contacts, permanently.
- The music bus gives way to the contact bus, by §13's table and on a 40 ms attack. A new contact ducks the score, once, and one already known does not (§3, "News"). The score never ducks a contact.
- No stingers on detection. The contact voice is the stinger.
- Combat does not trigger "combat music." Loudness does — the score follows the player's own SIG, which means the music swells when they are *exposed*, not when they are winning.

### The score

The score is the port's grammar played in the water: a pedal under 40 Hz, cold partials above 800 Hz, nothing between, onsets on the 200 ms grid, composed deterministically so the same match-length of music comes back every launch and no loop point becomes a hook (#1599). What it adds is the one input the port has none of, and it takes that input from §4 rather than inventing its own.

**It follows §4's four bands, not the SIG number.** The bed and the score then move on the same comparisons at the same moments, held for the same second and a half on the way down (§4), so a player never hears the music change without the plant changing under it. Inside a band the plant goes on climbing (§4) and the score does not. The score is written in four layers, one per band, and a band opens every layer at or below it:

| Band (§4) | Layers open | Partials it adds | Level of the open layers |
| --- | --- | --- | --- |
| Hull creak, ≤ 15 | 1 | The six lowest, two or three at a time, long (3.0–6.0 s) | −7 dB |
| Drive hum, ≤ 40 | 2 | One higher, a little shorter | −5 dB |
| Machinery, ≤ 65 | 3 | One higher again | −2.5 dB |
| Full plant, ≤ 100 | 4 | None new: the whole set, shortest (1.2–3.0 s) | 0 dB |

So the swell is density, height and level together, and it is the player's own: the fleet's loudest **unit**, the figure §4's bed reads and the HUD has drawn since #623. It rises over about a second and falls back over about three, so a burst of speed is felt as a swell and its end as the swell taking its time to leave. The pedal rises with it, by less.

The levels climb by 7 dB where they climbed by 6, because the plant climbs too. In the register the score sounds in, the plant's noise was 40 dB louder at SIG 80 than at SIG 10, and is still 20, and a partial that stood 35 dB clear of it at one stood 2 clear at the other: the music sank as it swelled (#2229). It may not follow the plant all the way up either, being subordinate to information. At full plant its loudest moment in five minutes is under the thump of a contact arriving, and an arrival takes it 10 dB further down (§13).

**It goes somewhere, and nobody can hum it** (#2229). Each 48 s phrase passes through four sonorities, nine to fifteen seconds of each, out of eight of which none is home. Every one has at least two notes the lowest layer can reach, because that layer is the whole score for a player who is barely audible, and **none of them is in the one before it**, or the change is not heard. Nor does it go straight back to the one it came from, or round in one circle for long, which is why there are eight of them. Nothing new is begun in the last four seconds of one, so the piece breathes. Before that a quiet player had three notes for the length of a match, and silences of up to 27 seconds that nobody would have heard as rest. Six notes is what it takes. Any two pairs of three share one, so one is carried over nearly every change and held for up to half a minute, which at 1 kHz the ear stops hearing as music before it hears it as an ache. No note outlasts its sonority by more than its tail, and none sounds for more than a third of the time.

**A partial is glass, and hangs.** It has its octave and its double octave, faintly, and two later, longer, quieter copies of itself, one to either side, each a few cents unsteady. The tail is written out rather than reverberated, so it is the same music on every launch. It is wide and not *over there*: a pan would be a bearing (§3). The port's partials are made the same way.

**Under Silent Running only the pedal stays.** Every layer above 800 Hz closes on the world bus's own 0.6 s crossfade, and the pedal holds at its lowest level: a held breath. §4's inversion is the world getting louder because the player got quieter, and a score still drifting over the top of that moment would be the one thing in the mix not taking part in it. On a speaker that does not reach 31 Hz the held breath is silence, and §11's speaker profile does not change that: the pedal's only route to a phone is a harmonic series, and that series would land between 320 and 800 Hz, the register this section keeps music out of. So the score falls silent there, which still takes part in the moment (#1657).

**It never touches the tuned bed.** §9's root, third and fifth (880, 1,100 and 1,320 Hz) are the Fields' own, and the score's partials stay at least 60 cents from each of them and from their octaves, on every map rather than only where crystal is in earshot: a score that changed key where the Fields begin would be a terrain readout. The set is the pentatonic on B flat, which has no A in it (932.3, 1,046.5, 1,174.7, 1,396.9, 1,568, 1,864.7, 2,093 and 2,349.3 Hz), and keeps the port's property of having no semitone to grind.

**It starts when the server first describes the fleet.** The score is silent until the first own-force frame arrives, so the port's engine, which never receives one, never plays it, and nothing sounds in a match before the mix has a band to play. It rides the `music` bus, so the duck under a contact, the speech rung and the Music slider all reach it without the score knowing they exist. It is built with the graph and composed off the Echo tick, a few seconds ahead of the clock, so a tick still builds no node.

### The port

The shell ([ui-ux.md](ui-ux.md) §14) gets a bed of its own, and it is a **different piece**, not a loop of the score. The score above is a function of a match — side-chained to contacts, following the player's own SIG — and there is neither in a menu. Trying to loop it would produce the one thing §10 forbids most: music that swells for no reason.

The port's bed keeps every rule that is not about a match:

| Rule | How the port keeps it |
| --- | --- |
| Above 800 Hz and below 40 Hz | A pedal at ~33 Hz and cold partials from 880 Hz up. Nothing between, and what is heard of it is the partials: the pedal had been 99.7% of what was played, on the first thing a player hears, and is about half (#2229) |
| The 40–160 Hz band belongs to contacts | Even here, where no contact is sounding. The port is where a player learns the vocabulary, and a menu that filled that band would spend itself teaching them to ignore the one the ocean speaks in |
| No stingers | Nothing is triggered by anything. There is no event in a menu worth a sound the game has not already given a meaning |
| Dread, not action | Sparse: one onset every two seconds or so, each lasting several, so the texture drifts rather than pulses. No melody — the port is a room, not a theme tune |
| −18 LUFS / −1 dBTP, headroom for the exposure cue | The bed sits well under the master ceiling before the user's Music slider touches it. A main menu is not where a mix should spend its headroom |

Two things it adds that the score does not. Onsets quantise to the 200 ms Echo grid ([style-neon-noir.md](style-neon-noir.md), "sonar cadence is the heartbeat"), so the game's pulse is set before the player is in the water. And the piece is *composed*, deterministically: the same music every launch, a different phrase every loop, so the loop point never becomes a hook.

It plays on the same `music` bus the score will, which is how the Music slider and the master volume reach it without the bed knowing they exist — and it is the first thing in the game those sliders can be *heard* moving, which is the only way a volume control can honestly be judged.

**The shell owns an AudioContext while it is on screen, and gives it up on the way into the water.** A context is a device handle and browsers cap how many a page may hold open; the screen union in the shell makes the two engines mutually exclusive, and the menu's is faded out and closed as the match opens its own. They overlap for the length of that fade, under half a second. The click that leaves the port is a gesture the match may use (§12), and the match has nothing to say until the room does. Leaving a match is the same the other way round. Nothing plays before the first gesture — autoplay policy, and a game whose primary channel is audio cannot afford to look broken on its title screen.

---

## 11. Accessibility — Audio-Only Information Is a Bug

Because audio carries primary information, every audible fact **must** have a visual equivalent, and the game must be fully playable with the mix muted. This is a hard requirement, not a setting to be added later. One fact has none: which interval a name's tone is (§4, #2571). The game plays the same without it, and [ui-ux.md](ui-ux.md) §11 records the exception in its table.

- **Contact log** — a running, timestamped text feed of every detection event, at the fidelity the player earned: `T+04:12 · HEARD · bearing unknown`. Specified in [ui-ux.md](ui-ux.md) §10.
- **Visual-first preset** — inverts the precedence law: marks appear at ≤ 30 ms and audio follows. One toggle, no other behavioural change.
- **Exposure indicator** — the "you have been pinged" cue also renders as a screen-edge flash on the bearing of the pinging emitter.
- **Mono mode and HRTF off** — spatialisation is a rendering choice, never a source of information the mono mix lacks. Every sound with a position is placed in the middle, and the finished mix is folded to one channel, which is what reaches the sounds that have width instead (#2229). Tier-2 bearing must remain readable in mono via the contact log and the minimap.
- **Independent buses** — contacts, self-noise, world, music, UI, each with its own slider. Contacts may be boosted to +12 dB above the reference mix.
- **Speaker profile** — a compressed, small-speaker mix that preserves the 40–160 Hz contact band by adding harmonics rather than relying on fundamentals no laptop can reproduce. It carries that band, not the score's pedal below 40 Hz (§10). Built; see §12's scaffold status for what it measures and why it defaults on for a phone.

---

## 12. Technical Specification

**One graph, raw Web Audio** ([tech-stack.md](tech-stack.md)): every bus below is built directly on the AudioContext, the UI and music buses included. The contact bus needs per-voice filtering, side-chaining and sample-accurate scheduling that a wrapper cannot give, and once the engine owns that graph, handing the simple buses to a playback library would mean a second device handle and a second clock for a play/stop API the engine already has.

```text
AudioContext
├── musicBus  (the score, or the port's bed, §10) ──────────────┐
├── worldBus  (the water, residue, crystal, §6 and §9) ─────────┤
├── contactBus (hulls, creatures and ordnance, §3, §7) ─────────┼─► master ─► mono fold ─►
│    └── per-contact voice: source → biomeFilter → panner → gain │     speaker profile (§11)
│        and its tail beside it (§9): noise → envelope → panner  │
├── speechBus (the hail and the murmur bed, §13) ───────────────┤      ─► ceiling ─► device
├── selfBus   (own hull, drive, guns, sonar, §4 and §5) ────────┤
└── uiBus     (the interface's notice and cues) ─────────────────┘
```

| Constraint | Value | Reason |
| --- | --- | --- |
| Simultaneous contact voices | 8 | Beyond this the low band turns to mud and nothing is legible |
| Who has one | News first (§3). Then what is there over the echo of what has gone, the higher tier, the newer, the louder | A first detection is the one thing the ear is owed that the eye has not got. A Tier-4 track gives its voice up only to news: it is the only exact information the player has, and it is on the screen |
| Voice scheduling | Contact state on the 5 Hz Echo tick; a family's own event train on the audio clock | Contacts arrive on the tick, and anything smoother implies knowledge the server did not send. A mechanism's events are not that: they carry no server state, and holding them to the tick makes §8.1's faster families unrenderable — see below |
| Main thread budget | 1 ms per Echo tick | The Echo Layer already owns 2 ms server-side; the client must not spend it again |
| Audio thread budget | What nobody can hear is not rendered | A browser renders whatever is connected, at full price, at any gain, and this mix is mostly beds that are silent nearly all the time |
| Format | Opus in WebM, AAC fallback | Browser coverage without shipping two full banks at full size |
| Loudness target | −18 LUFS integrated, −1 dBTP | Headroom for the exposure cue, which is deliberately the loudest event in the game |
| Tab blur | Suspend the context, hold state, and play nothing that happened meanwhile or was still waiting its turn | An unfocused tab that keeps emitting contact voices is a nuisance, not a feature, and one that saves them up is worse |

**Determinism note:** audio is presentation only. No audio state may feed back into the simulation, and the mix must never be the reason two clients disagree.

### Scaffold status

The engine exists (`packages/frontend/src/audio/`): the bus graph above, the contact budget and
its order, tick-aligned contact state, tab-blur suspend, and the unlock.

**Getting the device, and getting it back** (#2229). A browser opens an AudioContext only for a
page its player has touched, and with a finger the press is not what counts: the release is. Both
engines listened for one press and then stopped listening, so on a touch screen the port was silent
for the whole of a first visit. Every gesture is offered now, until the device runs and again whenever
it stops, because a call or another app can take a running one away and nothing announces that it
may be had back (`unlock.ts`). A page already touched is not asked to be touched again. The click
that opened a match is over before the match is on screen, and waiting for the next one left a
player who sat and listened to a mission with nothing to listen to.

**A stopped clock is given nothing to play** (#2229). A hidden tab suspends the context and the
snapshots keep coming, and everything placed on a clock that is not moving lands on one instant: a
player who looked away for two minutes came back to every strike, blow and line of them at once,
11 dB over the battle they had left. What is state, the next snapshot describes again. What was an
event is in the log, which is where §11 says to find it.

**What the tick aligns, and what it does not** (#731). A contact's *state* arrives on the
Echo tick and is applied there — tier, bearing, range, freshness — because that is when the
server said it, and a mix that interpolated between ticks would be showing the player a
position nobody resolved. A family's **event train** is a different thing and is placed on
the audio clock ahead of the caller, because holding it to the tick does not protect
anything and costs §8.1 its fastest families outright: the Directorate's 9 Hz has a period
band of 0.092-0.131 s, every value of it shorter than one tick, so quantising it rendered
the swarm as one click per snapshot — on a caller ticking at an exact 5 Hz, a perfect
0.2000 s metronome, which is the beat §8 reserves to the Consortium, at the same interval
as the ordnance screw at the short end of its own wander, which §8.1 forbids by name and in
that direction. A live client's snapshots arrive on the network rather than on a timer, so
what it rendered there was one click per snapshot at whatever interval the snapshots came
in at — not a metronome, and not a mechanism either: a rate the wire chose rather than one
§8 did. An event train tells the player nothing the tick
did not: its rate and its strength are the clock and the family's own row, its wander is the
voice's own draw, and the one term of it that is server state — §3's decay, which lengthens a
fading contact's period — is read off the freshness the tick delivered and changes only when that does. The distinction is the one this table's reason column was
always making; it is written out here because the row's short form read as a ban on
sub-tick scheduling of any kind, and three files' comments had taken it that way. The plant's strokes and the
Lid's pulse are placed the same way (#2229): struck when a tick noticed they were due, 2.2 strokes
a second rendered as 1.67 and 3.4 as 2.5, so the machine ran at a rate of the snapshot's.

The **-1 dBTP ceiling in the table above is held by the graph** rather than assumed of the
material. It has to be: the buses are summed, the world bus doubles under Silent Running, the
contact trim may add 12 dB, and the exposure strike is meant to be the loudest event in the game —
all correct on their own, and together they reached 1.85, or 5.3 dB past full scale, which the
device turned into broadband distortion. The last node before the output is a soft-clip curve that
is exactly transparent below 0.6 and asymptotic to -1.4 dB above it, which leaves the true peak
under -1 once the shaper's own oversampling filter has rung past the curve. Deliberately *not* a
compressor: Chromium's `DynamicsCompressorNode` applies an internal makeup gain of 3-7 dB
depending on threshold, which would move the integrated target by an amount no other engine need
match.

**What the mix measures.** `tools/audio-meter` boots the production engine on an offline context,
ticks it as it renders, and reads the samples back to ITU-R BS.1770-4 with one bus up at a time,
or the two that one act comes out of, or all of them. A ceiling is a promise about the loudest instant; a player reaching for the volume
control is answering the other twenty minutes, and nothing in the repository could read that
number back until #663. It had then built its contact voices itself, with §8's families on and a
tick apart, so the figures it recorded for the reported scene were of one no player had been
played (#2229). Through the engine that ships, in LUFS at the output:

| | Integrated | Loudest 400 ms |
| --- | --- | --- |
| Exposure strike | | -12.6 |
| The Sounder's call, at rest and at full plant with a contact arriving | | -15.9 |
| A ping, with the two contacts it finds | | -16.8 |
| Breaking silence | | -17.3 |
| A hull or a building lost | | -18.4 |
| An own mine or charge going off, beside the ear and 2.4 km from it | | -18.5, -22.9 |
| A convocation's bell beside the ear and 3 km from it, five in turn, and all seven at once | | -20.4, -23.2, -19.3, -17.2 |
| A vent going off under a hull, and beside the ear | | -19.0, -25.1 |
| A ping that finds nothing | | -19.8 |
| A blow | | -20.3 |
| One contact arriving, Tier 2 and Tier 1 | | -21.4, -22.4 |
| The same two once known | -33 | -29.4, -30.3 |
| And with the force running silent | -28 | -24.0, -25.2 |
| Eight of those, a full bus | -23 | -17.1 |
| A creature turning, and eight of them roused with the force running silent | | -21.3, -13.8 |
| The hull in hand crossing the layer, a dive's plant, and the two together | | -22.1, -25.1, -21.5 |
| One own gun | | -24.8 |
| A held tone: a sowing's, a tuning's as it starts and as it ends, and the Second Chord's. A name's reads as a tuning's, whichever of the five it is | -28, -27, -23, -20 | -27, -26, -22, -18 |
| The crystal's reply | | -25.6 |
| A vent waking under a hull, its first five seconds and its last | -31, -26 | -22, -24 |
| A storm gathering on a hull, its first five seconds and its last | -32, -31 | -23, -27 |
| The same storm setting in, and standing | -26, -27 | -22, -24 |
| Ground groaning, a register up, and giving way, at any SIG | -36, -30, -25 | -32, -27, -23 |
| Plant, hull creak to full plant | -39, -33, -28, -23 | |
| Plant, running silent | -42 | |
| Open water, and in Silent Running | -41, -35 | |
| A thermal vent, and in Silent Running | -30, -24 | |
| The same on the West Wall, with its works | -29, -22 | |
| A plateau's rows or Sufficiency's galleries, and in Silent Running | -53, -47 | |
| The drowned city, and in Silent Running | -44, -38 | |
| The Rim, at the Lip, and an indraught at its height | -45 | -37 |
| Residue in Silent Running, one kind or all four | -35 to -37 | -32 to -36 |
| Crystal, and in Silent Running | -45, -39 | |
| Score, hull creak to full plant | -45, -43, -39, -36 | -39 to -26 |
| #663's scene at SIG 35, and at SIG 80 | -25, -22 | -18, -18 |

Two runs agree to about half a decibel, since the noise in the mix is not the same noise. A loss is
never the same twice by design: its row is the middle of the meter's twelve, which run about a
decibel either way, so it is over a blow every time and under a broken silence as a rule. The loudest
moment of a case with several contacts is one of many: it moves by up to a decibel and a half with
where their cycles start. Water turns over too slowly for that, and its rows are read over five
minutes, as the score's are.

Three of these are rules and not readings. **The exposure strike is the loudest cue**, a ping with
everything it finds included. That was swept, from one find to eight, near and far: struck in full
it leads by 2 dB or more in open water, and by about one and a half where a ping comes closest,
which is in a trench, where a contact is louder and heard twice, and out of silence, with all that is
known still forward (§4). That is with what is known 700 m from the ear or further. Eight known
inside 500 m take most of the lead away in open water and all of it in a trench, where for the three
seconds after a hull goes quiet the ping can stand up to a decibel over the strike. It had been 10 dB under a broken silence: its strike was an exponential
ramp down to nearly nothing, which falls 80 dB in the time it is given and so is 20 dB gone a
quarter of the way through. **Residue stays 6 dB under a Tier 1 contact that is no longer news**
(§6), read loudest moment against loudest moment, at rest and with the water open: about 7, and
least for the hum by itself. And a scene with everything in it at once,
contacts boosted by 12 dB, peaks at -1.1 dBTP.

**The low band is spent where it can be heard.** The plant's fundamental is 44 Hz, and a small
speaker radiates nothing there. It answers with cone excursion, which comes back as
intermodulation across the bands that do carry information, and a K-weighted meter calls the
result quiet. So the tone's level is up its own harmonic series, where a small speaker is
efficient and the ear puts back the fundamental it was not sent, and the self bus, alone, is
high-passed at 60 Hz (#663). This does not spend §4's reservation of the low band for a crush
cue: what is removed is below the plant's fundamental, where nothing is authored. The contact bus
keeps its bottom octave, because §11 pins the contact band at 40-160 Hz and a filter there would
delete the information the mix exists to deliver. §3's thump is voiced through its series for the
same reason. The series is identical for every unclassified contact, which is the tier rule
restated rather than bent.

**The contact bus holds a constant power** as voices arrive: one over the root of what they cost,
which is the sum law for sources out of phase (#663). They simply summed before that, and seven
peaked at +1.7 dBFS. What a voice costs is what it puts out and not that it exists (#2229). A
thump sounds for a quarter of its period and an echo fades to nothing, and counting each as one
turned a live contact down 9 dB under eight echoes of things that had left. Every voice scales
together, so nothing about which contact is louder than which changes. What arrives under a cue of
the player's own, as all that a ping finds does, is charged whole until it has landed: the ping and
its finds are one thing they did.
And what stands forward for a player gone quiet (§4) is charged as though it still stood back, which
puts a full bus 3 dB over the rule: charged for its five, it would come forward by two.

**With §8's families on it is charged for half** (#2254). A thump leaves the bus three quarters of
its period and a family's voice never stops, so charged like a thump a full bus of them stood five
over, and charged in full it would not come forward at all. At half it stands three over, as the
thumps do, before the levels below. Eight come forward by three, and one or two by the whole five.

**And each family has a level of its own**, set by what it measures. They were held at one gain, and
at one gain a square wave carries nearly 5 dB more than a sawtooth. Take eight known contacts of one
family, 250 to 950 m off and brought forward. Even at the half charge every family peaked over the
exposure strike in one water or another, the Consortium at -8 LUFS and torpedoes at -6. At its own
level each peaks at -13.5 or under, in any water. The bus does not charge less for a level, or it
would give it back. What it costs is that a contact alone and already classified arrives 2 to 5 dB
under a thump. The mechanism and its pitch say what it is (§8), and being louder does not.

For the law to be true the voices have to *be* out of phase: each starts at its own point in its
cycle and stands a few cents off the rest, where five tracks found on consecutive ticks had
cancelled to 17 dB under one of them. The last to start is the flattest, so that they go on parting.
The other way round, the sharp ones make up their late start, and everything found on one tick comes
into step two seconds later.

**A filter's Q is in decibels here** (#2229). Web Audio reads the `Q` of a low-pass or a high-pass
that way and every other filter's as a ratio. Butterworth is -3.01, and the 0.707 everybody knows
is a resonance. The self bus's low cut and the profile's three crossovers were written with the
ratio, and stood 1.7 dB proud at 88 Hz on the plant's loudest partial and 3.5 dB at 420 Hz in the
profile's, the middle of the band the hum was reported in.

**The speaker profile** (`speakerProfile.ts`) is a mix option on the output, after master and
before the ceiling, for a device that cannot play what most of this mix is made of: three quarters
of #663's scene lies between 60 and 200 Hz, because that is what a submarine sounds like. It is two
paths summed:

- a **cut** — a 24 dB/octave high-pass at 210 Hz. The direct path does not carry the low
  band at all. Above it sits a 9 dB high shelf at 600 Hz, which gives back some of what the output
  trim takes.
- a **harmonic path** — the half §11 specifies. It reads everything under 200 Hz, generates
  that band's harmonic series with a static non-linearity, and keeps only what lands above
  320 Hz, at the same slope. The fundamental is never sent and the ear puts it back, which
  is the same reconstruction that lets a telephone carry a 100 Hz voice through a channel
  starting at 300 Hz. A contact at 55 Hz stays a contact at 55 Hz rather than becoming one
  at 330.

**Replacement, not attenuation.** The first build put a -10 dB shelf on the direct path, reasoning
that a full cut was heavy-handed, so both paths carried the band. Ten decibels down is not gone, a
sustained tone is the most noticeable thing in any mix, and a reconstruction summed with the thing
it reconstructs is not a reconstruction. The slope was the other half of the same mistake: one
biquad a side leaks most of an octave either way, and the smear is the sustained low-mid a phone
turns into a hum.

**The drive was chosen by ear, and it is 8.** Too gentle and quiet material makes no harmonics, so
the profile stretches §4's scale; too hard and it flattens it. The setting that kept the scale
closest was the hum reported a third time after #681. A `tanh` driven that hard is a clipper: it
rebuilds the 44 Hz plant tone as a dense comb of harmonics 44 Hz apart, piled up between 300 and
450 Hz, exactly where a phone speaker is most efficient. Five loudness-matched renders of the plant
were played on the reporting phone, and this is the one the player said sounds right. A gentle
drive also makes little level, so the harmonic path is mixed back at 6. This section called it
drive 4 until #2229: a shaper reads its curve over ±1, the curves cover twice that, and nothing
scaled one to the other. The pre-gain is there now, the figures are the ones that were heard, and
the sound is the one that was chosen. The knee, likewise, is at 0.175.

§4's climb from SIG 10 to SIG 80 spans 15 dB through the profile and 15 without it. The trim is set
so that a contact arriving is as loud through it as the held tone it replaced. The shelf is what
leaves the exposure strike the loudest cue through the profile: at 5 dB it would be level with a
broken silence. It sits **before the knee** and on the
direct path only, because after the knee it lifts the harmonic path's comb with it (#1603).

**It defaults on where the device implies a small speaker** — a coarse pointer on a narrow
screen — on the same terms `reducedMotion` defaults to the OS preference: a player on a
phone should not have to find a setting before the game is bearable, and the default holds
only until they touch the control. There is no Web API that reports how big a speaker is, so
that test is a proxy and is written down as one. The game is for desktops, keyboard and mouse
([#1132](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1132)), so on everything it
runs on now this is a setting that starts off, and is there for a laptop's own speakers. The levels
above are the mix without it.

What it is not is a real compressor. The knee has no time constants, so it can stop a loud
passage running away and cannot lift a quiet one — `DynamicsCompressorNode` stays refused
here for the reason the ceiling refuses it, and that reason has not changed.

**What cannot be heard is not rendered** (#2229). A layer is connected to its bus while it has a
level and parted from it once it has faded (`layer.ts`), a parameter that is always moving is read
once a block rather than once a sample, a partial is built a few seconds before it sounds, and a
stopped voice leaves the graph. Together they are what paid for the water. Rendered offline, a
quiet match costs the audio thread 37 ms a second where it cost 65, one running silent 27 where it
cost 62, a crowded one 73 where it cost 207, and the port 19 where it cost 52. The tails (§9) are
written out for this reason. Eight contacts' of them put 15 more on a crowded match and none on an
empty one, and a single `ConvolverNode` with open water's length in it takes 41, with every water
wanting its own (#2239). The Wall's works are 23 while the ear is on the Wall, a city's walls and the
Mouth's indraughts 5 to 8, and a hush nothing.

The **music bus carries the port's bed and the score** (§10). The shell opens an engine with the
same buses and output as the match's and none of its layers; the match's score is silent until the
first own-force frame, and pedal-only under Silent Running. `score.test.ts` holds its composition
to the band law and to the tuned bed's pitches, and `audioEngine.test.ts` drives it through the
engine. On a phone the held breath is silence, by §10's design and not by accident (#1657): the
pedal is under the cut, and the first of its harmonics above 320 Hz is the 11th.

Contacts are sonified (§3): a voice per contact, panned with the authority its tier earned,
filtered by the biome it arrived through and, from Tier 3 up, by the thermocline where it is across
it (§9), and carrying from Tier 3 up, where the setting for it is on (§8), the timbre family of
whatever the server said it **is** (§8, §8.1) — one of the four navies, the creature
family, or the ordnance family. The mix asks what a contact is rather than whose it is, and
those six are the only answers it holds: a Tier-3 contact the server classified as none of
them keeps the unidentifying thump of the tiers below, because a mix with no identity has
nothing to say about identity. Its timing is the exception: it sounds while it is heard and is
let go between, where a contact with a name decays (§3, "Decay"). So the ear can tell a fixture
from a hull at the tier where the server has said the contact is no hull.

Nothing defaults. The lookup takes the identity and has no fallback branch, so a field added
to a contact later cannot quietly become a navy — the wire rule (CLAUDE.md) applied one
layer inward. It used to default to the Consortium, which is how every classified creature
and every classified torpedo came to sound like a Consortium hull.

The player's own loudness is implemented too — §4's four bands with their world-bus
attenuation, Silent Running's inversion, §5's three active-sonar events, the break-silence
transient, and §2's Precedence Law in both of its halves (the fade-in budget that keeps the
ear ahead of the eye, and the ducking chain that decides what wins when several things
sound at once).

**Nothing about the player's own force is inferred.** The Echo pass reports exposure
directly: `EchoSnapshot.exposure` says how well the player is currently seen, and
`EchoSnapshot.selfEvents` carries the discrete moments — transmitted, broke silence, was
lit, was hit, ran out of work, ended a held tone, was lost. All of it is resolved information about the player's own
units, so it leaks nothing, and the alternative was guessing. A SIG jump could be a broken
silence, a discharge or a descent; "am I being pinged" cannot be read off own-SIG at all,
and §5's cue is far too loud to fire on a guess. Four things are worked out by the client all
the same, the corridor, the vent or storm on a hull, an own charge going off and the hull in hand crossing
the layer, and what makes them no guess is below.

**A blow on the hull is audible once per engagement.** The `Damaged` event fires for
violence only — a gun, ordnance, a creature — never for crush attrition or the shallow
bleed, which are costs being paid rather than attacks being made. Its cue is a dull knock
and a rattle of plating, deliberately below the exposure strike, and the mixer collapses a
sustained battering into one blow per ten quiet seconds per hull: the log records the
first blow of an engagement (docs/ui-ux.md §5), and the ear and the record share the
window so they cannot disagree about what one engagement is. Hulls first hit on the same tick
are one knock and a row each (§5).

**A loss is told whole** (#2233). `Match.reap` is the one place a death is made real, so it is
where `Lost` is raised, and all 592 of those counted were told, once each. The event says what the
thing was, where it went down, and what took it when that was the water, the depth or a sinking
carrier. The client cannot always look it up. By then it is in no list, and though the client keeps
the snapshot before, one of the 592 was not in that either: a building begun and gone between the
two.

**And is as loud on one device as on another.** Everything in this section is read at 48 kHz. White
noise is spread over all that a device can carry, so on one that runs at 96 kHz half of it is above
hearing and what is left is 3 dB down, and a sound with pitches in it stays where it was. A loss is
half noise and stands 2 dB over a blow, and at 192 kHz would be level with one. So the noise is
raised by what the rate takes from it (#2261), once, in the one buffer every voice reads
(`noiseLift`). At 48 kHz that is nothing, and at 44.1 kHz it is 0.4 dB down. The slow walks that
swells and drifts are made of are not raised: none of a walk is above hearing at any rate, so
nothing is taken from it. `tools/audio-meter --rate 96000` reads the mix as that device plays it.

**The Lid has a voice.** "The Lid" above is implemented on the self bus: a second continuous
bed alongside §4's plant bed rather than a mode of it, because a silent hull can be souring
and a screaming one can be in clean water — folding them together would have made whichever
fact was quieter inaudible. The texture is driven from the server's own `OwnUnit.sourS`, so
the sound and the card count the same grace down and the `SOUR — BLEEDING` line and the
pulse change state on the same comparison. The bite is a `SourBleed` self-event raised on
the crossing edge in the pressure system, which is the one place in the simulation that
knows the exact tick a grace ran out — and it is the single exception to `Damaged`'s
exclusion of attrition, granted because sour exposure is the only attrition in the game with
a moment in it before the end. The end itself, of this or of crush, is a loss, told as any other.

**The ui bus finally carries something.** The idle-harvester notice — two soft descending
taps — is its first producer, and it sets the bus's register: the interface speaking, not
the water. It claims no precedence rung and ducks nothing, because a chore may not quiet
a contact; that the ui bus sits outside the ducking chain is now load-bearing rather than
incidental.

**Three interface cues, off by default** (#1600). Three things the interface does get a soft
tap of their own on the ui bus, behind **Interface cues** ([ui-ux.md](ui-ux.md) §14): an order
that paints a marker (move, attack-move, attack, harvest, board and rally,
[ui-ux.md](ui-ux.md) §12), a structure placed, and a press the shell refuses with its reason on
the hint bar ([ui-ux.md](ui-ux.md) §7). Stop, hold, the toggles and the ability keys give no
order cue. A refused one sounds the refusal like any other press, because the refusal covers
every press the shell turns down with a reason (#1600's "a failed command"), so a player never
has to guess which refusals tap. Off is the game §1 describes, where a sound means something is in the water and a cue
on every click would teach the player to stop listening. The toggle exists for the player who
cannot yet read the water and gets no word that a click landed. It is the timbre toggle's
precedent (§8, [#731](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/731)): what
it adds is reversible in one checkbox. Each cue keeps the notice's three rules: it sits above
the 40–160 Hz contact band, claims no precedence rung and ducks nothing. They sound at the
click, as the marker paints there (ui-ux.md §12), so they say the interface took the input and
never that the room did. The room refuses a bad order or an illegal site silently
(`wire.ts`), and a cue that waited for the room's answer would wait forever on a move it
accepted. Nothing they say is audio-only: the marker, the placement ghost leaving the cursor
and the hint bar's reason carry each one (§11). A cue of the same kind within 60 ms of the last is dropped, so
one click that sends harvesters and their escort is heard once.

**Speech has a bus** (§13). A `say` beat is hailed in its speaker's register — five
synthesised signatures, one per voice of docs/culture.md §3, then a murmur bed for the
reading — on a bus of its own with a rung under contacts, a trim that can go to zero, and a
whisper under the silence order. No line is recorded; the log is the caption.

The one thing deliberately withheld is the pinger's **position**. The victim gets a bearing,
which is what §11's screen-edge flash asks for. A ping resolves by hard radius while the
pinger's own self-reveal travels by propagation, so in a masking biome a player can be lit
by something they cannot hear back — sending coordinates would close that gap on their
behalf. So a side gets **one bearing per ping**, from the nearest of its units the ping lights, and
its other lit units are told they were lit without one: two bearings are two rays that meet on
the pinger, which is coordinates by another route (#1290). Only a unit or a
structure is told: ordnance has no ears. The mix strikes once per bearing, panned, and adds
no centred copy beside it, so the panned strike keeps its image. Every lit hull is told on the
ping's first pass (below), so a tick that tells a side it was lit always carries that side's
bearing (#1300). The mix's unpanned strike for a tick with none, and its one `bearing unknown`
row, are a fallback no server tick now reaches, which leaves #1306's edge flash nothing to mark.

**The self bed follows the fleet's SIG**, its loudest unit and never a structure. A base six
kilometres away would pin the bed at "full plant" for the whole match, making the entire scale —
Silent Running's inversion included — inaudible. The HUD's number folded structures in until #623,
and has been the same figure since.

**Being lit is an event, not a state.** A ping reveals for three seconds, which is fifteen
Echo ticks; the first implementation fired the strike on every one of them, measured at 42
strikes for a single ping. The pass now tells a transmission's lit hulls on its first pass and
never again, so a hull is told once. A hull that enters the radius part-way through is told
nothing (#1300): the radius is published, 900 m for the button and 808 for a picket, so the
pass on which a hull crosses it, with the side's one bearing, fixes the pinger to within
metres. Keyed per transmission, not per side, since a side first lit late would leak the
same way. The pinger still resolves the late hull, and the ping's own noise still reaches it
by propagation like any other listener; only the strike is withheld.

**Where fidelity is enforced.** The renderer assembles the contact picture the mix is
allowed to hear and *withholds* bearing and range at Tier 1 rather than blurring them —
there is nothing to blur, because a Tier-1 resolution reports the listener's own position.
The mixer forwards what it is given and never re-derives geometry, and the voice refuses to
pan a tier that has no bearing even if handed one. Three layers, all defaulting to silence
about what was not sent.

**The mix is told what the chart knows.** An own ping's echoes come off what that ping's own
snapshot carries and are placed from the ear, where their contacts are heard. A lock's time is
handed to the tone and to the brackets together. Whose ping a strike was is whatever contact stands
on its bearing (§5). Which contacts are across the layer is their depth, from Tier 3 up, against the
depth of the hull in hand (§9). That much is worked out in the renderer, off the
snapshot, and not asked of the server. **Which pings nobody ordered is asked**, and `SelfEvent.routine`
answers. It cannot be read off the hull's SIG, 80 for a picket's cadence against the button's 95
([systems-echo.md](systems-echo.md) §5): kelp and a cold shock current add to what a pinging hull is
heard at where a Spore Veil takes from it, so a picket in kelp would be the commander's ping, and
the commander's own beside a veil a picket's (#2229).

**Measured** in the headless client, in the prologue and in a skirmish, with eight contact voices
sounding: **0.1-0.2 ms** per Echo tick at the median and 0.3 to 0.5 ms at the ninetieth percentile,
against the 1 ms budget. A match's first tick goes over it, at 3 to 6 ms, because that is the one
that builds eight voices at once. The tick a loss sounds on can go over it too, by a little: its
sixteen resonances are the dearest thing any cue builds, at 0.6 to 0.8 ms on a busy machine. Any
other that does has built nothing, and was waiting on the rest of the page. The engine reports both
the worst case and the most recent tick, because a budget blown only while *building* voices is a
different problem from one blown every tick, and a worst-case figure alone cannot tell them apart.

**Held by a test, in counted work rather than milliseconds.** The millisecond figures above
are a measurement, not a gate: a wall-clock maximum is the noisiest statistic a shared
runner produces, and asserting on one buys a flaky build rather than a fast mix. What
`packages/frontend/test/audioEngine.test.ts` asserts instead is what a tick *builds*, which
is a property of the algorithm and identical everywhere — a tick with nothing pending
allocates no node at all, and twenty ticks of an unchanged contact picture build no voice
and allocate no node, because the mixer finds every voice already in hand. It boots the
real engine against a stubbed `AudioContext` and holds the rest of this section too: every
bus reaches master through its own trim, the score gives way once to a contact that arrives and
not at all to one already known, the voice cap holds however many returns arrive, a frame is
inaudible until the tick applies it, a resent one-shot does not fire twice, contacts trim to
+12 dB and nothing else above unity, a stopped clock is given nothing to play, a stopped voice
leaves the graph, and a client with no `AudioContext` at all stays fully playable in silence
(§11). The stub's clock stops when its context does and its `resume` can be refused, because one
that was born running and never stopped is why four of those went unnoticed (#2229).

Two things a reader might expect here and will not find, both deliberate:

**A sidechain compressor on the music.** Web Audio's `DynamicsCompressorNode` has no sidechain
input — there is no way to key one node's compression from another node's level. The score gives
way by §13's table, written on the Echo tick from what the contact mixer knows to have arrived. It was
also ducked by a level measured off the contact bus, from before that row could be reached (#707),
and the two together took it 19.6 dB down under anything tracked (#2229).

**Voices are synthesised rather than sampled.** The repository ships no audio assets, and
sonar is unusually well suited to synthesis — tonal returns and filtered noise beds are what
the material actually is. The buffer path is in place for when banks exist; the Opus/AAC
format requirement in the table above applies to those banks, not to the prototype, and so do
the size budget and loading story in [tech-stack.md](tech-stack.md), "Audio assets".

**Tuned water is built** (§9, "Tuned water"). The Fields have a bed with notes in it — a just
dyad at 880 and 1,320 Hz over the world bus, a third at 1,100 where the ground rises into
chapter-house country or the map names a house, and a fourth voice that is a Standing Wave's own interval placed over the
canyon's and panned to the line. It is built with the graph rather than on first crystal, so the
whole of its cost is outside the tick. The crystal share is a 9×9 sweep of the public terrain grid
around the ear, the same sweep the water is mixed from, and the chord's datum — the deepest crystal cell on the map — is swept once and cached until
the ground changes.

**The corridor is the first thing in the mix assembled by inference rather than by report**, and
§9 is explicit about which kind. The wire does not carry `paired`, so the reading is the pairing
rule applied to two completed, singing nodes of one commander inside the pairing range — exact
except for a node still paired to a dead partner with a third standing nearby. That is a departure
from "nothing about the player's own force is inferred" above, and the reason it is allowed where
the exposure cue was not: this one is arithmetic over facts already on the player's screen rather
than a guess at a fact the server withheld, and its failure mode is a bed voicing a line that is
not there rather than an alarm firing on nothing.

**The vent under a hull is the second** (§4, "An eruption"), and it is an alarm. It may be one
because nothing was withheld and nothing is left over to get wrong: the ring and its phase are the
server's, sent to this player as they stand, the hulls are the player's own, and the server burns
what is within that ring by the same distance from the same centre (`applyEruption`). A storm is read the
same way (§4, "A storm"; `applyStorm`).

**An own charge going off is the third** (§4, "Your own charge going off", #2512). The server lists
the player's own pieces with the SIG each stands at, and a mine or a charge is louder than it stands
at only while it rings, in a Spore Veil too (`hasGoneOff`). The picture starts a blast by the
same test, so the ear and the eye have one.

**The hull in hand crossing the layer is the fourth** (§9, "Crossing the layer", #2463). Its depth is on
the snapshot and the thermocline's is a published constant (`layerWatch.ts`).

**What this document asks for and the mix does not do.** There are two, and one is deliberate. The
Abyssal Trench's *axial* behaviour needs PF as a function of bearing, which the simulation does not
model, and voicing it would be the mix claiming to know something the game does not. The other is a
gap:

- **Which works they are.** One set of pumps runs from the Holding to the Vein, where a grid-walker
  *knows which sector they are in by the note of the circulation* ([habitats.md](habitats.md) §3), and
  the freight screws in the Wall's hum are not in it.

---

## 13. Speech — The Voice in the Water

Twenty-eight mission documents carry a §12 of lines, and until #381 every one of them was read and none was heard: the `say` beat carried speaker and text to the mission log beside the orders panel ([ui-ux.md](ui-ux.md) §10), at the times each document's §12 gives, and this document owned no bus for a voice. This section is that bus, and the cast that speaks on it.

**A channel first, and a cast of signatures on it.** No recorded line ships, and none is specified here — *The cast*, below, says why not now. [culture.md](culture.md) §3 has five voices and §6's test is *which faction could not have said it*; a speech channel whose four Sorrowgate voices sounded like one narrator would have failed before the first line played. So what the mix does is narrower than reading the line aloud, and more honest: it says **somebody is speaking on this channel, and it is one of these five** — and, since #403, *which* of the people in that register it is. The words stay the log's.

### The hail

Every line opens with a **hail** — 600 ms of signature in the speaker's register's material. Four of the materials are §8's timbre families, carried into speech so a player who has learned a faction's drive by ear already knows its voice; the fifth is new, because §8 has four rows and §3 has five voices. The table below is each register's **plain** hail — the chorus's, in *The cast*'s terms; a named speaker's is the same mechanism at their own fundamental and cadence.

| Register | Self-description ([culture.md](culture.md) §3) | Material | The hail |
| --- | --- | --- | --- |
| Bathyarch Consortium | *the concern* | Machinery under load — steel, reciprocating | Three strikes of a 68 Hz square on a fixed period. The only voice with a beat in it |
| Pelagia Commune | *the plateaus* | Breathing — muscle, fluid, arrhythmic | One swell at 52 Hz with air in it, its pitch drifting up and back, that does not repeat |
| Abyssal Directorate | *the cohorts* | Many small things agreeing | Six triangle ticks around 140 Hz that start scattered and land together — heard *organising* |
| Hadron Knights | *the Order* | Pure tone — crystal, sustained | One 196 Hz note, clean attack, long release |
| The Sorrowgate court | *the court*, *the record* | A dead room | A single dry tap of high-passed noise, 25 ms, no tail and no tone |

The court's is the fifth because it is the one voice that is not heard through water. Every other hail carries the Rift in it — a beat, a breath, a chorus, a note — and the court speaks from a place that is not the Rift: a room with no water in it to carry anything ([culture.md](culture.md) §3, "the one voice in the Rift that describes a room without joining it"). A tap with no tail is what such a room sounds like.

### The murmur bed

After the hail the channel stays audibly **open** for as long as the line takes to read — band-passed noise gated at a syllable rate, in the register's own band and cadence (the concern's gate is metronomic, the plateaus' never repeats), and never voiced: no formants, no pitch, nothing a listener could take for a word. It reads as *someone is speaking on this channel* and as nothing more specific than that.

**The five are one loudness and five materials** (#2229). A hail had spanned 16 dB from the quietest register to the loudest, with the plateaus' and the concern's almost wholly in the contacts' band, so on a laptop two voices out of five were not there. Each is levelled to the rest, and the breath and the machine have enough above the band to be told apart on a speaker that has none of it. The bed is levelled too, to be heard between a contact's thumps, and its gate really shuts between syllables.

The length is the line's: **fifteen characters a second, never under 1.5 s, never over 8 s.** A player with their eyes on the water hears the channel close when the line would have been read, which is the cue to look at the log if they have not.

### Where it sits

Speech has its own bus (`speechBus`), trimmed like the others, and a rung in §2's chain:

> self-exposure › contact › **speech** › self › world › music

Information outranks a voice: a contact arriving mid-sentence dips the speaker and never the reverse, because a line is authored and the log already has it while a contact is news. A voice outranks atmosphere. The table, as `precedence.ts` transcribes it — a rung never ducks itself or anything above it, and the pairs that predate speech keep the values they had:

| While this sounds | contact | speech | world | music |
| --- | --- | --- | --- | --- |
| Exposure (§5) | 0.55 | 0.3 | 0.3 | 0.3 |
| A contact arriving, for as long as it is news (§3) | — | 0.55 | 0.3 | 0.3 |
| **A line** | — | — | **1** | 0.5 |
| An own cue — the ping, a broken silence, a blow, a loss, the bite, an own charge going off, a bell of the player's own, the hull in hand crossing the layer, a vent waking or going off under a hull, a storm gathering or setting in on one, the crystal's reply to a held tone, though not the tone | — | — | 0.55 | 0.3 |
| The world | — | — | — | 0.55 |

**The last row is the Sounder's call and nothing else's** (§5). The water under everything is not an event and must not hold the score down for a whole match, so the bus sounding is not a claim on it.

The world's cell under a line is deliberately **1**. The world is what a player listens to for whatever has not been said yet, and a voice that talked for eight seconds over it at −10 dB would shut it for as long. §5's Sounder call is out of reach of the whole column: it goes to the world's slider past the bus this table writes. The self bus has no column at all, for the same shape of reason: it carries the exposure strike and the ping, which are the top of the chain, and a bus-level duck to make room for anything would cut the loudest event in the game. A line sits *over* the player's own noise and the water, and on the chain it presses down the score and nothing else. **The water gives it room by itself, and only where there is too much of it**: while a line is up, a vent stands no higher than open water does. Its roar is 12 dB over that, and a force running silent lifts it by six more just as the line drops to a whisper, so without this the channel would be open with nobody able to hear it.

**The plant is on the self bus and is not the bus** (#2229). It is the one thing there that is atmosphere, and at full plant it was louder than the strike it was sounding under, so a player who had been lit while loud was told by nothing they could hear. It stands back by itself while an exposure, another own cue or the Sounder's call sounds, and the bus is still never written.

### Under a silence order, and under Silent Running

A briefing voice that keeps talking at full level while the player is ordered quiet is not loud. It is **wrong**: the court has told the flight that twenty SIG is the ceiling ([mission-sorrowgate.md](mission-sorrowgate.md) §4), and a mix that hailed the court's own observer at full power would be contradicting the court in the same breath.

So while the mission view carries silence-debt — `debtS > 0`, the one signal the client already holds, and the same number the debt gauge shows — or while any own hull is running silent, the channel is kept open at a **whisper**: the hail drops **−6 dB** and loses its top octave (a low-pass at half the register's own ceiling, so each voice loses *its* top and the court is thinned by the same amount as the concern), and the murmur bed runs **half as long**. A low-power link, kept open. It never mutes, because the log is the caption and the ear is owed the cue that a line landed — a line the player did not hear land is a line they will not look for.

The rule is read as the line arrives and rides the line: a line spoken under the order and one spoken after it lifts are each hailed as they were when spoken.

### Accessibility

§11's rule holds with nothing added. The log stays; **captions are the log**, and a line's text was on screen before this section existed. The speech trim can go to zero and nothing is lost. Under the visual-first preset the hail is neither delayed nor inverted — there is nothing to race, because the line and the log row are the same event, queued from the same message.

### The cast

The channel came first: #381 built it and deliberately not the cast, and left the choice open: recorded lines, or a voice per speaker. Two shapes were honest. This section picks one and sequences the other.

**Chosen: a synthesised voice per named speaker, inside the register's material.** A speaker's voice is a **signature** — the register's own mechanism, the concern's strikes or the plateaus' breath or the cohorts' ticks or the Order's note or the court's tap, at *that speaker's* fundamental and cadence. Sull's note is not Vrey's; the chair is one particular machine. It is authored as data (`CAST` in `speechVoice.ts`), ships no asset, loads with the client, and passes §6's test structurally rather than by care: a signature cannot leave its register's material, so no voice can be mistaken for another faction's, and inside the register the ear is handed one more fact — *who* — that the log row already held. The murmur bed is signed too, in the speaker's own cadence, so the channel stays theirs for the whole reading and not for the first 600 ms.

**Not now: recorded lines.** Three reasons, in the order they bind. The literals carry 233 `say` beats — 37,700 characters, forty-two minutes at §13's reading rate and longer performed — in five registers, which is a cast, a director per register and a production pipeline before the first line is heard. The repository ships no audio asset: forty-odd minutes of Opus at 24 kbps is 7.6 MB, for a client that loads in a browser tab and that §11 requires to be playable muted — so the loading story is not a folder but a system: optional, fetched behind the match, and the hail playing when the line has not arrived. [tech-stack.md](tech-stack.md), "Audio assets", now holds the size budget and that loading story (#1601). And a recording fixes one performance of a text this bible still edits. What still has to be true first is a direction document per register. When it comes, a recorded line **replaces the murmur bed and keeps the hail** — the hail is the register test, and a performance does not get to skip it — so nothing built here is thrown away, and nothing here waits on it.

**Who has a voice.** An entry in [characters.md](characters.md), and one crew besides. That is the twelve commanders, Arbiter Halloran, and **the charting pair** — the one crew the campaign hears from all four sides: the plateaus' own at the Second Seeding, the concern's contact at Prospect, the cohorts' at the First Arrival, the Order's at the Rim and the Chord. Everyone else in the sixty-odd speaker strings — the Watch-Speaker, the stalls, the watch, the ground, a Clerk of the Ninth Board, a Yardmaster — speaks as the register's **chorus**, which is its plain hail. A chorus is named by the register's other word for itself ([culture.md](culture.md) §3): *the grid*, *the bloom*, *those below*, *the chapter*, *the record*. A voice is a thing a character has, and a character is a thing that document has an entry for; the rule is stated so the next name added to a literal does not quietly acquire one.

**The speaker key.** `MissionSpeaker` in `@echoes/shared`: the twelve, Halloran, the pair, and the five choruses. It is resolved **on the server**, from the speaker string — given name and surname together, so *Ottilie Marr, on the sower* is the bloom and not the Tidespeaker, and *the Cohort-Prime of the row* is those below and not Adze — and to the register's chorus otherwise; a literal may author `speakerId` on a `say` beat for a line whose string does not name its speaker, and none yet needs to. The free text stays, for the log. The wire carries both `voice` and `speakerId`: the register so the client hails with nothing to derive, the speaker so it can sign, and `missions.test.ts` holds every line in every mission to the union and to its own register. A speaker id is authored data about an authored line the observer already holds, and discloses nothing the speaker string did not.

**The signatures.** Every figure is anchored in the entry it belongs to.

| Speaker | Register | Signature |
| --- | --- | --- |
| Executor Odile Varr-Kest | the concern | 54 Hz at 3.2 syllables a second — the lowest and slowest machine in the concern. One particular machine, and the pace of a names list read in full |
| Foreman Corwin Osk | the concern | 76 Hz at 4.6 — a working machine, at the Vein's pace |
| Underwriter Baen Tull | the concern | 90 Hz at 4.4 — an instrument, not a press: the lightest machine in the register |
| Tidespeaker Ysolde Marr | the plateaus | 46 Hz at 2.2, wander 0.9 — the slowest breath in the Rift and the one that least repeats. She convenes and cannot order |
| Bloomwright Sefa Anholt | the plateaus | 60 Hz at 3.1, wander 0.7 — a breath shorter than it wants to be |
| Warden Juno Teel | the plateaus | 56 Hz at 2.9, wander 0.5 — the one plateaus breath with something regular in it, and still never the same twice |
| The charting pair | the plateaus | 52 Hz — the register's own — as **two** swells, the second four per cent sharp and 40 ms behind: two breathing together, not quite in step |
| Undermarshal Setha Korrin | the cohorts | 112 Hz at 4.2, scatter 0.15 — the lowest swarm, born deepest, and the most gathered |
| First Cantor Vehl Ossary | the cohorts | 128 Hz at 3.6, scatter 0.25 — the slowest cadence in the register. Liturgy |
| Cohort-Prime Adze | the cohorts | 170 Hz at 5.8, scatter 0.2 — the highest and quickest: the fifth generation, at the limit, and happy |
| Choirmaster Ivane Sull | the Order | 262 Hz at 3.0 — a fourth above the Order's G |
| Chapter-Master Halden Vrey | the Order | 147 Hz at 2.6 — a fourth below it. Sull's and Vrey's notes are the two the Order's own sits between, and without it they are a seventh: *nothing good has ever been said twice* |
| Voice Ren Kalliso | the Order | 196 Hz — the Order's own note — at 3.5, through a wider bed (Q 4 against the register's 6). The Order's most ordinary person sounds like the Order and talks like a soldier |
| Arbiter Mosk Halloran | the court | a heavier tap, high-passed at 900 Hz against the register's 1,200, read at 2.8 — the count, said aloud and left to sit. Spent on the prologue's four opening lines (#726) |
| *the grid*, *the bloom*, *those below*, *the chapter*, *the record* | each | The register's plain hail, unchanged |

Within a register no two signatures share a fundamental and a cadence, and every signature keeps its register's law: the concern's machines are all metronomes, and none of the plateaus' breaths repeats.

**How a signed line and the channel share the bus.** Nothing above this subsection changes. The signature *is* the hail and the bed, so the rung, the duck table's speech row and the whisper rule apply to it as they do to a chorus's — a signed hail whispers at −6 dB and loses the top octave of its register's ceiling, not of its own fundamental. Two lines on one tick still overlap, and the rung is held for whichever runs longer. §2's *ear before eye* has nothing to race here: the line and the log row are one event, queued from one message.

**The three debts, paid first.** Three mission documents named a line the hail could not pay, and each is the first content of the cast. [mission-item-nine.md](mission-item-nine.md) §13's chair, transmitting: Varr-Kest's conditional line is now the chair's own machine, and [mission-second-chord.md](mission-second-chord.md) §13 matched that debt with Sull's line at the Collapse, which is signed by the same rule. [mission-tolerance.md](mission-tolerance.md) §13's two conditional lines — the campaign's centre — arrive in her voice and in no one else's in the register. And [mission-second-seeding.md](mission-second-seeding.md) §13's 05:30, the pair's line spoken by the player's own hulls to the concern: it is signed as *the pair's* — the same two breaths the concern heard at Prospect's 05:30 and will hear again at the Rim — so a player hears that it is their own pair, and not the plateaus in general, before reading whose it is.

**Korrin's silence is its own.** [mission-first-arrival.md](mission-first-arrival.md) §13's largest item — *a thing an actor does not say* — is half paid by the cast by construction, because the record's note at 20:30 is authored under her name and now keys the channel in her voice with a text that is not hers. The other half is a beat the format does not have: a channel keyed open and closed with nothing said, a hail with no bed, and a row in the log with no words on it. That is a decision for the First Arrival's document and a beat kind after it, not a signature, and it is left where that document put it.

### What it is not

**It is not a side channel.** A line is heard when its beat fires and never earlier, and never for a beat the observer did not receive: the hail is queued from the same `missionLine` message that writes the log row, and the register rides the line from the server — resolved there, so a beat with no authored voice arrives already in the player's own and the client infers nothing. An audio rendering of authored mission data the observer already holds discloses nothing new.

**Nothing here feeds back.** §12's determinism note applies unchanged: the simulation never learns a line was heard, whispered or trimmed away.

### Scaffold status

**Built** (#381): the five hails, the murmur bed and its reading rule, the `speech` bus and its trim, the rung and its table, the whisper rule, and the register on the wire — `MissionVoice` in `@echoes/shared`, `voice` on the `say` beat and on `MissionLine`, authored on the minority of lines spoken by somebody other than the player's own faction and defaulted to the player's register otherwise. Sorrowgate's four voices in the water are the first content, and they are four registers by construction — the Order at 06:20, the concern at 08:59, the cohorts at 09:20, the plateaus at 10:40 — and `missionRuntime.test.ts` plays the mission and asserts they arrive as four different voices. **The court's hail carries content since #726**: Halloran reads four lines into the same mission's opening window, at 00:20, 01:00, 01:50 and 02:40 ([mission-sorrowgate.md](mission-sorrowgate.md) §9), so the fifth register is no longer built-and-unspent. The briefing and the objective readings are still read before the socket opens and are still not beats.

Drenn's line leads her 09:00 ping by 1 s (#2478). The mission moves the `say` beat,
not the ping. The name on the log and the hail travel together as before. The exposure
strike still takes precedence over the murmur, but no longer buries the hail.

**Built** (#403): the cast — `MissionSpeaker` in `@echoes/shared`, nineteen values; `speakerId` on `MissionLine`, resolved server-side from the speaker string and to the register's chorus otherwise, and authorable on the `say` beat; `CAST` in `speechVoice.ts`, a signature per speaker in its register's material, the choruses being the plain hails; and the three debts above as the first content. `missions.test.ts` holds every line to the union and to its register and names the three lines; `speechVoice.test.ts` holds the table to this section — every signature in its register's mechanism, every named one distinct from the chorus's in fundamental or cadence, no two alike within a register — and drives `playHail` through a recording context to show the chair's line and the pair's are scheduled at their own figures and not the plain hail's. Vrey and Sull no longer share the Order's note.

**Not built**, and not this section's to build: recorded lines, on the terms *The cast* states; the Collapse's thirty seconds at SIG 100 as a *sound*, which is §5's business, not speech; and the withheld half of Korrin's silence, which is a beat kind and the First Arrival's decision. Nothing here feeds back, still: §12's determinism note applies to a signed line exactly as to a plain one.

---

## 14. Related

- **[systems-echo.md](systems-echo.md)** — the mechanic this mix carries
- **[ui-ux.md](ui-ux.md)** — the visual half, and the accessibility mirror
- **[bestiary.md](bestiary.md)** — what shares the Tier-1 band with you
- **[environments.md](environments.md)** — biome PF values the DSP chain implements
- **[art-direction.md](art-direction.md)** — the visual language this sits inside
- **[tech-stack.md](tech-stack.md)** — Web Audio and the performance budget
