# Shift Change — a clean crossing was charged at pool rate

I made quota and got all 71 people out. The result promised them their old
grades **and** the lower pool rate. The Record repeated both. The hardest part
to see was that even a player who never moved a barge could earn the referral.

Scripted Edge playthrough, 31 December 2026, 1280 × 720, master 0%. Base
`bcf291aa1` includes #2551. Replays are the #2553 and #2554 patch on that
build. Title → Campaign, Tab to the prologue, Down twice, Enter. Each run
used a separate copy of the two earned completions, not a mission link or an
edited save. No debug camera. Times are mission times. An external driver
repeated normal server updates for waits and crossings. The opening, first
release and initial contact sequence below were observed at normal speed.
These are automated observations, not a human playtest.

## First run, before reading the script

| When | What I expected to do and see | What I got, seed `4287765258` |
| --- | --- | --- |
| Muster | Keep four miners working. Find the three carriers and the timetable the briefing said was on the board. | [Seven idle Harvesters](open.png). No timetable. The power explanation recommended a tap that construction forbade. |
| 00:28 | Select all seven and right-click the gold seam. Expect four to cut and cargo to become banked nodules. | [Held — not released yet](group.png). Four actually started. The first 200 appeared much later at the refinery. Easy to cancel a successful order. |
| 01:06–03:10 | Save the left column top to bottom, try an early move and look for the first release. | [Orders moved the camera](early.png), not the hull. At the bell the upper hull stayed held. Only by trying each card did I find the middle one ready. It said “dredge struck”. |
| 03:44–05:02 | Move the released barge into the rail ring. Expect the first receipt and some clue about the audit. | Heard at 04:04, classified warning at 04:06, tracked at 04:11, then [one berthed](at1.png). Tracking alone cannot tell me who filed what. That uncertainty is worth keeping. |
| 05:14–11:19 | At about 800 banked, try a louder throttle. Send the second watch silently. Check the third against Osk's warning. | The [quota grew a long decimal](decimal.png). No pass times to weigh against “when Three is clear”. I sent it anyway. |
| 16:00 | Check what happened to the crews despite the missed quota. | [Partial, two pay rates, no visible exit](result.png). On another run (`606117960`), completion at 15:15 skipped the whistle and [promised both rates again](cleanbefore.png). |

## What changed and what the replay proved

![One mixed order: four free, three held](finalorder.png)

The point of [the shift](../../mission-shift-change.md) is to work **loud below
the layer** while deciding when to risk a crossing above it. The plan is public,
not the actual listeners. The mission now names each watch, tells miners how
to start and distinguishes the [working group](finalcut.png) from the three
holds. An [early order needs reissuing](finalhold.png). The [draw readout](powerfixed.png)
explains why deliveries still count; [ping](refused.png) still refuses.

**Simulated separately:** a parked barge at the rail filed at 04:08.8 (seed
`41`). After excluding berths, a supposed clean replay still failed the audit.
With seed `1990763110` and all three barges at muster the first filing was
at 05:05, at the refinery. The shared sweep counted industrial residue. That
is evidence for Tend, not a crew crossing. Only this audit now requires a
resolved crew barge above 1,200 m outside the rail. No detection, yields,
pass times or speed changed. The server still withholds the verdict until close.

| Client replay | Decision and receipt |
| --- | --- |
| `3649676302` | Overburden from the start. Send One and [Two between passes](finaltwo.png). [Two in at 10:04](twoproof.png); [Three released during the return pass](lastpass.png). Wait until [13:33](nowclear.png) to send it. At [15:43](finalcheck.png) the bank had 3,760, the quota stopped at 3,600 and three berths still had to be held. [16:00: complete at grade](finalreceipt.png). |
| `3361289440` | Send One [during the first pass](risk.png). Same quota and three watches, but [pool rate pending review](referred.png). |
| `1028718091` | Send Two first. After [all three arrived](visited.png), move One out again. [Partial](short.png): only Two and Three berthed, 25 and 20 people respectively. |
| `3588923981` | Issue no work or movement orders. [Lost](lost.png), all three named as missing, no referral. The clear-rate sentence was shortened again for the final run. |

The first UI replay put [Tab in the contact log](tab.png), with every way
out below the scroll. The report now receives focus and scrolls separately.
Two Tabs reach [The Record](finalkey.png); Enter, Back, reload and the board
kept Shift Change played. The conclusion matched in all four cases. The
result-only axe check reported no violations; that is not a screen-reader test.

## What still needs ears

There are 5:30 between the 01:00 and 06:30 lines, but the first bell and the
first pass both fall inside that gap. Does the change in the log at 04:04
bring attention back to the crossing? Do players recognise the 11:00 release
as permission to wait, not an instruction to go? `tools/audio-meter` measured
Osk's hail over a steady SIG 68 bed after 3 s of settling. Loudest 400 ms of
600 ms, speech / self / both in LUFS: −25.7 / −26.3 / −23.9 default,
−36.2 / −37.5 / −34.3 speaker profile. “Went loud” changes the bed, not a
second alarm. No claim about recognition or a recording of the muted run.

## Coverage and handoff

| Campaign | Played in client | Still unplayed |
| --- | --- | --- |
| Prologue | Sorrowgate complete and lost | Partial not replayed |
| Consortium | Asset Recovery and Shift Change, all outcomes | 3 Baffle briefing only; missions 3–7 |
| Commune | Board | 1 Tend through 7 |
| Directorate | Board | 1 Attendance through 7 |
| Knights | Board | 1 Aptitude through 7 |

Resume at [Baffle](handoff.png), before Descend. In the isolated save Sorrowgate,
Asset Recovery and Shift Change are complete, all 71 transferred at grade, four
Record pages entered, no spent cadre. From Title → Campaign, Tab to Sorrowgate,
Down three times, Enter. Can a player pick out the plant hull and keep an escort
within 450 m without mistaking a camera jump for a move?

## Related

- [Previous playthrough](../issue-2550/README.md)
- [The audit and its two passes](../../mission-shift-change.md#6-the-audit)
- [Campaign](../../campaign.md)
