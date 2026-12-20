#!/usr/bin/env bash
# #2186's frames on the named GPU: one beam a hull, from its bow
# (docs/art-direction.md, "A beam from each lamp"). Through #1845's frames module.
#
#   low-main-a, low-main-b   BASE at Low, twice: the control and its noise
#   low                      this branch at Low
#   rest, cruiser            this branch at High, the study's fleet and a staged Cruiser
#   clip                     Home to Close on the staged Cruiser, recorded
#
# The High frames before the change are docs/screenshots/issue-2177/gpu's: no
# client code moved between them and BASE. One drive at a time on fresh servers,
# and the trap restores the tree. Run it from a clean branch with both ports
# free, the display kept awake and nothing else on the machine:
#   bash docs/screenshots/issue-2186/run.sh
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2186/gpu}
BASE=${BASE:-fe9a9b80}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
MAP=packages/backend/src/sim/maps/freeWaterSlice.ts
LOG=$OUT/run.log
DEV=
FAILED=0
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
# The module and the patch, copied out of the tree: a checkout cannot move them.
mkdir -p "$OUT" && cp docs/screenshots/issue-1845/{frames.mjs,staging.patch} "$OUT/"
: > "$LOG"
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
trap 'stop; git checkout -q -- $MAP; git checkout -q "$HOME_REF"' EXIT
start() {
  npm run dev > "$OUT/dev-$1.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "!!! servers not up for $1" >> "$LOG"
}
run() { # name, ref, patch or -, then env for the drive
  local name=$1 ref=$2 patch=$3 try code; shift 3
  git checkout -q -- $MAP && git checkout -q "$ref" || { echo "!!! checkout $ref" >> "$LOG"; exit 1; }
  [ "$patch" = - ] || git apply "$patch" || { echo "!!! patch" >> "$LOG"; exit 1; }
  for try in 1 2; do
    rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"
    start "$name"
    echo "=== $name try $try at $(git rev-parse --short HEAD) $(date +%T)" >> "$LOG"
    env "$@" node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
      --url 'http://localhost:5173/?study=free-water' --out "$OUT/$name" \
      --steps "$OUT/frames.mjs" > "$OUT/$name/drive.log" 2>&1
    code=$?
    echo "=== $name exit $code $(date +%T)" >> "$LOG"
    stop
    [ $code = 0 ] && return
  done
  FAILED=1
}
export VIEW_W=1920 VIEW_H=1080 UNPACED=1
export SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}'
run low-main-a "$BASE" - QUALITY=low FRAMES=home,close,survey
run low-main-b "$BASE" - QUALITY=low FRAMES=home,close,survey
run low "$HOME_REF" - QUALITY=low FRAMES=home,close,survey
run rest "$HOME_REF" - QUALITY=high
run cruiser "$HOME_REF" "$OUT/staging.patch" QUALITY=high
run clip "$HOME_REF" "$OUT/staging.patch" UNPACED=0 CLIP=1 RECORD_VIDEO="$OUT/clip"
echo "=== done $(date +%T)" >> "$LOG"
exit $FAILED
