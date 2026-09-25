## ADDED Requirements

### Requirement: A bundle that has lost its simulation disclosure cannot become an image

The image build SHALL assert that the built bundle still carries the simulation disclosure,
and the build MUST fail if it does not.

CLAUDE.md rule 1 is that anything simulated says so on screen. The failure mode is
invisible by construction: a refactor drops the constant or a minifier tree-shakes it, and
the build looks completely normal — the only thing missing is the sentence that separates a
prototype from a misrepresentation to a buyer. The gate that checks this already exists and
runs only when somebody types an optional script, which is not a gate. Inside the build it
cannot be skipped.

#### Scenario: A bundle carrying the disclosure builds

- **WHEN** the image is built from a checkout whose bundle contains the disclosure
- **THEN** the build succeeds

#### Scenario: A bundle missing the disclosure fails the build

- **WHEN** the disclosure text is removed from the source and the image is built
- **THEN** the build fails before producing a servable image, and the failure names the
  missing disclosure as the cause

#### Scenario: The assertion reads the built output, not the source

- **WHEN** the assertion runs
- **THEN** it inspects the files produced by the bundler rather than the source files, so
  that a disclosure lost during bundling is caught

### Requirement: The build asserts the bundle it produced is complete

The image build SHALL verify that the bundler produced an entry document, an assets
directory, at least one script and at least one stylesheet, and MUST fail if any is absent.

A missing asset produces a page that loads and is wrong, which is worse than a build that
fails. These are cheap checks at the one point where a bad bundle can still be stopped from
becoming a running container.

#### Scenario: An incomplete bundle stops the build

- **WHEN** the bundler produces output with no stylesheet or no script
- **THEN** the build fails rather than producing an image

#### Scenario: A complete bundle passes

- **WHEN** the bundler produces an entry document, an assets directory, a script and a
  stylesheet
- **THEN** the assertions pass and the build proceeds to the serving stage

### Requirement: The browser suite runs against the bundle that ships

The browser check SHALL exercise the built bundle rather than an unbundled development
server, and SHALL build immediately before running so that it cannot pass against stale
output.

The development server serves unbundled ES modules, so every browser check to date has
tested something other than the artefact a deploy would ship. Running a browser suite
without building first is not a false defect but a false pass, about the change just made —
which is worse, because it reports success.

#### Scenario: The check serves built output

- **WHEN** the browser check runs
- **THEN** it serves the bundler's output directory and the pages it drives are the bundled
  application

#### Scenario: A stale build cannot produce a pass

- **WHEN** the browser check is run after a source change with no intervening build
- **THEN** it builds first, so the checks run against output that includes the change

#### Scenario: Every existing check still passes against the bundle

- **WHEN** the browser check runs against built output
- **THEN** all checks that passed against the development server pass against the bundle,
  and any that do not are treated as defects in the bundle rather than as expected
  differences

#### Scenario: A development mode remains available for iteration

- **WHEN** somebody is iterating on a user-interface change and wants to skip the rebuild
- **THEN** the check can be run against the development server explicitly, and its output
  states which of the two it ran against
