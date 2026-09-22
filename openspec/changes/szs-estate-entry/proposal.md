# The screen the pitch opens on, and one campus drawn on its own footprint

## Why

The demonstration opens on the portfolio: forty-eight dots on an empty field, ranked by
what is wrong with them. That is the right second screen and the wrong first one.

**The room does not yet know what it is looking at.** Build Brief §2 frames the buyer as a
contractor who has just won 40–50 MOE South Zone campuses, and §5.2 asks the portfolio to
answer *what needs attention*. Nothing on screen answers the question that comes before
it — *where is this contract* — and the answer matters more here than it would anywhere
else, because South Zone is an administrative grouping rather than a compass direction and
the room's own instinct about it is wrong. A presenter currently has to say "these reach
from Telok Blangah up to Ang Mo Kio" over a scatter plot with no coastline under it, and
be believed.

**And forty-eight identical generated buildings understate the platform.** The campus twin
is the screen the whole movement walks to, and every campus arrives at it as the same
corridor spine with rooms hung off both sides. It is honest — the plan says it is
synthetic — but it argues that the product is a diagram. A buyer with an estate in their
head is asking whether this thing knows their buildings.

Both are answerable without inventing anything. Singapore's planning-area boundaries are
published by URA on data.gov.sg under the Open Data Licence. Every school's crest is
published by MOE on SchoolFinder. Every building at the pilot campus has a footprint in
OpenStreetMap under ODbL. None of it is telemetry and none of it is a survey, so none of
it weakens rule 1 — it moves work in the opposite direction, from *this is generated* to
*this is generated, and here is whose the real parts are*.

## The shape of it, and why

**A sixth rail, first in the order, called Estate.** A relief model of Singapore with a
school crest standing on every campus under contract, beside the same forty-eight listed
by cluster. It carries no severity, no counts and no readings: it answers where the
contract is and which school to open, and the portfolio one click later answers what is
wrong. Putting both on one map would put a red ring around a school's badge, which is a
crest with an alarm on it.

**One campus opens from it, and the other forty-seven say why they do not.** The pilot has
an authored site plan; the rest do not. A pin without one is drawn greyed, skipped by the
keyboard, and states in words that the campus is live in the Portfolio — where it is, with
its generated layout, exactly as before. A greyed crest with no way forward reads as a
broken product; one that names the way forward reads as a scoped one.

**The pilot's plan is a real footprint with synthetic rooms inside it.** No MOE school
publishes floor plans, and none was found for the pilot after searching the school's own
site, MOE SchoolFinder and Wikimedia Commons. What is public is the shape of the
buildings. The grounds, the arena ring and its courtyard, the west wing, the south block
and its light-well, and the sports hall are OpenStreetMap's, converted to metres. Which
room is where inside them is ours, and the plan says both sentences on the screen it is
drawn on.

**The rooms are cut from the footprint by a rule, not placed by hand.** A ring block is cut
into radial sectors between its courtyard and its outer wall; a wing into bays either side
of a central corridor; a block with a light-well into two bars around a U-shaped corridor.
Authoring a floor is a list of room kinds and weights. That is what keeps the next
authored campus an afternoon of data rather than a week of coordinates — and it is why the
device registry, the topics, the budget and the instrumentation priority are untouched:
the site plan decides which rooms EXIST, and nothing about which of them phase one reached.

**Whose everything is, stated on the screen it is on.** The estate map names URA and its
licence, names MOE SchoolFinder, and says each crest remains its school's property. The
floor plan names OpenStreetMap and ODbL. `qa/disclosure.mjs` now requires all three to
survive into the built script, beside the seven simulation phrases it already held.

## What the buyer would conclude

That the platform is theirs before it is anyone's: their forty-eight schools, on their
island, under their own badges, one click from the building. And that the parts of it that
are real are real — because the screen says where each one came from rather than asking to
be trusted.

## What this change does not do

- **No severity, no readings and no counts on the estate map.** It is an establishing shot.
  Everything operational stays on the rails that already carry it.
- **No second authored campus.** The machinery takes any number; one is what the pitch
  needs, and the map states plainly that it is one.
- **No surveyed plan, no BIM, no floor-plan import.** The footprint is public, the interior
  is not, and the plan says so rather than implying access nobody has.
- **No basemap, no tiles, no network request.** The boundaries are embedded, simplified
  from 40,505 vertices to 2,166. Offline stays a checked property.
- **No WebGL and no 3D library.** The relief is an oblique projection of polygons drawn
  back to front in SVG — one module, not a dependency the pitch laptop has to run.
- **No crest anywhere else in the product.** A crest identifies a campus on the estate map
  and in its list row, the way the school's name does. It is never the product's mark, and
  `openspec/config.yaml`'s neutral-branding rule is unchanged.
