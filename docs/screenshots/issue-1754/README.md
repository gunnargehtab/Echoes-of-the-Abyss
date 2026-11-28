# Issue #1754: the crater's two-seat fight

Two headless Chromium clients on one development server, taken on 28 November 2026.
**Software rasteriser (SwiftShader) frames**: they show what the instruments say, not
how the crater looks, and are not offered as a look.

The fleets were staged for the drive by [`stage.py`](stage.py), which edits
`free-water-duel`'s opening fleet while the server runs and is restored after; the
staging is never committed. Seat 0's Corvette sits at 300 m over the pocket and its
Cruiser at 550 m over seat 1's Bastion; seat 1's Abyssal Submersible sits at 2,000 m in
the pocket. [`duel.mjs`](duel.mjs) drives both clients:
`python stage.py`, `npm run dev`, then
`node docs/screenshots/issue-1754/duel.mjs .dev-loop/duel`, then `python stage.py restore`.

| Frame | Seat | What it shows |
| --- | --- | --- |
| [01-lobby-A.png](01-lobby-A.png) | 0 | The private lobby with its room code, both commanders seated, no AI offered |
| [03-opening-A.png](03-opening-A.png) | 0 | The match live: "Destroy the enemy Bastion", the enemy Bastion, Cruiser and Abyssal Submersible tracked in the contact log, and the Submersible's band read off the edge as BELOW 1,700 m |
| [07-B-sub-in-pocket.png](07-B-sub-in-pocket.png) | 1 | The Submersible at 2,000 m: edge marks read ABOVE 1,450 m and ABOVE 500 m, and the depth rail sits in the Abyssal band |
| [08-A-charge-dropped.png](08-A-charge-dropped.png) | 0 | The Corvette at 300 m just after CHARGE dropped one into the band below: the rack it shares with the decoy cools (DECOY 11) |
| [09-B-hears-charge.png](09-B-hears-charge.png) | 1 | The Submersible's view of the same charge, a falling return under the enemy Corvette, ABOVE 1,450 m |
| [10-A-cruiser-over-enemy-bastion.png](10-A-cruiser-over-enemy-bastion.png) | 0 | The Cruiser over the enemy Bastion's contact, drawn clear of its roof |
| [11-B-own-bastion-contact-above.png](11-B-own-bastion-contact-above.png) | 1 | The same Cruiser seen from seat 1, a contact over its own Bastion |

No frame shows an order that takes a hull below its rating: the move preview's CRUSH
RISK line and the card's CRUSHING readout exist, and are not yet captured here.

Frames 10 and 11 hold the Cruiser at 550 m, clear of the Bastion's drawn roof: a Cruiser
clears it above about 620 m of depth, (128 + 65) / 0.22, or 880 m over the 1,500 m
floor. The `volumetricGround.test.ts` cases
hold the same rule in numbers.

Related: [free-water-slice.md](../../free-water-slice.md) §9
