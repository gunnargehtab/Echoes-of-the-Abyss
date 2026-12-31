# Sorrowgate — the first watch and the rescue

On `d97d9cde8`, the ship I left behind got the credit. I sent the eastern tender north
with a scout and left the western one under the dome. At 16:41 Orders said **Tender One
MET**. At 20:00 the court correctly read a partial result, but the list still said the
wrong ship was safe. Following the open order would have sent me back to the ship I had
already saved.

This was a scripted browser playthrough on 31 December 2026, not a player interview.
Edge, 1440 × 900, seed `3297576033`, Title → Tutorial → briefing → Descend. Mouse and
keyboard orders went through the live client. A local clock driver ran more server
updates between inputs, keeping every simulation step. Times below are mission times.
The gaps are measurable; how long they *feel*, and which voices a listener can pick out,
still need a person at normal speed.

## Where a first player can lose the thread

| When | What happened | What a player could miss |
| --- | --- | --- |
| Briefing | Both visible orders said OPTIONAL. The first required rescue row appeared at 11:20. | “Hold” sounds like the whole game. The four small scouts already under the arch are yours to move, not scenery. |
| 00:01 | “They have you tracked” was already in the log before I touched a hull. P and R explained why sonar and construction were unavailable. | The red warning looks like a penalty for breaking silence. Someone can track a quiet hull; the flight hasn't failed. |
| 00:08 | The headline read SIG 18 at rest while Orders read 6. A short right-click move took the flight to 72, then 12. | The big number includes the tenders. Following the floor can dive without a dive key. The log kept “Light Scout went loud” after the explanation disappeared. |
| 02:40–08:20 | No new voice for 3 min 40 s. At 04:00 the contact log changed from CLASSIFIED to TRACKED. At 07:30 and 08:20 a bearing had no name. | The countdown rewards looking away precisely when listening starts to pay off. What could you actually swear to about that unnamed hull? |
| 09:00–10:40 | “You were pinged” went into the contact log. Drenn's reason was in a different panel. The Sounder warning said “get clear” at 09:20 while Orders still said hold. | Someone else broke silence. Trying to answer with P gets a refusal, not the explanation. Watch whether a new player knows who acted and why. |
| 10:40–11:20 | The arch fell. The station read MET, Teel said she wasn't asking anyone to move, and the selected Harvester was still held. | This is time to move a **scout** beside a tender. Clicking the tender early does not queue its departure. |
| 13:46 | Both rings were cyan with just one nearby scout. Selecting it and the eastern tender produced “0 cargo · RMB node/move”. There are no nodes. | A ring means somebody is listening, not that the scout will come along. A separate move can leave the tender behind. Clicking Orders only moves the camera. |

## Changes and replay

The wait stays quiet rather than growing another task. At 04:00 [Halloran asks about
the contact log](listening.png) without naming or guaranteeing a contact. The question
also arrived during silence debt in a separate simulation run (seed `21`). The log,
not the script, supplies whatever the flight has earned.

The rescue now teaches the single order. Compare the [old hint](before.png) with
[one tender selected](tender.png) and [the pair](pair.png). The selection names the
hull, a hold says what is missing, and only a nearby selected escort earns the joint
move hint. The first replay still showed “cargo 0” on a loaded ship. The final card
(seed `3560560747`) reports escort cover instead. No automatic follow, change of speed
or extra time.

The old [partial result](partial.png) counted arrivals in order. On the replay (seed
`2233469626`), I put a scout by each tender, saved the western pair as group 1 and sent
the east first. Enter on the order centred the Concourse; one right-click sent the pair.
At 16:10 [Tender Two was met and One was open](east-first.png). I recalled group 1 and
sent it the same way. At 18:14 the court read [Fourteen out](complete.png). The partial
reading still gives no number.

## The watch at normal speed

On the follow-up to `87864d01a`, I took the same Tutorial door with the production
client at 1440 × 900, seed `1721712265`, master volume zero and no clock driver. The
briefing now identifies the four Light Scouts. In the [opening log](watch.png), the
passive track at 00:01 and my scout's dive at 00:09 have distinct explanations. Orders
counts only the scouts. The top bar includes both tenders, so 18 above 6 is correct.

The original schedule put Drenn's line on tick 32400 and the exposure on 32412
(seed `21`). Speech is queued after that tick's snapshot and hailed on the next one:
both cues started on 32412. [Moving the line to 08:59](drenn.png) gives the 600 ms
hail a full second's lead without touching the ping. Both stamps remained visible
with the sound off.

I compared the two timings in the production audio graph with `tools/audio-meter`,
using the concern's hail, SIG 18 and the exposure strike. These are the loudest
400 ms in the hail window in LUFS, each bus measured separately. The self bus
includes the strike only in the original window.

| Output | Speech before | Self before | Speech with lead | Self with lead |
| --- | ---: | ---: | ---: | ---: |
| Default | −29.7 | −12.6 | −27.2 | −32.5 |
| Speaker profile | −39.5 | −22.7 | −37.0 | −45.5 |

At 09:20 the [first call](first-call.png) agreed with Orders: hold at the arch.
When it fell at 10:40, [Orders gave the next move](staging.png) and the first loading
time. I placed a scout beside each Harvester before 11:20, then sent Tender One first.
At the [14:30 return](return.png), the log said to get clear. At 1280 × 720 both
rescue rows fit, with One met and Two open. The mission ended at 15:39 with all 14 out.

## Next human session

Without explaining the controls, ask which number matters after the first move, what
the unknown bearing proves, and which tender still needs help. Watch what the player
does after the arch falls. Ask listeners on headphones and speakers who authorised the
ping and why. The meter measures overlap, not recognition.

## Related

- [Sorrowgate: objective, beats and briefing](../../mission-sorrowgate.md)
- [What needs a human playtest](../../playtest-checklist.md)
