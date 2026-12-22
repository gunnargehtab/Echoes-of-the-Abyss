#!/usr/bin/env bash
# The GPU run #2216 owes on #1637, on the named GPU: the light on and around a hull, the
# tree before it (BEFORE) against the merged one (AFTER). Each drive on fresh servers, one at
# a time, headed in Edge, with nothing else on the machine (Windows, Git Bash):
#
#   frames-{before,after}      frames.mjs: the seven cameras at Low, then at High
#   frames-before-b            the same at Low alone, the floor of the Low comparison
#   {deep,turned}-{before,after}  the two staged fleets, at High
#   {frames,turned}-unshaded   the merged tree with HULL_SHADOW.LEFT at 1, so no own shadow
#                              darkens: what the shadow and the old disc are read against
#   guard-{over,grow}-{main,deep,turned}  HULL_SHADOW.OVERHEAD_M or GROW_M taken off in the
#                              shader alone, against the frames above and frames-again
#   palette-<name>             the promotion's three palettes, at the vents and beside them
#   held, moving               issue-2154's held.mjs: two shots 20 s apart, motion off and on
#   clip                       clip.mjs on the merged tree, recorded into OUT/clip
#   {crater,vent}-{before,after}-{1,2}  gate 6's timing at High, unpaced and queued: the
#                              crater by issue-1845's frames.mjs, Ventfront by capture.mjs
#
#   bash docs/screenshots/issue-2216/gpu/run.sh [drive ...]   every drive, or those named
#
# It checks each tree out in turn, so run it from a clean tree on a branch, with both ports
# free; the trap puts the branch back. It writes to .dev-loop/2216/run, or OUT.
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2216/run}
BEFORE=${BEFORE:-b094d667f}
AFTER=${AFTER:-ff7ff25a3}
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
MAP=packages/backend/src/sim/maps/freeWaterSlice.ts
TUNING=packages/shared/src/constants.ts
SHADER=packages/frontend/src/game/groundShadows.ts
STEPS=.dev-loop/2216/steps # copied out of the tree, three deep as the modules' imports expect
LOG=$OUT/run.log
WANTED="$*"
DEV=
FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p "$OUT" "$STEPS"
cp docs/screenshots/issue-2216/{frames.mjs,staging-deep.patch,staging-turned.patch} "$STEPS/"
cp docs/screenshots/issue-1845/frames.mjs "$STEPS/crater.mjs"
cp tools/render-stack/capture.mjs docs/screenshots/issue-2216/gpu/clip.mjs docs/screenshots/issue-2154/held.mjs "$STEPS/"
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
trap 'stop; git checkout -q -- $MAP $TUNING $SHADER; git checkout -q "$HOME_REF"' EXIT
run() { # name, ref, patch or -, steps module, URL query, then env for the drive
  local name=$1 ref=$2 patch=$3 steps=$4 query=$5 try code; shift 5
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $name "* ]] || return
  git checkout -q -- $MAP $TUNING $SHADER && git checkout -q --detach "$ref" || { echo "!!! checkout $ref" >> "$LOG"; exit 1; }
  [ "$patch" = - ] || git apply "$STEPS/$patch" || { echo "!!! patch $patch" >> "$LOG"; exit 1; }
  if [[ $name == *-unshaded ]]; then
    sed -i 's/^    LEFT: \[0\.45, 0\.6\],$/    LEFT: [1, 1],/' $TUNING
    git diff --quiet -- $TUNING && { echo "!!! shadow not off" >> "$LOG"; exit 1; }
  fi
  # A limit is taken off in the shader alone, so the plan's own field does not move.
  case $name in
    guard-over-*) sed -i 's/glsl(SPEC.OVERHEAD_M)/glsl(400000)/' $SHADER ;;
    guard-grow-*) sed -i 's/glsl(SPEC.GROW_M)/glsl(5000)/' $SHADER ;;
  esac
  [[ $name != guard-* ]] || ! git diff --quiet -- $SHADER || { echo "!!! limit not off" >> "$LOG"; exit 1; }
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
  git checkout -q -- $MAP $TUNING $SHADER
}
export VIEW_W=1920 VIEW_H=1080
export SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true,"graphicsQuality":"low"}'
study=study=free-water
run frames-before "$BEFORE" - frames.mjs $study QUALITY=low,high
run frames-after "$AFTER" - frames.mjs $study QUALITY=low,high
run frames-before-b "$BEFORE" - frames.mjs $study QUALITY=low
for s in deep turned; do
  run $s-before "$BEFORE" staging-$s.patch frames.mjs $study QUALITY=high STAGING=$s
  run $s-after "$AFTER" staging-$s.patch frames.mjs $study QUALITY=high STAGING=$s
done
run frames-unshaded "$AFTER" - frames.mjs $study QUALITY=high
run turned-unshaded "$AFTER" staging-turned.patch frames.mjs $study QUALITY=high STAGING=turned
run frames-again "$AFTER" - frames.mjs $study QUALITY=high
for g in over grow; do
  run guard-$g-main "$AFTER" - frames.mjs $study QUALITY=high
  for s in deep turned; do
    run guard-$g-$s "$AFTER" staging-$s.patch frames.mjs $study QUALITY=high STAGING=$s
  done
done
for p in deuteranopia protanopia tritanopia; do
  run palette-$p "$AFTER" - frames.mjs $study QUALITY=high FRAMES=vent-close,vent-side \
    SETTINGS_JSON="{\"reducedMotion\":true,\"reducedMotionChosen\":true,\"graphicsQuality\":\"high\",\"palette\":\"$p\"}"
done
for m in held:true moving:false; do
  run ${m%:*} "$AFTER" - held.mjs $study \
    SETTINGS_JSON="{\"reducedMotion\":${m#*:},\"reducedMotionChosen\":true,\"graphicsQuality\":\"high\"}"
done
run clip "$AFTER" - clip.mjs $study RECORD_VIDEO="$OUT/clip" \
  SETTINGS_JSON='{"reducedMotion":false,"reducedMotionChosen":true,"graphicsQuality":"high"}'
export UNPACED=1 SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true,"graphicsQuality":"high"}'
for r in 1 2; do
  run crater-before-$r "$BEFORE" - crater.mjs $study QUALITY=high QUEUE_STEPS=24000
  run crater-after-$r "$AFTER" - crater.mjs $study QUALITY=high QUEUE_STEPS=24000
  run vent-before-$r "$BEFORE" - capture.mjs map=ventfront-divide QUEUE_STEPS=24000
  run vent-after-$r "$AFTER" - capture.mjs map=ventfront-divide QUEUE_STEPS=24000
done
echo "done $(date +%T)" >> "$LOG"
exit $FAILED
