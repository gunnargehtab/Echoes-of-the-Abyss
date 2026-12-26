"""The page's pictures out of what walls.mjs took, and how dark each view is.

    python docs/screenshots/issue-2368/reef/sheet.py <ways dir> <hud dir> [<out dir>]

<ways dir> holds WAYS="none built more every", and <hud dir> HUD=1 CAMS="home corridor above oblique". A pixel is dark
under 2 % of white, by Rec. 709's luma of the values as displayed. With no <out dir> it only prints the shares.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

INK, GROUND = (214, 222, 228), (24, 28, 32)
NAMES = {'none': 'Before', 'built': 'Built', 'more': 'More light', 'every': 'A colony on every cell'}


def path(folder, way, camera):
    return os.path.join(folder, next(f for f in sorted(os.listdir(folder)) if f.endswith(f'-{way}-{camera}.png')))


def dark(file):
    rgb = np.asarray(Image.open(file).convert('RGB')).astype(float)
    return (rgb @ (0.2126, 0.7152, 0.0722) < 255 * 0.02).mean() * 100


def sheet(folder, ways, cameras, w, out):
    """A column a way, named in a strip over it, and a row a camera."""
    h, gap, head = w * 9 // 16, 12, 40 if len(ways) > 1 else 0
    font = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf' if os.name == 'nt' else 'DejaVuSans.ttf', 20)
    im = Image.new('RGB', (len(ways) * (w + gap) - gap, head + len(cameras) * (h + gap) - gap), GROUND)
    for col, way in enumerate(ways):
        if head:
            ImageDraw.Draw(im).text((col * (w + gap) + 10, 6), NAMES[way], font=font, fill=INK)
        for row, camera in enumerate(cameras):
            still = Image.open(path(folder, way, camera)).convert('RGB').resize((w, h), Image.LANCZOS)
            im.paste(still, (col * (w + gap), head + row * (h + gap)))
    im.save(out, quality=88)


if __name__ == '__main__':
    ways, hud = sys.argv[1:3]
    print(f"{'':10}" + ''.join(f'{NAMES[way]:>24}' for way in NAMES))
    for camera in ('corridor', 'arch', 'along', 'overview', 'outside', 'above', 'oblique'):
        print(f'{camera:10}' + ''.join(f'{dark(path(ways, way, camera)):23.1f}%' for way in NAMES))
    if len(sys.argv) > 3:
        out = sys.argv[3]
        sheet(ways, ('none', 'built'), ('corridor', 'along', 'overview', 'above'), 800, os.path.join(out, 'walls.jpg'))
        sheet(hud, ('none', 'built'), ('home', 'corridor', 'above', 'oblique'), 800, os.path.join(out, 'hud.jpg'))
        sheet(ways, ('built', 'more', 'every'), ('corridor', 'along', 'overview'), 600, os.path.join(out, 'ways.jpg'))
        sheet(ways, ('built',), ('near',), 1280, os.path.join(out, 'near.jpg'))
