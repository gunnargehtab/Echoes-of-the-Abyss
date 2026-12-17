#!/usr/bin/env bash
# #2175 promotion run on the GTX 1070: colour-vision palettes over the seven
# accepted High steps, and reduced motion with the snow on. Starts and
# stops its own dev servers; the trap restores the staged map.
cd /d/Claude || exit 1
OUT=${OUT:-.dev-loop/2175p}
DRIVE=.claude/skills/run-game/scripts/drive.mjs
STUDY='http://localhost:5173/?study=free-water'
MAP=packages/backend/src/sim/maps/freeWaterSlice.ts
S=docs/screenshots
LOG=$OUT/run.log
: > "$LOG"
DEV=
pause() { ping -n "$1" 127.0.0.1 > /dev/null; }
stop() { # only the servers this script started
  [ -n "$DEV" ] || return
  taskkill //PID "$(cat /proc/$DEV/winpid 2>/dev/null)" //T //F > /dev/null 2>&1
  for port in 3000 5173; do # both ports were free before the first start
    for pid in $(netstat -ano | grep LISTENING | grep ":$port " | awk '{print $5}' | sort -u); do
      taskkill //PID "$pid" //T //F > /dev/null 2>&1
    done
  done
  DEV=; pause 6
}
trap 'stop; git checkout -- $MAP; touch $OUT/awake.stop' EXIT
start() {
  stop
  npm run dev > "$OUT/dev-$1.log" 2>&1 &
  DEV=$!
  for i in $(seq 1 60); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
    pause 3
  done
  pause 15
  grep -qE "EADDRINUSE|is in use" "$OUT/dev-$1.log" && echo "!!! port clash $1" >> "$LOG"
  echo "--- servers up $1 $(date +%T)" >> "$LOG"
}
stage() { # $1 names the group, $2 the patch
  stop
  git checkout -- $MAP
  git apply "$2" || { echo "!!! patch $2 failed" >> "$LOG"; return 1; }
  start "$1"
}
run() {
  local name=$1; shift
  echo "=== $name start $(date +%T)" >> "$LOG"
  mkdir -p "$OUT/$name"
  env "$@" > "$OUT/$name/drive.log" 2>&1
  echo "=== $name exit $? $(date +%T)" >> "$LOG"
  pause 40
}
held() { echo "{\"reducedMotion\":true,\"reducedMotionChosen\":true$1}"; }
PALETTES="deuteranopia protanopia tritanopia"
export VIEW_W=1920 VIEW_H=1080 UNPACED=1
EDGE="--headed --channel msedge"

# Unstaged: the plume, Ventfront's field, the scout at a lantern, the crater from above.
start plain
for p in $PALETTES; do
  run 1855-$p QUALITY=high FRAMES=close SETTINGS_JSON="$(held ",\"palette\":\"$p\"")" \
    node $DRIVE $EDGE --url "$STUDY" --out $OUT/1855-$p --steps $S/issue-1855/frames.mjs
  run 1853-$p QUALITY=high SETTINGS_JSON="$(held ",\"palette\":\"$p\"")" node $DRIVE $EDGE \
    --url 'http://localhost:5173/?map=ventfront-divide' --out $OUT/1853-$p \
    --steps $S/issue-1853/frames.mjs
  run 1861-$p SETTINGS_JSON="$(held ",\"palette\":\"$p\"")" node $DRIVE $EDGE --url "$STUDY" \
    --out $OUT/1861-$p --steps $S/issue-1861/reach.mjs
  run 1891-$p QUALITY=high FRAMES=survey SETTINGS_JSON="$(held ",\"palette\":\"$p\"")" \
    node $DRIVE $EDGE --url "$STUDY" --out $OUT/1891-$p --steps $S/issue-1891/frames.mjs
done
# Reduced motion with the snow on: one page, two shots 20 s apart; motion on is the control.
run held SETTINGS_JSON="$(held '')" node $DRIVE $EDGE --url "$STUDY" --out $OUT/held \
  --steps $S/issue-2154/held.mjs
run moving SETTINGS_JSON='{"reducedMotion":false,"reducedMotionChosen":true}' \
  node $DRIVE $EDGE --url "$STUDY" --out $OUT/moving --steps $S/issue-2154/held.mjs

# Staged: a Cruiser's beam on the vent stand.
stage prop $S/issue-1926/staging.patch &&
  for p in $PALETTES; do
    run 1926-$p HULLS=4 QUEUE=0 QUALITY=high FRAMES=vent POSE=vent,562,2018,165,-62,13,545 \
      SETTINGS_JSON="$(held ",\"palette\":\"$p\"")" node $DRIVE $EDGE --url "$STUDY" \
      --out $OUT/1926-$p --steps $S/issue-1928/frames.mjs
  done
# Staged: the Bastion's dock lamp.
stage dock $S/issue-1929/staging.patch &&
  for p in $PALETTES; do
    run 1929-$p QUEUE=0 EXPECT_WORK=1 QUALITY=high FRAMES=dock \
      SETTINGS_JSON="$(held ",\"palette\":\"$p\"")" node $DRIVE $EDGE --url "$STUDY" \
      --out $OUT/1929-$p --steps $S/issue-1929/frames.mjs
  done
echo "=== done $(date +%T)" >> "$LOG"
