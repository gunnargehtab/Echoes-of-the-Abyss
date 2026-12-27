"""The page's pictures out of what walls.mjs took, and how dark each view is.

    python docs/screenshots/issue-2368/reef/sheet.py <dir> [<out dir>]

<dir> holds a folder a drive: `ways` with WAYS="none built more every"; `hud` with HUD=1 CAMS="home corridor above
oblique"; and `navy0` to `navy3` with FLEET=1 and CAMS="fleet corridor overview beside deep high", one a navy, `navy2`
with all four ways. A pixel is dark under 2 % of white, by Rec. 709's luma of the values as displayed. With no
<out dir> it only prints the shares.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

INK, GROUND = (214, 222, 228), (24, 28, 32)
NAMES = {'none': 'Before', 'built': 'Built', 'more': 'More light', 'every': 'A colony on every cell'}
NAVIES = ('Consortium', 'Commune', 'Directorate', 'Knights')
W, GAP, HEAD = 800, 12, 40


def path(folder, way, camera):
    return os.path.join(folder, next(f for f in sorted(os.listdir(folder)) if f.endswith(f'-{way}-{camera}.png')))


def dark(file):
    rgb = np.asarray(Image.open(file).convert('RGB')).astype(float)
    return (rgb @ (0.2126, 0.7152, 0.0722) < 255 * 0.02).mean() * 100


def still(file, w=W, close=False):
    """A frame at width `w`: the whole of it, or for a hull the middle of it, pixel for pixel."""
    im, h = Image.open(file).convert('RGB'), w * 9 // 16
    if not close:
        return im.resize((w, h), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def sheet(rows, out, names=(), said=()):
    """Rows of stills, a column a way: each way named in a strip over its column, each row in its first still."""
    w, h = rows[0][0].size
    head = HEAD if names else 0
    im = Image.new('RGB', (len(rows[0]) * (w + GAP) - GAP, head + len(rows) * (h + GAP) - GAP), GROUND)
    pen = ImageDraw.Draw(im)
    font = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf' if os.name == 'nt' else 'DejaVuSans.ttf', 20)
    for col, name in enumerate(names):
        pen.text((col * (w + GAP) + 10, 6), name, font=font, fill=INK)
    for r, row in enumerate(rows):
        for col, frame in enumerate(row):
            im.paste(frame, (col * (w + GAP), head + r * (h + GAP)))
    for r, word in enumerate(said):
        pen.text((14, head + r * (h + GAP) + 10), word, font=font, fill=INK)
    im.save(out, quality=88)


if __name__ == '__main__':
    base = sys.argv[1]
    ways, hud, *navies = (os.path.join(base, d) for d in ('ways', 'hud', 'navy0', 'navy1', 'navy2', 'navy3'))
    there = navies[2]
    print(f"{'':16}" + ''.join(f'{NAMES[way]:>24}' for way in NAMES))
    cameras = ('corridor', 'arch', 'along', 'overview', 'outside', 'above', 'oblique')
    for folder, word, names in ((ways, '', cameras), (there, 'ships: ', ('fleet', 'corridor', 'overview'))):
        for camera in names:
            print(f'{word + camera:16}' + ''.join(f'{dark(path(folder, way, camera)):23.1f}%' for way in NAMES))
    if len(sys.argv) > 2:
        pair, three = ('none', 'built'), ('built', 'more', 'every')
        both = [NAMES[way] for way in pair]
        to = lambda name: os.path.join(sys.argv[2], name)
        sheet([[still(path(ways, w, c)) for w in pair] for c in ('corridor', 'along', 'overview', 'above')], to('walls.jpg'), both)
        sheet([[still(path(hud, w, c)) for w in pair] for c in ('home', 'corridor', 'above', 'oblique')], to('hud.jpg'), both)
        sheet(
            [[still(path(there, w, 'fleet')) for w in pair]]
            + [[still(path(navy, w, 'beside'), close=True) for w in pair] for navy in navies],
            to('ships.jpg'),
            both,
            ('The corridor', *NAVIES),
        )
        sheet(
            [[still(path(there, w, 'fleet'), 600) for w in three]]
            + [[still(path(ways, w, c), 600) for w in three] for c in ('corridor', 'along', 'overview')],
            to('ways.jpg'),
            [NAMES[way] for way in three],
        )
        sheet([[still(path(ways, 'built', 'near'), 1280)]], to('near.jpg'))
