#!/usr/bin/env bash
# The Kelp Labyrinth's worn walls (#2422) on the GTX 1070: main before the change against the branch.
#
#   bash docs/screenshots/issue-2417/gpu/run.sh looks     # stills, HUD, Low and the clip, two windows at once
#   bash docs/screenshots/issue-2417/gpu/run.sh time      # gate 6 and the start of a match, nothing else running
#   bash docs/screenshots/issue-2417/gpu/run.sh page again     # the page's own time, profiles, and the ship again
#   bash docs/screenshots/issue-2417/gpu/run.sh start     # the start of a match once more, main against the fix
#
# Windows and Git Bash only. It checks each tree out in turn, so run it from a clean tree on a branch, with ports
# 3000 and 5173 free; the trap puts the branch back. A server takes two matches from one address, then a new one.
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 1
# main is where the branch last took main in; fixed is the branch with the start's cost taken off.
declare -A REF=([before]=c612c170c [built]=a683b0499 [main]=7fc9b1312 [fixed]=13b3516e4)
OUT=.dev-loop/2417/run; S=.dev-loop/2417/steps; LOG=$OUT/run.log
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=; FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright" VIEW_W=1920 VIEW_H=1080
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $S $OUT
cp "$HERE"/{start,cpu}.mjs $S/ || exit 1
# The five times longer lens is for the hull: at the other cameras it reads bare ground, so they skip it.
git show "${REF[built]}":docs/screenshots/issue-2368/reef/walls.mjs |
  sed "s/for (const lens of \[40, 8\]) {/for (const lens of name === 'crowded' ? [40, 8] : [40]) {/" > $S/walls.mjs
grep -q "name === 'crowded'" $S/walls.mjs || { echo "steps not patched"; exit 1; }
# The driver, with the profiler on from before the page loads when PROFILE=1 asks for it.
sed '/^const page = await context.newPage();/a if (process.env.PROFILE === "1") { const cdp = (globalThis.__profiler = await context.newCDPSession(page)); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 1000 }); await cdp.send("Profiler.start"); }' \
  .claude/skills/run-game/scripts/drive.mjs > $S/drive.mjs
grep -q __profiler $S/drive.mjs || { echo "driver not patched"; exit 1; }
stop() { # only the servers this script started: both ports were free before it
  [ -n "$DEV" ] || return
  taskkill //PID "$(cat /proc/$DEV/winpid 2> /dev/null)" //T //F > /dev/null 2>&1
  for _ in $(seq 1 30); do
    [ -z "$(held)" ] && break
    for pid in $(held); do taskkill //PID "$pid" //T //F > /dev/null 2>&1; done
    sleep 1
  done
  DEV=
}
trap 'stop; git checkout -q "$HOME_REF"; echo "back on $(git branch --show-current)"' EXIT
serve() { # tree
  stop
  git checkout -q --detach "${REF[$1]}" || exit 1
  npm run dev > "$OUT/dev-$1.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "servers never came up"; exit 1
}
drive() { # name, steps, VAR=value...
  local name=$1 steps=$2 t0 code; shift 2
  rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"
  t0=$(date +%s)
  timeout 900 env "$@" OUT_DIR="$OUT/$name" node $S/drive.mjs --channel msedge --out "$OUT/$name" \
    --url 'http://localhost:5173/?map=kelp-labyrinth' --steps "$S/$steps.mjs" > "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name at ${REF[${name%%-*}]} exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
}
pair() { # two drives, the second once the first is in its match, for a page joins any open lobby
  local first=${1%% *}
  drive $1 &
  local a=$!
  for _ in $(seq 1 60); do grep -q -- '-lobby.png' "$OUT/$first/drive.log" 2> /dev/null && break; sleep 1; done
  sleep 8
  drive $2 &
  wait $a $!
}
LOW='SETTINGS_JSON={"graphicsQuality":"low","waterDensity":0,"reducedMotion":true,"reducedMotionChosen":true}'
looks() {
  local t
  for t in before built; do
    serve $t
    pair "$t-stills walls WAYS=drawn CAMS=overview,corridor,above,arch,along,outside,near" "$t-hud walls WAYS=drawn HUD=1 CAMS=home,oblique,corridor"
    serve $t
    drive $t-clip walls WAYS=drawn CLIP=1 UNPACED=1
    drive $t-low walls WAYS=drawn CAMS=corridor,overview "$LOW"
  done
  serve before
  drive before-low-again walls WAYS=drawn CAMS=corridor,overview "$LOW"
}
time_() {
  local n t
  for n in 1 2; do
    for t in before built; do
      serve $t
      drive $t-time-$n walls WAYS=drawn TIMES=1 UNPACED=1 CAMS=crowded,corridor,above,overview,oblique
      drive $t-start-$n start
    done
  done
  for t in before built; do
    serve $t
    drive $t-start-3 start
    drive $t-start-profile start PROFILE=1
  done
}
page_() {
  local t
  for t in before built; do
    serve $t
    drive $t-cpu cpu UNPACED=1
    drive $t-start-profile start PROFILE=1
  done
}
again() { # a second drive of each: the hull was sunk before its long lens in the first drives
  local t
  for t in before built; do
    serve $t
    drive $t-cpu-2 cpu UNPACED=1
    drive $t-hull-2 walls WAYS=drawn TIMES=1 UNPACED=1 CAMS=crowded
  done
}
start_() { # three starts and a profiled one a tree, by turns
  local n t
  for n in 1 2; do
    for t in main fixed; do
      serve $t
      drive $t-start-$n start
      if [ $n = 1 ]; then drive $t-start-3 start; else drive $t-start-profile start PROFILE=1; fi
    done
  done
}
for part in "$@"; do
  case $part in looks) looks ;; time) time_ ;; page) page_ ;; again) again ;; start) start_ ;; *) echo "no part $part"; exit 1 ;; esac
done
