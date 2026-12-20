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

The moment, the world plate and the words are round two's: two Corvettes in Silent
Running, control group 1, ordered to the nodule field, 6 min 12 s into a mission on The
Ventfront Divide, with the break-silence hint up. The world behind each frame is
[hud-materials/world/world.png](../hud-materials/world/world.png). What differs from round
two is each a rule round two did not draw:

- The Commune's `SPEED −20% silent`, where round two printed `−45%` for all four: §12.5's
  doctrine table halves the Commune's penalty.
- `ENGAGE` prints its price on its second line, `+25 SIG`, and the Knights' reads `+10 SIG`
  (§9, "What a shot costs").
- The Consortium's legend at SIG 60, `KLAXON · over 60: +12% damage`.
- The Directorate's legend at 400 m, `above 400 m: −20% speed` and `hull bleeds to 85%`.

## One glass

Every panel is two layers of glass. The rim, 7 to 10 px wide by navy on the panels and 16
px on the round scope, is a clear lens: the world plate behind it is pushed through a
displacement map cut from the panel's own outline, so the water bends there, and a bright
thing seen through it fringes, blue a little further than red. It is barely blurred and
carries no veil. The field inside the rim, where all the type sits, is frosted: the water
is blurred, lifted in saturation and dimmed under a dark veil, so type holds its floor
over the lit crater. A fine line marks where the two meet, shadowed at the top and lit at
the foot. One light falls from the top left: each rim is lit at that corner and the
opposite one, and every panel casts a shadow downward only. The map is computed in the
page from the same radii and chamfers that cut both clip paths and draw the rim, so they
cannot disagree. On this plate the water under most rims is near-black, so at full size
the bend shows only where something bright lies behind a rim. Over black and white stripes
it shows plainly: [lens on](renders/lens-on.png) and [lens off](renders/lens-off.png), the
Commune's selection and fleet, differ by the displacement alone.

The layout is the same in all four:

- **SIG** is a glass tube, top left, 412 px long: `042` at 64 px, the liquid amber to 42,
  both stops cut through the glass at 30 and 65. The other two bands are an unlit legend
  under the tube, and the amber band is the liquid itself, so the instrument wears one band
  ink at a time.
- **Depth** is a glass column down the left edge, 0 to 3,000 m over 520 px, with the
  four bands, the Lid hatched in threat red, the duct hatched in the tells ink, a bead at
  1,140 m with its own readout lens, and the ordered 1,200 m as a dashed ghost.
- **The scope** is a round lens bottom left. Tier 1 has no bearing, so it is not drawn.
- **The right column** holds the contact log, then production, then open water, then the
  orders. The open water is where the heard Tier 3 contact sits on the plate, at about
  x 1600–1650 by y 600–672. Its first draft put production over it.
- **The command keys** have no card behind them: the four tabs are one capsule with the
  page that is up lifted out of it, and the ten keys are glass of their own under the
  navy's rule. The fleet's census sits on a small glass beside the tabs.

## Four tints

| Navy | Glass | Corner | Faces | Its doctrine, in this frame |
| --- | --- | --- | --- | --- |
| Consortium | Smoked bronze, bolts at the top corners, a 9 px rim | 12 px round | Oxanium, Share Tech Mono | `KLAXON · over 60: +12% damage` at 60 on the SIG tube, unlit. The mark is not drawn: the selection's SIG 8 is not over 60 |
| Commune | Sea glass, the most liquid: the widest rim, 10 px, and the hardest bend | 24 px, one lobe of 40 px | Audiowide, Space Mono | The leaf mark beside `SPEED −20%` |
| Directorate | Slate water glass, one titanium edge, an 8 px rim | Chamfered top left and bottom right | Saira Stencil One, Kode Mono | The 400 m line run out of the depth column with its two lines of cost, unlit. The mark is not drawn: 1,140 m is below 400 m |
| Knights | Cyanotype blue with the least blur, a ruled staff in the glass and two pins, a 7 px rim | 8 px round | Bruno Ace SC, Geist Mono | The blade mark beside `ENGAGE`'s `+10 SIG`; the two rule lines are doubled |

The information inks are one set in all four (`palette.ts`, standard): SIG bands `#3FA86A` / `#F2B233` / `#E0452F`, friendly `#5FD0C0`, threat
`#FF3B30`, tiers `#4A7A8C` / `#6FA8BF` / `#A8D0E0` / `#FF6B5B`. Tells is `#40E0FF`, 26 dE
from friendly teal, Tier 2 and Tier 3, its three nearest; asks is `#FF4FD8`, 43 dE from
Resonance Crystal, its nearest. A navy's console accent draws its mark and its two rule
lines and nothing else.

## Faces

On 20 December the owner asked for more futuristic faces. Each navy's two were set again
against the brief its first faces were picked to ([art-direction.md](../../art-direction.md),
"Fonts"): angular industrial, soft rounded, blocky military and sharp serif. Every data face
stays monospaced and near the width the columns were set for: Martian Mono and Azeret
Mono were tried and dropped, since the contact log's columns collide in them.

| Navy | Titles | Data | Round two's |
| --- | --- | --- | --- |
| Consortium | Oxanium 700 | Share Tech Mono | Federo, IBM Plex Mono |
| Commune | Audiowide | Space Mono | Fraunces, DM Mono |
| Directorate | Saira Stencil One | Kode Mono | Big Shoulders Stencil, JetBrains Mono |
| Knights | Bruno Ace SC | Geist Mono | IM Fell English SC, Courier Prime |

Three keep their brief's word. The Knights' titles do not, and that took a call:

- **A, taken: Bruno Ace SC.** Sharp and wide, of a kind with the other three faces.
  It drops the serif the brief asked for.
- **B: Cinzel.** A sharp serif cut from Roman capitals, which keeps the brief's word. It
  reads as old rather than futuristic beside the other three.
- **C: IM Fell English SC, round two's face, for the Knights' titles only.** It keeps the
  face the owner has already seen, and the frames lose one futuristic seat.

A is taken because the owner asked for futuristic faces; B is set on the Knights' sheet
beside it, so the brief's word can be weighed in its seat.

The other words, labels, key names and the objectives' lines, share one body face in all
four: Saira, whose square shoulders read as engineered at 12 px. This round's first frames
set them in Inter, the client shell's face. A percent sign anywhere on the HUD, readouts
included, takes the body face too, since Kode Mono's reads as "/." at 12 to 14 px. Labels
stay out of the data face for width: "disabled — silent running", in capitals at 12 px
and .12em, needs 198 to 220 px in the four data faces, and a key 174 px wide holds 146 px
of text. Saira sets it in 139 px.

Each sheet sets one navy's frame in round two's faces and body, the faces drawn and two
more pairings, in their seats: [Consortium](faces/Consortium.jpg),
[Commune](faces/Commune.jpg), [Directorate](faces/Directorate.jpg) and
[Knights](faces/Knights.jpg); and one sets [the body face](faces/body.jpg). Every face on
the sheets is under the SIL Open Font License 1.1, as the faces they would replace are.

## The four frames

| Navy | Chrome | Centre box | Controls under 44 px | Type under 12 px | Texts under floor | Frame |
| --- | --- | --- | --- | --- | --- | --- |
| Consortium | 37.3 % | 0 px | 0 of 30 | 0 | 0 of 205 | [render](renders/Consortium.jpg) |
| Commune | 37.1 % | 0 px | 0 of 30 | 0 | 0 of 200 | [render](renders/Commune.jpg) |
| Directorate | 37.4 % | 0 px | 0 of 30 | 0 | 0 of 207 | [render](renders/Directorate.jpg) |
| Knights | 37.5 % | 0 px | 0 of 30 | 0 | 0 of 200 | [render](renders/Knights.jpg) |

Chrome counts every pixel the HUD changes, glass and shadow included: the clear rim and
the frosted field both count, though the water shows through each. About 2.6 points of it
are shadow.

## How they are made and checked

The four artboards are written by one script, so the layout cannot drift between navies.
Run from this directory:

```text
node build.mjs                                       writes artboards/<Navy>.dc.html
node render.mjs artboards/Commune.dc.html renders/Commune.jpg
node render.mjs artboards/Commune.dc.html crop.png --crop 0,760,340,320 --scale 2
node measure.mjs artboards/Commune.dc.html           the five readings in the table
node lens.mjs artboards/Commune.dc.html renders/lens --crop 320,860,420,220 --scale 2
node faces.mjs                                       writes faces/<Navy>.jpg and faces/body.jpg
```

`measure.mjs` hides the world and the hint and counts what is left (chrome, and what of it
falls in the centre box, x 384–1536 by y 216–864); reads every control marked `data-ctl`
and every text's computed size; and holds each text's ink against the ground behind it with
the glyphs hidden: 7:1 for text and titles, 4.5:1 for labels and greyed keys, 3:1 for an
information ink. It does not measure a glyph drawn as a path, and none is.

## What this breaks

Taking any frame means amending the bible first:

- **§2's layout.** SIG becomes an instrument of its own in the top-left corner, the
  orders panel moves to the foot of the right column, production leaves the console for the
  right column under the log, and the command card loses its card. The other way is the
  Console's own rectangles in glass, which needs no §2 amendment but keeps SIG in the strip
  and the depth ribbon as it is. A third keeps the SIG instrument and the bare keys but
  returns orders to the top left and production to the console. The frames take the new
  seats because SIG and depth are the game's two instruments and get the best seats; the
  third would set the orders beside SIG where the eye lands first, and narrow the keys by
  production's width. The call is the owner's.
- **§2's chrome.** 37.1–37.5 % against about 30 %.
- **§12.5's dress.** The four materials of round two become four tints of one glass.
  The doctrine marks and their rules stand as §12.5 writes them.
- **The faces.** [style-neon-noir.md](../../style-neon-noir.md) "Type",
  [ui-ux.md](../../ui-ux.md) §12.5's table and [art-direction.md](../../art-direction.md)
  "Fonts" would take the four pairings above. Taking A rewrites the Hadron line in
  "Fonts" to say the serif was dropped. "Typography" gives labels and everything else to
  the data face, where these frames add a third voice, the shared Saira, and set the
  percent sign in it, readouts included. Each new face would be vendored as the eight are
  today.
- **Two engraved legends** that are not on today's HUD: the Consortium's at SIG 60 and the
  Directorate's at 400 m. Each is unlit, states a doctrine's threshold in plain words, and
  stands whether or not the bend is live; the mark beside the value still shows only while
  it is.

## Related

[hud-mockups/](../hud-mockups/README.md) (round one) ·
[hud-materials/](../hud-materials/README.md) (round two) · [ui-ux.md](../../ui-ux.md)
§2, §3, §8, §12.5 · [style-neon-noir.md](../../style-neon-noir.md) "Console accent" ·
[factions.md](../../factions.md) (each navy's doctrine)
