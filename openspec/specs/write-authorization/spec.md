# write-authorization Specification

## Purpose
Every write from the page — acknowledging, dispatching, onboarding, fitting a device, firing a
scenario — is authorised by the API, now that both modes write to one shared store.

## Requirements

### Requirement: The API authorises every write, and the page sends the signed-in reader's token

With the CIAM login enabled, the API SHALL accept a write only with a bearer token it has verified
against the realm's published keys — signature, issuer, expiry and authorised client — and the
page SHALL send the signed-in reader's token with every write. With the login off, the API SHALL
accept a write only with the write token, unless open writes are explicitly enabled for local
development, which the API SHALL state at start. A refused write SHALL say why in a sentence.

Today the page sends no credential, so every Live write from it is refused; and with Demo moving
to the API, an unauthenticated write route would let anyone who reaches the page change the
shared estate.

#### Scenario: A signed-in reader can write

- **WHEN** the login is on and a signed-in reader acknowledges an alarm
- **THEN** the API verifies the token, applies the command, and records the reader as the actor

#### Scenario: A forged or expired token is refused

- **WHEN** a write carries a token with a bad signature, another issuer, or a past expiry
- **THEN** it is refused with a sentence and nothing changes

#### Scenario: A laptop with open writes says so

- **WHEN** the API starts with the login off and open writes enabled
- **THEN** its log states that writes are open, and the control board works without signing in

#### Scenario: The shared host fails closed

- **WHEN** the login is off and neither open writes nor the write token is configured
- **THEN** every write is refused with the reason
