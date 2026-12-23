# Issue 2265: the arch in the shipped tutorial

[#2265](https://github.com/gunnargehtab/Echoes-of-the-Abyss/issues/2265): on 23 December
2026 the owner shipped Sorrowgate's arch
([sorrowgate-arch-study.md](../../sorrowgate-arch-study.md) §11, "Decision of 23 December").
Its look was accepted on 17 December, on the GTX 1070's frames
([arch-lean](../issue-1637/gpu/arch-lean/gpu-lean-H-on-H-030s.png)). The frames here show
that the shipped client draws it, under today's glass HUD.

Every frame is 1920 × 1080 at pixel ratio 1 on a **software rasteriser** (SwiftShader), so
each is a guide and none is offered for acceptance.

## The shipped client

`npm run build`'s client and server, through Tutorial → briefing → Descend, with the camera
where the mission opens it. [`shipped.mjs`](shipped.mjs) has the commands, and fails on a
development build.

| Frame | What it shows |
| --- | --- |
| [shipped-030s.png](shipped-030s.png) | The arch over the flight, in the ring the first order names, clear of every panel |

The player's setting asks for High, and the mission draws Low, as it does for everyone: "the
world map is not lit yet". The arch is 2,630 triangles in a frame of 54 calls, with 256
motes of silt.
