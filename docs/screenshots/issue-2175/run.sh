#!/usr/bin/env bash
# #2175's GPU run on the GTX 1070: the eight built High steps, each through its own
# frames module and staging, on current main, for the owner's acceptance. Starts and
# stops its own dev servers; the trap restores the staged map whatever happens.
cd /d/Claude || exit 1
OUT=${OUT:-.dev-loop/2175}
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
# Reduced motion holds sway, snow and every body at its loop's start; the snow stays.
HELD='{"reducedMotion":true,"reducedMotionChosen":true}'
export VIEW_W=1920 VIEW_H=1080 UNPACED=1
EDGE="--headed --channel msedge"

# Unstaged: each step's own module, Low then High where the module takes both.
start plain
run 1845-rest SETTINGS_JSON="$HELD" node $DRIVE $EDGE --url "$STUDY" \
  --out $OUT/1845-rest --steps $S/issue-1845/frames.mjs
run 1837 SETTINGS_JSON="$HELD" node $DRIVE $EDGE --url "$STUDY" \
  --out $OUT/1837 --steps $S/issue-1837/frames.mjs
run 1855 SETTINGS_JSON="$HELD" node $DRIVE $EDGE --url "$STUDY" \
  --out $OUT/1855 --steps $S/issue-1855/frames.mjs
run 1891 SETTINGS_JSON="$HELD" node $DRIVE $EDGE --url "$STUDY" \
  --out $OUT/1891 --steps $S/issue-1891/frames.mjs
run 1861-stations QUEUE=0 FRAMES=home,close,low,survey SETTINGS_JSON="$HELD" \
  node $DRIVE $EDGE --url "$STUDY" --out $OUT/1861-stations --steps $S/issue-1928/frames.mjs
run 1861-reach SETTINGS_JSON="$HELD" node $DRIVE $EDGE --url "$STUDY" \
  --out $OUT/1861-reach --steps $S/issue-1861/reach.mjs
run 1861-flyby SETTINGS_JSON="$HELD" node $DRIVE $EDGE --url "$STUDY" \
  --out $OUT/1861-flyby --steps $S/issue-1861/flyby.mjs
run 1853 SETTINGS_JSON="$HELD" node $DRIVE $EDGE \
  --url 'http://localhost:5173/?map=ventfront-divide' \
  --out $OUT/1853 --steps $S/issue-1853/frames.mjs

# Staged: the beams on a Cruiser, and on the manta's belly.
stage cruiser $S/issue-1845/staging.patch &&
  run 1845-cruiser QUALITY=high SETTINGS_JSON="$HELD" node $DRIVE $EDGE --url "$STUDY" \
    --out $OUT/1845-cruiser --steps $S/issue-1845/frames.mjs
stage belly $S/issue-1845/staging-belly.patch &&
  run 1845-belly QUALITY=high FRAMES=close SETTINGS_JSON="$HELD" node $DRIVE $EDGE \
    --url "$STUDY" --out $OUT/1845-belly --steps $S/issue-1845/frames.mjs

# Staged: a Cruiser's searchlight on the vent stand.
stage prop $S/issue-1926/staging.patch &&
  run 1926 HULLS=4 QUEUE=0 FRAMES=home,close,low,survey,vent \
    POSE=vent,562,2018,165,-62,13,545 SETTINGS_JSON="$HELD" node $DRIVE $EDGE \
    --url "$STUDY" --out $OUT/1926 --steps $S/issue-1928/frames.mjs

# Staged: the Bastion's dock lamp.
stage dock $S/issue-1929/staging.patch &&
  run 1929 QUEUE=0 EXPECT_WORK=1 SETTINGS_JSON="$HELD" node $DRIVE $EDGE \
    --url "$STUDY" --out $OUT/1929 --steps $S/issue-1929/frames.mjs
echo "=== done $(date +%T)" >> "$LOG"
