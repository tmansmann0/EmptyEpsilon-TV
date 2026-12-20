import { createPerformance } from '../space/cast/stage.js'
import { decodePortrait } from '../portraits.js'
import { speechLevel, articulation, neutralPose, emotions, Performance } from '../performance.js'
import { Radio } from '../radio.js'
import { remoteImpact } from '../signal.js'

const $=id=>document.getElementById(id)
const cast={
  voss:{color:'#ffb96f',voice:'A controlled, low ultimatum. Watch for a tightening brow and a brief flare of the gills.',
    brief:'Keep the head wedge narrow between three amber fins on each side. The split brow, white eye stripe and heavy gold pauldron carry the silhouette. Anchor his gaze to the ship in front of him.',
    palette:['#292954','#535492','#111114','#744818','#E1802E']},
  nera:{color:'#77daba',voice:'An urgent warning. Her eyes move before her head as she checks the cockpit.',
    brief:'A forked crest, pale temple marks and translucent mint cheek fins distinguish the pilot from the marshal. The planes of her face are cooler than the copper harness. Keep the headset clear of the mouth.',
    palette:['#2C4F5B','#5F7F8A','#96B7A6','#6A331E','#BACDDD']},
  sela:{color:'#efa39a',voice:'A measured plea from a rescue station. The brows lift on the appeal for help.',
    brief:'Retain angular cheekbones, age lines, the silver forelock and the weight of the braid. Warm jacket shapes and a copper scarf separate her from the blue storm and black window ribs.',
    palette:['#724739','#806D6A','#5F2724','#243656','#2A436C']}
}
const shapes=[{}, {jaw:.56,round:.93}, {jaw:.93,teeth:.82,browRaise:.4}, {jaw:.27,wide:.95,teeth:1,squint:.19}]
let character,frames,rig,face,token,take=null,mouth=0,level=0,shape,dirty=true,frameTime=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const radio=new Radio(()=>{},message=>$('message').textContent=message,(samples,bins,rate)=>{
  level=speechLevel(samples)
  shape=articulation(bins,rate)
})
const choose=(attribute,key)=>{
  for(const b of document.querySelectorAll('button[data-'+attribute+']')) b.setAttribute('aria-pressed',String(b.dataset[attribute]===String(key)))
}
function controls(){
  const empty=$('stage').dataset.mode==='set'
  $('play').classList.toggle('playing',take?.type==='voice')
  $('play').textContent=take?.type==='voice'?'Stop voice':'Play voice'
  $('impact').textContent=take?.type==='impact'?'Stop hit':'Impact'
  $('listen').setAttribute('aria-pressed',String(take?.type==='listen'))
  $('listen').textContent=empty ? (take?.type==='listen'?'Stop lights':'Set lights') :
    take?.type==='listen'?'Stop pose':'Listening pose'
  $('direction').textContent=empty ? 'Preview the set lighting and instruments. Reduce motion keeps the lamps steady.' :
    take?.type==='impact' ?
    'A torpedo hits the ship. Watch the eyes and shoulders as the officer recovers.' :
    take?.type==='listen' ? 'The channel stays open in silence. Watch the breathing, gaze and blinks.' :
    cast[character].voice+' Synthetic voice.'
}
function stop(){
  radio.silence()
  radio.effects?.stop()
  level=0
  shape=null
  take=null
  dirty=true
  controls()
}
function reset(){
  stop()
  $('yaw').value=0
  $('angle').value='0°'
  $('emotion').value='neutral'
  mouth=0
  choose('pose',0)
  face=new Performance(character)
}
function mode(value){
  $('stage').dataset.mode=value
  choose('mode',value)
  if(value==='set' || value==='reference')stop()
  else controls()
  dirty=true
}
async function load(id){
  const current=token={}
  character=id
  location.hash=id
  choose('id',id)
  reset()
  $('message').textContent='Loading character…'
  $('play').disabled=$('impact').disabled=$('listen').disabled=true
  rig?.dispose()
  rig=null
  const {color,voice,brief,palette}=cast[id]
  document.documentElement.style.setProperty('--accent',color)
  $('direction').textContent=voice+' Synthetic voice.'
  $('brief').textContent=brief
  $('palette').replaceChildren(...palette.map(hex=>{
    const s=document.createElement('span')
    s.style.borderColor=hex
    s.textContent=hex
    return s
  }))
  try {
    const source=(await decodePortrait('../client/assets/portraits/'+id+'.gif')).map(frame=>frame.image)
    if(current!==token)return
    frames=source
    const next=await createPerformance(id,frames)
    if(current!==token){next.dispose();return}
    rig=next
    $('play').disabled=$('impact').disabled=$('listen').disabled=false
    $('message').textContent=''
    dirty=true
  } catch (error) {
    if(current!==token)return
    console.warn(error)
    $('message').textContent='3D preview unavailable. Check WebGL and the character files.'
  }
}

async function play(type){
  const was=take?.type
  stop()
  if(was===type)return
  if(type!=='listen' || $('stage').dataset.mode!=='set')mode('model')
  const hail={id:'contact',session:1,onScreen:true}
  if(type==='impact') hail.impact={id:19,time:0,weapon:'torpedo',from:{x:5,y:4},to:{id:hail.id,x:0,y:0},
    heading:0,damage:27,hullDamage:22,absorbed:5}
  const current=take={type,hail,start:performance.now()}
  face=new Performance(character)
  mouth=0
  choose('pose',0)
  controls()
  if(type==='listen')return
  radio.unlock()
  try {
    if(hail.impact)radio.effects.play(hail.impact)
    await radio.play({type:'clip',url:'../client/assets/voice/'+character+(hail.impact?'-other':'')+'.mp3'})
    if(current!==take)return
    for (const node of radio.playing) node.addEventListener('ended',()=>{
      if(current!==take || radio.playing.size)return
      level=0
      shape=null
      take.type='listen'
      controls()
    })
  } catch {
    if(current!==take)return
    stop()
    $('message').textContent='Voice preview could not play.'
  }
}

function render(time){
  requestAnimationFrame(render)
  if(!rig || (!dirty && (!take || time-frameTime<32)))return
  const mood=$('emotion').value
  const directed=mood!=='neutral' ? {emotion:mood,intensity:.95,until:Infinity} : null
  let pose,hit=null,clock=-1
  if(take) {
    const elapsed=Math.max(0,(time-take.start)*.001)
    if (!reduced.matches) clock=elapsed
    const hail=take.hail
    hail.performance=directed
    hit=remoteImpact({hail},elapsed,reduced.matches)
    pose={...face.step(time,level,shape,hail,elapsed,reduced.matches,hit)}
  } else {
    const idle=new Performance(character)
    pose=directed ? {...idle.step(0,0,null,{performance:directed},0,false,null,true)} : neutralPose()
    Object.assign(pose,shapes[mouth])
  }
  pose.yaw=Math.min(.31,Math.max(-.31,pose.yaw+Number($('yaw').value)*Math.PI/180))
  const stats=rig.renderPose($('model'),pose,$('stage').dataset.mode==='set',hit,clock)
  if(dirty){
    $('reference').getContext('2d').putImageData(frames[mouth],0,0)
    $('count').textContent=stats.triangles.toLocaleString('en-US')+' triangles · '+stats.calls+' draw calls'
  }
  frameTime=time
  dirty=false
}
for(const value of emotions) $('emotion').add(new Option(value[0].toUpperCase()+value.slice(1),value))
for(const b of document.querySelectorAll('[data-id]')){
  const id=b.dataset.id
  const thumb=b.querySelector('canvas')
  decodePortrait('../client/assets/portraits/'+id+'.gif').then(async list=>{
    const bitmap=await createImageBitmap(list[0].image)
    thumb.getContext('2d').drawImage(bitmap,209,16,414,357,0,0,160,138)
    bitmap.close()
  }).catch(()=>{})
  b.onclick=()=>load(id)
}
for(const b of document.querySelectorAll('button[data-mode]')) b.onclick=()=>mode(b.dataset.mode)
for(const b of document.querySelectorAll('button[data-pose]')) b.onclick=()=>{
  stop()
  if($('stage').dataset.mode==='set')mode('model')
  mouth=Number(b.dataset.pose)
  choose('pose',mouth)
}
$('wipe').oninput=e=>$('stage').style.setProperty('--cut',e.target.value+'%')
$('reset').onclick=()=>{reset();mode('model')}
$('play').onclick=()=>play('voice')
$('impact').onclick=()=>play('impact')
$('listen').onclick=()=>play('listen')
$('yaw').oninput=e=>{
  if(['reference','set'].includes($('stage').dataset.mode))mode('model')
  $('angle').value=e.target.value+'°'
  dirty=true
}
$('emotion').onchange=()=>{
  if(['reference','set'].includes($('stage').dataset.mode))mode('model')
  dirty=true
}
function readHash(){
  const id=location.hash.slice(1)
  if(Object.hasOwn(cast,id) && character!==id)load(id)
}
window.addEventListener('hashchange',readHash)
readHash()
if(!character)load('voss')
requestAnimationFrame(render)
