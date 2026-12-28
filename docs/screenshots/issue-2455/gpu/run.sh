#!/usr/bin/env bash
# The Ventfront Divide's worn, ribbed and lit cliffs (#2451) on the GTX 1070.
#
#   bash docs/screenshots/issue-2455/gpu/run.sh looks clip   # stills, HUD and ships two windows at once, then the clips
#   bash docs/screenshots/issue-2455/gpu/run.sh time start   # gate 6 and the start of a match, nothing else running
#
# The page switches the ground, so all but `start` takes both sides in the branch's own tree. Windows and Git Bash only.
# It checks each tree out in turn, so run it from a clean tree on a branch, with ports 3000 and 5173 free; the trap puts
# the branch back. A server takes two matches from one address, then a new one.
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 1
declare -A REF=([before]=570c886dd [built]=7911026c1)
OUT=.dev-loop/2455/run; S=.dev-loop/2455/steps; LOG=$OUT/run.log
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright" VIEW_W=1920 VIEW_H=1080
export SETTINGS_JSON='{"graphicsQuality":"high"}'
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $S $OUT
cp docs/screenshots/issue-2417/gpu/start.mjs .claude/skills/run-game/scripts/drive.mjs $S/ || exit 1
git show "${REF[built]}":docs/screenshots/issue-2449/divide.mjs > $S/divide.mjs || exit 1
# The five times longer lens is for the hull: at the other cameras it reads bare ground, so they skip it.
git show "${REF[built]}":docs/screenshots/issue-2368/reef/walls.mjs |
  sed "s/for (const lens of \[40, 8\]) {/for (const lens of name === 'crowded' ? [40, 8] : [40]) {/" > $S/walls.mjs
grep -q "name === 'crowded'" $S/walls.mjs || { echo "steps not patched"; exit 1; }
export PLAN=$S/divide.mjs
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
    --url 'http://localhost:5173/?map=ventfront-divide' --steps "$S/$steps.mjs" > "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
}
joined() { # a page joins any open lobby, so the next waits until this one is in its match
  for _ in $(seq 1 60); do grep -q -- '-lobby.png' "$OUT/$1/drive.log" 2> /dev/null && break; sleep 1; done
  sleep 8
}
looks() {
  local a
  serve built
  drive built-stills walls "WAYS=cells worn" "CAMS=gap flank rim reef garden base stacks colony" &
  a=$!; joined built-stills
  # `gap` first: a drive's first switch can miss its picture, and `home` came out worn on both sides.
  drive built-hud walls "WAYS=cells worn" HUD=1 "CAMS=gap home overview" &
  wait $a $!
  serve built
  drive built-ships walls "WAYS=cells worn" FLEET=1 HUD=1 "CAMS=rift gap" "PALETTES=deuteranopia protanopia tritanopia"
}
hud() {
  serve built
  drive built-hud walls "WAYS=cells worn" HUD=1 "CAMS=gap home overview"
}
clip() {
  serve built
  drive built-clip-cells walls WAYS=cells CLIP=1 UNPACED=1
  drive built-clip-worn walls WAYS=worn CLIP=1 UNPACED=1
}
time_() { # each drive reads each way twice at each camera
  serve built
  drive built-time-1 walls "WAYS=cells worn" TIMES=1 UNPACED=1 "CAMS=crowded gap flank reef overview"
  drive built-time-2 walls "WAYS=worn cells" TIMES=1 UNPACED=1 "CAMS=crowded gap flank reef overview"
}
start() { # there and back, three drives a tree
  local t n=0
  for t in before built before; do
    serve $t
    n=$((n + 1)); drive $t-start-$n start
    [ $n = 5 ] || { n=$((n + 1)); drive $t-start-$n start; }
  done
  serve built
  drive built-start-6 start
}
for part in "$@"; do
  case $part in looks) looks ;; hud) hud ;; clip) clip ;; time) time_ ;; start) start ;; *) echo "no part $part"; exit 1 ;; esac
done
