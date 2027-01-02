"""How far a mark stands out of what is under it: python3 marks.py <with.png> <without.png> ...

Each pair is one frame with the marks over it and the same frame without them. A mark's stroke is
read by its own ink, the amber of an own hull's ring and the red of the rim, and measured against
what it covers, in levels of 255 of luma and in CIELAB dE (76). Prints the median and the tenth
least of each.
"""
import sys

import numpy as np
from PIL import Image


def lab(rgb):
    c = rgb / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    xyz = c @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]])
    f = xyz / np.array([0.9505, 1.0, 1.089])
    f = np.where(f > 0.008856, np.cbrt(f), 7.787 * f + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


INKS = {
    'own ring': lambda r, g, b: (r > 190) & (g > 120) & (g < 200) & (b < 110),
    'red rim': lambda r, g, b: (r > 190) & (g < 90) & (b < 90),
}
for marked, bare in zip(sys.argv[1::2], sys.argv[2::2]):
    a, b = (np.asarray(Image.open(p).convert('RGB')).astype(float) for p in (marked, bare))
    drawn = np.abs(a - b).max(-1) > 24
    dE = np.sqrt(((lab(a) - lab(b)) ** 2).sum(-1))
    luma = np.abs((a - b) @ np.array([0.299, 0.587, 0.114]))
    under = b @ np.array([0.299, 0.587, 0.114])
    for name, ink in INKS.items():
        on = drawn & ink(*np.moveaxis(a, -1, 0))
        if on.sum() < 40:
            continue
        tenth = [np.percentile(v[on], 10) for v in (dE, luma)]
        print(
            f'{marked.split("/")[-1]:32} {name:9} {on.sum():5} px  dE {np.median(dE[on]):5.1f}, a tenth under {tenth[0]:5.1f}'
            f'  luma {np.median(luma[on]):4.0f}, {tenth[1]:3.0f}  brightest under it {under[on].max():3.0f}'
        )
