#!/usr/bin/env bash
# issue-2333/built/run.sh's 26 drives and #2410's four, on the GTX 1070: the stills side by side on one
# staged server a tree (the staging lifts the two-match limit), the timing drives alone, each on fresh servers.
#
#   bash docs/screenshots/issue-2333/gpu/run.sh stills wall glass     # 43 min, four windows at a time
#   bash docs/screenshots/issue-2333/gpu/run.sh wake time             # 15 min, and nothing else on the machine
#
# `redo` and `slip` are the two retakes the README names. Windows and Git Bash only. It checks each tree out in
# turn, so run it from a clean tree on a branch, with ports 3000 and 5173 free; the trap puts the branch back.
cd "$(git rev-parse --show-toplevel)" || exit 1
declare -A REF=([before]=c27021d10 [after]=68769cf5d [fog-before]=bfa912179 [fog-after]=982759744)
OUT=.dev-loop/2333/run; S=.dev-loop/2333/steps; LOG=$OUT/run.log
HOME_REF=$(git symbolic-ref --short HEAD) || exit 1
DEV=; STAGED=; FAILED=0
export HEADED=1 CHANNEL=msedge PLAYWRIGHT_BROWSERS_PATH="$LOCALAPPDATA/ms-playwright"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "tree not clean"; exit 1; }
mkdir -p "$S"/issue-{2258,2333/built,2374}
D=docs/screenshots
cp $D/issue-2258/match.mjs $S/issue-2258/
cp $D/issue-2333/{lamps-out.mjs,silent.mjs,staged.mjs,staging.patch} $S/issue-2333/
cp $D/issue-2333/built/play.mjs $S/issue-2333/built/
cp $D/issue-2374/wall.mjs $S/issue-2374/
cp $D/issue-2280/step-1/gpu/time.mjs tools/render-stack/capture.mjs .claude/skills/run-game/scripts/drive.mjs $D/issue-2403/gpu/wake.mjs $S/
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
unstage() { [ -n "$STAGED" ] && git apply -R $S/issue-2333/staging.patch; STAGED=; }
trap 'stop; unstage; git checkout -q "$HOME_REF"; echo "back on $(git branch --show-current)"' EXIT
serve() { # tree, stage or -
  stop; unstage
  git checkout -q --detach "${REF[$1]}" || exit 1
  if [ "$2" = - ]; then npm run dev > "$OUT/dev-$1.log" 2>&1 &
  else
    git apply $S/issue-2333/staging.patch || exit 1
    STAGED=1
    STAGE=$2 npm run dev > "$OUT/dev-$1-staged.log" 2>&1 &
  fi
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "servers never came up"; exit 1
}
one() { # name, command...
  local name=$1 t0 code; shift
  t0=$(date +%s)
  timeout 1500 env "$@" >> "$OUT/$name/drive.log" 2>&1
  code=$?
  echo "$name exit $code $(($(date +%s) - t0)) s $(date +%T)" | tee -a "$LOG"
  echo $code > "$OUT/$name/code"
}
start() { # one in the background; the next waits until this one is in its match, for a page joins any open lobby
  while [ "$(jobs -rp | grep -vx "$DEV" | wc -l)" -ge "${JOBS:-4}" ]; do sleep 1; done
  rm -rf "${OUT:?}/$1"; mkdir -p "$OUT/$1"; : > "$OUT/$1/drive.log"
  one "$@" &
  for _ in $(seq 1 90); do
    grep -q "in the match" "$OUT/$1/drive.log" && break
    [ -f "$OUT/$1/code" ] && break
    sleep 1
  done
}
finish() { while [ -n "$(jobs -rp | grep -vx "$DEV")" ]; do sleep 1; done; }
K="Responsory:18/10 Cruiser:18/-5 VentTap:18/350 Foundry:18/40"
C="VentTap:18/10 Slipway:18/20"
stills() { # tree
  local t=$1 q
  serve $t roster
  start pass-$t STILLS=240 node $S/issue-2333/built/play.mjs knights $OUT/pass-$t pass
  for q in high low; do
    start lamps-knights-$q-$t QUALITY=$q node $S/issue-2333/silent.mjs knights $OUT/lamps-knights-$q-$t $K
    start lamps-commune-$q-$t QUALITY=$q node $S/issue-2333/silent.mjs commune $OUT/lamps-commune-$q-$t $C
  done
  for q in knights commune; do start play-$q-$t node $S/issue-2333/built/play.mjs $q $OUT/play-$q-$t; done
  finish
}
wall() { # tree: two matches a server is the room's limit
  local t=$1
  serve $t -
  start wall-high-$t QUALITY=high node $S/issue-2374/wall.mjs built $OUT/wall-high-$t
  start wall-low-$t QUALITY=low node $S/issue-2374/wall.mjs built $OUT/wall-low-$t
  finish
  serve $t -
  start clip-$t STILLS=240 node $S/issue-2374/wall.mjs built $OUT/clip-$t clip
  [ $t = before ] && start wall-low-before-again QUALITY=low node $S/issue-2374/wall.mjs built $OUT/wall-low-before-again
  finish
}
glass() {
  serve after roster
  local own i
  for navy in knights commune; do
    own=(Clarion,Cantus,Reciter,Responsory,Lance Tocsin,Offertory,Antiphon,Herald,Versicle)
    [ $navy = commune ] && own=(Spinner,Sower,Drifter,Glider,Weaver Blight,Reed,Bower,Rootstock,Runner)
    i=0
    for part in "${own[0]},Bastion,Foundry" "${own[1]},Refinery,Turret" \
      "Light Scout,Corvette,Harvester,Chorister,Cruiser,Own,Slipway" \
      "Verger,Acolyte,Thurible,Lure,Abyssal Submersible,VentTap,BioReactor"; do
      i=$((i + 1))
      start glass-$navy-$i PITCH=18,10 node $S/issue-2333/lamps-out.mjs $navy $OUT/glass-$navy-$i "$part"
    done
  done
  finish
}
timed() { # name, tree, steps, faction
  serve $2 -
  rm -rf "${OUT:?}/$1"; mkdir -p "$OUT/$1"
  one $1 UNPACED=1 VIEW_W=1920 VIEW_H=1080 QUEUE_STEPS=60000 node $S/drive.mjs --headed --channel msedge \
    --faction 3 --url 'http://localhost:5173/?map=ventfront-divide' --out $OUT/$1 --steps $S/$3.mjs
}
echo "start $* $(date +%T)" >> "$LOG"
for what in "$@"; do
  case $what in
    stills) for t in before after; do stills $t; done ;;
    redo) serve before roster; start play-commune-before node $S/issue-2333/built/play.mjs commune $OUT/play-commune-before; finish ;;
    slip) serve after roster; start glass-knights-slip PITCH=10 node $S/issue-2333/lamps-out.mjs knights $OUT/glass-knights-slip Slipway
      start play-commune-after-2 node $S/issue-2333/built/play.mjs commune $OUT/play-commune-after-2; finish ;;
    wall) for t in before after; do wall $t; done ;;
    glass) glass ;;
    time) for r in 1 2; do for t in before after; do timed time-$t-$r $t time; done; done ;;
    wake) for r in 1 2; do for t in fog-before fog-after; do timed wake-$t-$r $t wake; done; done ;;
  esac
done
finish
echo "done $(date +%T)" | tee -a "$LOG"
