# Issue 2367: animals on the skirmish maps

High drew 999 moving animals in the free-water crater and none on a shipped map
([#2367](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2367)). Now a rule places the crater's accepted animals on the three skirmish maps, from the map's published
ground alone: schools and rays in kelp, crabs on its floor, deep fish and comb jellies in a trench, a river of lantern
jellies behind each seat. The rule is [map-visuals.md](../../map-visuals.md) §8, built in `mapLife.ts`.

Every pair is `main` at `5eba71fef` on the left and this branch at `79515e467` on the right, from one camera, on a
software rasteriser at High unless it says Low. None is offered for acceptance: the named GPU's frames are owed on
[#1637](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/1637).

![Over the north-west bed: before, bare ground; after, jellies over the grove and a manta passing](bed.jpg)

![Past seat 1's Foundry: before, empty water; after, a river of lantern jellies and a ray](field.jpg)

![A vent field: before, chimneys; after, fish holding station in the light](vent.jpg)

![Looking out over the trench: before, black; after, comb jellies, and the river beyond](trench.jpg)

## The counts

| Map | Places | Animals | Rivers |
| --- | --- | --- | --- |
| Ventfront Divide | 27 | 1,738 | 4 |
| Abyssal Rift Corridor | 24 | 686 | 6 |
| Kelp Labyrinth | 20 | 854 | 4 |

Low stands none of them, and neither does a mission. Each is drawn only as far as it reads.
`packages/frontend/test/mapLife.test.ts` holds that a map gives the same life in every match, so it says nothing of a
player, and that no school swims in the Lampfry's own water.
