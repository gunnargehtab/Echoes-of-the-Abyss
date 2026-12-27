"""Do a Lampfry shoal and the marine snow round it differ at 320 m? (#2372)

python3 reading.py <frame.png> [...]   needs numpy and pillow

Each frame is a camera set on a formed shoal from 320 m. Bright dots are found as
local peaks over their own water. A fish is a dash of three dots and a shoal's
dashes all lie one way, so one step repeats all through it. The reading finds the
step most pairs of dots share, 2 to 14 px long, and says what share of the dots
have a partner one such step away, give or take a pixel. The same dots thrown
down at random in the same window give the share chance alone makes. It reads
shape alone, so no palette can carry it; the dots' lift over the water behind them,
in levels of 255, is what a palette moves.
"""
import sys
import numpy as np
from PIL import Image

def dots(path):
    rgb = np.asarray(Image.open(path).convert("RGB"), float)
    lum = rgb @ [0.2126, 0.7152, 0.0722]
    h, w = lum.shape
    # The water behind a dot: the median of the ring 5 to 8 px out.
    ring = [(dy, dx) for dy in range(-8, 9) for dx in range(-8, 9) if 25 <= dy * dy + dx * dx <= 64]
    pad = np.pad(lum, 8, mode="edge")
    behind = np.median([pad[8 + dy : 8 + dy + h, 8 + dx : 8 + dx + w] for dy, dx in ring], axis=0)
    lift = lum - behind
    p = np.pad(lift, 1, mode="constant")
    peak = np.all([lift >= p[1 + dy : 1 + dy + h, 1 + dx : 1 + dx + w] for dy in (-1, 0, 1) for dx in (-1, 0, 1)], axis=0)
    ys, xs = np.nonzero(peak & (lift > 12))
    return np.stack([xs, ys], 1).astype(float), lift[ys, xs], (w, h)

def step_share(points, step=None):
    """The step most pairs share, and the share of dots with a partner at it."""
    d = points[None] - points[:, None]
    far = np.hypot(d[..., 0], d[..., 1])
    ok = (far >= 2) & (far <= 14)
    if step is None:
        v = d[ok]
        v = np.where((v[:, :1] < 0) | ((v[:, :1] == 0) & (v[:, 1:] < 0)), -v, v)
        votes = [(np.sum(np.hypot(*(v - c).T) <= 1.01), tuple(c)) for c in np.unique(v, axis=0)]
        step = np.array(max(votes)[1])
    hit = (np.hypot(*(d - step).transpose(2, 0, 1)) <= 1.01) | (np.hypot(*(d + step).transpose(2, 0, 1)) <= 1.01)
    return step, float(np.mean(np.any(hit & ok, 1)))

def by_chance(points, box, rng, tries=40):
    """The share the same number of dots reaches when thrown down at random."""
    out = []
    for _ in range(tries):
        p = np.stack([rng.integers(box[0], box[1], len(points)), rng.integers(box[2], box[3], len(points))], 1).astype(float)
        out.append(step_share(p)[1])
    return float(np.mean(out)), float(np.max(out))

rng = np.random.default_rng(2372)
for path in sys.argv[1:]:
    pts, lift, (w, h) = dots(path)
    # The shoal: the densest 200 x 70 px window (at 1280 wide). The snow: every
    # dot at least a window away from it, over the lower three fifths of the frame.
    sx, sy = w / 1280 * 100, w / 1280 * 35
    n = [np.sum((abs(pts[:, 0] - x) < sx) & (abs(pts[:, 1] - y) < sy)) for x, y in pts]
    cx, cy = pts[int(np.argmax(n))]
    inside = (abs(pts[:, 0] - cx) < sx) & (abs(pts[:, 1] - cy) < sy)
    away = ((abs(pts[:, 0] - cx) > 2 * sx) | (abs(pts[:, 1] - cy) > 3 * sy)) & (pts[:, 1] > h * 0.4)
    school, snow = pts[inside], pts[away]
    lo, hi = np.percentile(school, [2, 98], axis=0)
    core = school[np.all((school >= lo) & (school <= hi), 1)]
    step, share = step_share(core)
    mean, most = by_chance(core, (int(lo[0]), int(hi[0]) + 1, int(lo[1]), int(hi[1]) + 1), rng)
    _, loose = step_share(snow)
    print(
        f"{path}: shoal {len(core)} dots, step ({step[0]:.0f}, {step[1]:.0f}) px shared by {share:.0%}"
        f", chance {mean:.0%} (at most {most:.0%}) | snow {len(snow)} dots, {loose:.0%}"
        f" | lift, shoal {np.median(lift[inside]):.0f}, snow {np.median(lift[away]):.0f}"
    )
