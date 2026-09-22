## REMOVED Requirements

### Requirement: The portfolio opens on every campus under contract

`estate-scene` takes over the estate, and this cannot be carried forward because one marker per campus is no longer the right model: two onboarded schools carry crests, severity rings and telemetry, while the other 46 are a silent greyed catalogue that collapses into S1–S7 cluster-office chips and for which `qa/catalogue-silence.mjs` fails the build if a device ever exists.

### Requirement: The ranking is read, never recomputed

`estate-scene` takes over the ranking, which now records its own decision — worst open condition, then staleness, then warning count, then open work orders — with the Build Brief's "by open work orders" available as a sort toggle, so a requirement that only forbids a second derivation does not say which ordering the DoD 6 check runs against.

### Requirement: Severity is legible without colour

`estate-scene` takes over colour-never-alone, which must now be satisfied by a severity word in a mono badge beside a crest sprite in three dimensions, not by marker shape and fill pattern in SVG.

### Requirement: The map works with no network

`estate-scene` takes over the offline guarantee, and it is now stronger and differently scoped: DEMO makes no request of any kind because it has no server at all, while LIVE deliberately talks to its own API, so a blanket "no request leaves the page" would forbid the second mode.

### Requirement: A campus that cannot yet be opened says so

`estate-scene` takes it over, because the reason a campus cannot be opened has changed from "the twin is not in the build" to "this school is in the catalogue and is not instrumented", which is a permanent statement about coverage rather than a placeholder for an unfinished view.

### Requirement: The portfolio states that its readings are generated

`estate-scene` prints it and `source-disclosure` composes it, because the estate now shows onboarded schools with per-reading quality beside a catalogue with no readings at all, and a single screen-level sentence about generated readings cannot describe both.
