"""How bright each side of a sheet is, out of the committed sheet itself (docs/screenshots/issue-2417/sheet.py joins one).

    python docs/screenshots/issue-2424/light.py <sheet.jpg> <row name>...

A row a camera, before on the left and after on the right. It prints the mean of the values as displayed, by Rec. 709's
weights and of 255, as the ladder measures a pixel (packages/frontend/src/game/ladder.ts `encodedLuminance`). Then it
prints how much of the side is paler than the ladder's comparisons hold over: 11.8 % in tritanopia, 17.3 % in
deuteranopia and protanopia, and 18.8 % in the standard palette (docs/art-direction.md, "A mark on the lit world").
"""
import sys

import numpy as np
from PIL import Image

W, H, GAP = 960, 540, 8
WEIGHTS = np.array((0.2126, 0.7152, 0.0722))
LIMITS = (0.118, 0.173, 0.188)


sheet, *names = sys.argv[1:]
page = np.asarray(Image.open(sheet).convert('RGB')).astype(float)
if page.shape[0] != len(names) * H + (len(names) - 1) * GAP:
    raise SystemExit(f'{sheet} is {page.shape[0]} px high, and not {len(names)} rows')
for row, name in enumerate(names):
    top = row * (H + GAP)
    before, after = page[top : top + H, :W], page[top : top + H, W + GAP :]
    luma = [side @ WEIGHTS for side in (before, after)]
    paler = [[100 * (side > 255 * limit).mean() for limit in LIMITS] for side in luma]
    print(f'{name}: mean {luma[0].mean():.1f} before, {luma[1].mean():.1f} after; paler than 11.8, 17.3 and 18.8 %: '
          + ' before, '.join(', '.join(f'{share:.1f} %' for share in side) for side in paler) + ' after')
