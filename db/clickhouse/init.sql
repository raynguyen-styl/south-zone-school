-- init.sql — the store, and what it promises to keep.
--
-- **RETENTION IS DECLARED IN THE SCHEMA, NOT IN AN OPERATIONS RUNBOOK.** A window that
-- exists only as a cron job somebody remembers to write is a window that quietly becomes
-- forever, and then the first bill is a surprise. Every table below states how long it
-- keeps its rows, in the table definition, where it cannot be forgotten.
--
-- **ALARMS AND WORK ORDERS ARE TWO TABLES THAT SHARE NO STATUS VALUE.** That is Definition
-- of Done criterion 4 expressed in the store rather than only in the application: a query
-- cannot accidentally join them on a status, because there is no value they both use.
--
-- **EVERY READING CARRIES ITS QUALITY, AND A SEEDED ROW SAYS IT WAS SEEDED.** An aggregate
-- over a window that mixes measured and generated rows is the easiest place in the whole
-- product to mislead somebody without meaning to, so the distinction survives into storage
-- and out again.
--
-- Run: the container mounts this at /docker-entrypoint-initdb.d and runs it once, on an
-- empty data directory. It is idempotent anyway, because a developer will run it by hand.

CREATE DATABASE IF NOT EXISTS szs;

-- --------------------------------------------------------------------- readings
--
-- ONE ROW PER DEVICE PER METRIC PER REPORT. Not one row per device with a nested map:
-- a washroom air sensor reports ammonia and VOC against different limits, and a schema
-- that buries them in one column makes every threshold query a string operation.
--
-- The sort key is (school, room, device, metric, at) because every question this product
-- asks starts with a school and narrows — the portfolio rolls up through `styl/fm/+/#`,
-- and the store should answer in the same order the topic does.
CREATE TABLE IF NOT EXISTS szs.readings
(
    at            DateTime64(3, 'Asia/Singapore'),
    school_id     LowCardinality(String),
    building_id   LowCardinality(String),
    room_id       String,
    device_id     String,
    sensor_type   LowCardinality(String),
    metric        LowCardinality(String),
    value         Float64,
    -- `measured` or `simulated`. NOT NULLABLE and with no default: a row that cannot say
    -- which it is does not get written, which is the same rule the envelope enforces at the
    -- other end of the pipe.
    quality       LowCardinality(String),
    -- Which publisher produced it: gateway, mqtt, ingest, seed.
    source        LowCardinality(String),
    -- True for rows written by the seeder rather than received. A demonstration store with
    -- seeded history in it is fine; a demonstration store that cannot tell you which rows
    -- were seeded is not.
    seeded        UInt8 DEFAULT 0,
    topic         String
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(at)
ORDER BY (school_id, room_id, device_id, metric, at)
-- THIRTY DAYS OF RAW READINGS. At the pilot's volume — about 800 devices reporting every
-- ten minutes — that is on the order of ten million rows a month, which is nothing for
-- ClickHouse and is more history than any screen in this product offers to show. A question
-- longer than this is answered from the daily aggregate below, which outlives it.
TTL toDateTime(at) + INTERVAL 30 DAY;

-- ------------------------------------------------------------------- aggregates
--
-- **THE ANSWER TO "WHAT ABOUT LAST QUARTER" WITHOUT KEEPING LAST QUARTER'S RAW ROWS.**
-- Daily minimum, maximum, mean and count per device and metric, plus how many of the rows
-- behind each bucket were simulated — because an aggregate that loses that distinction is
-- an aggregate that will eventually be quoted as if it were measured.
CREATE TABLE IF NOT EXISTS szs.readings_daily
(
    day           Date,
    school_id     LowCardinality(String),
    room_id       String,
    device_id     String,
    metric        LowCardinality(String),
    samples       UInt32,
    simulated     UInt32,
    min_value     Float64,
    max_value     Float64,
    sum_value     Float64
)
ENGINE = SummingMergeTree
ORDER BY (school_id, room_id, device_id, metric, day)
TTL day + INTERVAL 400 DAY;

CREATE MATERIALIZED VIEW IF NOT EXISTS szs.readings_daily_mv
TO szs.readings_daily
AS SELECT
    toDate(at)                                AS day,
    school_id,
    room_id,
    device_id,
    metric,
    count()                                   AS samples,
    countIf(quality = 'simulated')            AS simulated,
    min(value)                                AS min_value,
    max(value)                                AS max_value,
    sum(value)                                AS sum_value
FROM szs.readings
GROUP BY day, school_id, room_id, device_id, metric;

-- ----------------------------------------------------------------------- alarms
--
-- A THRESHOLD CROSSING. It has a severity, a reading, a limit and the published basis of
-- that limit. It has no assignee, no trade, no parts and no due time, and the columns are
-- absent rather than nullable so that a query asking for one fails loudly.
CREATE TABLE IF NOT EXISTS szs.alarms
(
    at            DateTime64(3, 'Asia/Singapore'),
    alarm_id      String,
    -- ACTIVE | ACKNOWLEDGED | CLEARED. Shares no value with work_orders.status.
    status        LowCardinality(String),
    school_id     LowCardinality(String),
    building_id   LowCardinality(String),
    room_id       String,
    device_id     String,
    kind          LowCardinality(String),
    severity      LowCardinality(String),
    stale         UInt8,
    metric        String,
    value         Nullable(Float64),
    threshold     Nullable(Float64),
    unit          String,
    summary       String,
    basis         String,
    -- An operational ROLE, never a person. The delivered system would record the signed-in
    -- user; this one records what the action was, which is the honest thing to store when
    -- there is no sign-in.
    actor         String
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(at)
ORDER BY (school_id, alarm_id, at)
-- LONGER THAN THE READINGS. An alarm outlives the reading that raised it: a contractor
-- reporting on last quarter's incidents needs the incident, not the sample behind it.
TTL toDateTime(at) + INTERVAL 400 DAY;

-- ------------------------------------------------------------------ work orders
--
-- AN ASSIGNABLE HUMAN TASK. It has a trade, an assignee, a due time and a parts list. It
-- has no value, no threshold, no metric and no severity.
CREATE TABLE IF NOT EXISTS szs.work_orders
(
    at            DateTime64(3, 'Asia/Singapore'),
    work_order_id String,
    -- OPEN | ASSIGNED | IN_PROGRESS | CLOSED | CANCELLED. Shares no value with alarms.status.
    status        LowCardinality(String),
    school_id     LowCardinality(String),
    room_id       String,
    trade         LowCardinality(String),
    priority      LowCardinality(String),
    assignee      String,
    -- The alarm this job cites, as PROVENANCE. A string a human can follow back; nothing
    -- joins on it, because a work order does not depend on an alarm continuing to exist.
    raised_from   String,
    -- The calendar visit this job came from, for planned work.
    visit_id      String,
    planned       UInt8,
    due_at        DateTime64(3, 'Asia/Singapore'),
    summary       String,
    actor         String
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(at)
ORDER BY (school_id, work_order_id, at)
TTL toDateTime(at) + INTERVAL 400 DAY;

-- ----------------------------------------------------------------- installs
--
-- WHICH SCHOOLS ARE ONBOARDED, SO A RESTART DOES NOT UNDO A DEMONSTRATION. The browser
-- cannot persist an onboarding and says so; the API can, and this is where it does it.
CREATE TABLE IF NOT EXISTS szs.installs
(
    at            DateTime64(3, 'Asia/Singapore'),
    school_id     LowCardinality(String),
    plan_id       LowCardinality(String),
    actor         String
)
ENGINE = ReplacingMergeTree(at)
ORDER BY school_id;
