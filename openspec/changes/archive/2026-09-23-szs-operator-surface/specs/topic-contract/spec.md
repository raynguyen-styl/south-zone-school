## MODIFIED Requirements

### Requirement: A room drill-down displays its own topic

The interface SHALL make a device's contract topic readable on screen, in the device's own
detail, behind a disclosure that is closed by default and is labelled as integration detail.
That disclosure SHALL also state the shape of the payload published on it. No other surface
SHALL render a topic string: not the room panel, not a device list, not the control board's
target or its record of what it fired, and not the platform health table.

The purpose of showing a topic has never been operational. It is there so a technical
evaluator can check the ordering rule for themselves — that a topic names its school and its
building before it names its sensor type, which is the whole reason the portfolio consumes
the estate through `styl/fm/+/#` instead of through forty-eight point-to-point integrations.
That purpose is fully served by one disclosure on the screen an integrator opens.

What it was doing instead was appearing on four operational surfaces at once. A supervisor
deciding whether a toilet block needs a plumber has no use for
`styl/fm/{school}/{block}/{room}/sensor/air-quality`, and a string of that length beside
every reading is the implementation rendered as furniture. It also actively works against the
argument it exists to support: an evaluator who sees the topic everywhere reads a system that
has leaked its transport into its interface, which is the opposite of the claim that the
taxonomy is the product.

Closed by default, rather than absent, because the check has to be possible without asking
us. An evaluator who has to request the topic format has found a product that is hiding it.

#### Scenario: The contract is visible to an evaluator

- **WHEN** a device's detail is opened and its integration disclosure is expanded
- **THEN** its topic is displayed, so a technical evaluator can verify the ordering rule and
  the rollup claim without having to ask

#### Scenario: The disclosure is closed until it is opened

- **WHEN** a device's detail is opened
- **THEN** the integration disclosure is present, labelled and closed, and no topic string is
  in the document text until it is expanded

#### Scenario: The payload shape is stated beside the topic

- **WHEN** the integration disclosure is expanded
- **THEN** it states the shape of the payload published on that topic

#### Scenario: No operational surface renders a topic

- **WHEN** the room panel, the installed device list, the platform health table and the
  control board are each rendered
- **THEN** no topic string appears in any of them

#### Scenario: The build fails on a topic rendered outside the disclosure

- **WHEN** a topic string is rendered by any surface other than the integration disclosure
- **THEN** the build fails and names the surface
