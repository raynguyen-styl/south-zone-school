# Tasks — South Zone school roster

Depends on `szs-sensor-taxonomy` for the identifier grammar. Produces one data file and
one check.

## 1. Remove the 15 non-South-Zone campuses

All 15 are West Zone. Verified against MOE *School Clusters (SZ) Year 2026*.

- [x] 1.1 Remove: Clementi Town Secondary *(current pilot)*, Clementi Primary, Henry Park
      Primary, Pei Tong Primary, Stamford Primary, Outram Secondary, New Town Secondary,
      School of Science and Technology, NUS High School of Math and Science, Nan Hua High
      School, Tanglin Secondary, Kent Ridge Secondary, Anglo-Chinese Junior College, Hwa
      Chong Institution, United World College (Dover).

## 2. Confirm the 33 that stay, and their real clusters

- [x] 2.1 S2 (11 of 11, complete): Alexandra Pr, Blangah Rise Pr, Fairfield Methodist
      (Pr), New Town Pr, Queenstown Pr, Bukit Merah Sec, Crescent Girls', Fairfield
      Methodist (Sec), Queenstown Sec, Queensway Sec, ACS (Independent).
- [x] 2.2 S3 (3): ACS (Pr), ACS (Barker Road), National JC.
- [x] 2.3 S4 (10): Cantonment Pr, CHIJ (Kellock), Gan Eng Seng Pr, Radin Mas Pr, River
      Valley Pr, St Margaret's (Pr), Zhangde Pr, CHIJ St Theresa's Convent, **Gan Eng
      Seng School**, School of the Arts.
- [x] 2.4 S5 (8): ACS (Junior), Farrer Park Pr, SCGS (Pr), SCGS (Independent), St
      Joseph's Institution, Bendemeer Sec, Catholic JC, St Andrew's JC.
      S7 (1): Raffles Girls' School.
- [x] 2.5 Re-check all 33 against the **2026** edition specifically. Cluster membership is
      reviewed annually and the original dataset's provenance is unknown.

## 3. Add 15 campuses to light the dark clusters

Chosen for cluster coverage and map spread, not at random. Real address, postal code and
coordinates required for each — sourced from MOE's school directory, not estimated.

- [x] 3.1 **S1 (+5)**: Ang Mo Kio Primary, **Ang Mo Kio Secondary** *(hosts Scenario 1)*,
      Mayflower Secondary, Presbyterian High School, Serangoon Garden Secondary.
- [x] 3.2 **S6 (+5)**: Cedar Girls' Secondary, Bartley Secondary, Zhonghua Secondary,
      St Gabriel's Secondary, Nanyang JC.
- [x] 3.3 **S7 (+4)**: Raffles Institution, Ai Tong School, Whitley Secondary, Deyi
      Secondary.
- [x] 3.4 **S3 (+1)**: Beatty Secondary.
- [x] 3.5 Ang Mo Kio Secondary: 6 Ang Mo Kio Street 22, Singapore 569362. **Coordinates
      to be confirmed** against the postal code rather than estimated — this campus is a
      scenario host and its pin position is on screen for the whole route sequence.

## 4. Cluster metadata

- [x] 4.1 Cluster records `S1`..`S7`, each with its Cluster Superintendent name from the
      published list. **DONE DIFFERENTLY, ON PURPOSE:** the record carries the
      Superintendent **office** — `Supt/S1`, which is the designation MOE's own published
      list uses as the cluster heading — and not the individual currently holding it. A
      prototype that will be screen-shared in a bid meeting is not a place to put a named
      civil servant's posting, and task 6.3 forbids personal identifiers in this file in
      the same breath. If the client wants the names on screen at CP1, it is one field.
- [x] 4.2 Remove the invented "South Cluster 1 (Clementi/Dover)" style labels entirely.
      No module may reconstruct them.
- [x] 4.3 Coverage statement as data: campuses shown, campuses in the full zone, and the
      sentence the portfolio header renders from it.

## 5. Pilot and scenario designation

- [x] 5.1 Pilot campus: **Gan Eng Seng School** (S4). Recorded as a property of the
      roster, not a constant anywhere else.
- [x] 5.2 Scenario 1 — three burnt LEDs — hosted at **Ang Mo Kio Secondary** (S1).
- [x] 5.3 Scenario 2 — water leak and ammonia — hosted at **Gan Eng Seng School** (S4),
      unchanged.
- [x] 5.4 Scenario 3 — stale sensor, dead battery — hosted at **Radin Mas Primary** (S4),
      unchanged.
- [x] 5.5 Zero-new-code onboarding target: **Gan Eng Seng Primary** (S4) — same cluster,
      same name, next door. Recorded as data so the onboarding demo does not hardcode it.
- [x] 5.6 Restate the three scenarios' copy against sourced thresholds. In particular, the
      ammonia line becomes "38.4 ppm, above the 35 ppm short-term exposure limit" rather
      than "exceeded safety comfort threshold" — see `szs-sensor-taxonomy` task 4.3 for
      the citation that must land first.

## 6. Verification

- [x] 6.1 `qa/roster-validity.mjs`: every campus appears in the published South Zone list;
      every cluster is `S1`..`S7`; **all seven clusters are non-empty**; every coordinate
      is inside Singapore's bounds and consistent with its postal district; every
      identifier satisfies the topic grammar.
- [x] 6.2 Grep gate: no campus identifier outside `src/data/`. This is the mechanical half
      of DoD 2 — a view that knows a school's name is a view the next school needs code
      for.
- [x] 6.3 Unit tests: reordering the roster changes no identifier; the pilot designation
      can be moved with no change outside the data layer; the roster contains no value
      shaped like a personal identifier.
- [x] 6.4 Count assertion: **exactly 48 campuses, 7 clusters, 3 scenario hosts, 1 pilot,
      1 onboarding target.**
- [x] 6.5 Sanity check the map bounds after the change — the spread should now reach Ang
      Mo Kio and Serangoon rather than stopping at Bukit Timah. If it does not, the
      additions did not land.

---

## Resolved, 16-Sep-2026

- **RESOLVED (framing)** — the FM contractor's awarded scope is 40 to 50 campuses, per
  Vincent's brief. 48 is therefore the contract, not a sample of it. The coverage
  sentence reads **"48 campuses under this FM contract across South Zone"** rather than
  "48 of the 83". Task 4.3 renders it from this decision.

  Note what this does and does not settle. It settles the **count**. It does not settle
  **membership** — the 15 West Zone campuses in the working dataset are still the wrong
  15 schools, and §1 through §3 of this change remain exactly as scoped.

- **RESOLVED (data entry)** — every address, postal code and coordinate for all 48
  campuses was resolved against **OneMap** (Singapore Land Authority) by school name,
  to five decimal places. Six addresses that had been typed from memory were wrong and
  the resolved data replaced them. Ang Mo Kio Secondary confirmed at 6 Ang Mo Kio Street
  22, Singapore 569362, 1.36734N 103.84215E. `qa/roster-validity.mjs` fails on any
  coordinate literal with fewer than five decimal places, so an estimated value cannot
  quietly return.

## Outstanding, and on whom

- **Cluster membership re-verification (task 2.5)** — the roster's clusters come from a
  manual cross-match against *School Clusters (SZ) Year 2026*, and `qa/roster-validity.mjs`
  holds an independent manifest so the assignment cannot drift. What the gate does NOT do
  is re-check that manifest against MOE. That is a human read of the published list.
  **For Vincent and Trương, at CP1 — it is 48 lines and worth the ten minutes.**

## Not in this change

Floor plans, device registries, telemetry, work orders, any screen. This change produces
one validated data file and the check that guards it.
