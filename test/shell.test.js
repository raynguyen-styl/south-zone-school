/**
 * shell.test.js — the two behaviours the shell is allowed to get wrong exactly never:
 * which theme is showing, and whether the alert band is hiding something.
 *
 * Tasks 3.4 and 7.6.
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { byClass, installDom, textOf } from './dom.js';
import {
  applyChoice, CHOICES, createThemeControl, effectiveTheme, nextChoice, storedChoice,
  themeLabel,
} from '../src/ui/theme.js';
import {
  createAlertBand, CRITICAL_RANK, orderConditions, summarise,
} from '../src/ui/alertBand.js';
import { isSection, resolveSection, SECTIONS } from '../src/ui/rail.js';
import { demoNow, formatDemoClock, formatInterval } from '../src/config/clock.js';
import { boundedInt } from '../src/config/env.js';

// ---------------------------------------------------------------------------
// Theme — task 3.4
// ---------------------------------------------------------------------------

test('the cycle is dark, light, system — and system is a real third state', () => {
  assert.deepEqual(CHOICES, ['dark', 'light', 'system']);
  assert.equal(nextChoice('dark'), 'light');
  assert.equal(nextChoice('light'), 'system');
  assert.equal(nextChoice('system'), 'dark');
});

test('system REMOVES the attribute rather than setting a third value', () => {
  const dom = installDom();
  try {
    applyChoice('light');
    assert.equal(dom.root.getAttribute('data-theme'), 'light');

    applyChoice('system');
    // The media query in tokens.css is what implements `system`. Setting
    // data-theme="system" would match neither branch and would silently hand a
    // light-mode viewer the dark palette — a bug that looks like a preference.
    assert.equal(dom.root.getAttribute('data-theme'), null);
  } finally {
    dom.restore();
  }
});

test('system resolves by media query, and does not mean light', () => {
  const dark = installDom({ prefersLight: false });
  try {
    applyChoice('system');
    assert.equal(effectiveTheme(), 'dark');
    assert.equal(themeLabel('system'), 'SYSTEM (DARK)');
  } finally {
    dark.restore();
  }

  const light = installDom({ prefersLight: true });
  try {
    applyChoice('system');
    assert.equal(effectiveTheme(), 'light');
    assert.equal(themeLabel('system'), 'SYSTEM (LIGHT)');
  } finally {
    light.restore();
  }
});

test('an explicit choice beats the system preference in both directions', () => {
  const dom = installDom({ prefersLight: true });
  try {
    applyChoice('dark');
    assert.equal(effectiveTheme(), 'dark', 'explicit dark must survive a light system');
    applyChoice('light');
    assert.equal(effectiveTheme(), 'light');
  } finally {
    dom.restore();
  }

  const dom2 = installDom({ prefersLight: false });
  try {
    applyChoice('light');
    assert.equal(effectiveTheme(), 'light', 'explicit light must survive a dark system');
  } finally {
    dom2.restore();
  }
});

test('blocked storage still applies a correct theme', () => {
  const dom = installDom({ storageThrows: true });
  try {
    // A private window throws on read and on write rather than returning null.
    assert.equal(storedChoice(), 'dark', 'the default is dark, not a crash');
    applyChoice('light');
    assert.equal(dom.root.getAttribute('data-theme'), 'light');
    // The preference is not persisted; the applied theme is still right, and there is
    // nothing the viewer could do about it, so nothing is surfaced.
  } finally {
    dom.restore();
  }
});

test('a missing matchMedia falls back to dark rather than throwing', () => {
  const dom = installDom({ noMatchMedia: true });
  try {
    applyChoice('system');
    assert.equal(effectiveTheme(), 'dark');
  } finally {
    dom.restore();
  }
});

test('T cycles, and does not fire while someone is typing', () => {
  const dom = installDom();
  try {
    /** @type {string[]} */
    const changes = [];
    const control = createThemeControl({ key: 't', onChange: (c) => changes.push(c) });
    assert.equal(control.choice(), 'dark');

    dom.window.dispatch('keydown', { key: 't', preventDefault() {}, target: null });
    assert.equal(control.choice(), 'light');

    // A key pressed inside a text field belongs to the field.
    const field = { tagName: 'INPUT', isContentEditable: false };
    Object.setPrototypeOf(field, globalThis.HTMLElement.prototype);
    dom.window.dispatch('keydown', { key: 't', preventDefault() {}, target: field });
    assert.equal(control.choice(), 'light', 'typing must not steal the key');

    // Nor does a browser shortcut.
    dom.window.dispatch('keydown', {
      key: 't', ctrlKey: true, preventDefault() {}, target: null,
    });
    assert.equal(control.choice(), 'light', 'Ctrl+T belongs to the browser');

    assert.deepEqual(changes, ['light']);
    control.dispose();
  } finally {
    dom.restore();
  }
});

// ---------------------------------------------------------------------------
// Alert band — tasks 4.2 to 4.5
// ---------------------------------------------------------------------------

/**
 * A condition, with sensible defaults.
 * @param {object} over the fields that matter to the test
 * @returns {object} the condition
 */
function cond(over) {
  return {
    id: 'c1',
    kind: 'lighting',
    severity: 'WARNING',
    schoolName: 'Gan Eng Seng School',
    location: 'Block A · Level 2 · Corridor',
    summary: 'Three luminaires drawing no current',
    acknowledged: false,
    stale: false,
    ...over,
  };
}

test('mission-critical rank outranks severity', () => {
  const ordered = orderConditions([
    cond({ id: 'lamp', kind: 'lighting', severity: 'CRITICAL' }),
    cond({ id: 'leak', kind: 'water-leak', severity: 'WARNING' }),
  ]);
  // A water leak graded WARNING still comes before a lamp graded CRITICAL. Water damages
  // the building overnight; a dark corridor at 04:00 does not.
  assert.deepEqual(ordered.map((c) => c.id), ['leak', 'lamp']);
  assert.ok(CRITICAL_RANK['water-leak'] < CRITICAL_RANK.lighting);
  assert.ok(CRITICAL_RANK['air-hazard'] < CRITICAL_RANK.lighting);
});

test('severity breaks ties within a rank, and identity breaks ties within that', () => {
  const ordered = orderConditions([
    cond({ id: 'b', kind: 'security', severity: 'WARNING' }),
    cond({ id: 'a', kind: 'security', severity: 'WARNING' }),
    cond({ id: 'c', kind: 'security', severity: 'CRITICAL' }),
  ]);
  assert.deepEqual(ordered.map((c) => c.id), ['c', 'a', 'b']);
});

test('the order is total, so the band never reshuffles under the reader', () => {
  const input = [
    cond({ id: 'z', kind: 'unknown-kind' }),
    cond({ id: 'a', kind: 'unknown-kind' }),
    cond({ id: 'm', kind: 'asset-health' }),
  ];
  const once = orderConditions(input).map((c) => c.id);
  const twice = orderConditions([...input].reverse()).map((c) => c.id);
  assert.deepEqual(once, twice, 'input order must not affect output order');
  // A kind absent from the table is not unimportant; it is not mission-critical.
  assert.deepEqual(once, ['m', 'a', 'z']);
});

test('summarise separates active from unacknowledged from stale', () => {
  const counts = summarise([
    cond({ id: '1', acknowledged: true }),
    cond({ id: '2', acknowledged: false }),
    cond({ id: '3', acknowledged: false, stale: true }),
  ]);
  // "Three active" and "three active, two unseen" are different operational facts and
  // are never folded into one number.
  assert.deepEqual(counts, { active: 3, unacknowledged: 2, stale: 1 });
});

test('the quiet state says so in words, not as an empty strip', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    createAlertBand(mount, {});
    assert.equal(mount.dataset.state, 'quiet');
    const text = textOf(mount);
    assert.match(text, /within thresholds/i);
    assert.match(text, /stale/i, 'silence is reported positively too — DoD 3');
    // An empty region is indistinguishable from a failure to render.
    assert.ok(text.length > 20);
  } finally {
    dom.restore();
  }
});

/**
 * **THE COUNTS ARE THE CONTROL, AND NOTHING IS SAMPLED ANY MORE.**
 *
 * This test used to assert three chips beside a `+8 more`. The strip is gone: it spent
 * 76px on every rail to show three of eleven, when seeing the other eight cost the same
 * click a header control costs. What survives is the property the chips were never the
 * point of — the surface knows about eleven conditions and mentions all eleven.
 */
test('the counts are the control, and every condition is behind it', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const drawer = globalThis.document.createElement('aside');
    drawer.id = 'conditions-drawer';
    drawer.hidden = true;
    const band = createAlertBand(mount, { drawer });
    band.update(Array.from({ length: 11 }, (_, i) => cond({
      id: `c${String(i).padStart(2, '0')}`,
      kind: 'security',
    })));

    assert.equal(mount.dataset.state, 'active');
    assert.equal(drawer.hidden, true, 'the drawer starts shut');

    const more = byClass(mount, 'alert-band__more')[0];
    assert.ok(more, 'the counts must be a control');
    assert.equal(more.getAttribute('aria-expanded'), 'false');
    assert.equal(more.getAttribute('aria-controls'), 'conditions-drawer');

    // THE COUNTS ARE COMPLETE, WHICH IS WHY THEY EARN THE PERMANENT SPACE. No elision,
    // no "and more" — unlike any sample of chips, which could never say so.
    assert.match(textOf(mount), /11 ACTIVE/);
    assert.match(textOf(mount), /11 UNACKNOWLEDGED/);

    // THE ONE FAILURE AN ALERT SURFACE CANNOT HAVE is knowing about a condition and not
    // mentioning it. All eleven are one activation away, and the count says eleven.
    more.dispatch('click');
    assert.equal(drawer.hidden, false, 'the drawer opens');
    assert.equal(byClass(drawer, 'alert-drawer__item').length, 11, 'all eleven are listed');
    assert.equal(byClass(mount, 'alert-band__more')[0].getAttribute('aria-expanded'), 'true');

    // A keyboard user who pressed the trigger has nowhere to be but inside the thing it
    // opened, so opening moves focus there.
    assert.equal(drawer.querySelector('.alert-drawer__close').focused, true);

    // DoD 5 does not stop at the header: every row states its severity as a word.
    const words = byClass(drawer, 'alert-drawer__severity').map((n) => n.textContent);
    assert.equal(words.length, 11);
    assert.ok(words.every((w) => /^(CRITICAL|WARNING|NORMAL|STALE)$/.test(w)), words.join());

    byClass(mount, 'alert-band__more')[0].dispatch('click');
    assert.equal(drawer.hidden, true, 'and it closes the way it opened');
    // AND FOCUS COMES BACK TO THE CONTROL THAT NOW EXISTS. Closing repaints the control,
    // so the trigger is a new element; focusing the old one strands a keyboard user.
    const reopened = byClass(mount, 'alert-band__more')[0];
    assert.equal(reopened.getAttribute('aria-expanded'), 'false');
    assert.equal(reopened.focused, true, 'focus returns to the repainted trigger');
  } finally {
    dom.restore();
  }
});

/**
 * There is no "fits on the band" any more — there is no band, and the counts never
 * elide. The property left is the one that always mattered: when nothing is wrong there
 * is nothing to open, so the drawer shuts itself and its control goes away rather than
 * sitting there offering an empty list.
 */
test('the drawer shuts itself, and its control goes, once nothing is wrong', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const drawer = globalThis.document.createElement('aside');
    drawer.hidden = true;
    const band = createAlertBand(mount, { drawer });
    band.update(Array.from({ length: 6 }, (_, i) => cond({ id: `c${i}`, kind: 'security' })));
    byClass(mount, 'alert-band__more')[0].dispatch('click');
    assert.equal(drawer.hidden, false);

    band.update([]);
    assert.equal(drawer.hidden, true);
    assert.equal(byClass(mount, 'alert-band__more').length, 0);
    // And the quiet state says so positively, in words, rather than leaving a gap.
    assert.match(textOf(mount), /within thresholds/i);
    assert.match(textOf(mount), /stale/i, 'silence is reported positively too — DoD 3');
  } finally {
    dom.restore();
  }
});

test('activating a drawer row navigates to it and closes the drawer', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const drawer = globalThis.document.createElement('aside');
    drawer.hidden = true;
    /** @type {string[]} */
    const opened = [];
    const band = createAlertBand(mount, { drawer, onActivate: (c) => opened.push(c.id) });
    band.update(Array.from({ length: 11 }, (_, i) => cond({
      id: `c${String(i).padStart(2, '0')}`,
      kind: 'security',
    })));
    byClass(mount, 'alert-band__more')[0].dispatch('click');

    byClass(drawer, 'alert-drawer__item')[4].dispatch('click');

    // A drawer left open over the campus it just opened is a panel covering the answer it
    // was asked for. And navigating is not acknowledging — the condition is untouched.
    assert.equal(opened.length, 1);
    assert.equal(drawer.hidden, true);
    // The control is back to its shut state, still stating the full count.
    assert.equal(byClass(mount, 'alert-band__more')[0].getAttribute('aria-expanded'), 'false');
    assert.match(textOf(mount), /11 ACTIVE/);
  } finally {
    dom.restore();
  }
});

/**
 * DoD 5 followed the conditions into the drawer. The chips this used to check are gone
 * with the strip, but the rule is unchanged: colour is decoration applied on top of the
 * word, never the signal itself, and STALE is not a shade of WARNING.
 */
test('every condition states its severity as a word', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const drawer = globalThis.document.createElement('aside');
    drawer.hidden = true;
    const band = createAlertBand(mount, { drawer });
    band.update([
      cond({ id: 'a', severity: 'CRITICAL', kind: 'air-hazard' }),
      cond({ id: 'b', severity: 'WARNING' }),
      cond({ id: 'c', severity: 'CRITICAL', stale: true, kind: 'sensor-stale' }),
    ]);
    byClass(mount, 'alert-band__more')[0].dispatch('click');

    const words = byClass(drawer, 'alert-drawer__severity').map((n) => n.textContent);
    assert.deepEqual(words, ['CRITICAL', 'STALE', 'WARNING']);
    // STALE is not a shade of WARNING — it is an absence of information.
    assert.ok(words.includes('STALE'));
    // And the header counts it separately for the same reason.
    assert.match(textOf(mount), /1 STALE/);
  } finally {
    dom.restore();
  }
});

test('the active and unacknowledged counts are always on screen', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const band = createAlertBand(mount, {});
    band.update([cond({ id: 'a' }), cond({ id: 'b', acknowledged: true })]);
    const text = textOf(mount);
    assert.match(text, /2 ACTIVE/);
    assert.match(text, /1 UNACKNOWLEDGED/);
  } finally {
    dom.restore();
  }
});

test('activating a condition reports the condition, not an index', () => {
  const dom = installDom();
  try {
    const mount = globalThis.document.createElement('div');
    const drawer = globalThis.document.createElement('aside');
    drawer.hidden = true;
    /** @type {object[]} */
    const opened = [];
    const band = createAlertBand(mount, { drawer, onActivate: (c) => opened.push(c) });
    band.update([cond({ id: 'leak', kind: 'water-leak' })]);
    byClass(mount, 'alert-band__more')[0].dispatch('click');
    byClass(drawer, 'alert-drawer__item')[0].dispatch('click');
    assert.equal(opened.length, 1);
    // A row carries the condition itself, so the view it opens can name the campus and
    // the room rather than looking an index back up against a list that has since moved.
    assert.equal(opened[0].id, 'leak');
    assert.equal(opened[0].schoolName, 'Gan Eng Seng School');
    assert.ok(opened[0].location, 'the condition arrived whole, not as a position');
  } finally {
    dom.restore();
  }
});

test('a valid ?section opens anywhere; anything else opens the estate map', () => {
  assert.equal(resolveSection('dispatch'), 'dispatch');
  assert.equal(resolveSection('portfolio'), 'portfolio');
  assert.equal(resolveSection('not-a-section'), SECTIONS[0].id);
  // The estate map is the establishing shot: where the contract is, before what is wrong
  // with it. A mistyped URL lands there rather than on a blank screen.
  assert.equal(resolveSection(null), 'estate');
  assert.equal(isSection('campus'), true);
  assert.equal(isSection('CAMPUS'), false);
});

test('the pitch order opens on the estate, frames with the portfolio, ends at the dispatch', () => {
  const ids = SECTIONS.map((s) => s.id);
  assert.equal(ids[0], 'estate', 'the estate map says where the contract is');
  assert.equal(ids[1], 'portfolio', 'the portfolio frames the problem');
  assert.equal(ids.at(-1), 'dispatch', 'the dispatch is the answer');
  assert.equal(new Set(ids).size, ids.length, 'section ids must be unique');
});

test('the demo clock discloses its multiplier', () => {
  const at = new Date(2026, 8, 21, 7, 5, 30);
  assert.equal(formatDemoClock(at, 1), '07:05:30');
  // A room watching readings arrive every two seconds will believe the delivered system
  // reports every two seconds unless the screen says otherwise.
  assert.match(formatDemoClock(at, 60), /60× real time/);
  assert.match(formatDemoClock(at, 60, true), /HELD/);
});

test('demo time advances by the multiplier', () => {
  const start = 1_000_000;
  assert.equal(demoNow(start, 1000, 1), start + 1000);
  assert.equal(demoNow(start, 1000, 60), start + 60_000);
  assert.equal(demoNow(start, 0, 600), start, 'a paused clock does not drift');
});

test('the reporting interval is stated in minutes, as a manager says it', () => {
  assert.equal(formatInterval(600_000), 'every 10 min');
  assert.equal(formatInterval(60_000), 'every 1 min');
});

test('query parameters are bounded rather than trusted', () => {
  assert.equal(boundedInt('5', 10, 1, 10), 5);
  assert.equal(boundedInt('9999', 1, 1, 600), 600, 'clamped, not rejected');
  assert.equal(boundedInt('0', 1, 1, 600), 1);
  assert.equal(boundedInt('banana', 7, 1, 600), 7);
  assert.equal(boundedInt(null, 7, 1, 600), 7);
});
