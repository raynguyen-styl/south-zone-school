# Design — the platform's ClickHouse, not one of our own

## The network

```yaml
services:
  api:
    networks: [default, platform]
networks:
  platform:
    external: true
    name: solace-pubsub-geo-filtering_backend
```

The same literal name bibo-bus's compose file uses. It is external in both places: on the
laptop bibo-bus's stack created it, on the host the solace stack did. This stack never
creates it and never removes it, so `docker compose down` here cannot take the platform
network with it.

**Only the API joins it.** The web container proxies `/api` to the API on the project's own
network and has no reason to be reachable from, or to reach, the platform. Keeping it off
means the one alias this stack adds to the shared network is the API's. None of the stacks
known to use that network (atlantic-super-admin, poc-styl-uat-hub, smart-buddy-data,
tree-digital-twin, bibo-bus) has a service called `api`, so the alias collides with nothing.
The web's upstream stays `api:8401`, which resolves only on the project network the web is on.

**`clickhouse` resolves to whichever instance is on the network**: bibo-bus's
`backend-clickhouse-1` on the laptop, the atlantic stack's `clickhouse` on the host. The
store address is therefore identical in both `.env` files.

## Provisioning

`db/clickhouse/provision.sh <container> [env-file]`, run on the machine that runs that
ClickHouse container.

1. Reads `SZS_CLICKHOUSE_USER` (default `szs_api`) from the env file. It refuses a
   `SZS_CLICKHOUSE_DB` other than `szs`, because `init.sql` names `szs` in every statement.
2. If `SZS_CLICKHOUSE_PASSWORD` is empty or still the `<…>` placeholder, generates 24 random
   bytes as hex and writes them to the env file (mode 600). Hex, so the value needs no quoting
   in SQL or in the file. A password supplied by hand with a quote or a backslash in it is
   refused rather than escaped.
3. Pipes `init.sql`, then `CREATE USER IF NOT EXISTS`, `ALTER USER` (so a re-run brings an
   existing user's password back in line with the file) and
   `GRANT SELECT, INSERT ON szs.*`, into `clickhouse-client` inside the container, as the
   admin the container was started with (its own `CLICKHOUSE_USER` / `CLICKHOUSE_PASSWORD`).
4. Connects as the new user and counts `szs.readings`, so the script ends by proving that
   the credential in the env file works.

Nothing is echoed. The SQL travels on stdin; neither password is ever an argument of a
process on the host.

**The grant is SELECT and INSERT only.** The API and the seeder do nothing else: no DDL at
runtime, no ALTER, no DELETE. The materialized view that fills `readings_daily` is created
by the admin, so the view's own security covers its inserts. The user also carries a 1 GB
`max_memory_usage` ceiling, so one bad query from this stack cannot starve a shared
instance.

## The seeder

It moves from the `local` profile to a `seed` profile, loses its dependency on a local
database, and joins the platform network. `docker compose run --rm seed` enables the profile
for that one run. It refuses a store that already holds readings, so running it against the
shared instance twice, or after Live has written, changes nothing.

## Alternatives rejected

- **Keep our own ClickHouse for the laptop, behind the profile.** Cheapest, since it exists.
  But it is a second database on a laptop that already runs one on the same network, and it
  keeps the laptop and the host different in exactly the respect this change removes.
- **Make the network name, or whether it is external, a variable.** Compose would allow
  `external: ${VAR}`. But one literal name reaches a ClickHouse in both places today, and a
  variable is a second way for the two environments to differ.
- **Reach the shared instance through a host port.** The atlantic stack publishes none:
  its ClickHouse is internal to the platform network by design.
- **Put the admin credential in this stack's `.env` and create the user from the API.** It
  would put a shared instance's superuser in a demo's environment for a job that happens
  once. The script borrows the admin the ClickHouse container already has, inside that
  container.
- **Join the web to the network too, as bibo-bus does.** Nothing requires it, and it would
  add a second alias to a network other stacks share.

## Simulated or stubbed

Nothing new. The store holds the platform producer's generated readings and the seeder's
marked rows, as before. `SZS_PRODUCER=mqtt` remains a documented stub.

## Definition of Done

- **DoD 2, second-school onboarding with zero new code.** With a store configured, the API
  logs each onboarding and replays it at start-up. A school onboarded in one meeting is
  still there after the container is recreated. Shown by onboarding Radin Mas Primary School
  in Live, running `docker compose up -d --force-recreate api`, and finding it still on the
  island.
- **DoD 1, latency.** Unaffected in substance. The store is on the same Docker network as
  before, one bridge hop from the API.
