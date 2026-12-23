#!/usr/bin/env bash
# The promotion run of #2247's look, on the named GPU, on the tree as it is checked out. Each
# drive on fresh servers, one at a time, headed in Edge (Windows, Git Bash):
#
#   base-{1,2}        issue-2227's frames.mjs at four cameras, High: the frames the rest are
#                     read against, and the floor between two takes
#   palette-<name>    the same in the three colour-vision palettes
#   held, moving      held.mjs: two shots 20 s apart, motion off and on
#   guard-<number>    one number taken off in constants.ts, to see whether a frame shows it
#
#   bash docs/screenshots/issue-2247/promotion.sh [drive ...]   every drive, or those named
#
# Both ports must be free and constants.ts committed: a guard edits it and puts it back. It
# writes to .dev-loop/2247/spec, or OUT.
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2247/spec}
TUNING=packages/shared/src/constants.ts
STEPS=.dev-loop/2247/steps
LOG=$OUT/run.log
WANTED="$*"
DEV=
FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
git diff --quiet HEAD -- $TUNING || { echo "constants.ts is not committed"; exit 1; }
mkdir -p "$OUT" "$STEPS"
cp docs/screenshots/issue-2227/frames.mjs docs/screenshots/issue-2247/held.mjs "$STEPS/"
cp $TUNING "$OUT/constants.kept"
echo "start $(date +%T) at $(git rev-parse --short HEAD)" >> "$LOG"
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
restore() { # the source, and the build of it that `npm run dev` made from the edit
  cmp -s "$OUT/constants.kept" $TUNING && return
  cp "$OUT/constants.kept" $TUNING && npm run build:shared > /dev/null 2>&1
}
trap 'stop; restore' EXIT
run() { # name, steps module, sed for constants.ts or -, then env for the drive
  local name=$1 steps=$2 edit=$3 try code; shift 3
  [ -z "$WANTED" ] || [[ " $WANTED " == *" $name "* ]] || return
  if [ "$edit" != - ]; then
    sed -i "/^  RIDGE: {/,/^    EDGE_M:/ $edit" $TUNING
    cmp -s "$OUT/constants.kept" $TUNING && { echo "!!! $name changed nothing" >> "$LOG"; exit 1; }
  fi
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
      --url 'http://localhost:5173/?map=ventfront-divide' --out "$OUT/$name" \
      --steps "$STEPS/$steps" > "$OUT/$name/drive.log" 2>&1
    code=$?
    echo "$name try $try exit $code $(date +%T)," \
      "$(grep -E '^console errors' "$OUT/$name/drive.log")" | tee -a "$LOG"
    stop
    [ $code = 0 ] && break
    cp "$OUT/$name/drive.log" "$OUT/$name-failed-$try.log" # the retry clears the folder
  done
  [ $code = 0 ] || FAILED=1
  restore
}
settings() { # reduced motion, palette, snow
  echo "{\"reducedMotion\":$1,\"reducedMotionChosen\":true,\"acousticVeil\":0,\"graphicsQuality\":\"high\",\"palette\":\"$2\"$3}"
}
export VIEW_W=1920 VIEW_H=1080 QUALITY=high FRAMES=${FRAMES:-home,shelf,vents,field} SETTINGS_JSON
SETTINGS_JSON=$(settings true standard)
run base-1 frames.mjs -
run base-2 frames.mjs -
for p in deuteranopia protanopia tritanopia; do
  run palette-$p frames.mjs - SETTINGS_JSON="$(settings true $p)"
done
run held held.mjs - SETTINGS_JSON="$(settings true standard ',"waterDensity":0')"
run moving held.mjs - SETTINGS_JSON="$(settings false standard ',"waterDensity":0')"
# The numbers a frame might not show. The rest are the shapes themselves.
run guard-skirt frames.mjs 's/SKIRT: 0.06/SKIRT: 0/'
run guard-wander frames.mjs 's/MEANDER: \[0.5, 0.06\]/MEANDER: [0.5, 0]/'
run guard-bend frames.mjs 's/BEND: \[0.1, 0.15\]/BEND: [0.1, 0]/'
run guard-meet frames.mjs 's/MEET: 0.3/MEET: 0.001/'
run guard-edge frames.mjs 's/EDGE: 0.02/EDGE: 0/'
run guard-edge-m frames.mjs 's/EDGE_M: 24/EDGE_M: 12/'
echo "done $(date +%T)" >> "$LOG"
exit $FAILED
