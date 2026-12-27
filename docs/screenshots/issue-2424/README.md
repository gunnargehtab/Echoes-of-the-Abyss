# Issue 2424: ribs on the Kelp Labyrinth's walls

Since [#2417](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2417) the walls have worn outlines, and each smooth
face still read as a curtain from a corridor
([#2424](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2424)). At High each face is now carved in broad
buttresses parted by narrow cracks. [art-direction.md](../../art-direction.md#ribs-on-a-worn-wall) has the rule.

**The target is [target.jpg](target.jpg)**: the third of three mock-ups, which the owner picked on 27 December 2026.

Every pair is the walls as #2417 left them on the left and this change on the right, at High, 1,600 × 900, from one seat and
one camera. **All of it is a software rasteriser's**, so it guides and is not offered for acceptance. The owner judges the
named GPU's frames, owed on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![Five views, before and after: over the maze, down a corridor, down on an arch, at the arch, and along the south wall. Before, smooth faces in teal light; after, the same faces parted into buttresses by dark cracks that lean, fork and close](walls.jpg)

![With the HUD, home and the whole map, before and after: the rings, the marks and the panels stand as clear of the ground as they did](hud.jpg)

The two sides are two matches, so the contacts and the losses they log are each match's own.

![A wall's foot from 260 m: cracks a few metres wide between buttresses, over the fine stripes the silt's ripples draw up a face](near.jpg)

[walls.webm](walls.webm), 6 s, comes down from over the south wall into the corridor. It is stills joined at ten a second
([clip.mjs](../issue-2417/clip.mjs)), not a recording, so it says nothing about the frame rate.

## Against the target

- **The cracks are the mock-up's**, in the same places: the build kept its noise and its numbers.
- **The light is the mock-up's.** The stone between the cracks takes about 1.24 times the bare wall's light, for up to 1.26 in
  the mock-up. The first build left it at the bare wall's, and each view 5 to 10 % darker. The owner took this level over
  that one on 27 December 2026, on Look Calls.
- **A reef's square blocks are not ribbed.** The mock-up went by the slope of the relief, which a block's side has as well.
  The bake now says which ground is itself a scarp, the coral's own scarps among it. That is 11 % of the map.
- **The fine stripes up a face are not the ribs'.** They are the silt's ripples, laid on the plan and so drawn out up a
  wall. They were there before.

## The light

The mean of each view as displayed, of 255, and how much of it is paler than 18.8 % of white, by
`python docs/screenshots/issue-2424/light.py docs/screenshots/issue-2424/walls.jpg <the five names below>`. How much is dark,
under 2 % of white, by [sheet.py](../issue-2417/sheet.py):

| | Mean, before | Ribs | Dark, before | Ribs | Paler than 18.8 %, before | Ribs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Over the maze | 11.2 | 11.2 | 44.2 % | 44.3 % | 3.1 % | 3.3 % |
| Down a corridor | 18.2 | 18.2 | 28.9 % | 29.1 % | 6.2 % | 7.4 % |
| Down on an arch | 17.3 | 17.1 | 14.4 % | 14.8 % | 5.0 % | 5.1 % |
| At the arch | 22.2 | 22.3 | 20.0 % | 20.4 % | 4.2 % | 7.5 % |
| Along the south wall | 8.4 | 8.5 | 59.2 % | 59.2 % | 2.5 % | 2.6 % |

- **A view is as bright as it was.** What the cracks lose, the stone beside them takes.
- **By the Lid's glow alone no wall comes near the marks' limit.** The palest is 8.8 % of white, by the ladder's measure, and
  the palest ground the ladder weighs is 11.6 % (`packages/frontend/test/litGround.test.ts`).
- **In a reef's pool a buttress stands paler.** The ladder's comparisons hold over ground up to 18.8 % in the standard palette
  and up to 11.8 % in tritanopia. At the arch and down the corridor more of the frame is past 18.8 % than was: 7.5 % for 4.2,
  and 7.4 % for 6.2. No more of either is past 11.8 %: 26.9 % for 28.6, and 20.9 % for both. A mark there is read on the frame,
  by gate 7's glance.
- **A searchlight on a wall gives back less.** It is not lifted, so that own light reads no louder than its lamps say, and a
  beam finds about three quarters of the bare wall's light there (`packages/frontend/test/wallRibs.test.ts`). No frame here
  has one on a wall.

![Two Caissons in the corridor with the HUD, before and after: the amber rings and the hulls stand clear of the lit wall on both sides](ships.jpg)

There the marks stand over lit walls: a Caisson's at a wall's foot, and two in the corridor. By the same script on
`ships.jpg`, no more of either view is paler than 18.8 % than was: 22.4 % for 22.7, and 17.1 % for 17.7.

## What does not move

By [same.mjs](same.mjs), which prints the same hashes on this change and on `b9be66270`, the walls as #2417 left them:

- **The ground.** The heights and edges the view builds are the same, so no hull is lifted off its depth more often than
  #2417 left it. No triangle is added.
- **Every other map, and the crater.** The ribs are a shader program of their own, and all other ground compiles the text it
  did.
- **Low.** Its bake is the same to the byte. With reduced motion on, by `node tools/render-stack/framediff.mjs
  low/<view>-before.png low/<view>-ribs.png --floor=low/<view>-before-again.png --area=frame`:

| | Two takes before | Before against ribs |
| --- | ---: | ---: |
| Down a corridor, mean of 255 | 0.03 | 0.12 |
| Over the maze, mean of 255 | 0.21 | 0.24 |

Down the corridor the rest is marine snow a moment further on: single specks, and no edge of the ground among them.

## Taking it again

[walls.mjs](../issue-2368/reef/walls.mjs) takes every still, at 1,600 × 900 with `WAYS=drawn`: the first five with
`CAMS="overview corridor above arch along"`, the close one with `CAMS=near`, the HUD's with `HUD=1 CAMS="home oblique"`, and
the ships' with `FLEET=1 HUD=1 CAMS="beside deep"`. [sheet.py](../issue-2417/sheet.py) joins the pairs. The left side is
`b9be66270` or a commit before it that draws the same.

## Cost

A wall's pixel pays for twelve reads of a noise, and a pixel that is no wall for none. What that is in time is the GTX
1070's to say, on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

Related: [issue-2417](../issue-2417/README.md) · [art-direction.md](../../art-direction.md#ribs-on-a-worn-wall) ·
[map-visuals.md](../../map-visuals.md) §4
