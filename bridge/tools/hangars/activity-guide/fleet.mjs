export function fleet(add){
  function group(area,where,source,state='Conditional'){
    return (title,text,extra)=>add({area,where,source,state,title,text,extra})
  }
  const road=group('Transport','Apron bus stops','shuttles departures shuttle-stop stops','Routine')
  road('Change coaches at the interchange',
    'A rider leaves through the rear door, waits at the stop and boards the next local through the front door.',
    'Local coaches reserve about seven seconds at a stop. Express coaches pass straight through unless another vehicle blocks the lane.')
  road('Watch an express catch a local',
    'Traffic slows behind a stopped coach. A gap opens as the leading vehicle pulls away and the queue moves off.')
  group('Transport','Overhead platforms','tram full-hall','Routine')('Ride the elevated line',
    'A train pulls in at platforms along its beam and reverses at the end of the line.',
    'Look above the first three long streets for this service. Platform crowds have their own routine.')
  group('Transport','Long streets','busway traffic-order full-hall','Routine')('Follow an articulated convoy',
    'Coaches, yard tractors and courier vehicles move at different speeds. Trailers follow the grade of a ramp behind the cab.',
    'Through services leave via the recessed road portals. Route speed changes stay within a reserved following gap.')
  group('Transport','Curbside tractor','running-boards shuttles rider')('Hitch a ride outside the cab',
    'A worker grips the rail on a tractor’s running board. The step follows the slope of the road.',
    'Only certain tractors take riders. The vehicle scheduled to overturn does not carry a running-board passenger.')
  const spill=group('Incidents','Inspection desks on the service road','roadside traffic-order spill-dynamics spill-kit')
  spill('Tip a loaded lorry',
    'A tractor catches the kerb, rolls and loses its cargo. The cases bounce and slide onto the shoulder.',
    'A timed incident chooses an eligible stretch of road and a real vehicle. The roll and falling loads use a physics calculation. Random pedestrians do not cause this rollover.')
  spill('Escape through the roof hatch',
    'The driver gets out above the tipped cab. Inspectors leave their roadside controls and move to the spill.',
    'The inspection desks stay active between accidents. Look for staff checking dispatch codes against the route display.')
  spill('Get the load back on the truck',
    'The crew lifts scattered cases towards the powered forks. The same driver climbs back into the upright cab and the lorry rejoins traffic.')
  group('Incidents','Following tractor','running-boards rider-response roadside')('Jump down and lend a hand',
    'A rider on the following tractor objects to a delay. A volunteer can step down and help recover a crate.',
    'They need a level shoulder and enough time to return to their own vehicle. Other riders can protest without getting off.')
  group('Incidents','Nearby taxi stand','porters dock-life roadside')('Interrupt a break for a spill',
    'A nearby worker can leave a break, walk to the spill and help with the third case.',
    'A safe path and enough time to reach the forks are required. A neighbour looking for them may have to come back later.')
  group('Freight','Gangway transfer cabinets','gangway causeway yard-vehicles')('Exchange a pallet at a cabinet',
    'A freight cart slows and lines up its pallet with a roller bed. One case rides the fork through the hatch.',
    'The gangway needs two connected transfer points. Other traffic can continue around the route.')
  group('Flights','Express stands','full-hall neighbours turnaround','Transit')('Catch a quick turnaround',
    'An incoming ship brakes and turns into its stand. A short stay ends with a climb back towards the field.',
    'The station’s stay and gap settings apply to this express sequence. The much longer local launch appointments use a separate schedule.')
  group('Flights','Scout corridor','scout-flights full-hall','Transit')('See a scout change over',
    'A Wespe, Adler or Lindwurm climbs clear of the pad. Its feet fold before it crosses the membrane.',
    'Scouts use clear corridors above the express service. The far end of the trip can bring back a different craft. A refuelling or reserved crash stand cannot take the route.')
  group('Flights','Taxi rank','cab-flights passengers parked-fleet','Transit')('Watch a taxi driver climb aboard',
    'The driver steps up the cab treads. The taxi rises into its own layer above the road and banks towards the exit.',
    'Some taxi stands lack a clear route and stay on the apron. A flight can also be diverted around a visitor’s lift shaft.')
  group('Passengers','Ferry walk','ferry ferry-boarding passengers','Routine')('Board a ferry',
    'Incoming and outgoing travellers take separate lines along the sloped walk and through the side door.',
    'This queue belongs to the ferry fixture. It does not promise a takeoff for every group.')
  group('Freight','Liner loading side','liner liner-machines passengers','Routine')('Move containers off a liner',
    'A carrier moves a two-tier load and hands it to the forks. The empty carrier returns before the bay seals.',
    'A later pickup reverses the route. Customs staff patrol below and crews use the raised walkway.')
  group('Freight','Salvage stand','salvager salvager-davit passengers','Routine')('Recover a skiff with the davit',
    'A sectional door rolls into the roof. A magnetic frame swings a recovery skiff through the opening and sets it down.',
    'A worker climbs the gangway to inspect the stand. This repeating machinery runs separately from a crash tow.')
  group('Repairs','Major overhaul stand','overhaul overhaul-welder passengers','Routine')('Watch a welding arm at work',
    'An industrial welder traces a seam. Workers take readings along two elevated galleries and check the ground console.',
    'Look for a flash at the moving tool and the hot bead cooling behind it.')
  group('Repairs','Fuel truck under a wing','refuel forecourt full-hall')('Couple a tanker to a parked ship',
    'The truck’s arm reaches an underwing fitting. A meter reader rolls between inspection points and probes the access ports.',
    'A robot crew, a compatible wing and an available stand are required.')
  group('Flights','Ready racks and benches','drydock interior','Routine')('Recognise the fixed repair racks',
    'The tender and clamped hulls near the entrance stay bolted to their benches. Look beyond them for moving ships.',
    'These are scale references and permanent fixtures. They have no scheduled takeoff or mission contact.')
  const visitor=(model,source)=>group('Visiting ships',model,'visiting-fleet ship-shifts '+source)
  visitor('Epsilon · Human Navy','shipboard')('Epsilon lowers a commuter lift',
    'The cage and ramp descend between the bogies. A commuter can bring a Whistleback down ahead of the passengers.',
    'The animal may run past its waiting owner before coming back for attention.')
  visitor('Bastion · TSN','breakdown breakdown-watch breakdown-kit')('Bastion reseats a folded mast',
    'A mast folds back above the command towers. An unlatched head makes the crew try the receiving cradle again.')
  visitor('Frontier · USN','breakdown breakdown-watch breakdown-kit')('Frontier exposes a drive cartridge',
    'The drive rides out on its rails for a test. A technician in a basket treats the hot fittings while a partner works from behind a screen.',
    'Look for coolant and sparks falling onto the tray. A failed test can call for a second stroke.')
  visitor('Sounder · CUF','breakdown breakdown-watch breakdown-kit')('Sounder tries to lock on',
    'A transponder rises in front of the twin bows and the dish turns to follow its arc.',
    'When tracking fails the return link drops to a short pulse. The crew must acquire the target again.')
  visitor('Hearthline · Independent','ship-service duty-watch')('Hearthline levels a suspended load',
    'Two marshals guide freight out of the rear well. Four lines follow the lifting frame.',
    'A sticky pair of jacks can tip the load. The crew signals until the frame settles back onto its guides.')
  visitor('Lantern','breakdown breakdown-watch breakdown-kit')('Lantern recalls a light',
    'Two lights climb beside a moving vane. One can hang back while the other signals it to return.',
    'On the next pass the pair reunites and returns to the deck.')
  visitor('Patrol','duty-watch boresight')('Patrol aligns an optic',
    'A telescoping iris comes out of its collar for a boresight check. Two crew members run the calibration.',
    'A retry sends the optic through another test. A separate pair of Patrols can accompany Crown outside.')
  group('Visiting ships','Outside the membrane','visiting-fleet client/visiting-ships.js','Transit')('See Crown pass the entrance',
    'The 640 m visitor stays outside the hangar and opens an upper collector during its orbit.',
    'When Patrol is allowed, two escorts change formation around Crown. The flyby creates no mission targets.')
  visitor('Votive · Kraylor','envoy-life envoy-life-engines')('Votive vents a blocked cooler',
    'A hinged scale rises over the vents. The operator checks two cooling paths and returns to the pressure panel if one clogs.',
    'Orange droplets mark a blocked receiver on a retry.')
  visitor('Meridian · Arlenian','envoy-life envoy-life-optics')('Meridian takes a second sighting',
    'An illuminated ring turns within the tilted hoop. The first star sighting misses, then the final curves converge.')
  visitor('Needle · Exuari','envoy-life envoy-life-engines')('Needle probes its engine sleeves',
    'Two borescopes enter the cold diffusers. If a sleeve sticks, a probe pulls back and tries again.',
    'The technicians stay clear of the hot run. At a flying stand a third crew member boards the capsule lift.')
  visitor('Carapace · Ktlitan','envoy-life envoy-life-hive')('Carapace calls the mites home',
    'The hooked limbs lift separately. A sonic lure draws mites off a blade.',
    'One may stick to the blade or follow the signal too closely and circle the keeper.')
  visitor('Queen · Ktlitan','envoy-life envoy-life-hive')('Queen opens the nursery',
    'Shell panels expose an incubation tray. The attendants and heat lamps turn their attention to a cold spot.')
  visitor('Relay · Ghosts','envoy-life envoy-life-optics')('Relay answers a boot call',
    'Two processor cassettes slide out. A projected optic responds with shutters and signal bars that echo the attendant on the deck.',
    'The projection disappears before departure. Relay keeps fixed landing gear in flight.')
  group('Flights','Upper visitor corridor','visiting-flights visiting-fleet','Transit')('See a visiting crew finish and leave',
    'Needle, Carapace, Patrol, Frontier, Relay and Lantern can complete a service watch and use the upper corridor.',
    'The route needs a clear stand. Traffic shares one passage at a time. Most of these ships draw in their landing gear. Relay keeps its feet out.')
  group('Repairs','Former Switchback pit','racers pit-shift full-hall transfer-fleet','Inactive')('Pull a turbine at the old paired pit',
    'The old paired race display included a bench removal, a test and reinstallation. Lantern Quay now assigns the plot to two separate stands.',
    'The new racers still use the paint helper from the old module. That import does not run the original pit crew or turbine cycle.')
}
