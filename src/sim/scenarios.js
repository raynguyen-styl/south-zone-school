/**
 * scenarios.js — the four faults the demonstration is built around.
 *
 * **A SCENARIO FINDS ITS ROOM BY KIND, NEVER BY NAME.** Each one asks its host campus for
 * a corridor, or a washroom, or any instrumented room — so moving a scenario to a
 * different school is one line in `roster.js` and nothing here changes.
 * `qa/no-campus-literals.mjs` enforces that this file cannot name a school even by
 * accident.
 *
 * A scenario produces DEVIATIONS — overrides the engine applies when it generates a
 * reading — rather than conditions. The conditions come out of `thresholds.js` like every
 * other condition, which is the point: a scripted fault and an emergent one travel the
 * same code path, so nothing on screen is special-cased for the demo.
 *
 * @module sim/scenarios
 */

import { DRAW_DEAD_FRACTION, LUX_FAULT_FRACTION } from '../data/thresholds.js';
import { registryFor } from '../data/registry.js';
import { SCENARIOS, SCENARIO_HOSTS } from '../data/roster.js';

/**
 * Instrumented rooms of a kind at a campus.
 * @param {object} registry the registry
 * @param {string} kind the room kind
 * @returns {Array<object>} the rooms
 */
function instrumented(registry, kind) {
  return registry.rooms.filter((r) => r.instrumented && r.kind === kind);
}

/**
 * Devices of a type in a room.
 * @param {object} registry the registry
 * @param {string} roomId the room
 * @param {string} type the sensor type
 * @returns {Array<object>} the devices
 */
function devicesOfType(registry, roomId, type) {
  return registry.devices.filter((d) => d.roomId === roomId && d.type === type);
}

/**
 * Scenario 1 — three burnt luminaires on a lit corridor.
 *
 * The three lamps report under the lux fault fraction while their circuit is still
 * drawing current. That pair is what `classifyLighting` uses to return `LAMP_FAULT`
 * rather than `LUMINAIRE_FAULT`, and it is the difference between the dispatch saying
 * *three 28W LED tubes* and saying *send someone to look*.
 *
 * Three, not one, because Build Brief §2's opening line is three burnt lights found on a
 * morning walk — and because one is an anecdote where three is a route.
 *
 * @param {number} seed the run seed
 * @returns {Array<object>} deviations
 */
export function burntLighting(seed) {
  const campusId = SCENARIO_HOSTS['burnt-lighting'];
  const registry = registryFor(campusId, seed);

  // THREE DISTINCT LUMINAIRES, AND THE SEARCH WIDENS UNTIL IT HAS THEM.
  //
  // Indexing corridors modulo their count returned the same room twice at a campus with
  // only two instrumented corridors, and because deviations are keyed by topic the third
  // silently overwrote the first — two burnt lamps on screen while the presenter says
  // three. Preferring circulation space and then falling back to any lit room fixes that
  // and one worse failure: at some seeds the host campus instruments only two circulation
  // rooms, and a hard requirement for three CRASHED THE APPLICATION AT BOOT. A presenter
  // who reaches for `?seed=` mid-rehearsal must not be able to take the demo down.
  //
  // Corridors first because that is where the morning walk finds burnt lamps, but the
  // fault is equally true of a staircase or a hall, and the dispatch reads the room from
  // the registry rather than assuming one.
  const byKind = (kind) => instrumented(registry, kind);
  const preferred = [...byKind('corridor'), ...byKind('staircase')];
  const rest = registry.rooms.filter(
    (r) => r.instrumented && r.kind !== 'corridor' && r.kind !== 'staircase',
  );
  const candidates = [...preferred, ...rest]
    .flatMap((room) => devicesOfType(registry, room.id, 'light-presence'));

  const chosen = [];
  const seen = new Set();
  for (const lamp of candidates) {
    if (seen.has(lamp.topic)) continue;
    seen.add(lamp.topic);
    chosen.push(lamp);
    if (chosen.length === 3) break;
  }
  if (chosen.length < 3) {
    // Every room kind in the taxonomy carries a luminaire and every campus is instrumented
    // to at least 35 devices, so reaching here means the registry generator has changed
    // shape rather than that this campus is unusual.
    throw new Error(
      `scenario "burnt-lighting" needs three luminaires at ${campusId} and found ${chosen.length}`,
    );
  }

  return chosen.map((lamp) => ({
    topic: lamp.topic,
    scenario: 'burnt-lighting',
    // Below the lux fault fraction, so the light test trips.
    luxFraction: LUX_FAULT_FRACTION * 0.3,
    // BELOW the dead-circuit fraction too, because a burnt tube stops drawing current.
    // `classifyLighting` reads low lux WITH low draw as a failed LAMP, and low lux with
    // normal draw as a failed driver. Setting this above the fraction — as this scenario
    // first did — reports a dead luminaire, and the dispatch then orders the wrong part.
    wattsFraction: DRAW_DEAD_FRACTION * 0.2,
  }));
}

/**
 * Scenario 2 — a washroom leak with ammonia above the short-term exposure limit.
 *
 * Two conditions from ONE root cause, in one room: continuous flow with nobody in the
 * cubicles, and ammonia at 38.4 ppm. They are raised separately because they cross
 * separate thresholds, and the campus twin has to show them together because a technician
 * sent for one will find the other.
 *
 * 38.4 ppm is above the 35 ppm short-term permissible exposure level in the First
 * Schedule of Singapore's WSH (General Provisions) Regulations. The figure is the Build
 * Brief's; the citation is what makes it actionable rather than alarming.
 *
 * @param {number} seed the run seed
 * @returns {Array<object>} deviations
 */
export function washroomHazard(seed) {
  const campusId = SCENARIO_HOSTS['washroom-hazard'];
  const registry = registryFor(campusId, seed);
  const washrooms = instrumented(registry, 'washroom');
  if (washrooms.length === 0) {
    throw new Error(
      `scenario "washroom-hazard" needs an instrumented washroom at ${campusId} and found none`,
    );
  }
  const room = washrooms[0];
  const out = [];

  const [flow] = devicesOfType(registry, room.id, 'water-flow');
  if (flow) {
    out.push({
      topic: flow.topic,
      scenario: 'washroom-hazard',
      // Continuous, well above the leak threshold, and it does not stop between uses.
      flow_lpm: 9.4,
    });
  }

  const [air] = devicesOfType(registry, room.id, 'washroom-air');
  if (air) out.push({ topic: air.topic, scenario: 'washroom-hazard', nh3_ppm: 38.4 });

  // Nobody in the cubicles. This is what turns "water is running" into "water is running
  // with no one here", which is the difference between a tap and a leak.
  for (const cubicle of devicesOfType(registry, room.id, 'cubicle-occupancy')) {
    out.push({ topic: cubicle.topic, scenario: 'washroom-hazard', occupied: 0 });
  }

  if (out.length === 0) {
    throw new Error(`scenario "washroom-hazard" found no washroom devices at ${campusId}`);
  }
  return out;
}

/**
 * Scenario 3 — a sensor that stops.
 *
 * Deliberately the least spectacular of the three, and the one that matters most. Nothing
 * changes except that a device stops reporting. No value moves, no threshold is crossed,
 * and there is nothing for a chart to draw.
 *
 * Every monitoring product in this market renders this as a zero. Showing the word
 * `STALE`, with the last known value explicitly withheld, is DoD 3 and is worth more to
 * this pitch than any chart in the deck.
 *
 * @param {number} seed the run seed
 * @returns {Array<object>} deviations
 */
export function silentSensor(seed) {
  const campusId = SCENARIO_HOSTS['silent-sensor'];
  const registry = registryFor(campusId, seed);
  // Any instrumented room will do — the point is the silence, not the room. Sorted by id
  // so the same device goes quiet every run and the presenter can point at it in advance.
  const candidates = registry.devices
    .filter((d) => d.kind === 'washroom' || d.kind === 'corridor')
    .sort((a, b) => a.id.localeCompare(b.id));
  if (candidates.length === 0) {
    throw new Error(`scenario "silent-sensor" found no device to silence at ${campusId}`);
  }
  return [{
    topic: candidates[0].topic,
    scenario: 'silent-sensor',
    silenced: true,
  }];
}

/**
 * Scenario 4 — a plant room door propped open.
 *
 * **THE EIGHTH DOMAIN, WHICH HAD NEVER SHOWN ANYTHING.** `security-access` has exactly one
 * sensor type and the condition rules returned early for every discrete type, so the
 * domain was declared on the taxonomy sheet and permanently empty on screen at all 48
 * campuses. That is the one claim in the build an evaluator could falsify in under a
 * minute, by filtering the campus twin and finding nothing there.
 *
 * A plant room because it is where a school keeps switchgear and water plant, which is
 * what makes the door standing open a critical fact rather than an untidy one. The
 * severity comes from the room kind in `conditionsFrom`, not from this scenario — a
 * scripted fault and an emergent one travel the same path, so nothing on screen is
 * special-cased for the demonstration.
 *
 * `held_open`, NOT `open`. An open door is somebody walking through it; the contact's own
 * held-open timer is what produces a condition, and scripting `open` would have raised
 * nothing at all.
 *
 * @param {number} seed the run seed
 * @returns {Array<object>} deviations
 */
export function plantRoomDoor(seed) {
  const campusId = SCENARIO_HOSTS['plant-room-door'];
  const registry = registryFor(campusId, seed);

  // PLANT ROOM FIRST, THEN ANY DOOR AT ALL.
  //
  // A hard requirement for a plant room would crash the application at boot on any seed
  // whose registry gave this campus none — which is exactly how `burntLighting` took the
  // demo down once, when it insisted on three instrumented corridors. A presenter
  // reaching for `?seed=` mid-rehearsal must not be able to break the build, and the
  // fallback still tells a true story: the rule reads the room from the registry, so a
  // laboratory door is CRITICAL and a staircase door is a WARNING without this file
  // knowing either.
  const preferred = instrumented(registry, 'plant-room');
  const rest = registry.rooms.filter((r) => r.instrumented && r.kind !== 'plant-room');
  const door = [...preferred, ...rest]
    .flatMap((room) => devicesOfType(registry, room.id, 'door-contact'))[0];

  if (!door) {
    throw new Error(
      `scenario "plant-room-door" needs a door contact at ${campusId} and found none`,
    );
  }

  return [{
    topic: door.topic,
    scenario: 'plant-room-door',
    held_open: 1,
  }];
}

/**
 * Every scripted deviation.
 *
 * @param {number} seed the run seed
 * @returns {Array<object>} the deviations
 */
export function allDeviations(seed) {
  return [
    ...burntLighting(seed),
    ...washroomHazard(seed),
    ...silentSensor(seed),
    ...plantRoomDoor(seed),
  ];
}

/**
 * The campuses a scenario touches, for the portfolio's benefit.
 * @returns {string[]} campus ids
 */
export function scenarioCampusIds() {
  return SCENARIOS.map((s) => s.campusId);
}
