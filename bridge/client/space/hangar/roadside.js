import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {plating} from '../models/plating.js'
import {Assembly,paint,steel,black,dark,silver,disposeAssembly} from './assembly.js'
import {groundShadows} from './ground-shadows.js'
import {DESK_CONTROLS,createRoadConsoles} from './road-console.js'
import {carriage} from './departures.js'
import {pressTruck,stations} from './rescue-crew.js'
import {skidAt} from './spill-dynamics.js'
import {eventAge} from './traffic-order.js'
import {createSpillKit,spillStops,spillCratePose} from './spill-kit.js'

const {sin,cos,atan2,hypot,min,max,abs,PI}=Math
const level=.067
const mix=(a,b,u)=>a+(b-a)*u
const fade=T.MathUtils.smoothstep
const turn=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
const targets=new WeakMap(),casePose={}
const back=.8

// Route and grip points are in the same frame as the road, in metres.
// Keep the optional volunteer's identity, proportions and posting intact.
function place(p,base,x,z,h=0){
  const c=cos(base.yaw),s=sin(base.yaw)
  p.x=base.x+x*c+z*s
  p.y=(base.y??level)+h
  p.z=base.z+z*c-x*s
}

// From start-.8 to start+4.35. The weight comes up from the knees,
// followed by a short carry and a level handoff to the powered forks.
// Hands remain on the actual rotating front face of the case.
export function pushCrate(job,index,age,person){
  const stop=spillStops[index],r=age-stop.start
  const p=spillCratePose(index,age,casePose)
  const down=fade(r,-.8,0),lift=fade(r,0,.85)
  const angle=down*p.yaw
  place(person,job.base,p.x+back*sin(angle),p.z+back*cos(angle))
  // A borrowed porter may arrive from a blended movement cue. The
  // previous route sample cannot influence a seek into the handoff.
  person.time=person.seconds=age
  person.from=null
  person.fromTime=0
  person.blend=1
  person.yaw=job.base.yaw+PI+angle
  person.form='full'
  person.action=r<=.85?'stoop':'push'
  person.reach=down*(1-lift)
  person.feet=null
  person.bite=0
  person.prop=false
  person.distance=hypot(p.x-stop.x,p.z-stop.z)
  const u=min(1,max(0,(r-.85)/3.5))
  person.speed=6*u*(1-u)*hypot(stop.bed-stop.x,1.45-stop.z)/3.5
  let grips=targets.get(person)
  if(!grips)targets.set(person,grips={right:{},left:{}})
  const a=cos(p.yaw),b=sin(p.yaw)
  // Grip from the middle of the glove or the broad distal cap of a
  // Ktlitan forelimb. Both reach 5–6 cm beyond the animation pivot.
  const gripDepth=.377
  for(let i=0;i<2;i++){
    const point=i?grips.left:grips.right
    const x=i?-.241:.241
    place(point,job.base,p.x+mix(x,x*a+gripDepth*b,down),
      p.z+mix(.614,gripDepth*a-x*b,down),mix(.986,p.y,down))
  }
  person.left=grips.left
  person.right=grips.right
  return person
}

// Two inspection desks flank the recessed pad. Their attendants work
// normal shifts here, long before and after an incident. The driver
// leaves through a roof hatch, then boards through the upright cab.
// Each record is [seconds, X, Z, action, facing, height, reach].
const watches=[
  [
    [0,-4.55,5.74,'diag',0],[.28,-4.55,5.74,'panic',2.41],
    [1.52,-4.55,5.74,'hurry'],[3.16,-3.93,3.17,'wave',-1.9],
    [5.14,-3.93,3.17,'point',2.02],[6.36,-3.93,3.17,'stroll'],
    [8.72,-3.94,3.82,'scan',2.33],[10.82,-3.94,3.82,'point',1.52],
    [12.47,-3.94,3.82,'run'],[13.093,-3.4,2.53,'run'],
    [13.79,-1.754,2.5,'push',PI],[16.72,-1.754,2.5,'run',-1.343],
    [17.2,-3.014,2.73,'run'],[17.58,-3.303,3.481,'run',1.11],
    [17.906,-3.138,4.283,'run',1.11],[18.2,-2.39,4.392,'stoop',PI],
    [23.35,-1.87,2.25,'back',PI],[24.47,-2.23,3.54,'walk'],
    [26.04,-3.61,4.12,'cheer',1.84],[27.53,-3.61,4.12,'wave',1.83],
    [30.29,-3.61,4.12,'applaud',1.73],[32.49,-3.61,4.12,'stroll'],
    [33.78,-4.59,3.92,'inspect',2.48],[36.32,-4.59,3.92,'greet',.41],
    [39.79,-4.59,3.92,'stroll'],[42.33,-4.55,5.74,'diag',0],[44,-4.55,5.74,'diag',0],
  ],[
    [2.23,1.63,2.15,'stoop',0,.286,.93],[3.06,1.63,3.31,'stoop',0,.032,.84],
    [3.83,1.922,4.573,'stoop',0,0,0],[4.11,1.922,4.573,'relief',1.44],
    [5.86,1.922,4.573,'walk'],[7.18,1.71,3.98,'inspect',PI],
    [9.47,1.71,3.98,'point',-1.94],[11.8,1.71,3.98,'stroll',PI],
    [12.67,1.678,3.741,'push',PI],[16.52,1.678,3.741,'back',PI],
    [17.38,1.747,4.396,'hurry'],[18.13,.982,4.828,'hurry'],
    [19.14,-.164,5.521,'walk'],[19.953,-.86,5.113,'stoop',PI,0,0],[20.2,-.86,5.113,'stoop',PI,0,0],
    [25.35,-.86,2.25,'back',PI],[26.53,-1.04,4.47,'run'],
    [27.78,1.59,4.21,'hurry',PI],[28.54,1.59,2.38,'wave',-1.77],
    [28.82,1.59,2.38,'stoop',PI],[29.95,1.59,.454,'stoop',PI,.608,.81]
  ],[
    [0,4.55,5.74,'scan',0],[.48,4.55,5.74,'point',-2.36],
    [1.33,4.55,5.74,'hurry'],[2.92,3.482,4.47,'guide',-2.26],
    [4.3,3.482,4.47,'chat',-1.51],[6.21,3.482,4.47,'walk'],
    [7.79,3.66,3.11,'inspect',-2.34],[10.41,3.66,3.11,'point',-1.22],
    [12.31,3.66,3.11,'diag',-2.34],[14.17,3.66,3.11,'scan',-2.31],[16.76,3.66,3.11,'relief',-2.07],
    [17.96,3.66,3.11,'stroll'],[20.33,2.16,4.75,'walk'],
    [22.2,.55,4.47,'stoop',PI],[27.35,.15,2.25,'back',PI],
    [28.43,-.21,3.62,'greet',2.12],[29.62,-.21,3.62,'wave',2.36],
    [31.87,-.21,3.62,'walk'],[35.53,4.55,5.74,'scan',0],[36,4.55,5.74,'scan',0]
  ]
]

function heading(a,b) {
  return a[4]??atan2(b[1]-a[1],b[2]-a[2])
}

// Short eased acceleration and braking around a constant-speed middle.
// Feet are driven by signed distance, including the backward steps.
function follow(p,base,path,t){
  let i=0
  while(i+2<path.length&&path[i+1][0]<=t)i++
  const a=path[i],b=path[i+1],span=b[0]-a[0],age=t-a[0]
  const u=min(1,max(0,age/span)),f=min(.32,.251/span)
  const ramp=u<f?u*u/(2*f):u>1-f?1-f-(1-u)**2/(2*f):u-f/2
  const travel=ramp/(1-f),d=hypot(b[1]-a[1],b[2]-a[2])
  place(p,base,mix(a[1],b[1],travel),mix(a[2],b[2],travel),mix(a[5]??0,b[5]??0,travel))
  const angle=heading(a,b),previous=i?heading(path[i-1],a):angle
  let yaw=turn(previous,angle,fade(age,0,min(.374,span)))
  if((b[3]==='stoop'||b[3]==='push')&&b[4]===PI)yaw=turn(yaw,PI,fade(age,max(0,span-.453),span))
  if(a[3]==='stoop'&&a[4]===PI)yaw=PI
  p.yaw=base.yaw+yaw
  const reverse=a[3]==='back'
  p.action=reverse?'walk':a[3]
  p.reach=mix(a[6]??1,b[6]??1,travel)
  if(d>0){
    p.distance=(reverse?-d:d)*travel
    p.speed=(reverse?-d:d)/span
    if(b[3]==='stoop'&&b[4]===PI&&span-age<.22){
      p.action='stoop'
      p.reach=0
    }
  }else p.speed=0
}

const clampedTurn=(t,a,b)=>min(1,max(0,(t-a)/(b-a)))
// The service rail has two touch pads, not a tablet held in mid-air.
// Alternate a dispatch code with a check of the overhead route display.
// Keep the touch clock continuous when the 27-second patrol wraps.
const taps=[[1.64,2.01,2.38,4.37,6.96,7.38,9.87],[3.24,4.93,5.35,7.92,10.53]]
function consoleDuty(p,base,sign,q,fadeIn,controls){
  const s=p.seed%2
  const stagger=(p.seed%13-6)*.031
  const t=q+stagger
  const reach=fade(q,.61,1.42)*(1-fade(q,10.94,p.tuck?11.4:11.89))*fadeIn
  if(reach<=0)return
  p.action='console'
  p.blend=reach
  p.from='idle'
  p.fromTime=p.time
  p.desk=controls
  let look=0,lower=0
  for(let i=0;i<2;i++){
    const key=DESK_CONTROLS[i]
    const side=i?'left':'right'
    const point=p[side]=controls[side]
    let press=0,ready=0
    for(const at of taps[i^s]){
      const dt=t-at
      press+=fade(dt,-.141,-.026)*(1-fade(dt,.035,.167))
      ready=max(ready,fade(dt,-.48,-.13)*(1-fade(dt,.151,.49)))
    }
    // Clear the rim as the second hand draws back to rest.
    const lift=(1-press)*(.049+.013*cos(t*3.1+i))+.029*(1-ready)
    place(point,base,sign*4.55+key.x+.047*sin(t*2.16+i*4)*(1-press),
      key.z-(1-ready)*.157-(1-press)*.021,key.y+lift)
    point.press=press
    look+=(i?1:-1)*ready
    lower=max(lower,ready)
  }
  controls.look=look
  controls.lower=lower
  controls.clock=t
}
function work(p,base,index,age,seed,time,controls){
  const sign=index===0?-1:1
  // Settle back at a panel on both sides of the intervention. A quiet
  // shift includes a short patrol and a check of approaching traffic.
  const t=((time+seed%27)%27+27)%27
  const mixIn=age<0?fade(-age,0,4):fade(age,index?36:44,index?40:48)
  const outward=t<15
  const start=outward?5:15,elapsed=t-start
  const duration=4,ramp=.47
  const end=min(elapsed,duration-elapsed)
  const u=end<ramp?max(0,end)**2/(2*ramp):end-.5*ramp
  const fraction=elapsed<duration/2?u/(duration-ramp):1-u/(duration-ramp)
  const step=(outward?fraction:1-fraction)*mixIn
  const q=(t+8)%27
  // A hive worker backs clear of the desk before swinging its abdomen
  // around. Approach along the last 28 cm only after completing the turn.
  const retreat=p.tuck?.28*(1-fade(q,.45,1.04)+fade(q,11.34,11.96)):0
  const run=p.tuck?1.584:2.114
  place(p,base,sign*(4.55-.686*step),(p.tuck?5.49:5.74)-retreat-run*step)
  const desk='idle'
  const direction=-sign*atan2(.686,-run)
  const away=clampedTurn(t,3.96,5.52)
  const home=clampedTurn(t,14.35,15.87)
  const angle=direction*fade(away,0,1)+sign*PI*fade(home,0,1)
  if(away>0&&away<1)p.turnStep={progress:away,angle:direction*mixIn}
  if(home>0&&home<1)p.turnStep={progress:home,angle:sign*PI*mixIn}
  p.yaw=base.yaw+angle*(1-fade(t,18.89,19.48))*mixIn
  p.speed=0
  if(mixIn<.2){p.action=desk;return}
  // Finish the gesture in its own clock, pivot, then walk forward back
  // to the controls. Previously a backwards stroll inherited wall time.
  const distance=hypot(.686,run)
  const travel=distance/.72
  if(elapsed>=0&&elapsed<duration){
    p.action='stroll'
    p.distance=distance*fraction*mixIn
    p.speed=distance*min(1,end/ramp)*mixIn/(duration-ramp)
    p.time=p.distance/.72
    p.from=outward?desk:'stretch'
    p.fromTime=outward?time:2
    p.blend=fade(elapsed,0,outward?.61:.42)
  }else if(t>=13&&t<15){
    p.action='stretch'
    p.time=t-13
    p.from='inspect'
    p.fromTime=4
    p.blend=fade(p.time,0,.38)
  }else{
    p.action=t>=9&&t<13?'inspect':desk
    if(p.action===desk&&q<12)consoleDuty(p,base,sign,q,fade(mixIn,.33,.93),controls)
    if(p.action==='inspect')p.time=t-9
    if(elapsed>=duration&&p.action!=='console'){
      p.from='stroll'
      p.fromTime=travel*mixIn
      p.blend=fade(elapsed-duration,0,outward?.68:.58)
    }
  }
}

// The three treads are the deck, the deployed step (24 cm) and sill
// (50 cm). The cabin floor is just behind the jamb. An ankle only moves
// after the opposite leg is bearing the driver's weight.
function board(p,base,t,feet){
  const a=fade(t,28.82,29.068),b=fade(t,29.068,29.358)
  const c=fade(t,29.358,29.645),d=fade(t,29.645,29.92)
  const x=2.38-.369*a-.514*b-.482*c-.462*d
  const h=.24*fade(t,29.211,29.455)+.26*fade(t,29.512,29.741)+.108*d
  function step(i,start,span,z0,z1,h0,h1){
    const u=(t-start)/span
    feet[i]=mix(z0,z1,fade(u,.23,.97))
    feet[i+1]=mix(h0,h1,fade(u,.02,.55))+.108*sin(PI*min(1,max(0,u)))**2
  }
  if(t<29.358)step(0,28.82,.248,2.424,1.691,0,0)
  else step(0,29.358,.287,1.691,.913,0,.5)
  if(t<29.645)step(2,29.068,.29,2.283,1.326,0,.24)
  else step(2,29.645,.275,1.326,.452,.24,.608)
  feet.x=x
  feet.y=h
  p.feet=feet
  p.reach=.81*fade(t,29.044,29.734)
  place(p,base,1.59,x,h)
}

function sendCrew(staff,crew,jobs,index,extra){
  const stop=spillStops[index],driver=index===1
  const controls={left:{},right:{}}
  // Prefer a narrower driver for a mixed crew's escape hatch. Both
  // technicians can be Ktlitans, as can all three on a hive deck.
  const roster=driver?crew.species.filter(id=>id!=='ktlitan'):crew.species
  const candidates=roster.length?roster:crew.species
  const badge=seedOf(crew.seed,'curb',jobs[0].bay,jobs[0].at,index),feet={}
  const route={sample(p,time){
    const job=nearest(jobs,time,extra)
    const age=eventAge(job,time)
    const path=watches[index]
    if(driver&&(age<path[0][0]||age>path.at(-1)[0]))return false
    if(index===2&&job.volunteer)return false
    p.seed=driver?seedOf(crew.seed,'driver',job.vehicle?.start??job.seed):badge
    p.species=candidates[p.seed%candidates.length]
    p.tuck=p.species==='ktlitan'
    p.faction=crew.faction
    p.form='full'
    p.time=time
    p.from=p.fromTime=undefined
    p.blend=1
    p.bite=0
    p.reach=1
    p.prop=true
    p.desk=p.feet=p.press=p.turnStep=null
    p.left=p.right=null
    p.speed=p.distance=undefined
    if(index<2&&age>=stations[index].start&&age<=stations[index].end)
      return pressTruck(p,job,age,index)
    if(age>=stop.start-.8&&age<=stop.start+4.35)return pushCrate(job,index,age,p)
    if(age>=0&&age<=path.at(-1)[0])follow(p,job.base,path,age)
    else work(p,job.base,index,age,badge,time,controls)
    if(driver&&age>=28.82)board(p,job.base,age,feet)
    return p
  }}
  staff.scheduled(route)
  return route
}

function nearest(jobs,time,extra){
  let best=jobs[0]
  for(let i=1;i<jobs.length;i++){
    if(abs(eventAge(jobs[i],time))<abs(eventAge(best,time)))best=jobs[i]
  }
  for(const job of extra??[]){
    if(job.at===jobs[0].at&&abs(eventAge(job,time))<abs(eventAge(best,time)))best=job
  }
  return best
}

const enamel=paint(0xe8dbbd),marine=paint(0x225973),visor=paint(0x18324a)
const hazard=paint(0xffac2a),panel=paint(0x3e5161)
const fleetParts=['Hauler','Lock','Alarm','Axle','Fork','Freight','Hydraulic','Pad']

// Join the raised guideway to a level, nonslip shoulder under the
// scattered cases. Repeated visits use the same two inspection desks.
function landing(a,base,desk,consoles){
  const c=cos(base.yaw),s=sin(base.yaw)
  const point=(x,y,z)=>[base.x+c*x+s*z,y,base.z+c*z-s*x]
  function plank(color,x,y,z,w,h,d){
    a.skin(color,[-1,1].map(side=>[
      point(x-w/2,y+side*h/2,z+d/2),point(x+w/2,y+side*h/2,z+d/2),
      point(x+w/2,y+side*h/2,z-d/2),point(x-w/2,y+side*h/2,z-d/2)
    ]),true,true)
  }
  function mark(color,x,z,w,d,dy=0){
    const y=level+.003
    a.quad(color,point(x-w/2,y,z+d/2),point(x+w/2,y,z+d/2),
      point(x-w/2+dy,y,z-d/2),point(x+w/2+dy,y,z-d/2))
  }
  plank(panel,0,level-.046,5.29,11.65,.092,5.06)
  mark(steel,0,7.593,10.96,.064)
  for(const side of [-1,1]){
    mark(steel,side*5.49,5.284,.067,4.62)
    mark(hazard,side*4.457,3.91,1.49,.095)
    for(let k=0;k<5;k++)mark(hazard,side*(3.866+k*.284),3.452,.121,.71,side*.211)
    if(side>0&&!desk)continue
    consoles.push({base,side})
    mark(enamel,side*4.55,5.23,1.544,.068)
  }
}

function buffer(parent,geometry,material,count,name){
  const m=new T.InstancedMesh(geometry,material,count)
  m.name='Roadside · '+name
  m.frustumCulled=false
  m.count=0
  m.visible=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(m)
  return m
}
function commit(mesh){
  mesh.visible=mesh.count>0
  if(!mesh.visible)return
  mesh.instanceMatrix.needsUpdate=true
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
}

// Far traffic uses one solid silhouette. Every incident, including the
// first movement of the cargo restraint, goes through the detailed rig.
function silhouette(parent,count){
  const y=new Assembly()
  const section=(color,w,outline)=>y.skin(color,[-w,w].map(z=>outline.map(([x,h])=>[x,h,z])),true,true)
  y.box(dark,0,.53,0,4.964,.438,1.761)
  y.box(marine,-.919,.842,0,3.162,.298,1.924)
  section(hazard,.914,[[.63,.74],[2.49,.68],[2.465,1.386],[.63,1.317]])
  section(visor,.933,[[.671,1.29],[2.468,1.33],[2.168,1.938],[.697,1.931]])
  section(enamel,.854,[[.652,1.828],[2.236,1.842],[2.091,2.049],[.714,2.061]])
  y.box(enamel,2.489,1.044,0,.051,.153,1.645)
  y.box(hazard,-.921,.99,0,3.11,.097,1.886)
  for(const x of [-1.846,-1.017,1.685])y.rod(black,[x,.338,-.989],[x,.338,.989],.338,.338,6)
  for(const [i,c] of [paint(0x49c8be),hazard,paint(0xc8543a)].entries()){
    y.box(c,spillStops[i].bed,1.154,.48,.712,.58,.64)
  }
  const mesh=y.buildFixed('Distant truck').children[0]
  return buffer(parent,mesh.geometry,mesh.material,count,'moving lorries')
}

function fleet(parent,count,wake){
  const far=silhouette(parent,count),source=createSpillKit({wake})
  const markers=groundShadows(parent,count*13,wake)
  const shell=new T.MeshPhongMaterial({map:plating(),specular:0x435570,shininess:27,emissive:0x080d17})
  const doors=buffer(parent,new T.BoxGeometry(),shell,count*12,'escape hatches')
  const local=new T.Matrix4(),matrix=new T.Matrix4(),world=new T.Matrix4()
  const tint=new T.Color(),p=new T.Vector3(),near=[]
  let original,yaw,pitch
  function clear(){
    for(const {dest} of near){
      dest.removeFromParent()
      dest.dispose()
      if(dest.name==='Roadside · Alarm')dest.material.dispose()
    }
    near.length=0
  }
  function begin(){
    if(original!==source.root.getObjectByName('Hauler')){
      clear()
      // One unmounted pose rig feeds the whole fleet. Its asynchronously
      // loaded geometry and materials remain owned by createSpillKit().
      original=source.root.getObjectByName('Hauler')
      for(const name of fleetParts){
        const part=source.root.getObjectByName(name),n=part.count??1
        const surface=name==='Alarm'?part.material.clone():part.material
        if(name==='Alarm')surface.emissiveIntensity=.21
        const dest=buffer(parent,part.geometry,surface,n*count,name)
        near.push({part,dest,n})
      }
    }
    far.count=doors.count=0
    for(const {dest} of near)dest.count=0
  }
  function plate(x,y,z,w,h,d,color){
    matrix.makeScale(w,h,d).setPosition(x,y,z).premultiply(world)
    doors.setColorAt(doors.count,tint.setHex(color))
    doors.setMatrixAt(doors.count++,matrix)
  }
  function hatch(t){
    const exit=t<10
    const open=exit?fade(t,1.85,2.39)-fade(t,3.83,4.41):fade(t,28.39,28.94)-fade(t,29.76,30)
    if(open<=0)return
    const x=exit?1.63:1.59,z=exit?3.132:.997,y=exit?.928:1.312
    const w=exit?.486:.526,h=exit?.634:.673
    // The folding collar projects clear of the cab. A vertically sliding
    // cover conceals the transition through the opaque driving shell.
    const cover=exit?1-fade(t,2.859,3.27):fade(t,29.36,29.69)
    const depth=(exit?.65:.515)*open,front=z+depth
    const top=y+h,bottom=exit?.09:.241
    plate(x,y,z,2*w,2*h,.049,0x0c1523)
    for(let i=-1;i<=1;i+=2){
      plate(x+i*w,y,z+depth*.5,.066,2*h+.05,depth+.026,0x37465a)
      plate(x+i*w,y,front+.02,.029,1.4*h,.047,0xffc14f)
    }
    plate(x,top,z+depth*.5,2*w,.064,depth+.092,0xe4deca)
    if(cover>0){
      const rise=(top-bottom)*cover
      plate(x,top-rise*.5,front,2*w,rise,.052,0x21516a)
      plate(x,top-rise,front+.026,2*w,.066,.082,0xcad2d4)
      if(rise>.36){
        plate(x,top-.217,front+.036,1.76*w,.123,.043,0x112837)
        plate(x,top-.217,front+.067,1.11*w,.034,.018,0xffba30)
      }
    }
    if(!exit){
      plate(x,.198,1.189,1.005,.084,.633*open,0x607085)
      plate(x,.201,1.189+.311*open,.976,.07,.038,0xffb847)
    }
  }
  function mark(name,x,y,z,w,d,opacity=1,rotation=0){
    p.set(x,y,z).applyMatrix4(world)
    markers.stamp(name,p.x,p.y,p.z,yaw+rotation,w,d,opacity,pitch)
  }
  const skid={}
  function show(pose,distance,age,seed,px,extra){
    const {x,y,z,c,s,cosine:l,sine:k}=pose
    world.set(c*l,-c*k,s,x, k,l,0,level+y, -s*l,s*k,c,z, 0,0,0,1)
    yaw=atan2(s,c)
    pitch=atan2(k,l)
    if(age<0&&age> -2.17){
      skidAt(age,skid)
      local.makeRotationY(skid.yaw).setPosition(0,0,skid.z)
      world.multiply(local)
      yaw+=skid.yaw
    }
    if(px<7.5&&(age<0||age>=30)){
      far.setMatrixAt(far.count++,world)
      mark('plinth',0,.019,0,5.59,2.211,.879)
      return
    }
    source.update(age,distance,extra)
    source.root.updateMatrixWorld()
    const angle=source.root.getObjectByName('Spill · rolling chassis').rotation.x
    const a=cos(angle),b=sin(angle)
    mark('plinth',1.465,.012,1-a+b*1.263,2.297,2.019*(a+b),.85)
    mark('plinth',-.914,.013,1-a+b*.621,3.318,2.102*a+.869*b,.86)
    for(const {part,dest,n} of near){
      if(!part.visible)continue
      for(let i=0;i<n;i++){
        if(part.isInstancedMesh)part.getMatrixAt(i,local).premultiply(part.matrixWorld)
        else local.copy(part.matrixWorld)
        matrix.multiplyMatrices(world,local)
        if(part.name==='Freight'){
          part.getColorAt((i+seed)%3,tint)
          dest.setColorAt(dest.count,tint)
          const e=local.elements
          mark('plinth',e[12],.017,e[14],.936,.844,max(0,1.24-e[13]),atan2(-e[2],e[0]))
        }else if(part.name==='Alarm'){
          tint.setScalar(.766+part.material.emissiveIntensity)
          dest.setColorAt(dest.count,tint)
        }else if(part.name==='Pad'){
          const e=local.elements
          mark('shoe',e[12],.019,e[14],.524,.466,e[0]*.91)
        }else if(part.name==='Axle'&&px>9){
          const u=local.elements[12]
          mark('shoe',u,.019,1-.079*a,.398,.356,.9)
          mark('shoe',u,.019,1-1.921*a,.398,.356,max(0,.9-2.3*b))
        }
        dest.setMatrixAt(dest.count++,matrix)
      }
    }
    hatch(age)
  }
  function finish(){
    markers.finish()
    commit(far)
    commit(doors)
    for(const {dest} of near)commit(dest)
  }
  return {begin,show,finish,ready:source.ready,dispose(){clear();source.dispose()}}
}

export function roadside({root,plan,traffic,crew,staff,wake}){
  const lane=new T.Group(),apron=new Assembly(),sites=new Map(),consoles=[]
  lane.name='Curbside freight service'
  const lorries=traffic.trains.filter(train=>train.spills)
  for(const job of traffic.incidents??lorries.flatMap(tr=>tr.spills)){
    const site=job.at??job.base
    let jobs=sites.get(site)
    if(!jobs)sites.set(site,jobs=[])
    jobs.push(job)
  }
  for(const jobs of sites.values()){
    const desk=jobs.some(j=>!j.volunteer)
    const first=consoles.length
    landing(apron,jobs[0].base,desk,consoles)
    if(staff&&crew.species.length){
      consoles[first].operator=sendCrew(staff,crew,jobs,0,traffic.extra)
      sendCrew(staff,crew,jobs,1,traffic.extra)
      if(desk)consoles[first+1].operator=sendCrew(staff,crew,jobs,2,traffic.extra)
    }
  }
  if(sites.size)lane.add(apron.buildFixed('Emergency shoulders',3.83))
  const kit=lorries.length?fleet(lane,lorries.length,wake):null
  const desks=consoles.length?createRoadConsoles(lane,consoles,wake):null
  const ready=desks?Promise.all([kit?.ready,desks.ready]).then(([truck])=>truck):kit?.ready
  if(ready)lane.userData.ready=ready
  root.add(lane)
  let stopped=false
  return {ready,update(t,eye){
    if(stopped)return
    desks?.update(eye,t)
    if(!kit)return
    kit.begin()
    for(const train of lorries){
      const d=train.run-train.cars[0].offset
      const spot=carriage(plan.roads,d,5)
      const px=eye?eye.sample(spot.x,spot.y+1,spot.z,5.86):Infinity
      if(!px)continue
      const age=train.fault?train.faultAge:-3
      kit.show(spot,d,age,(train.start*931)>>>0,px,!!train.fault?.rider)
    }
    kit.finish()
  },dispose(){
    if(stopped)return
    stopped=true
    kit?.dispose()
    disposeAssembly(lane)
  }}
}
