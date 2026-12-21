#!/usr/bin/env bash
# One HUD card's frames on a real GPU, owed on #1637 by #2182: its steps module for each
# navy at Low and at High, headed in Edge, on fresh servers, one drive at a time. Run it
# from the tree to be judged, with both ports free (Windows, Git Bash):
#   bash docs/screenshots/issue-2182/gpu/run.sh
# ONLY="high-1" takes one drive: a quality, then a navy's `Faction` value. CARD names the
# steps module, the selection card's by default. The fleet card's two:
#   CARD=fleet.mjs OUT=.dev-loop/2182/fleet bash docs/screenshots/issue-2182/gpu/run.sh
#   CARD=fleet-lit.mjs ONLY="low-0 high-0" OUT=.dev-loop/2182/lit bash .../gpu/run.sh
cd "$(git rev-parse --show-toplevel)" || exit 1
export CARD=${CARD:-card.mjs}
OUT=${OUT:-.dev-loop/2182/run}
ONLY=${ONLY:-low-0 low-1 low-2 low-3 high-0 high-1 high-2 high-3}
LOG=$OUT/run.log
DEV=
FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
mkdir -p "$OUT" && : > "$LOG"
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
trap stop EXIT
for name in $ONLY; do
  dir=$OUT/$name
  for try in 1 2; do # a drive that never joins its match is retried once
    rm -rf "$dir"; mkdir -p "$dir"
    npm run dev > "$dir/dev.log" 2>&1 &
    DEV=$!
    for _ in $(seq 1 120); do
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
        [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
      sleep 1
    done
    CROPS=$dir SETTINGS_JSON="{\"graphicsQuality\":\"${name%-*}\"}" \
      node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
      --faction "${name#*-}" --out "$dir" \
      --steps docs/screenshots/issue-2182/gpu/card-gpu.mjs > "$dir/drive.log" 2>&1
    code=$?
    echo "$name try $try at $(git rev-parse --short HEAD) exit $code," \
      "$(grep -E '^(quality|console errors)' "$dir/drive.log" | tr '\n' ' ')" | tee -a "$LOG"
    stop
    [ $code = 0 ] && break
  done
  [ $code = 0 ] || FAILED=1
done
exit $FAILED
