#!/usr/bin/env bash
# #2177's frames: each searchlight starts at a lamp its hull's model draws
# (docs/art-direction.md, "A beam starts at a drawn lamp"). Through #1845's
# frames module, which names every beam by its hull and its lamp.
#
#   docs/screenshots/issue-2177/run.sh low <name>   Low at Home, Close and Survey
#   docs/screenshots/issue-2177/run.sh rest         High, the study's fleet at rest
#   docs/screenshots/issue-2177/run.sh cruiser      High, a Cruiser staged in the Harvester's berth
#   docs/screenshots/issue-2177/run.sh clip         High, Home to Close on the staged Cruiser
#
# TREE is the checkout whose servers draw the frames, this one unless given: a
# checkout of `main` takes the Low control's two takes, `low main-a` and
# `low main-b`. OUT is where the frames go, under this checkout either way.
# Headless here, so a software rasteriser draws them: readings.json says so, and
# such frames are never offered for acceptance. The README has the named GPU's
# commands, which drive the module directly: dev.sh needs lsof.
#
# Starts and stops its own dev servers, and the trap hands the staged map back.
set -u
HERE=$(cd "$(dirname "$0")/../../.." && pwd)
TREE=${TREE:-$HERE}
OUT=${OUT:-$HERE/docs/screenshots/issue-2177/software}
DEV=$TREE/.claude/skills/run-game/scripts/dev.sh
DRIVE=$TREE/.claude/skills/run-game/scripts/drive.mjs
STEPS=$TREE/docs/screenshots/issue-1845/frames.mjs
STAGING=$TREE/docs/screenshots/issue-1845/staging.patch
MAP=packages/backend/src/sim/maps/freeWaterSlice.ts
STUDY='http://localhost:5173/?study=free-water'
# Reduced motion holds sway, snow and every body at its loop's start.
export SETTINGS_JSON='{"reducedMotion":true,"reducedMotionChosen":true}'
export VIEW_W=1920 VIEW_H=1080

trap '"$DEV" stop > /dev/null 2>&1; git -C "$TREE" checkout -- "$MAP"' EXIT
drive() { # $1 names the output directory; the rest is the environment
  local name=$1
  shift
  mkdir -p "$OUT/$name"
  "$DEV" stop > /dev/null 2>&1
  "$DEV" start || exit 1
  # shellcheck disable=SC2086
  (cd "$TREE" && env "$@" node "$DRIVE" ${DRIVE_FLAGS:-} --url "$STUDY" \
    --out "$OUT/$name" --steps "$STEPS") > "$OUT/$name/drive.log" 2>&1
  echo "$name: exit $?"
}

case ${1:-} in
  low) drive "${2:?a name for the take}" QUALITY=low FRAMES=home,close,survey ;;
  rest) drive rest QUALITY=high FRAMES=home,close,survey ;;
  cruiser)
    git -C "$TREE" apply "$STAGING" || exit 1
    drive cruiser QUALITY=high FRAMES=home,close
    ;;
  clip)
    git -C "$TREE" apply "$STAGING" || exit 1
    # A software rasteriser draws High at seconds a frame, so the move is few
    # steps and each waits for its frame; the README says how the clip is cut.
    drive clip CLIP=1 CLIP_STEPS="${CLIP_STEPS:-24}" CLIP_STEP_MS="${CLIP_STEP_MS:-2500}" \
      CLIP_HOLD_MS="${CLIP_HOLD_MS:-4000}" RECORD_VIDEO="$OUT/clip"
    ;;
  *)
    sed -n '2,18p' "$0"
    exit 2
    ;;
esac
