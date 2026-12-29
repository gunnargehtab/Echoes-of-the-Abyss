#!/usr/bin/env bash
# The three views owed on #1637 on 28 December 2026, on the GTX 1070, 7 minutes:
#
#   bash docs/screenshots/issue-2453/gpu/last.sh [arch] [horn]     both, or the one named
#
#   arch   a ship under Sorrowgate's arch as it falls, main before #2461 against its branch: stills, and the clip's.
#          With it the clip along the rift once more, for where a beam starts
#   horn   the Clarion's horn before #2469 and after (../../issue-2305/gpu/horn.mjs), at High and at Low
#
# Windows and Git Bash only. It checks each version out and edits a few files there, all put back by the trap, so run it
# from a clean tree on a branch, with ports 3000 and 5173 free.
cd "$(git rev-parse --show-toplevel)" || exit 1
BEFORE=8f1ee4759; BUILT=ab052c7a8; HORN=c2a24c0ae
OUT=.dev-loop/last/run; S=.dev-loop/last/steps; LOG=$OUT/run.log
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=
export PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright" PYTHONUTF8=1
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p $S $OUT
cp .claude/skills/run-game/scripts/drive.mjs docs/screenshots/issue-2305/gpu/horn.mjs \
  docs/screenshots/issue-2255/step-1/staging.patch $S/ || exit 1
for f in arch clip; do git show $BUILT:docs/screenshots/issue-2453/$f.mjs > $S/$f.mjs || exit 1; done
git show $BUILT:docs/screenshots/issue-2429/early.py > $S/early.py || exit 1
# `before` is handed the older model in place of the tree's, and both note whether theirs has an inside.
{ echo -n 'const OLD_HORN = "'; git show $HORN~1:docs/concept-art/models/clarion-hadron.glb | base64 -w0; echo '";'; } > $S/old.js
echo 'const OLD_HORN = null;' > $S/new.js
cat docs/screenshots/issue-2305/gpu/horn-init.js | tee -a $S/old.js >> $S/new.js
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
ADMISSION=packages/backend/src/rooms/admission.ts
MISSIONS=(packages/backend/src/sim/missions/sorrowgate.ts packages/backend/src/sim/missions/runtime.ts)
STAGED=
KEPT=()
keep() { KEPT+=("$1"); mkdir -p "$S/kept/$(dirname "$1")"; cp "$1" "$S/kept/$1"; }
late() { # what this script edited, back from its own copies
  local f
  [ -n "$STAGED" ] && git apply -R --include='*/match.ts' $S/staging.patch
  for f in "${KEPT[@]}"; do cp "$S/kept/$f" "$f"; done
  STAGED=; KEPT=()
}
trap 'stop; late; git switch -q "$HOME_REF"; echo "back on $(git branch --show-current)"; git status --short' EXIT
serve() { # version, then arch or roster: what is staged there
  stop; late
  git switch -q --detach "$1" || exit 1
  # An address holds two matches at a time, else.
  keep $ADMISSION; sed -i 's/^  ADMISSION.MAX_ROOMS_PER_ADDRESS$/  40/' packages/backend/src/rooms/admission.ts
  if [ "$2" = arch ]; then # to T+1:15, by when the ship is under it
    keep "${MISSIONS[0]}"; keep "${MISSIONS[1]}"
    python $S/early.py . && sed -i 's/T(0, 30)/T(1, 15)/g' packages/backend/src/sim/missions/sorrowgate.ts || exit 1
  elif [ "$2" = roster ]; then git apply --include='*/match.ts' $S/staging.patch && STAGED=1 || exit 1; fi
  STAGE=$2 npm run dev > "$OUT/dev-$2-$1.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "servers never came up"; exit 1
}
drive() { # name, quality, steps, then VAR=value..., --, and the driver's own flags
  local name=$1 quality=$2 steps=$3 t0 code vars=(); shift 3
  while [ "$1" != -- ]; do vars+=("$1"); shift; done; shift
  rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"
  t0=$(date +%s)
  timeout 540 env SETTINGS_JSON="{\"graphicsQuality\":\"$quality\"}" "${vars[@]}" OUT_DIR="$OUT/$name" \
    node $S/drive.mjs --channel msedge --out "$OUT/$name" --steps "$S/$steps.mjs" "$@" > "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
}
joined() { # a page joins any open lobby, so the next waits until this one is in its match
  for _ in $(seq 1 60); do grep -q -- '-lobby.png' "$OUT/$1/drive.log" 2> /dev/null && break; sleep 1; done
  sleep 8
}
RIFT='http://localhost:5173/?map=ventfront-divide'
fall() { # the stills and the clip of one version, side by side
  drive "$1-arch" high arch VIEW_W=1920 VIEW_H=1080 -- --entry tutorial --url http://localhost:5173/ &
  drive "$1-arch-clip" high arch VIEW_W=960 VIEW_H=540 CLIP=1 CAMS=court STEP_MS=20 -- \
    --entry tutorial --url http://localhost:5173/ &
}
arch() { # the rift's clip beside the second, whose edits are the mission's alone
  serve $BEFORE arch; fall before; wait $(jobs -p | grep -v "^$DEV$")
  serve $BUILT arch; fall built
  # `clip` exits 1 with its stills all taken: the contact log warns of rows it was handed twice.
  drive rift-clip high clip STEP_MS=20 VIEW_W=960 VIEW_H=540 -- --url "$RIFT" &
  wait $(jobs -p | grep -v "^$DEV$")
}
horn() {
  serve $HORN roster
  local q w model
  for q in high low; do for w in before built; do
    model=new; [ $w = before ] && model=old
    drive horn-$q-$w $q horn VIEW_W=1920 VIEW_H=1080 REDUCED_MOTION=1 INIT_SCRIPT="$S/$model.js" -- --faction 3 --url "$RIFT" &
    joined horn-$q-$w
  done; done
  wait $(jobs -p | grep -v "^$DEV$")
}
[ $# = 0 ] && set -- arch horn
for part in "$@"; do case $part in arch | horn) $part ;; *) echo "no part $part"; exit 1 ;; esac; done
