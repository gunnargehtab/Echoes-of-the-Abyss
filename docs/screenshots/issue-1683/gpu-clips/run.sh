#!/usr/bin/env bash
# §9's clips on the accepted arch, in real time on the named GPU (#1683, owed on #1637):
# C-still, C-move, H-change and H-reload, each with reduced motion off and on (r0, r1),
# then the camera moving, H to L and H to S, and H to S again over 480 frames.
#
#   bash docs/screenshots/issue-1683/gpu-clips/run.sh [tag ...]   every clip, or those named
#
# One drive at a time, each on fresh servers: a clip films the whole display, so nothing
# else may be on it or on the GPU while it films: front.ps1 holds the window on top for it. The
# H clips wait for 10:38 of the mission clock, about twelve minutes each, and film the end. The page is a copy of drive.mjs set full screen (issue-1674/gpu.mjs's
# header says why), and ffmpeg's ddagrab films the display lossless at 60 fps. cut.mjs cuts
# the holds. Needs ffmpeg 7.1 on PATH and both ports free. Writes to .dev-loop/1683clips, or OUT.
cd "$(git rev-parse --show-toplevel)" || exit 1
HERE=docs/screenshots/issue-1683/gpu-clips
OUT=${OUT:-.dev-loop/1683clips}
export PATH="$LOCALAPPDATA/Microsoft/WinGet/Links:$PATH"
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright"
export VIEW_W=1920 VIEW_H=1080
DEV=
FAILED=0
WANTED="$*"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
mkdir -p "$OUT"
rm -f "$OUT/awake.stop"
LOG=$OUT/run.log
# The full-screen driver: drive.mjs with the window sized over the DevTools protocol.
sed 's/^const page = await context.newPage();$/&\n{\n  const cdp = await context.newCDPSession(page);\n  const { windowId } = await cdp.send("Browser.getWindowForTarget");\n  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { windowState: "fullscreen" } });\n}/' \
  .claude/skills/run-game/scripts/drive.mjs > "$OUT/drive-full.mjs"
grep -q setWindowBounds "$OUT/drive-full.mjs" || { echo "drive.mjs changed shape"; exit 1; }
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
trap 'stop; touch "$OUT/awake.stop"; for f in "$OUT"/*/; do touch "$f/stop.flag"; done' EXIT
powershell -NoProfile -ExecutionPolicy Bypass -File $HERE/keepawake.ps1 \
  -Flag "$(cygpath -w "$OUT/awake.stop")" > /dev/null 2>&1 &
start() {
  npm run dev > "$OUT/dev.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "!!! servers not up for $1" >> "$LOG"
}
run() { # tag, seconds before filming, steps module, then env for the drive
  local tag=$1 delay=$2 steps=$3 dir=$OUT/$1 try code rec drive front; shift 3
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $tag "* ]] || return
  for try in 1 2; do
    rm -rf "${dir:?}"; mkdir -p "$dir"
    start "$tag"
    echo "=== $tag try $try at $(git rev-parse --short HEAD) $(date +%T)" >> "$LOG"
    # The drive's own clock, for its marks. The recorder starts later, and prints the wall
    # clock of its first frame, in microseconds, to ffmpeg.log.
    date +%s%3N > "$dir/drive-start-ms.txt"
    env "$@" TAG="$tag" CLIP_OUT="$dir" SCREEN_START_MS="$(cat "$dir/drive-start-ms.txt")" \
      node "$OUT/drive-full.mjs" --headed --channel msedge --entry tutorial \
      --url 'http://localhost:5173/?arch-study=1' --out "$dir" --steps "$steps" \
      > "$dir/drive.log" 2>&1 &
    drive=$!
    powershell -NoProfile -ExecutionPolicy Bypass -File $HERE/front.ps1 -Delay "$delay" \
      -Flag "$(cygpath -w "$dir/stop.flag")" > "$dir/front.log" 2>&1 &
    front=$!
    until grep -qs front "$dir/front.log" || ! kill -0 $drive 2>/dev/null; do sleep 0.5; done
    ( while [ ! -f "$dir/stop.flag" ]; do sleep 1; done; echo q ) |
      ffmpeg -hide_banner -loglevel warning -y -f lavfi \
        -i "ddagrab=output_idx=0:framerate=60:draw_mouse=0,setpts='PTS+0*if(eq(N,0),print(RTCTIME,16),0)'" \
        -c:v h264_nvenc -preset p7 -tune lossless "$dir/screen.mkv" > "$dir/ffmpeg.log" 2>&1 &
    rec=$!
    wait $drive; code=$?
    touch "$dir/stop.flag"; wait $rec $front
    echo "=== $tag exit $code $(date +%T)" >> "$LOG"
    stop
    [ $code = 0 ] && break
  done
  [ $code = 0 ] || FAILED=1
}
HELD=docs/screenshots/issue-1674/gpu.mjs
MOVING=docs/screenshots/issue-1683/clip.mjs
S=2500,2000,6500,55,seabed
run gpu-clip-H-to-L 0 $MOVING
run gpu-clip-H-to-S 0 $MOVING TO=$S
run gpu-clip-H-to-S-slow 0 $MOVING TO=$S STEPS=480
for clip in C-still C-move H-change H-reload; do
  delay=0; [[ $clip == H-* ]] && delay=615 # 10:15 of a wait that ends after 10:38
  for r in 0 1; do
    run gpu-clip-$clip-r$r $delay $HELD MODE=clip CLIP=$clip REDUCED_MOTION=$r
  done
done
echo "=== done $(date +%T)" >> "$LOG"
exit $FAILED
