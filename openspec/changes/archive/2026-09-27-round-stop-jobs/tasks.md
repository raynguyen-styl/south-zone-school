# Tasks — round-stop-jobs

## 1. Platform

- [x] 1.1 Export `manifestOf` from `src/platform/ledgers/routes.js` so a single job's parts are summed by the same rule as a round's

## 2. Operations view

- [x] 2.1 Each stop in `roundsSection` is a `<details>` whose summary reads position, school, job count and *Show jobs* / *Hide jobs*
- [x] 2.2 An opened stop lists its jobs, earliest due first: what, room, priority, assignee or *Not assigned yet*, *Overdue* when overdue, and *Needs:* parts when there are any
- [x] 2.3 Each listed job offers *Show on the work board* (scroll to and focus its row) and *Open the room*
- [x] 2.4 The view keeps the open stops in a set keyed by trade and school, so they survive repaints
- [x] 2.5 Work-board rows carry `data-job-id` and `tabindex="-1"`; the Rounds note says a stop opens to its jobs
- [x] 2.6a The followed work-board row is marked with `data-followed` and keeps the mark (and focus) across repaints; any other press on the panel clears it
- [x] 2.6b Fix found while walking it: `.ops__body` rows size to content, so the work board is no longer clipped to about three of its jobs
- [x] 2.6 Styles in `src/styles/components.css`, tokens only, including a focus ring on a work-board row

## 3. Gates and tests

- [x] 3.1 Unit test: `manifestOf` of one job, and a stop's jobs are only its own trade and school
- [x] 3.1a `test/routes.test.js` — 2 tests
- [x] 3.2 `qa/smoke.mjs`: open a stop on a round, read a job in it, check it survives a repaint, follow it to the work board, check focus landed on the same job and that the mark survives the next repaint — 4 checks

## 4. Verification

- [x] 4.1 `npx openspec validate round-stop-jobs --strict` passes
- [x] 4.2 `npm run verify` passes — 18 source gates and 156 unit tests
- [x] 4.3 `npm run verify:built` (disclosure OK), then `npm run verify:served` against the built bundle — 3 browser gates, smoke 160 checks
- [x] 4.3a `docker compose up -d --build`, then `SZS_SMOKE_BASE=http://127.0.0.1:8300 npm run verify:served` — 3 browser gates, smoke 166 checks, Live connected to the API
- [x] 4.4 Walk it: Operations → Attention → Rounds, stops opened in dark and light (screenshots), a job followed to the board and marked there; *Open the room* uses the board's existing `select` call and is walked by smoke's room navigation, not separately

## Carried forward

Not done here, and not blocked on anyone: the room is shown by its identifier (`a2-01-corridor`), as on the work board. A readable room name belongs in both places at once and is a separate change
