// Follow the caller as well as the animation. A crew assignment, a fixed
// tableau and a visitor on a timed appointment have different prerequisites.
export function station(add){
  function group(area,where,source,state='Conditional'){
    return (title,text,extra,image)=>add({area,where,source,state,title,text,extra,image})
  }
  const pilot=group('Repairs','Courier ramp','dock-life courier-watch dock-walk')
  pilot('Try a drive after a breaker trip',
    'The pilot checks the drive and attempts a reset. A failed reset can leave a fuse job for the next watch.',
    'If the reset held, the follow-up is a cold start. Courier watches last roughly 13 to 16 minutes.')
  pilot('Find the source of a bad reading',
    'A pilot kneels by the ramp hinge or undercarriage, services a seal or checks the cooling fins.',
    'Each inspection takes the pilot to a different part of the craft. A photo survey takes in more than one angle.')
  pilot('Finish the watch',
    'Some pilots go straight aboard. Others walk the line, survey the airframe or log a light test first.',
    'This is a resident courier. A return through the ramp need not mean the ship will leave.')
  group('Freight','Courier ramp','courier-watch dock-walk shift-gear')('Check a consignment on the deck',
    'A pilot sets a case down, scans its seal, checks the manifest or repairs a damaged clasp before lifting it again.',
    'A dispatch and the quieter watches around it share a timetable with the launch crew.')
  const walks=group('People','Courier stands and taxi ranks','dock-walk porters courier-watch')
  walks('Follow up on a visit to a neighbour',
    'The pilot may bring back a portrait, discuss a quote or ask about something seen on a previous visit.',
    'If the neighbour was busy rescuing a load, there is a different greeting next time.')
  walks('Turn a meal stop into an outing',
    'At Tideline, a courier may linger over food, study a route or make a postcard.',
    'The pilot needs a connected hotel. Other possibilities include a photo across the road, a stretch or practice at the stand.','hotel')
  walks('Stop short at the kerb',
    'A hurried pilot can step towards a moving vehicle, pull back and protest as it passes.',
    'If there is no safe crossing, the pilot can stay on the near side. A later visit may pick up the story.')
  const rest=group('People','Beside a courier','dock-life shore-leave handball')
  rest('Compare notes at shift change',
    'Two crew members talk about a close call, a missed visit, a parcel or a stubborn fault.',
    'The conversation draws on that watch. Some pairs follow up a fault together.')
  rest('Give a signal lesson',
    'One worker teaches hand signals and the partner tries them out.',
    'Who teaches can change after a fright in traffic. An extra attempt can follow.')
  rest('Make a game of a break',
    'Crewmates pitch a ball between them and sometimes play a rematch.',
    'Other pairings take portraits, swap dance steps, exercise, watch traffic or tell a story.')
  const lunches=group('Food & drink','Courier ramp','dock-life lunch meal-kit')
  lunches('Make lunch last',
    'Two neighbours bring out trays and settle in. One may lean against the ship while the other sits cross-legged.',
    'Standing, lounging and sitting depend on the guests. Watch the portions shrink between bites. Some meal periods last about eight minutes.')
  lunches('Clear up after separate meals',
    'Diners leave at different times. They can stop by the bin with their trays or take everything aboard.',
    'Other crew can still pass them on the ramp. The diners may turn to follow a passing pilot.')
  group('Food & drink','Tideline to the courier apron','dock-life takeaway lunch')('Order from a delivery rover',
    'The kitchen loads a heated hatch. A rover drives to the launch, raises its tray and waits for the guest to collect it.',
    'A connected route and a delivery order are required. The platform meets the diner at a height that fits the species.')
  const motor=group('Repairs','Cutter maintenance stand','dock-life motor-watch')
  motor('Test a cutter before pulling the drive',
    'Two mechanics open the service shutter and check the drive. A fault can put the assembly out on its rails for welding.',
    'A clean test can skip the lift. After the restart the pair may swap notes, take a picture or walk around the hull.')
  motor('Douse a mechanic’s sleeve',
    'A failed test can throw sparks or start a spreading fire. A second mechanic runs for an extinguisher.',
    'If the jacket catches, the helper sprays the worker before turning to the machine. Otherwise the worker stands clear of the repair.')

  const traders=group('People','Pier market','shift district client/port-stories.js','Routine')
  traders('Haggle over the counter',
    'Buyer and seller exchange two to four offers as the price changes. A sale ends in a handoff.',
    'An argument, fine or refusal sends the disappointed buyer away empty-handed. The vendor checks and restocks the stall.')
  traders('Turn to a commotion',
    'A nearby ignition, blowout, fault, arrest or stowaway can interrupt a sale.',
    'Timing matters. The customer can surrender or panic, and the trader turns to see what happened.')
  group('Food & drink','Night Shift counter','shift counter night-shift district')('Stay for a cup at Night Shift',
    'A starboard shopper with time to spare may linger over a drink. A mechanic can take a separate lunch break.',
    'The shopper needs a clear lane without an arrest escort. Ghosts, Ktlitans and Arlenians use the open counter. Other guests approach a stool from the aisle.')
  const hotel=group('People','Tideline Hotel','tideline-life terminal-block','Routine')
  hotel('Meet a friend at the glass lift',
    'A traveller rides upstairs and greets a waiting friend. They may dance, share a joke or surprise the friend on one knee.',
    'Watch for a hug or a cheer, a selfie, a goodbye and another trip in the lift.','hotel')
  hotel('Take a portrait on the promenade',
    'A guest climbs the west stairs to meet a friend by the planter. They can pose, dance and review the shots together.')
  group('Food & drink','Tideline arcade','tideline-life terminal-block','Routine')('Take a counter seat at Tideline',
    'The clerks cross between stations to serve waiting customers. Diners perch by the counter and take bites.',
    'A Ktlitan stays in the aisle. A different counter handles tickets and document checks. This scene is separate from the Night Shift bar.')
  group('Passengers','Tideline passenger side','tideline-connections tideline-wharf transfer-pier','Transit')('Reclaim baggage and change tickets',
    'Suitcases circulate on the belt. Clerks rotate among ticket windows as passengers come and go.',
    'The passenger walking from a rooftop flight to the lift shares the booking and identity of the traveller on the flight.')
  const arcade=group('Games & shows','Tideline street','tideline-street tideline-life','Routine')
  arcade('Watch the street juggler',
    'A six-footed runner joins a street act. A dropped ball gives the animal a chance to get involved.',
    'Bystanders can stop, photograph the trick or applaud. Look for the tip hat and travelling case by the footlights.')
  arcade('Play a puck match',
    'Two regulars play until a missed return sends the puck into a pocket and lights the winner’s lamp.',
    'The challenger walks to a nearby food cart for a snack and comes back for another game.')
  const bond=group('People','Flight Control','visitor-goals visitor-plans visitor-breaks')
  bond('Catch a runaway route guide',
    'A spectator’s camera startles a little flying guide. Two strangers catch it and hand it back.',
    'This can reconnect a pair that fell out. Their shared break comes around every 125 to 129 seconds.')
  bond('Keep an appointment',
    'A map regular and a spectator recognise a gesture from a previous encounter and go spotting, trade portraits or rehearse together.',
    'A close friendship can unlock a shared encore with another performer. A missed dance step can become a recognition signal.')
  bond('Leave someone waiting',
    'A work delay can leave one visitor posing alone while the other stays with their own group.',
    'Some come late and squeeze in a selfie. A complete no-show can lead to avoidance, an apology and another invitation.')
  bond('Meet by chance after time apart',
    'The regulars spend a break with their own groups, then deliberately seek each other out.',
    'Nearby duties and previous outcomes influence the next visit. This small relationship belongs to these two visitors.')
  group('Passengers','Flight Control route map','visitor-goals visitor-wayfinder')('Get sent the wrong way',
    'A folding guide under the west stairs can pick the wrong boarding pass or follow a camera instead of the traveller.',
    'The visitor can compare passes, call back the guide, take a shortcut or return to the clerk.')
  group('People','Flight Control balcony','visitor-goals visitor-gallery')('Miss a friend at the wrong gallery',
    'A traveller visits a similar-looking display, asks directions and may still make it in time for a shared portrait.',
    'A missed connection leaves a solo picture. Watch for the old picture and corrected directions on a later visit.')
  group('Games & shows','Flight Control practice floor','visitor-goals visitor-steps')('Learn a sequence of dance steps',
    'A learner mimics a teacher. A good attempt can put the learner in charge. A miss can slow the next lesson.',
    'Sometimes a spectator joins in. Otherwise they can stay behind the camera, then review the group photo.')
  const tower=group('People','Tower lift landing','passengers tower-visits','Routine')
  tower('See a shift change by the lift',
    'A party comes out of the lift. A relief crew, inspectors or stopover guests can take separate paths around the landing.',
    'Some leave early. Watch for others to check messages, watch traffic or join the group later.','tower')
  tower('Arrange a deal by the tower',
    'A visiting party meets at the landing to negotiate. Other parties come for a reunion, tour or flight spotting.',
    'The tower’s meeting is a social scene. For freight that changes hands, follow a cargo launch at a local stand.')
  tower('Rehearse above the apron',
    'A visiting performer dances while companions applaud and cheer. A Skandar can juggle instead.')
  group('Games & shows','Moving gangway','gangway causeway yard-vehicles')('Spot the ladder mishap',
    'Two robots take a ladder past the pier with an inspection unit caught in the rungs.',
    'A rare draw selects roughly one in 128 crew seeds. It needs robot traffic and the chosen pier. There is only one scheduled pass for that draw.')
  group('People','Bow pier','district reception','Optional')('Meet a scripted guest',
    'A mission can assign a named actor to a bow-pier post, including a walking or hauling route.',
    'The script can pick a role, species and seed. This casting is independent of the rotating jobs.')
  const journey=(probe,area,title,text,extra)=>add({area,title,text,extra,probe,where:'Taxi to Tideline',
    source:'transfer-pier passenger-trips passenger-ways departures',state:'Transit',local:true})
  journey('coach-trip','Passengers','Take a coach from the taxi gate',
    'An arriving passenger walks to the platform, waits and boards a local coach. The same person steps out at the hotel stop and walks on to Tideline.',
    'The trip needs an arriving taxi, an available seat, two clear doors and enough time before the next booking. The passenger is out of sight inside the coach.')
  journey('walk-trip','Passengers','Walk to Tideline after landing',
    'An arriving passenger can continue on foot. Some walk by choice, while others choose a path when no bus connection fits.',
    'A passenger with an onward flight stays airside. The taxi can leave once a landside traveller has got off.')
  journey('en-route-coffee','Food & drink','Stop for coffee before check-in',
    'A guest heading to the hotel may ask the clerk for a drink, take the cup, sip it and leave it at the counter.',
    'This guest came from a taxi. The regulars already sitting at the counter have their own separate routine.')
  const roast=(probe,title,text,extra)=>add({area:'Food & drink',where:'Orbit Roast · Tideline',
    source:'passenger-trips tideline-life counter-service tideline-kit terminal-block terminal-backbar transfer-drinks',state:'Conditional',
    probe,title,text,extra,local:true,image:probe==='brew-cup'?'roast':undefined})
  roast('brew-cup','Take a fresh cup at Orbit Roast',
    'The clerk taps the brewer twice. A cup drops under the nozzle and the lamps turn green as it comes forward.',
    'Kraylor can slide the cup all the way across by hand. A smaller reach calls for the sliding tray.')
  roast('clear-cup','Return the cup to the brewer',
    'After a few sips the guest sets the cup down. The clerk draws it back and the machine lifts it out of sight.',
    'The guest can keep the cup for 25 to 119 seconds. The clerk goes back to normal counter duties between visits.')
  journey('enter-hotel','Passengers','Scan in at the hotel',
    'A guest approaches the entrance, scans in and steps through the opening doors.',
    'This journey ends inside Tideline. No hotel room or subsequent overnight stay is simulated by the trip.')
}
