import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {Engine} from '../server/engine.js'
import {MissionLibrary} from '../legacy/library.js'
import {scenarioSource} from '../server/original-data.js'
import {visualGame} from '../server/sim/screen-scene.js'
import {hangarShift} from '../server/sim/hangar-view.js'
import {apronMap,deckTraffic} from '../server/sim/apron-map.js'
import {queueHangarEvent} from '../server/sim/hangar-events.js'
import {missionGM} from '../client/ui/mission-library.js'
import {serviceTrack} from '../client/hangar-traffic.js'
import {deckCamera} from '../client/space/hangar/deck-camera.js'
import {harbourPlan} from '../client/space/hangar/plan.js'
import {incidentPlan,incidentState} from '../client/space/hangar/approach-incident-plan.js'
import {apronTraffic} from '../client/space/hangar/departures.js'
import {departures} from '../client/space/hangar/turnaround.js'
import {skidWatch,skidNeighbours} from '../client/space/hangar/skid-watch.js'

function dock(t,seed=1219){
  const lib=new MissionLibrary({read:scenarioSource})
  const scenario=lib.build('docked',{seed}),engine=new Engine(scenario,{multiCrew:true})
  t.after(()=>scenario.dispose(engine))
  const port=engine.state.objects.find(o=>o.hangar),config=port.traffic
  const crew=hangarShift(port),plan=harbourPlan('orbital',config.seed,false,crew,config.limit)
  const gm=engine.state.classicGM
  function click(label){
    const b=gm.buttons.find(b=>b.label===label)
    assert.ok(b,label)
    scenario.invokeGM(engine,b.id)
    assert.equal(engine.state.classicCallbackErrors,undefined)
    assert.equal(engine.state.classicScriptError,undefined)
    return engine.state.classicGM.message
  }
  const screen=()=>JSON.parse(JSON.stringify(visualGame(engine.snapshot())))
  return {engine,port,plan,config,crew,click,screen}
}

test('Docked exposes six ordered Lua events on the GM panel and cancels only pending work',t=>{
  const {engine,port,config,click,screen}=dock(t)
  const gm=missionGM({game:engine.snapshot(),selected:'docked',scenarios:[{id:'docked',title:'Docked'}]})
  assert.match(gm,/Queue ship crash/)
  assert.match(gm,/Queue truck rollover/)
  assert.match(click('Event queue'),/No hangar events/)
  const before=screen(),count=engine.state.objects.length
  for(const b of engine.state.classicGM.buttons.filter(b=>b.label.startsWith('Queue '))){
    assert.match(click(b.label),/in (?:\d+m )?\d+s.*Deck/)
  }
  const events=config.events
  assert.deepEqual(events.map(e=>e.kind),['crash','thruster','rollover','catch','strike','graze'])
  for(let i=1;i<events.length;i++)assert.ok(events[i].at>events[i-1].end)
  assert.equal(engine.state.objects.length,count)
  assert.equal(before.objects.find(o=>o.hangar).traffic.events,undefined)
  assert.equal(engine.state.view,'front')
  assert.match(click('Queue ship crash'),/Queue full/)
  assert.match(click('Event queue'),/Ship crash.*Truck rollover.*Ferry collision/)
  const remote=screen().objects.find(o=>o.id===port.id).traffic
  assert.deepEqual(remote.events,events)
  assert.equal(remote.revision,6)
  assert.match(click('Clear pending'),/Cleared 6/)
  assert.equal(config.events.length,0)
  assert.equal(remote.events.length,6)
  click('Queue truck rollover')
  click('Queue tractor catch')
  const crash=config.events[0]
  engine.tick(crash.at+1)
  assert.match(click('Clear pending'),/Cleared 1 /)
  assert.deepEqual(config.events,[crash])
  assert.match(click('Event queue'),/Truck rollover active/)
  engine.tick(crash.until-engine.state.time+1)
  assert.match(click('Event queue'),/No hangar events/)
})

test('the same disabled ships, actual contacts and repairs survive a mid-incident projector join',t=>{
  const {screen,config,port,plan,crew,click}=dock(t)
  const map=apronMap(port)
  click('Queue ship crash')
  click('Queue thruster failure')
  const game=screen(),copy=game.objects.find(o=>o.id===port.id).traffic
  assert.notEqual(apronMap(port),map)
  for(const cue of copy.events){
    const [slot,target]=[...skidNeighbours(plan,config)].find(([s])=>s.lane===cue.lane)
    const sample=cfg=>{
      const tt=departures(cfg,slot)
      const watch=skidWatch(slot,target,cfg,tt,{crew})
      const local=cue.at+slot.seed%93-cfg.at
      const event=watch.read(local+3)
      assert.ok(event.solve.impacts.length>0)
      assert.equal(!!event.initial.thruster,cue.kind==='thruster')
      assert.equal(tt(local-8).i,event.i)
      assert.ok(event.response.ready>10)
      assert.ok(watch.read(local+30))
      assert.ok(!watch.read(local+tt.total+3))
      return event.solve.sample(3).a.p.toArray()
    }
    assert.deepEqual(sample(config),sample(copy))
    const bodies=deckTraffic(apronMap(port),cue.at+3,[])
    assert.ok(bodies.some(b=>b.label==='Runway traffic'))
    const frame=(view,traffic,time=cue.at+2)=>{
      const cam=new PerspectiveCamera(50,16/9,.002,700)
      deckCamera(cam,game.player,game.player,time,false,view,'orbital',traffic)
      return cam.matrixWorld.toArray()
    }
    assert.notDeepEqual(frame('deck',copy),frame('deck'))
    assert.deepEqual(frame('deck',copy),frame('deck',config))
    assert.deepEqual(frame('deck',copy,cue.end+.1),frame('deck',undefined,cue.end+.1))
    for(const view of ['workshop','concourse'])assert.deepEqual(frame(view,copy),frame(view))
  }
})

test('a pending natural failure can be replaced once or restored by clearing the queue',t=>{
  const {plan,config,crew,click,screen}=dock(t,3)
  click('Queue ship crash')
  click('Queue thruster failure')
  assert.ok(config.events[1].at<120)
  const cue=config.events.find(e=>e.replaces!=null)
  const [slot,target]=[...skidNeighbours(plan,config)].find(([s])=>s.lane===cue.lane)
  const make=cfg=>skidWatch(slot,target,cfg,departures(cfg,slot),{crew})
  const watch=make(config),natural=watch.incident(cue.replaces,true)
  const copy=screen().objects.find(o=>o.hangar).traffic
  assert.equal(copy.events[0].replaces,0)
  assert.notEqual(watch.read(natural)?.key,watch.incident(0).key)
  assert.equal(make(copy).ongoing(cue.until+slot.seed%93+1),undefined)
  click('Clear pending')
  assert.equal(watch.read(natural).key,watch.incident(0).key)
})

test('a requested rollover stops a scheduled truck and its followers for one lap only',t=>{
  const {config,plan,crew,click}=dock(t)
  const road=apronTraffic(plan,crew)
  const n=road.incidents.length
  click('Queue truck rollover')
  const [cue]=config.events
  road.setEvents(config.events)
  road.setEvents(config.events)
  assert.equal(road.incidents.length,n+1)
  const cab=road.trains[cue.truck]
  road.update(cue.at+15)
  assert.equal(cab.fault,road.extra[0])
  assert.equal(cab.faultAge,15)
  assert.ok(road.trains.some(tr=>tr!==cab&&tr.blocked===cab.fault))
  road.update(cue.at+15+road.roads.length/road.cruise)
  assert.ok(!cab.fault)
  road.update(cue.at+3)
  assert.equal(cab.fault,road.extra[0])
  click('Clear pending')
  road.setEvents(config.events)
  road.update(cue.at+3)
  assert.ok(!cab.fault)
  assert.equal(road.incidents.length,n)
})

test('the GM can book three distinct service approaches on real flights without changing other traffic',t=>{
  const {port,config,click}=dock(t,1)
  const monitor=incidentPlan('orbital',config)
  for(const label of ['tractor catch','wall strike','ferry collision'])click('Queue '+label)
  for(const cue of config.events){
    const flight=monitor.at(cue.at)
    assert.equal(flight.kind,cue.kind)
    const time=flight.impact+.02
    const base=serviceTrack('orbital',config,cue.sign)(time)
    assert.equal(base.classicModel,flight.model)
    const state=incidentState(flight,time,base)
    assert.equal(!!state.ferry,cue.kind==='graze')
    assert.equal(state.tractor>0,cue.kind==='catch')
    assert.notEqual(state.ship,base)
    const obstacles=deckTraffic(apronMap(port),time,[])
    assert.equal(obstacles.some(b=>b.label==='Service ferry'),cue.kind==='graze')
    assert.notEqual(monitor.at(cue.at+15)?.key,cue.key)
  }
  assert.match(queueHangarEvent(port,0,'unknown'),/Unknown/)
  assert.match(queueHangarEvent({hangar:'orbital',traffic:{mode:'parked'}},0,'crash'),/transit/)
})
