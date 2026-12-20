cd "$(git rev-parse --show-toplevel)" || exit 1
mkdir -p .dev-loop/harv
export VIEW_W=1920 VIEW_H=1080 SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}'
go() { # navy: start once its room has read the faction, so drives can overlap
  local o=.dev-loop/harv/${OUT:-gpu}/$1; rm -rf "$o" .dev-loop/harv/started-$1; mkdir -p "$o"
  printf %s "$1" > .dev-loop/harv/faction
  NAVY=$1 node .claude/skills/run-game/scripts/drive.mjs --headed --channel msedge \
    --url 'http://localhost:5173/?study=free-water' --out "$o" --steps "docs/screenshots/issue-2197/${STEPS:-options}.mjs" > "$o/drive.log" 2>&1 &
  PIDS="$PIDS $!"
  until [ -e .dev-loop/harv/started-$1 ] || ! kill -0 $! 2>/dev/null; do sleep 1; done
}
for n in "$@"; do go $n; done
code=0; for p in $PIDS; do wait $p || code=1; done
for n in "$@"; do echo "navy $n:"; tail -4 .dev-loop/harv/${OUT:-gpu}/$n/drive.log; done
exit $code
