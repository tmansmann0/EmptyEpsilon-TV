import * as T from 'three'
import {poseFor,addExercises} from './anatomy.js'
import {props} from './props.js'
import {reference} from './reference.js'
import {figureControls} from './figure.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createDeckActor,deckActions,deckOutfits,outfitsFor} from '../../../client/space/cast/deck/index.js'
import {factionBy} from '../../../client/peoples/catalog.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const crew=[
 ['human','navy',45,'guide'],['osari','tide',96,'inspect','full','male'],['kraylor','kraylor',431,'salute'],['exuari','exuari',1102,'repair'],
 ['arlenian','arlenians',119,'idle'],['skandar','independent',202602,'juggle'],['ktlitan','ktlitans',332,'walk'],['ghost','ghosts',1,'walk'],
 ['human','tsn',757,'salute'],['human','usn',938,'walk'],['human','cuf',529,'repair'],['human','independent',315,'carry'],
 ['kraylor','usn',527,'guide'],['skandar','arlenians',113,'greet'],['osari','independent',191,'carry'],
 ['ghost','ghosts',15,'inspect','full'],['osari','tide',7866,'greet','full','female']
]
const $=x=>document.getElementById(x),canvas=$('scene')
const stage=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,34)
stage.background=new T.Color('#101b29')
stage.fog=new T.Fog('#101d32',6.3,12)
const gpu=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
gpu.shadowMap.enabled=true
gpu.shadowMap.type=T.PCFShadowMap
const controls=new OrbitControls(camera,canvas)
controls.minDistance=.65;controls.maxDistance=7.5
controls.maxPolarAngle=1.56
controls.enableDamping=true;controls.enablePan=false
let selected=9,character,time=1.2,run=true,auto=false,driven=false,close=false,head,previous,transition
const target=new T.Vector3(),motion=new T.Vector3()
function light(x,y,z,c,intensity){
 const obj=new T.DirectionalLight(c,intensity);stage.add(obj);obj.position.set(x,y,z);return obj
}
const key=light(-3,5,4,0xffe2cc,2.65)
key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0002;key.shadow.normalBias=.008
Object.assign(key.shadow.camera,{left:-1.83,right:1.83,top:2.37,bottom:-1.05,near:.1,far:14})
key.shadow.camera.updateProjectionMatrix()
const rim=light(2.7,2.1,-4.2,0x8cd2ff,2.93)
const fill=light(3.1,.78,2.6,0xffdcc4,.92)
const sky=new T.HemisphereLight(0xe4f2ff,0x8890ad,1.56)
stage.add(sky)
$('light').onchange=()=>{
 const lighting=$('light').value,deck=lighting==='deck'
 const side=lighting==='right'?1:-1
 key.position.set(deck?-3:side*4,deck?5:2.3,deck?4:2.35)
 key.color.set(deck?0xffe2cc:0xfff4e9)
 key.intensity=deck?2.65:lighting==='soft'?.86:3.1
 rim.visible=fill.visible=deck
 sky.intensity=lighting==='soft'?2.64:1.56
}
const M=(c,lit=false)=>lit?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:c,roughness:.74,metalness:.23})
const ink=M('#162435'),steel=M('#344961'),panel=M('#2c4056'),strip=M('#89d8ec',true),white=M('#c6eeff',true)
const accent=M('#ffa846',true),ochre=M('#ad6f31'),floor=M('#394959')
function mesh(geom,c,x,y,z){
 const o=new T.Mesh(geom,c);o.position.set(x,y,z);stage.add(o);o.receiveShadow=true;return o
}
function box(c,x,y,z,w,h,d,rad=.02){
 return mesh(rad?new RoundedBoxGeometry(w,h,d,1,rad):new T.BoxGeometry(w,h,d),c,x,y,z)
}
function line(c,r,w,start=0,length=Math.PI*2){
 const obj=mesh(new T.RingGeometry(r,r+w,96,1,start,length),c,0,.002,0);obj.rotation.x=-Math.PI/2
}
box(ink,0,-.176,0,32,.302,32,0)
for(let i=-3;i<=3;i++){
 for(let j=-3;j<=3;j++)box(panel,i*1.64,-.093,j*1.64,1.63,.149,1.63)
 for(const s of [-1,1]){
   box(ink,i*1.64,1.4,s*4.5,1.652,6,.27,0)
   box(steel,i*1.64,1.32,s*4.32,1.57,3.9,.128,.055)
   box(panel,i*1.64,1.62,s*4.21,1.49,2.64,.137,.05)
   box(ink,i*1.64,.12,s*4.15,1.634,.33,.28)
   box(white,i*1.64,.28,s*4.065,1.17,.041,.069)
   box(ink,i*1.64,2.62,s*4.13,1.564,.45,.141)
   box(strip,i*1.64,2.34,s*4.084,1.4,.022,.071)
   box(ink,i*1.64+.734,1.41,s*4.094,.172,3.21,.183)
   box(steel,i*1.64+.738,1.31,s*3.976,.085,2.72,.071)
   if(i%2===0)box(accent,i*1.64+.738,1.69,s*3.937,.031,1.61,.031)
   for(let k=0;k<5;k++)box(ink,i*1.64+.427,.59+k*.053,s*4.126,.29,.026,.061,.008)
 }
}
mesh(new T.CylinderGeometry(1.47,1.48,.096,96),ink,0,-.049,0)
mesh(new T.CylinderGeometry(1.386,1.398,.049,96),floor,0,-.025,0)
line(steel,1.284,.062)
line(ochre,1.153,.023)
for(let j=0;j<8;j++){
 const a=j*Math.PI/4
 line(j%2?strip:accent,1.435,.019,a-.17,.34)
 for(let i=-3;i<=3;i++)line(ink,1.247,.066,a+i*.017,.009)
}
for(const s of [-1,1]){
 box(ink,3.5*s,1.6,0,.12,4,9)
 for(let i=-3;i<=3;i++){
   box(steel,3.36*s,1.56,i*1.4,.21,3.9,.32)
   box(strip,3.24*s,1.5,i*1.4,.069,2,.034)
 }
}
const set=props(stage,camera)
const compare=reference($('hail'),$('hailLabel'))
let paired=false
function framing(face){
 close=face
 $('focus').setAttribute('aria-pressed',String(face))
 $('focus').textContent=face?'Full body':'Face'
 controls.maxPolarAngle=face?1.94:1.56
}
function reset(){
 framing(false)
 const action=$('action').value
 const large=['juggle','guide','cheer','applaud','dance','help','surrender'].includes(action)
 const {form,stature,species}=character.root.userData
 if(poseFor[action]){
   const y=(action==='reach'?1.084:.958)*stature
   const spread=['rotate','balance','arch'].includes(action)
   const d=Math.max(action==='reach'?5.24:4.67,(spread?4.38:2.24)/camera.aspect)*stature
   const yaw=action==='arc'?-1.1:action==='squat'||action==='lunge'?-.85:.31
   controls.target.set(0,y,0)
   camera.position.set(d*Math.sin(yaw),y+.05*d,d*Math.cos(yaw))
   controls.update()
   return
 }
 const floating=form==='floating'
 const exchange=action==='handoff',frame=exchange?Math.max(.87,stature):stature
 const reading=action==='scan'&&!floating
 const y=reading?(species==='ktlitan'?1.09:1.237)*stature:action==='pet'?.73:floating?1.46*stature:large?1.17*stature:action==='eat'?.84:.959*frame
 const d=exchange?5.18*frame:reading?2.28*stature:action==='pet'?(species==='ktlitan'?5.05:3.69):floating?1.58:large?5.46*stature:
   action==='spray'?4.99*stature:action==='eat'?Math.max(3.81,4.1*stature):4.56*stature
 const angle=exchange?-1.555:reading?-2.033:action==='pet'?(species==='ktlitan'?-1.412:-1.81):action==='spray'?-.91:action==='eat'?-.81:.31
 const z=exchange?.568*frame:reading?.275*stature:action==='pet'?(species==='ktlitan'?.229:.475):action==='spray'?.46:action==='eat'?.114:species==='ktlitan'?-.11:0
 controls.target.set(0,y,z)
 camera.position.set(d*Math.sin(angle),y+(reading?.56:.104)*d,z+d*Math.cos(angle))
 controls.update()
}
function focus(angle=0){
 framing(true)
 const {species,stature,form}=character.root.userData
 const d=stature*(species==='skandar'?1.69:species==='human'?1.04:species==='osari'?1.24:form==='floating'?1.39:1.5)
   *(paired?(species==='osari'?.853:species==='human'?.842:.9):1)
 head.getWorldPosition(target)
 target.y-=(paired?.048:.031)*stature
 controls.target.copy(target)
 camera.position.set(d*Math.sin(angle),.044*d,d*Math.cos(angle)).add(target)
 controls.update()
}
function showSelection(){
 const button=$('menu').children[selected]
 button?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function size(){
 if(driven)return
 const {clientWidth:w,clientHeight:h}=canvas
 showSelection()
 gpu.setPixelRatio(Math.min(2,window.devicePixelRatio))
 gpu.setSize(w,h,false)
 camera.aspect=w/h
 camera.fov=camera.aspect<.88?Math.min(66,29*.88/camera.aspect):29
 camera.updateProjectionMatrix()
}
const figure=figureControls($,()=>fit())
const outfitNames={
  human:['Casual scarf','Bomber jacket','Lounge suit','Dinner suit','Day dress','Evening dress','T-shirt','Cocktail dress'],
  osari:['Shore tunic','Harbor wrap','Current suit','Tide regalia','Shoal dress','Night tide']
}
function wardrobe(species){
 const menu=$('outfit'),names=outfitNames[species]
 menu.parentElement.hidden=!names
 menu.replaceChildren()
 if(!names)return
 menu.add(new Option('Uniform','uniform'))
 menu.add(new Option('Off duty · seeded','off-duty'))
 outfitsFor(species).forEach((k,i)=>menu.add(new Option(names[i],k)))
 menu.add(new Option('Training kit','study'))
}
const motionFor=value=>value==='pace'?'walk':poseFor[value]??value
let plan
const paceKeys=[
 {at:0,action:'stroll'},{at:1.5,action:'stroll'},{at:4,action:'walk'},
 {at:5.5,action:'walk'},{at:7.5,action:'hurry'},{at:9,action:'hurry'},
 {at:12,action:'stroll'}
]
// The model stays on its turntable. Receding 25 cm marks make skating
// easy to see even with the camera locked on the body.
const marks=new T.Group()
for(let k=-5;k<=4;k++)for(const s of [-1,1]){
 const mark=new T.Mesh(new T.PlaneGeometry(.15,.008),strip)
 mark.rotation.x=-Math.PI/2
 mark.position.set(s*.227,.003,k*.25)
 marks.add(mark)
}
marks.visible=false
stage.add(marks)
function load(index,seed,action,center=true,fit=false){
 selected=index
 const [species,faction,stock,duty,defaultForm,defaultSex]=crew[index]
 const f=factionBy(faction)
 const was=character?.root.userData.form
 transition=null
 if(center&&!driven)time=0
 if(!fit)figure.reset()
 if(center){
   const inspection=$('outfit').value,prior=$('action').value
   wardrobe(species)
   if(inspection==='study'&&outfitNames[species]){
     $('outfit').value='study'
     if(!action)action=prior
   }
   $('fitting').hidden=true
   $('view').classList.remove('fitting')
   $('edit').setAttribute('aria-pressed','false')
   $('portrait').value=''
   $('sex').value=defaultSex??''
   $('form').value=defaultForm??''
 }
 $('portrait').parentElement.hidden=!outfitNames[species]
 $('edit').hidden=!['human','osari','kraylor'].includes(species)
 $('edit').textContent='Build'
 $('form').hidden=species!=='ghost'
 set.clear()
 character?.dispose()
 character=createDeckActor({species,faction,portrait:$('portrait').value||undefined,form:$('form').value,sex:$('sex').value||undefined,build:figure.values,outfit:$('outfit').value||undefined,seed:seed??stock,role:duty})
 plan=character.walkPlan(paceKeys)
 const {form,sex}=character.root.userData
 figure.sync(character.root.userData)
 stage.add(character.root)
 set.bind(character.root)
 head=character.root.getObjectByName('Skandar S2')?.skeleton.getBoneByName('Head')??character.root.getObjectByName('Head')
 accent.color.set(f.colors[2])
 document.body.style.setProperty('--accent',f.colors[2])
 $('number').textContent=String(index+1).padStart(2,'0')
 $('name').textContent=character.root.userData.character==='juggler'?'Tavi Kel':species[0].toUpperCase()+species.slice(1)
 $('post').textContent=(species==='skandar'?'Skandar · ':'')+f.name+(species==='ghost'?(form==='floating'?' · Floating head':' · Full chassis'):species==='osari'||species==='human'?' · '+sex:'')
 const {outfit,portrait}=character.root.userData
 if(portrait){
   const name=portrait[0].toUpperCase()+portrait.slice(1)
   $('portrait').options[0].textContent=$('portrait').value?'Default':'Default · '+name
   if(portrait!=='classic')$('post').textContent+=' · '+name
 }
 if(outfit&&outfit!=='uniform')$('post').textContent+=' · '+(outfit==='study'?'Training kit':outfitNames[species][deckOutfits.indexOf(outfit)])
 $('id').value=seed??stock
 const pose=$('action')
 pose.replaceChildren()
 for(const x of form==="floating"?["idle","stroll","walk","hurry","run","greet","inspect","panic","relief","applaud","dance","pet","pose","cheer","help","negotiate"]:[...deckActions,...(species==='skandar'?['juggle']:[])]){
   pose.add(new Option(x==='walk'&&species==='ghost'?'Glide':x[0].toUpperCase()+x.slice(1),x))
 }
 pose.add(new Option('Change pace','pace'),3)
 if(species==='human'||species==='osari')addExercises(pose)
 pose.value=action??(paired?'idle':duty)
 if(pose.selectedIndex<0)pose.value="idle"
 document.querySelectorAll('.roster').forEach((e,i)=>e.setAttribute('aria-pressed',i===index))
 showSelection()
 previous=pose.value
 character.update(time,motionFor(pose.value))
 if(paired)compare(character.root.userData)
 if(!driven&&close&&(!center||paired))focus(center?0:controls.getAzimuthalAngle())
 else if(center||was!==form)reset()
}
function draw(){
 const active=$('action').value
 if(transition){
   if(time>=.33)transition=null
   else{
     const u=time/.33
     transition.blend=u*u*(3-2*u)
   }
 }
 set.prepare(character,active)
 const varying=active==='pace'
 marks.visible=varying
 if(varying){
   const walk=plan.at(time)
   marks.position.z=.25-walk.distance%.25
   $('paceValue').textContent=(walk.speed<.94?'Stroll':walk.speed>1.4?'Hurry':'Walk')+'  ·  '+walk.speed.toFixed(2)+' m/s'
   character.update(time,'walk',walk)
 }else character.update(time,motionFor(active),transition)
 $('paceValue').hidden=!varying
 if(close&&!driven){
   head.getWorldPosition(target)
   target.y-=(paired?.048:.031)*character.root.userData.stature
   camera.position.add(motion.subVectors(target,controls.target))
   controls.target.copy(target)
 }
 controls.update()
 camera.near=Math.max(.035,controls.getDistance()-2.1)
 camera.updateProjectionMatrix()
 set.update(time,active,character.root.userData.species)
 gpu.render(stage,camera)
}
for(const [i,[species,faction,,,form,sex]] of crew.entries()){
 const el=document.createElement('button')
 el.className='roster'
 el.innerHTML='<span>'+String(1+i).padStart(2,'0')+'</span><img alt="" src="'+window.flags[faction]+'"><div>'+species+(sex?' · '+sex:species==='ghost'?(form==='full'?' · full':' · seeded'):'')+'<small>'+factionBy(faction).name+'</small></div>'
 el.onclick=()=>load(i)
 $('menu').append(el)
}
$('id').onchange=()=>{
 const v=Number($('id').value)
 if(!Number.isInteger(v)||v<1||v>2147483647)$('id').value=character.root.userData.seed
 else load(selected,v,$('action').value,false)
}
$('id').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
$('roll').onclick=()=>load(selected,1+Math.floor(Math.random()*999999),$('action').value,false)
$('play').onclick=()=>{
 run=!run
 if(run&&$('action').value==='pace'&&time>=12)time=0
 $('play').textContent=run?'Pause':'Play'
}
$('spin').onclick=()=>{controls.autoRotate=auto=!auto;$('spin').setAttribute('aria-pressed',auto)}
$('home').onclick=reset
$('focus').onclick=()=>close?reset():focus(0)
$('compare').onclick=()=>{
 paired=!paired
 $('compare').setAttribute('aria-pressed',String(paired))
 $('view').classList.toggle('paired',paired)
 $('reference').hidden=!paired
 compare(paired?character.root.userData:null)
 if(paired){
   $('fitting').hidden=true
   $('view').classList.remove('fitting')
   $('edit').setAttribute('aria-pressed','false')
   if($('action').value!=='idle'){
     $('action').value='idle'
     $('action').onchange()
   }
   focus(0)
 }
 size()
}
function turn(angle){
 if(auto)$('spin').click()
 const d=camera.position.distanceTo(controls.target)
 camera.position.set(Math.sin(angle)*d,.024*d,Math.cos(angle)*d).add(controls.target)
 controls.update()
}
$('profile').onclick=()=>close?focus(Math.PI/2):turn(Math.PI/2)
$('front').onclick=()=>turn(0)
$('rear').onclick=()=>turn(Math.PI)
$('action').onchange=()=>{
 const value=$('action').value
 transition=run?{from:motionFor(previous),fromTime:time,blend:0}:null
 previous=value
 time=0
 if(!close)reset()
}
$('restart').onclick=()=>{time=0;transition=null}
const fit=()=>load(selected,Number($('id').value),$('action').value,false,true)
$('form').onchange=fit
$('sex').onchange=fit
$('portrait').onchange=fit
$('outfit').onchange=fit
$('defaults').onclick=()=>{figure.reset();$('portrait').value='';$('outfit').value='uniform';$('sex').value=crew[selected][5]??'';fit()}
$('edit').onclick=()=>{
 $('fitting').hidden=!$('fitting').hidden
 $('edit').setAttribute('aria-pressed',String(!$('fitting').hidden))
 if(!$('fitting').hidden){
   $('fitting').scrollTop=0
   if(paired)$('compare').click()
   if($('action').value!=='idle'){
     $('action').value='idle'
     $('action').onchange()
   }
   reset()
   turn(0)
 }
 $('view').classList.toggle('fitting',!$('fitting').hidden)
 size()
}
$('next').onclick=()=>load((selected+1)%crew.length)
$('prev').onclick=()=>load((selected+crew.length-1)%crew.length)
$('time').oninput=e=>{transition=null;time=+e.target.value;run=false;$('play').textContent='Play'}
window.addEventListener('keydown',e=>{
 if(e.target.closest('button,select,input'))return
 if(e.key===' '){e.preventDefault();$('play').click()}
 if(e.key.toLowerCase()==='h')$('compare').click()
 if(e.key===','||e.key==='.'){
   if(run)$('play').click()
   transition=null
   time=Math.max(0,time+(e.key==='.'?1:-1)/60)
 }
 if(e.key==='ArrowRight')$('next').click()
 if(e.key==='ArrowLeft')$('prev').click()
})
if(location.hash==='#looks'){
 const index=crew.findIndex(([species,faction])=>species==='human'&&faction==='usn')
 wardrobe('human')
 $('outfit').value='study'
 $('sex').value='female'
 load(index,31,'idle',false)
 $('cut').value='Athletic'
 $('cut').onchange()
 $('edit').click()
 focus(.11)
}else if(location.hash==='#walk'||location.pathname.endsWith('/Walk.html')){
 const index=crew.findIndex(([species,faction])=>species==='human'&&faction==='usn')
 wardrobe('human')
 $('outfit').value='study'
 $('sex').value='female'
 time=0
 load(index,31,'walk',false)
 size()
 reset()
 turn(.63)
}else{load(9,null,'idle');size();focus(.11)}
new ResizeObserver(size).observe(canvas)
let last=performance.now()
function animate(t){
 if(driven)return
 if(run){
   time+=Math.min(.05,(t-last)*.001)*Number($('rate').value)
   if($('action').value==='pace'&&time>12){
     time=12
     $('play').click()
   }
   if($('action').value==='handoff'&&time>4.13)time=0
 }
 last=t;$('time').value=time===12?12:time%12
 draw()
 requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
window.shot=async(i,t,action,angle,width,height,range,y)=>{
 driven=true
 transition=null
 controls.autoRotate=false
 if(i!==selected||$('action').value!==action){load(i,null,action);await new Promise(r=>setTimeout(r,110))}
 gpu.setPixelRatio(1);gpu.setSize(width,height,false)
 controls.target.set(0,y,0);camera.aspect=width/height;camera.fov=29
 camera.position.set(range*Math.sin(angle),y+.34,range*Math.cos(angle))
 camera.updateProjectionMatrix()
 time=t;draw()
 return canvas.toDataURL('image/jpeg',.975)
}
