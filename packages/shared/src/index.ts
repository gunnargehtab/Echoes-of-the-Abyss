/**
 * @echoes/shared — the single source of truth for simulation rules.
 *
 * Both the authoritative server and the client import from here so that the
 * numbers in docs/systems-echo.md and docs/systems-depth.md are transcribed
 * exactly once. If a constant appears in two packages, it will eventually
 * disagree with itself; put it here instead.
 */

export * from './types.js';
export * from './constants.js';
export * from './economy.js';
export * from './echo.js';
export * from './echoDelta.js';
export * from './units.js';
export * from './structures.js';
export * from './refits.js';
export * from './sites.js';
export * from './rank.js';
export * from './ordnance.js';
export * from './combat.js';
export * from './fauna.js';
export * from './maps.js';
export * from './ground.js';
export * from './world.js';
export * from './rift.js';
export * from './missions.js';
export * from './wire.js';
export * from './reports.js';
