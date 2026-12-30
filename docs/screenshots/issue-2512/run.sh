#!/usr/bin/env bash
# Every take the README shows, from the repository root, with `npm run dev` up:
#   docs/screenshots/issue-2512/run.sh <out-dir> && python3 docs/screenshots/issue-2512/sheet.py <out-dir>
# On a GPU, DRIVE_FLAGS='--headed --channel msedge'. One match at a time: two opening
# together miss the lobby on a software rasteriser, which takes about 25 minutes over the lot.
set -euo pipefail
OUT=${1:?an output directory}
drive() { # name, takes, settings
  mkdir -p "$OUT/$1"
  SETTINGS_JSON="{${3:-}}" BLAST_OUT="$OUT/$1" BLAST_TAKES=$2 VIEW_W=1280 VIEW_H=760 \
    node .claude/skills/run-game/scripts/drive.mjs ${DRIVE_FLAGS:-} --out "$OUT/$1" --faction 0 \
    --url 'http://localhost:5173/?map=ventfront-divide' --steps docs/screenshots/issue-2512/blast.mjs
}
# Survey first: the clock stands still while the room runs on, and once the harvester digs,
# its own silt piles up in one place.
drive high 'target:survey,home,low,close;floor:home,low;mine:home,low;field:home,close'
drive live 'real:close,home,low'
REDUCED_MOTION=1 drive reduced 'target:home,low' '"reducedMotion":true,"reducedMotionChosen":true'
drive clip 'target:clip'
# Whether the first blast links a program in its own frame, with every link counted.
INIT_SCRIPT=$PWD/docs/screenshots/issue-2259/links-init.js drive links 'target:home;mine:home'
