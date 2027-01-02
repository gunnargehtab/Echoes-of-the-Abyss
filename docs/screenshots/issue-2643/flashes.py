"""Count the wide flashes in a film, as WCAG 2.3.1 counts a general flash, for docs/ui-ux.md §11.

    python3 flashes.py <frames a second> <frame.png> <frame.png> ...
    python3 flashes.py --worst <worst-*.png> ...
    python3 flashes.py --control

A pixel flashes as its relative luminance goes up by 0.1 or more from its lowest since it last
did, out of under 0.8, and it cannot again until it has come as far down. A flash counts where
that happens to a quarter of any block of 341 x 256, ten degrees of sight at a desk, within a
fifteenth of a second. No block may hold more than three in any second. Prints the most that any
holds and when, and the widest flash, as a share of a block. `--worst` reads storm.mjs's worst
moments, each five frames that end on one, and prints how wide the widest is from each distance.
"""
import itertools
import os
import sys

import numpy as np
from PIL import Image

K = 4  # read at a quarter of the size
BLOCK = (256 // K, 341 // K)
LINEAR = np.arange(256) / 255
LINEAR = np.where(LINEAR <= 0.04045, LINEAR / 12.92, ((LINEAR + 0.055) / 1.055) ** 2.4)


def luminance(path):
    a = LINEAR[np.asarray(Image.open(path).convert('RGB'))] @ np.array([0.2126, 0.7152, 0.0722])
    h, w = a.shape[0] // K * K, a.shape[1] // K * K
    return a[:h, :w].reshape(h // K, K, w // K, K).mean((1, 3))


def shares(mask):
    """How much of every block the mask covers."""
    c = np.pad(mask.astype(float).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    h, w = BLOCK
    return (c[h:, w:] - c[:-h, w:] - c[h:, :-w] + c[:-h, :-w]) / (h * w)


def count(frames, fps):
    """The most wide flashes in a second, when that was, and the widest."""
    at_once = max(1, round(fps / 15))
    most, when, widest = 0, 0.0, 0.0
    for i, now in enumerate(frames):
        if i == 0:
            low, high, up = now.copy(), now.copy(), np.zeros(now.shape, bool)
            rose = np.full(now.shape, -99)
            told = np.full((8, *shares(up).shape), -99)
            continue
        low, high = np.minimum(low, now), np.maximum(high, now)
        rises = ~up & (now - low >= 0.1) & (low < 0.8)
        falls = up & (high - now >= 0.1)
        up[rises], high[rises], rose[rises] = True, now[rises], i
        up[falls], low[falls] = False, now[falls]
        share = shares(rose > i - at_once)
        widest = max(widest, float(share.max()))
        wide = (share >= 0.25) & (told[0] <= i - at_once)
        told[:, wide] = np.roll(told[:, wide], 1, 0)
        told[0][wide] = i
        held = int((told > i - fps).sum(0).max())
        if held > most:
            most, when = held, i / fps
    return most, when, widest


def flicker(hz, area, n=60, fps=30, fades=False):
    for i in range(n):
        frame = np.full((190, 320), 0.02)
        u = (i * hz / fps) % 1
        light = 0.5 * (1 - u) ** 2 if fades else 0.5 * (u < 0.5)
        # Fading, each column by its own share, so no wide part of it goes down at once.
        across = np.linspace(1, 0.3, 320) if fades else 1
        frame = np.maximum(frame, light * across * (np.arange(320) < 320 * area))
        yield frame


if sys.argv[1] == '--control':
    for hz, area, fades in ((5, 1, False), (5, 1, True), (2, 1, True), (5, 0.05, False)):
        got = count(flicker(hz, area, fades=fades), 30)[0]
        print(f'{hz} a second over {area:.0%} of the width{", fading" if fades else ""}: {got}')
elif sys.argv[1] == '--worst':
    of = lambda path: os.path.basename(path).rsplit('-', 1)[0]
    found = {}
    for name, frames in itertools.groupby(sorted(sys.argv[2:], key=lambda p: (of(p), p)), of):
        found.setdefault(int(name.split('-')[1]), []).append(count(map(luminance, frames), 15)[2])
    for away, widest in sorted(found.items()):
        print(f'{away} m, {len(widest)} moments: the widest over {max(widest):.0%} of a block')
else:
    fps, paths = float(sys.argv[1]), sorted(sys.argv[2:])
    n, at, widest = count((luminance(path) for path in paths), fps)
    found = f'at most {n} in a second' + (f', by {at:.1f} s' if n else '')
    print(f'{len(paths)} frames, {len(paths) / fps:g} s: {found}; the widest over {widest:.0%} of a block')
