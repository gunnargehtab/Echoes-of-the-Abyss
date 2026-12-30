/**
 * When the hull in hand crosses the thermocline — docs/audio-direction.md §9, "Crossing the
 * layer" (#2463).
 *
 * The one in hand is the one the depth readout names (docs/ui-ux.md §8), and it is the only
 * one told of. The rest are followed too, silently: a player who picks up a hull that has
 * crossed already, or goes back and forth between two that are hovering, has crossed nothing.
 */
import { THERMOCLINE, ThermoclineZone, thermoclineZone, type OwnUnit } from '@echoes/shared';

/** Which side a hull was last counted on, and whether it has been out of the duct since. */
interface Side {
  under: boolean;
  clear: boolean;
}

export class LayerWatch {
  private sides = new Map<number, Side>();

  /**
   * Whether `inHand` crossed on this snapshot, either way.
   *
   * It is counted across at 1,200 m, and not again until it has been out of the duct: a
   * hull holding the layer, or following a floor that lies along it, goes over the line as
   * often as the ground does. One that turned back inside the duct and left by the side it
   * came in on is counted as it leaves, so that whichever side of the duct a hull is out on,
   * the last crossing heard is the one that put it there.
   */
  read(units: readonly Pick<OwnUnit, 'id' | 'depth'>[], inHand: number | undefined): boolean {
    const sides = new Map<number, Side>();
    let crossed = false;
    for (const { id, depth } of units) {
      const out = thermoclineZone(depth) !== ThermoclineZone.Duct;
      const last = this.sides.get(id);
      // On the line itself it is still on the side it came from.
      const under =
        depth === THERMOCLINE.DEPTH_M ? (last?.under ?? false) : depth > THERMOCLINE.DEPTH_M;
      if (last === undefined) {
        sides.set(id, { under, clear: out });
      } else if (under !== last.under && (last.clear || out)) {
        sides.set(id, { under, clear: out });
        if (id === inHand) crossed = true;
      } else {
        sides.set(id, { under: last.under, clear: last.clear || out });
      }
    }
    // Only those still here. A hull that was aboard another comes back as a new one: it
    // did not cross, it was carried.
    this.sides = sides;
    return crossed;
  }

  /** Another match: its hulls are none of the last one's. */
  reset(): void {
    this.sides.clear();
  }
}
