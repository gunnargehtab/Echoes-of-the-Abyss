# Issue 2371: what people left

[environments.md](../../environments.md) promises that a biome's ground says who was there, and five of the things it
names had no model ([#2371](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2371)): a wreck, a dead pipeline, a mining rig, the Directorate's chitin growth and the
Knights' crystal shrine. Each has a script, a GLB and a rule for where it stands, "Where they stand" in the same doc.

Every pair is `main` at `5eba71fef` on the left and this branch at `b8ca787b7` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![A dead mining rig and two lengths of its pipe beside a vent chimney](rig.jpg)

![A wrecked hauler under seat 1's kelp, in a Caisson's searchlight](wreck.jpg)

![Three chitin growths at the foot of a chimney](growths.jpg)

![A Knights' crystal shrine in the Rift's Resonance Field](shrine.jpg)

The dead things carry no light, so each stands by one its ground already has. The shrine's own seams are lit. None stands
within 330 m of a base.

| | Low | High |
| --- | --- | --- |
| Ventfront Divide | 1 rig, 2 pipes, 1 wreck, 3 growths | 4, 8, 4, 12 |
| Abyssal Rift Corridor | the same, and 1 shrine | 6, 12, 6, 9 and 4 shrines |
| Kelp Labyrinth | 1 rig, 2 pipes, 1 wreck, 3 growths | 4, 8, 4, 9 |
| The campaign's maps but Sorrowgate, which keeps its look | 1 to 8 props | 1 to 16 |

On Ventfront at Low they cost 5,607 of the layer's 120,000 triangles, paid for by plain stones. `hull-reviewer` read all
five, three times, and its last read passes each. `packages/frontend/test/leavings.test.ts` holds the rule.
