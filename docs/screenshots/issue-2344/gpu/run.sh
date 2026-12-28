#!/usr/bin/env bash
# The floating panels' glass (#2457) on the GTX 1070: main before the change against the branch.
#
#   bash docs/screenshots/issue-2344/gpu/run.sh frames          # the three panels at High, 100 % and 200 %
#   bash docs/screenshots/issue-2344/gpu/run.sh paced unpaced   # ../../menu-glass/gpu.mjs, nothing else running
#
# `paced` opens a window and wants the display lit. Windows and Git Bash only. It checks each tree out in turn, so run
# it from a clean tree on a branch, with ports 3000 and 5173 free; the trap puts the branch back. A server takes two
# matches from one address, then a new one.
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 1
declare -A REF=([before]=570c886dd [built]=ec06304d4)
OUT=.dev-loop/2344/run; S=.dev-loop/2344/steps; LOG=$OUT/run.log
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright"
HIGH='{"graphicsQuality":"high"}' LOW='{"graphicsQuality":"low"}'
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $S $OUT
cp "$HERE/frames.mjs" docs/screenshots/menu-glass/gpu.mjs .claude/skills/run-game/scripts/drive.mjs $S/ || exit 1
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
drive() { # name, steps, entry, settings, VAR=value... ; WINDOW=--headed for one on the screen
  local name=$1 steps=$2 entry=$3 settings=$4 t0 code; shift 4
  rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"
  t0=$(date +%s)
  timeout 600 env VIEW_W=1920 VIEW_H=1080 "$@" SETTINGS_JSON="$settings" OUT_DIR="$OUT/$name" CROPS="$OUT/$name" \
    node $S/drive.mjs $WINDOW --channel msedge --entry "$entry" $([ "$entry" = solo ] && echo --faction 0) \
    --url 'http://localhost:5173/' --out "$OUT/$name" --steps "$S/$steps.mjs" > "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name at ${REF[${name%%-*}]} exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
}
frames() {
  local t
  for t in before built; do
    serve $t
    drive $t-100 frames tutorial "$HIGH" &
    local a=$!
    drive $t-200 frames tutorial '{"graphicsQuality":"high","uiScale":2}' SCALE=2 VIEW_H=1400 &
    wait $a $!
  done
}
timed() { # paced or unpaced: a skirmish, and the tutorial, which holds all three panels, there and back
  local t n=0
  for t in before built built before; do
    n=$((n + 1))
    serve $t
    drive $t-$1-solo-high-$n gpu solo "$HIGH" $2
    drive $t-$1-solo-low-$n gpu solo "$LOW" $2
    serve $t
    drive $t-$1-tutorial-high-$n gpu tutorial "$HIGH" $2
    drive $t-$1-tutorial-low-$n gpu tutorial "$LOW" $2
  done
}
for part in "$@"; do
  case $part in
    frames) WINDOW= frames ;;
    paced) WINDOW=--headed timed paced FRAMES=600 ;;
    unpaced) WINDOW= timed unpaced UNPACED=1 ;;
    *) echo "no part $part"; exit 1 ;;
  esac
done
