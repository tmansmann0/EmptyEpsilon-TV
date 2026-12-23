import test from 'node:test'
import assert from 'node:assert/strict'
import {Group, Raycaster, Vector3} from 'three'
import {buildBulkhead,dressFrame} from '../client/space/bulkhead.js'
import {buildConsole} from '../client/space/console.js'
import {bridgeBeacons} from '../client/space/bridge-beacons.js'
import {buildProjectors} from '../client/space/bridge-projectors.js'
import {projectionDrive,projectionOptics} from '../client/space/projection.js'
import {projectionStyles,validProjectionStyle} from '../client/main-screen.js'
import {projectionSetting} from '../client/ui/screen-controls.js'

const styles=Object.keys(projectionStyles)
const at=(style,phase)=>projectionOptics({id:'hail',phase},style)
const domeMs=1000/3
const power=(time,red=false,reduced=false)=>({
  time,alert:red?'red':'green',alertSince:red?1:3,bus:1,alarm:Number(red),flicker:()=>1,reduced
})

test('a single TV preference covers each projection, with a compatible default',()=>{
  const menu=projectionSetting({settings:{}})
  assert.match(menu,/value="lift" selected/)
  for(const style of styles) {
    assert.ok(validProjectionStyle(style))
    assert.match(projectionSetting({settings:{projectionStyle:style}}),new RegExp('value="'+style+'" selected'))
  }
  for(const invalid of ['','__proto__',42,null,['curtain']])assert.equal(validProjectionStyle(invalid),false)
  assert.deepEqual(at(undefined,.4),at('lift',.4))
})

test('the projector styles sequence, settle and clear on the same frame as the feed',()=>{
  const durations=new Set()
  for(const style of styles) {
    const motor=projectionDrive()
    let ms=0
    motor.step('',0,false,style)
    const sample=id=>motor.step(id,ms+=10,false,style)
    let frame=sample('tactical')
    assert.ok(frame.moving && at(style,frame.phase).light>0)
    while(frame.moving && ms<1000) frame=sample('tactical')
    assert.equal(frame.phase,1)
    durations.add(ms)
    const hold=at(style,frame.phase)
    if (style==='lift') {
      assert.equal(hold.middle,0)
      assert.ok(hold.light>0 && hold.light<at(style,.6).light)
    } else assert.ok(hold.middle>0 && hold.middle<at(style,.6).middle)
    assert.equal(hold.middle,hold.top)
    assert.equal(hold.middle,hold.bottom)
    const dim=projectionOptics(frame,style,{brightness:.4,stress:.7})
    assert.ok(dim.light>0 && dim.light<hold.light)
    const closing=sample('')
    assert.ok(!closing.live && closing.moving && projectionOptics(closing,style).light>0)
    while(ms<1600)frame=sample('')
    assert.equal(frame.id,'')
    assert.equal(projectionOptics(frame,style).light,0)
    assert.equal(motor.step('chase/left',1700,true,style).phase,1)
    assert.equal(motor.step('',1710,true,style).phase,0)
  }
  assert.equal(durations.size,styles.length)
  const a=at('curtain',.15),b=at('converge',.15),c=at('raster',.15)
  assert.ok(a.middle>a.top && a.top===a.bottom)
  assert.ok(b.middle===b.top && b.top===b.bottom)
  assert.ok(c.top>c.middle && c.middle>c.bottom)
})

test('the dome lights first, lifts a stationary feed and keeps its beam until the image folds',()=>{
  const drive=projectionDrive()
  const sample=(id,ms)=>projectionOptics(drive.step(id,ms,false))
  assert.equal(sample('',0).light,0)
  const early=sample('hail',domeMs/30)
  assert.ok(early.light>0 && early.spread>0)
  assert.equal(early.progress,0)
  assert.equal(early.exposure,0)
  let last=early
  for(let i=2;i<=30;i++){
    const optics=sample('hail',i*domeMs/30)
    assert.ok(optics.progress>=last.progress && optics.progress<=1)
    if(i===7)assert.ok(optics.spread===1 && optics.progress<.25)
    if(i===15)assert.ok(optics.exposure===1 && Math.abs(optics.progress-.5)<.04)
    last=optics
  }
  assert.equal(last.progress,1)
  assert.ok(last.light>0 && last.flash===0)
  assert.deepEqual(sample('hail',10000),last)
  for(let i=1;i<=30;i++){
    const optics=sample('',10000+i*domeMs/30)
    assert.ok(optics.progress<=last.progress && optics.light<=last.light)
    const opening=at('lift',1-i/30)
    for(const key of ['progress','exposure','spread','settled']) {
      assert.ok(Math.abs(optics[key]-opening[key])<1e-9,`${key} at step ${i}`)
    }
    if(i===24)assert.ok(optics.exposure>0 && optics.progress>0 && optics.light>0)
    if(i===29)assert.ok(!optics.exposure && !optics.progress && optics.light>0)
    last=optics
  }
  assert.equal(last.light,0)
  assert.equal(last.spread,0)
})

test('Dome lift opens and closes in one third of a second across refresh rates',()=>{
  for (const hz of [24,30,50,60,90,120,144]) {
    const motor=projectionDrive()
    motor.step('',0,false)
    for (const [id,start] of [['hail',0],['',domeMs]]) {
      for (let i=1;i*1000/hz<domeMs;i++) {
        const frame=motor.step(id,start+i*1000/hz,false)
        assert.ok(frame.moving && frame.id==='hail',`${hz} Hz, ${start} ms, frame ${i}`)
      }
      const end=motor.step(id,start+domeMs,false)
      assert.equal(end.moving,false,`${hz} Hz, ${start} ms`)
      assert.equal(end.id,id)
      assert.equal(end.phase,id?1:0)
    }
  }
})

test('reversing a lift mid-travel does not jump the image or flash the lamp',()=>{
  const motor=projectionDrive()
  const sample=(id,ms)=>projectionOptics(motor.step(id,ms,false))
  sample('',0)
  for(let ms=20;ms<=240;ms+=20)sample('tactical',ms)
  const turn=sample('tactical',260)
  assert.deepEqual(sample('',260),turn)
  const retreat=sample('',290)
  assert.ok(retreat.progress<turn.progress)
  assert.deepEqual(sample('tactical',290),retreat)
  const rise=sample('tactical',291)
  // At 260 ms the lamp has begun to dim. Reversing keeps that peak
  // while the aperture itself retraces the exact path.
  const expected=projectionOptics({id:'tactical',phase:231/domeMs,peak:260/domeMs},'lift')
  assert.ok(rise.progress>retreat.progress)
  assert.equal(rise.flash,turn.flash)
  for(const key of ['progress','exposure','spread','light']){
    assert.ok(Math.abs(expected[key]-rise[key])<1e-9,key)
  }
  for(let ms=300;ms<=980;ms+=20)sample('tactical',ms)
  assert.deepEqual(sample('tactical',990),at('lift',1))
  assert.ok(sample('',1040).light>0)
  // A blackout bypasses even a partially reversed animation.
  assert.equal(projectionOptics(motor.step('',1041,true)).light,0)
  assert.equal(sample('',1090).light,0)
  assert.equal(motor.step('tactical',1100,true).phase,1)
  motor.reset()
  assert.equal(sample('',2).light,0)
})

test('one dome occupies the lower lip and its moving beam replaces both side banks',()=>{
  const scene=new Group(),shell=buildBulkhead(),desk=buildConsole()
  dressFrame(shell,desk)
  scene.add(shell,desk)
  const lamps=buildProjectors(scene,shell)
  const {mount,enabled,u}=lamps.dome
  const lens=scene.getObjectByName('Dome lens'),beam=scene.getObjectByName('Dome beam')
  const sides=scene.getObjectByName('Side projectors')
  lamps.update(at('lift',0),6)
  scene.updateMatrixWorld(true)
  assert.ok(enabled.value && !beam.visible && !sides.visible)
  assert.equal(mount.center.x,0)
  assert.ok(mount.normal.y>0 && mount.normal.z>0)
  const eye=new Vector3(0,0,18)
  const ray=new Raycaster(eye,u.origin.value.clone().sub(eye).normalize())
  const hit=ray.intersectObject(lens)[0]
  assert.ok(hit && hit.point.distanceTo(u.origin.value)<.002)
  const screenY=.5-hit.point.y*18/(18-hit.point.z)/9
  assert.ok(screenY>.89 && screenY<.91)
  const hold=at('lift',1)
  lamps.update(hold,7)
  assert.ok(beam.visible && u.power.value>0 && u.deploy.value===1)
  assert.equal(beam.material.uniforms.clock.value,7)
  lamps.update(hold,9)
  assert.equal(beam.material.uniforms.clock.value,9)
  lamps.update(at('curtain',1),10)
  assert.ok(!enabled.value && !beam.visible && sides.visible && lamps.cells.value.length()>0)
  lamps.update(hold,0)
  assert.ok(enabled.value && beam.visible && !sides.visible)
  assert.equal(u.clock.value,0)
  lamps.update(at('lift',0),11)
  assert.ok(!beam.visible && u.power.value===0)
})

test('six unobstructed projector lenses follow the angled metalwork, independently of red alert',()=>{
  const set=new Group(),shell=buildBulkhead(),desk=buildConsole()
  dressFrame(shell,desk)
  set.add(shell,desk)
  const pair=bridgeBeacons(set,'low'),lamps=buildProjectors(set,shell)
  lamps.update(at('curtain',0))
  pair.update(power(1.61,true))
  set.updateMatrixWorld(true)
  assert.ok(pair.bulbs.every(b=>b.w>0))
  assert.equal(lamps.cells.value.length(),0)
  const origin=new Vector3(0,0,18)
  const cast=v=>new Raycaster(origin,v.clone().sub(origin).normalize()).intersectObject(set)
  assert.ok(lamps.mount.normal.x<0 && lamps.mount.normal.z>0)
  for (const side of [-1,1]){
    for (const n of [-1,0,1]) {
      const lens=lamps.point.clone()
      lens.y+=n*.715
      lens.x*=side
      assert.equal(cast(lens).find(h=>!h.object.material.transparent)?.object.name,'Projector lenses')
    }
    for(const y of [-2.64,0,3.36]) assert.equal(cast(new Vector3(side*5.88,y,0)).length,0)
  }
  const open=at('raster',.28)
  lamps.update(open)
  assert.deepEqual(lamps.cells.value.toArray(),[open.bottom,open.middle,open.top])
  assert.ok(pair.bulbs.every(b=>b.w>0))
  lamps.update(at('raster',0))
  assert.equal(lamps.cells.value.length(),0)
})

test('both corner reflectors track their beams through run-up and coast after the light fades',()=>{
  const set=new Group(),pair=bridgeBeacons(set,'auto')
  const spots=set.children.filter(m=>m.isSpotLight)
  assert.equal(spots.length,2)
  pair.update(power(0))
  assert.ok(!pair.moving && spots.every(s=>s.intensity===0))
  pair.update(power(1.02,true))
  const start=pair.axes.map(a=>a.clone())
  pair.update(power(1.59,true))
  for (const [i,spot] of spots.entries()){
    assert.ok(spot.intensity>0 && pair.axes[i].distanceTo(start[i])>.2)
    const direction=spot.target.position.clone().sub(spot.position).normalize()
    assert.ok(direction.distanceTo(pair.axes[i])<1e-6)
  }
  pair.update(power(3))
  const cutoff=pair.bulbs[0].w
  pair.update(power(3.9))
  assert.ok(pair.moving && pair.bulbs[0].w>0 && pair.bulbs[0].w<cutoff)
  pair.update(power(5.35))
  assert.ok(pair.moving && pair.bulbs.every(b=>b.w===0))
  pair.update(power(6.5))
  assert.equal(pair.moving,false)
  pair.update(power(8,true,true))
  const still=pair.axes[0].clone()
  pair.update(power(10,true,true))
  assert.ok(!pair.moving && still.equals(pair.axes[0]))
})
