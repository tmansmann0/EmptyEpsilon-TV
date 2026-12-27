// The builder resolves each probe against actual appointments on the
// current map. A seed that does not exercise a branch gets no clock stamp.
export function transfers(add){
  function group(area,where,source,state='Conditional'){
    return (probe,title,text,extra,image)=>add({area,where,source,state,probe,title,text,extra,image,local:true})
  }
  const turn=group('Flights','Local stands A and B','transfer-pier transfer-routes transfer-manifest transfer-boards','Transit')
  turn('ship-launch','Watch a pad change hands',
    'Kites, cargo launches and the Sprint and Twin racers share the ground pads. The boards track service, boarding, departure and the next arrival.',
    'Follow the registration and paint. Two launches can use one stand in separate visits. Each timetable holds 144 visits per routed pad.')
  turn('ship-kite','Catch a Kite at the gate',
    'A taxi lands, a dispatcher checks the stand and a passenger can get in or out through the canopy.',
    'Possible bookings include a family arrival, an excursion, a pickup, a connection and a crew change. The small seat fits Humans, Osari, Exuari and Kraylor.')
  const steps=group('Passengers','Kite taxi · starboard steps','transfer-fleet transfer-crew taxi taxi-passenger taxi-contact')
  steps('taxi-exit','Step out of a taxi',
    'Watch the canopy lift and the steps fold down. A seated rider braces against the cushion, turns in the footwell and steps down onto the apron.',
    'The traveller can head inside the lock or continue to the hotel on foot or by coach.')
  steps('taxi-board','Climb into the starboard seat',
    'The departing rider climbs the steps, pivots one foot at a time and settles into the seat before the canopy closes.',
    'A pickup may have a waiting escort. On a connecting flight the arriving passenger and departing rider can be different people.')
  turn('visit-provisions','Receive provisions or baggage',
    'One pilot might stop to drop off bags while a neighbouring launch comes to collect freight.',
    'Jobs include provisions, baggage, pickup, exchange and express service. A priority stop can skip the longer shore break.')
  turn('order-load','See a crew make repeat trips',
    'Workers carry cases to and from the hold across the deployed ramp.',
    'Longer stays can fit multiple unloads, business ashore and a second round of loading before departure.')
  turn('visit-qualifying','See off a qualifying racer',
    'A marshal greets the pilot, points out the line and signals the Sprint away.',
    'A Twin can come in for a cooldown instead. The adjacent Skiff Cup is a separate small-scale show.')
  turn('visit-scrutineering','Check a racer before departure',
    'Intake and scrutineering bring a technician to the aircraft.',
    'The pilot can be held for fuel or additional service after the check.')
  turn('visit-autograph','Meet a racer on the apron',
    'A spectator poses with the racecraft while a companion takes a picture.',
    'Watch for the two visitors to clear the approach before the racer leaves.')
  const service=group('Repairs','Stand service','transfer-crew transfer-fuel transfer-manifest')
  service('order-fuel','Refuel a visiting craft',
    'A scheduled fuel stop keeps the craft parked while the supply post and crew work.',
    'A failed check can move refuelling to the end of a visit.')
  service('order-survey','Survey the hull',
    'A mechanic comes out of the lift to inspect the craft, take readings and point out a detail.',
    'A clear ground stand leaves room for a longer walk around the craft.')
  service('order-diagnose','Wait for replacement parts',
    'A failed check adds diagnosis, parts and fitting to the manifest.',
    'Long enough jobs can include a separate parts transaction. Look for the mechanic returning after the crew’s shore break.')

  const guest=group('Passengers','Gate or launch ramp','transfer-business transfer-bookings transfer-crew')
  guest('ticket-connection','Make a connecting flight',
    'The scheduler can reserve a later seat for the same arriving traveller, retaining their identity across both flights.',
    'Connections require a suitable seat or charter and a layover of at most 45 simulation minutes. The interval between appearances is off camera.')
  guest('ticket-return','Return from an excursion',
    'A Kite passenger can leave the aircraft, spend time ashore and return before departure.',
    'A family arrival has different plans and leaves the arriving guest ashore.')
  guest('ticket-relief watch','Hand over a watch',
    'The departing relief and the person seeing them off salute and compare instrument readings.',
    'Kite crew changes and some larger charter bookings use this handover.')
  guest('ticket-field survey','Join a survey crew',
    'An escort points out the surroundings while the guest uses a camera and checks a reading.',
    'On a launch, the escort can board after the guest.')
  guest('ticket-sightseeing','Take a sightseeing trip',
    'A passenger and companion pose, review a photo and celebrate before leaving.',
    'A launch with space can take both. A Kite seats one passenger.')
  guest('ticket-reunion','Pick up a friend',
    'The arriving visitor recognises a companion. Greetings give way to laughter at the gate.',
    'Some reunions lead to a second passenger following the first up the launch ramp.')
  guest('ticket-standby','Get a last-minute seat',
    'A traveller waits for a check, looks for the correct aircraft and celebrates gaining passage.',
    'A launch passenger may hurry along the approach.')
  guest('ticket-courier','Send a courier with the next flight',
    'A traveller points out a consignment and compares scans with the person at the gate.',
    'This is a passage booking. Cases moved by the road and lift teams have their own schedules.')
  guest('ticket-contract','Arrange passage on business',
    'A visitor and escort negotiate, check a reading and salute before boarding.',
    'This conversation secures a seat. A contract for physical goods instead uses the freight desk.')

  const sales=group('Freight','Apron market','transfer-business transfer-bookings transfer-party')
  sales('deal-signed','Close a cargo deal',
    'A broker and a crew member meet over a numbered case. A signed sale moves it to the lift or to the hold.',
    'Provisions and baggage launches can sell. A collection run looks for stock to take aboard.')
  sales('deal-counteroffer','Argue over terms',
    'A counteroffer adds a protest and a second round of bargaining before acceptance.',
    'Watch who carries away the case. A refused deal sends it back with the supplier.')
  sales('deal-appraisal','Check a suspect shipment',
    'A buyer examines and photographs the case before accepting it, or has it held under quarantine.',
    'A refusal leaves the lot available to another buyer. Quarantine takes it off the market.')
  sales('repeat-broker','Follow a lot to its next buyer',
    'A broker can take a lot from one launch and bring the same lot to a later buyer at that stand.',
    'The two visits have separate registrations. A match can span up to 75 simulation minutes. Storage between calls happens off camera.')
  sales('appraise','Buy a parcel or collect a spare',
    'A vendor presents a case. The buyer may scan it, kneel to inspect it or challenge the price.',
    'Ordinary parcels can be refused. A mechanic picking up a replacement needs it for the repair.')

  const freight=group('Freight','Between cargo launches','freight-orders freight-handling hover-lift lift-route')
  freight('hire','Rent a hover lift',
    'The driver leaves the sending ship on foot, checks in at a shared equipment bay and brings out an empty lift.',
    'After unloading, the driver parks it behind the same shutter and walks back aboard the original ship. The receiving launch keeps the cases.','lift')
  freight('own','Bring a ship’s own lift',
    'Equipped ships supply a lift from their own hold. The operator takes it back up that same ramp after the delivery.',
    'The ship needs enough time for both legs. A visit that is too short cannot book a one-way trip.')
  freight('load lift','Fill a lift with two to six cases',
    'One or two loaders relay cases from the hold. The driver steps aside to keep count.',
    'Look for tools, insulated freight, live plants and mail. Clamps and raised roller trays move each case into its place.')
  const packing=group('Freight','Lift rails at the sending ramp','freight-handling lift-load transit-cases transit-marks')
  packing('case-spar','Make room for long optics',
    'The optics carrier takes two spaces along one rail. The loader leaves a long gap for it while packing the opposite rail.',
    'Look for the lens graphic and OPTICS label. This arrangement fits loads of two to five cases.')
  packing('case-trunk','Strap in the linen hamper',
    'A broad bundle of linen in a rigid frame spans the two rails. The other cases fit in the remaining rows.',
    'Look for folded fabric under straps and a LINEN tag. Loads of six use the ordinary case layout.')
  freight('out','Push a shipment across the quay',
    'The same driver can move a load between neighbouring ramps or all the way across the hall.',
    'The route uses the free apron and designated road crossings. The driver makes the return trip with the empty lift.')
  freight('crossing','Find a gap in road traffic',
    'The porter can stop behind the kerb to wait for the full vehicle and trailers to pass.',
    'The timetable checks the crossing again on the way back. A nervous approach can turn into a step back before the gap opens.')
  const contact=group('Incidents','Freight crossing','freight-orders lift-contact traffic-order lift-spill case-contact')
  contact('lift-spill','Lift spill',
    'A moving vehicle catches a loaded hover lift at the corner. The operator jumps clear, the platform brakes and the cases tumble onto the shoulder.',
    'A bad gap or a disrupted lane can cause contact. The crew must have room and time to recover the load and get home. A local coach keeping a stop or a booked flatbed cannot be the striking vehicle.')
  contact('lift-queue','Get caught by a traffic queue',
    'A truck tips up the road. While drivers brake behind it, a moving vehicle can still reach the porter at the crossing.',
    'A stationary queue simply holds the lift at the kerb. The later trip in Journeys shows the chain of events from the truck to the delivery.')
  const recover=group('Rescue','Freight crossing','hover-lift lift-recovery lift-reload lift-companion lift-route')
  recover('lift-reload','Hand the fallen cases back',
    'A crewmate from the same flight walks around the scattered cases, bends to collect one and passes it to the operator. Both sets of hands briefly take the weight.',
    'Each pickup opens new paths around the remaining cargo. The operator rests each case on the lift, keeping the far slots accessible.')
  recover('lift-retry','Try the crossing again',
    'The pair check the load and sidestep the lift back to the stop line. They wait for a fresh gap before moving on.',
    'The crewmate watches the unloading at the receiving stand. The two workers return to their own launch with the empty lift.')
  freight('check-signed','Receive a pre-cleared delivery',
    'The destination crew goes straight to unloading when the receiving slot opens.',
    'The sender stays with the lift while the receivers carry the freight into their own ship.','amber')
  freight('check-late','Wait for a late consignee',
    'The driver can wait over a minute before unloading, checking the slate as the deadline approaches.',
    'A representative comes down the receiving ramp, checks in with the waiting porter and heads back.')
  freight('check-inspection','Inspect the incoming load',
    'A receiving worker comes out to discuss seals and scan the shipment.',
    'The loaders wait until the two sides have finished the check.')
  freight('check-dispute','Challenge a delivery',
    'A delivery can stall while both sides gesture, compare readings and argue over the shipment.',
    'The dispute delays unloading by about a minute. These deliveries are ultimately accepted.')
  const truck=group('Freight','Service road','road-freight flatbed-loading departures')
  truck('truck','Flag down an open flatbed',
    'The porter waits for the booked tractor to stop, then loads a parcel, a linen hamper or a long optics case onto the bed.',
    'The porter raises the case clear of the truck, steps in and sets it down, then returns to the sending ship. A different worker collects it at the other stop.','hamper')
  truck('truck-end','Collect a road delivery',
    'The same tractor carries the case around the loop to a second launch.',
    'The receiver waits on the pavement, takes the handles and steps back until the load is clear to turn. The original sender can already have left.','optics')

  const breaktime=group('People','Between flights','transfer-party transfer-meals transfer-drinks coffee-break')
  breaktime('talk','Catch up beside the ship',
    'A conversation can run for several minutes, with changes of speaker, quiet stretches and pauses to lean against the hull.',
    'The crew can split up, sit down, get refreshments or invite someone over as the layover unfolds.')
  breaktime('meet a friend','Invite a third person over',
    'An acquaintance steps out of the lift and joins a pair by the ship.',
    'They trade stories, pause for a picture, then wave as the visitor leaves.')
  breaktime('order','Bring lunch for two',
    'One person places an order. The other goes downstairs, returns with two trays and eats with the companion.',
    'They can stand or eat on the apron, finish at different times and take the empty trays back.')
  breaktime('bring a round','Fetch drinks for a friend',
    'One person brings both drinks to the pair, then takes the cups back when they finish.',
    'A friend can stop to talk while the drinks are still in hand.')
  breaktime('drinks at the counter','Walk to the drinks counter together',
    'Two people leave the side of the ship, collect their drinks at the counter and share a break.',
    'They return the cups before walking back.')
  breaktime('delivery','Have a rover bring refreshments',
    'Someone orders drinks. The attendant cart brings them to the waiting pair and comes back for the empties.',
    'This option needs an attendant robot on the local roster.')
  breaktime('walk to the tower','Take a longer café break',
    'Two friends with a clear route and enough time can go to the nearby tower for drinks.',
    'They can sit or drink on the terrace. They return to the same aircraft after the break.','tower')
  breaktime('step away','Take time alone',
    'One visitor takes the lift while the other walks to a different vantage point, scans the apron or takes a photo.',
    'Some sit or lounge until their friend returns.')
  breaktime('catch','Play catch',
    'The pair leaves the boarding lane clear and passes a ball back and forth.',
    'The ball follows a flight path between hands. The game ends with a laugh or a cheer.')
  breaktime('photo','Stage a picture for a friend',
    'A friend directs the pose, takes a picture and shows the result.',
    'A second attempt can turn into a little dance or a cheer.')
  breaktime('teach','Practise marshalling signals',
    'One person demonstrates a gesture, then the second tries to copy it.',
    'Some try a second time before the closing salute.')
  breaktime('rehearse','Rehearse a few steps',
    'One visitor stretches and dances while the other applauds. They swap roles, then try it together.')
  breaktime('compare','Compare readings',
    'The pair checks a tablet, points out a difference and talks through what to do next.')
  breaktime('stretch','Stretch before boarding',
    'One traveller gets moving and the other joins in, trading a few words before they finish.')
}
