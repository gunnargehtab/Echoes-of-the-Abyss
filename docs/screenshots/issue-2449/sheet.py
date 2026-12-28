"""The page's rim three ways and its shadow pair, cut from what the scripts here took.

    python docs/screenshots/issue-2449/sheet.py <rim dir> <shadow dir> <out dir>
"""
import glob
import sys

from PIL import Image

rim, shadow, out = sys.argv[1:]
take = lambda folder, name: Image.open(glob.glob(f'{folder}/*-{name}.png')[0]).convert('RGB')


def stack(images, path, across):
    gap = 8
    w, h = images[0].size
    n = len(images)
    size = (n * (w + gap) - gap, h) if across else (w, n * (h + gap) - gap)
    page = Image.new('RGB', size, (24, 28, 32))
    for k, image in enumerate(images):
        page.paste(image, (k * (w + gap), 0) if across else (0, k * (h + gap)))
    page.save(path, quality=88)


stack([take(rim, f'{way}-rim').crop((360, 330, 1320, 690)) for way in ('cells', 'oneway', 'worn')], f'{out}/rim.jpg', False)
stack([take(shadow, f'shadow-{way}') for way in ('split', 'unsplit')], f'{out}/shadow.jpg', True)
