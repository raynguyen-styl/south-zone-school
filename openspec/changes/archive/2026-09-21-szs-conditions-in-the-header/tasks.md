# Tasks

## 1. The header gains the control

- [x] 1.1 In `src/ui/shell.js`, add a conditions mount to the header before the theme
  toggle, and a mount for the replay caveat beside it.
- [x] 1.2 Return both from the shell so `main.js` can wire them as it wired the band.
  **`main.js` is untouched.** The module still exports `createAlertBand` and the handle
  still answers `update`/`setReplaying`, so only the mount it is handed changed. The
  caveat needed no second mount: it renders into the same one, outside the button, so it
  is read rather than pressed
- [x] 1.3 Let the zone line shrink, so the header still fits at 1280 and below.
  **`.shell__zone` now takes `flex: 1 1 auto`** and absorbs the header's slack, which also
  let `.theme-toggle` drop its `margin-inline-start: auto` — two auto margins would have
  split the slack and stranded the counts mid-row

## 2. The band region goes

- [x] 2.1 Remove `bandRegion` from `src/ui/shell.js` and from the element it returns.
- [x] 2.2 Remove the `band` row and area from the grid in `src/styles/layout.css`.
- [x] 2.3 Remove `--band-h` if nothing else reads it; keep it if the drawer or a check does.
  **Four tokens went, not one:** `--band-h`, `--surface-band`, `--band-edge` and
  `--shadow-band`, each in both themes. A strip spanning the viewport needs its own tone
  or it reads as a card that happens to be stuck; a control inside the header does not,
  because the header already is a layer
- [x] 2.4 Remove `.shell__band` and the band's chip rules from `src/styles/components.css`.
  **The chips had a parallel `.alert-chip` half of every rule in the shared severity
  block.** `.severity` — used by the portfolio rows, the campus pins and the housekeeping
  cards — keeps all of it; the chip half is gone

## 3. The control renders

- [x] 3.1 In `src/ui/alertBand.js`, render the counts and the toggle into the header mount
  instead of a strip. The drawer's rendering is untouched.
- [x] 3.2 Keep `aria-expanded` and `aria-controls` pointing at the drawer.
- [x] 3.3 Keep `ALL ACKNOWLEDGED` when nothing is unacknowledged, and omit the stale count
  when it is zero.
- [x] 3.4 Keep the quiet state — no conditions — stated positively in words.
  **`ALL WITHIN THRESHOLDS · NONE STALE`.** The first draft moved "no sensor is reporting
  stale" into a `title` attribute to save width. CLAUDE.md rule 1 names a tooltip as
  exactly the wrong home for it, so it is visible text
- [x] 3.5 Render the replay caveat into the header while replaying.
- [x] 3.6 Keep the repaint signature, so the control does not rebuild under a keyboard user.

## 4. Appearance

- [x] 4.1 Style the control as a header control, beside the theme toggle. **Same
  `--control-h`, same border, same radius, same `--surface-card`. Measured 32px against
  the theme toggle's 32px on every rail, at every width, in both themes** — they are the
  header's two controls and should read as a pair
- [x] 4.2 Severity words keep their colour pairing; add any new pairing to
  `qa/wcag-contrast.mjs`. **Three pairing lines added, ten removed.** The hover moves the
  EDGE rather than the fill, unlike `.theme-toggle`: the words inside are
  severity-coloured, so every background the control can take is a background four hues
  must clear at AA. Holding the surface fixed keeps the audited pairings the only ones
  that exist
- [x] 4.3 Check both themes.

## 5. Tests and checks

- [x] 5.1 Re-read every assertion naming `.alert-band`. **Six needed changing and no two
  for the same reason**, which is why they were not bulk-replaced:
  | Assertion | What it was guarding | What it guards now |
  | --- | --- | --- |
  | `overflow states its count…` | three chips beside a `+N more` | the counts are the control, and all eleven conditions are behind it |
  | `…once every condition fits on the band` | the control disappears at ≤3 | the drawer shuts and the control goes when there is **nothing** to open |
  | `activating a drawer row navigates…` | 3 chips still there afterwards | the control is back to `aria-expanded="false"`, still stating the count |
  | `every chip states its severity as a word` | DoD 5 on the chips | DoD 5 on the drawer rows, plus `1 STALE` counted separately in the header |
  | `activating a chip reports the condition` | the chip passed an object | the drawer row passes an object, carrying school and location |
  | `the alert band says it is showing now` | the chips survive the repaint | the counts survive it — a caveat that replaces what it qualifies is a caveat about nothing |
- [x] 5.2 Update the smoke checks that measure the band's height and chips.
- [x] 5.3 Add a check that the counts are in the header on every rail.
- [x] 5.4 Add a check that the header control opens and closes the drawer.
- [x] 5.5 Add a check that the caveat is visible in the header while replaying, with
  nothing opened.
- [x] 5.6 Add a check that no rail has a condition strip above the view. **`gapAboveView`
  is 0 and `.shell__band, .alert-band__chips, .alert-chip` matches nothing** — the one
  place that selector survives is this check, so a strip cannot come back unnoticed

## 6. Verification

- [x] 6.1 `npm run verify` — **12 gates, 303 tests, no regression.** Six tests restated,
  none added and none deleted
- [x] 6.2 `npm run smoke` — **186 checks, up from 183.** Three net new: the counts are not
  clipped by the header, the control says what it opens, and the header counts a stale
  sensor separately from the rest
- [x] 6.3 Contrast — **230 pairings, lowest 3.54:1.** Down from 244, and the fall is
  entirely the dead surface: five pairing lines named `--surface-band`, three lines were
  added on `--surface-raised`, and the gate audits each line in both themes — −10 + 6.
  **Nothing was weakened to make it pass.** The lowest ratio is the same 3.54:1 it was
- [x] 6.4 Baseline — **`BASELINE UNCHANGED`.**
- [x] 6.5 Header fits at 1280, 1440, 1600 and while replaying, in both themes. **Measured
  on all five rails at each width in each theme, then again while scrubbed to report 3,
  and once at 700px for the narrow fallback — 154 measurements, no clipping, no overflow,
  no horizontal page scroll, 16px clear between the two controls everywhere.** At 1280 the
  zone line ellipsises, which is the intended order of sacrifice: its tail is a fact the
  reader can recover, and a truncated count is not
- [x] 6.6 All five rails gain the height and none scrolls.
- [x] 6.7 Rule 6 — boot it and walk the demo. **Walked with instrumentation, not by
  eye.** Every claim above is a DOM measurement against the built bundle; nobody has
  looked at this change on a screen yet, and it should be looked at before the pitch

## 7. Measured, before and after

| | Before | After |
| --- | --- | --- |
| Height spent on conditions, every rail | **76px** | **0** |
| Conditions named without interaction | 3 of 24, sampled | **24 of 24, counted** |
| Clicks to reach the 21st condition | 1 | **1** |
| Shell regions | 6 | **5** |
| Grid rows | 4 | **3** |
| Tokens defined and unread | 4 | **0** |
| `components.css` | 3670 lines | **3606 lines** |
| `tokens.css` | 430 lines | **410 lines** |
| Tests | 303 | **303** |
| Smoke checks | 183 | **186** |
| Contrast pairings | 244 | **230** (lowest 3.54:1, unchanged) |
| Baseline | unchanged | **`BASELINE UNCHANGED`** |

## 8. What this supersedes

**Half of `szs-conditions-one-surface`, one commit earlier.** That change made the band
stand its chips down while the drawer was open, and added three smoke checks to prove it.
There are no chips now, so that behaviour and those three checks are moot — they were
rewritten here rather than left passing vacuously. What still stands from it: the campus
row wording, the drawer as a grid COLUMN beside the ranked list rather than an overlay on
top of it, and the removal of the drawer's duplicate counts. Removing the strip is the
same argument carried one step further, and it only became available once the drawer had
somewhere to be.
