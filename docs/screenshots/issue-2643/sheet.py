"""#2643's sheets, from the takes of run.sh: python3 sheet.py <takes dir>.

`target/` is frames of the films the owner picked from, cropped as they were filmed, and goes on
top of the build at the same camera and the same second of the storm.
"""
import json
import pathlib
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).parent
IN = pathlib.Path(sys.argv[1])
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
# The picked films' own crop of the frame: x, y, width, height.
CROP = {'far': (100, 66, 1040, 472)}
FILM = (60, 66, 1080, 490)
WHOLE = (0, 0, 1280, 760)


def cell(path, camera, label, wide, crop=None):
    """One frame, cropped as its camera's film was, `wide` across, with its label."""
    frame = Image.open(path).convert('RGB')
    if frame.size == (1280, 760):
        x, y, w, h = crop or CROP.get(camera, FILM)
        frame = frame.crop((x, y, x + w, y + h))
    frame = frame.resize((wide, round(frame.height * wide / frame.width)), Image.LANCZOS)
    pen = ImageDraw.Draw(frame)
    pen.rectangle((0, 0, pen.textlength(label, font=FONT) + 12, 22), fill=(0, 0, 0))
    pen.text((6, 3), label, font=FONT, fill=(255, 255, 255))
    return frame


def sheet(name, cells, across):
    """Cells left to right and down, `across` to a row, a row as high as its highest."""
    rows = [cells[i : i + across] for i in range(0, len(cells), across)]
    highs = [max(c.height for c in row) for row in rows]
    wide = max(sum(c.width + 4 for c in row) - 4 for row in rows)
    out = Image.new('RGB', (wide, sum(h + 4 for h in highs) - 4), (42, 48, 54))
    y = 0
    for row, high in zip(rows, highs):
        x = 0
        for c in row:
            out.paste(c, (x, y))
            x += c.width + 4
        y += high + 4
    out.save(HERE / name, quality=87, optimize=True, progressive=True)
    print(name, out.size)


def take(folder, camera, seconds, label=None, wide=800, crop=None):
    path = IN / folder / f'{camera}-{round(seconds * 1000):05d}.png'
    return cell(path, camera, label or f'{seconds:g} s', wide, crop)


def pick(camera, seconds):
    return cell(HERE / 'target' / f'{camera}-{seconds:g}s.jpg', camera, f'the pick, {seconds:g} s', 800)


def built(camera, seconds):
    return take('takes', camera, 12.533 if seconds == 12.5 else seconds, f'the build, {seconds:g} s')


def have(folder):
    return (IN / folder).exists()


if have('takes'):
    for name, moments in (('home.jpg', [('home', 14), ('home', 27)]), ('low-far.jpg', [('low', 12.5), ('far', 14)])):
        sheet(name, [pick(*m) for m in moments] + [built(*m) for m in moments], 2)
    life = [(6, 'gathering'), (8, 'gathering'), (14, 'standing'), (27, 'standing')]
    life += [(44, 'dying down'), (46, 'dying down'), (48, 'dying down'), (51, 'gone')]
    sheet('life.jpg', [take('takes', 'home', s, f'{s} s, {what}', 540) for s, what in life], 3)
    sheet('close.jpg', [take('takes', 'close', s, None, 800, WHOLE) for s in (14, 20)], 2)
    sheet('two.jpg', [take('takes', 'two', 14, '14 s of both', 1200, WHOLE)], 1)
if have('near'):
    near = [(i, f'{12 + i / 15:.1f} s') for i in (3, 40)]
    sheet('near.jpg', [cell(IN / f'near/near-{i:03d}.png', 'near', s, 800, WHOLE) for i, s in near], 2)
if have('live'):
    live = [cell(IN / 'live' / f'live-{i}.png', 'home', f'live, {i}', 960, WHOLE) for i in (1, 2)]
    sheet('live.jpg', live, 2)
if have('reduced'):
    sheet('reduced.jpg', [take('reduced', 'home', s) for s in (4, 20, 27.3, 46)], 2)
if have('tritanopia') and have('takes'):
    palettes = [take('takes', 'home', 14, 'standard')]
    palettes += [take(p, 'home', 14, p) for p in ('deuteranopia', 'protanopia', 'tritanopia')]
    sheet('palettes.jpg', palettes, 2)
if have('clip'):
    subprocess.run(
        ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '15', '-i', str(IN / 'clip/clip-%03d.png')]
        + ['-vf', 'scale=960:-2', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26']
        + ['-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(HERE / 'clip.mp4')],
        check=True,
    )
    print('clip.mp4', (HERE / 'clip.mp4').stat().st_size // 1024, 'KB')
# What the probe read at each frame, a take to a line.
read = {p.parent.name: json.loads(p.read_text()) for p in sorted(IN.glob('*/readings.json'))}
lines = [f'{json.dumps(name)}: [\n  ' + ',\n  '.join(map(json.dumps, rows)) + '\n ]' for name, rows in read.items() if rows]
(HERE / 'readings.json').write_text('{\n ' + ',\n '.join(lines) + '\n}\n')
print('readings.json', {name: len(rows) for name, rows in read.items()})
