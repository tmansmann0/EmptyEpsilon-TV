import test from 'node:test'
import assert from 'node:assert/strict'
import {projectionKey,projectorPowered,projectionDrive,projectionRect} from '../client/space/projection.js'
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

test('the light curtain opens and folds on wall time, never cuts between two feeds',()=>{
  const motor=projectionDrive()
  const step=(id,ms)=>motor.step(id,ms,false,'curtain')
  assert.equal(step('',0).phase,0)
  assert.equal(step('tactical',20).moving,true)
  for(let ms=40;ms<=500;ms+=20)step('tactical',ms)
  assert.deepEqual(step('tactical',520),{id:'tactical',phase:1,live:true,moving:false})
  const tuning=step('chase/rear',550)
  assert.ok(tuning.phase>0 && tuning.phase<1 && !tuning.live)
  assert.equal(tuning.id,'tactical')
  assert.ok(step('tactical',570).phase>tuning.phase)
  for(let ms=590;ms<=780;ms+=10) {
    const retune=step('chase/rear',ms)
    if(retune.id==='chase/rear'){
      assert.equal(retune.phase,0)
      break
    }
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
