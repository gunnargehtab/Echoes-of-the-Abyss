# The fall of the arch's stones, #2435 and #2440

At 10:40 Sorrowgate's arch was swapped for its ruin in one frame, behind a wall of rock that covered both. The owner, 27
December 2026: "is it not supposed to collapse? The collapse would need a couple of seconds for the structure to fall apart."
On 28 December they picked, from three films on Look Calls, the crown first, then the sides, then the feet, down in 4 s, at
High alone.
[sorrowgate-arch-study.md](../../sorrowgate-arch-study.md) §12, "The fall of the stones", holds the rules and the numbers.

The frames here were drawn on a CPU, by SwiftShader, for the shape of the change. The owner accepted the look on 28 December
2026 on [the GTX 1070's](gpu/README.md), where gate 6 passes at 2.67 ms of 8.

## Before, the pick, built

![The arch from the court 0.75, 1.5, 2.25 and 3 s after the change, three columns. Before: bare dark rock in all four. The film picked and the build, alike: the crown drops out, the sides stand and topple in after it, the feet go, and dust stands where they were](court.jpg)

The left column is the branch this was built on, with the dust of [#2429](../issue-2429/README.md): the rock stands from the
first frame, with the dust before it. The middle one is the film the owner picked, a mock-up, and the right one is this
change. The stones fall alike. Two things differ. The build's stones keep the light the court throws on the arch, which the
film's lost in the frame of the change, so they are paler. And the coral by the arch's east foot shines on, until the rock is
over it.

## The fall, from the opening

![Twelve moments from the opening, from before the change to 4 s after: the lamps go out, the crown sags at 0.5 s and is through at 1.5 s, the sides topple at 1.75 to 2.5 s with the rock heaping up behind them, and at 4 s the wall stands with dust before it](moments.jpg)

The [clip](clip.mp4) is the first 6 s, from the opening on the left and from the court on the right. The clock is held for each
of its frames, so it runs at the fall's own speed.

## The ground with it

![The east end of the new rock's row and the whole map, before the change and at 0, 2.5, 3.5 and 5 s: at 0 s only the arch's lamps are out, the vents and corals on the row still shine, and the rock then heaps up over them in lumps with the map's rim on its edge](row.jpg)

What stood on the old floor stays until the rock is over it. An earlier build let it go with the change, and the row's vents,
its corals' light and its ruins went out 1.6 s before there was any rock.

![The frame of the change against one from before it, from the opening and from the court, with the difference six times over: the arch's lamps are out, two thin lines of survey ink stand where the new rock is, and the mission's array has left the court. The arch, the vents, the corals and the ruins stand](first-frame.jpg)

A view centred on the arch stays with it. The ground under that focus is 300 m higher from the first frame, and the camera
goes up with the rock it draws, not ahead of it.

![Six moments from a camera centred on the arch, in two rows. Before: at the change the view leaps up and the arch is gone behind rock. Built: the view stays, the arch comes apart in the middle of it, and the camera rises as the rock does, over it by 5 s](centred.jpg)

A ship in the opening stays over the old floor with its shadow under it, until the rock takes it up. An earlier build put the
ship or its shadow on the new rock at once.

![Five moments of an escort seated under the arch, in two rows. Before: in the frame of the change it lies on top of the new rock. Built: at 0 and 1 s its shadow is under it on the old floor, at 3 s it lies on the rock coming up, and at 5 s it is on top](opening.jpg)

Escort Four is seated there for the picture, and the mission's flight keeps clear of the span. It hangs higher each time
because the match runs on while the fall is held: the server raises a hull that rock closes over to 200 m
([mission-sorrowgate.md](../../mission-sorrowgate.md) §9). Since
[#2453](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2453) such a ship goes out from under the rock before it
comes up, to its own depth beside the new wall ([issue-2453](../issue-2453/README.md#under-sorrowgates-arch)).

## The flight is clear of it

`archFall.test.ts` turns every stone through its whole fall by the program's own text: no corner passes Z +150, the end of the
ruin's rubble, and the last is under the drawn floor by 4 s. The flight's seats begin at Z +155.

## What the change's frame costs (#2440)

The page held for 0.3 s as the arch fell, on the GTX 1070's machine and before this change too. [profile.mjs](profile.mjs)
reads the page's own work off a CPU profile of the running game, here twice for each version, in milliseconds:

| | Before | Built |
| --- | ---: | ---: |
| The frame the change arrives in | 328, 323 | 79, 77 |
| The new paint and heights, written over the next 1.5 s | in that frame | 172, 200 |
| The dressing laid again, once the rock is whole | in that frame | 9, 8 |

The late writes are 47 steps of about 4 ms, at most one a frame at 60 frames a second (`archFall.test.ts`). The pools of light
are laid again only where a light came or went. On the GTX 1070's machine that frame took 250 to 289 ms before, and takes 50
to 67 built ([its run](gpu/README.md#the-page-as-the-arch-falls)).

That work is the page's own. A graphics card also builds a shader the first time it draws with it, and the page waits: on the
GTX 1070 the first hull lost in a match froze for over 1 s ([issue-2259](../issue-2259/gpu/README.md#the-freeze)). The cause
was one for the arch as well. The stones' shaders were made ready while it stood, but for a scene with three lamps the world
pass never sees, so they were built again as the first stone was drawn. [links.mjs](links.mjs) counts the shaders built, in
two matches a version and a view:

| | Before | An earlier build | Built |
| --- | ---: | ---: | ---: |
| From the opening, until the change | 125, 125 | 129, 129 | 106, 106 |
| In the frame the change is drawn in | 2, 2 | 4, 4 | **0, 0** |
| In the 12 s after | 7, 9 | 9, 9 | 2, 2 |
| Over the whole map, until the change | 126, 126 | 130, 130 | 111, 107 |
| In the frame the change is drawn in | 3, 3 | 5, 5 | **0, 0** |
| In the 12 s after | 10, 8 | 12, 4 | 0, 4 |

Two of the earlier build's were the stones'. The roof's and the vents' embers' are in both columns: their materials were made
anew each time the ground was dressed, and so once more as the rock was whole. So was the one that stops a beam at a prop,
which is drawn where a beam lies on one, as two of the tenders' do over the whole map. All three are kept now.

What the build still has in the 12 s after is asked for ahead of a draw, when the mission's next new contact comes: the
campaign map's, whose picture is ready only after a match entered straight has begun, and over the whole map two for the props
a beam lies on. By the mission's own T+10:40 both are long done: of two matches played to it, one from each view, neither built
a shader from the change on.

The stones are 218, 4,186 triangles in three draws, for 4 s. No pass and no target is added, and the ground a fall ends on is
the one a cut gives, to the bit, with its paint, its light and every prop.

## Low is as it was

Low keeps the swap, by the owner's call. Three cameras at Low once the arch is down, twice before and once after this change,
with reduced motion and no particle or panel, in [low-control](low-control): at each camera the three files are the same to
the byte.

```bash
cd docs/screenshots/issue-2435/low-control
for n in H F S; do node ../../../../tools/render-stack/framediff.mjs before-$n.png after-$n.png \
  --floor=before-again-$n.png --area=frame; done
```

With motion on, `archFall.test.ts` holds that Low draws no stone, and the new ground in the frame it arrives.

## How they were taken

[fall.mjs](fall.mjs) takes every frame and says how to run it. The arch falls at T+10:40. For these,
[early.py](../issue-2429/early.py) brought that to T+0:30 in a private copy and one edit more to T+1:15, so that the frames
from before the change fit. A third seats Escort Four at Z 2,140 m for the ship in the opening. No copy is committed. Each
second is held (`window.__archStudy({ fallS })`).
[sheet.py](sheet.py) lays the frames side by side and makes the clip. The profiles are the running clock's.

| Frames | How | Version |
| --- | --- | --- |
| Before | `BEFORE=1 TAG=before POSES=C,H,E AT=0,0.75,1.5,2.25,3`, and `POSES=A AT=0,1,2,3,5` | `fcee4aa5f`, whose drawing this change was built on |
| Built | `BEFORE=1 TAG=built`, `POSES=H`, `C,A` and `E,W`, each `AT` the seconds its sheet shows | `14789e58c` |
| The ship in the opening | `BEFORE=1 POSES=U AT=0,1,3,5 PARTICLES=0` | `fcee4aa5f` and `14789e58c` |
| The clip | `CLIP=1 TAG=clip POSES=H,C FPS=12 SECS=6` | `14789e58c` |
| Low, before and after | [issue-2429's fall.mjs](../issue-2429/fall.mjs), `REAL=1 AT=25 REDUCED_MOTION=1 PARTICLES=0 POSES=H,F,S` | `fcee4aa5f` and `14789e58c` |
| The profiles | `profile.mjs` at High | `fcee4aa5f` and `5df218f8c` |
| The shaders counted | `links.mjs` at High, under [#2448's stand-in](https://github.com/gunnargehtab/Echoes-of-the-Abyss/blob/b0cc1878db7cc3d3a6acc6a955df60d736cbfb08/docs/screenshots/issue-2259/links-init.js) for what a software renderer lacks, at 960 × 540 | `fcee4aa5f`, `5df218f8c` and `2e1b37c92`; to T+10:40, `1e4f2c3b0` |
| The film picked | its source is `f/2435-study.txt` in the owner's Look Calls page | a trial on `737f7a460` |

All at 1,280 × 720 with `HUD=0`, High unless it says otherwise. No picture was taken again for the repair of the shaders,
which changes only when one is built. One thing is drawn otherwise since, and on none of these: the lock's roof stays glass
over a hull of yours as the ground changes, where it was solid until the next snapshot.

Related: [sorrowgate-arch-study.md](../../sorrowgate-arch-study.md) §12 · [issue-2429](../issue-2429/README.md) ·
[issue-2378](../issue-2378/README.md) · [graphics-standards.md](../../graphics-standards.md), gate 6
