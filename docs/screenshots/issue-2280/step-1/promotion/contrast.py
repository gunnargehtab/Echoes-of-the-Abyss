"""How far the Commune's bands, leaves and lamps stand apart in each colour-vision palette (#2280).

    python docs/screenshots/issue-2280/step-1/promotion/contrast.py <run-dir> [<sheet.jpg>]

<run-dir> is what issue-2255/step-1/promotion/promotion.sh leaves in .dev-loop/promotion/pelagia.
Each palette is read as the eye it serves sees it: the frame through Machado, Oliveira and
Fernandes' model (2009) at full severity, on linear light. It prints CIE L* over a box a part,
and draws the sheet: each part as drawn, and under it as that eye sees it. The brightest is a
lamp in every box but the fin's, which holds none.
"""
import sys

import numpy as np
from PIL import Image

EYE = {
    'deuteranopia': [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    'protanopia': [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    'tritanopia': [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]],
}
PALETTES = ['base-1', 'deuteranopia', 'protanopia', 'tritanopia']
# view, x0, y0, x1, y1
PARTS = {
    "the Corvette's body": ('near', 845, 520, 1080, 565),
    "the Corvette's fin": ('near', 962, 594, 1035, 628),
    "the Bastion's dome": ('yards', 340, 560, 760, 760),
    "the Foundry's pods": ('yards', 1190, 640, 1550, 720),
}
CROPS = [('near', 720, 460, 1200, 640), ('yards', 180, 320, 960, 890), ('yards', 1060, 380, 1600, 810)]


def linear(a):
    a = a / 255
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def encoded(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055) * 255


def lightness(a):
    y = linear(a) @ np.array([0.2126, 0.7152, 0.0722])
    return np.where(y > 0.008856, 116 * np.cbrt(y) - 16, 903.3 * y)


def frame(run, palette, view, seen):
    a = np.asarray(Image.open(f'{run}/{palette}-{view}.png').convert('RGB'), float)
    return encoded(linear(a) @ np.array(EYE[palette]).T) if seen and palette in EYE else a


run = sys.argv[1]
print('| Part | Palette | Dark, the 10th percentile | Light, the 90th | Apart | Brightest, the 99.8th |')
print('| --- | --- | --- | --- | --- | --- |')
for part, (view, x0, y0, x1, y1) in PARTS.items():
    for palette in PALETTES:
        dark, light, lamp = np.percentile(lightness(frame(run, palette, view, True)[y0:y1, x0:x1]), [10, 90, 99.8])
        print(f'| {part} | {palette} | {dark:.1f} | {light:.1f} | {light - dark:.1f} | {lamp:.1f} |')

if len(sys.argv) > 2:
    rows = []
    for view, x0, y0, x1, y1 in CROPS:
        for seen in (False, True):
            cells = [Image.fromarray(np.uint8(np.round(frame(run, p, view, seen)[y0:y1, x0:x1]))) for p in PALETTES]
            rows.append([c.resize((480, round(c.height * 480 / c.width)), Image.LANCZOS) for c in cells])
    sheet = Image.new('RGB', (480 * len(PALETTES), sum(r[0].height for r in rows)))
    y = 0
    for r in rows:
        for i, c in enumerate(r):
            sheet.paste(c, (480 * i, y))
        y += r[0].height
    sheet.save(sys.argv[2], quality=84)
