"""How far a mark stands out of what is under it: python3 marks.py <the marks take's folder>

Each moment is one frame with the marks over it and the same frame without them, and 0 is the
storm asleep. The ships and the camera stand still, so a mark lies on the same pixels in every
one. Its pixels are those that wear its ink, an own ring's amber or the rim's red, in at least
half of the frames, and every frame is read on all of them: a strike that washed the ink out
would be missed if each frame were asked where its own marks are.

Prints CIELAB dE (76) between the mark and what it covers, the median and the least of the best
nineteen in twenty, and the same where what it covers is over half white.
"""
import pathlib
import sys

import numpy as np
from PIL import Image

# The films' crop of the frame, which the HUD's own panels stand outside.
X, Y, W, H = 60, 66, 1080, 490


def read(path):
    return np.asarray(Image.open(path).convert('RGB').crop((X, Y, X + W, Y + H))).astype(float)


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
folder = pathlib.Path(sys.argv[1])
for camera in ('home', 'low'):
    paths = sorted(p for p in folder.glob(f'marks-{camera}-*.png') if not p.stem.endswith('-bare'))
    pairs = [(p.stem.split('-')[-1], read(p), read(p.with_name(f'{p.stem}-bare.png'))) for p in paths]
    for name, ink in INKS.items():
        worn = sum((ink(*np.moveaxis(a, -1, 0)) & (np.abs(a - b).max(-1) > 24)).astype(int) for _, a, b in pairs)
        on = worn * 2 >= len(pairs)
        for ms, a, b in pairs:
            stands = np.sqrt(((lab(a) - lab(b)) ** 2).sum(-1))[on]
            white = (b @ np.array([0.299, 0.587, 0.114]))[on] > 128
            over = f', and {np.median(stands[white]):.0f} over half white ({white.sum()} px)' if white.sum() > 20 else ''
            when = 'asleep' if int(ms) == 0 else f'{int(ms) / 1000:g} s'
            print(f'{camera:4} {name} {when:>8}: dE {np.median(stands):3.0f}, {np.percentile(stands, 5):3.0f}{over}')
