# Issue 2424: ribs on the Kelp Labyrinth's walls

Since [#2417](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2417) the walls have worn outlines, and each smooth
face still read as a curtain from a corridor
([#2424](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2424)). At High each face is now bare rock, carved in broad
buttresses parted by narrow cracks. [art-direction.md](../../art-direction.md#ribs-on-a-worn-wall) has the rule.

**The targets are the owner's picks of 27 December 2026.** [target.jpg](target.jpg) is the ribs, the third of three mock-ups.
[target-bare.jpg](target-bare.jpg) is the same ribs with none of the silt's stripes, at the brightness the walls had.

Every pair is the walls as #2417 left them on the left and this change on the right, at High, 1,600 × 900, from one seat and
one camera. **All of it is a software rasteriser's**, so it guides. The owner accepted the look on 28 December 2026, on
[the GTX 1070's frames](gpu/README.md).

![Five views, before and after: over the maze, down a corridor, down on an arch, at the arch, and along the south wall. Before, smooth faces with fine stripes up them; after, bare rock parted into buttresses by dark cracks that lean, fork and close](walls.jpg)

![A searchlight on a wall, before and after, from the side and from over the hull: its pool lies on smooth stripes, and then on rock with the cracks running through it](beam.jpg)

![Two Caissons in the corridor with the HUD, before and after: the amber rings and the hulls stand clear of the lit wall on both sides](ships.jpg)

![With the HUD, home and the whole map, before and after: the rings, the marks and the panels stand as clear of the ground as they did](hud.jpg)

The two sides are two matches, so the contacts and the losses they log are each match's own.

![A wall's foot from 260 m: cracks a few metres wide in bare rock, and the silt's ripples starting where the floor does](near.jpg)

[walls.webm](walls.webm), 6 s, comes down from over the south wall into the corridor. It is stills joined at ten a second
([clip.mjs](../issue-2417/clip.mjs)), not a recording, so it says nothing about the frame rate.

## Against the targets

- **The cracks are the mock-ups'**, in the same places: the build kept their noise and their numbers.
- **The stripes are gone.** They were the silt's ripples, laid on the plan and so drawn out up a wall. None of the silt's
  relief lies on one now, and the floor keeps its own. The silt's grain stays, as in the target: the faint upright streaks
  in the close view.
- **It is as bright, and nothing is lifted to be.** The first mock-up lit the stone between the cracks up to 1.26 times
  over, to make up for what the cracks took. Rock at its own light, with no silt to take any of it, comes to the second's
  brightness to within 3 %.
- **A reef's square blocks are not ribbed.** The first mock-up went by the slope of the relief, which a block's side has as
  well. The bake now says which ground is itself a scarp, the coral's own scarps among it. That is 11 % of the map.

## The light

The mean of each view as displayed, of 255, and how much of it is paler than 18.8 % of white, by
`python docs/screenshots/issue-2424/light.py docs/screenshots/issue-2424/walls.jpg <the five names below>`. How much is dark,
under 2 % of white, by [sheet.py](../issue-2417/sheet.py):

| | Mean, before | Ribs | Dark, before | Ribs | Paler than 18.8 %, before | Ribs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Over the maze | 11.2 | 11.1 | 44.2 % | 44.7 % | 3.1 % | 3.0 % |
| Down a corridor | 18.2 | 18.6 | 28.9 % | 29.1 % | 6.2 % | 7.9 % |
| Down on an arch | 17.3 | 17.1 | 14.4 % | 15.0 % | 5.0 % | 5.1 % |
| At the arch | 22.2 | 22.2 | 20.0 % | 20.4 % | 4.2 % | 5.4 % |
| Along the south wall | 8.4 | 8.5 | 59.2 % | 56.8 % | 2.5 % | 2.5 % |

- **Each of these views is as bright as it was**, to within 3 %. The cracks take about what the silt did, and nothing is
  lifted to make up for them.
- **From the whole map a wall is a little darker.** The silt fades out with distance and the cracks' share does not. In
  the lower pair of `hud.jpg` four faces read stand at 0.84 to 0.91 of the light they had, about 1 of 255 as displayed.
- **At the arch and down the corridor a little more of the frame is past 18.8 %**, which the ladder's comparisons hold to
  in the standard palette: 5.4 % for 4.2, and 7.9 % for 6.2. With ships there, by the same script on `ships.jpg`, it is
  26.5 % for 22.7 beside the wall and 19.0 % for 17.7 in the corridor. A mark over a reef's pool is read on the frame, by
  gate 7's glance.
- **A searchlight's pool on a wall is no brighter.** By [pool.py](pool.py) on `beam.jpg`, its brightest twentieth starts
  at 247 or 248 of 255 before and at 247 after. The whole pool reads 212 for 225 from the side, and 220 for 234 from over
  the hull, for the cracks in it.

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

[walls.mjs](../issue-2368/reef/walls.mjs) takes the walls, at 1,600 × 900 with `WAYS=drawn`: the first five with
`CAMS="overview corridor above arch along"`, the close one with `CAMS=near`, the HUD's with `HUD=1 CAMS="home oblique"`, and
the ships' with `FLEET=1 HUD=1 CAMS="beside deep"`. [beam.mjs](beam.mjs) takes the searchlight.
[sheet.py](../issue-2417/sheet.py) joins the pairs. The left side is `5f9ec755a` or a commit before it that draws the same.

## Cost

A wall's pixel paid for twelve reads of a noise when this was taken, and a pixel that is no wall for none. On
[the GTX 1070](gpu/README.md#gate-6) that was about 1.1 ms over the maze and 0.9 down a corridor: 4.78 ms of gate 6's 8 at
the dearest camera, for 3.63. One hold of the page in the lobby grew from 0.7 to 1.4 s, the driver compiling shaders.
Since [#2447](../issue-2447/README.md) it pays for four.

Related: [the GTX 1070's run](gpu/README.md) · [issue-2417](../issue-2417/README.md) ·
[art-direction.md](../../art-direction.md#ribs-on-a-worn-wall) · [map-visuals.md](../../map-visuals.md) §4
