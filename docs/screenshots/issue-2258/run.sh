#!/usr/bin/env bash
# The GPU run a step of #2258 owes on #1637, on the named GPU: one navy's yards on the tree before the
# step (BEFORE) against the built one (AFTER). Each drive on fresh servers, one at a time, headed in
# Edge, with nothing else on the machine (Windows, Git Bash):
#
#   base-{high,low}-{before,after}   frames.mjs near,play: the target's camera, side-on, Home, Close, Survey
#   yards-{high,low}-{before,after}  frames.mjs eight,side: each yard from 50 degrees and from 18
#   glare-{before,after}             lamps-out.mjs: all eight turned right round, at 18 degrees and at 10
#   palette-<name>                   base and yards at High on the built tree, in each colour-vision palette
#   clip-{before,after}              the camera passing the Bastion and the Foundry, 240 stills
#   time-{before,after}-{1,2}        gate 6's timing at High, unpaced and queued, the HUD's glass off
#                                    (issue-2280's time.mjs says why), the navy's own base in frame
#
#   NAVY=knights BEFORE=<sha> AFTER=<sha> bash docs/screenshots/issue-2258/run.sh [drive ...]
#
# It checks each tree out in turn, so run it from a clean tree on a branch, with both ports free; the
# trap puts the branch back. It writes to .dev-loop/2258/run-$NAVY, or OUT. AFTER is the branch it is run
# from unless it is set.
cd "$(git rev-parse --show-toplevel)" || exit 1
NAVY=${NAVY:?knights or directorate}
BEFORE=${BEFORE:?the commit before the step}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
AFTER=${AFTER:-$(git rev-parse HEAD)}
OUT=${OUT:-.dev-loop/2258/run-$NAVY}
STEPS=.dev-loop/2258/steps # copied out of the tree, so both trees run the same modules
LOG=$OUT/run.log
WANTED="$*"
DEV=
STAGED=
FAILED=0
case $NAVY in knights) CARD=3 ;; directorate) CARD=2 ;; *) echo "no navy $NAVY"; exit 1 ;; esac
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p "$OUT" "$STEPS"
cp docs/screenshots/issue-2258/{match.mjs,frames.mjs,lamps-out.mjs,staging.patch} \
  docs/screenshots/issue-2280/step-1/gpu/time.mjs tools/render-stack/capture.mjs \
  .claude/skills/run-game/scripts/drive.mjs "$STEPS/"
echo "start $(date +%T) $NAVY before $BEFORE after $AFTER" >> "$LOG"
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
  [ -n "$STAGED" ] && git apply -R "$STEPS/staging.patch"
  STAGED=
}
trap 'stop; unstage; git checkout -q "$HOME_REF"' EXIT
run() { # name, ref, STAGE or - for the game as it is, then the command; its frames go to $OUT/name
  local name=$1 ref=$2 stage=$3 try code; shift 3
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $name "* ]] || return
  local dir=$OUT/$name
  git checkout -q --detach "$ref" || { echo "!!! checkout $ref" >> "$LOG"; exit 1; }
  if [ "$stage" != - ]; then
    git apply "$STEPS/staging.patch" || { echo "!!! staging" >> "$LOG"; exit 1; }
    STAGED=1
  fi
  for try in 1 2; do # a drive that never joins its match is retried once
    rm -rf "${dir:?}"; mkdir -p "$dir"
    if [ "$stage" = - ]; then npm run dev > "$dir/dev.log" 2>&1 &
    else STAGE=$stage npm run dev > "$dir/dev.log" 2>&1 & fi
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
    run base-$q-$tree "$ref" beside QUALITY=$q \
      node "$STEPS/frames.mjs" $NAVY near,play "$OUT/base-$q-$tree"
    run yards-$q-$tree "$ref" yards QUALITY=$q \
      node "$STEPS/frames.mjs" $NAVY eight,side "$OUT/yards-$q-$tree"
  done
  run glare-$tree "$ref" yards PITCH=18,10 node "$STEPS/lamps-out.mjs" $NAVY "$OUT/glare-$tree"
  run clip-$tree "$ref" beside STILLS=240 node "$STEPS/frames.mjs" $NAVY clip "$OUT/clip-$tree"
done
for palette in deuteranopia protanopia tritanopia; do
  run palette-$palette "$AFTER" yards PALETTE=$palette \
    node "$STEPS/frames.mjs" $NAVY near,eight "$OUT/palette-$palette"
done
for r in 1 2; do
  for tree in before after; do
    ref=$BEFORE; [ $tree = after ] && ref=$AFTER
    run time-$tree-$r "$ref" - UNPACED=1 VIEW_W=1920 VIEW_H=1080 QUEUE_STEPS=60000 \
      node "$STEPS/drive.mjs" --headed --channel msedge --faction $CARD \
      --url 'http://localhost:5173/?map=ventfront-divide' --out "$OUT/time-$tree-$r" \
      --steps "$STEPS/time.mjs"
  done
done
echo "done $(date +%T)" >> "$LOG"
exit $FAILED
