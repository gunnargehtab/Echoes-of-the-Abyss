"""#2512's sheets, from the takes of run.sh: python3 sheet.py <takes dir>.

Every sheet is moments across and takes down, cropped alike about the blast. `target/` is the
mock-up's own, and goes on top of the build at the same camera and the same moments.
"""
import json
import pathlib
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).parent
IN = pathlib.Path(sys.argv[1])
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
CELL = 460
CROP = {
    'home': (230, 150, 820, 410),
    'low': (230, 110, 800, 430),
    'close': (230, 110, 800, 430),
    'survey': (330, 170, 620, 330),
}


def row(take, camera, label, moments):
    """One take's moments, ms, side by side."""
    x, y, w, h = CROP[camera]
    high = round(CELL * h / w)
    out = Image.new('RGB', (len(moments) * (CELL + 3) - 3, high), (42, 48, 54))
    for k, ms in enumerate(moments):
        frame = Image.open(IN / take / f'{camera}-{ms:04d}.png').convert('RGB')
        frame = frame.crop((x, y, x + w, y + h)).resize((CELL, high), Image.LANCZOS)
        pen = ImageDraw.Draw(frame)
        text = f'{label}, {ms / 1000:g} s'
        pen.rectangle((0, 0, pen.textlength(text, font=FONT) + 12, 22), fill=(0, 0, 0))
        pen.text((6, 3), text, font=FONT, fill=(255, 255, 255))
        out.paste(frame, (k * (CELL + 3), 0))
    return out


def stack(name, rows):
    wide = max(r.width for r in rows)
    out = Image.new('RGB', (wide, sum(r.height + 3 for r in rows) - 3), (42, 48, 54))
    y = 0
    for r in rows:
        out.paste(r, (0, y))
        y += r.height + 3
    out.save(HERE / name, quality=88, optimize=True)
    print(name, out.size)


def whole(name, frames):
    """Whole frames, HUD and all, two to a row."""
    small = [Image.open(IN / f).convert('RGB').resize((960, 570), Image.LANCZOS) for f in frames]
    out = Image.new('RGB', (960 * 2 + 4, (570 + 4) * ((len(small) + 1) // 2) - 4), (42, 48, 54))
    for k, frame in enumerate(small):
        out.paste(frame, ((k % 2) * 964, (k // 2) * 574))
    out.save(HERE / name, quality=88, optimize=True)
    print(name, out.size)


FIVE = [120, 300, 600, 1200, 2500]
for camera in ('home', 'low', 'close'):
    target = Image.open(HERE / 'target' / f'{camera}.jpg').convert('RGB')
    stack(f'{camera}.jpg', [target, row('high/target', camera, 'built', FIVE)])
stack('survey.jpg', [row('high/target', 'survey', 'built', FIVE)])
stack('real.jpg', [row('live/real', c, 'a real charge', FIVE) for c in ('close', 'home', 'low')])
stack('floor.jpg', [row('high/floor', c, '20 m over the floor', FIVE) for c in ('home', 'low')])
stack('mine.jpg', [row('high/mine', c, 'a mine', FIVE) for c in ('home', 'low')])
stack('field.jpg', [row('high/field', c, 'twelve mines', FIVE) for c in ('home', 'close')])
stack('reduced.jpg', [row('reduced/target', c, 'reduced motion', FIVE) for c in ('home', 'low')])
stack('at-low.jpg', [row('low/target', 'home', 'Low', FIVE), row('low/floor', 'close', 'Low', FIVE)])
whole(
    'hud.jpg',
    ['live/real/home-0300.png', 'high/target/home-1200.png', 'high/field/home-0600.png', 'low/target/home-0300.png'],
)

takes = ('high/target', 'high/floor', 'high/mine', 'high/field', 'live/real', 'low/target', 'low/floor', 'reduced/target')
readings = {take: json.loads((IN / take / 'readings.json').read_text()) for take in takes}
(HERE / 'readings.json').write_text(json.dumps(readings, indent=1) + '\n')

if (IN / 'clip/target/clip-000.png').exists():
    subprocess.run(
        ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '15', '-i', str(IN / 'clip/target/clip-%03d.png'),
         '-vf', 'crop=1000:560:140:80,format=yuv420p', '-c:v', 'libx264', '-crf', '23',
         '-movflags', '+faststart', str(HERE / 'clip.mp4')],
        check=True,
    )
