#!/usr/bin/env bash
# Ships beside cliffs (#2461) on the GTX 1070: the stills at High and at Low, and the clip's.
#
#   bash docs/screenshots/issue-2453/gpu/run.sh
#
# The page switches between the two ways, so one tree has both sides. Windows and Git Bash only. It checks that tree out, so
# run it from a clean tree on a branch, with ports 3000 and 5173 free; the trap puts the branch back. A server takes two
# matches from one address, then a new one, so the four drives go two at a time.
# `clip` exits 1 with all its stills taken: it plays one match back twice, and the contact log warns of the repeated rows.
cd "$(git rev-parse --show-toplevel)" || exit 1
REF=31c66f1e7
OUT=.dev-loop/2453/run; S=.dev-loop/2453/steps; LOG=$OUT/run.log
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $S $OUT
git show $REF:docs/screenshots/issue-2368/reef/walls.mjs > $S/walls.mjs || exit 1
git show $REF:docs/screenshots/issue-2453/ships.mjs > $S/ships.mjs || exit 1
git show $REF:docs/screenshots/issue-2453/clip.mjs > $S/clip.mjs || exit 1
cp .claude/skills/run-game/scripts/drive.mjs $S/ || exit 1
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
serve() {
  stop
  git checkout -q --detach $REF || exit 1
  npm run dev > "$OUT/dev.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "servers never came up"; exit 1
}
drive() { # name, map, quality, steps, VAR=value...
  local name=$1 map=$2 quality=$3 steps=$4 t0 code; shift 4
  rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"
  t0=$(date +%s)
  timeout 900 env SETTINGS_JSON="{\"graphicsQuality\":\"$quality\"}" "$@" OUT_DIR="$OUT/$name" \
    node $S/drive.mjs --channel msedge --out "$OUT/$name" --url "http://localhost:5173/?map=$map" \
    --steps "$S/$steps.mjs" > "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
}
joined() { # a page joins any open lobby, so the next waits until this one is in its match
  for _ in $(seq 1 60); do grep -q -- '-lobby.png' "$OUT/$1/drive.log" 2> /dev/null && break; sleep 1; done
  sleep 8
}
STILLS=(PLAN=$S/ships.mjs FLEET=1 HUD=1 "WAYS=lifted beside" VIEW_W=1920 VIEW_H=1080)
# `home` first: a drive's first switch can miss its picture.
serve
drive divide-high ventfront-divide high walls "${STILLS[@]}" "CAMS=home corner corner-near" &
a=$!; joined divide-high
drive divide-low ventfront-divide low walls "${STILLS[@]}" "CAMS=home corner corner-near" &
wait $a $!
serve
drive labyrinth-high kelp-labyrinth high walls "${STILLS[@]}" MAP=labyrinth "CAMS=home corridor corridor-near" &
a=$!; joined labyrinth-high
drive clip ventfront-divide high clip STEP_MS=20 VIEW_W=960 VIEW_H=540 &
wait $a $!
