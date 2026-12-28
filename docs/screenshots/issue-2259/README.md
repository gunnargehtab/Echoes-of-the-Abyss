# Issue 2259: a lost hull settles and goes dark

A hull or a building of the player's own that was destroyed left the world view between two frames
([#2259](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2259)). It is now drawn 2.2 s more: its lamps jolt
and gutter out, a hull lists and sinks along its way, and it thins away. [art-direction.md](../../art-direction.md),
"UI FX", has the rule and its numbers, all TUNABLE.

**Every frame here is a software rasteriser's**, so it guides and is offered for no acceptance. The run on the named GPU
is owed on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## The target

The owner picked option 2 of three on 28 December 2026, from a mock-up that staged the loss in the client. Its strips
are the target, each five moments of one loss at High, 0, 0.4, 0.9, 1.5 and 2.0 s after it:

- [target/close.jpg](target/close.jpg): a Caisson under way, from 360 m, pitch 38°, yaw 25°.
- [target/home.jpg](target/home.jpg): the same kind of loss beside the base, from 900 m, pitch 55°.
- [target/yard.jpg](target/yard.jpg): a Foundry, from 900 m, pitch 55°. It does not sink.

## Built, beside the target

Each sheet is the target on the left, then the build at High and at Low, at the same camera and the same five moments.

![Close, from 360 m. In all three columns the Caisson's lamps flare, a spray of dots leaves it, its lamps go out by 1.5 s while it lists and sinks, and by 2.0 s only a grain of it and a few rising bubbles are left](close.jpg)

![Play distance, from 900 m. The same loss is a small hull that sparks, darkens under a climbing string of bubbles and is gone](home.jpg)

![Survey, from 2,600 m, High and Low: beside the base, drawn larger for reading, the spray is the brightest thing where the hull was, and the hull under it fades](survey.jpg)

![Whole frames with the HUD, 0.9 s after the loss: close, home and survey, High over Low. The log's last row reads Caisson lost, sour water](hud.jpg)

[high.mp4](high.mp4) and [low.mp4](low.mp4) turn the camera about the wreck through its 2.2 s. They are stills 0.1 s
apart joined at ten a second, not recordings, so they say nothing about the frame rate.

The build is a real loss, not a staged one. [loss.mjs](loss.mjs) orders one Caisson of the opening fleet up to 110 m,
into the Lid's sour water, and sends it on its way east before it dies, about three minutes in. The server's `Lost`
starts the wreck. From that snapshot the script steps the page's clock, since a software frame takes seconds, and the
room runs on: the Harvester and the log move between two moments of one strip. The target's loss stood beside the base
and this one is 250 m south of the yard, so the backgrounds differ.

## What the probe read

`wrecks`, `hitParticles` and `drawCalls` from `window.__perspectiveProbe()`, at the home camera
([high-readings.json](high-readings.json), [low-readings.json](low-readings.json); the survey takes' are beside them):

| Moment | Wrecks | Particles | Draw calls, High | Draw calls, Low |
| --- | ---: | ---: | ---: | ---: |
| 0 s | 1 | 25 | 132 | 79 |
| 0.9 s | 1 | 32 | 133 | 79 |
| 2.0 s | 1 | 16 | 131 | 79 |
| 2.3 s, the wreck gone | 0 | 11 | 127 | 72 |
| 3.5 s, the bubbles gone | 0 | 0 | 125 | 70 |

A Caisson's wreck is seven calls at Low and the spray's ring two. High's count moves by a call or two as the room runs
on. No take logged a console error.

## Low without a loss

The wreck is drawn at both qualities, as a hit's spray is, so Low moves for the 2.2 s after a loss. With nothing lost
it does not: the opening fleet at the same three cameras, `main` at `2cd66c34b` against this branch at `2de25f2d8`,
beside a second take of `main` ([low-control/control.mjs](low-control/control.mjs), the nine frames beside it).

```sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2259/low-control/main-a-close.png \
  docs/screenshots/issue-2259/low-control/branch-close.png \
  --floor=docs/screenshots/issue-2259/low-control/main-b-close.png
```

| Camera | Pair | Mean of 255 | Moved over 2 |
| --- | --- | ---: | ---: |
| Close | floor | 1.47 | 7.61% |
| Close | pair | 0.87 | 4.98% |
| Home | floor | 1.11 | 6.08% |
| Home | pair | 0.54 | 2.23% |
| Survey | floor | 1.59 | 9.52% |
| Survey | pair | 1.48 | 8.80% |

The branch differs from `main` by less than `main` differs from itself at every camera. What moves in both is the
fleet: hulls, their rings and the log.

## Not shown

- **A building's loss.** A solo opening has nothing that destroys a yard. That a building stays where it stands, at its
  drawn scale, is held by `packages/frontend/test/hullWreck.test.mjs`, and the target's yard strip stays unmatched.
- **Reduced motion.** The same test file holds it: no gutter, list, sinking or bubbles. Its frames run at promotion.
- **The cost on a GPU.** The first loss of a kind builds that kind's wreck programs, which a software run cannot time.

## Commands

With `npm run dev` up, from the repository root. [run.sh](run.sh) films the four takes and [sheet.sh](sheet.sh) lays
them out. The close and home takes are of `35d605602`, the survey takes of `2de25f2d8`.

```sh
docs/screenshots/issue-2259/run.sh /tmp/takes
docs/screenshots/issue-2259/sheet.sh /tmp/takes
```

## Related

[art-direction.md](../../art-direction.md) ("UI FX", "Two layers, two laws") ·
[graphics-standards.md](../../graphics-standards.md) (gate 6) · [ui-ux.md](../../ui-ux.md) §5 ·
[issue-1510](../issue-1510/README.md) (the hit's flash and spray)
