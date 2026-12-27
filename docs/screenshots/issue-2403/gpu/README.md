# Issue 2403 on the GTX 1070: the fog on particles that add light

The timing [#2410](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2410) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), for six rings of particles that compile one
line of the fog another way ([#2403](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2403)). It was taken on
27 December 2026 on the owner's GTX 1070, in Edge at 1,920 × 1,080: `bfa912179`, before the change, against
`982759744`, with it.

**It costs nothing that shows.** Queued GPU time in ms at High on the Ventfront Divide, unpaced, with the HUD's glass off
and own hulls under way, two drives a tree by turns:

| | Home | Close | Low camera | Survey |
| --- | ---: | ---: | ---: | ---: |
| Before | 2.89, 2.92 | 3.27, 3.31 | 3.03, 3.01 | 2.83, 2.83 |
| Built | 2.90, 2.79 | 3.27, 3.13 | 3.00, 2.89 | 2.84, 2.70 |

The last drive read 0.1 to 0.2 lower at all four cameras than the other three, which agree within 0.04. That is one
drive, and not a gain of the change.

[wake.mjs](wake.mjs) sends the opening hulls, the Harvester aside, between two points 600 m either side of where they
opened, and keeps the cameras of `tools/render-stack/capture.mjs` on that place. At every camera 27 to 47 bubbles were
alive. [run.sh](../../issue-2333/gpu/run.sh) takes it again, as `run.sh wake`.

Related: [graphics-standards.md](../../../graphics-standards.md), gate 6
