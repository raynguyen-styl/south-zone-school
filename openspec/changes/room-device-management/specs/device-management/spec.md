## ADDED Requirements

### Requirement: A room's devices are added, edited and removed from the room panel

At a room of any onboarded school, the Dashboard's side panel SHALL offer, beside each device
in the room's list, a control to edit it and a control to remove it, and under the list a control
to add a device; an uninstrumented room SHALL offer the add control too. Adding SHALL choose a
sensor type the room does not already hold — the types the room's kind reports offered first —
with an optional label and the settings that type uses, prefilled from the data layer's defaults
for the room's kind. Editing SHALL change a device's label and its settings and nothing else.
Removing SHALL ask for confirmation before it is done. A refused change SHALL say why in the
panel. The editor SHALL survive the reports that arrive while it is open.

Ray's direction of 25 September 2026. A contractor commissions, relabels, re-rates and
decommissions sensors as routine; a platform whose devices are fixed at onboarding only works on
the day it was installed.

#### Scenario: Adding a device to a room

- **WHEN** a sensor type the room does not hold is chosen and the addition is confirmed
- **THEN** the device appears in the room's list and on the room plan with no report yet, the
  room's roll-up counts it, and it reports on the next interval

#### Scenario: Editing a device's settings

- **WHEN** a circuit's rating is changed from the panel
- **THEN** the device keeps its identity and its history, and the limits it is judged against
  follow the new rating from the next report

#### Scenario: Removing a device asks first

- **WHEN** a device's remove control is activated
- **THEN** the panel asks for confirmation, and only a confirmation removes the device from the
  list, the room plan and the roll-up

#### Scenario: An uninstrumented room can be instrumented

- **WHEN** a device is added to a room that held none
- **THEN** the room is drawn as instrumented from then on

#### Scenario: A report does not disturb the editor

- **WHEN** a report arrives while a field in the editor is being typed into
- **THEN** the field, its value and its focus are unchanged

### Requirement: A device change is a platform command, validated by the host that applies it

Adding, editing and removing a device SHALL be commands applied by the platform — hosted by the
browser in Demo and by the API in Live — and the platform SHALL refuse, with a sentence, a change
to a school that is not online, a room that is not in the school, a sensor type the taxonomy does
not declare, a second device of one type in one room, a label longer than the data layer's limit
or carrying control characters, and a setting the type does not declare or outside its declared
bounds. A device's type and room SHALL NOT be editable, because together they name its topic.
Removing a device SHALL stop its reports and SHALL leave its alarm to be cleared by the rule
engine on the next report, and SHALL NOT change any work order. Every accepted change SHALL answer
with the school's updated structure. In Live the commands SHALL be writes, refused wherever writes
are switched off.

The topic contract names the school, the building, the room and the type, so one device per type
per room is the contract itself, not a user-interface rule. Validating in the platform means the
browser and the API refuse the same things for the same reasons, and a client that skipped its
own checks gets nothing past the API.

#### Scenario: A second device of one type in one room is refused

- **WHEN** an addition names a type the room already holds
- **THEN** it is refused with a sentence that says the room already has one, and nothing changes

#### Scenario: A setting out of bounds is refused

- **WHEN** a circuit rating outside its declared bounds, or a setting the type does not use, is
  sent
- **THEN** the change is refused with a sentence naming the setting, and nothing changes

#### Scenario: A catalogue school cannot be given a device

- **WHEN** an addition names a school under contract that is not onboarded
- **THEN** it is refused, and the school still carries no device, no alarm and no status

#### Scenario: A removed device's alarm clears through the rule engine

- **WHEN** a device with an active alarm is removed
- **THEN** its alarm clears on the next report because its condition is no longer reported, and
  every work order raised from that alarm keeps its status

#### Scenario: The same refusal in both modes

- **WHEN** the same invalid change is sent in Demo and in Live
- **THEN** both refuse it with the same sentence
