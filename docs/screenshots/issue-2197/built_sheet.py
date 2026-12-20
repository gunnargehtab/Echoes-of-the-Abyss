# The work light before and as built, a sheet a navy and camera: before is option A's frame.
import glob
from PIL import Image, ImageDraw, ImageFont
F = lambda s: ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', s)
NAVIES = [('0', 'consortium', 45), ('1', 'commune', 38), ('2', 'directorate', 45), ('3', 'knights', 45)]
BOXES = {'near': (330, 60, 1530, 860), 'close': (0, 300, 1200, 1000)}


def frame(pattern):
    found = glob.glob(pattern)
    assert len(found) == 1, (pattern, found)
    with Image.open(found[0]) as im:
        return im.convert('RGB')


for cam, box in BOXES.items():
    w, h = (box[2] - box[0]) * 3 // 4, (box[3] - box[1]) * 3 // 4
    for n, slug, work in NAVIES:
        sheet = Image.new('RGB', (w * 2 + 6, h * 2 + 6), (60, 66, 84))
        for c, (state, sig) in enumerate((('rest', 18), ('work', work))):
            for r, (label, at) in enumerate((
                ('Before', f'.dev-loop/harv/gpu/{n}/*-{state}-A-{cam}.png'),
                ('Built', f'.dev-loop/harv/built/{n}/*-high-{state}-{cam}.png'),
            )):
                tile = frame(at).crop(box).resize((w, h), Image.LANCZOS)
                d = ImageDraw.Draw(tile)
                words = f'{label} · at {state}, SIG {sig}'
                d.rectangle((0, 0, d.textlength(words, font=F(24)) + 20, 38), fill=(5, 6, 16))
                d.text((10, 3), words, font=F(24), fill='white')
                sheet.paste(tile, (c * (w + 6), r * (h + 6)))
        sheet.save(f'docs/screenshots/issue-2197/gpu/built/{slug}-{cam}.jpg', quality=93, subsampling=0)
