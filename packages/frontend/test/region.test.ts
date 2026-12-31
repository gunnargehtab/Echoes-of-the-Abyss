/**
 * Whose water it is — docs/audio-direction.md §9, "The regions".
 *
 * docs/world-map.md §3 gives every region a *Sound*, and until #2239 the mix had one of
 * them. Which place is heard where is arithmetic over the atlas, held here against the
 * gazetteer's own entries. How loud any of it is, tools/audio-meter reads (`region:*`).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  Biome,
  MAP_HEADERS,
  MISSION_HEADERS,
  PLACED_GROUND,
  RIFT_PLACES,
  SIM,
  WORLD_REGIONS,
  paintGround,
} from '@echoes/shared';
import {
  HeadlessAudioContext,
  StubBiquadFilterNode,
  StubBufferSourceNode,
  StubOscillatorNode,
  StubStereoPannerNode,
  StubWaveShaperNode,
  type StubAudioNode,
  type StubGainNode,
} from './support/headlessAudio.ts';
import { ROUSED_WAIT } from '../src/audio/contactVoice.ts';
import {
  NOBODYS,
  PLACE_SOUNDS,
  houseOnMap,
  regionOnMap,
  type RegionMix,
} from '../src/audio/region.ts';
import { INDRAUGHT, SHADOW, WORKS, earWidthHz } from '../src/audio/regionBed.ts';
import { ALL_TIMBRES } from '../src/audio/timbre.ts';
import { HUSH_DB, WATER_LEVEL, WaterBed, waterMixFor } from '../src/audio/waterBed.ts';

const TICK_S = 1 / SIM.ECHO_HZ;
const place = (id: string) => RIFT_PLACES.find((each) => each.id === id)!;
const mapOf = (id: string) => WORLD_REGIONS.find((region) => region.mapId === id)!;
const db = (ratio: number): number => 20 * Math.log10(ratio);

/** What is heard at a point of a map, in its own metres, over its own ground. */
const heard = (mapId: string, x: number, y: number, ground = paintGround(PLACED_GROUND[mapId]!)) =>
  regionOnMap(mapId, { x, y }, ground);

/** What is heard at a map's middle and at its four edges. */
function across(mapId: string): RegionMix[] {
  const { widthM, heightM } = mapOf(mapId);
  return (
    [
      [0.5, 0.5],
      [0.5, 0],
      [0.5, 1],
      [0, 0.5],
      [1, 0.5],
    ] as const
  ).map(([x, y]) => heard(mapId, x * widthM, y * heightM));
}

describe('a place is its sound (§9, world-map.md §3)', () => {
  it('names places the atlas has, and gives each region of the six its own', () => {
    for (const { places } of PLACE_SOUNDS) {
      for (const id of places) assert.ok(place(id) !== undefined, `no such place as ${id}`);
    }
    const heard = new Set(
      PLACE_SOUNDS.flatMap(({ places }) => places.map((id) => place(id).region))
    );
    // The Fields' is the crystal's own, by where the crystal is (`tunedBed.ts`).
    assert.deepEqual([...heard].sort(), [
      'drowned-city',
      'mouth',
      'plateaus',
      'trench-country',
      'west-wall',
    ]);
  });

  it('hums the whole length of the Wall, and nowhere the gazetteer has silence', () => {
    // "The loudest region in the setting, permanently."
    for (const map of [
      'holding-board',
      'holding-underworks',
      'ninefold-workings',
      'ninefold-face-six',
    ]) {
      for (const { works } of across(map)) assert.ok(works > 0.9, `${map}: ${works}`);
    }
    // "Sound: none. Crews cut engines passing it." And Sector Kell is sealed.
    const halvard = place('halvard');
    for (const { as, places, goneM } of PLACE_SOUNDS) {
      if (as !== 'works') continue;
      assert.ok(!places.includes('halvard') && !places.includes('sector-kell'));
      for (const { x, y } of places.map(place)) {
        assert.ok(Math.hypot(x - halvard.x, y - halvard.y) > goneM, 'Halvard hums');
      }
    }
    // And the shallow band is "work that does not stop, and nobody in it is loud".
    const { works } = heard('shallow-band', 2500, 1000);
    assert.ok(works > 0.2 && works < 0.5, `${works}`);
  });

  it('deepens Sufficiency’s hush all the way in from the axis', () => {
    // "A Directorate city announces itself by subtraction: the ambient hush deepens."
    const south = mapOf('attending-galleries').heightM;
    let last = heard('attending-galleries', 2500, south).hush;
    assert.ok(last < 0.05, 'the axis is the trench’s own water');
    for (let y = south - 250; y >= 750; y -= 250) {
      const { hush } = heard('attending-galleries', 2500, y);
      assert.ok(hush >= last, `it is louder at ${y} m than further out`);
      last = hush;
    }
    assert.equal(last, 1);
  });

  it('hushes the Commune’s rows and not the bare ground beside them', () => {
    // "The kelp eats most of that", and at a terrace's edge "the bare slope carries"
    // (docs/habitats.md §2). By how far it was from Marr it was as deep down the drop.
    const rows = heard('marr-plateau', 2000, 900).hush;
    assert.ok(rows > 0.6, `${rows}`);
    assert.equal(heard('marr-plateau', 2000, 2200).hush, 0, 'the drop is hushed');
    const edge = heard('marr-plateau', 2000, 1800).hush;
    assert.ok(edge > 0.1 && edge < rows / 1.5, `it is not heard coming: ${edge}`);
    // "The last kelp of each" plateau, and the Shoulder's scoured rock between: "Open Water".
    assert.ok(heard('kell-shoulder', 900, 400).hush > 0.5);
    assert.deepEqual(heard('kell-shoulder', 2500, 1500), NOBODYS);
    // "The quietest garden in the Rift stands in the loudest water under the plateaus."
    assert.ok(heard('anholt-furrow', 1800, 2100).hush > 0.5);
    assert.deepEqual(heard('anholt-furrow', 2500, 1000), NOBODYS);
    // And *Deep Furrow* sows the ground beside it. "There. The water's gone quiet over it."
    const ground = paintGround(PLACED_GROUND['anholt-furrow']!);
    const sown = () => heard('anholt-furrow', 2400, 2100, ground).hush;
    const before = sown();
    for (let row = 7; row < 10; row++) {
      for (let col = 9; col < 11; col++) ground.biomes[row * ground.cols + col] = Biome.KelpForest;
    }
    assert.ok(before < 0.35 && sown() > 0.6, `${before} to ${sown()}`);
  });

  it('stands walls all over the drowned city, and draws in more the nearer the Lip', () => {
    for (const { shadow } of across('sorrowgate')) assert.equal(shadow, 1);
    const rim = (x: number, y: number) => heard('mouth-rim', x, y).indraught;
    const [staging, terraces, lip] = [rim(3000, 500), rim(3000, 2500), rim(5500, 3500)];
    assert.ok(staging > 0.2 && staging < terraces && terraces < lip, `${[staging, terraces, lip]}`);
    // The galleries are eleven kilometres off, and nothing is rendered there for nobody (§12).
    for (const { indraught } of across('attending-galleries')) assert.equal(indraught, 0);
  });

  it('knows the First’s three rooms cell by cell, and asks no other map for a house', () => {
    // docs/mission-the-three.md §1: "The house is three rooms". §6 has their rectangles, side
    // by side from the hospice's west wall to the sealed room's east.
    const { cols, rows, cellM } = paintGround(PLACED_GROUND['the-first']!);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        // Near a corner of the cell and not its middle, since an ear is anywhere in one.
        const at = { x: col * cellM + 1, y: row * cellM + 1 };
        const room = at.x > 1000 && at.x < 3000 && at.y > 2000 && at.y < 2500;
        assert.equal(houseOnMap('the-first', at), room, `(${at.x}, ${at.y})`);
      }
    }
    const others = [...MAP_HEADERS.map(({ id }) => id), ...MISSION_HEADERS.map((m) => m.mapId)];
    assert.ok(others.includes('outer-formations') && others.includes('the-fifth'));
    for (const id of [undefined, ...others.filter((id) => id !== 'the-first')]) {
      assert.equal(houseOnMap(id, { x: 2000, y: 2250 }), undefined, `${id} names a house`);
    }
  });

  it('is nobody’s where the atlas places no map', () => {
    const kelp = paintGround(PLACED_GROUND['marr-plateau']!);
    for (const id of [undefined, ...MAP_HEADERS.map((header) => header.id)]) {
      assert.deepEqual(regionOnMap(id, { x: 2000, y: 900 }, kelp), NOBODYS);
    }
    const unplaced = MISSION_HEADERS.filter(({ mapId }) => mapOf(mapId) === undefined);
    assert.deepEqual([...new Set(unplaced.map(({ mapId }) => mapId))].sort(), [
      'fourth-trench',
      'the-fifth',
    ]);
  });
});

function rig() {
  const context = new HeadlessAudioContext();
  const bus = context.createGain();
  const bed = new WaterBed(context as unknown as AudioContext, bus as unknown as AudioNode);
  const parts = bed as unknown as {
    way: StubGainNode;
    waters: { level: StubGainNode }[];
    region: Record<'works' | 'indraught', { level: StubGainNode }> & {
      ring: StubGainNode;
      top: StubBiquadFilterNode;
    };
  };
  const hear = (region: Partial<RegionMix>, biome = Biome.OpenWater) => {
    const shares = Object.values(Biome).filter((each) => typeof each === 'number');
    const mix = waterMixFor(shares.map((each) => (each === biome ? 1 : 0)));
    bed.update(mix, { ...NOBODYS, ...region }, context.currentTime);
  };
  return { context, bus, bed, parts, hear };
}

/** Everything upstream of a node. */
function into(node: StubAudioNode, seen = new Set<StubAudioNode>()): Set<StubAudioNode> {
  for (const each of node.inputs) {
    if (seen.has(each)) continue;
    seen.add(each);
    into(each, seen);
  }
  return seen;
}

describe('what the regions put in the water (§9)', () => {
  it('renders none of it in nobody’s water', () => {
    const { parts, hear } = rig();
    hear({});
    const heard = into(parts.way);
    for (const { level } of [parts.region.works, parts.region.indraught]) {
      assert.ok(!heard.has(level), 'a region is rendered where there is none');
    }
    const readers = [...heard].filter(
      (node) => node instanceof StubBufferSourceNode && node.buffer
    );
    // The one noise, a side each, with nothing between it and its ear.
    const sides = readers.filter((node) =>
      node.outputs.some((out) => out instanceof StubStereoPannerNode)
    );
    assert.equal(sides.length, 2);
  });

  it('makes the works of several pumps, with no note in any of them', () => {
    // *Hum* is the word this mix was reported in, three times (#663, #2229).
    const { parts, hear } = rig();
    hear({ works: 1 });
    const works = [...into(parts.region.works.level)];
    const tones = works.filter((node) => node instanceof StubOscillatorNode);
    assert.equal(tones.length, 0, 'an oscillator is in the sound');
    const bands = works.filter(
      (node): node is StubBiquadFilterNode =>
        node instanceof StubBiquadFilterNode && node.type === 'bandpass'
    );
    assert.equal(bands.length, WORKS.PUMPS.length * 2);
    // Noise narrower than the ear's own filter is heard as a note, and all eight were.
    for (const { frequency, Q } of bands) {
      const width = frequency.value / Q.value;
      assert.ok(width >= earWidthHz(frequency.value), `${frequency.value} Hz is a note`);
    }
    // Two bands go through one gain, which is what makes a pump of them.
    const pumps = new Set(bands.map((band) => band.outputs[0]!.outputs[0]));
    assert.equal(pumps.size, WORKS.PUMPS.length);
  });

  it('gives each pump a beat that is no other’s and no contact’s', () => {
    // §8.1: "No two mechanisms in this game may produce the same interval between events."
    const spread = (hz: number, by: number) => [(1 - by) / hz, (1 + by) / hz] as const;
    const families = ALL_TIMBRES.filter(({ rateHz }) => rateHz > 0).map(({ rateHz, jitter }) =>
      spread(rateHz, jitter / 2)
    );
    const taken = [...families, [ROUSED_WAIT.LEAST_S, ROUSED_WAIT.MOST_S] as const];
    const rates = WORKS.PUMPS.map(([hz]) => hz);
    for (const [i, hz] of rates.entries()) {
      const [least, most] = spread(hz, WORKS.STRAYS);
      for (const [from, to] of taken) {
        assert.ok(most < from || least > to, `${hz} a second turns as a contact strikes`);
      }
      // A tenth of a turn off a multiple, two that fall into step are out of it in five turns if
      // they are steady. Straying, they take about five, and seldom more than twelve.
      for (const slower of rates.slice(0, i)) {
        const off = Math.abs(hz / slower - Math.round(hz / slower));
        assert.ok(off > 0.1, `${hz} is near ${Math.round(hz / slower)} times ${slower}`);
      }
    }
  });

  it('draws the water in for seconds, stops it at once, and never twice to one wait', () => {
    const { context, parts, hear } = rig();
    for (let t = 0; t < 600; t += TICK_S) {
      hear({ indraught: 1 });
      context.advance(TICK_S);
    }
    const { writes } = parts.region.ring.gain;
    const drawn: { from: number; at: number }[] = [];
    for (const [i, { method, value, at }] of writes.entries()) {
      if (method !== 'exponentialRamp') continue;
      const [from, stop] = [writes[i - 1]!, writes[i + 1]!];
      assert.ok(db(value / from.value) >= 40, 'it was there before it came');
      assert.deepEqual([stop.method, stop.value, stop.at], ['setTargetAtTime', 0, at]);
      assert.ok(stop.timeConstant! < 0.1, 'it dies away, which is what everything else does');
      drawn.push({ from: from.at, at });
    }
    assert.ok(drawn.length > 15 && drawn.length < 30, `${drawn.length} in ten minutes`);
    const [least, most] = INDRAUGHT.COMES_S;
    for (const { from, at } of drawn) assert.ok(at - from >= least && at - from <= most);
    const waits = drawn.slice(1).map(({ from }, i) => from - drawn[i]!.at);
    assert.ok(Math.min(...waits) >= INDRAUGHT.WAITS_S[0], 'two at once');
    assert.equal(new Set(waits.map((wait) => wait.toFixed(2))).size, waits.length, 'a beat');
  });

  it('keeps all of it out of the contacts’ band, and in no direction', () => {
    const { parts, hear } = rig();
    hear({ works: 1, indraught: 1 });
    for (const { level } of [parts.region.works, parts.region.indraught]) {
      const floor = level.inputs.find((node) => node instanceof StubBiquadFilterNode);
      assert.ok(floor instanceof StubBiquadFilterNode && floor.type === 'highpass');
      assert.ok(floor.frequency.value > 160, `${floor.frequency.value} Hz is a contact’s`);
      const pans = [...into(level)].filter((node) => node instanceof StubStereoPannerNode);
      assert.deepEqual(
        pans.map((node) => (node as StubStereoPannerNode).pan.value).sort(),
        [-1, 1]
      );
    }
  });

  it('stands a wall before each ear on a walk of its own, and only where there are walls', () => {
    const { context, parts, hear } = rig();
    const walls = () =>
      [...into(parts.way)].filter(
        (node): node is StubBiquadFilterNode =>
          node instanceof StubBiquadFilterNode &&
          node.outputs.some((out) => out instanceof StubStereoPannerNode)
      );
    hear({}, Biome.CoralRuins);
    assert.equal(walls().length, 0, 'ruins that are nobody’s are only ruins');
    hear({ shadow: 1 }, Biome.CoralRuins);
    context.advance(10);
    const [left, right] = walls();
    assert.equal(walls().length, 2);
    for (const wall of [left!, right!]) {
      assert.equal(wall.type, 'lowpass');
      assert.ok(Math.abs(wall.frequency.value - SHADOW.HALF_HZ) < 50);
    }
    // One walk for both would be the whole sea going dull, which is a current.
    const walk = (wall: StubBiquadFilterNode) =>
      [...context.nodes].filter(
        (node): node is StubBufferSourceNode =>
          node instanceof StubBufferSourceNode &&
          node.outputs.some((sharp) =>
            sharp.outputs.some((span) => span.modulates.has(wall.detune))
          )
      );
    assert.ok(walk(left!)[0] !== undefined && walk(left!)[0] !== walk(right!)[0], 'in step');
    // "Acoustic shadows are sharp": open or shut, and not long on the way.
    const { curve } = walk(left!)[0]!.outputs.find((node) => node instanceof StubWaveShaperNode)!;
    const between = curve!.filter((stands) => Math.abs(stands) < 0.76).length / curve!.length;
    assert.ok(between < 0.2, `half shut for ${Math.round(100 * between)}% of its walk`);
  });

  it('hushes the water and nothing that is in it', () => {
    const { context, parts, hear } = rig();
    const { waters, region } = parts;
    hear({ works: 0.5, indraught: 0.5 });
    const loud = waters[Biome.OpenWater]!.level.gain.target;
    const kept = [region.works.level.gain.target, region.indraught.level.gain.target];
    context.advance(TICK_S);
    hear({ works: 0.5, indraught: 0.5, hush: 1 });
    assert.ok(Math.abs(db(waters[Biome.OpenWater]!.level.gain.target / loud) + HUSH_DB) < 0.01);
    assert.deepEqual([region.works.level.gain.target, region.indraught.level.gain.target], kept);
  });

  it('has the works give a line the room a vent does', () => {
    // §13: "a line sits over the player's own noise and the water".
    const { bed, parts, hear } = rig();
    hear({ works: 1 }, Biome.CoralRuins);
    bed.giveWay(true, 1);
    const left = WORKS.AS_WATER * parts.way.gain.target;
    assert.ok(left <= WATER_LEVEL * 1.001 && left > WATER_LEVEL * 0.8, `${left}`);
  });
});
