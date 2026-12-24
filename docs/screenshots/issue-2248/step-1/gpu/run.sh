#!/usr/bin/env bash
# The GPU run #2253 owes on #1637, on the named GPU: the Directorate's finish, the tree before
# it (BEFORE) against the merged one (AFTER). Each drive on fresh servers, one at a time,
# headed in Edge, with nothing else on the machine (Windows, Git Bash):
#
#   fleet-{low,high}-{before,after}    ../frames.mjs: Home, Close and Survey, HUD on
#   roster-{low,high}-{before,after}   the same module's fourteen hulls, over ../roster.patch,
#                                      from above and from low and side-on
#   target-{before,after}              ../../capture.mjs: the target's four cameras, one of
#                                      them in deep water, over pair.patch
#   sheen-{before,after}               sheen.mjs: three hulls side-on, from three pitches
#   lamps-out-{before,after}           ../../step-3/lamps-out.mjs: what still burns with every lamp
#                                      out, right round each hull, over ../../step-3/staging.patch
#   reactor-{before,after}             ../../step-3/capture.mjs: the Bio-reactor, side-on and above
#   satin-{before,after}               the same module's other sets: the picked frames' cameras, all
#                                      fourteen hulls, and the camera passing the Succentor abeam
#   lips-{before,after}                its #2318 set: the Dredge's scoop and the Succentor's lip from low
#   glass-{before,after}               lamps-out again with GLASS=1, over the eight structures too: what
#                                      the lamps' own glass mirrors with their light out (#2329)
#   silent-{high,low}-{before,after}   ../../step-3/capture.mjs's #2329 sets: the same glass at rest, on
#                                      the structures and on the hulls running silent, from low and above
#   clip                               the swing on the merged tree, 240 stills
#   time-{before,after}-{1,2}          gate 6's timing at High, unpaced and queued, the HUD's
#                                      glass off (time.mjs says why)
#
#   bash docs/screenshots/issue-2248/step-1/gpu/run.sh [drive ...]   every drive, or those named
#
# It checks each tree out in turn, so run it from a clean tree on a branch, with both ports
# free; the trap puts the branch back. It writes to .dev-loop/2248/run, or OUT.
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2248/run}
BEFORE=${BEFORE:-8bb1e788d}
AFTER=${AFTER:-d31d9dfeb}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
STEPS=.dev-loop/2248/steps # copied out of the tree, so both trees run the same modules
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
here=docs/screenshots/issue-2248
cp $here/capture.mjs "$STEPS/target.mjs"
cp $here/step-1/{frames.mjs,roster.patch,gpu/{pair.patch,sheen.mjs,time.mjs}} tools/render-stack/capture.mjs \
  .claude/skills/run-game/scripts/drive.mjs "$STEPS/"
cp $here/step-3/{lamps-out.mjs,yards.mjs,staging.patch} "$STEPS/"
cp $here/step-3/capture.mjs "$STEPS/satin.mjs"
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
for tree in before after; do
  ref=$BEFORE; [ $tree = after ] && ref=$AFTER
  for q in high low; do
    run fleet-$q-$tree "$ref" - QUALITY=$q node "$STEPS/frames.mjs" fleet "$OUT/fleet-$q-$tree"
    run roster-$q-$tree "$ref" roster.patch QUALITY=$q SIDE=1 \
      node "$STEPS/frames.mjs" roster "$OUT/roster-$q-$tree" 4 1 2 3
  done
  run target-$tree "$ref" pair.patch node "$STEPS/target.mjs" "$OUT/target-$tree"
  run sheen-$tree "$ref" roster.patch VIEW_W=1920 VIEW_H=1080 REDUCED_MOTION=1 \
    node "$STEPS/drive.mjs" --headed --channel msedge --faction 2 \
    --url 'http://localhost:5173/?map=ventfront-divide' --out "$OUT/sheen-$tree" \
    --steps "$STEPS/sheen.mjs"
  run lamps-out-$tree "$ref" staging.patch node "$STEPS/lamps-out.mjs"
  STAGE=reactor run reactor-$tree "$ref" staging.patch node "$STEPS/satin.mjs" "$OUT/reactor-$tree" reactor
  run satin-$tree "$ref" staging.patch node "$STEPS/satin.mjs" "$OUT/satin-$tree" target fleet swing
  run lips-$tree "$ref" staging.patch node "$STEPS/satin.mjs" "$OUT/lips-$tree" lips pass
  STAGE=yards GLASS=1 PITCH=12,18 run glass-$tree "$ref" staging.patch node "$STEPS/lamps-out.mjs" all
  for q in high low; do
    STAGE=yards run silent-$q-$tree "$ref" staging.patch QUALITY=$q \
      node "$STEPS/satin.mjs" "$OUT/silent-$q-$tree" lips yards silent pass play
  done
done
run clip "$AFTER" roster.patch STILLS=240 node "$STEPS/frames.mjs" clip "$OUT/clip"
timed() { # name, ref, then env for the drive
  local name=$1 ref=$2; shift 2
  run "$name" "$ref" - UNPACED=1 VIEW_W=1920 VIEW_H=1080 "$@" \
    node "$STEPS/drive.mjs" --headed --channel msedge --faction 2 \
    --url 'http://localhost:5173/?map=ventfront-divide' --out "$OUT/$name" \
    --steps "$STEPS/time.mjs"
}
for r in 1 2; do
  timed time-before-$r "$BEFORE" QUEUE_STEPS=60000
  timed time-after-$r "$AFTER" QUEUE_STEPS=60000
done
echo "done $(date +%T)" >> "$LOG"
exit $FAILED
