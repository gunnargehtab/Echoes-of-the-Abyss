# #2154 — the promotion run

The owner accepted six looks on the named GPU's frames: on 13 December 2026 a hull's shadow
on a hull (#1928) and life by depth band (#1939), and on 17 December the navy recolour
(#2151, #2158) and the cast edge as grain (#1888). `dev-loop`'s "Look work" runs the
colour-vision palettes, reduced motion and the GPU station table once, at promotion. This is
that run: the GTX 1070 through ANGLE and Direct3D 11, headed Edge, on 17 December 2026 at
`main` `f06e293d`. That commit's code is `394aa4ed`'s: the one merge between them changed
`docs/` alone.

## The palettes

Every look at the four palettes the settings offer: `standard`, `deuteranopia`,
`protanopia` and `tritanopia`.

**Life by depth band.** [Close](sheet-life-close.png) and [Home](sheet-life-home.png), each
palette a quarter, from [`life/`](life). The lanterns, the far bloom and the hulls' rings
stay apart in every palette. Under tritanopia the comb jellies are the dark umber its
`comb-light` token was chosen as (`style-neon-noir.md`, "Rule 5 in the colour-vision
palettes"): a ninth as bright as the standard lime, told from the lantern by lightness and
form. At the game's own brightness they are hard to find; [`sheet-combs.png`](sheet-combs.png)
shows them doubled and brightened 2.5 times. The owner kept the umber as designed on
17 December 2026, on these frames.

**A hull's shadow on a hull.** [`sheet-cast.png`](sheet-cast.png) puts each palette's
shadow beside its open frame, the same page with the cast handed to no reader
(`OPEN=1`). The Corvette behind the Cruiser is dark in all four. `framediff.mjs --over=8`
reads the pair:

| Palette | Mean of 255 | Moved by more than 8 |
| --- | --- | --- |
| Standard | 3.39 | 7.71 % |
| Deuteranopia | 3.35 | 8.24 % |
| Protanopia | 3.35 | 8.23 % |
| Tritanopia | 3.40 | 7.72 % |

**The recolour in every navy.** [`navies/`](navies) holds each navy at Close and its hulls
from 450 m, at Low, in the three palettes other than standard, whose set is 16 December's in
[issue-2158/grey/gpu](../issue-2158/grey/gpu). [`sheet-hulls.png`](sheet-hulls.png) crops one
hull of each navy, standard first. The Knights' alloy reads as metal in all four, with a
blue drive under the red-green palettes and a cyan one under tritanopia. The Consortium's
plate stays grey and its amber stays on the lamps. Under the red-green palettes the
Directorate's shells read dark olive, and the Knights and the Commune both read blue at
Close, apart by saturation, lightness and form; the owner kept both as designed on
17 December 2026, on these frames. The palettes' navy inks are `style-neon-noir.md`'s and
this change moves none.

## Reduced motion

[`held.mjs`](held.mjs) shoots Close and Home twice on one page, 20 s apart, with snow off.
`node tools/render-stack/framediff.mjs held/close-a.png held/close-b.png`, and the same for
each pair:

| Pair | Close, mean of 255 | Close, moved | Home, mean | Home, moved |
| --- | --- | --- | --- | --- |
| Reduced motion, [`held/`](held) | 0.00 | 0.00 % | 0.00 | 0.00 % |
| Motion on, [`moving/`](moving) | 5.24 | 29.39 % | 3.76 | 30.39 % |

So the lanterns, the far bloom, the comb jellies and the fleet hold under reduced motion,
and the script sees them move when they do.

## The station table

Gate 6's High stations were read on 16 December 2026 at `394aa4ed`, which draws as `main`
does here: 4.05, 4.25, 2.97, 3.16 and 4.55 ms queued at Home, Close, Low, Survey and
Shadow with six beams, and 3.15 ms at the cast edge
([issue-1637/gpu](../issue-1637/gpu/README.md#the-runs-of-16-december)). Every look promoted
here is in those frames, so the table stands and was not taken again.

## Reproduce

With `npm run dev` running, each line below added `--headed --channel msedge`,
`VIEW_W=1920 VIEW_H=1080` and, for a palette, `"palette":"<name>"` in `SETTINGS_JSON`:

- Life: `docs/screenshots/issue-1858/deep-body/frames.mjs`, with
  `SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}'`.
- Reduced motion: `held.mjs`, its header's two commands.
- The cast: `docs/screenshots/issue-1928/frames.mjs` with `FRAMES=shadow OPEN=1 QUEUE=0
  HULLS=4`, the reduced-motion settings above, and
  [`issue-1928/staging.patch`](../issue-1928/staging.patch) applied to the server and
  restored after.
- The navies: `PALETTE=<name> HEADED=1 CHANNEL=msedge node
  docs/screenshots/issue-2158/grey/capture.mjs <out> bathyarch hadron`, then `directorate
  pelagia` after a fresh server.

## Related

[issue-1637/gpu](../issue-1637/gpu/README.md) · [issue-1858](../issue-1858/README.md) ·
[issue-2158/grey](../issue-2158/grey/README.md) ·
[art-direction.md](../../art-direction.md#what-is-built-at-high) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md#chroma-falls-as-value-rises--spec-2151) ·
[style-neon-noir.md](../../style-neon-noir.md)
