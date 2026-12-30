"""The silt's own colour, read off the committed sheets: python3 tone.py.

What each cloud adds to its own bare ground, 2.5 s after the blast. The mock-ups' stage has the
chart's battle discs on the floor and the build's has none, so the pick is read against the second
mock-up, which throws no silt, and the build against reduced motion, which throws none either.
In levels of 255, over the ground's half of the picture, where the three add up to more than 45.
"""
import pathlib

import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).parent
CELL, GAP, LAST = 460, 3, 4
HIGH = {'home': 230, 'low': 247}


def cell(sheet, top, high):
    """The last moment of the row that starts `top` pixels down, its ground half."""
    x = LAST * (CELL + GAP)
    box = (x, top + high // 2, x + CELL, top + high * 19 // 20)
    return np.asarray(Image.open(HERE / sheet).convert('RGB').crop(box)).astype(float)


for camera, bare in (('home', 0), ('low', HIGH['home'] + GAP)):
    high = HIGH[camera]
    pick, second, built = (cell(f'{camera}.jpg', k * (high + GAP), high) for k in range(3))
    for name, cloud, ground in (('pick', pick, second), ('built', built, cell('reduced.jpg', bare, high))):
        adds = cloud - ground
        inside = adds.sum(2) > 45
        print(camera, name, 'adds', adds[inside].mean(0).round().astype(int), 'reads', cloud[inside].mean(0).round().astype(int))
