#!/usr/bin/env bash
# Ribs on the Kelp Labyrinth's walls (#2434) on the GTX 1070: main before the change against the branch.
#
#   bash docs/screenshots/issue-2424/gpu/run.sh looks marks beam     # nothing timed, two windows at once
#   bash docs/screenshots/issue-2424/gpu/run.sh time hull profile    # gate 6 and the start, nothing else running
#
# Windows and Git Bash only. It checks each tree out in turn, so run it from a clean tree on a branch, with ports
# 3000 and 5173 free; the trap puts the branch back. A server takes two matches from one address, then a new one.
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 1
declare -A REF=([before]=5f9ec755a [built]=1247f20d8)
OUT=.dev-loop/2424/run; S=.dev-loop/2424/steps; LOG=$OUT/run.log
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright" VIEW_W=1920 VIEW_H=1080
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $S $OUT
cp "$HERE"/../../issue-2417/gpu/{start,cpu}.mjs $S/ || exit 1
# The driver, with the profiler on from before the page loads when PROFILE=1 asks for it.
sed '/^const page = await context.newPage();/a if (process.env.PROFILE === "1") { const cdp = (globalThis.__profiler = await context.newCDPSession(page)); await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 1000 }); await cdp.send("Profiler.start"); }' \
  .claude/skills/run-game/scripts/drive.mjs > $S/drive.mjs
grep -q __profiler $S/drive.mjs || { echo "driver not patched"; exit 1; }
git show "${REF[built]}":docs/screenshots/issue-2424/beam.mjs > $S/beam.mjs || exit 1
# The five times longer lens is for the hull: at the other cameras it reads bare ground, so they skip it.
git show "${REF[built]}":docs/screenshots/issue-2368/reef/walls.mjs |
  sed "s/for (const lens of \[40, 8\]) {/for (const lens of name === 'crowded' ? [40, 8] : [40]) {/" > $S/walls.mjs
grep -q "name === 'crowded'" $S/walls.mjs || { echo "steps not patched"; exit 1; }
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
marks() { # the marks over a lit wall, in each palette, and before in the standard one
  local fleet="walls WAYS=drawn FLEET=1 HUD=1 CAMS=beside,deep"
  serve built
  pair "built-marks-standard $fleet" "built-marks-tritanopia $fleet SETTINGS_JSON={\"palette\":\"tritanopia\"}"
  serve built
  pair "built-marks-deuteranopia $fleet SETTINGS_JSON={\"palette\":\"deuteranopia\"}" "built-marks-protanopia $fleet SETTINGS_JSON={\"palette\":\"protanopia\"}"
  serve before
  drive before-marks-standard $fleet
}
beam() { # a Caisson sunk on its way fails the drive: two a tree, and one is enough
  local t
  for t in before built; do
    serve $t
    pair "$t-beam-1 beam" "$t-beam-2 beam"
  done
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
    drive $t-cpu cpu UNPACED=1
    drive $t-start-3 start
  done
}
hull() { # the ship over the wall again: fauna sank it before its long lens in both drives of the tree before
  serve before
  drive before-hull-1 walls WAYS=drawn TIMES=1 UNPACED=1 CAMS=crowded
  drive before-hull-2 walls WAYS=drawn TIMES=1 UNPACED=1 CAMS=crowded
  serve built
  drive built-hull-1 walls WAYS=drawn TIMES=1 UNPACED=1 CAMS=crowded
}
profile() { # what the start's holds are
  local t
  for t in before built; do
    serve $t
    drive $t-start-profile start PROFILE=1
  done
}
for part in "$@"; do
  case $part in looks) looks ;; marks) marks ;; beam) beam ;; time) time_ ;; hull) hull ;; profile) profile ;; *) echo "no part $part"; exit 1 ;; esac
done
