import * as T from 'three'
import { pierCrew } from './pier-crew.js'
import { seedOf } from '../../hangar-traffic.js'
import { mountHull } from './fleet-model.js'
import { disposeAssembly } from './assembly.js'
import { createCargoLaunch } from './cargo-launch.js'
import { angle,gateX,gateZ } from './freight.js'
import { bayX,bayZ } from './work-orders.js'
import { createShopCraft } from './shop-craft.js'
import { createYardVehicle } from './yard-vehicles.js'
import { createRobot } from './robots.js'
import { pier,counterSeats } from './pier.js'
import { concourse,galleryRoles } from './concourse.js'
import { incident } from './incidents.js'
import { stores } from './stores.js'
import { plaza } from './plaza.js'
import { groundShadows } from './ground-shadows.js'
import { occupy,release } from './floor.js'
import { unit } from './parking.js'
import { shift,workers } from './shift.js'

const {PI,sin,cos}=Math
function visitCraft(script,wake) {
  const {paint:seed,freight,kind}=script.job
  if(kind==='plaza')return plaza(script)
  const id=freight?'cargo-launch':seed&1?'shop-craft-interceptor':'shop-craft'
  const root=new T.Group()
  root.name='Turntable · '+id
  root.rotation.y=freight?angle:0
  const marks=groundShadows(root,1)
  marks.stamp(id,0,.034,0,0)
  marks.finish()
  const state={},fields=['open','power','alarm','blown','lift']
  let craft,proxy,loading,ready=false,disposed=false
  let visible=false,detail=false,clock=0
  // Hull and occlusion travel on the same lift. Do not expose the shadow
  // on an empty platform while the first asset for this job is streaming.
  function present() {
    if(disposed)return
    const near=ready&&(detail||!proxy)
    root.visible=visible&&(near||!!proxy)
    if(proxy)proxy.visible=!near
    if(craft)craft.root.visible=near
    if(root.visible&&near)craft.update(clock,state)
  }
  function loaded() {
    if(disposed)return
    present()
    wake?.()
  }
  return {root,update(time,people,floor,frame,eye) {
    const tow=frame.script.read('tow',time)*1.31
    if(freight)root.position.set(gateX,0,gateZ)
    else root.position.set(bayX,0,bayZ+tow)
    const size=eye?eye.sample(root.position.x,2.5-8.72*frame.pit,root.position.z,12):Infinity
    visible=!!size
    if(!size){root.visible=false;return}
    clock=time
    detail=size>9||proxy===false
    for(const key of fields)state[key]=frame.script.read(key,time)
    if(detail&&!craft){
      craft=freight?createCargoLaunch({seed}):createShopCraft({seed})
      root.add(craft.root)
      root.userData.ready=craft.ready.then(model=>{
        ready=!!model
        loaded()
      })
    }
    if(!detail&&!loading){
      loading=mountHull(root,id+'-far',model=>{proxy=model})
      loading.then(model=>{
        if(!model)proxy=false
        loaded()
      })
    }
    present()
    if(root.visible&&state.blown>.9&&frame.pit<.19)
      floor.stamp('plinth',-2.1,.022,bayZ+1,0,1.82,.91)
  },dispose(){
    disposed=true
    craft?.dispose()
    disposeAssembly(root)
  }}
}

function performer(crew,id,accent,side,hire) {
  const seed=seedOf(crew.seed,side,id)
  if(id==='rescue'||id==='courier')return createYardVehicle(id,{seed})
  if(id==='tractor')return createRobot('tug',accent)
  return hire({species:crew.species[seed%crew.species.length],faction:crew.faction,seed,role:'haul'})
}

function activity(s,time,people,crew,accent,side,root,marks,hire) {
  for(const [id,path] of Object.entries(s.cast)) {
    if(id==='pet')continue
    const actor=people[id]??=performer(crew,id,accent,side,hire)
    const mesh=actor.root
    if(!mesh.parent)root.add(mesh)
    const p=path.pose(time,actor.pose??={})
    const flyer=id==='rescue'||id==='courier'
    const tool=id==='tractor'
    if(flyer||tool||id==='runner'||id==='passenger') {
      const live=id==='passenger'?time>=s.reveal && time<=s.escape:
        time>=path.pieces[0].end-.24 && time<path.at
      mesh.visible=live
      if(!live)continue
    }
    const stature=mesh.userData.stature??1
    if(p.action==='repair')p.z+=.91*(stature-1)*p.blend
    else if(p.from==='repair')p.z+=.91*(stature-1)*(1-p.blend)
    mesh.position.set(p.x,p.y,p.z)
    mesh.rotation.y=p.yaw
    if(flyer)actor.update(time,{distance:p.distance,speed:p.speed,active:s.read(id==='rescue'?'response':'dispatch',time),load:s.read('package',time)})
    else if(tool)actor.update(time,p.distance,0)
    else actor.update(p.seconds,p.action,p)
    if(tool||flyer)marks.stamp('pool',p.x,.037,p.z,p.yaw,.99,tool?2.17:.89,.71)
  }
}

// Explicitly cast parts (for example Tavi Kel) are unique guests on the
// bow. A nearby patron can stop to watch before resuming their own errand.
function guests(crew,side) {
  if(side!=='bow')return []
  return (crew.actors||[]).map((spec,i)=>({...spec,role:spec.action??'idle',
    faction:spec.faction??crew.faction,seed:spec.seed??seedOf(crew.seed,i)}))
}
function guest(actor,i,t) {
  const {root}=actor
  const role=root.userData.role
  const offset=i*.838
  const walking=role==='walk'||role==='haul'||role==='run'
  const x=[-1.34,10.17,13.56,-11.78,8.89,4.69,-8.32,-2.97][i]
  const z=[1.49,-3.43,-6.46,1.91,1.11,-5.88,1.75,2.033][i]
  if(walking) {
    const path=(t*(role==='run'?2.8:1.15)+i*3.33)%47
    const a=path<23.5?1:-1
    root.position.set(a*(path%23.5-11.75),0,2.36)
    root.rotation.y=a*PI/2
  } else {
    root.position.set(x,0,z)
    root.rotation.y=-.047*x
  }
  actor.update(t+offset,role)
}

export function district(crew,bay,lane,accent,gpu=false,wake) {
  const {side}=bay
  const root=new T.Group()
  root.name='Pier · '+side
  root.position.set(bay.x,bay.y,bay.z)
  root.rotation.y=bay.yaw
  const order=shift(crew,side)
  const list=workers(crew,side)
  const active=list.length>0
  const named=guests(crew,side)
  const gallery=[]
  const people={},staff=[],special=[]
  const team=pierCrew(root,bay.wall)
  const hires=list.map(spec=>()=>{people[spec.id]=team.hire(spec)})
  for(const spec of named)hires.push(()=>special.push(team.hire(spec)))
  crew.staff?.forEach((species,i)=>{
    if(!bay.wall)return
    hires.push(()=>{staff[i]=team.hire({species,role:galleryRoles[i],faction:crew.faction,
      outfit:i===1||i===4?'off-duty':'uniform',seed:seedOf(crew.seed,'hall',i,side)})})
  })
  let dock,hall,fx,items,marks,display,craftKey
  const bulbs=[]
  function build() {
    const seats=counterSeats(list)
    dock=pier(root,accent,lane,side,seats)
    occupy(bay,root)
    hall=concourse(root,accent,crew,(_species,_role,i,step)=>{
      gallery.push({actor:staff[i],step})
      root.add(staff[i].root)
    },side,bay.wall)
    marks=groundShadows(root,384)
    const fixed=groundShadows(root,15)
    for(const x of seats){
      fixed.stamp('shoe',x,.011,-7.94,0,.81,.81)
      fixed.stamp('pool',x+.045,.012,-7.94,0,.82,.89,.53)
    }
    fixed.stamp('shoe',6.38,.015,-1.16,0,1.83,1.83,.78)
    fixed.stamp('plinth',1.36,.015,-5.24,0,1.51,.99)
    for(const x of [1.27,-13.52])fixed.stamp('plinth',x,.016,-1.664,0,.66,.82)
    if(bay.wall){
      fixed.stamp('plinth',6.036,.014,-9.188,0,7.07,1.89,.72)
      fixed.stamp('sill',6.036,.017,-9.188,0,7.21,1.41,.71)
      fixed.stamp('plinth',-7.13,.018,-11.73,0,11.8,4.9,.75)
    }
    fixed.finish()
    if(active) {
      fx=incident(root,gpu)
      items=stores(root)
    }
    for(const person of special)root.add(person.root)
    // Fixed count lighting avoids a shader recompile when a spark goes out.
    for(const [x,y,z,color,power] of [[-3.82,5.41,4.64,0xffe6c7,.022],[6.48,4.06,-2.2,0xffc393,.014],[-5.73,8.13,-17.33,0x90daff,.01]]) {
      const light=new T.PointLight(color,power*(unit*100)**2,15.9*unit,2)
      light.position.set(x,y,z)
      root.add(light)
    }
    for(const object of root.children)if(object.isPointLight)bulbs.push(object)
  }
  function draw(time,eye) {
    let door=0,lamp
    if(active) {
      const frame=order(time),{local:t,script:s}=frame
      const {paint,kind,i}=s.job
      const key=kind==='plaza'?i:kind+paint
      if(key!==craftKey) {
        display?.dispose()
        display=visitCraft(s,wake)
        dock.lift.add(display.root)
        craftKey=key
      }
      dock.lift.position.y=-8.72*frame.pit
      door=Math.max(s.read('escort',t),s.read('return',t))
      for(const id in people)people[id].root.visible=!!s.cast[id]
      activity(s,t,people,crew,accent,side,root,marks,team.hire)
      display.update(t,people,marks,frame,eye)
      lamp=fx(frame,people)
      items.update(frame,people)
    }
    for(const {actor,step} of gallery)step(actor,time)
    for(const [i,a] of special.entries())guest(a,i,time)
    hall(time,door)
    team.finish(lamp)
    marks.finish()
  }
  let restore=false
  return {root,get ready(){return !!dock},get restore(){return restore},illuminate(active) {
    for(const light of bulbs)light.visible=active
  },update(time,early,camera,preview) {
    if(!dock) {
      while(hires.length) {
        hires.shift()()
        if(early)return
      }
      build()
    } else if(early && display&&!restore)return
    restore=!!preview
    const eye=team.begin(camera,marks,preview)
    draw(time,eye)
  },dispose() {
    release(bay,root)
    team.dispose()
    items?.detach()
    display?.dispose()
    for(const actor of [...special,...staff,...Object.values(people)])actor?.dispose()
    disposeAssembly(root)
  }}
}
