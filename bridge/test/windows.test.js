import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Engine} from '../server/engine.js'
import {screenConfig,screenLayout,screenCamera,screenPresets} from '../client/screens.js'
import {damageLocation,impactBearing,markHull,mendHull,remainingGlass,glassRepairTime,panelRepairTime} from '../client/damage-zones.js'
import {shieldCue} from '../client/space/shield.js'
import {displayGame,localDamage,panelDamage} from '../client/space/windows/state.js'
import {bayMotion} from '../client/space/windows/failures.js'
import {buildFixtures} from '../client/space/windows/fixtures.js'
import {beaconDrive,calibrationClock} from '../client/space/windows/beacon-drive.js'
import {buildCabin} from '../client/space/windows/cabin.js'
import {buildMask,buildGlass} from '../client/space/windows/glass.js'
import {shatter} from '../client/space/windows/fracture.js'
import {sceneLights} from '../client/space/windows/lighting.js'
import {klaxonPeriod} from '../client/signal.js'

const close=(actual,expected,tolerance=1e-7)=>assert.ok(Math.abs(actual-expected)<tolerance,actual+' vs '+expected)
const standard=screenConfig()
const calibration=(test,age,config=standard,game)=>displayGame({game,screen:{config,test}},age)
const at=(game,c=standard,time=game.time)=>localDamage(c,game,time)
function impact(bearing=90,amount=19,id=1,heading=0,time=0) {
  const a=(heading+bearing)*Math.PI/180
  return {type:'impact',time,id,heading,weapon:'torpedo',hullDamage:amount,absorbed:0,
    to:{x:1,y:-2,id:'player'},from:{id:'test',x:1+20*Math.sin(a),y:-2+20*Math.cos(a)}}
}

test('presets fit the receiver and pin the hanging mount to the ceiling, independent of lamp count',()=>{
  assert.ok(screenPresets.length>=20)
  assert.equal(new Set(screenPresets.map(p=>p.id)).size,screenPresets.length)
  for(const {id:preset} of screenPresets)for(const aspect of [16/9,4/3,9/16]) {
    const c=screenConfig({preset})
    assert.deepEqual(screenConfig(c),c)
    const layout=screenLayout(c,aspect)
    assert.equal(layout.ports.length,c.mode==='view'?0:c.count)
    for(const p of layout.ports){
      assert.ok(Math.abs(p.x)+p.w/2<=layout.width/2,preset)
      assert.ok(Math.abs(p.y)+p.h/2<=layout.height/2,preset)
    }
    for(const mount of ['ceiling','wall'])for(const beacon of ['single','pair']){
      const {width,height,beacons,lamps}=screenLayout({...c,mount,beacon,lamp:true},aspect)
      if(c.mode==='view'){assert.equal(beacons.length+lamps.length,0);continue}
      assert.equal(beacons.length,beacon==='pair'?2:1)
      for(const b of beacons) {
        assert.equal(b.mount,mount)
        if(mount==='ceiling')close(b.y+b.h*.5,height*.5)
        else assert.ok(b.y+b.h*.5<height*.5)
        assert.ok(Math.abs(b.x)+b.w/2<=width/2)
        for(const l of lamps)assert.ok(Math.abs(b.x-l.x)>(b.w+l.w)/2,preset+' overlaps a strip')
      }
    }
  }
  assert.equal(screenConfig({mount:'elsewhere'}).mount,'ceiling')
  const c=screenConfig({glass:-5,crackVisibility:9999,refraction:-Infinity})
  assert.deepEqual([c.glass,c.crackVisibility,c.refraction],[0,200,100])
  assert.equal(screenConfig({preset:'aft-pair'}).mount,'wall')
})

test('off-axis single screens sample the same physical section of sky as their bank',()=>{
  for(const aspect of [16/9,4/3,9/16])for(const [side,bank] of [
    ['port','port-triple'],['starboard','starboard-triple'],['aft','aft-pair']
  ]){
    const {width,height,ports}=screenLayout({preset:bank},aspect)
    const view=screenCamera({preset:bank},aspect)
    for (const p of ports){
      const slot={preset:side+'-'+p.slot}
      const {yaw,vertical,crop}=screenCamera(slot,aspect)
      const [q]=screenLayout(slot,aspect).ports
      close(yaw,view.yaw)
      close(vertical,view.vertical)
      for(const step of [-.5,0,.5]){
        close(crop.left+crop.ratio*(.5+(q.x+step*q.w)/width),.5+(p.x+step*p.w)/width)
        close(crop.top+crop.ratio*(.5-(q.y+step*q.h)/height),.5-(p.y+step*p.h)/height)
      }
    }
  }
})

test('recorded impact heading selects one of eleven compartments and survives turns',()=>{
  const game=new Engine().state
  for(const [center,side] of [[0,'forward'],[90,'starboard'],[180,'aft'],[270,'port']]){
    const count=side==='aft'?2:3
    for(let i=0;i<count;i++) {
      const local=center-45+(i+.5)*90/count
      const event=impact(local,12,1,292)
      const slot=['port','aft'].includes(side)?count-i:i+1
      assert.equal(damageLocation(impactBearing(event)).key,side+slot)
      game.damageZones={}
      game.events=[event]
      markHull(game,event,123)
      game.player.heading=137
      for(let index=1;index<=count;index++){
        const c=screenConfig({side,count:1,slot:index})
        const seen=at(game,c)
        assert.equal(seen.zones.length,index===slot?1:0)
        assert.equal(seen.impacts.length,index===slot?1:0)
        if(index===slot)close(seen.zones[0].x,.5)
      }
      game.events=[]
      assert.equal(at(game,screenConfig({side}),5000).zones[0].seed,123)
    }
  }
})

test('a shield deflection never cracks glass, and a hull-only hit never shimmers',()=>{
  const engine=new Engine(),g=engine.state,p=g.player
  p.shieldsUp=true
  const origin={id:'enemy',x:9,y:0}
  engine.damage('player',12,'enemy','torpedo',origin)
  assert.equal(at(g).zones.length,0)
  assert.equal(shieldCue(g,.14).kind,0)
  close(shieldCue(g,.14,false,90).x,0)
  assert.equal(shieldCue(g,1.5),null)
  for(const blocked of [{hail:{onScreen:true}},{view:'tactical'}]) {
    assert.equal(shieldCue({...g,...blocked},.14),null)
    assert.equal(shieldCue({...g,...blocked},.14,false,0).kind,0)
  }
  assert.equal(shieldCue(g,.14,true),null)
  p.shieldsUp=false
  engine.damage('player',10,'enemy','torpedo',origin)
  assert.equal(at(g).zones.length,1)
  assert.equal(shieldCue(g,.14),null)
  p.shieldChangedAt=1
  assert.equal(shieldCue(g,1.38).kind,2)
  p.shieldsUp=true
  assert.equal(shieldCue(g,1.38).kind,1)
  p.systems.shields.power=25
  p.shieldStrainAt=3
  assert.equal(shieldCue(g,3.28).kind,3)
  p.shields=14
  assert.equal(shieldCue(g,3.28).kind,4)
  assert.equal(shieldCue(g,7),null)
})

test('standard repairs restore breakers and draw in only the tips of the glass, once',()=>{
  const e=new Engine(),g=e.state
  e.damage('player',20,'enemy','beam',{id:'enemy',x:10,y:0})
  const initial=g.damageZones.starboard2
  const {seed}=initial
  const radius=remainingGlass(initial,0)
  assert.ok(Number.isInteger(seed))
  e.adjustAI({id:'player',hull:90})
  close(initial.damage,10)
  close(remainingGlass(initial,0),radius)
  g.time=5
  e.adjustAI({id:'player',hull:100})
  const repair=at(g).zones[0]
  assert.equal(repair.damage,0)
  assert.equal(repair.glassDamage,20)
  assert.equal(panelDamage([repair],1,3).elapsed,0)
  assert.equal(panelDamage(at(g,standard,9).zones,1,3),null)
  close(remainingGlass(repair,10),radius*.9)
  for(let i=0;i<100;i++)mendHull(g,10+i)
  close(remainingGlass(g.damageZones.starboard2,200),radius*.9)
  markHull(g,impact(96,10,4,0,25),888)
  const next=g.damageZones.starboard2
  assert.equal(next.seed,seed)
  close(next.bearing,90)
  close(next.previousRadius,radius*.9)
  assert.ok(remainingGlass(next,25)>radius)
  assert.equal(next.damage,10)
  assert.equal(next.glassDamage,30)
})

test('self-healing glass fuses only on equipped ships and a later breach gets a new pattern',()=>{
  for(const [glassRepair,fraction] of [[0,1],[1,0],[.3,.7]]){
    const g=new Engine({glassRepair}).state
    markHull(g,impact(),429)
    const z=g.damageZones.starboard2
    const radius=remainingGlass(z,0)
    mendHull(g,6)
    close(remainingGlass(z,6+glassRepairTime/2),radius*(1+fraction)/2)
    close(remainingGlass(z,55),radius*fraction)
    assert.equal(at(g,standard,55).zones.length,glassRepair===1?0:1)
    markHull(g,impact(93,11,4,0,57),937)
    assert.equal(g.damageZones.starboard2.seed,glassRepair===1?937:429)
  }
})

test('an isolated damage rehearsal works even after a live shield cycle and can replay glass repair',()=>{
  const g=new Engine().state
  Object.assign(g.player,{shieldChangedAt:456,shieldStrainAt:417,hull:9,energy:3})
  g.time=500
  const saved=structuredClone(g)
  const initial=calibration('damage',1.32,standard,g)
  assert.equal(shieldCue(initial,initial.time).kind,0)
  const strike=calibration('damage',3.42,standard,g)
  assert.equal(at(strike).zones.length,1)
  const damaged=calibration('damage',13.2,standard,g)
  const fixed=calibration('damage',19.5,standard,g)
  assert.equal(fixed.player.hull,100)
  assert.equal(at(fixed).zones.length,3)
  assert.equal(at(fixed).zones[0].seed,at(damaged).zones[0].seed)
  const demo=calibration('repair',8.5,standard,g)
  assert.equal(at(demo).zones.length,0)
  assert.deepEqual(g,saved)
})

test('breaker trips locally, spreads only with severe damage, reconnects and closes before fading',()=>{
  const g=new Engine().state
  markHull(g,impact(90,16))
  const panel=(index,time)=>panelDamage(at(g,standard,time).zones,index,3)
  assert.equal(panel(0,2),null)
  assert.equal(bayMotion(panel(1,0)).open,0)
  assert.ok(bayMotion(panel(1,.4)).open>=1)
  markHull(g,impact(90,18,2,0,3))
  assert.equal(panel(1,3).age,Infinity)
  assert.ok(panel(0,3))
  mendHull(g,4)
  assert.equal(bayMotion(panel(1,5.42)).reconnect,1)
  assert.equal(bayMotion(panel(1,5.42)).open,1)
  assert.ok(bayMotion(panel(1,5.91)).open<.5)
  assert.equal(bayMotion(panel(1,6.87)).cooling,1)
  assert.ok(bayMotion(panel(1,6.87)).projectionFade<1)
  assert.equal(bayMotion(panel(1,5),true).projectionFade,0)
  assert.equal(panel(1,4+panelRepairTime+.1),null)
})

test('both reflectors and their spotlights complete a physical turn and hold still on reduced motion',()=>{
  for(const mount of ['wall','ceiling']) {
    const layout=screenLayout({mount})
    const fixtures=buildFixtures({...layout,mode:'rim',quality:'low'})
    const [light]=fixtures.alerts
    const {beam,axis}=light
    assert.ok(beam.isSpotLight)
    const tick=(angle,reduced=false,alert='red')=>fixtures.update({
      time:3+.58+angle*klaxonPeriod/(4*Math.PI),alertSince:3,alert,alarm:1,bus:1,reduced,flicker:()=>1
    })
    const hardware=fixtures.group.children.find(c=>c.isGroup)
    const box=new T.Box3().setFromObject(hardware)
    if(mount==='ceiling'){
      assert.ok(box.max.y>layout.height/2)
      const rim=new T.Box3().setFromObject(buildCabin({...layout,quality:'low',mode:'rim'}))
      assert.ok(box.min.z>rim.max.z)
    }
    const angles=[0,Math.PI/2,Math.PI,3*Math.PI/2,2*Math.PI]
    const expected=mount==='wall'?['y','x','y','x','y']:['z','x','z','x','z']
    const positions=[]
    for(const [i,angle] of angles.entries()){
      tick(angle)
      const direction=beam.target.position.clone().sub(beam.position).normalize()
      assert.ok(beam.intensity>0)
      close(direction.dot(axis),1)
      assert.ok(Math.sign(direction[expected[i]])===[1,1,-1,-1,1][i])
      close(light.source.z,beam.position.z)
      close(light.source.w,beam.intensity)
      close(light.cone.x,direction.x)
      positions.push(direction)
    }
    close(positions[0].distanceTo(positions.at(-1)),0)
    if(mount==='ceiling'){
      tick(Math.PI)
      const t=-beam.position.z/axis.z
      const onWall=beam.position.clone().addScaledVector(axis,t)
      // The rotating beam actually intersects the middle port at its crown.
      close(onWall.x,0)
      assert.ok(onWall.y>1 && onWall.y<2.35)
    }
    tick(.17,true)
    const frozen=axis.clone()
    tick(4,true)
    close(axis.distanceTo(frozen),0)
    tick(1,false,'green')
    assert.equal(beam.intensity,0)
  }
})

test('both mounts dim through the glass, slow down and stay at a different angle after each calibration',()=>{
  for(const mount of ['wall','ceiling']){
    const layout=screenLayout({mount})
    const fixtures=buildFixtures({...layout,mode:'rim',quality:'auto'})
    const lights=sceneLights(new T.Scene(),layout.width)
    const [lamp]=fixtures.alerts
    const mirror=fixtures.group.getObjectByName('Parabolic wall reflector')
    const coil=fixtures.group.getObjectByName('Tungsten filament')
    function frame(age){
      const g=calibration('damage',age)
      const power=lights(g,g.time,standard,false,at(g))
      lamp.beam.shadow.needsUpdate=false
      fixtures.update(power)
      const phase=mirror?-mirror.rotation.z:coil.parent.rotation.y
      close(lamp.source.w,lamp.beam.intensity)
      close(lamp.cone.x,lamp.axis.x)
      assert.equal(lamp.beam.shadow.needsUpdate,lamp.drive>0)
      assert.equal(lamp.glow.r>0,lamp.drive>0)
      return {phase,drive:lamp.drive,alarm:power.alarm}
    }
    const lit=frame(14.69)
    const cut=frame(14.7)
    close(cut.drive,lit.drive)
    close(cut.phase-lit.phase,.01*4*Math.PI/klaxonPeriod)
    let previous=cut,step=Infinity
    for(const t of [15.2,15.7,16.2,16.7,17.2]){
      const next=frame(t)
      const angle=next.phase-previous.phase
      assert.ok(angle>0 && angle<step)
      assert.ok(next.drive<previous.drive && next.alarm<previous.alarm)
      assert.deepEqual(frame(t),next) // paused
      previous=next
      step=angle
    }
    assert.equal(previous.drive,0)
    const parked=frame(18.5)
    assert.ok(parked.phase>previous.phase)
    assert.deepEqual(frame(0),parked)
    frame(13)
    frame(14.7)
    assert.ok(Math.abs(Math.sin(frame(19).phase)-Math.sin(parked.phase))>.1)
  }
})

test('cutoff between frames and a mid-coast restart preserve position, momentum and filament heat',()=>{
  function run(step){
    const motor=beaconDrive(0)
    const read=(time,alert,alertSince)=>({...motor({time,alert,alertSince,alarm:1,bus:1,flicker:()=>1})})
    for(let t=4;t<6;t+=step)read(t,'red',4)
    for(let t=6+step;t<7;t+=step)read(t,'yellow',6)
    const before=read(6.999,'yellow',6)
    const coast=read(7,'yellow',6)
    const restart=read(7,'red',7)
    assert.deepEqual(coast,restart)
    const warm=read(7.001,'red',7)
    assert.ok(warm.drive>coast.drive && warm.drive<1)
    close(warm.phase-restart.phase,coast.phase-before.phase,.00001)
    assert.equal(read(7.5,'red',7).drive,1)
    return read(12,'green',8)
  }
  assert.deepEqual(run(1/24),run(1/60))
})

test('ending the Alert test lets the lamp coast in a paused lobby and restarting it catches the spinning motor',()=>{
  const clock=calibrationClock(),motor=beaconDrive(0)
  const lights=sceneLights(new T.Scene(),16)
  function frame(test,age,dt){
    const game=calibration(test,age)
    const timer=clock(test==='alert',game,dt,false)
    const power=lights(game,game.time,standard,false,at(game),null,timer)
    if(test==='off')assert.equal(power.time,0)
    return {...motor(power),coasting:!!timer?.coasting}
  }
  const lit=frame('alert',7,.04)
  const dim=frame('off',0,.1)
  assert.ok(dim.coasting && dim.phase>lit.phase && dim.drive>0 && dim.drive<lit.drive)
  const warm=frame('alert',0,0)
  close(warm.phase,dim.phase)
  close(warm.drive,dim.drive)
  frame('alert',1,.04)
  for(let i=0;i<34;i++)frame('off',0,.1)
  const parked=frame('off',0,.1)
  assert.equal(parked.coasting,false)
  assert.equal(parked.drive,0)
  assert.deepEqual(frame('off',0,.1),parked)
})

test('switching off flicker leaves motion enabled and does not leak light past the projection mask',()=>{
  const g=calibration('alert',.2)
  const layout=screenLayout(standard)
  const scene=new T.Scene()
  const illuminate=sceneLights(scene,layout.width)
  const power=illuminate(g,g.time,{...standard,flicker:false},false,at(g),null)
  assert.equal(power.reduced,false)
  assert.equal(power.flicker(1),1)
  const fixtures=buildFixtures({...layout,mode:'deep',quality:'low'})
  const bloom=fixtures.group.getObjectByName('Fixture bloom').material
  assert.equal(bloom.stencilFunc,T.EqualStencilFunc)
  assert.equal(bloom.stencilFuncMask,0x80)
  for(const mode of ['rim','deep','recess']) {
    const cabin=buildCabin({...layout,mode,quality:'low'})
    assert.ok(cabin.children.length)
    for(const mesh of cabin.children) {
      assert.equal(mesh.material.stencilFunc,T.EqualStencilFunc)
      assert.equal(mesh.material.stencilRef,0)
      assert.ok(mesh.geometry.getAttribute('position').array.every(Number.isFinite))
    }
  }
  const mask=buildMask(layout)
  assert.deepEqual(mask.children.map(m=>m.material.stencilRef),[1,2,3,0])
})

test('a pressure pane samples a single live frame and remakes the fracture only when its seed changes',()=>{
  const c=screenConfig({preset:'starboard-triple',glass:85,crackVisibility:115,refraction:137})
  const layout=screenLayout(c)
  const fixtures=buildFixtures({...layout,mode:c.mode,quality:'low'})
  const glass=buildGlass(layout,fixtures)
  const g=calibration('damage',9.8,c)
  const copies=[]
  const renderer={getDrawingBufferSize:v=>v.set(1920,1080),copyFramebufferToTexture:t=>copies.push(t)}
  function render(config=c) {
    glass.update(renderer,config,at(g),{alarm:1,reduced:false})
    return glass.group.getObjectByName('Fracture · starboard2')
  }
  const first=render()
  assert.equal(copies.length,1)
  const uniforms=first.material.uniforms
  assert.equal(uniforms.outside.value,copies[0])
  assert.equal(uniforms.refraction.value,1.37)
  close(uniforms.visibility.value,1.15)
  assert.equal(uniforms.glass.value,.85)
  assert.equal(first.material.stencilRef,2)
  assert.equal(first.material.stencilFunc,T.EqualStencilFunc)
  assert.equal(uniforms.sources.value[0],fixtures.alerts[0].source)
  assert.equal(render(),first)
  assert.equal(copies[0],copies[1])
  const seed=g.damageZones.starboard2.seed
  const repeated=shatter(seed)
  assert.deepEqual(first.geometry.attributes.position.array,repeated.attributes.position.array)
  const {slopes}=first.geometry.attributes
  assert.ok(Math.min(...slopes.array)<-.2 && Math.max(...slopes.array)>.2)
  let disposed=false
  first.geometry.addEventListener('dispose',()=>{disposed=true})
  g.damageZones.starboard2.seed++
  const next=render()
  assert.ok(disposed)
  assert.notDeepEqual(first.geometry.attributes.position.array,next.geometry.attributes.position.array)
  render({...c,glass:0,cracks:false})
  assert.equal(copies.length,3)
  assert.equal(glass.group.visible,false)
  glass.dispose()
})
