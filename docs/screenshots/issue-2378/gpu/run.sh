#!/usr/bin/env bash
# The prologue at High (#2425, #2430) on the GTX 1070. The fall waits for #2429's dust, so it is not taken here.
#
#   bash docs/screenshots/issue-2378/gpu/run.sh looks     # the stations at High and Low, the readings and the clip
#   bash docs/screenshots/issue-2378/gpu/run.sh time      # gate 6 and the start of a match, nothing else running
#
# Windows and Git Bash only. It checks the version out, so run it from a clean tree on a branch, with ports 3000 and
# 5173 free; the trap puts the branch back. A server takes two matches from one address, then a new one.
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 1
REF=61d29200c
OUT=.dev-loop/2378/run; LOG=$OUT/run.log; SHOTS_DIR=$HERE/../..
DRIVER=.claude/skills/run-game/scripts/drive.mjs
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright" VIEW_W=1920 VIEW_H=1080
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $OUT
stop() { # only the servers this script started: both ports were free before it
  [ -n "$DEV" ] || return
  taskkill //PID "$(cat /proc/$DEV/winpid 2> /dev/null)" //T //F > /dev/null 2>&1
  for _ in $(seq 1 30); do
    [ -z "$(held)" ] && break
    for pid in $(held); do taskkill //PID "$pid" //T //F > /dev/null 2>&1; done
    sleep 1
  done
  DEV=
}
trap 'stop; git checkout -q "$HOME_REF"; echo "back on $(git branch --show-current)"' EXIT
git checkout -q --detach $REF || exit 1
serve() {
  stop
  npm run dev > "$OUT/dev.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "servers never came up"; exit 1
}
drive() { # name, quality, steps, VAR=value...
  local name=$1 quality=$2 steps=$3 t0 code; shift 3
  rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"
  t0=$(date +%s)
  timeout 900 env SETTINGS_JSON="{\"graphicsQuality\":\"$quality\"}" OUT_DIR="$OUT/$name" "$@" \
    node $DRIVER --channel msedge --entry tutorial --url 'http://localhost:5173/' --out "$OUT/$name" \
    --steps "$SHOTS_DIR/$steps.mjs" > "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name at $REF exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
}
looks() { # two windows at once: nothing here is timed
  serve
  drive stations-high high issue-2378/capture MODE=stations TAG=high REDUCED_MOTION=1 &
  local a=$!
  drive stations-low low issue-2378/capture MODE=stations TAG=low REDUCED_MOTION=1 &
  wait $a $!
  serve
  drive readings high issue-1674/capture TAG=high REDUCED_MOTION=1 SPAN_Y=290.95 SPAN_Z=45 SHOTS=H@50,C@85,L@120,S@155 &
  a=$!
  drive clip high issue-2378/capture MODE=clip TAG=clip &
  wait $a $!
  # criteria.mjs and first-read.mjs want a file a station
  node -e 'const fs = require("fs"), d = process.argv[1], j = JSON.parse(fs.readFileSync(`${d}/high.json`));
    for (const r of j.readings) fs.writeFileSync(`${d}/high-${r.station ?? r.name}-on.json`, JSON.stringify({ ...j, readings: [r] }))' \
    "$OUT/readings"
}
time_() { # two stations a drive, so a drive ends well before the fall at 10:40
  local n
  for n in 1 2; do
    serve
    drive gate-HL-$n high issue-1683/gpu UNPACED=1 SETTINGS=on STATIONS=H,L QUEUE_STEPS=60000 TAG=gate-HL-$n
    drive gate-SC-$n high issue-1683/gpu UNPACED=1 SETTINGS=on STATIONS=S,C QUEUE_STEPS=60000 QUEUE_STEPS_C=60000 TAG=gate-SC-$n
  done
  for n in 1 2; do
    serve
    drive start-low-$n low issue-2417/gpu/start
    drive start-high-$n high issue-2417/gpu/start
  done
}
for part in "$@"; do
  case $part in looks) looks ;; time) time_ ;; *) echo "no part $part"; exit 1 ;; esac
done
