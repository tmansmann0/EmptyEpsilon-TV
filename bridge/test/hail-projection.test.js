import test from 'node:test'
import assert from 'node:assert/strict'
import {Texture} from 'three'
import {createTube} from '../client/space/crt.js'
import {projectionRect} from '../client/space/projection.js'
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
