import test from 'node:test'
import assert from 'node:assert/strict'
import { Engine } from '../server/engine.js'
import { MissionLibrary } from '../legacy/library.js'
import { scenarioSource } from '../server/original-data.js'
import { classicBridge } from '../server/sim/classic-crews.js'
import { visualGame } from '../server/sim/screen-scene.js'
import { glassOrder,leaveGlassService } from '../server/sim/glaziers.js'
import { glassRepairTime,markHull,remainingGlass,fracturePoint } from '../client/damage-zones.js'
import { screenConfig,screenLayout } from '../client/screens.js'
import { inspectionRoute,inspectionAt } from '../client/space/hangar/inspection.js'
import { localDamage } from '../client/space/windows/state.js'

function dock(t) {
  const settings={Location:'Orbital',Traffic:'Transit',Shift:'Mixed',Field:'Phase',Bay:'6',Ship:'Fighter'}
  const e=new Engine(new MissionLibrary({read:scenarioSource}).build('open-berth',{settings,seed:1219}),{multiCrew:true})
  t.after(()=>e.scenario.dispose(e))
  e.tick(17)
  const p=e.state.player,b=classicBridge(e,p)
  function hit(degrees,at=11){
    const theta=degrees*Math.PI/180
    markHull(b,{heading:0,from:{x:Math.sin(theta),y:Math.cos(theta)},to:{x:0,y:0,id:p.id},
      id:degrees,hullDamage:22,time:at},1271+degrees,p.id)
  }
  return {e,p,b,hit,order:(role='engineering')=>e.act(role,{type:'serviceGlass'}).ok}
}
function screen(game,time,preset) {
  const c=screenConfig({preset}),l=screenLayout(c,16/9)
  const local=localDamage(c,game,time)
  return {state:inspectionAt(game,time,l,c,local),local,l,c}
}

test('a manual glass order relays the original fractures, one powered weld at a time per ship',t=>{
  const {e,p,b,hit,order}=dock(t)
  assert.equal(order(),false)
  for(const angle of [239,270,301,89,0,185])hit(angle)
  const hull=p.hull
  assert.equal(order('helm'),false)
  assert.equal(order('comms'),true)
  assert.equal(order(),false)
  const g=visualGame(e.state,p,b)
  const panes=['port1','port2','port3','aft1','starboard2','forward2'].map(key=>g.damageZones[key])
  assert.equal(panes.length,Object.keys(g.damageZones).length)
  for(const [i,z] of panes.entries()){
    assert.equal(z.serviceAt,e.state.time)
    if(i)assert.ok(z.healingAt>panes[i-1].healingAt+glassRepairTime)
    const time=z.healingAt+glassRepairTime*.5
    assert.equal(glassOrder(p,b,time).count,panes.length-i)
    assert.ok(Math.abs(remainingGlass(z,time)-z.glassBase*.5)<1e-10)
    const front=inspectionAt(g,time)
    if(i===5)assert.equal(front.kind,'repair')
    else assert.equal(front,undefined)
    for(const preset of ['port-triple','port-long','port-1','port-2','port-3','aft-pair','starboard-triple']){
      const {state,local,l,c}=screen(g,time,preset)
      const target=local.zones.find(v=>v.seed===z.seed)
      assert.deepEqual(inspectionAt(g,time,l,c),state)
      if(!target){assert.equal(state,undefined);continue}
      const {x,y,p:pane}=fracturePoint(target,l.ports)
      assert.equal(state.kind,'repair')
      assert.equal(state.power,1)
      assert.ok(Math.hypot(state.tx*l.width-x,state.ty*l.height-y)<.14*Math.min(pane.h,pane.w))
    }
  }
  assert.equal(glassOrder(p,b,panes.at(-1).healingAt+glassRepairTime),undefined)
  assert.equal(p.hull,hull)
  assert.ok(panes.every(z=>z.damage===22))
})

test('launch interrupts the active weld, preserves progress, and leaves later panes untouched',t=>{
  const {e,p,b,hit,order}=dock(t)
  hit(301)
  hit(270)
  order()
  const {port1,port2}=b.damageZones
  const time=port1.healingAt+glassRepairTime/2
  const half=remainingGlass(port1,time),full=port2.glassBase
  p.berth.phase='launch'
  leaveGlassService(p,b,time)
  assert.equal(order(),false)
  assert.equal(remainingGlass(port1,300),half)
  assert.equal(remainingGlass(port2,300),full)
  assert.equal(port2.serviceAt,undefined)
  p.berth.phase='parked'
  e.state.time=time+20
  assert.equal(order(),true)
  assert.equal(port1.glassBase,half)
  hit(301,e.state.time+.2)
  assert.equal(b.damageZones.port1.serviceAt,undefined)
  assert.ok(remainingGlass(b.damageZones.port1,300)>half)
  assert.equal(remainingGlass(b.damageZones.port2,300),0)
})

test('glass service respects mission opt-outs, inactive crews and loss of the berth',t=>{
  const {p,b,hit,order,e}=dock(t)
  hit(97)
  const saved=p.berth.crew.robots
  p.berth.crew.robots=[]
  assert.equal(order(),false)
  p.berth.crew.robots=saved
  p.glassRepair=0
  assert.equal(order(),false)
  p.glassRepair=.1
  assert.equal(order(),true)
  p.hull=0
  leaveGlassService(p,b,e.state.time)
  assert.equal(b.damageZones.starboard2.serviceAt,undefined)
  assert.equal(order(),false)
})

test('the same inspection can be sought across front and side displays, and some visits stay quiet',t=>{
  const {e,p,b}=dock(t)
  const g=visualGame(e.state,p,b),pass=g.player.berth,route=inspectionRoute(pass)
  const a=inspectionAt(g,route.at+3)
  assert.ok(a?.power>0)
  assert.equal(inspectionAt({...g,calibration:'grid'},route.at+3),undefined)
  const t1=route.at+6.79+3.7
  const bank=screen(g,t1,route.sign<0?'port-triple':'starboard-triple')
  assert.equal(bank.state.seed,a.seed)
  assert.equal(bank.state.kind,a.kind)
  assert.deepEqual(inspectionAt(g,route.at+3),a)
  const keys=new Set()
  for(let seed=1;seed<=600;seed++){
    const r=inspectionRoute({...pass,crew:{...pass.crew,seed}})
    keys.add(r?r.kind+r.pattern:'quiet')
  }
  assert.equal(keys.size,9)
  assert.equal(inspectionRoute({...pass,crew:{...pass.crew,robots:[]}}),undefined)
  assert.equal(inspectionRoute({...pass,phase:'launch'}),undefined)
})
