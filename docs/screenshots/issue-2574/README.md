# Exposure — what silence costs, and what is left after the recall

The survey's whole mission is silence. The first order most players give ends it, and nothing said
so. Recalled one sound short, I did as I was told and then waited sixteen minutes for nothing.

![Before: home as ordered at 02:09, three sounds of four, and nothing more until 18:00](waiting.jpg)

Scripted Chromium, 1280 × 720, master 0 %, 31 December 2026. The frames before are `c0b28f0da`,
which is `main` at `44eb58ee0` with Baffle's fix on it. The frames after add this one. The save was
earned from Title: Sorrowgate, Asset Recovery, Shift Change at grade and Baffle whole
([issue-2563](../issue-2563/README.md)). No debug camera, save edits or privileged orders. A
session-only clock held the server between decisions and ran waits faster, up to 60×. Every
simulation step still ran. Times are mission times. This is an automated playthrough, not a human
playtest.

## Before the script

| Seed | What I did, and expected | What happened |
| --- | --- | --- |
| `3848484649` | Silent, then one right click on the worked ground. I expected to creep there | SIG 5 to 72. The hint bar had said `RMB move`. Four sounds in 12 s, recalled at 00:37, home and complete at 01:11 |
| `3861175797` | One Corvette goes, two stay in the lane. I expected them not to count as *back* | [Complete at 00:12](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2575), with the scout still going down. The rule is written (§8). Twelve seconds is not |
| `3423561865` | Silent before the click, and again once the first drop was behind me | The next drop ended it again, and nothing said so. At the end one hull was still landing, and [`SILENT` said `ON`](oneloud.jpg) beside SIG 28. That hull spent the charter |
| `139535347` | The near corner first. Recalled at 00:46 with three of four | Tull's last word, then his opening line at 01:00. Home at 01:55 as ordered. Nothing said, shown or heard until `PARTIAL RESULT` at 18:00 |
| `1006430772` | Stay below after the recall. I expected to be shot, and told | All three lost by 01:23. *Bring at least 2 Corvettes back* [stayed `OPEN`](nobodyleft.jpg) |

The result card said *The survey was never classified* for any tally under thirty seconds. On seed
`3861175797` the log had just said *they have you tracked*.

## What changed

No SIG, budget, clock, hull or watch order moved.

![After: the click says it is a dive, before it is given](warned.jpg)

- A right click that would dive a silent hull says so in the hint bar first. The keys already did.
- Silence asked for after the click [is kept](middive.jpg) down every drop on the way, and the hull
  is quiet as it lands. One click to the worked ground is two to four dives, and each used to end it.
  The dive is as loud as ever.
- `SILENT` and `DRIVE OFF` count the selection: [`2 of 3 silent`](partly.jpg). A press brings in the
  rest. They read the first hull alone, so one press could wake the other two.
- Orders say the dive is loud, and to run silent after it.
- Recalled short, [the row says](recalled.jpg) that a sound still counts and when the file closes.
- With fewer than two hulls left [the return reads `FAILED`](lost.jpg) when it happens.
- Tull opens at 00:00, so he cannot be recalled before he has begun.
- The unspent line claims only that the tolerance was not spent.

## Replay

**The same presses**, seed `3423561865` again. The silence held down both drops that were left. Eleven
of the thirty seconds were spent, where it had been all of them, and it was
[complete at 01:08](result.jpg). The Record kept it through a reload, and Tolerance's briefing
opened.

**Careful**, seed `1986805647`, doing what the screen said: silent, down, silent again on the way,
home at the fourth sound. Three seconds were spent, and it was complete at 00:26.

**Recalled short**, seed `3414893091`: recalled at 00:46 with three. The row said I could go back, so
I did. The fourth sound came at 01:01, and the survey was home and complete at 01:32.

**Lost**, seed `327892486`: the second Corvette went at 01:20 and the row read `FAILED` then. The card said
the same at 18:00.

## What still needs ears, and a decision

`tools/audio-meter`, from the hail, loudest 400 ms in LUFS, speech / self / both. Tull's opening over
a survey at rest: −25.2 / −32.4 / −24.0. Over a survey already diving: −25.2 / −25.1 / −21.6, so
the murmur is level with the ballast. The words stay in the log. No claim about recognition.

[#2575](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2575) waits on the owner. The six
sounds are read from 2,300 to 2,900 m, so the work this mission is about takes seconds.

## Handoff

| Route | Played | Next |
| --- | --- | --- |
| Prologue | Complete and loss | Partial not replayed |
| Ledger | 1–4 all outcomes | 5 Tolerance briefing only; 5–7 unplayed |
| Commune, Directorate, Knights | Board only | All seven each, starting at Tend, Attendance and Aptitude |

Resume at Tolerance, before Descend: the five missions above complete, Exposure's tolerance unspent,
`fourth-closure-convoy` witnessed, no spent cadre. From Title choose Campaign, Tab to Sorrowgate,
Down five times, Enter.

## Related

- [The charter, the tolerance and the recall](../../mission-exposure.md)
- [What a dive is](../../systems-depth.md)
- [The keys, the hint bar and the orders panel](../../ui-ux.md)
