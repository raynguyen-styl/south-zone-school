## REMOVED Requirements

### Requirement: A silent device produces no reading at all

`data-source-seam` takes over absence, because the reading generator and staleness sweeper now live in one DOM-free platform module hosted by the browser in DEMO and by the `api` container in LIVE, and a requirement written against a browser-only simulation cannot say what the API must do — or not do — when a real gateway stops publishing.

### Requirement: Staleness is counted in missed reports, never in elapsed time

`data-source-seam` takes over the missed-report rule, because staleness is now advanced one expected-interval boundary at a time by a sweeper that must hold at the LIVE 1× clock and behind a paused or restarted container, and the old requirement's demo-clock-multiplier scenarios describe only the browser host that is being replaced.

### Requirement: A condition is raised only when the reading repeats

`data-source-seam` takes over debounce, because the rule engine now runs server-side in LIVE where the Build Brief's component map puts it, and the number of reports a breach must sustain is proved by `qa/scenario-coverage.mjs` against every control-board tile rather than against the three scripted faults this requirement was written around.

### Requirement: An ordinary school day is not a wall of conditions

`data-source-seam` takes over the quiet-background property, which now has to hold for the same generator in two hosts across two onboarded schools; the requirement's own scenario counts conditions across all 48 campuses, and that is false the moment 46 of them become a greyed catalogue carrying no telemetry at all.

### Requirement: A run reproduces exactly from its seed

`data-source-seam` takes over determinism, because it must now hold for one module in two hosts and for registries read from a validated package rather than generated from an identifier, and the old requirement's final scenario is anchored to scripted scenarios that are being deleted.

### Requirement: The three scripted scenarios fire at their designated campuses

`control-board` takes over what may be shown, with the generator itself in `data-source-seam`: nothing carries this forward, because designated scenario hosts and a four-fault opening are exactly what the rebuild deletes in favour of a catalogue derived from the taxonomy and fired at whatever room the presenter has on screen.

### Requirement: A condition is a threshold crossing and carries no assignment

`data-source-seam` takes over the separation, because both ledgers now sit inside the hosted platform module and their disjointness is asserted at the storage layer by `qa/schema-conflation.mjs` parsing the DDL, which a requirement scoped to a browser simulation's in-memory condition cannot reach.

### Requirement: Every reading is disclosed as generated

`data-source-seam` takes over the seam and `source-disclosure` the wording, because a sentence saying every reading is generated in the browser becomes false the instant the API hosts the platform, so disclosure is now composed once from the transport and carried per reading as a `measured` or `simulated` quality field.
