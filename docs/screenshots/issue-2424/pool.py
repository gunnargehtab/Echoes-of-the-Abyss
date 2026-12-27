"""How bright a searchlight's pool on a wall is, before and after, out of the committed sheet itself (beam.mjs).

    python docs/screenshots/issue-2424/pool.py docs/screenshots/issue-2424/beam.jpg

A row a camera, the walls as #2417 left them on the left and the ribbed ones on the right. The pool is what is amber on
both sides, up and left of the hull's bow, where the ground behind it is teal. It prints the mean of the values as
displayed, by Rec. 709's weights and of 255, and what the brightest twentieth of the pool passes.
"""
import sys

import numpy as np
from PIL import Image

W, H, GAP = 960, 540, 8
WEIGHTS = np.array((0.2126, 0.7152, 0.0722))
#: Where each camera sees the pool, clear of the hull and its lamps: left, top, right, bottom.
POOLS = {'side': (340, 180, 447, 327), 'over': (384, 168, 516, 264)}

page = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
for row, (name, (left, top, right, bottom)) in enumerate(POOLS.items()):
    y = row * (H + GAP)
    pair = [page[y + top : y + bottom, x + left : x + right] for x in (0, W + GAP)]
    amber = np.logical_and.reduce([(side[..., 0] > 110) & (side[..., 0] - side[..., 2] > 40) for side in pair])
    before, after = [(side @ WEIGHTS)[amber] for side in pair]
    print(f'{name}, {amber.sum()} pixels: mean {before.mean():.0f} before, {after.mean():.0f} after; '
          f'the brightest twentieth over {np.percentile(before, 95):.0f} before, {np.percentile(after, 95):.0f} after')
