#!/usr/bin/env bash
# Every take the README shows, from the repository root, with `npm run dev` up:
#   docs/screenshots/issue-2259/run.sh <out-dir>
# Each take is a new match that loses one Caisson to the Lid's sour water, about 3 min
# before the first frame, and a software rasteriser takes seconds over a frame after it.
set -euo pipefail
OUT=${1:?an output directory}
take() { # name, camera distance at the loss (m), strips to film, stored settings
  mkdir -p "$OUT/$1"
  SETTINGS_JSON="$4" LOSS_OUT="$OUT/$1" LOSS_PARK_M=$2 LOSS_FILM=$3 VIEW_W=1280 VIEW_H=760 \
    node .claude/skills/run-game/scripts/drive.mjs --out "$OUT/$1" --faction 0 \
    --url 'http://localhost:5173/?map=ventfront-divide' \
    --steps docs/screenshots/issue-2259/loss.mjs
}
take high 360 close,clip,home '{"graphicsQuality":"high"}'
take low 360 close,clip,home '{"graphicsQuality":"low"}'
take high-survey 2600 survey '{"graphicsQuality":"high"}'
take low-survey 2600 survey '{"graphicsQuality":"low"}'
