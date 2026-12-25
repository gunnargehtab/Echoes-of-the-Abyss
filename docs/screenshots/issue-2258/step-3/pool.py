"""How bright the Vent Tap's pool of light and its apron stand (#2258, step 3).

    python docs/screenshots/issue-2258/step-3/pool.py <frame.png> [...]

A frame at 960 x 540 is the yard from 50 degrees, as vent.mjs' `still` takes it, and reads the mean luma of
three boxes, 0.2126 R + 0.7152 G + 0.0722 B of 255: the pool on the apron, the lit mouth, and the apron clear
of the pool. One at 1920 x 1080 is the yard from Close (vent.mjs' `play`), and reads how far the apron stands
over the floor below it, in CIE L*.
"""
import sys

import numpy as np
from PIL import Image

LUMA = np.array([0.2126, 0.7152, 0.0722])
BOXES = {"pool": (585, 285, 650, 338), "mouth": (450, 230, 510, 268), "apron": (500, 440, 560, 480)}
APRON, FLOOR = (935, 330, 985, 346), (840, 430, 900, 470)


def lightness(pixels):
    """CIE L* of a box's mean light."""
    s = pixels.reshape(-1, 3) / 255
    y = np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4).mean(axis=0) @ LUMA
    return 116 * np.cbrt(y) - 16 if y > 216 / 24389 else 24389 / 27 * y


for path in sys.argv[1:]:
    frame = np.asarray(Image.open(path).convert("RGB")).astype(float)
    box = lambda b: frame[b[1] : b[3], b[0] : b[2]]
    if frame.shape[:2] == (540, 960):
        print(path, *(f"{name} {(box(b) @ LUMA).mean():.0f}" for name, b in BOXES.items()))
    elif frame.shape[:2] == (1080, 1920):
        print(path, f"apron {lightness(box(APRON)) - lightness(box(FLOOR)):.1f} L* over the floor")
    else:
        raise SystemExit(f"{path}: {frame.shape[1]} x {frame.shape[0]}, wanted 960 x 540 or 1920 x 1080")
