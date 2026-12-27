"""How bright the build is beside the mock-up the owner picked: the mean light, of 255, of the same
windows in the two columns of opening.jpg and pier.jpg.

  python3 docs/screenshots/issue-2429/pick.py
"""

from pathlib import Path

from PIL import Image, ImageStat

HERE = Path(__file__).parent
# A sheet's cell, and its gap (sheet.py); each window in the 1920 x 1080 frame the cell was cut from.
CELL, GAP = (640, 398), 8
SHEETS = {
    "opening.jpg": (
        (500, 60, 1400, 620),
        ["4 s", "8 s"],
        {
            "the arch's place": (740, 300, 1110, 420),
            "its middle": (860, 300, 1000, 380),
            "the floor before it": (740, 420, 1110, 470),
            "bare rock beside it": (1150, 280, 1300, 360),
        },
    ),
    "pier.jpg": (
        (575, 150, 1350, 632),
        ["4 s"],
        {
            "the wall": (660, 200, 1300, 480),
            "the wall's foot": (620, 560, 1200, 625),
            "the wall's edge": (600, 160, 660, 300),
        },
    ),
}


def light(sheet, column, row, crop, window):
    kx, ky = CELL[0] / (crop[2] - crop[0]), CELL[1] / (crop[3] - crop[1])
    x, y = column * (CELL[0] + GAP), row * (CELL[1] + GAP)
    left, top, right, bottom = window
    box = [x + (left - crop[0]) * kx, y + (top - crop[1]) * ky, x + (right - crop[0]) * kx, y + (bottom - crop[1]) * ky]
    r, g, b = ImageStat.Stat(sheet.crop([round(v) for v in box])).mean
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


apart = []
for name, (crop, seconds, windows) in SHEETS.items():
    sheet = Image.open(HERE / name).convert("RGB")
    for row, second in enumerate(seconds):
        for what, window in windows.items():
            picked, built = (light(sheet, column, row, crop, window) for column in (1, 2))
            apart.append(abs(picked - built))
            print(f"{name} {second:4} {what:20} mock-up {picked:5.1f}   build {built:5.1f}")
print(f"{len(apart)} windows, at most {max(apart):.1f} of 255 apart")
