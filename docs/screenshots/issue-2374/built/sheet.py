"""The pictures of #2374 as built, from wall.mjs's frames of `main` and of the change.

    python3 docs/screenshots/issue-2374/built/sheet.py <main-dir> <built-dir> <mock-up-dir> <out-dir>

play.jpg is Home and Close over the west edge, and both over the south edge, before and built, from the edge
line down, and Survey whole. in-before.jpg and in-built.jpg are the low camera whole. It prints what the wall and the water
under it read, and the widest step between two neighbouring patches of twelve rows down the frame, of 255.
"""

import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

MAIN, BUILT, MOCK, OUT = sys.argv[1:5]
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans{}.ttf"
BOLD, BODY = ImageFont.truetype(SANS.format("-Bold"), 19), ImageFont.truetype(SANS.format(""), 17)
GROUND, INK, MUTED = (23, 27, 31), (240, 242, 244), (190, 198, 204)
FILES = {
    "before": f"{MAIN}/{{}}-built.png",
    "built": f"{BUILT}/{{}}-built.png",
    "mock-up": f"{MOCK}/{{}}-water.png",
}


def frame(which, camera):
    return Image.open(FILES[which].format(camera)).convert("RGB")


ROWS = [
    ("Home, over the west edge", "home", (0, 560, 1920, 1080)),
    ("Close, over the west edge", "close", (0, 560, 1920, 1080)),
    ("Home, over the south edge", "south", (0, 560, 1920, 1080)),
    ("Close, over the south edge", "south-close", (0, 560, 1920, 1080)),
    ("Survey", "survey", (0, 0, 1920, 1080)),
]
WIDTH, GAP, HEAD = 960, 6, 34
TALL = [WIDTH * (box[3] - box[1]) // (box[2] - box[0]) for _, _, box in ROWS]
sheet = Image.new("RGB", (2 * WIDTH + GAP, HEAD + sum(TALL) + len(ROWS) * HEAD), GROUND)
draw = ImageDraw.Draw(sheet)
for i, title in enumerate(("Before", "Built")):
    draw.text((i * (WIDTH + GAP) + 10, 7), title, INK, BOLD)
for r, (title, camera, box) in enumerate(ROWS):
    y = HEAD + sum(TALL[:r]) + r * HEAD
    draw.text((10, y + 7), title, MUTED, BODY)
    for i, which in enumerate(("before", "built")):
        part = frame(which, camera).crop(box).resize((WIDTH, TALL[r]), Image.LANCZOS)
        sheet.paste(part, (i * (WIDTH + GAP), y + HEAD))
sheet.save(f"{OUT}/play.jpg", quality=93, subsampling=0)

for which in ("before", "built"):
    frame(which, "in").resize((1600, 900), Image.LANCZOS).save(
        f"{OUT}/in-{which}.jpg", quality=93, subsampling=0
    )
for which in FILES:
    column = np.median(np.asarray(frame(which, "in")).astype(float)[:, 250:420], axis=1)
    patches = [column[row : row + 12].mean(axis=0) for row in range(600, 1068, 12)]
    steps = [np.abs(b - a).max() for a, b in zip(patches, patches[1:])]
    read = [np.round(column[row]).astype(int).tolist() for row in (700, 1040)]
    print(f"{which:8} wall {read[0]}, water under it {read[1]}, widest step {max(steps):.1f}")
apart = np.abs(
    np.asarray(frame("built", "in")).astype(int) - np.asarray(frame("mock-up", "in")).astype(int)
).max(axis=2)[700:]
print(f"built beside the mock-up, from the edge line down: {(apart > 2).mean():.2%} moved over 2")
