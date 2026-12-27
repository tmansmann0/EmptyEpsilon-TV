import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {helm as renderHelm} from '../client/ui/classic-flight.js'
import {freeBays,deckBusy} from '../server/sim/hangars.js'
import {handCamera,handSample} from '../client/space/hangar/hand-flight.js'
import {fracture} from '../client/space/hangar/flight-fracture.js'
import {Engine} from '../server/engine.js'
import {createLegacyScenario} from '../legacy/index.js'
import {deckCoordinates,hangars,levelOff} from '../client/hangars.js'
import {observerBerth} from '../server/sim/hangar-view.js'
import {stationState} from '../server/sim/observations.js'
import {visualGame} from '../server/sim/screen-scene.js'
function port(hull='Phobos M3P',style='orbital',extra=''){
 const scenario=createLegacyScenario({filename:'scenario_port.lua',source:`-- Name: Manual
-- Description: Flight
function init()
 p=PlayerSpaceship():setTemplate("${hull}"):setPosition(0,-2200):setHeading(180):setFaction("Independent")
 home=SpaceStation():setTemplate("Huge Station"):setPosition(0,0):setHeading(0):setFaction("Independent"):setHangar("${style}")
 ${extra}
end
function update(delta) end`,seed:73})
 const e=new Engine(scenario,{multiCrew:true})
 const p=e.state.player,b=e.state.objects.find(o=>o.hangar)
 const helm=(type,fields={})=>e.act('helm',{type,...fields},{shipId:p.id})
 const end=()=>scenario.dispose(e)
 return {e,p,b,helm,end}
}

function hangar(t,style,extra){
  const setup=port(undefined,style,extra)
  t.after(setup.end)
  return setup
}
function enter(t,style='orbital',x=0,extra=''){
  const setup=hangar(t,style,extra),{e,p,helm}=setup
  p.x=x
  assert.equal(helm('throttle',{value:100}).ok,true)
  e.tick(12)
  return setup
}
const near=(a,b,tol=.00001)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)

test('a careful manual pass can brake, turn and exit without a scratch or a single docking tick',t=>{
  const {e,p,b,helm}=enter(t,'orbital',0,'assert(home:getHangarManualEntry())')
  assert.equal(p.apronFlight.phase,'manual')
  assert.ok(deckBusy(e,b))
  assert.equal(freeBays(e,p,b).length,0)
  assert.equal(helm('dock',{id:b.id}).ok,false)
  assert.equal(helm('navigate',{id:b.id}).ok,false)
  assert.equal(p.hull,100)
  assert.ok(p.apronFlight.ahead>1200)
  e.tick(1.2)
  helm('throttle',{value:0})
  e.tick(5)
  assert.equal(p.speed,0)
  helm('course',{heading:0})
  e.tick(14.8)
  helm('throttle',{value:95})
  e.tick(12)
  assert.equal(p.hull,100)
  assert.ok(!p.apronFlight&&!p.berth&&!p.docked&&!p.docking&&!p.hangarVisits)
  assert.ok(!deckBusy(e,b))
  assert.ok(deckCoordinates(b,p).depth<0)
  assert.equal(helm('deckLift',{value:1}).ok,false)
})

test('the Lua opt-out closes only the unassisted entrance and never makes normal docking a crash',t=>{
  const off='home:setHangarManualEntry(false); assert(not home:getHangarManualEntry())'
  const closed=enter(t,'orbital',0,off)
  assert.ok(!closed.p.apronFlight)
  assert.ok(deckCoordinates(closed.b,closed.p).depth<0)
  const {p,b,helm}=hangar(t,'orbital',off)
  assert.equal(helm('dock',{id:b.id}).ok,true)
  assert.equal(p.berth.phase,'enter')
  assert.equal(p.apronFlight,undefined)
  const reopened=enter(t,'orbital',0,off+'; home:setHangarManualEntry(true)')
  assert.equal(reopened.p.apronFlight.phase,'manual')
})

test('Helm gets real clearances and lift controls, TV and remote eyes share the same restricted pose',t=>{
  const {e,p,b,helm}=enter(t,'orbital',0,'p:setWarpDrive(true):setJumpDrive(true)')
  for(const value of [null,'1',.1,2,-2])assert.equal(helm('deckLift',{value}).ok,false)
  const start=p.apronFlight.y
  assert.ok(helm('deckLift',{value:1}).ok)
  e.tick(.7)
  assert.ok(p.apronFlight.y>start)
  const panel=stationState(e.snapshot('player',true,true),e)
  assert.ok(panel.player.manual.altitude>0&&panel.player.manual.ceiling>0)
  assert.ok(panel.player.manual.vY>0)
  const ui=renderHelm(panel,{},null)
  assert.match(ui,/Manual entry/)
  assert.match(ui,/Down[\s\S]+Hold[\s\S]+Up/)
  assert.match(ui,/Ahead[\s\S]+Above[\s\S]+Below/)
  assert.ok(!panel.player.berth&&!panel.player.apronFlight)
  const tv=visualGame(e.snapshot(undefined,false,true)),eyes=visualGame(tv)
  assert.deepEqual(eyes.player.berth,tv.player.berth)
  const own=eyes.objects.find(o=>o.id===b.id).deck.find(o=>o.own)
  near(own.y,p.apronFlight.y)
  for(const key of ['driftX','spin','apronFlight','id','crew','vY','lift','lastHit']){
    assert.ok(!(key in own))
    assert.ok(!(key in tv.player.berth))
  }
  assert.match(helm('jump',{distance:8500}).error,/Flight deck active/)
  assert.match(helm('warp',{enabled:true,level:1}).error,/Flight deck active/)
  assert.ok(helm('deckLift',{value:0}).ok)
  e.tick(1)
  near(p.apronFlight.vY,0)
  assert.ok(helm('deckLift',{value:-1}).ok)
  e.tick(.5)
  assert.ok(p.apronFlight.vY<0)
})

test('a glancing blow damages the actual ship and its drive without forcing a loss',t=>{
  const {e,p}=enter(t,'orbital',5.7)
  e.tick(21)
  assert.equal(p.hull,100)
  assert.equal(p.apronFlight.hits.length,0)
  e.tick(1)
  const {lastHit,hits,spin}=p.apronFlight
  assert.equal(lastHit.label,'Repair stand')
  assert.ok(lastHit.speed>5&&lastHit.speed<50)
  assert.ok(hits.length&&Math.hypot(...spin)>0)
  assert.ok(p.hull<100&&p.hull>0&&!p.classicDestroyed)
  assert.ok(p.classicSystems.impulse.health<100)
  assert.ok(!p.apronFlight.wreck&&!p.berth&&!p.docked)
  e.tick(6)
  assert.ok(!p.apronFlight.hits.length)
  assert.equal(e.snapshot(undefined,false,true).player.manual.lastHit,undefined)
})

test('low approach hits the parked hull, cameras retain the exact collision substep and the wreck stays visual',t=>{
  const {p,b,e,helm}=hangar(t,'orbital')
  p.x=6.4
  helm('throttle',{value:100})
  e.tick(11.8)
  helm('deckLift',{value:-1})
  e.tick(8.7)
  assert.equal(p.hull,100)
  const before=e.state.objects.length
  e.tick(.6)
  assert.ok(p.classicDestroyed)
  assert.equal(p.hull,0)
  const g=visualGame(e.snapshot(undefined,false,true)),f=g.player.berth
  const eye=visualGame(g).player.berth
  assert.deepEqual(f,eye)
  assert.equal(p.apronFlight.lastHit.label,'Parked ship')
  assert.ok(f.wreck.at>20.5&&f.wreck.at<21.1)
  near(f.wreck.at,f.hits.at(-1).at)
  near(f.depth,deckCoordinates(b,g.player).depth)
  near(f.x,deckCoordinates(b,g.player).x)
  assert.ok(f.wreck.stops.length&&f.wreck.stops.length<=24)
  assert.ok(f.wreck.stops.every(row=>row.length===7&&row.every(Number.isSafeInteger)))
  assert.ok(!deckBusy(e,b))
  assert.equal(e.state.objects.length,before)
  assert.ok(!g.objects.find(o=>o.id===b.id).deck?.some(o=>o.own))
  e.tick(5)
  assert.deepEqual(visualGame(e.snapshot(undefined,false,true)).player.berth,eye)
})

test('clearing the sill above deck levels out continuously on all eyes and frees Helm immediately',t=>{
  const {e,p,b,helm}=enter(t)
  helm('throttle',{value:0})
  helm('deckLift',{value:1})
  e.tick(5)
  helm('deckLift',{value:0})
  helm('course',{heading:0})
  e.tick(16)
  const y=p.apronFlight.y
  assert.ok(y>1)
  helm('throttle',{value:95})
  e.tick(8)
  assert.ok(!p.apronFlight&&!deckBusy(e,b))
  const game=visualGame(e.snapshot(undefined,false,true)),arc=game.player.apronExit
  assert.deepEqual(arc,visualGame(game).player.apronExit)
  const wake=visualGame(game).objects.find(o=>o.id===b.id).deck.filter(f=>f.own)
  assert.equal(wake.length,1)
  assert.equal(wake[0].phase,'wake')
  const first=levelOff(arc,arc.at)
  near(first.y,y)
  const last=levelOff(arc,arc.at+arc.duration-.0001)
  near(last.y,0)
  near(last.vY,0)
  const sample=levelOff(arc,arc.at+arc.duration*.5)
  near(sample.y,y*.5)
  const delta=arc.y*hangars[arc.style].scale
  for(const arm of [[0,.05,-.2],[.39,.05,-.2],[-.39,.05,-.2]]){
    const camera=new T.PerspectiveCamera()
    camera.position.fromArray(arm)
    const player={heading:0,x:0,y:0}
    handCamera()(camera,null,player,p,first,arc.at,false)
    near(camera.position.y,arm[1]+delta)
    near(camera.position.x,arm[0])
  }
  e.tick(arc.duration+1)
  assert.equal(p.apronExit,undefined)
  assert.equal(p.hull,100)
})

test('simultaneous pilots of identical models keep their own interpolated tracks',()=>{
  const a={phase:'manual',classicModel:'AtlasHeavyFighterRed',at:3,track:71,
    x:-1,y:0,depth:.8,thrust:1,pitch:1,roll:0,yaw:358}
  const b={...a,track:72,x:1}
  const tick={start:5,time:6,previous:{deck:[b,a]},current:{deck:[{...a,x:-.8,yaw:2},{...b,x:.8}]}}
  const sample=handSample(tick,5.5,a,'deck')
  near(sample.x,-.9)
  near(sample.yaw,360)
  near(handSample(tick,5.5,b,'deck').x,.9)
  assert.equal(handSample({...tick,previous:undefined},5.5,b,'deck'),b)
})

test('loss preserves the native triangles and impulse, with repeatable debris even on reverse seek',()=>{
  const geometry=new T.BoxGeometry(16,8,40,9,4,19)
  const pass={x:0,y:-1.91,depth:8,pitch:-4,yaw:91,roll:7,hits:[],
    wreck:{at:3,vx:4,vy:-8,vz:-4,wx:.2,wy:.11,wz:-.33,stops:[]}}
  const k=100
  const {pieces}=fracture(geometry,1,pass,k)
  assert.ok(pieces.length>=6)
  assert.deepEqual(pieces.flatMap(p=>p.index).sort((a,b)=>a-b),
    Array.from(geometry.index.array).sort((a,b)=>a-b))
  const q=new T.Quaternion(),p=new T.Vector3(),sum=new T.Vector3()
  let total=0
  for(const piece of pieces){
    sum.addScaledVector(piece.v,piece.mass)
    total+=piece.mass
    piece.sample(0,p,q)
    near(p.distanceTo(piece.p),0)
    piece.sample(1.5,p,q)
    const earlier=p.clone()
    piece.sample(12,p,q)
    const low=Math.min(...piece.nodes.map(r=>r.clone().applyQuaternion(q).y))+p.y
    near(low,-2.247*k+.09,.1)
    piece.sample(1.5,p,q)
    near(p.distanceTo(earlier),0)
  }
  near(sum.divideScalar(total).distanceTo(new T.Vector3(4,-8,-4)),0)
  geometry.dispose()
})

test('the projector rejects private and malformed debris and contact fields',()=>{
  const hit={at:4,x:1,y:1,z:1,nx:1,ny:0,nz:0,force:1,slide:1,id:'private'}
  const ship={apronFlight:{phase:'manual',style:'orbital',host:'a',at:1,lane:0,yaw:0,thrust:0,
    x:1,y:0,depth:2,roll:0,pitch:0,hits:[hit,hit,hit,hit,{...hit,y:NaN}],
    wreck:{at:4,vx:0,vy:1,vz:2,wx:3,wy:4,wz:5,stops:[null,'secret',[1,2,3,4,5,6,'private']],secret:true}}}
  const record=observerBerth(ship)
  assert.equal(record.hits.length,3)
  assert.deepEqual(record.wreck.stops,[])
  assert.ok(!('secret' in record.wreck)&&record.hits.every(h=>!h.id))
  ship.apronFlight.wreck.vz=Infinity
  assert.ok(!observerBerth(ship).wreck)
  ship.apronFlight.depth=NaN
  assert.equal(observerBerth(ship),undefined)
})
