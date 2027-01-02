/**
 * A headless browser surface for the renderer smoke test (#443).
 *
 * `EchoRenderer` and `PerspectiveView` carry a third of the client's logic and
 * had no automated verification, because both end in a GL context and CI has
 * no GPU. The way out is not to fake the *renderers* — a faked renderer tests
 * nothing — but to fake only what is genuinely unavailable and run everything
 * else for real:
 *
 *   * The scene graphs are real. PixiJS's `Container`/`Graphics`/`Text` and
 *     three.js's `Scene`/`Mesh`/`BufferGeometry` are plain JavaScript objects
 *     and need no GPU; Pixi only needs telling where to find a canvas, which
 *     is what `DOMAdapter` is for.
 *   * The DOM is a stub, because the parts the renderers touch are small and
 *     mechanical: element trees, listeners, a client rect, a 2D context.
 *   * The two rasterisers — Pixi's `Renderer`, three's `WebGLRenderer` — are
 *     stubs, and they are the only lie in here.
 *
 * What that buys is a boot that runs the real layer wiring, the real HUD text
 * build, the real input attach, the real snapshot apply and the real frame
 * path. What it cannot buy is pixels; those stay the screenshot gates in
 * docs/graphics-standards.md, which is where they belong.
 *
 * The probes follow the counted-work discipline the simulation already uses
 * (see `sim/stepWork.ts`, and the argument in packages/backend/test/match.test.ts):
 * a frame is measured by the objects and draw instructions it produced, never
 * by a stopwatch, so the number is a property of the code rather than of the
 * runner it happened to land on.
 */

import { Container, DOMAdapter, GlobalResourceRegistry, Graphics, Text } from 'pixi.js';
import type { Application, RendererDestroyOptions } from 'pixi.js';
import {
  Color,
  NoToneMapping,
  WebGLRenderTarget,
  type BufferGeometry,
  type Camera,
  type Material,
  type Object3D,
  type Scene,
  type WebGLRenderer,
} from 'three';

// --- DOM ---------------------------------------------------------------

/** The subset of a `DOMRect` anything in the client actually reads. */
interface StubRect {
  x: number;
  y: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

type Listener = (event: unknown) => void;

/** A handler and whether the DOM should detach it after one delivery. */
interface Registered {
  fn: Listener;
  once: boolean;
}

/**
 * An element's inline style: what the client writes by name, and the three
 * custom-property calls the orders panel fits itself with (#1634).
 *
 * There is no cascade to model, so a property reads back exactly what was set
 * on this node and `getComputedStyle` (below) answers with this same object:
 * a value set on `.game-root` never reaches a child here, and the panel reads
 * scale 1 and base type 1, which is the 100% it would read in a browser.
 */
export class StubStyle {
  [property: string]: unknown;

  setProperty(name: string, value: string): void {
    this[name] = value;
  }

  removeProperty(name: string): string {
    const old = this.getPropertyValue(name);
    delete this[name];
    return old;
  }

  getPropertyValue(name: string): string {
    const value = this[name];
    return typeof value === 'string' ? value : '';
  }
}

/**
 * One node of the stub tree.
 *
 * Listeners are held rather than swallowed, because "did teardown actually
 * detach?" is one of the questions the smoke test exists to ask — a renderer
 * that leaks a `keydown` handler per mount is a real bug and an invisible one.
 */
export class StubElement {
  readonly tagName: string;
  readonly style = new StubStyle();
  readonly childNodes: StubElement[] = [];
  parentNode: StubElement | null = null;
  clientWidth = 0;
  clientHeight = 0;

  /**
   * Whether the shell has made this subtree inert (docs/ui-ux.md §9.5).
   *
   * A field rather than an incidental property write, so the flag is typed
   * and readable: `GameCanvas` sets it on `.game-under` while the esc menu is
   * up, and *that it is set* is the half of §9.5's inertness that software can
   * check. What `inert` then does to the tab order is the browser's, and is
   * asserted in one — see the foot of `support/screen.ts` (#515).
   */
  inert = false;

  /**
   * How many times this element has been given the focus.
   *
   * On `StubElement` rather than only on the test-renderer's `FocusableNode`,
   * because a component that calls `ref.current.focus()` reaches whichever
   * node its harness handed it — the esc menu does, and the shell test mounts
   * it through plain hosts. A stub without this throws on mount, which is a
   * harness gap wearing a component bug's clothes.
   */
  focusCount = 0;

  private readonly listeners = new Map<string, Registered[]>();
  private readonly captured = new Set<number>();

  constructor(tagName = 'div') {
    this.tagName = tagName;
  }

  addEventListener(type: string, fn: Listener, options?: { once?: boolean }): void {
    const entry: Registered = { fn, once: options?.once === true };
    const bucket = this.listeners.get(type);
    if (bucket === undefined) this.listeners.set(type, [entry]);
    else bucket.push(entry);
  }

  removeEventListener(type: string, fn: Listener): void {
    const bucket = this.listeners.get(type);
    if (bucket === undefined) return;
    const at = bucket.findIndex((entry) => entry.fn === fn);
    if (at >= 0) bucket.splice(at, 1);
    if (bucket.length === 0) this.listeners.delete(type);
  }

  /** As the DOM's: this element, or one under it. */
  contains(node: unknown): boolean {
    for (let at = node; at instanceof StubElement; at = at.parentNode) if (at === this) return true;
    return false;
  }

  /** How many handlers are attached in total — the teardown assertion. */
  listenerCount(): number {
    let total = 0;
    for (const bucket of this.listeners.values()) total += bucket.length;
    return total;
  }

  /** Deliver a synthetic event, the way a browser would. */
  dispatch(type: string, event: Record<string, unknown> = {}): void {
    const bucket = this.listeners.get(type);
    if (bucket === undefined) return;
    const payload = { type, preventDefault() {}, stopPropagation() {}, ...event };
    for (const entry of [...bucket]) {
      // `{ once: true }` detaches before the handler runs, exactly as the DOM
      // does — the autoplay unlock in `GameCanvas` is registered that way, and
      // a stub that re-fired it would hide a leak rather than reveal one.
      if (entry.once) this.removeEventListener(type, entry.fn);
      entry.fn(payload);
    }
  }

  /**
   * Deliver an already-built event object, the way `EventTarget` does.
   *
   * The sibling of `dispatch` above, and it exists because the *client*
   * dispatches rather than only listening: the readout controls sit over the
   * Pixi canvas and are not its descendants, so a wheel on one is forwarded to
   * it as a synthetic `WheelEvent` (#724). `dispatch` builds the payload; this
   * takes one that was built elsewhere.
   */
  dispatchEvent(event: { type: string }): boolean {
    const bucket = this.listeners.get(event.type);
    if (bucket === undefined) return true;
    for (const entry of [...bucket]) {
      if (entry.once) this.removeEventListener(event.type, entry.fn);
      entry.fn(event);
    }
    return true;
  }

  /**
   * The first descendant with this tag name.
   *
   * **Tag selectors only**, which is the whole of what the client asks for: it
   * reaches its own canvas through `host.querySelector('canvas')` and nothing
   * else in the tree queries the DOM at all. A stub that pretended to parse CSS
   * would be a second selector engine to keep right, and one that silently
   * returned `null` for a selector it could not read would turn a broken query
   * into a quietly missing feature — so anything else throws.
   */
  querySelector(selector: string): StubElement | null {
    if (!/^[a-z][a-z0-9-]*$/i.test(selector)) {
      throw new Error(`headless: querySelector supports a tag name, not "${selector}"`);
    }
    const wanted = selector.toLowerCase();
    for (const child of this.childNodes) {
      if (child.tagName.toLowerCase() === wanted) return child;
      const deeper = child.querySelector(selector);
      if (deeper !== null) return deeper;
    }
    return null;
  }

  appendChild<T extends StubElement>(child: T): T {
    child.parentNode?.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }

  /**
   * The rest of the node API the glass layer builds its panes with
   * (`glassLayer.ts`): a pane is inserted as its host's first child and
   * rebuilt by replacing its children. Modelled on the tree, so a test can
   * count the panes a renderer left behind.
   */
  className = '';
  /** Held as written: nothing in the client reads markup back. */
  innerHTML = '';
  private readonly attributes = new Map<string, string>();

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, String(value));
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  /** The parent as an element: every node this stub holds is one. */
  get parentElement(): StubElement | null {
    return this.parentNode;
  }

  get firstChild(): StubElement | null {
    return this.childNodes[0] ?? null;
  }

  insertBefore<T extends StubElement>(child: T, before: StubElement | null): T {
    child.parentNode?.removeChild(child);
    const at = before === null ? -1 : this.childNodes.indexOf(before);
    child.parentNode = this;
    if (at < 0) this.childNodes.push(child);
    else this.childNodes.splice(at, 0, child);
    return child;
  }

  append(...children: StubElement[]): void {
    for (const child of children) this.appendChild(child);
  }

  replaceChildren(...children: StubElement[]): void {
    for (const child of [...this.childNodes]) this.removeChild(child);
    this.append(...children);
  }

  removeChild(child: StubElement): void {
    const at = this.childNodes.indexOf(child);
    if (at >= 0) this.childNodes.splice(at, 1);
    child.parentNode = null;
  }

  remove(): void {
    this.parentNode?.removeChild(this);
  }

  setPointerCapture(pointerId: number): void {
    this.captured.add(pointerId);
  }

  releasePointerCapture(pointerId: number): void {
    this.captured.delete(pointerId);
  }

  hasPointerCapture(pointerId: number): boolean {
    return this.captured.has(pointerId);
  }

  focus(): void {
    this.focusCount++;
  }

  blur(): void {}

  getBoundingClientRect(): StubRect {
    return {
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: this.clientWidth,
      bottom: this.clientHeight,
      width: this.clientWidth,
      height: this.clientHeight,
    };
  }
}

/**
 * A 2D context with a real backing store.
 *
 * The pixel calls are honest — `createImageData`, `putImageData` and
 * `getImageData` round-trip through an actual buffer — because the seabed bake
 * writes a shaded rectangle and reads it back, and a context that returned
 * fresh zeros would quietly turn that into a no-op the test could not see.
 * The vector calls are not: nothing here rasterises a path, so a mask read
 * back after `fill()` comes back empty. That is why the art pipeline stays on
 * its vector-fallback path in this harness (see viteAssetHooks.mjs).
 */
class StubContext2D {
  fillStyle: string | object = '#000';
  strokeStyle: string | object = '#000';
  lineWidth = 1;
  lineCap = 'butt';
  lineJoin = 'miter';
  globalAlpha = 1;
  globalCompositeOperation = 'source-over';
  filter = 'none';
  font = '';
  textBaseline = 'alphabetic';
  textAlign = 'start';
  letterSpacing = '0px';
  wordSpacing = '0px';
  fontKerning = 'auto';
  imageSmoothingEnabled = true;

  readonly canvas: StubCanvas;
  private pixels: Uint8ClampedArray;

  constructor(canvas: StubCanvas) {
    this.canvas = canvas;
    this.pixels = new Uint8ClampedArray(Math.max(1, canvas.width * canvas.height * 4));
  }

  private fit(): void {
    const need = Math.max(1, this.canvas.width * this.canvas.height * 4);
    if (this.pixels.length !== need) this.pixels = new Uint8ClampedArray(need);
  }

  createImageData(
    w: number,
    h: number
  ): { width: number; height: number; data: Uint8ClampedArray } {
    return { width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) };
  }

  putImageData(
    image: { width: number; height: number; data: Uint8ClampedArray },
    dx: number,
    dy: number
  ): void {
    this.fit();
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    for (let y = 0; y < image.height; y++) {
      const ty = dy + y;
      if (ty < 0 || ty >= ch) continue;
      for (let x = 0; x < image.width; x++) {
        const tx = dx + x;
        if (tx < 0 || tx >= cw) continue;
        const from = (y * image.width + x) * 4;
        const to = (ty * cw + tx) * 4;
        this.pixels[to] = image.data[from]!;
        this.pixels[to + 1] = image.data[from + 1]!;
        this.pixels[to + 2] = image.data[from + 2]!;
        this.pixels[to + 3] = image.data[from + 3]!;
      }
    }
  }

  getImageData(
    sx: number,
    sy: number,
    w: number,
    h: number
  ): { width: number; height: number; data: Uint8ClampedArray } {
    this.fit();
    const out = new Uint8ClampedArray(Math.max(1, w * h * 4));
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    for (let y = 0; y < h; y++) {
      const fy = sy + y;
      if (fy < 0 || fy >= ch) continue;
      for (let x = 0; x < w; x++) {
        const fx = sx + x;
        if (fx < 0 || fx >= cw) continue;
        const from = (fy * cw + fx) * 4;
        const to = (y * w + x) * 4;
        out[to] = this.pixels[from]!;
        out[to + 1] = this.pixels[from + 1]!;
        out[to + 2] = this.pixels[from + 2]!;
        out[to + 3] = this.pixels[from + 3]!;
      }
    }
    return { width: w, height: h, data: out };
  }

  /**
   * Width from a fixed advance rather than a font table. Pixi lays the HUD out
   * from this, so it has to be plausible and — more importantly — stable:
   * every run must measure the same string the same way or the layout probes
   * would drift for reasons that have nothing to do with the renderer.
   */
  measureText(text: string): Record<string, number> {
    const size = Number(/(\d+(?:\.\d+)?)px/.exec(this.font)?.[1] ?? 10);
    const width = text.length * size * 0.55;
    return {
      width,
      actualBoundingBoxLeft: 0,
      actualBoundingBoxRight: width,
      actualBoundingBoxAscent: size * 0.8,
      actualBoundingBoxDescent: size * 0.2,
      fontBoundingBoxAscent: size * 0.9,
      fontBoundingBoxDescent: size * 0.25,
    };
  }

  createLinearGradient(): { addColorStop: () => void } {
    return { addColorStop: () => {} };
  }

  createRadialGradient(): { addColorStop: () => void } {
    return { addColorStop: () => {} };
  }

  createPattern(): null {
    return null;
  }

  save(): void {}
  restore(): void {}
  scale(): void {}
  rotate(): void {}
  translate(): void {}
  transform(): void {}
  setTransform(): void {}
  resetTransform(): void {}
  clip(): void {}
  beginPath(): void {}
  closePath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  bezierCurveTo(): void {}
  quadraticCurveTo(): void {}
  arc(): void {}
  arcTo(): void {}
  ellipse(): void {}
  rect(): void {}
  roundRect(): void {}
  fill(): void {}
  stroke(): void {}
  fillText(): void {}
  strokeText(): void {}
  /**
   * A canvas copied unscaled is honest, as the pixel calls are: it would
   * otherwise come back as zeros a test could not tell from a missing copy. The copy
   * replaces what is under it, which is exact only for an opaque source drawn
   * source-over at full alpha with no filter, as every seabed skin is. Every
   * other draw, and every other source, stays a no-op: nothing here composites
   * or resamples.
   */
  drawImage(source: unknown, ...args: number[]): void {
    if (!(source instanceof StubCanvas)) return;
    if (this.globalCompositeOperation !== 'source-over') return;
    if (this.globalAlpha !== 1 || this.filter !== 'none') return;
    // (source, dx, dy), or (source, sx, sy, sw, sh, dx, dy, dw, dh) unscaled.
    const [sx, sy, w, h, dx, dy] =
      args.length === 2
        ? [0, 0, source.width, source.height, args[0]!, args[1]!]
        : args.length === 8 && args[6] === args[2] && args[7] === args[3]
          ? args
          : [];
    if (dy === undefined) return;
    const from = (source.getContext('2d') as StubContext2D).getImageData(sx!, sy!, w!, h!);
    this.putImageData(from, dx!, dy);
  }
  clearRect(): void {}
  fillRect(): void {}
  strokeRect(): void {}
  setLineDash(): void {}
  getLineDash(): number[] {
    return [];
  }
}

export class StubCanvas extends StubElement {
  width = 1;
  height = 1;
  private context: StubContext2D | null = null;
  /** Set false to make three.js believe WebGL is unavailable. */
  webgl = true;

  constructor() {
    super('canvas');
  }

  getContext(kind: string): unknown {
    if (kind !== '2d') return this.webgl ? {} : null;
    if (this.context === null) this.context = new StubContext2D(this);
    return this.context;
  }

  toDataURL(): string {
    return 'data:,';
  }
}

/** A `ResizeObserver` that records its target instead of watching it. */
class StubResizeObserver {
  static readonly live = new Set<StubResizeObserver>();
  constructor(private readonly callback: () => void) {}
  observe(): void {
    StubResizeObserver.live.add(this);
  }
  unobserve(): void {
    StubResizeObserver.live.delete(this);
  }
  disconnect(): void {
    StubResizeObserver.live.delete(this);
  }
  fire(): void {
    this.callback();
  }
}

/** Deliver a resize to every live observer, the way a layout change would. */
export function fireResizeObservers(): void {
  for (const observer of StubResizeObserver.live) observer.fire();
}

/**
 * The window's own listener registry.
 *
 * A `StubElement` rather than a bag of functions, so the keyboard bindings the
 * renderer attaches to `window` are counted and dispatchable exactly like the
 * pointer bindings it attaches to the canvas — and so a leaked one is visible.
 */
const windowElement = new StubElement('window');

/** Deliver a synthetic window event (`keydown`, `keyup`). */
export function dispatchWindow(type: string, event: Record<string, unknown> = {}): void {
  windowElement.dispatch(type, event);
}

/** How many handlers are currently attached to `window`. */
export function windowListenerCount(): number {
  return windowElement.listenerCount();
}

/** Frame callbacks parked by `requestAnimationFrame`, run only when asked. */
const pendingFrames = new Map<number, () => void>();
let nextFrameHandle = 1;

/**
 * The text the page has selected, as far as the client handles it: how many ranges, and letting go
 * of them. A test selects something by setting the count.
 */
export const pageSelection = {
  rangeCount: 0,
  removeAllRanges(): void {
    this.rangeCount = 0;
  },
};

let installed = false;

/**
 * Put the stub browser on `globalThis`, once per process.
 *
 * Called at import time rather than from a test body: the renderers read
 * `window.matchMedia` in a field initialiser, and Pixi resolves its adapter
 * the first time anything measures text, so both must be in place before a
 * single instance exists.
 */
export function installHeadlessDom(): void {
  if (installed) return;
  installed = true;

  // `WheelEvent`, because the client *constructs* one (#724): the readout
  // controls sit over the canvas and are not its descendants, so a wheel on one
  // is forwarded to it as a synthetic event rather than lost. Node has no DOM
  // constructors at all, so without this the forwarding throws — which is the
  // right failure, and exactly the kind of thing this file exists to supply
  // rather than to let a test route around. Carries only what the renderer's
  // handler reads: both deltas, Shift and the client coordinates.
  if ((globalThis as { WheelEvent?: unknown }).WheelEvent === undefined) {
    (globalThis as { WheelEvent?: unknown }).WheelEvent = class {
      readonly type: string;
      readonly deltaX: number;
      readonly deltaY: number;
      readonly shiftKey: boolean;
      readonly clientX: number;
      readonly clientY: number;
      readonly cancelable: boolean;
      constructor(
        type: string,
        init: {
          deltaX?: number;
          deltaY?: number;
          shiftKey?: boolean;
          clientX?: number;
          clientY?: number;
          cancelable?: boolean;
        } = {}
      ) {
        this.type = type;
        this.deltaX = init.deltaX ?? 0;
        this.deltaY = init.deltaY ?? 0;
        this.shiftKey = init.shiftKey ?? false;
        this.clientX = init.clientX ?? 0;
        this.clientY = init.clientY ?? 0;
        this.cancelable = init.cancelable ?? false;
      }
      preventDefault(): void {}
    };
  }

  const documentStub = {
    createElement: (tag: string): StubElement =>
      tag === 'canvas' ? new StubCanvas() : new StubElement(tag),
    createElementNS: (_ns: string, tag: string): StubElement =>
      tag === 'canvas' ? new StubCanvas() : new StubElement(tag),
    // The display face is asked for by name before the HUD builds its labels;
    // resolving is the honest answer here, since the fallback stack is what a
    // headless run would draw either way.
    fonts: { load: (): Promise<unknown[]> => Promise.resolve([]) },
    baseURI: 'http://localhost/',
    body: new StubElement('body'),
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const windowStub = {
    devicePixelRatio: 1,
    innerWidth: 1280,
    innerHeight: 720,
    // Fuller than the client needs, because `@colyseus/sdk` reads
    // `location.protocol` and `location.port` at module scope to derive its
    // default endpoint — a missing field there throws before any test body runs.
    location: {
      hostname: 'localhost',
      href: 'http://localhost/',
      protocol: 'http:',
      port: '',
      host: 'localhost',
      origin: 'http://localhost',
      pathname: '/',
      search: '',
      hash: '',
    },
    // Every query answers false: the client is keyboard and mouse only since
    // #1132, so no test has a touchscreen to report, and `prefers-reduced-motion`
    // and the rest keep the `false` they always had.
    matchMedia: (query: string) => ({ matches: false, media: query }),
    addEventListener: (type: string, fn: Listener) => windowElement.addEventListener(type, fn),
    removeEventListener: (type: string, fn: Listener) =>
      windowElement.removeEventListener(type, fn),
    requestAnimationFrame: (fn: () => void) => scheduleFrame(fn),
    cancelAnimationFrame: (handle: number) => pendingFrames.delete(handle),
    getSelection: () => pageSelection,
    document: documentStub,
  };

  const g = globalThis as unknown as Record<string, unknown>;
  g.window = windowStub;
  g.document = documentStub;
  // `navigator` is deliberately left alone: Node defines it read-only, the
  // client never reads it, and Pixi takes its own from the adapter below.
  g.devicePixelRatio = 1;
  g.HTMLElement = StubElement;
  // No layout and no cascade: an element's computed style is its own inline one.
  g.getComputedStyle = (element: StubElement) => element.style;
  g.HTMLCanvasElement = StubCanvas;
  g.ResizeObserver = StubResizeObserver;
  g.requestAnimationFrame = scheduleFrame;
  g.cancelAnimationFrame = (handle: number) => pendingFrames.delete(handle);
  // An Image that never loads: every `hullSpriteCanvas` ask starts a decode
  // that will not land, so the client stays on the vector shapes it draws
  // before its art arrives.
  g.Image = class {
    src = '';
    naturalWidth = 0;
    naturalHeight = 0;
    decoding = 'async';
    addEventListener(): void {}
    removeEventListener(): void {}
  };

  // Pixi asks the adapter, not the globals, so it gets told separately.
  DOMAdapter.set({
    createCanvas: (width = 1, height = 1) => {
      const canvas = new StubCanvas();
      canvas.width = width;
      canvas.height = height;
      return canvas as unknown as ReturnType<ReturnType<typeof DOMAdapter.get>['createCanvas']>;
    },
    createImage: () => new (g.Image as new () => object)(),
    getCanvasRenderingContext2D: () => StubContext2D,
    getWebGLRenderingContext: () => class {},
    getNavigator: () => ({ userAgent: 'headless-smoke-test', gpu: null }),
    getBaseUrl: () => 'http://localhost/',
    getFontFaceSet: () => null,
    fetch: () => Promise.reject(new Error('headless: no network')),
    parseXML: () => {
      throw new Error('headless: no XML parser');
    },
  } as unknown as Parameters<typeof DOMAdapter.set>[0]);
}

function scheduleFrame(fn: () => void): number {
  const handle = nextFrameHandle++;
  pendingFrames.set(handle, fn);
  return handle;
}

/** Run every parked frame callback once, the way a vsync would. */
export function pumpAnimationFrames(count = 1): void {
  for (let i = 0; i < count; i++) {
    const due = [...pendingFrames.entries()];
    pendingFrames.clear();
    for (const [, fn] of due) fn();
  }
}

/** One in-memory Storage, shaped like the browser's. */
function memoryStorage(backing: Map<string, string>): Record<string, unknown> {
  return {
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => void backing.set(key, value),
    removeItem: (key: string) => void backing.delete(key),
    clear: () => backing.clear(),
    key: (index: number) => [...backing.keys()][index] ?? null,
    get length() {
      return backing.size;
    },
  };
}

/**
 * Fresh `localStorage` and `sessionStorage`, and the maps behind them.
 *
 * Both, because the client deliberately uses each for a different lifetime:
 * device preferences and the campaign record survive the tab in
 * `localStorage`, while the reconnection token is a bearer credential for one
 * seat and dies with the tab in `sessionStorage`. A test that installed one
 * would silently exercise the wrong half.
 *
 * On `globalThis` *and* on the stub window, because the stores reach for
 * `globalThis.localStorage` and `GameClient` for `window.sessionStorage`.
 */
export function installStorage(): { local: Map<string, string>; session: Map<string, string> } {
  const local = new Map<string, string>();
  const session = new Map<string, string>();
  const g = globalThis as unknown as { window: Record<string, unknown> } & Record<string, unknown>;
  g.localStorage = memoryStorage(local);
  g.sessionStorage = memoryStorage(session);
  g.window.localStorage = g.localStorage;
  g.window.sessionStorage = g.sessionStorage;
  return { local, session };
}

/** Forget the stub storages, so one test's record cannot reach the next. */
export function clearStorage(): void {
  const g = globalThis as unknown as { window: Record<string, unknown> } & Record<string, unknown>;
  delete g.localStorage;
  delete g.sessionStorage;
  delete g.window.localStorage;
  delete g.window.sessionStorage;
}

/**
 * Set the query string the shell reads at boot.
 *
 * `?map=` and `?mission=` are the harness's and a pasted dev URL's door
 * straight into the water (App.tsx), so which screen the shell opens on is a
 * function of this and nothing else.
 */
export function setSearch(search: string): void {
  const g = globalThis as unknown as { window: { location: Record<string, string> } };
  g.window.location.search = search;
  g.window.location.href = `http://localhost/${search}`;
}

/** A host element of a given CSS size, as `GameCanvas` would hand over. */
export function createHost(width = 1280, height = 720): StubElement {
  const host = new StubElement('div');
  host.clientWidth = width;
  host.clientHeight = height;
  return host;
}

// --- The two rasterisers ------------------------------------------------

/**
 * A Pixi `Application` with everything but the GPU.
 *
 * `stage` is a real `Container`, so the whole scene graph the renderer builds
 * is real and inspectable; only `renderer` is absent, and the only thing the
 * client asks of it is whether it exists (teardown guards on it).
 */
export class HeadlessApplication {
  readonly stage = new Container();
  readonly canvas = new StubCanvas();
  readonly screen = { x: 0, y: 0, width: 1, height: 1 };
  renderer: object | null = null;
  destroyed = false;

  private readonly frameCallbacks: Array<() => void> = [];
  readonly ticker = {
    add: (fn: () => void): void => {
      this.frameCallbacks.push(fn);
    },
    remove: (fn: () => void): void => {
      const at = this.frameCallbacks.indexOf(fn);
      if (at >= 0) this.frameCallbacks.splice(at, 1);
    },
  };

  async init(options: { resizeTo?: { clientWidth: number; clientHeight: number } }): Promise<void> {
    const host = options.resizeTo;
    this.resize(host?.clientWidth ?? 1280, host?.clientHeight ?? 720);
    this.renderer = { headless: true };
  }

  resize(width: number, height: number): void {
    this.screen.width = width;
    this.screen.height = height;
    this.canvas.width = width;
    this.canvas.height = height;
    this.canvas.clientWidth = width;
    this.canvas.clientHeight = height;
  }

  /** One tick of the Pixi ticker: exactly what a browser frame would run. */
  frame(count = 1): void {
    for (let i = 0; i < count; i++) for (const fn of [...this.frameCallbacks]) fn();
  }

  /**
   * Pixi's own two habits here, modelled because a caller can trip on both: `true`
   * empties the pools every renderer on the page draws from
   * (`AbstractRenderer.destroy`), and a second call throws, the stage being gone.
   */
  destroy(options: RendererDestroyOptions = false): void {
    if (this.destroyed) throw new TypeError('headless: the application is already destroyed');
    this.destroyed = true;
    this.renderer = null;
    this.frameCallbacks.length = 0;
    this.stage.destroy({ children: true });
    if (options === true || (typeof options === 'object' && options.releaseGlobalResources)) {
      GlobalResourceRegistry.release();
    }
  }

  /** Hand to `new EchoRenderer(callbacks, app)`. */
  asApplication(): Application {
    return this as unknown as Application;
  }
}

/**
 * What the stub three.js renderer counted on the last frame's world pass: its
 * first `render`, not the lamp halo's or the chromatic split's after it, so a
 * test of the scene reads the scene. The frame's whole is three's `info`.
 */
export interface DrawLedger {
  frames: number;
  calls: number;
  triangles: number;
}

/**
 * The slice of a WebGL 2 context the conn view reads off its renderer: the
 * drawing buffer, the renderer's name, and the timer query gate 6 reads GPU
 * time with (`packages/frontend/src/game/gpuTimer.ts`).
 *
 * Modelled rather than swallowed. A query's result arrives `latency` frames
 * after it ended, as a real one does, and `ns` is what every frame cost: a
 * fixed number a test chose, so the reading is asserted exactly and never
 * timed. Without `timer` the extension is withheld, which is what a browser
 * that does not expose it looks like.
 */
export class HeadlessGL {
  readonly RENDERER = 0x1f01;
  readonly STENCIL_BITS = 0x0d57;
  readonly READ_FRAMEBUFFER = 0x8ca8;
  readonly DRAW_FRAMEBUFFER = 0x8ca9;
  readonly FRAMEBUFFER = 0x8d40;
  readonly FRAMEBUFFER_COMPLETE = 0x8cd5;
  readonly DEPTH_BUFFER_BIT = 0x100;
  readonly COLOR_BUFFER_BIT = 0x4000;
  readonly NEAREST = 0x2600;
  readonly NO_ERROR = 0;
  readonly INVALID_OPERATION = 0x502;
  readonly RGBA = 0x1908;
  readonly FLOAT = 0x1406;
  readonly MAX_SAMPLES = 0x8d57;
  /** The most samples a target may take; a test sets 1 to model a context
   * that cannot give the lit frame its four (highFrame.ts). */
  maxSamples = 4;
  /** The canvas's stencil bits; a test sets 0 to model a context without one. */
  stencilBits = 8;
  /** What checkFramebufferStatus answers. */
  framebufferStatus = 0x8cd5;
  /** The error the next blit raises; a test sets INVALID_OPERATION to fail it. */
  blitError = 0;
  /** What readPixels returns, as the four floats of one pixel. */
  readback: [number, number, number, number] = [2.5, 1.25, 0.1, 1];
  /** Blits made, each a listed pass of the frame. */
  blits = 0;
  /** The canvas's alpha: three r187 asks every context it creates for one
   * (WebGLRenderer.js, `contextAttributes`), whatever its `alpha` option. */
  alpha = true;
  private error = 0;
  readonly QUERY_RESULT = 0x8866;
  readonly QUERY_RESULT_AVAILABLE = 0x8867;
  static readonly UNMASKED_RENDERER_WEBGL = 0x9246;
  static readonly TIME_ELAPSED_EXT = 0x88bf;
  static readonly GPU_DISJOINT_EXT = 0x8fbb;
  rendererName = 'Headless stand-in';
  timer: { ns: number; latency: number } | null = null;
  /** Set to report one disjoint event at the next read, which clears it. */
  disjoint = false;
  /** Queries created and not yet deleted. */
  live = 0;
  private active: object | null = null;
  /** Queries ended so far: the frame clock a result's latency counts in. */
  private ended = 0;
  private readonly endedAt = new Map<object, number>();

  constructor(private readonly canvas: StubCanvas) {}

  /** Whether a timer query is open: a pass drawn now is inside the bracket. */
  get timing(): boolean {
    return this.active !== null;
  }

  get drawingBufferWidth(): number {
    return this.canvas.width;
  }

  get drawingBufferHeight(): number {
    return this.canvas.height;
  }

  getExtension(name: string): object | null {
    if (name === 'WEBGL_debug_renderer_info') {
      return { UNMASKED_RENDERER_WEBGL: HeadlessGL.UNMASKED_RENDERER_WEBGL };
    }
    if (name === 'EXT_disjoint_timer_query_webgl2' && this.timer !== null) {
      return {
        TIME_ELAPSED_EXT: HeadlessGL.TIME_ELAPSED_EXT,
        GPU_DISJOINT_EXT: HeadlessGL.GPU_DISJOINT_EXT,
      };
    }
    return null;
  }

  getContextAttributes(): { alpha: boolean } {
    return { alpha: this.alpha };
  }

  bindFramebuffer(): void {}

  blitFramebuffer(): void {
    this.blits++;
    this.error = this.blitError;
  }

  getError(): number {
    const error = this.error;
    this.error = 0;
    return error;
  }

  checkFramebufferStatus(): number {
    return this.framebufferStatus;
  }

  readPixels(
    _x: number,
    _y: number,
    _w: number,
    _h: number,
    _f: number,
    _t: number,
    out: Float32Array
  ): void {
    out.set(this.readback);
  }

  getParameter(name: number): unknown {
    if (name === this.STENCIL_BITS) return this.stencilBits;
    if (name === this.MAX_SAMPLES) return this.maxSamples;
    if (name === this.RENDERER || name === HeadlessGL.UNMASKED_RENDERER_WEBGL) {
      return this.rendererName;
    }
    if (name === HeadlessGL.GPU_DISJOINT_EXT) {
      const disjoint = this.disjoint;
      this.disjoint = false;
      return disjoint;
    }
    throw new Error(`headless GL: parameter 0x${name.toString(16)} is not modelled`);
  }

  createQuery(): object {
    this.live++;
    return {};
  }

  deleteQuery(query: object): void {
    this.endedAt.delete(query);
    this.live--;
  }

  // GL makes both of these INVALID_OPERATION and carries on; a test wants to
  // hear about it.
  beginQuery(target: number, query: object): void {
    if (target !== HeadlessGL.TIME_ELAPSED_EXT) throw new Error('headless GL: not a timer query');
    if (this.active !== null) throw new Error('headless GL: a timer query is already active');
    this.active = query;
    this.endedAt.delete(query);
  }

  endQuery(target: number): void {
    if (target !== HeadlessGL.TIME_ELAPSED_EXT || this.active === null) {
      throw new Error('headless GL: no timer query is active');
    }
    this.endedAt.set(this.active, ++this.ended);
    this.active = null;
  }

  getQueryParameter(query: object, name: number): unknown {
    const endedAt = this.endedAt.get(query);
    if (endedAt === undefined) throw new Error('headless GL: that query never ended');
    if (name === this.QUERY_RESULT_AVAILABLE) {
      return this.ended - endedAt >= (this.timer?.latency ?? 0);
    }
    if (name === this.QUERY_RESULT) return this.timer?.ns ?? 0;
    throw new Error(`headless GL: query parameter 0x${name.toString(16)} is not modelled`);
  }
}

/**
 * A three.js `WebGLRenderer` that walks the scene instead of drawing it.
 *
 * `calls` and `triangles` are counted from the scene graph — one call per
 * visible object that carries geometry, and its index count over three — so
 * they are *the renderer's work as the scene describes it*, not a number GL
 * reported. That is the point: a counted quantity is identical on every
 * machine, which is what makes it safe to assert on (the argument in
 * packages/backend/test/match.test.ts, applied to the frame instead of to the
 * tick).
 */
export class HeadlessWebGLRenderer {
  readonly domElement = new StubCanvas();
  readonly context = new HeadlessGL(this.domElement);
  readonly ledger: DrawLedger = { frames: 0, calls: 0, triangles: 0 };
  /**
   * As three's WebGLInfo: zeroed at the start of every render() while
   * autoReset holds, and otherwise only by reset(), so a frame of several
   * passes sums when its owner turns autoReset off.
   */
  readonly info = {
    render: { calls: 0, triangles: 0 },
    memory: { geometries: 0, textures: 0 },
    autoReset: true,
    reset: (): void => {
      this.info.render.calls = 0;
      this.info.render.triangles = 0;
      this.firstPass = true;
    },
  };
  readonly capabilities = { getMaxAnisotropy: (): number => 1, isWebGL2: true };
  readonly shadowMap = { enabled: false, type: 0 };
  outputColorSpace = '';
  toneMapping = NoToneMapping;
  toneMappingExposure = 1;
  environmentBuilds = 0;
  environmentDisposed = false;
  readonly environment = (): WebGLRenderTarget => {
    this.environmentBuilds++;
    const target = new WebGLRenderTarget(336, 128);
    target.addEventListener('dispose', () => {
      this.environmentDisposed = true;
    });
    return target;
  };
  disposed = false;
  /**
   * The scene this renderer was last handed.
   *
   * The ledger above counts the frame; this is for the handful of assertions
   * that need to look at *what* was counted — the acoustic veil writes into
   * the ground's vertex colours and must be shown not to have written
   * anywhere else (docs/ui-ux.md §4.5).
   */
  lastScene: Scene | null = null;
  /** And the camera it was drawn through: the sway may move it and never
   * turn it (docs/graphics-standards.md gate 8). */
  lastCamera: Camera | null = null;
  /** Passes rendered, and how many of them a timer query was open across. */
  passes = 0;
  timedPasses = 0;

  private pixelRatio = 1;

  /** As three's: the canvas's backing store is the CSS size times the ratio. */
  setPixelRatio(ratio: number): void {
    this.pixelRatio = ratio;
  }

  getPixelRatio(): number {
    return this.pixelRatio;
  }

  getContext(): WebGL2RenderingContext {
    return this.context as unknown as WebGL2RenderingContext;
  }

  setAnimationLoop(): void {}

  setSize(width: number, height: number): void {
    this.domElement.width = Math.floor(width * this.pixelRatio);
    this.domElement.height = Math.floor(height * this.pixelRatio);
    this.domElement.clientWidth = width;
    this.domElement.clientHeight = height;
  }

  getSize<T extends { x: number; y: number }>(target: T): T {
    target.x = this.domElement.clientWidth;
    target.y = this.domElement.clientHeight;
    return target;
  }

  /** Extensions the context offers; a test removes one to model its absence. */
  readonly extensionNames = new Set(['EXT_color_buffer_float']);
  readonly extensions = { has: (name: string): boolean => this.extensionNames.has(name) };
  private readonly targetProperties = new WeakMap<
    object,
    { __webglFramebuffer: object; currentProgram?: { isReady(): boolean } }
  >();
  /** As three's, for a target's framebuffer and a material's program (`compile`). */
  readonly properties = {
    get: (
      object: object
    ): { __webglFramebuffer: object; currentProgram?: { isReady(): boolean } } => {
      let entry = this.targetProperties.get(object);
      if (entry === undefined) {
        entry = { __webglFramebuffer: {} };
        this.targetProperties.set(object, entry);
      }
      return entry;
    },
  };
  autoClear = true;
  private renderTarget: WebGLRenderTarget | null = null;
  private clearColor = new Color(0x000000);
  private clearAlpha = 1;
  /** The render target of every pass this frame, in order (null is the canvas). */
  readonly frameTargets: (WebGLRenderTarget | null)[] = [];
  /** What each of those passes drew, pass by pass, in the same order. */
  readonly frameDraws: Object3D[][] = [];
  private firstPass = true;

  initRenderTarget(): void {}
  setRenderTarget(target: WebGLRenderTarget | null): void {
    this.renderTarget = target;
  }
  getRenderTarget(): WebGLRenderTarget | null {
    return this.renderTarget;
  }
  clear(): void {}
  setClearColor(color: Color | number, alpha = 1): void {
    this.clearColor = new Color(color);
    this.clearAlpha = alpha;
  }
  getClearColor(target: Color): Color {
    return target.copy(this.clearColor);
  }
  getClearAlpha(): number {
    return this.clearAlpha;
  }

  /**
   * `compile`, as three's runs it on a driver that links in parallel: every
   * material in the scene, each given a program that reports ready
   * (`isReady`) once linked. Here the link is the test's to finish
   * (`finishLinking`), so it can draw frames while the programs are still
   * out; nothing compiles under node. A program once linked stays linked.
   */
  readonly compiles: Scene[] = [];
  /**
   * Each ask's camera layers, whether it was made into a target, and the scene it was
   * made for. three counts the lights those layers see, and that scene's fog, into a
   * program's key, so an ask on the wrong ones is for programs nothing draws.
   */
  readonly compileAsks: { layers: number; target: boolean; scene: Scene }[] = [];
  private linked = new WeakSet<object>();
  compile(scene: Scene, camera?: Camera, targetScene: Scene = scene): Set<Material> {
    this.compiles.push(scene);
    this.compileAsks.push({
      layers: camera?.layers.mask ?? 0,
      target: this.renderTarget !== null,
      scene: targetScene,
    });
    const materials = new Set<Material>();
    scene.traverse((object) => {
      const material = (object as { material?: Material | Material[] }).material;
      for (const m of Array.isArray(material) ? material : material ? [material] : []) {
        materials.add(m);
        const entry = this.properties.get(m) as { currentProgram?: { isReady(): boolean } };
        if (entry.currentProgram === undefined) {
          entry.currentProgram = { isReady: () => this.linked.has(m) };
          // As three's: a disposed material's properties go, its program with them.
          m.addEventListener('dispose', () => this.targetProperties.delete(m));
        }
      }
    });
    this.linking.push(...materials);
    return materials;
  }
  private readonly linking: Material[] = [];

  /** Finish every link `compile` started. */
  finishLinking(): void {
    for (const material of this.linking.splice(0)) this.linked.add(material);
  }

  render(scene: Scene, camera: Camera): void {
    // The frame's first pass is the world: the lighting and veil tests read it,
    // and the ledger counts it alone.
    const world = this.firstPass || this.info.autoReset;
    if (world) {
      this.lastScene = scene;
      this.lastCamera = camera;
      this.frameTargets.length = 0;
      this.frameDraws.length = 0;
    }
    this.firstPass = false;
    this.frameTargets.push(this.renderTarget);
    this.passes++;
    if (this.context.timing) this.timedPasses++;
    let calls = 0;
    let triangles = 0;
    const drawn: Object3D[] = [];
    scene.traverseVisible((object) => {
      // As three's `projectObject`: an object is drawn by the camera whose
      // layers it shares, which is how the lit frame splits one scene into
      // its world pass and its tactical pass (highFrame.ts).
      if (!object.layers.test(camera.layers)) return;
      const geometry = (
        object as {
          geometry?: {
            index?: { count: number } | null;
            attributes?: { position?: { count: number } };
            drawRange?: { start: number; count: number };
            isInstancedBufferGeometry?: boolean;
            instanceCount?: number;
          };
        }
      ).geometry;
      if (geometry === undefined) return;
      // An instanced draw with no instances is no draw, as in three.
      const instances = geometry.isInstancedBufferGeometry
        ? Math.min(geometry.instanceCount ?? 0, this.mostInstances(geometry as BufferGeometry))
        : ((object as { count?: number }).count ?? 1);
      if (instances === 0) return;
      drawn.push(object);
      calls++;
      // Clamped to the draw range, as `renderBufferDirect` clamps it: a mesh
      // that keeps one buffer and draws a prefix of it (the overview's cut)
      // costs the prefix.
      const all = geometry.index?.count ?? geometry.attributes?.position?.count ?? 0;
      const range = geometry.drawRange ?? { start: 0, count: Infinity };
      const corners = Math.max(0, Math.min(all, range.start + range.count) - range.start);
      // Points and lines are a call but no triangles, as `WebGLInfo.update`
      // books them: counted as corners over three, a cloud of four lamps
      // added a third of a triangle a frame (#1533).
      const flags = object as { isPoints?: boolean; isLine?: boolean };
      if (flags.isPoints === true || flags.isLine === true) return;
      triangles += (corners / 3) * instances;
    });
    this.frameDraws.push(drawn);
    if (world) {
      this.ledger.frames++;
      this.ledger.calls = calls;
      this.ledger.triangles = triangles;
    }
    if (this.info.autoReset) this.info.reset();
    this.info.render.calls += calls;
    this.info.render.triangles += triangles;
  }

  /**
   * As three's `_maxInstanceCount`: a geometry never draws more instances than
   * its first draw's buffer held, however long a later one is, until it is
   * disposed (WebGLBindingStates, WebGLGeometries).
   */
  private mostInstances(geometry: BufferGeometry): number {
    let most = this.firstInstances.get(geometry);
    if (most === undefined) {
      const attributes = Object.values(geometry.attributes) as {
        count: number;
        isInstancedBufferAttribute?: boolean;
        data?: { isInstancedInterleavedBuffer?: boolean };
      }[];
      most =
        attributes.find(
          (a) => a.isInstancedBufferAttribute === true || a.data?.isInstancedInterleavedBuffer
        )?.count ?? Infinity;
      this.firstInstances.set(geometry, most);
      const forget = () => {
        this.firstInstances.delete(geometry);
        geometry.removeEventListener('dispose', forget);
      };
      geometry.addEventListener('dispose', forget);
    }
    return most;
  }
  private readonly firstInstances = new WeakMap<BufferGeometry, number>();

  dispose(): void {
    this.disposed = true;
  }

  /** Hand to `PerspectiveView.mount(host, () => renderer.asRenderer())`. */
  asRenderer(): WebGLRenderer {
    return this as unknown as WebGLRenderer;
  }
}

// --- Scene-graph probes -------------------------------------------------

/** Every display object under `root`, itself included. */
function* walk(root: Container): Generator<Container> {
  yield root;
  for (const child of root.children) yield* walk(child as Container);
}

/**
 * The identity of every object in the tree.
 *
 * Pixi stamps each display object with a process-unique `uid`, which is what
 * makes this an allocation probe and not merely a size one: a frame that
 * rebuilds its marks from scratch keeps the same *count* while replacing every
 * *identity*, and that churn is exactly the regression pooling exists to stop.
 */
export function treeIdentities(root: Container): Set<number> {
  const ids = new Set<number>();
  for (const node of walk(root)) ids.add(node.uid);
  return ids;
}

/** How many display objects the tree holds. */
export function treeSize(root: Container): number {
  let size = 0;
  for (const _node of walk(root)) size++;
  return size;
}

/**
 * Total draw instructions queued across every `Graphics` in the tree — the
 * closest honest analogue of a draw-call count that a scene graph can offer
 * without a GPU, and a direct measure of how much ink a frame asked for.
 */
export function drawInstructions(root: Container): number {
  let total = 0;
  for (const node of walk(root)) {
    if (node instanceof Graphics) total += node.context.instructions.length;
  }
  return total;
}

/**
 * How many `Text` objects the tree holds — the HUD's label budget.
 *
 * Drawn or retired: a pooled label that is currently hidden still holds its
 * texture, so a budget counts it. That is the opposite of what
 * `textContents` below wants, and the two walkers are separate for exactly
 * this reason.
 *
 * The argument is about memory held, so it covers this, `treeSize`,
 * `treeIdentities` and `drawInstructions`. It does *not* reach
 * `textStyleKeys`, which counts work Pixi *performs* and skips for a hidden
 * node. That one walks the drawn tree instead (#846), and a work budget that
 * divides by this count is comparing the two arguments — see the denominator
 * in `rendererSmoke.test.ts`.
 */
export function textCount(root: Container): number {
  let total = 0;
  for (const node of walk(root)) if (node instanceof Text) total++;
  return total;
}

/**
 * Every display object not hidden by `visible`.
 *
 * An invisible node takes its whole subtree with it, which is what Pixi's own
 * render pass does: a parent's `globalDisplayStatus` folds into each child's
 * (`updateRenderGroupTransforms.mjs`) and the collect pass returns early below
 * it. So a label inside a hidden panel is not reachable here either.
 *
 * Narrower than "would be drawn" on purpose — Pixi also prunes on
 * `renderable`, on culling and on render-layer membership. `visible` is the
 * whole of the question for the labels in this client; see `textContents`.
 */
function* walkDrawn(root: Container): Generator<Container> {
  if (!root.visible) return;
  yield root;
  for (const child of root.children) yield* walkDrawn(child as Container);
}

/**
 * What every `Text` the player can actually read currently says.
 *
 * The counting walkers above answer "how much", and there was no way to ask
 * "what" — so a line the player reads, like the hint bar, could only be tested
 * by reaching into a private. The HUD's sentences are a contract
 * (docs/ui-ux.md §7: an action that will not happen says what it is waiting
 * on), and a contract wants an assertion rather than a count.
 *
 * Visibility is part of that contract, and this walked the whole tree until
 * #826. Labels are pooled: `drawCommandBar` retires the surplus with
 * `visible = false` and leaves the last string on it, and `productionTexts`
 * and `fleetTexts` are retired the same way. So a retired label went on
 * answering for a live one, and an assertion that a label is *present* after a
 * HUD state change could pass on a string the strip no longer draws — which is
 * how a tab-strip test in #825 passed with the behaviour it was written to
 * catch reverted.
 *
 * `visible` is the whole of the check because no `Text`, and no container
 * holding one, is ever given a `renderable` or an `alpha`. The only
 * display-object `alpha` this client assigns is a contact sprite's
 * (`EchoRenderer.ts:6102`, `:6128`), which reaches 0 inside the arrival fade
 * (`markOpacity`) and carries no `Text` under it.
 */
export function textContents(root: Container): string[] {
  const said: string[] = [];
  for (const node of walkDrawn(root)) if (node instanceof Text) said.push(node.text);
  return said;
}

/** The one line in the tree that contains `needle`, or null when none does. */
export function textSaying(root: Container, needle: string): string | null {
  return textContents(root).find((line) => line.includes(needle)) ?? null;
}

/**
 * Every **drawn** `Text` by uid, against the key Pixi would rasterise it under.
 *
 * `styleKey` is `text:style:resolution` (pixi.js 8.19, `AbstractText`), and
 * `CanvasTextPipe.addRenderable` regenerates the glyph canvas and re-uploads
 * the texture exactly when it changes. So a *transition* here is one canvas
 * re-render plus one GPU upload — the cost
 * `.claude/skills/pixijs-performance` argues `BitmapText` exists to avoid,
 * counted rather than assumed.
 *
 * Drawn only, unlike `textCount` above, and that is the whole of #846: a
 * hidden label is never rasterised. The guard is in the collect pass, not in
 * the per-renderable one — a changed `styleKey` makes
 * `CanvasTextPipe.validateRenderable` return true (`CanvasTextPipe.mjs:24`,
 * pixi.js 8.19.0), which sets `structureDidChange` and sends the frame down
 * `_buildInstructions` (`RenderGroupSystem.mjs:96-104`) rather than down
 * `updateRenderable` at all. `collectRenderables` then returns on
 * `globalDisplayStatus < 7` (`collectRenderablesMixin.mjs:4`), so
 * `CanvasTextPipe.addRenderable` — the only caller of `_updateGpuText` — is
 * never reached, and no glyph canvas is regenerated and no texture uploaded.
 *
 * Unrasterised is not the same as free, and this probe is not a licence to
 * read it that way. Two costs survive hiding. The *first* change to a hidden
 * label forces one instruction-set rebuild of its own, because
 * `validateRenderable` reads the moved key before the collect pass gets to
 * skip the node — unless its frame is already rebuilding, and the frame that
 * hides the label always is. The hide sets `structureDidChange`
 * (`Container.mjs:1064`), so that frame skips `validateRenderables` and
 * clears the queue (`RenderGroupSystem.mjs:96-99`), and a change stamped on
 * it rides the hide's own rebuild. Either way the first change latches
 * `didViewUpdate` true (`ViewContainer.mjs:85`). Its only two clearers, `:120`
 * and `RenderGroup.mjs:158`, sit behind display-status guards
 * (`collectRenderablesMixin.mjs:4`, `RenderGroup.mjs:156`), so while the
 * label is undrawn every later change returns at `ViewContainer.mjs:84`
 * before it is queued. While the label stays hidden, then, its changes cost
 * at most one rebuild beyond the hide's own, whichever frame the first lands
 * on. And measuring never stops at all: `ViewContainer.onViewUpdate` marks
 * the bounds dirty at `:83`, *before* the `didViewUpdate` return at `:84`, so
 * anything that reads a hidden label's size pays one
 * `CanvasTextMetrics.measureText` for every changed string.
 *
 * The clock is the live instance of all of it. Until #857 `drawHud` stamped
 * `clockLabel.text`, read `clockLabel.width` on the very next line and hid
 * the clock when the strip was too narrow for it. So a hidden clock went on
 * measuring once a second, and on a whole-tree walk it also ticked ten
 * phantom rasterisations into a 600-frame budget. Since #857 a dropped clock
 * is re-stamped, and so measured, only when its stamp changes length. What
 * this probe counts is the glyph canvas and the upload — the cost the
 * `BitmapText` argument is about — and those, and only those, a hidden label
 * does not pay.
 *
 * Counted work again, for the reason this whole file gives: the wall-clock
 * price of a rasterisation belongs to whatever machine ran it, while the
 * number of them is a property of the draw loop and is the same everywhere.
 */
export function textStyleKeys(root: Container): Map<number, string> {
  const keys = new Map<number, string>();
  for (const node of walkDrawn(root)) if (node instanceof Text) keys.set(node.uid, node.styleKey);
  return keys;
}

/**
 * Fold a sample into the record of what each label was **last rasterised**
 * under, which is the `before` every `textRasterisations` call wants.
 *
 * Dropping the hidden nodes from the sample is not enough on its own, and the
 * difference is a whole rasterisation. Pixi keeps the key it last drew a label
 * with on the batchable (`CanvasTextPipe`, `batchableText.currentKey`) and
 * compares against it when the label comes back. `_didTextUpdate` is still
 * true then, because `addRenderable` is the only thing that clears it
 * (`CanvasTextPipe.mjs:37`) and a hidden node never reaches it; and showing
 * the label sets `structureDidChange` (`Container.mjs:1064`), so the frame it
 * returns on is a rebuild and does reach it. So a label rasterised under `A`,
 * hidden, changed to `B`, and then shown again is one re-render at the moment
 * it reappears, however many frames it spent hidden and however many times
 * `B` changed on the way.
 *
 * Carrying the hidden entries forward is what holds that: the sample says
 * what is on the glass now, and this map says what the glass was last painted
 * with. Replacing the map with the bare sample instead loses the `A`, and the
 * reappearance reads as a first build and is not counted at all.
 */
export function carryRasterised(
  carried: Map<number, string>,
  sample: Map<number, string>
): Map<number, string> {
  const next = new Map(carried);
  for (const [uid, key] of sample) next.set(uid, key);
  return next;
}

/**
 * How many labels the sample `after` repaints, against what `before` says
 * they were last painted with.
 *
 * `before` is a `carryRasterised` record rather than the previous sample; a
 * uid missing from it is a label being built for the first time, which is not
 * a re-render and is not counted.
 */
export function textRasterisations(
  before: Map<number, string>,
  after: Map<number, string>
): number {
  let total = 0;
  for (const [uid, key] of after) {
    const was = before.get(uid);
    if (was !== undefined && was !== key) total++;
  }
  return total;
}

installHeadlessDom();
