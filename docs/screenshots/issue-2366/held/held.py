"""The brightest patch of each still held.mjs took, before the hold and with it.

    python docs/screenshots/issue-2366/held/held.py <dir> [...]

A patch is a square a 32nd of the width across, and its light Rec. 709's luma of 255, on the values as
displayed: the reading the trial's table was made by (gpu/light.py, #2404).
"""
import os
import sys

import numpy as np
from PIL import Image


def brightest(path):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(float)
    n = rgb.shape[1] // 32
    h, w = (side // n * n for side in rgb.shape[:2])
    patches = rgb[:h, :w].reshape(h // n, n, w // n, n, 3).mean((1, 3)).reshape(-1, 3)
    return (patches @ (0.2126, 0.7152, 0.0722)).max()


for folder in sys.argv[1:]:
    print(folder)
    stills = sorted(f for f in os.listdir(folder) if f.endswith('-before.png'))
    for before in stills:
        name = before[3:-len('-before.png')]
        built = next(f for f in os.listdir(folder) if f.endswith(f'-{name}-built.png') and f[3:] == f'{name}-built.png')
        print(f'  {name:12}' + ''.join(f'{brightest(os.path.join(folder, f)):8.0f}' for f in (before, built)))
