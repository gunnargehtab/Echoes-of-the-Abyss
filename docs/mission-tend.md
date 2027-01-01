# The Second Seeding 1 — Tend

> The first mission of the Commune campaign ([campaign.md](campaign.md) §5), specified. The
> third mission document the bible carries, to the pattern
> [mission-sorrowgate.md](mission-sorrowgate.md) sets: everything here is authored — the
> forces, the water, the beats, the numbers and the text — and code transcribes this document.

**Setting:** Marr Plateau, the Rift's north shoulder, 214 PC ([world-map.md](world-map.md);
[characters.md](characters.md)).

**Mission id:** `seeding-tend` — namespaced by campaign, per [campaign.md](campaign.md) §1.

---

## 1. What a Working Day Is

Marr Plateau is one of the great garden terraces: kelp columns forty metres tall, farm rows
marked in bioluminescent trail, the pale ceiling of the Lid glowing overhead at midday — the
closest thing to a sky anyone in the Rift has stood under ([world-map.md](world-map.md)). It is
the quietest inhabited water in the setting, and this mission is one tide of its ordinary work.

**Nothing attacks the player in this mission**, and the campaign row says so in advance because
the design depends on the player slowly believing it. Three facts about the water make it true,
and none of them is a fence:

**The Drift cannot climb here.** The plateau's working water is 250–320 m. A Draymaw pack's
pursuit band tops out at 500 m, a Hollow's country is the trench walls, and a Sounder's is the
deep basins ([bestiary.md](bestiary.md) §4). The pack the player will hear working the foot of
the drop all day is real, is exactly what it sounds like, and physically cannot arrive. The
Shelf's safety from the Drift's predators is not this mission being gentle — it is the depth
rules doing what they always do, and it is why the Rift's food grows where it grows.

**The drop carries.** The plateau's southern edge falls away toward the Mid-Water lanes, and
the bare slope carries sound the way bare rock does. Everything that moves on the lanes below
is audible from the gardens minutes before it matters — which is the other half of the
plateau's safety, and the mission's whole information economy. Quiet ground beside loud ground:
the Commune heard everything and are heard nowhere, and one tide of working that arrangement
teaches the faction better than any brief could.

**What listens does not shoot. It files.** The Consortium runs a charted survey along the drop
lane today, under grid right-of-way, entirely legally. What its instruments hear, its ledgers
keep — and a garden in a ledger is halfway to being an asset. The stake of this mission is not
a hull. It is whether the day ends *unfiled*, and the campaign will spend six more missions on
what that word was protecting.

Nobody on the plateau says any of this. It is the ground the mission stands on.

---

## 2. Whose Hulls the Player Commands

**The player commands Marr Plateau's working day: three tenders and two watch scouts, grown by
the plateau, crewed by the people whose plateau it is.**

The Commune does not field a mission force; it *is* one, on days when the work needs doing
together. The tenders are the bloom's own freight — Harvester hulls in the Commune manner,
chitin and pigment, dredge gear grown for lifting rather than cutting. The watch is two Light
Scouts, the Commune's own hull, whose sensor suite is most of the ship
([units.md](units.md)).

**The watch is unarmed because the day is.** No hull in the player's force carries a weapon —
not struck ceremonially, as the court struck them ([mission-sorrowgate.md](mission-sorrowgate.md)
§3), but simply not grown, because a garden's watch is ears. This is the Commune's doctrine
stated as a force list: they lose any fight they did not choose ([factions.md](factions.md)),
and the campaign's second mission is about exactly that. The first is about the life that
arrangement buys.

**Engine bound, stated so nobody corrects it into a bug.** The player's force and the plateau
carry the Commune faction value; the survey pair carries the Consortium's. Two factions, one
mission, no lobby — a mission seats its own parties ([mission-sorrowgate.md](mission-sorrowgate.md)
§2 established the pattern).

---

## 3. The Working Force

| Hull | Count | Stats | Why |
| --- | --- | --- | --- |
| Tender | 3 | Harvester hull, Commune-grown · **SIG 18 working** / 8 idle · HYD 30 · PR-1 ([units.md](units.md); [economy.md](economy.md) §6) | The bloom's freight. 18 is the Commune's whole economic identity in one number — the figure everyone else harvests at 50 against — and this mission is where the player learns to feel the difference rather than read it |
| Light Scout — the watch | 2 | SIG 6 idle / 12 cruise · **HYD 70** · PR-1 | The best mobile ears outside the Directorate. The watch's job is the mission's verb: listen down the drop, and give the plateau its minutes of warning |

**Each hull goes by its name on the selection card**: *Tender One*, *Tender Two* and *Tender
Three*, *Watch One* and *Watch Two* ([ui-ux.md](ui-ux.md) §9, "The card names a mission's
hull"). Two loads ride one named hull each, so a gloss has to be able to say which: the
jellies are Watch One's to move, and the gift is Tender Three's to carry (§9, 10:35).

**Each says where its work stands.** A share load is ninety seconds of standing still in the
Gardens, and nothing about the hull changes while it runs. So its card, its row and the hint say
whether the work is running and until when, what has stopped it, and when the load is aboard
([ui-ux.md](ui-ux.md) §10.5, "A load says where it stands"). Three tenders used to stand their
ninety seconds under `0 of 3` and `FOLLOWING FLOOR`, and one in Silent Running stood them for
nothing, unsaid (#2587). The share's three loads are counted by name. Tender Three at the Holdfast
with only Teel's bread aboard has brought no share in, and until #2587 it counted as a load.

### What the force does not carry

1. **No weapons** — §2. Nothing in this mission is solved by shooting and nothing shoots, so
   the force list makes it a property of the data, the prologue's own argument.
2. **No active sonar.** [campaign.md](campaign.md) §10 withholds the ping until mission 3, and
   the Commune's diegetic form is the simplest of the four: the plateau has never owned one.
   An instrument whose entire function is to be heard is not a thing a garden grows.
3. **No throttle.** The tenders' working figure is authored, not set — the bloom is brought in
   at the pace the bloom offers, and the four-position lever stays out of the player's hands
   here for the same reason it stayed out of Asset Recovery's: it is another faction's lesson
   ([mission-asset-recovery.md](mission-asset-recovery.md) §3), and the Commune's economy is
   not a machine with a volume knob. Their answer to "how loud should the work be" is a
   number they bred into the equipment.

**Silent Running is present, priced, and taught — this is the mission the button was saved
for.** The prologue deliberately withheld it: on a hull with no weapons, no shields and no
dredge, the toggle costs a Commune hull a little speed and nothing else, and a trade with no
cost teaches nothing ([mission-sorrowgate.md](mission-sorrowgate.md) §4). A tender is the hull
where the cost arrives: Silent Running **stops the work** — cannot mine, build or repair
([systems-echo.md](systems-echo.md) §6) — so going silent spends the day itself. SIG falls to
single digits, the share stops accruing, and the tide does not wait. The key says so before the press,
`stops the load`, while a hull in hand is working one. Quiet, which the player
has had all mission for the price of being Commune, turns out to have an absolute form with a
real invoice, and the mission presents the invoice twice (§9).

---

## 4. Quiet, as an Economy

The system this mission teaches, per [campaign.md](campaign.md) §2: one system, load-bearing by
the last five minutes. The system is the Commune's — **the quiet economy**, the Veil lived in
rather than fought from ([factions.md](factions.md)) — and it lands in four movements:

1. **Income without a broadcast.** Bloom-share yields continuously, without a harvester loop,
   provided the plateau is theirs ([economy.md](economy.md) §6). The tenders carry the share
   home at 18; the loudest routine object in the player's whole economy is quieter than every
   other faction's idle. The player spends the first minutes waiting for the catch, and the
   catch is not acoustic — it is that this income is anchored to the most reachable ground on
   the map, which is mission 2's subject.
2. **Quiet buys hearing.** The mix inversion the prologue taught as a rule
   ([audio-direction.md](audio-direction.md)) becomes a standard of living: a force this quiet
   hears *everything*. The working day comes with the whole Shelf audible — Teel's day to the
   east, the pack at the foot of the drop, the lanes below — and the mission's one loud task
   (§9, the jelly lift) takes it all away for ninety seconds, so the player learns by brief
   contrast what they have been standing in.
3. **Quiet is tended, not possessed.** The plateau's hush is partly *grown*: Tetherjelly
   clusters lower local PF by 0.10 ([bestiary.md](bestiary.md) §4), and the Commune farms
   them. Re-seating the west lane's jellies is one of the day's tasks — the player spends part
   of the mission literally gardening the acoustics — and the doc states the design intent
   plainly: masking terrain, on this ground, is a crop.
4. **Quiet has an absolute, and the absolute has a price.** Silent Running, §3. The share
   stops. The day shortens. The player pays it anyway, twice, because of what is listening —
   and because sound persists: the work leaves an industrial hum that a listener with HYD ≥ 40
   reads long after the hulls go still ([systems-echo.md](systems-echo.md) §7), so stillness
   is only clean if it starts *early*. That is why the plateaus go still minutes before a
   sweep and not seconds, why nobody has to order it, and why the watch's four minutes of
   warning are the mission's most valuable cargo.

Asset Recovery is this mission's mirror, and the two are designed to be played in either
order: the Consortium learns that loudness is survivable and aims it; the Commune learns that
quiet is a livelihood and tends it. Same detection maths, opposite lives
([campaign.md](campaign.md) §2, rule 2).

### The SIG budget

**SIG budget: 20** — a ceiling again, the prologue's number with a livelihood attached instead
of a courtesy. The working day is tuned to expect the player under it: tenders at 18, the
watch at 12, the one authored loud task scheduled and finite. It is playtested against a
player who exceeds it, per [campaign.md](campaign.md) §10, because most will — by cruising the
watch when it should drift, by lifting jellies while the sweep is inbound, by treating the
gift run as a delivery instead of a visit. Exceeding it costs no hull and fails nothing. It is
simply *heard*, and what hears it keeps books.

---

## 5. The Parties

| Party | Force | Standing |
| --- | --- | --- |
| **The working day** — the player | 3 tenders, 2 watch scouts | The plateau's own |
| **Marr Plateau** | The Holdfast, the garden nodes, the jelly lanes | Home. Tidespeaker Ysolde Marr speaks the briefing and the readings, and orders nobody to do anything, because she cannot ([characters.md](characters.md)) |
| **The survey pair** — the concern | 2 × Corvette, hydrophones out, weapons live and irrelevant | Charting the drop lane under grid right-of-way. Entirely legal, entirely unhurried, and the only thing on the map the plateau organises its day around |
| **Teel's landing** | The neighbouring terrace's edge, storm-damaged | The gift's destination. Warden Juno Teel receives it, two missions before the one she is armed in ([campaign.md](campaign.md) §5, *Convocation*) |
| **The Drift** | A Draymaw pack at the foot of the drop; Lampfry through the gardens; the jelly clusters | Owned by nobody. Heard all day. Out of reach by depth, not by mercy ([bestiary.md](bestiary.md) §4) |

Naming follows [culture.md](culture.md): Marr and Teel are plateau names carried by the people
who tend them, so the map and the cast are the same list — the campaign's geography lesson,
free. The survey pair is never given a commander's name; to the plateau it is *the sweep*, an
instrument with a schedule, and the mission keeps the register's distance.

### The day's work

Three tasks, offered — the Commune does not issue objectives, and the mission text honours the
grammar ([campaign.md](campaign.md) §10):

| Task | What it is |
| --- | --- |
| **The share** | Three tender loads from the garden nodes to the Holdfast. The bloom is ready; the day is sized to it |
| **The jellies** | The west lane's Tetherjelly clusters have walked in the current, and the lane is louder than the plateau likes. Re-seating them is a lift — the day's one loud job — and it re-lowers the lane's PF for every day after |
| **The gift** | Teel's landing took storm damage last tide, and Marr Plateau has bread that remembers being grain. Somebody could carry it over. Offering real food is the strongest social gesture the setting has ([culture.md](culture.md) §5), and the mission spends a fifth of its length on it without apology |

---

## 6. The Sweep

**Two Consortium corvettes run the drop lane twice today, charting. They do not deviate, they
do not threaten, and they hear at 50 ([units.md](units.md)) — which is enough to read a
working garden, and enough to read yesterday's hum off the seabed if the stillness starts
late.**

The survey is the mission's pressure, and it is pressure of a kind no other campaign opens
with: patient, legal, and incapable of being fought because there is nothing to fight. The
Consortium is not wrong to chart a lane it holds right-of-way on. The Commune is not wrong to
go still while it passes. The ledger is not malice; it is what the concern *is* — and a garden
entered in it acquires the one property no garden survives: a value someone else can cite.
Nobody is wrong, which is the campaign rule, load-bearing as ever
([campaign.md](campaign.md) §2, rule 1).

Mechanically the sweep is a scripted transit with ears. While either corvette can resolve a
player hull or a fresh work-mark above the plateau's ambient, the mission counts it — quietly,
without interrupting anything — and the pair's course bends a few degrees toward what it
heard, which is the only feedback the player gets before the tide ends and the only feedback the
fiction permits. The stillness has a row of its own (§12). During the tide it says whether the
plateau is still, never whether it was heard.
The plateau's answer, practised for two centuries, is the **stillness**: work stops early,
hulls drift, and the hum decays before the instruments arrive. Nobody orders it. The briefing
tells the player to watch how everybody does it anyway.

**The four minutes are real.** The watch calls at 06:00 and the pair sets out at 10:00. Its ears
count while it is on the lane and no longer: 10:12 to 10:35, and 11:40 to 11:50 on the way back,
which starts at 11:30. The first seconds each time are for whoever has been told: by the watch the
first time, and by the row alone the second, since no voice calls it. They are also what makes
stillness enough. The pair lies beside Teel's landing before the first pass and after the second,
and with its ears open there it filed the bread's own tender, stopped, silent and where the gift's
row had sent it. Between the passes and after them it lies at the lane's end and files nothing.
Until #2587 it set out on the call with its ears already open, and they stayed open for minutes
after it had stopped. A plateau at work was filed two to four seconds after it was told to be still,
and a hull at Teel's landing in none.

**What it hears, on this ground.** A Harvester idling at SIG 18 from about 1,900 m, which takes in
the Gardens and the south of the Holdfast. A Light Scout idling at SIG 6 from about 1,100 m, which
takes in the West Lane's mark and the south of its ring. A silent Harvester, at SIG 4.5, from about 1,000 m on the terrace and
1,140 m on the drop. A silent Light Scout, at SIG 3.5, from about 860 m. So the stillness is every
hull stopped, in Silent Running and 1,200 m clear, and the row asks for all three. Stopped, because
Silent Running does not quiet an order already given: a tender on its way home goes over the
Gardens' edge as a dive, at SIG 72. The row counts what the player can read, how quiet each hull is.
So every ring the day sends a hull to is drawn where a still one is heard by nobody while the ears
are open, to its rim. The West Lane's was not (§11). It used to ask for SIG 20 and for the Harvesters alone, and a player who
did that to the letter read `KEPT` and was filed (#2587).

**Distance keeps a plateau too.** One that ignores the row, with its tenders in the north of the
Holdfast and its watch home or at the lane's north end, is heard by nobody. The row reads `BROKEN` through both passes and the
card `KEPT`, because the card is read off what the sweep heard. That is the mission's own system at
work, and it is cheap. Whether it should be is part of #2588.

The pair runs the lane at 300 m, the plateau's own water, so §1's depth rule keeps the
instrument out of the pack's reach as it keeps the gardens. At 550 m the pack below the lane
took both corvettes at the lane's west end before 07:00, and the second pass never ran (#1284).

**The stillness is the silence order's older, softer sibling** — the court counts silence in
seconds because Sorrowgate is where the Rift's courtesy became procedure
([mission-sorrowgate.md](mission-sorrowgate.md) §4); the plateaus never wrote it down. The
campaign teaches the formal rule first and the living custom second, and a player who took the
prologue's lesson will recognise this one the moment the watch calls the sweep.

---

## 7. What Is Heard

**Everything. That is the mission.**

The working day is scored by the Shelf itself, and every sound in it is diegetic, true, and
none of the player's business to act on:

- **The pack at the foot of the drop** — a Draymaw pack working the lane traffic's leavings at
  900 m, audible all day, physically unable to climb ([bestiary.md](bestiary.md) §4). The
  player's first hour of Commune life includes learning that a predator you can always hear
  and never meet is the sound of safety, not of threat — the exact inversion of what the
  prologue's basin taught, on purpose.
- **Teel's day**, east: another plateau's work, faint and ordinary. When it goes still,
  mid-mission, the player's water is about to go still too — the plateaus hear each other's
  hush travel ahead of the sweep like weather.
- **The lanes below**: freight on the grid corridors, far off, the concern's ordinary thunder.
  The world the Commune lives above, priced per decibel.
- **Lampfry through the gardens** — the scatter tell, the one piece of information a silent
  hull cannot suppress ([bestiary.md](bestiary.md) §4). In this mission it is texture; in
  mission 5 it is the whole fight.
- **The turning, arriving** — §9, 15:00. The only sound in the mission that is aimed at the
  player, and it is a question.

No Sounder, no combat, no hazard event. The mission's discipline is refusing every temptation
to *add a threat* to a design whose entire point is that the threat is a filing cabinet.

---

## 8. The Objective

**Bring the day home: the share in, the jellies seated, the gift carried — and the plateau
unfiled.**

The first three are the work, and they are genuinely completable by an unhurried player. The
fourth is the lesson, and it is graded by everything §6 counts: the day ends **unfiled** if the
sweep resolved no working hull and no fresh mark on either pass, and **filed** otherwise. On the
card the stillness's own row reads `KEPT` or `BROKEN` by that same count, so the row and the
reading beside it cannot disagree.

**The tide ends at 16:00, and the day is read as it stands**, whether or not the work is done. A
day with everything in used to close at 15:50, ten seconds short of the one sentence Marr should
not say aloud and does (§12, #2587). This is a conclusion, not a
timer failure — [glossary.md](glossary.md), *Mission Outcome*: a partial outcome is an outcome,
read as what it is, never scored as a soft failure the player is asked to replay. Work not
done is share not brought in, and the reading says so without punishing it, because the
mission's other currency — stillness — is *supposed* to spend the day. A player who went still
early and often, and finished two loads instead of three, played the Commune correctly, and
the reading tells them so.

**Tend cannot be failed. Stated flatly so it stays true.** The precedent is the prologue's own
("the silence order cannot fail this mission"), and the argument is [campaign.md](campaign.md)
§10 read honestly: failure states must be audible sixty seconds out, and a mission whose only
threat is a ledger has no failure to make audible — it has outcomes, and it has consequences
that arrive later, which is what a ledger *is*. The campaign intends the filed/unfiled result
to reach forward: mission 2's column is caught in the open by Consortium heavies, and a filed
Tend changes *Thin Water*'s briefing — the concern moves on charted water — never its mission.
That is [campaign.md](campaign.md) §1's briefing-variant rule given its first concrete pair,
and it depends on progression tracking that does not exist (§13).

### Results

| Result | Condition | Marr's reading |
| --- | --- | --- |
| **The day held** | Share in, jellies seated, gift landed, unfiled | "The day came back the way we lent it — quiet, fed, unfiled. We'd like you to remember what that felt like. We think you're going to need it." |
| **The day held, and was heard** | Share in, jellies seated, gift landed, filed | "Everything the tide had in it came home: the share, the jellies, Teel's bread. We'd like you to remember that it did." Then the filed reading |
| **The day was spent** | Work incomplete, unfiled | "Less came in than the bloom offered, and the quiet is where it went. We've paid that price on purpose for two hundred years. We're still not sure the concern understands it *is* a price." |
| **Filed** | The sweep resolved the gardens on either pass | "The sweep heard us. Nobody was hurt, and we'd rather you didn't learn to think of it that way. A ledger is patient. We will be meeting that entry again." |

Filed and unfiled cross with the work freely — a filed day with the share in is read with both
sentences, and the mission does not pretend one cancels the other. Only the word *unfiled* is kept
for a day that was: the card used to read *quiet, fed, unfiled. The sweep heard us* (#2587). The
Commune closes nothing
([culture.md](culture.md) §3); its readings are positions, still turning.

---

## 9. Length, SIG Budget, and the Beats

**Length: sixteen minutes.** Inside [campaign.md](campaign.md) §10's 12–25.

**SIG budget: 20**, a ceiling — §4.

| Time | Beat |
| --- | --- |
| 00:00 | Dawn tide. The Lid pale overhead, the gardens waking, the pack at the foot of the drop already audible. Marr speaks the briefing, which orders nobody to do anything |
| 00:00–04:00 | The share. Tenders work the garden nodes at 18; the watch drifts the drop's edge and the whole Shelf comes in through it. Nothing happens, on purpose — the prologue's empty first movement, inherited, with the dread swapped for a morning |
| 04:30 | **The jelly lift.** Ninety seconds at the working figure of a Standard cut — 45, [economy.md](economy.md) §3's own number — and for ninety seconds the world goes away. The inversion, taught by contrast, on the player's own schedule, with nothing hunting them. The lane is quieter for every day after |
| 06:00 | **The watch calls the sweep** — two contacts on the drop lane, four minutes out, climbing the chart northward. Teel's day, east, goes still first |
| 06:00–10:00 | **The stillness.** Four minutes, and they are the player's to spend: finish a load, or stop early. Silent Running is taught here: the button, the single digits, the share not accruing, the tide not waiting |
| 10:00 | **First pass.** The pair runs the lane, listening from 10:12, charting the face at the drop's midpoint, and is at its west end by 10:35. If the plateau is still, they pass. If something is working, the course bends toward it, and the mission counts |
| 10:35 | Work resumes. The gift is loaded — Tender Three, bread that remembers being grain |
| 11:00 | The gift run east along the drop's shoulder toward Teel's landing — the day's longest exposure, taken for a reason no ledger prices |
| **11:30** | **Second pass, early, opposite direction**, listening from 11:40 to 11:50. The sweep meets the gift run mid-lane. The second invoice: stop and hold silent with the landing in hearing, or keep way and be the one sound on a charted lane. The mission's single decision, and the player makes it with a loaf of bread. The pair is at the east end by 12:05 |
| 13:00 | The gift lands. Teel receives it, and says the thing she came into this campaign to say (§12) |
| 14:00 | The tenders come home; the share is counted as it stands |
| **15:00** | **The turning arrives** — a call carried plateau to plateau, low and patient, the Commune's own voice travelling its own quiet: *the plateaus are asked to turn a second seeding.* Nothing attacks the player in this mission. This is what arrives instead |
| 16:00 | **The tide ends.** Marr reads the day (§8), and the campaign has begun |

The sweep's two passes are authored transits, not patrol AI, for the standing reason
([mission-sorrowgate.md](mission-sorrowgate.md) §9): a mission's beats happen at the time the
document says they happen. The survey's schedule is why; the beats are when.

---

## 10. What It Teaches

One system, per [campaign.md](campaign.md) §10: **the quiet economy** — quiet as income,
hearing, crop and absolute, in the four movements of §4, landing in order across the beat
table: the share (00:00), the lift's contrast (04:30), the jellies (04:30, the same act), the
stillness and the button (06:00), and the second invoice with the gift under way (11:30),
which is where the system is load-bearing.

What this mission deliberately does not teach:

- **Losing** — mission 2, *Thin Water*, where the arrangement this day runs on meets a column
  of Consortium heavies in open water. Tend is the *why* of that mission, played first: the
  campaign wants the player to have had one whole ordinary day before it prices one.
- **Convocation and mass mobility** — mission 3, Marr's own ability, in the one situation her
  office exists for. Specified in [mission-convocation.md](mission-convocation.md), on this same
  plateau and this same map literal: the rows the player spends today working are the rows the
  vote is walked along.
- **The Spore Veil, seeding, and the bloom as an instrument** — missions 4 and 5. This
  mission shows the bloom only as a livelihood; the campaign's argument is that the player
  should love the garden before anyone asks them to plant one as a provocation.
- **The throttle** — §3. Authored out, as in Asset Recovery, and for the Commune perhaps
  permanently: a lever their economy is built on not needing.

---

## 11. The Map

`marr-plateau` · **Marr Plateau** · one seat · 4,000 × 2,500 m · cell 250 m · base floor 320 m.

Kelp Forest ground on the Rift's north shoulder, the shallowest map the campaign will ever
play, with the Lid's pale glow as its ceiling light — the one map whose upward direction is
visibly a place ([world-map.md](world-map.md); [art-direction.md](art-direction.md), depth is
luminance). North is shallow and south is the drop, as everywhere in the Rift.

| Region | Shape | Biome | Floor | What it is |
| --- | --- | --- | --- | --- |
| The Terrace | rect 0, 0, 4000, 2500 | Kelp Forest | 320 | The plateau. Painted first; everything else is cut into it |
| The Gardens | rect 500, 250, 1250, 750 | Kelp Forest | 250 | The bloom nodes and the farm rows. The share's source |
| The Holdfast | rect 2250, 250, 750, 500 | Kelp Forest | 280 | Home — named for what anchors kelp. **The spawn, and the share's delivery point** |
| The West Lane | rect 250, 1000, 1000, 750 | Kelp Forest | 300 | The jelly lane. The clusters have walked; the re-seat happens here |
| The Drop | polygon (0, 2500) (250, 2000) (500, 1750) (4000, 1750) (4000, 2500) | Abyssal Trench | 900 | The bare slope and the survey lane. Trench *paint* at Shelf's edge — biome is acoustics, not band ([mission-asset-recovery.md](mission-asset-recovery.md) §11): the drop carries, which is why the plateau hears a sweep four minutes out, and why a sweep hears a garden that forgets itself. Its lip runs on a slant to the west edge |
| The Face | polygon (1500, 1750) (2250, 1750) (2500, 2250) (1500, 2250) | Abyssal Trench | 600 | A nodule bench on the slope that two parties call theirs. Whether it is the prologue's face the campaign does not say; the Rift has more than one, which is the problem. Its east end runs on a slant |
| Teel's Landing | rect 3500, 1750, 500, 500 | Kelp Forest | 400 | The neighbouring terrace's storm-bitten edge. **The gift's destination** |

One spawn, at the Holdfast: 2625, 375. Bloom-share nodes in the Gardens; no nodule fields, no
crystal, nothing to build. No hazard sites — the plateau's weather is other people.

The Draymaw pack enters by authored `creature` beat at 00:00 at the foot of the drop and holds
its band all mission.

Drawn in shapes since issue #1148, a box of #1139. Every number a shape in the table states is a
whole 250 m cell, and a cell is its region's when the region's shape holds the cell's centre
([maps.md](maps.md), "How a map is written"). The Drop's lip runs on a slant to the west edge,
so the terrace reaches two rows further south in the edge column. The Face's east end runs on a
slant.

Five regions stay boxes, each for a reason. The Terrace is the whole map, painted first. The
Gardens, the West Lane and Teel's Landing are where this mission works the share, re-seats the
jellies and delivers the gift, restated as the same rectangles. The Holdfast is the region
[Convocation](mission-convocation.md) holds, and this mission's delivery point and ovens lie
inside it. The Face kept every cell but one because the others are held: the watch's edge in
its north row, the sweep's lane along its south row, and the Cruiser's 09:00 leg in
Convocation across its north-west corner.

The reshape is new map content, never a balance lever. Three of the 160 cells changed. Two cells
of drop in the west edge column became terrace, PF 1.6 to 0.55 and floor 900 to 320, so the
plateau has 118 Kelp Forest cells where it had 116. The Face's north-east cell went to the
drop's 900 m floor, trench either way. No line from a place either mission seats, sends or holds
the player to another party's authored position crosses the two cells that changed biome, but a
hull that strays into them is now heard through kelp rather than trench. Water deeper than
320 m loses those two cells, and water deeper than 600 m gains the Face's old corner. Probed at
315 m, Convocation's 03:30 order to row two routes through the upper west-edge cell, as it did
in rectangles; played through, no hull in either mission enters a cell that changed. Every
spawn, hull, marker, row, garden node, creature, order and mission region in this mission and
in [Convocation](mission-convocation.md) stands on the ground it stood on in rectangles.

The plateau's ambient Drift is authored the same way, placed and not driven. Four Lampfry
shoals sit on the Gardens' farm rows at the Shelf's 250 m, one over the first garden node, so
a tender working a load is announced by light for the length of it — the tell §4 of
[bestiary.md](bestiary.md) puts in exactly this water, and the one thing on the plateau the
stillness cannot switch off. Three Tetherjelly clusters sit along the West Lane's head at 250 m,
the species' **Kelp Forest band**, which `marr-plateau` names in its `ambientBands` because the
plateau has no duct to put a cluster in ([bestiary.md](bestiary.md) §4, "One species, two
waters"). The clusters are spaced so none overlap, each worth exactly its −0.10 PF within 250 m;
the head's cluster sits on [mission-convocation.md](mission-convocation.md) §11's third row to
the metre, and the lane's foot is outside every cluster's reach.

**Marr Plateau is a mission map and is not in the public catalogue.** One seat, not balanced,
resolved by mission id and nothing else ([maps.md](maps.md)).

**Named on the chart** (#1617). *The Holdfast*, *The West Lane* and *Teel's landing* are printed
with their markers' rings while a row that names each is open ([ui-ux.md](ui-ux.md) §10.5). The last
two lines are a request and a complaint rather than a place, so their names are the places they are
about: the lane the jellies sit off, and the landing that is short. *The Gardens* is printed with a
375 m ring centred on the mid rows' node at 1125, 625, the widest circle inside the Gardens' 750 m
depth, so every point of the ring is a place a share load runs. The share's row names it as the
place on its way to the Holdfast, so the chart shows where to load as well as where to deliver
(#1886). *The West Lane*'s ring is 185 m at the lane's head, 750, 1185, the widest circle it holds
there. The re-seat runs anywhere in the lane, and until #2587 the ring was the 375 m about its
centre. The sweep passes 730 m off that centre, so over half of that ring it heard a Watch One
resting where the row had left it, stopped and silent. *The ovens* is printed with a
125 m ring at 2375, 375, the circle inside the ovens' 250 m square, and the gift's row names it as
the place on its way to the landing: the Holdfast's 400 m ring held the ovens until #1971, but most
of its water was not where the bread waits (#1923).

---

## 12. The Briefing

Spoken by Tidespeaker Ysolde Marr at dawn tide. The Commune's register is defined in
[culture.md](culture.md) §3, and its refusal of the imperative mood makes this briefing
genuinely harder to parse than an order would be. [campaign.md](campaign.md) §10 says that is
the point, and this document agrees in writing.

> We're not going to tell you what to do today. That isn't the arrangement, and on this tide
> the arrangement is the point.
>
> The bloom is ready on the north gardens and the share wants bringing in — we think three
> loads is a tide. The west lane's jellies have walked in the current again, the way they do,
> and the lane is louder than we like it. And Teel's landing took the storm badly last tide.
> We have bread that remembers being grain. Somebody could carry it over, if they were going
> that way.
>
> The concern is running the drop today, charting. They call it a survey, and it is one. What
> their instruments hear, their ledgers keep, and a garden in a ledger is halfway to being an
> asset. When the sweep comes up the lane, the plateaus go still. Nobody orders that. We can
> hear everybody doing it anyway.
>
> Nothing out there means you harm. We'd like the tide back the way we're lending it to you:
> quiet, fed, and unfiled.

### Objective readings, in play

The Commune cannot command, so its objectives arrive as statements of what the day holds, and
the player learns to hear the ask inside them:

- *The share wants bringing in. We think three loads is a tide.*
- *The jellies would sit better off the lane. It's loud work; the water's ours for another
  hour.*
- *Teel's landing is short of bread. We're not asking. We're saying it's short.*
- *The sweep is on the drop. The plateaus are going still now.*
- *The sweep's lying off the west end. There's tide left, if anybody wants it.* (10:35, between the passes)
- *It's coming back down the drop. The plateaus are going still again.* (11:30)
- *That's the sweep gone by. What it heard is its own to say.* (11:50, and on the card)
- *That's the turning, arriving. Nobody has to answer tonight.*

### The voices on the water

**The watch, calling the sweep — 06:00**

> Two on the lane, coming up the chart. Four minutes, we'd say. Teel's people have gone quiet
> already — you can hear the hush walking.

**Warden Juno Teel, at the landing — 13:00**

> You tend well, and we'll eat well, and I'm grateful. Now hear me on one thing: the storm
> wasn't the only weather that's coming up that drop, and bread won't be what the next one is
> short of.

**The turning, carried — 15:00**

> The plateaus are asked to turn a second seeding. Anholt asks it. The count will wait for
> every garden, and the water will not.

**Tidespeaker Ysolde Marr, at the tide's end — 16:00**

> The reading of the day, per §8, and then one sentence she should not say aloud and does:
> "We held a whole tide, once, and nobody had to be brave in it. That used to be the ordinary
> kind."

Each line fails [culture.md](culture.md) §3 for the other three factions, which is that
document's own test (§6): the watch's call names no bearing and no classification and is
sufficient anyway, which the Consortium would price and the Directorate would formalise;
Teel's warning refuses to become an order at the exact moment an order would be easier, which
no other register would resist; the turning is a request addressed to a *count*, grammar only
the Commune possesses; and Marr's last line is sentiment stated as fact — the Consortium's
worst insult, spent deliberately, by the person the campaign will charge for it.

### Plain lines in the panel

Every row also carries a plain gloss under [ui-ux.md](ui-ux.md) §10.5 (#1883): one sentence beside the reading, saying what to do with which of the player's own hulls, where and by when. The reading stays first and whole.

| Row | Gloss |
| --- | --- |
| `share` | Hold each Harvester in the Gardens west of the Holdfast for 90 s to load, then bring all three back to the Holdfast. |
| `jellies` | Hold Watch One, a Light Scout, on the West Lane for 90 s to move the jellies, loudly, at SIG 45. |
| `gift` | Pass Tender Three, a Harvester, by the ovens beside the Holdfast to pick up the bread, then take it to Teel's landing. |
| `stillness` | Stop every hull, silent, T+10:12 to T+10:35, 1,200 m clear of it. |
| `stillness`, between the passes | Work now; when the sweep moves again, stop every hull, silent. |
| `stillness`, from 11:30 | Stop every hull, silent, T+11:40 to T+11:50, 1,200 m clear of it. |
| `stillness`, from 11:50 | Both passes are over: work or rest, until the tide ends at T+16:00. |
| `turning` | Nothing more is asked; the tide ends at T+16:00. |

The stillness reads `OPEN` until the plateau is still and `KEPT` while it is, and counts the hulls
that are, `4 of 5`, because the one that is forgotten is the one off the screen. The count is also
what says how quiet *silent* is: a hull is in it at SIG 5 or less. It reads `BROKEN` only while the
sweep is on the lane, and a clock beside it counts down to the first pass from the watch's
call, and to the end of each pass while it runs. Between the passes there is no clock: nobody on the
plateau is told when the pair will turn. After the second it is `OPEN` until the card, which reads it
off what the sweep heard (§8).

A hull at its work, in the words its card and its row use ([ui-ux.md](ui-ux.md) §10.5, §12.5):

| Load | While it runs | Once it is done |
| --- | --- | --- |
| A share load | Loading | Loaded |
| The jellies | Moving the jellies | Jellies moved |
| The gift | — (it is aboard the moment somebody comes for it) | Bread aboard |

---

## 13. Scaffold Status

What exists against this document and what does not, continuing the list
[mission-asset-recovery.md](mission-asset-recovery.md) §13 started — the format finding out,
one mission at a time, what it was missing.

| Requirement | Status |
| --- | --- |
| The mission format — beats, predicates, registry, private rooms | **Built** (#190). `extract` carries the share loads and the gift; `quiet` is the stillness, binding only while the sweep is on the lane (#2587); `creature`, `say`, `objective` and `resolve` cover §9's schedule |
| Silent Running, with the cannot-mine price | **Built** — `SILENT_RUNNING` in shared constants, and the work stoppage is [systems-echo.md](systems-echo.md) §6 as written |
| The Draymaw pack, held at depth by its pursuit band | **Built** ([bestiary.md](bestiary.md), Implementation Status) — the mission leans on the band being a leash on chasing, which is exactly what shipped |
| Echo Marks and the industrial hum the stillness must outwait | **Built** ([systems-echo.md](systems-echo.md) §7; [economy.md](economy.md) §5), **and nothing in this mission leaves one.** A load is SIG while it runs and no mark after, so §4's *minutes before a sweep and not seconds* is the custom and not yet the rule: one press stills the plateau. Part of #2588 |
| The map, its seven regions, trench paint on the drop | **Built** — `marr-plateau`, one row of the literal per row of §11's table, bloom nodes in the Gardens included, in the mission registry beside the others. The mission definition itself is `seeding-tend`, transcribing this document whole |
| **Bloom-share** — continuous income anchored to held plateau nodes | **Built** (#243). The tithe's idea anchored to ground, exactly as this row asked: a node pays while a live Commune hull, neither silent nor engine-off, tends it and stops the tick it is untended — held is tended, not possessed (§4) — and the nodes are authored map data on Shelf ground, because the exposure is the mechanic ([systems-echo.md](systems-echo.md) §10). **The tender's own depth is read too** (#577): the share goes to a hull in the Shelf band and to nobody below it, since a bed may spread past its plateau's rim and a gardener hanging in the deep water there was not paying the exposure the guard-rail charges. This mission's three beds are wholly on the Gardens' 250–320 m ground, so nothing here moved for it either. **The account it pays into changed** (#568): a bloom node is a kelp bed and what it yields is Biomass, bounded by what the bed regrows ([systems-flora.md](systems-flora.md) §2). Re-read against this mission when it landed, and nothing here moved: the objectives are scripted work-loads rather than account thresholds, a full bed lists no PF modifier so the sweep hears what §6 says it hears, and kelp does not drag on the Commune — the tenders are still at 18 under §4's ceiling of 20, in gardens that are now literally gardens |
| **The sweep's listening as an outcome** — filed / unfiled | **Built** — a mission-side table, not a predicate: the sweep's tags, its two pass windows, the filed reading, the reading that stands in for *unfiled* on a day that was not, and the row the count judges at the close (#2587). The runtime resolves the listeners' hearing server-side at the Echo cadence over the same propagation model as everything else, latches *filed*, bends the pair's course toward what it heard, and appends the reading to whatever the count earned. **The bend is a bend and not a re-aim**, which it was not always: the runtime used to order the pair *to* the sound, and [mission-nineteen.md](mission-nineteen.md) §13 is where that was caught and what it cost there. §6's "a few degrees" is now `MISSION.SWEEP_BEND_DEG`, and the pair's next authored beat restores the chart — both sentences, per §8. Nothing crosses the wire before the tide |
| **The gift as cargo** — a load carried point to point | **Built** (#239), exactly as this row predicted: the hold-and-cut lift with the cut time at zero, and the `extract` predicate naming its load so the gift reaching the landing is a fact about the bread rather than about the hull being loaded at all |
| The stillness as culture — Teel's day going quiet ahead of the sweep | Ambient authoring, `say` and mix work; no new mechanism |
| Filed → *Thin Water* briefing variant | **Built** (#378), and it turned out to be two variants rather than one: [mission-thin-water.md](mission-thin-water.md) §12 and [mission-convocation.md](mission-convocation.md) §12 both read this day's filing. What this mission contributes is the **scene** — `marr-plateau-filed`, latched by the sweep on the same condition as §8's filed reading, so the id a client stores is exactly the sentence it was just shown. A day that came home unfiled writes nothing, which is why the record is keyed by scene and not by mission: *Tend* completed in silence witnessed nothing, and both later briefings stay as authored |
| Lampfry scatter and Tetherjelly PF, on the map they were designed for | **Built** (#306, #480) — the species first: the scatter tell, the reform, the jelly masking and both Failing-water consequences are simulated and tested ([bestiary.md](bestiary.md), Implementation Status). Then this mission's own authoring, once §4 of that document had decided where a Kelp Forest cluster lives: four shoals through the Gardens and three clusters along the West Lane, `creature` beats placed and not driven (§11). The clusters' masking is measurable on the lane from the first tick, which turned up a fault the same change closed — nothing rebuilt the PF grid for a cluster's *birth*, so a cluster a beat placed masked nothing until an unrelated rebuild happened along |
| In-mission character speech, heard | **Heard** (#381) — the channel [mission-sorrowgate.md](mission-sorrowgate.md) §13 records, and the [audio-direction.md](audio-direction.md) §13 hail under every line |

---

## Related

- **[campaign.md](campaign.md)** — §5, whose first row this specifies; §2 and §10, whose rules it is written under
- **[mission-sorrowgate.md](mission-sorrowgate.md)** — the pattern, the silence order this mission's stillness is the living form of, and the place the button was saved
- **[mission-convocation.md](mission-convocation.md)** — mission 3, on this plateau and this map literal: the same rows, the work stopped, and a vote walked along them
- **[mission-asset-recovery.md](mission-asset-recovery.md)** — the mirror mission: loudness aimed, where this is quiet tended
- **[factions.md](factions.md)** — the Veil, and the faction whose weakness is its virtue
- **[economy.md](economy.md)** — bloom-share, the 18-SIG harvest, and the hum the stillness outwaits
- **[systems-echo.md](systems-echo.md)** — §6, Silent Running's price; §7, the marks that make stillness a discipline
- **[bestiary.md](bestiary.md)** — the pack that cannot climb, the jellies that are a crop, the fry that tell
- **[world-map.md](world-map.md)** — Marr Plateau, Teel, the drop, and the Lid overhead
- **[culture.md](culture.md)** — §3, the register that cannot command; §5, the bread
- **[characters.md](characters.md)** — Marr, Teel, and the campaign both are walking into
- **[glossary.md](glossary.md)** — mission outcome, and why the tide's end is not a timer
