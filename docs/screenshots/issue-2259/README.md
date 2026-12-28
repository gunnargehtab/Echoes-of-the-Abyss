# Issue 2259: a lost hull settles and goes dark

A hull or a building of the player's own that was destroyed left the world view between two frames
([#2259](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2259)). At High it is now drawn 2.2 s more: its
lamps jolt and gutter out, a hull lists and sinks along its way, and it thins away. At Low it leaves at once, as before.
[art-direction.md](../../art-direction.md), "UI FX", has the rule and its numbers, all TUNABLE.

**Every frame here is a software rasteriser's**, so it guides and is offered for no acceptance. The run on the named GPU
is owed on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## The target

The owner picked option 2 of three on 28 December 2026, from a mock-up that staged the loss in the client, and the same
day called it for High alone. The mock-up's strips are the target, each five moments of one loss at High, 0, 0.4, 0.9,
1.5 and 2.0 s after it:

- [target/close.jpg](target/close.jpg): a Caisson under way, from 360 m, pitch 38°, yaw 25°.
- [target/home.jpg](target/home.jpg): the same kind of loss beside the base, from 900 m, pitch 55°.
- [target/yard.jpg](target/yard.jpg): a Foundry, from 900 m, pitch 55°. It does not sink.

## Built, beside the target

Each hull sheet is the target on the left, then the build at High, then Low, at the same camera and the same five
moments.

![Close, from 360 m. In the target and at High the Caisson's lamps flare, a few amber bubbles climb off it, its lamps go out by 1.5 s while it lists and sinks, and by 2.0 s only a grain of it and the bubbles are left. At Low the water where it was is empty from the first frame](close.jpg)

![Play distance, from 900 m. At High the same loss is a small hull that darkens under a climbing string of bubbles and is gone. At Low nothing is drawn](home.jpg)

![Survey, from 2,600 m, High and Low: beside the base, drawn larger for reading, the bubbles mark where the hull fades at High, and Low shows nothing there](survey.jpg)

![Whole frames with the HUD, 0.9 s after the loss: close, home and survey, High over Low. The log's last row reads Caisson lost, sour water, at both](hud.jpg)

[high.mp4](high.mp4) turns the camera about the wreck through its 2.2 s. It is stills 0.1 s apart joined at ten a
second, not a recording, so it says nothing about the frame rate.

The hull's loss is a real one, not staged. [loss.mjs](loss.mjs) orders one Caisson of the opening fleet up to 110 m,
into the Lid's sour water, and sends it on its way east before it dies, about three minutes in. The server's `Lost`
starts the wreck. From that snapshot the script steps the page's clock, since a software frame takes seconds, and the
room runs on: the Harvester and the log move between two moments of one strip. The target's loss stood beside the base
and this one is 250 m south of the yard, so the backgrounds differ.

## A building, staged

Nothing in a solo opening destroys a building, so these two are **staged**: the script takes the building out of the
updates the page draws from and adds the `Lost` the server would send (`LOSS_STAGE` in [loss.mjs](loss.mjs)). The
room lost nothing, and the Spore Veil is one the room never built.

![A Foundry from 900 m, the target beside the build at High, staged. Its lamps flare, it stays on its footing, goes dark by 1.5 s and thins to a grain by 2.0 s, with a few bubbles over it](yard.jpg)

![A Spore Veil from 900 m at High, staged. Its faint haze stays faint from the first frame, its lamps go out and it thins away where it stands](veil.jpg)

The Spore Veil's haze is a part that blends, drawn at 16%. Round 1 of the critic found it turned solid as a wreck;
`packages/frontend/test/hullWreck.test.mjs` holds it and the Sounding Spire's shimmer.

## What the probe read

`wrecks`, `hitParticles`, `drawCalls` and `programs` from `window.__perspectiveProbe()`, at the home camera
([high-readings.json](high-readings.json); the survey, Low and staged takes' are beside it):

| Moment | Wrecks | Particles | Draw calls, High | Programs, High | Draw calls, Low |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0 s | 1 | 1 | 136 | 50 | 71 |
| 0.9 s | 1 | 16 | 139 | 50 | 71 |
| 2.0 s | 1 | 16 | 138 | 50 | 70 |
| 2.3 s, the wreck gone | 0 | 11 | 129 | 50 | |
| 3.5 s, the bubbles gone | 0 | 0 | 128 | 50 | |

Low read no wreck and no particle at any moment, and its last two rows were read from the survey camera, so they are
left out. The wreck and its bubbles are the eight to ten calls between the rows that have them and the rows that do
not, and the room running on moves a count by a call or two.

The renderer held 47 programs before the loss and 50 from the wreck's first frame. This rasteriser cannot link off the
frame, so a kind's first loss links its three wreck programs in that frame; they are kept after it, at 50, so a second
Caisson links none. The staged Foundry read 47, 50, then 47 again: it was the last of its kind, and its wreck's
programs went with it. The Spore Veil read 52, 56 and 52. On a driver that links off the frame they are asked for with
the kind's first model, which `packages/frontend/test/hullLoss.test.ts` holds on a modelled renderer and no frame here
can show. No take logged a console error.

## Low without a loss

Low draws nothing for a loss, and with nothing lost it does not move either: the opening fleet at the same three
cameras, `main` at `2cd66c34b` against this branch at `1d11930e1`, beside a second take of `main`
([low-control/control.mjs](low-control/control.mjs), the nine frames beside it).

```sh
node tools/render-stack/framediff.mjs docs/screenshots/issue-2259/low-control/main-a-close.png \
  docs/screenshots/issue-2259/low-control/branch-close.png \
  --floor=docs/screenshots/issue-2259/low-control/main-b-close.png
```

| Camera | Pair | Mean of 255 | Moved over 2 |
| --- | --- | ---: | ---: |
| Close | floor | 1.47 | 7.61% |
| Close | pair | 0.45 | 2.12% |
| Home | floor | 1.11 | 6.08% |
| Home | pair | 0.42 | 1.43% |
| Survey | floor | 1.59 | 9.52% |
| Survey | pair | 1.57 | 9.23% |

The branch differs from `main` by less than `main` differs from itself at every camera. What moves in both is the
fleet: hulls, their rings and the log.

## Not shown

- **A real building's loss.** Both building strips are staged, as above.
- **A site, or a hull still drawn as its flat sprite.** It has no model to keep and leaves at once, at High too.
  `packages/frontend/test/hullLoss.test.ts` holds it.
- **A building's wreck while the camera pulls back.** That it stays on its footing as the scale changes is held by
  `packages/frontend/test/hullWreck.test.mjs`; every strip here is one camera.
- **Reduced motion.** The same test file holds it: no gutter, list, sinking or bubbles. Its frames run at promotion.
- **The cost on a GPU**, and the link off the frame, which a software run cannot time.

## Commands

With `npm run dev` up, from the repository root. [run.sh](run.sh) films the five takes and [sheet.sh](sheet.sh) lays
them out. The High and staged takes are of `1d11930e1`. The Low take is of the tree one step before it, whose Low path
is the same: nothing is drawn or built there.

```sh
docs/screenshots/issue-2259/run.sh /tmp/takes
docs/screenshots/issue-2259/sheet.sh /tmp/takes
```

## Related

[art-direction.md](../../art-direction.md) ("UI FX", "Two layers, two laws") ·
[graphics-standards.md](../../graphics-standards.md) (gate 6) · [ui-ux.md](../../ui-ux.md) §5 ·
[issue-1510](../issue-1510/README.md) (the hit's flash and spray)
