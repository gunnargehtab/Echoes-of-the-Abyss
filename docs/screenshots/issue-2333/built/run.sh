#!/usr/bin/env bash
# The GPU run #2333 and #2374 owe on #1637, on the named GPU: the tree before both (BEFORE) against the
# built one (AFTER). Each drive on fresh servers, one at a time, headed in Edge, with nothing else on the
# machine (Windows, Git Bash):
#
#   lamps-<navy>-{high,low}-{before,after}  silent.mjs: two ships silent and at rest, and four yards (#2333)
#   play-<navy>-{before,after}              play.mjs: Home, Close and Survey, HUD on, every hull silent (#2333)
#   pass-{before,after}                     play.mjs: the camera passes the silent Responsory, 240 stills (#2333)
#   glass-<navy>-after                      lamps-out.mjs: all 28 models of the navy turned right round at 18
#                                           degrees and at 10, the lowest a player gets, every light out (#2333)
#   wall-{high,low}-{before,after}          wall.mjs: the wall at six cameras (#2374)
#   clip-{before,after}                     wall.mjs: the camera backs out over the edge and comes down, 240
#                                           stills (#2374)
#   time-{before,after}-{1,2}               gate 6's timing at High, unpaced and queued, the HUD's glass off
#                                           (issue-2280's time.mjs says why): the composite compares one number
#                                           more a pixel (#2374)
#
# The count before is ../README.md's, in software, which read #2329's within a pixel of the GPU.
#
#   BEFORE=<sha> AFTER=<sha> bash docs/screenshots/issue-2333/built/run.sh [drive ...]
#
# It checks each tree out in turn, so run it from a clean tree on a branch, with both ports free; the trap
# puts the branch back. It writes to .dev-loop/2333/run, or OUT. AFTER is the branch it is run from unless it
# is set. `HEADED= CHANNEL=` draws in software, on Linux too, which tests the script and accepts nothing.
cd "$(git rev-parse --show-toplevel)" || exit 1
BEFORE=${BEFORE:-c27021d10}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
AFTER=${AFTER:-$(git rev-parse HEAD)}
OUT=${OUT:-.dev-loop/2333/run}
STEPS=.dev-loop/2333/steps # copied out of the tree, so both trees run the same modules
LOG=$OUT/run.log
WANTED="$*"
DEV=
STAGED=
FAILED=0
export HEADED=${HEADED-1} CHANNEL=${CHANNEL-msedge}
WINDOWS=$(command -v taskkill)
[ -n "$WINDOWS" ] && export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() {
  if [ -n "$WINDOWS" ]; then
    netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u
  else lsof -ti:3000 -ti:5173 -sTCP:LISTEN | sort -u; fi
}
end() { # a process and all it started
  if [ -n "$WINDOWS" ]; then taskkill //PID "$1" //T //F > /dev/null 2>&1
  else kill -TERM -- "-$(ps -o pgid= -p "$1" | tr -d ' ')" 2> /dev/null; fi
}
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p "$OUT" "$STEPS"/issue-{2258,2333/built,2374}
cp docs/screenshots/issue-2258/match.mjs "$STEPS/issue-2258/"
cp docs/screenshots/issue-2333/{lamps-out.mjs,silent.mjs,staged.mjs,staging.patch} "$STEPS/issue-2333/"
cp docs/screenshots/issue-2333/built/play.mjs "$STEPS/issue-2333/built/"
cp docs/screenshots/issue-2374/wall.mjs "$STEPS/issue-2374/"
cp docs/screenshots/issue-2280/step-1/gpu/time.mjs tools/render-stack/capture.mjs \
  .claude/skills/run-game/scripts/drive.mjs "$STEPS/"
echo "start $(date +%T) before $BEFORE after $AFTER" >> "$LOG"
stop() { # only the servers this script started: both ports were free before it
  [ -n "$DEV" ] || return
  if [ -n "$WINDOWS" ]; then end "$(cat /proc/$DEV/winpid 2> /dev/null)"; else end "$DEV"; fi
  for _ in $(seq 1 30); do
    [ -z "$(held)" ] && break
    for pid in $(held); do end "$pid"; done
    sleep 1
  done
  DEV=
}
unstage() {
  [ -n "$STAGED" ] && git apply -R "$STEPS/issue-2333/staging.patch"
  STAGED=
}
trap 'stop; unstage; git checkout -q "$HOME_REF"' EXIT
run() { # name, ref, roster or - for the game as it is, then the command; its frames go to $OUT/name
  local name=$1 ref=$2 stage=$3 try code; shift 3
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $name "* ]] || return
  local dir=$OUT/$name
  git checkout -q --detach "$ref" || { echo "!!! checkout $ref" >> "$LOG"; exit 1; }
  if [ "$stage" != - ]; then
    git apply "$STEPS/issue-2333/staging.patch" || { echo "!!! staging" >> "$LOG"; exit 1; }
    STAGED=1
  fi
  for try in 1 2; do # a drive that never joins its match is retried once
    rm -rf "${dir:?}"; mkdir -p "$dir"
    [ -n "$WINDOWS" ] || set -m # on Linux a job gets a group of its own, so that all of it can be ended
    if [ "$stage" = - ]; then npm run dev > "$dir/dev.log" 2>&1 &
    else STAGE=$stage npm run dev > "$dir/dev.log" 2>&1 & fi
    DEV=$!
    set +m
    for _ in $(seq 1 120); do
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
        [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
      sleep 1
    done
    env "$@" > "$dir/drive.log" 2>&1
    code=$?
    echo "$name try $try at $(git rev-parse --short HEAD) exit $code $(date +%T)" | tee -a "$LOG"
    stop
    [ $code = 0 ] && break
    cp "$dir/drive.log" "$OUT/$name-failed-$try.log" # the retry clears the folder
  done
  unstage
  [ $code = 0 ] || FAILED=1
}
KNIGHTS="Responsory:18/10 Cruiser:18/-5 VentTap:18/350 Foundry:18/40"
COMMUNE="VentTap:18/10 Slipway:18/20"
for tree in before after; do
  ref=$BEFORE; [ $tree = after ] && ref=$AFTER
  for navy in knights commune; do
    views=$KNIGHTS; [ $navy = commune ] && views=$COMMUNE
    for q in high low; do
      # shellcheck disable=SC2086 # each view is an argument
      run lamps-$navy-$q-$tree "$ref" roster QUALITY=$q \
        node "$STEPS/issue-2333/silent.mjs" $navy "$OUT/lamps-$navy-$q-$tree" $views
    done
    run play-$navy-$tree "$ref" roster \
      node "$STEPS/issue-2333/built/play.mjs" $navy "$OUT/play-$navy-$tree"
  done
  run pass-$tree "$ref" roster STILLS=240 \
    node "$STEPS/issue-2333/built/play.mjs" knights "$OUT/pass-$tree" pass
  for q in high low; do
    run wall-$q-$tree "$ref" - QUALITY=$q \
      node "$STEPS/issue-2374/wall.mjs" built "$OUT/wall-$q-$tree"
  done
  run clip-$tree "$ref" - STILLS=240 node "$STEPS/issue-2374/wall.mjs" built "$OUT/clip-$tree" clip
done
for navy in knights commune; do
  run glass-$navy-after "$AFTER" roster PITCH=18,10 \
    node "$STEPS/issue-2333/lamps-out.mjs" $navy "$OUT/glass-$navy-after"
done
for r in 1 2; do
  for tree in before after; do
    ref=$BEFORE; [ $tree = after ] && ref=$AFTER
    run time-$tree-$r "$ref" - UNPACED=1 VIEW_W=1920 VIEW_H=1080 QUEUE_STEPS=60000 \
      node "$STEPS/drive.mjs" --headed --channel msedge --faction 3 \
      --url 'http://localhost:5173/?map=ventfront-divide' --out "$OUT/time-$tree-$r" \
      --steps "$STEPS/time.mjs"
  done
done
echo "done $(date +%T)" >> "$LOG"
exit $FAILED
