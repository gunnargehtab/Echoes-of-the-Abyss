"""How the flight's rings read in the dust: each ring's light against the ground on both sides of
it, at the opening with the HUD, with the dust at three seconds and with it down, and the same at
8 s in each colour-vision palette.

  python3 docs/screenshots/issue-2429/rings.py docs/screenshots/issue-2429/rings/*.png

The pictures are sheet.py's cuts round the flight, 320 x 160, of fall.mjs's 1920 x 1080 frames.

The contrast is WCAG 2's, (ring + 0.05) / (ground + 0.05) in relative luminance: the median of the
ring's own pixels over 90 bearings, over the median of what lies 3 to 6 px to either side. The
camera sways, so each ring is found first, within 9 px of where the match opens with it.
"""

import math
import statistics
import sys

from PIL import Image

# Where the match opens, in the cut, whose corner is at 800, 370 of the frame.
RINGS = {"west": (79, 51), "middle": (160, 72), "east": (241, 51), "south": (160, 115)}


def linear(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


LINEAR = [linear(c) for c in range(256)]
BEARINGS = [(math.cos(math.tau * k / 90), math.sin(math.tau * k / 90)) for k in range(90)]


def light(pixels, x, y, radius):
    """The light on a circle, bearing by bearing."""
    out = []
    for cos, sin in BEARINGS:
        r, g, b = pixels[round(x + radius * cos), round(y + radius * sin)]
        out.append(0.2126 * LINEAR[r] + 0.7152 * LINEAR[g] + 0.0722 * LINEAR[b])
    return out


def step(pixels, x, y, radius):
    """A ring's median light, and its ground's."""
    ground = [v for d in (-6, -4.5, -3, 3, 4.5, 6) for v in light(pixels, x, y, radius + d)]
    return statistics.median(light(pixels, x, y, radius)), statistics.median(ground)


for path in sys.argv[1:]:
    frame = Image.open(path).convert("RGB")
    assert frame.size == (320, 160), frame.size
    pixels = frame.load()
    row = []
    for name, (x0, y0) in RINGS.items():
        places = [
            (x0 + dx, y0 + dy, radius / 2)
            for dx in range(-9, 10)
            for dy in range(-9, 10)
            for radius in range(43, 50)
        ]
        found = max(places, key=lambda at: statistics.fmean(light(pixels, *at)[::3]))
        ring, ground = step(pixels, *found)
        row.append(f"{name} {(ring + 0.05) / (ground + 0.05):.2f}")
    print(path.rsplit("/", 1)[-1].ljust(24), "  ".join(row))
