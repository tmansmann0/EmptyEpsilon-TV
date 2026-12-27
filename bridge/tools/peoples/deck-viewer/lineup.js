import * as T from 'three'
import {createDeckActor,walkSpeeds} from '../../../client/space/cast/deck/index.js'
import {runPeriod} from '../../../client/space/cast/deck/stride.js'
import {cuts,fields} from '../../../client/space/cast/deck/proportions.js'
import {base,dressed,comparisons,humans,osari,principals} from './portraits.js'
import {poseFor,addExercises} from './anatomy.js'
import {props} from './props.js'

const $=id=>document.getElementById(id)
const {PI,sin,cos,min,max}=Math
const names=$('names'),canvas=$('scene'),list=$('subjects'),action=$('action')
const slider=$('time'),detail=$('detail'),play=$('play')
const title=x=>x[0].toUpperCase()+x.slice(1)
const wear=(items,outfits)=>items.map((spec,i)=>({...spec,outfit:outfits[i]??outfits[0]}))
const scenes=['idle','greet','panic','relief','negotiate','pose','idle']
const sequence={from:'idle',blend:0}
const faceWidth={human:.346,osari:.458,skandar:.485,kraylor:.43,exuari:.51,ktlitan:.57,arlenian:.56,ghost:.46}
const faceHeight={human:.43,osari:.47,exuari:.46,ktlitan:.57,skandar:.71,ghost:.53,arlenian:.543}
const bridge=[
  {...base[0],seed:938,build:undefined},
  {...base[1],seed:7866,build:undefined},
  {...base[2],seed:45,build:undefined},
  {...base[3],build:undefined}
]
const faceSets=new Set(['looks','dawn','dusk','leads','humans','osari'])
const sets={
  athletic:['Training kit',wear(base,['study'])],
  looks:['Compare looks',comparisons],
  leads:['Featured crew',principals],
  humans:['Human cast',humans],
  osari:['Osari cast',osari],
  dawn:['Dawn',dressed('dawn')],
  dusk:['Dusk',dressed('dusk')],
  watch:['Bridge watch',wear(bridge,['uniform'])],
  apron:['Berth staff',wear([
    {species:'osari',sex:'male',faction:'independent',seed:105167982},
    {species:'human',sex:'female',faction:'navy',seed:31},
    {species:'human',sex:'male',faction:'navy',seed:45},
    {species:'osari',sex:'female',faction:'tide',seed:96}
  ],['uniform'])],
  formal:['Evening clothes',wear(base,['cocktail','evening','formal','formal'])],
  duty:['Duty uniforms',wear(base,['uniform'])],
  range:['Different builds',wear(base.map((c,i)=>{
    const name=['Lean','Full hips','Broad frame','Full middle'][i]
    return {...c,seed:[11,7866,105,603][i],label:name,build:Object.fromEntries(fields.map((k,j)=>[k,cuts[name][j]]))}
  }),['study'])],
  other:['Visiting crews',[
    {species:'kraylor',faction:'kraylor',seed:431},
    {species:'exuari',faction:'exuari',seed:1102},
    {species:'skandar',faction:'independent',seed:202602},
    {species:'ktlitan',faction:'ktlitans',seed:332}
  ]],
  hover:['Hover & glide',[
    {species:'ghost',faction:'ghosts',form:'floating',seed:1},
    {species:'ghost',faction:'ghosts',form:'full',seed:15},
    {species:'arlenian',faction:'arlenians',seed:119}
  ]],
  pair:['Handoff',wear([base[0]],['cocktail'])],
  give:['Handoff · uniform',wear([base[3]],['uniform'])]
}

sets.cast=['All eight species',[sets.watch[1][0],sets.watch[1][3],...sets.other[1],
  sets.hover[1][1],sets.hover[1][2]]]

const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.setScissorTest(true)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.1,42)
scene.background=new T.Color('#223246')
scene.fog=new T.FogExp2(0x223246,.042)
const light=(x,y,z,color,power)=>{
  const l=new T.DirectionalLight(color,power)
  l.position.set(x,y,z)
  scene.add(l)
  return l
}
const key=light(-3.8,4.6,3.2,0xffe8d2,2.33)
key.castShadow=true
key.shadow.mapSize.set(1024,1024)
Object.assign(key.shadow.camera,{left:-2,right:2,top:2.58,bottom:-1.27,near:.1,far:15})
key.shadow.camera.updateProjectionMatrix()
key.shadow.bias=-.00026
key.shadow.normalBias=.004
light(2.3,2.8,-3.2,0x91daff,2.52)
light(3,.7,2.4,0xffebdf,.59)
light(-3,1.2,-3.4,0xf2e1ce,.74)
scene.add(new T.HemisphereLight(0xe7f3ff,0x8497b4,1.30))
const deck=new T.Mesh(new T.PlaneGeometry(42,42),new T.MeshStandardMaterial({color:0x253344,roughness:.87}))
deck.rotation.x=-.5*PI
deck.receiveShadow=true
scene.add(deck)
const marks=new T.GridHelper(12,48,0x496378,0x456278)
marks.material.transparent=true
marks.material.opacity=.315
marks.material.depthWrite=false
marks.position.y=.0012
scene.add(marks)
const lanes=new T.Group(),mat=new T.MeshBasicMaterial({color:0x79c4c7,transparent:true,opacity:.61})
for(let k=-5;k<=4;k++)for(const s of [-1,1]){
  const tick=new T.Mesh(new T.PlaneGeometry(.056,.012),mat)
  tick.rotation.x=-PI/2
  tick.position.set(s*.33,.0015,k*.25)
  lanes.add(tick)
}
scene.add(lanes)
const exchange=new T.Group()
scene.add(exchange)
const staging=props(exchange,camera)
const keys=[{at:0,action:'stroll'},{at:1.5,action:'stroll'},{at:4,action:'walk'},
  {at:5,action:'walk'},{at:7.5,action:'hurry'},{at:9,action:'hurry'},{at:12,action:'stroll'}]
const entries=[]
const textures=new Set()
let dirty=true,previousFrame='',textureVersion=-1
for(const [id,[name]] of Object.entries(sets))list.add(new Option(name,id))
let w,h,nx,ny,pair=false,t=0,angle=.47,tilt=.06,zoom=1,playing=true,started=0,drag
function layout(){
  dirty=true
  const width=canvas.clientWidth,height=canvas.clientHeight
  renderer.setPixelRatio(min(1.75,window.devicePixelRatio))
  renderer.setSize(width,height,false)
  w=width;h=height
  const across=width/height<(entries.length>8?.84:1.31)?2:4
  ny=Math.ceil(entries.length/across)
  nx=Math.ceil(entries.length/ny)
  names.style.setProperty('--cols',nx)
}
function setTime(value){
  t=min(+slider.max,max(0,value))
  slider.value=t
  $('counter').textContent=t.toFixed(2)+' s'
}
function pause(stop){
  playing=!stop
  play.textContent=stop?'Play':'Pause'
  if(playing&&t>=+slider.max)setTime(0)
}
function movement(){
  const mode=action.value
  slider.max=pair?4.13:12
  for(const e of entries){
    if(mode in walkSpeeds||mode==='pace')
      e.plan=e.actor.walkPlan(mode==='pace'?keys:[{at:0,action:mode}])
  }
  setTime(0)
}
function frame(){
  angle=pair?-1.416:detail.value==='face'?.04:action.value==='run'?1.57:.47
  tilt=.06;zoom=1
}
const elbowTarget=new T.Vector3(),focusPoint=new T.Vector3()
addExercises(action)
const studyGroups=action.querySelectorAll('optgroup')
function subjectsDense(){return sets[list.value][1].length>8}
function cast(){
  staging.clear()
  for(const e of entries){
    e.actor.root.removeFromParent()
    e.actor.dispose()
  }
  entries.length=0
  names.replaceChildren()
  names.classList.toggle('compact',subjectsDense())
  textures.clear()
  const subjects=sets[list.value][1]
  pair=subjects.length===1
  const studies=!pair&&subjects.every(s=>s.species==='human'||s.species==='osari')
  for(const group of studyGroups)group.hidden=group.disabled=!studies
  if(!studies&&poseFor[action.value])action.value='idle'
  exchange.visible=pair
  action.disabled=pair
  action.value=pair?'handoff':action.value==='handoff'?'idle':action.value
  for(const spec of subjects){
    const actor=createDeckActor({...spec,role:pair?'handoff':'idle'})
    actor.root.traverse(node=>{if(node.material?.map)textures.add(node.material.map)})
    const {species,stature,sex,seed,form}=actor.root.userData
    const label=spec.label??(species==='ghost'?form:sex)
    const heading=pair?title(species)+' · Transfer':title(species)
    const node=document.createElement('div'),name=document.createElement('strong'),note=document.createElement('span')
    name.textContent=heading
    note.textContent=(label?label+'   /   ':'')+seed
    node.append(name,note);names.append(node)
    actor.root.visible=false
    scene.add(actor.root)
    entries.push({actor,stature,species,heading,caption:note.textContent,head:actor.root.getObjectByName('Head'),
      shinL:actor.root.getObjectByName('Shin.L'),shinR:actor.root.getObjectByName('Shin.R'),
      right:actor.root.getObjectByName('Forearm.R')??actor.root.getObjectByName('Forearm.High.R'),
      left:actor.root.getObjectByName('Forearm.L')??actor.root.getObjectByName('Forearm.High.L')})
    if(pair){
      staging.bind(actor.root)
      staging.prepare(actor,'handoff')
    }
  }
  frame()
  movement()
  layout()
}

function aim(entry,ratio,mode){
  const {species,stature:scale}=entry
  const bug=species==='ktlitan',isTall=['applaud','surrender'].includes(mode)
  const floating=entry.actor.root.userData.form==='floating'
  const long=mode==='run'||mode==='hurry'
  let y=.963,len=2.22,z=0,width=long?1.27:1.034
  if(isTall){len=2.71;y=1.139}
  if(bug){z=-.087;len=2.46;width=1.81+.45*Math.abs(sin(angle))}
  if(species==='skandar')width=1.37
  if(species==='arlenian')width=1.29
  if(floating){len=1.22;y=1.463;width=.84}
  if(poseFor[mode]){
    if(mode==='reach'){y=1.073;len=2.38}
    if(mode==='lunge'||mode==='squat')width=1.31
    if(mode==='rotate'||mode==='balance'||mode==='arch')
      width=max(1.13,1.94*Math.abs(cos(angle))+.54*Math.abs(sin(angle)))
  }
  if(detail.value==='upper'){y=bug?1.129:1.314;len=.82;width=.674}
  if(detail.value==='arms'){y=mode==='run'?1.168:mode==='greet'?1.331:1.036;len=1.07;width=.862}
  if(detail.value==='waist'){y=.937;len=.82;width=.72}
  if(detail.value==='feet'){y=.352;len=.937;width=long?1.26:1.08}
  if(pair){
    z=.568
    y=detail.value==='arms'||detail.value==='upper'?1.29:detail.value==='feet'?.377:1
    len=detail.value==='arms'?.68:detail.value==='upper'?1.18:detail.value==='feet'?.941:2.29
    width=detail.value==='arms'?1.02:1.92
  }
  if(!pair&&mode==='guide'&&detail.value==='all'){
    width=1.86;len=2.6;y=1.17
  }
  // Each subject uses identical framing relative to their own stature.
  // Horizontal clearance keeps feet visible in the side view on a phone.
  const view=pair?max(scale,.94):scale
  let x=0,elev=y*view,depth=z*view
  const elbow=mode==='reach'||(!pair&&sin(angle)>.16)?entry.left:entry.right
  if(detail.value==='knee'){
    const knee=sin(angle)>=0?entry.shinL:entry.shinR
    if(knee){
      knee.getWorldPosition(focusPoint)
      x=focusPoint.x;elev=focusPoint.y;depth=focusPoint.z
      len=.734;width=.596
    }else{len=1.47;elev=.783*view;width=1.32}
  }
  if(detail.value==='elbow'&&elbow){
    elbow.localToWorld(elbowTarget.set(0,-.021,0))
    x=elbowTarget.x;elev=elbowTarget.y;depth=elbowTarget.z
    len=.54;width=.422
  }
  if(detail.value==='face'&&entry.head){
    entry.head.getWorldPosition(focusPoint)
    x=focusPoint.x
    elev=focusPoint.y-(species==='ghost'?0:species==='skandar'?-.019:.017)*scale
    depth=focusPoint.z
    len=faceHeight[species]??.414
    width=faceWidth[species]??.47
    if(subjectsDense()){
      len+=.038
      elev+=.008*scale
    }
  }
  const d=view*max(len,width/ratio)*2.166/zoom
  camera.aspect=ratio
  camera.near=max(.025,d-2.7)
  camera.position.set(x+d*cos(tilt)*sin(angle),elev+d*sin(tilt),depth+d*cos(tilt)*cos(angle))
  camera.lookAt(x,elev,depth)
  camera.updateProjectionMatrix()
  scene.fog.density=.152/max(d,2.8)
}
function draw(){
  const mode=action.value,walk=mode in walkSpeeds||mode==='pace'
  let rate=0,sceneName=''
  if(mode==='acting'){
    const j=Math.floor(t*.5),u=min(1,(t%2)*2.23)
    sceneName=scenes[j]
    sequence.from=scenes[max(0,j-1)]
    sequence.blend=u*u*(3-2*u)
  }
  for(let i=0;i<entries.length;i++){
    const e=entries[i],{actor,stature,species}=e
    const row=Math.floor(i/nx),n=min(nx,entries.length-nx*row)
    const x=Math.round((i%nx)*w/n),y=Math.round((ny-row-1)*h/ny)
    const dx=Math.round((i%nx+1)*w/n)-x,dy=Math.round((ny-row)*h/ny)-y
    if(dx<=0||dy<=0)continue
    actor.root.visible=true
    let travel=0
    if(walk){
      const sample=e.plan.at(t)
      rate=sample.speed
      travel=sample.distance
      actor.update(t,'walk',sample)
    }else if(mode==='run'){
      rate=2.8
      travel=rate*t
      actor.update(t,'run',{cycle:t/runPeriod(stature,species==='ktlitan')})
    }else if(sceneName)actor.update(t,sceneName,sequence)
    else actor.update(t,poseFor[mode]??mode)
    aim(e,dx/dy,mode)
    exchange.visible=pair||mode==='eat'||mode==='pet'
    if(exchange.visible)staging.update(t,mode,species)
    marks.position.z=lanes.position.z=-travel%.25
    lanes.visible=rate>0
    renderer.setViewport(x,y,dx,dy)
    renderer.setScissor(x,y,dx,dy)
    renderer.render(scene,camera)
    actor.root.visible=false
  }
  $('speed').textContent=rate?rate.toFixed(2)+' m/s':sceneName
}
list.onchange=()=>{
  if(faceSets.has(list.value)){
    action.value='idle';detail.value='face';pause(true)
  }
  cast()
}
action.onchange=()=>{movement();frame()}
detail.onchange=()=>{zoom=1;if(detail.value==='face')frame()}
$('reset').onclick=()=>{detail.value='all';frame()}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{
  angle=+b.dataset.view
  tilt=.032
}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,angle,tilt}
}
canvas.onpointermove=e=>{
  if(!drag)return
  angle=drag.angle+(drag.x-e.clientX)*.008
  tilt=min(1.08,max(-.31,drag.tilt+(e.clientY-drag.y)*.006))
}
canvas.onlostpointercapture=()=>{drag=null}
canvas.onwheel=e=>{
  e.preventDefault()
  zoom=max(.62,min(3,zoom*Math.exp(-e.deltaY*.0017)))
}
function step(v){pause(true);setTime(t+v/60)}
$('forward').onclick=()=>step(1)
$('backward').onclick=()=>step(-1)
slider.oninput=()=>{pause(true);setTime(+slider.value)}
play.onclick=()=>pause(playing)
window.addEventListener('keydown',e=>{
  if(e.target.matches('select,input'))return
  if(e.key===','||e.key==='.'){e.preventDefault();step(e.key==='.'?1:-1)}
  if(e.key===' '){e.preventDefault();pause(playing)}
})
new ResizeObserver(layout).observe(canvas)
if(Object.hasOwn(sets,location.hash.slice(1)))list.value=location.hash.slice(1)
if(faceSets.has(list.value)){
  action.value='idle'
  detail.value='face'
  pause(true)
}
if(location.hash==='#faces'){
  list.value='watch'
  action.value='acting'
  detail.value='face'
}
if(location.hash==='#apron'){
  action.value='inspect'
  detail.value='upper'
}
if(location.hash==='#knees'){
  list.value='athletic'
  action.value='squat'
  detail.value='knee'
}
if(location.hash==='#anatomy'){list.value='athletic';action.value='arc'}
if(location.hash==='#elbows'){
  list.value='duty'
  action.value='arc'
  detail.value='elbow'
}
cast()
if(location.hash==='#anatomy')angle=-.81
if(location.hash==='#knees'){
  angle=1.22
  tilt=.034
  setTime(.22)
}
if(location.hash==='#elbows'){
  angle=1.37
  tilt=.025
  zoom=1.56
  setTime(1.18)
  pause(true)
}
function frameAt(stamp){
  if(playing){
    const next=t+min(.060,(stamp-started)/1000)*Number($('rate').value)
    if(next>+slider.max&&action.value==='pace'){setTime(+slider.max);pause(true)}
    else setTime(pair?next%(+slider.max):min(next,+slider.max))
    if(!pair&&action.value!=='pace'&&t>=+slider.max)setTime(0)
  }
  started=stamp
  // Once the last embedded atlas is uploaded a paused comparison only
  // needs rendering after a camera, frame, subject or viewport change.
  let ready=0
  for(const texture of textures)ready+=texture.version
  if(playing){
    draw()
    dirty=true
  }else{
    const state=[t,angle,tilt,zoom,action.value,detail.value].join('/')
    if(dirty||state!==previousFrame||ready!==textureVersion){
      draw()
      dirty=false;previousFrame=state;textureVersion=ready
    }
  }
  requestAnimationFrame(frameAt)
}
started=performance.now()
requestAnimationFrame(frameAt)
