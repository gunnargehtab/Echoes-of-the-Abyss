/**
 * The authored missions, against the documents that specify them (#190).
 *
 * `packages/shared/test/missions.test.ts` holds the *public* half of a mission
 * — the header a title screen may read before a socket exists. This file holds
 * the other half: the literal itself, which is hidden information and never
 * leaves the server. Nothing here steps a match, deliberately. A mission
 * literal is data in the idiom `sim/maps/` argues for, and the failures worth
 * catching in it are authoring failures — a beat out of order, a tag nobody
 * placed, a hull seated in rock — which are all visible by reading the table.
 *
 * The tests are written against what docs/mission-sorrowgate.md and
 * docs/campaign.md §10 *claim*, not against the numbers that happen to
 * implement them, and they are written over `MISSIONS` rather than over
 * Sorrowgate wherever the claim is a convention. §10's conventions apply to all
 * 29 missions and exactly one of them exists: the rule wants enforcing before
 * the other 28 are written, which is the same argument the shared suite makes
 * about the header.
 *
 * Two of these would otherwise fail silently rather than loudly, which is why
 * they are here at all: the runtime walks the beats with a cursor and would
 * skip one authored out of order without a word, and a role given to a scripted
 * hull would put another party inside a counter the player is shown.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

import { defineQuery, hasComponent } from 'bitecs';

import {
  ambientBandsFor,
  Biome,
  briefingOrders,
  chorusOf,
  DEPTH,
  DIRECTIONAL_SIGNATURE,
  Faction,
  FaunaSpecies,
  faunaStatsFor,
  FOLLOW_FLOOR,
  MISSION,
  missionHeaderById,
  ObjectiveForm,
  ObjectiveStatus,
  ObjectiveWeight,
  registerOf,
  requiredPressureRating,
  ResolutionTier,
  SIM,
  speakerOf,
  statsFor,
  structureStatsFor,
  voiceOf,
  worldRegionForMission,
  type EchoSnapshot,
  type MissionSpeaker,
  type MissionVoice,
} from '@echoes/shared';
import { missionMapById, terrainFor } from '../src/sim/maps/index.ts';
import { shapeContains } from '../src/sim/terrain.ts';
import {
  CADRE_CALLSIGNS,
  MISSIONS,
  objectiveCodes,
  PROLOGUE_SORROWGATE,
  callsignOf,
} from '../src/sim/missions/index.ts';
import { LEDGER_ASSET_RECOVERY } from '../src/sim/missions/assetRecovery.ts';
import { LEDGER_EXPOSURE } from '../src/sim/missions/exposure.ts';
import { ATTENDING_TRENCH_AWAKENING } from '../src/sim/missions/trenchAwakening.ts';
import { Match } from '../src/sim/match.ts';
import { dueConditionalBeats } from '../src/sim/missions/conditional.ts';
import {
  accrueSounding,
  isStand,
  soundingHolds,
  standApproach,
} from '../src/sim/missions/sounding.ts';
import { headcountLine } from '../src/sim/missions/headcount.ts';
import { inRegion, isStanding } from '../src/sim/missions/predicates.ts';
import { OPEN_ROLL_ROW_ID, ROLL_ROW_ID, openRow } from '../src/sim/missions/view.ts';
import { DRIFT_SLOT } from '../src/sim/systems/fauna.ts';
import {
  Health,
  MoveOrder,
  Owner,
  Position,
  StaticEmitter,
  Unit,
  Weapon,
} from '../src/sim/components.ts';
import type { SimWorld } from '../src/sim/world.ts';
import type {
  MissionConditionalBeat,
  MissionDefinition,
  MissionEmitter,
  MissionObjective,
  MissionPredicate,
  MissionSounding,
  RowReading,
} from '../src/sim/missions/index.ts';

/**
 * The Echo Layer's per-slot scratch arrays are this long (`echoLayer.ts`), and
 * it is a private constant there because nothing but a mission has ever seated
 * a slot the room did not. Transcribed rather than imported, so the day it is
 * exported this test is the thing that notices the two disagree.
 */
const MAX_SLOTS = 8;

/**
 * The four navies as anyone in the fiction says them, transcribed rather than
 * imported: `FACTION_NAME` lives in `packages/frontend`, and a backend test
 * reaching across the wire for a string would be a worse dependency than a
 * copy the day it drifts. `MAX_SLOTS` above is here on the same terms.
 */
const NAVY: Record<Faction, string> = {
  [Faction.Bathyarch]: 'Consortium',
  [Faction.Pelagia]: 'Commune',
  [Faction.Directorate]: 'Directorate',
  [Faction.Hadron]: 'Knights',
};

/**
 * The words of a name worth banning on their own. Four characters, because an
 * author writes "Drenn" rather than "Underwriter Sela Drenn" and "Corvette"
 * rather than "Fleet Corvette", while a three-letter fragment would start
 * matching inside ordinary prose.
 */
const words = (name: string): string[] =>
  name.split(/[^A-Za-z]+/).filter((word) => word.length >= 4);

/**
 * A banned name, anchored at its start.
 *
 * Substring matching is what made the first version of this refuse "flight" on
 * behalf of a foreign party's Light Scouts — a gloss naming another party's
 * hull writes the word, it does not hide it inside a longer one. The left
 * boundary is what fixes that: `\bLight` does not match *flight*, because
 * there is no boundary between `f` and `L`.
 *
 * **Anchored on the left only, and the right-hand `\b` is the bug that taught
 * it.** With one, `Corvette` stopped matching *Corvettes* — so `Two Corvettes
 * hold the west` passed in all twenty-nine missions, which is the plural of the
 * exact sentence this sweep exists to refuse and the one the docblock in
 * `objectiveGloss.test.ts` names. A name written in the plural, possessive or
 * hyphenated is the same name.
 */
const atWordBoundary = (name: string): RegExp =>
  new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');

/** Every place but its own a row may name, in any of its readings (docs/ui-ux.md §10.5). */
const waysOf = (objective: MissionObjective): string[] =>
  [
    objective.viaMarkerId,
    ...(objective.states ?? []).flatMap((state) => [state.viaMarkerId, state.markerId]),
  ].filter((id): id is string => typeof id === 'string');

/** The rows a mission can put on the panel: its objectives, and those of a roll that are read as one. */
function rowsOf(mission: MissionDefinition): MissionObjective[] {
  const open = openRow(mission);
  return [...mission.objectives, ...(open === undefined ? [] : [open])];
}

/** Every plain line a row can show: its own, each other reading's, and each for who the campaign had lost. */
function everyGloss(mission: MissionDefinition, objective: MissionObjective): string[] {
  const { debtGloss, stands, states = [], requiresAlive, wornOut, gapped, failed } = objective;
  const byWhoSailed = [objective, ...states, objective.playedOut].flatMap((said) => [
    said?.gloss,
    ...(said?.spentGlosses ?? []).map(({ gloss }) => gloss),
  ]);
  const others = [
    ...(stands === undefined ? [] : Object.values(stands)),
    ...holdReadings(mission, objective),
    requiresAlive,
    wornOut,
    gapped,
    failed,
  ].map((said) => said?.gloss);
  return [...byWhoSailed, debtGloss, ...others].filter((gloss) => gloss !== undefined);
}

/** What a row reads while somebody else stands on the ground it is about. */
const holdReadings = (mission: MissionDefinition, { id }: MissionObjective): RowReading[] =>
  (mission.holds ?? []).filter((hold) => hold.objectiveId === id).map(({ reading }) => reading);

/** Every tag a mission places in the water, unit and structure alike. */
function authoredTags(mission: MissionDefinition): Set<string> {
  const tags = new Set<string>();
  for (const party of mission.parties) {
    for (const unit of party.units) tags.add(unit.tag);
    for (const structure of party.structures ?? []) tags.add(structure.tag);
  }
  return tags;
}

/**
 * Every authored hull, structure and emitter, with the party that owns it.
 * Emitters are in here on purpose: they carry a tag, a position and a depth,
 * so the uniqueness, placement and ground-admission tests below hold them to
 * the same water as everything else the mission seats.
 */
function seated(mission: MissionDefinition) {
  return mission.parties.flatMap((party) =>
    [...party.units, ...(party.structures ?? []), ...(party.emitters ?? [])].map((thing) => ({
      party,
      thing,
    }))
  );
}

describe('the mission catalogue', () => {
  it('resolves by id, and every mission has the public header it extends', () => {
    // The literal spreads its own header, so this is not a tautology in the
    // way it looks: it catches a mission whose definition was written without
    // one, which would ship a mission the shell cannot list.
    for (const mission of MISSIONS) {
      assert.ok(missionHeaderById(mission.id) !== undefined, `${mission.id}: no public header`);
      assert.ok(mission.doc.length > 0, `${mission.id}: cites no document`);
      assert.ok(missionMapById(mission.mapId) !== undefined, `${mission.id}: map does not resolve`);
    }
  });

  it('lists on the briefing the orders the panel opens with, and no later row', () => {
    // docs/ui-ux.md §14, "The orders". The header's list is a copy the shell
    // reads before a room exists, so it is held here to the literal it copies:
    // every row shown at T+00:00 (`projectMissionView` withholds a row until
    // its `revealAtTick`), its gloss verbatim and the weight and form codes the
    // panel sends with it, in the literal's order. A later row in the list
    // would be the mission's next beat read before the drop.
    for (const mission of MISSIONS) {
      const header = missionHeaderById(mission.id)!;
      if (header.briefing === null) {
        assert.equal(header.orders, null, `${mission.id}: a withheld briefing lists orders`);
        continue;
      }
      const opening = mission.objectives
        .filter(({ revealAtTick = 0, revealedBy }) => revealAtTick <= 0 && revealedBy === undefined)
        .map((objective) => ({
          gloss: objective.gloss,
          ...objectiveCodes(objective),
          ...(objective.inRoll === true ? { inRoll: true } : {}),
          // What the row says once the campaign has lost its hulls (#2475), so
          // the briefing and the panel cannot tell a short raid two things.
          ...(objective.spentGlosses === undefined ? {} : { spentGlosses: objective.spentGlosses }),
        }));
      assert.ok(opening.length > 0, `${mission.id}: opens with no row to list`);
      assert.deepEqual(header.orders, opening, `${mission.id}: the briefing's orders drifted`);
    }
  });

  it('reads a roll as one line while it holds, in the briefing as in the panel (#2668)', () => {
    // docs/ui-ux.md §10.5, "Rows that repeat are one row while they hold". A row marked for it in a
    // mission with no such line would be folded into nothing, and one that is not a rule about one
    // hull would hide what is being asked under what is being kept.
    let rolls = 0;
    for (const mission of MISSIONS) {
      const named = mission.objectives.filter(({ inRoll }) => inRoll === true);
      assert.equal(named.length > 0, mission.roll !== undefined, `${mission.id}: half a roll`);
      if (mission.roll === undefined) continue;
      rolls++;
      assert.ok(named.length > 1, `${mission.id}: a roll of one`);
      // Tasks are read as one while they are still to be done (#2674), and their rings are all on the
      // chart meanwhile. A rule in such a roll would be read as done while it is merely kept.
      const { all, open } = mission.roll;
      for (const { id, predicate, markerId, viaMarkerId } of named) {
        if (open === undefined) {
          assert.ok(isStanding(predicate), `${mission.id}: "${id}" is a task, and not kept`);
          assert.equal(markerId ?? viaMarkerId, undefined, `${mission.id}: "${id}" hides a ring`);
        } else
          assert.ok(!isStanding(predicate), `${mission.id}: "${id}" is a rule, and not a task`);
      }
      const map = missionMapById(mission.mapId)!;
      const match = new Match(map, { mission, fauna: false, seed: 7 });
      let view = null;
      for (let tick = 0; view === null && tick < SIM.TICK_HZ; tick++) {
        match.update(1000 / SIM.TICK_HZ);
        view = match.takeMissionView();
      }
      const panel = view!.objectives;
      const briefing = briefingOrders(missionHeaderById(mission.id)!, new Set());
      const rolled = open === undefined ? ROLL_ROW_ID : OPEN_ROLL_ROW_ID;
      assert.equal(panel.filter(({ id }) => id === rolled).length, 1, mission.id);
      assert.equal(
        briefing.filter(({ gloss }) => gloss === (open ?? all).gloss).length,
        1,
        mission.id
      );
      if (open === undefined) {
        assert.equal(panel.find(({ id }) => id === rolled)!.gloss, all.gloss, mission.id);
      } else {
        // And the one row that speaks for them rings each, since a chart rings what a row names.
        const one = panel.find(({ id }) => id === rolled)!;
        const ringed = [one.markerId, one.viaMarkerId, ...(one.alsoMarkerIds ?? [])];
        for (const { markerId } of named) {
          assert.ok(
            ringed.includes(markerId) && view!.markers.some(({ id }) => id === markerId),
            `${mission.id}: "${markerId}" is asked for, and not on the chart`
          );
        }
      }
      assert.equal(panel.length, briefing.length, `${mission.id}: folded two ways`);
      assert.equal(panel.length, mission.orders!.length - named.length + 1);
    }
    assert.ok(rolls > 0, 'the control: some mission has one');
  });

  it('gives every authored thing a unique tag', () => {
    // Tags are the runtime's only handle on the forces it placed — beats
    // address them, `heldUntil` is keyed on them, roles are sets of them. A
    // duplicate does not collide loudly; it silently means the second one.
    for (const mission of MISSIONS) {
      const all = seated(mission).map(({ thing }) => thing.tag);
      assert.equal(new Set(all).size, all.length, `${mission.id}: duplicate tag`);
    }
  });
});

describe('the parties a mission seats', () => {
  it('keeps every slot inside the Echo Layer and out of the Drift', () => {
    // A scripted party is never in `Match.slots` — the Echo Layer resolves
    // listeners and pingers by `Owner.slot` — so nothing else bounds these.
    // Past MAX_SLOTS a party would index off the end of the per-slot scratch;
    // on DRIFT_SLOT it would be handed to the fauna system as a creature.
    for (const mission of MISSIONS) {
      for (const party of mission.parties) {
        assert.ok(party.slot >= 0 && party.slot < MAX_SLOTS, `${mission.id}: slot ${party.slot}`);
        assert.notEqual(party.slot, DRIFT_SLOT, `${mission.id}: a delegation on the Drift's slot`);
      }
      // One slot, one navy. Parties share a slot only as one force — Thin
      // Water's works party, corridor and second element are "one closure
      // under one order" (docs/mission-thin-water.md §13), and on three slots
      // they fought each other (#1269) — so a slot's parties must be one
      // navy, and the player's slot holds the player's party alone, since the
      // roster reads it by slot.
      const navies = new Map<number, Set<number>>();
      for (const party of mission.parties) {
        navies.set(party.slot, (navies.get(party.slot) ?? new Set()).add(party.faction));
      }
      for (const [slot, on] of navies) {
        assert.equal(on.size, 1, `${mission.id}: two navies on slot ${slot}`);
      }
      const players = mission.parties.filter((party) => party.slot === mission.playerSlot);
      assert.equal(players.length, 1, `${mission.id}: a second party on the player's slot`);
    }
  });

  it('rates every authored hull for the depth it is authored at', () => {
    // A whole class of bug, and the quietest one this format can produce.
    //
    // The Commune's three hulls shipped as Light Scouts — PR 1, Shelf only —
    // standing at 1,450 m in the court's chamber. They took unhealable crush
    // from tick zero and were dead sixty seconds into a twenty-minute mission.
    // Nothing failed: their six `move` beats resolved to a missing tag and
    // no-opped, so §9's "the delegations take station" and "the delegations
    // scatter" simply did not happen, and Warden Teel delivered her line at
    // 10:40 from a delegation that had not been in the room for nine minutes.
    // Half the exchange the mission is about, absent, with a green suite.
    //
    // Checked against the authored rating rather than the roster's, because
    // the refit is exactly the thing that is easy to forget on one party.
    for (const mission of MISSIONS) {
      for (const party of mission.parties) {
        for (const unit of party.units) {
          const rating = unit.pressureRating ?? statsFor(unit.kind).pressureRating;
          const required = requiredPressureRating(unit.depthM);
          assert.ok(
            rating >= required,
            `${mission.id}: "${unit.tag}" is authored at ${unit.depthM} m, which needs ` +
              `PR ${required}, and is rated PR ${rating} — it dies of crush where it stands`
          );
        }
      }
    }
  });

  it('keeps the court out of the water it lends from', () => {
    // docs/mission-sorrowgate.md §2 and §5: the court is not a party. Its slot
    // exists so that withdrawing the array has somewhere to withdraw it *to* —
    // `aurasSystem` grants by owner, so the withdrawal is one write. A party
    // seated there would be a navy the court does not have, and would take the
    // array's grant with it.
    for (const mission of MISSIONS) {
      assert.notEqual(mission.playerSlot, mission.courtSlot, `${mission.id}: the court is a party`);
      assert.ok(
        mission.parties.every((party) => party.slot !== mission.courtSlot),
        `${mission.id}: something is seated on the court's slot`
      );
      assert.ok(
        mission.parties.some((party) => party.slot === mission.playerSlot),
        `${mission.id}: nobody is seated on the player's slot`
      );
    }
  });

  it('gives a role to the player and to nobody else', () => {
    // This is the whole information-safety story of the predicate union, as an
    // assertion. Predicates address a *role*, never a tag, so a role is the
    // only route from an objective counter to a hull — and a role on a scripted
    // hull would put another party's position inside a number the player is
    // shown. `missionSafety.test.ts` asserts the union cannot name a party;
    // this asserts the data never tries.
    for (const mission of MISSIONS) {
      for (const party of mission.parties) {
        if (party.slot === mission.playerSlot) continue;
        for (const unit of party.units) {
          assert.equal(
            unit.role,
            undefined,
            `${mission.id}: ${unit.tag} is scripted and carries the role "${unit.role}"`
          );
        }
      }
    }
  });

  it('names a cadre on the player’s hulls and on nobody else’s', () => {
    // `MissionUnit.cadre` is what the spent roster is keyed on (#380), and a
    // spent set is the client's own memory of its own dead. A cadre id on a
    // scripted hull would give another party's roster a name the record could
    // carry — the same shape of leak the role test above refuses.
    for (const mission of MISSIONS) {
      for (const party of mission.parties) {
        if (party.slot === mission.playerSlot) continue;
        for (const unit of party.units) {
          assert.equal(
            unit.cadre,
            undefined,
            `${mission.id}: ${unit.tag} is scripted and carries the cadre "${unit.cadre}"`
          );
        }
      }
    }
  });

  it('names a hull for the card on the player’s party and on nobody else’s', () => {
    // docs/ui-ux.md §9, "The card names a mission's hull": the name rides the
    // own-force list, and a name on a scripted hull would be the first thing
    // there to tell one of another party's hulls from the rest (#1886).
    for (const mission of MISSIONS) {
      for (const party of mission.parties) {
        if (party.slot === mission.playerSlot) continue;
        for (const unit of party.units) {
          assert.equal(
            unit.callsign,
            undefined,
            `${mission.id}: ${unit.tag} is scripted and named "${unit.callsign}"`
          );
        }
      }
    }
  });

  it('names a hull by its cadre, once, and every hull of a party apart', () => {
    // One table for a cadre's name (`CADRE_CALLSIGNS`), so the First reads the
    // same in every mission that seats her: a cadre'd hull authors no name
    // of its own, and every cadre id has an entry. Two hulls of one party under
    // one name would put the gloss back where #1886 found it.
    for (const mission of MISSIONS) {
      for (const party of mission.parties) {
        for (const unit of party.units) {
          if (unit.cadre === undefined) continue;
          assert.equal(unit.callsign, undefined, `${mission.id}: ${unit.tag} names a cadre twice`);
          assert.ok(
            CADRE_CALLSIGNS[unit.cadre] !== undefined,
            `${mission.id}: cadre "${unit.cadre}" has no name for the card`
          );
        }
        const names = party.units.map(callsignOf).filter((n) => n !== undefined);
        assert.equal(new Set(names).size, names.length, `${mission.id}: two hulls share a name`);
      }
    }
  });

  it('gives each cadre id to one hull of a party', () => {
    // A duplicate would not collide loudly: `fieldDefinition` filters by id,
    // so two hulls under one name are both unseated by one loss.
    for (const mission of MISSIONS) {
      for (const party of mission.parties) {
        const cadre = party.units.map((u) => u.cadre).filter((c) => c !== undefined);
        assert.equal(new Set(cadre).size, cadre.length, `${mission.id}: duplicate cadre id`);
      }
    }
  });

  it('draws every cadre id a mission names from a roster its campaign spends', () => {
    // The campaign's roster is the attriting mission's — for the Order,
    // Nineteen's six. A later mission naming a hull no spending mission ever
    // fields has given the record a name it can never write, which is a hull
    // that can never be lost wearing the field that says it can.
    for (const mission of MISSIONS) {
      const named = mission.parties
        .find((p) => p.slot === mission.playerSlot)!
        .units.map((u) => u.cadre)
        .filter((c): c is string => c !== undefined);
      if (named.length === 0) continue;
      const roster = new Set(
        MISSIONS.filter((m) => m.campaign === mission.campaign && m.attrition === true).flatMap(
          (m) =>
            m.parties
              .find((p) => p.slot === m.playerSlot)!
              .units.map((u) => u.cadre)
              .filter((c): c is string => c !== undefined)
        )
      );
      for (const id of named) {
        assert.ok(roster.has(id), `${mission.id}: cadre "${id}" is in no spending mission's party`);
      }
    }
  });

  it('lends the array from the player, since that is the only slot an aura grants to', () => {
    // Only where a mission authors one: an absent arrayTag is the silence
    // ledger switched off (types.ts), not an array that failed to be placed.
    for (const mission of MISSIONS) {
      if (mission.arrayTag === undefined) continue;
      const owner = mission.parties.find((party) =>
        (party.structures ?? []).some((structure) => structure.tag === mission.arrayTag)
      );
      assert.ok(owner !== undefined, `${mission.id}: arrayTag "${mission.arrayTag}" is not placed`);
      assert.equal(owner.slot, mission.playerSlot, `${mission.id}: the array is not the player's`);
    }
  });
});

describe('a mission is seated in water the map actually has', () => {
  it('opens each launch on the player’s own force, and not on another mission’s (#2605)', () => {
    // docs/world-map.md §7.6. A launch's travel ends on the map's spawn, and four missions play on
    // a map whose spawn is another's: none of the player's hulls was in the first frame. A mission
    // that is not placed in the world has no travel, and opens on the force itself.
    for (const mission of MISSIONS) {
      const { musterAt } = missionHeaderById(mission.id)!;
      if (worldRegionForMission(mission.id) === undefined) {
        assert.equal(musterAt, undefined, `${mission.id} has no travel to end anywhere`);
        continue;
      }
      const map = missionMapById(mission.mapId)!;
      const hulls = mission.parties
        .filter((party) => party.slot === mission.playerSlot)
        .flatMap((party) => party.units);
      const middle = {
        x: hulls.reduce((sum, { x }) => sum + x, 0) / hulls.length,
        y: hulls.reduce((sum, { y }) => sum + y, 0) / hulls.length,
      };
      const offM = (at: { x: number; y: number }) => Math.hypot(at.x - middle.x, at.y - middle.y);
      const spawn = map.spawns[0]!;
      if (musterAt === undefined) {
        assert.ok(offM(spawn) <= 500, `${mission.id} opens ${offM(spawn)} m off`);
        continue;
      }
      assert.ok(offM(spawn) > 500, `${mission.id} says where its spawn already does`);
      // And the hulls its first order names are on the screen, clear of the panels at its sides. The
      // middle of The Second Seeding's three places was two scouts and dark water (#2610).
      const { predicate } = mission.objectives.find((row) => row.revealAtTick === undefined)!;
      const takers = (mission.soundings ?? []).map(({ tag }) => tag);
      const byRole = 'role' in predicate && predicate.role !== undefined;
      const named = hulls.filter(({ tag, role }) =>
        predicate.kind === 'sound' ? takers.includes(tag) : !byRole || role === predicate.role
      );
      const shown = named.filter(
        ({ x, y }) => Math.abs(x - musterAt.x) <= 700 && Math.abs(y - musterAt.y) <= 450
      );
      assert.ok(named.length > 0, `${mission.id}: its first order names nobody`);
      assert.ok(
        shown.length * 3 >= named.length * 2,
        `${mission.id} shows ${shown.length} of the ${named.length} its first order names`
      );
    }
  });

  it('places every authored hull and structure inside its own map', () => {
    for (const mission of MISSIONS) {
      const map = missionMapById(mission.mapId)!;
      for (const { thing } of seated(mission)) {
        assert.ok(
          thing.x >= 0 && thing.x <= map.widthM && thing.y >= 0 && thing.y <= map.heightM,
          `${mission.id}: ${thing.tag} at ${thing.x},${thing.y} is off the map`
        );
      }
      for (const marker of mission.markers) {
        assert.ok(
          marker.x >= 0 && marker.x <= map.widthM && marker.y >= 0 && marker.y <= map.heightM,
          `${mission.id}: marker ${marker.id} is off the map`
        );
      }
      for (const beat of mission.beats) {
        if (beat.kind !== 'move') continue;
        assert.ok(
          beat.x >= 0 && beat.x <= map.widthM && beat.y >= 0 && beat.y <= map.heightM,
          `${mission.id}: a beat sends ${beat.tag} to ${beat.x},${beat.y}, off the map`
        );
      }
    }
  });

  it('seats every hull at a depth the ground there admits', () => {
    // `admits` and not `floorAt`, for the reason terrain.ts gives: the Service
    // Lock is roofed, so "is this deep enough" is the wrong question and would
    // pass a hull authored inside the roof. A hull placed in rock does not
    // error — it spawns, and then cannot move, because `resolveStep` refuses
    // every step out of ground that does not admit it. Silent, and fatal to a
    // tender that has to reach the Concourse.
    for (const mission of MISSIONS) {
      const terrain = terrainFor(missionMapById(mission.mapId)!);
      for (const { thing } of seated(mission)) {
        assert.ok(
          terrain.admits(thing.x, thing.y, thing.depthM),
          `${mission.id}: ${thing.tag} sits at ${thing.depthM}m over ground whose floor is ` +
            `${terrain.floorAt(thing.x, thing.y)}m and whose ceiling is ` +
            `${terrain.ceilingAt(thing.x, thing.y)}m`
        );
      }
      for (const beat of mission.beats) {
        if (beat.kind !== 'creature' || beat.spawnAt === undefined) continue;
        assert.ok(
          terrain.admits(beat.spawnAt.x, beat.spawnAt.y, beat.spawnAt.depthM),
          `${mission.id}: ${beat.tag} is spawned into ground that does not admit it`
        );
      }
    }
  });

  it('places every ambient animal inside a band the bestiary documents for it on that map', () => {
    // docs/bestiary.md §4's table is "literally true of every animal the
    // Drift owns on every shipped map", and a mission literal is the one
    // place that could quietly make it false: a hunter placed below its band
    // is a beat (§4, "the band is where the Drift lives, not where a beat may
    // send it"), but a shoal or a cluster never pursues, so where it is
    // placed is where it *lives*. A map may re-home an ambient species, and
    // only to a band the doc names for it.
    const ambient = [FaunaSpecies.Lampfry, FaunaSpecies.Tetherjelly];
    for (const mission of MISSIONS) {
      const map = missionMapById(mission.mapId)!;
      for (const [key, band] of Object.entries(map.ambientBands ?? {})) {
        const species = Number(key) as FaunaSpecies;
        assert.ok(
          ambientBandsFor(species).some(
            (documented) =>
              documented.workingDepthM === band.workingDepthM &&
              documented.seedSpreadM === band.seedSpreadM
          ),
          `${map.id} re-homes ${faunaStatsFor(species).name} to ${band.workingDepthM} m, ` +
            'a band docs/bestiary.md §4 does not document for it'
        );
      }
      for (const beat of mission.beats) {
        if (beat.kind !== 'creature' || beat.spawnAt === undefined) continue;
        if (beat.species === undefined || !ambient.includes(beat.species)) continue;
        const stats = faunaStatsFor(beat.species);
        const band = map.ambientBands?.[beat.species] ?? {
          workingDepthM: stats.workingDepthM,
          seedSpreadM: stats.seedSpreadM,
        };
        assert.ok(
          Math.abs(beat.spawnAt.depthM - band.workingDepthM) <= band.seedSpreadM,
          `${mission.id}: ${beat.tag} is a ${stats.name} placed at ${beat.spawnAt.depthM} m, ` +
            `outside the ${band.workingDepthM} ±${band.seedSpreadM} m band it rests in on ${map.id}`
        );
      }
    }
  });
});

describe('the beat schedule', () => {
  it('is authored in ascending order, because the runtime walks it with a cursor', () => {
    // `fireDueBeats` advances a cursor while `beats[cursor].atTick <= tick`, so
    // a beat authored earlier than the one above it is never fired at all — and
    // nothing says so. The transit would simply not happen, and the mission
    // would play as a quiet twenty minutes with an epilogue on the end.
    for (const mission of MISSIONS) {
      for (let i = 1; i < mission.beats.length; i++) {
        const previous = mission.beats[i - 1]!;
        const beat = mission.beats[i]!;
        assert.ok(
          beat.atTick >= previous.atTick,
          `${mission.id}: beat ${i} (${beat.kind}) is at ${beat.atTick}, behind ${previous.atTick}`
        );
      }
      assert.ok(
        mission.beats.every((beat) => beat.atTick >= 0),
        `${mission.id}: a beat is authored before the match starts`
      );
    }
  });

  it('names only things the mission actually placed', () => {
    // The one exception is a creature, which a beat spawns rather than seats —
    // so the first beat naming a creature tag has to carry the species and the
    // spawn point, or it addresses nothing and the colossus never arrives.
    for (const mission of MISSIONS) {
      const placed = authoredTags(mission);
      const spawnedByBeat = new Set<string>();
      for (const beat of mission.beats) {
        if (beat.kind === 'creature') {
          if (placed.has(beat.tag) || spawnedByBeat.has(beat.tag)) continue;
          assert.ok(
            beat.spawnAt !== undefined && beat.species !== undefined,
            `${mission.id}: the first beat for "${beat.tag}" neither places it nor spawns it`
          );
          spawnedByBeat.add(beat.tag);
          continue;
        }
        if (beat.kind === 'objective') {
          assert.ok(
            mission.objectives.some((objective) => objective.id === beat.id),
            `${mission.id}: a beat sets objective "${beat.id}", which is not authored`
          );
          continue;
        }
        if (beat.kind === 'ground') {
          // A ground beat names a region rather than a hull, and a region the
          // map does not have would silently do nothing at runtime — the
          // arch would simply never fall, and the mission would still finish.
          assert.ok(
            mission.regions.some((region) => region.id === beat.region),
            `${mission.id}: a ground beat names region "${beat.region}", which is not authored`
          );
          assert.ok(
            beat.floorM !== undefined || beat.ceilingM !== undefined || beat.biome !== undefined,
            `${mission.id}: a ground beat on "${beat.region}" writes neither ground nor biome`
          );
          continue;
        }
        if (beat.kind === 'strike') {
          // A strike names a role and a region rather than a hull, and a
          // misspelt either strikes nothing: the count is read as if the
          // closure never happened, and nothing on screen says so (#1281).
          assert.ok(
            mission.regions.some((region) => region.id === beat.region),
            `${mission.id}: a strike beat names region "${beat.region}", which is not authored`
          );
          assert.ok(
            mission.parties
              .filter((party) => party.slot === mission.playerSlot)
              .some((party) => party.units.some((unit) => unit.role === beat.role)),
            `${mission.id}: a strike beat names role "${beat.role}", which no player hull fills`
          );
          continue;
        }
        if (beat.kind === 'bell') {
          // A bell belongs to a row, and one named wrong would ring nothing.
          assert.ok(
            mission.walk?.rows.some((row) => row.id === beat.row),
            `${mission.id}: a bell beat names row "${beat.row}", which its walk has not got`
          );
          continue;
        }
        if (beat.kind === 'resolve' || beat.kind === 'say') continue;
        // And the ground is nobody: it complains from nowhere (types.ts, `complaint`).
        if (beat.kind === 'complaint') continue;
        assert.ok(
          placed.has(beat.tag) || spawnedByBeat.has(beat.tag),
          `${mission.id}: a ${beat.kind} beat names "${beat.tag}", which nothing places`
        );
      }
    }
  });

  it('walks every transit along legs that are on the map and take time', () => {
    // A transit is re-asserted every pass to where its route says the hull
    // should be *now*, so a leg of zero ticks is a division the runtime
    // guards and a point off the map is a hull ordered into the clamp — and
    // neither fails loudly. A route is also the only beat whose tag names a
    // hull that must be *scripted*: the player's own hulls are the player's
    // to order, and a mission walking one would be the format taking a
    // command away without a lock to say so.
    for (const mission of MISSIONS) {
      const map = missionMapById(mission.mapId)!;
      const scripted = new Set(
        mission.parties
          .filter((party) => party.slot !== mission.playerSlot)
          .flatMap((party) => party.units.map((unit) => unit.tag))
      );
      const transits = [...mission.beats, ...(mission.conditionalBeats ?? [])].filter(
        (beat) => beat.kind === 'transit'
      );
      for (const beat of transits) {
        if (beat.kind !== 'transit') continue;
        assert.ok(
          scripted.has(beat.tag),
          `${mission.id}: a transit walks "${beat.tag}", a hull the player commands`
        );
        assert.ok(beat.legs.length > 0, `${mission.id}: a transit for "${beat.tag}" with no legs`);
        for (const leg of beat.legs) {
          assert.ok(leg.ticks > 0, `${mission.id}: a leg of "${beat.tag}" takes no time`);
          assert.ok(
            leg.x >= 0 && leg.x <= map.widthM && leg.y >= 0 && leg.y <= map.heightM,
            `${mission.id}: a leg of "${beat.tag}" leaves the map at (${leg.x}, ${leg.y})`
          );
        }
      }
    }
  });

  it('releases only hulls that are actually held', () => {
    // A release beat for a tag with no `releaseTick` is a no-op that reads like
    // a rule; a held hull with no release beat never moves at all.
    for (const mission of MISSIONS) {
      const held = new Set(
        mission.parties.flatMap((party) =>
          party.units.filter((unit) => unit.releaseTick !== undefined).map((unit) => unit.tag)
        )
      );
      const released = new Set(
        mission.beats.filter((beat) => beat.kind === 'release').map((beat) => beat.tag)
      );
      assert.deepEqual(
        [...held].sort(),
        [...released].sort(),
        `${mission.id}: the held hulls and the release beats disagree`
      );
      for (const party of mission.parties) {
        for (const unit of party.units) {
          if (unit.releaseTick === undefined) continue;
          const beat = mission.beats.find(
            (candidate) => candidate.kind === 'release' && candidate.tag === unit.tag
          );
          assert.equal(
            beat?.atTick,
            unit.releaseTick,
            `${mission.id}: ${unit.tag} is held to ${unit.releaseTick} and released elsewhere`
          );
        }
      }
    }
  });
});

describe('docs/campaign.md §10, over every mission there will ever be', () => {
  it('gives the player at least sixty seconds of something audible before it closes', () => {
    // §10: "No mission fails on a timer alone; every failure state is something
    // the player can hear coming for at least sixty seconds." A prose rule of
    // this shape has exactly one enforceable reading — the gap between the last
    // loud beat and the beat that ends the mission — and this is it. Sorrowgate
    // pays it five and a half times over, with the second calling voice at
    // 14:30 against a resolve at 20:00, and §8 says why: ninety seconds of
    // warning against a sixty-second requirement, delivered twice.
    for (const mission of MISSIONS) {
      const resolve = mission.beats.find((beat) => beat.kind === 'resolve');
      assert.ok(resolve !== undefined, `${mission.id}: nothing ever closes the mission`);
      // A close marked as a conclusion is exempt — §10's rule is about
      // *failure* being audible, and docs/mission-tend.md §8 states the
      // carve-out in full: "a mission whose only threat is a ledger has no
      // failure to make audible — it has outcomes". The tide's end is a
      // conclusion, not a timer (docs/glossary.md, Mission Outcome).
      if (resolve.kind === 'resolve' && resolve.conclusion === true) continue;
      const loud = mission.beats.filter((beat) => beat.kind === 'creature' && beat.loud);
      assert.ok(loud.length > 0, `${mission.id}: the close is a timer and nothing else`);
      const last = loud[loud.length - 1]!;
      const leadS = (resolve.atTick - last.atTick) / SIM.TICK_HZ;
      assert.ok(
        leadS >= MISSION.FAILURE_TELEGRAPH_S,
        `${mission.id}: ${leadS.toFixed(0)}s between the last loud beat and the close, ` +
          `against §10's ${MISSION.FAILURE_TELEGRAPH_S}s`
      );
    }
  });

  it('has ground that complains do it for sixty seconds, and only ever get worse (#2232)', () => {
    // A warning that starts inside the last minute, or eases off before the close,
    // is not the one §10 asks for. That it is sent at these ticks is each
    // mission's own run to show (`missionRuntime`, `missionAssetRecovery`).
    const complaining = MISSIONS.filter((m) => m.beats.some((b) => b.kind === 'complaint'));
    assert.deepEqual(
      complaining.map((mission) => mission.id).sort(),
      [LEDGER_ASSET_RECOVERY.id, PROLOGUE_SORROWGATE.id].sort()
    );
    for (const mission of complaining) {
      const beats = mission.beats.flatMap((beat) => (beat.kind === 'complaint' ? [beat] : []));
      const resolve = mission.beats.find((beat) => beat.kind === 'resolve')!;
      const leadS = (resolve.atTick - beats[0]!.atTick) / SIM.TICK_HZ;
      assert.ok(leadS >= MISSION.FAILURE_TELEGRAPH_S, `${mission.id}: ${leadS}s of it`);
      assert.deepEqual(
        beats.map((beat) => beat.level),
        [1, 2, 3],
        `${mission.id}: the ground does not climb one level at a time`
      );
      // The muted player's half, from the document like every plain line (§12).
      const doc = readFileSync(new URL(`../../../${mission.doc}`, import.meta.url), 'utf8');
      const closes = `T+${resolve.atTick / SIM.TICK_HZ / 60}:00`;
      for (const { text } of beats) {
        assert.ok(doc.includes(text), `${mission.id}: "${text}" is not in ${mission.doc}`);
        assert.ok(text.includes(closes), `${mission.id}: "${text}" does not say ${closes}`);
        assert.ok(text.length <= 160, `${mission.id}: a ${text.length}-character line`);
      }
    }
  });

  it('closes inside the length band its own header advertises', () => {
    // The header's band is public and the resolve beat is not, so these two are
    // free to drift apart — and a twenty-minute mission listed as twelve is a
    // promise broken on the entry that offered it.
    for (const mission of MISSIONS) {
      const resolve = mission.beats.find((beat) => beat.kind === 'resolve')!;
      const closesAtS = resolve.atTick / SIM.TICK_HZ;
      const [low, high] = mission.lengthBandS;
      assert.ok(
        closesAtS >= low && closesAtS <= high,
        `${mission.id}: closes at ${closesAtS}s, outside its advertised ${low}–${high}s`
      );
    }
  });

  it('reveals nothing before the beat that hands it over', () => {
    // An objective the player has not been given is an absence rather than a
    // status (`types.ts`), so a reveal without a beat behind it is a rule the
    // court states before the thing it is about has happened — Tender Two's
    // reading names a gate that is still shut.
    for (const mission of MISSIONS) {
      for (const objective of mission.objectives) {
        // Or the row that brings it, and somebody saying so as that one is met: the way home comes
        // with the recall (docs/mission-aptitude.md §5, #2649).
        if (objective.revealedBy !== undefined) {
          const by = mission.objectives.find(({ id }) => id === objective.revealedBy);
          assert.ok(
            by !== undefined,
            `${mission.id}: "${objective.id}" waits for a row it has not`
          );
          assert.ok(
            by.standing !== true && by.counted !== true && !isStanding(by.predicate),
            `${mission.id}: "${objective.id}" would come and go with "${by.id}"`
          );
          assert.ok(
            (mission.conditionalBeats ?? []).some(
              (beat) => beat.kind === 'say' && isDeepStrictEqual(beat.when, by.predicate)
            ),
            `${mission.id}: "${objective.id}" appears with "${by.id}", and nobody says why`
          );
        }
        if (objective.revealAtTick === undefined) continue;
        assert.ok(
          mission.beats.some((beat) => beat.atTick === objective.revealAtTick),
          `${mission.id}: "${objective.id}" appears at ${objective.revealAtTick} with no beat there`
        );
      }
    }
  });
});

describe('the objectives', () => {
  it('names a region and a marker that exist', () => {
    // `progressOf` answers `0 of n` for a region it cannot resolve, which is
    // indistinguishable from an objective the player has not achieved yet: an
    // extract objective pointed at a misspelt region reads as a mission being
    // failed rather than as a mission that is broken.
    for (const mission of MISSIONS) {
      const regions = new Set(mission.regions.map((region) => region.id));
      const markers = new Set(mission.markers.map((marker) => marker.id));
      for (const objective of mission.objectives) {
        if (objective.predicate.kind === 'extract') {
          assert.ok(
            regions.has(objective.predicate.region),
            `${mission.id}: "${objective.id}" extracts to region ` +
              `"${objective.predicate.region}", which is not authored`
          );
        }
        if (objective.markerId !== undefined) {
          assert.ok(
            markers.has(objective.markerId),
            `${mission.id}: "${objective.id}" points at marker "${objective.markerId}"`
          );
        }
        for (const via of waysOf(objective)) {
          assert.ok(markers.has(via), `${mission.id}: "${objective.id}" goes by marker "${via}"`);
        }
        assert.ok(objective.text.trim().length > 0, `${mission.id}: "${objective.id}" is unnamed`);
      }
      const ids = mission.objectives.map((objective) => objective.id);
      assert.equal(new Set(ids).size, ids.length, `${mission.id}: duplicate objective id`);
    }
  });

  it('names a marker for the chart with a place, not a sentence', () => {
    // docs/ui-ux.md §10.5 (#1611): a marker's `name` is printed on the chart
    // with its ring, so it is the place — *The arch* — and never `label`'s
    // sentence, which would lie across the water it is about. Short, one
    // clause, and different from the label it sits beside. Every marker has
    // one since #1617: an unnamed marker is a camera jump the chart never
    // draws, so a newcomer sent there has nothing on screen to find.
    let named = 0;
    for (const mission of MISSIONS) {
      for (const marker of mission.markers) {
        assert.ok(marker.name !== undefined, `${mission.id}: marker "${marker.id}" has no name`);
        named++;
        const where = `${mission.id}: marker "${marker.id}" is named "${marker.name}"`;
        assert.ok(marker.name.trim() === marker.name && marker.name.length > 0, where);
        assert.ok(marker.name.length <= 24, `${where}, too long to sit on the chart`);
        assert.ok(!/[.,;:!?]/.test(marker.name), `${where}, which is a sentence`);
        assert.notEqual(marker.name, marker.label, `${where}, which is its label`);
      }
    }
    assert.ok(named > 0, 'no mission names a marker, so this asserted nothing');
  });

  it('glosses a rule in the player’s own terms and names nobody else’s hulls', () => {
    // docs/ui-ux.md §10.5's gloss rule, over every mission there will ever be.
    //
    // The structural half of the anti-reveal rule — that a gloss on the wire is
    // one the literal authored, never assembled — is held by
    // `objectiveGloss.test.ts` against a running mission. This is the authoring
    // half, and it catches the one way a fixed string can still say too much:
    // an author writing another party's hull into it. A gloss is the plain
    // layer, and the plain layer is about the player's own force.
    //
    // What this holds, and what it does not — stated here because a gate whose
    // reach is overestimated is worse than one nobody has. It bans proper nouns
    // belonging to somebody else's force, which is the reveal an author writes
    // by accident. Two things it cannot do, both established by breaking it:
    //
    // It cannot bound prose. `Three other delegations hold the east and the
    // west` passes, names nobody, and gives away a count and two bearings.
    //
    // And it cannot ban a navy the player's own party also flies. Sorrowgate
    // seats a Commune delegation in the water beside a Commune player, so
    // `NAVY[Pelagia]` is not in `foreign` and `the Commune delegation to the
    // west` passes — banning it would ban the player's own navy, which §10.5
    // explicitly permits a gloss to name.
    //
    // §10.5's "never a count of anything hostile" is a review rule,
    // `docs/invariants.md` row 24 is scoped to what is here and names that
    // exception, and neither should be read as the other.
    //
    // The key check is §10.5's last clause and it is here because #722 is what
    // taught it: the held harvester's hint line named `V throttle` to a touch
    // player who has no keyboard, and "naming a key the player cannot press is
    // the same lie as hiding one that works". This panel is read on both kinds
    // of device and knows about neither, so a gloss points at what is on
    // screen and §7's affordances carry their own bindings.
    // Exactly §10.5's clause — "it names no key" — and no wider. `click` and
    // `tap` are pointer verbs rather than keys, and `clicks` is a *sound* in
    // this setting: a gloss saying a player will hear a Sounder's clicks would
    // be refused by a gate whose message quotes a rule about keyboards.
    const KEY_WORDS = /\b(press|presses|pressing|key|keys|keyboard)\b/i;
    for (const mission of MISSIONS) {
      // What an author would actually write, not what the literal happens to
      // key on — and this sweep has been wrong in both directions, so both are
      // written down. Checking authored *tags* alone let `Underwriter Sela
      // Drenn … with a Cruiser and two Corvettes` through every gate in the
      // tree; then banning every foreign hull's whole display name banned
      // `Light Scout`, which is what the player's own four hulls *are*, and
      // §10.5 says in terms that a gloss may name the player's own hulls.
      //
      // So: proper nouns nobody else's force owns. Tags, speakers, the other
      // navies' names and the species a beat puts in the water are absolute.
      // Hull and structure kinds are banned by their *words*, minus every word
      // that appears in a kind the player's own party also fields — which bans
      // Cruiser, Corvette, Abyssal and Submersible while leaving scout,
      // harvester and tender to a gloss that is talking about the player's own.
      const mine = new Set<string>();
      const ours = mission.parties.filter((party) => party.slot === mission.playerSlot);
      for (const party of ours) {
        for (const unit of party.units) {
          for (const word of words(statsFor(unit.kind).name)) mine.add(word);
          // And the name the card prints for it (§9, #1886): *the Voice* is
          // the player's Cruiser, whoever else speaks with the word.
          for (const word of words(callsignOf(unit) ?? '')) mine.add(word);
        }
        for (const structure of party.structures ?? []) {
          for (const word of words(structureStatsFor(structure.kind).name)) mine.add(word);
        }
      }
      const myFactions = new Set(ours.map((party) => party.faction));

      const foreign = new Set<string>();
      for (const party of mission.parties) {
        if (party.slot === mission.playerSlot) continue;
        if (!myFactions.has(party.faction)) foreign.add(NAVY[party.faction]);
        for (const unit of party.units) {
          foreign.add(unit.tag);
          for (const word of words(statsFor(unit.kind).name)) {
            if (!mine.has(word)) foreign.add(word);
          }
        }
        for (const structure of party.structures ?? []) {
          foreign.add(structure.tag);
          for (const word of words(structureStatsFor(structure.kind).name)) {
            if (!mine.has(word)) foreign.add(word);
          }
        }
        for (const emitter of party.emitters ?? []) foreign.add(emitter.tag);
      }
      // Everybody the mission gives a voice to, and everything it puts in the
      // water. A gloss is the plain layer — it describes the player's own force
      // and quotes nobody. Split into words as well as kept whole, because an
      // author writes "Drenn", not "Underwriter Sela Drenn".
      //
      // **Capitalised words only, and `mine` subtracted here too.** A speaker is
      // a free-text label rather than a name: the catalogue carries `The record,
      // read from the stalls` and `Voice of the reconnaissance, for the Order`,
      // so taking every long word banned `from`, `read`, `order` and `voice`
      // outright. And `First Cantor Vehl Ossary` put `Cantor` in the set for the
      // four missions whose *player* fields a Cantor — the `Light Scout` failure
      // over again, on the path where the subtraction had not been applied.
      for (const beat of mission.beats) {
        if (beat.kind === 'say') {
          foreign.add(beat.speaker);
          for (const word of words(beat.speaker)) {
            if (/^[A-Z]/.test(word) && !mine.has(word)) foreign.add(word);
          }
        }
        if (beat.kind === 'creature' && beat.species !== undefined) {
          for (const word of words(faunaStatsFor(beat.species).name)) {
            if (!mine.has(word)) foreign.add(word);
          }
        }
      }

      // A place the row's own ring is printed with is no reveal, whoever it is
      // named after: the chart shows that name while the row is open.
      // *Teel's landing* carries a speaker's name, and §10.5 has the gloss name
      // the place by its marker's name (#1922), so the sweep reads a gloss with
      // its own row's marker names cut out. The whole name only, and only the
      // row's: `Teel` anywhere else is still refused, and a marker another row
      // ships, or no row has revealed yet, excuses nothing here.
      const names = new Map(mission.markers.map((marker) => [marker.id, marker.name]));

      for (const objective of rowsOf(mission)) {
        const places = [objective.markerId, objective.viaMarkerId]
          .map((id) => (id === undefined ? undefined : names.get(id)))
          .filter((name): name is string => name !== undefined)
          .map((name) => new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'));
        for (const gloss of everyGloss(mission, objective)) {
          const swept = places.reduce((text, place) => text.replace(place, ' '), gloss);
          assert.equal(
            gloss.trim(),
            gloss,
            `${mission.id}: "${objective.id}" glosses with untrimmed whitespace`
          );
          assert.ok(
            gloss.length > 0,
            `${mission.id}: "${objective.id}" carries an empty gloss, which announces nothing`
          );
          assert.notEqual(
            gloss,
            objective.text,
            `${mission.id}: "${objective.id}" glosses itself, so the row says one thing twice`
          );
          // On a word boundary, never a substring. `Light` is foreign in
          // First Arrival, where another party fields Light Scouts, and an
          // `includes` refused the word **flight** — which is the one word the
          // court uses for the player's own four hulls.
          for (const name of foreign) {
            assert.equal(
              atWordBoundary(name).test(swept),
              false,
              `${mission.id}: "${objective.id}" glosses with "${name}", which is not the ` +
                `player's — §10.5: never a contact the player has not detected`
            );
          }
          const named = KEY_WORDS.exec(gloss);
          assert.equal(
            named,
            null,
            `${mission.id}: "${objective.id}" glosses with "${named?.[0]}" — §10.5: a gloss ` +
              `names no key, because the same panel is read without a keyboard`
          );
        }
        // A debt gloss with no debt reading is a sentence that can never be
        // shown.
        if (objective.debtGloss !== undefined) {
          assert.ok(
            objective.debtText !== undefined,
            `${mission.id}: "${objective.id}" glosses a debt reading it does not author`
          );
        }
        // And the converse, which is what makes invariants row 24 true as
        // written rather than true of one case. `glossFor` pairs a gloss to
        // `debtText` by a field of its own and to `states` by an optional one,
        // so an objective that authors a gloss *and* such a reading without its
        // pair would show the base sentence explaining the rule underneath a
        // different sentence stating it — the two halves of the row describing
        // different states, which is the whole thing the pairing prevents.
        // Adding the paired field is a two-line change; shipping the mismatch
        // is silent, so the gate is here. The walk's readings and a hold's are
        // typed with both (`RowReading`), which leaves nothing to forget.
        if (everyGloss(mission, objective).length > 0) {
          // Every alternate reading a glossed objective authors needs its own
          // gloss, `debtText` included — this one is the near miss, because
          // `glossFor` *does* have a debt branch and would still fall back to
          // the base sentence for an objective that authored the reading and
          // not the gloss, which is the mismatch one field over.
          if (objective.debtText !== undefined) {
            assert.ok(
              objective.debtGloss !== undefined,
              `${mission.id}: "${objective.id}" is glossed and authors a debt reading with ` +
                `no gloss of its own, so the row would explain the ceiling while stating the debt`
            );
          }
          for (const state of objective.states ?? []) {
            assert.ok(
              state.gloss !== undefined,
              `${mission.id}: "${objective.id}" is glossed and authors the \`states\` reading ` +
                `"${state.text}" with no gloss of its own`
            );
          }
        }
      }
    }
  });

  it('names every marker it authors from at least one objective', () => {
    // The other half of the rule above, and the half `projectMissionView`
    // depends on. A marker ships to the client only while an objective naming
    // it is revealed — that is how the Upper Concourse stays off the wire
    // until the court opens the gate — so a marker no objective ever names is
    // not merely untidy, it is authored and then never sent. Caught here,
    // where the author is looking, rather than in a playthrough where the
    // symptom is a marker that silently does not exist.
    for (const mission of MISSIONS) {
      const named = new Set(
        mission.objectives
          .flatMap((objective) => [objective.markerId, ...waysOf(objective)])
          .filter((id): id is string => id !== undefined)
      );
      // A walk row names one too, and ships it while that row is the live one
      // (`projectMissionView`). The rule the test is enforcing is "authored and
      // then never sent", and a row marker is sent — one at a time, which is
      // the point: an objective's single `markerId` cannot follow a circuit
      // that moves.
      for (const row of mission.walk?.rows ?? []) {
        if (row.markerId !== undefined) named.add(row.markerId);
      }
      // And a sounding, which ships its own while it is still to be taken (#2581).
      for (const sounding of mission.soundings ?? []) {
        if (sounding.markerId !== undefined) named.add(sounding.markerId);
      }
      for (const marker of mission.markers) {
        assert.ok(
          named.has(marker.id),
          `${mission.id}: marker "${marker.id}" is authored and no objective names it, ` +
            `so it would never reach the client`
        );
      }
    }
  });

  it('rings a sounding where it is taken, and names it in the order to take it (#2581)', () => {
    // docs/ui-ux.md §10.5. Prospect's writ said six faces were charted, and the chart showed
    // none. A ring that is not the reach itself would send a hull to hold where nothing counts,
    // and one the gloss never mentions is a mark nobody was told about.
    let ringed = 0;
    for (const mission of MISSIONS) {
      for (const sounding of mission.soundings ?? []) {
        if (sounding.markerId === undefined) continue;
        ringed++;
        const at = `${mission.id}: "${sounding.id}"`;
        const marker = mission.markers.find((candidate) => candidate.id === sounding.markerId);
        assert.ok(marker !== undefined, `${at} is ringed by a marker nobody authored`);
        if (isStand(marker, sounding)) {
          // Where to lie and not what is sounded (docs/mission-nineteen.md §6, #2668): the order
          // given there has to end in reach of it, with the bow on it.
          const hull = { x: marker.x, y: marker.y, holds: false };
          const [out, rest] = standApproach(sounding, marker, hull).slice(-2);
          assert.ok(out !== undefined && rest !== undefined, at);
          const bow = Math.atan2(rest.y - out.y, rest.x - out.x);
          const depthM = sounding.depthM ?? 0;
          assert.ok(
            soundingHolds(sounding, bow, rest.x, rest.y, depthM),
            `${at} is out of reach of its stand`
          );
        } else {
          assert.equal(marker.radiusM, sounding.radiusM, `${at} is ringed at another reach`);
        }
        // By the row that counts it, or by the reading of it that is that one's turn: Aptitude's
        // six are sent to in three lines (docs/mission-aptitude.md §12, #2649).
        const orders = mission.objectives
          .filter((row) => row.predicate.kind === 'sound')
          .flatMap((row) => [row.gloss, ...(row.states ?? []).map(({ gloss }) => gloss)]);
        // One sentence carries six names and not nineteen: past that it says that there are rings,
        // and the hint names each hull's own (`tonePlaces.ts`).
        const many = mission.soundings!.filter(({ markerId }) => markerId !== undefined).length > 6;
        const said = (gloss = '') =>
          (many && /\brings\b/.test(gloss)) ||
          marker.name!.split(' ').some((word) => !/^the$/i.test(word) && gloss.includes(word));
        assert.ok(
          orders.some(said),
          `${at} is ringed as "${marker.name}" and the order never says so`
        );
      }
    }
    assert.ok(ringed > 0, 'the control: some mission rings its soundings');
  });

  it('counts tones by names the mission has, and says what a beat has closed (#2649)', () => {
    // docs/mission-aptitude.md §5, §8. The recall had two lines and a move, and no row heard of it:
    // ignoring it read *In tune*. A name nobody authored would hold a count open for good.
    let [named, closed] = [0, 0];
    for (const mission of MISSIONS) {
      const sounds = new Set((mission.soundings ?? []).map(({ id }) => id));
      const asked = [
        ...rowsOf(mission).flatMap((row) => [
          row.predicate,
          ...(row.states ?? []).flatMap(({ when, also }) => [when, ...(also ? [also] : [])]),
        ]),
        ...(mission.conditionalBeats ?? []).map(({ when }) => when),
      ];
      for (const predicate of asked) {
        if (predicate.kind !== 'sound') continue;
        const { count, of, including } = predicate;
        for (const id of [...(of ?? []), ...(including === undefined ? [] : [including])]) {
          named++;
          assert.ok(sounds.has(id), `${mission.id}: a count of tones asks for "${id}"`);
        }
        assert.ok(count <= (of?.length ?? sounds.size), `${mission.id}: ${count} tones of fewer`);
      }
      for (const { id, failed, settles } of mission.objectives) {
        const by = (mission.conditionalBeats ?? []).filter(
          (beat) =>
            beat.kind === 'objective' &&
            beat.status === ObjectiveStatus.Failed &&
            beat.id === (settles ?? id)
        );
        if (failed !== undefined) {
          closed++;
          assert.ok(by.length > 0, `${mission.id}: "${id}" has words for a close no beat makes`);
        }
        if (settles === undefined) continue;
        const row = mission.objectives.find((candidate) => candidate.id === id)!;
        assert.ok(
          by.some(({ when }) => isDeepStrictEqual(when, row.predicate)),
          `${mission.id}: "${id}" is not optional, and its end settles nothing`
        );
      }
    }
    assert.ok(named > 0 && closed > 0, 'the control: some mission names its tones and closes them');
  });

  it('lets nobody hear a sound before its own window opens (#2584)', () => {
    // docs/mission-attendance.md §13: "The pattern says what the sound does while it is
    // sounding, the window says when that is." The switch was first thrown on the mission's own
    // pass, which runs after the first Echo pass: thirty-two sounds were heard minutes early, in
    // seven missions, and Item Nine put all nine of its agenda on the chart.
    //
    // Asked of the Echo Layer and not of the contacts, because a sound heard faintly has no place
    // on a contact to know it by. Each later sound is its own entity, whatever else stands there.
    let later = 0;
    for (const mission of MISSIONS) {
      const due = mission.parties
        .flatMap((party) => party.emitters ?? [])
        .filter((emitter) => (emitter.fromTick ?? 0) > SIM.TICK_HZ);
      later += due.length;
      if (due.length === 0) continue;
      const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 5 });
      const inside = match as unknown as {
        echo: { tierFor(slot: number, eid: number): ResolutionTier };
        missionRuntime: { eidOf(world: SimWorld, tag: string): number };
      };
      while (match.world.tick < SIM.TICK_HZ) {
        if (match.update(1000 / SIM.TICK_HZ) === null) continue;
        for (const { tag } of due) {
          const eid = inside.missionRuntime.eidOf(match.world, tag);
          assert.ok(eid !== 0, `${mission.id}: "${tag}" is not in the water`);
          const tier = inside.echo.tierFor(mission.playerSlot, eid);
          assert.equal(tier, ResolutionTier.Silent, `${mission.id}: "${tag}" is heard at 00:00`);
        }
      }
    }
    assert.ok(later > 40, `the control: ${later} sounds in the campaign wait for a window`);
  });

  it('gives a place its own voice, wherever live guns are sent to it (#2567)', () => {
    // docs/ui-ux.md §10.5: a sound has no name of its own, so it draws as a hostile track
    // with a hull to shoot off, and a right click within 160 m of it is an attack. Baffle's
    // yard and Tolerance's breach alarm stood on the very point Orders sends the player to,
    // and "move here" opened fire on the people the writ was for.
    //
    // The rule: a sound of the player's own navy, in reach of a click inside a ring that a
    // mission sends armed hulls to, is named by a marker of that mission's. A mission that
    // locks weapons is exempt, since its right click is a move already.
    const CLICK_REACH_M = 160;
    let named = 0;
    for (const mission of MISSIONS) {
      const own = mission.parties.filter((party) => party.slot === mission.playerSlot);
      const armed = own.some((party) => party.units.some((unit) => unit.armed === true));
      const sounds = mission.parties
        .filter((party) => party.slot !== mission.playerSlot)
        .flatMap((party) =>
          (party.emitters ?? []).map((emitter) => ({ emitter, faction: party.faction }))
        );
      for (const marker of mission.markers) {
        if (marker.sound === undefined) continue;
        named++;
        const voice = sounds.find(({ emitter }) => emitter.tag === marker.sound);
        assert.ok(voice !== undefined, `${mission.id}: "${marker.id}" has a voice nobody authored`);
        assert.equal(
          voice.faction,
          mission.playerFaction,
          `${mission.id}: "${marker.id}" would name another navy's sound a friend`
        );
        // The contact is named the moment it is classified, whatever the panel shows by then,
        // so a place still to be revealed would be given away by its own noise.
        assert.ok(
          mission.objectives.some(
            ({ markerId, revealAtTick, revealedBy }) =>
              markerId === marker.id && revealAtTick === undefined && revealedBy === undefined
          ),
          `${mission.id}: "${marker.id}" could be named by its sound before any order names it`
        );
      }
      if (!armed || mission.locks.some((lock) => lock.ability === 'weapons')) continue;
      const voiced = new Set(mission.markers.map((marker) => marker.sound));
      for (const { emitter, faction } of sounds) {
        if (faction !== mission.playerFaction) continue;
        const ring = mission.markers.find(
          (marker) =>
            Math.hypot(marker.x - emitter.x, marker.y - emitter.y) < marker.radiusM + CLICK_REACH_M
        );
        if (ring === undefined) continue;
        assert.ok(
          voiced.has(emitter.tag),
          `${mission.id}: a click inside "${ring.id}" is an attack on "${emitter.tag}"`
        );
      }
    }
    assert.ok(named > 0, 'the control: some mission names a place by its sound');
  });

  it('says where every load stands, on the hull that works it (#2587)', () => {
    // A load is work a hull does by being somewhere, so nothing on the screen moves while it
    // runs. Each carrier is set down where its load is and the view asked about it: in `loads`,
    // or on the row's own `lift` in the two missions that have words of their own for it. One
    // that no row counts is the mission's to speak of, and the shell would only be guessing.
    let silent = 0;
    for (const mission of MISSIONS) {
      const seats = mission.parties.find((party) => party.slot === mission.playerSlot)!.units;
      for (const lift of mission.lifts ?? []) {
        const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 3 });
        const seat = seats.find((unit) => unit.tag === lift.tag)!;
        const region = mission.regions.find(({ id }) => id === lift.region)!;
        const fromSeat = (u: { x: number; y: number }): number =>
          Math.hypot(u.x - seat.x, u.y - seat.y);
        let carrier = 0;
        for (let tick = 0; tick < SIM.TICK_HZ; tick++) {
          const own = match.update(1000 / SIM.TICK_HZ)?.get(mission.playerSlot);
          carrier ||= [...(own?.units ?? [])].sort((a, b) => fromSeat(a) - fromSeat(b))[0]?.id ?? 0;
          if (carrier === 0) continue;
          Position.x[carrier] = region.x + region.widthM / 2;
          Position.y[carrier] = region.y + region.heightM / 2;
        }
        const view = match.missionView!;
        const row = view.objectives.find((objective) => objective.lift?.callsign === seat.callsign);
        const load = view.loads?.find(
          ({ unitId, doing, done }) =>
            unitId === carrier &&
            doing === (lift.doing ?? 'Loading') &&
            done === (lift.done ?? 'Loaded')
        );
        const phase = (seat.callsign === undefined ? undefined : row?.lift?.phase) ?? load?.phase;
        const loads = mission
          .lifts!.filter(({ tag }) => seats.find((unit) => unit.tag === tag)!.role === seat.role)
          .map(({ id }) => id);
        const counting = mission.objectives.filter(
          ({ predicate }) =>
            predicate.kind === 'extract' &&
            predicate.role === seat.role &&
            predicate.loaded !== undefined
        );
        if (counting.length === 0) {
          silent++;
          assert.equal(load, undefined, `${mission.id}: ${lift.id} is counted by no row`);
          continue;
        }
        if (load !== undefined) {
          // A ring is named only if a hull anywhere in it is on the place.
          const ringed = (name: string, regionId: string): boolean => {
            const at = mission.regions.find(({ id }) => id === regionId)!;
            return mission.markers.some(
              (marker) =>
                marker.name === name &&
                marker.x - marker.radiusM >= at.x &&
                marker.x + marker.radiusM <= at.x + at.widthM &&
                marker.y - marker.radiusM >= at.y &&
                marker.y + marker.radiusM <= at.y + at.heightM
            );
          };
          if (load.at !== undefined) {
            assert.ok(ringed(load.at, lift.region), `${mission.id}: ${lift.id} at ${load.at}`);
          }
          const own = counting.find(({ id }) => id === load.objectiveId)!.predicate;
          assert.ok(own.kind === 'extract');
          if (load.to !== undefined) {
            assert.ok(ringed(load.to, own.region), `${mission.id}: ${lift.id} to ${load.to}`);
          }
          // By the literal and not by who is left: one of two whose other is lost is not alone.
          const named = own.loaded === true ? loads : [own.loaded].flat();
          assert.equal(load.alone ?? false, named.length === 1, `${mission.id}: ${lift.id} alone`);
        }
        assert.ok(
          lift.cutTicks === 0
            ? phase === 'aboard' || phase === 'loaded'
            : phase === 'working' || phase === 'cutting',
          `${mission.id}: ${lift.id} says ${phase ?? 'nothing'}`
        );
      }
    }
    assert.ok(silent > 0, 'the control: some load has no row');
  });

  it('calls a sound by name only where it is the player’s own navy’s, and no marker’s (#2585)', () => {
    // The same wall as the rule above: naming another navy's sound would say whose it is, which
    // its tier does not. And a sound that is a place's voice has its name from the marker.
    let called = 0;
    for (const mission of MISSIONS) {
      const voiced = new Set(mission.markers.map((marker) => marker.sound));
      for (const party of mission.parties) {
        for (const emitter of party.emitters ?? []) {
          if (emitter.called === undefined) continue;
          called++;
          const at = `${mission.id}: "${emitter.tag}"`;
          assert.equal(party.faction, mission.playerFaction, `${at} names another navy's sound`);
          assert.ok(!voiced.has(emitter.tag), `${at} is named twice`);
        }
      }
    }
    assert.ok(called > 0, 'the control: some mission calls its sounds by name');
  });

  it('opens no fire on a sound of the player’s own side, at any tier, in any mission (#2641)', () => {
    // docs/systems-combat.md §4, invariants row 93. A right click on a contact is an attack order, and
    // a mission that sends the player to hear their own side sends them to click on it. The shell
    // turns the click into a move from Classification up (#2567, #2585), and at Bearing it cannot know.
    // An armed hull is set down in hearing of each such sound, sent at it, and watched for half a
    // minute; the control is a sound nobody has named, which is shot.
    const shotAt = (mission: MissionDefinition, emitter: MissionEmitter, awayM: number) => {
      const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 3 });
      const sound = [...defineQuery([StaticEmitter, Position])(match.world)].find(
        (eid) => Position.x[eid] === emitter.x && Position.y[eid] === emitter.y
      )!;
      const armed = [...defineQuery([Weapon, Position, Owner])(match.world)].find(
        (eid) => Owner.slot[eid] === mission.playerSlot && hasComponent(match.world, Unit, eid)
      )!;
      let tier = ResolutionTier.Silent;
      let snapshot: EchoSnapshot | undefined;
      let shown = { x: emitter.x, y: emitter.y };
      const step = (): void => {
        snapshot = match.update(1000 / SIM.TICK_HZ)?.get(mission.playerSlot) ?? snapshot;
      };
      const hp = Health.hp[sound]!;
      for (let tick = 0; tick < 15 * SIM.TICK_HZ && tier < ResolutionTier.Bearing; tick++) {
        // Held there until it hears the sound, beside it and at its depth.
        Position.x[armed] = emitter.x + awayM;
        Position.y[armed] = emitter.y;
        Position.depth[armed] = emitter.depthM;
        step();
        const heard = snapshot?.contacts.find(
          (contact) =>
            contact.tier >= ResolutionTier.Bearing &&
            Math.hypot(contact.x - emitter.x, contact.y - emitter.y) < 300
        );
        if (heard === undefined) continue;
        tier = heard.tier;
        shown = { x: heard.x, y: heard.y };
        match.orderAttackContact(mission.playerSlot, armed, heard.id);
      }
      for (let tick = 0; tick < 30 * SIM.TICK_HZ && match.missionOver === null; tick++) step();
      const apartM = Math.hypot(Position.x[armed]! - shown.x, Position.y[armed]! - shown.y);
      return { tier, lost: hp - Health.hp[sound]!, apartM };
    };
    const tiers = new Set<ResolutionTier>();
    let ordered = 0;
    for (const mission of MISSIONS) {
      if (mission.locks.some(({ ability }) => ability === 'weapons')) continue;
      const voiced = new Set(mission.markers.map(({ sound }) => sound));
      for (const emitter of mission.parties.flatMap(({ emitters }) => emitters ?? [])) {
        if (emitter.called === undefined && !voiced.has(emitter.tag)) continue;
        for (const awayM of [150, 400, 900]) {
          const { tier, lost, apartM } = shotAt(mission, emitter, awayM);
          if (tier < ResolutionTier.Bearing) continue;
          ordered++;
          tiers.add(tier);
          const from = `${mission.id}: "${emitter.tag}" from ${awayM} m`;
          assert.equal(lost, 0, `${from} was shot`);
          // And the other half of the row: it goes to where the sound was shown.
          assert.ok(apartM <= 10, `${from}: the hull ended ${apartM.toFixed(0)} m off it`);
        }
      }
    }
    assert.ok(ordered > 15, `the control: ${ordered} orders were given`);
    assert.ok(tiers.has(ResolutionTier.Bearing) && tiers.has(ResolutionTier.Track), 'at each tier');
    const taps = LEDGER_ASSET_RECOVERY.parties.flatMap(({ emitters }) => emitters ?? [])[0]!;
    assert.ok(shotAt(LEDGER_ASSET_RECOVERY, taps, 150).lost > 0, 'the control: nobody fires');
  });

  it('rings every place a lift sends a hull to load (#1886)', () => {
    // docs/ui-ux.md §10.5: a gloss names the place by its marker's name, and a
    // place with no marker is one the chart never shows. Asset Recovery's face
    // and Tend's gardens were each glossed as "load there" with nothing on the
    // screen there, so a newcomer had a distance to read and no ring to steer
    // at. The rule, over every lift: a marker some objective names has its
    // ring wholly on the region, as Tend's West Lane has at the lane's head, or
    // round the region's centre. A lift whose carrier is seated inside its
    // region already is exempt, because nobody is sent anywhere: Deep Furrow's
    // seed and Second Chord's cache rig on the first pass.
    let ringed = 0;
    for (const mission of MISSIONS) {
      const named = new Set(
        mission.objectives.flatMap((objective) => [objective.markerId, objective.viaMarkerId])
      );
      const seated = mission.parties
        .filter((party) => party.slot === mission.playerSlot)
        .flatMap((party) => party.units);
      for (const lift of mission.lifts ?? []) {
        const region = mission.regions.find((candidate) => candidate.id === lift.region)!;
        const inside = (x: number, y: number) =>
          x >= region.x &&
          x <= region.x + region.widthM &&
          y >= region.y &&
          y <= region.y + region.heightM;
        const carrier = seated.find((unit) => unit.tag === lift.tag);
        if (carrier !== undefined && inside(carrier.x, carrier.y)) continue;
        const cx = region.x + region.widthM / 2;
        const cy = region.y + region.heightM / 2;
        const ring = mission.markers.find(
          ({ id, x, y, radiusM }) =>
            named.has(id) &&
            (Math.hypot(x - cx, y - cy) <= radiusM ||
              (inside(x - radiusM, y - radiusM) && inside(x + radiusM, y + radiusM)))
        );
        assert.ok(
          ring !== undefined,
          `${mission.id}: lift "${lift.id}" loads in "${lift.region}", which no named marker rings`
        );
        ringed++;
      }
    }
    assert.ok(ringed >= 10, `only ${ringed} lifts were checked, so the walk is broken`);
  });

  it('stands each ring #1886 and #1923 placed wholly on the ground it names', () => {
    // A ring is the place the gloss names, so every point of it is that
    // place: a lift's ring lies inside the rectangle a cut runs in (runtime.ts
    // loads a carrier only there), and a wall's ring inside the overhang §11
    // paints under that name. Sampled round the rim, which is where a ring
    // that spills would draw water a hull waits on for nothing.
    const RIM = Array.from({ length: 72 }, (_, i) => (i * Math.PI) / 36);
    const onRim = (marker: { x: number; y: number; radiusM: number }) =>
      RIM.map((a): [number, number] => [
        marker.x + marker.radiusM * Math.cos(a),
        marker.y + marker.radiusM * Math.sin(a),
      ]);
    const markerOf = (missionId: string, markerId: string) =>
      MISSIONS.find((mission) => mission.id === missionId)!.markers.find(
        (marker) => marker.id === markerId
      )!;
    // The lifts' places, against the mission region each lift loads in. Until
    // #1923 the West Lane's and the yard's rings left 14% and 26% of their
    // water outside the rectangle, and the ovens had only the Holdfast's ring,
    // 88% of it somewhere no bread waits.
    for (const [missionId, markerId, regionId] of [
      ['ledger-asset-recovery', 'working-edge', 'face-cut'],
      ['seeding-tend', 'gardens', 'gardens'],
      ['seeding-tend', 'west-lane', 'west-lane'],
      ['seeding-tend', 'ovens', 'ovens'],
      ['ledger-tolerance', 'yard', 'the-yard'],
    ] as const) {
      const mission = MISSIONS.find((candidate) => candidate.id === missionId)!;
      const region = mission.regions.find((candidate) => candidate.id === regionId)!;
      for (const [x, y] of onRim(markerOf(missionId, markerId))) {
        const inside =
          x >= region.x - 1e-6 &&
          x <= region.x + region.widthM + 1e-6 &&
          y >= region.y - 1e-6 &&
          y <= region.y + region.heightM + 1e-6;
        assert.ok(inside, `${missionId}: ${markerId}'s ring leaves ${regionId} at ${x}, ${y}`);
      }
    }
    // The walls, against the map's own painted polygons, found by the name
    // the marker prints: placed from the ground, never from a Hollow (§8).
    const band = ATTENDING_TRENCH_AWAKENING.objectives.find((o) => o.id === 'the-band')!;
    const map = missionMapById(ATTENDING_TRENCH_AWAKENING.mapId)!;
    for (const markerId of [band.markerId!, band.viaMarkerId!]) {
      const marker = markerOf(ATTENDING_TRENCH_AWAKENING.id, markerId);
      const wall = map.regions.find((region) => region.note?.startsWith(`${marker.name} — `));
      assert.ok(wall !== undefined, `no region of ${map.id} is named ${marker.name}`);
      for (const [x, y] of [[marker.x, marker.y], ...onRim(marker)] as [number, number][]) {
        assert.ok(shapeContains(wall, x, y), `${markerId}'s ring leaves its wall at ${x}, ${y}`);
      }
    }
  });

  it("stands every delivery row's own ring wholly inside the region it counts in (#1971)", () => {
    // docs/ui-ux.md §10.5: a row that counts hulls in a region rings that
    // region, inscribed. `extract` counts a hull only `inRegion`, so a ring
    // that spills draws water where a hull parked on its rim is not counted.
    // Until #1971, 40 of 45 such rows did: the Rail Head's r500 round a 1,000
    // by 500 m box left 39% outside, the terraces' r2500 left 75%. #1886,
    // #1918 and #1923 each fixed a case; this holds the property over every
    // mission, with no exception since #1923 gave Rim Deposits' first load
    // row the Staging line as its own ring and the faces as its via marker.
    // The rim is sampled every 5°, which takes in the four points nearest a
    // rectangle's sides, so the check is exact for a rectangle.
    const RIM = Array.from({ length: 72 }, (_, i) => (i * Math.PI) / 36);
    let checked = 0;
    for (const mission of MISSIONS) {
      for (const objective of mission.objectives) {
        const predicate = objective.predicate;
        if (predicate.kind !== 'extract' || objective.markerId === undefined) continue;
        const marker = mission.markers.find((candidate) => candidate.id === objective.markerId)!;
        const region = mission.regions.find((candidate) => candidate.id === predicate.region)!;
        for (const a of RIM) {
          const x = marker.x + marker.radiusM * Math.cos(a);
          const y = marker.y + marker.radiusM * Math.sin(a);
          const inside =
            x >= region.x - 1e-6 &&
            x <= region.x + region.widthM + 1e-6 &&
            y >= region.y - 1e-6 &&
            y <= region.y + region.heightM + 1e-6;
          assert.ok(
            inside,
            `${mission.id}: "${objective.id}" rings ${marker.id} (r ${marker.radiusM}), ` +
              `which leaves ${predicate.region} at ${x.toFixed(0)}, ${y.toFixed(0)}`
          );
        }
        checked++;
      }
    }
    assert.ok(checked >= 40, `only ${checked} delivery rows were checked, so the walk is broken`);
  });

  it('counts a hull sent anywhere inside a counted ring once it has come to rest there (#2595)', () => {
    // docs/ui-ux.md §10.5. Hulls sent to one point push each other off it, by up to 225 m for
    // fourteen of them, and a ring is drawn right up to its region's edge: a column clicked into
    // the lower half of Thin Water's gate lay with six of its ten past the line. Each row's hull
    // lies 240 m out from the point of the rim nearest an edge, sent to lie there and then to
    // the rim, so only where it was sent can tell the two apart.
    let checked = 0;
    for (const mission of MISSIONS) {
      const map = missionMapById(mission.mapId)!;
      const seats = mission.parties.find((party) => party.slot === mission.playerSlot)!.units;
      for (const objective of mission.objectives) {
        const { predicate, markerId, revealAtTick, revealedBy, after } = objective;
        if (predicate.kind !== 'extract' || markerId === undefined) continue;
        if (predicate.loaded !== undefined || revealAtTick !== undefined) continue;
        if (revealedBy !== undefined) continue;
        // Nobody is counted at Convocation's edge until its walk has closed (#2596), nor in a furrow
        // nobody has sown yet (#2610).
        if (after !== undefined || predicate.sown === true) continue;
        const ring = mission.markers.find((marker) => marker.id === markerId)!;
        const region = mission.regions.find(({ id }) => id === predicate.region)!;
        const way = [
          { dx: -1, dy: 0, roomM: ring.x - region.x },
          { dx: 1, dy: 0, roomM: region.x + region.widthM - ring.x },
          { dx: 0, dy: -1, roomM: ring.y - region.y },
          { dx: 0, dy: 1, roomM: region.y + region.heightM - ring.y },
        ]
          .map(({ dx, dy, roomM }) => {
            const rim = {
              x: ring.x + dx * ring.radiusM * 0.95,
              y: ring.y + dy * ring.radiusM * 0.95,
            };
            return { roomM, rim, lies: { x: rim.x + dx * 240, y: rim.y + dy * 240 } };
          })
          .filter(({ lies: { x, y } }) => x > 0 && y > 0 && x < map.widthM && y < map.heightM)
          .sort((p, q) => p.roomM - q.roomM)[0]!;
        if (way.roomM > ring.radiusM + 250) continue;
        const match = new Match(map, { mission, fauna: false, seed: 3 });
        const seat = seats.find(
          (unit) =>
            unit.role === predicate.role &&
            (predicate.callsign === undefined || callsignOf(unit) === predicate.callsign)
        )!;
        const fromSeat = (u: { x: number; y: number }): number =>
          Math.hypot(u.x - seat.x, u.y - seat.y);
        let hull = 0;
        const counted = (to?: { x: number; y: number }): number => {
          for (let tick = 0; tick < SIM.TICK_HZ / 2; tick++) {
            const own = match.update(1000 / SIM.TICK_HZ)?.get(mission.playerSlot);
            hull ||= [...(own?.units ?? [])].sort((p, q) => fromSeat(p) - fromSeat(q))[0]?.id ?? 0;
            if (to === undefined || hull === 0) continue;
            [Position.x[hull], Position.y[hull]] = [way.lies.x, way.lies.y];
            [MoveOrder.x[hull], MoveOrder.y[hull], MoveOrder.active[hull]] = [to.x, to.y, 0];
          }
          // Of a roll's open rows the counter says how many have a hull in place (#2674).
          const rows = match.missionView!.objectives;
          const row = rows.find(({ id }) => id === objective.id)!;
          const shown = row ?? rows.find(({ id }) => id === OPEN_ROLL_ROW_ID)!;
          return shown.status === ObjectiveStatus.Met
            ? predicate.count
            : (shown.progress?.done ?? 0);
        };
        counted();
        const before = counted(way.lies);
        if (before >= predicate.count) continue;
        assert.equal(counted(way.rim), before + 1, `${mission.id}: "${objective.id}"`);
        checked++;
      }
    }
    assert.ok(checked >= 12, `only ${checked} counted rings were checked, so the walk is broken`);
  });

  it('counts the hulls sent to a point a building stands on, at rest by its edge (#2595)', () => {
    // The works' Bastion stands in the ring Standing Wave counts its six in. A move onto it ends at
    // the edge nearest the point, and off the ring's south rim that is past the region's: 0 of 6.
    const mission = MISSIONS.find(({ id }) => id === 'chord-standing-wave')!;
    const row = mission.objectives.find(({ id }) => id === 'the-withdrawal')!;
    const ring = mission.markers.find(({ id }) => id === row.markerId)!;
    const match = new Match(missionMapById(mission.mapId)!, { mission, fauna: false, seed: 3 });
    let ids: number[] = [];
    const run = (seconds: number) => {
      for (let tick = 0; tick < seconds * SIM.TICK_HZ; tick++) {
        const own = match.update(1000 / SIM.TICK_HZ)?.get(mission.playerSlot);
        if (own !== undefined) ids = own.units.map(({ id }) => id);
      }
    };
    const send = (x: number, y: number) =>
      match.orderMoves(mission.playerSlot, ids, x, y, false, match.world.terrain.floorAt(x, y));
    const done = () =>
      match.missionView!.objectives.find(({ id }) => id === row.id)!.progress!.done;
    run(1);
    send(2500, 1500);
    run(50);
    assert.equal(done(), 0, 'the premise: all six have left the Gallery');
    send(ring.x, ring.y + ring.radiusM * 0.95);
    run(70);
    assert.equal(done(), 6);
  });

  it('asks for no more hulls in a role than the mission places', () => {
    // A count above the roster is unreachable, and unreachable in the quietest
    // possible way: the counter simply never fills.
    for (const mission of MISSIONS) {
      for (const objective of mission.objectives) {
        const predicate = objective.predicate;
        if (predicate.kind !== 'extract' && predicate.kind !== 'survive') continue;
        const callsign = predicate.kind === 'extract' ? predicate.callsign : undefined;
        const inRole = mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units)
          .filter(
            (unit) =>
              unit.role === predicate.role &&
              (callsign === undefined || callsignOf(unit) === callsign)
          ).length;
        assert.ok(
          predicate.count <= inRole,
          `${mission.id}: "${objective.id}" wants ${predicate.count} of role ` +
            `"${predicate.role}", and the mission places ${inRole}`
        );
      }
    }
  });

  it('counts only structures the player could raise, and reads only states an objective could', () => {
    // `build` counts the observer's own completed structures of a kind, so a
    // kind the player can neither build nor is handed is a counter that never
    // fills — and a `states` reading keys on the same union an objective
    // does, so it is held to the same rules: a region and a role the mission
    // authors, and a structure the mission can have.
    for (const mission of MISSIONS) {
      const regions = new Set(mission.regions.map((region) => region.id));
      const placedKinds = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => (party.structures ?? []).map((structure) => structure.kind))
      );
      const roles = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units)
          .map((unit) => unit.role)
          .filter((role): role is string => role !== undefined)
      );
      const callsigns = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units.map(({ callsign }) => callsign))
      );
      const constructionLocked = mission.locks.some((lock) => lock.ability === 'construction');
      const check = (predicate: MissionPredicate, where: string) => {
        if (predicate.kind === 'build') {
          const raisable =
            structureStatsFor(predicate.structure).constructible && !constructionLocked;
          assert.ok(
            raisable || placedKinds.has(predicate.structure),
            `${mission.id}: ${where} counts a structure the player can neither raise nor is handed`
          );
          assert.ok(predicate.count >= 1, `${mission.id}: ${where} counts nothing`);
          if (predicate.detuned === true) {
            assert.equal(
              predicate.paired,
              true,
              `${mission.id}: ${where} — only a paired node can be sour`
            );
          }
        }
        if (
          predicate.kind === 'extract' ||
          (predicate.kind === 'build' && predicate.region !== undefined)
        ) {
          assert.ok(
            regions.has(predicate.region!),
            `${mission.id}: ${where} names region "${predicate.region}"`
          );
        }
        // By the name on a card of the player's own, or the reading never comes (#2600).
        if (predicate.kind === 'working' || predicate.kind === 'worn') {
          const { callsign } = predicate;
          assert.ok(callsigns.has(callsign), `${mission.id}: ${where} names "${callsign}"`);
        }
        // A `quiet` with no role binds every hull the player has (types.ts).
        const role = 'role' in predicate ? predicate.role : undefined;
        if (role !== undefined) {
          assert.ok(roles.has(role), `${mission.id}: ${where} names role "${role}"`);
        }
      };
      for (const objective of rowsOf(mission)) {
        check(objective.predicate, `"${objective.id}"`);
        // A hull on its way is in no place yet: a reading may count it, and a row never (#2674).
        assert.ok(
          !('orBound' in objective.predicate),
          `${mission.id}: "${objective.id}" is met by an order`
        );
        for (const state of objective.states ?? []) {
          assert.ok(
            state.text.trim().length > 0,
            `${mission.id}: "${objective.id}" has a blank reading`
          );
          check(state.when, `a reading of "${objective.id}"`);
          if (state.also !== undefined) check(state.also, `a reading of "${objective.id}"`);
          if (state.unless !== undefined) check(state.unless, `a reading of "${objective.id}"`);
          // One that ends with a hull names one that is in the water from the start (#2618). With
          // the player's own it is an order to those hulls, and says so, or the row's own line for
          // now: what is lost with them is `requiresAlive`'s to say, or another reading's
          // (docs/mission-shallow.md §12, #2626).
          for (const tag of [state.whileAfloat ?? []].flat()) {
            // Or an animal a beat has put in the water by then (#2634): before it comes it reads as
            // gone. What may kill it is the document's to say, since no field does.
            const animal = mission.beats.find((b) => b.kind === 'creature' && b.tag === tag);
            if (animal !== undefined) {
              const at = `${mission.id}: "${objective.id}" reads until "${tag}" is gone`;
              assert.ok((state.fromTick ?? 0) > animal.atTick, `${at}, and it has yet to come`);
              continue;
            }
            const party = mission.parties.find(({ units }) => units.some((u) => u.tag === tag));
            assert.ok(
              party !== undefined,
              `${mission.id}: "${objective.id}" reads until "${tag}" is gone`
            );
            if (party.slot !== mission.playerSlot) continue;
            const kind = statsFor(party.units.find((u) => u.tag === tag)!.kind).name;
            const noun = kind.split(' ').at(-1)!;
            assert.ok(
              state.gloss?.includes(noun) === true ||
                /too late/.test(state.gloss ?? '') ||
                state.gloss === objective.gloss,
              `${mission.id}: "${objective.id}" ends with a ${noun} it never speaks to`
            );
          }
          // And one that waits for a hull to be gone: before an animal comes it reads as gone too.
          for (const tag of [state.onceGone ?? []].flat()) {
            const animal = mission.beats.find((b) => b.kind === 'creature' && b.tag === tag);
            const at = `${mission.id}: "${objective.id}" waits for "${tag}" to be gone`;
            assert.ok(
              (animal !== undefined && (state.fromTick ?? 0) > animal.atTick) ||
                mission.parties.some(({ units }) => units.some((u) => u.tag === tag)),
              `${at}, and it has yet to come`
            );
          }
        }
        if (objective.wornOut !== undefined) {
          check({ kind: 'worn', ...objective.wornOut }, `"${objective.id}", worn out,`);
        }
        // One that waits for a beat waits for one the mission has, or it is never read (#2626).
        for (const { onceFired } of objective.states ?? []) {
          if (onceFired === undefined) continue;
          assert.ok(
            mission.conditionalBeats?.some(({ choiceGroup }) => choiceGroup === onceFired.group),
            `${mission.id}: "${objective.id}" waits for "${onceFired.group}", and no beat is that`
          );
        }
        // The first that holds is read, so one behind another for the same thing, from as early a
        // tick, is never read at all (types.ts, `states`), unless the one before it asks for more.
        const states = objective.states ?? [];
        type State = (typeof states)[number];
        const asksMore = (earlier: State, state: State): boolean =>
          (
            [
              'also',
              'unless',
              'during',
              'whileAfloat',
              'onceGone',
              'onceFired',
              'onceShort',
              'whileTone',
            ] as const
          ).some(
            (field) =>
              earlier[field] !== undefined &&
              JSON.stringify(earlier[field]) !== JSON.stringify(state[field])
          );
        // A clock that counts down to *now* counts down to a reading that says it (#2649).
        for (const { during, until } of states) {
          if (during !== undefined) {
            assert.ok(during.forTicks > 0 && during.forTicks < during.everyTicks, objective.id);
          }
          if (until === undefined) continue;
          assert.ok(
            states.some(
              (state) =>
                JSON.stringify(state.during) === JSON.stringify(until) ||
                state.fromTick === until.fromTick
            ),
            `${mission.id}: "${objective.id}" counts down to nothing`
          );
        }
        states.forEach((state, i) => {
          const shadow = states
            .slice(0, i)
            .find(
              (earlier) =>
                JSON.stringify(earlier.when) === JSON.stringify(state.when) &&
                !asksMore(earlier, state) &&
                (earlier.fromTick ?? 0) <= (state.fromTick ?? 0)
            );
          assert.equal(
            shadow,
            undefined,
            `${mission.id}: "${objective.id}" can never read "${state.text}"`
          );
        });
      }
      for (const beat of mission.conditionalBeats ?? []) {
        check(beat.when, 'a conditional beat');
        if (beat.unless === undefined) continue;
        check(beat.unless, 'a conditional beat');
        assert.notDeepEqual(beat.unless, beat.when, `${mission.id}: "${beat.kind}" never fires`);
      }
      // The works rules are a mission's own, and both halves are numbers a
      // skirmish never sees — so a nonsense reach fails here, not in play.
      if (mission.works?.hullRadiusM !== undefined) {
        assert.ok(
          mission.works.hullRadiusM > 0,
          `${mission.id}: a site needs a hull within nothing`
        );
        assert.ok(
          !constructionLocked,
          `${mission.id}: works rules on a mission that locks construction`
        );
      }
      // And a place the order is for is one the chart rings, or the reason it gives for refusing
      // every other sends the player nowhere (docs/mission-standing-wave.md §8, #2657).
      (mission.works?.sites?.places ?? []).forEach(({ region: id, inTurn }, i) => {
        const place = mission.regions.find((region) => region.id === id);
        assert.ok(place !== undefined, `${mission.id}: the works are for "${id}", and it has none`);
        assert.ok(
          mission.markers.some(
            ({ x, y }) =>
              x >= place.x &&
              x <= place.x + place.widthM &&
              y >= place.y &&
              y <= place.y + place.heightM
          ),
          `${mission.id}: no ring shows "${id}"`
        );
        assert.ok(inTurn !== true || i > 0, `${mission.id}: "${id}" waits for nothing`);
      });
    }
  });

  it('rigs every lift to a player-party hull, in a region that exists', () => {
    // The loaded set feeds a predicate the player is shown, so a lift's
    // carrier is held to the roles' rule: player-party hulls only, or another
    // party ends up inside a counter (types.ts, `MissionLift`). The region
    // check is `progressOf`'s reason restated — a cut pointed at a misspelt
    // region never runs, which reads as a mission being failed rather than as
    // a mission that is broken. And the meter is 0-100, so a cut outside it
    // is authored loudness the acoustics clamp would silently rewrite.
    for (const mission of MISSIONS) {
      const regions = new Set(mission.regions.map((region) => region.id));
      const playerTags = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units.map((unit) => unit.tag))
      );
      const lifts = mission.lifts ?? [];
      const ids = lifts.map((lift) => lift.id);
      assert.equal(new Set(ids).size, ids.length, `${mission.id}: duplicate lift id`);
      for (const lift of lifts) {
        assert.ok(
          playerTags.has(lift.tag),
          `${mission.id}: lift "${lift.id}" rides "${lift.tag}", which is not a player hull`
        );
        assert.ok(
          regions.has(lift.region),
          `${mission.id}: lift "${lift.id}" cuts in region "${lift.region}", which is not authored`
        );
        assert.ok(
          Number.isInteger(lift.cutTicks) && lift.cutTicks >= 0,
          `${mission.id}: lift "${lift.id}" cuts for ${lift.cutTicks} ticks`
        );
        assert.ok(
          lift.cutSig >= 0 && lift.cutSig <= 100,
          `${mission.id}: lift "${lift.id}" cuts at ${lift.cutSig}, outside the meter`
        );
      }
    }
  });

  it('aims every sounding from a player-party hull, at a point on the map', () => {
    // The lift test above, with a bearing added — and the same three failures
    // it catches, because a sounding feeds a counter the player is shown
    // exactly as a load does. Where the lift names a region, a sounding names
    // a point, so the check that a region exists becomes a check that the
    // point is on the map: a sounding authored outside the terrain is a hold
    // no hull can take, which reads as a mission being failed rather than as
    // a mission that is broken.
    for (const mission of MISSIONS) {
      const map = missionMapById(mission.mapId);
      assert.ok(map !== undefined, `${mission.id}: no map "${mission.mapId}"`);
      const playerTags = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units.map((unit) => unit.tag))
      );
      const soundings = mission.soundings ?? [];
      const ids = soundings.map((sounding) => sounding.id);
      assert.equal(new Set(ids).size, ids.length, `${mission.id}: duplicate sounding id`);
      for (const sounding of soundings) {
        assert.ok(
          playerTags.has(sounding.tag),
          `${mission.id}: sounding "${sounding.id}" is taken by "${sounding.tag}", ` +
            'which is not a player hull'
        );
        assert.ok(
          sounding.x >= 0 &&
            sounding.x <= map.widthM &&
            sounding.y >= 0 &&
            sounding.y <= map.heightM,
          `${mission.id}: sounding "${sounding.id}" sits at ${sounding.x},${sounding.y}, ` +
            'which is off the map'
        );
        assert.ok(
          sounding.radiusM > 0,
          `${mission.id}: sounding "${sounding.id}" has a ${sounding.radiusM} m radius, ` +
            'which no hull can be inside'
        );
        assert.ok(
          Number.isInteger(sounding.holdTicks) && sounding.holdTicks >= 0,
          `${mission.id}: sounding "${sounding.id}" holds for ${sounding.holdTicks} ticks`
        );
        assert.ok(
          sounding.sig >= 0 && sounding.sig <= 100,
          `${mission.id}: sounding "${sounding.id}" holds at ${sounding.sig}, outside the meter`
        );
        // The mission's own word for it (#2600). The strip keeps room for the longest there is,
        // `SOWING 88 s` (EchoRenderer.ts, `SIG_BAND_SLOTS`): a longer one moves every cell after it.
        if (sounding.doing !== undefined) {
          assert.match(
            sounding.doing,
            /^[a-z]{3,6}$/,
            `${mission.id}: "${sounding.id}" is a word the strip has no room for`
          );
        }
        // Offered from a region that holds the place itself, or it is taken back on arrival.
        if (sounding.readyIn !== undefined) {
          const from = mission.regions.find((region) => region.id === sounding.readyIn);
          assert.ok(
            from !== undefined && inRegion(from, sounding.x, sounding.y),
            `${mission.id}: "${sounding.id}" is offered from "${sounding.readyIn}", and not there`
          );
        }
      }
    }
  });

  it('reads a day early only where every row can say that it is lost (#2600)', () => {
    // docs/mission-deep-furrow.md §8. A row that cannot say so leaves the day to run for nothing,
    // and docs/campaign.md §10 wants a minute before any close.
    let called = 0;
    for (const mission of MISSIONS) {
      const own = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units.map((unit) => unit.tag))
      );
      for (const { id, requiresAlive, states, statesWhileOpen } of mission.objectives) {
        for (const tag of requiresAlive?.tags ?? []) {
          assert.ok(
            own.has(tag),
            `${mission.id}: "${id}" needs "${tag}", which is not the player's`
          );
        }
        if (requiresAlive !== undefined) {
          const needs = requiresAlive.minimums.length + (requiresAlive.tags ?? []).length;
          assert.ok(needs > 0, `${mission.id}: "${id}" can say it is lost, and never is`);
        }
        if (statesWhileOpen === true) {
          assert.ok(states !== undefined, `${mission.id}: "${id}" stops readings it has none of`);
        }
      }
      if (mission.overCall === undefined) continue;
      called++;
      // A mission that closes on its rows has days that cannot, where one of several is lost
      // (docs/mission-radicals.md §8, #2608). With a single row there is nothing left to read.
      const rows = mission.objectives.filter(({ terminal }) => terminal === true).length;
      assert.ok(
        mission.runsItsLength === true || rows > 1,
        `${mission.id}: it closes on its one row already`
      );
      assert.equal(mission.lastCall, undefined, `${mission.id}: two rules for one early reading`);
      assert.ok(mission.overCall.graceTicks >= 60 * SIM.TICK_HZ, `${mission.id}: no minute given`);
      for (const objective of mission.objectives) {
        const { id, terminal, requiresAlive, gapped, playedOut, failed, predicate } = objective;
        // A muster says it with its own count: no hull comes back (docs/mission-the-dome.md §8).
        if (terminal !== true || predicate.kind === 'survive') continue;
        // And a transcript with its gaps, and with nobody left to hear the rest (#2626). Or a beat
        // settles it, in the row's own words (docs/mission-aptitude.md §5, #2649).
        const says = predicate.kind === 'attend' ? gapped : (playedOut ?? requiresAlive ?? failed);
        assert.ok(says !== undefined, `${mission.id}: "${id}" can never say it is lost`);
      }
      // Enough to stop on is a row the result counts, and only a place to be in can say *stop*.
      const { enough, notWhile } = mission.overCall;
      if (enough === undefined) continue;
      const row = mission.objectives.find(({ id }) => id === enough);
      assert.equal(row?.terminal, true, `${mission.id}: "${enough}" decides nothing to stop on`);
      assert.ok(notWhile !== undefined, `${mission.id}: nobody could say that they have stopped`);
    }
    assert.ok(called > 0, 'the control: some mission is read early');
  });

  it('waits over a met day only where the day closes on its rows (#2657)', () => {
    // docs/mission-standing-wave.md §8. One that runs its length, or whose count waits by another
    // rule, would never come to it.
    let waits = 0;
    for (const { id, metCall, lastCall, runsItsLength } of MISSIONS) {
      if (metCall === undefined) continue;
      waits++;
      assert.ok(metCall.graceTicks > 0, `${id}: it waits for nothing`);
      assert.equal(lastCall, undefined, `${id}: two rules for one reading`);
      assert.notEqual(runsItsLength, true, `${id}: its rows do not close it`);
    }
    assert.ok(waits > 0, 'the control: some mission waits');
  });

  it('fails a row for want of sounds, and reads a debt, only where there is one (#2612)', () => {
    // docs/mission-attendance.md §5, §8. A row that is not counting sounds would never say so, and
    // neither would one whose sounds do not all pass. A debt is kept where a dome is withdrawn.
    let [gapped, read] = [0, 0];
    for (const mission of MISSIONS) {
      const sounds = mission.parties
        .flatMap(({ emitters }) => emitters ?? [])
        .filter(({ reading }) => reading !== undefined);
      const lasting = sounds.filter(({ untilTick }) => untilTick === undefined).length;
      for (const objective of mission.objectives) {
        if (objective.gapped === undefined) continue;
        gapped++;
        const where = `${mission.id}: "${objective.id}"`;
        const { predicate } = objective;
        assert.ok(predicate.kind === 'attend', `${where} waits for sounds it does not count`);
        assert.ok(lasting < predicate.count, `${where} can always be made, and never fails`);
      }
      const { debtNote } = mission;
      if (debtNote !== undefined) {
        // One line for one debt: a row that is the order says it itself (docs/ui-ux.md §10.5).
        assert.ok(mission.arrayTag !== undefined, `${mission.id}: a note on a debt nobody keeps`);
        assert.ok(mission.objectives.every(({ debtText }) => debtText === undefined));
        assert.ok(debtNote.includes(`SIG ${mission.silenceCeilingSig}`), mission.id);
        assert.ok(debtNote.length <= 160, `${mission.id}: a ${debtNote.length}-character note`);
      }
      if (mission.debtReading === undefined) continue;
      read++;
      assert.ok(mission.arrayTag !== undefined, `${mission.id}: it reads a debt nobody keeps`);
      const doc = readFileSync(new URL(`../../../${mission.doc}`, import.meta.url), 'utf8');
      for (const line of [...Object.values(mission.debtReading), debtNote ?? '']) {
        assert.ok(doc.includes(line), `${mission.id}: "${line}" is not in ${mission.doc}`);
      }
    }
    assert.ok(gapped > 0 && read > 0, 'the control: some mission does each');
  });

  it('authors every emitter off the player party, on a workable pattern', () => {
    // The Echo Layer's pair loop skips listener and emitter on one slot, so an
    // emitter on the player's own party is a beacon its audience can never
    // hear — authored, and then silent for exactly the player it exists for.
    // The pattern bounds are the acoustics contract: a zero period is a NaN
    // modulo, a zero on-window never strikes, an on-window past the period is
    // just "always on" wearing a pattern's clothes, and the meter is 0-100.
    for (const mission of MISSIONS) {
      const lifts = new Set((mission.lifts ?? []).map((lift) => lift.id));
      for (const party of mission.parties) {
        for (const emitter of party.emitters ?? []) {
          assert.notEqual(
            party.slot,
            mission.playerSlot,
            `${mission.id}: emitter "${emitter.tag}" is on the player's party, ` +
              'which is the one slot that can never hear it'
          );
          assert.ok(
            Number.isInteger(emitter.periodTicks) && emitter.periodTicks >= 1,
            `${mission.id}: emitter "${emitter.tag}" strikes on a ${emitter.periodTicks}-tick period`
          );
          assert.ok(
            Number.isInteger(emitter.onTicks) &&
              emitter.onTicks >= 1 &&
              emitter.onTicks <= emitter.periodTicks,
            `${mission.id}: emitter "${emitter.tag}" is loud ${emitter.onTicks} of ` +
              `${emitter.periodTicks} ticks`
          );
          assert.ok(
            emitter.sig > 0 && emitter.sig <= 100,
            `${mission.id}: emitter "${emitter.tag}" strikes at ${emitter.sig}, outside the meter`
          );
          assert.ok(emitter.hp >= 1, `${mission.id}: emitter "${emitter.tag}" has no hull to lose`);
          if (emitter.silencedByLift !== undefined) {
            assert.ok(
              lifts.has(emitter.silencedByLift),
              `${mission.id}: emitter "${emitter.tag}" is silenced by lift ` +
                `"${emitter.silencedByLift}", which is not authored`
            );
          }
          if (emitter.silencedByObjective !== undefined) {
            assert.ok(
              mission.objectives.some((row) => row.id === emitter.silencedByObjective),
              `${mission.id}: emitter "${emitter.tag}" is silenced by objective ` +
                `"${emitter.silencedByObjective}", which is not authored`
            );
          }
        }
      }
    }
  });

  it('drops a scheduled beat only for an objective it authors, and never the close (#2576)', () => {
    // A misspelt id would send the beat over what it was authored not to contradict, and a
    // close that could be dropped is a mission that never ends.
    let dropped = 0;
    for (const mission of MISSIONS) {
      for (const beat of mission.beats) {
        if (beat.unlessMet === undefined) continue;
        dropped++;
        assert.notEqual(beat.kind, 'resolve', `${mission.id}: its close waits on an objective`);
        assert.ok(
          mission.objectives.some((row) => row.id === beat.unlessMet),
          `${mission.id}: a beat at tick ${beat.atTick} is dropped for "${beat.unlessMet}", ` +
            'which is not authored'
        );
      }
    }
    assert.ok(dropped > 0, 'the control: Tolerance authors one');
  });

  it('asks for sown ground only of a region its mission sows (#2610)', () => {
    // `sown` over a region nothing ever grants is a row that can never be met.
    let asked = 0;
    for (const mission of MISSIONS) {
      const beats = [...mission.beats, ...(mission.conditionalBeats ?? [])];
      const grants = new Set(
        beats.flatMap((beat) =>
          beat.kind === 'ground' && (beat.pressureBonus ?? 0) > 0 ? beat.region : []
        )
      );
      for (const { id, pressureBonus } of mission.regions) {
        if ((pressureBonus ?? 0) > 0) grants.add(id);
      }
      const asks = [
        ...mission.objectives.map(({ predicate }) => predicate),
        ...(mission.conditionalBeats ?? []).map(({ when }) => when),
      ];
      for (const ask of asks) {
        if (ask.kind !== 'extract' || ask.sown !== true) continue;
        asked++;
        assert.ok(grants.has(ask.region), `${mission.id}: "${ask.region}" is never sown`);
      }
    }
    assert.ok(asked > 0, 'the control: The Second Seeding asks three times');
  });

  it('asks a hull to be down in a place only as deep as its floor lets it be (#2622)', () => {
    // A depth under the floor, or under the deepest an order reaches, is a row that is never met.
    let asked = 0;
    for (const mission of MISSIONS) {
      const ground = terrainFor(missionMapById(mission.mapId)!);
      const asks = [
        ...rowsOf(mission).flatMap(({ predicate, states = [] }) => [
          predicate,
          ...states.flatMap(({ when, also }) => [when, ...(also === undefined ? [] : [also])]),
        ]),
        ...(mission.conditionalBeats ?? []).map(({ when }) => when),
      ];
      for (const ask of asks) {
        if (ask.kind !== 'extract' || ask.depthM === undefined) continue;
        asked++;
        const region = mission.regions.find(({ id }) => id === ask.region)!;
        for (const across of [0.05, 0.5, 0.95]) {
          for (const down of [0.05, 0.5, 0.95]) {
            const floorM = ground.floorAt(
              region.x + across * region.widthM,
              region.y + down * region.heightM
            );
            assert.ok(
              Math.min(floorM, DEPTH.MAX_M) - FOLLOW_FLOOR.CLEARANCE_M >= ask.depthM,
              `${mission.id}: "${ask.region}" asks for ${ask.depthM} m over ${floorM} m`
            );
          }
        }
      }
    }
    assert.ok(asked > 0, 'the control: The Second Seeding asks three times');
  });

  it('passes by only a hull that stands in a region its mission names (#2608)', () => {
    // A misspelt region passes nobody by, and the order goes out as if the field were not there.
    let passed = 0;
    for (const mission of MISSIONS) {
      const regions = new Set(mission.regions.map(({ id }) => id));
      for (const beat of [...mission.beats, ...(mission.conditionalBeats ?? [])]) {
        if (beat.kind !== 'move' || beat.unlessIn === undefined) continue;
        passed++;
        assert.ok(regions.has(beat.unlessIn), `${mission.id}: "${beat.unlessIn}" is no region`);
      }
    }
    assert.ok(passed > 0, 'the control: Radicals authors eighty-eight');
  });

  it('says the close’s own words on the close’s own tick, and nothing else early (#2604)', () => {
    // `atClose` is said as a day is read before its end. On a beat of any other tick it would be a
    // line said out of its time, and on a mission that is never read early it would say nothing.
    let close = 0;
    for (const mission of MISSIONS) {
      const end = mission.beats.find(({ kind }) => kind === 'resolve')?.atTick;
      for (const beat of mission.beats.filter(({ atClose }) => atClose === true)) {
        close++;
        const where = `${mission.id}: a beat at tick ${beat.atTick}`;
        assert.equal(beat.kind, 'say', `${where} is no line`);
        assert.equal(beat.atTick, end, `${where} is not said at the close`);
        const early = mission.runsItsLength !== true || mission.overCall !== undefined;
        assert.ok(early, `${where} waits for an early reading the mission never has`);
      }
    }
    assert.ok(close > 0, 'the control: some mission has words for its close');
  });

  it('drops a beat for a hull it seats and an act it grants, and never the close (#2596)', () => {
    // The same two mistakes for the other two gates: a tag nobody seats drops its beat on every
    // run, and so does an act nobody can spend keep its own.
    let dropped = 0;
    for (const mission of MISSIONS) {
      for (const beat of mission.beats) {
        const where = `${mission.id}: a beat at tick ${beat.atTick}`;
        const { whileAfloat, unlessSpent, unlessFired, onceLost } = beat;
        if (whileAfloat === undefined && !unlessSpent && !unlessFired && !onceLost) continue;
        dropped++;
        if (onceLost !== undefined) {
          const own = mission.parties.find(({ slot }) => slot === mission.playerSlot)!;
          assert.ok(
            own.units.some(({ role }) => role === onceLost),
            `${where}: no "${onceLost}" to lose`
          );
        }
        assert.notEqual(beat.kind, 'resolve', `${where} is a close that can be dropped`);
        if (whileAfloat !== undefined) {
          const seated = [
            ...mission.parties.flatMap(({ units }) => units.map(({ tag }) => tag)),
            ...mission.beats.flatMap((other) =>
              other.kind === 'creature' && other.spawnAt !== undefined ? other.tag : []
            ),
          ];
          for (const tag of [whileAfloat].flat()) {
            assert.ok(seated.includes(tag), `${where}: "${tag}"`);
          }
        }
        if (unlessSpent) assert.ok(mission.commanderAbility !== undefined, where);
        if (unlessFired)
          assert.ok(
            mission.parties.some(({ spared }) => spared === true),
            where
          );
      }
      const { objectives, epilogueOnceMet: once } = mission;
      assert.ok(
        once === undefined || objectives.some(({ id }) => id === once.objectiveId),
        `${mission.id}: its close is read for "${once?.objectiveId}"`
      );
    }
    assert.ok(dropped > 0, 'the control: Convocation authors all three');
  });

  it('counts a row after one it lists above it, and reads a fired day only where one can be (#2596)', () => {
    // A row that waits for one below it would be met a pass late, and one that waits for a row
    // nobody authored could never be met. A day is fired on only where a party is spared.
    let waiting = 0;
    for (const mission of MISSIONS) {
      mission.objectives.forEach(({ id, after }, index) => {
        if (after === undefined) return;
        waiting++;
        const above = mission.objectives.slice(0, index).map((row) => row.id);
        assert.ok(above.includes(after), `${mission.id}: "${id}" waits for "${after}"`);
      });
      const spares = mission.parties.some(({ spared }) => spared === true);
      assert.ok(mission.firedEpilogue === undefined || spares, mission.id);
    }
    assert.ok(waiting > 0, 'the control: Convocation’s count waits for its walk');
  });

  it('seats the sweep on a scripted party, listening in windows that exist', () => {
    // The sweep's tags are the roles' rule from the other side: its hearing is
    // computed over the player's force, so a *player* hull among the listeners
    // would have the mission grading the player with the player's own ears.
    // The windows are authored passes — empty or backwards ones never fire,
    // which reads as a mission that cannot be filed rather than one that is
    // broken; and a filed day with no reading appends nothing to Marr's
    // sentence, silently.
    for (const mission of MISSIONS) {
      const sweep = mission.sweep;
      if (sweep === undefined) continue;
      const playerTags = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units.map((unit) => unit.tag))
      );
      const scriptedTags = new Set(
        mission.parties
          .filter((party) => party.slot !== mission.playerSlot)
          .flatMap((party) => party.units.map((unit) => unit.tag))
      );
      assert.ok(sweep.tags.length > 0, `${mission.id}: a sweep with nobody listening`);
      for (const tag of sweep.tags) {
        assert.ok(!playerTags.has(tag), `${mission.id}: sweep listener "${tag}" is the player's`);
        assert.ok(scriptedTags.has(tag), `${mission.id}: sweep listener "${tag}" is not placed`);
      }
      assert.ok(sweep.windows.length > 0, `${mission.id}: a sweep with no pass to listen in`);
      for (const pass of sweep.windows) {
        assert.ok(
          pass.fromTick >= 0 && pass.untilTick > pass.fromTick,
          `${mission.id}: a sweep window from ${pass.fromTick} to ${pass.untilTick}`
        );
      }
      assert.ok(sweep.filedReading.trim().length > 0, `${mission.id}: filed, and read as nothing`);
    }
  });

  it('names only roles it actually assigns', () => {
    // The check that replaces the role union (types.ts, `MissionRole`). Roles
    // are authored per mission now, so a typo cannot fail the build — it has
    // to fail here instead, and this catches more than the union ever did: a
    // mission counting hulls in a role it never handed out reads as an
    // objective the player can never meet, which is indistinguishable from one
    // they simply have not met yet.
    for (const mission of MISSIONS) {
      const assigned = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units.map((unit) => unit.role))
          .filter((role): role is string => role !== undefined)
      );
      const named = new Set<string>();
      for (const objective of mission.objectives) {
        const predicate = objective.predicate;
        if ('role' in predicate && predicate.role !== undefined) named.add(predicate.role);
      }
      if (mission.silenceRole !== undefined) named.add(mission.silenceRole);
      for (const role of named) {
        assert.ok(
          assigned.has(role),
          `${mission.id}: names the role "${role}" and assigns it to no hull`
        );
      }
    }
  });

  it('sounds every windowed emitter in a window that can happen', () => {
    // An arrival is an emitter with a window (types.ts). A window that closes
    // before it opens never sounds, which reads as an arrival nobody could
    // have attended rather than as a mission that is broken — the same quiet
    // failure the lift and marker rules exist to catch.
    for (const mission of MISSIONS) {
      for (const party of mission.parties) {
        for (const emitter of party.emitters ?? []) {
          const from = emitter.fromTick;
          const until = emitter.untilTick;
          if (from !== undefined) {
            assert.ok(from >= 0, `${mission.id}: emitter "${emitter.tag}" opens at ${from}`);
          }
          if (from !== undefined && until !== undefined) {
            assert.ok(
              until > from,
              `${mission.id}: emitter "${emitter.tag}" sounds from ${from} until ${until}`
            );
          }
          if (emitter.reading !== undefined) {
            assert.ok(
              emitter.reading.entered.trim().length > 0 && emitter.reading.gap.trim().length > 0,
              `${mission.id}: emitter "${emitter.tag}" is attendable and reads as nothing`
            );
          }
        }
      }
    }
  });

  it('asks for no more attended arrivals than it authors', () => {
    // `attend` counts emitters carrying a reading — the ones the close can
    // enter a line for. A count above that is a counter that never fills.
    for (const mission of MISSIONS) {
      const attendable = mission.parties
        .flatMap((party) => party.emitters ?? [])
        .filter((emitter) => emitter.reading !== undefined).length;
      for (const objective of mission.objectives) {
        if (objective.predicate.kind !== 'attend') continue;
        assert.ok(
          objective.predicate.count <= attendable,
          `${mission.id}: "${objective.id}" attends ${objective.predicate.count} of ` +
            `${attendable} authored arrivals`
        );
      }
    }
  });

  it('gates an extract on loads only where the mission authors some', () => {
    // `loaded: true` against a mission with no lifts is a counter that can
    // never fill — the quiet unreachability the count-versus-roster test
    // above exists to catch, in its newest form.
    for (const mission of MISSIONS) {
      const liftIds = new Set((mission.lifts ?? []).map((lift) => lift.id));
      for (const objective of mission.objectives) {
        const predicate = objective.predicate;
        if (predicate.kind !== 'extract' || predicate.loaded === undefined) continue;
        if (typeof predicate.loaded === 'string') {
          // A named load points at exactly one authored lift, and one hull
          // carries it — a count above one could never fill.
          assert.ok(
            liftIds.has(predicate.loaded),
            `${mission.id}: "${objective.id}" counts the load "${predicate.loaded}", ` +
              'which is not authored'
          );
          assert.equal(
            predicate.count,
            1,
            `${mission.id}: "${objective.id}" wants ${predicate.count} of one named load`
          );
          continue;
        }
        assert.ok(
          (mission.lifts ?? []).length >= predicate.count,
          `${mission.id}: "${objective.id}" counts ${predicate.count} loads and the mission ` +
            `authors ${(mission.lifts ?? []).length} lifts`
        );
      }
    }
  });

  it('counts no more soundings than the mission authors', () => {
    // The `loaded` test above in its other form: "four of six sounded" against
    // a mission authoring three formations is a counter that can never fill,
    // and the player would read a mission they had completed as one they had
    // failed. `sound` names no sounding, so this is the whole of what can be
    // checked by reading the table — and it is the check that matters, because
    // the count is the objective.
    for (const mission of MISSIONS) {
      const authored = (mission.soundings ?? []).length;
      for (const objective of mission.objectives) {
        if (objective.predicate.kind !== 'sound') continue;
        assert.ok(
          objective.predicate.count > 0,
          `${mission.id}: "${objective.id}" counts ${objective.predicate.count} soundings`
        );
        assert.ok(
          authored >= objective.predicate.count,
          `${mission.id}: "${objective.id}" counts ${objective.predicate.count} soundings and ` +
            `the mission authors ${authored}`
        );
      }
    }
  });

  it('has something terminal to close on, and an epilogue for every outcome', () => {
    for (const mission of MISSIONS) {
      assert.ok(
        mission.objectives.some((objective) => objective.terminal === true),
        `${mission.id}: nothing terminal, so the count has nothing to read`
      );
      for (const reading of Object.values(mission.epilogue)) {
        assert.ok(reading.trim().length > 0, `${mission.id}: an outcome has no reading`);
      }
    }
  });

  it('says a headcount of the hulls its terminal rows count, in numbers it has words for', () => {
    // A headcount taken of another role or region would contradict the result above it.
    let checked = 0;
    for (const { id, headcount, objectives, parties, playerSlot } of MISSIONS) {
      if (headcount === undefined) continue;
      checked += 1;
      const { role, region } = headcount;
      for (const { terminal, predicate } of objectives) {
        if (terminal !== true) continue;
        assert.ok(predicate.kind === 'extract', `${id}: a terminal row counts no hulls`);
        assert.deepEqual([predicate.role, predicate.region], [role, region], id);
        assert.equal(predicate.loaded, undefined, `${id}: the headcount asks for no load`);
      }
      const crewed = parties
        .filter((party) => party.slot === playerSlot)
        .flatMap((party) => party.units.filter((unit) => unit.role === role));
      assert.ok(
        crewed.every((unit) => unit.souls !== undefined),
        `${id}: a hull with nobody aboard`
      );
      const everybody = crewed.reduce((sum, unit) => sum + unit.souls!, 0);
      assert.doesNotThrow(() => headcountLine(headcount, crewed.length, everybody), id);
    }
    assert.ok(checked > 0, 'no mission authors a headcount, so this holds nothing');
  });
});

describe("the walk, the holds and the commander's act", () => {
  it('walks rows that are on the map, in a circuit with no repeats', () => {
    // A row off the map is a row nothing can stand on, and the walk waits at
    // it forever: the counter simply never moves, which is the quietest way a
    // mission can be broken.
    for (const mission of MISSIONS) {
      const walk = mission.walk;
      if (walk === undefined) continue;
      const map = missionMapById(mission.mapId)!;
      const seen = new Set<string>();
      assert.ok(walk.rows.length > 0, `${mission.id}: a walk with no rows`);
      for (const row of walk.rows) {
        assert.ok(
          row.x >= 0 && row.x <= map.widthM && row.y >= 0 && row.y <= map.heightM,
          `${mission.id}: row "${row.id}" at ${row.x},${row.y} is off the map`
        );
        assert.ok(row.radiusM > 0, `${mission.id}: row "${row.id}" has no water`);
        assert.ok(!seen.has(row.id), `${mission.id}: two rows are called "${row.id}"`);
        seen.add(row.id);
        if (row.markerId === undefined) continue;
        assert.ok(
          mission.markers.some((marker) => marker.id === row.markerId),
          `${mission.id}: row "${row.id}" names marker "${row.markerId}", which is not authored`
        );
      }
    }
  });

  it('states a hold, a ceiling, a patience and a bell that can all happen', () => {
    for (const mission of MISSIONS) {
      const walk = mission.walk;
      if (walk === undefined) continue;
      assert.ok(walk.holdTicks > 0, `${mission.id}: a row that turns instantly is not held`);
      assert.ok(walk.stallTicks > 0, `${mission.id}: a walk that restarts instantly never walks`);
      assert.ok(
        walk.ceilingSig > 0 && walk.ceilingSig <= 100,
        `${mission.id}: a ceiling of ${walk.ceilingSig} is off the meter`
      );
      assert.ok(
        walk.bell.sig > 0 && walk.bell.sig <= 100,
        `${mission.id}: a bell at ${walk.bell.sig} is off the meter`
      );
      assert.ok(walk.bell.ticks > 0, `${mission.id}: a bell nobody can hear is not a bell`);
    }
  });

  it('counts no more rows than the circuit has, and counts none where there is no circuit', () => {
    for (const mission of MISSIONS) {
      for (const objective of mission.objectives) {
        if (objective.predicate.kind !== 'walk') continue;
        assert.ok(
          mission.walk !== undefined,
          `${mission.id}: "${objective.id}" counts a walk the mission does not author`
        );
        assert.ok(
          objective.predicate.count <= (mission.walk?.rows.length ?? 0),
          `${mission.id}: "${objective.id}" wants ${objective.predicate.count} rows turned, ` +
            `and the circuit has ${mission.walk?.rows.length ?? 0}`
        );
      }
      // How the walk stands is said on the row that counts it, in every way it can stand but
      // waiting: a mission with no walk would author lines that can never appear, and a walk
      // with no lines would stop without a word (#2596).
      for (const objective of mission.objectives) {
        assert.equal(
          objective.stands !== undefined,
          objective.predicate.kind === 'walk',
          `${mission.id}: "${objective.id}" and the readings of a walk`
        );
      }
    }
  });

  it('pays campaign.md §10 for a hold that closes the mission, out of the hold itself', () => {
    // The telegraph test above measures the gap between the last loud beat and
    // the `resolve`, and a hold has no authored tick to measure from — its
    // moment is a fact about where somebody drove. So the rule is paid by the
    // hold's own duration: sixty continuous seconds of a hull standing in the
    // player's own ground, which is exactly what §8 designs and the loudest
    // sixty-second warning this game can produce.
    for (const mission of MISSIONS) {
      for (const hold of mission.holds ?? []) {
        assert.ok(
          mission.regions.some((region) => region.id === hold.region),
          `${mission.id}: hold "${hold.id}" names region "${hold.region}", which is not authored`
        );
        assert.ok(
          mission.objectives.some((objective) => objective.id === hold.objectiveId),
          `${mission.id}: hold "${hold.id}" fails "${hold.objectiveId}", which is not an objective`
        );
        assert.ok(hold.ticks > 0, `${mission.id}: hold "${hold.id}" takes no time at all`);
        if (hold.closes !== true) continue;
        assert.ok(
          hold.ticks >= MISSION.FAILURE_TELEGRAPH_S * SIM.TICK_HZ,
          `${mission.id}: hold "${hold.id}" ends the mission after ` +
            `${hold.ticks / SIM.TICK_HZ}s, against §10's ${MISSION.FAILURE_TELEGRAPH_S}s`
        );
      }
    }
  });

  it("hangs the commander's act at a point on the map, and collapses only a circuit that exists", () => {
    for (const mission of MISSIONS) {
      const act = mission.commanderAbility;
      if (act === undefined) continue;
      const map = missionMapById(mission.mapId)!;
      assert.ok(
        act.x >= 0 && act.x <= map.widthM && act.y >= 0 && act.y <= map.heightM,
        `${mission.id}: the act happens at ${act.x},${act.y}, off the map`
      );
      assert.ok(act.radiusM > 0, `${mission.id}: the act reaches nothing`);
      assert.ok(act.durationTicks > 0, `${mission.id}: the act lasts no time`);
      assert.ok(
        act.sig > 0 && act.sig <= 100,
        `${mission.id}: the act broadcasts ${act.sig}, off the meter`
      );
      // Once per match, at a price. An act with neither an effect on speed nor
      // a walk to collapse is a button that costs SIG and does nothing.
      assert.ok(
        act.speedMultiplier !== 1 ||
          act.silentRunningImmunity === true ||
          act.collapsesWalk === true,
        `${mission.id}: the act is an invoice with nothing on the other side of it`
      );
      if (act.collapsesWalk !== true) continue;
      assert.ok(
        mission.walk !== undefined,
        `${mission.id}: the act collapses a circuit the mission does not author`
      );
    }
  });
});

describe('Sorrowgate, as docs/mission-sorrowgate.md states it', () => {
  it('makes the SIG budget and the silence order the same number', () => {
    // §9, verbatim: "The budget and the silence order are the same number, and
    // that is the point." This is the first of the two missions where they are
    // one figure — the Directorate's Conclave is the other — so the two being
    // equal is the design rather than a coincidence, and if a later tuning pass
    // moves one, it has to move the other or say why.
    assert.equal(PROLOGUE_SORROWGATE.sigBudget, PROLOGUE_SORROWGATE.silenceCeilingSig);
    assert.equal(PROLOGUE_SORROWGATE.sigBudget, 20, '§4 and §9 both say twenty');
  });

  it('holds the two tenders to the loads at 11:20 and 13:40', () => {
    // §9's beat table. The tenders are the mission, and the times they are
    // loaded are what makes the player choose between them (§8): the flight
    // cannot be in both places, and the gap between the two loads is where
    // that decision is paid for.
    const tenders = PROLOGUE_SORROWGATE.parties
      .find((party) => party.slot === PROLOGUE_SORROWGATE.playerSlot)!
      .units.filter((unit) => unit.role === 'tender');
    assert.equal(tenders.length, 2, '§8: two tenders, and you cannot be in both places');
    assert.deepEqual(
      tenders.map((tender) => tender.releaseTick),
      [(11 * 60 + 20) * SIM.TICK_HZ, (13 * 60 + 40) * SIM.TICK_HZ]
    );
    // §5: fourteen people, nine and five. The count is what the court reads out
    // at the close, so it is authored per hull rather than derived from one.
    assert.deepEqual(
      tenders.map((tender) => tender.souls),
      [9, 5]
    );
    assert.equal(
      tenders.reduce((total, tender) => total + (tender.souls ?? 0), 0),
      14,
      'the record is fourteen people'
    );
  });

  it('refits the flight to Mid-Water and leaves the roster alone', () => {
    // §3: PR 2 "by refit". The refit is a mission fact and never a roster fact
    // — the Light Scout everybody else fields is unchanged — and it is what
    // makes depth a floor in this mission rather than a bleed: there is water
    // under the gate the court's hulls cannot enter, and they never take crush
    // attrition to learn it.
    const escorts = PROLOGUE_SORROWGATE.parties
      .find((party) => party.slot === PROLOGUE_SORROWGATE.playerSlot)!
      .units.filter((unit) => unit.role === 'escort');
    assert.equal(escorts.length, 4, '§3: four escort craft');
    for (const escort of escorts) {
      assert.equal(escort.pressureRating, 2, `${escort.tag}: the court refit is PR-2`);
    }
    // The Commit needs PR-3 and the refit stops at 2, so the basin is out of
    // reach by the numbers rather than by a rule anybody has to remember. It is
    // the map's only Abyssal Trench, which is also how the ping got down there.
    const map = missionMapById(PROLOGUE_SORROWGATE.mapId)!;
    const commit = map.regions.filter((region) => region.biome === Biome.AbyssalTrench);
    assert.equal(commit.length, 1, '§11: one basin, and the city committed its dead into it');
    assert.ok(
      (commit[0]!.floorM ?? map.floorM ?? 0) > (map.floorM ?? 0),
      '§11: the basin runs deeper than the city above it'
    );
  });

  it('withholds the three prohibitions §3 reads as three', () => {
    // §3: no weapon, no countermeasure, no transmit — and the third is the one
    // that makes the mission's central event something the player cannot answer.
    // Every lock carries its reason, because docs/ui-ux.md greys an affordance
    // out *with the reason attached*: the court does not disable a thing
    // quietly, it strikes the hardpoints in front of everybody.
    const locked = new Set(PROLOGUE_SORROWGATE.locks.map((lock) => lock.ability));
    for (const ability of [
      'weapons',
      'torpedoes',
      'mines',
      'depthCharges',
      'noisemakers',
      'activeSonar',
    ] as const) {
      assert.ok(locked.has(ability), `§3 strikes ${ability} and the literal does not`);
    }
    for (const lock of PROLOGUE_SORROWGATE.locks) {
      assert.ok(lock.reason.trim().length > 0, `${lock.ability} is refused without a reason`);
    }
  });

  it('reads the court adjourning at twenty minutes, and every outcome in register', () => {
    const resolve = PROLOGUE_SORROWGATE.beats.find((beat) => beat.kind === 'resolve')!;
    assert.equal(resolve.atTick, 20 * 60 * SIM.TICK_HZ, '§9: 20:00, the court adjourns');
    // §8's Results table. The strings are the court's reading of a count, not a
    // score — asserted by their opening words so a rewrite in the document is
    // felt here rather than absorbed silently.
    assert.match(PROLOGUE_SORROWGATE.epilogue[0], /^Fourteen out\./);
    // Names no number on purpose: either tender may be the one that gets
    // through, so the court reads what it took rather than a count it did not.
    assert.match(PROLOGUE_SORROWGATE.epilogue[1], /^One tender is through\./);
    assert.match(PROLOGUE_SORROWGATE.epilogue[2], /^The gate is closed\. Fourteen are behind it\./);
  });
});

/**
 * Every string a mission shows a player, with the path it sits at — the words
 * the briefing, the orders panel, the chart, the mission log and the close
 * print verbatim. Authoring keys are skipped by name, and two subtrees whole:
 * a predicate and a condition are rules the server reads, not sentences.
 */
const AUTHORING_KEYS = new Set([
  'note',
  'sound',
  'id',
  'tag',
  'tags',
  'role',
  'region',
  'kind',
  'mapId',
  'scene',
  'campaign',
  'missionId',
  'markerId',
  'viaMarkerId',
  'silenceRole',
  'speakerId',
  'voice',
  'cadre',
  'spent',
  'account',
  'ability',
  'objectiveId',
  'doc',
  'arrayTag',
  'loaded',
  'choiceGroup',
  'silencedByLift',
  'silencedByObjective',
  'unlessMet',
  'onceLost',
  'whileAfloat',
  'onceGone',
  'after',
  'species',
  'pattern',
  'faction',
  'predicate',
  'when',
  'readyIn',
]);
function playerStrings(root: unknown): { path: string; text: string }[] {
  const found: { path: string; text: string }[] = [];
  const walk = (value: unknown, path: string, key: string): void => {
    if (AUTHORING_KEYS.has(key)) return;
    if (typeof value === 'string') found.push({ path, text: value });
    else if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`, key));
    else if (value !== null && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) walk(v, path === '' ? k : `${path}.${k}`, k);
    }
  };
  walk(root, '', '');
  return found;
}

describe('the words a player reads', () => {
  it('carry no markup, no repository reference and no template hole', () => {
    // The panel, the log and the close print authored text verbatim, in plain
    // text: `**The Voice** is home.` reached Nineteen's close with its
    // asterisks on, because the line was copied out of a Markdown table
    // (#1883). A section sign, a doc path or an issue number is a reference
    // only this repository can follow, and a dash before a full stop is a
    // number somebody meant to fill in.
    const RULES: readonly [RegExp, string][] = [
      [/\*|__|`/, 'Markdown, which the client prints as characters'],
      [/§|docs\/|\.md\b|#\d/, 'a reference to the repository'],
      [/\$\{|\{\w+\}|\bTODO\b|\bTBD\b|XXX/, 'a placeholder'],
      [/—\s*\./, 'a dash where a value was meant to go'],
      [/\s{2,}|^\s|\s$/, 'stray whitespace'],
    ];
    const sources: { id: string; root: unknown }[] = [
      ...MISSIONS.map((mission) => ({ id: mission.id, root: mission })),
      ...MISSIONS.map((mission) => ({
        id: `${mission.id} header`,
        root: missionHeaderById(mission.id),
      })),
    ];
    let checked = 0;
    for (const { id, root } of sources) {
      for (const { path, text } of playerStrings(root)) {
        checked += 1;
        for (const [rule, what] of RULES) {
          assert.doesNotMatch(text, rule, `${id} ${path} carries ${what}: "${text}"`);
        }
      }
    }
    assert.ok(checked > 1000, `only ${checked} strings were found, so the walk is broken`);
  });

  it('glosses every row in plain words, transcribed from its document', () => {
    // docs/ui-ux.md §10.5 (#1883). The reading is in the voice of whoever gives
    // the order and may be oblique; the gloss beside it may not. Before this
    // gate 7 of 121 rows carried one, and a cold read of ten missions could not
    // say what most of the others asked.
    //
    // What a plain line has to carry, beyond existing:
    // - every one is the document's own sentence, from §12's *Plain lines in the
    //   panel* table, so the doc stays canonical (CLAUDE.md, "docs came first");
    // - a rule with no counter says its number: a silence order names `SIG n`,
    //   and a hold says when it ends, because neither row prints a figure. One
    //   that binds part of the time counts the hulls keeping it (#2587);
    // - it fits the panel's row: one short line, not a paragraph.
    const MAX_GLOSS = 160;
    for (const mission of MISSIONS) {
      const doc = readFileSync(new URL(`../../../${mission.doc}`, import.meta.url), 'utf8');
      for (const objective of rowsOf(mission)) {
        const where = `${mission.id}: "${objective.id}"`;
        assert.ok(objective.gloss !== undefined, `${where} has no plain gloss beside its reading`);
        for (const gloss of everyGloss(mission, objective)) {
          assert.ok(doc.includes(gloss), `${where}: "${gloss}" is not in ${mission.doc}`);
          assert.ok(gloss.length <= MAX_GLOSS, `${where}: a ${gloss.length}-character gloss`);
        }
        if (objective.predicate.kind === 'quiet' && objective.predicate.during === undefined) {
          const sig = `SIG ${objective.predicate.ceilingSig}`;
          assert.ok(objective.gloss.includes(sig), `${where}: a silence row's gloss names ${sig}`);
        }
        if (objective.predicate.kind === 'endure') {
          assert.match(objective.gloss, /T\+\d|until|countdown/, `${where}: a hold says when`);
        }
      }
      // The minute before an early reading has a row of its own, and a gloss like any other.
      const { lastCall, overCall, metCall, roll } = mission;
      for (const gloss of [
        roll?.all.gloss,
        roll?.some.gloss,
        lastCall?.fetch.gloss,
        lastCall?.settled.gloss,
        overCall?.gloss,
        overCall?.unlessMet?.gloss,
        metCall?.gloss,
      ]) {
        if (gloss === undefined) continue;
        assert.ok(doc.includes(gloss), `${mission.id}: "${gloss}" is not in ${mission.doc}`);
        assert.ok(gloss.length <= MAX_GLOSS, `${mission.id}: a ${gloss.length}-character gloss`);
      }
    }
  });

  it('names in its gloss every marker a row sends the camera to (#1922)', () => {
    // docs/ui-ux.md §10.5: a gloss names "the place by its marker's name". The
    // row is a button that recentres the camera on its marker, and the chart
    // prints that name over the ring, so a gloss saying *the slope marker* for
    // *The Kell Slope* sends the player to a word the screen never shows.
    //
    // Matched without a leading article and ignoring case, because a gloss
    // writes *the Concourse* mid-sentence and *the West Overhang and East
    // Overhang* in a pair. The row's own `gloss` is held, and so are its
    // `spentGlosses`, which explain the same reading, and each other reading that
    // names a way of its own, since the chart rings that place while it is in
    // force. Any other reading may move on, as Standing Wave's held line sends
    // the six north.
    for (const mission of MISSIONS) {
      const markers = new Map(mission.markers.map((marker) => [marker.id, marker]));
      for (const objective of rowsOf(mission)) {
        const readings = [
          ...[objective.gloss, ...(objective.spentGlosses ?? []).map((row) => row.gloss)].map(
            (gloss) => ({ gloss, ids: [objective.markerId, objective.viaMarkerId] })
          ),
          ...(objective.states ?? [])
            .filter((state) => state.viaMarkerId !== undefined || state.markerId !== undefined)
            .map((state) => ({
              gloss: state.gloss,
              // `null` is a reading that rings nowhere, since it sends nobody.
              ids: [
                state.markerId === undefined ? objective.markerId : state.markerId,
                state.viaMarkerId,
              ],
            })),
        ];
        for (const { gloss, ids } of readings) {
          for (const id of ids) {
            if (id === undefined || id === null) continue;
            const name = markers.get(id)?.name;
            assert.ok(name !== undefined, `${mission.id}: marker "${id}" has no name to gloss`);
            const bare = name.replace(/^the\s+/i, '');
            const said = new RegExp(`\\b${bare.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
            assert.match(
              gloss ?? '',
              said,
              `${mission.id}: "${objective.id}" points at "${name}" and a gloss never names it`
            );
          }
        }
      }
    }
  });

  it('rings where a rule sends a hull by the one field the chart draws of a kept rule', () => {
    // docs/ui-ux.md §10.5: a rule that is kept is not done, and keeps the place its reading names for
    // now, which is `viaMarkerId`. The place of its own goes with the row that is met. So a reading of a
    // rule that moved the other one rang nothing (#2627), and no test without a chart could see it.
    let rings = 0;
    for (const mission of MISSIONS) {
      for (const { id, predicate, states = [] } of mission.objectives) {
        if (predicate.kind !== 'survive') continue;
        for (const state of states) {
          assert.equal(
            state.markerId,
            undefined,
            `${mission.id}: "${id}" moves a ring nobody sees`
          );
          if (state.viaMarkerId !== undefined) rings++;
        }
      }
    }
    assert.ok(rings > 2, 'the control: Intake and The Dome each send hulls somewhere by a rule');
  });

  it('tells a task, a rule and a budget apart, and says which rows decide the result', () => {
    // docs/ui-ux.md §10.5 (#1883). Exposure carries three kinds: the readings
    // are a task, the return is read at the close and is the keystone, and
    // classification is a budget no result counts. Item Nine's choice is a
    // record, which its document grades in neither direction, and so is the
    // finding Intake files (#2616), which no result may count either.
    const match = new Match(missionMapById(LEDGER_EXPOSURE.mapId)!, {
      mission: LEDGER_EXPOSURE,
      fauna: false,
      seed: 7,
    });
    for (let tick = 0; tick < SIM.TICK_HZ / SIM.ECHO_HZ; tick++) match.update(1000 / SIM.TICK_HZ);
    const view = match.takeMissionView();
    assert.ok(view, 'the first Echo pass must carry the orders');
    const row = (id: string) => view.objectives.find((objective) => objective.id === id)!;
    assert.equal(row('the-readings').form, undefined, 'a task carries no form');
    assert.equal(row('the-readings').weight, undefined, 'a required row carries no weight');
    assert.equal(row('the-return').form, ObjectiveForm.Close);
    assert.equal(row('the-return').weight, ObjectiveWeight.Critical);
    assert.equal(row('the-tolerance').form, ObjectiveForm.Budget);
    assert.equal(row('the-tolerance').weight, ObjectiveWeight.Optional);
    for (const mission of MISSIONS) {
      for (const objective of mission.objectives) {
        if (objective.record === true) {
          assert.ok(
            ['tolerance', 'extract'].includes(objective.predicate.kind),
            `${mission.id}: a record is a tolerance, or a choice filed by where a hull stands`
          );
          assert.notEqual(objective.terminal, true, `${mission.id}: a record decides a result`);
        }
      }
    }
    const itemNine = MISSIONS.find((mission) => mission.id === 'ledger-item-nine')!;
    assert.equal(itemNine.objectives.find((o) => o.id === 'the-record')!.record, true);
  });
});

describe('the register a line is spoken in', () => {
  /** docs/culture.md §3's five, spelled out so a sixth cannot drift in unnamed. */
  const VOICES: ReadonlySet<MissionVoice> = new Set<MissionVoice>([
    'concern',
    'plateaus',
    'cohorts',
    'order',
    'court',
  ]);

  it('is one of the five voices, on every line in every mission', () => {
    // A typo fails type-check, so what this holds is the other half: the
    // runtime's default — the player's own faction's register — is itself a
    // member of the union, and the literal has not smuggled a `voice` onto a
    // beat kind that does not speak. `missionRuntime.test.ts` plays the four
    // Sorrowgate lines and asserts they arrive as four different registers.
    for (const mission of MISSIONS) {
      assert.ok(VOICES.has(voiceOf(mission.playerFaction)), `${mission.id}: no default voice`);
      const spoken = [...mission.beats, ...(mission.conditionalBeats ?? [])].filter(
        (beat) => beat.kind === 'say'
      );
      for (const beat of spoken) {
        if (beat.voice === undefined) continue;
        assert.ok(VOICES.has(beat.voice), `${mission.id}: "${beat.speaker}" speaks in no register`);
      }
      for (const line of mission.commanderAbility?.lines ?? []) {
        if (line.voice === undefined) continue;
        assert.ok(VOICES.has(line.voice), `${mission.id}: the commander's line is in no register`);
      }
    }
  });

  it('is authored only on the minority spoken by somebody else', () => {
    // The `say` beat's own rule: absent is the player's register, and a
    // `voice` equal to it is a redundancy that would hide the one case the
    // field exists for. Sorrowgate is the exception and says so in its
    // literal — the flight is the court's, not a faction's, so nothing in
    // that chamber speaks as the player and all four are authored.
    for (const mission of MISSIONS) {
      if (mission === PROLOGUE_SORROWGATE) continue;
      const own = voiceOf(mission.playerFaction);
      for (const beat of [...mission.beats, ...(mission.conditionalBeats ?? [])]) {
        if (beat.kind !== 'say') continue;
        assert.notEqual(
          beat.voice,
          own,
          `${mission.id}: "${beat.speaker}" is authored in the player's own register`
        );
      }
    }
  });
});

describe('who is speaking', () => {
  /** docs/audio-direction.md §13's cast, spelled out so a twentieth cannot drift in unnamed. */
  const SPEAKERS: ReadonlySet<MissionSpeaker> = new Set<MissionSpeaker>([
    'varr-kest',
    'osk',
    'tull',
    'marr',
    'anholt',
    'teel',
    'charting-pair',
    'korrin',
    'ossary',
    'adze',
    'sull',
    'vrey',
    'kalliso',
    'halloran',
    'the-grid',
    'the-bloom',
    'those-below',
    'the-chapter',
    'the-record',
  ]);

  /** Every line as the runtime would resolve it, without playing the mission. */
  function resolved(mission: MissionDefinition) {
    const own = voiceOf(mission.playerFaction);
    const lines: Array<{ speaker: string; voice: MissionVoice; speakerId: MissionSpeaker }> = [];
    for (const beat of [...mission.beats, ...(mission.conditionalBeats ?? [])]) {
      if (beat.kind !== 'say') continue;
      const voice = beat.voice ?? own;
      lines.push({
        speaker: beat.speaker,
        voice,
        speakerId: beat.speakerId ?? speakerOf(beat.speaker, voice),
      });
    }
    for (const line of mission.commanderAbility?.lines ?? []) {
      const voice = line.voice ?? own;
      lines.push({
        speaker: line.speaker,
        voice,
        speakerId: line.speakerId ?? speakerOf(line.speaker, voice),
      });
    }
    return lines;
  }

  it('is one of the cast, in its own register, on every line in every mission', () => {
    // The mirror of the register test above: a typo in an authored
    // `speakerId` fails type-check, so what this holds is the resolution —
    // that the runtime's default lands in the union for every speaker string
    // the literals carry, and that the speaker and the register never
    // disagree, because a signature is built inside its register's material
    // and a line signed in another's would fail docs/culture.md §6's test.
    for (const mission of MISSIONS) {
      for (const line of resolved(mission)) {
        assert.ok(SPEAKERS.has(line.speakerId), `${mission.id}: "${line.speaker}" is nobody`);
        assert.equal(
          registerOf(line.speakerId),
          line.voice,
          `${mission.id}: "${line.speaker}" is signed in another register`
        );
      }
    }
  });

  it('names the twelve wherever their names are spoken, and nobody else', () => {
    // docs/characters.md's rule: a voice is a thing that document has an
    // entry for. The literals carry names that are near misses on purpose —
    // Ottilie Marr on the sower is not the Tidespeaker, the Cohort-Prime of
    // the row is not Adze — and a surname match would hand each a voice.
    const named = new Map<string, MissionSpeaker>();
    for (const mission of MISSIONS) {
      for (const line of resolved(mission)) {
        if (line.speakerId === chorusOf(line.voice)) continue;
        const before = named.get(line.speaker);
        if (before !== undefined) assert.equal(before, line.speakerId, line.speaker);
        named.set(line.speaker, line.speakerId);
      }
    }
    assert.equal(speakerOf('Ottilie Marr, on the sower', 'plateaus'), 'the-bloom');
    assert.equal(speakerOf('The Cohort-Prime of the row', 'cohorts'), 'those-below');
    assert.equal(
      speakerOf('Cohort-Prime of Intake 11, on the halls’ channel', 'cohorts'),
      'those-below'
    );
    assert.equal(speakerOf('Cohort-Prime Adze, 9th Trench Cohort', 'cohorts'), 'adze');
    assert.equal(speakerOf('Choirmaster Ivane Sull, at the Collapse', 'order'), 'sull');
    // A name in the wrong register is the string mentioning somebody, not
    // them speaking: the register decides which chorus, the name which member.
    assert.equal(speakerOf('Executor Odile Varr-Kest', 'order'), 'the-chapter');
    // The cast that is actually spent: every one of the fourteen speaks
    // somewhere, and the pair is heard.
    //
    // **Halloran joined them in #726** and the exception that used to sit
    // under this loop — "Halloran speaks in the briefing, which is not a
    // beat" — is gone with it. That line was a description of the tree
    // rather than a rule from a document: nothing in docs/characters.md or
    // docs/mission-sorrowgate.md §12 ever said the court could not speak on
    // a beat, and §12's own argument is the opposite, that the court states
    // facts about the room and they function as instructions. Sorrowgate's
    // opening window now carries four of them (§9), so the census covers the
    // whole cast and is a stronger check than it was with a hole in it.
    const spent = new Set(named.values());
    for (const speaker of SPEAKERS) {
      if (speaker === chorusOf(registerOf(speaker))) continue;
      assert.ok(spent.has(speaker), `${speaker} has a voice and no line`);
    }
  });

  it('is authored only where the string does not say', () => {
    // The `speakerId` field's own rule: a value equal to what the string
    // resolves to is a redundancy that would hide the one case the field
    // exists for. No literal needs it yet, and this is where the first one
    // that does gets argued for.
    for (const mission of MISSIONS) {
      for (const beat of [...mission.beats, ...(mission.conditionalBeats ?? [])]) {
        if (beat.kind !== 'say' || beat.speakerId === undefined) continue;
        const voice = beat.voice ?? voiceOf(mission.playerFaction);
        assert.notEqual(
          beat.speakerId,
          speakerOf(beat.speaker, voice),
          `${mission.id}: "${beat.speaker}" authors the speaker its string already names`
        );
      }
    }
  });

  it('signs the three debts the mission documents named', () => {
    // docs/audio-direction.md §13, "The three debts, paid first": the chair's
    // transmission (Item Nine, conditional), Varr-Kest's two conditional
    // lines (Tolerance), and the pair's 05:30 at the Second Seeding as the
    // player's own — the same voice the concern hears at Prospect.
    const byId = new Map(MISSIONS.map((mission) => [mission.id, mission] as const));
    const lines = (id: string) => {
      const mission = byId.get(id);
      assert.ok(mission, id);
      return resolved(mission);
    };
    const chair = lines('ledger-item-nine').filter((line) => line.speakerId === 'varr-kest');
    assert.equal(chair.length, 2, 'the chair speaks twice at Item Nine, once conditionally');
    assert.ok(chair.some((line) => line.speaker === 'Executor Odile Varr-Kest'));
    const tolerance = lines('ledger-tolerance').filter((line) => line.speakerId === 'varr-kest');
    assert.equal(tolerance.length, 3, 'the opening, and the two Entered.');
    const seeding = lines('seeding-second-seeding').filter(
      (line) => line.speakerId === 'charting-pair'
    );
    assert.equal(seeding.length, 6);
    const prospect = lines('ledger-prospect').filter((line) => line.speakerId === 'charting-pair');
    assert.equal(prospect.length, 1, "heard once from the concern's side");
    assert.equal(prospect[0]!.voice, 'plateaus', 'and in the plateaus, not the concern');
    // Second Chord's Collapse line, which matched the chair's debt.
    const collapse = lines('chord-second-chord').filter(
      (line) => line.speaker === 'Choirmaster Ivane Sull, at the Collapse'
    );
    assert.equal(collapse.length, 1);
    assert.equal(collapse[0]!.speakerId, 'sull');
  });
});

describe('the sounding, as docs/mission-aptitude.md §4 states it', () => {
  /**
   * §4's clause, restated from the prose rather than from the implementation:
   * "taken from within 400 m of a formation, bow on it". Distance by
   * Pythagoras, facing by the angle between the bow and the bearing to the
   * formation against the 45° half-angle docs/systems-echo.md §8 puts in the
   * cone — `Math.acos`, which the runtime deliberately does not call, so the
   * two arrive at the same answer by different arithmetic or one of them is
   * wrong. `echo-parity.test.ts` does this for §8 itself and for its reasons:
   * a reference implementation of the *rule*, which stays meaningful when the
   * rule legitimately changes because it changes with it.
   */
  function holdsBySpec(
    sounding: MissionSounding,
    headingRad: number,
    hullX: number,
    hullY: number
  ): boolean {
    const dx = sounding.x - hullX;
    const dy = sounding.y - hullY;
    if (Math.sqrt(dx * dx + dy * dy) > sounding.radiusM) return false;
    const bearing = Math.atan2(dy, dx);
    // Wrapped into (-π, π], because a bow at 3.1 rad and a bearing at −3.1 are
    // a tenth of a radian apart and not six.
    const off = Math.abs(
      Math.atan2(Math.sin(bearing - headingRad), Math.cos(bearing - headingRad))
    );
    // A nanoradian of slack, for `SECTOR_EDGE_EPSILON`'s reason arriving in the
    // other arithmetic: §8's "within 45° either side" is inclusive, and a bow
    // at exactly 45° off the bearing comes back as 45.000000000000007° once it
    // has been through a sine and a cosine. Without it this reference would put
    // a standing §8 puts in the cone outside it, and would be checking
    // `soundingHolds` against a rounding error rather than against the prose.
    return off <= (DIRECTIONAL_SIGNATURE.CONE_HALF_ANGLE_DEG * Math.PI) / 180 + 1e-9;
  }

  const FORMATION: MissionSounding = {
    id: 'reference',
    tag: 'sounder',
    x: 4000,
    y: 4000,
    // §4's own numbers, so the case this suite reasons about is the case the
    // mission will author: 400 m, twenty seconds at 5 Hz, and the Sounding
    // Spire's active figure.
    radiusM: 400,
    holdTicks: 20 * SIM.TICK_HZ,
    sig: 80,
    note: 'the reference formation',
  };

  it('agrees with the prose over a sweep of bows and standings', () => {
    // Deliberately dense around both boundaries — the radius and the 45° edge —
    // because those are the two places a fast test and a slow one can disagree
    // without either looking wrong.
    let inCone = 0;
    for (let bearingDeg = 0; bearingDeg < 360; bearingDeg += 7) {
      // Two ranges are deliberately absent, and both because the prose has no
      // rule for `holdsBySpec` to restate there. At zero there is no bearing to
      // the formation, so "bow on it" states nothing. At exactly the radius the
      // standing is not placeable: a hull put here by `cos`/`sin` at nominally
      // 400 m comes back from `hypot` a unit in the last place either side of
      // it, depending on the bearing, so the sweep would be adjudicating
      // `Math.sin` rather than §4. Both are pinned on their own below, at
      // coordinates whose arithmetic is exact.
      for (const range of [50, 200, 399, 401, 560]) {
        const bearing = (bearingDeg * Math.PI) / 180;
        const hullX = FORMATION.x - Math.cos(bearing) * range;
        const hullY = FORMATION.y - Math.sin(bearing) * range;
        for (let headingDeg = 0; headingDeg < 360; headingDeg += 5) {
          const heading = (headingDeg * Math.PI) / 180;
          const held = soundingHolds(FORMATION, heading, hullX, hullY, 900);
          assert.equal(
            held,
            holdsBySpec(FORMATION, heading, hullX, hullY),
            `bearing ${bearingDeg}° at ${range} m, bow ${headingDeg}°`
          );
          if (held) inCone++;
        }
      }
    }
    // The sweep is only worth anything if it visited both answers, and a
    // quarter of the circle ahead is a quarter of the bows at every standing
    // inside the radius. Asserted rather than assumed, so a `soundingHolds`
    // that returned false for everything could not pass this test by agreeing
    // with a `holdsBySpec` that had been broken the same way.
    assert.ok(inCone > 0, 'no standing in the sweep was ever bow-on');
  });

  it('holds nothing from inside the radius with the bow pointed away', () => {
    // The mechanism, in one assertion. A sounding aimed at the survey is heard
    // from most of the map and the same sounding aimed away is heard from six
    // hundred metres (§4), which is only a decision the player makes if
    // pointing it the short way fails to take it. Two hundred metres due west
    // of the formation: bow east is on it, bow west is away from it, and the
    // hull has not moved.
    const hullX = FORMATION.x - 200;
    const hullY = FORMATION.y;
    assert.equal(soundingHolds(FORMATION, 0, hullX, hullY, 900), true, 'bow on the formation');
    assert.equal(soundingHolds(FORMATION, Math.PI, hullX, hullY, 900), false, 'bow away from it');
    // And the beams, which are the sectors §4 prices at 0.35 rather than
    // excludes: they are not the cone, so they do not take the sounding.
    assert.equal(soundingHolds(FORMATION, Math.PI / 2, hullX, hullY, 900), false, 'beam on');
    assert.equal(soundingHolds(FORMATION, -Math.PI / 2, hullX, hullY, 900), false, 'other beam');
  });

  it('holds nothing from outside the radius, however well aimed', () => {
    // Due west of the formation, so `dx` is the range exactly and `dy` is zero:
    // the one bearing on which "within 400 m" can be asserted at 400 m without
    // a float standing in for it. §4's radius is inclusive, so the metre itself
    // is inside.
    assert.equal(soundingHolds(FORMATION, 0, FORMATION.x - 401, FORMATION.y, 900), false);
    assert.equal(soundingHolds(FORMATION, 0, FORMATION.x - 400, FORMATION.y, 900), true);
    assert.equal(soundingHolds(FORMATION, 0, FORMATION.x - 399, FORMATION.y, 900), true);
  });

  it('measures the reach through the water where the formation says how deep it lies (#2581)', () => {
    // docs/mission-prospect.md §6: a face on a floor is not within 400 m of a hull 1,200 m over it.
    const sunk = { ...FORMATION, depthM: 2600 };
    const from = (acrossM: number, depthM: number) =>
      soundingHolds(sunk, 0, FORMATION.x - acrossM, FORMATION.y, depthM);
    assert.equal(from(0, 1400), false, 'straight over it, and out of reach');
    assert.equal(from(0, 2200), true, 'the same 400 m, downward');
    assert.equal(from(0, 2199), false);
    assert.equal(from(240, 2280), true, '240 across and 320 up is 400');
    assert.equal(from(241, 2280), false);
    assert.equal(
      soundingHolds(FORMATION, 0, FORMATION.x, FORMATION.y, 1400),
      true,
      'and one with no depth of its own is asked in plan, as it always was'
    );
  });

  it('sounds a formation the hull is sitting on, whatever its bow', () => {
    // The degenerate question, answered rather than left to fall out: at zero
    // range every bearing to the formation is every bearing, and a hull that
    // has parked on the thing it is reading is plainly reading it. Pinned
    // because it is the one case where the sector arithmetic and the prose
    // cannot be checked against each other — no authored 400 m radius asks it,
    // and a future `soundingHolds` that rejected it would be a hold no player
    // could take by driving *closer*.
    for (const headingDeg of [0, 90, 180, 270]) {
      assert.equal(
        soundingHolds(FORMATION, (headingDeg * Math.PI) / 180, FORMATION.x, FORMATION.y, 900),
        true,
        `bow ${headingDeg}° on the point itself`
      );
    }
  });

  it('resets a broken hold rather than pausing it', () => {
    // The one decision this mechanism makes that `MissionLift`'s does not, and
    // the reason it is a decision: §4 says a sounding is *held* for twenty
    // seconds, and a held tone assembled out of broken fragments would teach
    // the opposite of the lesson. A cut is work done to rock and resumes where
    // it stood; a sounding starts again.
    const interval = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);
    let held = 0;
    for (let pass = 0; pass < 30; pass++) held = accrueSounding(held, true, interval);
    assert.equal(held, 30 * interval, 'an unbroken hold accrues every interval');
    assert.equal(accrueSounding(held, false, interval), 0, 'a broken hold is spent');
    assert.equal(
      accrueSounding(accrueSounding(held, false, interval), true, interval),
      interval,
      'and resuming starts from nothing'
    );
  });
});

describe('a beat fired by a condition, as docs/mission-aptitude.md §13 asks for it', () => {
  /**
   * §13's clause, restated from the prose rather than from the implementation:
   * "a beat with a predicate instead of an `atTick`". A beat fires on the first
   * mission tick its condition is met, and once. So over a sequence of readings
   * the answer is the index of the first `true` and nothing else — computed
   * here by `indexOf`, which `dueConditionalBeats` deliberately does not call,
   * so the two arrive at the same answer by different arithmetic or one of them
   * is wrong. The sounding suite above does this for §4 and `echo-parity.test.ts`
   * for §8, and for the same reason: a reference implementation of the *rule*,
   * which stays meaningful when the rule legitimately changes because it
   * changes with it.
   */
  function firesBySpec(readings: readonly boolean[]): number[] {
    const first = readings.indexOf(true);
    return first === -1 ? [] : [first];
  }

  /** A beat whose effect is beside the point; only `when` is under test here. */
  const REFERENCE: MissionConditionalBeat = {
    when: { kind: 'endure', ticks: 0 },
    kind: 'say',
    speaker: 'reference',
    text: 'the condition came true',
    note: 'the reference conditional beat',
  };

  /** Drive one beat over a sequence of readings, returning the passes it fired on. */
  function firedOn(readings: readonly boolean[]): number[] {
    const fired = new Set<number>();
    const passes: number[] = [];
    readings.forEach((reading, pass) => {
      const due = dueConditionalBeats([REFERENCE], fired, () => reading);
      for (const index of due) fired.add(index);
      if (due.length > 0) passes.push(pass);
    });
    return passes;
  }

  it('fires on the first pass its condition is met, over every shape of reading', () => {
    // The fourth and fifth are the ones worth having: a condition that stops
    // being true must not un-fire the beat, and one that comes true a second
    // time must not fire it again. `tolerance` is monotone so neither can
    // happen to §5, but the mechanism deliberately does not care which
    // predicate it is given, and `quiet` is standing (`isStanding`).
    for (const readings of [
      [false, false, false],
      [true, true, true],
      [false, false, true, true],
      [false, true, true, false, false],
      [false, true, false, true, false, true],
      [],
    ]) {
      assert.deepEqual(
        firedOn(readings),
        firesBySpec(readings),
        `readings ${JSON.stringify(readings)}`
      );
    }
  });

  it('fires two beats whose conditions come true together, in authored order', () => {
    // A schedule may author two beats at one tick and both happen; this list
    // has no order of its own, so the only order available is the order they
    // are written in, and it is worth pinning that it is that one.
    const beats = [REFERENCE, { ...REFERENCE, speaker: 'second' }];
    assert.deepEqual(
      dueConditionalBeats(beats, new Set(), () => true),
      [0, 1]
    );
    assert.deepEqual(
      dueConditionalBeats(beats, new Set([0]), () => true),
      [1]
    );
    assert.deepEqual(
      dueConditionalBeats(beats, new Set([0, 1]), () => true),
      []
    );
  });

  it("stops the coring at twenty seconds and recalls at thirty, as §5's tolerance runs", () => {
    // §5, in the two sentences this row exists to author: "at twenty seconds —
    // ten short of the tolerance — the barge stops coring", and at thirty
    // "Bramm files a contact rather than a fault [...] and the Third recalls
    // the party". Both hang off one cumulative tally, which is why they are two
    // beats over one predicate kind rather than a mechanism of their own.
    //
    // The tally is reasoned from the prose here rather than read off the
    // runtime: a party standing at Classification accrues one Echo interval of
    // sim ticks per mission tick (`applyTolerance`'s arithmetic, which §5's
    // "thirty seconds" is wall clock rather than a count of readings), so the
    // pass a threshold falls on is its tick count divided by that interval. No
    // `isMet` anywhere in this test — the comparison is the one §5 states.
    const interval = Math.round(SIM.TICK_HZ / SIM.ECHO_HZ);
    const coring: MissionConditionalBeat = {
      when: { kind: 'tolerance', ticks: 20 * SIM.TICK_HZ, tier: ResolutionTier.Classification },
      kind: 'silent',
      tag: 'survey-barge',
      active: true,
      note: '§5: SIG 55 goes to idle, and a thing going quiet is the loudest event available',
    };
    const recall: MissionConditionalBeat = {
      when: { kind: 'tolerance', ticks: 30 * SIM.TICK_HZ, tier: ResolutionTier.Classification },
      kind: 'say',
      speaker: 'Surveyor Ade Bramm',
      text: 'Filing a contact.',
      note: '§5: not a mission failure — from here the mission is an extraction',
    };

    const fired = new Set<number>();
    const firedOnPass = new Map<number, number>();
    // Forty seconds of unbroken Classification, which is ten more than §5 has
    // any interest in: the tolerance is capped and the beats are spent.
    for (let pass = 0; pass * interval <= 40 * SIM.TICK_HZ; pass++) {
      const exposedTicks = pass * interval;
      const due = dueConditionalBeats(
        [coring, recall],
        fired,
        (beat) => beat.when.kind === 'tolerance' && exposedTicks >= beat.when.ticks
      );
      for (const index of due) {
        fired.add(index);
        firedOnPass.set(index, pass);
      }
    }

    const coringPass = firedOnPass.get(0);
    const recallPass = firedOnPass.get(1);
    assert.equal(coringPass, Math.ceil((20 * SIM.TICK_HZ) / interval), '§5: twenty seconds');
    assert.equal(recallPass, Math.ceil((30 * SIM.TICK_HZ) / interval), '§5: thirty seconds');
    assert.equal(
      ((recallPass ?? 0) - (coringPass ?? 0)) * interval,
      10 * SIM.TICK_HZ,
      "§5: the warning is ten seconds, and campaign.md §10's sixty are the column behind it"
    );
  });

  it('names only things the mission actually placed', () => {
    // The schedule's own version of this test walks in order and lets a
    // creature beat spawn the tag a later beat names. This list has no order,
    // so it cannot: a conditional beat either names something the mission
    // placed or carries its own spawn, and there is no earlier beat for it to
    // lean on.
    for (const mission of MISSIONS) {
      const placed = authoredTags(mission);
      const regions = new Set(mission.regions.map((region) => region.id));
      for (const beat of mission.conditionalBeats ?? []) {
        if (beat.kind === 'say') continue;
        if (beat.kind === 'objective') {
          assert.ok(
            mission.objectives.some((objective) => objective.id === beat.id),
            `${mission.id}: a conditional beat sets objective "${beat.id}", which is not authored`
          );
          continue;
        }
        if (beat.kind === 'ground') {
          assert.ok(
            regions.has(beat.region),
            `${mission.id}: a conditional ground beat names region "${beat.region}"`
          );
          continue;
        }
        if (beat.kind === 'strike') {
          assert.ok(
            regions.has(beat.region),
            `${mission.id}: a conditional strike beat names region "${beat.region}"`
          );
          continue;
        }
        if (beat.kind === 'creature' && !placed.has(beat.tag)) {
          assert.ok(
            beat.spawnAt !== undefined && beat.species !== undefined,
            `${mission.id}: conditional beat for "${beat.tag}" neither places it nor spawns it`
          );
          continue;
        }
        if (beat.kind === 'bell' || beat.kind === 'complaint') continue;
        assert.ok(
          placed.has(beat.tag),
          `${mission.id}: a conditional ${beat.kind} beat names "${beat.tag}", ` +
            `which nothing places`
        );
      }
    }
  });

  it('keys every condition on a role and a region the mission authors', () => {
    // `progressOf`'s reason, arriving at a beat instead of at an objective and
    // costing more: an objective pointed at a misspelt region reads as a
    // mission being failed, and a *beat* pointed at one simply never fires —
    // the recall that does not happen, with nothing on screen to say so.
    for (const mission of MISSIONS) {
      const regions = new Set(mission.regions.map((region) => region.id));
      const roles = new Set(
        mission.parties
          .filter((party) => party.slot === mission.playerSlot)
          .flatMap((party) => party.units)
          .map((unit) => unit.role)
          .filter((role): role is string => role !== undefined)
      );
      for (const beat of mission.conditionalBeats ?? []) {
        const when = beat.when;
        if (when.kind === 'extract') {
          assert.ok(
            regions.has(when.region),
            `${mission.id}: a condition on region "${when.region}"`
          );
        }
        const role = 'role' in when ? when.role : undefined;
        if (role !== undefined) {
          assert.ok(roles.has(role), `${mission.id}: a condition on role "${role}"`);
        }
      }
    }
  });
});
