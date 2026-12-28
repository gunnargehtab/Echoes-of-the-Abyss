#!/usr/bin/env bash
# Sorrowgate's arch falling apart (#2450) on the GTX 1070, against main before it.
#
#   bash docs/screenshots/issue-2435/gpu/run.sh looks        # the frames and the clip, two windows at once
#   bash docs/screenshots/issue-2435/gpu/run.sh gate early   # gate 6, and the page at the fall, nothing else running
#   bash docs/screenshots/issue-2435/gpu/run.sh played       # the page at the fall in matches played to T+10:40, 25 min
#
# But for `played`, #2437's early.py brings the fall forward: to T+0:30, and one edit more to T+1:15 for `looks`, which
# takes four cameras before it. Windows and Git Bash only. It checks each version out and edits two mission files there,
# so run it from a clean tree on a branch, with ports 3000 and 5173 free; the trap puts the files and the branch back.
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 1
declare -A REF=([before]=45311f21b [built]=943202178)
OUT=.dev-loop/2435/run; S=.dev-loop/2435/steps; LOG=$OUT/run.log
MISSIONS=packages/backend/src/sim/missions
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=; EARLY=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright" VIEW_W=1920 VIEW_H=1080 PYTHONUTF8=1
export SETTINGS_JSON='{"graphicsQuality":"high"}'
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $OUT $S
cp .claude/skills/run-game/scripts/drive.mjs $S/ || exit 1
for f in fall hold; do git show "${REF[built]}:docs/screenshots/issue-2435/$f.mjs" > $S/$f.mjs || exit 1; done
git show "${REF[built]}:docs/screenshots/issue-2429/fall.mjs" > $S/gate.mjs || exit 1
git show "${REF[built]}:docs/screenshots/issue-2429/early.py" > $S/early.py || exit 1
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
late() { # the mission's own files back, to the byte
  [ -n "$EARLY" ] || return
  cp $S/sorrowgate.ts $S/runtime.ts $MISSIONS/ && EARLY=
}
trap 'stop; late; git checkout -q "$HOME_REF"; echo "back on $(git branch --show-current)"' EXIT
serve() { # version, and when the arch falls: "0, 30", "1, 15" or nothing for the mission's own time
  stop; late
  git checkout -q --detach "${REF[$1]}" || exit 1
  if [ -n "$2" ]; then
    cp $MISSIONS/{sorrowgate,runtime}.ts $S/ && EARLY=1
    python $S/early.py . && sed -i "s/T(0, 30)/T($2)/g" $MISSIONS/sorrowgate.ts || exit 1
  fi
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
  timeout 1500 env "$@" OUT_DIR="$OUT/$name" node $S/drive.mjs --channel msedge --entry tutorial \
    --url 'http://localhost:5173/' --out "$OUT/$name" --steps "$S/$steps.mjs" > "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name at ${REF[${name%%-*}]} exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
}
looks() {
  local a
  serve built "1, 15"
  drive built-hud fall BEFORE=1 TAG=built POSES=H,C,A,E AT=0,0.75,1.5,2.25,3,4 & a=$!
  drive built-clip fall CLIP=1 TAG=clip POSES=H,C FPS=20 SECS=6 HUD=0 & wait $a $!
  serve before "1, 15"
  drive before-hud fall BEFORE=1 TAG=before POSES=H,C,A,E AT=0,0.75,1.5,2.25,3,4
}
gate() { # there and back in each drive
  local g="gate GPU=1 UNPACED=1 POSES=H,F AT=1.5,2.5,3.5 WINDOW=120"
  serve built "0, 30"
  drive built-gate-1 $g
  drive built-gate-2 $g
  serve before "0, 30"
  drive before-gate-1 $g
}
early() { # the page's gaps and tasks as the arch falls, there and back
  local t n=0
  for t in before built built before; do
    n=$((n + 1))
    serve $t "0, 30"
    drive $t-early-H-$n hold
    drive $t-early-W-$n hold POSE=W
  done
}
played() { # two matches a version, a minute apart, so that neither arch falls while the other's page is read
  local t a
  for t in built before; do
    serve $t ""
    drive $t-played-H hold & a=$!
    sleep 60
    drive $t-played-W hold POSE=W & wait $a $!
  done
}
for part in "$@"; do
  case $part in looks) looks ;; gate) gate ;; early) early ;; played) played ;; *) echo "no part $part"; exit 1 ;; esac
done
