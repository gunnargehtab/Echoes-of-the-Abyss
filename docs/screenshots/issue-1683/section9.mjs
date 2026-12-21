/**
 * The readings of docs/sorrowgate-arch-study.md §9 that #1674's capture.mjs
 * does not take, on the accepted arch (#1683), as a run-game `--steps` module:
 *
 *   VIEW_W=1920 VIEW_H=1080 MODE=switches TAG=q-C-switches \
 *     node .claude/skills/run-game/scripts/drive.mjs --entry tutorial \
 *     --url 'http://localhost:5173/?arch-study=1' --out <dir> \
 *     --steps docs/screenshots/issue-1683/section9.mjs
 *
 * MODE=switches, the study on: C's pool and lamp readings. From T+00:30 it
 * reads C as it stands, with the pools off (the glass alone) and with the
 * glass dark (the stone alone), through the study's switches. Each setting is
 * read on five frames, since a lamp dips to 60 % for a bucket or two (§8), and
 * the frame with the brightest glass is the one kept: a 28 px window round
 * each lamp the probe projects, and each material's pixels inside and outside
 * the pools off the per-material mask (archMask.ts).
 *
 * MODE=pools, the study on, with REDUCED_MOTION=1: the same three settings on
 * one held view with every `Points` cloud off, the conn canvas and the mask
 * written as PNGs, so pools-read.mjs reads what a pool adds pixel by pixel.
 * `STATION=L` takes it, and the escort pair, at L; `STATION=H` takes the
 * escort pair at the opening camera.
 *
 * MODE=escort, either half, with REDUCED_MOTION=1: a station at T+00:30
 * (`STATION`, C by default) with every
 * `Points` cloud off (`__perspectiveParticles`), so the snow and the sift lie
 * over no hull. It writes the conn canvas and the mask as PNGs for
 * escort-diff.mjs, which compares an escort's pixels between the halves.
 *
 * MODE=ember, the study on: a vent ember's mean breath at a C-matched
 * station: C's dolly and angles over a chimney's mouth, the brightest warm
 * pixel in a window round the mouth on twelve sonar buckets, and their mean.
 * `warmMeanLuma` is that mean as #1637 took it; `breathMeanLuma` leaves out
 * what the stack lights of itself, read first with every `Points` cloud off.
 * The chimney is §9's, the West Approach's nearest to the arch, picked from
 * the probe's `ventPlumeSites` (#2211); `EMBER_SITE=first` is the probe's
 * first instead, the one #1637 and #2209 read. `EMBER_PITCH=35` is the pose
 * #1637 read.
 *
 * MODE=control, `--entry solo` on `?map=ventfront-divide`, the flag on or
 * off: the home frame and the probe's counts at T+01:00.
 *
 * MODE=return, the study on: the tutorial left through the Esc menu's "Return
 * to port", then the standard solo path in the same page, and its counts.
 *
 * Every frame is SwiftShader's in a container; `<TAG>.json` names the
 * renderer. The conn canvas is read in the animation frame that drew it,
 * after the game's own callback (tools/render-stack/halo.mjs's method).
 */
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const TICK_HZ = 60;
const MODE = process.env.MODE ?? 'switches';
const TAG = process.env.TAG ?? `q-${MODE}`;
const AT_S = Number(process.env.AT_S ?? (MODE === 'control' ? 60 : 30));
const OUT = resolve(process.argv[process.argv.indexOf('--out') + 1]);
/**
 * The ember's station. #1637 read it at C's pitch of that day, 35°, in a 60 px
 * window. At C's 15° of 3 December the embers climb the frame from the mouth,
 * the first about 50 px over it, so that pose is read in a 120 px window.
 */
const EMBER_PITCH = Number(process.env.EMBER_PITCH ?? 15);
const EMBER_WINDOW = Number(process.env.EMBER_WINDOW ?? (EMBER_PITCH === 15 ? 120 : 60));
/**
 * What the stack lights of itself: a warm pixel at this luma or over with
 * every `Points` cloud off. The chimney's own lit cracks read 51 to 99 there
 * and the ground round them under 40 (#2211). They do not breathe, so the
 * breath is read with them and the pixels within `EMBER_STILL_REACH` left out.
 */
const EMBER_STILL_FLOOR = Number(process.env.EMBER_STILL_FLOOR ?? 40);
const EMBER_STILL_REACH = Number(process.env.EMBER_STILL_REACH ?? 2);
/**
 * Which chimney the ember is read at: `nearest`, §9's, or `first`, the one
 * the readings before #2211 used.
 */
const EMBER_SITE = process.env.EMBER_SITE ?? 'nearest';
if (!['nearest', 'first'].includes(EMBER_SITE)) {
  throw new Error(`EMBER_SITE must be nearest or first, not ${EMBER_SITE}`);
}
/**
 * The West Approach's outline (docs/mission-sorrowgate.md §11's table) and the
 * arch's anchor (packages/shared/src/ground.ts `PUBLIC_LANDMARKS`), in the
 * map's metres. Copied, since a steps module runs outside the workspaces.
 */
const WEST_APPROACH = [
  [0, 2000],
  [1000, 1250],
  [1500, 1250],
  [1500, 2500],
  [500, 2500],
  [0, 2250],
];
const ARCH_ANCHOR = [2550, 2125];
/** Even-odd: whether (x, z) lies inside a polygon of [x, z] corners. */
const inside = (polygon, x, z) => {
  let within = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i];
    const [xj, zj] = polygon[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) within = !within;
  }
  return within;
};
/**
 * The probe's chimneys, each with its distance to the arch and whether the
 * West Approach holds it, and the index of the one read.
 */
const pickChimney = (sites) => {
  const listed = sites.map((site) => ({
    ...site,
    westApproach: inside(WEST_APPROACH, site.x, site.z),
    archM: Number(Math.hypot(site.x - ARCH_ANCHOR[0], site.z - ARCH_ANCHOR[1]).toFixed(1)),
  }));
  if (EMBER_SITE === 'first') return { listed, index: listed.length > 0 ? 0 : -1 };
  let index = -1;
  listed.forEach((site, i) => {
    if (site.westApproach && (index < 0 || site.archM < listed[index].archM)) index = i;
  });
  return { listed, index };
};
/** §9's C since 3 December 2026, and its L. */
const POSES = {
  C: [2700, 2200, 420, { pitchDeg: 15, yawDeg: 25, focusDepthM: 1300 }],
  L: [2550, 2750, 650, { pitchDeg: 12, yawDeg: 0, focusDepthM: 1450 }],
};
const C = POSES.C;
/** Where the pools and escort takes stand: C, L, or H, the opening camera left as it opened. */
const STATION = process.env.STATION ?? 'C';
if (!['C', 'L', 'H'].includes(STATION)) throw new Error(`STATION must be C, L or H, not ${STATION}`);
/** Pose the station, and say what was asked. */
const poseStation = async (page) => {
  if (STATION === 'H') return 'opening, unmodified';
  await page.evaluate((args) => window.__perspectiveCamera(...args), POSES[STATION]);
  return POSES[STATION];
};
const MASK_CODES = {
  stone_dark: 1,
  structure_rib: 2,
  silt_drift: 3,
  civic_lamp: 4,
  laminate: 5,
  hullLamp: 6,
};

/**
 * Installed in the page once: `__s9.frame(opts)` resolves in the next
 * animation frame with what that frame drew.
 */
const install = (page) =>
  page.evaluate((maskCodes) => {
    const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const png = (px, w, h) => {
      // The buffer is bottom-up; the PNG is not.
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const g = canvas.getContext('2d');
      const image = g.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        image.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
      }
      for (let i = 3; i < image.data.length; i += 4) image.data[i] = 255;
      g.putImageData(image, 0, 0);
      return canvas.toDataURL('image/png').slice('data:image/png;base64,'.length);
    };
    const windowAt = (px, w, h, cx, cy, side, still = null) => {
      let max = -1;
      let at = null;
      let warmMax = -1;
      let warmAt = null;
      let breathMax = -1;
      let breathAt = null;
      // With `still.floor`, the warm pixels at or over it: what stands lit here
      // with no cloud drawn. With `still.skip`, those pixels, kept out of the breath.
      const lit = [];
      const skipped = (x, y) =>
        still?.skip?.some((p) => Math.abs(p.x - x) <= still.reach && Math.abs(p.y - y) <= still.reach);
      const r0 = side / 2;
      for (let y = Math.max(0, cy - r0); y < Math.min(h, cy + r0); y++) {
        for (let x = Math.max(0, cx - r0); x < Math.min(w, cx + r0); x++) {
          const i = ((h - 1 - y) * w + x) * 4;
          const l = luma(px[i], px[i + 1], px[i + 2]);
          if (l > max) {
            max = l;
            at = { x, y, rgb: [px[i], px[i + 1], px[i + 2]] };
          }
          // Warm: an ember's orange, red over green over blue and at least half
          // again the blue, which a grey mote of snow lit by it is not.
          if (!(px[i] > px[i + 1] && px[i + 1] > px[i + 2] && px[i] >= 1.5 * px[i + 2])) continue;
          if (l > warmMax) {
            warmMax = l;
            warmAt = { x, y, rgb: [px[i], px[i + 1], px[i + 2]] };
          }
          if (still?.floor !== undefined && l >= still.floor) {
            lit.push({ x, y, luma: Number(l.toFixed(1)), rgb: [px[i], px[i + 1], px[i + 2]] });
          }
          if (still?.skip !== undefined && l > breathMax && !skipped(x, y)) {
            breathMax = l;
            breathAt = { x, y, rgb: [px[i], px[i + 1], px[i + 2]] };
          }
        }
      }
      return {
        maxLuma: Number(max.toFixed(1)),
        brightest: at,
        warmMax: warmAt === null ? null : Number(warmMax.toFixed(1)),
        warmest: warmAt,
        ...(still?.floor === undefined ? {} : { lit }),
        ...(still?.skip === undefined
          ? {}
          : { breathMax: breathAt === null ? null : Number(breathMax.toFixed(1)), breathAt }),
      };
    };
    const read = ({
      mask = false,
      lampWindow = 28,
      centreWindow = 0,
      image = false,
      still = null,
    } = {}) => {
      const gl = document.querySelector('.perspective-host canvas').getContext('webgl2');
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      const px = new Uint8Array(w * h * 4);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const probe = window.__perspectiveProbe();
      const out = { tick: window.__echoClock(), buffer: [w, h], probe };
      let under = 0;
      for (let i = 0; i < w * h * 4; i += 4) if (luma(px[i], px[i + 1], px[i + 2]) < 25.5) under++;
      out.under10 = Number((under / (w * h)).toFixed(4));
      out.lamps = (probe.landmarkLampsPx ?? []).map(({ x, y }) => ({
        x,
        y,
        ...windowAt(
          px,
          w,
          h,
          Math.round(x * devicePixelRatio),
          Math.round(y * devicePixelRatio),
          lampWindow
        ),
      }));
      if (centreWindow > 0) {
        out.centre = windowAt(px, w, h, Math.round(w / 2), Math.round(h / 2), centreWindow, still);
      }
      let maskPx = null;
      if (mask && window.__archStudyMask !== undefined) {
        const m = window.__archStudyMask();
        if (m !== null && m.width === w && m.height === h) {
          maskPx = m.pixels;
          out.masks = {};
          for (const [name, code] of Object.entries(maskCodes)) {
            const part = () => ({ pixels: 0, sum: 0, max: -1, at: null });
            const sides = { outside: part(), inPools: part() };
            for (let i = 0; i < w * h * 4; i += 4) {
              if (maskPx[i] !== code) continue;
              const s = maskPx[i + 1] !== 0 ? sides.inPools : sides.outside;
              const l = luma(px[i], px[i + 1], px[i + 2]);
              s.pixels++;
              s.sum += l;
              if (l > s.max) {
                s.max = l;
                const p = i / 4;
                s.at = { x: p % w, y: h - 1 - Math.floor(p / w), rgb: [px[i], px[i + 1], px[i + 2]] };
              }
            }
            out.masks[name] = Object.fromEntries(
              Object.entries(sides).map(([side, s]) => [
                side,
                {
                  pixels: s.pixels,
                  meanLuma: s.pixels === 0 ? null : Number((s.sum / s.pixels).toFixed(2)),
                  maxLuma: s.pixels === 0 ? null : Number(s.max.toFixed(1)),
                  brightest: s.at,
                },
              ])
            );
          }
        }
      }
      if (image) {
        out.png = png(px, w, h);
        if (maskPx !== null) out.maskPng = png(maskPx, w, h);
      }
      return out;
    };
    let renderer = 'unavailable';
    const gl = document.querySelector('.perspective-host canvas').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    window.__s9 = {
      frame: (opts) => new Promise((done) => requestAnimationFrame(() => done(read(opts)))),
      /** The first frame whose tick is at or past `tick`. */
      frameAt: (tick, opts) =>
        new Promise((done) => {
          const step = () => {
            if (window.__echoClock() < tick) requestAnimationFrame(step);
            else done(read(opts));
          };
          requestAnimationFrame(step);
        }),
      env: () => ({
        url: location.href,
        viewport: [innerWidth, innerHeight],
        dpr: devicePixelRatio,
        settings: localStorage.getItem('echoes.settings'),
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        renderer,
      }),
    };
  }, MASK_CODES);

/** Wait for the hull models: six in the tutorial, and a count that has stopped rising elsewhere. */
const models = (page, six) =>
  page.evaluate(async (six) => {
    let last = -1;
    let since = performance.now();
    for (;;) {
      const p = window.__perspectiveProbe?.();
      if (p && typeof window.__echoClock === 'function') {
        if (six && p.modelBacked === 6) break;
        if (p.modelBacked !== last) {
          last = p.modelBacked;
          since = performance.now();
        } else if (!six && last > 0 && performance.now() - since > 5000) break;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    return { modelsTick: window.__echoClock(), modelBacked: window.__perspectiveProbe().modelBacked };
  }, six);

const pose = (p) => ({ focus: p.focus, distance: p.distance, pitchDeg: p.pitchDeg, yawDeg: p.yawDeg });
/** The counts a control compares. */
const counts = (p) => ({
  look: p.look,
  drawCalls: p.drawCalls,
  triangles: p.triangles,
  passes: p.passes,
  textures: p.textures,
  props: p.props,
  propTris: p.propTris,
  landmarks: p.landmarks,
  landmarkTris: p.landmarkTris,
  siftMotes: p.siftMotes,
  cloudMotes: p.cloudMotes,
  graphicsQuality: p.graphicsQuality,
  modelBacked: p.modelBacked,
});
const save = (name, base64) => {
  writeFileSync(join(OUT, name), Buffer.from(base64, 'base64'));
  console.log(`shot: ${join(OUT, name)}`);
  return name;
};

export default async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  /** The page with its HUD, as a player sees it: a frame drawn about when the call lands. */
  const hud = async (name) => {
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
    return save(name, data);
  };
  const tutorial = MODE !== 'control';
  const stood = await models(page, tutorial);
  await install(page);
  const record = { tag: TAG, mode: MODE, ...(await page.evaluate(() => window.__s9.env())), ...stood };
  console.log(`models at tick ${stood.modelsTick} (${stood.modelBacked}), ${record.renderer}`);
  const tick = AT_S * TICK_HZ;
  const late = () => {
    throw new Error(`${MODE}: the models stood at tick ${stood.modelsTick}, past its time, ${tick}`);
  };

  if (MODE === 'switches') {
    if (stood.modelsTick >= tick) late();
    await page.evaluate((args) => window.__perspectiveCamera(...args), C);
    record.requested = C;
    record.settings9 = [];
    const settings = [
      { name: 'on', switches: { pools: true, lamps: true } },
      { name: 'pools-off', switches: { pools: false, lamps: true } },
      { name: 'glass-dark', switches: { pools: true, lamps: false } },
    ];
    await page.evaluate((t) => window.__s9.frameAt(t), tick);
    for (const { name, switches } of settings) {
      const state = await page.evaluate((s) => window.__archStudy(s), switches);
      // One frame to take the switch, then five read.
      await page.evaluate(() => window.__s9.frame());
      const frames = [];
      for (let i = 0; i < 5; i++) {
        frames.push(await page.evaluate(() => window.__s9.frame({ mask: true })));
      }
      const glass = (f) => f.lamps.reduce((sum, l) => sum + l.maxLuma, 0);
      const kept = frames.reduce((a, b) => (glass(b) > glass(a) ? b : a));
      const file = await hud(`${TAG}-${name}.png`);
      record.settings9.push({
        name,
        switches: state,
        file,
        lampsByFrame: frames.map((f) => ({ tick: f.tick, glass: f.lamps.map((l) => l.maxLuma) })),
        tick: kept.tick,
        actual: pose(kept.probe),
        under10: kept.under10,
        lamps: kept.lamps,
        masks: kept.masks,
        counts: counts(kept.probe),
      });
      console.log(`${name}: tick ${kept.tick}, lamps ${kept.lamps.map((l) => l.maxLuma).join(' ')}`);
    }
    await page.evaluate(() => window.__archStudy({ pools: true, lamps: true }));
  } else if (MODE === 'pools') {
    if (stood.modelsTick >= tick) late();
    record.station = STATION;
    record.requested = await poseStation(page);
    record.particles = await page.evaluate(() => window.__perspectiveParticles(false));
    record.settings9 = [];
    await page.evaluate((t) => window.__s9.frameAt(t), tick);
    for (const [name, switches] of [
      ['on', { pools: true, lamps: true }],
      ['pools-off', { pools: false, lamps: true }],
      ['glass-dark', { pools: true, lamps: false }],
    ]) {
      const state = await page.evaluate((s) => window.__archStudy(s), switches);
      await page.evaluate(() => window.__s9.frame());
      const f = await page.evaluate(() => window.__s9.frame({ mask: true, image: true }));
      record.settings9.push({
        name,
        switches: state,
        tick: f.tick,
        actual: pose(f.probe),
        conn: save(`${TAG}-${name}-conn.png`, f.png),
        mask: save(`${TAG}-${name}-mask.png`, f.maskPng),
        lamps: f.lamps,
        masks: f.masks,
      });
      console.log(`${name}: tick ${f.tick}`);
    }
    await page.evaluate(() => window.__archStudy({ pools: true, lamps: true }));
  } else if (MODE === 'escort') {
    if (stood.modelsTick >= tick) late();
    record.station = STATION;
    record.requested = await poseStation(page);
    record.particles = await page.evaluate(() => window.__perspectiveParticles(false));
    const f = await page.evaluate(
      (t) => window.__s9.frameAt(t, { mask: true, image: true }),
      tick
    );
    record.units = await page.evaluate(() =>
      window.__perspectiveLamps().units.map((u) => ({
        id: u.id,
        name: u.name,
        sig: u.sig,
        xM: u.xM,
        zM: u.zM,
        depthM: u.depthM,
        screen: u.screen,
        lamps: u.lamps?.map((l) => ({ hex: l.hex, intensity: l.intensity })),
      }))
    );
    record.file = await hud(`${TAG}.png`);
    record.conn = save(`${TAG}-conn.png`, f.png);
    record.mask = save(`${TAG}-mask.png`, f.maskPng);
    Object.assign(record, {
      tick: f.tick,
      actual: pose(f.probe),
      under10: f.under10,
      masks: f.masks,
      snow: f.probe.snow,
      sway: f.probe.sway,
      counts: counts(f.probe),
    });
    console.log(`escort: tick ${f.tick}, particles ${record.particles}`);
  } else if (MODE === 'ember') {
    const { listed, index } = pickChimney(
      await page.evaluate(() => window.__perspectiveProbe().ventPlumeSites)
    );
    if (index < 0) throw new Error(`ember: no chimney to read (${EMBER_SITE}) of ${listed.length}`);
    const vent = { x: listed[index].x, z: listed[index].z, depthM: listed[index].depthM };
    record.emberSite = EMBER_SITE;
    record.chimneys = listed;
    record.chimney = index;
    const station = [
      vent.x,
      vent.z,
      C[2],
      { ...C[3], pitchDeg: EMBER_PITCH, focusDepthM: vent.depthM },
    ];
    record.window = EMBER_WINDOW;
    await page.evaluate((args) => window.__perspectiveCamera(...args), station);
    record.vent = vent;
    record.requested = station;
    // What stands lit at the mouth with no cloud drawn: the stack's own cracks.
    let from = Math.max(tick, (await page.evaluate(() => window.__echoClock())) + 60);
    await page.evaluate(() => window.__perspectiveParticles(false));
    const held = await page.evaluate(
      ([t, w, floor]) => window.__s9.frameAt(t, { centreWindow: w, still: { floor } }),
      [from, EMBER_WINDOW, EMBER_STILL_FLOOR]
    );
    await page.evaluate(() => window.__perspectiveParticles(true));
    record.still = {
      tick: held.tick,
      floor: EMBER_STILL_FLOOR,
      reach: EMBER_STILL_REACH,
      warmMax: held.centre.warmMax,
      lit: held.centre.lit,
    };
    // The embers breathe on the 5 Hz sonar bucket: twelve frames, each a bucket on.
    from = held.tick + TICK_HZ / 5;
    record.reads = [];
    let last = null;
    for (let i = 0; i < 12; i++) {
      last = await page.evaluate(
        ([t, w, skip, reach]) =>
          window.__s9.frameAt(t, { centreWindow: w, still: { skip, reach } }),
        [from, EMBER_WINDOW, held.centre.lit, EMBER_STILL_REACH]
      );
      record.reads.push({ tick: last.tick, ...last.centre });
      from = last.tick + TICK_HZ / 5;
    }
    record.actual = pose(last.probe);
    record.counts = counts(last.probe);
    record.file = await hud(`${TAG}.png`);
    const warm = record.reads.map((r) => r.warmMax).filter((v) => v !== null);
    record.warmReads = warm.length;
    record.warmMeanLuma = warm.length === 0 ? null : Number((warm.reduce((a, b) => a + b, 0) / warm.length).toFixed(1));
    // The same mean with the stack's own lit pixels left out: the breath alone.
    const breath = record.reads.map((r) => r.breathMax).filter((v) => v !== null);
    record.breathReads = breath.length;
    record.breathMeanLuma = breath.length === 0 ? null : Number((breath.reduce((a, b) => a + b, 0) / breath.length).toFixed(1));
    console.log(`ember: ${warm.length} warm reads of 12, mean ${record.warmMeanLuma}`);
    console.log(`ember: ${record.still.lit.length} still pixels left out, breath mean ${record.breathMeanLuma}`);
  } else if (MODE === 'control') {
    if (stood.modelsTick >= tick) late();
    const f = await page.evaluate((t) => window.__s9.frameAt(t), tick);
    record.file = await hud(`${TAG}.png`);
    Object.assign(record, { tick: f.tick, actual: pose(f.probe), under10: f.under10, counts: counts(f.probe) });
    console.log(`control: tick ${f.tick}, ${JSON.stringify(record.counts)}`);
  } else if (MODE === 'return') {
    const before = await page.evaluate(() => window.__s9.frame());
    record.tutorial = { tick: before.tick, file: await hud(`${TAG}-tutorial.png`), counts: counts(before.probe) };
    await page.keyboard.press('Escape');
    await page.waitForSelector('.esc-menu', { timeout: 20000 });
    await page.click('.esc-menu .menu-entry:has-text("Return to port")');
    await page.waitForSelector('.esc-menu-confirm', { timeout: 20000 });
    await page.click('.esc-menu-confirm .esc-menu-abandon');
    await page.waitForSelector('.menu-screen', { timeout: 30000 });
    await page.getByRole('button', { name: 'Solo game' }).click();
    await page.waitForSelector('.menu-commit', { timeout: 20000 });
    record.setup = await hud(`${TAG}-setup.png`);
    await page.click('.menu-commit');
    const ready = await page.waitForSelector('.lobby-ready', { timeout: 60000 });
    await ready.click();
    await page.waitForSelector('.lobby', { state: 'detached', timeout: 60000 });
    await page.waitForFunction(() => (window.__echoClock?.() ?? 0) > 0, null, { timeout: 60000 });
    const solo = await models(page, false);
    await install(page);
    const after = await page.evaluate(() => window.__s9.frame());
    record.solo = {
      ...solo,
      url: page.url(),
      tick: after.tick,
      file: await hud(`${TAG}-solo.png`),
      counts: counts(after.probe),
    };
    console.log(`return: tutorial ${JSON.stringify(record.tutorial.counts)}`);
    console.log(`return: solo ${JSON.stringify(record.solo.counts)}`);
  } else {
    throw new Error(`MODE must be switches, pools, escort, ember, control or return, not ${MODE}`);
  }
  writeFileSync(join(OUT, `${TAG}.json`), `${JSON.stringify(record, null, 2)}\n`);
};
