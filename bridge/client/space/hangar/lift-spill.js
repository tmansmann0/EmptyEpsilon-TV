import {Vector3 as V,Quaternion as Q} from 'three'
import {align,extent,floorContact,packageBody,separate} from './case-contact.js'
import {seedOf} from '../../hangar-traffic.js'
import {bed,cargoList} from './lift-load.js'

const {PI,min,max,abs,exp}=Math
const up=new V(0,1,0),lateral=new V(1,0,0),forward=new V(0,0,1)
const hz=60,step=1/(hz*2),duration=4
function track(){
  const data=new Float32Array((hz*duration+1)*7)
  const q=new Q()
  return {save(i,p,rotation){
    p.toArray(data,i*7)
    rotation.toArray(data,i*7+3)
  },at(t,p=new V(),rotation=new Q()){
    const frame=min(duration*hz,max(0,t*hz)),i=min(hz*duration-1,frame|0),u=frame-i
    p.fromArray(data,7*i)
    if(u){
      p.x+=u*(data[7*i+7]-p.x)
      p.y+=u*(data[7*i+8]-p.y)
      p.z+=u*(data[7*i+9]-p.z)
    }
    rotation.fromArray(data,i*7+3).slerp(q.fromArray(data,i*7+10),u)
    return {p,q:rotation}
  }}
}

// Forward is the operator's intended crossing direction. The road runs
// across it. The impulse is applied at the actual leading corner, with
// the total loaded inertia and the mass of the conflicting convoy.
export function scatter(job,hit){
  const {advance,sign,speed,pace}=hit
  const list=cargoList(job)
  const mass=list.reduce((m,item)=>m+item.mass,86)
  const centre=new V(0,bed,advance)
  const platform=packageBody(centre,new Q(),[.465,.103,.927],mass)
  const corner=new V(-sign*.405,-.095,.84)
  const n=new V(sign*.466,.095,-.88).normalize()
  const closing=speed*sign*n.x-pace*n.z
  const impulse=1.09*closing/(platform.invMass(corner,n)+1/hit.mass)
  platform.v.z=pace
  platform.kick(corner,n,impulse)
  const kick=impulse/mass
  const drive=platform.v.clone(),spin=platform.w.clone()
  // Automatic safety brake on the induction pads. Arrest the roll
  // first, moving the bed clear of the lane before the crew touch it.
  const rest=new V(sign*min(4.95,2.45+.72*abs(drive.x)),bed,-.35)
  const deck=track()
  const plate=packageBody(centre.clone(),new Q(),[.465,.103,.927],0)
  const {x:ax,y:ay,z:az}=spin
  const loads=[]
  const first=new Q().setFromAxisAngle(up,-PI*.5*job.sa*job.from.pad.s)
  for(const item of list){
    const p=new V(item.x,bed+item.size[1],advance+item.z)
    const body=packageBody(p,first.clone(),item.size,item.mass)
    // Each strap transmits a finite shear impulse before its pawl
    // releases. Off-centre forces give the individual parcels spin.
    const key=seedOf('webbing',item.lot)
    const variation=(key%251)/250
    const slip=(key>>>16)%61/60
    const v=platform.speed(new V(),p.clone().sub(centre))
    const reaction=new V(v.x*(.13+slip*.33),max(0,v.y)*.62+kick*(.082+.156*variation),
      min(-.84,v.z)*(.79+.24*variation))
    body.v.z=pace
    const dv=reaction.clone().sub(body.v)
    const arm=new V(.065*(slip-.5),-.018-.043*variation,.051*(variation-.5))
    const j=dv.length()*body.mass
    body.kick(arm,dv.normalize(),j)
    loads.push({item,body,flight:track()})
  }
  deck.save(0,centre,platform.q)
  for(const {body,flight} of loads)flight.save(0,body.p,body.q)
  const pos=new V(),delta=new V(),turn=new Q(),rot=new Q()
  plate.p.y-=.103
  // Fixed 120 Hz integration, independent of the display rate. Retain
  // a short pose cache for reverse scrubbing and the side projectors.
  for(let i=1;i<=duration*2*hz;i++){
    const t=i*step
    // Critically damped translation to the shoulder. A higher
    // frequency on the vertical axis stops the bed striking the floor.
    const k=2.44
    pos.subVectors(centre,rest)
    pos.multiplyScalar(1+k*t).addScaledVector(drive,t).multiplyScalar(exp(-k*t)).add(rest)
    pos.y=bed+t*drive.y*exp(-5.61*t)
    delta.set(ax*t*exp(-4.3*t),ay*t*exp(-3.45*t),az*t*exp(-4.47*t))
    const angle=delta.length()
    turn.setFromAxisAngle(delta.normalize(),angle)
    delta.set(0,-.103,0).applyQuaternion(turn).add(pos)
    plate.v.subVectors(delta,plate.p).multiplyScalar(1/step)
    rot.copy(plate.q).invert().premultiply(turn)
    plate.w.set(rot.x,rot.y,rot.z).multiplyScalar(2/step)
    plate.p.copy(delta)
    plate.q.copy(turn)
    align(plate)
    for(const {body:b} of loads){
      b.v.y-=9.81*step
      b.advance(step,.026)
      align(b)
    }
    for(let pass=0;pass<4;pass++)for(let a=0;a<loads.length;a++){
      const body=loads[a].body
      for(let b=0;b<a;b++)separate(body,loads[b].body)
      separate(body,plate)
      floorContact(body,0,(pass+i)&1)
    }
    if(i%2===0){
      deck.save(i/2,pos,turn)
      for(const {body,flight} of loads)flight.save(i/2,body.p,body.q)
    }
  }
  let clear=true
  for(const r of loads){
    const b=r.body
    r.down=r.flight.at(duration)
    r.width=extent(b,lateral)
    r.depth=extent(b,forward)
    const space=hit.road-b.p.z-r.depth
    if(space<2.15||abs(b.p.y-extent(b,up))>.018||
      abs(b.p.x-rest.x)<.63+r.width&&abs(b.p.z-rest.z)<1.3+r.depth)clear=false
    delete r.body
  }
  return {duration,deck,loads,rest:pos,clear,impulse,closing,mass}
}
