"""Reads what a low camera in a trench has to look at (#2367).

    python3 trench.py <before>/ <after>/

Each folder holds the six `trench-*` frames of ../issue-2366/capture.mjs, as PNG, by camera
name. For each: how much of the frame is under 2% as drawn, and the pixels in a comb
jelly's lime, which nothing else in those frames is. Teal is kelp's and has little red;
orange is a vent's and has more red than green.
"""
import glob
import sys

import numpy as np
from PIL import Image

NAMES = ['mid-east', 'mid-west', 'mid-north', 'mid-south', 'west-north', 'west-south']


def read(folder, name):
    path = sorted(glob.glob(f'{folder}/*{name}.png'))[-1]
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(float)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dark = (rgb / 255 @ [0.2126, 0.7152, 0.0722] < 0.02).mean() * 100
    lime = (g > 40) & (g > 1.6 * b) & (r > 1.3 * b) & (g > 0.95 * r)
    return dark, int(lime.sum())


before, after = sys.argv[1:3]
print('| Camera | Under 2% | Lime pixels, before | After |')
print('| --- | --- | --- | --- |')
for name in NAMES:
    (dark0, lime0), (dark1, lime1) = read(before, name), read(after, name)
    print(f'| {name} | {dark0:.0f}%, {dark1:.0f}% | {lime0} | {lime1} |')
