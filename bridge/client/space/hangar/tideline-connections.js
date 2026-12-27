import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {movement} from './choreography.js'
import {Station} from './terminal-surfaces.js'
import {sides,paint,dark,silver,ceramic} from './assembly.js'

const {PI,cos,sin,floor}=Math
const half=PI/2
const deck=4.6
const walk=1.15,room=2.26,stairs=26.01
const walkTime=(stairs-room)/walk
const liftTime=4.35

// A visitor's other leg, before or after the lift journey. Use the same
// manifest as the aircraft, down to the actor seed and travel direction.
// Arrivals and departures have separate lanes between the columns.
export function concourseLeg({pad,read},board,index=0){
  const {face}=pad.slot,side=-pad.s
  const a=cos(face.yaw),b=sin(face.yaw)
  const z=board?-14.056:-15.312
  const yaw=face.yaw+(board?-side:side)*half
  return {sample(p,t){
    const state=read(t)
    if(!state.present||!state.connections)return false
    let connection,n=0
    for(const c of state.connections){
      if(c.board!==board||c.local||c.haul||c.returning)continue
      if(n++===index){connection=c;break}
    }
    if(!connection)return false
    const dt=state.age-connection.at
    const age=board?dt+liftTime+walkTime:dt-liftTime
    if(age<0||age>walkTime)return false
    const d=walk*age,x=side*(board?stairs-d:room+d)
    Object.assign(p,connection.who)
    p.x=face.x+a*x+b*z
    p.z=face.z+a*z-b*x
    p.y=deck
    p.yaw=yaw
    p.time=age
    p.distance=d
    p.speed=walk
    p.action='walk'
    return p
  }}
}

// The ticket clerk works a bank of three counters. A shift ends through
// a side passage, with time for the replacement to arrive from either end.
function ticketOffice(slot,crew){
  const {face}=slot,a=cos(face.yaw),b=sin(face.yaw)
  const eligible=crew.species.filter(s=>s!=='ktlitan')
  const species=eligible.length?eligible:crew.species
  const key=seedOf(crew.seed,slot.seed,'ticket office')
  const shifts=[]
  let period=0
  for(let i=0;i<32;i++){
    const seed=seedOf(key,i)
    const sign=seed%2?1:-1
    const lo=5.364,hi=25.253,z=-14.539
    const path=movement([sign>0?lo:hi,z,half*sign])
    const indices=[0,1,2].filter(j=>j!==(seed>>>4)%4)
    if(sign<0)indices.reverse()
    for(const j of indices){
      // Offset from the register, so the screen stays visible from outside.
      path.go(8.867+j*6.314-.934,z)
      path.hold(1.09,'idle',PI)
      path.hold(3.23+(seed>>>j)%6,j===1?'inspect':'scan')
      path.hold(2.59,seed&(128<<j)?'point':'greet',PI-.51*sign)
      path.hold(1.04,'idle',half*sign)
    }
    path.go(sign>0?hi:lo,z)
    shifts.push({seed,path,start:period,end:period+path.at})
    period+=path.at+4+(seed>>>13)%11
  }
  const step={travel:0}
  return {sample(p,t){
    const now=((t+key%631)%period+period)%period
    const shift=shifts.find(q=>q.end>now)
    if(!shift||now<shift.start)return false
    const {path,seed,start}=shift
    const age=now-start
    path.pose(age,p)
    p.seed=seed
    p.species=species[seed%species.length]
    p.role='agent'
    p.form='full'
    p.time=p.seconds
    if(p.action==='idle'){
      const i=path.pieces.findIndex(q=>age>=q.at&&age<q.end)
      const piece=path.pieces[i],from=path.pieces[i-1].yaw
      step.angle=Math.atan2(sin(piece.yaw-from),cos(piece.yaw-from))
      step.progress=(age-piece.at)/(piece.end-piece.at)
      p.turnStep=step
      p.yaw=from+step.angle*step.progress**2*(3-2*step.progress)
    }
    const {x,z}=p
    p.x=face.x+a*x+b*z
    p.z=face.z+a*z-b*x
    p.yaw+=face.yaw
    return p
  }}
}

const dyes=[0xf2954a,0x9ad1ce,0xdbb791,0x6f99bc,0xe36750,0xf6e3cc].map(x=>new T.Color(x))

function suitcase(count){
  const y=new Station()
  y.box(paint(0xc5b8a7),0,.267,0,.777,.474,.538,'fblrt')
  y.box(dark,0,.053,0,.791,.105,.552,'fblrt')
  y.box(silver,0,.53,0,.779,.069,.551,'fblrt')
  for(const s of sides){
    y.box(dark,s*.258,.313,0,.071,.504,.567,'fbt')
    y.face(ceramic,s*.258,.376,-.285,.052,.076)
    y.post(dark,s*.098,.597,0,.039,.091)
  }
  y.box(dark,0,.643,0,.236,.041,.059)
  y.face(ceramic,0,.329,-.272,.217,.105)
  const source=y.buildMesh('Parcel')
  const mesh=new T.InstancedMesh(source.geometry,source.material,count)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name='Tideline · connecting luggage'
  mesh.frustumCulled=false
  mesh.count=0
  return mesh
}

// Slots travel together at belt speed. A slot is assigned to one of
// the two pads by parity, so even simultaneous calls cannot interleave
// two bags in the same space. Both end drums fully conceal the transfer.
const pitch=1.089,beltSpeed=1.032,beltLength=19.218
const slots=Math.ceil(beltLength/pitch)
export function tidelineConnections(root,stands,staff,crew){
  const links=stands.filter(s=>s.pad.roof&&s.pad.hulls.length)
  if(!links.length)return null
  const belts=[]
  for(const stand of links){
    const {pad}=stand
    if(crew.species.length){
      staff.scheduled(concourseLeg(stand,true))
      staff.scheduled(concourseLeg(stand,true,1))
      staff.scheduled(concourseLeg(stand,false))
      if(pad.s===1)staff.scheduled(ticketOffice(pad.slot,crew))
    }
    const {face}=pad.slot
    const x=face.x-15.355*cos(face.yaw)-15.54*sin(face.yaw)
    const z=face.z-15.54*cos(face.yaw)+15.355*sin(face.yaw)
    belts.push({stand,x,z,a:cos(face.yaw),b:sin(face.yaw),offset:pad.slot.seed%502})
  }
  const mesh=suitcase(slots*links.length/2)
  const matrix=new T.Matrix4(),scale=new T.Vector3()
  root.add(mesh)
  return (t,eye)=>{
    mesh.count=0
    for(const {stand,x,z,a,b,offset} of belts){
      if(eye&&!eye.sample(x,1.25,z,11))continue
      const {age,connections,present}=stand.read(t)
      if(!present||!connections)continue
      const phase=(t+offset)*beltSpeed/pitch,first=floor(phase)
      for(let i=0;i<slots;i++){
        const slot=first-i
        if((slot&1)!==(stand.pad.s>0?1:0))continue
        const d=(phase-slot)*pitch
        if(d>=beltLength)continue
        const entered=age-d/beltSpeed
        for(const c of connections){
          if(c.returning||c.local)continue
          const start=c.at+(c.board?-32.18:3.61)
          if(entered<start||entered>=start+(c.haul?11.83:6.39))continue
          const key=seedOf(c.who.seed,slot)
          const u=d-beltLength*.5
          scale.set(.84+(key%24)*.01,.69+((key>>>8)%58)*.01,.97)
          matrix.makeRotationY(stand.pad.slot.face.yaw+(key%17-8)*.026)
          matrix.scale(scale).setPosition(x+a*u,.941,z-b*u)
          mesh.setMatrixAt(mesh.count,matrix)
          mesh.setColorAt(mesh.count++,dyes[(key>>>13)%dyes.length])
          break
        }
      }
    }
    mesh.visible=mesh.count>0
    if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
}
