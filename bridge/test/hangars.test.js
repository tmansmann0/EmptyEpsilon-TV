import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { driveBlockReason, startClassicJump } from '../server/sim/classic-flight.js'
import { screenControls } from '../client/ui/screen-controls.js'
import { originals, originalSetup } from '../client/ui/mission-library.js'
import { helm as renderHelm } from '../client/ui/classic-flight.js'
import { hullContacts, weldPath, weldPoint } from '../client/space/hangar/workshop.js'
import { extension } from '../client/space/hangar/cradles.js'
import { bed, floor, descent, moored, reachHeight, ground, unit } from '../client/space/hangar/parking.js'
import { sockets } from '../client/space/hangar/couplings.js'
import { deckCamera } from '../client/space/hangar/deck-camera.js'
import { Engine } from '../server/engine.js'
import { createLegacyScenario } from '../legacy/index.js'
import { MissionLibrary } from '../legacy/library.js'
import { scenarioSource } from '../server/original-data.js'
import { classicPlayerShips } from '../server/sim/classic-crews.js'
import { stationState } from '../server/sim/observations.js'
import { approachPoint, clearance, shipSpan } from '../server/sim/hangars.js'
import { arrivalCrew, setHangarCrew } from '../server/sim/hangar-crew.js'
import { visualGame } from '../server/sim/screen-scene.js'
import { deckCoordinates, deckPoint, deckPose, gateOpening, fieldStyles, hullSize, turnTime, launchTime, berthDepths, pads } from '../client/hangars.js'
import { serviceTrack, serviceX, trafficTypes } from '../client/hangar-traffic.js'
import { projectionKey } from '../client/space/projection.js'
import { deltaFrom, expandDelta } from '../client/game-delta.js'
import { factions } from '../client/peoples/catalog.js'

const library = new MissionLibrary({read:scenarioSource})
function run(t,scenario) {
  const engine=new Engine(scenario,{multiCrew:true})
  t.after(()=>scenario.dispose(engine))
  return engine
}
const preview=(t,settings={},seed=73)=>run(t,library.build('open-berth',{seed,settings}))
const custom=(t,source)=>run(t,createLegacyScenario({
  filename:'scenario_port.lua',source:'-- Name: Dock test\n-- Description: A custom pier\n'+source,seed:73,
}))
const ready=(extra='',hull='Phobos M3P',style='"orbital"')=>`
function init()
    p=PlayerSpaceship():setTemplate("${hull}"):setPosition(160,-4270):setHeading(180):setFaction("Independent")
    home=SpaceStation():setTemplate("Huge Station"):setPosition(0,0):setHeading(0):setFaction("Independent")
        :setCallSign("Hearth"):setHangar(${style})
    ${extra}
end
function update(delta) end`
const helm=(e,type,ship=e.state.player,id)=>e.act('helm',{type,id},{shipId:ship.id})
const deck=(e,ship=e.state.player)=>e.act('captain',{type:'view',view:'deck'},{shipId:ship.id})
const close=(a,b,precision=1e-6)=>assert.ok(Math.abs(a-b)<precision,a+' != '+b)
const all=e=>[e.state.player,...e.state.objects]
const roundtrip=object=>JSON.parse(JSON.stringify(object))
const check=e=>assert.equal(e.state.classicScriptError,undefined)

test('Docked at Lantern Quay starts on the flight line with no approach or timed departure',t=>{
  const e=run(t,library.build('docked',{seed:1219}))
  const start=e.snapshot(),port=start.objects.find(o=>o.hangar==='orbital')
  assert.equal(start.time,0)
  assert.equal(start.player.classicTemplate,'MP52 Hornet')
  assert.equal(start.player.docked,port.id)
  assert.equal(start.player.internalDocked,true)
  assert.equal(start.player.berth.phase,'parked')
  assert.equal(start.view,'front')
  assert.equal(port.traffic.mode,'transit')
  const {x,y}=approachPoint(port)
  assert.equal(start.waypoints[0].x,x)
  assert.equal(start.waypoints[0].y,y)
  assert.ok(deck(e).ok)
  e.tick(60)
  assert.equal(e.state.player.docked,port.id)
  assert.equal(e.state.player.berth.bay,start.player.berth.bay)
  assert.equal(e.state.outcome,null)
  check(e)
})

test('each admin Ship option starts in a fitting berth and can launch and return from Helm',t=>{
  const missions=new MissionLibrary({read:scenarioSource})
  const phone={status:'lobby',me:{admin:true},selected:missions.select('docked')}
  assert.doesNotMatch(originals(phone),/data-value="docked"/)
  const state={...phone,...missions.public('docked',[],true)}
  assert.match(originalSetup(state),/Ship<select data-classic-option="0" data-mission="docked"/)
  const {options}=state.classicOptions.settings[0]
  assert.equal(options.length,13)
  for(const [index,{value}] of options.entries()) {
    missions.configure('docked',0,index)
    const e=run(t,missions.build('docked',{seed:73}))
    const p=e.state.player,port=e.state.objects.find(o=>o.hangar==='orbital')
    assert.equal(p.classicTemplate,value)
    assert.equal(p.docked,port.id,value)
    assert.equal(p.berth.phase,'parked',value)
    assert.ok(helm(e,'undock').ok,value)
    e.tick(launchTime+.1)
    assert.equal(p.berth,undefined,value)
    assert.ok(helm(e,'dock',p,port.id).ok,value)
    e.tick(24)
    assert.equal(p.docked,port.id,value)
    check(e)
  }
})

test('the Lua asset is opt-in and default traffic has zero gameplay footprint',t=>{
  const base=ready(`
    assert(home:getHangar()=="orbital" and home:getHangarTraffic()=="transit")
    assert(#home:getHangarShips()==0 and #getAllObjects()==2)
    assert(p:getHangarPhase()=="free" and not p:getHangarBay() and p:canEnterHangar(home))
    local x,y=home:getHangarApproach()
    assert(math.abs(x)<0.001 and math.abs(y+3250)<0.001)
    p:commandDock(home)
    assert(p:getHangarPhase()=="enter" and p:getHangarBay()==1)
    assert(not p:isDocked(home))
    p:setCallSign(tostring(math.random(10000,99999)))
  `)
  const e=custom(t,base)
  const plain=custom(t,ready('p:setCallSign(tostring(math.random(10000,99999)))').replace(':setHangar("orbital")',''))
  assert.equal(e.state.player.name,plain.state.player.name)
  assert.equal(plain.state.objects[0].traffic,undefined)
  assert.equal(plain.snapshot().objects[0].deck,undefined)
  for(let i=0;i<36;i++) {
    e.tick(5)
    assert.equal(all(e).length,2)
    assert.equal(e.npcs.size,plain.npcs.size)
    assert.deepEqual(e.snapshot().objects.map(o=>o.id),[e.state.objects[0].id])
    assert.equal(e.state.events.length,0)
  }
  check(e)
})

test('station and carrier frames use local metres, hull spans and a reversible field',()=>{
  for(const style of ['carrier','orbital']) for(const heading of [0,15,90,180,275,359.99]) {
    const host={x:742,y:-232,heading,hangar:style}
    for(const x of pads) for(const depth of [-24,0,3,...berthDepths]) {
      const result=deckCoordinates(host,deckPoint(host,x,depth))
      close(result.x,x)
      close(result.depth,depth)
    }
  }
  assert.equal(shipSpan({radius:.8,classicModel:'AtlasHeavyFighterRed'}),204)
  assert.equal(shipSpan({radius:.2,collisionBox:[.8,3.6]}),360)
  assert.equal(shipSpan({radius:1.5,collisionRadius:2.2}),440)
  for(const sign of [-1,1]) {
    assert.equal(gateOpening(-sign*9,sign<0),0)
    assert.ok(gateOpening(-sign*4,sign<0)>0)
    assert.equal(gateOpening(0,sign<0),1)
    assert.equal(gateOpening(sign*4,sign<0),1)
    assert.equal(gateOpening(sign*7,sign<0),0)
  }
})

test('a frigate crosses the gate, turns on its reserved pad, services, launches and meets a different shift',t=>{
  const e=preview(t)
  const p=e.state.player, home=e.state.objects[0]
  const crew=p.berth.crew
  assert.equal(deck(e).ok,false)
  assert.equal(p.docking,home.id)
  assert.equal(p.docked,null)
  for(let i=0;i<80;i++) {
    e.tick(.2)
    const pose=deckPose(p.berth,e.state.time)
    const actual=deckCoordinates(home,p)
    close(actual.x,pose.x)
    close(actual.depth,pose.depth)
    assert.equal(p.internalDocked,pose.depth>=0)
    assert.equal(!!p.docked,p.berth.phase==='parked')
  }
  assert.equal(p.docked,home.id)
  assert.equal(p.heading,home.heading)
  assert.ok(deck(e).ok)
  assert.equal(projectionKey(e.snapshot(),{}),'bridge/deck')
  p.hull=50
  e.tick(2)
  assert.ok(p.hull>50)
  assert.ok(helm(e,'undock').ok)
  assert.equal(helm(e,'undock').ok,false)
  e.tick(.2)
  assert.equal(e.snapshot().view,'front')
  assert.equal(p.berth.phase,'launch')
  e.tick(launchTime)
  assert.equal(p.berth,undefined)
  assert.equal(p.internalDocked,false)
  assert.equal(p.throttle,50)
  assert.ok(helm(e,'dock',p,home.id).ok)
  assert.equal(p.berth.lane,1)
  assert.notEqual(p.berth.crew.activity,crew.activity)
  assert.notEqual(p.berth.crew.seed,crew.seed)
  check(e)
})

test('abort retraces the same path from outside, inside, or halfway through the turn',t=>{
  for(const when of [1.4,8.6,13]) {
    const e=preview(t),p=e.state.player
    const pending={...p.berth}
    e.tick(when)
    assert.ok(helm(e,'undock').ok)
    assert.equal(p.berth.phase,'abort')
    assert.equal(helm(e,'undock').ok,false)
    for(const dt of [0,.2,when/2]) {
      const a=deckPose(p.berth,e.state.time+dt),b=deckPose(pending,when-dt)
      for(const key of ['x','yaw','depth'])close(a[key],b[key])
    }
    e.tick(when+.1)
    assert.equal(p.berth,undefined)
    assert.equal(p.docking,null)
    close(p.x,1.4)
    close(p.y,44.8)
    close(p.heading,180)
    check(e)
  }
})

test('helm, station snapshots and Lua agree on size, class, approach, availability and host faction',t=>{
  for(const [hull,style,reason] of [
    ['Atlantis','"orbital"','Too large'], ['Phobos M3P','"orbital", 180','Too large'],
    ['Phobos M3P','"carrier"','Fighters only'],
  ]) {
    const e=custom(t,ready('assert(not p:canEnterHangar(home))',hull,style))
    const host=e.state.objects[0]
    const item=stationState(e.snapshot('player',true,true),e).objects.find(o=>o.id===host.id)
    assert.match(item.bayRestriction,new RegExp(reason))
    assert.equal(item.classicDockable,undefined)
    assert.match(helm(e,'dock',e.state.player,host.id).error,new RegExp(reason))
    assert.equal(e.state.player.berth,undefined)
  }
  const e=custom(t,ready())
  const p=e.state.player,h=e.state.objects[0]
  h.warpLevel=1
  assert.equal(clearance(e,p,h).reason,'Bay unavailable')
  h.warpLevel=0
  p.jumpDelay=.5
  assert.equal(clearance(e,p,h).reason,'Impulse only')
  p.jumpDelay=0
  p.x=19
  assert.match(helm(e,'dock',p,h.id).error,/Approach bow/)
  Object.assign(p,approachPoint(h))
  assert.equal(e.snapshot('player',true,true).objects[0].classicDockable,true)
  assert.ok(helm(e,'dock',p,h.id).ok)
  const enemy=custom(t,ready('p:setFaction("Human Navy") home:setFaction("Kraylor") assert(not p:canEnterHangar(home))'))
  assert.equal(helm(enemy,'dock',enemy.state.player,enemy.state.objects[0].id).ok,false)
})

test('two real fighters launch independently while their player carrier turns under power',t=>{
  const e=preview(t,{Location:'Carrier',Shift:'Skandar'})
  const [lead,carrier,wing]=classicPlayerShips(e)
  assert.equal(carrier.hangar,'carrier')
  assert.equal(lead.berth.crew.actors[0].seed,202602)
  assert.equal(lead.berth.crew.actors[0].action,'juggle')
  assert.ok(deck(e,carrier).ok)
  assert.equal(projectionKey(e.snapshot(carrier.id),{}),'bridge/deck')
  assert.ok(deck(e,wing).ok)
  assert.deepEqual(e.snapshot(carrier.id).player.deck.map(pass=>pass.lane),[0,1])
  assert.ok(e.act('helm',{type:'course',heading:90},{shipId:carrier.id}).ok)
  assert.ok(e.act('helm',{type:'throttle',value:100},{shipId:carrier.id}).ok)
  assert.ok(helm(e,'undock',lead).ok)
  for(let i=0;i<32;i++) {
    e.tick(.2)
    for(const ship of [lead,wing]) if(ship.berth) {
      const local=deckCoordinates(carrier,ship)
      const pose=deckPose(ship.berth,e.state.time)
      close(local.x,pose.x)
      close(local.depth,pose.depth)
      close((carrier.heading+pose.yaw+360)%360,ship.heading)
      if(ship===wing) {
        assert.equal(ship.berth.bay,8)
        close(local.x,pads[1]+.95)
      }
    }
  }
  assert.equal(lead.berth,undefined)
  assert.equal(wing.docked,carrier.id)
  assert.ok(carrier.heading>20 && carrier.y>0)
  assert.ok(helm(e,'undock',wing).ok)
  e.tick(launchTime+.1)
  assert.equal(wing.berth,undefined)
  assert.equal(e.snapshot(wing.id).view,'front')
  assert.equal(e.snapshot(carrier.id).view,'deck')
  check(e)
})

test('the three heavy berths are independent of both scenery tracks, including while departing',t=>{
  const e=custom(t,ready(`
    for i=1,3 do
      local v=CpuShip():setTemplate("Adv. Striker"):setFaction("Independent"):parkInHangar(home)
      assert(v:isDocked(home) and v:getHangarBay()==i)
    end
    assert(not p:canEnterHangar(home))
  `))
  const [h,a,b,c]=e.state.objects
  assert.deepEqual([a,b,c].map(o=>o.berth.lane),[0,1,2])
  assert.equal(clearance(e,e.state.player,h).reason,'Bay full')
  a.legacyOrder='roaming'
  e.tick(1)
  assert.equal(a.berth.phase,'launch')
  assert.equal(clearance(e,e.state.player,h).reason,'Bay full')
  e.tick(6)
  assert.equal(clearance(e,e.state.player,h).lane,0)
  check(e)
})

test('transit is deterministic when seeking, makes a brief warp exit and never enters player lanes',t=>{
  const e=custom(t,ready())
  const cfg=e.state.objects[0].traffic
  const port=serviceTrack('orbital',cfg,-1),starboard=serviceTrack('orbital',cfg,1)
  let last, full=false, far=false, entered=false, left=false
  for(let i=0;i<3000;i++) {
    const p=port(i/20)
    if(!p) {if(last && last.depth< -20)left=true;last=p;continue}
    if(p.depth>=-5.8)assert.equal(p.x,-serviceX)
    // Any transit crossing the line of a playable track is above or below
    // both hulls, and has already cleared the field.
    if(p.x> -7.8)assert.ok(p.depth< -5.8 && p.y< -3)
    if(last?.depth<0 && p.depth>=0)entered=true
    if(p.depth>9 && !p.thrust)full=true
    if(p.depth< -100 && p.stretch>5)far=true
    last=p
  }
  assert.ok(entered && full && far && left)
  assert.notDeepEqual(port(0),starboard(0))
  for(const time of [174,8,6443,59.2,0,841.3])
    assert.deepEqual(port(time),serviceTrack('orbital',roundtrip(cfg),-1)(time))
  assert.equal(serviceTrack('orbital',{...cfg,limit:5},1)(100),null)
  assert.equal(serviceTrack('orbital',{...cfg,mode:'scheduled'},1)(0),null)
  assert.equal(serviceTrack('carrier',{...cfg,mode:'autonomous'},-1)(32),null)
  assert.ok(trafficTypes('carrier',280).every(row=>!row[3]))
})

test('parked scenery never moves, launches or adds contacts',t=>{
  const e=custom(t,ready('home:setHangarTraffic("parked",{seed=32})'))
  const cfg=e.state.objects[0].traffic
  for(const side of [-1,1]) {
    const plane=serviceTrack('orbital',cfg,side)
    assert.ok(plane(0).depth>0)
    assert.equal(plane(0).thrust,0)
    assert.deepEqual(plane(0),plane(7200.125))
  }
  e.tick(20)
  assert.equal(e.state.objects.length,1)
  check(e)
})

const route=`
  home:setHangarTraffic("scheduled")
  courier=CpuShip():setTemplate("Goods Freighter 1"):setFaction("Independent"):parkInHangar(home)
  home:scheduleHangarShip(courier,{{dock=home,stay={2,4}},{x=-600,y=-5200,stay=3}})
  assert(home:getHangarShips()[1]==courier)
`

test('scheduled visitors are the supplied NPCs, with random layovers and real travel to named coordinates',t=>{
  const e=custom(t,ready(route))
  const [home,ship]=e.state.objects
  e.tick(.1)
  assert.equal(ship.docked,home.id)
  assert.ok(ship.itinerary.until>=2 && ship.itinerary.until<=4.1)
  const stays=new Set(), states=new Set()
  for(let i=0;i<330;i++) {
    e.tick(.5)
    const {leg,until}=ship.itinerary
    states.add(ship.berth?.phase??'free')
    if(until && leg.dock===home.id)stays.add(until)
    if(!leg.dock && until) {
      assert.ok(Math.hypot(ship.x+6,ship.y-52)<2.2)
      states.add('relay')
    }
  }
  assert.ok(stays.size>=2)
  assert.deepEqual(states,new Set(['parked','launch','enter','free','relay']))
  assert.equal(e.state.objects.length,2)
  check(e)
})

test('a new Lua order or explicit cancellation releases a route without deleting the pilot',t=>{
  for(const order of ['courier:orderFlyTowards(0,-6500)','courier:cancelHangarRoute()']){
    const e=custom(t,ready(route+order+`
      assert(#home:getHangarShips()==0 and courier:isValid())
      home:setHangarTraffic("parked")
    `))
    const ship=e.state.objects[1]
    e.tick(.4)
    assert.equal(ship.itinerary,undefined)
    assert.equal(ship.berth.phase,order.includes('Fly')?'launch':'parked')
  }
})

test('autonomous crew select their own goals with optional, non-hostile destinations and return',t=>{
  const e=custom(t,ready(`
    local relay=SpaceStation():setTemplate("Small Station"):setFaction("Independent"):setPosition(5100,-6000)
    local tender=CpuShip():setTemplate("MT52 Hornet"):setFaction("Independent"):setPosition(-4200,-4400):orderIdle()
    home:setHangarTraffic("autonomous",{count=2,seed=918,stay={1,3},destinations={relay,tender}})
    assert(#home:getHangarShips()==2)
  `))
  const [home,relay,tender,...ships]=e.state.objects
  const jobs=new Set()
  let returned=false
  for(const s of ships)assert.deepEqual(s.itinerary.destinations,[relay.id,tender.id])
  for(let i=0;i<460;i++){
    e.tick(.5)
    for(const s of ships) {
      if(s.itinerary.leg.job)jobs.add(s.itinerary.leg.job)
      if(s.docked===home.id && s.hangarVisits>1)returned=true
    }
  }
  assert.ok(jobs.size>=2,[...jobs].join(','))
  assert.ok(returned)
  assert.equal(e.state.objects.length,5)
  check(e)
})

test('all eleven postings cast local crews. Lua can pin a worker, change their uniform or omit all machines',t=>{
  for(const f of factions) {
    const home={id:'home',name:'Pier',hangar:'orbital',faction:f.name}
    const shift=arrivalCrew(home,{id:'shuttle'})
    assert.equal(shift.faction,f.id)
    assert.equal(shift.species[0],f.primary)
    assert.ok(shift.species.every(s=>s===f.primary || f.members?.includes(s)))
    assert.equal(shift.robots.length,2)
    assert.notEqual(shift.robots[0],shift.robots[1])
    setHangarCrew(home,{seed:19,species:['osari'],activity:'maintenance',robots:[]})
    const visitor={id:'shuttle'}
    const repeated=arrivalCrew(home,visitor)
    assert.deepEqual(repeated,arrivalCrew(home,visitor))
    assert.deepEqual(repeated.species,['osari'])
    assert.deepEqual(repeated.robots,[])
  }
  const e=custom(t,ready(`
    home:setHangarCrew({seed=481,actors={
      {character="juggler",action="juggle"},
      {species="ghost",form="floating",action="walk"},
      {species="osari",sex="male",faction="tide",action="repair",seed=9,outfit="formal"},
      {species="human",outfit="tee",action="cheer"},
      {species="human",faction="usn",sex="female",seed=31,outfit="cocktail",action="walk"}
    },robots={}})
    p:parkInHangar(home)
  `))
  const party=e.snapshot().player.berth.crew
  assert.deepEqual(party.species,['skandar','ghost','osari','human','human'])
  assert.equal(party.actors[0].seed,202602)
  assert.equal(party.actors[1].form,'floating')
  assert.equal(party.actors[2].sex,'male')
  assert.equal(party.actors[2].faction,'tide')
  assert.equal(party.actors[2].outfit,'formal')
  assert.equal(party.actors[3].outfit,'tee')
  assert.deepEqual(party.actors[4],{species:'human',faction:'usn',sex:'female',seed:31,outfit:'cocktail',action:'walk'})
  assert.deepEqual(party.robots,[])
  assert.equal(party.seed,481)
})

test('invalid hull, roster or timetable definitions fail at script load with a useful reason',t=>{
  for(const [command,reason] of [
    ['home:setHangarField("portal")',/phase/],
    ['home:setHangarCrew({staff={"bartender"}})',/staff/],
    ['home:setHangarCrew({staff={"human","human","human","human","human","human"}})',/staff/],
    ['home:setHangarCrew({actors={{species="human",build={hips=1.4}}}})',/measurements/],
    ['home:setHangarCrew({actors={{species="kraylor",build={chest=.54}}}})',/build/],
    ['home:setHangarCrew({actors={{species="osari",outfit="tee"}}})',/outfit/],
    ['home:setHangarCrew({actors={{species="osari",outfit="cocktail"}}})',/outfit/],
    ['home:setHangar("portal")',/setHangar/],
    ['home:setHangar("carrier",500)',/280/],
    ['home:setHangarTraffic("free")',/transit/],
    ['home:setHangarTraffic("transit",{count=5})',/count/],
    ['home:setHangarTraffic("transit",{stay={30,2}})',/seconds/],
    ['home:setHangarTraffic("autonomous",{count=13})',/12/],
    ['home:setHangarTraffic("autonomous",{destinations={home}})',/valid stations/],
    ['home:setHangarCrew({species={"unknown"}})',/species/],
    ['home:setHangarCrew({actors={{species="exuari",form="floating"}}})',/form/],
    ['home:setHangarCrew({actors={{species="human",action="juggle"}}})',/action/],
    ['home:setHangarCrew({robots={"unknown"}})',/robots/],
    ['home:setHangarCrew({actors={},species={}})',/actors or species/],
    ['p:parkInHangar(home) home:setHangar("orbital")',/occupied/],
    [route+'home:setHangarTraffic("transit")',/cancelHangarRoute/],
  ])assert.throws(()=>custom(t,ready(command)),reason,command)
})

test('screens, projector allowlists and compact LAN updates agree, even if sensors lose the hangar',t=>{
  const e=preview(t,{Location:'Carrier',Shift:'Skandar'})
  const p=e.state.player,home=e.state.objects[0]
  const display=()=>roundtrip(e.snapshot(p.id,false,true))
  const before=display()
  const aux=visualGame(e.state,p)
  assert.deepEqual(aux.player.berth,visualGame(before).player.berth)
  const bay=g=>g.objects.find(o=>o.id===home.id)
  assert.deepEqual(bay(aux).deck,bay(visualGame(before)).deck)
  assert.ok(bay(aux).deck.some(pass=>pass.own))
  assert.ok(bay(aux).deck.every(pass=>!pass.id&&!pass.crew&&!pass.itinerary))
  assert.equal(bay(aux).name,undefined)
  assert.equal(bay(aux).hangarCrew,undefined)
  const dark=visualGame(e.state,p,e.state,[],()=>false)
  assert.equal(bay(dark).hangar,'carrier')
  assert.equal(bay(dark).shields,undefined)
  assert.equal(bay(dark).hull,undefined)
  assert.equal(e.snapshot(p.id,true,true).player.berth.crew,undefined)
  assert.ok(helm(e,'undock').ok)
  let prior={kind:'frame',revision:1,state:{game:before}}
  for(const dt of [.2,3,2,1.5]) {
    e.tick(dt)
    const game=display()
    const delta=JSON.parse(deltaFrom(prior.state,{game},prior.revision,prior.revision+1,true,true))
    prior=expandDelta(prior,delta)
    assert.deepEqual(prior.state.game.player.berth,game.player.berth)
    assert.deepEqual(bay(prior.state.game).deck,bay(game).deck)
    assert.deepEqual(bay(prior.state.game).traffic,bay(game).traffic)
  }
})

test('a mid-approach save restores the same pilots, timing, positions and cast',t=>{
  const e=preview(t,{Traffic:'Autonomous',Shift:'Mixed'})
  e.tick(4.6)
  const saved=structuredClone({state:e.state,story:e.story,npcs:[...e.npcs]})
  const checkpoint=e.scenario.checkpoint(e)
  const clone=run(t,e.scenario)
  clone.state=saved.state
  clone.story=saved.story
  clone.npcs=new Map(saved.npcs)
  clone.scenario.restore(clone,checkpoint)
  for(const seconds of [3,7,4,17,30]) {
    e.tick(seconds)
    clone.tick(seconds)
    const state=o=>[o.id,o.x,o.y,o.heading,o.docked,o.berth,o.itinerary,o.traffic]
    assert.deepEqual(all(clone).map(state),all(e).map(state))
  }
  check(clone)
})

test('losing a host releases an outside approach and respects normal internal-dock destruction',t=>{
  const e=preview(t)
  e.state.objects[0].hull=0
  e.tick(.2)
  assert.equal(e.state.player.berth,undefined)
  assert.ok(e.state.player.hull>0)
  const boarded=preview(t,{Location:'Carrier'})
  boarded.state.objects[0].hull=0
  boarded.tick(.2)
  assert.equal(boarded.state.player.berth,undefined)
  assert.equal(boarded.state.player.hull,0)
})

test('phase through is the default in Lua and Open Berth. All field designs survive display transport',t=>{
  const basic=custom(t,ready('assert(home:getHangarField()=="phase")'))
  assert.equal(basic.snapshot().objects[0].hangarField,'phase')
  assert.equal(preview(t).snapshot().objects[0].hangarField,'phase')
  assert.deepEqual(fieldStyles,['phase','split','cascade','cells','ripple','curtain','glint'])
  for(const style of fieldStyles) {
    const e=preview(t,{Field:style[0].toUpperCase()+style.slice(1)})
    for(const state of [e.snapshot(),visualGame(e.state),visualGame(roundtrip(e.snapshot()))])
      assert.equal(state.objects.find(o=>o.hangar).hangarField,style)
    check(e)
  }
})

test('Lua sets gallery staff and personal measurements while preserving automatic Ghost forms',t=>{
  const e=custom(t,ready(`
    home:setHangarCrew({actors={
      {species="ghost", action="greet"},{species="ghost", action="repair"},
      {species="human", build={shoulders=.21,hips=.65,chest=0,waist=1}}
    },staff={"osari","ghost","skandar","ktlitan","human"}})
    p:parkInHangar(home)
  `))
  const display=roundtrip(e.snapshot())
  for(const state of [display,visualGame(display),visualGame(e.state)]) {
    const {actors,staff}=state.player.berth.crew
    assert.deepEqual(staff,['osari','ghost','skandar','ktlitan','human'])
    assert.ok(!('form' in actors[0]) && !('form' in actors[1]))
    assert.deepEqual(actors[2].build,{shoulders:.21,hips:.65,chest:0,waist:1})
  }
  const empty=custom(t,ready('home:setHangarCrew({species={},staff={},robots={}}) p:parkInHangar(home)'))
  for(const key of ['species','staff','robots'])assert.deepEqual(empty.snapshot().player.berth.crew[key],[])
})

test('ship and carrier have distinct camera menus. A launch closes the visitor feed',t=>{
  const e=preview(t,{Location:'Carrier'})
  const [carrier]=e.state.objects,ship=e.state.player
  const menu=(ship,compact=false)=>screenControls({game:e.snapshot(ship.id,true,true),settings:{}},compact)
  const view=(vessel,view)=>e.act('captain',{type:'view',view},{shipId:vessel.id}).ok
  assert.doesNotMatch(menu(carrier),/Concourse/)
  assert.equal(view(carrier,'concourse'),false)
  assert.match(menu(ship,true),/>Hall</)
  assert.match(menu(ship,true),/>Refit</)
  for(const id of ['deck','concourse','workshop']) {
    assert.ok(menu(ship).includes('data-value="'+id+'"'))
    assert.ok(view(ship,id))
    const shot=e.snapshot(ship.id)
    assert.equal(projectionKey(shot,{}),'bridge/'+id)
    shot.player.energy=0
    assert.equal(projectionKey(shot,{}),'')
    if(id!=='concourse')assert.ok(view(carrier,id))
  }
  assert.ok(helm(e,'undock').ok)
  e.tick(.2)
  assert.equal(e.snapshot(ship.id).view,'front')
  assert.doesNotMatch(menu(ship),/display-hangar/)
  assert.equal(view(ship,'workshop'),false)
  assert.equal(e.snapshot(carrier.id).view,'workshop')
  check(e)
})

test('warp and jump lock the launch rail, and a moving fighter locks both carrier drives',t=>{
  const e=preview(t,{Location:'Carrier'})
  const [carrier]=e.state.objects,lead=e.state.player
  assert.equal(carrier.classicJumpDriveCharge,carrier.classicJumpRange[1])
  carrier.classicWarpDrive=true
  for(const key of ['warp','warpLevel','jumpDelay']) {
    carrier[key]=key==='warp'?true:1
    const panel=e.snapshot(lead.id,true,true)
    assert.equal(panel.player.berth.launchBlocked,'Carrier in transit')
    assert.match(renderHelm(panel,{},null),/Carrier in transit/)
    assert.equal(helm(e,'undock').ok,false)
    assert.equal(lead.berth.phase,'parked')
    carrier[key]=key==='warp'?false:0
  }
  assert.ok(helm(e,'undock').ok)
  for(const drive of ['warp','jump'])assert.equal(driveBlockReason(e,carrier,drive),'Flight deck active')
  assert.equal(startClassicJump(e,carrier,5000),false)
  e.tick(launchTime+.3)
  assert.ok(startClassicJump(e,carrier,5000))
  check(e)
})

test('one metre on the ground stays one metre for a Hornet, Lindworm and Skylark',()=>{
  for(const scale of [1,1.3]) {
    for(const [classicModel,radius,length,keel] of [
      ['WespeScoutRed',.3,48.4,5.6],['LindwurmFighterBlue',.3,54.5,10.5],['AtlasHeavyFighterRed',.8,203.8,47.7]
    ]) {
      const ship={classicModel,radius}
      const size=hullSize(ship)
      close(size.span/unit,length)
      close(moored(ship,scale)-size.keel,bed*scale)
      close(reachHeight(ship,scale),keel+radius*10+(bed-floor)*scale/unit-.09)
      const {feet,ports,base}=sockets(ship,scale)
      assert.ok(feet.length>=3 && ports.length===2)
      for(const p of [...feet,...ports]){
        assert.ok(p.y>base && p.y<=(moored(ship,scale)+size.roof-ground(scale))/unit+.1)
        assert.ok(Math.abs(p.x)<=size.wing/unit+.1)
        assert.ok(p.z>=-size.nose/unit-.1 && p.z<=size.tail/unit+.1)
      }
    }
  }
})

test('a ship lowers onto its gear and lifts clear before accelerating, including reverse travel',()=>{
  const pass={at:3,lane:1,phase:'parked'}
  close(descent(pass,5),1)
  close(extension(pass,5),1)
  Object.assign(pass,{at:7,dockedAt:3,phase:'launch'})
  close(descent(pass,7),1)
  close(extension(pass,8.1),0)
  assert.ok(descent(pass,8.1)<.8)
  close(descent(pass,7+2.54),0)
  close(deckPose(pass,8.1).depth,berthDepths[1])
  const arrival={phase:'enter',at:1,align:2,flight:4}
  close(descent(arrival,7),0)
  close(descent(arrival,7+turnTime),1)
  close(extension(arrival,7+turnTime),1)
  const reverse={...arrival,phase:'abort',at:7+turnTime,reverse:6+turnTime}
  for(const dt of [0,.25,.75,1.4,2,3,3.8]){
    close(descent(arrival,reverse.at-dt),descent(reverse,reverse.at+dt))
    close(extension(arrival,reverse.at-dt),extension(reverse,reverse.at+dt))
  }
})

test('the welder, jacks and spatter start on opposite surfaces of a rotated, scaled ship',()=>{
  const model=new T.Group()
  model.position.set(-1.57,-.139,16.89)
  model.scale.setScalar(.5)
  model.rotation.y=Math.PI/2
  const mesh=new T.Mesh(new T.BoxGeometry(1,.8,3))
  mesh.position.y=.1
  model.add(mesh)
  const path=weldPath(model,mesh,-2.04,-1.035)
  assert.equal(path.length,65)
  for(const p of path)close(p.y,-.139+.25)
  const bottom=hullContacts(model,mesh,[[-1.57,16.89],[20,16.89]],true)
  assert.equal(bottom.length,1)
  close(bottom[0].y,-.139-.15)
  const target=new T.Vector3()
  close(weldPoint(path,6,target).x,-1.035)
  close(weldPoint(path,12,target).x,-2.04)
  const emission=weldPoint(path,2.7,target).x
  assert.ok(emission<weldPoint(path,3,target).x)
  mesh.material.dispose()
  mesh.geometry.dispose()
})

test('workshop camera shares the mother ship coordinate frame from each occupied berth',()=>{
  for(const hangar of ['orbital','carrier'])for(const heading of [0,23,90,189,270,358]){
    const host={x:-51,y:73,heading,hangar}
    const a=new T.PerspectiveCamera()
    deckCamera(a,host,host,26.5,false,'workshop')
    for(const [lane,stop] of berthDepths.entries()){
      const b=new T.PerspectiveCamera()
      const pilot={...deckPoint(host,pads[lane],stop),heading}
      deckCamera(b,pilot,{berth:{phase:'parked',lane}},26.5,false,'workshop',hangar)
      close(a.position.distanceTo(b.position),0)
      close(a.quaternion.angleTo(b.quaternion),0)
    }
  }
})


test('Lua can sequence each pier independently and send the same visit to every display',t=>{
  const e=custom(t,ready(`
    home:setHangarCrew({actors={
      {species="ghost", action="applaud", form="floating"},
      {species="skandar", action="pet"},{species="osari", action="dance"}
    },seed=3423,scenes={bow={"fire","cup"},port={},starboard={"dance"},aft={"fetch","lunch"}}})
    p:parkInHangar(home)
  `))
  const display=roundtrip(e.snapshot())
  for(const state of [display,visualGame(display),visualGame(e.state)]) {
    const crew=state.player.berth.crew
    assert.equal(crew.seed,3423)
    assert.deepEqual(crew.scenes,{bow:['fire','cup'],port:[],starboard:['dance'],aft:['fetch','lunch']})
    assert.deepEqual(crew.actors.map(a=>a.action),['applaud','pet','dance'])
  }
  for(const [bad,reason] of [['false',/table/],['{up={"lunch"}}',/bow/],['{aft={"dragon"}}',/scenes/]]) {
    assert.throws(()=>custom(t,ready('home:setHangarCrew({scenes='+bad+'})')),reason)
  }
})

test('Lua and the separate deck cast agree on civilian outfits',async()=>{
  const {outfitsFor,deckOutfits}=await import('../client/space/cast/deck/index.js')
  const {acceptsOutfit}=await import('../server/sim/hangar-crew.js')
  for(const species of ['human','osari','ktlitan','kraylor','ghost','skandar','exuari','arlenian']){
    const cuts=outfitsFor(species)
    for(const cut of deckOutfits)
      assert.equal(acceptsOutfit(species,cut),cuts.includes(cut),species+' / '+cut)
  }
})
