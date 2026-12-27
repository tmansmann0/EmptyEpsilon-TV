export function recovery(add){
  function group(area,where,source){
    return (probe,title,text,extra)=>add({area,where,source,state:'Conditional',probe,title,text,extra})
  }
  const outer=group('Incidents','Outer service tracks','approach-incident-plan approach-dynamics approach-incident')
  outer('outer-catch','Catch a hot arrival before contact',
    'A ship sinks off its line. A tractor takes the load, the engines respond and the ship recovers.',
    'The outer tracks consider one arrival in about a third of nine-minute watches. A suitable ship, long enough stop and clear track are required. A player or live contact overrides the candidate.')
  outer('outer-strike','Clip the bumper wall',
    'An incoming wingtip strikes the padded wall. The ship recoils, levels and resumes its approach.',
    'This is a short incident on a service rail. The longer express crashes happen on the apron.')
  outer('outer-graze','Graze a service tender',
    'A tender comes out as a small ship approaches. Their wingtips meet and both craft react.',
    'Only small, compatible arrivals have the clearance for this encounter.')
  const crash=group('Incidents','Express approaches','neighbours skid-watch skid-dynamics')
  crash('gear-loss','Lose a landing leg',
    'An inbound ship touches down hard. The overloaded gear can collapse on one side or across several legs.',
    'Two express lanes can host these events if the correct parked neighbour is in place. A scheduled failure occupies at most one of eighty turns on each eligible lane.')
  crash('jet-loss','Lose a thruster in flight',
    'A thruster can fail before touchdown. Bank, pitch, braking and load influence the drop and spin.',
    'The longer orbital runway admits a hotter approach. The compact hangar uses a slower entry.')
  crash('miss','Slide past the parked ship',
    'An express arrival skids but misses its neighbour. A crew may still need to inspect or remove the incoming ship.',
    'A near miss here means no hull-to-hull contact. It can still leave damage elsewhere.')
  crash('collision','Strike a parked scout',
    'An out-of-control ship can hit an Adler or Wespe beside the approach. Both hulls react to contact.',
    'The accident uses two surveyed spaces. It cannot select any NPC or player ship arbitrarily from the hall.')
  const impact=group('Incidents','Express runoff','skid-watch skid-breakup skid-traffic skid-effects')
  impact('break-up','Tear off hull plating',
    'Impact can dislodge pieces of the shell. Fragments tumble, bounce and settle on the floor.',
    'The damage calculation also informs the neighbouring ship’s later service order.')
  impact('scrape','Throw sparks along the deck',
    'Metal scraping the surface sheds sparks. A ship that has to be dragged can leave another trail.')
  impact('car-hit','Catch a vehicle in the slide',
    'A ship or skid can hit a tractor crossing the service apron. Their masses and the point of contact affect the recoil.',
    'Only the crossing vehicles in the accident area take part. Ordinary traffic elsewhere follows its lane schedule.')
  impact('truck-crash','Set off a second road collision',
    'On a busy crossing, two service vehicles can hit each other during the ship emergency.')
  const rescue=group('Rescue','Express work area','skid-emergency skid-shift skid-evade')
  rescue('evade','Take cover on the apron',
    'The crossing crew sees a hazard and can sprint, leap clear or duck. A collision can knock a worker into another person.',
    'The crew comes through the locker door before the approach. Injuries depend on actual contacts with the scheduled crossing team.')
  rescue('wing-lift','Raise a wing to reach a casualty',
    'A parked ship can block the rescue path. The team may hold it up until the ambulance leaves.',
    'Medics need a clear route and enough room for their equipment. Multiple evacuations can run in sequence.')
  const transport=group('Rescue','From the apron to medical','skid-emergency incident-transfer hive-transport')
  transport('limp','Help a walking casualty',
    'A responder supports a worker who can still walk. They limp up the ramp into a waiting ambulance.')
  transport('stretcher','Close a split stretcher under a patient',
    'Two medics position the split frame around a fallen patient, raise it and take the casualty into the ambulance.',
    'This route is for a harder impact. The patient and medics share the transport clock all the way up the ramp.')
  transport('hive-limp','Support an injured Ktlitan',
    'A Ktlitan braces on its other legs, leaving one foot unloaded for the trip to the ambulance.',
    'The bug’s leg row and injured side determine the motion. This requires a Ktlitan on the affected shift.')
  transport('hive-stretcher','Bring in a Ktlitan cradle',
    'A low, powered carrier rolls beneath the carapace. Its supports deploy under the legs in sequence.',
    'A severe injury gets a dedicated raised rest for the affected foot. A narrow escape route changes the approach.')
  const suppress=group('Rescue','Damaged engine','skid-fire skid-rescue skid-dispatch')
  suppress('engine-fire','Ignite a damaged engine',
    'A failed thruster or damaged fuel line can feed a fire at the casing. Flames follow the surviving hull surface.')
  suppress('tender','Bring a fire tender out of the wall',
    'A firefighting unit approaches, turns the nozzle on the leak and lays down a stream over the hot casing.',
    'The stream takes time to reach the seat of the fire. Steam and cooling follow the impact.')
  suppress('reignite','Get a second flare-up',
    'A fuel leak can flare again before the line closes. The responder shifts position and treats it again.',
    'This is part of the original fire response. A later repair pressure test can cause a separate incident.')
  const rig=group('Rescue','Runoff and response house','skid-recovery skid-haul skid-dispatch skid-line skid-tackle')
  rig('capstan','Take up the hand lines',
    'When the lift can reach and the drawbars have room, operators rig the winch. Two to four crew help pull the lines.',
    'A powered capstan does most of the work. Lighter aircraft can get more hands. A high wing, bad roll, heavy load or blocked approach can rule this out.')
  rig('tractor','Use tractor assistance',
    'Response units take the weight and separate the hulls. Crews can lift before moving laterally to avoid snagging a roof.',
    'The team can choose a new bearing or lift straight up when a sideways pull is unnecessary.')
  rig('patch','Patch the hull on the apron',
    'With the aircraft held level, the repair unit works on damaged spots before the responders lower the load.',
    'The struck neighbour can receive a separate, longer repair after the express route opens.')
  rig('tow-out','Clear a disabled aircraft',
    'A disabled incoming ship leaves under tow. The suspended load reacts as the support units climb and turn.',
    'Emergency crews reserve clearance time before the next regular express call. Their equipment goes back to the response station.')
  const care=group('Repairs','Struck scout','skid-service service-work service-logistics')
  care('bot-picture','Photograph damage from a drone',
    'A survey robot flies from its station and flashes the damaged area before mechanical work begins.',
    'It gets roughly half of recorded surveys. A light fairing job can skip photography entirely.')
  care('crew-picture','Send an adjuster on foot',
    'A crew member photographs the impact from the apron. Their flash marks each shot.',
    'Watch the owner’s response before the technician starts work.')
  care('work-approach','Bring a work platform alongside',
    'A mechanic boards the access lift, operates it and reaches the service cover high on the nacelle.',
    'The landing depends on whether the damaged hull is an Adler or Wespe.')
  care('repair-fairing','Straighten a fairing latch',
    'A small job starts with a driver on the cover and a wrench on the latch, followed by a pressure check.')
  care('repair-valve','Free a sticking bypass valve',
    'The fairing hides a mechanical fault. The technician bleeds the line, cleans the valve seat and checks travel.')
  care('repair-exchange','Exchange a coolant pump',
    'The worker disconnects the damaged pump and orders a replacement. A runner takes the old unit to the workshop.',
    'The mechanic must wait for the replacement before fitting it and reconnecting the unions.')
  care('repair-rebuild','Rebuild a manifold',
    'The technician checks fractures, removes the old gasket, dresses the flange and tests the rebuilt seat.',
    'Work can include a bench test, realignment, torque checks and a thermal test before final proof.')
  care('long-order','Follow a repair beyond half an hour',
    'Heavier hulls and more serious impacts add work. A major rebuild can continue long after traffic resumes.',
    'The dispatcher checks the time before the next incident. If the complete job will not fit, it can choose a shorter one.')
  care('work-break','Take a break while parts are away',
    'The mechanic descends for a break, talks to a colleague and checks the parts desk before returning to the lift.')
  care('work-refit','Receive and install the replacement',
    'A return flight brings the new assembly. The technician transfers it into the coupling and checks alignment.')
  const proof=group('Repairs','Pressurised nacelle','skid-service service-proof service-fall')
  proof('proof-steady','Hold pressure on the first test',
    'The technician charges the line, checks the reading and can proceed to fastening the cover.')
  proof('proof-leak','Find a seal leak',
    'A leak during proof forces another isolation and reseat before the technician can sign off.')
  proof('proof-crew','Use the lift extinguisher',
    'A flash fire sends the mechanic to the mounted extinguisher. They aim the bottle at the open compartment.')
  proof('proof-bot','Call a backup fire unit',
    'A feed fire on the repaired ship calls a different tender from the wall station. The approach keeps its nozzle clear.')
  proof('proof-burst','Rupture the manifold',
    'The blast throws the worker and tips the access platform. A backup tender and an ambulance respond.',
    'The large hall and a compatible worker are required. In a smaller bay or with an incompatible patient, this becomes a feed fire.')
  proof('work-right','Right the fallen platform',
    'After medical crews clear the site, a carrier rights the access lift. A relief technician can finish the interrupted repair.')
  proof('work-signoff','Close the repair order',
    'The crew rechecks the pressure, secures the cover and signs off. Equipment returns to the workshop.')
  add({area:'Incidents',where:'Standalone skid lab',source:'tools/hangars/skid-lab/lab.js tools/hangars/skid-lab/director.js',
    state:'Preview',title:'Replay a deliberately staged accident',
    text:'The lab can select incidents, force repair outcomes and follow the action with dedicated cameras.',
    extra:'The regular station uses its own seeded timetable. Replay controls and stress-test speeds belong to the lab.'})
}
