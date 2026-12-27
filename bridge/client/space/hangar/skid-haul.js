import {airframe} from './skid-airframes.js'
import {Vector3 as V,Quaternion as Q,Euler,Ray,Triangle} from 'three'
import {shells} from './skid-shells.js'
import {ease,clamp,mix} from './choreography.js'

const {min,max,sin,cos,abs,PI,atan2,sqrt,round}=Math
const step=1/120, gravity=9.81
const up=new V(0,1,0)
const timeAt=(list,t)=>{
  const tick=max(0,min(list.length-1,t/step)),i=Math.floor(tick)
  return [list[i],list[i+1]??list[i],tick-i]
}
// Wheel resistance and the drum brake act along the two parallel
// drawbars. A crew member can contribute at most 260 N and 160 W
// through the hand clutch. The capstan supplies the rest of the pull.
// A tractor's hydraulic speed has no dependence on imaginary helpers.
export function solveHaul({mass,length,helpers=2,sticky=false,beam=false,drag=false}){
  if(beam)helpers=0
  if(length===0)return {duration:.6,release:0,peak:0,work:0,helpers,length:0,
    sample:()=>({x:0,v:0,tension:0,hands:0,work:0,spool:0,load:0,manual:0})}
  const weight=mass*gravity,dt=step
  const rolling=weight*(beam?.002:drag?.012:.009),stall=weight*(beam?.006:sticky?.028:.016)
  const drive=beam?75300:49200,brake=beam?72800:54900
  const handRatio=min(1,11.2/length)
  const spring=290000,damping=43000,drum=6400
  const trace=[]
  let x=0,v=0,spool=-.18,rate=0,tension=0,work=0,peak=0,stuck=true,release,bond=0
  for(let i=0;i<55/step;i++){
    const t=i*step
    const hands=beam?0:helpers*ease(t/.8)
    const remaining=max(0,length-x)
    const coast=clamp((remaining-v*v/.43)/.56)
    const speed=min(beam?1.08:.34+hands*.154,sqrt(.375*remaining),remaining*1.9)
    const human=hands*handRatio*min(260,160/max(.1,rate*handRatio))
    const effort=beam?0:human*ease(remaining/.54)
    const available=(drive+(stuck?weight*.024*ease((t-5.8)/1.2):0))*ease(t/(beam?1.35:1.6))
    const torque=min(available,(beam?72000:46500)/max(.2,rate))+effort
    // The drum has a one-way ratchet. It takes up slack before pulling.
    const target=max(0,min(torque,rolling+mass*(speed-v)*.79))
    const stretch=spool-x
    tension=stretch<0?0:max(0,spring*stretch+damping*(rate-v))
    rate=max(0,min(stretch<0?.29:1.82,rate+(target-tension-4900*rate)*dt/drum))
    spool+=rate*dt
    peak=max(peak,tension)
    // Static friction on a fouled roller needs a sustained pull. A
    // momentary spike as the coupling seats does not free the wheel.
    bond=sticky?max(0,bond+dt*(tension-stall)):0
    if(stuck&&(sticky?bond>weight*.0011:tension>stall)){
      stuck=false
      release??=t
    }
    // If a shoe binds the drive can call for the overload circuit.
    const brakeForce=min(brake,max(0,(v-speed)*mass*3.2+mass*.13*(1-coast)*ease(v/.35)))
    const force=tension-rolling-brakeForce
    v=stuck?0:max(0,v+force*dt/mass)
    work+=v*tension*dt
    x+=v*dt
    trace.push({x,v,tension,hands,spool,work,manual:min(tension,effort)})
    if(!stuck&&remaining<.004&&v<.002)break
  }
  const duration=(trace.length-1)*step
  return {duration,release,peak,work,helpers,length:trace.at(-1).x,sample(t){
    const [a,b,u]=timeAt(trace,t)
    const out={}
    for(const key of ['x','v','tension','hands','work','spool','manual'])out[key]=mix(a[key],b[key],u)
    out.load=clamp(out.tension/drive)
    return out
  }}
}

// Servo-controlled, load sharing oil circuit. Once at height the safety
// collars lock. Pressure and capacity limit how fast a heavy hull can rise.
export function raiseLoad(mass,height,pumps){
  const dt=step,weight=mass*gravity,area=.061,frames=[]
  let rise=0,speed=0,pressure=0,stable=0
  for(let i=0;i<16/step;i++){
    const remaining=height-rise
    const speedGoal=min(.34+.052*pumps,(419000+46900*pumps)/weight,remaining*2.6,sqrt(max(0,.96*remaining)))
    const valve=ease(i*dt/1.04)
    const request=mass*(gravity+max(-.71,min(.48,(speedGoal-speed)*7)))
    pressure+=(min(32e6,request/area)*valve-pressure)*dt*15
    speed+=dt*(pressure*area-weight)/mass
    rise+=speed*dt
    if(rise<0){rise=0;speed=0}
    frames.push({rise,speed,pressure})
    stable=abs(remaining)<.001&&abs(speed)<.004?stable+1:0
    if(stable>12)break
  }
  const duration=(frames.length-1)*step
  return {height,duration,sample(t){
    const [a,b,u]=timeAt(frames,t)
    return {rise:mix(a.rise,b.rise,u),speed:mix(a.speed,b.speed,u),pressure:mix(a.pressure,b.pressure,u)}
  }}
}

const gear=new Map()
function supportPoints(a){
  const {model,bearings:[jackX,...jackZ],eyes:[eyeX,...eyeZ]}=airframe(a)
  if(gear.has(model))return gear.get(model)
  const stock=shells[model],vertices=[]
  for(let i=0;i<stock.vertices.length;i+=3)vertices.push(new V().fromArray(stock.vertices,i).multiplyScalar(.01))
  const bearings=[-1,1].flatMap(s=>jackZ.map(z=>keelPoint(stock,vertices,s*jackX,z)))
  const eyes=[-1,1].map(s=>eyeZ.map(z=>keelPoint(stock,vertices,s*eyeX,z,true)))
  const result={stock,vertices,bearings,eyes,radius:max(...vertices.map(p=>p.length()))}
  gear.set(model,result)
  return result
}
function keelPoint(stock,vertices,x,z,top=false){
  const ray=new Ray(new V(x,top?30:-30,z),top?new V(0,-1,0):up)
  const {faces}=stock
  const p=new V()
  let y=top?-Infinity:Infinity
  for(let k=0;k<faces.length;k+=3){
    if(ray.intersectTriangle(vertices[faces[k]],vertices[faces[k+1]],vertices[faces[k+2]],false,p))y=top?max(y,p.y):min(y,p.y)
  }
  return new V(x,y,z)
}
// For levelling, the silhouettes must be disjoint even where the two
// ships were at different heights. Find a vertical separating plane for
// the whole swept roll. Support functions let us test both stock hulls
// from the stand without generating another set of transformed triangles.
function support(model,q,n) {
  const dir=n.clone().applyQuaternion(q.clone().invert())
  let d=-Infinity
  const v=shells[model].vertices
  for(let i=0;i<v.length;i+=3)d=max(d,v[i]*dir.x+v[i+1]*dir.y+v[i+2]*dir.z)
  return d*.01
}
export function standOff({a,b,flat,axis},model){
  let pull=Infinity
  const n=new V()
  const mid=a.q.clone().slerp(flat,.5)
  const delta=b.p.clone().sub(a.p)
  const frame=airframe(a)
  const guard=.48+frame.radius*(1-cos(.25*a.q.angleTo(flat)))
  for(let j=-16;j<=16;j++){
    n.copy(axis).applyAxisAngle(up,j*.072)
    const remote=delta.dot(n)+support(model,b.q,n)
    const projection=n.dot(axis)
    n.negate()
    const near=max(support(frame.model,a.q,n),support(frame.model,mid,n),support(frame.model,flat,n))
    pull=min(pull,(remote+near+guard)/projection)
  }
  return max(0,pull)
}
// A ship resting on a wing, its back, or a neighbour cannot simply
// level about its centre. Find the clearance envelope of the entire
// rotation, then hoist, roll under tension and settle onto the sling.
// Cubic strokes start and end at rest. Limit both peak acceleration
// and power on the way up, and torque and rim speed during the roll.
export function rightingLift(site,mass,prelift){
  const {a,flat}=site
  const start=a.p.y+prelift,target=a.keel+.55,down=new V(0,-1,0)
  const angle=a.q.angleTo(flat)
  let top=max(start,target)
  const q=new Q(),pivot=a.q.clone()
  const {radius}=supportPoints(a),{model}=airframe(a)
  const error=radius*(1-cos(angle/128))
  for(let i=0;i<=64;i++){
    q.slerpQuaternions(pivot,flat,i/64)
    top=max(top,support(model,q,down)+.84+error)
  }
  const speed=min(3.25,3860000/(gravity*mass))
  const stroke=d=>max(1.35,1.5*d/speed,sqrt(6*d/1.28))
  const up=stroke(top-start)
  const inertia=mass*radius*radius*.27
  const turn=max(2.7,1.5*angle*radius/7.6,sqrt(6*angle*inertia/2390000))
  const duration=up+turn+stroke(top-target)
  return {up,turn,duration,top,sample(t){
    const load=ease(t/up),align=ease((t-up)/turn),down=ease((t-up-turn)/(duration-up-turn))
    const rise=(top-start)*load-(top-target)*down
    return {rise,align,pressure:0}
  }}
}

const local=(body,p)=>p.clone().applyQuaternion(body.q).add(body.p)
export const tractorEyes=supportPoints().eyes
// Dispatch and lift have a common hand-off pose. Never roll a
// tractor under the deck with an overturned hull.
export function liftSource(site,body,i,t,offset,roll){
  const s=i?1:-1,anchor=site.eyes[i][1].clone()
  const stand=roll?ease(body.q.angleTo(site.flat)/.55):0
  anchor.add(new V(s*(1.37+offset*29+stand*4),9.78+offset*22+.16*sin(t*2.18+s)+stand*16,.99))
  return anchor.applyQuaternion(roll?site.flat:body.q).add(body.p)
}

// Find the exposed metal facing each emitter. The eye on the far
// face must not project a beam through the hull during an inversion.
export function liftContacts(site,body,i,source){
  const {stock,vertices}=supportPoints(site.a)
  const inverse=body.q.clone().invert()
  const start=source.clone().sub(body.p).applyQuaternion(inverse)
  const ray=new Ray(start,new V()),hit=new V(),{faces}=stock
  function intersect(at,point,normal){
    ray.direction.subVectors(at,start).normalize()
    let distance=Infinity
    for(let k=0;k<faces.length;k+=3){
      const a=vertices[faces[k]],b=vertices[faces[k+1]],c=vertices[faces[k+2]]
      if(!ray.intersectTriangle(a,b,c,false,hit))continue
      const d=start.distanceToSquared(hit)
      if(d>=distance)continue
      distance=d
      point.copy(hit)
      Triangle.getNormal(a,b,c,normal)
      if(normal.dot(ray.direction)>0)normal.negate()
    }
    return Number.isFinite(distance)
  }
  return site.eyes[i].map(mark=>{
    const n=up.clone(),point=mark.clone()
    const aimed=mark.clone().setY(0).applyQuaternion(site.flat).applyQuaternion(inverse)
    if(!intersect(aimed,point,n))intersect(mark,point,n)
    return {point:point.applyQuaternion(body.q).add(body.p),normal:n.applyQuaternion(body.q)}
  })
}
function column(body,foot){
  const point=local(body,foot)
  return {foot,point}
}

// The winch stands on the open side of the wreck. Use the nearest
// longitudinal or broadside set of hard points. Keep the line out of
// the parked ship and measure the nose / tail and the full wing span.
export function rigSite(a,b,deflection=0){
  const yaw=new Euler().setFromQuaternion(a.q,'YXZ').y
  const flat=new Q().setFromAxisAngle(up,yaw)
  const bearing=atan2(a.p.x-b.p.x,a.p.z-b.p.z)
  const turn=round((bearing-yaw)*2/PI)
  const angle=yaw+turn*PI/2+deflection
  const axis=new V(sin(angle),0,cos(angle))
  const right=new V(axis.z,0,-axis.x)
  const {bearings,eyes,vertices}=supportPoints(a)
  const supports=bearings.map(foot=>column(a,foot))
  const hi=max(...vertices.map(p=>p.clone().applyQuaternion(a.q).dot(axis)),...vertices.map(p=>p.clone().applyQuaternion(flat).dot(axis)))
  const side=turn%2!==0
  const center=a.p.clone()
  function point(z,x=0,y=0){
    const p=center.clone().addScaledVector(axis,z).addScaledVector(right,x)
    p.y=y
    return p
  }
  // Left and right columns nearest the capstan share a bridle.
  const leaders=supports.slice().sort((l,r)=>axis.dot(r.point)-axis.dot(l.point)).slice(0,2)
  return {a,b,angle,yaw,axis,right,flat,center,point,extent:hi,side,supports,leaders,eyes}
}
