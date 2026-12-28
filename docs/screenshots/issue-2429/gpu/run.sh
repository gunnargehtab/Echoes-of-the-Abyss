#!/usr/bin/env bash
# The dust of the arch's fall (#2437) on the GTX 1070, with the fall brought to T+0:30 by its own early.py.
#
#   bash docs/screenshots/issue-2429/gpu/run.sh looks        # the frames and the clip, two windows at once
#   bash docs/screenshots/issue-2429/gpu/run.sh time again   # gate 6, and the page as the arch falls, nothing else running
#
# Windows and Git Bash only. It checks each version out and edits two mission files there, so run it from a clean tree
# on a branch, with ports 3000 and 5173 free; the trap puts the files and the branch back.
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 1
declare -A REF=([before]=f5bb0bc35 [built]=737f7a460)
OUT=.dev-loop/2429/run; S=.dev-loop/2429/steps; LOG=$OUT/run.log
MISSIONS=packages/backend/src/sim/missions
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=; EARLY=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright" VIEW_W=1920 VIEW_H=1080 PYTHONUTF8=1
export SETTINGS_JSON='{"graphicsQuality":"high"}'
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $OUT $S
cp "$HERE/hitch.mjs" .claude/skills/run-game/scripts/drive.mjs $S/ || exit 1
for f in fall.mjs early.py; do git show "${REF[built]}:docs/screenshots/issue-2429/$f" > $S/$f || exit 1; done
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
serve() { # version
  stop; late
  git checkout -q --detach "${REF[$1]}" || exit 1
  cp $MISSIONS/{sorrowgate,runtime}.ts $S/ && EARLY=1
  python $S/early.py . || exit 1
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
  serve built
  drive built-hud fall POSES=H,F,N,S AT=2,4,8,12 TAG=hud &
  a=$!
  drive built-clip fall CLIP=1 FPS=20 SECS=16 HUD=0 TAG=clip &
  wait $a $!
  serve before
  drive before-hud fall POSES=H,F AT=4,12 TAG=hud
}
time_() { # a drive ends well before the mission's next beat at T+14:00
  serve before
  drive before-hitch-1 hitch
  drive before-hitch-2 hitch
  serve built
  drive built-hitch-1 hitch
  drive built-hitch-2 hitch
  serve built
  drive built-gate-HL fall GPU=1 UNPACED=1 POSES=H,L AT=4,10
  drive built-gate-FI fall GPU=1 UNPACED=1 POSES=F,I AT=4,10
  serve built
  drive built-gate-HL-2 fall GPU=1 UNPACED=1 POSES=H,L AT=4,10 WINDOW=120
  drive built-gate-FI-2 fall GPU=1 UNPACED=1 POSES=F,I AT=4,10 WINDOW=120
}
again() { # the page as the arch falls, once more, the other way round
  serve built
  drive built-hitch-3 hitch
  drive built-hitch-4 hitch
  serve before
  drive before-hitch-3 hitch
  drive before-hitch-4 hitch
}
for part in "$@"; do
  case $part in looks) looks ;; time) time_ ;; again) again ;; *) echo "no part $part"; exit 1 ;; esac
done
