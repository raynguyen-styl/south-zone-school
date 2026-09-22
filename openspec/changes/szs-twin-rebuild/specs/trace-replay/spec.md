## REMOVED Requirements

### Requirement: A presenter can scrub back through the reports held for a campus

`clickhouse-history` takes over replay, and the requirement's whole anchoring model is written against a fixed window of readings held in browser memory; in LIVE replay becomes a query against a 400-day store, so what an anchor means and how far it reaches must be restated per mode.

### Requirement: Replay never presents reconstructed alarms as historical fact

`clickhouse-history` takes it over, because alarms are no longer only a live in-memory accumulation: both ledgers are append-only tables with `hydrate(events)` replay behind them, so the honest statement about what can and cannot be rewound is different in LIVE from what this requirement asserts.

### Requirement: The replay control states the extent of what it holds

`clickhouse-history` takes over the extent statement, which must now come from the composed source line — 24 reports in this browser in DEMO, ClickHouse over 400 days in LIVE, an in-memory window on the shared host — rather than naming ClickHouse as a component of some future delivered system.

### Requirement: The platform states it when a replayed report leaves memory

`clickhouse-history` takes it over, and the requirement cannot survive as written because its premise is that the delivered answer is elsewhere; once history is a real store behind a compose profile, ageing out is a DEMO-only condition and the sentence that attributes the limit to "this build" has to be composed from the actual depth in effect.
