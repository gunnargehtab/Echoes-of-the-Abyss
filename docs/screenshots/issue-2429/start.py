"""The three ways the fall can start, out of fall.mjs's frames: a sheet of stills and a film side by side.

  python3 docs/screenshots/issue-2429/start.py <frames dir>

The frames are H at every eighth of a second to 5 s, 1280 x 720, HUD=0, from three runs of e61fd15d0. That
build had `HANG.SHOWN`, the share of its own wait after which a hanging puff was there, and each run was a
private copy with two of `HIGH_GRAPHICS.FALL_DUST`'s numbers its own:

  TAG=once     SHOWN 0.2, SHOWS_S 0.35
  TAG=between  SHOWN 0.5, SHOWS_S 0.35
  TAG=filmed   SHOWN 1, SHOWS_S 0.8: how the picked mock-up started, and what is built, without SHOWN
"""

import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FRAMES, OUT = Path(sys.argv[1]), Path(__file__).parent
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
WAYS = [("once", "1 · At once"), ("between", "2 · In 1.5 s"), ("filmed", "3 · In 2.5 s, as in the mock-up")]
# The court round the arch's place.
BOX, GAP, GROUND = (330, 40, 950, 389), 8, (40, 60, 70)
STILLS = [("0.625", "0.6 s after the fall"), ("1.5", "1.5 s"), ("2.5", "2.5 s")]


def row(second, size, labels, points):
    """The three ways at one second, left to right."""
    w, h = size
    out = Image.new("RGB", (3 * w + 2 * GAP, h), GROUND)
    pen, font = ImageDraw.Draw(out), ImageFont.truetype(FONT, points)
    for i, (tag, _) in enumerate(WAYS):
        x = i * (w + GAP)
        frame = Image.open(FRAMES / f"{tag}-H-{second}.png").convert("RGB")
        out.paste(frame.crop(BOX).resize(size, Image.LANCZOS), (x, 0))
        pen.rectangle([x, 0, x + pen.textlength(labels[i], font=font) + 14, points + 11], fill=(0, 0, 0))
        pen.text((x + 7, 4), labels[i], fill="white", font=font)
    return out


rows = [row(at, (620, 349), [words] * 3, 24) for at, words in STILLS]
HEAD = 46
sheet = Image.new("RGB", (rows[0].width, HEAD + 3 * rows[0].height + 2 * GAP), GROUND)
pen, font = ImageDraw.Draw(sheet), ImageFont.truetype(FONT, 27)
for i, (_, name) in enumerate(WAYS):
    pen.text((i * (620 + GAP) + 7, 7), name, fill="white", font=font)
for i, strip in enumerate(rows):
    sheet.paste(strip, (0, HEAD + i * (strip.height + GAP)))
sheet.save(OUT / "start.jpg", quality=88)
print("start.jpg", sheet.size)

with tempfile.TemporaryDirectory() as film:
    for k in range(40):
        row(f"{(k + 1) / 8:g}", (508, 286), [name for _, name in WAYS], 15).save(f"{film}/{k:03d}.png")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-framerate", "8", "-i", f"{film}/%03d.png"]
        + ["-vf", "tpad=stop_mode=clone:stop_duration=1", "-c:v", "libx264", "-preset", "slow", "-crf", "20"]
        + ["-pix_fmt", "yuv420p", "-movflags", "+faststart", str(OUT / "start.mp4")],
        check=True,
    )
