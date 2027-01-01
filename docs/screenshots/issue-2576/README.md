# Tolerance — the pour, the choice, and what is told of either

One casting, two places for it. The pour ran for ninety seconds with nothing to show for it, the
advice on the choice came after I had made it, and a section I had saved was said to be drowning.

![Before: the frame sealed at 01:55, and the Warden at 11:00](sealedalarm.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 31 December 2026 and 1 January 2027. The frames before are `67ebd871b`. The
frames after add this fix and [Exposure's](../issue-2574/README.md). The save was earned from Title,
to the state that page left. No debug camera, save edits or privileged orders. A session-only clock
held the server between decisions and ran waits faster, up to 60×. Every simulation step still ran.
Times are mission times. This is an automated playthrough, not a human playtest.

Part of this mission's script was read before it was played: the places, the hulls and the first
orders, while two of its sounds were being named for [#2567](../issue-2563/README.md). The beats,
the packs, the results and the document were not.

## Before the script

| Seed | What I did, and expected | What happened |
| --- | --- | --- |
| `3740306364` | Pour, then the root. I expected a clock on the pour | None. `OPEN 0 of 1` for 90 s, then `MET`. The barge [read as a miner](miner.jpg), casting aboard or not. Root sealed at 02:00. Advice on the choice at 02:30. Then 15 minutes with nothing asked |
| `2919913551` | The section instead | Sealed at 01:55. At 11:00: *the alarm you are hearing is the last one the section carries*. It sounded to 17:00 |
| `319350769` | Leave the yard in mid-pour, and come back | The pour kept its 45 s. Nothing said so |
| `267245704` | Lose the barge in the crush, short of the ring | Gone at 03:09. Both deliveries [stayed `OPEN`](stillordered.jpg) to 17:00 |

## What changed

The pour's length and loudness, the choice, the packs, the clock and every hull are as they were.

![After: the clock on the pour, and the barge by its name](pouring.jpg)

- The pour has a clock in Orders and stops it [when the barge leaves](paused.jpg) or runs silent.
  Orders, the hint and the card then say how much is left. All three say when the casting is aboard,
  and [when it is set](set.jpg). In the crush the card says so first.
- The Warden speaks as the pour ends. No run can make the choice before she has.
- A sealed aperture goes quiet. The other sounds on. Stage two is not announced over a sealed frame.
- With the casting used or lost, an order that cannot be met [says so](lost.jpg).
- Both deliveries say by when: T+17:00.

## Replay

| Seed | Route | Result |
| --- | --- | --- |
| `3889825920` | Pour broken twice, by silence at 00:20 and by leaving at 00:45 | `PAUSED`, 70 s and then 44 s left. Aboard and the advice by 01:49, root sealed at 02:13 |
| `2577429680` | The section | Sealed at 01:53, no stage two, *One order was signed* |
| `3308931172` | The root | Sealed at 01:56 for 62 hull of 300. The Record kept it through a reload, and Prospect's briefing opened |
| `2601105479` | Barge lost | Both rows `FAILED` as it died, *No seal was set* |

The briefing says the root run is about thirty seconds below the line, and the document forty per
cent of the barge. It was fifteen seconds and a fifth. That is on
[#2577](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2577) as well.

## What still needs ears, and a decision

`tools/audio-meter`, with two scenes added for this page and not kept, from the hail, loudest 400 ms
in LUFS, speech / self / both. The Chair over the pour at SIG 70: −27.2 / −25.6 / −23.2, so she
speaks under it. The Warden as it ends: −27.2 / −27.9 / −24.3. The words stay in the log. No claim
about recognition.

[#2577](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2577) waits on the owner: the
choice is made at two minutes of seventeen, no pack ever bites, and the best result there is reads
`PARTIAL RESULT`. [#2583](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2583) too: with
the camera turned, a click on the root's own mark goes past the ring.

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–5 all outcomes | 6 Prospect briefing only; 6–7 unplayed |
| Commune, Directorate, Knights | Board only | All seven each, starting at Tend, Attendance and Aptitude |

Resume at Prospect, before Descend: the six missions above played, Tolerance with the root sealed,
`fourth-closure-convoy` witnessed, no spent cadre. From Title choose Campaign, Tab to Sorrowgate,
Down six times, Enter.

## Related

- [The writ, the choice and the crush](../../mission-tolerance.md)
- [The same lift, at Face Six](../../mission-asset-recovery.md)
- [The orders panel and its words](../../ui-ux.md)
