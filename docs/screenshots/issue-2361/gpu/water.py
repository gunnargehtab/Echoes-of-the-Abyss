"""The open water behind the map, and the far ground against it, before and after.

  python docs/screenshots/issue-2361/gpu/water.py <dir-before> <dir-after>

Reads the stills ../water.mjs takes, the clip's from `clip/` in each folder. Boxes are x0, y0, x1, y1
in a 1920 x 1080 still, or in the clip's 1280 x 720. A water box holds no ground, panel or large animal
in either still.
"""
import sys

import numpy as np
from PIL import Image

PATCH = 24
WATER = [
    ("divide-high-in", "over the horizon", (0, 0, 1920, 240)),
    ("divide-high-in", "under the near edge", (0, 864, 1920, 1080)),
    ("divide-high-kelp", "over the horizon", (0, 0, 1920, 216)),
    ("crater-high-home", "over the horizon", (408, 72, 1536, 240)),
    ("crater-high-low", "over the horizon", (0, 0, 1920, 240)),
]
COLOURS = [
    ("divide-high-kelp", "the vent field's ridge", (1140, 252, 1420, 276)),
    ("divide-high-kelp", "the water over it", (1100, 150, 1500, 210)),
    ("crater-high-home", "the far garden", (900, 320, 1300, 360)),
    ("crater-high-close", "the water over eye level", (420, 120, 900, 300)),
    ("crater-high-close", "the water at eye level", (420, 520, 560, 560)),
    ("divide-high-survey", "the sea west of the map", (100, 300, 560, 800)),
    ("crater-high-survey", "the sea west of the crater", (420, 120, 620, 700)),
    ("clip/clip-094", "the top of a near wall", (724, 215, 816, 225)),
    ("clip/clip-094", "the water over it", (760, 190, 860, 202)),
]


def read(folder, name, box):
    x0, y0, x1, y1 = box
    return np.asarray(Image.open(f"{folder}/{name}.png").convert("RGB"))[y0:y1, x0:x1].astype(int)


def step(a):
    """The widest difference in a channel between two patches side by side, or one over the other.
    A patch is the median of 24 x 24 pixels, so snow and small life do not count."""
    rows, cols = a.shape[0] // PATCH, a.shape[1] // PATCH
    p = np.median(a[: rows * PATCH, : cols * PATCH].reshape(rows, PATCH, cols, PATCH, 3), axis=(1, 3))
    return round(max(np.abs(np.diff(p, axis=1)).max(), np.abs(np.diff(p, axis=0)).max()))


def colour(a):
    return tuple(round(v) for v in np.median(a.reshape(-1, 3), axis=0))


dirs = sys.argv[1:3]
print("The widest step between two patches of open water, of 255: before, after")
for name, where, box in WATER:
    print(f"  {name}, {where}:", *(step(read(d, name, box)) for d in dirs))
print("Median colours: before, after")
for name, what, box in COLOURS:
    print(f"  {name}, {what}:", *(colour(read(d, name, box)) for d in dirs))
