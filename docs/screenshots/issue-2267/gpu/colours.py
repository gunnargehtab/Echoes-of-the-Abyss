"""Read the water's colour in water.mjs's frames, before and after.

    python colours.py <dir-before> <dir-after>

Each reading is the median of a small patch, 0 to 255 a channel. A step is the most one channel moves
between two neighbouring patches. From 7 km over the west edge, it also counts how far off the edge's line
the vents' red still reads 3 or more.
"""
import sys

import numpy as np
from PIL import Image


def patches(path, xs, ys, w, h):
    pixels = np.asarray(Image.open(path).convert('RGB')).astype(int)
    return np.array(
        [np.median(pixels[y : y + h, x : x + w].reshape(-1, 3), axis=0) for y in ys for x in xs]
    ).astype(int)


def told(row):
    least, most = (tuple(int(v) for v in edge) for edge in (row.min(0), row.max(0)))
    return f'{least} to {most}, step {int(np.abs(np.diff(row, axis=0)).max())}'


for quality in ('high', 'low'):
    for word, folder in zip(('before', 'after'), sys.argv[1:3]):
        for side, x in (('west', 240), ('east', 1680)):
            row = patches(f'{folder}/{quality}-survey.png', [x], range(40, 1040, 10), 16, 10)
            print(f'{quality} {word}: Survey, down the water to the {side}: {told(row)}')
        if quality == 'high':
            # Down the middle of the vents' stretch of the edge. The line is the reddest column there.
            west = np.asarray(Image.open(f'{folder}/high-west.png').convert('RGB'))
            red = np.median(west[520:561, :, 0], axis=0)
            line = 930 + int(np.argmax(red[930:980]))
            off = line - next(x for x in range(line) if red[x] >= 3)
            print(f'{quality} {word}: west, the red reads 3 or more for {off} pixels off the edge')
        for view in ('across', 'out', 'in'):
            for where, y in (('over', 120), ('under', 236)):
                row = patches(f'{folder}/{quality}-{view}.png', range(20, 1900, 20), [y], 20, 8)
                middle = tuple(int(v) for v in row[46])
                print(f'{quality} {word}: {view}, {where} the horizon: {middle} mid-frame, {told(row)}')
