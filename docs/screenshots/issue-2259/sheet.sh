#!/usr/bin/env bash
# The sheets and clips beside this script, from run.sh's takes:
#   docs/screenshots/issue-2259/sheet.sh <takes-dir>
set -euo pipefail
IN=${1:?the directory run.sh wrote}
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf
CROP=760:420:260:170
MOMENTS=(0000 0400 0900 1500 2000)

strip() { # take, camera, label, out: five moments down one column, cropped about the wreck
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
for camera in close home; do
  strip high $camera 'built, High' "$TMP/high.png"
  strip low $camera 'built, Low' "$TMP/low.png"
  ffmpeg -loglevel error -y -i "$HERE/target/$camera.jpg" -i "$TMP/high.png" -i "$TMP/low.png" \
    -filter_complex '[0][1][2]hstack=3' -q:v 3 "$HERE/$camera.jpg"
done
strip high-survey survey 'built, High' "$TMP/high.png"
strip low-survey survey 'built, Low' "$TMP/low.png"
ffmpeg -loglevel error -y -i "$TMP/high.png" -i "$TMP/low.png" -filter_complex '[0][1]hstack=2' -q:v 3 "$HERE/survey.jpg"

# Whole frames, HUD and all, 0.9 s after the loss: close, home and survey, High over Low.
ffmpeg -loglevel error -y \
  -i "$IN/high/close-0900.png" -i "$IN/high/home-0900.png" -i "$IN/high-survey/survey-0900.png" \
  -i "$IN/low/close-0900.png" -i "$IN/low/home-0900.png" -i "$IN/low-survey/survey-0900.png" \
  -filter_complex '[0][1][2]hstack=3[a];[3][4][5]hstack=3[b];[a][b]vstack,scale=2400:-1' -q:v 3 "$HERE/hud.jpg"

# The camera turning about the wreck: stills 0.1 s apart played at ten a second, the last held.
for quality in high low; do
  ffmpeg -loglevel error -y -framerate 10 -i "$IN/$quality/clip-%03d.png" \
    -vf 'tpad=stop_mode=clone:stop_duration=1,format=yuv420p' -c:v libx264 -crf 21 -movflags +faststart "$HERE/$quality.mp4"
  cp "$IN/$quality/readings.json" "$HERE/$quality-readings.json"
done
rm -r "$TMP"
