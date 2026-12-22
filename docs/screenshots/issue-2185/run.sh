#!/usr/bin/env bash
# #2185's frames on the named GPU: a hull in its own beam
# (docs/art-direction.md, "A hull stands in its own beam").
#
#   bash docs/screenshots/issue-2185/run.sh [drive ...]     every drive, or those named
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2185/gpu}
BASE=${BASE:-73599196}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
STAGED="packages/backend/src/sim/maps/freeWaterSlice.ts packages/backend/src/rooms/MatchRoom.ts"
SHARED=packages/shared/src/constants.ts
LOG=$OUT/run.log
DEV=
FAILED=0
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
# The module and the patch, copied out of the tree: a checkout cannot move them.
mkdir -p "$OUT" && cp docs/screenshots/issue-1845/staging.patch docs/screenshots/issue-2185/knights.patch "$OUT/"
# issue-1845's module, with two cameras on a bow before its four, and the clip still Home to Close.
sed "s/^const POSES = \\[/&\n  ['bow', 470, 1875, 230, -60, 14, 300],\n  ['bow-two', 700, 2125, 230, -60, 14, 300],/; s/\[POSES\[0\], POSES\[1\]\]/[POSES[2], POSES[3]]/" \
  docs/screenshots/issue-1845/frames.mjs > "$OUT/frames.mjs"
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
trap 'stop; git checkout -q -- $STAGED $SHARED; git checkout -q "$HOME_REF"' EXIT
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
  git checkout -q -- $STAGED $SHARED && git checkout -q "$ref" || { echo "!!! checkout $ref" >> "$LOG"; exit 1; }
  [ "$patch" = - ] || git apply "$patch" || { echo "!!! patch" >> "$LOG"; exit 1; }
  if [ -n "$FITTING" ]; then # the other reading of the lamp's housing, never committed
    sed -i "s/    FITTING_M: 2,/    FITTING_M: $FITTING,/" $SHARED
    grep -q "FITTING_M: $FITTING," $SHARED || { echo "!!! fitting" >> "$LOG"; exit 1; }
  fi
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
want() { [ -z "$WANTED" ] || [[ " $WANTED " == *" $1 "* ]]; }
WANTED="$*"
C="$OUT/staging.patch" K="$OUT/knights.patch"
want cruiser-before && run cruiser-before "$BASE" "$C" QUALITY=high
want cruiser && run cruiser "$HOME_REF" "$C" QUALITY=high
want knights-before && run knights-before "$BASE" "$K" QUALITY=high
want knights && run knights "$HOME_REF" "$K" QUALITY=high
want cruiser-8 && FITTING=8 run cruiser-8 "$HOME_REF" "$C" QUALITY=high
want knights-8 && FITTING=8 run knights-8 "$HOME_REF" "$K" QUALITY=high
# On the owner's 2 m: Low against main with main twice for the noise, the timing run's
# two drives of each tree in turn, the Knights on this branch, and a clip.
MAIN=${MAIN:-456b886e}
LOW="QUALITY=low FRAMES=home,close,survey"
want low-main-a && run low-main-a "$MAIN" - $LOW
want low-main-b && run low-main-b "$MAIN" - $LOW
want low && run low "$HOME_REF" - $LOW
want low-main-c && run low-main-c "$MAIN" - $LOW
want low-main-d && run low-main-d "$MAIN" - $LOW
want low-b && run low-b "$HOME_REF" - $LOW
# The snow sinks for the frame or two before reduced motion reaches it, so its specks
# stand at one of two heights from boot to boot. With the snow off nothing is left to.
CLEAR='SETTINGS_JSON={"reducedMotion":true,"reducedMotionChosen":true,"waterDensity":0}'
want clear-main-a && run clear-main-a "$MAIN" - $LOW "$CLEAR"
want clear-main-b && run clear-main-b "$MAIN" - $LOW "$CLEAR"
want clear && run clear "$HOME_REF" - $LOW "$CLEAR"
want time-main-a && run time-main-a "$MAIN" "$C" QUALITY=high
want time-a && run time-a "$HOME_REF" "$C" QUALITY=high
want time-main-b && run time-main-b "$MAIN" "$C" QUALITY=high
want time-b && run time-b "$HOME_REF" "$C" QUALITY=high
want time-knights && run time-knights "$HOME_REF" "$K" QUALITY=high
want rest && run rest "$HOME_REF" - QUALITY=high
want clip && run clip "$HOME_REF" "$C" UNPACED=0 CLIP=1 RECORD_VIDEO="$OUT/clip"
echo "=== done $(date +%T)" >> "$LOG"
exit $FAILED
