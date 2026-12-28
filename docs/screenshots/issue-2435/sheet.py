"""Lay the frames of fall.mjs side by side for README.md.

  python3 docs/screenshots/issue-2435/sheet.py <frames dir> <the picked film's frames> [<a second dir, for the clip>]

The frames dir holds what fall.mjs wrote with TAG=before and TAG=built, and the film's dir holds the
frames of the film the owner picked, e-v2-L-1.500.jpg and so on, from the same camera. With the clip's
frames (CLIP=1 TAG=clip POSES=H,C) it lays those side by side as well and writes clip.mp4.
"""

import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFont

FRAMES, PICK = Path(sys.argv[1]), Path(sys.argv[2])
OUT = Path(__file__).parent
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
GAP, GROUND = 8, (40, 60, 70)
# Boxes of a 1280 x 720 frame.
COURT, OPENING, WHOLE = (200, 20, 1080, 515), (330, 40, 950, 389), (0, 0, 1280, 720)
UNDER = (320, 0, 960, 360)


def cut(path, box, size):
    frame = Image.open(path).convert("RGB")
    k = frame.width / 1280
    return frame.crop(tuple(round(v * k) for v in box)).resize(size, Image.LANCZOS)


def label(pen, x, y, text):
    font = ImageFont.truetype(FONT, 17)
    pen.rectangle([x, y, x + pen.textlength(text, font=font) + 16, y + 28], fill=(0, 0, 0))
    pen.text((x + 8, y + 4), text, fill="white", font=font)


def sheet(name, cells, columns, size, quality=88):
    """`cells`: (file, box, label), read left to right."""
    w, h = size
    rows = -(-len(cells) // columns)
    out = Image.new("RGB", (columns * (w + GAP) - GAP, rows * (h + GAP) - GAP), GROUND)
    pen = ImageDraw.Draw(out)
    for i, (path, box, text) in enumerate(cells):
        x, y = (i % columns) * (w + GAP), (i // columns) * (h + GAP)
        out.paste(cut(path, box, size), (x, y))
        label(pen, x, y, text)
    out.save(OUT / name, quality=quality)
    print(name, out.size)


SECONDS = ["0.75", "1.5", "2.25", "3"]
sheet(
    "court.jpg",
    [
        cell
        for s in SECONDS
        for cell in (
            (FRAMES / f"before-C-{s}.png", COURT, f"Before, {s} s after the change"),
            (PICK / f"e-v2-L-{float(s):.3f}.jpg", COURT, f"The film picked, {s} s"),
            (FRAMES / f"built-C-{s}.png", COURT, f"Built, {s} s"),
        )
    ],
    3,
    (640, 360),
)
sheet(
    "moments.jpg",
    [(FRAMES / "built-H-before.png", OPENING, "Before the change")]
    + [
        (FRAMES / f"built-H-{s}.png", OPENING, f"{s} s")
        for s in ["0", "0.5", "1", "1.25", "1.5", "1.75", "2", "2.5", "3", "3.5", "4"]
    ],
    4,
    (476, 268),
)
sheet(
    "row.jpg",
    [
        (FRAMES / f"built-{pose}-{s}.png", WHOLE, text)
        for pose, where in (("E", "The row's east end"), ("W", "The whole map"))
        for s, text in (
            ("before", f"{where}, before"),
            ("0", "The change"),
            ("2.5", "2.5 s"),
            ("3.5", "3.5 s"),
            ("5", "5 s"),
        )
    ],
    5,
    (380, 214),
)

sheet(
    "centred.jpg",
    [
        (FRAMES / f"{tag}-A-{s}.png", WHOLE, f"{name}, {text}")
        for tag, name in (("before", "Before"), ("built", "Built"))
        for s, text in (
            ("before", "the arch standing"),
            ("0", "the change"),
            ("1", "1 s"),
            ("2", "2 s"),
            ("3", "3 s"),
            ("5", "5 s"),
        )
    ],
    6,
    (316, 178),
)

sheet(
    "opening.jpg",
    [
        (FRAMES / f"{tag}-U-{s}.png", UNDER, f"{name}, {text}")
        for tag, name in (("before", "Before"), ("built", "Built"))
        for s, text in (
            ("before", "the arch standing"),
            ("0", "the change"),
            ("1", "1 s"),
            ("3", "3 s"),
            ("5", "5 s"),
        )
    ],
    5,
    (380, 214),
)

# The frame of the change against one from before it, and six times what differs.
w, h = 640, 360
first = Image.new("RGB", (3 * (w + GAP) - GAP, 2 * (h + GAP) - GAP), GROUND)
pen = ImageDraw.Draw(first)
for row, pose in enumerate("HC"):
    was, now = (Image.open(FRAMES / f"built-{pose}-{s}.png").convert("RGB") for s in ("before", "0"))
    apart = ImageChops.difference(was, now).point(lambda v: min(255, 6 * v))
    labels = ("Before the change", "The frame of the change", "What differs, six times over")
    for col, (frame, text) in enumerate(zip((was, now, apart), labels)):
        x, y = col * (w + GAP), row * (h + GAP)
        first.paste(frame.resize((w, h), Image.LANCZOS), (x, y))
        label(pen, x, y, text)
first.save(OUT / "first-frame.jpg", quality=88)
print("first-frame.jpg", first.size)

if len(sys.argv) > 3:
    clip = Path(sys.argv[3])
    count = len(list(clip.glob("clip-C-*.png")))
    with tempfile.TemporaryDirectory() as laid:
        for k in range(count):
            out = Image.new("RGB", (2 * 800 + GAP, 450), GROUND)
            out.paste(cut(clip / f"clip-H-{k:03d}.png", OPENING, (800, 450)), (0, 0))
            out.paste(cut(clip / f"clip-C-{k:03d}.png", COURT, (800, 450)), (800 + GAP, 0))
            out.save(f"{laid}/{k:03d}.png")
        hold = "tpad=start_mode=clone:start_duration=1:stop_mode=clone:stop_duration=1"
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-framerate", "12", "-i", f"{laid}/%03d.png"]
            + ["-vf", hold, "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p"]
            + ["-movflags", "+faststart", str(OUT / "clip.mp4")],
            check=True,
        )
        print("clip.mp4", count, "frames")
