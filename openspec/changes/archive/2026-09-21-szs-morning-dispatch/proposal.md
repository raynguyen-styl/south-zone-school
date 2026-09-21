# The morning dispatch

## Why

**This is the closing move of the demonstration, and it is the only screen that answers the
question the buyer actually came with.**

Their crews walk every school every morning to find burnt lamps and choked toilets. The
portfolio showed that we know which schools need attention. The campus twin showed that we
know which tap. This screen is what a supervisor does with that at 07:00: who goes where,
in what order, carrying what.

Everything up to here has been diagnosis. Without this screen the pitch ends on "we can see
the problem", and the contractor already knows what the problem is — they are paying people
to walk it every day. The argument only closes when the answer is a route and a parts list.

`szs-alarms-and-work-orders` built the ledger this reads and left the rail's Dispatch
section a placeholder pointing at it.

## The shape of it, and why

**The board is every open job across the estate, not per campus.** A supervisor at 07:00 is
not looking at a school, they are looking at a morning. Jobs group into stops, stops group
into routes, and a route belongs to a trade — a plumbing crew and an electrical crew are
different vans, and pretending otherwise would produce a route no dispatcher would use.

**There is planned work on the board, from no alarm at all.** Most of an FM contractor's
book is preventive maintenance: filter changes, lamp replacements, consumable restocks that
were scheduled weeks ago. A board that only ever showed alarm-driven jobs would describe a
reactive contractor, which is not who is buying this. It is also the other half of
Definition of Done criterion 4 made visible — a work order that has no alarm behind it at
all, sitting beside one that does, in the same list, behaving identically.

**The route is straight-line, and the screen says so in those words.** There is no road
network in this build, no traffic and no drive times. Ordering stops by straight-line
proximity is a real and defensible heuristic; presenting it as an optimised drive would be
the first claim in this prototype a buyer could catch us on, and an FM contractor who
dispatches vans in Singapore every day would catch it immediately. The screen states that
the delivered system would call a routing service.

**The route starts at the most urgent stop, not at a depot.** We do not know where their
depot is and inventing one would put a made-up address on a screen full of real ones.
Starting at the worst thing in the zone is also the right dispatch policy, so the honest
choice and the good one are the same choice.

**A parts manifest per trade, aggregated by part.** Three campuses needing LED tubes is one
line on the van's loading list, not three. This is the moment that reads as operational
rather than as a dashboard, because it is the thing somebody physically does with the
screen before they drive.

**The counterfactual is on the board, with its assumptions written next to it.** Forty-eight
campuses walked every morning against the stops this plan actually needs. The minutes-per-
walk figure is stated as an assumption the buyer can replace, the arithmetic is shown, and
the screen says plainly that **this does not remove a contractual inspection round — it
removes the search.** An FM contractor knows the difference, and claiming the larger of the
two is how a pitch loses the room it was winning.

**The board is navigation, like the alert band.** A job opens the campus twin at its room,
so "why is this on my list" is one press away from the reading that put it there.

## What the buyer should conclude

That they were shown their own morning, not a dashboard. Four stops instead of forty-eight
searches, in an order that makes sense, with the van loaded before it leaves — and every
figure on the screen either traceable to a sensor reading or labelled as the assumption it
is.

## What is simulated and what is real

**Real:** the campus coordinates, names and clusters, and therefore the distances between
stops. The straight-line arithmetic. The work order ledger and its lifecycle.

**Simulated and labelled:** every reading, as before. The planned maintenance jobs are
generated deterministically from the run seed and say so. The minutes-per-walk assumption
behind the counterfactual is ours and is labelled on the screen where the number appears,
per the project's first rule.

## What this change does not do

- **No road routing, no drive times, no traffic.** Straight-line order, stated as such. A
  routing service is a server-side integration and this build makes no network request.
- **No depot, no vehicle, no technician roster, no shift pattern, no capacity or skills
  matching.** A route is an order of stops for a trade; it does not claim to know who is on
  shift or whether they can fit the parts in the van.
- **No cost, no price, no billing.** Parts have part numbers and quantities and no money
  against them. A priced manifest would be a commercial claim, and we are not the ones who
  would be pricing it.
- **No printing, no export, no sending.** Nothing leaves the page; `qa/smoke.mjs` fails if
  anything tries.
- **No SLA escalation or notification.** Carried forward from the previous change.
