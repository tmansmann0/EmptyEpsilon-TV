import test from 'node:test'
import assert from 'node:assert/strict'
import {Texture,NormalBlending,CustomBlending} from 'three'
import {createTube,feedReady} from '../client/space/crt.js'
import {projectionFeeds} from '../client/space/projection-feeds.js'
import {projectionRect,projectionDrive} from '../client/space/projection.js'
import {tv} from '../client/ui/tv.js'

const caller={id:'station',session:7,name:'Control',onScreen:true,npc:{name:'Operator'}}
const radio={id:caller.id,session:caller.session,onScreen:false}
const settings={frame:true}
const picture=(hail,outgoing)=>tv({tv:true,status:'running',game:{hail,view:'front'},settings},{},outgoing)

function fixture(t) {
  const actor={width:832,height:466,rigShown:true}
  const signal={}
  const nodes={'.channel .actor':actor,'.channel #signal':signal}
  const original=globalThis.document
  globalThis.document={querySelector:selector=>nodes[selector]??null}
  t.after(()=>{
    if (original===undefined) delete globalThis.document
    else globalThis.document=original
  })
  const tube=createTube({})
  const uniforms=tube.mesh.material.uniforms
  const draw=(hail,time=0,phase=1)=>tube.update({hail},{brightness:1,stress:0,fault:0},
    time,false,true,1920,1080,{id:phase?'hail':'',live:!!hail?.onScreen,phase},projectionRect(true))
  return {tube,uniforms,actor,signal,nodes,draw}
}

test('Off Screen keeps the same portrait and live waveform until the mask finishes',t=>{
  const {actor,signal,draw,uniforms,tube}=fixture(t)
  let finished=0
  signal.onProjectionEnd=()=>finished++
  assert.equal(draw(caller),actor)
  assert.equal(picture(radio,signal.projectedHail),picture(caller))
  const {feed,trace,mode}=uniforms
  const video=feed.value,wave=trace.value
  const frame=video.version,sample=wave.version
  actor.frameChanged=signal.frameChanged=true
  assert.equal(draw(radio,1,.64),actor)
  assert.equal(mode.value,1)
  assert.equal(feed.value,video)
  assert.equal(video.version,frame+1)
  assert.equal(wave.version,sample+1)
  // Reversing the wipe doesn't release the source or create a fresh texture.
  assert.equal(draw(caller,1.1,.83),actor)
  assert.equal(feed.value,video)
  assert.equal(trace.value,wave)
  assert.equal(finished,0)
  assert.equal(draw(radio,2,0),null)
  assert.equal(tube.mesh.visible,false)
  assert.equal(signal.projectedHail,null)
  assert.equal(trace.value,null)
  assert.equal(feed.value,null)
  assert.doesNotMatch(picture(radio,signal.projectedHail),/class="channel"/)
  assert.equal(finished,1)
})

test('hanging up during a live close freezes the last presented picture and signal',t=>{
  const {actor,signal,draw,uniforms,nodes}=fixture(t)
  draw(caller)
  draw(radio,1,.8)
  const {feed,trace,mode}=uniforms
  const frame=feed.value.version,sample=trace.value.version
  actor.frameChanged=signal.frameChanged=true
  delete nodes['.channel .actor']
  assert.equal(draw(null,1.1,.6),actor)
  assert.equal(mode.value,1)
  assert.equal(uniforms.t.value,1)
  assert.equal(feed.value.version,frame)
  assert.equal(trace.value.version,sample)
  assert.equal(picture(null,signal.projectedHail),picture(caller))
  // A second call from the same contact, still off screen, cannot take over.
  assert.equal(draw({...radio,session:8},1.2,.3),actor)
  assert.equal(uniforms.t.value,1)
  assert.equal(feed.value.version,frame)
  assert.equal(trace.value.version,sample)
  assert.equal(draw(null,2,0),null)
  assert.equal(signal.gpuUntil,0)
})

test('the 3D rig retains ownership through hang-up and releases exactly once, even on reset',t=>{
  const {actor,signal,draw,uniforms,tube}=fixture(t)
  const target=actor.rigTexture=new Texture()
  let disposed=0,finished=0
  target.addEventListener('dispose',()=>disposed++)
  signal.onProjectionEnd=()=>{finished++;target.dispose()}
  assert.equal(draw(caller),target)
  assert.equal(draw(null,.2,.5),target)
  assert.equal(uniforms.feed.value,target)
  assert.ok(uniforms.linearFeed.value)
  assert.equal(disposed,0)
  tube.reset()
  tube.reset()
  assert.equal(finished,1)
  assert.equal(disposed,1)
  assert.equal(uniforms.feed.value,null)
  assert.equal(signal.projectedHail,null)
  // Starting again without a video never reuses the old render target.
  assert.equal(draw(null,1,.4),null)
  assert.equal(uniforms.mode.value,3)
})

test('the TV can mount the next plot while still holding a departing caller',()=>{
  const markup=(hail,view)=>tv({tv:true,status:'running',game:{hail,view},settings},{},caller)
  for (const view of ['tactical','longRange','strategic']) {
    assert.doesNotMatch(markup(caller,view),/tactical-feed/)
    const html=markup(radio,view)
    assert.match(html,/class="channel"/)
    assert.match(html,new RegExp('id="tactical-feed" data-key="chart-'+view+'"'))
  }
})

function paired(t) {
  const {actor,signal,nodes}=fixture(t)
  const chart=nodes['#tactical-feed']={id:'tactical-feed'}
  const renderer={}
  const feeds=projectionFeeds(renderer)
  const drive=projectionDrive(feedReady)
  const state={brightness:1,stress:0,fault:0}
  const draw=(id,ms,hail,instant=false)=>{
    const frame=drive.step(id,ms,instant)
    const images=feeds.draw({hail},state,settings,ms,ms/1000,false,false,1920,1080,frame,projectionRect(true))
    return {...images,...frame}
  }
  const visible=()=>feeds.meshes.filter(m=>m.visible).map(m=>m.material.uniforms)
  return {feeds,actor,signal,nodes,chart,draw,visible,renderer}
}

test('a live call leaves fading fields above the new chart and can be recalled on the next frame',t=>{
  const {draw,actor,chart,signal,visible,feeds}=paired(t)
  let finished=0
  signal.onProjectionEnd=()=>finished++
  draw('hail',0,caller,true)
  const [original]=visible(), video=original.feed.value, trace=original.trace.value
  const version=video.version
  actor.frameChanged=true
  const f=draw('tactical',60,radio)
  assert.equal(f.source,chart)
  assert.equal(f.outgoing,actor)
  assert.equal(video.version,version+1)
  assert.deepEqual(visible().map(u=>u.change.value.toArray()),[[-1,0],[1,0]])
  assert.deepEqual(feeds.meshes.map(m=>m.material.blending),[CustomBlending,NormalBlending])
  assert.ok(feeds.meshes[0].renderOrder>feeds.meshes[1].renderOrder)
  draw('tactical',120,radio)
  assert.equal(original.change.value.y,.6)
  draw('hail',140,caller)
  assert.deepEqual(visible().map(u=>u.change.value.toArray()),[[1,0],[-1,0]])
  assert.deepEqual(feeds.meshes.map(m=>m.material.blending),[NormalBlending,CustomBlending])
  draw('hail',240,caller)
  assert.deepEqual(visible(),[original])
  assert.equal(original.feed.value,video)
  assert.equal(original.trace.value,trace)
  assert.equal(finished,0)
  for (let ms=290;ms<=690;ms+=50) draw('tactical',ms,null)
  assert.equal(visible().length,1)
  assert.equal(visible()[0].feed.value.image,chart)
  assert.equal(original.trace.value,null)
  assert.equal(finished,1)
  feeds.reset()
  assert.equal(visible().length,0)
  assert.equal(finished,1)
})

test('a slow caller gets the renderer before the signal cuts, without exposing a blank video',t=>{
  const {draw,actor,chart,visible,renderer}=paired(t)
  actor.rigShown=false
  draw('tactical',0,radio,true)
  for (let ms=50;ms<=600;ms+=50) {
    const f=draw('hail',ms,caller)
    assert.ok(f.exchange.waiting)
    assert.equal(f.outgoing,chart)
    assert.equal(visible().length,1)
    assert.equal(visible()[0].change.value.x,0)
  }
  assert.equal(actor.tvRenderer,renderer)
  actor.rigTexture=new Texture()
  const f=draw('hail',650,caller)
  assert.ok(!f.exchange.waiting && f.exchange.age===0)
  assert.equal(f.source,actor.rigTexture)
  assert.equal(visible().length,2)
  for (let ms=700;ms<=750;ms+=50) draw('hail',ms,caller)
  assert.equal(visible().length,1)
  assert.equal(visible()[0].feed.value,actor.rigTexture)
})

test('two radar modes never share a canvas and a blackout releases both pictures',t=>{
  const {draw,nodes,chart,visible,feeds}=paired(t)
  const next={id:'tactical-feed'}
  draw('tactical',0,null,true)
  nodes['#tactical-feed']=next
  const f=draw('strategic',60,null)
  assert.equal(f.source,next)
  assert.equal(f.outgoing,chart)
  assert.equal(visible().length,2)
  draw('',80,null,true)
  assert.equal(visible().length,0)
  for (const mesh of feeds.meshes) assert.equal(mesh.material.uniforms.feed.value,null)
})
