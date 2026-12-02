# The far bloom against the survey ink at Survey (#2015).
#
#   python3 docs/screenshots/issue-2015/bloom.py docs/screenshots/issue-2015/software
#
# Reads the Low and High Survey frames that frames.mjs (issue-1891) takes with
# FRAMES=survey, and prints three things, every luma Pillow's `L` out of 255:
#
# - the bloom's pixels in the bowl: a pixel of the jelly-lantern token is
#   magenta, red and blue each over green by more than 6, and nothing else in
#   the bowl at Survey is: Low's frame, which stands no bloom, has no such pixel
#   in the box;
# - the ink's strokes: a stroke pixel is a ridge in the Low frame, 4 to 20
#   over both pixels two to either side, along its row or down its column. Low
#   draws the same ink at the same camera with no bloom and no column, so it
#   says where a stroke is; High's frame says how strongly it reads there now.
#   A stroke's lift is its pixel over the darker of a pair, the way it lifts
#   most;
# - how near each bloom pixel stands to a stroke.
#
# The bowl's box is the crater's bowl and pocket at Survey's camera
# (2,000, 2,000), 10,000 m, pitch 88, on a 1920 x 1080 frame.
import math
import sys
from pathlib import Path

from PIL import Image

BOX = (790, 440, 1100, 700)


def frames(folder):
    folder = Path(folder)
    low = next(folder.glob('*-low-survey.png'))
    high = next(folder.glob('*-high-survey.png'))
    return Image.open(low).convert('RGB'), Image.open(high).convert('RGB')


def bloom_pixels(rgb):
    luma = rgb.convert('L')
    out = []
    for y in range(BOX[1], BOX[3]):
        for x in range(BOX[0], BOX[2]):
            r, g, b = rgb.getpixel((x, y))
            if r > g + 6 and b > g + 6:
                out.append((x, y, luma.getpixel((x, y))))
    return out


def strokes(low):
    luma = low.convert('L')
    out = []
    for y in range(BOX[1], BOX[3]):
        for x in range(BOX[0], BOX[2]):
            # Ink at its 0.095 lifts a pixel by under 20; a brighter ridge is
            # a point of light, the fleet's or the life's, not a stroke.
            if 4 <= rise(luma, x, y) <= 20:
                out.append((x, y))
    return out


def across(luma, x, y):
    """The two pairs of neighbours two pixels off: along the row, and down the column."""
    return (
        (luma.getpixel((x - 2, y)), luma.getpixel((x + 2, y))),
        (luma.getpixel((x, y - 2)), luma.getpixel((x, y + 2))),
    )


def rise(luma, x, y):
    """How far a pixel stands over the brighter of a pair, along whichever way rises most."""
    v = luma.getpixel((x, y))
    return max(v - max(pair) for pair in across(luma, x, y))


def lift(luma, x, y):
    """A stroke's pixel over the darker of a pair, along whichever way it lifts most."""
    v = luma.getpixel((x, y))
    return max(v - min(pair) for pair in across(luma, x, y))


def pct(values, p):
    s = sorted(values)
    return s[min(len(s) - 1, int(p / 100 * len(s)))]


def main(folder):
    low, high = frames(folder)
    lo, hi = low.convert('L'), high.convert('L')
    bloom = bloom_pixels(high)
    ink = strokes(low)
    lumas = [v for _, _, v in bloom]
    print(f'bloom pixels in the bowl: {len(bloom)}')
    print(f'  luma: least {min(lumas)}, median {pct(lumas, 50)}, 90th {pct(lumas, 90)}, most {max(lumas)}')
    clear = [(x, y) for x, y in ink if all(math.dist((x, y), (bx, by)) > 3 for bx, by, _ in bloom)]
    lows = [lift(lo, x, y) for x, y in clear]
    highs = [lift(hi, x, y) for x, y in clear]
    peaks = [hi.getpixel((x, y)) for x, y in clear]
    print(f'stroke pixels in the bowl, no bloom pixel within 3 px: {len(clear)}')
    print(f'  lift at Low: median {pct(lows, 50)}, most {max(lows)}')
    print(f'  lift at High: median {pct(highs, 50)}, most {max(highs)}')
    print(f'  luma at High: median {pct(peaks, 50)}, most {max(peaks)}')
    over = sum(1 for v in lumas if v > max(peaks))
    print(f'bloom pixels over the brightest stroke: {over} of {len(bloom)}')
    near = [(x, y, v) for x, y, v in bloom if any(math.dist((x, y), s) <= 2 for s in ink)]
    print(f'bloom pixels within 2 px of a stroke: {len(near)} of {len(bloom)}')
    for x, y, v in sorted(near, key=lambda p: -p[2])[:8]:
        print(f'  ({x}, {y}): luma {v}')
    # The crop the README shows: Low beside High, at four times.
    crop = (780, 440, 1000, 620)
    w, h = crop[2] - crop[0], crop[3] - crop[1]
    sheet = Image.new('RGB', (w * 8 + 8, h * 4))
    sheet.paste(low.crop(crop).resize((w * 4, h * 4), Image.NEAREST), (0, 0))
    sheet.paste(high.crop(crop).resize((w * 4, h * 4), Image.NEAREST), (w * 4 + 8, 0))
    sheet.save(Path(folder) / 'bloom-ink.png')


if __name__ == '__main__':
    main(sys.argv[1])
