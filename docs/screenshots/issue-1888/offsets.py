"""How a pair of frames differs by where each pixel's first shadow read falls (#1888).

    python3 docs/screenshots/issue-1888/offsets.py <a.png> <b.png> x0 y0 x1 y1

Bins every pixel of the box (x1 and y1 exclusive) by its offset, the shader's
`echoesSearchFirst( gl_FragCoord.xy )` (searchlights.ts `searchFirst`), in tenths, and
prints each tenth's mean luma of a less that of b, out of 255. A difference the walk
makes rises or falls with the offset; one the snow makes does not. gl_FragCoord counts
rows from the bottom of the target, so row y of a PNG is row height - 1 - y there, and
both take a pixel's centre.
"""

import math
import sys

from PIL import Image


def offset(x, y):
    fract = lambda v: v - math.floor(v)
    return fract(52.9829189 * fract(0.06711056 * x + 0.00583715 * y))


a = Image.open(sys.argv[1]).convert('L')
b = Image.open(sys.argv[2]).convert('L')
x0, y0, x1, y1 = map(int, sys.argv[3:7])
total, count = [0.0] * 10, [0] * 10
for y in range(y0, y1):
    for x in range(x0, x1):
        tenth = min(9, int(offset(x + 0.5, a.height - 1 - y + 0.5) * 10))
        total[tenth] += a.getpixel((x, y)) - b.getpixel((x, y))
        count[tenth] += 1
print('| Offset | ' + ' | '.join(f'{k / 10:.1f}' for k in range(10)) + ' |')
print('| --- ' * 11 + '|')
print('| a less b | ' + ' | '.join(f'{total[k] / count[k]:.1f}' for k in range(10)) + ' |')
