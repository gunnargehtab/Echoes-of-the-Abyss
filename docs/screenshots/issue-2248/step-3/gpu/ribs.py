"""How far the ribs stand off a hull's plates, before and in satin, from capture.mjs's `fleet` stills.

    python docs/screenshots/issue-2248/step-3/gpu/ribs.py <before>/fleet <satin>/fleet

Each hull is read in a box on its back. A pixel's rib is its luma less the mean of the nine above
and below it, and the figure is the median of its size over the box, beside the box's median luma.
"""

import sys

import numpy as np
from PIL import Image

BOXES = {
    'Verger': (800, 470, 1100, 600),
    'Lure': (800, 500, 1100, 580),
    'Succentor': (760, 470, 1060, 600),
    'Dredge': (760, 480, 1000, 590),
    'Thurible': (780, 500, 1060, 590),
    'Harvester': (860, 500, 1000, 570),
}
SPAN = 9


def read(folder, hull, view):
    luma = np.asarray(Image.open(f'{folder}/{hull}-{view}.png').convert('RGB')) @ (0.2126, 0.7152, 0.0722)
    padded = np.pad(luma, ((SPAN // 2 + 1, SPAN // 2), (0, 0)), mode='edge')
    total = np.cumsum(padded, 0)
    rib = np.abs(luma - (total[SPAN:] - total[:-SPAN]) / SPAN)
    x0, y0, x1, y1 = BOXES[hull]
    return np.median(rib[y0:y1, x0:x1]), np.median(luma[y0:y1, x0:x1])


for view in ('near', 'side'):
    for hull in BOXES:
        (r0, l0), (r1, l1) = (read(folder, hull, view) for folder in sys.argv[1:3])
        print(f'{view:5} {hull:10} rib {r0:.1f} to {r1:.1f}, plate {l0:.0f} to {l1:.0f}, rib/plate {r0 / l0:.2f} to {r1 / l1:.2f}')
