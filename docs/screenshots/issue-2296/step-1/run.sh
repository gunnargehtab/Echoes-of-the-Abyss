#!/usr/bin/env bash
# The GPU run #2296's steps owe on #1637, on the named GPU: the Consortium in working yellow, the
# tree before a step (BEFORE) against the built one (AFTER). Each drive on fresh servers, one at a
# time, headed in Edge, with nothing else on the machine (Windows, Git Bash):
#
#   target-{before,after}              frames.mjs: the target's cameras, one in deep water
#   yards-{high,low}-{before,after}    the same module's yards, and their target's camera
#   roster-{high,low}-{before,after}   the same module's twenty hulls, eleven places
#   side-{before,after}                the roster at High, side-on from 18 degrees, for glare
#   silent-side-{before,after}         the same frames, every hull silent (step 3)
#   yards-side-{before,after}          the yards at High from 18 degrees, at rest (step 3)
#   glass-{before,after}               ../lamps-out.mjs, all 28 models turned right round at 18 degrees
#                                      and at 10, the lowest a player gets: what the lamps' own glass
#                                      mirrors, their light out (step 3)
#   quiet-{before,after}               a Derrick at rest, then silent, beside a Gantry
#   silent-{high,low}-{before,after}   the twenty hulls again, every one silent (step 2)
#   silent-fleet-{before,after}        Home, Close and Survey, HUD on, the opening fleet silent
#   fleet-{high,low}-{before,after}    Home, Close and Survey, HUD on, nothing staged
#   far-{before,after}                 issue-2280's far.mjs: a slow slide at 900 m and 1,800, for shimmer
#   clip, hush                         a swing on the built tree, and one in which two hulls go
#                                      silent (step 2), 240 stills each
#   time-{before,after}-{1,2}          gate 6's timing at High, unpaced and queued, the HUD's
#                                      glass off (issue-2280's time.mjs says why)
#
#   bash docs/screenshots/issue-2296/step-1/run.sh [drive ...]   every drive, or those named
#
# It checks each tree out in turn, so run it from a clean tree on a branch, with both ports
# free; the trap puts the branch back. It writes to .dev-loop/2296/run, or OUT. AFTER is the
# branch it is run from unless it is set. The run of 24 December 2026 set the merge, 31b2634ea.
# Steps 2 and 3 ask for some of the drives, each between its own two trees (../step-2/README.md,
# ../step-3/README.md).
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2296/run}
BEFORE=${BEFORE:-088505a39}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
AFTER=${AFTER:-$(git rev-parse HEAD)}
STEPS=.dev-loop/2296/steps # copied out of the tree, so both trees run the same modules
LOG=$OUT/run.log
WANTED="$*"
DEV=
STAGED=
FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p "$OUT" "$STEPS"
cp docs/screenshots/issue-2296/step-1/{frames.mjs,staging.patch} docs/screenshots/issue-2296/lamps-out.mjs \
  docs/screenshots/issue-2280/step-1/gpu/{far,time}.mjs tools/render-stack/capture.mjs \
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
unstage() {
  [ -n "$STAGED" ] && git apply -R "$STEPS/$STAGED"
  STAGED=
}
trap 'stop; unstage; git checkout -q "$HOME_REF"' EXIT
run() { # name, ref, staging patch or -, then the command; its frames go to $dir
  local name=$1 ref=$2 patch=$3 try code; shift 3
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $name "* ]] || return
  local dir=$OUT/$name
  git checkout -q --detach "$ref" || { echo "!!! checkout $ref" >> "$LOG"; exit 1; }
  if [ "$patch" != - ]; then
    git apply "$STEPS/$patch" || { echo "!!! $patch" >> "$LOG"; exit 1; }
    STAGED=$patch
  fi
  for try in 1 2; do # a drive that never joins its match is retried once
    rm -rf "${dir:?}"; mkdir -p "$dir"
    npm run dev > "$dir/dev.log" 2>&1 &
    DEV=$!
    for _ in $(seq 1 120); do
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
        [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
      sleep 1
    done
    env HEADED=1 CHANNEL=msedge "$@" > "$dir/drive.log" 2>&1
    code=$?
    echo "$name try $try at $(git rev-parse --short HEAD) exit $code $(date +%T)" | tee -a "$LOG"
    stop
    [ $code = 0 ] && break
    cp "$dir/drive.log" "$OUT/$name-failed-$try.log" # the retry clears the folder
  done
  unstage
  [ $code = 0 ] || FAILED=1
}
export STAGE=roster # what staging.patch stands in the water, read by the servers
for tree in before after; do
  ref=$BEFORE; [ $tree = after ] && ref=$AFTER
  for q in high low; do
    run fleet-$q-$tree "$ref" - QUALITY=$q node "$STEPS/frames.mjs" fleet "$OUT/fleet-$q-$tree"
    run roster-$q-$tree "$ref" staging.patch QUALITY=$q \
      node "$STEPS/frames.mjs" roster "$OUT/roster-$q-$tree"
    run yards-$q-$tree "$ref" staging.patch QUALITY=$q \
      node "$STEPS/frames.mjs" yards "$OUT/yards-$q-$tree"
  done
  run side-$tree "$ref" staging.patch YAW=0 PITCH=18 \
    node "$STEPS/frames.mjs" roster "$OUT/side-$tree"
  run silent-side-$tree "$ref" staging.patch YAW=0 PITCH=18 \
    node "$STEPS/frames.mjs" silent "$OUT/silent-side-$tree"
  run yards-side-$tree "$ref" staging.patch YAW=0 PITCH=18 \
    node "$STEPS/frames.mjs" yards "$OUT/yards-side-$tree"
  run glass-$tree "$ref" staging.patch GLASS=1 PITCH=18,10 \
    node "$STEPS/lamps-out.mjs" "$OUT/glass-$tree" all
  STAGE= run target-$tree "$ref" staging.patch node "$STEPS/frames.mjs" target "$OUT/target-$tree"
  run quiet-$tree "$ref" staging.patch node "$STEPS/frames.mjs" quiet "$OUT/quiet-$tree"
  for q in high low; do
    run silent-$q-$tree "$ref" staging.patch QUALITY=$q \
      node "$STEPS/frames.mjs" silent "$OUT/silent-$q-$tree"
  done
  run silent-fleet-$tree "$ref" - SILENT=1 node "$STEPS/frames.mjs" fleet "$OUT/silent-fleet-$tree"
  run far-$tree "$ref" staging.patch VIEW_W=1920 VIEW_H=1080 REDUCED_MOTION=1 \
    node "$STEPS/drive.mjs" --headed --channel msedge --faction 0 \
    --url 'http://localhost:5173/?map=ventfront-divide' --out "$OUT/far-$tree" \
    --steps "$STEPS/far.mjs"
done
for swing in clip hush; do
  run $swing "$AFTER" staging.patch STILLS=240 node "$STEPS/frames.mjs" $swing "$OUT/$swing"
done
timed() { # name, ref, then env for the drive
  local name=$1 ref=$2; shift 2
  run "$name" "$ref" - UNPACED=1 VIEW_W=1920 VIEW_H=1080 "$@" \
    node "$STEPS/drive.mjs" --headed --channel msedge --faction 0 \
    --url 'http://localhost:5173/?map=ventfront-divide' --out "$OUT/$name" \
    --steps "$STEPS/time.mjs"
}
for r in 1 2; do
  timed time-before-$r "$BEFORE" QUEUE_STEPS=60000
  timed time-after-$r "$AFTER" QUEUE_STEPS=60000
done
echo "done $(date +%T)" >> "$LOG"
exit $FAILED
