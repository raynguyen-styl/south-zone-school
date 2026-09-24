# Tasks — dashboard-markers-and-tally-lists

## 1. Marker vocabulary

- [x] 1.1 Add marker and badge size tokens to `src/theme/tokens.css` (head, ring, badge, dot, device head)
- [x] 1.2 Create `src/ui/plan/markers.js`: badge cluster (zero suppressed, `99+`), hover card, point marker, device marker, area marker, and an overlay that maps plan points to pixels from the view box and relays out on resize
- [x] 1.3 Island collisions: pixel-space relaxation with stems to fixed ground points

## 2. The four plans

- [x] 2.1 Estate: crest markers with badges and hover card, catalogue dots with name on hover; remove plates, leaders and inspect
- [x] 2.2 Site plan: blocks keep tint; badges at the block anchor; hover card; remove labels, words, counts and inspect
- [x] 2.3 Floor plan: rooms keep tint and hatch; badges at the room anchor; hover card with kind, status and counts; remove labels and inspect
- [x] 2.4 Room plan: device markers (icon in status ring, corner dot, dashed ring for no report); hover card with type, reading, status and missed count; remove standing word and reading and inspect
- [x] 2.5 Floor picker: level name with badges and tint; status word in the accessible name

## 3. Dashboard

- [x] 3.1 Remove the stage caption and every inspect path; panel summary card for the place on screen; device detail on selection
- [x] 3.2 Crests in the ranked list and the catalogue
- [x] 3.3 Zoom motion with the Web Animations API: in, out, cross-fade; reduced motion skips it
- [x] 3.4 Styles for markers, badges, cards, stems, summary card and zoom wrappers; remove retired plan, pin and inspect rules

## 4. Control board

- [x] 4.1 Remove the close control and the coverage meter
- [x] 4.2 Target chosen by school, section, level, room, device; inheritance from the selection; empty options disabled
- [x] 4.3 Remove the random-of-a-type picker

## 5. The band's lists

- [x] 5.1 `src/ui/tallyLists.js`: five lists from live alarms and work orders, items with title, place and target selection
- [x] 5.2 Navbar cells as persistent disclosures with lists; one open at a time; Escape and outside click close; overflow link to Operations
- [x] 5.3 Wire from `src/main.js` with `now` and `go`

## 6. Simulation copy off the screen

- [x] 6.1 `src/data/sources.js`: neutral demo producer sentence; remove `NO_SENSOR_INSTALLED`, the generated-share sentence and the compact statement helpers; `src/app/source.js` and `modes.js` follow
- [x] 6.2 API live sentence stops saying no sensor is installed
- [x] 6.3 Remove the credits provenance lines, the onboarding provenance paragraph, a reading's quality line, the analysis generated-share note, the caretaker and dispatch provenance notes
- [x] 6.4 Analysis export carries the data-source word in place of the provenance sentence

## 7. Gates, tests and docs

- [x] 7.1 `qa/disclosure.mjs` checks the phrases that remain
- [x] 7.2 `qa/smoke.mjs` walks markers, hover cards, zoom, the board's five choices, the tally lists and the absence of simulation captions
- [x] 7.3 `qa/wcag-contrast.mjs` audits badge and card ink pairs in both themes
- [x] 7.4 Update `test/` for the removed disclosure helpers and add unit tests for the badge rules and the tally lists
- [x] 7.5 `CLAUDE.md` rule 1, `README.md`, `openspec/config.yaml`

## 8. Verification

- [x] 8.1 `npm run verify` green
- [x] 8.2 `npm run build` and `npm run verify:served` against the preview
- [x] 8.3 `docker compose up -d --build` and `verify:served` against the deployment; both themes looked at
