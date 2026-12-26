"""Home, Close and Survey of the Knights' silent hulls, before and built, from play.mjs's frames (#2333).

    python3 docs/screenshots/issue-2333/built/play.py <before-dir> <built-dir> <out.jpg> [navy]

It prints the near-white pixels of each frame between the console and the top strip, the panels there included:
luma over 200 of 255, and no more than 60 between the channels.
"""

import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

BEFORE, BUILT, OUT = sys.argv[1:4]
NAVY = sys.argv[4] if len(sys.argv) > 4 else "knights"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans{}.ttf"
BOLD, BODY = ImageFont.truetype(SANS.format("-Bold"), 18), ImageFont.truetype(SANS.format(""), 17)
WIDTH, HEIGHT, GAP, HEAD = 800, 450, 6, 30
page = Image.new("RGB", (2 * WIDTH + GAP, HEAD + 3 * (HEIGHT + HEAD)), (23, 27, 31))
draw = ImageDraw.Draw(page)
for i, title in enumerate(("Before", "Built")):
    draw.text((i * (WIDTH + GAP) + 8, 5), title, (240, 242, 244), BOLD)
for r, name in enumerate(("home", "close", "survey")):
    y = HEAD + r * (HEIGHT + HEAD)
    draw.text((8, y + 5), name.capitalize(), (206, 212, 217), BODY)
    read = []
    for i, folder in enumerate((BEFORE, BUILT)):
        frame = Image.open(f"{folder}/{NAVY}-{name}.png").convert("RGB")
        page.paste(frame.resize((WIDTH, HEIGHT), Image.LANCZOS), (i * (WIDTH + GAP), y + HEAD))
        rgb = np.asarray(frame).astype(int)[120:870, 60:1500]
        luma = rgb @ np.array([0.2126, 0.7152, 0.0722])
        read.append(int(((luma > 200) & (np.ptp(rgb, axis=2) <= 60)).sum()))
    print(f"{NAVY} {name}: {read[0]} near-white pixels before, {read[1]} built")
page.save(OUT, quality=92, subsampling=0)
