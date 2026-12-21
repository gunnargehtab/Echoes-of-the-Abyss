#!/usr/bin/env bash
# The searchlight look's promotion run on the named GPU (#2175): the owner accepted
# #2177, #2186 and #2185 on 20 December 2026, and #2197's work light the same day.
# Each drive on fresh servers, one at a time, with nothing else on the machine:
#
#   rest-<palette>     the study's fleet at Home and Close, at High: one beam a hull
#   bow-<palette>      a staged Cruiser's beam from its drawn bow lamp, its deck in it
#   work-<palette>     the Consortium's Harvester and its work light, at rest and at work
#   held, moving       reduced motion: one page, two shots 20 s apart, the snow on
#   stations-r1, r2    gate 6's five High cameras, queued, over #1928's staged fleet
#
#   bash docs/screenshots/issue-2175/searchlights/run.sh [drive ...]   every drive, or those named
#
# The staging patches are applied for their drive and the trap restores every file they
# touch. Run it from a clean tree with both ports free. It writes to .dev-loop/2175s, or OUT.
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/2175s}
S=docs/screenshots
STAGED="packages/backend/src/sim/maps/freeWaterSlice.ts packages/backend/src/rooms/MatchRoom.ts packages/frontend/src/game/PerspectiveView.ts"
LOG=$OUT/run.log
DEV=
FAILED=0
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no -- packages)" ] || { echo "packages not clean"; exit 1; }
mkdir -p "$OUT" .dev-loop/harv
# #2185's bow camera on issue-1845's module, copied out of the tree.
sed "s/^const POSES = \\[/&\n  ['bow', 470, 1875, 230, -60, 14, 300],/" \
  $S/issue-1845/frames.mjs > "$OUT/bow.mjs"
: > "$LOG"
stop() { # only the servers this script started: both ports were free before it
  [ -n "$DEV" ] || return
  taskkill //PID "$(cat /proc/$DEV/winpid 2>/dev/null)" //T //F > /dev/null 2>&1
  for _ in $(seq 1 30); do
    [ -z "$(held)" ] && break
    for pid in $(held); do taskkill //PID "$pid" //T //F > /dev/null 2>&1; done
    sleep 1
  done
  DEV=
}
trap 'stop; git checkout -q -- $STAGED; touch "$OUT/awake.stop"' EXIT
powershell -NoProfile -ExecutionPolicy Bypass -File .dev-loop/keepawake.ps1 \
  -Flag "$(cygpath -w "$OUT/awake.stop")" > /dev/null 2>&1 &
start() {
  npm run dev > "$OUT/dev-$1.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && return
    sleep 1
  done
  echo "!!! servers not up for $1" >> "$LOG"
}
run() { # name, patch or -, steps module, then env for the drive
  local name=$1 patch=$2 steps=$3 try code; shift 3
  git checkout -q -- $STAGED
  [ "$patch" = - ] || git apply "$patch" || { echo "!!! patch $patch" >> "$LOG"; exit 1; }
  for try in 1 2; do
    rm -rf "${OUT:?}/$name"; mkdir -p "$OUT/$name"
    start "$name"
    echo "=== $name try $try at $(git rev-parse --short HEAD) $(date +%T)" >> "$LOG"
    env "$@" node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
      --url 'http://localhost:5173/?study=free-water' --out "$OUT/$name" \
      --steps "$steps" > "$OUT/$name/drive.log" 2>&1
    code=$?
    echo "=== $name exit $code $(date +%T)" >> "$LOG"
    stop
    [ $code = 0 ] && break
  done
  [ $code = 0 ] || FAILED=1
  git checkout -q -- $STAGED
}
settings() { echo "{\"reducedMotion\":${2:-true},\"reducedMotionChosen\":true$1}"; }
export VIEW_W=1920 VIEW_H=1080 UNPACED=1
want() { [ -z "$WANTED" ] || [[ " $WANTED " == *" $1 "* ]]; }
WANTED="$*"
for p in deuteranopia protanopia tritanopia; do
  pal=",\"palette\":\"$p\""
  want rest-$p && run rest-$p - "$OUT/bow.mjs" QUALITY=high FRAMES=home,close \
    SETTINGS_JSON="$(settings "$pal")"
  want bow-$p && run bow-$p $S/issue-1845/staging.patch "$OUT/bow.mjs" QUALITY=high \
    FRAMES=bow,close SETTINGS_JSON="$(settings "$pal")"
  # built.patch seats the navy the faction file names: 0, the Consortium.
  printf 0 > .dev-loop/harv/faction
  want work-$p && run work-$p $S/issue-2197/built.patch $S/issue-2197/built.mjs NAVY=0 \
    SETTINGS_JSON="$(settings "$pal")"
done
want held && run held - $S/issue-2154/held.mjs SETTINGS_JSON="$(settings '')"
want moving && run moving - $S/issue-2154/held.mjs SETTINGS_JSON="$(settings '' false)"
for r in r1 r2; do
  want stations-$r && run stations-$r $S/issue-1928/staging.patch $S/issue-1928/frames.mjs \
    QUALITY=high HULLS=4 SETTINGS_JSON="$(settings '')"
done
echo "=== done $(date +%T)" >> "$LOG"
exit $FAILED
