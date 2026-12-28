"""The page's pairs, out of what docs/screenshots/issue-2368/reef/walls.mjs took with WAYS=drawn.

    python docs/screenshots/issue-2417/sheet.py <before dir> <after dir> <out.jpg> <camera>...

Each camera is a row, `main` on the left and the change on the right. A folder may name another way of that script's
to take from it, as `<dir>@cells`. It also prints how dark each frame is, as
docs/screenshots/issue-2368/reef/sheet.py counts it: a pixel is dark under 2 % of white, by Rec. 709's luma of the
values as displayed.
"""
import os
import sys

import numpy as np
from PIL import Image

W, GAP = 960, 8


def find(folders, camera):
    for folder in folders.split(','):
        folder, _, way = folder.partition('@')
        for name in sorted(os.listdir(folder)):
            if name.endswith(f'-{way or "drawn"}-{camera}.png'):
                return Image.open(os.path.join(folder, name)).convert('RGB')
    raise SystemExit(f'no {camera} in {folders}')


def dark(image):
    return (np.asarray(image).astype(float) @ (0.2126, 0.7152, 0.0722) < 255 * 0.02).mean() * 100


before, after, out, *cameras = sys.argv[1:]
rows = []
for camera in cameras:
    pair = [find(before, camera), find(after, camera)]
    print(f'{camera}: dark {dark(pair[0]):.1f} % before, {dark(pair[1]):.1f} % after')
    rows.append([image.resize((W, W * image.height // image.width), Image.LANCZOS) for image in pair])
height = sum(row[0].height for row in rows) + GAP * (len(rows) - 1)
page = Image.new('RGB', (2 * W + GAP, height), (24, 28, 32))
y = 0
for left, right in rows:
    page.paste(left, (0, y))
    page.paste(right, (W + GAP, y))
    y += left.height + GAP
page.save(out, quality=88)
