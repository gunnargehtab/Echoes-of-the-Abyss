"""Count the wide flashes in a film, as WCAG 2.3.1 counts a general flash, for docs/ui-ux.md §11.

    python3 flashes.py <frames a second> <frame.png> <frame.png> ...
    python3 flashes.py --control

A flash is a pair of opposing changes in relative luminance of 0.1 or more, the darker under 0.8.
It counts where it covers a quarter of any block of 341 x 256, ten degrees of sight at a desk, and
no block may hold more than three in any second. Prints the most that any block holds, and when.
The control is a flicker of five a second and of two, and one too small to count.
"""
import sys

import numpy as np
from PIL import Image

K = 4  # read at a quarter of the size
BLOCK = (256 // K, 341 // K)
LINEAR = np.arange(256) / 255
LINEAR = np.where(LINEAR <= 0.04045, LINEAR / 12.92, ((LINEAR + 0.055) / 1.055) ** 2.4)


def luminance(path):
    a = LINEAR[np.asarray(Image.open(path).convert('RGB'))] @ np.array([0.2126, 0.7152, 0.0722])
    h, w = a.shape[0] // K * K, a.shape[1] // K * K
    return a[:h, :w].reshape(h // K, K, w // K, K).mean((1, 3))


def shares(mask):
    """How much of every block the mask covers."""
    c = np.pad(mask.astype(float).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    h, w = BLOCK
    return (c[h:, w:] - c[:-h, w:] - c[h:, :-w] + c[:-h, :-w]) / (h * w)


def count(frames, fps):
    low = None
    worst = (0, 0.0)
    for i, now in enumerate(frames):
        if low is None:
            low, high, way = now.copy(), now.copy(), np.zeros(now.shape, np.int8)
            shape = shares(now > 9).shape
            last, times = np.zeros(shape, np.int8), np.full((4, *shape), -9.0)
            continue
        # A change is told once, when it has gone far enough from the last turn of that pixel.
        low, high = np.minimum(low, now), np.maximum(high, now)
        up = (way <= 0) & (now - low >= 0.1) & (low < 0.8)
        down = (way >= 0) & (high - now >= 0.1) & (now < 0.8)
        way[up], high[up] = 1, now[up]
        way[down], low[down] = -1, now[down]
        for mask, turn in ((up, 1), (down, -1)):
            wide = shares(mask) >= 0.25
            pair = wide & (last == -turn)
            if pair.any():
                times[:, pair] = np.roll(times[:, pair], 1, 0)
                times[0][pair] = i / fps
                n = int((times[:, pair] > i / fps - 1).sum(0).max())
                worst = max(worst, (n, i / fps), key=lambda w: w[0])
                last[pair] = 0
            last[wide & ~pair] = turn
    return worst


def flicker(hz, area, n=60, fps=30):
    for i in range(n):
        frame = np.full((190, 320), 0.02)
        if (i * hz / fps) % 1 < 0.5:
            frame[:, : int(320 * area)] = 0.5
        yield frame


if sys.argv[1] == '--control':
    for hz, area in ((5, 1), (2, 1), (5, 0.05)):
        print(f'{hz} a second over {area:.0%} of the width: {count(flicker(hz, area), 30)[0]}')
else:
    fps, paths = float(sys.argv[1]), sorted(sys.argv[2:])
    n, at = count((luminance(path) for path in paths), fps)
    print(f'{len(paths)} frames, {len(paths) / fps:g} s: at most {n} in a second' + (f', at {at:.1f} s' if n else ''))
