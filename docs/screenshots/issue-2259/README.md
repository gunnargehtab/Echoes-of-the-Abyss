# Issue 2259: a lost hull settles and goes dark

A hull or a building of the player's own that was destroyed left the world view between two frames
([#2259](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2259)). At High it is now drawn 2.2 s more: its
lamps jolt and gutter out, a hull lists and sinks along its way, and it thins away. At Low it leaves at once, as before.
[art-direction.md](../../art-direction.md), "UI FX", has the rule and its numbers, SPEC since the owner accepted the look.

**Every frame here is a software rasteriser's**, so it guides and is offered for no acceptance. The run on the owner's
GTX 1070 is [gpu/README.md](gpu/README.md), of `fa214b512`: the look matches the target, Low draws nothing and gate 6
passes, and the first loss of a match froze the picture for 1.05 to 1.18 s. `b0cc1878d` fixes the cause, as below, and
the card's second run confirms it: 33 ms at most at a match's first loss, in four drives, with no program linked. **The
owner accepted the look as built on 28 December 2026**, on those GPU frames.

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
programs went with it. The Spore Veil read 52, 56 and 52. Those three "before" numbers are from the takes' logs, which
are not committed. No take logged a console error.

## Links, with the extension stood in for

A driver that links off the frame is asked for a kind's wreck programs with the kind's first model. To see that in the
real client, [links-init.js](links-init.js) stands in for `KHR_parallel_shader_compile` and counts every `linkProgram`,
on the staged Foundry ([links-readings.json](links-readings.json)). It counts links and times nothing.

| Tree | Links before the loss | Links at the loss, to 3.5 s | A wreck program's links |
| --- | ---: | ---: | --- |
| `HighFrame.compile` on the camera's default layers | 135 | 137 | 113 to 115, 123 to 125, **136, 137** |
| on the world pass's layer, as committed | 117 | 117 | 100 to 102, 108 to 110 |

Round 2 of the critic found the first row: the world pass's programs were asked for with the canvas's work lights
counted, so the two the wreck's cladding draws with linked in the frame of the loss. The second row is the fix, and
[links-before-readings.json](links-before-readings.json) is the same take with that one line taken out. The fixed
take also makes 18 fewer links before the loss: nothing is linked once for the wrong lights and again for the right. In the fixed take the program count holds at 97 after the wreck is gone, where the take without the extension fell
back to 47. Every kind's wreck materials share the same six programs, and with the extension every kind standing has
its copies linked ahead, so the other kinds' still hold them: the round 3 critic read 15, 5, 8, 15, 5 and 8 holders a
program before the loss and 12, 4, 7, 12, 4 and 7 after it. Without the extension no other kind's copies had been
drawn, so the Foundry's were the only holders.

## Once, at promotion

The owner accepted the look on 28 December 2026, so what a look owes once was taken that day, on the software
rasteriser, of `b118ecbb0`: a real Caisson's loss from 360 m in each palette, and with reduced motion.

![The loss close, at five moments, in the standard palette, deuteranopia, protanopia and tritanopia. In each the hull lists, sinks, goes dark and thins away under a trail of bubbles in that palette's faction glow: amber in the first three, pale in tritanopia](palettes.jpg)

The wreck takes no colour of its own: its lamps and bubbles are the faction glow each palette already owns, and its
cladding only loses light. Each palette's take reads one wreck and 1, 7, 16, 20 and 16 bubbles, as the standard one.

![The loss close, with motion and with reduced motion. With reduced motion the hull stays level where it was, its lamps fall evenly, no bubble rises, and it thins away by 2.0 s](reduced.jpg)

With reduced motion the take reads one wreck and no bubble at every moment
([reduced-readings.json](reduced-readings.json)). Gate 6's reading on the GPU is in [gpu/README.md](gpu/README.md), at 360 m
and 900 m with one wreck and with four; it was not read at the four stations of `tools/render-stack/capture.mjs`, since
a loss has no place of its own.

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
- **The palettes and reduced motion on the GPU.** The promotion set below is a software rasteriser's.
- **The cost on a GPU.** [gpu/README.md](gpu/README.md) has gate 6's reading, and the frame gaps before the fix and with it.
- **A wreck when the quality falls to Low**, or a hull's wreck while the camera pulls back: both held by tests.

## Commands

With `npm run dev` up, from the repository root. [run.sh](run.sh) films the ten takes and [sheet.sh](sheet.sh) lays
them out. The High and staged takes are of `1d11930e1`. The Low take is of the tree one step before it, whose Low path
is the same: nothing is drawn or built there. The links take is of the commit that adds it, and the four of the promotion set of `b118ecbb0`.

```sh
docs/screenshots/issue-2259/run.sh /tmp/takes
docs/screenshots/issue-2259/sheet.sh /tmp/takes
```

## Related

[art-direction.md](../../art-direction.md) ("UI FX", "Two layers, two laws") ·
[graphics-standards.md](../../graphics-standards.md) (gate 6) · [ui-ux.md](../../ui-ux.md) §5 ·
[issue-1510](../issue-1510/README.md) (the hit's flash and spray)
