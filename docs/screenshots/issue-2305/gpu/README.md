# Issue 2305 on the GTX 1070: the inside of the Clarion's horn

The run [#2469](https://github.com/gunnargehtab/Echoes-of-the-Abyss/pull/2469) owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637), for
[#2305](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2305). Taken on 29 December 2026 on the owner's GTX 1070,
in Edge with no window, at #2469's merge, `c2a24c0ae`. Before is the same build with the older model handed to the page, so
the model alone differs. **The owner accepted it as built** the same day, on these frames.

- **The horn has an inside, at High and at Low.** A six-sided wall runs back from the lip, and the crystal stands out of its
  end. Before, the water behind the ship shows through the mouth.
- **No bar hangs in the mouth.** The six seams stop behind the wall.
- **From Home's angle nothing changes** but the faint halo of the seams, which ends about 2 m sooner at either end.
- **The wall is not as dark as in the mock-up.** The lip's own glow lies over the mouth, so its shadow indigo reads as a
  mid violet. The crystal still stands out, by its shape more than by its light.

![The horn at High from ahead, from a low bow quarter and from Home's angle, before on the left and built on the right. Before, the mouth is an empty ring with six bars and a crystal hanging in it; built, it is a funnel of violet faces with the crystal at its end](horn-high.jpg)

![The same six views at Low, with the same difference](horn-low.jpg)

At 250 m, as near as the camera goes, the mouth is about 50 pixels wide at 1,920 × 1,080. The views above are from there through a longer
lens, and these are as a player has them, cropped:

![The whole ship from a low bow quarter and from Home's angle, at High and at Low, before on the left and built on the right. The bars in the mouth are gone on the right; from Home's angle the two look alike](hull.jpg)

No timing was asked for, and none was taken.

## Taking it again

[last.sh](../../issue-2453/gpu/last.sh) `horn`, a minute and a half: the four drives of [horn.mjs](horn.mjs), over the fleet
[staging.patch](../../issue-2255/step-1/staging.patch) stands in the water. [horn-init.js](horn-init.js) hands the page the older
model and notes which one it was given.

Related: [the Knights' cut on the GTX 1070](../../issue-2255/README.md) ·
[asset-prompts-3d.md](../../../asset-prompts-3d.md)
