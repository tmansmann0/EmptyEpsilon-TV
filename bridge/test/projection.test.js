import test from 'node:test'
import assert from 'node:assert/strict'
import {projectionKey,projectorPowered,projectionDrive,projectionRect,projectionOptics} from '../client/space/projection.js'
import {screenControls} from '../client/ui/screen-controls.js'

const ship=()=>({view:'front',camera:'bridge',player:{
  name:'Falcon',energy:100,systems:{sensors:{health:100,power:100}}
}})

test('the straight-ahead bridge is the only unprojected bearing',()=>{
  const g=ship()
  for(const camera of ['bridge','chase']) {
    g.camera=camera
    for(const view of ['front','left','right','rear','target']) {
      g.view=view
      assert.equal(projectionKey(g),camera==='bridge'&&view==='front'?'':camera+'/'+view)
    }
    for(const view of ['tactical','longRange','strategic']) {
      g.view=view
      assert.equal(projectionKey(g),view)
    }
  }
  g.view='front'
  delete g.camera
  assert.equal(projectionKey(g,{camera:'chase'}),'chase/front')
  assert.equal(projectionKey(g),'')
  assert.equal(projectionKey(null),'')
})

test('the bow remains clear through blackouts and projection returns to the selected channel',()=>{
  const g=ship(),s=g.player.systems.sensors
  g.view='rear'
  g.hail={onScreen:true}
  assert.equal(projectionKey(g),'hail')
  for (const [device,key] of [[s,'power'],[s,'health'],[g.player,'energy']]) {
    device[key]=0
    assert.equal(projectorPowered(g),false)
    assert.equal(projectionKey(g),'')
    assert.match(screenControls({game:g}),/forward window stays clear/)
    g.hail.onScreen=false
    assert.equal(projectionKey(g),'')
    g.view='tactical'
    assert.equal(projectionKey(g),'')
    device[key]=1
    assert.equal(projectionKey(g),'tactical')
    g.view='rear'
    device[key]=100
    assert.equal(projectionKey(g),'bridge/rear')
    g.hail.onScreen=true
  }
  assert.equal(projectionKey(g),'hail')
})

test('the optical aperture leaves a visible perimeter on all four sides',()=>{
  for(const framed of [true,false]) {
    const r=projectionRect(framed)
    const w=framed?.92:1,h=framed?.835:1
    assert.equal(r.width,w*.8)
    assert.equal(r.height,h*.8)
    assert.equal(r.center,framed?.54:.5)
    assert.ok(r.center+r.height/2<1 && r.center-r.height/2>0)
  }
})

test('the light curtain opens and folds on wall time and stays open during a switch',()=>{
  const motor=projectionDrive()
  const step=(id,ms)=>motor.step(id,ms,false,'curtain')
  assert.equal(step('',0).phase,0)
  assert.equal(step('tactical',20).moving,true)
  for(let ms=40;ms<=500;ms+=20)step('tactical',ms)
  assert.deepEqual(step('tactical',520),{id:'tactical',phase:1,live:true,moving:false})
  const tuning=step('chase/rear',550)
  assert.equal(tuning.phase,1)
  assert.equal(tuning.id,'chase/rear')
  assert.equal(tuning.exchange.from,'tactical')
  assert.equal(step('tactical',570).exchange.from,'chase/rear')
  for(let ms=590;ms<690;ms+=10) {
    const retune=step('chase/rear',ms)
    assert.equal(retune.phase,1)
    assert.equal(retune.exchange.from,'tactical')
  }
  for(let ms=810;ms<=1500;ms+=30)step('chase/rear',ms)
  assert.equal(step('chase/rear',1550).phase,1)
  assert.ok(step('',1600).phase>.5)
  for(let ms=1650;ms<=1900;ms+=50)step('',ms)
  assert.deepEqual(step('',1950),{id:'',phase:0,live:true,moving:false})
})

test('reduced motion, stalls, a closed call and changing hulls do not leave a stale picture',()=>{
  const motor=projectionDrive()
  assert.equal(motor.step('hail',100,true).phase,1)
  const off=motor.step('',1100,false)
  assert.ok(!off.live && off.phase>.5 && off.phase<1)
  motor.reset()
  assert.equal(motor.step('',1150,false).id,'')
  assert.equal(motor.step('tactical',1200,true).phase,1)
  assert.equal(motor.step('',1210,true).phase,0)
})

test('every ready channel cuts on the first frame, with 100 ms of residual light',()=>{
  const sources=['hail','tactical','longRange','strategic','bridge/left','bridge/target','chase/front']
  for (const style of ['lift','curtain','converge','raster']) {
    for (const hz of [24,30,60,120]) {
      const motor=projectionDrive()
      for (const from of sources) for (const to of sources) {
        if (from===to) continue
        motor.step(from,0,true,style)
        let last=1
        for (let i=0;i<.1*hz;i++) {
          const f=motor.step(to,10+i*1000/hz,false,style)
          assert.equal(f.id,to)
          assert.equal(f.exchange.from,from)
          assert.ok(f.live && f.moving && !f.exchange.waiting)
          assert.equal(f.phase,1)
          assert.ok(Math.abs(f.exchange.age-i*10/hz)<1e-9)
          assert.ok(f.exchange.pulse>0 && f.exchange.pulse<last)
          last=f.exchange.pulse
          const optics=projectionOptics(f,style)
          assert.equal(optics.progress,1)
          assert.ok(optics.light>0 && optics.light<=1)
        }
        assert.deepEqual(motor.step(to,110,false,style),{id:to,live:true,moving:false,phase:1})
      }
    }
  }
})

test('rapid changes replace the afterimage immediately with the last displayed signal',()=>{
  const drive=projectionDrive()
  let from='hail'
  drive.step(from,0,true)
  for(const [i,to] of ['tactical','hail','longRange','chase/front','bridge/left','strategic'].entries()) {
    const f=drive.step(to,i*14,false)
    assert.equal(f.id,to)
    assert.equal(f.exchange.from,from)
    assert.equal(f.exchange.age,0)
    assert.equal(f.exchange.waiting,false)
    assert.equal(f.phase,1)
    from=to
  }
  // A suspended TV must not replay a stale flash.
  assert.deepEqual(drive.step(from,2000,false),{id:from,phase:1,live:true,moving:false})
})

test('an afterimage can expire during a window return without disturbing the mask',()=>{
  const drive=projectionDrive(), reference=projectionDrive()
  for(let ms=0;ms<=300;ms+=30) {
    const f=drive.step(ms<270?'tactical':'bridge/rear',ms,false)
    assert.equal(f.phase,reference.step('tactical',ms,false).phase)
  }
  for(let ms=330;ms<=660;ms+=30) {
    const f=drive.step('',ms,false)
    assert.equal(f.phase,reference.step('',ms,false).phase)
    if (ms<370)assert.equal(f.exchange.from,'tactical')
    else assert.equal(f.exchange,undefined)
    // It only rose for 300 ms, so it takes exactly that long to fold.
    assert.equal(f.id,ms<600?'bridge/rear':'')
  }
  drive.step('tactical',910,true)
  assert.ok(drive.step('hail',930,false).exchange)
  assert.deepEqual(drive.step('',970,true),{id:'',phase:0,live:true,moving:false})
  assert.equal(drive.step('bridge/left',990,false).exchange,undefined)
})

test('a waiting caller can be cancelled and a failed video cannot stall the projector',()=>{
  const motor=projectionDrive(id=>id!=='hail')
  motor.step('tactical',0,true)
  motor.step('hail',50,false)
  const next=motor.step('chase/front',100,false)
  assert.equal(next.id,'chase/front')
  assert.equal(next.exchange.from,'tactical')
  assert.equal(next.exchange.waiting,false)
  motor.step('tactical',150,true)
  for (let ms=200;ms<1700;ms+=50) {
    const frame=motor.step('hail',ms,false)
    assert.ok(frame.exchange.waiting)
    assert.equal(frame.exchange.pulse,0)
  }
  assert.equal(motor.step('hail',1700,false).exchange.age,0)
  assert.deepEqual(motor.step('hail',1800,false),{id:'hail',phase:1,live:true,moving:false})
  motor.step('tactical',1850,true)
  assert.ok(motor.step('hail',1900,false).exchange.waiting)
  const close=motor.step('',1950,false)
  assert.ok(close.id==='tactical' && close.phase<1 && !close.exchange)
})
