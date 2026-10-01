## MODIFIED Requirements

### Requirement: No image takes a build argument, and configuration arrives at runtime

The build SHALL NOT accept a build argument in any container image definition or in the compose
file other than the page's assistant settings — `VITE_SOLACE_URL`, `VITE_SOLACE_VPN`,
`VITE_SOLACE_USER`, `VITE_SOLACE_PASSWORD`, `VITE_SAM_MODE` and `VITE_SAM_TIMEOUT_MS` — and every
other value that differs between environments SHALL reach the running containers as runtime
environment rather than being compiled into an image.

An image built with configuration inside it is an image that must be rebuilt to be reconfigured,
which means the artefact rehearsed is not the artefact deployed. The assistant's settings are the
one exception, by Ray's direction of 30 September 2026, because the page holds its own session
with the agent's broker as `changi-terminal-demo` does; the list is closed at those six names.

#### Scenario: A build argument in an image definition fails the build

- **WHEN** a build argument declaration other than the six assistant settings is introduced into
  any container image definition
- **THEN** the build-argument gate fails and the build does not pass

#### Scenario: A build argument in the compose file fails the build

- **WHEN** a build argument other than the six assistant settings is introduced under any service
  in the compose file
- **THEN** the build-argument gate fails and the build does not pass

#### Scenario: Changing a value needs no rebuild

- **WHEN** a value in the environment file other than the six assistant settings is changed and
  the containers are recreated from the existing images
- **THEN** the change takes effect in what the API serves and in what the browser reads at
  runtime, with no image rebuilt

### Requirement: No credential reaches the browser bundle

Credentials SHALL exist only in the API container's environment, with one stated exception: the
Solace login the page's assistant uses, which is compiled into the bundle by Ray's direction of
30 September 2026. The store's credentials, the write token and the sign-in client secret SHALL
never reach the bundle.

Anything in the bundle is public, because the bundle is served to every viewer. The broker login
is therefore readable by anyone who opens the page; that exposure was named and accepted, and a
chat-only broker user whose access is limited to the assistant's three topics is what reduces it.

#### Scenario: A credential in the environment does not reach the built output

- **WHEN** the store password, the write token or the sign-in client secret is set in the
  environment file and the images are built
- **THEN** it is present in the API container's environment
- **AND** it appears in no file of the built browser output

#### Scenario: A leaked key name fails the build

- **WHEN** an environment key name other than the six assistant settings, or a value shaped like
  a password other than `VITE_SOLACE_PASSWORD`'s, is introduced into the built browser output
- **THEN** the bundle-leak gate fails and the build does not pass

#### Scenario: The broker login reaches the bundle only through its named build arguments

- **WHEN** the web image is built
- **THEN** the only credential it can contain is the value passed as `VITE_SOLACE_PASSWORD`
