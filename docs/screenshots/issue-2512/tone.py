"""How bright the silt is and of what colour, beside the pick's: python3 tone.py.

Read off the committed sheets at 0.6, 1.2 and 2.5 s, in levels of 255. It takes the brightest
fifth of a patch that holds silt and none of the gas: left of the gas from low down and from
close, and under it from home.
"""
import pathlib

import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).parent
CELL, GAP = 460, 3
MOMENTS = {'0.6 s': 2, '1.2 s': 3, '2.5 s': 4}
# The sheet, how high a row of it is, and the patch in a cell: left, top, right, bottom.
PATCHES = {
    'low': (247, (120, 155, 205, 215)),
    'home': (230, (190, 150, 280, 190)),
    'close': (247, (120, 150, 200, 240)),
}

for camera, (high, (x0, y0, x1, y1)) in PATCHES.items():
    sheet = Image.open(HERE / f'{camera}.jpg').convert('RGB')
    for moment, k in MOMENTS.items():
        for name, row in (('pick', 0), ('built', 2)):
            left, top = k * (CELL + GAP), row * (high + GAP)
            patch = np.asarray(sheet.crop((left + x0, top + y0, left + x1, top + y1))).reshape(-1, 3)
            light = patch @ [0.2126, 0.7152, 0.0722]
            brightest = patch[light >= np.quantile(light, 0.8)].mean(0).round().astype(int)
            print(camera, moment, name, *brightest)
