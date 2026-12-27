/**
 * What the contact log calls a classified contact (docs/ui-ux.md §10): whatever
 * the server named, by the name its stat block carries, and `contact` for what
 * it did not.
 *
 * Ordnance was the one left out (#2240). A torpedo running at the player's
 * flagship read `CLASSIFIED · contact`, though the snapshot said what it was.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  Faction,
  FaunaSpecies,
  OrdnanceKind,
  ResolutionTier,
  StructureKind,
  UnitKind,
  type Contact,
} from '@echoes/shared';
import { quietChart } from './support/quietChart.ts';

/** The label of the one row a first hearing of this contact writes. */
async function labelOf(fields: Partial<Contact>): Promise<string> {
  const { chart, rows, send } = await quietChart();
  try {
    send(1);
    rows.length = 0;
    const contact: Contact = {
      id: 900,
      tier: ResolutionTier.Classification,
      x: 2000,
      y: 1200,
      depth: 1100,
      tick: 0,
      ...fields,
    };
    send(2, { contacts: [contact] });
    assert.equal(rows.length, 1, 'one contact heard, one row');
    return rows[0]!.label;
  } finally {
    chart.destroy();
  }
}

/** Written out, since a player reads these words and a table can change under them. */
const ORDNANCE_NAMES: Record<OrdnanceKind, string> = {
  [OrdnanceKind.Torpedo]: 'Torpedo',
  [OrdnanceKind.Mine]: 'Mine',
  [OrdnanceKind.Noisemaker]: 'Noisemaker',
  [OrdnanceKind.DepthCharge]: 'Depth Charge',
};

describe('the name a classified contact is logged under (docs/ui-ux.md §10)', () => {
  it('names every kind of ordnance, at Tier 3 and at Tier 4', async () => {
    for (const tier of [ResolutionTier.Classification, ResolutionTier.Track]) {
      for (const [kind, name] of Object.entries(ORDNANCE_NAMES)) {
        const ordnance = Number(kind) as OrdnanceKind;
        assert.equal(await labelOf({ tier, ordnance }), name, `kind ${kind} at tier ${tier}`);
      }
    }
  });

  it('names a hull and a building with their navy, and a creature alone', async () => {
    assert.equal(
      await labelOf({ kind: UnitKind.Corvette, faction: Faction.Bathyarch }),
      'Consortium Corvette'
    );
    assert.equal(
      await labelOf({ structure: StructureKind.SentinelTurret, faction: Faction.Pelagia }),
      'Commune Sentinel Turret'
    );
    assert.equal(await labelOf({ fauna: FaunaSpecies.Draymaw }), 'Draymaw');
  });

  it('keeps `contact` for what the server classified as nothing', async () => {
    // A mission's fixture, a pump housing or a sounding, resolves to no kind
    // at Tier 3 (docs/audio-direction.md §3, "Decay"), so the row has no name
    // to give (docs/ui-ux.md §10).
    assert.equal(await labelOf({}), 'contact');
  });

  it('calls everything `contact` below Tier 3, though a name came with it', async () => {
    // The server sends no name down there. The row does not lean on that.
    for (const tier of [ResolutionTier.Contact, ResolutionTier.Bearing]) {
      assert.equal(await labelOf({ tier, ordnance: OrdnanceKind.Torpedo }), 'contact');
      assert.equal(
        await labelOf({ tier, kind: UnitKind.Corvette, faction: Faction.Bathyarch }),
        'contact'
      );
    }
  });
});
