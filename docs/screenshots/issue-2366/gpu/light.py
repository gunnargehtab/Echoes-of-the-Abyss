"""How bright a still is: its brightest patch, and the shares of it over half of white and under 2 %.

    python light.py <still or folder> [...]

A patch is a square a 32nd of the width across, so a mock-up and a frame of another size read alike. The
light of a pixel is Rec. 709's, of 255, on the values as displayed. A `home` still has the HUD over it, so
read one against another `home`, never against a still of the world alone.
"""
import os
import sys

import numpy as np
from PIL import Image

HALF, DARK = 127.5, 255 * 0.02


def read(path):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(float)
    luma = rgb @ (0.2126, 0.7152, 0.0722)
    n = rgb.shape[1] // 32
    h, w = (s // n * n for s in luma.shape)
    patches = rgb[:h, :w].reshape(h // n, n, w // n, n, 3).mean((1, 3)).reshape(-1, 3)
    best = patches[(patches @ (0.2126, 0.7152, 0.0722)).argmax()]
    return best, best @ (0.2126, 0.7152, 0.0722), (luma > HALF).mean() * 100, (luma < DARK).mean() * 100


for arg in sys.argv[1:]:
    files = [arg] if os.path.isfile(arg) else [f'{arg}/{f}' for f in sorted(os.listdir(arg)) if f.endswith(('.png', '.jpg'))]
    print(arg)
    for path in files:
        best, luma, over, under = read(path)
        colour = ', '.join(str(round(v)) for v in best)
        print(f'  {os.path.basename(path):26} brightest patch ({colour}) {luma:5.0f}   over half {over:5.2f} %   under 2 % {under:5.1f} %')
