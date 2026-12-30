/**
 * The persistent world view — docs/world-map.md §7.1 and §7.6 (#1458).
 *
 * A match's conn view used to live and die with its `GameCanvas`: a renderer,
 * a scene, a camera and a baked water environment built at mount and thrown
 * away at unmount. The continuous world cannot work that way — the board, the
 * briefing, the pilot and the return are one world, and rebuilding the world
 * between them is a cut wearing a loading screen.
 *
 * So the world view outlives the session. This host owns one `PerspectiveView`
 * for the page, and a session borrows it: `acquire` hands it to a mounting
 * shell, which attaches its network state, HUD, input and audio to it as
 * before; `release` takes the session's state back off it — its force, its
 * loop, its canvas host — and keeps the renderer, scene, camera and water.
 *
 * Only the missions `worldRegionForMission` names are drawn here, each in its
 * own region and look: the view is moved to a session's region and dressed in
 * its mission's look when the session takes it (`PerspectiveView.rehome`,
 * `setLook`, #1598), so the board, a travel to any placed mission and its
 * session are one world. Every other match keeps the view it builds for
 * itself, and destroys it, exactly as it did; and since a page should hold one GL context at a time, a match on that
 * path disposes the world view first rather than running two. The module is
 * imported only by `GameCanvas` and the board's `WorldBackdrop`, both loaded
 * on demand, so three.js still stays out of the title screen's bundle.
 */

import { PROLOGUE_SORROWGATE_HEADER, worldRegionForMission } from '@echoes/shared';
import type { WebGLRenderer } from 'three';
import { PerspectiveView } from './PerspectiveView.ts';
import { lookForMission, type WorldLook } from './tutorialLook.ts';
import type { createWaterEnvironment } from './modelLighting.ts';
import { boardFrame, inView } from './worldTravel.ts';

/** The GPU-less boot's stand-ins, as `PerspectiveView.mount` takes them. */
export interface WorldViewDevices {
  glRenderer?: () => WebGLRenderer;
  environment?: typeof createWaterEnvironment;
}

export class WorldViewHost {
  private view: PerspectiveView | null = null;
  /** The session holding the view, so a late release from an earlier one is a no-op. */
  private holder: symbol | null = null;
  /**
   * A session went back to the board (`release(claim, 'return')`) and the
   * board has not taken the view yet: it starts where the session left it.
   */
  private returning = false;
  /**
   * The board's claim on a return it took over, until its travel arrives
   * (`endReturn`): a board let go before then keeps the return for a board
   * that takes the view straight back (`release`).
   */
  private returnClaim: symbol | null = null;
  /** A mid-return let-go waiting a microtask for a board to take the view back. */
  private letGo: symbol | null = null;

  /** Whether `missionId` is drawn in the persistent world. */
  isWorldMission(missionId: string | undefined): boolean {
    return worldRegionForMission(missionId) !== undefined;
  }

  /**
   * Lend the world view to a session drawing into `host`. Builds it on first
   * use, and moves the one renderer into `host` on every later one. Returns
   * the view and the claim `release` needs, or null when the device cannot draw
   * a match (`PerspectiveView.mount`) — in which case nothing is held.
   *
   * A second acquire while a session holds the view takes it over: the shell
   * mounts one match at a time, so the only way to get here is a session whose
   * teardown has not run yet, and it must not keep drawing into a host the
   * page has moved on from.
   */
  acquire(
    missionId: string | undefined,
    host: HTMLElement,
    devices: WorldViewDevices = {}
  ): { view: PerspectiveView; claim: symbol } | null {
    // A session never inherits a return's ground: a new room sends its own.
    if (this.returning) {
      this.returning = false;
      this.view?.clearTerrain();
    }
    this.returnClaim = null;
    this.letGo = null;
    return this.lend(missionId, host, devices, 'session');
  }

  /**
   * `as` says who borrows: a session, which the view is moved to and dressed
   * for; the board, which takes the prologue's look and keeps the view's
   * metres, since its frame is restated in them (`inView`); or a return,
   * which keeps both, since the session's ground is still drawn.
   */
  private lend(
    missionId: string | undefined,
    host: HTMLElement,
    devices: WorldViewDevices,
    as: 'session' | 'board' | 'return'
  ): { view: PerspectiveView; claim: symbol } | null {
    const look = lookForMission(missionId);
    // A takeover: the session still holding the view will never let it go
    // (its release is a no-op once the claim moves), so its ground goes now,
    // as a release would take it (#1460).
    if (this.view !== null && this.holder !== null) {
      this.view.resetForNewMatch();
      this.view.clearTerrain();
    }
    // The last match's feel goes too, whoever comes next: the board and a travel
    // keep the instant camera (docs/free-camera.md §4), and a match's renderer
    // turns it on.
    this.view?.setCameraFeel(false);
    // A view whose context came back unable to draw a match is not lent again: a
    // new one asks a context of its own, and on a no there a session takes no
    // seat (`mount`). A launch's travel may have ended on the old one, so a
    // session opens where its camera stood (§7.6 step 2).
    const spoilt = this.view?.drawsMatches === false ? this.view : null;
    const stood = spoilt && { frame: spoilt.frame, region: spoilt.region };
    if (spoilt !== null) this.dispose();
    if (this.view !== null && !this.dress(this.view, missionId, look, as)) this.dispose();
    if (this.view === null) {
      // Placed in the world, so its border is drawn and faded (#1461).
      this.view = new PerspectiveView(look, worldRegionForMission(missionId) ?? null);
    }
    if (!this.view.mount(host, devices.glRenderer, devices.environment)) {
      this.dispose();
      return null;
    }
    if (as === 'session' && stood !== null && stood.region !== null && this.view.region !== null) {
      this.view.setFrame(inView(stood.frame, stood.region, this.view.region));
    }
    // Every session opens on the same frame a fresh view would: north, the
    // home pitch, the focus on the ground. The fit to the map follows when
    // the session's ground arrives. A return keeps the frame it was left on.
    if (as !== 'return') this.view.squareUp();
    const claim = Symbol('world-view-session');
    this.holder = claim;
    return { view: this.view, claim };
  }

  /**
   * Lend the view to the campaign board (docs/world-map.md §7.6 step 1): no
   * session, the pilot's region at the board's fixed frame, its loop running.
   * The board, the briefing it opens and a launch's travel all draw here, and
   * hand the view on with `release` or by a session's `acquire`. Null when the
   * device cannot draw a match, and the board is drawn alone.
   *
   * After a return (§7.6 step 4) the camera is left where the session left
   * it, and the session's ground still drawn (`PerspectiveView.releaseGround`):
   * the board travels it back from there.
   */
  showBoard(host: HTMLElement, devices: WorldViewDevices = {}): symbol | null {
    // A view that can no longer draw a match is not handed back (`lend`), so
    // there is no frame of it to travel from.
    const returning = this.returning && this.view?.drawsMatches === true;
    this.returning = false;
    this.letGo = null;
    const lent = this.lend(
      PROLOGUE_SORROWGATE_HEADER.id,
      host,
      devices,
      returning ? 'return' : 'board'
    );
    if (lent === null) return null;
    if (returning) this.returnClaim = lent.claim;
    else {
      const pilot = worldRegionForMission(PROLOGUE_SORROWGATE_HEADER.id)!;
      lent.view.setFrame(inView(boardFrame(pilot), pilot, lent.view.region ?? pilot));
    }
    lent.view.setActive(true);
    return lent.claim;
  }

  /**
   * Keep the view for a borrower rather than build another: a session's look
   * and region, or the board's look. False where the view cannot change in
   * place, and the caller builds a new one.
   */
  private dress(
    view: PerspectiveView,
    missionId: string | undefined,
    look: WorldLook,
    as: 'session' | 'board' | 'return'
  ): boolean {
    if (as === 'return') return true;
    if (!view.setLook(look)) return false;
    if (as === 'board') return true;
    const region = worldRegionForMission(missionId);
    return region !== undefined && view.rehome(region);
  }

  /**
   * Take a session's state off the view and keep the world. A claim that no
   * longer holds the view — a teardown landing after a newer session took it
   * over — releases nothing.
   *
   * The session's ground goes too (#1460, docs/world-map.md §7.3): it was the
   * session's overlay on the region, never the atlas, so a span its mission
   * dropped is not left standing in the world after the run. The region is
   * drawn from its public baseline again until the next room sends its own.
   *
   * `'return'` is Return to port from a board launch (§7.6 step 4): the
   * session's force and loop still go, but its ground stays until the
   * baseline is built, so the board's `showBoard` picks it up mid-way and
   * travels back from the frame the session was left on.
   *
   * A board let go before its return has arrived keeps the return for one
   * microtask, for a board that takes the view straight back: development's
   * StrictMode mounts the board, lets it go and mounts it again within one
   * commit, and a plain release there would cut the return to the board's
   * frame. A board opened any later — the record's Back, say — opens at the
   * board's frame, as §7.6 says, with the session's ground gone.
   */
  release(claim: symbol, how: 'leave' | 'return' = 'leave'): void {
    if (this.holder !== claim || this.view === null) return;
    this.holder = null;
    const midReturn = claim === this.returnClaim;
    this.returnClaim = null;
    this.view.resetForNewMatch();
    if (how === 'return' || midReturn) {
      this.view.releaseGround();
      this.view.detach();
      this.returning = true;
      if (how === 'return') return;
      const letGo = Symbol('return-let-go');
      this.letGo = letGo;
      queueMicrotask(() => {
        if (this.letGo !== letGo) return;
        this.letGo = null;
        this.returning = false;
        this.view?.clearTerrain();
        this.view?.detach();
      });
      return;
    }
    this.returning = false;
    this.view.clearTerrain();
    this.view.detach();
  }

  /**
   * The board's travel back has arrived: the return is over, and the board
   * let go from here on lets go as any other.
   */
  endReturn(claim: symbol): void {
    if (claim === this.returnClaim) this.returnClaim = null;
  }

  /**
   * End the world view: a match that builds its own is about to take the GPU,
   * or the page is going. Safe to call with nothing held.
   */
  dispose(): void {
    this.view?.destroy();
    this.view = null;
    this.holder = null;
    this.returning = false;
    this.returnClaim = null;
    this.letGo = null;
  }

  /** The view itself, for the headless tests' identity checks. Null when none exists. */
  get current(): PerspectiveView | null {
    return this.view;
  }
}

/** The page's one world view. */
export const worldView = new WorldViewHost();
