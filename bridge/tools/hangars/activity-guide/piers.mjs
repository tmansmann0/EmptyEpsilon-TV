// Keep one entry per visible routine. A separate Lua name does not always
// choose different blocking. The build checks all names against the game.
export function piers(add){
  function group(area,where,source){
    return (ids,title,text,extra)=>add({area,where,source,ids:ids.split(' '),state:'Rotation',title,text,extra})
  }
  const shop=group('Repairs','Workshop turntable','work-orders district')
  shop('diagnostic','Run a clean engine test',
    'A technician scans the controls, watches the drive spool up and signs off.',
    'There is time for a second look, a chat or a trip to the counter.')
  shop('lunch','Take a shift break',
    'After a successful test the technician follows the aisle to the food counter.',
    'The crew member’s body plan determines how they use the counter.')
  shop('delivery','Get a meal at the workshop',
    'The mechanic orders food on a tablet and waits for a handoff at the console.',
    'A courier bot makes the run when machines are available. Otherwise a person brings it.')
  shop('starter','Chase a starter leak',
    'An attempted start throws sparks and vents steam. A replacement comes to the bay.',
    'The crew welds the repair, checks the control panel and tries again.')
  shop('engine overhaul','Pull and reseat an engine',
    'Two workers coordinate the hoist. The drive clears its housing, hangs for inspection and settles back.',
    'An overhaul always brings a partner back for the final repair. A standard engine job can finish with one mechanic.')
  shop('panel','Recover a blown panel',
    'A cover blows free. Both workers recoil, then one fetches a part and welds at the opening.',
    'Watch the panel come back into place before the final ignition check.')
  shop('sparks short','Trace an electrical fault',
    'The start fails. A worker bolts for the parts locker and returns with a case.',
    'A short throws another shower of sparks. Smoke or steam can follow the initial flash.')
  shop('fire','Put out a manifold fire',
    'The crew may use an extinguisher, call a flying responder or let the chief handle it.',
    'One failure spreads while the workers retreat. The flames can die out on their own before repairs begin.')
  shop('tow','Move a smoking ship',
    'A mechanic signals for assistance. A tractor couples and pulls the hull forward for work.',
    'With no robot on the roster the technician gets parts instead. This short workshop move is separate from a crash recovery.')
  shop('parts','Order a spare',
    'A worker opens the housing, takes delivery of a part and starts welding.',
    'A runner can replace the courier bot. Watch for a handoff, a scan and a test after the repair.')

  const cargo=group('Freight','Cargo turntable','freight stores')
  cargo('loading shipment','Load a consignment',
    'The loader shuttles between the inspection bench and the open hold twice before sealing the launch.',
    'Both names select the same two-trip routine. This local job does not send a trolley across the hall.')
  cargo('unloading','Empty a cargo hold',
    'A loader enters the ship, comes down the ramp with a case and returns inside for another.',
    'The assistant guides the approach. The hatch closes and the drive powers up after the second trip.')
  cargo('clearance manifest','Pass a manifest check',
    'An officer scans the case at the bench while the worker explains the paperwork.',
    'Both versions give clearance. The officer salutes and the worker makes a handoff.')
  cargo('impound quarantine','Detain the freight',
    'The officer stops the shipment. A barrier goes up and the consignment moves to the holding area.',
    'The worker stays to discuss the decision. Both names share this outcome.')
  cargo('arrest','Escort a worker away',
    'After a failed inspection, the worker raises both hands and follows the officer to the lift.',
    'The crew changes over behind the closed holding gate.')
  cargo('stowaway','Spot a stowaway',
    'A hidden passenger emerges from the hold and runs away as the loader clears the ramp.',
    'The officer impounds the freight and escorts the loader. The runner escapes separately.')
  cargo('rush','Expedite a loading job',
    'The second worker signals for help between two runs up the ramp.',
    'The delivery still makes two physical trips before the hatch closes.')
  cargo('misroute','Send a mislabelled case back',
    'The first case comes off the launch. The crew spots a mistake and a second worker runs over.',
    'Look for the warning signal and the same job reversing direction into the hold.')
  cargo('fragile','Double-check a delicate load',
    'A single case goes aboard. A colleague approaches the foot of the ramp for a second check.',
    'The loader scans and relaxes as the approval indicator comes on.')

  const guests=group('People','Arrivals plaza','plaza-events plaza')
  guests('homecoming flowers','Meet someone with flowers',
    'Two visitors recognise one another, hurry across the plaza and pass a bouquet between hands.',
    'Both names lead into a photo together and a short celebration.')
  guests('portrait','Pose for a picture',
    'Two people meet up and arrange themselves for a photo.',
    'Watch for the flash, a pause to look at the result and a cheer.')
  guests('tour','Take a guided tour',
    'An officer joins two visitors for a welcome. The visitors then walk along the back of the plaza.',
    'They point out the surroundings to each other before posing for a picture.')
  guests('award','Honour an arrival',
    'Two people salute, exchange a gift and welcome an officer.',
    'The presentation ends in applause, confetti and a commemorative picture.')
  guests('farewell','Say a long goodbye',
    'Two visitors approach on foot, talk and separate.',
    'They turn back to wave from opposite sides of the plaza. The farewell also sends a glider cue, but there is no corresponding glider in the current renderer.')

  const pets=group('People','Pet Park','plaza-events plaza pet')
  pets('escape chase','Round up a runaway Whistleback',
    'A startled keeper races after a pet that bolts across the plaza to a market stall.',
    'The animal doubles back and the two handlers coax it to a bowl. Both names share this chase.')
  pets('stray feeding','Lead a hungry pet to food',
    'The Whistleback ambles over to the stall. Two people follow, then bring it back for a meal.',
    'The longer pause at the stall and walking handlers distinguish this visit from a chase.')
  pets('fetch nursery','Play fetch with a Whistleback',
    'A handler throws the ball. The pet runs out, brings it back and gets a pat.',
    'The nursery version has one throw. A full game has three, with a different landing point each time.')

  const show=group('Games & shows','Festival plaza','plaza-events plaza')
  show('lanterns parade','Watch the lantern show',
    'Performers move among the lights while a third person watches from the edge.',
    'Both names use the Night Lights programme. The group strikes a final pose under confetti.')
  show('orrery eclipse','Follow a model solar system',
    'A speaker guides an audience through a display of orbiting planets.',
    'The two names share the Star Club presentation and its closing applause.')
  show('dance busker','Join a dance routine',
    'The lead performer dances. A second person alternates between applause and joining in.',
    'The third participant dances too. Both names select this Open Stage routine.')

  const race=group('Games & shows','Skiff Cup','plaza-events plaza skiff-course')
  race('regatta rematch','Race three heats',
    'Two skiffs leave their cradles and race. The spectators react to the outcome of each heat.',
    'Each heat has two or three laps and a seeded winner. Both names use the same score rules.')
  race('cup exhibition','Celebrate a racing win',
    'The skiffs race, then the spectators pose for a photo after the handoff.',
    'Cup runs three heats. Exhibition is a single heat with a shorter wait for the podium.')
  race('comeback','Watch a comeback',
    'One side loses the opener and wins the next two heats.',
    'Follow the same two spectators as the mood on each side reverses.')
  race('tiebreak','Settle a tied race',
    'The two sides split the first two heats, forcing a deciding third race.',
    'Watch the supporters react and the winner collect the prize.')
}
