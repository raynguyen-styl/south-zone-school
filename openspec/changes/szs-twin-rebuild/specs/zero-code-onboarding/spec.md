## REMOVED Requirements

### Requirement: A campus can be added while the application is running

`school-package` takes over onboarding, and it cannot inherit this requirement because a school is no longer a record typed into a form and expanded by a registry generator: it is a validated package on disk carrying a real footprint, cut floors, a device registry and sha256 digests, imported and evidenced rather than entered.

### Requirement: Onboarding a campus does not disturb the campuses already present

`school-package` takes over isolation, which must now be stated for packages imported into a store that in LIVE is shared across tabs and backed by a `fm.device_registry` copy, rather than for per-campus random streams seeded from an identifier inside one browser.

### Requirement: The contract roster stays at the campuses under contract

`school-package` takes over the distinction, and the three-way split is new: 48 schools under contract, of which two are onboarded, one is staged for onboarding on stage and 46 are a catalogue with no telemetry — a shape this requirement's two counts cannot state.

### Requirement: A campus record is validated before anything is created

`school-package` takes over validation, which now runs server-side in LIVE and in the browser in DEMO from one shared validator module over manifest hashes, topics, room polygons, room kinds and sensor types, rather than as form-field checks on a typed record.

### Requirement: A campus without coordinates onboards completely

`school-package` takes it over, and the case disappears as written: a package carries a real OpenStreetMap footprint in WGS84 with its way and relation ids, so a school with no position is no longer a package this platform can accept.

### Requirement: The onboarding states what was generated and what was not done

`school-package` takes over the evidence card, which is now computed by whichever side validated and says which side that was, and reports blocks, rooms, devices, topics matched by `styl/fm/+/#`, the footprint's OSM provenance and the elapsed time — a different set of figures from the ones this requirement fixes.

### Requirement: The onboarding states plainly that it does not persist

`school-package` takes over the persistence statement, and it cannot be carried forward because it is now false in LIVE: disk and git are the source of truth for a package, so the honest sentence states what survives a reload and what a wiped database loses, rather than declaring that nothing is written anywhere.

### Requirement: The onboarded campus is ranked by the same rule as every other campus

`school-package` takes it over together with `estate-scene`'s ranking, and the rule has changed: a school onboarded on stage stands on the island reading NO REPORT YET until its first interval lands, which is neither a rank earned by conditions nor a zero.

### Requirement: No view learns the name of a school from this change

`school-package` takes over the no-school-literals guarantee, which is now enforced across the whole of `src/` by `qa/no-campus-literals.mjs` with `src/data/roster.js` as the single exception, rather than as a check scoped to the user-interface modules this change added.
