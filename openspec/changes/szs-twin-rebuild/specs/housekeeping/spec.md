## REMOVED Requirements

### Requirement: Dispensers and bins carry a service history

`control-board` and `work-dispatch-board` take this over. A service history existed because
the scripted demonstration needed a dispenser to have been refilled at a plausible past time;
with the script deleted, a refill is an event the presenter fires and the ledger records, so
the history is the ledger rather than a parallel authored one.

### Requirement: The estate's dispensers and bins are ranked in one list

`savings-analysis` and `work-dispatch-board` take this over. A standalone housekeeping rail
ranked consumables against each other in isolation; the new workspace has four tabs and this
ranking belongs where the work is dispatched from, ordered by the same rule every other job
is ordered by.

### Requirement: The round is raised as ordinary work orders

`work-dispatch-board` takes this over unchanged in intent. It is stated there as a property of
the board rather than of a housekeeping screen, because the requirement is really that no
surface invents a second kind of work.

### Requirement: The service-history assumption is stated on the screen that uses it

`source-disclosure` takes this over. Disclosure is now composed in exactly one place and
printed by every tab, so a per-screen assumption note is replaced by a rule that no screen may
lack the sentence.
