"""The pictures of #2374's call, from wall.mjs's frames.

    python3 docs/screenshots/issue-2374/sheet.py <frames-dir> <out-dir>

options.jpg lays today's wall beside the two fixes: from the low camera, at the wall's foot with every
channel doubled, and over two edges with the HUD on. in-today.jpg, in-low.jpg and in-water.jpg are the low
camera whole. It prints what each wall and the water under it read, and the widest step between two
neighbouring patches of twelve rows down the frame, of 255.
"""

import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

FRAMES, OUT = sys.argv[1:3]
WALLS = [("today", "As it is"), ("low", "1: Low's wall"), ("water", "2: open water")]
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans{}.ttf"
BOLD, BODY = ImageFont.truetype(SANS.format("-Bold"), 19), ImageFont.truetype(SANS.format(""), 17)
GROUND, INK, MUTED = (23, 27, 31), (240, 242, 244), (190, 198, 204)


def frame(camera, wall):
    return Image.open(f"{FRAMES}/{camera}-{wall}.png").convert("RGB")


def doubled(image):
    return Image.fromarray(np.minimum(255, np.asarray(image).astype(int) * 2).astype("uint8"))


# Title, camera, the part of the 1920 x 1080 frame, and whether it is drawn twice as bright.
ROWS = [
    ("A low camera outside the Ventfront Divide", "in", (0, 300, 1920, 1080), False),
    ("The wall's foot in that picture, twice as bright", "in", (0, 640, 800, 965), True),
    ("Close over the west edge", "close", (380, 500, 1720, 850), False),
    ("Close over the south edge", "south-close", (380, 560, 1720, 850), False),
]
WIDTH, GAP, HEAD = 640, 6, 34
heights = [round(WIDTH * (y1 - y0) / (x1 - x0)) for _, _, (x0, y0, x1, y1), _ in ROWS]
sheet = Image.new("RGB", (3 * WIDTH + 2 * GAP, HEAD + sum(h + HEAD for h in heights)), GROUND)
draw = ImageDraw.Draw(sheet)
for i, (_, title) in enumerate(WALLS):
    draw.text((i * (WIDTH + GAP) + 10, 7), title, INK, BOLD)
y = HEAD
for (title, camera, box, bright), height in zip(ROWS, heights):
    draw.text((10, y + 7), title, MUTED, BODY)
    for i, (wall, _) in enumerate(WALLS):
        part = frame(camera, wall).crop(box).resize((WIDTH, height), Image.LANCZOS)
        sheet.paste(doubled(part) if bright else part, (i * (WIDTH + GAP), y + HEAD))
    y += height + HEAD
sheet.save(f"{OUT}/options.jpg", quality=93, subsampling=0)

for wall in ("today", "low", "water"):
    frame("in", wall).resize((1600, 900), Image.LANCZOS).save(
        f"{OUT}/in-{wall}.jpg", quality=93, subsampling=0
    )

for wall in ("low-quality", "today", "low", "water"):
    column = np.median(np.asarray(frame("in", wall)).astype(float)[:, 250:420], axis=1)
    patches = [column[row : row + 12].mean(axis=0) for row in range(600, 1068, 12)]
    steps = [np.abs(b - a).max() for a, b in zip(patches, patches[1:])]
    read = [np.round(column[row]).astype(int).tolist() for row in (700, 1040)]
    print(f"{wall:12} wall {read[0]}, water under it {read[1]}, widest step {max(steps):.1f}")
