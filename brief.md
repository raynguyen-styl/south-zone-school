#### **BUILD BRIEF  ·  FACILITIES ENGINEERING TEAM** 

**What to Build on Atlantic for Centrally Managed School Facilities** A single facilities platform across a South Zone school cluster — one sensor layer, a digital twin per school, and one portfolio dashboard for the estates team. 



<!-- Start of picture text -->
si<br><!-- End of picture text -->



<!-- Start of picture text -->
&<br><!-- End of picture text -->



<!-- Start of picture text -->
C]<br><!-- End of picture text -->



<!-- Start of picture text -->
lv<br><!-- End of picture text -->



<!-- Start of picture text -->
x<br><!-- End of picture text -->



<!-- Start of picture text -->
Sensor layer Per-school twin Portfolio dashboard Intelligence layer Acceptance<br><!-- End of picture text -->

STYL Solutions  ·  for the estates & facilities engineering team  ·  September 2026 

**H O W T H I S B R I E F I S O R G A N I S E D** 

### **Four parts, from the case for one platform to the build plan** 

|**01**|**The Objective**|What a centrally managed facilities dashboard must prove, and to whom|
|---|---|---|
|**02**|**What to Build**|The sensor layer, the component map, and the message contracts that scope every school|
|**03**|**The Digital Twin Dashboard**|The portfolio-to-room hierarchy, the scene on screen, and the views to build|
|**04**|**Running It**|The build sequence, the pilot-first rollout, and the definition of done|



STYL Solutions · Facilities Build Brief — South Zone Schools 

1 

# **01** 

**I N T H I S PA R T** 

Three jobs the dashboard must do 

The case for one platform, not one per school What “centrally managed” actually means 

**PA R T** 

**The Objective** 

What a centrally managed facilities dashboard must prove, and the design decision that makes many schools feel like one. 

**T H E DA S H B O A R D H A S T H R E E J O B S Each job needs a different screen, and a different audience** 



##### **1 · A caretaker gets a work order, not a data dump** 

At each school, the on-site team sees only what needs doing at their site: a toilet block low on soap, a classroom running warm, a light left on in an empty store. 

_Evidence: the school view opens on today's open items, not a wall of live numbers._ 



##### **2 · An estates manager sees every school on one screen** 

Across the South Zone cluster, one dashboard ranks every school by what needs attention, so a visit gets planned instead of discovered. 

_Evidence: a portfolio view sorted by open work orders, not a school picker with nothing behind it._ 



##### **3 · The data pays for the next school** 

Occupancy, energy and washroom-service data across a whole zone is something no single school's caretaker logbook has ever produced. That is the business case for scaling past the pilot. 

_Evidence: a savings and utilisation dashboard built from the pilot school's own data._ 

STYL Solutions · Facilities Build Brief — South Zone Schools 

2 

**B U I L D O N E P L AT F O R M , N OT O N E DA S H B O A R D P E R S C H O O L** 

### **Only the floor plan changes from school to school** 

**Design decision:** the same sensor taxonomy, message contracts and dashboard views are built once and instantiated per school. A new school onboards by registering its devices and its floor plan — no new code. 

|**What the estate manages**|**Today, school by school**|**With Atlantic, across the zone**|
|---|---|---|
|Toilet servicing|Fixed cleaning roster, found out only if someone complains|Live occupancy + consumable level; service is triggered by actual use|
|Energy use|One utility bill per school, months in arrears|Circuit-level load per school, same-day, ranked across the zone|
|Classroom comfort|Nobody knows until a room feels stuffy|CO₂ and temperature per classroom, visible before the lesson|
|Space utilisation|The timetable says who should be where; nobody checks who is|Live headcount per hall and classroom, against the timetable|
|Asset condition|Found on the day a pump or AC unit fails|Run-hours and vibration trend flag it first|



**Note for the team:** lead with toilet servicing and energy — they are the two lines an estates manager can act on immediately, and the two most likely to justify a second school. Occupancy and asset data build the case for scale-up; do not open the pitch with them. 

STYL Solutions · Facilities Build Brief — South Zone Schools 

3 

# **02** 

**PA R T** 

## **What to Build** 

**I N T H I S PA R T** 

The component map 

The sensor layer, by domain The sensor set, function by function Message & topic contracts 

The sensor layer, four Atlantic components already proven on other builds, and the taxonomy that scopes every one of them by school. 

**T H E C O M P O N E N T M A P** 

### **Four Atlantic components are reused as-is; four are new for facilities** 

###### **REUSED — ALREADY RUNNING ON ATLANTIC** 

###### **NEW — TO BE BUILT** 

**Solace Event Mesh Sensor taxonomy & topic registry** Every sensor reading, alarm and work order moves through it. No direct calls between a One naming scheme for every sensor, at every school, agreed before a single device S school and the portfolio. = ships. 



###### **Command Central** 

The Three.js twin framework already exists; we add a facilities scene per school. 



###### **Per-school digital twin scene** 

The floor plan or 3D massing for one school, coloured live by domain. 

**ThingsBoard CE** Device registry, rule engine, alarms and notifications — one tenant per school. Q<sup>O</sup> 

###### **Portfolio rollup dashboard** 

The estates team's single screen across every school in the zone. 



###### **Work-order & escalation rules** 

###### **ClickHouse + History** 

All KPI and replay data: energy, occupancy, servicing history. Turns a threshold breach into an assignable task, not just a chart line. 

**The rule that protects the whole rollout:** a sensor's topic names its school and building before it names its type. Get the taxonomy wrong here and every dashboard above it is rebuilt school by school. Ee 

STYL Solutions · Facilities Build Brief — South Zone Schools 

4 

**E I G H T S E N S O R D O M A I N S C OV E R A S C H O O L' S FA C I L I T I E S** 

### **Grouped by the decision it lets someone make, not the wire it runs on** 



###### **Lighting & Energy** 

Occupancy-linked lighting and circuit-level load, per riser and per AC unit 



**Occupancy & Space** 

Live headcount at classrooms, halls and shared facilities, against the timetable 



**Washroom & Hygiene** 

Cubicle occupancy, consumable level and malodour, per washroom block 



###### **Air Quality & Comfort** 

CO₂, temperature, humidity and PM2.5, per classroom and hall 









###### **Water & Plumbing** 

**Security & Access** 

###### **Waste & Housekeeping** 

###### **Asset & Building Health** 

Leak detection and tank level, at risers and rooftop tanks 

Door and window state on stores, labs and afterhours perimeter 

Fill-level at high-traffic bins, for routing instead of fixed rounds 

Run-hours and vibration on pumps, lift motors and rooftop plant 

STYL Solutions · Facilities Build Brief — South Zone Schools 

5 

**W H AT E A C H S E N S O R S E N S E S , A N D W H AT I T E N A B L E S** 

### **Twelve sensors to specify for the pilot school** 

|**Sensor**|**What it measures**|**What it enables**|
|---|---|---|
|Occupancy-linked light sensor|PIR/mmWave presence + lux, per fitting or zone|Auto-off in unoccupied corridors, stores and toilets|
|Circuit-level energy sensor|Non-invasive current clamp, per DB way / AC unit|Wastage ranked by circuit, across every school|
|People-counting sensor|Thermal or mmWave count at doorways — no camera|Real utilisation of halls and classrooms against timetable|
|Toilet cubicle occupancy sensor|Door contact + PIR, per cubicle|Live engaged/vacant state, queue visibility at recess|
|Consumable level sensor|Fill level on soap, paper and sanitiser dispensers|Refill routed by actual level, not a fixed walk|
|Washroom air-quality sensor|VOC / ammonia index, per block|Objective cleaning trigger, not a fixed roster|
|Classroom CO₂ sensor|NDIR CO₂, per classroom and hall|Ventilation adequacy, visible before the lesson starts|
|Temperature & humidity sensor|Per classroom, hall and store|Comfort, mould risk, and AC-fault detection|
|Water leak / flow sensor|Flow rate at risers and rooftop tanks|Leak and off-hours-flow alarms; tank level|
|Door / window contact sensor|Magnetic contact — stores, labs, perimeter|After-hours security; held-open alarms on labs|
|Bin fill-level sensor|Ultrasonic level, high-traffic bins|Collection routed by fill, not a fixed round|
|Asset vibration & run-hour sensor|Vibration + run-hour count, pumps / lift motors|Predictive maintenance before failure|



STYL Solutions · Facilities Build Brief — South Zone Schools 

6 

**M E S S A G E & TO P I C C O N T R A C T S** 

### **Agree these before a single device is provisioned** 

###### **Published by every sensor, at every school** 

```
styl/fm/{schoolId}/{buildingId}/{roomId}/sensor/{type}      value, unit, battery, ts
styl/fm/{schoolId}/{buildingId}/{roomId}/occupancy           count, state, ts
styl/fm/{schoolId}/consumable/{deviceId}                     level, refillNeeded, ts
styl/fm/{schoolId}/asset/{assetId}/telemetry                 runHours, vibration, ts
```

###### **Published by the rule engine** 

```
styl/fm/{schoolId}/workorder                                 domain, priority, assignee, status
styl/fm/{schoolId}/alarm                                     condition, point, severity, ackBy
```



###### **School and building come first** 

A portfolio rollup is a wildcard subscription on styl/fm/+/#. Get the ordering right once and every new school onboards without touching a downstream rule. 



###### **A work order is not an alarm** 

An alarm says a threshold was crossed. A work order says someone is doing something about it. Conflating them is how a dashboard fills with noise nobody actions. 

STYL Solutions · Facilities Build Brief — South Zone Schools 

7 

# **03** 

**PA R T** 

## **The Digital Twin Dashboard** 

**I N T H I S PA R T** 

The dashboard hierarchy 

The scene on screen, element by element Four questions it answers Views to build 

One estate, three zoom levels: the portfolio, the school, and the room. Each is a view onto the same live data. 

**T H R E E Z O O M L E V E L S , O N E DATA M O D E L** 

### **Portfolio, school and room are the same twin, viewed at different distances** 



<!-- Start of picture text -->
© Oo o<br>School twin Room drill-down<br>Portfolio view<br>→ →<br>Every South Zone school on one map, coloured by the  The floor plan or 3D massing of one school, live: rooms,  Every sensor in one room or washroom block, its history,<br>worst open condition at that site. This is where a visit  washrooms, risers and plant, coloured by domain. and the work order it opened, if any.<br>gets planned.<br><!-- End of picture text -->

_Portfolio → School → Room — each click narrows the estate; it never changes the data model._ 

**Build the room view first, the school view second, and the portfolio view last.** A portfolio screen with nothing believable underneath it is the fastest way to lose the estates team's trust. 

STYL Solutions · Facilities Build Brief — South Zone Schools 

8 

**T H E S C H O O L T W I N , E L E M E N T BY E L E M E N T** 

### **Six elements, and why each one earns its place on screen** 



**The campus in plan** 

Buildings and blocks, coloured by the worst open condition inside them. The frame everything else hangs on. 



**Rooms by state** 

Classrooms and halls tinted by occupancy against timetable and by CO₂ level. An over-timetable, stuffy room stands out without a click. 



###### **The washroom cluster** 

Every cubicle's engaged/vacant state and every dispenser's level, for one block, at a glance. 



###### **The energy overlay** 

Live circuit load and today's kWh trend, switchable over the same plan. 



###### **The alert band** 

Every open condition at this school, ranked by severity, fixed in the frame whatever else is on screen. 



**Replay** 

Scrub back through the day's occupancy and energy trace — nothing is presented as live that is not. 

**Build the twin last.** The room and school views only earn the audience's trust once the sensors, rules and work orders behind them already work headlessly. 

STYL Solutions · Facilities Build Brief — South Zone Schools 

9 

**F O U R Q U E S T I O N S N O S C H O O L C A N A N S W E R TO DAY None of them come from a logbook or a monthly utility bill** 

**Which toilet block needs attention right now?** Today: reactive — someone complains, or the scheduled round finds it. 

With Atlantic: occupancy, consumable level and odour trigger a work order before a complaint does. 

**Is this room fit to teach in, right now?** 



Today: nobody knows until it feels stuffy. With Atlantic: CO₂ and temperature per classroom, visible before the lesson starts. 

**Where is energy being wasted, across how many schools?** Today: one bill a month, no visibility below the meter. With Atlantic: circuit-level load, ranked across every school in the zone. 

**Which asset is about to fail, and where?** Today: found on the day it fails, at whichever school it happens to be. With Atlantic: run-hours and vibration trend flag it first, ranked across the estate. 

STYL Solutions · Facilities Build Brief — South Zone Schools 

10 

**W H AT TO B U I L D I N T H E DA S H B O A R D L AY E R** 

### **Five views, backed by ClickHouse and ThingsBoard** 

|**View**|**What it shows**||**Who it is for**|
|---|---|---|---|
|Portfolio view|Every school ranked by open work orders and today's energy trend||The estates manager, first thing in the morning|
|School twin|Live floor plan, coloured by domain, with the alert band||The estates manager and the on-site caretaker|
|Room / washroom drill-down|Every sensor in one space, its history and its open work order||The caretaker, on the day|
|Housekeeping & consumables|Every dispenser and bin, ranked by level, routed into a round||The cleaning contractor|
|Analysis & savings|Energy and utilisation trend per school — the case for scale-up||STYL and the estates leadership|
|**Work orders live in Thi**<br>A threshold breach becomes a rule-<br>tile. Dashboards are for questions; w    i|**ngsBoard**<br>engine alarm with an assignee and a status, not a dashboard<br>i    i ork orders are for action.<br>**Repla**<br>Because every<br>question from|**y is free**<br>event lands<br>i  an estates d|in ClickHouse, any day at any school can be replayed. Expect that<br>i    irector and be ready to answer it live.|



**Definition of done for this layer is on the next part.** None of these five views ships until the sensor layer and the rule engine behind them pass headless, at the pilot school. 

STYL Solutions · Facilities Build Brief — South Zone Schools 

11 

# **04** 

**I N T H I S PA R T** 

Build sequence 

Pilot-first rollout Definition of done 

**PA R T** 

## **Running It** 

The order to build in, and how the pilot school proves the platform before a second school joins it. 

**B U I L D S E Q U E N C E** 

### **Each step is testable before the next one begins** 

|**1**|**Ratify the taxonomy**|School, building, room and sensor-type naming, agreed with the platform team. Nothing else starts until this is<br>done.|_Blocks everything_|
|---|---|---|---|
|**2**|**Provision the pilot school**|Device registry and floor plan for one school, in ThingsBoard.|_Enables all testing_|
|**3**|**Sensor layer, headless**|All twelve sensor types publishing on contract, with no dashboard behind them yet.|_The core deliverable_|
|**4**|**Rule engine & work orders**|Thresholds, alarms and escalation for every domain, in ThingsBoard.|_Turns data into action_|
|**5**|**Room and school twin**|Live floor plan, coloured by domain, for the pilot school.|_The visible deliverable_|
|**6**|**Portfolio rollup**|The estates screen, across every school registered so far.|_Proves the model scales_|
|**7**|**Analysis & savings views**|ClickHouse schema, energy and utilisation dashboards.|_The business case_|
|**8**|**Second school onboarding**|Register devices and a floor plan only — no new code.|_Definition of done_|



STYL Solutions · Facilities Build Brief — South Zone Schools 

12 

**D E F I N I T I O N O F D O N E** 

### **Measured at the pilot school, before a second school is proposed** 

|**Criterion**|**Target**|**Why**|
|---|---|---|
|Sensor-to-dashboard latency|≤ 30 s|A work order should exist before someone walks over to check|
|Second-school onboarding|zero new code|The taxonomy is the product; a school is configuration|
|No-report alarm on a silent sensor|always raised, never a flat zero|A dead battery must never look like “all clear”|
|Work order vs alarm|never conflated|Alarms are for the rule engine; work orders are for someone to action|
|Both display themes|WCAG AA, severity stated as a word|An estates office and a site visit see the dashboard correctly|
|Portfolio ranking vs a manual walk-through|matches|The one figure an estates manager will check by hand first|



**One habit worth keeping:** never present the pilot school's numbers as the zone's numbers. One school's occupancy pattern is not every school's. Once a second school is live, quote the range, not the average of one. 

STYL Solutions · Facilities Build Brief — South Zone Schools 

13 

## **What good looks like** 

An estates manager should leave with three sentences they can repeat to someone who was not in the room. 



“Every school looks the same on my screen — I don't relearn the dashboard when I walk into a different building.” 



“When something needs doing, it's a task with my caretaker's name on it, not a number I have to interpret.” 



“I can show the second school's principal exactly what the first one saved, in the first one's own numbers.” 

If any of those three cannot be said honestly on the day, the corresponding part of the build is not finished. 

STYL Solutions  ·  Facilities Build Brief  ·  South Zone Schools Pilot 

