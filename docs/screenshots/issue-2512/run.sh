#!/usr/bin/env bash
# Every take the README shows, from the repository root, with `npm run dev` up:
#   docs/screenshots/issue-2512/run.sh <out-dir> && python3 docs/screenshots/issue-2512/sheet.py <out-dir>
# One match at a time: two opening together miss the lobby on a software rasteriser, which
# takes about 25 minutes over the lot.
set -euo pipefail
OUT=${1:?an output directory}
drive() { # name, takes, quality, more settings
  mkdir -p "$OUT/$1"
  SETTINGS_JSON="{\"graphicsQuality\":\"$3\"${4:+,$4}}" BLAST_OUT="$OUT/$1" BLAST_TAKES=$2 VIEW_W=1280 VIEW_H=760 \
    node .claude/skills/run-game/scripts/drive.mjs --out "$OUT/$1" --faction 0 \
    --url 'http://localhost:5173/?map=ventfront-divide' --steps docs/screenshots/issue-2512/blast.mjs
}
# Survey first: the clock stands still while the room runs on, and once the harvester digs,
# its own silt piles up in one place.
drive high 'target:survey,home,low,close;floor:home,low;mine:home,low;field:home,close' high
drive live 'real:close,home,low' high
# Low lists the piece for its 0.6 s and no more, so each camera has a blast of its own.
drive low 'target:home;floor:close' low
REDUCED_MOTION=1 drive reduced 'target:home,low' high '"reducedMotion":true,"reducedMotionChosen":true'
drive clip 'target:clip' high
# The control: nothing goes off, at each quality. Run it on main twice for the noise, too.
BLAST_AT=300 drive none-high 'none:home,close,survey' high
BLAST_AT=300 drive none-low 'none:home,close,survey' low
