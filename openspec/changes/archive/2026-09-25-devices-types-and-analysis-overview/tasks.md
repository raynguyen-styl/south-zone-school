# Tasks — devices-types-and-analysis-overview

## 1. Devices

- [x] 1.1 `src/ui/deviceMark.js`: a type's icon (inline SVG from `DEVICE_ICONS`) in the room plan's status ring, with the room plan's badges
- [x] 1.2 Panels are Installed and Types; the scope control moves into the Installed heading; retired panel ids fall back to Installed
- [x] 1.3 Installed group headings take the type's mark with the group's worst status and counts
- [x] 1.4 Type catalogue: types grouped by domain with mark, measure and installed count; activating one writes `inspect` and opens its detail beside the list
- [x] 1.5 Type detail: facts, decision, privacy note, installed counts by state, every limit with authority and basis (read-only, stated), link to the installed list
- [x] 1.6 Health panel removed; the topic contract moves to the head of the catalogue, closed
- [x] 1.7 Styles for the catalogue, the detail and the marks

## 2. Analysis

- [x] 2.1 `src/ui/analysisFigures.js`: pure figures per circuit, per school and in total, from the held readings for the scope
- [x] 2.2 `stackedBars` in `src/ui/charts.js`: stacked segments, legend, hatch on a series, trailing label, clickable rows, data table; remove `lineChart` and `barChart`
- [x] 2.3 Figure strip: potential saving (kWh, then money at the tariff with its control), avoidable share, rooms off their timetable, refills and bins due, walk avoided with its assumption
- [x] 2.4 All schools: device status by school, potential saving by school, rooms against their timetable by school, largest opportunities table; a school row scopes to it
- [x] 2.5 One school: circuit draw (avoidable first), rooms against their timetable, dispensers and bins by level
- [x] 2.6 Remove the line chart across devices and the separate money card; each chart keeps a one-line window note
- [x] 2.7 Styles for the strip, the legend and the layout

## 3. Gates, tests and docs

- [x] 3.1 `qa/no-rendered-topics.mjs` follows the contract to the catalogue
- [x] 3.2 `qa/smoke.mjs`: two Devices panels, scope on Installed only, a type opened, the contract closed on the catalogue, the Analysis comparison charts and the single-school charts
- [x] 3.3 Unit tests for the analysis figures
- [x] 3.4 `CLAUDE.md` verification paragraph names the contract's new home

## 4. Verification

- [x] 4.1 `npm run verify` green
- [x] 4.2 `npm run build` and `npm run verify:served` against the preview
- [x] 4.3 `docker compose up -d --build` and `verify:served` against the deployment; both themes looked at
