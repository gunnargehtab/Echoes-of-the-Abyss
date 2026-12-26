# Issue 2333: the Commune's and the Knights' lamp glass, from low

A lamp is glass over its light, and flat glass mirrors the rig's rim light, which stands 17° over the water. So
from low a lamp that is out can still shine white, and a glow is loudness here
([graphics-standards.md](../../graphics-standards.md), gate 3). The owner took duller glass for
[the Consortium](../issue-2296/step-3/README.md) and [the Directorate](../issue-2248/step-5/README.md). Nobody had
counted the other two navies ([#2333](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2333)).

**Both had it, the Knights on ships too.** A trial with the glass at 0.9, the other two navies' number, clears
it. The owner took it on Look Calls on 26 December 2026, on all 56 models, and [it is built](built/README.md). In
the pictures and the tables here, "as built" is the glass as it was before that. A software rasteriser drew every
frame here (SwiftShader, the live client, 26 December 2026, on `c26359113`).

## What a script counted

[lamps-out.mjs](lamps-out.mjs) turns right round each of a navy's 20 hulls and eight yards at High, in steps of 10°
from 18° over the water, with every light out and each lamp's glass as its file has it. A view burns at 12 pixels
over luma 200 or more, in a frame of 480 × 270.

| Views that burn | The Commune | The Knights |
| --- | --- | --- |
| Hulls, of 720 | None | 4: the Cruiser 2, the Responsory 1, the Offertory 1 |
| Yards, of 288 | 7: the Slipway 3, the Vent Tap 3, the Refinery 1 | 14: the Foundry 4, the Slipway 3, the Vent Tap 3, the Bastion 2, the Refinery 2 |
| Worst view | 316 px, the Vent Tap | 367 px, the Vent Tap |
| The same 11 models with the glass at 0.9, of 396 | None. No pixel over 200 | None. At most 4 px |

[counts.json](counts.json) holds every view.

- **The script finds what was there before.** Handed the Consortium's models of `305af9ec1`, from before their glass
  was dulled, it counts the Bulwark in 7 views of 36, at worst 962 px, as #2323's count did. Today's Bulwark holds
  no pixel over 200.
- **From where a player can stand, two of the three ships still flash.** The count stands 110 m off, and a player's
  camera stops at 250 m. From there, in a frame as much larger, the Responsory burns at 37 px and the Cruiser at 29.
  The Offertory holds 2 px at most.
- **A yard takes no order to go silent.** What a player sees there is a lit lamp washed pale.

The lamps on those 11 models wear glass at a roughness of 0.15 to 0.4: `bio_light`, `bio_vein`, `crystal_seam` and
`resonance_node` at 0.4, `floodlight_pale` and `crystal_panel_glow` at 0.3, `crystal_glow`, `forge_light` and
`floodlight_glow` at 0.2, and `resonance_crystal_dim` at 0.15.

## The frames

The ships run silent by the player's own key, from 250 m and 18°. The yards are lit, as they always are. The trial
rewrites the number in each model as the page fetches it, on every lit finish of the navy.

![The Responsory and the Cruiser as built, silent and at rest: silent, the bow lamps of the one and the deck lamps of the other are white strips](ships-built.jpg)

![The same frames in the trial: silent, the strips are a dull dark violet, and at rest they are lit violet](ships-trial.jpg)

![Four yards as built, each with a lamp in the middle: a panel on the Knights' Vent Tap, a strip in their Foundry, two panels on the Commune's Vent Tap and a gantry's lamp on its Slipway are washed nearly white](yards-built.jpg)

![The same yards in the trial: the lamps are violet on the Knights' and green on the Commune's](yards-trial.jpg)

| Near-white pixels in the picture | As built | The trial |
| --- | ---: | ---: |
| The Responsory, silent | 167 | 0 |
| The Cruiser, silent | 161 | 0 |
| The Knights' Vent Tap | 3,786 | 0 |
| The Knights' Foundry | 1,598 | 2 |
| The Commune's Vent Tap | 4,347 | 0 |
| The Commune's Slipway | 1,508 | 0 |

At rest the lamps keep their colour. What is left of the white on the Responsory there, 18 of 180, is motes in its
searchlight.

## Taking them again

```bash
git apply docs/screenshots/issue-2333/staging.patch     # on a branch that is never pushed
STAGE=roster .claude/skills/run-game/scripts/dev.sh start
node docs/screenshots/issue-2333/lamps-out.mjs knights <out-dir>
GLASS=0.9 node docs/screenshots/issue-2333/lamps-out.mjs knights <out-dir> Cruiser,Responsory,Offertory
OFF=250 YAW=-15,-10,-5,0,5,10,15 node docs/screenshots/issue-2333/lamps-out.mjs knights <out-dir> Cruiser,Responsory
node docs/screenshots/issue-2333/silent.mjs knights <frames>/knights-built Responsory:18/10 Cruiser:18/-5
python3 docs/screenshots/issue-2333/sheet.py <frames> <out-dir>
```

Both navies took 23 minutes in four runs side by side on a software rasteriser. A run is started once the one before
it says it is in its match, or the two share a lobby.

Related: [graphics-standards.md](../../graphics-standards.md) ·
[asset-prompts-3d.md](../../asset-prompts-3d.md) · [issue-2280](../issue-2280/README.md) ·
[issue-2255](../issue-2255/README.md) · [issue-2258](../issue-2258/README.md)
