# Issue 2378: the prologue at High

The prologue is the first match a new player sees, and it drew Low for everyone: its masonry, its arch and the arch's
lamps were drawn for Low alone ([#2378](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2378)). The rules are
in [sorrowgate-arch-study.md](../../sorrowgate-arch-study.md#12-at-the-high-graphics-quality) §12.

The frames are a software rasteriser's. None is offered for acceptance: that is judged on the named GPU's, which are owed
on [#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

## The target

The arch study's own frames, as the owner accepted them on 17 December 2026
([issue-1683](../issue-1683/README.md)): the same cameras, the same order of what is read first, in the light every
other mission has at High ([issue-2369](../issue-2369/README.md)). No number of the light is new.

## The frames

Low on the left and High on the right, from one camera each, at 1,920 × 1,080 with reduced motion.

![The opening: Low, flat and dark; High, the paving shows, the arch stands in the light of its lamps and growths glow across the court](pair-H.jpg)

![The east pier from 420 m: Low, a lamp lights its own housing; High, two lamps light the pier's foot, the floor and the water round them](pair-C.jpg)

![The low court: High sets the arch off from the wall behind it](pair-L.jpg)

![Survey: the vents, the Concourse's lamps and the arch each read as a place](pair-S.jpg)

![A lamp on the paving from 260 m](pair-G.jpg)

With the HUD: [the opening](high-H.jpg) and [the pier](high-C.jpg). The [clip](clip.mp4) is the camera coming down from the first
to the second, 60 frames posed one by one, so the clock runs fast in it.

## The arch falls

![The west pier at T+10:36, T+10:42 and T+10:53: lit, then the light gone and a block still falling, then the wall and its rubble](fall-pier.jpg)

![The opening at T+10:28 and at T+11:01: the arch with its four lamps, then dark rock across the court](fall-opening.jpg)

The transit is at T+10:40. The lamps go with the arch, and their light leaves the pier, the floor and the water in the same
frame. The wall, its rubble and the 4 s of debris are Low's. So is the dust, 384 motes at both qualities, and at both it is
too faint to see here. The pale column in the last frame of the pier is a contact whose depth the flight does not know, as the
game draws one in every mission.

## Sand on the paving, or none

![The opening twice at High: with the sand's long ridges over the court, and with the paving alone](court-ridges-or-paved.jpg)

Every ground at High takes the silt's relief. Over the paving its troughs read as the shadows of nothing, on the left. So
the court takes none, on the right, and the ground round it keeps its silt and the vents' floor its cracks.

## How they were taken

[capture.mjs](capture.mjs) holds the cameras and says how to run it. High is `3a6b1b90d`, but for the left half of
the pair above, which is `e90f2a3c6`, as Low's side of every pair is. The control's `before` is `05e0ff306`, the version
before this change, and its `after` is `3a6b1b90d`.

## Low does not move

Four cameras at Low, twice before and once after, with reduced motion and no particle or HUD, in
[low-control](low-control). Between before and after 0.00 % of the pixels moved in each. Between the two takes of before
nothing moved but the mission's message panel at C, which was already up in one of them. Two different cameras read alike
move 81 %.

```bash
cd docs/screenshots/issue-2378/low-control
for n in C L S E; do node ../../../../tools/render-stack/framediff.mjs before-$n.png after-$n.png \
  --floor=before-again-$n.png --area=frame; done
```
