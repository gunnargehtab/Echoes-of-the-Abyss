#!/usr/bin/env bash
# The promotion run of a navy's hull finish, on the named GPU, on the tree as it is checked
# out: promotion.mjs once a navy, and once more for the Knights' crease angle, each on fresh
# servers, one at a time, headed in Edge (Windows, Git Bash).
#
#   bash docs/screenshots/issue-2255/step-1/promotion/promotion.sh [directorate|hadron|pelagia|bathyarch|deg ...]
#
# Both ports must be free and match.ts committed: each navy's own staging patch goes on and
# comes off again. It writes to .dev-loop/promotion, or OUT.
cd "$(git rev-parse --show-toplevel)" || exit 1
OUT=${OUT:-.dev-loop/promotion}
WANTED=${*:-directorate hadron deg}
SHOTS=docs/screenshots
DEV=
STAGED=
FAILED=0
export PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$LOCALAPPDATA/ms-playwright}"
held() { netstat -ano | grep LISTENING | grep -E ":(3000|5173) " | awk '{print $5}' | sort -u; }
[ -z "$(held)" ] || { echo "ports already held"; exit 1; }
git diff --quiet HEAD -- packages || { echo "packages/ is not committed"; exit 1; }
mkdir -p "$OUT"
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
unstage() {
  [ -n "$STAGED" ] && git apply -R "$STAGED"
  STAGED=
}
trap 'stop; unstage' EXIT
for name in $WANTED; do
  navy=$name patch=$SHOTS/issue-2255/step-1/staging.patch deg=
  [ $name = directorate ] && patch=$SHOTS/issue-2248/step-1/roster.patch
  [ $name = pelagia ] && patch=$SHOTS/issue-2280/step-1/staging.patch
  [ $name = bathyarch ] && patch=$SHOTS/issue-2296/step-1/staging.patch
  [ $name = deg ] && navy=hadron deg=1
  git apply "$patch" || exit 1
  STAGED=$patch
  STAGE=roster npm run dev > "$OUT/$name-dev.log" 2>&1 &
  DEV=$!
  for _ in $(seq 1 120); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:3000/)" = 200 ] &&
      [ "$(curl -s -o /dev/null -w '%{http_code}' localhost:5173/)" = 200 ] && break
    sleep 1
  done
  DEG=$deg node $SHOTS/issue-2255/step-1/promotion/promotion.mjs $navy "$OUT/$navy" \
    > "$OUT/$name.log" 2>&1
  code=$?
  echo "$name at $(git rev-parse --short HEAD) exit $code $(date +%T)" | tee -a "$OUT/run.log"
  [ $code = 0 ] || FAILED=1
  stop
  unstage
done
exit $FAILED
