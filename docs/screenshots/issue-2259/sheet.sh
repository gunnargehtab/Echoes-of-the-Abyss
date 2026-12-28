#!/usr/bin/env bash
# The sheets and the clip beside this script, from run.sh's takes:
#   docs/screenshots/issue-2259/sheet.sh <takes-dir>
set -euo pipefail
IN=${1:?the directory run.sh wrote}
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf
CROP=760:420:260:170
MOMENTS=(0000 0400 0900 1500 2000)

strip() { # take, camera, label, out: five moments down one column, cropped about the loss
  local inputs=() filter="" n=0
  for ms in "${MOMENTS[@]}"; do
    local s; s=$(awk "BEGIN{printf \"%.1f\", $((10#$ms))/1000}")
    inputs+=(-i "$IN/$1/$2-$ms.png")
    filter+="[$n]crop=$CROP,drawtext=fontfile=$FONT:text='$3  -  $s s':x=10:y=10:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=6[c$n];"
    n=$((n + 1))
  done
  ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex "${filter}[c0][c1][c2][c3][c4]vstack=5" "$4"
}

TMP=$(mktemp -d)
# The target, the build at High, and Low, which draws nothing for a loss.
for camera in close home; do
  strip high $camera 'built, High' "$TMP/high.png"
  strip low $camera 'Low' "$TMP/low.png"
  ffmpeg -loglevel error -y -i "$HERE/target/$camera.jpg" -i "$TMP/high.png" -i "$TMP/low.png" \
    -filter_complex '[0][1][2]hstack=3' -q:v 3 "$HERE/$camera.jpg"
done
strip high-survey survey 'built, High' "$TMP/high.png"
strip low survey 'Low' "$TMP/low.png"
ffmpeg -loglevel error -y -i "$TMP/high.png" -i "$TMP/low.png" -filter_complex '[0][1]hstack=2' -q:v 3 "$HERE/survey.jpg"

# A building, staged: the Foundry beside its target, and a Spore Veil, whose haze blends.
strip staged-foundry home 'built, High, staged' "$TMP/high.png"
ffmpeg -loglevel error -y -i "$HERE/target/yard.jpg" -i "$TMP/high.png" -filter_complex '[0][1]hstack=2' -q:v 3 "$HERE/yard.jpg"
strip staged-veil home 'built, High, staged' "$TMP/high.png"
ffmpeg -loglevel error -y -i "$TMP/high.png" -q:v 3 "$HERE/veil.jpg"

# Whole frames, HUD and all, 0.9 s after the loss: close, home and survey, High over Low.
ffmpeg -loglevel error -y \
  -i "$IN/high/close-0900.png" -i "$IN/high/home-0900.png" -i "$IN/high-survey/survey-0900.png" \
  -i "$IN/low/close-0900.png" -i "$IN/low/home-0900.png" -i "$IN/low/survey-0900.png" \
  -filter_complex '[0][1][2]hstack=3[a];[3][4][5]hstack=3[b];[a][b]vstack,scale=2400:-1' -q:v 3 "$HERE/hud.jpg"

# The camera turning about the wreck: stills 0.1 s apart played at ten a second, the last held.
ffmpeg -loglevel error -y -framerate 10 -i "$IN/high/clip-%03d.png" \
  -vf 'tpad=stop_mode=clone:stop_duration=1,format=yuv420p' -c:v libx264 -crf 21 -movflags +faststart "$HERE/high.mp4"
# Once, at promotion, where run.sh's last four takes are there: the loss close in the four
# palettes, and with reduced motion beside without.
if [ -d "$IN/pal-tritanopia" ] && [ -d "$IN/reduced" ]; then
  n=0
  for palette in standard deuteranopia protanopia tritanopia; do
    take=pal-$palette; [ "$palette" = standard ] && take=high
    strip "$take" close "$palette" "$TMP/p$n.png"; n=$((n + 1))
  done
  ffmpeg -loglevel error -y -i "$TMP/p0.png" -i "$TMP/p1.png" -i "$TMP/p2.png" -i "$TMP/p3.png" \
    -filter_complex '[0][1][2][3]hstack=4' -q:v 3 "$HERE/palettes.jpg"
  strip high close 'motion' "$TMP/p0.png"
  strip reduced close 'reduced motion' "$TMP/p1.png"
  ffmpeg -loglevel error -y -i "$TMP/p0.png" -i "$TMP/p1.png" -filter_complex '[0][1]hstack=2' -q:v 3 "$HERE/reduced.jpg"
fi

# A run that films fewer takes, as the GPU's does with no links take, copies what it has.
for take in high high-survey low staged-foundry staged-veil links pal-deuteranopia pal-protanopia pal-tritanopia reduced; do
  if [ -f "$IN/$take/readings.json" ]; then cp "$IN/$take/readings.json" "$HERE/$take-readings.json"; fi
done
rm -r "$TMP"
