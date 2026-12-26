"""How far each lantern's light moved between two folders lanterns.mjs took.

    python lanterns.py <before dir> <after dir>

A light is a patch of touching violet pixels, `jelly-lantern`'s hue in the standard palette. One of 12 pixels or
more is matched with the nearest in the other still, middle to middle, each weighed by its light.
"""
import os
import sys

import numpy as np
from PIL import Image


def lights(path):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(float)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    violet = (b > g * 1.35) & (r > g * 1.25) & (r + b > 90)
    light = rgb.sum(2) / 765
    left, found = set(zip(*np.nonzero(violet))), []
    while left:
        edge, patch = [left.pop()], []
        while edge:
            y, x = edge.pop()
            patch.append((y, x))
            near = {(y + dy, x + dx) for dy in (-1, 0, 1) for dx in (-1, 0, 1)} & left
            left -= near
            edge.extend(near)
        ys, xs = np.array(patch).T
        w = light[ys, xs]
        found.append((np.array([(xs * w).sum(), (ys * w).sum()]) / w.sum(), len(patch)))
    return found, light[violet].sum()


if __name__ == '__main__':
    before, after = sys.argv[1:3]
    for name in ('trench', 'field', 'one'):
        a, b = (os.path.join(d, next(f for f in os.listdir(d) if f.endswith(f'lanterns-{name}.png'))) for d in (before, after))
        (mine, light), (theirs, then) = lights(a), lights(b)
        moved = [min(np.hypot(*(at - other)) for other, _ in theirs) for at, n in mine if n >= 12]
        print(f'{name:7} {len(moved):3} lights, moved {np.median(moved):.2f} px in the median and {max(moved):.2f} at most; violet light {light:.0f} and {then:.0f}')
