# Issue #1993: no flat marks on the world view

Frames 10 and 11 of #1754's two-seat drive, taken again on this branch on 29 November
2026 with the same staging and script
([duel.mjs](../issue-1754/duel.mjs), [stage.py](../issue-1754/stage.py)).
**Software rasteriser (SwiftShader) frames**: they show what is drawn, not how the
crater looks.

| Frame | Seat | What it shows |
| --- | --- | --- |
| [10-A-cruiser-over-enemy-bastion.png](10-A-cruiser-over-enemy-bastion.png) | 0 | The enemy Bastion and the Cruiser as their models, with no octagon or hull outline about either and no foot ring on the plane |
| [11-B-own-bastion-contact-above.png](11-B-own-bastion-contact-above.png) | 1 | The Cruiser track over seat 1's Bastion as its model, its glyph above it, with no outline and no foot ring |

The before frames are [#1754's frame 10](../issue-1754/10-A-cruiser-over-enemy-bastion.png)
and [frame 11](../issue-1754/11-B-own-bastion-contact-above.png). This drive reached the
cameras at T+02:01 and T+02:14 where #1754's reached them at T+00:24, so the fleets and
the contact log differ. No falling charge is in frame 11 this time.

Related: [graphics-standards.md](../../graphics-standards.md) gate 5
