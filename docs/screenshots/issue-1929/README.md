# A structure lights its approach (#1929)

At High the Commune Bastion's existing green dock mouth now lights the water and the
ground beyond it. At [Dock before](main/10-high-dock.png) the same mouth glows, but its
approach stays dark. [Dock after](branch/10-high-dock.png) shows all three together:
the fitting, the cone and its pool. The [target and its three cameras](../issue-1799/README.md)
stay locked. This is a look in development, not visual acceptance.

| High camera | Before, `58aa9a0f` | After |
| --- | --- | --- |
| Home | [Before](main/06-high-home.png) | [After](branch/06-high-home.png) |
| Close | [Before](main/07-high-close.png) | [After](branch/07-high-close.png) |
| Low camera | [Before](main/08-high-low.png) | [After](branch/08-high-low.png) |
| Survey | [Before](main/09-high-survey.png) | [After](branch/09-high-survey.png) |
| Dock | [Before](main/10-high-dock.png) | [After](branch/10-high-dock.png) |

[Home to Close in motion](home-to-close.mp4). At SIG 35, the [base](main/fixtures.json)
and [branch](branch/fixtures.json) have the same four hull lamps; the branch also has
one Bastion light. Neither has a beam at Low. In the [Dock difference](dock-diff.png),
the strongest channel changed by **215.64/255** on average in the pool box and
**0.00/255** at the lens. Both boxes read **0.00** between two takes of the base. At
all five Low stations, no world pixel changed by more than 1/255 on either comparison.

The [queued GPU readings](timing.json) with five beams and normal snow were **3.78 ms**
at Home, **3.75** at Close, **2.93** at the low camera, **2.98** at Survey and **3.46**
at Dock. Headed Edge, GTX 1070, 1920 × 1080 at DPR 1. This is a cost reading, not
acceptance of the look.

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
an extra positive control, not a fourth locked target.

## Capture and compare

Run [frames.mjs](frames.mjs) through the run-game driver against each staged revision.
Use the branch's steps even when driving the base server. For example, from the checkout
containing the steps, with the corresponding staged server already running:

```powershell
$env:VIEW_W='1920'; $env:VIEW_H='1080'; $env:QUEUE='0'; $env:UNPACED='1'
$env:SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true,"waterDensity":0}'
$env:EXPECT_WORK='1'
node .claude\skills\run-game\scripts\drive.mjs --headed --channel msedge --url 'http://localhost:5173/?study=free-water' --out docs\screenshots\issue-1929\branch --steps docs\screenshots\issue-1929\frames.mjs
```

1. Use `EXPECT_WORK=0` for `main` and `main-again`, `1` for the branch. Keep the HUD,
   viewport and settings identical. The driver takes Home, Close, gate 6's Low camera,
   Survey and Dock at each quality. `fixtures.json` records the source's id, world
   coordinates, direction and colour beside the Bastion's live SIG and screen box.
   The driver requires zero beams at Low, four hull lamps on the High base and those
   four plus the dock lamp on the High branch.
2. Compare the three takes with `framediff.mjs`. At Low, repeat the command below for
   each station with the corresponding filenames. At High Dock, look at the difference
   as well as the reading:

   ```powershell
   $h = 'docs\screenshots\issue-1929'
   node tools\render-stack\framediff.mjs "$h\main\10-high-dock.png" "$h\branch\10-high-dock.png" "--floor=$h\main-again\10-high-dock.png" --box=pool:1120,620,1175,664 --box=lens:745,431,799,490 --over=1
   Get-ChildItem "$h\branch" -Filter '*-low-*.png' | ForEach-Object {
     $f = $_.Name
     node tools\render-stack\framediff.mjs "$h\main\$f" "$h\branch\$f" "--floor=$h\main-again\$f" --over=1
   }
   ```

3. Capture the High Home-to-Close clip with `CLIP=1`, `RECORD_VIDEO` set to the output
   directory, normal water and motion, and `UNPACED` unset. For a cost reading use normal water,
   `UNPACED=1`, `QUALITY=high`, `QUEUE=1`, `QUEUE_STEPS=34000` on the named GPU. A lit building
   can activate an additional existing caster tile and beam in this scene: compare the
   held, queued High rows to gate 6's 8 ms, not the software rasteriser's times.

## Related

- [The existing caster stations](../issue-1928/README.md) — shared capture and clip.
- [The structure work-light rule](../../art-direction.md#a-structure-lights-its-approach)
- [Graphics standards](../../graphics-standards.md) — gates 3, 5, 6 and 7.
