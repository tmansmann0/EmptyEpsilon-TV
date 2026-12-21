import test from 'node:test'
import assert from 'node:assert/strict'
import {renderReadout,renderStats} from '../client/space/render-stats.js'

const state=(time=0,view='front')=>({tv:true,status:'running',game:{time,view}})
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00001,`${a} != ${b}`)
function active() {
  const stats=renderStats()
  stats.update(0,state())
  stats.device(0,'webgl',1920,1080)
  return stats
}

test('renderer counts draws, not animation requests or repeated settings packets',()=>{
  const stats=active()
  for(let i=0;i<=480;i++) {
    const ms=i*1000/60
    stats.update(ms,state(Math.floor(i/6)*.05))
    // First half at 60, second half drawing 5 frames per second.
    if(i<=240||i%12===0)stats.drawn(ms)
    if(i===30)assert.equal(stats.read(ms).reason,'warming')
    if(i===240)near(stats.read(ms).fps,60)
  }
  const result=stats.read(8000)
  near(result.fps,5)
  near(result.p95,200)
  near(result.updates,10)
  near(result.speed,.5)
  assert.equal(result.reason,null)
  assert.deepEqual([result.width,result.height],[1920,1080])
  const idle=stats.read(12500)
  assert.equal(idle.fps,0)
  assert.equal(idle.p95,null)
  assert.equal(idle.speed,0)
})

test('frame p95 uses the nearest rank and excludes a lone outlier among twenty intervals',()=>{
  for(const late of [1,2]) {
    const stats=active()
    let ms=0
    stats.drawn(ms)
    for(let i=0;i<20;i++) {
      ms+=i<late?150:50
      stats.drawn(ms)
    }
    near(stats.read(ms).p95,late===1?50:150)
  }
})

test('paused and hidden intervals are discarded while radar and hail retain simulation data',()=>{
  const stats=active()
  for(let i=0;i<=20;i++) {
    stats.update(i*100,state(i/10))
    stats.drawn(i*100)
  }
  stats.update(2100,state(2.1,'longRange'))
  assert.equal(stats.read(2100).reason,'radar')
  assert.equal(stats.read(2100).fps,null)
  near(stats.read(2100).speed,1)
  stats.update(2200,{...state(),game:{time:2.2,hail:{onScreen:true}}})
  assert.equal(stats.read(2200).reason,'hail')
  stats.update(2300,{...state(2.3),status:'paused'})
  assert.equal(stats.read(2300).reason,'paused')
  assert.equal(stats.read(2300).speed,null)
  stats.update(3900,state(3.9),true)
  assert.equal(stats.read(3900).reason,'hidden')
  stats.update(10000,state(10))
  assert.equal(stats.read(10000).reason,'warming')
  stats.update(10100,{...state(10),replay:{hold:true}})
  assert.equal(stats.read(10100).reason,'paused')
})

test('renderer changes, rewinds and a missing backend never report stale FPS',()=>{
  const stats=active()
  for(let i=0;i<=30;i++)stats.drawn(i*1000/30)
  near(stats.read(1000).fps,30)
  stats.device(1100,'starting')
  assert.equal(stats.read(1100).reason,'starting')
  stats.device(1200,'webgpu-fsr2',1280,720)
  assert.equal(stats.read(1200).reason,'warming')
  stats.update(1900,state(0),false,true)
  assert.equal(stats.read(2400).fps,null)
  stats.device(2500,'failed')
  assert.equal(stats.read(2500).reason,'failed')
})

test('only the mission TV shows the local readout and the readout never modifies snapshots',()=>{
  const tv=state()
  const before=structuredClone(tv)
  const stats={read:()=>({fps:59.91,p95:18,width:1920,height:1080,backend:'webgl',updates:10,speed:.999})}
  const html=renderReadout(tv,stats)
  for(const text of ['59.9 fps','18.0 ms','1920×1080','WebGL 2','1.00×','10.0 state updates/s'])
    assert.ok(html.includes(text))
  assert.deepEqual(tv,before)
  assert.equal(renderReadout({...tv,tv:false,me:{admin:true}},stats),'')
  assert.equal(renderReadout({...tv,status:'lobby'},stats),'')
  assert.equal(renderReadout({...tv,status:'ended'},stats),'')
  assert.equal(renderReadout({...tv,game:null},stats),'')
})

test('the TV counts active computer ships separately from players, stations and projectiles',()=>{
  const tv=state()
  tv.game.classic=true
  tv.game.objects=[...Array(1000).fill({classicType:'CpuShip'}),{classicType:'SpaceStation'},{classicType:'PlayerSpaceship'}]
  tv.game.projectiles=Array(83).fill({type:'hvli'})
  const html=renderReadout(tv)
  assert.match(html,/1,000 CPU ships/)
  assert.match(html,/83 projectiles in flight/)
  assert.equal(renderReadout({...tv,tv:false}),'')
  tv.game.objects=[{classicType:'CpuShip'}]
  tv.game.projectiles=[]
  assert.match(renderReadout(tv),/1 CPU ship<\/span>/)
  assert.match(renderReadout(tv),/0 projectiles in flight/)
})
