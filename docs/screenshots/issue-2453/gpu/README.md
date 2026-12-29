# Issue 2453 on the GTX 1070: ships beside cliffs

The run [#2461](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2461) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), for
[#2453](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2453). Taken on 28 December 2026 on the owner's
GTX 1070, in Edge with no window, at `31c66f1e7`. The page switches between the old way and the new, so each pair is one
match, one ship and one camera, a second or two apart. No timing was asked for, and none was taken.

- **The look matches [the software frames](../README.md)**, view for view. **The owner accepted it as built** on
  28 December 2026, on these frames.
- **In all six pairs the ship lies in its own ring, beside the cliff.** Before, its ring is empty: the ship is up the cliff,
  or out of the near views altogether.
- **It sails along the rift with no jump**, in 401 stills, 50 to a second. Its ring and its bar go with it.

![Six pairs with the HUD, the old way on the left and the new on the right: the Divide's corner and a corridor of the Labyrinth at High, then the Divide's corner at Low, each from afar and from near. On the left the ring at the cliff's foot is empty and, from afar, the ship is up on the cliff; on the right the ship lies in its ring at the foot, and at High its beam runs along the floor](ships.jpg)

At 1,920 × 1,080. From near in the Labyrinth the console covers the ship's lower half, by where that camera stands.

![Five moments of the clip, the old way on the left and the new on the right: at 2, 4, 6 and 8 s the ship on the left is above its ring, on the cliff's face, and on the right it is in it](along.jpg)

[along.mp4](along.mp4), 9 s: a Caisson along the rift's foot, 25 m off the cliff, for 8 s at the match's own pace, and then
the last still held. Each still is drawn on a held clock, so the clip says nothing about the frame rate.

**Its beam comes and goes, and most of that is not the chimneys.** The ship and its ring move on evenly throughout. On the
new side:

- **It comes on at 2.0 s**, before the ship is at them, and until 2.24 s it starts in open water above the bow. The bow
  is in the cliff there, and its lamp was lifted straight up out of the rock. `1ae0cfe0f` ended that after this run
  ([its beam](../README.md#its-beam)).
- **It changes length between one still and the next** at 3.5 and 4.0 s, as the ship passes the two chimneys at the cliff's
  foot. That is their shadow on it, which the same section shows.
- **It dies away from 6.5 to 7.0 s**, well past them, and is back by 7.9 s. The old way fades there too.

## The last two views

Taken on 29 December 2026 on the same card, at High, for the two parts built after that acceptance: `main` at `8f1ee4759`
against #2461's last commit, `ab052c7a8`. They match the software frames but for three stills of the beam. **The owner
accepted both as built** the same day, on these frames.

**The ship under Sorrowgate's arch stays in its ring** through the whole fall. It glides out before the rock comes up, and
lies at the new wall's foot. On `main` it goes up with the rock, and its ring is left empty.

![Four moments of the arch's fall, main on the left and #2461 on the right: before it, and 1.6, 3.2 and 5 s after. At 3.2 and 5 s the ring in the middle is empty on the left and has the ship in it on the right](arch.jpg)

[arch.mp4](arch.mp4), 7.5 s, is the same fall both ways, 50 stills to a second. The mission's clock was brought forward for it,
as [arch.mjs](../arch.mjs) says. The clip is drawn on a held clock, so it says nothing about the frame rate.

**The beam starts in open water for 0.06 s, where it did for 0.24.** Those are the three stills just before the bow comes out
of the rock. It starts a little above the bow there, since the nearest place over the ground may be up to 39 m from the lamp
([its beam](../README.md#its-beam)). For the four stills before them its light lies as fine dots on the floor. The first run
has such dots too, as its beam comes on.

![Five moments of the ship sailing along the rift, the first run on the left and the built one on the right. At 2.08 and 2.16 s a yellow beam starts in the water above the ship on the left, and there is none on the right. At 2.20 and 2.24 s both have one that starts a little above the bow, and at 2.32 s both start at the bow](beam.jpg)

[beam.mp4](beam.mp4), 8 s, has the two runs side by side. They are two matches, and the later ship sets off 14 stills later, so
its side starts that much further in.

## Taking it again

[run.sh](run.sh), 5 minutes, and [last.sh](last.sh) `arch` for the last two views, 5 more. They need the commits of #2461 in
the clone.

Related: [the change's own page](../README.md) · [the Divide's cliffs on the GTX 1070](../../issue-2455/gpu/README.md) ·
[art-direction.md](../../../art-direction.md#camera--projection)
