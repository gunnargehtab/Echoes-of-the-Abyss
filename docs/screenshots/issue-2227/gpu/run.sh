#!/usr/bin/env bash
# The GPU run #2227 owes on #1637, on the named GPU: long ridges and cracked vent floors at
# High, the tree before them (BEFORE) against the merged one (AFTER). Each drive on fresh
# servers, one at a time, headed in Edge, with nothing else on the machine (Windows, Git Bash):
#
#   frames-{before,after}          frames.mjs: the nine cameras at Low, then at High
#   frames-before-b                the same at Low alone, the floor of the Low comparison
#   crater-{before,after}          the free-water crater's Home, by issue-2216's module
#   clip                           clip.mjs on the merged tree, recorded into OUT/clip
#   time{1,15}-{before,after}-{1,2}  gate 6's timing at High, unpaced and queued, at device
#                                  pixel ratio 1 and 1.5
#
#   bash docs/screenshots/issue-2227/gpu/run.sh [drive ...]   every drive, or those named
#
# It checks each tree out in turn, so run it from a clean tree on a branch, with both ports
# free; the trap puts the branch back. It writes to .dev-loop/2227/run, or OUT.
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2227/run}
BEFORE=${BEFORE:-20d630647}
AFTER=${AFTER:-1b738dae5}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
STEPS=.dev-loop/2227/steps # copied out of the tree, three deep as crater.mjs's import expects
LOG=$OUT/run.log
WANTED="$*"
DEV=
FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p "$OUT" "$STEPS"
cp docs/screenshots/issue-2227/{frames.mjs,gpu/clip.mjs} "$STEPS/"
cp docs/screenshots/issue-2216/frames.mjs "$STEPS/crater.mjs"
echo "start $(date +%T) before $BEFORE after $AFTER" >> "$LOG"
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
trap 'stop; git checkout -q "$HOME_REF"' EXIT
run() { # name, ref, steps module, URL query, then env for the drive
  local name=$1 ref=$2 steps=$3 query=$4 try code; shift 4
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $name "* ]] || return
  git checkout -q --detach "$ref" || { echo "!!! checkout $ref" >> "$LOG"; exit 1; }
  for try in 1 2; do # a drive that never joins its match is retried once
    rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"
    npm run dev > "$OUT/$name/dev.log" 2>&1 &
    DEV=$!
    for _ in $(seq 1 120); do
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
        [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
      sleep 1
    done
    env "$@" node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
      --url "http://localhost:5173/?$query" --out "$OUT/$name" \
      --steps "$STEPS/$steps" > "$OUT/$name/drive.log" 2>&1
    code=$?
    echo "$name try $try at $(git rev-parse --short HEAD) exit $code $(date +%T)," \
      "$(grep -E '^console errors' "$OUT/$name/drive.log")" | tee -a "$LOG"
    stop
    [ $code = 0 ] && break
    cp "$OUT/$name/drive.log" "$OUT/$name-failed-$try.log" # the retry clears the folder
  done
  [ $code = 0 ] || FAILED=1
}
# The vents stand outside the fleet's hearing, so the veil is off, as README.md's frames are.
settings() { echo "{\"reducedMotion\":$1,\"reducedMotionChosen\":true,\"acousticVeil\":0,\"graphicsQuality\":\"$2\"}"; }
export VIEW_W=1920 VIEW_H=1080 SETTINGS_JSON
map=map=ventfront-divide
SETTINGS_JSON=$(settings true low)
run frames-before "$BEFORE" frames.mjs $map QUALITY=low,high
run frames-after "$AFTER" frames.mjs $map QUALITY=low,high
run frames-before-b "$BEFORE" frames.mjs $map QUALITY=low
run crater-before "$BEFORE" crater.mjs study=free-water QUALITY=high FRAMES=home
run crater-after "$AFTER" crater.mjs study=free-water QUALITY=high FRAMES=home
SETTINGS_JSON=$(settings false high)
run clip "$AFTER" clip.mjs $map RECORD_VIDEO="$OUT/clip"
SETTINGS_JSON=$(settings true high)
for r in 1 2; do
  for dpr in 1 1.5; do
    run time${dpr/./}-before-$r "$BEFORE" frames.mjs $map QUALITY=high UNPACED=1 VIEW_DPR=$dpr
    run time${dpr/./}-after-$r "$AFTER" frames.mjs $map QUALITY=high UNPACED=1 VIEW_DPR=$dpr
  done
done
echo "done $(date +%T)" >> "$LOG"
exit $FAILED
