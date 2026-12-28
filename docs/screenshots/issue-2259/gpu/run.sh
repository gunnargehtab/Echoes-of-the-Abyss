#!/usr/bin/env bash
# The wreck of a lost own hull (#2448) on the GTX 1070.
#
#   bash docs/screenshots/issue-2259/gpu/run.sh looks       # #2448's own takes, side by side
#   bash docs/screenshots/issue-2259/gpu/run.sh live        # the recordings
#   bash docs/screenshots/issue-2259/gpu/run.sh gate hitch  # gate 6, and the page at a loss, nothing else running
#
#   bash docs/screenshots/issue-2259/gpu/run.sh confirm     # the page at a loss with the fix built in, b0cc1878d
#   TREE=built NAME=links STEPS=hitch VARS=LINKS=1 bash docs/screenshots/issue-2259/gpu/run.sh try   # one drive
#
# Windows and Git Bash only. It checks each version out and edits files there (lose.py, trial.py), so run it from a
# clean tree on a branch, with ports 3000 and 5173 free; the trap puts the files and the branch back.
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$(git rev-parse --show-toplevel)" || exit 1
declare -A REF=([before]=2cd66c34b [built]=fa214b512 [trial]=fa214b512 [fixed]=b0cc1878d)
OUT=.dev-loop/2259/run; S=.dev-loop/2259/steps; LOG=$OUT/run.log
EDITS="packages/backend/src/sim/match.ts packages/backend/src/rooms/admission.ts packages/frontend/src/game/highFrame.ts"
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=; EDITED=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright" VIEW_W=1920 VIEW_H=1080 PYTHONUTF8=1
export LOSE_FILE="$(pwd -W)/.dev-loop/2259/lose.txt"
HIGH='{"graphicsQuality":"high"}' LOW='{"graphicsQuality":"low"}'
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $OUT $S/kept; rm -f "$LOSE_FILE"
cp "$HERE"/{lose.py,trial.py,drive-lib.mjs,held.mjs,hitch.mjs,live.mjs} .claude/skills/run-game/scripts/drive.mjs $S/ || exit 1
git show "${REF[built]}:docs/screenshots/issue-2259/loss.mjs" > $S/loss.mjs || exit 1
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
unedit() { # the edited files back, to the byte
  [ -n "$EDITED" ] || return
  local f; for f in $EDITS; do cp $S/kept/$(basename $f) $f || return; done
  EDITED=
}
trap 'stop; unedit; git checkout -q "$HOME_REF"; echo "back on $(git branch --show-current)"' EXIT
serve() { # version
  stop; unedit
  git checkout -q --detach "${REF[$1]}" || exit 1
  cp $EDITS $S/kept/ && EDITED=1
  python $S/lose.py . || exit 1
  [ "$1" != trial ] || python $S/trial.py . || exit 1
  npm run dev > "$OUT/dev-$1.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "servers never came up"; exit 1
}
drive() { # name, steps, settings, VAR=value...
  local name=$1 steps=$2 settings=$3 t0 code; shift 3
  rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"; : > "$OUT/$name/drive.log"
  t0=$(date +%s)
  timeout 1200 env "$@" SETTINGS_JSON="$settings" OUT_DIR="$OUT/$name" LOSS_OUT="$OUT/$name" \
    node $S/drive.mjs --channel msedge --faction "${SEAT:-0}" --url 'http://localhost:5173/?map=ventfront-divide' \
    --out "$OUT/$name" --steps "$S/$steps.mjs" >> "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
}
joined() { # a page joins any open lobby, so the next waits until this one is in its match
  for _ in $(seq 1 90); do grep -qE 'ordered up|standing' "$OUT/$1/drive.log" 2> /dev/null && return; sleep 1; done
}
looks() { # #2448's run.sh, at its size, so that its sheet.sh lays them out beside the target; four at a time
  local W="VIEW_W=1280 VIEW_H=760" jobs=()
  serve built
  drive high loss "$HIGH" $W LOSS_PARK_M=360 LOSS_FILM=close,clip,home & jobs+=($!); sleep 1; joined high
  drive low loss "$LOW" $W LOSS_PARK_M=360 LOSS_FILM=close,home,survey & jobs+=($!); sleep 1; joined low
  drive high-survey loss "$HIGH" $W LOSS_PARK_M=2600 LOSS_FILM=survey & jobs+=($!); sleep 1; joined high-survey
  drive staged-foundry loss "$HIGH" $W LOSS_PARK_M=900 LOSS_FILM=home LOSS_STAGE=foundry
  SEAT=1 drive staged-veil loss "$HIGH" $W LOSS_PARK_M=900 LOSS_FILM=home LOSS_STAGE=veil
  wait "${jobs[@]}"
}
live() {
  serve built
  drive live-built live "$HIGH"
  serve trial
  drive live-trial live "$HIGH"
}
gate() {
  serve built
  drive held-1 held "$HIGH" UNPACED=1 STILLS=1
  drive held-2 held "$HIGH" UNPACED=1
  drive held-all held "$HIGH" UNPACED=1 LOSE=Caisson,Caisson,LightScout,Harvester AT=0,900
}
hitch() { # there and back, two drives a turn
  local tree i=0
  for tree in before built trial trial built before; do
    serve $tree
    for _ in 1 2; do i=$((i + 1)); drive "hitch-$tree-$i" hitch "$HIGH"; done
  done
}
confirm() { # the same with the trial's fix built in, b0cc1878d, and the build before it as the control
  local tree i=0
  for tree in fixed built before fixed; do
    serve $tree
    for _ in 1 2; do i=$((i + 1)); drive "confirm-$tree-$i" hitch "$HIGH"; done
  done
}
for part in "$@"; do
  case $part in looks) looks ;; live) live ;; gate) gate ;; hitch) hitch ;; confirm) confirm ;; try) serve "$TREE"; drive "$NAME" "$STEPS" "${SET:-$HIGH}" ${VARS:-X=1} ;; *) echo "no part $part"; exit 1 ;; esac
done
