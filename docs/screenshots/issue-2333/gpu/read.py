"""The numbers and pictures of #1637's run of 27 December 2026: #2333's lamp glass, #2374's wall under a map's
edge, and #2403's fog on particles that add light.

    python docs/screenshots/issue-2333/gpu/read.py <run-dir> <out-dir> [lamps|play|pass|glass|wall|time|wake|calls] ...

<run-dir> holds one folder a drive, named as run.sh names them, and <out-dir>/{2333,2374} takes the pictures.
With no part named it does them all. A near-white pixel is one over luma 200 of 255 with no more than 60 between
its channels, as ../built/sheet.py counts them.
"""

import glob
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

RUN, OUT = sys.argv[1:3]
PARTS = sys.argv[3:] or ["lamps", "play", "pass", "glass", "wall", "time", "wake"]
for issue in ("2333", "2374"):
    os.makedirs(f"{OUT}/{issue}", exist_ok=True)


def font(bold, size):
    for path in (
        f"C:/Windows/Fonts/{'arialbd' if bold else 'arial'}.ttf",
        f"/usr/share/fonts/truetype/dejavu/DejaVuSans{'-Bold' if bold else ''}.ttf",
    ):
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    raise SystemExit("no font")


BOLD, BODY = font(True, 18), font(False, 17)
GROUND, INK, MUTED = (23, 27, 31), (240, 242, 244), (200, 207, 212)
TREES = (("before", "Before"), ("after", "Built"))


def frame(folder, name):
    return Image.open(f"{RUN}/{folder}/{name}.png").convert("RGB")


def near_white(picture):
    rgb = np.asarray(picture).astype(int)
    luma = rgb @ np.array([0.2126, 0.7152, 0.0722])
    return int(((luma > 200) & (np.ptp(rgb, axis=2) <= 60)).sum())


def sheet(rows, size, out):
    """Rows of a title and two pictures, before and built."""
    width, height = size
    page = Image.new("RGB", (2 * width + 6, 30 + len(rows) * (height + 30)), GROUND)
    draw = ImageDraw.Draw(page)
    for i, (_, title) in enumerate(TREES):
        draw.text((i * (width + 6) + 8, 5), title, INK, BOLD)
    for r, (title, *pictures) in enumerate(rows):
        y = 30 + r * (height + 30)
        draw.text((8, y + 5), title, MUTED, BODY)
        for i, picture in enumerate(pictures):
            page.paste(picture.resize(size, Image.LANCZOS), (i * (width + 6), y + 30))
    page.save(out, quality=92, subsampling=0)


# Title, navy, the frame's name, and the part of it by its middle and its width: ../built/sheet.py's own.
LAMPS = [
    ("The Responsory, silent", "knights", "Responsory-18-10-silent", (1165, 565), 640),
    ("The Cruiser, silent", "knights", "Cruiser-18--5-silent", (905, 555), 640),
    ("The Responsory at rest", "knights", "Responsory-18-10-rest", (1165, 565), 640),
    ("The Cruiser at rest", "knights", "Cruiser-18--5-rest", (905, 555), 640),
    ("The Knights' Vent Tap", "knights", "VentTap-18-350-rest", (735, 660), 900),
    ("The Knights' Foundry", "knights", "Foundry-18-40-rest", (1180, 575), 900),
    ("The Commune's Vent Tap", "commune", "VentTap-18-10-rest", (1170, 630), 900),
    ("The Commune's Slipway", "commune", "Slipway-18-20-rest", (1463, 480), 900),
]


def lamps():
    for quality in ("high", "low"):
        rows = []
        for title, navy, name, (x, y), span in LAMPS:
            tall = round(span * 260 / 800)
            parts = []
            for tree, _ in TREES:
                whole = frame(f"lamps-{navy}-{quality}-{tree}", name)
                x0, y0 = min(whole.width - span, x - span // 2), y - tall // 2
                parts.append(whole.crop((x0, y0, x0 + span, y0 + tall)))
            print(f"{quality:4} {title}: {near_white(parts[0])} near-white pixels before, {near_white(parts[1])} built")
            rows.append((title, *parts))
        if quality == "high":
            sheet(rows[:4], (800, 260), f"{OUT}/2333/ships.jpg")
            sheet(rows[4:], (800, 260), f"{OUT}/2333/yards.jpg")
        else:
            sheet([rows[i] for i in (0, 1, 4, 6)], (800, 260), f"{OUT}/2333/low.jpg")


def play():
    for navy in ("knights", "commune"):
        rows = []
        for name in ("home", "close", "survey"):
            pair = [frame(f"play-{navy}-{tree}", f"{navy}-{name}") for tree, _ in TREES]
            read = [near_white(p.crop((60, 120, 1500, 870))) for p in pair]
            print(f"{navy} {name}: {read[0]} near-white pixels before, {read[1]} built")
            rows.append((name.capitalize(), *pair))
        if navy == "knights":
            sheet(rows, (800, 450), f"{OUT}/2333/play.jpg")


def clip(before, after, out, title):
    """Before above built, 24 stills a second."""
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-framerate", "24", "-i", before, "-framerate", "24", "-i", after]
        + ["-filter_complex", "[0][1]vstack", "-c:v", "libx264", "-crf", "25", "-preset", "medium"]
        + ["-pix_fmt", "yuv420p", "-movflags", "+faststart", out],
        check=True,
    )
    print(f"{title}: {out}, {os.path.getsize(out) // 1024} KB")


def passing():
    for tree, _ in TREES:
        # The bow lamps cross the middle of the frame: a still flashes at 12 near-white pixels there.
        read = [near_white(Image.open(p).convert("RGB")) for p in sorted(glob.glob(f"{RUN}/pass-{tree}/pass-*.png"))]
        print(f"pass {tree}: {sum(n >= 12 for n in read)} of {len(read)} stills at 12 near-white pixels or more, most {max(read)}")
    clip(f"{RUN}/pass-before/pass-%03d.png", f"{RUN}/pass-after/pass-%03d.png", f"{OUT}/2333/pass.mp4", "pass")


def glass():
    whole = {}
    for navy in ("knights", "commune"):
        read = {}
        for path in sorted(glob.glob(f"{RUN}/glass-{navy}-*/{navy}.json")):
            for name, per in json.load(open(path)).items():  # a retake stands for the views it took
                read.setdefault(name, {}).update(per)
        assert len(read) == 28, f"{navy}: {len(read)} models"
        for pitch in ("18", "10"):
            views = [(n, name, at) for name, per in read.items() for at, n in per.items() if at.startswith(pitch + "/")]
            assert len(views) == 28 * 36
            burn = [v for v in views if v[0] >= 12]
            print(f"{navy} from {pitch}: {len(burn)} of {len(views)} views burn, most {max(views)}")
            for n, name, at in burn:
                print(f"    {name} {at}: {n}")
            whole[f"{navy}, from {pitch} degrees"] = {
                name: [per[f"{pitch}/{yaw}"] for yaw in range(0, 360, 10)] for name, per in read.items()
            }
    with open(f"{OUT}/2333/counts.json", "w", newline="\n") as out:
        out.write(json.dumps(whole, separators=(",", ":")).replace('},"', '},\n"') + "\n")


def wall():
    rows = [
        ("Home, over the west edge", "home", (0, 560, 1920, 1080)),
        ("Close, over the west edge", "close", (0, 560, 1920, 1080)),
        ("Home, over the south edge", "south", (0, 560, 1920, 1080)),
        ("Close, over the south edge", "south-close", (0, 560, 1920, 1080)),
        ("A low camera outside the map", "in", (0, 560, 1920, 1080)),
        ("Survey, from the top strip down", "survey", (0, 560, 1920, 1080)),
    ]
    sheet(
        [(t, *(frame(f"wall-high-{tree}", f"{cam}-built").crop(box) for tree, _ in TREES)) for t, cam, box in rows],
        (960, 260),
        f"{OUT}/2374/edges.jpg",
    )
    for tree, _ in TREES:
        frame(f"wall-high-{tree}", "in-built").resize((1600, 900), Image.LANCZOS).save(
            f"{OUT}/2374/in-{tree}.jpg", quality=93, subsampling=0
        )
    for folder, name in (
        ("wall-high-before", "in-built"),
        ("wall-high-after", "in-built"),
        ("wall-low-before", "in-low-quality"),
        ("wall-low-after", "in-low-quality"),
    ):
        column = np.median(np.asarray(frame(folder, name)).astype(float)[:, 250:420], axis=1)
        patches = [column[row : row + 12].mean(axis=0) for row in range(600, 1068, 12)]
        steps = [np.abs(b - a).max() for a, b in zip(patches, patches[1:])]
        read = [np.round(column[row]).astype(int).tolist() for row in (700, 1040)]
        print(f"{folder:17} wall {read[0]}, water under it {read[1]}, widest step {max(steps):.1f}")

    def moved(a, b, x0, y0, x1, y1):
        a, b = (np.asarray(p.crop((x0, y0, x1, y1))).astype(int) for p in (a, b))
        return (np.abs(a - b).max(axis=2) > 2).mean()

    # The parts of ../../issue-2374/built/README.md's table: Low, against `main` a second time.
    for cam, box in (
        ("in", (0, 700, 1920, 1080)),
        ("close", (420, 800, 1500, 850)),
        ("south", (420, 710, 1500, 850)),
        ("south-close", (420, 710, 1500, 850)),
    ):
        base, again, built = (
            frame(f"wall-low-{take}", f"{cam}-low-quality") for take in ("before", "before-again", "after")
        )
        print(f"Low {cam} {box}: {moved(base, again, *box):.2%} against itself, {moved(base, built, *box):.2%} against the change")
    clip(f"{RUN}/clip-before/clip-%03d.png", f"{RUN}/clip-after/clip-%03d.png", f"{OUT}/2374/wall.mp4", "clip")


def table(names):
    stations = ("home", "close", "low", "survey")
    for name in names:
        record = json.load(open(f"{RUN}/{name}/readings.json"))
        assert not record["software"] and record["unpaced"], name
        cells = []
        for station, reading in zip(stations, record["readings"]):
            assert reading["name"] == station
            probe, queued = reading["probe"], reading["queued"]
            cells.append(
                f"{station} {queued['gpuMs']:.2f} ms ({queued['drawCalls']} calls, {queued['triangles']} tris, "
                f"{probe.get('wakeBubbles')} bubbles)"
            )
        print(f"{name}: " + "; ".join(cells))
    print(record["renderer"])


def labelled(rows, out):
    """The tall figures for Look Calls: one column before, one built, the same size, each view named."""
    for i, (tree, _) in enumerate(TREES):
        height = sum(pair[i].height * 1200 // pair[i].width + 34 for _, *pair in rows)
        page = Image.new("RGB", (1200, height), GROUND)
        draw, y = ImageDraw.Draw(page), 0
        for title, *pair in rows:
            tall = pair[i].height * 1200 // pair[i].width
            draw.text((10, y + 8), f"{title}, {'before' if i == 0 else 'built'}", INK, BODY)
            page.paste(pair[i].resize((1200, tall), Image.LANCZOS), (0, y + 34))
            y += tall + 34
        page.save(f"{out}-{tree}.jpg", quality=90, subsampling=0)


def calls():
    rows = []
    for title, navy, name, (x, y), span in LAMPS:
        tall = round(span * 260 / 800)
        pair = []
        for tree, _ in TREES:
            whole = frame(f"lamps-{navy}-high-{tree}", name)
            x0, y0 = min(whole.width - span, x - span // 2), y - tall // 2
            pair.append(whole.crop((x0, y0, x0 + span, y0 + tall)))
        rows.append((title, *pair))
    labelled([rows[i] for i in (0, 1, 2, 3, 4, 6)], f"{OUT}/2333/call")
    labelled(
        [
            (title, *(frame(f"wall-high-{tree}", f"{cam}-built") for tree, _ in TREES))
            for title, cam in (("A low camera outside the map", "in"), ("Home, over the west edge", "home"))
        ],
        f"{OUT}/2374/call",
    )


def time():
    table([f"time-{tree}-{r}" for r in (1, 2) for tree in ("before", "after")])


def wake():
    table([f"wake-fog-{tree}-{r}" for r in (1, 2) for tree in ("before", "after")])


DO = {"lamps": lamps, "play": play, "pass": passing, "glass": glass, "wall": wall, "time": time, "wake": wake, "calls": calls}
for part in PARTS:
    DO[part]()
