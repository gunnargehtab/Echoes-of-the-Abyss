#!/usr/bin/env bash
# The GPU run #2319 owes on #1637, on the named GPU: what a mixed fleet costs at Low, against gate 6's
# count of draw calls. The Consortium, whose models ask the most calls. Each drive on fresh servers,
# one at a time, headed in Edge, with nothing else on the machine (Windows, Git Bash):
#
#   {open,base,met}-{1,2}        gate 6's four cameras at pixel ratio 1, unpaced and queued, the HUD's
#                                glass off (issue-2280's time.mjs says why)
#   {open,base,met}-r15          the same at 1.5, the most Low draws at
#   paced-{open,base,met}        the same cameras at the display's pace, glass on: what a player sees
#
# open is the opening, nothing staged. base and met are staging.patch's: every hull the navy builds
# and a dozen structures, then the same with the Knights' roster tracked among them.
#
#   bash docs/screenshots/issue-2319/run.sh [drive ...]   every drive, or those named
#
# It applies staging.patch and takes it off again, so run it from a clean tree with both ports free.
# It writes to .dev-loop/2319/run, or OUT, and ends by writing timing.json there and printing it.
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2319/run}
DRIVE=${DRIVE---headed --channel msedge}
PATCH=docs/screenshots/issue-2319/staging.patch
WANTED="$*"
DEV=
STAGED=
FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p "$OUT"
# time.mjs reads capture.mjs beside it.
cp tools/render-stack/capture.mjs docs/screenshots/issue-2280/step-1/gpu/time.mjs "$OUT/"
stop() { # only the servers this script started: both ports were free before it
  [ -n "$DEV" ] || return
  taskkill //PID "$(cat /proc/$DEV/winpid 2>/dev/null)" //T //F > /dev/null 2>&1
  for _ in $(seq 1 30); do
    [ -z "$(held)" ] && break
    for pid in $(held); do taskkill //PID "$pid" //T //F > /dev/null 2>&1; done
    sleep 1
  done
  DEV=
}
trap 'stop; [ -n "$STAGED" ] && git apply -R "$PATCH"' EXIT
git apply "$PATCH" || { echo "$PATCH does not apply"; exit 1; }
STAGED=1
run() { # name, STAGE, then env for the drive
  local name=$1 stage=$2 try code; shift 2
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $name "* ]] || return
  local dir=$OUT/$name
  for try in 1 2; do # a drive that never joins its match is retried once
    rm -rf "${dir:?}"; mkdir -p "$dir"
    STAGE=$stage npm run dev > "$dir/dev.log" 2>&1 &
    DEV=$!
    for _ in $(seq 1 120); do
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
        [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
      sleep 1
    done
    # Unquoted: the browser's flags. The unpaced frame waits longest, so the load is a long one.
    env SETTINGS_JSON='{"graphicsQuality":"low"}' OVER_BUDGET=record QUEUE_STEPS=60000 \
      VIEW_W="${VIEW_W:-1920}" VIEW_H="${VIEW_H:-1080}" "$@" \
      node .claude/skills/run-game/scripts/drive.mjs $DRIVE --faction 0 \
      --url 'http://localhost:5173/?map=ventfront-divide' --out "$dir" --steps "$OUT/time.mjs" \
      > "$dir/drive.log" 2>&1
    code=$?
    echo "$name try $try at $(git rev-parse --short HEAD) exit $code $(date +%T)" | tee -a "$OUT/run.log"
    stop
    [ $code = 0 ] && break
    cp "$dir/drive.log" "$OUT/$name-failed-$try.log" # the retry clears the folder
  done
  [ $code = 0 ] || FAILED=1
}
for force in open base met; do
  stage=$force; [ $force = open ] && stage=
  run $force-1 "$stage" UNPACED=1
  run $force-2 "$stage" UNPACED=1
  run $force-r15 "$stage" UNPACED=1 VIEW_DPR=1.5
  run paced-$force "$stage" GLASS=on
done
# The fields a reading is quoted by, and no probe dump (CONTRIBUTING.md, ground rule 4).
OUT="$OUT" node --input-type=module -e '
  import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
  const [out, timing] = [process.env.OUT, {}];
  for (const drive of readdirSync(out)) {
    const file = `${out}/${drive}/readings.json`;
    if (!existsSync(file)) continue;
    const { renderer, viewport, unpaced, readings } = JSON.parse(readFileSync(file, "utf8"));
    timing.renderer = renderer;
    timing[drive] = readings.map(({ name, probe, queued }) => ({
      camera: name, dpr: viewport.dpr, unpaced, calls: probe.drawCalls, triangles: probe.triangles,
      hulls: probe.units, structures: probe.structures, tracks: probe.tracks,
      queuedGpuMs: queued?.gpuMs ?? null, gpuMs: probe.avgGpuMs, connMs: probe.avgConnMs,
      overlayMs: probe.avgOverlayMs, frameMs: probe.avgFrameMs, fps: probe.fps,
    }));
    console.log(drive);
    console.table(timing[drive]);
  }
  writeFileSync(`${out}/timing.json`, `${JSON.stringify(timing, null, 1)}\n`);
'
exit $FAILED
