import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {harbourPlan} from '../../../client/space/hangar/plan.js'
import {departures,stopPoint} from '../../../client/space/hangar/turnaround.js'
import {skidNeighbours,skidWatch,incidentPose} from '../../../client/space/hangar/skid-watch.js'
import {solveSkid} from '../../../client/space/hangar/skid-dynamics.js'
import {contactPair} from '../../../client/space/hangar/skid-contact.js'
import {createTerminalBlock} from '../../../client/space/hangar/terminal-block.js'
import {responseHouse} from '../../../client/space/hangar/response-house.js'
import {emergencyCrew,emergencyPlan,medevac} from '../../../client/space/hangar/skid-emergency.js'
import {prepareDispatch} from '../../../client/space/hangar/skid-dispatch.js'
import {skidMotors} from '../../../client/space/hangar/skid-motors.js'
import {serviceOrder} from '../../../client/space/hangar/skid-service.js'
import {serviceBay} from '../../../client/space/hangar/service-bay.js'
import {recoveryPlan} from '../../../client/space/hangar/skid-recovery.js'
import {recoveryCrew} from '../../../client/space/hangar/skid-crew.js'
import {closeActor} from '../../../client/space/hangar/apron-detail.js'
import {chapters,directed} from './director.js'
import {skidEffects} from '../../../client/space/hangar/skid-effects.js'
import {parkedFighter,hardstand} from '../../../client/space/hangar/neighbours.js'
import {groundShadows} from '../../../client/space/hangar/ground-shadows.js'
import {Assembly,paint,ice,disposeAssembly} from '../../../client/space/hangar/assembly.js'
import {plating} from '../../../client/space/models/plating.js'

const $=id=>document.getElementById(id)
const all=k=>[...document.querySelectorAll('[data-'+k+']')]
const chosen=(key,k)=>all(key).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[key]===String(k))))
const set=(id,value)=>{$(id).textContent=value}
const seconds=t=>t.toFixed(2)+' s'
const stamp=t=>t<60?seconds(t):Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const duration=t=>Math.floor(t/60)+'m '+Math.floor(t%60)+'s'
const scenario=[
  [0,5,'Both nose struts are vulnerable. Watch the port brake and the side of the parked Adler.'],
  [0,6,'All four struts are rated for a hard landing. Try 10% more speed on the same course.'],
  [1,4,'A lift thruster bursts during the flare. Watch the surviving jet roll the scout before the gear hits.'],
  [1,6,'All four locks are weakened. The belly can catch as the wings swing past the other scout.'],
  [0,63,'A lightly loaded scout rolls onto the Adler. Follow the two tractors as they lift the wing clear and right the hull.'],
  [1,6,'A 94 m/s arrival knocks the parked ship into Tideline and blocks the crossing. Follow the lift tenders and the medical team beneath the trailing edge.'],
  [0,20,'A Ktlitan takes a hard hit. Watch the low medical skate drive beneath the shell, unfold eight supports and return to the shuttle.'],
  [0,44,'A glancing blow leaves a Ktlitan with one injured leg. Once the wing is secure the worker can get back up and follow the ramp with an escort.'],
  [0,219,'A Skandar needs a split stretcher under a damaged Adler. Two responders roll in the sections, raise the headrest and carry the patient out.'],
  [0,5,'The Lindwurm has raised engine pods. Its ground jacks run out of travel, so two tenders lift from the upper nacelles. Follow the beams as the load moves.']
]
const traffic={mode:'transit',seed:108551986,limit:360,at:0,stay:[6,12],gap:[2,6]}
const crew={faction:'independent',seed:948191408,
  species:['human','arlenian','exuari','skandar','ghost','ktlitan','osari','kraylor'],
  robots:['sweeper','loader','escort','tug','attendant']}
const plan=harbourPlan('orbital',traffic.seed,false,crew,traffic.limit)
const pairs=[...skidNeighbours(plan,traffic)]
const canvas=$('viewport')
T.DefaultLoadingManager.setURLModifier(url=>window.labAssets[url]??url)
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.18,12000)
scene.background=new T.Color(0x0c1826)
scene.fog=new T.FogExp2(0x0c1826,.0045)
const orbit=new OrbitControls(camera,canvas)
orbit.enablePan=false
orbit.minDistance=1
orbit.maxDistance=380
orbit.maxPolarAngle=Math.PI/2-.012
const key=new T.DirectionalLight(0xfff0d9,2.17)
key.castShadow=true
key.shadow.mapSize.set(2048,2048)
Object.assign(key.shadow.camera,{left:-115,right:115,top:115,bottom:-115,near:5,far:480})
key.shadow.normalBias=.052
key.shadow.bias=-.00009
scene.add(key,key.target,new T.HemisphereLight(0xe6f4ff,0xb8c3d7,1.55))
for(const [x,y,z,col,power] of [[1,2,-3,0xb8deff,2.49],[3,.3,2,0xffe3cd,.84]]){
  const lamp=new T.DirectionalLight(col,power)
  lamp.position.set(x,y,z)
  scene.add(lamp)
}
const tiles=plating().clone()
tiles.repeat.set(960,960)
const floor=new T.Mesh(new T.PlaneGeometry(15200,15200),
  new T.MeshStandardMaterial({map:tiles,color:0x374854,roughness:.94}))
floor.rotation.x=-Math.PI/2
floor.position.y=-.03
floor.receiveShadow=true
scene.add(floor)
const marks=groundShadows(scene,12+8*64,request)
const inverse=new T.Matrix4(),focus=new T.Vector3(),old=new T.Vector3(),viewpoint=new T.Vector3()
const apron=new T.Group()
let crossing,terminals=[],slot,other,ship,parked,stop,fx,bay,garage,motors,medics,run,leak,initial,defaultKey,time=0,cameraMode='rescue',cut,team=[]
let frame=0,last=0,busy=false,playing=false,ready=false,caseID=0
scene.add(apron)

function setScene(index){
  const [lane,round,notes]=scenario[index]
  ;[slot,other]=pairs[lane]
  if(index===9)slot={...slot,classicModel:'LindwurmFighterGrey'}
  const preset=skidWatch(slot,other,traffic,departures(traffic,slot)).incident(round)
  initial={...preset.initial,originalSpeed:preset.initial.speed}
  $('failure').value='auto'
  if(index===0)initial.speed=82
  if(index===2)initial.speed=83
  if(index===3)initial.speed=80
  if(index===5)initial.speed=94
  defaultKey=preset.key
  crossing=index===6?{...crew,species:['human','osari','ktlitan']}:
    index===7?{...crew,species:['ktlitan']}:crew
  const green=index===1||index===2
  const active=index===9?slot:{...slot,classicModel:green?'WespeScoutGreen':'WespeScoutGrey'}
  set('summary',notes)
  set('pair',index===9?'Lindwurm · Adler':lane?'Wespe · Wespe':'Wespe · Adler')
  set('note','RECORDER · '+String(index+1).padStart(2,'0'))
  chosen('case',index)
  for(const {actor} of team){
    actor.root.removeFromParent()
    actor.dispose()
  }
  bay?.dispose()
  garage?.dispose()
  for(const t of terminals)t.dispose()
  motors?.dispose()
  medics?.dispose()
  fx?.dispose()
  ship?.dispose()
  parked?.dispose()
  for(const g of [...apron.children])disposeAssembly(g)
  apron.position.set(-slot.x,0,-slot.z)
  ship=parkedFighter(active,request)
  parked=parkedFighter(other,request)
  stop=stopPoint(active,ship.keel)
  terminals=slot.terminals.map(({type,seed,x,z,yaw})=>{
    const building=createTerminalBlock({kind:type,seed})
    building.root.position.set(x,0,z)
    building.root.rotation.y=yaw
    apron.add(building.root)
    return building
  })
  garage=responseHouse(apron,slot,request)
  medics=medevac(apron,slot,request)
  motors=skidMotors(apron,slot,request)
  bay=serviceBay(apron,slot,request)
  fx=skidEffects(apron,slot,false,request,garage.standby)
  team=recoveryCrew(crew,slot,other).concat(emergencyCrew(slot,crossing,defaultKey)).map(row=>{
    const actor=closeActor(row.identity)
    actor.root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
    apron.add(actor.root)
    return {row,actor,p:{},at:new T.Vector3()}
  })
  apron.add(ship.root,parked.root)
  const a=new Assembly()
  // The standalone cutaway includes the structural panel behind
  // the responding service station, at the same span as the live wall.
  const steel=paint(0x333e4b),dark=paint(0x121b22)
  const {origin,side:wall}=garage.station
  const x=origin.x+slot.x+9.57*wall,z=slot.z+origin.z
  a.box(steel,x+wall*4.3,244,z,8.6,490,2300)
  for(let i=-5;i<=5;i++){
    a.box(dark,x,161,z+155*i,1.16,321,153)
    for(let j=0;j<8;j++)a.box(steel,x-wall*1.77,19+39*j,z+155*i,1.94,38.1,148)
    for(const s of [-1,1]){
      a.box(steel,x-wall*5,192,z+155*i+s*73.9,12,384,4.31)
      a.box(ice,x-wall*11.03,90,z+155*i+s*73.9,.41,76,1.09)
    }
  }
  hardstand(a,active)
  hardstand(a,other)
  const paintA=paint(0x4d6576),line=paint(0xa5bdbe)
  for(let i=-13;i<=13;i++){
    for(const side of [-1,1]){
      const x=slot.x+side*103,z=slot.z+i*14
      a.box(ice,x,.024,z,1.5,.043,.26)
      a.box(line,x,.002,z-2,.29,.013,3.3)
      a.box(paintA,slot.x+i*12,.002,slot.z+side*125,8.7,.014,.13)
    }
    for(let j=-12;j<=12;j++){
      const x=slot.x+i*10,z=slot.z+j*10
      a.box(paintA,x,.002,z,1.26,.011,.075)
      a.box(paintA,x,.002,z,.075,.011,1.26)
    }
  }
  apron.add(a.buildFixed('Survey marks'))
  for(const step of [ship,parked])for(const child of step.root.children)child.userData.ready?.then(()=>{
    child.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
    request()
  })
}

function cameraReset(next){
  stopTracking()
  cameraMode=next
  chosen('view',next)
  aim(true)
  request()
}
function aim(reset){
  const {a,b}=run.response.sample(time),port=slot.lane===2
  if(time<0)approaching(a,time)
  const visiting=run.service&&time>run.leave+3
  if(visiting)Object.assign(b,run.service.tow.pose(time-run.leave))
  const shot=directed(run,time,team.map(k=>k.at),camera.aspect,slot,other,stop,plan.scale)
  if(run.track)watchResponder(shot)
  if(run.witness)watchWitness(shot)
  chosen('jump',shot.chapter[2])
  if(cameraMode==='rescue'){
    scene.fog.density=.004
    const change=reset||cut!==shot.key
    cut=shot.key
    camera.fov=shot.fov
    camera.updateProjectionMatrix()
    if(change)camera.position.copy(shot.eye)
    else camera.position.add(old.copy(shot.at).sub(orbit.target))
    orbit.target.copy(shot.at)
    orbit.update()
    return
  }
  const fov=camera.aspect>1.1?39:Math.min(82,46/Math.max(.45,camera.aspect))
  const wide=1+.38*Math.max(0,1.24-camera.aspect)
  scene.fog.density=cameraMode==='top'?.0013:.0045
  if(visiting){
    focus.copy(b.p)
    if(cameraMode==='follow'&&time>run.leave+run.service.tow.ready){
      const site=run.service.site
      focus.copy(site.point(0,site.height,-1.22))
    }
    if(cameraMode==='top')viewpoint.set(0,95,1)
    else if(cameraMode==='deck')viewpoint.set(b.p.x+51,5.3,b.p.z-61)
    else viewpoint.copy(run.service.site.point(11,5,-19).sub(run.service.site.origin))
  }else if(cameraMode==='follow'){
    focus.copy(a.p)
    const weight=.29*Math.max(0,Math.min(1,(95-a.p.distanceTo(b.p))/52))
    focus.lerp(b.p,weight)
    viewpoint.set(port?-66:49,port?24:29,port?9:-55).multiplyScalar(wide*1.05)
  }else if(cameraMode==='deck'){
    focus.copy(a.p).lerp(b.p,.27)
    viewpoint.set(port?-126:77,6.3,port?27:-63)
  }else{
    focus.copy(a.p).lerp(b.p,.29)
    focus.y=0
    const h=Math.max(93,119/camera.aspect)*.5/Math.tan(fov*Math.PI/360)
    viewpoint.set(0,h,1)
  }
  camera.fov=fov
  camera.updateProjectionMatrix()
  if(reset){
    camera.position.copy(viewpoint)
    if(cameraMode!=='deck')camera.position.add(focus)
  }else if(cameraMode!=='deck'){
    camera.position.add(old.copy(focus).sub(orbit.target))
  }
  orbit.target.copy(focus)
  orbit.update()
}
function approaching(a,t,pose=incidentPose({...run,age:t},slot,other,stop,plan.scale).active){
  const h=.001,after=incidentPose({...run,age:t+h},slot,other,stop,plan.scale).active
  const center=p=>new T.Vector3(0,stop.keel,0).applyQuaternion(p.q).add(new T.Vector3(p.x-slot.x,p.y,p.z))
  a.p.copy(center(pose))
  a.v.copy(center(after)).sub(a.p).multiplyScalar(1/h)
  const v=after.yaw-pose.yaw
  a.w.y=Math.atan2(Math.sin(v),Math.cos(v))/h
}
function render(){
  if(!ready)return
  const t=time,solve=run.solve
  const {a,b}=run.response.sample(t),pose=incidentPose({...run,age:t},slot,other,stop,plan.scale)
  if(t<0)approaching(a,t,pose.active)
  pose.parked.z+=slot.z-other.z
  const event={...run,age:t}
  garage.update(event)
  for(const building of terminals)building.update(t)
  motors.update(event)
  medics.update(event)
  fx.update(event,ship,parked,pose.active)
  bay.update(event)
  inverse.makeTranslation(slot.x,0,slot.z)
  apron.updateWorldMatrix(true,false)
  for(const {row,actor,p,at} of team){
    if(row.sample(p,event,t)===false){actor.root.visible=false;continue}
    actor.show(p)
    actor.cast(marks,inverse)
    at.set(p.x-slot.x,p.y,p.z-slot.z)
  }
  if(t<run.begin||t>event.leave+(event.response.flight?.end??15.84))ship.root.visible=false
  else ship.step(pose.active,marks)
  parked.step(pose.parked,marks)
  marks.finish()
  const start=solve.sample(0)
  // The two pilots and deck marks use station coordinates in the game.
  // Centre the detached replay with the same transform on every layer.
  marksRoot.position.copy(apron.position)

  const impacts=solve.impacts.filter(h=>h.time<=t)
  const energy=impacts.reduce((sum,h)=>sum+h.lost,0)
  const rig=run.response.rig
  const moving=rig&&t>rig.atJack-1&&t<rig.lower
  const m=moving&&rig.motion(t)
  const u=t-run.leave,desk=run.service
  const onDuty=!!desk&&u>=3.11
  if(onDuty!==showingWork)fillChapters(onDuty)
  set('m1','Deck speed');set('u1','m/s');set('u4','m')
  set('speed',Math.hypot(a.v.x,a.v.z).toFixed(moving?2:1))
  set('m2',moving?'Working':'Yaw rate')
  set('u2',moving?'crew':'°/s')
  set('m3',moving?(rig.beam?'Tow force':'Line load'):'Energy lost¹')
  set('u3',moving?'kN':'MJ')
  set('m4',moving?'Pulled clear':'Ship pushed')
  if(moving){
    set('yaw',String(t>=rig.atLock?0:Math.round(m.hands)))
    set('loss',(t>=rig.atLock?0:m.tension/1000).toFixed(1))
    set('push',m.x.toFixed(2))
  }else{
  set('yaw',(a.w.y*180/Math.PI).toFixed(1))
  set('push',b.p.distanceTo(start.b.p).toFixed(2))
  set('loss',(energy/1e6).toFixed(2))
  }
  let title=t<run.begin?'Shift change':t<0?(pose.active.gear>0?'Gear down':'Final approach'):t<solve.touch?'Loss of lift':t<solve.duration?'Deck contact':'At rest'
  if(solve.failures.some(f=>f.breakage&&t>=f.breakage.time&&t<f.breakage.time+.57))title='Strut sheared'
  else if(t>solve.touch+.4&&t<solve.duration)title='Sliding'
  if(leak&&t>leak.start&&t<leak.end)title='Engine fire'
  if(impacts.length&&t<impacts[0].time+.5)title='Hull impact'
  title=run.response.phase(t,run.leave)??title
  if(solve.scrapes.some(h=>h.building&&h.time<=t&&t<h.time+.54))title='Secondary impact'
  if(!solve.settled&&t>=solve.duration-.001)title='End of recording'
  if(onDuty){
    const {step,tech,runner,height,open,topple}=desk.at(u),worker=tech[1]??tech[0]
    const stage=desk.events.findLast(v=>v.at<=u)
    const left=Math.max(0,desk.finish-u)
    title=u<desk.tow.ready?'Returning to the stand':step?.name??(u>desk.sign+8?'Released':stage?.label??'Crew en route')
    if(!step&&worker?.speed>.01&&u>desk.park)title=worker.y>0?'Boarding the lift':'Walking to station'
    const i=desk.stages.filter(op=>u>=op.end).length
    set('m1','Work left');set('speed',stamp(left).replace(' s',''));set('u1',left<60?'s':'')
    set('m2','Operations');set('yaw',String(i));set('u2','/ '+desk.stages.length)
    set('m3','Platform');set('loss',height.toFixed(2));set('u3','m')
    set('m4','Access');set('push',String(Math.round(open*100)));set('u4','%')
    if(runner?.visible&&runner.flying&&u>desk.run.dispatch&&u<desk.run.deliver){
      title=runner.returning?'Replacement inbound':'Collecting damaged pump'
    }
    if(topple){
      set('m3','Platform tilt');set('loss',String(Math.round(topple.a*180/Math.PI)));set('u3','°')
    }
    if(stage&&document.activeElement!==$('workSeek'))$('workSeek').value=String(stage.at)
  }
  set('phase',title)
  set('clock',stamp(t))
  $('time').value=t
  aim(false)
  const shadowAt=cameraMode==='rescue'&&t>solve.duration?orbit.target:a.p
  key.target.position.copy(shadowAt)
  key.position.set(-94,165,74).add(shadowAt)
  renderer.render(scene,camera)
}
const marksRoot=scene.getObjectByName('Apron shadows')
function request(){
  if(!frame)frame=requestAnimationFrame(tick)
}
function tick(now){
  frame=0
  if(playing&&last){
    time=Math.min(Number($('time').max),time+(now-last)/1000*Number($('rate').value))
    if(time>=Number($('time').max))play(false)
  }
  last=now
  render()
  if(playing)request()
}
function play(active){
  if(active&&time>=Number($('time').max))time=run.begin
  playing=active
  last=0
  set('play',playing?'Pause':time>=Number($('time').max)?'Replay':'Play')
  request()
}

const fields={
  v:[c=>c.speed,x=>x.toFixed(1)+' m/s'],
  force:[c=>c.brakes.thrust/1000,x=>Math.round(x).toLocaleString('en-US')+' kN'],
  mu:[c=>c.mu,x=>x.toFixed(2)],
  mass:[c=>c.mass/1000,x=>Math.round(x)+' t']
}
const settings={}
function field(id,value){
  settings[id]=value
  $(id).value=String(value)
  set(id+'Out',fields[id][1](value))
}
let showingWork=false
function jump(when){
  stopTracking()
  time=when
  cameraMode='rescue'
  chosen('view',cameraMode)
  cut=null
  play(true)
}
function fillChapters(work){
  showingWork=work
  $('chapters').replaceChildren()
  const desk=run.service
  let keys=work?['touch','survey','up','unlock','remove','runner','break','refit','proof','backup','litter','right','pass','signoff']:
    ['muster','inbound','touch','dispatch','foam','witness','clearance','aid','extraction','jacks','hook','hands','haul','righting','release','repair','exit']
  for(const [label,when,id] of run.shots){
    if(id==='inbound'&&!run.begin)continue
    if(!keys.includes(id)||work&&when<run.leave&&id!=='touch'||!work&&when>run.leave)continue
    const btn=document.createElement('button')
    btn.textContent=work&&id==='touch'?'← Landing':label
    btn.dataset.jump=id
    btn.title='Watch from '+stamp(when)
    btn.onclick=()=>jump(when)
    $('chapters').append(btn)
  }
  if(!work&&desk){
    const btn=document.createElement('button')
    btn.textContent='Work order →'
    btn.className='work'
    btn.onclick=()=>jump(run.leave+desk.events[0].at)
    $('chapters').append(btn)
  }
}
function respond(){
  const options=$('helpers').value==='auto'?{}:{hands:Number($('helpers').value)}
  const r=run.response=recoveryPlan(run,slot,other,options)
  emergencyPlan(run,slot,other,{crew:crossing})
  run.leave=r.ready+1.85
  run.service=serviceOrder(run,slot,other,{service:$('service').value,survey:$('surveyor').value,proof:$('proof').value,crew})
  const flightPlan=prepareDispatch(run)
  run.track=run.witness=null
  const medical=$('medical')
  medical.hidden=!run.emergency
  medical.style.display=run.emergency?'block':'none'
  medical.replaceChildren(new Option('Follow someone on the apron…',''))
  for(const w of run.emergency?.workers??[]){
    const a=w.call
    const name=a&&w.hive?(w.kind==='limp'?'Ktlitan escort':'Ktlitan cradle'):a?(w.kind==='limp'?'Walking assist':'Stretcher'):'Witness '+(w.index+1)
    const row=(title,t)=>Number.isFinite(t)&&medical.add(new Option(name+' · '+title,w.index+'@'+t))
    row(a?'impact':'reaction',w.retreat-1.82)
    if(a){
      row('arrival',a.route.at-2.6)
      row('first aid',a.transfer.aid-3.71)
      if(w.hive&&a.transfer.deploy)row('footrests',a.transfer.deploy-2.58)
      row('lift',a.transfer.lift-2.63)
      row('transfer',a.transfer.carry-.57)
      row('boarding',a.transfer.board-4.07)
    }
  }
  const units=$('dispatch')
  units.replaceChildren(new Option('Follow a response unit…',''))
  const add=(name,id,start)=>{
    if(!Number.isFinite(start))return
    units.add(new Option(name,id+'@'+start))
  }
  for(const [id,title] of [[0,'Fire unit'],[24,'Winch'],[20,'Lift'],[1,'Inspection unit'],
    [28,'Reserve fire unit'],[27,'Access lift'],[35,'Parts station'],[34,'Parts courier'],[26,'Camera'],[30,'Medics'],[31,'Medics 2'],[14,'Wing lift'],[16,'Tractor'],[18,'Return tug'],[6,'Salvage']]){
    const path=flightPlan.routes.filter(k=>k.id===id).sort((a,b)=>a.launch-b.launch)[0]
    if(!path)continue
    add(title+' · dispatch',id,path.launch-.28)
    if(path.drop)add(title+' · touchdown',id,path.drop-7.5)
    if(path.launch>=0&&path.finish<run.leave+(run.service?.finish??0))add(title+' · return',id,path.finish-7.51)
  }
  const ambulance=run.service?.proof?.call?.route
  if(ambulance)add('Workshop medics · dispatch',ambulance.id,ambulance.launch-.28)
  run.shots=chapters(run)
  leak=r.leak
  const g=r.rig
  chosen('load',Math.round(run.initial.mass/1000))
  $('helpers').options[0].textContent=!g?'Off duty':g.beam?'Stand clear':'Auto · '+g.hands+' crew'
  $('helpers').disabled=!g||g.beam
  set('task',g?(g.beam?'Tractor pair':'Twin winches')+' · '+(g.stationary?'Vertical lift':g.rope.length.toFixed(1)+' m in '+seconds(g.rope.duration)):'Inspection only')
  set('clearance',g?(g.beam?(g.check.reason[0]??'Lifting in place'):'Lift height '+g.check.minY.toFixed(2)+'–'+g.check.maxY.toFixed(2)+' m'):'')
  $('task').title=g?.beam?g.check.reason.join(' · '):''
  const desk=run.service
  fillChapters(false)
  set('jobName',desk?desk.label+' · '+duration(desk.finish-desk.start):'No impact · No repairs')
  const seek=$('workSeek')
  seek.replaceChildren(new Option('Jump to work order…',''))
  seek.disabled=!desk
  $('proof').disabled=!desk
  if(desk)for(const event of desk.events)seek.add(new Option(stamp(run.leave+event.at)+'  '+event.label,String(event.at)))
  const solver=run.solve,hit=solver.impacts[0]
  const end=solver.settled?run.leave+(run.service?.finish??r.flight?.end??6.2):solver.duration
  const first=run.shots[0][1]
  $('time').min=first
  $('time').max=end.toFixed(3)
  $('markers').replaceChildren()
  for(const t of [solver.touch,hit?.time,leak?.start,solver.duration,...run.shots.slice(1).map(r=>r[1])]){
    if(!Number.isFinite(t))continue
    const i=document.createElement('i')
    i.style.left=(t-first)/(end-first)*100+'%'
    $('markers').append(i)
  }
  cut=null
}
function solve(){
  const fault=$('failure').value
  const thruster=fault==='auto'?initial.thruster:fault==='gear'?0:Number(fault)
  const c={...initial,thruster,mass:1000*settings.mass,speed:settings.v,mu:settings.mu,
    brakes:{...initial.brakes,thrust:settings.force*1000}}
  const solver=solveSkid(slot,other,{...c,maxTime:c.speed>90?92:30})
  run={initial:c,begin:c.speed>110?0:-6.85,age:0,leave:60,key:defaultKey,solve:solver}
  run.windows=skidWatch(slot,other,traffic,departures(traffic,slot)).incident(scenario[caseID][1]).windows
  respond()
  const hit=solver.impacts[0]
  let outcome='Clear of the other ship'
  if(hit){
    outcome=hit.speed.toFixed(1)+' m/s at contact'
  }else{
    // A near miss needs a separate distance pass outside the collision skin.
    const pair=contactPair(solver.model,other.type)
    let gap=10
    for(let u=0;u<=solver.duration+1/60;u+=1/60){
      const {a,b}=solver.sample(u)
      const near=pair.query(a,b,gap)
      if(near)gap=near.gap
    }
    if(gap<10)outcome=gap.toFixed(2)+' m clearance'
  }
  set('result',outcome)
  $('result').classList.toggle('impact',!!hit)
  set('touch',seconds(solver.touch))
  set('hit',hit?seconds(hit.time):'None')
  for(const [name,at] of [['touch',solver.touch],['hit',hit?.time],['fire',leak?.start]]){
    const el=$(name).parentNode
    el.classList.toggle('seek',Number.isFinite(at))
    if(Number.isFinite(at)){
      el.tabIndex=0
      el.setAttribute('role','button')
      el.title='Pause the replay here'
      el.onclick=()=>{time=at+.028;play(false);request()}
      el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}}
    }else{
      el.onclick=el.onkeydown=null
      el.removeAttribute('role')
      el.removeAttribute('tabindex')
      el.removeAttribute('title')
    }
  }
  set('severity',solver.damage.name)
  set('debris',String(solver.parts.length))
  set('fire',leak?seconds(leak.start):'None')
  time=run.begin
  ready=true
  cameraReset(cameraMode)
  render()
  play(true)
}
async function reload(index){
  if(busy)return
  busy=true
  play(false)
  set('status','Computing contacts…')
  const controls=document.querySelectorAll('button,#tuning input,#failure,#time')
  $('helpers').disabled=true
  controls.forEach(b=>b.disabled=true)
  try{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    if(index!==undefined){
      caseID=index
      $('helpers').value='auto'
      ready=false
      setScene(index)
      for(const [k,[read]] of Object.entries(fields))field(k,read(initial))
      await Promise.all([ship,parked].flatMap(s=>s.root.children.map(c=>c.userData.ready)))
      if(!ship.skin()||!parked.skin()||!ship.shoe())throw Error('Could not open the ship models.')
    }
    solve()
    // The three medical chapters start at their procedure. The impact,
    // dispatch and full arrival remain available on the same timeline.
    const cue={6:'footrests',7:'lift',8:'lift'}[index]
    if(cue){
      const choice=Array.from($('medical').options).find(o=>o.text.endsWith(' · '+cue))
      if(choice){
        $('medical').value=choice.value
        $('medical').onchange()
      }
    }
    set('status','')
  }catch(e){
    console.error(e)
    set('status',e.message)
    set('phase','Replay unavailable')
  }finally{
    busy=false
    controls.forEach(b=>b.disabled=false)
    $('helpers').disabled=!run?.response?.rig||run.response.rig.beam
  }
}
for(const id of Object.keys(fields))$(id).oninput=()=>{
  field(id,Number($(id).value))
  set('status','Run the simulation to apply changes.')
}
$('failure').onchange=()=>reload()
$('tuning').onsubmit=e=>{e.preventDefault();reload()}
$('reset').onclick=()=>reload(caseID)
function setSpeed(v){
  field('v',Math.min(Number($('v').max),v))
  reload()
}
$('faster').onclick=()=>setSpeed(settings.v*1.1)
$('original').onclick=()=>setSpeed(initial.originalSpeed)
for(const btn of all('boost'))btn.onclick=()=>setSpeed(Number(btn.dataset.boost))
for(const btn of all('load'))btn.onclick=async()=>{
  if(busy)return
  $('helpers').value='auto'
  field('mass',Number(btn.dataset.load))
  const lastRun=run
  await reload()
  if(run===lastRun||!run?.response)return
  const g=run.response.rig
  jump(g?g.atJack-(g.beam?1.8:.35):run.response.inspect)
}
function stopTracking(){
  if(run)run.track=run.witness=null
  $('dispatch').value=$('medical').value=''
}
$('dispatch').onchange=()=>{
  const choice=$('dispatch').value
  if(!choice){stopTracking();request();return}
  const [id,start]=choice.split('@').map(Number)
  jump(start)
  $('dispatch').value=choice
  run.track=run.response.dispatch.routes.find(r=>r.id===id&&r.launch-.31<=start&&start<r.finish+1.62)
}
$('medical').onchange=()=>{
  const choice=$('medical').value
  if(!choice){stopTracking();request();return}
  const [i,at]=choice.split('@').map(Number)
  jump(at)
  $('medical').value=choice
  run.witness=run.emergency.workers[i]
}
function watchWitness(shot){
  const w=run.witness,a=w.call,b=team[w.index+8]
  const y=new T.Vector3(0,1,0),yaw=w.route?.yaw??0,sign=w.index%2?1:-1
  const onGround=a&&time>w.fall.at+1.35&&time<a.transfer.lift
  const lift=a&&time>=a.transfer.lift
  const board=lift&&time>a.transfer.board-3.81
  const coming=a&&time>a.route.at-4&&time<a.transfer.aid-5
  let offset=board?[3.87,1.29,-4.36]:coming?[8.84,5.83,-3.36]:onGround?[4.46,1.24,-2.29]:
    lift?[4.31,1.13,2.39]:[7.62*sign,2.61,6.32]
  if(w.hive&&onGround)offset=w.kind==='limp'?[-3.04,1.04,1.97]:[1.85,1.16,3.57]
  if(w.hive&&lift&&!board)offset=w.kind==='limp'?[-3.58,.68,1.57]:[3.74,.81,1.73]
  if(a&&time>=a.transfer.board-1.7){
    offset=[1.83,1.07,-4.72]
    if(time>a.route.end+2.54){stopTracking();return}
    shot.at.copy(a.landing)
    shot.at.y+=1.08
  }else{
    shot.at.copy(b.at)
    shot.at.y+=onGround?.52:.96
    if(coming)shot.at.lerp(a.landing,.49)
  }
  shot.eye.copy(shot.at).addScaledVector(new T.Vector3(...offset).applyAxisAngle(y,yaw),
    Math.max(1,1.43/camera.aspect))
  shot.key='aid-'+w.index+'-'+offset[0]
  shot.fov=coming?51:39
  set('phase',board?'Boarding':coming?'First responders':lift?w.hive?w.kind==='limp'?'Guarded walk':'Ktlitan cradle':w.kind==='limp'?'Assisted walk':'Stretcher team':
    onGround?time<a.transfer.aid?'Waiting for aid':'First aid':'On the apron')
}
function watchResponder(shot){
  const f=run.track,station=run.response.station
  const {right,inboard}=station
  const cargo='drop' in f
  const tail=time>f.end
  const u=tail?f.finish-time:time-f.launch
  const point=tail?f.back:f.out
  let at,side,distance,height,key,phase
  if(cargo&&time>=f.at&&time<=f.end){
    if(time>f.drop+5&&time<f.pickup-5){stopTracking();return}
    const leaving=time>f.drop+5
    at=(leaving?f.back:f.out).dest.clone()
    at.y+=1.83
    side=9.62;distance=8.17;height=4.13;key='pad'
    phase=leaving?'Collecting equipment':'Unloading equipment'
  }else if(time>=f.at&&time<=f.end||time>f.finish+1.62){
    stopTracking()
    return
  }else{
    const leg=point.sample(u)
    at=leg.p.clone()
    const loading=u<4.65
    if(cargo)at.y+=2.47
    side=loading?(cargo?4.11:2.2):(cargo?-9.13:-4.87)
    distance=loading?(cargo?12.91:9.5):(cargo?-12.76:-6.82)
    // Look through the actual inspection slot until the shutter clears.
    height=loading?(cargo?3.31:.12+1.77*leg.active):(cargo?9.31:6.52)
    key=loading?'launch':'outside'
    phase=loading?tail?'Docking at station':'Launching from station':tail?'Returning to station':'Responding'
  }
  shot.eye=at.clone().addScaledVector(right,side).addScaledVector(inboard,distance)
  shot.eye.y+=height
  shot.at=at;shot.key=key+f.id
  shot.fov=(cargo?39:34)*Math.max(1,1.25/camera.aspect)
  set('phase',phase)
}
$('proof').onchange=()=>{
  if(!run?.service)return
  respond()
  if(run.service)jump(run.leave+run.service.proof.at-3.28)
}
$('surveyor').onchange=$('service').onchange=()=>{
  if(!run?.solve.impacts.length)return
  respond()
  if(run.service)jump(run.leave+run.service.events[0].at)
}
$('workSeek').onchange=()=>{
  if($('workSeek').value!=='')jump(run.leave+Number($('workSeek').value))
}
$('helpers').onchange=()=>{
  if(!run?.response.rig)return
  respond()
  time=run.response.rig.push-.62
  cameraMode='rescue'
  chosen('view',cameraMode)
  play(true)
}
$('restart').onclick=()=>{stopTracking();time=run.begin;cut=null;play(true)}
$('play').onclick=()=>play(!playing)
$('time').oninput=()=>{play(false);time=Number($('time').value);request()}
for(const b of all('case'))b.onclick=()=>reload(Number(b.dataset.case))
for(const b of all('view'))b.onclick=()=>{if(ready)cameraReset(b.dataset.view)}
orbit.addEventListener('change',request)
document.addEventListener('visibilitychange',()=>{last=0})
window.addEventListener('keydown',e=>{
  if(!e.defaultPrevented&&e.code==='Space'&&!['BUTTON','SELECT','INPUT'].includes(e.target.tagName)){
    e.preventDefault()
    if(!busy)play(!playing)
  }
})
new ResizeObserver(()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  if(ready){aim(true);request()}
}).observe(canvas)
function openChapter(){
  const key=location.hash.slice(1).toLowerCase()
  const buttons=Array.from(document.querySelectorAll('button[data-case]'))
  const match=key&&buttons.find(b=>{
    const label=b.textContent.trim().toLowerCase()
    return label.replace(/^\d+\s*/,'').replaceAll(' ','-')===key||b.querySelector('.number').textContent===key
  })
  reload(match?Number(match.dataset.case):Number(document.documentElement.dataset.start||0))
}
addEventListener('hashchange',openChapter)
openChapter()
