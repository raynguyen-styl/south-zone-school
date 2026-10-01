# Tasks — the platform's ClickHouse, not one of our own

## 1. Compose and configuration

- [x] 1.1 `docker-compose.yml`: remove the `clickhouse` service and its volume; the API and
      the seeder join the external network `solace-pubsub-geo-filtering_backend`; the seeder
      moves to a `seed` profile with no dependency on a local database
- [x] 1.2 `env.example`: the store address is `http://clickhouse:8123` everywhere; no
      `COMPOSE_PROFILES`; the password is written by the provisioning script
- [x] 1.3 `db/clickhouse/provision.sh`: database, tables and a read-and-insert user on an
      existing instance, as that instance's own admin, generating this stack's password into
      the env file and printing none

## 2. Documentation

- [x] 2.1 `DEPLOY.md`: the shared instance and its provisioning replace the profile
      prohibition; the host's `.env`; verification expects `"store":"reachable"`
- [x] 2.2 `README.md` and `CLAUDE.md` *Running it*: the laptop uses bibo-bus's ClickHouse on
      the same network

## 3. Verification

- [x] 3.1 The provisioning script against a disposable ClickHouse 24.8 started the way the
      shared one is (an admin from the environment, access management on): database,
      5 tables and the view created; the user's grants are SELECT and INSERT on `szs.*`
      and nothing else; a second run changes nothing and still succeeds
- [x] 3.2 The seeder and the API against that disposable instance, as the new user: the
      seeder writes, a second seeder run refuses, the API reports `"store":"reachable"` and
      its readings reach `szs.readings`
- [x] 3.3 `docker compose config` resolves; `docker compose up -d --build` on the laptop; the
      API resolves `clickhouse` on the platform network and its `/ping` answers
- [x] 3.4 `npm run verify` green (18 gates, 154 tests)
- [ ] 3.5 **Blocked on Ray:** the laptop's `.env` pointed at bibo-bus's ClickHouse after
      `provision.sh backend-clickhouse-1`, then `/api/health` reads `"store":"reachable"`
      — **superseded and carried forward** (archived 1 October 2026): the laptop's store is now
      `atlantic-super-admin`'s ClickHouse, as on EC2 (Ray, 30 September 2026); the check lives
      on as `broker-fed-both-modes` 2.4 and 7.2.
- [ ] 3.6 **Blocked on Ray, on the host:** `provision.sh clickhouse` against the shared
      instance, then the deploy and its verification from `DEPLOY.md`
      — **carried forward** as `broker-fed-both-modes` 7.2–7.5, which run the same provisioning
      and deploy against the schema that change adds.

## Recorded during implementation

- **3.1 and 3.2**, against a disposable `clickhouse/clickhouse-server:24.8` started with an
  admin from its environment and access management on, as the shared instance and
  bibo-bus's are: `szs` holds `alarms`, `installs`, `readings`, `readings_daily`,
  `readings_daily_mv` and `work_orders`; `SHOW GRANTS FOR szs_api` reads
  `GRANT SELECT, INSERT ON szs.* TO szs_api` and nothing else; `szs_api` is refused
  (`ACCESS_DENIED`) a CREATE TABLE, a DROP TABLE and a read of `system.users`. A second run
  succeeded and left the env file byte-identical. The seeder wrote 137,664 rows for one day
  and a second run added none. The API as `szs_api` answered `"store":"reachable"` and wrote
  4,780 readings in fifteen seconds at a three-second interval.
- **3.3**, on the laptop: `docker compose config --services` lists `api web`, and `seed` only
  with its profile. After `up`, the API is on `solace-pubsub-geo-filtering_backend` and
  `south-zone-schools_default`, the web on the second alone. From the API,
  `wget http://clickhouse:8123/ping` answers `Ok.` from bibo-bus's instance; from the web,
  `clickhouse` does not resolve.
- **3.4**: 18 gates, 154 tests. And `verify:served` against the rebuilt local stack:
  attribution, no-rendered-topics and smoke (162 checks) OK.
- **The security hook on this machine flags the compose file's password pass-through lines**
  as a password assignment. They are variable references with an empty default. The compose
  edit was made by a script that never printed them, and `docker compose config` was run
  only with `--quiet` and `--services`, because its full output prints the environment
  file's resolved values.
