import {airframe} from './skid-airframes.js'
import {Vector3 as V,Quaternion as Q} from 'three'
import {rigidBody} from './rigid-body.js'
import {surfaceProbe} from './skid-contact.js'

const {min,max,atan2}=Math
const up=new V(0,1,0)
const mix=(a,b,t)=>a+(b-a)*t
const deckY=.018
export const tractorHeight=1.09
export const axleSpecs=[[-1.67,.492],[1.503,.492]]
export const shiftStarts=[-20.9,-28.5]

// Service apron at the *outside* of the neighbouring berth. Its position
// and traffic are fixed before the landing, independent of the outcome.
export function crossingPlan(slot,key,option='auto'){
  if(slot.z<260||option==='empty')return
  const port=slot.lane===2
  const shift=(key>>>8)%10
  const count=option==='auto'?(shift<3?2:shift<6?1:0):option==='convoy'?2:option==='solo'?1:0
  const loaded=option!=='auto'||shift!==8
  if(!loaded)return
  const origin=port?new V(-55,0,74.6):new V(84.7,0,25)
  const ahead=port?new V(-1,0,0):new V(0,0,1),out=port?new V(0,0,1):new V(1,0,0)
  function point(u,v=0,y=0){return origin.clone().addScaledVector(ahead,u).addScaledVector(out,v).setY(y)}
  const yaw=atan2(-ahead.z,ahead.x)
  return {origin,ahead,out,point,yaw,key,port,count,option,
    // Real traction and following distance decide whether the second
    // driver can stop. Giving way is more common than a pile-up.
    depart:-1.72-((key>>>9)%11)*.055,
    cruise:7.13+((key>>>12)%13)*.172,
    reaction:.38+((key>>>20)%16)*.057,
    delay:.24+((key>>>16)%11)*.063,
    queue:((key>>>6)%7)*.56}
}

function truck(shift,index){
  const {point,yaw,depart,cruise,queue}=shift
  const start=point(shiftStarts[index]-index*queue,0,tractorHeight+deckY)
  const mass=index?3840:3180
  const car=rigidBody(start.clone(),new Q().setFromAxisAngle(up,yaw),[.98,2.46,2.52],mass)
  const pickup=depart+index*.065
  const accel=3.51
  function rolling(t){
    const age=max(0,t-pickup),full=min(cruise/accel,age)
    return {speed:full*accel,distance:accel*full*(age-full*.5)}
  }
  const at=rolling(0)
  car.p.addScaledVector(shift.ahead,at.distance)
  car.v.copy(shift.ahead).multiplyScalar(at.speed)
  const tyres=[],balls=[],pads=[]
  // Local +X is forward. Radii follow the four tyres and the narrower
  // rear chassis, so a wing can graze the cab without snagging the bed.
  for(const side of [-1,1]){
    for(const [x] of axleSpecs)tyres.push({local:new V(x,-tractorHeight,side*1.197),r:new V(),j:0})
    for(const x of [-1.94,-.75,.4,1.66]){
      balls.push({local:new V(x,.92-tractorHeight,side*.63),radius:.59,p:new V()})
    }
    for(const x of [.41,1.74])balls.push({local:new V(x,2.15-tractorHeight,side*.61),radius:.676,p:new V()})
    for(const [x,y,z,radius] of [[-.1,2.35,.9,.39],[.13,2.57,.91,.344],
      [1.86,2.43,.87,.37],[-2.13,.74,.9,.316],[2.09,.74,.9,.316]]){
      balls.push({local:new V(x,y-tractorHeight,side*z),radius,p:new V()})
    }
    for(const [x,y] of [[-2.51,.42],[-2.49,1.07],[-.06,2.7],[2.26,2.65],[2.28,.4]]){
      pads.push({local:new V(x,y-tractorHeight,side*1.19),r:new V(),j:0})
    }
    pads.push({local:new V(-.476,2.674-tractorHeight,side*.928),r:new V(),j:0})
    balls.push({local:new V(-.319,2.532-tractorHeight,side*.789),radius:.214,p:new V()})
    for(const x of [.087,.974,1.81])pads.push({local:new V(x,2.905-tractorHeight,side*.932),r:new V(),j:0})
  }
  for(const x of [-2.464,2.11])balls.push({local:new V(x,.73-tractorHeight,0),radius:.29,p:new V()})
  return Object.assign(car,{tyres,balls,pads,contacts:[...tyres,...pads],index,start,rolling,
    distance:at.distance,brakeAt:Infinity,struck:Infinity,frames:[],last:-1,axle:0})
}

const direction=new V(),right=new V(),arm=new V(),normal=new V(),pos=new V(),tip=new V()
const v=new V(),v2=new V(),offset=new V(),axis=new V(),relative=new V(),ab=new V(),plane=new V()
function traction(car,t,dt){
  car.v.y-=9.81*dt
  direction.set(1,0,0).applyQuaternion(car.q)
  right.set(0,0,1).applyQuaternion(car.q)
  const upright=right.z*direction.x-right.x*direction.z
  const brake=t>car.brakeAt||t>=car.struck
  const target=brake?0:car.rolling(t+dt).speed
  for(const f of car.contacts){
    f.r.copy(f.local).applyQuaternion(car.q)
    const h=car.p.y+f.r.y-deckY
    f.active=h<.006
    if(!f.active)continue
    f.inv=car.invMass(f.r,up)
    f.minVy=-min(0,h)*.17/dt
    f.j=0
  }
  for(let i=0;i<4;i++)for(const f of car.contacts){
    if(!f.active)continue
    const rv=car.speed(v,f.r).y
    const j=max(-f.j,(f.minVy-rv)/f.inv)
    f.j+=j
    car.kick(f.r,up,j)
  }
  for(const f of car.contacts){
    if(!f.active||!f.j)continue
    car.speed(v,f.r)
    const tyre=f.local.y===-tractorHeight&&upright>.38
    const travel=tyre?target:0
    const mu=tyre?(brake?.78:.62):.54
    axis.set(v.x-travel*direction.x,0,v.z-travel*direction.z)
    const slip=axis.length()
    if(slip<1e-6)continue
    axis.multiplyScalar(1/slip)
    const j=min(f.j*mu,.48*slip/car.invMass(f.r,axis))
    car.kick(f.r,axis,-j)
  }
  car.distance+=car.v.dot(direction)*dt
}

// Equal and opposite contact impulses, including rotational inertia.
// A tractor is several tonnes, so even a direct strike should have much
// less influence on the parked ship than it does on the tractor.
function impact(l,r,center,surface,gap,radius,t,dt,hits,kind){
  if(gap<.00001)return
  normal.subVectors(center,surface).multiplyScalar(1/gap)
  pos.copy(center).addScaledVector(normal,-radius)
  arm.subVectors(pos,l.p)
  offset.subVectors(pos,r.p)
  relative.copy(l.speed(v,arm)).sub(r.speed(v2,offset))
  const closing=-relative.dot(normal)
  if(closing<=0||gap>radius+closing*dt+.003)return
  const before=l.energy()+r.energy()
  const j=(closing>2?1.072:1)*closing/(l.invMass(arm,normal)+r.invMass(offset,normal))
  l.kick(arm,normal,j)
  r.kick(offset,normal,-j)
  plane.copy(relative).addScaledVector(normal,closing)
  const slip=plane.length()
  if(slip>.00001){
    plane.multiplyScalar(1/slip)
    const grip=min(j*.39,slip/(l.invMass(arm,plane)+r.invMass(offset,plane)))
    l.kick(arm,plane,-grip)
    r.kick(offset,plane,grip)
  }
  if(j>120){
    l.struck=min(t,l.struck)
    if(r.balls)r.struck=min(t,r.struck)
    hits.push({time:t,kind,a:l.index,b:r.index,point:pos.clone(),normal:normal.clone(),j,
      lost:max(0,before-l.energy()-r.energy()),closing,motion:l.speed(v,arm).clone()})
  }
}

function snapshot(car){
  car.frames.push({p:car.p.clone(),q:car.q.clone(),v:car.v.clone(),distance:car.distance})
}

// Runs *inside* the ship integrator, before its position step, with
// the same fixed substeps in live play, a replay or a late join.
export function serviceTraffic(shift,slot,target){
  if(!shift?.count)return
  const cars=Array.from({length:shift.count},(_,i)=>truck(shift,i)),hits=[]
  const probes=[surfaceProbe(airframe(slot).model),surfaceProbe(target.type)]
  let warning=Infinity,complete=false
  function step(a,b,tick,dt){
    if(complete)return
    const t=tick*dt
    if(!Number.isFinite(warning)){
      const ht=a.p.y-a.keel
      if(ht<1.5&&a.v.length()>21){
        warning=t+shift.reaction
        for(const car of cars)car.brakeAt=warning+car.index*shift.delay
      }
    }
    for(const car of cars){
      if(!(tick%4))snapshot(car)
      traction(car,t,dt)
      for(const ball of car.balls)ball.p.copy(ball.local).applyQuaternion(car.q).add(car.p)
    }
    for(let index=0;index<2;index++){
      const hull=index?b:a,probe=probes[index]
      probe.set(hull)
      for(const car of cars){
        if(car.p.distanceToSquared(hull.p)>51**2)continue
        const margin=.03+dt*(car.v.distanceTo(hull.v)+hull.w.length()*38+car.w.length()*3)
        for(const ball of car.balls){
          const d=probe.near(ball.p,ball.radius+margin,tip)
          if(Number.isFinite(d))impact(car,hull,ball.p,tip,d,ball.radius,t,dt,hits,index?'parked':'incoming')
        }
        for(const shoe of hull.feet){
          const end=ab.copy(shoe.local).setY(shoe.local.y+shoe.short).applyQuaternion(hull.q).add(hull.p)
          if(end.distanceToSquared(car.p)>27)continue
          for(const ball of car.balls){
            const d=end.distanceTo(ball.p)
            if(d<ball.radius+.73+margin)impact(car,hull,ball.p,end,d,ball.radius+.73,t,dt,hits,'skid')
          }
        }
      }
    }
    if(cars.length>1){
      const [one,two]=cars
      if(one.p.distanceToSquared(two.p)<45)for(const f of one.balls)for(const g of two.balls){
        const d=f.p.distanceTo(g.p)
        if(d<f.radius+g.radius+.25)impact(one,two,f.p,g.p,d,f.radius+g.radius,t,dt,hits,'truck')
      }
    }
    for(const car of cars)car.advance(dt,.019)
    if(t>9&&cars.every(c=>c.v.lengthSq()+c.w.lengthSq()<.0002))complete=true
  }
  function finish(a,b,tick,dt){
    // A pile-up can outlast the aircraft's slide. Resolve the last
    // suspension oscillations before recording the final resting poses.
    for(let j=tick;!complete&&j<tick+2400;j++)step(a,b,j,dt)
    for(const c of cars){
      c.sample=t=>{
        if(t<0){
          const {speed,distance}=c.rolling(t)
          return {p:c.start.clone().addScaledVector(shift.ahead,distance),distance,
            q:new Q().setFromAxisAngle(up,shift.yaw),v:shift.ahead.clone().multiplyScalar(speed)}
        }
        const f=min(c.frames.length-1,t*60),i=Math.floor(f),k=f-i
        const a=c.frames[i],b=c.frames[i+1]??a
        return {p:a.p.clone().lerp(b.p,k),v:a.v.clone().lerp(b.v,k),
          q:a.q.clone().slerp(b.q,k),distance:mix(a.distance,b.distance,k)}
      }
    }
    return {cars,hits,shift,warning}
  }
  return {step,finish}
}
