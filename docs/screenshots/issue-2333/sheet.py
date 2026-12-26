"""The pictures of #2333's call, from silent.mjs's frames.

    python3 docs/screenshots/issue-2333/sheet.py <frames-dir> <out-dir>

<frames-dir> holds knights-built, knights-trial, commune-built and commune-trial. Each sheet is drawn twice,
as built and in the trial, frame for frame, and every picture has its lamp in the middle: the page lays one
sheet over the other, and the seam between them falls on the glass. It prints the near-white pixels in
every picture: luma over 200 of 255, and no more than 60 between the channels.
"""

import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

FRAMES, OUT = sys.argv[1:3]
BODY = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17)
GROUND, MUTED = (23, 27, 31), (206, 212, 217)
WIDTH, HEAD = 1200, 30

# Title, navy, the frame's name, and the part of it, by its middle and its width.
SHEETS = {
    "ships": [
        ("The Responsory, silent", "knights", "Responsory-18-10-silent", (1165, 565), 640),
        ("The Cruiser, silent", "knights", "Cruiser-18--5-silent", (905, 555), 640),
        ("The Responsory at rest", "knights", "Responsory-18-10-rest", (1165, 565), 640),
        ("The Cruiser at rest", "knights", "Cruiser-18--5-rest", (905, 555), 640),
    ],
    "yards": [
        ("The Knights' Vent Tap", "knights", "VentTap-18-350-rest", (735, 660), 900),
        ("The Knights' Foundry", "knights", "Foundry-18-40-rest", (1180, 575), 900),
        ("The Commune's Vent Tap", "commune", "VentTap-18-10-rest", (1170, 630), 900),
        ("The Commune's Slipway", "commune", "Slipway-18-20-rest", (1463, 480), 900),
    ],
}


def sheet(rows, look):
    height = 300
    out = Image.new("RGB", (WIDTH, len(rows) * (height + HEAD)), GROUND)
    draw = ImageDraw.Draw(out)
    for i, (title, navy, name, (cx, cy), span) in enumerate(rows):
        frame = Image.open(f"{FRAMES}/{navy}-{look}/{name}.png").convert("RGB")
        tall = round(span * height / WIDTH)
        x0, y0 = min(frame.width - span, cx - span // 2), cy - tall // 2
        part = frame.crop((x0, y0, x0 + span, y0 + tall))
        rgb = np.asarray(part).astype(int)
        luma = rgb @ np.array([0.2126, 0.7152, 0.0722])
        white = int(((luma > 200) & (np.ptp(rgb, axis=2) <= 60)).sum())
        print(f"{look:6} {title}: {white} near-white pixels")
        out.paste(part.resize((WIDTH, height), Image.LANCZOS), (0, i * (height + HEAD) + HEAD))
        draw.text((8, i * (height + HEAD) + 5), title, MUTED, BODY)
    return out


for look in ("built", "trial"):
    for name, rows in SHEETS.items():
        sheet(rows, look).save(f"{OUT}/{name}-{look}.jpg", quality=92, subsampling=0)
