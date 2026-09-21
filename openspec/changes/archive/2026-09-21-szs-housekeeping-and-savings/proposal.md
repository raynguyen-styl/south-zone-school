# Proposal — the last two empty rails

## Why

Two of the five views in the rail say *"not in this build"*. Build Brief §5.2 names all
five, and §2 is explicit that a presentation leads with **washroom servicing and energy** —
the two things an estates manager can act on the same morning — and does not open with
occupancy. Those two subjects are precisely what Housekeeping and Savings are for.

They have been the declared first things to cut if the runway ran short. It has not.

There is a second reason, and it is the more serious one. `waste-housekeeping` is a
declared domain with rules, thresholds and a dispatch proposal, and **it is never populated
on the rehearsal seed**. This was recorded in `szs-security-access` as tuning rather than
structure, which was correct as far as it went. The cause is worth stating plainly:

> The reading model refills every dispenser and empties every bin overnight, at all 48
> campuses, every night.

That is a model of an estate where the fixed walk round already works perfectly — which is
the practice this platform is sold to replace. The demonstration cannot show the problem
because the simulation assumes it away. A Housekeeping screen built on top of that model
would open on 48 campuses with nothing to do.

## What changes

**Housekeeping** — the Cleaning Contractor's view. Every dispenser and every bin under the
contract, ranked by how close it is to running out or overflowing, with the campus and the
block beside it. The domain question, answered: *which bins actually need collecting
today?* A supervisor can raise the round from the screen, and those jobs land on the
cleaning route of the morning dispatch board that already exists.

**Savings** — the Estates Leadership view. Where energy is going right now, and the one
finding that is actually actionable: **circuits drawing in rooms nobody is in**. Plus
utilisation — rooms instrumented for people-counting, measured against what they seat — and
the estate's rolling draw.

**The consumable and bin model gets a service history.** Each dispenser and each bin carries
a deterministic number of days since it was last serviced, drawn from its own stream. Most
were done yesterday; a few were missed; a very few have been missed twice. That is a
plausible estate and it is the estate the product exists for. The distribution is
deliberately skewed so that a handful of campuses have something to do rather than all of
them — a screen where everything is red is a screen nobody reads.

## What is deliberately NOT in this change

- **A tariff, a price, or a currency.** Savings shows kWh and hours. The figure everybody
  actually wants is the annual dollar saving, and the fastest way to lose a technical
  evaluator is to compute it from a tariff we invented. Singapore's regulated electricity
  tariff is public and it changes quarterly; quoting a stale one on a screen dated next
  Monday would be worse than quoting none. **The screen takes the buyer's own rate as an
  input instead** and does the arithmetic in front of them. If they type nothing, no money
  figure appears at all.
- **Historical trends, a time-series database, or month-on-month comparison.** This build
  holds a rolling window of 24 reports per device in memory and nothing else. Drawing a
  thirty-day chart would mean fabricating thirty days. The rolling window is what is shown,
  and the screen says that is what it is.
- **Carbon, Green Mark scoring, or any sustainability certification claim.** BCA Green Mark
  is a real scheme with real criteria and an assessment process. A prototype that printed a
  score would be making a claim about a certification it has not been through.
- **Waste weight, recycling rates, or contamination.** The bin sensor measures fill level.
  Nothing else about the bin is known, and inferring weight from level is inventing a
  density.
- **Cleaning staff, rosters, or productivity measurement.** Crews here are roles, never
  people, and a screen that ranked cleaners would be a different product sold to a
  different buyer.
- **Changing what a low consumable or a full bin means.** The thresholds in
  `thresholds.js` were written with their reasoning and are not being retuned to make a
  screen look better. Only the *reading model* changes.

## Simulated versus real

Every reading behind both screens is simulated, and both screens carry the disclosure the
status bar already shows plus their own provenance line where a derived figure appears.

**The service-history model is an assumption and says so on the Housekeeping screen** — the
same treatment the 25-minute walk assumption already gets on the dispatch board. It is not a
measurement of anybody's current round.

**The energy figures are the simulated draw summed across the estate**, labelled as the
platform's rolling window rather than as metered consumption. The one number on the Savings
screen that is not ours is the rate, because the buyer types it.

**What is real** is the arithmetic and the sourcing: the waste finding is computed from the
same readings the campus twin draws, the walk-hours figure is the dispatch board's own
figure read rather than recomputed, and the thresholds behind every ranking still carry the
citations they were written with.

## What the buyer concludes

From Housekeeping: that the refill round can be routed by what is actually empty, which is
the Build Brief §4.2 #5 decision stated as a screen — and that the cleaning contractor, who
is a different party with a different contract, gets their own view of the same platform
rather than a report someone emails them.

From Savings: that the platform can point at wasted energy specifically enough to fix it —
a circuit, in a room, on a floor, drawing while empty — rather than producing a monthly
figure that nobody can act on. And that we would rather hand them the arithmetic with their
own rate in it than quote them a saving we made up.
