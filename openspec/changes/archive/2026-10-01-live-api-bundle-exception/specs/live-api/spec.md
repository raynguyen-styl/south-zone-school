## MODIFIED Requirements

### Requirement: The browser reads its configuration from the API at runtime, and no credential is in it

The API SHALL serve, on one read-only route, every setting a client needs to run, including
the deployed build reference, the producer in use and the history depth available. That
response SHALL NOT contain any credential, secret value or configuration key name that
identifies one. The bundle SHALL carry no build-time setting other than the assistant's six —
`VITE_SAM_MODE`, `VITE_SOLACE_URL`, `VITE_SOLACE_VPN`, `VITE_SOLACE_USER`,
`VITE_SOLACE_PASSWORD`, `VITE_SAM_TIMEOUT_MS` — and no credential other than that Solace login.

One image has to serve a laptop and a shared host with only the environment differing, so
anything the browser needs at build time is a setting that requires a rebuild to change,
and anything baked into the bundle is public. Keeping credentials to the API container is
the difference between a demonstration and a broker password on a public web server — which is
why the one exception, the assistant's login, is named, was accepted by Ray on 30 September 2026
to wire the page as `changi-terminal-demo` is, and should be a chat-only broker user.

#### Scenario: A client boots with no build-time configuration

- **WHEN** a client loads the built bundle, in either source
- **THEN** it takes the build reference, the producer in use and the history depth from the
  API's configuration route
- **AND** the only settings compiled into the bundle are the assistant's six

#### Scenario: The configuration response carries no secret

- **WHEN** the configuration response is inspected with credentials set in the API's
  environment
- **THEN** no credential value and no key name identifying one appears in it
- **AND** none of the API's credentials appears in the built bundle
