#!/usr/bin/env bash
# Every take the README shows, from the repository root, with `npm run dev` up:
#   docs/screenshots/issue-2259/run.sh <out-dir>
# A real take is a new match that loses one Caisson to the Lid's sour water, about 3 min
# before the first frame, and a software rasteriser takes seconds over a frame after it.
# A staged take loses a building the room never lost (loss.mjs, LOSS_STAGE).
set -euo pipefail
OUT=${1:?an output directory}
take() { # name, camera distance at the loss (m), strips, quality, seat, stage, init script
  mkdir -p "$OUT/$1"
  SETTINGS_JSON="{\"graphicsQuality\":\"$4\"${SETTINGS:+,$SETTINGS}}" LOSS_OUT="$OUT/$1" LOSS_PARK_M=$2 LOSS_FILM=$3 \
    LOSS_STAGE=${6:-} INIT_SCRIPT=${7:-} VIEW_W=1280 VIEW_H=760 \
    node .claude/skills/run-game/scripts/drive.mjs --out "$OUT/$1" --faction "${5:-0}" \
    --url 'http://localhost:5173/?map=ventfront-divide' \
    --steps docs/screenshots/issue-2259/loss.mjs
}
take high 360 close,clip,home high
take high-survey 2600 survey high
# Low draws nothing for a loss, so one take holds all three cameras.
take low 360 close,home,survey low
# A Bathyarch Foundry, and a Spore Veil stood for the Pelagia seat: both staged.
take staged-foundry 900 home high 0 foundry
take staged-veil 900 home high 1 veil
# The Foundry again with the parallel-link extension stood in for and every link counted.
take links 900 home high 0 foundry "$PWD/docs/screenshots/issue-2259/links-init.js"
# Once, at promotion: the loss in the three colour-vision palettes, and with reduced motion.
# One at a time: two matches opening together miss the lobby on a software rasteriser.
for palette in deuteranopia protanopia tritanopia; do
  SETTINGS="\"palette\":\"$palette\"" take "pal-$palette" 360 close,home high
done
SETTINGS='"reducedMotion":true,"reducedMotionChosen":true' REDUCED_MOTION=1 take reduced 360 close,home high
