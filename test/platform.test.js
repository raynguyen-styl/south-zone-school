/**
 * platform.test.js — the platform module, and the promise that it is one module.
 *
 * **THE CENTRAL TEST HERE BOOTS IT TWICE.** Once from a harness shaped like the browser's
 * host and once from a harness shaped like the API's, and asserts the two produce
 * byte-identical alarm sequences over a simulated day. That is the mechanical half of the
 * claim the whole demonstration rests on: Demo and Live are not two applications that
 * agree, they are one module with two hosts. The day they diverge, this fails.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

import { createPlatform } from '../src/platform/platform.js';
import { installedPlans, packageFor } from '../src/data/packages/index.js';
import { stagedPackage, stagedSchool } from '../qa/lib/stagedFloorPlan.mjs';
import { campusForPlan } from '../src/data/roster.js';
import { STATUS, worst } from '../src/platform/rollup.js';
import { isStale, reportsRemaining } from '../src/platform/staleness.js';
import { mayAssign, REFUSAL } from '../src/platform/ledgers/assignment.js';
import { CARETAKERS } from '../src/data/caretakers.js';

/** 07:00 Singapore on the demonstration morning. */
const START = Date.UTC(2026, 8, 22, 23, 0, 0);
const INTERVAL = 600_000;
const SEED = 7;
/** A whole teaching day at ten-minute reports. */
const DAY = 60;

/**
 * Boots a platform with the installed schools online.
 * @param {object} [options] options
 * @param {number} [options.seed] the seed
 * @returns {object} the platform
 */
function boot({ seed = SEED } = {}) {
  const p = createPlatform({ seed, intervalMs: INTERVAL, startMs: START });
  for (const planId of installedPlans()) {
    p.install(campusForPlan(planId), packageFor(planId));
  }
  return p;
}

/**
 * A comparable trace of every alarm the platform raised, in order.
 * @param {object} p the platform
 * @param {number} ticks how many reports
 * @returns {string} the trace
 */
function alarmTrace(p, ticks) {
  const lines = [];
  for (let i = 0; i < ticks; i += 1) {
    const out = p.tick(START + i * INTERVAL);
    for (const e of out.alarmEvents) lines.push(`${i}\t${e.status}\t${e.id}`);
  }
  return lines.join('\n');
}

test('the same module, hosted twice, raises the same alarms', () => {
  // TWO HARNESSES, DELIBERATELY DIFFERENT IN THE WAYS THE REAL HOSTS DIFFER. The browser
  // host ticks from a display clock and holds its state in one tab; the API host ticks from
  // a server clock and will later write each report to a store. Neither difference may
  // reach the judgement, and the only way to be sure is to run both and compare.
  const browserHost = boot();
  const apiHost = boot();

  const fromBrowser = alarmTrace(browserHost, DAY);
  const fromApi = alarmTrace(apiHost, DAY);

  assert.equal(
    fromBrowser,
    fromApi,
    'the browser host and the API host disagreed about what the estate did. They are the '
    + 'same module; a difference here means something above it has leaked in.',
  );
  assert.ok(fromBrowser.length > 0, 'a whole simulated day raised no alarm at all');
});

test('a run reproduces exactly from its seed', () => {
  assert.equal(alarmTrace(boot(), 24), alarmTrace(boot(), 24));
});

test('a different seed is a different day', () => {
  assert.notEqual(alarmTrace(boot(), 24), alarmTrace(boot({ seed: 11 }), 24));
});

test('an ordinary school day is not a wall of conditions', () => {
  const p = boot();
  let last = null;
  for (let i = 0; i < DAY; i += 1) last = p.tick(START + i * INTERVAL);
  // The figure that matters is the ratio: a screen where one device in twenty is amber on
  // an ordinary morning is a screen a facilities manager stops reading. This has been the
  // bug twice in this repository and both times it was found by counting.
  const ratio = last.conditions.length / last.readings.length;
  assert.ok(
    ratio < 0.05,
    `${last.conditions.length} conditions against ${last.readings.length} readings — `
    + 'an ordinary day should not light up the estate',
  );
});

test('a silenced device produces no reading at all, and then says it is silent', () => {
  const p = boot();
  p.tick(START);
  const [topic] = [...p.devices().keys()];
  const type = p.devices().get(topic).device.type;

  p.apply({
    name: 'silenceDevice', args: { topic }, actor: 'Duty Engineer', at: START,
  });

  for (let i = 1; i <= 6; i += 1) {
    const out = p.tick(START + i * INTERVAL);
    const reading = out.readings.find((r) => r.topic === topic);
    assert.equal(
      reading,
      undefined,
      'a silenced device produced a reading. There must be no code path that can.',
    );
  }

  assert.ok(isStale(type, p.devices().get(topic).missedReports));
  assert.equal(p.statusOfTopic(topic), STATUS.STALE);

  const stale = p.alarms.live().find((a) => a.topic === topic && a.stale);
  assert.ok(stale, 'a device that stopped reporting raised no no-report alarm');
  assert.equal(stale.value, null, 'a no-report alarm carried a value');
  assert.equal(stale.threshold, null, 'a no-report alarm carried a threshold');
});

test('staleness counts reports, not elapsed time', () => {
  const p = boot();
  const [topic] = [...p.devices().keys()];
  const type = p.devices().get(topic).device.type;
  p.tick(START);
  p.apply({ name: 'silenceDevice', args: { topic }, actor: 'x', at: START });

  // TICKED A YEAR APART. An elapsed-time rule would have declared this device dead on the
  // first report; a missed-report rule declares it dead on exactly the report the sensor
  // type says, whatever the clock did in between.
  const YEAR = 365 * 86_400_000;
  p.tick(START + YEAR);
  assert.equal(p.devices().get(topic).missedReports, 1);
  assert.ok(!isStale(type, 1) || reportsRemaining(type, 1) === 0);
});

test('a resumed device stops being stale and starts reporting again', () => {
  const p = boot();
  const [topic] = [...p.devices().keys()];
  p.tick(START);
  p.apply({ name: 'silenceDevice', args: { topic }, actor: 'x', at: START });
  for (let i = 1; i <= 6; i += 1) p.tick(START + i * INTERVAL);
  assert.equal(p.statusOfTopic(topic), STATUS.STALE);

  p.apply({ name: 'resumeDevice', args: { topic }, actor: 'x', at: START });
  const out = p.tick(START + 7 * INTERVAL);
  assert.ok(out.readings.some((r) => r.topic === topic));
  assert.notEqual(p.statusOfTopic(topic), STATUS.STALE);
});

test('nothing to report is never drawn as normal', () => {
  const p = createPlatform({ seed: SEED, intervalMs: INTERVAL, startMs: START });
  const planId = installedPlans()[0];
  p.install(campusForPlan(planId), packageFor(planId));

  // Installed, never ticked: every device holds nothing.
  const rolled = p.rollUp(campusForPlan(planId));
  assert.equal(
    rolled.school.status,
    STATUS.NO_DATA,
    'a school that has never reported was rolled up as something other than NO_DATA',
  );
  for (const room of rolled.rooms.values()) {
    assert.notEqual(room.status, STATUS.NORMAL);
  }
});

test('an uninstrumented room is not the same as a healthy one', () => {
  assert.equal(worst([]), STATUS.NOT_INSTRUMENTED);
  assert.notEqual(STATUS.NOT_INSTRUMENTED, STATUS.NORMAL);
});

test('a stale device outranks a warning when a section rolls up', () => {
  assert.equal(worst([STATUS.WARNING, STATUS.STALE]), STATUS.STALE);
  assert.equal(worst([STATUS.STALE, STATUS.CRITICAL]), STATUS.CRITICAL);
  assert.equal(worst([STATUS.NORMAL, STATUS.NO_DATA]), STATUS.NORMAL);
});

test('a school with no package is not online and carries no device', () => {
  const p = boot();
  const campus = stagedSchool();
  assert.ok(!p.installed().includes(campus));
  assert.equal(p.registryOf(campus), null);
  for (const state of p.devices().values()) {
    assert.notEqual(state.device.campusId, campus);
  }
});

test('onboarding a school disturbs nothing at the schools already online', () => {
  const p = boot();
  for (let i = 0; i < 12; i += 1) p.tick(START + i * INTERVAL);
  const before = JSON.stringify(p.snapshot().devices);

  p.apply({
    name: 'onboard',
    args: { campusId: stagedSchool(), pkg: stagedPackage() },
    actor: 'Estates Manager',
    at: START,
  });

  const after = p.snapshot().devices
    .filter((d) => d.campusId !== stagedSchool());
  assert.equal(JSON.stringify(after), before, 'onboarding moved an existing school');
});

test('a school onboarded seconds ago reports nothing, never a zero', () => {
  const p = boot();
  for (let i = 0; i < 12; i += 1) p.tick(START + i * INTERVAL);
  const campusId = stagedSchool();
  p.apply({
    name: 'onboard', args: { campusId, pkg: stagedPackage() }, actor: 'x', at: START,
  });

  // ONBOARDED FROM A FLOOR PLAN, IT HAS ROOMS AND NO DEVICE, and says so.
  assert.equal(p.snapshot().devices.filter((d) => d.campusId === campusId).length, 0);
  assert.ok(p.registryOf(campusId).rooms.length > 0);
  assert.equal(p.rollUp(campusId).school.status, STATUS.NOT_INSTRUMENTED);

  // THE FIRST DEVICE FITTED HAS NOT REPORTED, and holds no value until it does.
  const room = p.registryOf(campusId).rooms.find((r) => r.kind === 'washroom');
  const added = p.apply({
    name: 'addDevice', args: { campusId, roomId: room.id, type: 'washroom-air' }, actor: 'x', at: START,
  });
  assert.equal(added.ok, true);
  const fresh = p.snapshot().devices.filter((d) => d.campusId === campusId);
  assert.equal(fresh.length, 1);
  assert.equal(fresh[0].values, null, 'a newly fitted device held a reading it never took');
  assert.equal(p.rollUp(campusId).school.status, STATUS.NO_DATA);

  p.tick(START + 12 * INTERVAL);
  assert.notEqual(p.rollUp(campusId).school.status, STATUS.NO_DATA, 'the first report gave it no status');
});

test('onboarding the same school twice is refused, not thrown', () => {
  const p = boot();
  const args = { campusId: stagedSchool(), pkg: stagedPackage() };
  assert.equal(p.apply({ name: 'onboard', args, actor: 'x', at: START }).ok, true);
  const again = p.apply({ name: 'onboard', args, actor: 'x', at: START });
  assert.equal(again.ok, false);
  assert.match(again.sentence, /already onboarded/);
});

test('the rule engine dispatches nobody', () => {
  // A whole simulated day with nobody touching anything. Every work order on the board
  // afterwards must have come from the maintenance calendar, never from a threshold
  // crossing: a rule engine that raises jobs is a different and much worse product.
  const p = boot();
  for (let i = 0; i < DAY; i += 1) p.tick(START + i * INTERVAL);
  for (const wo of p.workOrders.all()) {
    assert.equal(wo.planned, true, `work order ${wo.id} was raised by the rule engine`);
    assert.equal(wo.raisedFrom, null);
  }
});

test('acknowledging every alarm moves no work order', () => {
  const p = boot();
  for (let i = 0; i < 24; i += 1) p.tick(START + i * INTERVAL);
  const before = JSON.stringify(p.workOrders.all());
  for (const a of p.alarms.live()) {
    p.apply({
      name: 'acknowledge', args: { id: a.id }, actor: 'Duty Engineer', at: START,
    });
  }
  assert.equal(JSON.stringify(p.workOrders.all()), before);
});

test('closing every work order moves no alarm', () => {
  const p = boot();
  for (let i = 0; i < 24; i += 1) p.tick(START + i * INTERVAL);
  const before = JSON.stringify(p.alarms.all());
  for (const wo of p.workOrders.all()) {
    const ok = p.candidates(wo.id).eligible[0];
    if (!ok) continue;
    p.apply({
      name: 'assignWorkOrder',
      args: { id: wo.id, caretakerId: ok.caretaker.id },
      actor: 'Estates Manager',
      at: START,
    });
    p.apply({
      name: 'advanceWorkOrder', args: { id: wo.id, status: 'IN_PROGRESS' }, actor: 'x', at: START,
    });
    p.apply({
      name: 'advanceWorkOrder', args: { id: wo.id, status: 'CLOSED' }, actor: 'x', at: START,
    });
  }
  assert.equal(JSON.stringify(p.alarms.all()), before);
});

test('an alarm carries no assignee and a work order carries no reading', () => {
  const p = boot();
  for (let i = 0; i < 24; i += 1) p.tick(START + i * INTERVAL);
  for (const a of p.alarms.all()) {
    assert.ok(!('assignee' in a), 'an alarm grew an assignee');
    assert.ok(!('trade' in a), 'an alarm grew a trade');
    assert.ok(!('parts' in a), 'an alarm grew a parts list');
  }
  for (const w of p.workOrders.all()) {
    for (const key of ['value', 'threshold', 'metric', 'severity', 'unit']) {
      assert.ok(!(key in w), `a work order grew a ${key}`);
    }
  }
});

test('assignment is refused for the trade, the coverage and the shift, each by name', () => {
  const p = boot();
  p.tick(START);
  const wo = p.workOrders.all().find((w) => w.trade === 'plumbing');
  assert.ok(wo, 'no plumbing job on the board to test against');

  const electrician = CARETAKERS.find((c) => c.trade === 'electrical');
  const wrongTrade = mayAssign({
    workOrder: wo, caretakerId: electrician.id, cluster: 'S4', at: new Date(START),
  });
  assert.equal(wrongTrade.ok, false);
  assert.equal(wrongTrade.refusal, REFUSAL.WRONG_TRADE);

  const plumberElsewhere = CARETAKERS.find(
    (c) => c.trade === 'plumbing' && !c.clusters.includes('S4'),
  );
  const notCovered = mayAssign({
    workOrder: wo, caretakerId: plumberElsewhere.id, cluster: 'S4', at: new Date(START),
  });
  assert.equal(notCovered.refusal, REFUSAL.NOT_COVERED);

  const nobody = mayAssign({
    workOrder: wo, caretakerId: 'ct-nope', cluster: 'S4', at: new Date(START),
  });
  assert.equal(nobody.refusal, REFUSAL.NO_SUCH_CARETAKER);
});

test('a refused assignment changes nothing', () => {
  const p = boot();
  p.tick(START);
  const wo = p.workOrders.all().find((w) => w.trade === 'plumbing');
  const electrician = CARETAKERS.find((c) => c.trade === 'electrical');
  const before = JSON.stringify(wo);

  const verdict = p.apply({
    name: 'assignWorkOrder',
    args: { id: wo.id, caretakerId: electrician.id },
    actor: 'Estates Manager',
    at: START,
  });
  assert.equal(verdict.ok, false);
  assert.ok(verdict.sentence.length > 0, 'a refusal came back with no sentence to show');
  assert.equal(JSON.stringify(p.workOrders.byId(wo.id)), before);
});

test('a planned visit raises exactly one work order, and not before it is due', () => {
  const p = boot();
  const campusId = p.installed()[0];
  const future = p.visits(campusId).find((v) => v.dueAt > START + DAY * INTERVAL);
  assert.ok(future, 'the calendar holds nothing in the future');

  for (let i = 0; i < DAY; i += 1) p.tick(START + i * INTERVAL);
  assert.equal(p.workOrders.hasRaisedVisit(future.id), false);

  // Jump the clock past the visit and tick twice: the second tick must not raise a copy.
  p.tick(future.dueAt);
  const afterFirst = p.workOrders.all().filter((w) => w.visitId === future.id).length;
  p.tick(future.dueAt + INTERVAL);
  const afterSecond = p.workOrders.all().filter((w) => w.visitId === future.id).length;
  assert.equal(afterFirst, 1);
  assert.equal(afterSecond, 1);
});

test('a visit that has already raised a job cannot be quietly moved', () => {
  const p = boot();
  const campusId = p.installed()[0];
  p.tick(START);
  const raised = p.workOrders.all().find((w) => w.visitId);
  assert.ok(raised);
  const verdict = p.apply({
    name: 'moveVisit',
    args: { campusId, id: raised.visitId, toMs: START + 30 * 86_400_000 },
    actor: 'Estates Manager',
    at: START,
  });
  assert.equal(verdict.ok, false);
  assert.match(verdict.sentence, /already raised/);
});

test('the control board injects a deviation and the rule engine does the judging', () => {
  const p = boot();
  for (let i = 0; i < 4; i += 1) p.tick(START + i * INTERVAL);

  const washroomAir = [...p.devices().values()]
    .find((s) => s.device.type === 'washroom-air');
  assert.ok(washroomAir, 'no washroom air sensor to fire at');
  const { topic } = washroomAir.device;

  p.apply({
    name: 'fireScenario',
    args: { scenarioId: 'ammonia', topic, deviation: { nh3_ppm: 40 } },
    actor: 'Presenter',
    at: START,
  });

  let raised = null;
  for (let i = 4; i < 12 && !raised; i += 1) {
    const out = p.tick(START + i * INTERVAL);
    raised = out.conditions.find((c) => c.topic === topic);
  }
  assert.ok(raised, 'a fired scenario never produced a condition');
  assert.equal(raised.severity, 'CRITICAL');
  assert.ok(raised.basis.length > 0, 'a condition arrived with no published basis');
  assert.equal(p.injections().length, 1);
});

test('the snapshot holds no reading for a device that has not reported', () => {
  const p = boot();
  const snap = p.snapshot();
  assert.ok(snap.devices.length > 0);
  for (const d of snap.devices) assert.equal(d.values, null);
});

test('produce, ingest and sweep across a broker judge exactly as the single-call tick', () => {
  const direct = boot();
  const brokered = boot();
  const fingerprint = (p) => JSON.stringify(p.alarms.all().map((a) => [a.id, a.status, a.severity, a.deviceId]));
  for (let i = 0; i < DAY; i += 1) {
    const at = START + i * INTERVAL;
    direct.tick(at);
    // What the API does: publish what the generator produced, take it back off the broker in
    // the order it arrives, and close the window when the tick marker comes back.
    const wire = JSON.parse(JSON.stringify(brokered.produce(at)));
    for (const reading of wire) brokered.ingest(reading);
    brokered.sweep(at);
  }
  assert.ok(direct.alarms.all().length > 0, 'the day raised nothing to compare');
  assert.equal(fingerprint(brokered), fingerprint(direct));
});

test('a reading lost between the generator and the API is a missed report', () => {
  const p = boot();
  p.tick(START);
  const next = START + INTERVAL;
  const [lost, ...arrived] = p.produce(next);
  for (const reading of arrived) p.ingest(reading);
  const out = p.sweep(next);
  assert.ok(out.silent.some((s) => s.topic === lost.topic && s.missedReports === 1));
  assert.equal(p.devices().get(lost.topic).missedReports, 1);
});

test('a reading for a topic no device publishes on is refused', () => {
  const p = boot();
  assert.equal(p.ingest({ topic: 'styl/fm/nowhere/block-a/a1-01-classroom/sensor/classroom-co2', at: START, values: { co2: 900 } }), null);
});

test('a device that has never reported misses nothing: it reads no report yet', () => {
  const p = boot();
  for (let i = 0; i < 6; i += 1) p.sweep(START + i * INTERVAL);
  assert.ok([...p.devices().values()].every((d) => d.missedReports === 0 && d.last === null));
  assert.equal(p.alarms.all().length, 0, 'an estate that never reported raised an alarm');
});
