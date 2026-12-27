export function operations(add){
  function group(area,where,source,state){
    return (title,text,extra)=>add({area,where,source,state,title,text,extra})
  }
  const cabin=group('People','Night Shift wall and control gallery','concourse district reception','Routine')
  cabin('Check the arrivals board',
    'A counter regular goes from Night Shift to the board by the lift and comes back to order again.',
    'The counter attendant has a fixed post and alternates between handoffs, greetings, checks and negotiation.')
  cabin('Walk the gallery between lifts',
    'A patrol crosses the overhead catwalk, scans one end and inspects the other before turning back.')
  cabin('Keep watch from the control booth',
    'Two controllers watch the field and consult their instruments. One can signal for help while the other checks a reading.',
    'This pair stays at its station. For a changing group, look for the visitors by the tower lift.')
  group('Freight','Recessed loading spur','terminal interior','Routine')('Transfer pallets under the hoist',
    'A hoist traverses between the rack and the ship-side support. Blast doors slide open along the cargo trunks.',
    'This fixed machinery follows its own cycle independently of the booked shipments between launches.')
  group('Transport','Gangway','gangway robots causeway','Routine')('Watch the utility fleet',
    'Wheeled sweepers and tugs share the route with biped loaders, escorts and hovering attendants.',
    'The station chooses from its robot roster. A sweeper’s pass is a maintenance circuit and does not require a dropped lunch.')
  const helm=group('Player ship','Main window and Helm','client/hangars.js server/sim/hangars.js examples/scenario_docked.lua','Triggered')
  helm('Start in an assigned berth',
    'The Docked at Lantern Quay mission starts parked. Admin can choose among 13 starting hulls from the Ship setting.',
    'The MP52 Hornet gives a low view. Try Player Fighter for a medium berth or Phobos M3P for a higher bridge. Look around with Deck, Concourse and Workshop.')
  helm('Request a guided approach',
    'A compatible ship outside the entrance can request a free berth. The controller checks the lane and hull fit before guiding it in.',
    'Three flight paths serve twelve berths. Docking releases the approach lane. A return visit can give you a different view.')
  helm('Abort an approach',
    'Call off an approach and the ship reverses out. The lane stays reserved until it clears the entrance.')
  helm('Launch from a berth',
    'Helm can release the parked ship and launch through the field. The berth is released after the launch interval.',
    'The docked mission leaves a return waypoint by the approach. A berth must be available to dock again.')
  group('Player ship','Mooring and hull connections','couplings reception client/hangars.js','Routine')('Connect the berth to the hull',
    'Dock equipment meets the parked hull at ship-specific attachment points.',
    'The connections follow the docked ship. They do not attach during a manual fly-through.')
  const manual=group('Player ship','Manual entrance','server/sim/hangar-flight.js server/sim/hangars.js','Triggered')
  manual('Fly through without requesting docking',
    'At impulse, steer a fitting ship through the opening. Helm keeps control of vertical thrust with Down, Hold and Up.',
    'No berth is reserved. Crossing the field is harmless. Fly back out to request normal docking. The host can disable this with setHangarManualEntry(false).')
  manual('Take a hard hit inside the hall',
    'A collision with the floor, a wall, a nearby ship or moving bay traffic can damage systems, breach the hull or destroy the mission ship.',
    'Small scenery and individual workers are outside this collision model. A manual impact does not start the scripted express rescue for the player.')
  const window=group('Player ship','Front and side windows','inspection inspection-light client/damage-zones.js','Triggered')
  window('Get a close cargo scan',
    'A lens or fork robot sweeps the forward window, then one or both side banks. Each visit shares a single itinerary across screens.',
    'Requires a completed arrival after time zero and a robot crew. The seeded check allows 54% of ordinary arrivals and 78% of inspection shifts. Starting already parked skips it.')
  window('Repair a damaged pane',
    'After a repair request, a bot approaches the fracture and welds towards the point of impact. The visible crack closes with the job.',
    'Look at the affected window with damage enabled. Each weld follows that pane’s repair clock. The repair crew takes priority over an arrival scan.')
  const field=group('Player ship','Pressure field','field wake client/hangars.js','Optional')
  field('Change the field crossing',
    'Phase is the usual continuous sheet. A script can select split, cascade, cells, ripple, curtain or glint.',
    'Split parts sideways, cascade retracts in strips and cells open a local passage. Ripple, curtain and glint change the light at contact. Use setHangarField to choose the style.')
  const modes=group('Flights','Service lanes','server/sim/hangar-traffic.js client/hangar-traffic.js','Optional')
  group('Flights','Outside the field','client/hangar-traffic.js neighbours warp-wake','Transit')('Watch service ships warp away',
    'Transit gives the outboard lanes a changing cast of arriving and departing ships. They leave via the field and warp out.',
    'These local flights have no mission targets or orders. A player flying manually inside can still collide with nearby traffic.')
  modes('Hold the service fleet at its stands',
    'The parked traffic mode fills the outboard stands and keeps those ships from taking off.',
    'Use setHangarTraffic with parked for scenery that does not change the mission. Ground activities have their own schedules.')
  modes('Give an NPC a repeating route',
    'Scheduled mode puts a real mission ship on a list of docking calls and destinations with dwell times.',
    'The ship can appear on sensors, reserve a berth and affect objectives. Its route needs a home stop and at least one other destination.')
  modes('Send autonomous crews on jobs',
    'An autonomous pilot can patrol, survey, inspect a destination, escort another ship or make a courier trip before returning home.',
    'Available jobs depend on the supplied destinations. This mode creates real NPCs. Lantern Quay starts in transit instead.')
  const script=group('Player ship','Lua mission setup','server/sim/hangar-crew.js client/port-stories.js district','Optional')
  script('Choose a shift and name the crew',
    'A script can set inspection, reception, maintenance, honours or freight and choose the species, staff, robots and visiting fleet.',
    'The docked mission allows all eight species. Other stations can draw from their faction. A named Skandar can juggle. Ghosts can float or use a full chassis.')
  script('Program a pier’s running order',
    'Use scenes in setHangarCrew to list up to 32 jobs per side. Selected jobs play in order and repeat.',
    'The bow, port, starboard and aft lists are independent. Omit a side to leave its normal rotation in place. Search this guide for the individual Lua names.')
  group('Player ship','Open Berth · Carrier','examples/scenario_open_berth.lua server/sim/hangars.js','Optional')('Launch a fighter from a carrier',
    'Open Berth offers two independently crewed fighters already aboard Halcyon. The carrier can manoeuvre with its fighters parked.',
    'Select Carrier in Open Berth to try this. The carrier needs to return to impulse for approaches or launches.')
  group('Visiting ships','Standalone fleet viewer','tools/hangars/fleet-viewer/showroom.js','Preview')('Inspect the fleet outside a mission',
    'The viewer can show hulls on demand, independently of berth assignment and flight schedules.',
    'To see which models have a real route, check the sampled station roster under Day 1.')
}
