# Issue 2369: the campaign at High

High is the default, and 18 of the campaign's 20 maps fell back to Low because their ground was not lit
([#2369](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2369)). All of them draw at High now but in the prologue, with the ground of the world around the mission lit in a
ring. The prologue's masonry and its arch are drawn for Low alone, and
[#2378](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2378) tracks that. Radicals, on the same map, draws High. The rules are in [graphics-standards.md](../../graphics-standards.md) gate 6 and
[world-map.md](../../world-map.md) §7.

Every pair is `main` at `5eba71fef` on the left and this branch at `b8ca787b7` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![The Ninefold Workings from its opening camera: before, flat ground at Low; after, vents and lamps light it](workings.jpg)

![The same from outside its border: the ground runs on past the mission, lit, and the water closes over it](workings-out.jpg)

![The south border from above: before, unlit; after, the vein's cracks end where the vein does, and open silt runs on](workings-south.jpg)

![Marr Plateau's opening: the gardens grown and lit](marr.jpg)

![The same from further off](marr-out.jpg)

![First Trench margin](margin.jpg)

![The Rim](rim.jpg)

## Checks

- **Low's frame does not move.** `6326059b5` was taken twice, then `60a2ebaa0`, which lit the ring, with reduced motion
  and the particles off, so nothing but the change could move. `76fe323a2`, the ring's own silt, leaves Low's shader text
  and program key as they were. Every pixel is the same, in the noise pair and in the change:
  0.00% moved in each of four cameras, two of them in [low-control](low-control).

  ```bash
  cd docs/screenshots/issue-2369/low-control
  node ../../../../tools/render-stack/framediff.mjs before-workings-edge.png after-workings-edge.png \
    --floor=before-again-workings-edge.png --area=frame
  ```

- **The way a player goes.** Title, board, briefing, launch, play and return were driven at High with no error. The
  mission draws High from its ground's arrival. On the return the lit frame holds until the board's own ground is built,
  241 frames here against 249 on `main`, then goes in one cut.
- **What it costs.** The ring is baked once, at 16 px a cell against the mission's 32: 413 ms for a mission of 24 by 16
  cells, whose own ground took 548 ms, on this loaded four-core container.
- **Its glows follow its ground.** A map that came to stand more lights than the one first drawn kept that one's count: the
  Furrow drew 36 glows of 54 once its second furrow was sown ([#2381](../issue-2381/README.md)), and a mission after a
  darker one would have lost its own. `packages/frontend/test/lightVolumes.test.ts` holds it.
- `packages/frontend/test/litApron.test.ts` holds the ring's reach, its join with the mission's ground and its fade
  into the water, and `graphicsQuality.test.ts` holds what Settings says.
