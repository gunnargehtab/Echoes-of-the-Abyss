# Issue 2259 on the GTX 1070: the wreck of a lost own hull

The run [#2448](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2448) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), taken on 28 December 2026 on the owner's GTX
1070, in Edge with no window: `2cd66c34b`, `main` before the change, against `fa214b512`, with it. #2448's next commit,
`141df4b17`, changes one test and nothing drawn. The wreck is High's alone, by the owner's call, so Low is the control.

- **The first loss of a match froze the picture for 1.05 to 1.18 s**, so the player missed half of the wreck's 2.2 s.
  `main` holds nothing there. **#2448 fixed it** in `b0cc1878d`, and [a second run](#the-fix-built-in) the same day
  confirms it.
- **The look matches the target**, and Low draws nothing. The owner accepted it as built on these frames, the same day.
- **Gate 6 passes:** a wreck costs no more than the living hull it replaces.

## The freeze

![The first Caisson lost, 0.1 to 2.1 s after it, recorded in real time. Above, #2448: the hull stands lit, its beam on, until 0.9 s, and at 1.3 s it is already dark and low. Below, with the trial: the beam is off at 0.1 s, and the hull sinks and darkens in every frame. Both are gone but for bubbles at 2.1 s](first-loss.jpg)

[first-loss.mp4](first-loss.mp4) is the same two losses side by side in real time, #2448 on the left and the trial on the
right, each lost 1 s in.

The longest gap between two frames in the 5 s after each loss, in ms, by [hitch.mjs](hitch.mjs) at 1,920 × 1,080 and High:
four drives a tree, there and back. The screen draws every 16.7 ms.

| The loss | `main` | #2448 | The trial |
| --- | ---: | ---: | ---: |
| A Caisson, the first of the match | 36 at most | **1,080, 1,050, 1,183, 1,150** | 33, 33, 50, 33 |
| A second Caisson | 34 at most | 33 at most | 33, 33, 33, 33 |
| A Light Scout | 33 at most | 54, 50, 50, 50 | 33 at most |
| A Harvester | 36 at most | 72, 50, 67, 67 | 33, 33, 33, 33 |
| A Foundry | 36 at most | 54, 50, 50, 50 | 33 at most |

**The cause is older than #2448.** It builds each kind's wreck batch ahead, so that its programs link off the frame, and
they do link, but as other programs than the ones drawn:

- `HighFrame.compile` ([highFrame.ts](../../../../packages/frontend/src/game/highFrame.ts)) compiles with the camera's
  whole layer mask, and three counts the lights that mask sees: three point lights here.
- The world pass draws with `WORLD_LAYER` alone, and sees none of them. The light count is part of a program's key.
- So the first wreck links `hull_black` and `hazard_amber` again as it draws, and waits 635 and 497 ms for them. The shader
  sources of the two pairs differ by those three point lights and nothing else.

[trial.py](trial.py) sets the camera to `WORLD_LAYER` round that one compile, in a private copy. No loss then linked a
program, and a match held 97 programs in place of 110 to 114. `main` compiles the wrong programs too until #2448 merges.
Whether that also holds a frame there, when something is first drawn mid-match, was not measured.

### The fix, built in

The trial's change went into #2448 in `b0cc1878d`, and no draw changed with it. The same five losses, the longest gap in
ms, with `fa214b512` as the control:

| The loss | `main` | #2448 before the fix | #2448 with it, `b0cc1878d` |
| --- | ---: | ---: | ---: |
| A Caisson, the first of the match | 33, 33 | **1,400, 1,367** | **33, 33, 33, 33** |
| A second Caisson | 33, 50 | 33, 33 | 33, 33, 50, 33 |
| A Light Scout | 33, 34 | 67, 83 | 33, 33, 33, 50 |
| A Harvester | 50, 33 | 67, 67 | 34, 33, 33, 33 |
| A Foundry | 33, 34 | 50, 67 | 33, 33, 33, 33 |

With the fix a match held 97 programs before every loss and after it. The owner's other game held about 30 % of the card
through all eight drives, so read a row across and not against the table above.

## The look

Each sheet has the target on the left, then High, then Low, at the same five moments. The page's clock is stepped here, so
the freeze does not show.

![Close, from 360 m: the target, High and Low. At High the Caisson flares, lists and sinks under a few amber bubbles, is dark by 1.5 s and a grain of it is left at 2.0 s, as in the target. At Low the water is empty from the first frame](close.jpg)

![Play distance, from 900 m: the same loss is a small hull that darkens under a string of bubbles. At Low nothing is drawn](home.jpg)

![Survey, from 2,600 m, High and Low: the bubbles mark where the hull fades at High, and Low shows nothing there](survey.jpg)

![Whole frames with the HUD 0.9 s after the loss, close, home and survey, High over Low](hud.jpg)

The pale fan under the hull at 900 m and out is the column of a contact heard there, and not the wreck's.

Two buildings are **staged**, as in #2448's own frames: the page is told of a loss the room never had.

![A Foundry from 900 m, the target beside High. It stays on its footing, goes dark by 1.5 s and is a grain at 2.0 s](yard.jpg)

![A Spore Veil from 900 m at High. Its haze stays faint, its lamps go out and it thins away where it stands](veil.jpg)

[home.mp4](home.mp4) is a second loss from 900 m, recorded in real time. [turn.mp4](turn.mp4) turns the camera round the
wreck, in stills 0.1 s apart, and says nothing about the frame rate.

## Gate 6

Queued GPU time in ms at High, unpaced, with the HUD, the page's clock held at each moment of the wreck
([held.mjs](held.mjs)). The gate is 8 ms.

| | Alive | 0 s | 0.9 s | 1.5 s | Gone |
| --- | ---: | ---: | ---: | ---: | ---: |
| One Caisson, from 360 m | 6.52, 6.30 | 6.17, 6.19 | 6.10, 6.06 | 6.14, 6.38 | 6.10, 6.24 |
| One Caisson, from 900 m | 6.45, 6.51 | 6.19, 6.01 | 6.20, 6.08 | 6.08, 6.12 | 5.91, 6.12 |
| Four wrecks at once, from 360 m | 6.48, 6.49 | 6.02, 5.76 | 6.18, 5.86 | | 5.76, 6.10 |
| Four wrecks at once, from 900 m | 6.37, 6.14 | 5.17, 5.73 | 5.63, 5.98 | | 5.51, 5.67 |

**These are too high, and still pass.** The owner started another game while the first of the three drives ran, and it held a quarter of the
card from then on. That drive read 3.96 to 4.12 with the hull alive before it, and swung between 3.7 and 6.5 after, so it is
left out of the table. Compare a row with itself, not with another page. The frame timings above were all taken before
that game started.

## Taking it again

[run.sh](run.sh) from a clean tree on a branch, with ports 3000 and 5173 free: `looks` takes 5 minutes with four drives side
by side, `live` 4, `hitch` 12, `gate` 7 and `confirm` 9, the last four with nothing else running. [lose.py](lose.py) edits the
server in a private copy so that a named hull dies on demand, which is why these losses need no fight. The sheets are laid
out by #2448's own `sheet.sh`.

## Related

- [#2259](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2259) and
  [#2448's own page](https://github.com/gunnargehtab/Echoes-of-the-Abyss/blob/141df4b17fb06eddc865b0179447acf58f759c59/docs/screenshots/issue-2259/README.md),
  with the target and the software frames.
- [graphics-standards.md](../../../graphics-standards.md), gate 6, and
  [issue-2429/gpu](../../issue-2429/gpu/README.md), the run before this one.
