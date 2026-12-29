# The ping's wavefront (#2237)

One ping from the Light Scout, in a real match, at the Low graphics quality on a software
rasteriser. High was too slow to capture there and has not been looked at.

- `front.jpg`: the front on its way out, red round a white core. It passes behind the models
  and stops at the map's rim, as every ring on the ground does.
- `afterimage.jpg`: the ring at 2,400 m, red alone, fading until the emission ends.

[`ping.mjs`](ping.mjs) takes them through the `run-game` driver. It slows the page's clock to
0.08 of the wall's, because a software rasteriser draws fewer than two frames a second here and
the ring is gone in three. The server's clock is not slowed, so its three seconds of SIG 95
were over when each frame was taken, and the meter reads the fleet at rest.
