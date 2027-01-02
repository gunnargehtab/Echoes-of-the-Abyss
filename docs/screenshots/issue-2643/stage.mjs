// #2643's stage: six ships in the north-west storm of the Abyssal Rift Corridor, and the storm's
// clock in the hand of whoever films it. Used by storm.mjs and cost.mjs.
//
// A storm lasts 50 s and a software rasteriser takes about one over a frame, so the page's
// clock and its animation frames are stepped from here. All of it is written into the update
// the page draws from: where the ships are, what phase each storm is in, and that no animal is
// heard. The room runs on, and nothing in the client knows.
//
//   await stage(page)        once, in a match
//   then, in the page:
//   __hold(at)               its clock and its frames stop, now or at `at` ms of its own
//   __frame(ms, { 1: t })    one frame, so much later, with storm 1 at `t` seconds of its own and
//                            the others asleep; without the second, as the last one left them
//   __last = tick            no update after that tick of the room is drawn, and `__deaf` says one
//                            has been turned away, so two builds stand on the same one
//   __release()              its own clock again, and each storm by the room's
//   __run({ 1: t })          storm 1 from `t` seconds on by the page's own clock, which runs

/** Where each ship stands, metres east and south, its depth and its bow: the harvester is the first. */
export const SHIPS = [
  [760, 1010, 1180, 0.9],
  [1010, 820, 1150, 0.5],
  [560, 800, 1120, 1.2],
  [900, 560, 1100, 0.2],
  [1290, 1130, 1060, 0.8],
  [420, 420, 1000, 0.7],
];

/** The cameras, [x, z, distance, pitch, yaw, the depth it looks at or null for the chart's own]. */
export const CAMERAS = {
  // The view a player has of it: over the rim nearest the base, half in and half out.
  home: [1040, 880, 900, 55, 0, null],
  // From low down and outside, looking into it.
  low: [1000, 1000, 900, 13, 315, 1150],
  // All of it, from the far end of the wheel a player fights at.
  far: [760, 860, 2300, 55, 0, null],
  // Beside the harvester.
  close: [800, 960, 380, 34, 25, 1160],
  // As near as the wheel goes, over storm 3, where the crystals of the map stand thickest.
  near: [275, 5775, 250, 55, 0, null],
  // Storm 3 near, and storm 1 behind it up the map's west edge.
  two: [600, 5700, 1300, 13, 0, 1150],
};

export const look = (page, [x, z, distance, pitchDeg, yawDeg, focusDepthM]) =>
  page.evaluate(
    ([x, z, distance, aim]) => window.__perspectiveCamera(x, z, distance, aim),
    [x, z, distance, { pitchDeg, yawDeg, focusDepthM }]
  );

export const stage = (page, ships = SHIPS) =>
  page.evaluate(async (ships) => {
    // Both drawers are the page's own, by the address it loaded each from: after an edit the
    // dev server serves a module under a new query, and the bare path would be a second copy.
    const loaded = (file) => {
      const entry = performance
        .getEntriesByType('resource')
        .find((r) => new URL(r.name).pathname === `/src/game/${file}`);
      if (entry === undefined) throw new Error(`the page never loaded ${file}`);
      return import(entry.name);
    };
    const { PerspectiveView } = await loaded('PerspectiveView.ts');
    const { EchoRenderer } = await loaded('EchoRenderer.ts');
    const own = {
      now: performance.now.bind(performance),
      request: window.requestAnimationFrame.bind(window),
      cancel: window.cancelAnimationFrame.bind(window),
    };
    const due = [];
    let clocks = null;
    let ranFrom = null;
    let heard = [];
    // HazardPhase and how long each lasts, as packages/shared has them.
    const at = (t) =>
      t < 0 || t >= 50
        ? [0, 0]
        : t < 12
          ? [1, t / 12]
          : t < 42
            ? [2, (t - 12) / 30]
            : [3, (t - 42) / 8];
    const staged = (hazards) =>
      clocks === null
        ? hazards
        : hazards.map((hazard) => {
            if (hazard.kind !== 'resonance-storm') return hazard;
            const ran = ranFrom === null ? 0 : (own.now() - ranFrom) / 1000;
            const [phase, progress] = at((clocks[hazard.id] ?? -1) + ran);
            return { ...hazard, phase, progress };
          });
    const HARVESTER = 4;
    const placed = (units) => {
      const order = [...units].sort(
        (a, b) => Number(b.kind === HARVESTER) - Number(a.kind === HARVESTER) || a.id - b.id
      );
      return units.map((unit) => {
        const spot = ships[order.indexOf(unit)];
        if (spot === undefined) return unit;
        const [x, y, depth, heading] = spot;
        const stood = { ...unit, x, y, depth, heading, hp: unit.maxHp };
        delete stood.depthOrder;
        // The room's harvester digs on, and here its silt would pile up in one place.
        if (stood.cargo !== undefined) stood.cargo = 0;
        return stood;
      });
    };
    // A copy: the update itself is what the client applies the room's next change to.
    const copies = new WeakMap();
    for (const drawer of [EchoRenderer, PerspectiveView]) {
      const apply = drawer.prototype.applySnapshot;
      drawer.prototype.applySnapshot = function (snapshot, ...rest) {
        if (snapshot.tick > (window.__last ?? Infinity)) {
          window.__deaf = true;
          return undefined;
        }
        if (!copies.has(snapshot)) {
          heard = snapshot.hazards;
          copies.set(snapshot, {
            ...snapshot,
            units: placed(snapshot.units),
            contacts: [],
            // The room's own storm goes on hitting the room's own ships: no spray of it here.
            selfEvents: [],
            hazards: staged(snapshot.hazards),
          });
        }
        if (drawer === EchoRenderer) window.__chart = this;
        else window.__world = this;
        return apply.call(this, copies.get(snapshot), ...rest);
      };
    }
    window.__run = (t) => {
      window.__at(t);
      ranFrom = own.now();
    };
    window.__at = (t) => {
      clocks = t;
      ranFrom = null;
      const hazards = staged(heard);
      window.__chart.hazards = hazards;
      // What `applySnapshot` does with them, for the moment the page's clock is at.
      window.__world.hearStorms?.(hazards, performance.now());
    };
    window.__hold = (at) => {
      const t0 = at ?? own.now();
      window.__age = 0;
      performance.now = () => t0 + window.__age;
      window.requestAnimationFrame = (callback) => due.push(callback);
      window.cancelAnimationFrame = () => {};
    };
    window.__frame = (ms, clocks) => {
      window.__age += ms;
      if (clocks !== undefined) window.__at(clocks);
      for (const callback of due.splice(0)) callback(performance.now());
    };
    window.__release = () => {
      clocks = null;
      performance.now = own.now;
      window.requestAnimationFrame = own.request;
      window.cancelAnimationFrame = own.cancel;
      for (const callback of due.splice(0)) own.request(callback);
    };
  }, ships);
