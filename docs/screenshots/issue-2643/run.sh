#!/usr/bin/env bash
# Every take the README shows, from the repository root, with `npm run dev` up:
#   docs/screenshots/issue-2643/run.sh <out-dir> && python3 docs/screenshots/issue-2643/sheet.py <out-dir>
# On a GPU, DRIVE_FLAGS='--headed --channel msedge'. One match at a time: two opening together
# miss the lobby on a software rasteriser, which takes about fifteen minutes over the lot.
# BEFORE='<command>' runs before each take, such as one that starts the server afresh: it allows
# two rooms an address and holds a seat for a while after its page has gone.
set -euo pipefail
OUT=${1:?an output directory}
URL=${GAME_URL:-http://localhost:5173}
drive() { # name, takes, settings
  ${BEFORE:-true}
  mkdir -p "$OUT/$1"
  SETTINGS_JSON="{${3:-}}" STORM_OUT="$OUT/$1" STORM_TAKES=$2 \
    VIEW_W=${4:-1280} VIEW_H=${5:-760} \
    node .claude/skills/run-game/scripts/drive.mjs ${DRIVE_FLAGS:-} --out "$OUT/$1" --faction 0 \
    --url "$URL/?map=abyssal-rift-corridor" --steps docs/screenshots/issue-2643/storm.mjs
}
# ONLY='takes clip' takes those two and no other.
want() { [[ " ${ONLY:-takes reduced deuteranopia protanopia tritanopia clip film near wide marks live} " == *" $1 "* ]]; }
if want takes; then drive takes 'home:6,8,14,27,44,46,48,51;low:12.533,14;far:14;close:14,20;two:14'; fi
if want reduced; then
  REDUCED_MOTION=1 drive reduced 'home:4,20,27.3,46' '"reducedMotion":true,"reducedMotionChosen":true'
fi
for palette in deuteranopia protanopia tritanopia; do
  if want $palette; then drive $palette 'home:14' "\"palette\":\"$palette\""; fi
done
if want clip; then drive clip 'clip'; fi
if want film; then drive film 'film'; fi
if want near; then drive near 'near;worst'; fi
# The worst of it again in a window nearly twice as high.
if want wide; then drive wide 'worst' '' 2560 1440; fi
if want marks; then drive marks 'marks'; fi
if want live; then drive live 'live'; fi
