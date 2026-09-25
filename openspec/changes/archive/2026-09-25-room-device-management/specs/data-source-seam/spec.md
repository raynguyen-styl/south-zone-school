## ADDED Requirements

### Requirement: A change to a school's structure reaches every connected screen

When the host that owns the platform changes a school's structure — onboarding it, or adding,
editing or removing one of its devices — the client that sent the command SHALL describe the
updated structure from the command's answer, and in Live the API SHALL announce the change on the
platform's own channel, `styl/fm/$sys/registry`, naming the school, so that every connected client
fetches and describes that school. The store SHALL forget held readings and history for any device
of that school that the updated structure no longer carries.

A second screen that went on drawing a device someone had removed would be showing a sensor that
no longer exists as if it were reporting nothing — the silent-sensor failure arrived at from the
other side. Announcing on the platform channel keeps the seam one-way and the envelope contract
unchanged.

#### Scenario: The sending screen redraws at once

- **WHEN** a device is added from one screen
- **THEN** that screen draws it in the same moment the command is answered, in either mode

#### Scenario: A second live screen redraws too

- **WHEN** a device is removed from one screen in Live while a second screen has the same school
  open
- **THEN** the second screen stops drawing the device after the announcement arrives

#### Scenario: A removed device leaves nothing behind in the store

- **WHEN** a school's updated structure no longer carries a device
- **THEN** no reading or history for that device's topic is held, counted or charted
