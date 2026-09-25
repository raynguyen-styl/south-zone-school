# Proposal — room-device-management

## Why

Ray's direction of 25 September 2026: at a room of any onboarded school — the staged Radin
Mas Primary once it is onboarded, or either of the schools already on screen — the reader
should be able to add a device, edit one and remove one, from the Dashboard's side panel.

Today a school's devices are fixed at onboarding: the registry derives them from each room's
kind, and nothing afterwards can change them. That is the right default and the wrong ceiling.
An FM contractor commissions, relabels, re-rates and decommissions sensors as a matter of
routine, and a platform that cannot show that is a platform that only works on the day it was
installed. `brief.md`, *Only the floor plan changes from school to school*: "A new school
onboards by registering its devices and its floor plan — no new code." Registering a device
after onboarding is the same act on a smaller scale, and it too needs no code.

## What Changes

- **The room panel manages the room's devices.** Beside each device in the room's list, *Edit*
  and *Remove*; under the list, *Add a device*. An uninstrumented room offers *Add a device*
  too, and becomes instrumented when one is added.
- **Adding a device** chooses a sensor type not already in the room — the types the room's kind
  reports first, then the rest — an optional label, and the settings that type actually uses:
  a circuit's rating, a lighting circuit's rating and scheduled illuminance, a room's capacity
  or cubicle count. Defaults come from the data layer for the room's kind.
- **Editing a device** changes its label and those settings. Its type and its room are its
  identity — they name its topic — so changing either is a removal and an addition.
- **Removing a device** asks first, then stops it: it publishes nothing more, and any alarm it
  raised clears on the next report through the rule engine, as any cleared condition does. Work
  orders are untouched: a work order is not an alarm.
- **One device per type per room.** The topic contract names the school, the building, the
  room and the type; two devices of one type in one room would publish on one topic. The form
  offers only the types the room does not yet have, and the platform refuses the rest.
- **Both modes, one path.** Each change is a command the platform applies — in the browser in
  Demo, in the API in Live — validated there, refused with a sentence when it cannot be done,
  and answered with the school's updated structure. In Live the API also announces the change
  on the platform's own channel, so every open screen redraws the school, not only the one that
  made the change. In Live the commands are writes, and are refused like every other write
  where writes are switched off.
- **Everything downstream follows.** The room plan, the floor plan's instrumented rooms, the
  roll-up and its badges, the Devices list and catalogue counts, the Analysis figures and the
  control board's choices all read the changed structure; a new device has no report yet until
  its first report arrives.

## What the buyer concludes

The platform is operable after go-live: a sensor added in a washroom appears on the plan, in the
list and in the roll-up in the same moment, reports on its next interval, and is judged against
its own rating — and one taken out stops cleanly, with its alarm closed by the rule engine rather
than by a button.

## What is real and what is simulated

Unchanged. The structure change is real platform state; the readings a new device produces are
generated in Demo and come from the API's producer in Live. Changes are held by the host that
applies them — the browser for the session in Demo, the API process in Live — and are not
written back into the school's package.

## Out of scope

- Moving a device between rooms or changing its type in place (a removal and an addition).
- Adding rooms, blocks or schools; editing a package on disk; recording device changes in
  ClickHouse.
- Device management anywhere but the Dashboard's room panel.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `device-management`: a room's devices can be added, edited and removed from the room panel;
  the change is a platform command validated by the host; the topic contract's one-device-per-
  type-per-room rule is enforced.
- `data-source-seam`: a structure change in Live is announced on the platform channel and every
  connected client redraws the school.

## Impact

- `src/platform/platform.js`, `src/platform/registry.js` (a shared device constructor), a pure
  `src/platform/devices.js` for validation and construction.
- `src/data/registry.js` (the editable settings and their bounds, the label limit).
- `src/app/transport/demoTransport.js`, `src/app/transport/liveTransport.js`, `src/app/store.js`
  (pruning a removed device's held state), `api/index.js`.
- `src/ui/views/dashboard.js`, a `src/ui/deviceEditor.js`, `src/ui/plan/roomPlan.js` (labels),
  `src/styles/components.css`.
- Tests for the commands; `qa/smoke.mjs` walks an add, an edit and a removal.
