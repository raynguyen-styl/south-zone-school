# Tasks — store-required

## 1. The API requires its store

- [x] 1.1 `api/clickhouse.js`: `check()` → `{ ok, reason, refused }`, naming refused credentials or an unreachable address, never a value
- [x] 1.2 `api/index.js`: no store address, a failed start-up check or an unreadable estate → log and exit 1; the build-schools estate and in-memory history removed. Refused credentials stop at the first answer; an unanswering store after ten tries three seconds apart
- [x] 1.3 A store-health counter fed by the periodic check and by every write; three consecutive failures → log and exit 1
- [x] 1.4 Onboarding and device changes previewed, written, then applied; a refused write changes nothing and says so. A room is written in two inserts (`estateStore.writeRoom`), not one per device, since the reader now waits for the write
- [x] 1.5 `api/sourceHub.js`: writes report success or failure to the counter

## 2. Deployment and docs

- [x] 2.1 `docker-compose.yml` and `env.example`: the store address defaults to `http://clickhouse:8123`
- [x] 2.2 `CLAUDE.md`, `README.md`, `DEPLOY.md`, `openspec/config.yaml`, `src/data/sources.js` (the page's own history clause no longer says "no store"): the store is required; no in-memory window

## 3. Verification

- [x] 3.1 `npm run verify` — 18 gates and the test suite: 214 tests pass
- [x] 3.2 The API exits, naming the cause, with no store address (1 s), with no store answering (27 s, ten tries) and with refused credentials (at once)
  - Against a throwaway `clickhouse-server:24.8` on 127.0.0.1:18123. Refused credentials were a user the store does not know, so no credential was written anywhere.
- [x] 3.3 With a working store the API runs; the three browser gates pass against it — attribution, no-rendered-topics, smoke 188 checks, on the Docker-built bundle
  - The smoke walk's device-add check now waits for the device to appear rather than for 900 ms, since the change is applied only once the store has it.
- [x] 3.4 Stopping the store under a running API makes it exit within three failed checks — 38 s after `docker stop`
- [x] 3.5 A device change the store refuses is not applied — with `szs.devices` dropped, a removal answered *"The store did not take this change, so it was not made."*, the device was still in both sources, and health read `failing (1 of 3)`
