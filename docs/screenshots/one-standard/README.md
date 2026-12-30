# One graphics standard

The evidence for the owner's decision of 30 December 2026: the Graphics quality setting goes, and Low with it
([graphics-standards.md](../../graphics-standards.md) gate 6, "One graphics standard"). What High drew must not move, and a
display that cannot draw it must say so.

## High does not move

Sixteen of eighteen match views are the pixels `main` draws, and so are the campaign board, a mission opened from it and the
board after the return. The other two hold a hull far off that is a step further along in each take. They move no more than
`main` moves against itself.

Software frames (SwiftShader, so no time is read from them) at 960 × 540, with reduced motion, and the particles and the HUD
hidden. `main` is `176595941`, taken twice, and the change is `faa20f863`. Each pair is read whole, counting every pixel that
moved at all:

```bash
node tools/render-stack/framediff.mjs <main>.png <change>.png --floor=<main again>.png --area=frame --over=0
```

| Where | Views | `main` against itself | `main` against the change |
| --- | --- | ---: | ---: |
| Ventfront Divide | home, survey, a roof, a vent | 0 | 0 |
| Kelp Labyrinth | home | 0 | 0 |
| | down a corridor | 243 | 221 |
| | the whole map, from the side | 148 | 95 |
| The free-water crater | home, close, low, survey | 0 | 0 |
| Sorrowgate | home, the court, a roof, the edge | 0 | 0 |
| Shift Change, on the Western Margin | home, the whole map, the edge | 0 | 0 |
| The campaign board, unlit | before a mission, and after the return | | 0 |
| The mission opened from it | home | | 0 |

[cameras.mjs](cameras.mjs) holds the cameras and [board.mjs](board.mjs) walks the board's road.

One of the particles those frames hide has changed: the steam over the board's vents no longer carries the acoustic veil,
which is a match's. With the steam and the marine snow shown and the rest hidden, a chimney on the board from 260 m
differs in one pixel of 518,400, by one level of red, and from 700 m in none ([steam.mjs](steam.mjs)).

### The fall of Sorrowgate's arch

It moves by itself, so it is held at six seconds of its own clock, from the court and from the west pier, with full motion:
`main` at `aeaee22fe` twice, and the change with `main` merged in, `3e95e31e7`. The mean difference is out of 255.

| Seconds after the ground change | Court, `main` against itself | Against the change | Pier, `main` against itself | Against the change |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 1.42 | 0.37 | 0.62 | 0.18 |
| 1.5 | 0.68 | 0.26 | 1.06 | 0.19 |
| 3 | 1.22 | 0.27 | 0.58 | 0.20 |
| 4 | 0.90 | 0.24 | 0.74 | 0.15 |
| 8 | 0.99 | 0.15 | 0.71 | 0.25 |
| 14 | 1.15 | 0.32 | 0.56 | 0.07 |

The stones, the puffs of dust, the draw calls, the triangles and the passes are the same at every one of them.

![The arch 1.5 s and 4 s into its fall from the court, and 3 s in from the pier, main on the left and the change on the right: the crown's stones coming down between the standing piers, then a cloud of pale dust before the new wall, then the pier's stones in that dust with an escort under them. Each pair is alike](fall.jpg)

[fall.mjs](fall.mjs) holds the seconds, in a private copy whose fall [early.py](../issue-2429/early.py) brings forward.

### An own charge or mine going off

That blast ([#2512](../issue-2512/README.md)) reached `main` while this was in review, drawn at High alone. Every match
draws it here. `main` at `8d36e5abe` twice, and the change with it merged in, `f726bcaa0`, at 1,280 × 760 with full motion.
[blast.mjs](../issue-2512/blast.mjs) films them with `BLAST_PAIR=1`, which holds every take at one tick of the room and one
moment of the page's clock. Each cell is the range over the five moments below, of the pixels round the blast that moved by
more than 2 of 255:

| Take | Box | `main` against itself | `main` against the change |
| --- | --- | ---: | ---: |
| A charge, from home | `390,300,890,600` | 0.15 to 0.16% | 0.16 to 0.17% |
| A charge, from low down | `300,300,850,612` | 0.44 to 0.46% | 0.47 to 0.49% |
| A charge, from close | `250,320,850,612` | 0.29 to 0.30% | 0.30 to 0.32% |
| A mine, from home | `390,300,890,600` | 0.17 to 0.19% | 0.17 to 0.20% |

They are specks of marine snow, no patch of them over 18 pixels: its drift is added up a frame at a time, so no two takes
agree on it. The flash, the front, the gas and the silt are the same.

![A charge going off, from home, at 0.12, 0.3, 0.6, 1.2 and 2.5 s, main above and the change below: a white core in a pale ring, the ring at its reach round a ball of gas, the gas falling in on a lit floor, then a clump of bubbles over brown silt. Each pair is alike](blast.jpg)

## What a player sees

[refused.mjs](refused.mjs) checks these in Chromium, against a real match:

- **Settings names no graphics quality.** A record with Low stored loses that field and keeps the rest, the palette here.
- **That player's match is lit.**
- **A display that cannot draw the lit world is told so**, here a browser with `EXT_color_buffer_float` taken away. It asks
  for no seat. The campaign board opens without the Rift behind it, and a mission from it is refused too.
- **So is one that loses its graphics context in a match** and gets it back without that extension. The HUD is cut to the
  notice's outline. The match goes on, 50 messages in 5 s. Three keys that had sent the room two orders send none under it.
- **Reload brings that player back to the same match**, lit. Return to port asks once more before it gives the seat up.

[edges.mjs](edges.mjs) checks the rest:

- **Where a reload would keep nothing, none is offered.** The ready room holds no seat for one, so the notice there is the
  first one, with Return to port alone. A lost signal's own notice takes the place of this one until the signal is back.
- **A display that gets its graphics back whole takes the notice down**, and the match is drawn again.
- **A mission launched after the display failed under the board** is drawn by a view of its own, and opens on the fleet.

![Settings: the Sight column ends at Lamp halos and Edge scrolling, with no graphics row](settings.jpg)

!["No light in the water", three times: over an empty screen at the start, with Return to port; in a match over its dimmed HUD, with Reload and Return to port; and there with the exit armed, its cost named over Stay and Abandon the water](refused.jpg)
