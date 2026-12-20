#!/usr/bin/env bash
# The GPU run #2183 (#2177) owes on #1637: frames for acceptance at rest and with
# the Cruiser staged, and the Cruiser timed twice on this tree and twice on the
# tree before the change (BASE), interleaved, to price the casters' new discard.
# One drive at a time on fresh servers; the trap restores the tree. Run it from a
# clean branch, with the display kept awake and nothing else on the machine:
#   bash docs/screenshots/issue-2177/gpu/run.sh
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2183}
BASE=${BASE:-b49a4301}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
MAP=packages/backend/src/sim/maps/freeWaterSlice.ts
HERE=$OUT # this module and patch, copied outside the tree: a checkout cannot move them
LOG=$OUT/run.log
DEV=
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held" ; exit 1; }
mkdir -p "$OUT" && cp docs/screenshots/issue-1845/{frames.mjs,staging.patch} "$OUT/"
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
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
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
    sleep 1
  done
  grep -qE "EADDRINUSE|is in use" "$OUT/dev-$1.log" && echo "!!! port clash $1" >> "$LOG"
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
      --steps $HERE/frames.mjs > "$OUT/$name/drive.log" 2>&1
    code=$?
    echo "=== $name exit $code $(date +%T)" >> "$LOG"
    stop
    [ $code = 0 ] && break
  done
}
export VIEW_W=1920 VIEW_H=1080 UNPACED=1
export SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}'
run rest "$HOME_REF" - QUALITY=low,high
run cruiser "$HOME_REF" $HERE/staging.patch QUALITY=high
run cruiser-base-1 "$BASE" $HERE/staging.patch QUALITY=high
run cruiser-2 "$HOME_REF" $HERE/staging.patch QUALITY=high
run cruiser-base-2 "$BASE" $HERE/staging.patch QUALITY=high
echo "=== done $(date +%T)" >> "$LOG"
