# South Zone school roster, corrected against MOE's published clusters

## Why

The working dataset holds 48 schools described as the MOE South Zone cluster. Checked
name by name against MOE's published *School Clusters (SZ) Year 2026*, **33 of the 48
are genuinely South Zone and 15 are not.**

The 15 are West Zone campuses — Clementi Town Secondary (currently designated the pilot),
Clementi Primary, Henry Park, Pei Tong, NUS High, Nan Hua, School of Science and
Technology, Kent Ridge Secondary, Tanglin Secondary, New Town Secondary, Outram
Secondary, Stamford Primary, Anglo-Chinese Junior College, Hwa Chong Institution and
United World College Dover.

The error is understandable and it is the kind that loses a room. MOE's South Zone is an
**administrative** zone, not a compass direction: it runs from Telok Blangah and
Tanjong Pagar up through Toa Payoh and Bishan to Ang Mo Kio, Serangoon and Punggol
Primary. The current roster is "schools in the south of Singapore", which is a different
set.

Two consequences, both visible on the first screen of the pitch:

- **Coverage is lopsided.** Cluster S2 is complete at 11 of 11, S4 at 10 of 12, S5 at 8
  of 12 — and **S1, S6 and S7 are entirely absent**, 37 schools between them. The most
  recognisable name in the zone, Raffles Institution, is missing. So are Ang Mo Kio,
  the whole Toa Payoh cluster, Cedar Girls', Bartley and Nanyang JC.
- **The map reads as a neighbourhood, not a zone.** All 48 fall inside 0.064° of latitude
  and 0.102° of longitude. An estates manager looking at a portfolio of their own
  campuses will not recognise the shape of it.

The buyer is an FM contractor who won the contract to manage these campuses. They know
this roster better than we do. A portfolio view missing Raffles Institution while showing
NUS High is a portfolio view that quietly stops being believed, and everything downstream
of it — the ranking, the route, the savings — inherits that doubt.

Cluster labels are also invented: the dataset uses "South Cluster 1 (Clementi/Dover)"
where MOE uses `Supt/S1` through `Supt/S7`, each with a named Cluster Superintendent.
Adopting the real labels is free and it is the cheapest credibility in the whole build.

## What Changes

- **Drop 15 West Zone campuses.** Listed in full in `tasks.md`.
- **Add 15 South Zone campuses**, chosen to light up the three dark clusters and spread
  the map: five from S1 (Ang Mo Kio Primary, Ang Mo Kio Secondary, Mayflower Secondary,
  Presbyterian High, Serangoon Garden Secondary), five from S6 (Cedar Girls', Bartley,
  Zhonghua Secondary, St Gabriel's Secondary, Nanyang JC), four from S7 (Raffles
  Institution, Ai Tong School, Whitley Secondary, Deyi Secondary) and one from S3
  (Beatty Secondary). Each with its real address, postal code and coordinates.
- **Result: 48 campuses, every cluster S1 to S7 represented**, framed honestly as *48 of
  the 83 South Zone campuses under this FM contract* — which also matches Vincent's
  "40 to 50" exactly.
- **Relabel clusters to `S1`..`S7`** and surface the Cluster Superintendent's name on the
  cluster filter, because that is the org chart the buyer works inside.
- **Move the pilot campus to Gan Eng Seng School** (S4, 1 Henderson Road, founded 1885).
  It is genuinely South Zone; it already carries the washroom scenario the Build Brief
  §2 says to lead with; and **Gan Eng Seng Primary is in the same cluster**, which makes
  it the natural zero-new-code onboarding target — *"now let me add the primary school
  next door"* demonstrates DoD 2 and success sentence 1 in one move.
- **Re-home the three-burnt-LED scenario to Ang Mo Kio Secondary (S1).** This is a
  presales decision as much as a data one: a fault at Ang Mo Kio forces the sentence
  *"South Zone runs from Telok Blangah up to Ang Mo Kio"* to be said out loud, which
  turns the zone's counter-intuitive geography from a latent objection into a moment
  where we visibly know the org chart. It also lights the only otherwise-empty cluster
  and gives the morning route a shape that crosses the zone.
- **A roster validation check** asserting every campus is in the published South Zone
  list, every cluster is `S1`..`S7`, and every coordinate falls inside Singapore.

Deliberately **not** in this change: floor plans, device registries, telemetry, any
screen. This change produces one validated data file and the check that guards it.

## Capabilities

### New Capabilities

- `school-roster`: the 48-campus dataset, its cluster structure, the accuracy constraints
  on real-world fields, the stated subset framing, and the validation that guards all of
  it.

### Modified Capabilities

None.

## Impact

**Code.** New: `src/data/schools.js` and `qa/roster-validity.mjs`. Nothing else.

**Data provenance.** School names, addresses, postal codes, coordinates and cluster
assignments are real and public, sourced from MOE's published cluster list and school
directory. Everything else on a campus — blocks, rooms, devices, readings, work orders —
is synthetic. The two categories must not blur: the real fields carry the credibility and
the synthetic fields carry the disclosure.

**Downstream.** Blocks `szs-portfolio-map`, `szs-morning-dispatch` and
`szs-zero-code-onboarding`. The dispatch route in particular is only meaningful once the
coordinates are the real ones.

**Scenario placement.** Scenario 2 (leak + ammonia) stays at Gan Eng Seng School, now the
pilot. Scenario 3 (stale sensor) stays at Radin Mas Primary, which was already correctly
South Zone S4. Scenario 1 (three burnt LEDs) moves from Clementi Town Secondary to Ang Mo
Kio Secondary.

## What the buyer would conclude

That we know their estate. Specifically: that the cluster chips match the org chart they
report into, that the superintendent names are the ones they email, and that the zone on
screen is the zone they were awarded rather than a plausible-looking approximation. None
of that is stated in the pitch — it is inferred in the first ten seconds of the portfolio
view, and it is inferred either way.

## Decisions taken, 16-Sep-2026

1. **The contractor's awarded scope is 40 to 50 campuses**, per Vincent's brief, so 48 is
   the contract rather than a sample of it. The coverage sentence reads **"48 campuses
   under this FM contract across South Zone"**, not "48 of the 83".

   This settles the count and not the membership. The 15 West Zone campuses currently in
   the dataset are still the wrong 15 schools, and the drop-and-add in `tasks.md` is
   unaffected by this decision.

## Open questions

1. **Do we have the 2026 cluster assignment for every campus, or a mix of editions?**
   Cluster membership is reviewed annually. The added 15 come from the 2026 list; the
   retained 33 carry unknown provenance and should be re-checked against the same
   edition rather than assumed stable. **Task 2.5.**
