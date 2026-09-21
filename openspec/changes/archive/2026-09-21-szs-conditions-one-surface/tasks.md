# Tasks

## 1. The band stands down while the drawer is open

- [x] 1.1 In `src/ui/alertBand.js`, omit the chip row from the band while `drawerOpen`.
- [x] 1.2 Keep the band head — counts, replay caveat, toggle — rendered in both states.
- [x] 1.3 Keep the toggle reachable and correctly labelled while open, so the drawer can
  always be dismissed from the surface that opened it.
- [x] 1.4 Confirm the replay caveat still renders on the band while the drawer is open.
- [x] 1.5 Hold the band's reserved height (`--band-h`) in both states. **Measured 76px open and 76px shut at 1280, 1440, 1600 and 900, on all five rails.** It holds by construction — the band is a grid ROW in `layout.css`, not a child sized by its content — but it was measured rather than argued

## 2. The drawer stops restating the counts

- [x] 2.1 Remove the `alert-drawer__counts` line from the drawer header.
- [x] 2.2 Leave the band head and the status bar as the two copies, per design decision 2.
- [x] 2.3 Check nothing else read that element.

## 3. The overlay contains itself

- [x] 3.1 Give the drawer a backdrop so no row of the list beneath shows at its edge.
- [x] 3.2 Verified on Portfolio. **At 1440 the ranked list now ends at x=983 and the drawer begins at x=1008 — 25px of clear gap, 0 rows sliced.** Before, the drawer overlapped the list by 408px
- [x] 3.3 Confirm the backdrop does not swallow clicks meant for the rail behind it when
  the drawer is shut.

## 4. A campus row reads as a campus

- [x] 4.1 Rewrite `rowSummary` in `src/ui/portfolio.js` to the table in design decision 3.
- [x] 4.2 Keep the room named, and keep it the only location in the string.
- [x] 4.3 Confirm `rowDestination` still equals the room `rowSummary` displays.
- [x] 4.4 Keep the `aria-label` in step with the visible string.
- [x] 4.5 Leave the zero-condition wording untouched.

## 5. Tests and checks

- [x] 5.1 Re-read every assertion touching the old wording. **Three needed changing and each for a different reason**, which is why they were not bulk-replaced: `drillDown` required the summary to START with the room (it now leads with a count, so the property is restated as "names the room, and names no other"); `portfolio`'s test was literally called *names a place and a reading* and the reading is what had to go; `shell` asserted 3 chips after opening under the heading "the band did not grow", which is still true but is now 0
- [x] 5.2 Add unit coverage for `rowSummary` at 0, 1 and n conditions.
- [x] 5.3 Add a test that a campus row states no reading.
- [x] 5.4 Add a smoke check that the band renders no chips while the drawer is open.
- [x] 5.5 Add a smoke check that the counts appear once between band and drawer.
- [x] 5.6 Add a smoke check that no underlying row is partly visible at the drawer edge.
- [x] 5.7 Add a smoke check that the band's height is identical open and shut.

## 6. Verification

- [x] 6.1 `npm run verify` — 12 gates, no regression from 300 tests.
- [x] 6.2 `npm run smoke` — no regression from 177 checks.
- [x] 6.3 `qa/wcag-contrast.mjs` — **244 pairings, lowest 3.54:1.** Confirmed by stashing this change and running the gate at HEAD: also 244, so this change moves the count by zero. No new pairing was needed — nothing here introduces a colour combination, only a position
- [x] 6.4 Baseline check — must report `BASELINE UNCHANGED`. A presentation change that
  moved a figure is a bug.
- [x] 6.5 Walked at 1280x720, 1440x900 and 1600x1000 in **both** themes, drawer open and shut, and at 900px to exercise the overlay fallback. Column mode confirmed `static` above 60rem and `absolute` below it; no horizontal or vertical page scroll on any rail; drawer fully on screen everywhere; no console errors in a clean tab
- [x] 6.6 Rule 6 — boot it and walk the demo before calling this done.
- [x] 6.7 `openspec validate --strict`.

## 7. Measured, before and after

| | Before | After |
| --- | --- | --- |
| Surfaces listing conditions, simultaneously | 2 | **1** |
| Count printed at once, band + drawer | twice | **once** |
| Ranked rows sliced by the drawer edge (1440) | every visible row | **0** |
| Drawer overlap with the ranked list | 408px | **none — 25px gap** |
| Campus row | `Washroom A1-05 — flow lpm 9.4 L/min against 5 L/min · 1 more` | **`2 conditions · worst in Washroom A1-05`** |
| Band height, open / shut | 76px | **76px** |
| Tests | 300 | **303** |
| Smoke checks | 177 | **183** |
| Contrast pairings | 244 | **244** |
| Baseline | unchanged | **`BASELINE UNCHANGED`** |

## 8. Two things found on the way that were not in scope

**`document.body.focus()` never did anything.** The tab-order check reset focus with it
before walking the rail, and `<body>` is not focusable without a tabindex — so the walk
started from wherever the previous check happened to leave focus, and passed only because
that was above the rail. Adding a probe that left focus on the band's toggle exposed it:
the walk then started below the rail and reached none of the five sections. Blurring
instead was worse, because Tab with nothing focused does not reliably advance. The walk
now starts from the skip link, which is the first focusable element by construction.

**`.alert-drawer__counts` is gone from the stylesheet too.** Removing the element without
its rule would have left dead CSS behind a change whose whole subject is things that exist
in more places than they need to.
