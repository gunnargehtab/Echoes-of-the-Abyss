# A structure lights its approach (#1929)

Capture plan for the [High rule](../../art-direction.md#a-structure-lights-its-approach).
The [target and its three cameras](../issue-1799/README.md) stay locked. The look is in
development. A count of beams is not evidence that a player can see one.

## Stage the positive control

The stock free-water study has no structure. Apply [staging.patch](staging.patch) to
**both** revisions' servers before starting them. Do not commit the changed map. It
stands the Commune Bastion at 625 / 1,875 on the 600 m west rim, keeps all three
opening hulls and turns the Corvette and Harvester south, away from the dock. Their
four lamps fit with room for the Bastion's one. No model or client state is injected.

At true scale the Commune's `docking_mouth_main` opens about 203 m east and 73 m south
of the centre, 21 m over the model's footing. Its beam looks out across the approach,
not through the dome. The extra **Dock** camera focuses at 860 / 1,960 and 540 m depth,
310 m away, yaw 15°, pitch 18°: south of the mouth looking back across it. This pose is
a starting point, not a fourth locked target. On a level 600 m floor at 1920 × 1080,
the lens projects near pixel 834 / 478, its pool near 1,148 / 642; relief moves both.
Check for the *source, cone and pool* in one frame. If the terrain or HUD hides one,
change `POSE` on **all** takes.

## Capture and compare

Run [frames.mjs](frames.mjs) through the run-game driver against each staged revision.
Use the branch's steps even when driving the base server. For example, from the checkout
containing the steps, with the corresponding staged server already running:

```powershell
$env:VIEW_W='1920'; $env:VIEW_H='1080'; $env:QUEUE='0'
$env:SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true,"waterDensity":0}'
$env:EXPECT_WORK='1'
node .claude\skills\run-game\scripts\drive.mjs --url 'http://localhost:5173/?study=free-water' --out docs\screenshots\issue-1929\branch --steps docs\screenshots\issue-1929\frames.mjs
```

1. Use `EXPECT_WORK=0` for `main` and `main-again`, `1` for the branch. Keep the HUD,
   viewport and settings identical. The driver takes Home, Close, gate 6's Low camera,
   Survey and Dock at each quality. `fixtures.json` records the source's id, world
   coordinates, direction and colour beside the Bastion's live SIG and screen box.
   The driver requires zero beams at Low, four hull lamps on the High base and those
   four plus the dock lamp on the High branch.
2. Compare the three takes with `framediff.mjs`. At Low, repeat the command below for
   each station with the corresponding filenames. At High Dock, look at the difference
   as well as the reading: the extra light should begin at the model and land beyond
   it. Inspect the active ring and HUD, not just the lit ground.

   ```powershell
   node tools\render-stack\framediff.mjs docs\screenshots\issue-1929\main\10-high-dock.png docs\screenshots\issue-1929\branch\10-high-dock.png --floor=docs\screenshots\issue-1929\main-again\10-high-dock.png
   ```

3. Capture the High Home-to-Close clip with `CLIP=1`, `RECORD_VIDEO` set to the output
   directory, and normal water and motion. For a cost reading use normal water,
   `UNPACED=1`, `QUEUE=1`, `--headed --channel msedge` on the named GPU. A lit building
   can activate an additional existing caster tile and beam in this scene: compare the
   held, queued High rows to gate 6's 8 ms, not the software rasteriser's times.
   Do not report a cost or accept the look from these proof steps alone.

## Related

- [The existing caster stations](../issue-1928/README.md) — shared capture and clip.
- [Graphics standards](../../graphics-standards.md) — gates 3, 5, 6 and 7.
