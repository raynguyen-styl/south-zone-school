# Tasks — room-device-management

## 1. Platform

- [x] 1.1 `DEVICE_SETTINGS` and `DEVICE_LABEL_MAX` in `src/data/registry.js`: per type, the settings that reach readings or rules, with labels, units, bounds and scope (device or room)
- [x] 1.2 `deviceFor` in `src/platform/registry.js`; `buildRegistry` uses it
- [x] 1.3 `src/platform/devices.js`: pure validation and the three structure changes, returning a new registry or a refusal
- [x] 1.4 `platform.apply` handles `addDevice`, `editDevice`, `removeDevice`: swaps the registry, adds, updates or removes held state and armed deviations, answers with the registry

## 2. Transports and store

- [x] 2.1 Demo transport answers device commands with the described school
- [x] 2.2 API: the commands are writes; answer with the described school; announce on `styl/fm/$sys/registry` (also after onboarding)
- [x] 2.3 Live transport fetches and describes a school on a registry announcement
- [x] 2.4 `store.describe` forgets held state for topics the school no longer carries

## 3. Room panel

- [x] 3.1 `src/ui/deviceEditor.js`: the add and edit form (type, label, the type's settings with defaults and bounds, refusal sentence)
- [x] 3.2 Dashboard room panel: Edit and Remove beside each device, confirmation before removal, Add a device under the list and on an uninstrumented room; the editor survives repaints
- [x] 3.3 Labels shown in the device list, the device's hover card and its detail; the room plan rebuilds when the room's devices change
- [x] 3.4 Styles

## 4. Gates, tests and docs

- [x] 4.1 Unit tests: add, edit, remove, every refusal, room capacity edit, alarm cleared on the next tick, catalogue school refused
- [x] 4.2 `qa/smoke.mjs`: add a device to a room, edit its label, remove it
- [x] 4.3 README or CLAUDE.md note where device changes live and that they are not written to the package

## 5. Verification

- [x] 5.1 `npm run verify` green
- [x] 5.2 `npm run build` and `npm run verify:served` against the preview
- [x] 5.3 `docker compose up -d --build` and `verify:served` against the deployment; both themes looked at
