# Project Roadmap — Echoes of the Abyss

The repo-side companion to the backlog on GitHub. Two development epics are closed, and their
phases are kept below as the record of how the build got here: the first
(<https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/97>), and the September 2026
audit (<https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/428>), which closed with
twenty-eight of its thirty findings landed. The two it did not close outlived it: the duel
balance reading and competitive play. Both sit under Later below.

**How the phases work.** Phases 0 to 10 are history. Each is the batch one epic or audit
filed, and their dates show most of them ran at once, so their order is the order they were
written. From Phase 11 the order is a plan: one phase runs at a time (**Now**), one waits
behind it (**Next**), and each has a **Done when** line that says what closes it. When that
test passes, Next becomes Now. Anything nothing schedules sits under **Later**, undated. An
epic gets one row; its sub-issues do not.

This document is also what the roadmap site renders (`tools/roadmap/build.mjs`). The site
reads the phase tables, asks GitHub whether each issue is open, and draws that — so a table
row is a claim that the work is tracked, not a claim that it is live. The tracker is what
says which, and the site asks it on every build. The site also counts the owner's open issues this
document places in no table. A daily Routine places them, and may close, promote or add a
phase; its pull request is how the rows below change unattended. The site shows the
roster contact sheet `tools/hull-maps` bakes with the sprite maps, and dates every
phase from the tracker — the day its first issue was filed to the day its last one closed —
so no phase date is typed anywhere. The first issue on this roadmap was filed on 15 August
2026, and Phase 0 below is that week.

---

## Where the build actually stands

What is open sorts into four kinds. Which issues are in each is deliberately not written
here, and neither is the count. Both were wrong twice inside a month — the phase tables
in #445, then the prose that replaced them in #502, twenty-three hours later — because
a sentence about what is open goes false on its own, with nobody touching the file. The
roadmap site reads every state live from the tracker on each build, which a paragraph
cannot; the kinds are the part that keeps.

- **What the audit still owes** — the findings it filed that have not landed. The epic
  itself is closed, and what is left of it no longer hangs under anything: one parked
  balance reading, and the mode that now sits under Later. It is the only kind that shrinks by
  being worked rather than by being re-read.
- **Older than the audit** — issues filed before it and not superseded by it: the world
  epic, and the debts a presentation or platform decision left behind rather than paid.
- **Parked** — issues labelled `wontfix`. The label means the investigation is written
  down and the next move is one the build cannot make yet, not that the finding stopped
  being true; the reading stands, and the rows below say so.
- **Filed since the audit** — everything opened after it, epics included. Most of it comes
  from working the audit's own findings, which is the shape of a healthy backlog rather
  than a symptom.

Every issue this document tracks belongs in a row below, closed ones included — a closed row
is the record of how the build got here, not clutter. The open issues that have no row are
counted on every build and named in the log, so the gap is measured rather than asserted
away here.

That is the issue tracker's account. The build's own account is less flattering, and the two
numbers below are the ones that decide whether the game is playable end to end — which is
the bar `CONTRIBUTING.md` sets for the first tag.

| Question | Reading | Tracked |
| --- | --- | --- |
| Does a skirmish finish? | **29 of 30** baseline matches decide, at a median 1,003 s | [#440](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/440) |
| Does the Echo pass hold its budget? | The 2 ms budget breaks at about 160 entities | [#430](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/430) |
| Is the frame time real? | Timed on one desktop GPU ([graphics-standards.md](graphics-standards.md) gate 6); the phone floor retired with touch (#1132) | [#286](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/286) |

The first row is the one that matters. A game "you can sit down and play alone" — the phrase
earlier revisions of this document used — is a game whose matches end, and the harness's own
README already warned that running more matches only buys more draws.

The baselines beside it narrow the question. The two-seat batches resolve — ten of ten
Consortium-versus-Commune matches ended, at a median 564 seconds — and the four-seat batch
still mostly does not, on the same map and the same cap. A four-seat win needs three
eliminations and the median match reaches two, so what #440 has to explain is why the third
commander survives twenty-five minutes.

Part of the answer is in, and it was not a balance question at all. The commander could ask
for a Vent Tap the server would always refuse — the search that chose the vent did not know
the placement rule the server enforces — and because the construction branch reserves a
site's price out of the same purse the production branch spends from, a commander that had
lost its harvesters spent its whole bank on that refusal on every observation and could never
queue the harvester that would have saved it. It could not concede either: the scuttling rule
([game-identity.md](game-identity.md)) reads a bank that could buy a harvester as a commander
who still has a move, which was true of every commander except that one. So a seat that was
finished by minute eight sat on its Bastion until the cap. That, a turret bought against a
grazer, a strong army that never opened the commitment its weaker self got, and a push whose
destination was re-chosen from the freshest contact every 200 ms are all fixed, and decided
matches went from one in thirty to eight.

What remains is the harder half, and it is what the issue named first: the commander plans no
build order, holds no economy-to-military ratio, and does not press an attack it has arrived
at. The armies now reach each other's bases and do not finish them. The scuttling rule looks
patient rather than wrong now that the position it was reading has stopped being a bug —
re-read it against a baseline where the AI plays, not before.

The second row is the reason the first cannot be fixed by adding units. Every hull the roster
grows and every seat a population cap admits is an entity in the detection pass, and the pass
is already over budget at the counts a four-player match reaches. The two design questions
that want more entities — the exclusive hulls (#436) and the population cap (#437) — are
gated on the budget, not on their own merits.

What *is* done is substantial, and all of it stands:

- the **Echo Layer** resolving per player at 5 Hz, with PropagationFactor integrated along
  the emitter-to-listener path and a thermocline the docs always specified;
- **depth as an order** — descent fast and deafening, ascent slow and silent, crush attrition
  no repair undoes, and Resonance Crystal at the bottom of it;
- **the mix** — a bus graph, contacts sonified by resolution tier, and the player's own
  loudness as a bed the exposure cue cuts through;
- **a map that argues back** — three authored archetypes, vent eruptions, resonance storms,
  cold-shock currents and kelp fields, Echo Marks as acoustic residue, and Thermal Draw as a
  rate rather than a pile;
- **the Drift** — fauna that listen, answer the loudest thing, and are indistinguishable from
  a warship until Tier 3;
- **combat with a design behind it** — [systems-combat.md](systems-combat.md), and every row
  of its §14 mapping implemented: guns, torpedoes as ordnance with their own SIG, mines,
  countermeasures, firing solutions gated at Tier 2, vertical combat;
- **a full line per navy** — seven waves in, sixteen hulls across the role matrix planned in
  [roster-plan.md](roster-plan.md): transports that carry a force in a hold, scouts that run
  engine-off, ordnance, siege, the line hulls, and a mid-tier whose two guns are the first in
  the game aimed by loudness rather than by range;
- **a lobby, a skirmish AI, reconnection and a rematch**, with the AI restricted to the same
  `EchoSnapshot` a human receives;
- **a balance harness** that reports every guard-rail in [economy.md](economy.md) §9 and
  [bestiary.md](bestiary.md) §8 against a number — which is how the first row above is known
  at all;
- **the campaign** — a mission runtime and all twenty-nine missions on it, the Prologue
  ([mission-sorrowgate.md](mission-sorrowgate.md)) through *Standing Wave*, with a record
  that remembers what was played and briefings that read it;
- **the conn view** — the August 2026 presentation revision landed whole
  ([three-layer-ocean.md](three-layer-ocean.md)): a perspective camera over a sculpted
  seabed, the roster models sailing at true depth, and the HUD composited over the world
  through one shared camera;
- **the acoustic veil** — the water goes cold where nothing of yours is listening
  ([ui-ux.md](ui-ux.md) §4.5). A drawing rule over data the room has always sent, drawn from
  the propagation model solved for loudness rather than from a listening radius, so the biome
  is visibly the lever.

The engineering around it is in good order — server-authoritative hidden information,
deterministic replays with a state hash, a benchmarked Echo pass, a test suite past 1,900
cases, and a green CI. The audit's headline was that the discipline is
production-grade and the *game* around the core mechanic is still a prototype: a six-hull
roster shared across factions, no pathfinding, no competitive mode, matches that do not end,
and nothing about shipping in place. Phase 10 was that list, Phases 11 to 14 worked
through what followed it, and Phase 15 is what is being worked now.

---

## The two pillars, honestly assessed

`CLAUDE.md` states the design axis: every mechanic in this game is an argument about
**sound** or **depth**. Both pillars stand.

| Pillar | Status |
| --- | --- |
| Echo Layer — SIG, PF, resolution tiers, silent running, active sonar | Implemented and load-bearing |
| The mix — which [audio-direction.md](audio-direction.md) calls the *primary* information channel | Implemented: bus graph, tier sonification, self bus, exposure cue |
| Pressure ratings, crush attrition, the Sounding Spire's PR grant | Implemented |
| Depth as something a player can change | Implemented: depth orders, the ribbon, the crystal gate |

One asymmetry shaped everything that came after it: for a long time **depth had no acoustic
consequence.** The Echo Layer read `Position.depth` only to report it at Tier 3, so sitting at
1,500 m sounded exactly like sitting at 300 m to everyone listening, and depth cost *time* and
*noise while moving* and nothing else.

This entry used to call that "a design question [systems-echo.md](systems-echo.md) has not
answered", and that was wrong on the doc's own terms: §3's PropagationFactor table has carried
a thermocline row since it was written. The gap was in the code, not in the design — which is
worth remembering, because a doc read as silent for long enough starts to be treated as
undecided. The layer is implemented now (§3, "Where the layer sits").

The same lesson applies to the first row of the table above this one. A baseline that reads
"29 of 30 undecided" for long enough starts to be treated as the harness's problem rather
than the game's.

---

## Phase 0 — The bible, the scaffold, and the gates

**Closed.** The project's first day filed twenty-five issues and closed twenty-two of them:
a design bible, a repository that could build it, and the checks that stop the two from
drifting apart. The order is the point, and it is the order everything since has followed —
the documents first, the scaffold second, the gates third, and then a read of all three
against each other, which found six places where they already disagreed on the day they
were written.

**The design bible**

| Work | Issue |
| --- | --- |
| Glossary — the authoritative terms | [#6](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/6) |
| Glossary finalised | [#20](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/20) |
| Glossary cross-links | [#21](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/21) |
| `units.md` — the first roster | [#7](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/7) |
| Per-unit stats and a playtest plan | [#22](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/22) |
| Unit playtest checklist | [#23](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/23) |
| This roadmap, first form | [#8](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/8) |

**The scaffold**

| Work | Issue |
| --- | --- |
| Frontend starter | [#9](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/9) |
| Echo Layer prototype | [#10](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/10) |
| Example scene and input handling | [#24](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/24) |
| `echo-sim` scenarios and datasets | [#26](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/26) |
| `echo-sim` as a module | [#27](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/27) |

**The gates**

| Work | Issue |
| --- | --- |
| CI and linting | [#11](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/11) |
| Client build in CI | [#25](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/25) |
| ESLint and Prettier, enforced | [#28](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/28) |
| markdownlint and a link check over `docs/` | [#29](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/29) |
| Developer quickstart | [#12](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/12) |
| Quickstart refined | [#30](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/30) |
| `CONTRIBUTING.md` | [#16](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/16) |
| Labels and templates | [#17](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/17) |
| Branch and commit conventions | [#18](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/18) |

**How the project runs**

| Work | Issue |
| --- | --- |
| Owners and roles | [#14](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/14) |
| Project board | [#15](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/15) |
| A channel and the kickoff | [#19](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/19) |
| Graphics standards and an Android smoke test | [#57](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/57) |

**What the first read-through found**

| Work | Issue |
| --- | --- |
| Resolution tiers contradicted themselves: 0–4 vs 0–5 | [#34](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/34) |
| HYD values invented by the code | [#35](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/35) |
| `echo-sim` used a different detection formula | [#36](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/36) |
| PropagationFactor sampled at the emitter, not along the path | [#37](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/37) |
| About 270 markdownlint faults; the gate only reported | [#38](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/38) |
| Seven linked docs never written | [#39](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/39) |

**Six findings on a five-day-old repository is the whole argument for the rule this project
runs on.** Every one of them is the same shape — the documents say one thing and the code
does another — and #37 is the one worth remembering: the propagation model every mechanic in
the game descends from was being sampled at the emitter rather than integrated along the
path, so the docs described a game the code was not playing. "Docs are canonical, change the
doc first" is not a style preference here. It is what these six cost.

---

## Phase 1 — Make the second pillar playable

**Closed.** Depth became an order, with the asymmetry the doc specs: descent fast and
deafening, ascent slow and silent. Then the HUD could show it, and the Abyssal band got a
reason to exist.

| Work | Issue |
| --- | --- |
| Depth orders — loud descent, silent ascent | [#98](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/98) |
| Depth HUD — ribbon, PR badge, crush hatching | [#99](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/99) |
| Resonance Crystal and its tech gate | [#100](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/100) |

**Why it went first.** Everything downstream — deep raids, the Directorate's birthright, the
Consortium's paid refits, [economy.md](economy.md) §7 in its entirety — was inert until a
unit could change depth.

---

## Phase 2 — The game about sound makes sound

**Closed.** The bus architecture from [audio-direction.md](audio-direction.md) §12, contact
sonification by tier, and the player's own loudness in the mix.

| Work | Issue |
| --- | --- |
| Audio engine — bus graph, 24-voice budget | [#101](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/101) |
| Contacts sonified by tier | [#102](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/102) |
| Own loudness, exposure cue, sonar modes | [#103](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/103) |

**Two rules held across the phase and still hold.** Audio is presentation only: no audio
state may feed back into the simulation, and the mix must never be why two clients disagree.
And accessibility is a gate rather than a follow-up — audio-only information is a bug
([audio-direction.md](audio-direction.md) §11), so every cue ships with its visual
equivalent, but for the one [ui-ux.md](ui-ux.md) §11 records.

---

## Phase 3 — The map becomes an opponent

**Closed.**

| Work | Issue |
| --- | --- |
| The Drift — fauna as listeners and contacts | [#104](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/104) |
| Hazards — vent eruptions and resonance storms | [#105](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/105) |
| Echo Marks and industrial hum | [#106](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/106) |
| Authored map archetypes | [#107](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/107) |
| Thermal Draw — a rate, not a stockpile | [#108](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/108) |

**Why this phase mattered more than it looked.** Fauna make every Tier-1 smear ambiguous,
which is the difference between hidden information and merely absent information. Echo
Marks make the past legible and give HYD something to be worth. And with one map, there was
exactly one PF landscape — so faction balance could not be assessed at all until there were
several. There are three now, and the balance harness runs on one of them; the other two
have no baseline yet.

---

## Phase 4 — A game you can sit down and play

**Closed as filed.** The lobby, the AI, the control surface and the minimap all exist. What
the phase title promised — a match one person can play to a result — is what Phase 10's
first row is about, because the AI that was built to be beaten cannot yet beat anyone
either.

| Work | Issue |
| --- | --- |
| Skirmish AI on the same snapshot a player gets | [#109](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/109) |
| Match lifecycle — lobby to rematch | [#110](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/110) |
| Box select, control groups, order queue | [#111](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/111) |
| Sonar-scope minimap and contact log | [#112](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/112) |
| Unit separation and obstacles | [#113](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/113) |
| Epic — the combat design | [#161](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/161) |
| Epic — the game menu | [#186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/186) |
| Epic — the in-game interface | [#187](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/187) |

**The AI's information restriction is a design test, not an implementation detail.** An
opponent that reads world state is playing a different game from the one the player is
playing. The restriction held: `AiTuning` has no vision multiplier and a test fails by name
if one is added. What the restriction did not test is whether a restricted opponent can
*finish* — it finds the enemy in 26 seconds and draws first blood in 51, and then the match
runs to the cap.

---

## Phase 5 — Hold the line

**Closed.** Seeded RNG, replay capture and the determinism test landed before fauna, hazards
and the AI, as the sequencing notes asked, and the balance harness turned the design bible's
guard-rail tables into a command you can run.

| Work | Issue |
| --- | --- |
| Echo pass scaling past ~150 entities | [#90](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/90) |
| Seeded RNG, replays, determinism test | [#114](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/114) |
| Headless balance harness | [#115](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/115) |

**The first row did not stay won.** #90 brought the pass inside 2 ms at the entity counts of
the day, and the detection kernel it pruned is still well pruned. What the September bench
found is the cost *around* the kernel — full entity-id walks per slot per pass, and public
payloads recomputed once per player — growing with a roster and a fauna cap the pass did
not have then. That is Phase 10's #430, and the budget it is against is the same one.

---

## Phase 6 — What the harness found

**Closed.** The balance harness
([#115](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/115)) exists to turn
design claims into numbers, and the first numbers it produced were about mechanics the docs
specified and the code did not have.

| Work | Issue |
| --- | --- |
| Industrial hum lasted 5 s, so economies were silent | [#136](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/136) |
| The Hadron tithe, specified but not built | [#140](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/140) |

**Both were found the same way**, and it is the way this phase was meant to work: a
guard-rail read as breached, the number underneath it pointed at a specific doc section, and
that section turned out to describe something nobody had built. Neither was a balance tuning
question. Both were "the doc says this and the code does not", and both are built.

The harness's second finding is the one it could not point at a doc section for, because no
section says a match must end: the 29 of 30 above. It sat in a committed baseline for a
month while this phase was recorded as closed.

---

## Phase 7 — What the physics audit found

**Closed.** Epic [#121](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/121) asked
whether to adopt a third-party physics engine. The answer was no, and the reasoning is on the
issue: the simulation's whole physics is a few hundred lines of deliberate steering,
determinism here is load-bearing for replays, the state hash and the balance harness, and an
impulse solver would inject energy into a game where position *is* information. What the
question exposed was that nobody had audited those few hundred lines.

| Work | Issue |
| --- | --- |
| Separation, world bounds, 60 Hz instrumentation | [#149](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/149) |
| Terrain passability | [#150](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/150) |
| Cold shock currents | [#151](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/151) |
| Kelp entanglement | [#152](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/152) |
| Sounder transit collision | [#153](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/153) |
| Directorate shallow-water penalty | [#154](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/154) |
| Epic — a solid physics engine | [#121](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/121) |

The first row was different in kind from the other five. #149 was defects — a hull
overlapping three neighbours separated from one of them, a stacked-hull tie-break seeded from
process-global entity ids in a codebase that had already been bitten by exactly that twice,
and a vent eruption at the map edge throwing hulls off the map. None of that was reachable by
the tests, because there was no movement test at all.

The other five were Phase 6's pattern again: the doc says this and the code does not. Every
force named in [hazards.md](hazards.md) except vent knockback was an authored site with no
behaviour.

Two gaps were deliberately kept off this list at the time, and both have since been settled
the right way round — design first. **Travelling munitions** waited on a combat design doc;
[systems-combat.md](systems-combat.md) is that doc, and torpedoes are ordnance entities with
their own SIG. **Fauna separation** was a design question rather than a defect, and
[bestiary.md](bestiary.md) has decided it: creatures pass through hulls freely, on purpose,
because separation exists so a formation does not pile up on itself and a creature over a
submarine is not a formation problem.

What the audit did not ask, because it was auditing the lines that exist, is whether a hull
should steer *around* ground rather than into it. It should, and does not: hulls steer
straight at the order and slide along whatever blocks them. That is Phase 10's #431.

---

## Phase 8 — Missions

**Closed.** [campaign.md](campaign.md) describes twenty-nine missions and the scaffold could
run none of them. A skirmish ends when one side has no Bastion left; a mission ends when the
thing it is about has happened, and nothing in the match loop knew how to ask that question.
This phase built the machinery that asks it — authored parties seated outside the lobby, a
schedule of beats that fire at the times the design doc says they fire, and objective
predicates the server evaluates — and proved it against one mission specified down to the
briefing text.

| Work | Issue |
| --- | --- |
| Mission runtime, proven on *Sorrowgate* | [#190](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/190) |
| Epic — the twenty-eight missions after the prologue | [#212](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/212) |
| Epic — the storyline and the game world | [#224](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/224) |

**Two things were deliberately outside it**, and the bet paid. The other twenty-eight
missions are all built on the machinery *Sorrowgate* proved, and between them they asked the
format for fourteen things rather than a rewrite — the last three from *Standing Wave*
(#382): a predicate over what the player has built, a beat that walks a route, and a rule
that a site needs the works beside it. The progression record is built (#371), the briefing
variation it was owed with it (#378), and the three systems that stood on the record behind
them — Drift Health carried between missions on one map, the roster a mission spends, and a
voice under every line ([campaign.md](campaign.md) §11).

The world the campaign lives in has its own epic (#224). Its six sub-issues are closed and
the missions have been audited against the world documents; what remains is a short list of
design calls and one undecided shape, recorded in plain text in the Planned section of
[README.md](README.md) rather than as issues, because none of them is work until somebody
chooses.

---

## Phase 9 — What the switch left owed

**Closed.** The presentation revision
([three-layer-ocean.md](three-layer-ocean.md)) landed in five phases, and each phase's record
named the debts it chose to carry rather than hide. With the switch merged (#281), those
debts were the open work — none discovered late; every one written into the record of the
phase that created it. The last, the frame-time measurement, moved to Phase 12.

| Work | Issue |
| --- | --- |
| Column glyph for contacts below Tier 3 | [#283](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/283) |
| Far-zoom readability scale | [#284](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/284) |
| Audio cue for sour exposure | [#285](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/285) |

**Three kinds of debt, worth keeping distinct.** The first two were honesty of presentation,
and both are settled. The third was the parity rule — the Lid bleeds unrecoverable hull, and
[audio-direction.md](audio-direction.md) §11 makes a visible fact with no audible equivalent a
bug in a game whose primary channel is the mix — and it is settled too. The fourth is
measurement, and it is the one this phase did not settle: every frame-time number in the
phase records
prices SwiftShader in a container, and the budgets stay container-shaped until the composited
two-canvas frame is timed on the hardware the game actually promises to run on. It needs a
desktop with a GPU, which is why an unattended run cannot take it.

---

## Phase 10 — What the audit found

**Closed.** The September 2026 audit (epic
[#428](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/428)) read the backend
simulation, the frontend renderer and netcode, the design bible against the RTS genre, and
the engineering around all of it. Each finding is one issue with the evidence behind it and
a concrete change, so an unattended run can take them one at a time. The epic ranked them by
impact; this table groups them by what they are, and the ranking is on the issue. The epic is
closed — twenty-eight of the thirty landed — and the rows below are what it leaves behind,
read live from the tracker rather than from its checkboxes. What was still open moved to
Phases 11 and 12, and to Later, when the roadmap was re-planned on 22 September.

Half the groups below are not the audit's, and that is the shape of a healthy backlog rather
than drift. **The opponent** is where the harness's own findings went once matches started
ending. **The roster, wave by wave** and **the fleet as buildable source** are the two halves
of what a navy is — the hulls it fields and where their shapes come from — and both were
opened by working the audit's own design rows. **The Biomass account** is one finding read
three times before anybody named it, which is why its rows point at each other. And **filed
since the audit** holds the rest of what was opened before the re-plan. They sit in this phase because
it is the phase the build is in, not because the audit found them.

**The match that does not end**

| Work | Issue |
| --- | --- |
| Match resolution — 29 of 30 skirmishes decide | [#440](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/440) |

**The opponent**

| Work | Issue |
| --- | --- |
| Consortium beat the Directorate 90–10 — superseded by #520, #530, #535 | [#458](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/458) |
| AI verb parity, enforced by type | [#621](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/621) |
| The escort gate starves the smallest navy of ordnance | [#698](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/698) |
| The Commune’s own hulls in the AI’s hands | [#467](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/467) |
| Knights won 83% of decided matches — fixed | [#454](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/454) |
| No commander built a Slipway in duels | [#518](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/518) |
| The Directorate cannot pay for its rung hulls | [#520](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/520) |

**Performance and netcode**

| Work | Issue |
| --- | --- |
| Echo pass scaling — queries and shared payloads | [#430](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/430) |
| Interpolate own hulls between snapshots | [#429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/429) |
| The overlay repaints every frame from 5 Hz data | [#432](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/432) |
| Delta-encode the Echo snapshot | [#433](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/433) |
| Fewer draw calls; partial terrain rebuilds | [#434](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/434) |
| Backend hot spots | [#444](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/444) |

**Controls**

| Work | Issue |
| --- | --- |
| Pathfinding around blocked ground | [#431](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/431) |
| Attack-move, rally, stop and hold, edge scroll, a queue | [#435](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/435) |
| Mouse and keyboard on a PC — done | [#294](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/294) |

**Design**

| Work | Issue |
| --- | --- |
| Two exclusive hulls per navy, and a tech rung | [#436](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/436) |
| Upgrades and veterancy, and how loud each is | [#462](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/462) |
| A population cap | [#437](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/437) |
| Learnable scatter water; superweapons redesigned | [#438](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/438) |
| Combat depth — longer fights, a mine astern | [#463](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/463) |

**The roster, wave by wave**

| Work | Issue |
| --- | --- |
| A full line per navy — sixteen hulls | [#495](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/495) |
| The rung’s roster in code | [#461](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/461) |
| Models for the rung’s nine | [#466](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/466) |
| Wave 0 — harness and opening kit | [#498](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/498) |
| Wave 1 — transports | [#501](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/501) |
| Wave 2 — scouts | [#506](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/506) |
| Wave 3 — ordnance | [#507](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/507) |
| Wave 4 — siege | [#508](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/508) |
| Wave 5 — line hulls | [#509](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/509) |
| Wave 6 — the three common hulls kept | [#510](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/510) |
| The Knights’ build named a stale Corvette | [#529](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/529) |
| Wave 7 — mid-tier, guns aimed by loudness | [#531](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/531) |
| Pressure Refit — the Consortium’s route deep | [#517](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/517) |

**The fleet as buildable source**

| Work | Issue |
| --- | --- |
| The Sower and Spinner ported | [#546](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/546) |
| Sentinel Turret variants as scripts | [#553](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/553) |
| The Clarion’s horn seams spiral | [#640](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/640) |
| Known defects the ports reproduce | [#645](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/645) |
| Dredge and Precentor sides swapped in the docs | [#650](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/650) |
| The last twenty structures as scripts | [#652](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/652) |

**The Biomass account**

| Work | Issue |
| --- | --- |
| The Chorister unaffordable — folded into #535 | [#530](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/530) |
| Biomass is a stock, not an income | [#535](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/535) |
| The flora economy | [#547](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/547) |
| Flora wave 1 — the crop is the canopy | [#549](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/549) |
| Flora wave 2 — regrowth and repopulation | [#554](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/554) |
| Flora wave 3 — the bio-reactor | [#557](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/557) |
| Flora wave 4 — the windfall goes to the killer | [#560](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/560) |

**Shipping and hygiene**

| Work | Issue |
| --- | --- |
| Deployment config and unused dependencies | [#441](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/441) |
| Frontend housekeeping and code splitting | [#442](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/442) |
| Test gaps — renderer, client, step budget | [#443](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/443) |
| Test gaps — shell, wire, audio graph | [#487](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/487) |
| Wire messages declared once | [#489](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/489) |
| The esc menu’s focus rules | [#515](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/515) |
| Wire message shapes checked on arrival | [#628](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/628) |
| This roadmap cited closed work as live | [#445](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/445) |
| This roadmap asserted live state in prose | [#504](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/504) |
| Epic — `CLAUDE.md` cut down and deduplicated | [#790](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/790) |

**Filed since the audit**

| Work | Issue |
| --- | --- |
| The acoustic veil — fog of war for the chart | [#472](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/472) |
| Prologue harvesters would not move | [#478](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/478) |
| Tetherjelly re-homed per map | [#480](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/480) |
| No navy can reach the crystal tier | [#491](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/491) |
| Test gaps — screen accessibility | [#494](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/494) |
| The campaign read in play order | [#534](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/534) |
| The SIG meter counted structures, not the fleet | [#623](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/623) |
| The map containment guard is only syntactic | [#636](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/636) |
| Drift Health bands read non-monotone | [#655](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/655) |
| The mix is too loud on a phone | [#663](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/663) |
| Epic — the prologue, reworked after playing it | [#720](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/720) |

**Why match resolution stands alone at the top.** Every other row is an improvement to a
game; the first row is whether there is one. The balance guard-rails are the only instrument
this project has for reading its own design claims, and two of them refuse to rule below ten
decided matches. Until skirmishes end, "quiet economies simply win" and "loud economies are
unplayable" — the two risks [economy.md](economy.md) §9 names first — cannot be read at all,
and every tuning constant moved in the meantime is moved blind.

**The top three of the epic's ranking go together.** Interpolation (#429), the Echo pass
(#430) and pathfinding (#431) are being implemented in one PR, because they meet in the same
files: the pass that decides what a client may know, the client that draws it, and the
movement that both are about. The interpolation is for the player's *own* hulls only.
[ui-ux.md](ui-ux.md) §4 and §12 forbid smoothing a contact between snapshots, and that rule
is not on the table — a contact that glides is a contact the server never resolved.

**The design rows are documents before they are code.** Most of them ask for a decision in
`docs/` first, and [units.md](units.md)'s own "Next steps" has listed faction unit variants
as the next thing to author for as long as the roster has existed. The population cap in particular has
sat in the Planned section of [README.md](README.md) as a deferred question; it is an issue
now because the Echo budget puts a number on what a cap can be.

---

## Phase 11 — The carriers, and the fleet as source

**Closed.** The eighth roster wave shipped the carriers and their craft
([#838](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/838), [#840](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/840)), and the
commander flies them since #839. Every model is script output since #540 closed on 4
October. The loop's defects rode along, because most were found working these two.

**Done when:** the commander builds and flies a carrier in the baseline, every model under
`docs/concept-art/models/` is script output that `npm run check:models` rebuilds, and no row
below is open.

**The carriers**

| Work | Issue |
| --- | --- |
| Wave 8 — the commander flies its carriers | [#839](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/839) |
| A craft launched astern shoves its own carrier | [#863](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/863) |
| The AI ignores the berth cap | [#854](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/854) |
| `units.md` calls the Spark the “heaviest craft” | [#872](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/872) |

**The fleet as buildable source**

| Work | Issue |
| --- | --- |
| Every model built from a script | [#540](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/540) |
| The fourteen environment props as scripts | [#869](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/869) |
| Two Order hulls have faces wound inward | [#871](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/871) |
| Props render up to 1.23× their reviewed size | [#876](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/876) |
| Three props have faces wound inward | [#878](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/878) |
| Block 4 and the approved props disagree | [#879](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/879) |

**Defects the loop finds**

| Work | Issue |
| --- | --- |
| A hidden clock re-measured every second | [#857](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/857) |
| `headless.ts` names the wrong cause for a rebuild | [#858](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/858) |

---

## Phase 12 — An ocean you can read

**Closed.** The map-visuals plan in its own order — the loudness ladder, then public fauna as
stipple, then classified fauna — and then the frame time measured on the hardware the game
promises. The ladder and both stipple passes landed on 24 September. The frame is timed on
one desktop GPU under [graphics-standards.md](graphics-standards.md) gate 6, and the phone
floor #286 also asked for retired with touch (#1132).

**Done when:** every map layer names its loudness rung with a test holding it, public and
classified fauna draw as stipple, and the composited frame is timed on a real GPU.

| Work | Issue |
| --- | --- |
| A visual direction for the 3D ocean | [#807](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/807) |
| Ladder audit — every map layer names its rung | [#866](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/866) |
| Tetherjelly and Lampfry as stipple | [#867](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/867) |
| Classified fauna as stipple, denser at Tier 4 | [#868](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/868) |
| Frame time on a real GPU (the Termux half retired with touch, #1132) | [#286](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/286) |

---

## Phase 13 — The render stack, and real 3D control

**Closed.** Worked between the 22 September re-plan and mid-October, and placed here once the
roadmap caught up with it. #974's graphics audit ranked eight render upgrades; every navy
now has a trim sheet, and the first hull carries a baked occlusion map. #1132 dropped Dive
and Rise for depth ordered with the camera and the mouse, and retired touch with them. The
mission maps stopped being rectangles (#1139). The loop's defects closed under their epic
until it reached GitHub's hundred sub-issues on 9 October (#746).

**The render stack**

| Work | Issue |
| --- | --- |
| Epic — feature and improvement ideas, the render stack among them | [#833](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/833) |
| The Abyss Render Stack — a graphics audit and eight ranked upgrades | [#974](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/974) |
| A hull or structure rendered up to 1.14× its reviewed size | [#882](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/882) |
| The ruin dome shard re-authored as a shard | [#883](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/883) |
| The Directorate Refinery rebuilt whole | [#947](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/947) |
| Own hull models instanced per kind, so the berth ceiling fits 150 calls | [#1079](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1079) |
| The Consortium’s other 23 models on its trim sheet | [#1107](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1107) |
| The Directorate’s trim sheet | [#1108](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1108) |
| The Knights’ trim sheet | [#1109](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1109) |
| The Commune’s trim sheet | [#1110](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1110) |
| An occlusion map baked on the first hull | [#1111](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1111) |

**The seabed and the chart**

| Work | Issue |
| --- | --- |
| The seabed’s silt detail visible in every match | [#1103](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1103) |
| The thermocline drawn on the seabed as a major isobath | [#1104](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1104) |
| How a roofed passage is drawn: overhang or route line | [#1105](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1105) |
| Map regions were rectangles, so the seabed read as a checkerboard | [#1106](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1106) |
| Epic — the mission maps drawn in shapes, not rectangles | [#1139](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1139) |
| The Kelp Labyrinth in shapes | [#1137](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1137) |
| The Abyssal Rift Corridor in shapes | [#1138](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1138) |

**Control in three dimensions**

| Work | Issue |
| --- | --- |
| Real 3D control — depth ordered with the camera and the mouse | [#1132](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1132) |

**The opponent**

| Work | Issue |
| --- | --- |
| The commander’s leash held only when the order was given | [#946](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/946) |
| The gunless ordnance hulls never left their yard | [#1090](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1090) |
| A spent hull rearmed to two torpedoes, not its own magazine | [#1092](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1092) |
| The commander asked for a BioReactor the server refuses, forever | [#1286](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1286) |

**Shipping and hygiene**

| Work | Issue |
| --- | --- |
| Colyseus guidance for the 0.18 migration | [#963](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/963) |
| A finished match’s ECS world was never released | [#1278](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1278) |
| The CORS lock never reached `/matchmake` | [#1301](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1301) |
| A refused origin’s matchmaking POST still created a room | [#1310](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1310) |
| The roadmap site split into a public cut and a private one | [#1357](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1357) |

**Defects the loop finds**

| Work | Issue |
| --- | --- |
| Epic — the defects the loop finds that have no other home | [#746](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/746) |

---

## Phase 14 — One world, and life in the water

**Closed.** #1449 put the campaign in one continuous Rift, with Sorrowgate as its pilot,
entered from the world overview without a cut. Own hulls bank, wake, fire and take hits on
screen (#1467), and live Tier-4 tracks sail as their roster models. Three navies gained the
four mid-tier hulls they lacked. A visual survey of the three skirmish maps ended with the
chart's ink cut to the map's rim.

**One world**

| Work | Issue |
| --- | --- |
| Epic — the Rift as one continuous world, Sorrowgate first | [#1449](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1449) |
| Docs disagreed on Rift distances and placements | [#1469](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1469) |
| A region’s baseline detail drew no props at the join | [#1488](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1488) |
| A region’s baseline detail drew other relief than the session’s ground | [#1491](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1491) |
| A board launch froze the home frame for about 2 s, twice | [#1495](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1495) |
| A reconnect redrew the whole map on a new noise seed | [#1496](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1496) |
| The Sorrowgate pilot made to read in play | [#1532](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1532) |
| A landmark for Sorrowgate’s Upper Concourse | [#1533](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1533) |
| The interior veil applied in display space | [#1536](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1536) |
| Gate 6 read on the Sorrowgate pilot | [#1540](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1540) |
| Gate 6 read on the display-space veil | [#1551](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1551) |

**Life in the water**

| Work | Issue |
| --- | --- |
| Epic — animations: banking, wakes, muzzle rings, hits, steam and shoals | [#1467](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1467) |
| Live Tier-4 tracks sail as roster models | [#1531](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1531) |
| Live Tier-4 structure tracks stand as roster models | [#1539](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1539) |
| Resource fields as a seabed bed in the conn view and a rim on the chart | [#1555](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1555) |

**The roster, wave by wave**

| Work | Issue |
| --- | --- |
| The Verger for the Consortium, the Commune and the Knights | [#1438](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1438) |
| The Acolyte for the Consortium, the Commune and the Knights | [#1439](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1439) |
| The Thurible for the Consortium, the Commune and the Knights | [#1440](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1440) |
| The Lure for the Consortium, the Commune and the Knights | [#1441](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1441) |
| `check:models` passed a unit a navy fields with no hull model | [#1442](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1442) |
| Bulwark stacks floating 2 m above their tier | [#1431](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1431) |
| Derrick flank seam running inside the waist | [#1433](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1433) |
| Derrick flank seam overhanging the tapers | [#1481](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1481) |
| Trim joints kinking mid-facet on tapering rounds | [#1447](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1447) |
| A squat drum unrolled about the wrong axis | [#1501](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1501) |

**What the chart survey found**

| Work | Issue |
| --- | --- |
| Inert hazard sites drew diagonal lines past their rim | [#1554](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1554) |
| Rings and furniture drew past the map rim, into the void | [#1556](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1556) |
| The scope’s camera box collapsed when the view left the map | [#1558](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1558) |
| The HUD grain striped the seabed with diagonal lines | [#1559](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1559) |

**How the project runs**

| Work | Issue |
| --- | --- |
| Lighting and shader skills reviewed against the vendored set | [#1450](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1450) |
| Owner calls left from the session review | [#1483](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1483) |

---

## Phase 15 — The rest of the Rift

**Now.** The one phase being worked. #1505 places the other nineteen mission grounds and the
three skirmish maps in the Rift as #1449 placed Sorrowgate, from
[world-map.md](world-map.md) §7.9's inventory. Its three decisions are taken; the anchors and
the migrations are left. The chart survey's last two findings ride along.

**Done when:** every mission ground and skirmish map stands in the Rift as Sorrowgate does,
and no row below is open.

**One world**

| Work | Issue |
| --- | --- |
| Epic — place the other maps in the Rift world | [#1505](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1505) |

**What the chart survey found**

| Work | Issue |
| --- | --- |
| Ground ink draws over hulls and structures with no occlusion | [#1557](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1557) |
| Dune crests run east to west on every map | [#1560](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1560) |
| The loudness collar crossing its own structure’s roof | [#1583](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1583) |
| Scours and stone trails still running north–south | [#1573](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1573) |

**What the map review found**

| Work | Issue |
| --- | --- |
| Marked kelp beds standing almost no kelp | [#2366](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2366) |
| The crater’s animals placed on the shipped maps | [#2367](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2367) |
| The Kelp Labyrinth’s walls and base shelves raised off its flat floor | [#2368](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2368) |
| The crater’s camera feel on every map, and one shipped map played in three dimensions | [#2370](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2370) |
| Five storytelling props the biome doc promises, modelled | [#2371](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2371) |
| Buried tentacles, shoals lost in the snow, and harmless animals barred from every start | [#2372](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2372) |
| Props gathered into groves and rubble, and roofs wearing their biome’s rock | [#2373](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2373) |
| The Commune’s sown gardens standing farm rows | [#2381](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2381) |

**The roster, wave by wave**

| Work | Issue |
| --- | --- |
| Acolyte, Verger, Thurible and Lure locked to the Directorate | [#1582](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1582) |
| Epic — every navy told apart by its plan silhouette, without colour | [#2023](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2023) |

**Audio**

| Work | Issue |
| --- | --- |
| The in-match score | [#1599](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1599) |
| The speaker profile silencing the score's Silent Running pedal | [#1657](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1657) |
| The rendered mix departing from the audio direction in eight places | [#2229](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2229) |
| The Sounder’s answering call, never built | [#2231](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2231) |
| The audible failure warnings two missions promise | [#2232](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2232) |
| Losing a hull or structure with no cue and no log row | [#2233](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2233) |
| An eruption killing a harvester with no sound and no log row | [#2234](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2234) |
| No audible tell when a creature turns on a hull | [#2235](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2235) |
| The 20 s ghost smoothing away thirteen missions’ rhythms | [#2236](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2236) |
| Two docs promising a loudness and a cone the mix cannot render | [#2238](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2238) |
| A sound of its own for each region | [#2239](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2239) |
| Torpedoes and Directorate hulls falling into step under contact timbre | [#2246](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2246) |
| Known contacts louder than the exposure strike under contact timbre | [#2254](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2254) |
| The water 3 dB quieter on a 96 kHz device than at 48 kHz | [#2261](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2261) |
| A resonance storm killing a harvester with no sound and no log row | [#2262](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2262) |
| Crossing the thermocline making no sound | [#2463](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2463) |
| Convocation’s bells, the mission’s telegraph, never heard | [#2464](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2464) |
| A held sounding playing as ordinary plant noise in seven missions | [#2465](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2465) |
| The First’s chapter-house with no chord, and open crystal before it with one | [#2466](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2466) |
| The second of two waking vents logging a row with no sound | [#2491](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2491) |
| Intake’s Sounder calling with its transit, not a minute before it | [#2503](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2503) |
| A shot fired as the tab is hidden, heard when the player comes back | [#2523](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2523) |
| A vent or storm almost straight below heard hard in one ear in free flight | [#2524](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2524) |
| A contact heard across the thermocline no duller than one on the near side | [#2527](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2527) |
| All nineteen names in Nineteen playing one tone, where each surname has its own | [#2571](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2571) |

**Defects the loop finds**

| Work | Issue |
| --- | --- |
| A chart-framing test that failed now and then in CI | [#1610](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1610) |
| Feedback from playing the tutorial | [#1611](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1611) |
| Measuring the orders panel under a hold countdown | [#1622](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1622) |
| The orders panel covering the depth ribbon's readout | [#1668](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1668) |
| A marker-name test that failed once in CI | [#1681](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1681) |
| A shared test's backend path breaking on Windows | [#1687](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1687) |
| The overlay's cost at a close camera, worse with a hull selected | [#1692](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1692) |
| A resumed mission drawing the skirmish economy for two seconds | [#1693](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1693) |
| The clock and unit count before a room's first snapshot | [#1697](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1697) |
| The hint bar offering keys the court refuses | [#1701](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1701) |
| The loop critic's model alias failing in Copilot CLI | [#1708](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1708) |
| The signal, economy and fleet readouts before a resumed skirmish's first snapshot | [#1719](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1719) |
| The greyed PING button refusing in silence under a mission lock | [#1721](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1721) |
| SCREEN greying between decoys with no reason | [#1732](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1732) |
| DECOY and SCREEN greying on a hull their orders skip | [#1735](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1735) |
| Model node places failing on another platform's rounding | [#1742](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1742) |
| The Chorister's stub wings floating clear of the hull | [#1740](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1740) |
| A tutorial loading test that timed out once in CI | [#1745](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1745) |
| A square passage’s route line running across its way | [#1759](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1759) |
| The mission log standing in the hint line’s row | [#1762](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1762) |
| The free-water rim ray reading as a body in the opening frame | [#1780](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1780) |
| Mirrored hull parts drawing near-black in the conn view | [#1812](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1812) |
| Screenshots of the water look predating the hulls' navy surface | [#1820](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1820) |
| A flat black shape at the Corvette's near-port camera | [#1829](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1829) |
| A glass roof at High skipping the water the rest of the scene gets | [#1832](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1832) |
| A hull nudged by separation turning to face the nudge | [#1840](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1840) |
| Contact log rows overflowing their panel at 200% UI scale | [#1893](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1893) |
| HUD mockups still printing the contact log’s old tier column | [#1895](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1895) |
| HUD mockups' contact log detail column dropping the bearing | [#1901](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1901) |
| The two logs ignoring the floating-panel type rule | [#1898](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1898) |
| The contact log printing a range without its thousands comma | [#1903](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1903) |
| A palette test's tritanopia projection with no red-green axis | [#1905](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1905) |
| A dressing rebuild leaving the old ember cloud in the scene | [#1906](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1906) |
| Tritanopia’s lantern ink standing under its colour-distance floor at four inks | [#1913](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1913) |
| Tritanopia’s console accents and ore ink missing five colour-distance floors | [#1914](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1914) |
| The free-water camera panel dropping its type size | [#1934](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1934) |
| An own-force row printing a rounded range as a contact’s | [#1937](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1937) |
| Three sentences still calling the tritanopia sheet glance owed | [#1940](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1940) |
| An exposure row printing `bearing unknown` where the spec prints no detail | [#1966](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1966) |
| The free-water destination panel ignoring the UI scale | [#1969](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1969) |
| Delivery rings spilling past the region their row counts in | [#1971](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1971) |
| The Broadside's and Furnace's propellers meeting only their own shrouds | [#1977](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1977) |
| The Caisson's drive drums read at the wrong radius | [#1978](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1978) |
| A hull-model doc saying no Bathyarch ring is off the rule when seven wells are | [#1986](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1986) |
| The Gantry's propellers meeting only their own shrouds | [#2002](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2002) |
| A renderer smoke test failing once on a moving draw count | [#2019](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2019) |
| Sentences and evidence the pointed arch left stale | [#2034](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2034) |
| Findings left open at the tall arch’s merge | [#2047](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2047) |
| A hull-model diff reporting reversed winding for a file against itself | [#2035](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2035) |
| Whether a Directorate waist must read at the chart floor | [#2051](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2051) |
| A hull-script helper with no caller after the Submersible's redraw | [#2059](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2059) |
| Two hull-script options with no caller after the Submersible's redraw | [#2062](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2062) |
| Three hull headers citing a stale Verger gain | [#2070](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2070) |
| Two hadron hull headers citing stale Directorate gains | [#2071](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2071) |
| A client recovering the match seed from its contact handles | [#1959](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1959) |
| Anonymous matchmaking stalling the server on every create | [#1960](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1960) |
| One socket holding a running match, with no cap on live rooms | [#1961](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1961) |
| A hull-plan check stripping nothing on a hull under 17 m | [#2082](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2082) |
| The Verger’s header citing a stale nearest-plan figure | [#2083](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2083) |
| Hull headers quoting figures read against other hulls | [#2088](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2088) |
| A camera jump stalling a frame, and High’s CPU cost | [#2087](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2087) |
| The crater tutorial test counting its Low props before they all loaded | [#2132](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2132) |
| A hull outline drawn differently port and starboard at the bow and stern | [#2136](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2136) |
| The Commune module header miscounting which models anchor on membrane | [#2146](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2146) |
| High stalling for 51–205 ms after a camera jump | [#2150](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2150) |
| The listener’s ground lookup raycasting the whole terrain each snapshot | [#2156](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2156) |
| Four GPU drives reading a camera jump's load drain as a stall | [#2168](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2168) |
| Fourteen closed hull parts facing inward, with no gate on a solid's winding | [#2187](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2187) |
| Pelagia growth rings drawn as open bands with no thickness | [#2189](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2189) |
| Three findings left open by the closed ridge rings | [#2193](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2193) |
| The Vent Tap clamp ring touching nothing on all four navies | [#2195](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2195) |
| The arch study’s ember reading taken at the wrong vent chimney | [#2211](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2211) |
| MINE and DECOY staying live on a mission’s weapons-cold hulls | [#2218](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2218) |
| A long refusal running off the hint line at 200% UI scale | [#2219](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2219) |
| The mission log covering the depth ladder’s foot in a narrow window | [#2222](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2222) |
| The hint’s capsule reaching under the mission log’s corner | [#2223](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2223) |
| The ping’s wavefront, specified and never drawn | [#2237](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2237) |
| A classified torpedo or depth charge logged as `contact` | [#2240](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2240) |
| A picket pinging every 23 s where the docs say 20 | [#2241](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2241) |
| A stalled link with no overlay while the chart goes on fading | [#2242](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2242) |
| The Knights’ edge strips sharing a face with the plate under them | [#2251](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2251) |
| A destroyed hull leaving the world view with nothing drawn | [#2259](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2259) |
| The HUD glass’s bend holding a match to 20 frames a second | [#2264](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2264) |
| The map edge’s colours striping the open water beside it at High | [#2267](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2267) |
| A skirmish with no end when the last two Bastions fall on one step | [#2276](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2276) |
| CHARGE staying live on a hull with no charge to drop | [#2283](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2283) |
| The Directorate’s orb shell builders with no caller once its hulls are lapped | [#2286](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2286) |
| Renderer tests reading the machine’s clock, and failing on a slow runner | [#2303](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2303) |
| The Responsory’s two rings standing 3 m off the hull, held by nothing | [#2314](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2314) |
| A fleet of every kind passing the 150 draw calls Low allows | [#2319](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2319) |
| A lamp hidden behind a plate cutting a dark hole in the glow at Low | [#2321](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2321) |
| The world view drawing a hull that is inside a carrier’s hold | [#2337](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2337) |
| The orders panel running off a narrow window at a raised UI scale | [#2341](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2341) |
| The Chorister’s portrait predating its cut | [#2342](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2342) |
| The orders panel and both logs drawing flat grey on the glass HUD | [#2344](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2344) |
| A rematch against an AI never starting | [#2345](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2345) |
| A development build ceasing to draw a match when a dropped renderer empties shared pools | [#2348](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2348) |
| The Directorate’s Sentinel Turret standing 3 m clear of the seabed | [#2356](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2356) |
| The light rig’s 1,800 m rule holding for a hull’s side and not its back | [#2360](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2360) |
| The map’s colours hanging over the horizon from a low camera at High | [#2361](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2361) |
| A right click on the console ordering the hull to the water behind it | [#2375](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2375) |
| The free-water frame test counting between a strip and a console that have moved | [#2377](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2377) |
| A click home leaving a hull at the foot of its own terrace | [#2382](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2382) |
| `Ctrl` + `C` over a selected hull dropping a depth charge | [#2383](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2383) |
| A silent hull on the floor losing its silence at a wall’s corner | [#2385](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2385) |
| Four orb paths left in the Directorate’s builders, reached by no script | [#2386](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2386) |
| Two quick camera jumps cutting each other short | [#2388](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2388) |
| Fleet hulls slipping into the rock and sailing through it | [#2389](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2389) |
| A transport beside a cliff landing its hulls inside the rock | [#2390](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2390) |
| A floor-following hull climbing and diving at a wall for good | [#2391](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2391) |
| A hull sent onto a wall’s top ending under a roof beside it | [#2394](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2394) |
| Three big hulls of a fleet stopping round a turn of their route | [#2395](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2395) |
| A yard beside a wall delivering its hulls inside the rock | [#2396](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2396) |
| A craft whose station is inside a building never reaching it | [#2398](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2398) |
| A hull held between a building and a cliff, and a craft between a building and its carrier | [#2399](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2399) |
| Most of a fleet sent to one point never ending its move, and staying at cruise SIG | [#2400](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2400) |
| The HUD’s ground rings holding a low camera beside a base to 31 to 39 frames a second | [#2401](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2401) |
| A campaign launch freezing for 2 to 4 s while the seabed bakes twice | [#2402](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2402) |
| A white point at the map’s north-west corner, from the wake’s spent bubbles | [#2403](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2403) |
| A new hull’s order ending beside its yard among close buildings | [#2405](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2405) |
| A craft beside rock taking the long way round a carrier under way | [#2408](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2408) |
| A hull standing at its route’s end where the way climbs or dives off the straight line | [#2409](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2409) |
| A floor-following hull left under a terrace’s edge once the ground passes its rating | [#2419](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2419) |
| A quality picked while the graphics context is lost leaving the old ground standing | [#2427](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2427) |
| An order to a shelf’s edge ending over the deep beside it | [#2428](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2428) |
| The dust of the arch’s fall at Low, too dark to see and gone after a second | [#2432](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2432) |
| The page holding for 0.3 s as Sorrowgate’s arch falls | [#2440](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2440) |
| The loser’s result card denying there was a winner once the winner leaves | [#2442](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2442) |
| A skirmish’s rematch opening on the whole map, not on the player’s base | [#2444](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2444) |
| The tech-stack doc promising a two-player lobby minimum the code leaves at one | [#2445](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2445) |
| A hull at the foot of a cliff drawn up its face | [#2453](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2453) |
| A beam’s first prop linking a shader inside the draw at High | [#2456](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2456) |
| A resonance storm’s ring drawn in harmless cyan, when a storm kills | [#2489](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2489) |
| MINE staying lit at the mine cap and while a hull is still laying | [#2494](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2494) |
| A carrier’s craft taking a selection and lit keys, and no orders | [#2495](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2495) |
| A Bulwark pushing a Freighter across the map, never getting aboard | [#2498](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2498) |
| The combat doc disagreeing with itself on guns firing at an unheard hull | [#2505](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2505) |
| The orders panel saying no enemy was seated once the opponent leaves | [#2518](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2518) |
| The campaign board jumping under a still pointer where a lit mission’s line is long | [#2529](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2529) |
| The way back from a mission holding its last frame for long on a slow display | [#2530](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2530) |
| A match left while its signal is lost taking the player back in | [#2531](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2531) |
| The contact log ceasing to follow its newest row with nobody scrolling | [#2536](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2536) |
| A page reload after a lost and found signal joining another room | [#2537](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2537) |
| The client giving up a seat after about a minute that the server holds for 90 s | [#2538](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2538) |
| The title offering Resume match after a player leaves on purpose | [#2539](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2539) |
| A moving hull pushing parked hulls along its course | [#2545](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2545) |
| Hulls that give way steering round enemies nobody has heard, and some never arriving | [#2547](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2547) |
| Asset Recovery sending its column home before it has loaded | [#2550](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2550) |
| Shift Change’s seven identical Harvesters, and a refusal shown as four start work | [#2553](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2553) |
| A mission’s result card hiding its exits at 720p | [#2554](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2554) |
| The order to Baffle’s Deep Yard opening fire on the yard’s own plant | [#2567](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2567) |
| Baffle’s own hint sending the convoy past the picket without firing back | [#2568](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2568) |
| Silent Running ending unannounced on a right click, and a press lost in the dive | [#2573](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2573) |
| Exposure leaving a recalled or lost survey waiting for 18:00 with no word | [#2574](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2574) |
| Tolerance showing no pour, and still ordering a casting that is lost | [#2576](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2576) |
| Prospect showing none of its six faces, and giving late or untrue orders | [#2581](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2581) |
| Six missions putting a later sound on the chart at 00:00 | [#2584](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2584) |
| Item Nine naming none of its items, and taking an answer before it asks | [#2585](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2585) |
| Deep Furrow naming neither its sower, its safe ground nor the sowing under way | [#2600](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2600) |
| Ten mission lines showing the player their Markdown asterisks | [#2602](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2602) |
| In Writing calling the climb under the guns, and never saying where is safe | [#2604](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2604) |
| Four missions opening the camera 860 to 3,850 m from the player’s hulls | [#2605](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2605) |
| Radicals sending a hull back out of the far water, and never saying one is lost | [#2608](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2608) |
| The Second Seeding counting a garden nobody planted, and naming no sower | [#2610](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2610) |
| Two docs offering the layer and quiet ground as a defence against the Responsory | [#2624](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2624) |
| An order repeated every second or two holding a hull between two buildings for good | [#2629](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2629) |
| A move to a place under a roof never ending where the hull’s depth does not fit | [#2630](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2630) |
| A retry cut before its answer giving up the seat with the grace still running | [#2651](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2651) |
| A swallowed retry holding up the next for two minutes, past the seat’s 90 s | [#2652](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2652) |
| The lost-signal overlay promising a fleet and a held slot in the ready room | [#2653](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2653) |
| A match screen that crashes resigning the match, unsaid | [#2655](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2655) |
| The UI doc saying every Return to port clears the held seat, when one keeps it | [#2656](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2656) |

**How the project runs**

| Work | Issue |
| --- | --- |
| Steward §9's automerge conditions checked in CI | [#1722](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1722) |
| The critic's bounds check reading every file the bounds list names | [#1724](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1724) |
| The balance freeze on the automerge guard's list | [#1725](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1725) |
| A fix showing its test failing before the fix | [#1726](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1726) |
| A repeat fix to one property targeting the whole property | [#1727](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1727) |
| The loop map's misdated severity change | [#1728](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1728) |
| Confirming the five-round cap exception for the free-water slice | [#1756](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1756) |
| Re-syncing the vendored three.js skills to the r187 client | [#1804](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1804) |
| Preflight passing a dependency that resolves outside its range | [#1828](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1828) |
| A look-work label routing look issues away from the Routine | [#1880](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1880) |
| Vendoring the diagnosing-bugs, writing-for-agents and grilling skills | [#1916](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1916) |
| Login names for the GitHub tools the loop skills missed, with auto-merge denied | [#1941](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1941) |
| The claude.ai GitHub connector’s tool prefix named in the loop skills | [#1944](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1944) |
| Look work routed by what it needs, not to one model | [#1946](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1946) |
| Rule 3 naming the model shape work runs on | [#1951](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1951) |
| The session-start hook keeping an uncommitted lockfile edit | [#1953](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1953) |
| One shared frame-diff script for look evidence | [#1952](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1952) |
| Grey depth lines coming off the terrain | [#1988](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1988) |
| A depth charge set to the contact under the pointer | [#1994](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1994) |
| Flat track outlines, foot rings and ghosted tracks leaving the world view | [#1993](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1993) |
| A click picking a ghosted hull track the world view no longer draws | [#2001](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2001) |
| The automerge guard failing to start from 2 to 6 December | [#2089](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2089) |
| The loop skill naming the cause of refused GitHub writes | [#2092](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2092) |
| CI’s median of 7.7 minutes, most of it one test file and one hot loop | [#2290](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2290) |
| Checks before a commit, on a pull request and every week | [#2293](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2293) |
| The loop’s four rule files cut back and held under a ceiling | [#2294](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2294) |
| CI on `main` dropping a waiting commit when a newer one merges | [#2298](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2298) |

**Look work at High**

| Work | Issue |
| --- | --- |
| A dark school staged in front of the vent’s glow | [#1856](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1856) |
| A rock’s shadow in a searchlight having a toothed edge | [#1888](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1888) |
| The cast-edge frames taken on the named graphics card | [#1889](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1889) |
| GPU frames of life by depth band, owed from #1935 | [#1939](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1939) |
| A Tetherjelly field’s rim raised so its footprint reads | [#1882](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1882) |
| A lit mote near the eye drawing as a disc tens of pixels wide | [#1989](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1989) |
| The far bloom standing over the survey ink at Survey | [#2015](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2015) |
| The ground past the crater’s edge ending a step under the water | [#2017](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2017) |
| Which ink the far bloom stays under at Survey | [#2037](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2037) |
| The Knights’ hulls reading violet, not pale alloy, on the GPU | [#2151](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2151) |
| Promoting the looks the owner accepted on 13 December | [#2154](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2154) |
| Three findings left open by the pale-finish fade | [#2158](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2158) |
| A recolour look moving both graphics qualities, in the look-work rules | [#2161](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2161) |
| Searchlight beams starting in open water, at no lamp on the hull | [#2177](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2177) |
| A hull shadowing, and lit by, its own searchlight beams | [#2185](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2185) |
| One searchlight a hull, thrown from the front | [#2186](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2186) |
| Harvester searchlight beams: what they should show | [#2197](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2197) |
| Cracked vent floors, and a few long ridges in place of even dunes | [#2227](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2227) |
| Long ridges mixed with the old dunes, and fainter vent-floor cracks | [#2247](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2247) |
| Sorrowgate’s arch drawn in the shipped tutorial | [#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265) |
| The Consortium’s rust, stencilled numbers and working yellow | [#2296](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2296) |
| The white on the Directorate’s hulls side-on, calmed | [#2297](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2297) |
| The Consortium’s paint dimming while a ship is silent | [#2309](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2309) |
| The Directorate’s pale lips dulled, so none burns white from low | [#2318](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2318) |
| The Consortium’s lamp glass dulled on a silent ship | [#2323](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2323) |
| The Directorate’s lamp glass dulled on a silent ship | [#2329](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2329) |
| High drawing on two of the campaign’s twenty maps | [#2369](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2369) |
| The wall under a map’s edge drawing nearly black at High | [#2374](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2374) |
| Sorrowgate’s masonry and arch still drawing Low at High | [#2378](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2378) |
| The coral light on the Kelp Labyrinth’s walls, for the owner to accept | [#2413](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2413) |
| The Kelp Labyrinth’s ruled walls given the crater’s worn edges | [#2417](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2417) |
| Ribs and ledges on the Kelp Labyrinth’s smooth wall faces | [#2424](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2424) |
| Dust that can be seen when Sorrowgate’s arch falls | [#2429](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2429) |
| Sorrowgate’s arch coming apart over seconds, not in one frame | [#2435](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2435) |
| The Ventfront Divide’s cliffs given the Labyrinth’s worn, ribbed walls | [#2449](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2449) |
| Vents and coral lighting the foot of the Ventfront Divide’s cliffs | [#2455](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2455) |
| A blast and a bang for the player’s own mines and depth charges | [#2512](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2512) |

**Store art**

| Work | Issue |
| --- | --- |
| Rendering the store art from the game's own logo | [#1651](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1651) |

---

## Phase 16 — Playable by a stranger

**Next.** Starts when Phase 15's test passes. `CONTRIBUTING.md` sets the bar for the first
tag: someone who did not build the game plays it end to end — lobby, a match, a win or a
loss — without a README open. Nobody outside the project has played it yet, and nothing
hosts it: `SETUP.md` ships the containers and no platform. So this phase hosts a build,
reports the errors a stranger meets, walks the first run as a newcomer, and seats people
who did not build it in front of it. It adds no mechanic and tunes nothing; the balance
freeze stands.

**Done when:** a stranger reaches a win or a loss on the hosted build unaided, and `v0.1.0`
is tagged from a green `main`.

| Work | Issue |
| --- | --- |
| Epic — playable by a stranger, and the first tag | [#1574](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1574) |
| Sorrowgate’s orders panel hiding its withheld list | [#1593](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1593) |
| Prologue: nothing says the way north is the service lock | [#1594](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1594) |
| Professionalising the game: a kind message when the server is down | [#1613](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1613) |
| Naming the other missions’ markers on the chart | [#1617](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1617) |
| A marker’s name sitting on a hull, or missing for a wide ring | [#1662](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1662) |
| Tend’s orders panel hiding its withheld list | [#1619](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1619) |
| Conclave Chord’s orders panel hiding its last rows | [#1621](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1621) |
| Sorrowgate’s orders panel outgrowing the room at large UI scales | [#1634](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1634) |
| The orders panel covering the depth ribbon's band labels | [#1650](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1650) |
| Objective rows pointing at a marker their gloss never names | [#1922](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1922) |
| Loading-place rings spilling past the region a load runs in | [#1923](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1923) |
| Threat-modelling the game server before the playtest deploy | [#1920](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1920) |
| The playtest deploy’s log caps and pinned proxy image | [#2086](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2086) |
| The playtest deploy’s unused hosted-build argument | [#2207](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2207) |
| Thin Water reading the same ending for 31 people saved or 50 | [#2471](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2471) |
| Sorrowgate crediting Tender One when only Tender Two got out | [#2472](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2472) |
| The campaign board opening every finale before the prologue | [#2473](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2473) |
| Item Nine’s result card marking an unranked choice OPEN or MET | [#2474](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2474) |
| The Rim Deposits giving orders to a cutter lost in Nineteen | [#2475](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2475) |
| Which of Thin Water’s tenders need an escort, marked at the hull | [#2476](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2476) |
| The way to stop an orbit and get back to the command view, shown | [#2477](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2477) |
| Drenn’s decision at Sorrowgate given a beat before the exposure alarm | [#2478](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2478) |
| A reason to listen during the wait at Sorrowgate | [#2479](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2479) |
| Sorrowgate’s hint bar showing a mining hint for a loaded rescue tender | [#2480](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2480) |
| Whether solo play may run from a static page, with no server | [#2515](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2515) |
| Epic — the four campaign routes played through as a newcomer, and what fails fixed | [#2557](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2557) |
| Four more Order missions giving orders to a hull lost in Nineteen | [#2566](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2566) |
| Baffle’s ping returning nothing the moored stations have not already heard | [#2570](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2570) |
| Exposure’s six sounds read from beside the lane, on one order | [#2575](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2575) |
| Tolerance decided at two minutes of seventeen, its packs never biting | [#2577](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2577) |
| Eleven objective rows still asking for hulls that are lost | [#2579](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2579) |
| A right click that attacks from silence giving no warning | [#2580](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2580) |
| Prospect over in three minutes, before the other navies speak | [#2582](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2582) |
| A click on a place’s mark going past it once the camera is turned | [#2583](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2583) |
| Tend filing the obedient day, and no load saying it is running | [#2587](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2587) |
| Tend’s day of work done in four of its sixteen minutes | [#2588](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2588) |
| STOP and HOLD ending a silence over deep water, unsaid on either key | [#2590](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2590) |
| Thin Water’s own rings sending the column under the guns | [#2591](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2591) |
| Thin Water firing before it challenges | [#2592](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2592) |
| A column sent into a counted ring coming to rest outside the count | [#2595](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2595) |
| Convocation never saying when a row turns, why one stops, or that its guns wait | [#2596](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2596) |
| Convocation’s plateau losing its Holdfast before the bell’s window if it never fires | [#2597](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2597) |
| Deep Furrow’s work done by 03:00, and nothing asked until 15:30 | [#2601](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2601) |
| In Writing waiting twelve minutes under one bed, with nothing to decide | [#2606](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2606) |
| Radicals won at 11:05 by giving no order at all | [#2609](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2609) |
| The Second Seeding sown at 00:12, then asking nothing for nineteen minutes | [#2611](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2611) |
| Attendance that cannot be lost, and closes before its record is read | [#2612](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2612) |
| Whether one silent hull may hear all of Attendance and owe nothing | [#2613](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2613) |
| Six lines in three Commune missions costing a hull when obeyed, or quoting the lost | [#2615](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2615) |
| Intake warning of the one place its Sounder harms nobody | [#2616](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2616) |
| Intake’s fifteen-minute hunt over in one or two | [#2617](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2617) |
| The Dome losing the picket on every choice its briefing offers | [#2618](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2618) |
| ENGAGE promising a silent hull’s first shot, which never comes | [#2619](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2619) |
| The Dome’s yielding taking two orders in twenty minutes, and nobody choosing the Call | [#2620](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2620) |
| A hull picked out of a resting crowd unable to leave it, its order ending in silence | [#2621](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2621) |
| Five missions’ orders costing a hull when obeyed late or at a ring’s edge | [#2622](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2622) |
| Shift + click on the water highlighting the text of every panel | [#2623](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2623) |
| Shallow’s briefing sending all eleven hulls under the guns | [#2626](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2626) |
| Four lines in The Dome and on HOLD still costing the picket when obeyed | [#2627](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2627) |
| Two lines in Deep Furrow and Intake still costing hulls or the filing | [#2631](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2631) |
| Shallow’s five heard by 02:47, then eleven minutes without a decision | [#2632](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2632) |
| A click on an order, a log row or a readout leaving every key dead | [#2633](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2633) |
| Trench Awakening announcing its second half as something to keep clear of | [#2634](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2634) |
| Trench Awakening completing itself without an order, with a nine-minute wait inside | [#2635](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2635) |
| Intake impossible to complete from its third or fourth attempt on | [#2637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2637) |
| HOLD promising fire for the 24 hull kinds that have no gun | [#2639](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2639) |
| Conclave’s click on the second cohort opening fire on it, and its column asked for late | [#2641](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2641) |
| Conclave that cannot be lost, and asks for nothing from 02:32 to 17:00 | [#2642](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2642) |
| The strip dropping its clock at 1,280 px while the orders name hours | [#2644](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2644) |
| The Dome’s flagship kept out of its first lay-by by its own escorts | [#2646](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2646) |
| First Arrival saying what decides it two minutes before it ends | [#2647](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2647) |
| First Arrival won by one order at 00:30, and asking nothing until 18:30 | [#2648](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2648) |
| Aptitude showing none of its six formations, and its recall settling nothing | [#2649](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2649) |
| Standing Wave won by two clicks, or lost by its own ring without a word | [#2657](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2657) |
| Again after Nineteen seating a hull that run lost for the campaign | [#2658](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2658) |

---

## Later — Parked and unscheduled

**Later.** Nothing here is scheduled, so nothing here is dated. A row moves up when a Next
phase is planned around it.

**Standing epics**

| Work | Issue |
| --- | --- |
| Defects the loop finds | [the `finding` label](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues?q=is%3Aissue+is%3Aopen+label%3Afinding) |

This is where a finding lands when it has no other home. The loop's findings take a label
rather than an epic since #746 reached GitHub's 100 sub-issues on 9 October. Their issues
get rows in the phase that schedules them. The ideas epic, #833, closed on 3 October and is
a Phase 13 row.

**Parked under the balance freeze**

| Work | Issue |
| --- | --- |
| Directorate wins 75% — parked under the balance freeze | [#654](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/654) |
| The rung costs a third of a navy’s match income | [#706](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/706) |
| The commander buying the four remaining refits | [#1871](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1871) |

`CLAUDE.md` freezes balance work while the systems still change shape. Both readings are
recorded and left.

**Held for a person**

| Work | Issue |
| --- | --- |
| An independent read of the story | [#469](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/469) |
| Improve the in-game graphics: three design paths, the owner picks | [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637) |
| The High plate darkening open water Low draws, and the grade dimming the ramp | [#1816](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1816) |
| Three biomes' High water reading paler than Low's, so a plate's disc still shows | [#1823](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1823) |
| Searchlights: the GPU frame time, a beam on rock, and the lights not yet built | [#1842](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1842) |
| A fin's rays and a flank's midrib: the named GPU's frames and the owner's acceptance | [#1849](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1849) |
| Accepting the eight built High steps, then the High slice whole | [#2175](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2175) |
| Whether a navy’s HUD dress may move an instrument, not only restyle it | [#2182](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2182) |
| Switching on the weekly docs check and the pull request review | [#2306](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2306) |
| Hearing the roused creature’s thump on a real device | [#2490](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2490) |
| A resonance storm drawn as a real storm, from mock-ups the owner picks between | [#2643](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2643) |

A reading of the world is worth less done by the hands that wrote it, so no unattended run
takes this one.

**A study in free water**

| Work | Issue |
| --- | --- |
| Epic — fleet command in a free, three-dimensional ocean | [#1694](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1694) |
| No body of canonical size reads in the opening frame | [#1777](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1777) |
| The extra review rounds reaching the second camera and ground passes | [#1782](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1782) |
| The free-water triangle total leaving out the rim ray | [#1789](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1789) |

A development-only slice ([free-water-slice.md](free-water-slice.md)), not a shipped map.

**The look at High**

| Work | Issue |
| --- | --- |
| Vent steam on every map as lit smoke | [#1853](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1853) |
| World-light tokens held clear of faction inks | [#1854](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1854) |
| Marine snow lit inside a searchlight beam | [#1855](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1855) |
| The deep fish’s photophores as world light | [#1857](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1857) |
| Decorative life placed by depth band | [#1858](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1858) |
| A far bloom of small lanterns over the bowl | [#1859](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1859) |
| A second hue of lantern jelly | [#1860](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1860) |
| A lantern’s light falling on what passes it | [#1861](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1861) |
| Bioluminescence that answers a hull | [#1862](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1862) |
| Step 3’s look calls left unsettled by #1852 | [#1863](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1863) |
| A manta over the rim, seen from below | [#1867](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1867) |
| The manta’s findings left open at merge: a timing run and a mid-tone belly | [#1870](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1870) |
| A deep fish’s far aft light showing through its body from abeam | [#1876](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1876) |
| A vent field's own light filling a low camera's frame | [#1908](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1908) |
| Blade rays read on the Spinner, the Lure and the Submersible | [#1925](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1925) |
| A searchlight on a standing prop | [#1926](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1926) |
| A standing prop's shadow in a searchlight | [#1927](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1927) |
| A hull's shadow on another hull | [#1928](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1928) |
| Work lights and floodlights on the player's own structures | [#1929](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1929) |
| A hull lit from the vent beside it, with a soft ground shadow in its own shape | [#2216](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2216) |
| A cheaper cut for the ribs on the Kelp Labyrinth’s walls | [#2447](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2447) |
| Open water fading in flat bands with hard edges | [#2513](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2513) |
| A fading light in the water behind a player’s own moving hull | [#2514](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2514) |

Look work under [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637) at High. Most wait on a target frame or an owner call.

**The navy dress on the HUD**

| Work | Issue |
| --- | --- |
| The match HUD dressed per navy from the four material directions | [#2178](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2178) |
| A greyed key’s price line unreadable at 35 % alpha | [#2181](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2181) |

**Hull looks, navy by navy**

| Work | Issue |
| --- | --- |
| The Directorate’s shells lapped, dark and pale-edged | [#2248](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2248) |
| The Knights’ hulls cut: satin alloy, ground edges, ridges and stones | [#2255](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2255) |
| The Clarion’s cut, the pilot for eleven flat-backed Knights hulls | [#2272](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2272) |
| The cut on the Knights’ five fighting hulls | [#2273](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2273) |
| The cut on the Knights’ five support hulls | [#2274](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2274) |
| The Directorate’s and the Knights’ structures matched to their hulls | [#2258](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2258) |
| The Commune’s growth zones, leaf fins and pale rings | [#2280](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2280) |
| Counting the Commune’s and the Knights’ lamp glass from low, on a silent ship | [#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333) |

Look work under [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637) that serves no dated test. The owner picked each navy’s
look, and accepts it from GPU frames.

**Hulls to rebuild**

| Work | Issue |
| --- | --- |
| Rebuilding the Caisson to its block | [#1956](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1956) |
| The plan tool counting limbs unevenly on a mirrored hull | [#2098](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2098) |
| The hull sweep cutting a twisted quad on one diagonal, so the two sides differ | [#2117](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2117) |
| The Harvester’s bow stencil hanging a corner off the hull | [#2119](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2119) |
| Six hull plates standing a corner off the hull on the Bulwark and the Submersible | [#2141](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2141) |
| The Clarion’s horn with no inside, and its emitter floating in the mouth | [#2305](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2305) |

Shape work with no test it serves. It waits for a branch that wants the hull.

**Skills for the agent loop**

| Work | Issue |
| --- | --- |
| Probing whether the vendored diagnosing-bugs skill changes a fix | [#1919](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1919) |
| Marking skills only a person or a Routine starts as user-invoked | [#1921](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1921) |
| Measuring the Routine's effort setting, medium against high | [#2103](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2103) |
| Testing whether the word budget sets the length of Routine pull request bodies | [#2104](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2104) |

**Rules enforced outside prose**

| Work | Issue |
| --- | --- |
| Merge gate and destructive-git limits set in settings and GitHub, not only in skills | [#2198](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2198) |
| The ruleset on `main` that the docs describe, for the owner to create | [#2205](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2205) |

**Built when a branch wants it**

| Work | Issue |
| --- | --- |
| The verbs the commander lacked, all built — a vocabulary of 24 of 27 since #1588 exempted `resign`, after #1132 took `followFloor` off both sides | [#703](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/703) |

A verb gets built when a commander branch needs it, not to round a count up.

**Fleet progression**

| Work | Issue |
| --- | --- |
| Building the four remaining refits and per-hull rank from the design | [#1785](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1785) |
| A hurt plated hull reading differently from an unplated one at Track | [#1792](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1792) |

**Competitive play**

| Work | Issue |
| --- | --- |
| A competitive-mode document, designed; its build is unfiled | [#439](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/439) |

The audit filed this as one document, which undersold it. A ladder, ratings, accounts, team
rules and a spectator are a whole mode the game does not have. The document is
[competitive.md](competitive.md): a duel pool of the three built archetypes with spawns
drawn from the seed, one Glicko-2 rating per navy, passkey accounts for rated play only,
two-against-two teams that listen as one side, a post-game that only looks inward, and a
spectator who sees the match as it was heard — after the result, when it is rated.
Nothing in it is built, and its §8 build is not filed. The rated queue opens by a decision
written in `CLAUDE.md` beside the balance freeze, with a seat-rotated duel matrix as its
evidence, because a ladder measures skill only against navies that win at comparable
rates. The rest of the mode can be built and played unrated before then.

**After the game ships**

| Work | Issue |
| --- | --- |
| Mercenaries, a game-controlled party, designed; its build is unfiled | [#543](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/543) |

Wave 6 ([#510](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/510)) kept the three hulls every navy shares and left their fiction open: four
navies at war build the same three hulls from nobody. The answer is
[mercenaries.md](mercenaries.md): the moorages, crews who sail the commons under no flag. No
player commands them. A commander hires a common hull at a moorage on the map, in person and
heard, and it takes the buyer's orders while flying the moorage's flag, so no tier names who
pays it. Skirmish rooms only, never the campaign. It adds a structure and three hulls to a
detection pass that already crosses its budget at about 160, so its build waits on that
measurement and on release.

**Audio**

| Work | Issue |
| --- | --- |
| What else the ui bus carries, to be specified | [#1600](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1600) |
| An audio asset size budget and loading story | [#1601](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1601) |
| The speaker profile taking the score 20 dB down | [#1603](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1603) |

The score is built (#1599). These wait on a decision, or on a fix to the speaker profile.

---

## Sequencing notes

The three dependencies the first epic named all held — seeded RNG landed before fauna,
hazards and the AI; Echo pass scaling landed before fauna; depth orders landed before the
depth HUD and the crystal. Three new ones survive any reordering of Phase 10:

1. **Match resolution ([#440](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/440))
   before any balance tuning.** The win-rate guard-rails cannot rule on one decided match,
   so a constant moved before skirmishes end is moved without the instrument that would
   show whether it helped.
2. **Echo pass scaling ([#430](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/430))
   before the population cap ([#437](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/437))
   and the exclusive hulls ([#436](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/436)).**
   Both add entities to the detection pass, and the pass breaks its budget at about 160
   already. A cap chosen against today's pass would be chosen against a budget that is
   already blown.
3. **Pathfinding ([#431](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/431))
   before the control conventions ([#435](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/435)).**
   Attack-move and rally points are promises about where a hull will go; a hull that slides
   along the first wall it meets cannot keep them.

---

## Ground rules

- **One phase at a time.** Now closes when its Done-when test passes, and Next takes its
  place. Later is undated. An epic gets a row; its sub-issues do not.
- **Docs are canonical.** Change the doc first, then the constant, and cite the section in
  the comment. See `CLAUDE.md`, "Constants live in exactly one place".
- **Server-authoritative is a hard rule.** Nothing unresolved crosses the wire — not
  temporarily, not behind a debug flag that ships.
- **A mission's script is hidden information too.** Objective predicates, beat schedules and
  scripted force composition never enter the Colyseus schema and never leave the server
  unresolved. A player who can read the schedule knows what arrives, and when, before it is
  audible — which is the same kind of knowing as reading an enemy's position off the wire.
- **Two clocks.** New per-tick work is on the 60 Hz budget; anything touching detection is
  on the 2 ms one. A PR that touches either should report the cost it measured.
- **Neither pillar, no feature.** A mechanic that is an argument about neither sound nor
  depth is arbitrary, and should be reconsidered before it is implemented.
- **A baseline is a finding.** A committed harness result that reads badly is work, not a
  footnote. This document went a month presenting the game as playable while its own
  baseline said matches do not end; a roadmap that does not carry the harness's numbers is
  not a roadmap of the game that exists.

---

## Completed — Sprint 4 (5–8 September 2026)

Phase 10's middle. The audit epic closed with twenty-eight of its thirty findings landed, and
the one that was never really a finding — competitive play — outlived it, and sits under
Later now. The
roster went from six hulls shared across four navies to a full line per navy in seven waves,
and the harness was taught to see the rung it had never once measured. The Consortium finally
got the thing its own doctrine line promises to sell it.

And three readings of the same account converged: a Chorister the Directorate builds about
once a match, a Directorate that cannot pay for either hull its rung exists to produce, and a
map that holds 916 Biomass exactly once. None of them was a price. Biomass is not an income at
all, and the answer is the flora economy — Biomass grown on kelp beds whose standing crop is
the map's own cover, so the account is paid in the concealment it costs you to spend.

The fleet also stopped being a folder of binaries: two more shape languages written, a
round-trip check that fails on any drift between a script and its committed GLB, and each
modelled hull's plan outline generated from the model rather than drawn a second time by hand.

## Completed — Sprint 3 (23 August – 5 September 2026)

Phases 6 through 9, and the campaign. The harness's first two findings were built; the
physics audit turned every authored force in [hazards.md](hazards.md) into behaviour and
found the movement defects no test could reach; the combat design was written and every row
of it implemented; the mission runtime carried all twenty-nine missions, a progression
record and a cast; and the conn view landed as a perspective camera over a sculpted seabed,
with three of the four debts it declared paid.

The world epic's six sub-issues closed with the missions audited against the world documents
and about forty small facts corrected.

## Completed — Sprint 2 (22–24 August 2026)

Phases 1 through 5, in order, each landing as its own pull request against a green `main`.
Depth became an order and the crystal gate opened; the game about sound started making
sound; the map grew fauna, hazards, residue, archetypes and a power rate; a lobby, an AI
and a rematch turned it into something one person can play; and a balance harness turned
the design bible's guard-rail tables into a command you can run.

Three bugs found along the way are worth remembering, because none of them failed a test
and all three were only reachable from the outside:

- **Every harvester in every match was dying of crush.** Nodule fields sit at 600 m, which
  needs PR-2; the Harvester was PR-1. Both economies collapsed around the two-minute mark
  of every match and nothing caught it, because no test ran an economy for longer than a
  minute.
- **Every commander pinged 0.4 s into the match**, at the local wildlife, announcing its
  base across 2,400 m before anything had happened.
- **The Tier-2 bearing blur was keyed on a process-global entity id**, so the same match
  run twice blurred differently. Latent from the day it was written; live from the day an
  AI started walking an army toward a blurred position.

## Completed — Sprint 1 (15–24 August 2026)

The first sprint established the design bible, the CI gates, and the engineering scaffold.
Its epic and all of its issues are closed:
<https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/13>.

Every issue of it is a row in Phase 0 above, and the six findings at the end of that phase
are why the first rule of this repository is that the documents win.

---

## Related

- **[README.md](README.md)** — the documentation index, and the Planned section where
  undecided design questions wait as plain text
- **[systems-echo.md](systems-echo.md)** · **[systems-depth.md](systems-depth.md)** — the
  two systems everything else descends from
- **[tech-stack.md](tech-stack.md)** — the Echo budget, determinism, the skirmish AI and
  the balance harness
- **[economy.md](economy.md)** §9 · **[bestiary.md](bestiary.md)** §8 — the guard-rails
  the baseline reads
- **[DEVELOPER_QUICKSTART.md](DEVELOPER_QUICKSTART.md)** — how to run the thing
- **[playtest-checklist.md](playtest-checklist.md)** — what to watch for when you do
