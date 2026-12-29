# Lantern Quay and carrier hangars

To start inside the station, open **Play → More missions** on the TV or admin phone, then choose **Docked at Lantern Quay** under **EmptyEpsilon TV**. Choose **Ship** before starting. The [Lua map](../examples/scenario_docked.lua) offers 13 hulls that fit the hangar and assigns an open berth automatically. The default **MP52 Hornet** gives a low view of the flight line. Try **Player Fighter** for a medium berth or **Phobos M3P** for a heavy one.

You can stay docked indefinitely. Use **Helm → Launch** to leave. Waypoint 1 marks the approach for a return visit.

## Queue a hangar event

In **Docked at Lantern Quay**, choose **Deck** on the main screen. On the admin phone or TV open **Mission controls**, or use **Sector map → Script**. Press a queue button once and check the GM message for the estimated time. These are seconds of mission time, so pausing the game pauses the queue too. You can book up to six upcoming incidents.

| GM button | Lua event | What to watch for |
| --- | --- | --- |
| Queue ship crash | `crash` | A scout skids into a parked ship. Ground teams respond to the damage. |
| Queue thruster failure | `thruster` | An engine fails before touchdown. The pilot loses lift over the apron. |
| Queue truck rollover | `rollover` | A real freight truck tips over. Traffic backs up while the crew rights it and reloads. |
| Queue tractor catch | `catch` | A tractor beam arrests a missed braking burn. |
| Queue wall strike | `strike` | An inbound ship clips the side of the entrance. |
| Queue ferry collision | `graze` | A service ferry and an incoming pilot cross paths. |

**Event queue** reports upcoming events and active responses. **Clear pending** cancels bookings that have yet to mobilize. Flights already inbound, crews already on duty and recovery work continue. A second runway accident may have to wait for a free stand. The Deck feed cuts to each incident during the action and then returns to your berth. Other views keep their usual cameras. No selection on the map is required.

The buttons are defined in [scenario_docked.lua](../examples/scenario_docked.lua). To schedule an incident in your own mission, use a station with an orbital hangar and transit traffic. The host chooses an eligible flight or truck and returns a message for the GM.

```lua
addGMFunction("Queue truck rollover", function()
    if port:isValid() then
        addGMMessage(port:queueHangarEvent("rollover"))
    end
end)
```

Use `port:getHangarEventQueue()` to read the schedule and `port:clearHangarEvents()` to clear pending bookings. These calls leave the normal incident rates alone. The events use local traffic and add no radar contacts.

## Open Berth

[Open Berth](../examples/scenario_open_berth.lua) is a playable Lua example for the TV edition. Find it under **EmptyEpsilon TV** in **Play → More missions**. Select **Orbital** for an automatic approach to Lantern Quay, or **Carrier** to start with two independently playable fighters aboard Halcyon.

- To see the flight line at crew height, choose **Hornet** or **Lindworm** and bay 7. A **Fighter** at bay 4 gives a higher view. The standard frigate sits higher still. The original hull, camera mount and local deck height determine what the bridge can see.
- On **Helm**, use **Abort approach** to back out along the same path. Once docked, use **Launch**. Fly back to the bow on impulse and request docking to meet another shift.
- On **Main Screen**, use **Third person** during the approach to see the hull pass through the field. **Front window** returns to the physical view. Paired windows follow their own mounts on the same ship.
- Once docked, **Deck** follows the welcome party, **Concourse** looks across flight control and the food counter, and **Workshop** follows the welding arm. The compact Captain panel labels the last two **Hall** and **Refit**. With no projector power, the forward window still works.
- In the carrier scenario, board **Skylark** or **Merlin** to fly a fighter. Board **Halcyon** to pilot the carrier and watch launches from **Deck**. Its **Workshop** also works in flight.

The following APIs are TV extensions. Ordinary stations, ship templates and imported scripts keep their existing docking behaviour until a script calls `setHangar`.

## Fit a port

```lua
-- Name: First arrival
-- Description: A frigate advances through the field and turns to face the stars.
function init()
    port = SpaceStation():setTemplate("Huge Station"):setFaction("Independent")
        :setCallSign("Lantern Quay"):setPosition(0, 0):setHeading(0)
        :setHangar("orbital")
    local x, y = port:getHangarApproach()
    visitor = PlayerSpaceship():setTemplate("Phobos M3P"):setFaction("Independent")
        :setPosition(x, y):setHeading(180)
    if visitor:canEnterHangar(port) then visitor:commandDock(port) end
end
function update(delta) end
```

Call `setHangar(style[, maxSpanMetres])` after choosing a template. It fits a new visual hull and collider to a station, CPU ship or player ship. The template supplies the systems and dock services. Leave room around the host and its entrance. A host cannot itself dock inside another hangar. Clear its bays and routes before changing the fit.

| Style | Overall beam × length | Maximum visitor span | Docking class |
| --- | --- | --- | --- |
| `orbital` | 4,810 × 3,120 m | 360 m | Any compatible docking port |
| `carrier` | 3,200 × 2,400 m | 280 m | Starfighter |

The optional positive limit can reduce the maximum. Both the collision footprint and the visible hull must fit. The bridge uses the measured wing, nose, tail and vertical limits of the packed meshes. After changing those models, run `node tools/hangar-dimensions.mjs` from `bridge`.

`getHangarApproach()` returns a point outside the current bow in native Lua coordinates. Re-query it for a moving carrier. The request area extends 2,400 m out from the field and 1,000 m either side of the centre on a carrier. Multiply both by 1.3 for an orbital port. Three approach lanes serve twelve berths. A moving ship holds its lane. Once parked it holds just its berth. The controller chooses a free spot in the smallest suitable class and can assign a different spot on the next visit. Admission also checks hostility, docking capability, occupied bays and active drives.

| Query or command | Behaviour |
| --- | --- |
| `host:getHangar()` | Returns the fitted style, or `nil`. |
| `ship:getFreeHangarBays(host)` | Lists unoccupied bay numbers that fit this ship, including berths on a temporarily busy lane. |
| `ship:canEnterHangar(host[, bay])` | Checks live approach clearance, including the lane, without reserving a slot. |
| `ship:commandDock(host[, bay])` | Requests approach to a particular berth or asks for automatic assignment. Use `cpu:orderDock(host)` for normal NPC navigation to the entrance. |
| `ship:commandAbortDock()` | Reverses an approach. The rail stays reserved until clear. |
| `ship:parkInHangar(host[, bay])` | Starts the ship already docked. Skips the flight from its current position. Throws if it cannot be accommodated. |
| `host:setHangarManualEntry(enabled)` | After fitting the hangar, allow or close its manual entrance. Defaults to `true`. |
| `host:getHangarManualEntry()` | Returns whether a fitted port accepts manual entry. |
| `ship:getHangarPhase()` | Returns `free`, `manual`, `enter`, `parked`, `launch` or `abort`. Use this to time events precisely. |
| `ship:getHangarBay()` | Returns 1–12 while assigned, otherwise `nil`. |
| `ship:commandUndock()` | Clears the landing gear and launches. The bay releases after 6.2 s. |

Bays 1–3 are heavy berths up to the host limit. Bays 4–6 accept spans up to 180 m and bays 7–12 up to 84 m. These are upper bounds. Wing clearance and the overhang at both ends must also leave the service road clear. Keep the same station seed to compare different berths without moving the other ships.

```lua
-- Request a specific view only if the approach is clear right now.
if visitor:canEnterHangar(port, 7) then
    visitor:commandDock(port, 7)
elseif visitor:canEnterHangar(port) then
    visitor:commandDock(port)
end
```

To start a fighter aboard another player ship, use these lines inside `init()`.

```lua
carrier = PlayerSpaceship():setTemplate("Benedict"):setFaction("Human Navy")
    :setCallSign("Halcyon"):setPosition(0, 0):setHeading(0):setHangar("carrier")
fighter = PlayerSpaceship():setTemplate("Striker"):setFaction("Human Navy")
    :setCallSign("Skylark"):parkInHangar(carrier)
```

The fighter is a separate ship with its own crew seats. The carrier can turn and fly on impulse throughout. It can warp or jump with parked fighters. It must return to impulse before accepting approaches or launching. An active manoeuvre on a rail blocks the carrier's warp and jump until complete.

## Fly through the opening

A player at impulse can steer through the mouth of a fitted hangar. The ship has to fit the opening and the port's size limit. In the `manual` phase, Helm keeps control, with **Down**, **Hold** and **Up** for vertical thrust. A manual pass leaves the ship undocked and reserves no berth. Fly back out through the opening to resume ordinary flight. Request docking from outside for a guided landing and station services.

Crossing the field is harmless. Hitting the floor, a wall, a parked ship or moving bay traffic can damage systems, breach the hull or destroy the player ship. The host simulates impacts. All windows receive the same position, attitude and damage. The collision shapes approximate the ships and large fixtures. Individual workers, small loose objects and visual damage on the other craft are outside the player collision model.

For a mission that requires clearance, call `port:setHangarManualEntry(false)` after `port:setHangar("orbital")` or `port:setHangar("carrier")`. This leaves normal docking and launch available.

## Choose a field

`port:setHangarField("phase")` changes the animation and `port:getHangarField()` reads it. Each occupied lane reacts independently, including when two fighters launch together. All styles have identical clearance and timing.

| Choice | Lua ID | Motion |
| --- | --- | --- |
| B · Phase through (default) | `phase` | The continuous sheet bows with the hull and sends a ripple back across the surface. |
| A · Split curtain | `split` | The two halves part sideways and close behind the engines. |
| C · Cascade | `cascade` | Strips draw into the floor and overhead emitters in sequence. |
| D · Hex cells | `cells` | Cells switch off around the lane and reform behind the ship. |
| Ripple | `ripple` | Two concentric rings expand from the crossing. |
| Curtain | `curtain` | A vertical ribbon of light spreads to either side. |
| Glint | `glint` | A short flash traces the crossing. |

## Choose the traffic model

Pick one mode per host. **Transit** is the default. It and **Parked** both use the outboard service lanes. The scenic ships stay off radar and outside the mission object list. They cannot take a player berth, draw fire or consume the Lua random stream. A player flying manually inside the hangar can still collide with local traffic. The vessels on dedicated maintenance stands are scenery in every mode.

In **Transit**, nearby Kite taxis close their boarding steps and lift off between calls. Wespe, Adler and Lindwurm crews can clear a stand for launch where the hull fits and the flight path is free. Fuel connections and accident recovery take priority. Ships using overlapping corridors fly at separate heights, and taxis steer clear of visiting ships’ lift paths. The schedule follows station time, so changing screens or joining late shows the same flight. Boarding, safety checks and maintenance can extend a stay.

The two pads beside each local lift share a departure board. Either pad can receive a Kite, a cargo launch or one of the two racing skiffs. A pilot might stop for an intake check while a neighbour unloads supplies. The rear of Tideline has two rooftop pads for Kites and launches. Look through the gallery windows to follow a passenger changing levels, or watch the luggage belt below.

Only **Transit** schedules these flights. Other modes keep the local hulls parked. The twelve numbered player berths and scripted NPC destinations are separate. The traffic seed, size limit and timetable control the available stands. On arrival each pilot gets a sequence of jobs. A through passenger can make a quick stop, while unloading, refuelling, diagnosing a fault, waiting for parts and spending time ashore can occupy a stand for half an hour or more. The configured stay contributes to clearance. The gap begins after the departing craft clears the hall.

### Follow a visitor

Run `node tools/hangars/activity-guide.mjs /tmp/Lantern-Quay-Activities.html` from `bridge` and open the file locally. **Activities** lets you search by action, ship, Lua name and location. **Pier schedule** links to the activities by side, **Journeys** tracks a passenger, a hover lift, a transfer by flatbed and a spill, and **Day 1** lists examples from the first simulated day. The guide groups variants of a routine together and identifies optional scenarios, previews and inactive scenes. A sample time comes from the game planner. Player actions, proximity and camera direction affect what you see. Rebuild the file after changing the simulation.

For an offline review with footage, pass `--clips <folder>`. In that folder, pair an MP4 file and a JPEG poster for each trip you want to show. Use `passenger`, `lift`, `truck` or `lift-spill` as the filename stem. A `clips.json` file pairs each stem with the trip ID and chapter times in seconds. For example, `{"truck":{"trip":644264023,"chapters":[[0,"Pickup"],[13,"On the road"],[19,"Delivery"]]}}` identifies a truck by its parcel seal. For a passenger use the traveller seed. For a lift use the two registrations in order as a JSON array. For `lift-spill`, add the job seed as the third element. These IDs appear under **Journeys**. The generator checks them against the simulation before embedding the clips.

* **Passengers** can catch another flight or leave the pier. Where there is a clear pedestrian route, a guest may walk to Tideline. A coach trip reserves the front door at the boarding stop and the rear door of that same coach at the destination. Look for the guest ordering a drink before going through the hotel door. The small Kite seat fits Humans, Osari, Kraylor and Exuari.
* **Coffee service** happens at Orbit Roast or Daybreak in the Tideline lobby. The clerk taps the brewer, serves the guest and takes the cup back before they leave. A Kraylor can reach across the counter. Other clerks guide the cup onto a sliding tray. Look along the counter from one end to see the stocked shelves and worktop behind the clerk.
* **Friends and business partners** can share refreshments, take turns fetching drinks or request delivery when a suitable robot is on duty. A broker may accept an offer, counter it, call for an appraisal, or refuse it. A guest can board a later flight for a crew change, a survey or a private charter.
* **Local freight** requires two compatible launches and enough time for the return. A ship can provide its own lift or use the station pool through a shared hire bay. One or two workers load two to six cases. The operator waits for a clear crossing and the receiving crew may be late, check the shipment or dispute the delivery. The empty lift returns to its origin and its operator returns to the sending ship. An open truck can carry a separate consignment between kerbs when both appointments fit its route. A long optics case occupies two positions on one rail. A deep hamper spans both rails. Porters raise cargo clear of the truck bed before stepping in.
* **Spills** can follow a fast approach or a queue behind a previous road accident. They require an actual crossing conflict with a loaded lift, room for a recovery and time for the crew to finish. A second crew member helps the operator gather the scattered cases, load them back on the lift and wait for another gap. The same collision is sampled on every screen. The guide keeps later incidents separate from the first day’s results.
* **Station time** keeps these trips in sync across windows. Moving the camera or joining mid-journey does not reorder the jobs. Shipments and passengers are local scenery and do not alter mission cargo, money or passenger objectives.

When a player starts already parked, the TV prepares the first view and the projection cameras together. The simulation keeps running. Launching cancels preparation immediately.

| Mode | Mission impact | Typical use |
| --- | --- | --- |
| `transit` | Local traffic only | Visitors arrive, stay for a variable time and warp away promptly after leaving. |
| `parked` | Local traffic only | Occupied outboard stands with no departures. |
| `scheduled` | Real ships supplied by the script | Give each NPC a repeating list of docks and destinations. |
| `autonomous` | Creates real NPCs | Pilots choose jobs, visit the sector and come home. |

For predictable scenery use an optional integer `seed`. Times are simulation seconds, either fixed or a pair `{minimum, maximum}` drawn per stop, from 0 through 86,400. Default `stay` is 9–29 seconds and the transit `gap` is 3–13 seconds. Choose one of these alternatives.

```lua
port:setHangarTraffic("transit", {seed=19, stay={12, 25}, gap={3, 8}})
-- Or keep the same ships tied up throughout the mission.
-- port:setHangarTraffic("parked", {seed=19})
```

For scheduled flights, give a live, free `CpuShip` a route with 2–32 stops. Include the home hangar and at least one other destination. The home stop can appear anywhere. A compatible `dock` is an object handle. Coordinates are in native Lua units.

```lua
port:setHangarTraffic("scheduled", {seed=20, stay=10})
local courier = CpuShip():setTemplate("Goods Freighter 1"):setFaction("Independent")
    :setCallSign("Courier 17"):parkInHangar(port)
port:scheduleHangarShip(courier, {
    {dock=port, stay={12, 27}},
    {x=-600, y=-5200, stay=5}
})
```

For autonomous flights, `count` defaults to 2 and accepts 1–12. The optional `destinations` list accepts up to 16 other stations or ships. Pilots can patrol or survey, inspect a point, escort a ship or act as couriers to compatible docks. Use live, friendly targets.

```lua
local depot = SpaceStation():setTemplate("Small Station"):setFaction("Independent")
    :setPosition(5100, -6000)
port:setHangarTraffic("autonomous", {count=2, destinations={depot}, stay={10, 35}})
```

Scheduled and autonomous pilots use normal docking, sensors and AI. They can affect mission objectives and reserve any eligible berth. `port:getHangarTraffic()` returns the mode. `port:getHangarShips()` returns the surviving managed ships. An explicit new order or `ship:cancelHangarRoute()` releases a route and leaves the ship in the world. Release all routes before changing modes.

## Cast the shift

By default the host's faction influences uniforms, species, jobs and service robots. A new visit varies the shift. `setHangarCrew` applies to future visitors. Supply a fixed integer `seed` for a repeatable shift. Species and employer are separate choices. The same named crew member keeps their call portrait.

```lua
port:setHangarCrew({
    faction="independent", activity="reception", seed=481,
    actors={
        {character="juggler", action="juggle"},
        {species="ghost", action="greet"},
        {species="osari", faction="tide", sex="male", action="repair"},
        {species="human", action="inspect", outfit="jacket", build={shoulders=.7, waist=.55}},
        {species="skandar", action="haul"}
    },
    robots={"sweeper", "loader", "escort", "tug", "attendant"},
    staff={"human", "kraylor", "skandar", "ktlitan", "osari"}
})
```

- **Party**. Use up to eight `actors` as above, or a simple list such as `species={"arlenian","exuari","human"}`. Supply only one of these fields. A named character supplies their species, seed and sex. For Humans and Osari, optional `build` values from 0 to 1 control `weight`, `shoulders`, `chest`, `bust`, `bustHeight`, `waist`, `belly`, `hips`, `dip`, `seat` and `thigh`. Kraylor accept `waist` alone.
- **Wardrobe**. Set a Human or Osari actor’s `outfit` to `uniform`, `off-duty`, `casual`, `jacket`, `suit`, `formal`, `dress` or `evening`. Humans can also wear `tee` and `cocktail`. The cocktail outfit appears only when a script explicitly requests it. Omit the field for role-based clothing.
- **Staff**. The five positions in order are two flight controllers, the counter attendant, a customer and the catwalk patrol. Set `staff={}` for an empty gallery. Use `species={}, staff={}, robots={}` to leave the lift unstaffed.
- **Machines**. Up to five robots can sweep the deck, lift freight, escort crew, tow cargo or hover on watch. The independent welding arm in the workshop services a ship even when `robots={}`.
- **Shift**. Choose `inspection`, `reception`, `maintenance`, `honours` or `freight`. Individual actions override the shift. Available actions are `idle`, `walk`, `guide`, `repair`, `carry`, `haul`, `greet`, `inspect`, `salute`, `run`, `negotiate`, `panic`, `relief`, `surrender`, `eat`, `scan`, `spray`, `handoff`, `help`, `applaud`, `dance`, `pose`, `pet`, `cheer` and, for Skandar only, `juggle`.
- **Ghosts**. Omit `form` for a seeded mix. About three in four eligible Ghosts float. Hands-on tasks use a full body. Choose `form="full"` or `form="floating"` explicitly for an individual. Floating Ghosts can idle, walk, greet, inspect, salute, applaud, dance, pose, pet or cheer.

Species IDs are `human`, `osari`, `kraylor`, `exuari`, `ktlitan`, `arlenian`, `ghost` and `skandar`. Faction IDs are `navy`, `kraylor`, `arlenians`, `exuari`, `ktlitans`, `ghosts`, `tsn`, `usn`, `cuf`, `independent` and `tide`. The [deck cast guide](peoples/deck-cast.md) covers the rigs and authoring viewer.

## Watch an apron emergency

The `transit` schedule can generate rare failed landings on suitably equipped aprons. These use the visiting hull and the actual neighbouring stand. A near miss can stop on its own. A hard landing can break struts, rupture a lift jet, tear off panels or strike a parked craft. The incident stays local to the apron. Visitors do not acquire mission orders.

On the larger apron, witnesses react to nearby moving hulls and vehicles. Ambulances collect injured workers. Humans, Osari, Kraylor, Exuari and Skandar can walk with assistance or travel on a split stretcher. A Ktlitan can protect one injured leg while walking on the other seven. More severe cases use a powered cradle with two body supports and eight individual footrests. If there is no room for attendants the equipment can travel down the aisle on its own.

A light ship can get four people on the lines. The crew uses powered capstans for the load. The station dispatches paired tractors where lift height, clearance, damaged gear or load rules out that approach. Repairs on the struck ship can keep a mechanic occupied for over thirty minutes at normal game speed. A survey, a parts run, a pressure test or another failure can change the schedule.

For local inspection run `node tools/hangars/skid-lab.mjs /tmp/Flightline.html` from `bridge` and open the resulting file. Use **07 Cradle**, **08 Escort** and **09 Stretcher** for patient contact, and **10 Lindwurm** for a higher airframe. Append `09` to the build command to open directly on the stretcher lift. A file URL ending in `#cradle`, `#escort` or `#stretcher` also jumps to that rescue. Select a witness to follow the same worker from impact through boarding. Replay controls for mass, failure and pressure tests affect the local viewer only.

## Direct activity around a berth

Use `scenes` in the same `setHangarCrew` call as your cast and shift. A second call replaces those settings. Each list plays in order and repeats, with up to 32 entries per side. Leave a side out to keep its automatic schedule. For example, this shift welcomes the pilot before a workshop accident, sends the port crew through a cargo inspection and keeps the other two sides off duty.

```lua
port:setHangarCrew({
    seed=481, activity="reception",
    scenes={
        bow={"homecoming","fire"},
        port={"unloading","impound"},
        starboard={"cup","dance"},
        aft={"stray","orrery"}
    }
})
```

| Activity | Scene IDs |
| --- | --- |
| Workshop | `diagnostic`, `lunch`, `delivery`, `starter`, `engine`, `panel`, `sparks`, `fire`, `tow`, `overhaul`, `short`, `parts` |
| Cargo and security | `loading`, `unloading`, `clearance`, `impound`, `arrest`, `stowaway`, `rush`, `misroute`, `fragile`, `shipment`, `quarantine`, `manifest` |
| Visitors | `homecoming`, `flowers`, `portrait`, `tour`, `award`, `farewell` |
| Animals | `escape`, `stray`, `fetch`, `feeding`, `nursery`, `chase` |
| Performances | `lanterns`, `orrery`, `eclipse`, `dance`, `busker`, `parade` |
| Racing | `regatta`, `cup`, `comeback`, `tiebreak`, `exhibition`, `rematch` |

With automatic scheduling, each side draws from all 48 scenes before its next shuffle. Timing, cast and outcomes vary by seed. The displays sample the same simulation clock, so an observer joining mid-scene sees the action already in progress. These are local performances. For a ship that can be hailed, attacked or counted in a mission, choose scheduled or autonomous traffic.

See the [model and deck lighting guide](hangars/ships/README.md) for Blender sources, runtime assets, shadow baking and rendering checks.
