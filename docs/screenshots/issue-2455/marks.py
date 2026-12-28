"""How much of a view is too close to a ring's ink for the ring to stand out: under 3:1, in each palette's own inks.

    python docs/screenshots/issue-2455/marks.py <picture> [<picture> ...]

A ring round a hull wears its loudness, `sigLow`, `sigMid` or `sigHigh` (packages/frontend/src/game/palette.ts).
The palette goes by the picture's name, `-deuteranopia`, `-protanopia` or `-tritanopia`, and is the standard one without.
"""
import re
import sys

import numpy as np
from PIL import Image

NAMES = ('standard', 'deuteranopia', 'protanopia', 'tritanopia')
BANDS = ('sigLow', 'sigMid', 'sigHigh')
source = open('packages/frontend/src/game/palette.ts', encoding='utf8').read()
found = [re.findall(rf'{band}: 0x([0-9a-f]{{6}})', source) for band in BANDS]
assert all(len(inks) == len(NAMES) for inks in found), 'palette.ts lists an ink a palette, in this order'
INKS = {name: [inks[i] for inks in found] for i, name in enumerate(NAMES)}


def luminance(rgb):
    """WCAG's relative luminance of colours 0 to 1."""
    linear = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4)
    return linear @ np.array([0.2126, 0.7152, 0.0722])


print(f'{"":34}{"brightest 1 %":>14}' + ''.join(f'{band:>9}' for band in BANDS))
for path in sys.argv[1:]:
    name = next((name for name in NAMES[1:] if f'-{name}.' in path), 'standard')
    ground = luminance(np.asarray(Image.open(path).convert('RGB')) / 255)
    shares = []
    for ink in INKS[name]:
        mark = luminance(np.array([int(ink[k : k + 2], 16) for k in (0, 2, 4)]) / 255)
        ratio = (np.maximum(ground, mark) + 0.05) / (np.minimum(ground, mark) + 0.05)
        shares.append(100 * (ratio < 3).mean())
    label = '/'.join(path.split('/')[-2:])
    print(f'{label:34}{np.quantile(ground, 0.99):14.3f}' + ''.join(f'{share:7.1f} %' for share in shares))
