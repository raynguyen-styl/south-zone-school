# Design — live-api-bundle-exception

## Decision — amend the requirement, keep its rule

The requirement stays: one read-only route serves every runtime setting, and that response carries
no credential. Only its claim about the bundle changes, from "nothing" to "nothing but the
assistant's six settings", which is the list `qa/no-build-args.mjs` enforces.

## Alternatives rejected

- **Remove the requirement.** Cheaper, and it would drop the rule that matters most — that the
  configuration route never carries a secret — along with the part that went stale.
- **Leave it and rely on `one-compose-deployment`.** Two main specs that contradict each other are
  a defect; the next reader of `live-api` would believe the bundle carries no login.

## Simulated or stubbed

Nothing.

## Definition of Done

Serves none of the brief's criteria; it keeps the specification true. Checked by
`openspec validate --specs --strict` and by the existing gates (`qa/no-build-args.mjs`).
