# Design — room-device-management

## Context

A school's registry is built once, at install, by `buildRegistry` in
`src/platform/registry.js`: rooms from the package's cutter, devices derived from each room's
kind, each device `{id: roomId-type, campusId, blockId, roomId, kind, type, capacity, ratedW,
expectedLux, topic}`. `platform.js` keys each device's held state by topic, ticks every
device, and applies commands through `apply(cmd)`; `onboard` returns the new registry, which
the Demo transport passes back and `main.js` hands to `store.describe`. In Live the API applies
commands and returns `{ok, sentence}` only.

Constraints: the platform is pure and shared by both hosts; one topic per device (the topic
names school, building, room and type); a silent device is never a zero; writes in Live are
token-guarded; no campus literal in `ui/`; views never ask which mode they are in.

## Goals / Non-Goals

**Goals:** add, edit and remove a device in any onboarded school's room from the room panel, in
both modes, through one validated command path, with every surface following.

**Non-Goals:** persistence beyond the host's process; moving devices; rooms or blocks; a
separate admin screen.

## Decisions

### 1. Three platform commands, validated in the platform

`addDevice {campusId, roomId, type, label?, settings?}`, `editDevice {campusId, deviceId,
label?, settings?}` and `removeDevice {campusId, deviceId}` are cases in `platform.apply`.
Validation and construction live in a pure `src/platform/devices.js` so both hosts run the same
checks: the school is online, the room is in its registry, the type is in the taxonomy, no
device of that type is already in the room, the label is a trimmed string of at most the data
layer's limit with no control characters, and every setting is one the type declares, a finite
number inside its declared bounds. A refusal is a verdict with a sentence, never a throw, since a
person can cause it.

### 2. The settings a type uses, declared as data

`src/data/registry.js` gains `DEVICE_SETTINGS`: per type, the fields that reach the readings or
the rules — `ratedW` for a circuit and for a lighting circuit, `expectedLux` for a lighting
circuit, `capacity` for a people counter and for cubicle occupancy — each with a label, a unit,
bounds and whether it belongs to the device or to the room. `capacity` is a room's: the room
carries it for the analysis's timetable comparison and every device in the room carries a copy
for its thresholds, so editing it updates the room and every device in it together. Defaults for
a new device come from the existing `RATED_W`, `EXPECTED_LUX` and the room's own capacity.

### 3. One device constructor

`deviceFor({campusId, room, type, label, settings})` in `registry.js` builds the frozen device
record — id, topic from `topicFor`, the kind's defaults overridden by settings — and
`buildRegistry` uses it too, so a device added later is the same shape as one built at install.

### 4. Registries stay immutable; the platform swaps them

A change builds a new frozen registry (`{...registry, rooms, devices}`) and replaces the old one.
`addDevice` adds a held-state entry with no reading, so the device reads *no report yet* until
the next tick produces one. `editDevice` replaces the entry's device reference and keeps its
history. `removeDevice` deletes the entry and any armed deviation for its topic; the alarm
ledger clears the device's alarm on the next `sync`, because its condition is no longer
reported — only the rule engine clears an alarm. A room's `instrumented` flag follows whether it
holds any device.

### 5. The verdict carries the structure; Live also announces it

Each command's verdict carries the school's updated registry. The Demo transport and the API
both return it with the school's visits, as `describeSchool` already does for onboarding, and
`main.js` already describes any verdict's registry. The API additionally emits a `sys` envelope
on `styl/fm/$sys/registry` naming the school; the Live transport, on seeing one, fetches the
school and describes it, so a second screen redraws too. The same announcement is made on
onboarding, which closes the same gap there.

### 6. The store forgets a removed device

`store.describe` drops held readings and history for any topic of that school no longer in its
registry, so a removed device cannot linger in a count, a chart or the Analysis figures.

### 7. The room panel's editor survives a report

The Dashboard repaints its panel on every report. The editor (add or edit) and a pending
removal are held in the view's closure and re-attached on each repaint; while focus is inside
the editor the panel is not rebuilt at all, so a field being typed into is never replaced. The
room plan's build key includes the room's device ids and labels, so an addition or a removal
redraws the plan.

## Risks / Trade-offs

- **Changes are lost when the host restarts** → stated in the proposal; the package is the
  durable definition, and the change is visible for the session the demonstration runs in.
- **A removed device's alarm lingers until the next report** → at most one interval, and it
  clears through the rule engine, which is the rule the product argues for.
- **The Live token** → the commands are writes and follow the existing guard; nothing new is
  exposed, and the API validates every field itself rather than trusting the client.

## Migration Plan

No data migration. Rollback is reverting the commit.

## Open Questions

None.
