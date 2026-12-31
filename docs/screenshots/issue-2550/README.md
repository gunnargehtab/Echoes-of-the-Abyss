# Asset Recovery — the empty hold that was full

At 04:56 I had a loaded Harvester selected. The card said **cargo 0**, the hint
offered a mining order and none of the three counters had moved. The only clue
was that this hull had gone quiet. After a tutorial about staying quiet, I had
to guess whether I had finished the job or interrupted it.

![Before: empty mineral hold and no loading information](before.png)

This was a scripted Edge playthrough on 31 December 2026, 1280 × 720, master
0%, not human feedback. Base `49770daf0` includes #2548. Replay is the #2550
patch on that base. Fresh browser storage, Title → Campaign, no deep links,
debug camera, save edits or privileged orders. Alternate contexts began with a
copy of the earned prologue record. Seeds were logged on the server only.
Times are mission time. A session-only driver repeated normal server updates
through prologue waits, some crossings, cuts and deadline waits. Timing
observations below use normal speed, not those skips.

## What I expected before looking at the script

| Beat | Decision and expected proof | What happened on main |
| --- | --- | --- |
| Title | Finish the prologue to open four campaigns. | [Even Item Nine took focus](boardfinal.png) and all 28 cards were enabled. The first Tab inside the grid went straight out to The Record. Down, not Tab, reached The Ledger. The gate is separate work in #2549. |
| Sorrowgate | Pair a scout with each released tender, centre the Concourse, then move both together. Expect Two to count first. | I missed the destination on the first run and lost at 20:00. A fresh run brought all 14 out. Reload kept Played. On a seeded repeat (`4169021616`) [Two alone was met at 16:18](twolast.png); both were out by 17:54. |
| Writ, seed `1790383924` | Select the whole column, use Orders to locate the Working Edge, then send the three Harvesters with their guns. Expect 120 s of work per hull. | The first and critical rows both centred the **Rail Head**, where I already was. I found the Edge by guessing south on the scope. At 02:22 the log reported a lost Harvester. Orders still asked for all three. |
| 03:22–06:30 | Find the quiet hull, move it further inside, wait for the noise to drop, then return both survivors. | At 03:22 one read SIG 68 and one 18. Both said zero cargo. Moving the quiet one raised it to 68 at 04:02. At 06:04 fleet peak had fallen to 55. Only the trip home proved the loads. |
| 07:51–18:00 | Expect a write-down, not a hunt for a replacement. | [Two receipts, one impossible instruction](partialbefore.png). The 12:30 line claimed the column was under way long after it was home. The Board correctly gave a partial result at 18:00. The remaining 10:09 is a schedule gap, not a measured attention span. |

The [manifest](../../mission-asset-recovery.md#the-manifest) assigns a cutter,
frame and chamber to specific hulls. The code credited the first machinery
arrival as the cutter even if it was the frame. I changed the code, not the
manifest. The schedule describes staggered cuts, but the writ never locked
them. The document now distinguishes that example from a rule. No change to
the deadline, loading time, combat, contact resolution or loss conditions.

## What changed under the hand

On replay `887408763` the [locked ping](lockfinal.png) gave a reason. I sent the
Cruiser and Corvettes ahead, then placed each named lift separately. The choice
is where to put a loud escort, not how to stay under 65. Only the server knows
when a cut runs. Orders shows its clock and SIG; the card no longer substitutes
mineral cargo. A second clock on the first replay rounded a second differently,
so the card now points to the one in Orders.

![Three separate cuts at the Working Edge, 02:36](cutfinal.png)

At normal speed [Silent Running paused One at 84 s](silentfinal.png) at 02:39.
Turning it off resumed work. Moving [outside the strip](awayfinal.png) paused
at 77 s; after a new move back it read 01:12 at 03:13, not 02:00. Osk's 03:00
and 03:10 lines remained in the log. At 04:05 the [mixed selection](mixfinal.png)
said one loading, two loaded. Two seconds later [Two's row showed home](loadedfinal.png).
That moved only the camera. I right-clicked inside the ring.

![05:31 — the frame is home, the cutter and chamber are not](creditfinal.png)

- **Complete**, `887408763`: all three receipts at [06:38](receiptfinal.png).
  Replay `2174199059` had exposed [an extra OPEN order at 08:25](paid.png).
  The result now omits orders not yet issued, without changing scoring.
- **Partial**, `430691978`: only Two and Three home. The [12:30 call](latefinal.png)
  now asks for cover conditionally. At [18:00](partialfinal.png) the cutter alone
  was missing from the manifest. Both this reading and completion led through
  The Record → Back → reload → Campaign to [Shift Change](nextfinal.png).
- **Lost**, `1273002344`: send One alone. [Its own row failed](solo.png), not
  the other two. Leave the chamber behind and the [18:00 loss](lostfinal.png)
  and Record both keep the number.

## Coverage and handoff

| Campaign | Played in client | Next / unplayed |
| --- | --- | --- |
| Prologue | Sorrowgate loss and complete | Partial not replayed |
| Consortium · The Ledger | 1 Asset Recovery, all three outcomes | 2 Shift Change briefing only; missions 2–7 unplayed |
| Commune · The Second Seeding | Board only | 1 Tend through 7, all unplayed |
| Directorate · The Attending | Board only | 1 Attendance through 7, all unplayed |
| Knights · The Second Chord | Board only | 1 Aptitude through 7, all unplayed |

Resume in a separate profile with Sorrowgate **Fourteen out**, Asset Recovery
**Three assets returned**, four Record pages entered, no spent cadre and no
other conclusions. From Title choose Campaign, Tab to the prologue, Down twice,
Enter. Stop before Descend. Can a new player distinguish four working Harvesters
from three released barges while banking 3,600 nodules?

**Simulated separately:** a controlled loss, interrupted cut, delivery followed
by departure and early close in `missionAssetRecovery.test.ts`. For the 03:10
overlap I ran `tools/audio-meter` with Osk's hail over steady SIG 68 after 3 s
of settling. Loudest 400 ms of the 600 ms window, LUFS, speech / self / both:
default −25.7 / −26.4 / −23.8; speaker profile −36.2 / −37.8 / −34.4. Not a
recording of the muted run. No simultaneous alarm established. Ask listeners
whether they recognise the taps and notice when they stop. At 720p, do players
find the arrow keys, understand which lift has paused, and know what still
matters after a loss? The short successful route missed much of the scheduled
pressure; watch a first player choose between splitting up and cutting together.

## Related

- [Campaign order and unlocks](../../campaign.md)
- [Face Six](../../mission-asset-recovery.md)
- [Previous Sorrowgate walkthrough](../issue-2480/README.md)
