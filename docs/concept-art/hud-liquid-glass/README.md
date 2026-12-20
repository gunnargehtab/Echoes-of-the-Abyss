# In-match interface — liquid glass, four tints

One HUD drawn as liquid glass, with each navy a tint and a few small changes on top. The
owner asked for it on 20 December 2026: *"Reiterate on a liquid glass style inspired HUD,
with slight adoptions and tints for the four factions."* It is concept art and a decision
aid, not a specification. [ui-ux.md](../../ui-ux.md) and
[style-neon-noir.md](../../style-neon-noir.md) stay the source of every rule cited below,
and nothing here changes one until the owner takes a frame and those documents are edited
to say so.

This is the fourth round. The [first](../hud-mockups/README.md) chose the Console layout.
The [second](../hud-materials/README.md) gave it four materials, one per navy, which #2180
built and the owner did not accept. A third, one layout per navy, was drawn on 18 December
and set aside unreviewed when this direction was asked for.

![The four tints side by side, over the same world](renders/four-tints.jpg)

## What is held still

The moment, the world plate and every word are round two's: two Corvettes in Silent
Running, control group 1, ordered to the nodule field, 6 min 12 s into a mission on The
Ventfront Divide, with the break-silence hint up. The world behind each frame is
[hud-materials/world/world.png](../hud-materials/world/world.png). Only the chrome changes.

## One glass

Every panel is a lens. Its backdrop is the world plate pushed through a displacement map
cut from the panel's own outline, so the water bends at the rim and a bright thing seen
through the edge fringes, blue a little further than red. Inside the rim the water is
blurred, lifted in saturation and dimmed to 74 % so type holds its floor over the lit
crater. One light falls from the top left: each panel's rim is lit at that corner and the
opposite one, a dark line under the rim gives the glass its thickness, and every panel
casts a shadow downward only. The map is computed in the page from the same radii and
chamfers that cut the clip path and draw the rim, so the three cannot disagree.

The layout is the same in all four:

- **SIG** is a glass tube, top left, 412 px long: `042` at 64 px, the liquid amber to 42,
  both stops cut through the glass at 30 and 65. The other two bands are an unlit legend
  under the tube, so the instrument wears one band ink at a time.
- **Depth** is a glass column down the left edge, 0 to 3,000 m over 520 px, with the
  four bands, the Lid hatched in threat red, the duct hatched in the tells ink, a bead at
  1,140 m with its own readout lens, and the ordered 1,200 m as a dashed ghost.
- **The scope** is a round lens bottom left. Tier 1 has no bearing, so it is not drawn.
- **The contact log, the orders and production** stand in the right column, clear of
  the centre box.
- **The command keys** have no card behind them: the four tabs are one capsule with the
  page that is up lifted out of it, and the ten keys are glass of their own under the
  navy's rule.

## Four tints

| Navy | Glass | Corner | Faces | Its doctrine, in this frame |
| --- | --- | --- | --- | --- |
| Consortium | Smoked bronze, bolts at the top corners | 12 px round | Federo, IBM Plex Mono | `KLAXON` engraved at 60 on the SIG tube. The mark is not drawn: SIG 8 is not over 60 |
| Commune | Sea glass, the most liquid: 24 px bezel, the hardest bend | 24 px, one lobe of 40 px | Fraunces, DM Mono | The leaf mark beside `SPEED −20%` |
| Directorate | Slate water glass, one titanium edge | Chamfered top left and bottom right | Big Shoulders Stencil, JetBrains Mono | The 400 m line run out of the depth column, `above 400 m: −20% speed`. The mark is not drawn: 1,140 m is below it |
| Knights | Cyanotype blue, the clearest, a ruled staff in the glass and two pins | 8 px round | IM Fell English SC, Courier Prime | The blade mark beside `ENGAGE`'s `+10 SIG`; the two rule lines are doubled |

The information inks are one set in all four (`palette.ts`, standard): SIG bands `#3FA86A` / `#F2B233` / `#E0452F`, friendly `#5FD0C0`, threat
`#FF3B30`, tiers `#4A7A8C` / `#6FA8BF` / `#A8D0E0` / `#FF6B5B`. Tells is `#40E0FF`, 26 dE
from friendly teal, Tier 2 and Tier 3, its three nearest; asks is `#FF4FD8`, 43 dE from
Resonance Crystal, its nearest. A navy's console accent draws its mark and its two rule
lines and nothing else.

## The four frames

| Navy | Chrome | Centre box | Controls under 44 px | Type under 12 px | Texts under floor | Frame |
| --- | --- | --- | --- | --- | --- | --- |
| Consortium | 37.5 % | 0 px | 0 of 31 | 0 | 0 of 198 | [render](renders/Consortium.jpg) |
| Commune | 37.2 % | 0 px | 0 of 31 | 0 | 0 of 197 | [render](renders/Commune.jpg) |
| Directorate | 37.5 % | 0 px | 0 of 31 | 0 | 0 of 200 | [render](renders/Directorate.jpg) |
| Knights | 37.6 % | 0 px | 0 of 31 | 0 | 0 of 199 | [render](renders/Knights.jpg) |

Chrome counts every pixel the HUD changes, glass and shadow included, though the water
shows through the glass. About 2.5 points of it are shadow.

## How they are made and checked

The four artboards are written by one script, so the layout cannot drift between navies.
Run from this directory:

```text
node build.mjs                                       writes artboards/<Navy>.dc.html
node render.mjs artboards/Commune.dc.html renders/Commune.jpg
node render.mjs artboards/Commune.dc.html crop.png --crop 0,760,340,320 --scale 2
node measure.mjs artboards/Commune.dc.html           the five readings in the table
```

`measure.mjs` hides the world and the hint and counts what is left (chrome, and what of it
falls in the centre box, x 384–1536 by y 216–864); reads every control marked `data-ctl`
and every text's computed size; and holds each text's ink against the ground behind it with
the glyphs hidden: 7:1 for text and titles, 4.5:1 for labels and greyed keys, 3:1 for an
information ink. It does not measure a glyph drawn as a path, and none is.

## What this breaks

Taking any frame means amending the bible first:

- **§2's layout.** SIG becomes an instrument of its own in the top-left corner, the
  orders panel moves to the right column under the log, production leaves the console for
  the right column, and the command card loses its card.
- **§2's chrome.** 37.2–37.6 % against about 30 %. The glass is see-through, which the
  number does not credit.
- **§12.5's dress.** The four materials of round two become four tints of one glass.
  The doctrine marks and their rules stand as §12.5 writes them.
- **Two engraved legends** that are not on today's HUD: the Consortium's `KLAXON` at
  SIG 60 and the Directorate's 400 m line. Each is unlit and states a doctrine's threshold.

## Related

[hud-mockups/](../hud-mockups/README.md) (round one) ·
[hud-materials/](../hud-materials/README.md) (round two) · [ui-ux.md](../../ui-ux.md)
§2, §3, §8, §12.5 · [style-neon-noir.md](../../style-neon-noir.md) "Console accent" ·
[factions.md](../../factions.md) (each navy's doctrine)
