"""How a navy's base reads (#2258), off frames of frames.mjs at the same cameras as the masks.

  python3 docs/screenshots/issue-2258/contrast.py ground <yards-mask> <survey frame> [...]
  python3 docs/screenshots/issue-2258/contrast.py ships <yards-mask> <ships-mask> <near frame> [...]

`ground` prints how much lighter the Bastion and the Foundry are than the ground 6 to 14 pixels round
them, in CIE L*. `ships` prints the median luma of 255 of the two yards and of the ships at rest beside
them, and how far apart their mean colours are in CIE Lab. What is over luma 105 is a lamp and is left
out of it. The masks are masks/, drawn from the mock-up with the yards or the ships in white.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter

WEIGHTS = np.array([0.2126, 0.7152, 0.0722])
TO_XYZ = np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]])


def load(path):
    return np.asarray(Image.open(path).convert('RGB')).astype(float)


def mask(path):
    return np.asarray(Image.open(path).convert('L')) > 127


def grow(m, by):
    white = Image.fromarray((m * 255).astype('uint8'))
    return np.asarray(white.filter(ImageFilter.MaxFilter(2 * by + 1))) > 0


def lab(rgb):
    c = rgb / 255
    linear = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    xyz = linear @ TO_XYZ / [0.9505, 1, 1.089]
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


mode, *args = sys.argv[1:]
if mode == 'ground':
    yards = mask(args[0])
    ring = grow(yards, 14) & ~grow(yards, 6)
    for path in args[1:]:
        light = lab(load(path))[..., 0]
        base, ground = light[yards].mean(), light[ring].mean()
        print(f'{path.split("/")[-1]:40s} L* {base:4.1f} over {ground:3.1f}: {base - ground:4.1f}')
elif mode == 'ships':
    yards, ships = mask(args[0]), mask(args[1])
    for path in args[2:]:
        a = load(path)
        luma = a @ WEIGHTS
        y, s = [m & (luma <= 105) for m in (yards, ships)]
        apart = np.linalg.norm(lab(a[y]).mean(0) - lab(a[s]).mean(0))
        print(f'{path.split("/")[-1]:40s} yards {np.median(luma[y]):4.1f}, ships {np.median(luma[s]):4.1f}, {apart:4.1f} apart')
else:
    raise SystemExit(__doc__)
