# Issue 2447: the ribs' slope from the noise's own

A wall's pixel read the ribs' noise twelve times, and eight of those only turned the normal a searchlight reads
([#2447](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2447)). It now reads it four times. Each read
gives the noise's slope too, and the cut a step away is worked out from that. The numbers and the look are
[art-direction.md](../../art-direction.md#ribs-on-a-worn-wall)'s, unchanged.

Every pair is one frame of one match on the Kelp Labyrinth, at High, 1,600 × 900, drawn with the page's clock stopped: by
the old shader, the new, and the old again ([pair.mjs](pair.mjs)). **It is a software rasteriser's**, so it says nothing
about cost.

![A Caisson's searchlight on a ribbed wall, the old shader on the left and the new on the right, from the side and from over the hull: the same pale pool with the same dark cracks through it](beam.jpg)

By `node tools/render-stack/framediff.mjs <name>-before.png <name>-after.png --floor=<name>-again.png --area=frame`, with
the most any pixel moved read apart:

| | Old against old | Old against new, mean of 255 | Moved over 2 | The most, of 255 |
| --- | ---: | ---: | ---: | ---: |
| Down a corridor | 0.00 | 0.00 | 0.00 % | 0 |
| Over the maze | 0.00 | 0.00 | 0.00 % | 0 |
| At the arch | 0.00 | 0.00 | 0.00 % | 0 |
| A searchlight on a wall, from the side | 0.00 | 0.01 | 0.07 % | 8 |
| The same, from over the hull | 0.00 | 0.01 | 0.07 % | 5 |

- **Outside a beam no pixel moves.** The first three pairs are the same files to the byte.
- **In one, every pixel that moved over 2 is in the beam's pool or on its rim**, and the pool is as
  bright: 210.0 of 255 before and after from the side, and 221.3 from over the hull.
- **Both of those look from about 300 m**, where a step is its least, 1.5 m. Farther off a step is a pixel, and a longer
  one turns the normal less exactly: by `wallRibs.test.ts`, under a tenth of the ribs' own turn is lost at 1.5 m, and
  under three tenths at 4.6.

What it saves is the GTX 1070's to say, over the maze and in the lobby's hold. That run is owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

Related: [issue-2424](../issue-2424/README.md) · [art-direction.md](../../art-direction.md#ribs-on-a-worn-wall)
