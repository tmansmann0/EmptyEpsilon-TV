import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {visitingShips} from '../../../client/visiting-ships.js'
import {harbourPlan} from '../../../client/space/hangar/plan.js'
import {population} from '../../../client/space/hangar/passengers.js'
import {visitingFleet} from '../../../client/space/hangar/visiting-fleet.js'
import {hardstand} from '../../../client/space/hangar/neighbours.js'
import {Assembly} from '../../../client/space/hangar/assembly.js'
import {groundShadows} from '../../../client/space/hangar/ground-shadows.js'
import {plating} from '../../../client/space/models/plating.js'
import {scenes} from './views.js'
import {originals,originalCard,inspectOriginal,hullPhotos} from './originals.js'
import {directory} from './directory.js'

const el=id=>document.getElementById(id)
const buttons=kind=>Array.from(document.querySelectorAll('[data-'+kind+']'))
const plate=el('plate'),items=el('items'),canvas=el('stage')
const title=id=>id[0].toUpperCase()+id.slice(1)
const roster=Object.keys(visitingShips).sort((a,b)=>visitingShips[b].length-visitingShips[a].length)
const files=window.fleetFiles
T.DefaultLoadingManager.setURLModifier(url=>files[url]??url)

function lighting(scene){
  scene.add(new T.HemisphereLight(0xe6f2ff,0x9aa6c2,1.51))
  for(const [x,y,z,col,power] of [[-4,7,1,0xfff2d9,2.16],[1,2,-3,0xbbdaff,2.48],[3,.3,2,0xffe3cd,.74]]){
    const lamp=new T.DirectionalLight(col,power)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
}

// Same seed, scale, crew and manifest as the Open Berth orbital fixture.
// The diorama is isolated by hiding the other stands, never resizing a hull.
const traffic={mode:'transit',seed:108551986,limit:360,at:0,stay:[6,12],gap:[2,6]}
const crew={faction:'independent',seed:948191408,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const plan=harbourPlan('orbital',traffic.seed,false,crew,traffic.limit)
const room=new T.Scene(),table=new T.Scene()
const yard=new T.Group()
room.add(yard)
lighting(table)
lighting(room)
const marks=groundShadows(yard,1,refresh)
const lines=new Assembly(),staff=population(crew,36,refresh)
const fleet=visitingFleet({plan,crew,staff,traffic,marks:{stamp(){}},lines,parent:yard,wake:refresh})
const chart=new T.OrthographicCamera(-1,1,1,-1,.1,6200)
const lens=new T.PerspectiveCamera(40,1,.035,4800)
const surface=new T.Group()
const mat=plating().clone()
mat.repeat.set(170,170)
const floor=new T.Mesh(new T.PlaneGeometry(2048,2048),new T.MeshStandardMaterial({map:mat,color:0x34485c,roughness:.94}))
floor.rotation.x=-Math.PI/2
floor.position.y=-.025
surface.add(floor)
yard.add(surface,staff.root)
const cards=new Map(),pending=new Map()
const originalRoom=new T.Scene(),originalFloor=floor.clone()
lighting(originalRoom)
originalRoom.add(originalFloor)
let stock,menu,frame,sequence=0,activeCards=[],mode='visitors'
const poses={quarter:[.46,1.12],side:[0,Math.PI/2],plan:[Math.PI/2,Math.PI/2]}
let angle='quarter',includeCrown=false,current=null,shot='whole',running=false
let renderer,controls,seconds=0,last=0,start=0,stop=1,lift=0,needsFrame=true
let width=0,height=0

function card(ship) {
  const id=ship.slot.model
  const vessel=new T.Group()
  const shell=ship.rig.body.clone()
  shell.visible=true
  vessel.add(shell)
  if(ship.rig.gear){
    const feet=ship.rig.gear.clone()
    feet.visible=true
    vessel.add(feet)
  }
  table.add(vessel)
  const spec=visitingShips[id]
  let paint
  if(!spec.flyby){
    const strip=new Assembly()
    hardstand(strip,ship.slot)
    paint=strip.buildFixed('Stall')
    paint.visible=false
    surface.add(paint)
  }
  return register({id,vessel,ship,spec,bounds:{},paint})
}

function register(c){
  c.button=document.createElement('button')
  c.button.className='vessel'
  c.button.dataset.ship=c.id
  c.button.onclick=()=>view(c.pick)
  c.button.hidden=true
  c.vessel.visible=false
  items.append(c.button)
  cards.set(c.id,c)
  return c
}
const metres=n=>Math.round(n*10)/10+' m'
function label(c,name){
  c.pick=name
  const text=c.native?name:title(name)
  const span=document.createElement('span'),length=document.createElement('b')
  span.className='label'
  if(mode==='compare'&&!c.native){
    const visitor=document.createElement('i')
    visitor.textContent=text
    span.append(visitor)
  }else span.textContent=text
  length.textContent=metres(c.spec.length)
  span.append(length)
  c.button.replaceChildren(span)
  c.button.title=(c.spec.flyby?'Flyby only · ':'')+metres(c.spec.width)+' span'
}
function ensure(name){
  const id=menu.canonical(name)
  if(cards.has(id))return cards.get(id)
  if(!pending.has(id)){
    pending.set(id,originalCard(originals.get(id)).then(c=>{
      table.add(c.vessel)
      return register(c)
    }).finally(()=>pending.delete(id)))
  }
  return pending.get(id)
}
function failed(ticket,error){
  if(ticket!==sequence)return
  console.error(error)
  el('progress').textContent=error.message
  if(current||mode==='visitors'){
    el('status').textContent=error.message
    el('status').hidden=false
    setTimeout(()=>{if(ticket===sequence)el('status').hidden=true},4200)
  }
}
async function show(board,choices,pick){
  const ticket=++sequence
  mode=board
  el('progress').textContent='Loading…'
  try{
    const next=await Promise.all(choices.map(ensure))
    if(ticket!==sequence)return
    activeCards=next
    next.forEach((c,i)=>label(c,choices[i]))
    el('progress').textContent=''
    fit()
    if(pick)view(pick)
  }catch(error){failed(ticket,error)}
}
async function view(name){
  const ticket=++sequence
  try{
    const c=await ensure(name)
    if(ticket!==sequence)return
    open(c,name)
  }catch(error){failed(ticket,error)}
}
function split(n,compact){
  if(n<=2)return [n]
  if(compact){
    const head=n%2?1:0
    return [...(head?[1]:[]),...Array((n-head)/2).fill(2)]
  }
  const groups=[[],[1],[2],[3],[2,2],[2,3],[3,3],[3,4],[4,4],[3,3,3],[3,3,4],[3,4,4],[4,4,4]]
  return groups[n]??[n]
}

// Measure the visible outline of the actual triangles once per view.
// Spacing and captions are in CSS pixels. All hulls share one camera.
function bounds(c){
  if(c.bounds[angle])return c.bounds[angle]
  const box=new T.Box3().setFromObject(c.vessel,true)
  return c.bounds[angle]={w:box.max.x-box.min.x,h:box.max.y-box.min.y,
    x:(box.min.x+box.max.x)*.5,base:box.min.y}
}
function layout(){
  const compact=width<690
  for(const c of cards.values()){
    c.vessel.visible=false
    c.button.hidden=true
  }
  if(!activeCards.length)return
  const first=mode==='visitors'
  const columns=first?(compact?[1,2,3,3,4]:[3,5,5]):split(activeCards.length,compact)
  if(first&&includeCrown)columns.unshift(1)
  const visible=[]
  for(const c of activeCards){
    if(first&&!includeCrown&&c.id==='crown')continue
    c.vessel.visible=true
    c.button.hidden=false
    c.vessel.position.set(0,0,0)
    c.vessel.rotation.set(...poses[angle],0)
    c.rect=bounds(c)
    visible.push(c)
  }
  const rows=columns.map(n=>visible.splice(0,n))
  const maxW=width*(compact?.975:.956),maxH=height*(compact?.988:.97)
  const caption=first?(width<380?36:compact?28:39):(compact?49:Math.max(54,width*.034))
  const minWidth=first?Math.min(compact?93:128,maxW/(compact?4:5)):Math.min(compact?163:183,maxW/Math.max(...columns))
  const cell=(c,k)=>Math.max(k*c.rect.w+(compact?8:22),minWidth)
  const line=(row,k)=>Math.ceil(Math.max(...row.map(c=>c.rect.h))*k+caption)
  const span=(row,k)=>row.reduce((a,c)=>a+cell(c,k),0)
  const h=k=>rows.reduce((a,row)=>a+line(row,k),0)
  let low=0,high=100
  for(let i=0;i<23;i++){
    const t=(low+high)*.5
    if(h(t)<=maxH&&rows.every(row=>span(row,t)<=maxW+.01))low=t
    else high=t
  }
  const ppm=Math.max(.002,low)
  const step=ppm*10<2?100:ppm*10<9?50:ppm*10>140?2:10
  const gap=(maxH-h(ppm))/(rows.length+1)
  let y=(height-maxH)*.5+gap
  for(const row of rows){
    const heightPx=line(row,ppm)
    const slack=(maxW-span(row,ppm))/(row.length+1)
    let x=(width-maxW)*.5+slack
    for(const c of row){
      const w=cell(c,ppm)
      c.vessel.position.x=(x+w*.5-width*.5)/ppm-c.rect.x
      c.vessel.position.y=(height*.5-y-heightPx+caption)/ppm-c.rect.base
      Object.assign(c.button.style,{left:x+'px',top:y+'px',width:w+'px',height:heightPx+'px'})
      x+=w+slack
    }
    y+=heightPx+gap
  }
  plate.style.setProperty('--unit',ppm*step+'px')
  const mark=[1000,500,250,100,50,25,10].find(n=>n*ppm<(compact?108:166))??5
  el('scale-text').textContent=mark+' m'
  el('scale').style.width=ppm*mark+'px'
  el('reference').textContent='One scale · '+step+' m grid'
  chart.position.z=2590
  chart.left=-(chart.right=width/(2*ppm))
  chart.bottom=-(chart.top=height/(2*ppm))
  chart.updateProjectionMatrix()
  renderer.render(table,chart)
}

function fit(){
  width=plate.clientWidth
  height=plate.clientHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,2.5,4096/Math.max(width,height)))
  renderer.setSize(width,height,false)
  lens.aspect=width/height
  if(!current&&!el('progress').textContent)layout()
  else reset()
}
function refresh(){
  needsFrame=true
}
function reset(){
  if(!current)return
  const {id,spec}=current
  const [az,d,y,fov,look,x=0,z=0]=scenes[id][shot].view
  const r=az*Math.PI/180
  // Preserve vertical FOV in landscape. Frame wide hulls in portrait.
  const factor=Math.max(1,(current.native?1.2:shot==='whole'?1.67:1.15)/lens.aspect)
  const range=d*factor
  lift=0
  lens.position.set(x+range*Math.sin(r),look+(y-look)*factor,z+range*Math.cos(r))
  lens.near=Math.max(.035,range/17000)
  lens.fov=fov
  lens.far=Math.max(1800,range*6,Math.max(spec.width,spec.length)*8)
  lens.updateProjectionMatrix()
  controls.target.set(x,look,z)
  controls.minDistance=.32
  controls.maxDistance=Math.max(spec.length,spec.width)*6
  controls.maxPolarAngle=id==='crown'||current.native&&shot!=='legs'?Math.PI:Math.PI*.501
  controls.update()
  refresh()
}
function orient(){
  const {ship,id,spec}=current
  const t=start+seconds
  const airborne=!current.native&&shot==='legs'&&ship.clock.read(t).flight
  const rise=current.native?stock.show(shot,t):airborne?.y??0
  if(lift!==rise){
    controls.target.y+=rise-lift
    lens.position.y+=rise-lift
    lift=rise
  }
  if(current.native){
    originalFloor.visible=shot==='legs'
    controls.update()
    renderer.render(originalRoom,lens)
    return
  }
  const s=ship.slot
  const focus={projected(x,y,z){
    if(spec.flyby)return z<-1100?100:0
    return Math.hypot(x-s.x,z-s.z)<.1?100:0
  }}
  fleet.update(t,focus)
  const blanket=fleet.root.children.find(obj=>obj.name==='Apron shadows')
  if(blanket)blanket.visible=false
  if(!spec.flyby)marks.stamp('visitor-'+id,s.x,.024,s.z,s.yaw,1,1,airborne?airborne.shade:1)
  marks.finish()
  const q=ship.group
  yard.quaternion.copy(q.quaternion).invert()
  yard.position.copy(q.position).negate().applyQuaternion(yard.quaternion)
  surface.visible=!spec.flyby
  floor.position.set(q.position.x,-.025,q.position.z)
  staff.update(t,p=>spec.flyby||Math.hypot(p.x-s.x,p.z-s.z)>Math.max(s.w,s.d)+10?0:200)
  controls.update()
  renderer.render(room,lens)
}
function displayTime(){
  el('time').value=seconds
  el('sec').textContent=seconds.toFixed(1)+' s'
}
function play(on){
  running=on
  el('play').textContent=on?'Pause':'Play'
  last=performance.now()
}
function loop(stamp){
  if(!current)return
  if(running){
    seconds+=Math.max(0,stamp-last)/1000
    if(seconds>=stop-start){
      seconds=stop-start
      play(false)
    }
    displayTime()
    needsFrame=true
  }
  last=stamp
  if(needsFrame){
    needsFrame=false
    orient()
  }
  frame=requestAnimationFrame(loop)
}
function setShot(value){
  const {id,ship,spec}=current
  const detail=scenes[id]
  shot=detail[value]?value:'whole'
  for(const button of buttons('cam')){
    const key=button.dataset.cam
    button.hidden=!detail[key]
    button.setAttribute('aria-pressed',key===shot)
    if(key==='story')button.textContent=current.native?'Stern':spec.flyby?'Flyby':'On duty'
    if(key==='legs')button.textContent=current.native?'Dock':'Landing'
  }
  const which=detail[shot]
  start=which.at
  stop=start+which.duration
  if(shot==='legs'&&!current.native){
    const {events,route}=ship.clock
    ship.clock.read(1800)
    const cut=events[0]?.arrival
    start=cut-route.profile.hold-route.profile.clear*1.11
    stop=cut+2
  }
  el('caption').textContent=which.text
  el('time').max=stop-start
  el('name').textContent=current.native?el('select').value:title(id)
  el('measurements').innerHTML=metres(spec.length)+' long · '+metres(spec.width)+' wide<br>'+detail.origin
  seconds=0
  displayTime()
  reset()
  play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
}
function toggleDetail(active){
  controls.enabled=active
  el('catalog').hidden=active||mode==='visitors'
  el('app').classList.toggle('detail',active)
  for(const id of ['items','graph','measure','tools','instructions','reference'])el(id).hidden=active
  for(const id of ['lens','info','transport'])el(id).hidden=!active
}
function release(){
  if(current?.paint)current.paint.visible=false
  stock?.dispose()
  stock=null
  el('status').hidden=true
}
function open(c,name){
  const active=!!current
  release()
  current=c
  if(c.native){
    scenes[c.id]=hullPhotos({...c,name})
    const ticket=sequence
    stock=inspectOriginal(c,originalRoom,refresh)
    el('status').textContent='Loading '+name+'…'
    el('status').hidden=false
    stock.ready.then(()=>{
      if(ticket===sequence)el('status').hidden=true
    }).catch(error=>failed(ticket,error))
  }
  if(c.paint)c.paint.visible=true
  el('select').value=name
  toggleDetail(true)
  setShot(active?shot:'whole')
  if(!active){
    fit()
    el('back').focus({preventScroll:true})
    frame=requestAnimationFrame(loop)
  }
}
function close(){
  ++sequence
  cancelAnimationFrame(frame)
  const c=current
  release()
  current=null
  play(false)
  toggleDetail(false)
  if(mode==='visitors'&&c.id==='crown'&&!includeCrown)el('crown').click()
  fit()
  const target=c.button.hidden?buttons('board').find(b=>b.dataset.board===mode):c.button
  target.focus({preventScroll:true})
}
function step(sign){
  const at=activeCards.indexOf(current)
  const i=at<0?(sign>0?0:activeCards.length-1):(at+sign+activeCards.length)%activeCards.length
  view(activeCards[i].pick)
}
async function init(){
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.13
  renderer.outputColorSpace=T.SRGBColorSpace
  controls=new OrbitControls(lens,canvas)
  controls.addEventListener('change',refresh)
  await fleet.ready
  marks.finish()
  for(const id of roster){
    const ship=fleet.entries.find(e=>e.slot.model===id)
    if(!ship?.rig)throw Error('Missing model for '+title(id))
    card(ship)
  }
  for(const b of buttons('angle'))b.onclick=()=>{
    angle=b.dataset.angle
    for(const a of buttons('angle'))a.setAttribute('aria-pressed',a===b)
    if(!el('progress').textContent)layout()
  }
  for(const b of buttons('cam'))b.onclick=()=>setShot(b.dataset.cam)
  el('crown').onclick=()=>{
    includeCrown=!includeCrown
    el('crown').setAttribute('aria-pressed',includeCrown)
    el('crown').textContent=includeCrown?'Hide Crown':'Include Crown'
    if(!el('progress').textContent)layout()
  }
  el('play').onclick=()=>{
    if(!running&&seconds>=stop-start)seconds=0
    play(!running)
  }
  el('time').oninput=e=>{
    play(false)
    seconds=Number(e.target.value)
    displayTime()
    refresh()
  }
  el('home').onclick=reset
  menu=directory({title,roster,show,view})
  el('prev').onclick=()=>step(-1)
  el('next').onclick=()=>step(1)
  el('back').onclick=close
  document.onkeydown=e=>{
    if(!current)return
    if(e.key==='Escape'){close();return}
    if(e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return
    if(e.key==='ArrowLeft')step(-1)
    if(e.key==='ArrowRight')step(1)
  }
  window.addEventListener('resize',fit)
  toggleDetail(false)
  menu.rebuild()
  el('status').hidden=true
}
init().catch(error=>{
  console.error(error)
  el('status').textContent='The ship viewer needs WebGL 2. '+error.message
})
