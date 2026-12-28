/**
 * Whether a shadow lies whole on a cliff (#2449). A hull's shadow is laid on the
 * ground's own triangles (groundShadows.ts), and worn ground splits each square its
 * own way. The ground is painted white and black discs are laid down a reef's end, by
 * the splits the ground has and then, for the control, by none:
 *
 *   node .claude/skills/run-game/scripts/drive.mjs \
 *     --url 'http://localhost:5173/?map=ventfront-divide' --out <dir> \
 *     --steps docs/screenshots/issue-2449/shadow.mjs
 */

/** `[x, z, radius]`, and `[x, z, distance, yaw, pitch, focus]`. */
const DISCS = [
  [3010, 3350, 130],
  [3010, 3000, 110],
  [2700, 2760, 130],
];
const CAMERA = [2800, 2850, 700, 160, 18, 1100];

export default async ({ page, shot }) => {
  await page.waitForFunction(() => window.__perspectiveProbe?.().modelBacked > 0, null, {
    timeout: 120000,
  });
  await page.waitForTimeout(2500);
  await page.evaluate(
    ([discs, [x, z, d, yawDeg, pitchDeg, focusDepthM]]) => {
      const key = (node, prefix) => Object.keys(node).find((k) => k.startsWith(prefix));
      const canvas = document.querySelector('canvas');
      let node = canvas;
      let conn;
      while (node && !key(node, '__reactFiber$')) node = node.parentElement;
      for (let fiber = node?.[key(node, '__reactFiber$')]; fiber && !conn; fiber = fiber.return) {
        for (let hook = fiber.memoizedState; hook && typeof hook === 'object'; hook = hook.next) {
          const held = hook.memoizedState;
          for (const at of [held, held?.current, held?.current?.renderer]) {
            if (at?.conn?.groundShadows) conn = at.conn;
          }
        }
      }
      canvas.setAttribute('data-world', '');
      const style = document.createElement('style');
      style.textContent =
        'body *{visibility:hidden!important}[data-world]{visibility:visible!important}';
      document.head.append(style);
      const { groundShadows: shadows, terrainMesh } = conn;
      terrainMesh.material = new terrainMesh.material.constructor({
        color: 0x9a9a9a,
        toneMapped: false,
      });
      // Black to the outline, so its edge is all the eye reads.
      const { material } = shadows.mesh;
      material.fragmentShader = material.fragmentShader.replace(
        /gl_FragColor = vec4\( vec3\([^;]*;/,
        'gl_FragColor = vec4( vec3( 1.0 - 0.96 * step( field, 0.0 ) ), 1.0 );'
      );
      material.needsUpdate = true;
      const lay = shadows.lay.bind(shadows);
      const test = discs.map(([x, z, discM]) => {
        return { x, z, yaw: 0, draw: 1, footY: -60, topY: 400, plan: { discM } };
      });
      shadows.lay = (own) => lay([...own, ...test]);
      const { value } = shadows.uniforms.tTurned;
      const whole = value.image.data.slice();
      window.__split = (on) => {
        value.image.data.set(on ? whole : new Uint8Array(whole.length));
        value.needsUpdate = true;
      };
      window.__perspectiveCamera(x, z, d, { yawDeg, pitchDeg, focusDepthM });
    },
    [DISCS, CAMERA]
  );
  for (const [way, on] of [
    ['split', true],
    ['unsplit', false],
  ]) {
    await page.evaluate((on) => window.__split(on), on);
    await page.waitForTimeout(900);
    await shot(`shadow-${way}`);
  }
};
