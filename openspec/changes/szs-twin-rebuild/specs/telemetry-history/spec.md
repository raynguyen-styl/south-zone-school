## REMOVED Requirements

### Requirement: History is stored as tagged series, InfluxDB line-protocol compatible

`clickhouse-history` takes over storage, and the shape changes with it: history is now two ClickHouse tables with disjoint status enums, queried over the HTTP interface with `FORMAT JSONEachRow` and gated by a DDL-parsing conflation check, so an InfluxDB line-protocol tag model is the wrong contract to keep.

### Requirement: A lighting point carries draw, illuminance and expectation together

`clickhouse-history` takes over the point shape, which must now be expressed as columns on the telemetry table alongside `quality` and `source` and match what the platform module emits in both hosts, rather than as a measurement defined for the browser engine alone.

### Requirement: A missing point is representable as missing

`clickhouse-history` takes over gaps, and it cannot be carried forward unchanged because absence must now survive a write path that crosses the API, a rejected payload counter and a retention TTL — not only a generator that declines to emit.

### Requirement: The retention window and interval are stated wherever history is shown

`clickhouse-history` states the retention and `source-disclosure` words it, because the window is now a real figure that differs by mode and by table — 400 days raw, three years for hourly aggregates and both ledgers — and the footer must additionally state the share of simulated rows in the window it aggregated.

### Requirement: Series are deterministic for a given seed

`clickhouse-history` takes over seeded history alongside `data-source-seam`, because determinism now has to hold for seeded rows labelled `source='seed'` and `quality='simulated'` in a store that survives between rehearsals, which a requirement about history generated before first paint does not describe.
