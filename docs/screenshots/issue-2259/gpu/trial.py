"""In a private copy of the repository, a trial for #2448: link High's programs ahead with the
lights the world pass draws with. `HighFrame.compile` counts the lights of every layer the camera
sees, three point lights here, and the pass itself draws with the world layer's alone, none. So
what it links ahead is another program, and the first frame that draws a material links the one it
needs. The copy is never committed.

  python trial.py <the copy>
"""

import sys

path = f"{sys.argv[1]}/packages/frontend/src/game/highFrame.ts"
old = """    renderer.setRenderTarget(target);
    try {
      return renderer.compile(scene, camera);
    } finally {
      renderer.setRenderTarget(null);
"""
new = """    const mask = camera.layers.mask;
    camera.layers.set(WORLD_LAYER);
    renderer.setRenderTarget(target);
    try {
      return renderer.compile(scene, camera);
    } finally {
      camera.layers.mask = mask;
      renderer.setRenderTarget(null);
"""
text = open(path, newline="", encoding="utf8").read()
assert text.count(old) == 1, text.count(old)
open(path, "w", newline="", encoding="utf8").write(text.replace(old, new))
