"""Lay the frames of fall.mjs side by side for README.md.

  python3 docs/screenshots/issue-2429/sheet.py <frames dir> <picked mock-up's dir>

The frames dir holds what fall.mjs wrote with TAG=before, built, hud, m and ring, and with a colour-vision
palette's name for TAG, in that palette; the mock-up's
holds e-H-v3-4.png, e-H-v3-8.png and e-F-v3-4.png, the frames the owner picked from.
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FRAMES, PICK = Path(sys.argv[1]), Path(sys.argv[2])
OUT = Path(__file__).parent
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
GAP, GROUND = 8, (40, 60, 70)


def sheet(name, cells, columns, size, quality=88):
    """`cells`: (file, box of a 1920 x 1080 frame or None, label), read left to right."""
    w, h = size
    rows = -(-len(cells) // columns)
    out = Image.new("RGB", (columns * (w + GAP) - GAP, rows * (h + GAP) - GAP), GROUND)
    pen = ImageDraw.Draw(out)
    for i, (path, box, label) in enumerate(cells):
        frame = Image.open(path).convert("RGB")
        if box:
            k = frame.width / 1920
            frame = frame.crop(tuple(round(v * k) for v in box))
        x, y = (i % columns) * (w + GAP), (i // columns) * (h + GAP)
        out.paste(frame.resize((w, h), Image.LANCZOS), (x, y))
        font = ImageFont.truetype(FONT, 17)
        pen.rectangle([x, y, x + pen.textlength(label, font=font) + 16, y + 28], fill=(0, 0, 0))
        pen.text((x + 8, y + 4), label, fill="white", font=font)
    out.save(OUT / name, quality=quality)
    print(name, out.size)


COURT, PIER = (500, 60, 1400, 620), (575, 150, 1350, 632)
sheet(
    "opening.jpg",
    [
        (FRAMES / "before-H-4.png", COURT, "Before, 4 s after the fall"),
        (PICK / "e-H-v3-4.png", COURT, "The mock-up picked, 4 s"),
        (FRAMES / "built-H-4.png", COURT, "Built, 4 s"),
        (FRAMES / "before-H-8.png", COURT, "Before, 8 s"),
        (PICK / "e-H-v3-8.png", COURT, "The mock-up picked, 8 s"),
        (FRAMES / "built-H-8.png", COURT, "Built, 8 s"),
    ],
    3,
    (640, 398),
)
sheet(
    "pier.jpg",
    [
        (FRAMES / "before-F-4.png", PIER, "Before"),
        (PICK / "e-F-v3-4.png", PIER, "The mock-up picked, 4 s after"),
        (FRAMES / "built-F-4.png", PIER, "Built, 4 s"),
    ],
    3,
    (640, 398),
)
sheet(
    "survey.jpg",
    [
        (FRAMES / "before-S-8.png", None, "Before"),
        (FRAMES / "built-S-8.png", None, "Built, 8 s after the fall"),
    ],
    2,
    (960, 540),
)
sheet(
    "moments.jpg",
    [
        (FRAMES / f"m-H-{s}.png", (495, 60, 1425, 583), f"{s} s after the fall")
        for s in ("0.2", "0.6", "1.5", "2.5", "4", "6", "8", "10", "12", "14", "17", "20")
    ],
    4,
    (480, 270),
)
# rings.py's cuts, whole pixels: the flight at the opening, with the HUD.
(OUT / "rings").mkdir(exist_ok=True)
for second, name in (("4", "4s"), ("8", "8s"), ("10", "10s"), ("20.4", "down")):
    cut = Image.open(FRAMES / f"ring-H-{second}.png").convert("RGB").crop((800, 370, 1120, 530))
    cut.save(OUT / "rings" / f"{name}.png", optimize=True)
for palette in ("protanopia", "deuteranopia", "tritanopia"):
    for second, name in (("8", "8s"), ("20.4", "down")):
        cut = Image.open(FRAMES / f"{palette}-H-{second}.png").convert("RGB").crop((800, 370, 1120, 530))
        cut.save(OUT / "rings" / f"{palette}-{name}.png", optimize=True)
for name, frame in (("hud-opening.jpg", "hud-H-8.png"), ("hud-pier.jpg", "hud-F-8.png")):
    Image.open(FRAMES / frame).convert("RGB").save(OUT / name, quality=88)
