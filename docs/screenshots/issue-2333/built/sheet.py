"""The pictures of #2333 as built, from silent.mjs's frames.

    python3 docs/screenshots/issue-2333/built/sheet.py <frames-dir> <out-dir>

<frames-dir> holds, for `knights` and `commune`, the frames before the glass was dulled (<navy>-before), the
trial's (<navy>-trial) and the built models' (<navy>-built), and the last two again at Low (<navy>-low-before,
<navy>-low-built). ships.jpg and yards.jpg are before and built, side by side, each picture with its lamp in the
middle; low.jpg is the same at Low. It prints the near-white pixels in every picture: luma over 200 of 255, and no
more than 60 between the channels.
"""

import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

FRAMES, OUT = sys.argv[1:3]
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans{}.ttf"
BOLD, BODY = ImageFont.truetype(SANS.format("-Bold"), 18), ImageFont.truetype(SANS.format(""), 17)
GROUND, INK, MUTED = (23, 27, 31), (240, 242, 244), (206, 212, 217)
WIDTH, HEIGHT, GAP, HEAD = 800, 260, 6, 30

# Title, navy, the frame's name, and the part of it, by its middle and its width.
SHIPS = [
    ("The Responsory, silent", "knights", "Responsory-18-10-silent", (1165, 565), 640),
    ("The Cruiser, silent", "knights", "Cruiser-18--5-silent", (905, 555), 640),
    ("The Responsory at rest", "knights", "Responsory-18-10-rest", (1165, 565), 640),
    ("The Cruiser at rest", "knights", "Cruiser-18--5-rest", (905, 555), 640),
]
YARDS = [
    ("The Knights' Vent Tap", "knights", "VentTap-18-350-rest", (735, 660), 900),
    ("The Knights' Foundry", "knights", "Foundry-18-40-rest", (1180, 575), 900),
    ("The Commune's Vent Tap", "commune", "VentTap-18-10-rest", (1170, 630), 900),
    ("The Commune's Slipway", "commune", "Slipway-18-20-rest", (1463, 480), 900),
]


def part(look, navy, name, middle, span):
    frame = Image.open(f"{FRAMES}/{navy}-{look}/{name}.png").convert("RGB")
    tall = round(span * HEIGHT / WIDTH)
    x0, y0 = min(frame.width - span, middle[0] - span // 2), middle[1] - tall // 2
    return frame.crop((x0, y0, x0 + span, y0 + tall))


def near_white(picture):
    rgb = np.asarray(picture).astype(int)
    luma = rgb @ np.array([0.2126, 0.7152, 0.0722])
    return int(((luma > 200) & (np.ptp(rgb, axis=2) <= 60)).sum())


def sheet(rows, looks, out):
    page = Image.new("RGB", (2 * WIDTH + GAP, HEAD + len(rows) * (HEIGHT + HEAD)), GROUND)
    draw = ImageDraw.Draw(page)
    for i, title in enumerate(("Before", "Built")):
        draw.text((i * (WIDTH + GAP) + 8, 5), title, INK, BOLD)
    for r, (title, navy, name, middle, span) in enumerate(rows):
        y = HEAD + r * (HEIGHT + HEAD)
        draw.text((8, y + 5), title, MUTED, BODY)
        for i, look in enumerate(looks):
            picture = part(look, navy, name, middle, span)
            page.paste(picture.resize((WIDTH, HEIGHT), Image.LANCZOS), (i * (WIDTH + GAP), y + HEAD))
    page.save(f"{OUT}/{out}.jpg", quality=92, subsampling=0)


sheet(SHIPS, ("before", "built"), "ships")
sheet(YARDS, ("before", "built"), "yards")
sheet([SHIPS[0], SHIPS[1], YARDS[0], YARDS[2]], ("low-before", "low-built"), "low")
for title, *row in SHIPS + YARDS:
    read = [near_white(part(look, *row)) for look in ("before", "trial", "built")]
    print(f"{title}: before {read[0]}, the trial {read[1]}, built {read[2]} near-white pixels")
for title, *row in [SHIPS[0], SHIPS[1], YARDS[0], YARDS[2]]:
    read = [near_white(part(look, *row)) for look in ("low-before", "low-built")]
    print(f"{title}, at Low: before {read[0]}, built {read[1]}")
