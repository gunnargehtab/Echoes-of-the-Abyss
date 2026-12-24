#!/usr/bin/env bash
# The last of the GPU run #2182 owes on #1637, on the named GPU: `main` just before the glass
# (BEFORE) against the merge that brought it (AFTER). Each drive on fresh servers, one at a
# time, headed in Edge, with nothing else on the machine (Windows, Git Bash):
#
#   {low,high}-{before,after}-{0..3}  accept.mjs for each navy; Low with the bare control
#   low-again-0                       a second take of BEFORE, the control's floor
#   clip                              clip.mjs on the merged tree, High
#   time-{before,after}-{1,2}         gate 6's timing at High, unpaced and queued
#   paced-{before,after}              the same paced, for the frame interval
#   paced-low                         the merged tree paced at Low
#   split, split-paced                split.mjs: what each part of the glass costs
#   bend, bend-paced, bend-low        bend.mjs: what a cheaper bend would cost
#
#   bash docs/screenshots/issue-2182/gpu/accept.sh [drive ...]   every drive, or those named
#
# The strip and the ladder, the run's other two pieces, are run.sh's. It checks each tree out
# in turn, so run it from a clean tree on a branch, with both ports free; the trap puts the
# branch back. It writes to .dev-loop/2182/accept, or OUT.
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2182/accept}
BEFORE=${BEFORE:-9b57c5d94}
AFTER=${AFTER:-8607a9ff7}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
STEPS=.dev-loop/2182/steps # copied out of the tree, so both trees run the same modules
LOG=$OUT/run.log
WANTED="$*"
DEV=
FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p "$OUT" "$STEPS"
cp docs/screenshots/issue-2182/gpu/{hold,accept,time,clip,split,bend}.mjs tools/render-stack/capture.mjs \
  .claude/skills/run-game/scripts/drive.mjs "$STEPS/"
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
run() { # name, ref, navy, steps module, then env for the drive
  local name=$1 ref=$2 navy=$3 steps=$4 try code; shift 4
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $name "* ]] || return
  local dir=$OUT/$name
  git checkout -q --detach "$ref" || { echo "!!! checkout $ref" >> "$LOG"; exit 1; }
  for try in 1 2; do # a drive that never joins its match is retried once
    rm -rf "${dir:?}"; mkdir -p "$dir"
    npm run dev > "$dir/dev.log" 2>&1 &
    DEV=$!
    for _ in $(seq 1 120); do
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
        [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
      sleep 1
    done
    env CROPS="$dir" "$@" node "$STEPS/drive.mjs" --headed --channel msedge --faction "$navy" \
      --url 'http://localhost:5173/?map=ventfront-divide' --out "$dir" \
      --steps "$STEPS/$steps" > "$dir/drive.log" 2>&1
    code=$?
    echo "$name try $try at $(git rev-parse --short HEAD) exit $code $(date +%T)," \
      "$(grep -E '^console errors' "$dir/drive.log")" | tee -a "$LOG"
    stop
    [ $code = 0 ] && break
    cp "$dir/drive.log" "$OUT/$name-failed-$try.log" # the retry clears the folder
  done
  [ $code = 0 ] || FAILED=1
}
settings() { echo "{\"reducedMotion\":$2,\"reducedMotionChosen\":true,\"graphicsQuality\":\"$1\"}"; }
export VIEW_W=1920 VIEW_H=1080 QUEUE_STEPS=60000 SETTINGS_JSON
for q in low high; do
  SETTINGS_JSON=$(settings $q true)
  bare=0; [ $q = low ] && bare=1
  for navy in 0 1 2 3; do
    run $q-before-$navy "$BEFORE" $navy accept.mjs BARE=$bare
    run $q-after-$navy "$AFTER" $navy accept.mjs BARE=$bare
  done
done
SETTINGS_JSON=$(settings low true)
run low-again-0 "$BEFORE" 0 accept.mjs BARE=1
SETTINGS_JSON=$(settings high false)
run clip "$AFTER" 0 clip.mjs
SETTINGS_JSON=$(settings high true)
for r in 1 2; do
  run time-before-$r "$BEFORE" 0 time.mjs UNPACED=1
  run time-after-$r "$AFTER" 0 time.mjs UNPACED=1
done
run paced-before "$BEFORE" 0 time.mjs QUEUE_STEPS=100000
run paced-after "$AFTER" 0 time.mjs QUEUE_STEPS=100000
run split "$AFTER" 0 split.mjs UNPACED=1
run split-paced "$AFTER" 0 split.mjs
run bend "$AFTER" 0 bend.mjs UNPACED=1
run bend-paced "$AFTER" 0 bend.mjs
SETTINGS_JSON=$(settings low true)
run paced-low "$AFTER" 0 time.mjs QUEUE_STEPS=100000
run bend-low "$AFTER" 0 bend.mjs
echo "done $(date +%T)" >> "$LOG"
exit $FAILED
