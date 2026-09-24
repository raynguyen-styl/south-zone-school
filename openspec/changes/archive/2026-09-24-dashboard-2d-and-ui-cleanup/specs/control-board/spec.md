## MODIFIED Requirements

### Requirement: Switching to the live source closes the board and says why it is inert

When the data source changes to LIVE while the board is the open tab of the Dashboard's side
panel, the application SHALL keep the board's tab offered and SHALL render the board inert as
the existing requirement demands, stating on the board that injection exists only in the
demonstration source. The board SHALL remain openable in LIVE.

A panel full of disabled buttons is still the honest thing to show in LIVE: the distinction
the existing requirement protects — that a missing control reads as a different product — is
protected by the tab staying present, staying labelled, and the board carrying the reason.
It no longer needs closing on the switch, because as a panel tab it no longer covers the
screen the buyer came to see.

#### Scenario: Switching to Live closes an open board

- **WHEN** the board is the open panel tab and the data source is changed to LIVE
- **THEN** the board's tab is still offered, every tile on it is disabled, and the board
  states that injection exists only in the demonstration source

#### Scenario: The board is still reachable in Live

- **WHEN** the board's panel tab is chosen in LIVE
- **THEN** every tile is visible, every tile is disabled, and the reason is on screen

#### Scenario: Switching back to Demo restores the board

- **WHEN** the data source is changed back to DEMO
- **THEN** the board's controls are live again and the target the presenter had chosen is
  still chosen

## ADDED Requirements

### Requirement: The board is reached from the Dashboard's side panel

The control board SHALL be offered as a tab of the Dashboard's side panel, beside the list
of what is at the current altitude, and SHALL NOT be offered from the session menu or from
any other working area. Choosing the tab SHALL be carried in the address so that the board
can be opened cold.

The board fires at what the presenter has on screen. A scenario fired at a room nobody is
looking at produces a change nobody sees, and a board three clicks away in a settings menu is
a board a presenter loses their place opening.

#### Scenario: The board is a panel tab

- **WHEN** the Dashboard is on screen and the panel's control-board tab is chosen
- **THEN** the board is shown in the panel, targeting the current selection, and the
  address carries the panel tab

#### Scenario: The session menu offers no board

- **WHEN** the session menu is opened on any working area
- **THEN** no control-board item is in it

#### Scenario: The board opens cold

- **WHEN** the application is opened at an address naming a school and the board's panel tab
- **THEN** the site plan is drawn with the board open beside it
