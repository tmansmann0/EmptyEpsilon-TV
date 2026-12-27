import {Vector3 as V,Line3} from 'three'
import {delta,ease,clamp} from './choreography.js'
import {dangerField} from './skid-danger.js'

const {min,max,sqrt,PI,atan2,sin,cos}=Math
const face=v=>atan2(v.x,v.z)
const dt=1/90
const free=()=>new V()
const reach=(from,to,amount)=>from+delta(from,to)*min(1,amount)

// A driver checking the dispatch board, two walkers and a marshal.
// Coordinates are measured from the lift lane, before the failure; no
// endpoint, time of injury or number of casualties is authored here.
export const pavement=[[-6.45,3.57,1.15],[6.68,4.04,1.15],[-1.73,8.55,0],[15.8,8.52,-.72]]
export function staffAt(shift,i,t){
  const [u,v,speed]=pavement[i]
  const z=shift.point(u+speed*t,v)
  const yaw=face(speed?shift.ahead:shift.out)+(speed>0?0:PI)
  return {p:z,yaw,speed:Math.abs(speed)}
}

function worker(shift,index,identity){
  const {p,yaw,speed}=staffAt(shift,index,0)
  const {key}=shift
  const frames=[],vel=new V(sin(yaw),0,cos(yaw)).multiplyScalar(speed)
  const side=index%2?-1:1
  const job={index,p,vel,yaw,frames,side,hive:identity?.species==='ktlitan',travel:0,notice:Infinity,retreat:Infinity,
    react:.175+.029*((key>>>(index*4))&7)+(index===2?.14:0),speed}
  return job
}

// Transfer only the relative motion normal to a contact. The mass of a
// small shard matters; it does not move a person like an entire tractor.
function strike(w,h,t){
  const {vel}=w
  const closing=h.closing-vel.dot(h.normal)
  if(closing<.18)return
  const impulse=closing*h.mass/(h.mass+79)
  const magnitude=impulse*(h.y>1.18?1.16:1)
  if(magnitude>1.64||w.fall){
    if(!w.fall&&w.hive){
      const {x,z}=h.normal
      w.side=x*cos(w.yaw)-z*sin(w.yaw)>0?-1:1
      w.row=Math.round(1.5+1.5*(x*sin(w.yaw)+z*cos(w.yaw)))
    }
    if(!w.fall){
      w.fall={at:t,source:h.kind,part:h.source,speed:magnitude,normal:h.normal.clone(),point:w.p.clone(),yaw:w.yaw}
      if(!w.hive&&h.normal.y<-.58&&h.y>w.p.y+1.3){
        // The edge is coming down from overhead. The high point of
        // the worker's swept volume is the raised, guarding hand.
        w.fall.overhead=h.y-w.p.y-h.normal.y*(.27+h.gap)
      }
    }
    w.fall.speed=max(w.fall.speed,magnitude)
    // Shoulder and legs absorb a glancing blow as the person folds.
    // Continued contact can still push the fallen person along the deck.
    vel.addScaledVector(h.normal,impulse*(h.y>1.26?.42:.91)).setY(0)
    if(h.closing>0)vel.lerp(h.motion.clone().setY(0),.1)
  }else{
    vel.addScaledVector(h.normal,impulse).setY(0)
  }
}

function evade(w,field,t,alert,shift){
  const {p,vel,index}=w
  const ground=free().copy(p).setY(0)
  const fallen=w.fall?ease((t-w.fall.at)/.64):0
  const phase=clamp((t-w.retreat)/.97)
  const leap=w.mode==='leap'&&!w.fall
  const duck=w.mode==='duck'&&!w.fall?ease((t-w.retreat)/.32)*(1-ease((t-w.retreat-1.22)/.39)):0
  const hop=leap?clamp((phase-.16)/.69):0
  const height=w.hive?1.63-.49*fallen-.48*duck:1.83-1.37*fallen-.78*duck-(leap?.43*sin(hop*PI):0)
  p.y=leap?4.905*.67**2*hop*(1-hop):w.fall?w.fall.y*(1-ease((t-w.fall.at)/.24)):0
  const h=field.check(p,height,w.hive?.585+.363*fallen:.27+.74*fallen,6.8)
  let unsafe=false
  if(h&&!w.fall){
    const closing=h.closing-vel.dot(h.normal)
    const fast=closing>1.26&&h.speed>1.33
    unsafe=fast&&h.gap<1.62+closing*.65||h.gap<1.45&&h.speed>2
    // A vehicle going past on the other side of its lane is not on
    // course to strike a pedestrian. Test the projected miss distance.
    const relative=h.motion.clone().sub(vel)
    const miss=(h.gap+.27)*sqrt(max(0,1-(closing**2)/max(.0001,relative.lengthSq())))
    if(h.kind==='vehicle'&&miss>1.07&&h.gap>1.1)unsafe=false
    if(h.kind!=='vehicle'&&h.y>1.29&&miss>2.4&&h.gap>3.1)unsafe=false
    if(index===0&&t>alert&&t<w.notice&&h.speed>1.3){
      // Marshal is looking directly at the parked craft and sees it move.
      w.notice=t
      w.retreat=t+.135
      w.escape=shift.out.clone().addScaledVector(shift.ahead,-1.22).normalize()
      w.mode='leap'
    }
    if(unsafe&&t<w.notice){
      w.notice=t
      w.retreat=t+w.react
      w.threat=h
      // Sidestep moving traffic. Outrun a sweeping wing perpendicular
      // to its course. A high passing edge can just be ducked under.
      const v=h.motion.clone().setY(0).normalize()
      const sideways=new V(-v.z,0,v.x)
      if(sideways.dot(h.normal)<0)sideways.negate()
      w.escape=sideways.multiplyScalar(.77).addScaledVector(h.normal,.71).addScaledVector(shift.out,.47).setY(0).normalize()
      w.mode=h.y>1.29&&h.gap>1.34?'duck':(h.y<.89||h.gap<2.1?'leap':'run')
    }
  }
  if(h&&h.gap<.009&&(h.gap<0||h.closing>0)){
    strike(w,h,t)
    if(w.fall&&w.fall.y==null)w.fall.y=p.y
    if(h.gap<0){
      // Vertical travel belongs to the jump/fall. A downward normal must
      // never push the soles through the floor during overlap correction.
      const y=p.y
      p.addScaledVector(h.normal,min(.095,-h.gap)).setY(y)
    }
  }
  if(w.fall){
    const s=vel.length()
    // Braking becomes sliding friction once the body reaches the deck.
    if(s>0)vel.multiplyScalar(max(0,1-dt*(1.96+5.31*fallen)/s))
  }else if(w.escape&&t>=w.retreat){
    const u=t-w.retreat
    if(unsafe&&duck>.68&&h.y<1.1&&h.gap<1.69){
      w.mode='run'
      w.escape.copy(h.normal).addScaledVector(shift.out,.36).setY(0).normalize()
    }
    const moving=w.mode==='duck'?0:ease(u/.21)*(1-ease((u-1.77)/.49))
    vel.copy(w.escape).multiplyScalar((leap?3.26:2.8)*moving)
    w.yaw=reach(w.yaw,face(w.escape),dt*14)
  }else if(t>alert){
    vel.multiplyScalar(1-dt*5.5)
    w.yaw=reach(w.yaw,face(shift.out)+PI,dt*4.7)
  }
  w.frames.push({p:p.clone(),yaw:w.yaw,distance:w.travel,speed:vel.length(),mode:w.mode})
  p.addScaledVector(vel,dt)
  w.travel+=ground.distanceTo(free().copy(p).setY(0))
}

// A second injured worker can be carried into the first by a moving
// wing. Resolve contact between their bodies before routing the skates.
// An injured Ktlitan braces on an increasingly wide ring of tarsi.
const between=new V()
function crewContact(workers,t){
  for(let i=0;i<workers.length;i++)for(let j=i+1;j<workers.length;j++){
    const a=workers[i],b=workers[j]
    if(!(a.hive||b.hive)||!(a.fall||b.fall))continue
    const radius=w=>w.hive?.68+.474*ease((t-(w.fall?.at??Infinity))/.67):w.fall?.81:.39
    const delta=between.subVectors(a.p,b.p).setY(0)
    const gap=delta.length(),overlap=radius(a)+radius(b)-gap
    if(overlap<=0)continue
    if(gap<.0001)delta.set(1,0,0)
    else delta.multiplyScalar(1/gap)
    const v=b.vel.dot(delta)-a.vel.dot(delta)
    const sum=(a.hive?106:79)+(b.hive?106:79)
    const share=(b.hive?106:79)/sum
    if(v>0){
      a.vel.addScaledVector(delta,1.06*v*share)
      b.vel.addScaledVector(delta,-1.06*v*(1-share))
    }
    const shift=min(.047,overlap*.345)
    a.p.addScaledVector(delta,shift*share)
    b.p.addScaledVector(delta,-shift*(1-share))
  }
}

// Select a clear bearing for the litter. It must also accommodate the
// attendant walking on the side, both poles and the back of the ambulance.
function avenue(field,w,shift,others,obstacles,filter,narrow=false){
  const pos=new V(),dir=new V(),right=new V(),safe=new V()
  const preferred=face(shift.out)
  let best=-Infinity,chosen
  for(let j=0;j<48;j++){
    const da=(j%2?1:-1)*Math.ceil(j/2)*PI/24
    const yaw=preferred+da
    dir.set(sin(yaw),0,cos(yaw))
    right.set(cos(yaw),0,-sin(yaw))
    let score=5*cos(da),clear=true
    const lifting=w.hive||w.fall.speed>=4.55
    const length=12.85+((shift.key>>>6)%5)*.67
    for(let r=narrow?-1.46:w.hive?-3.65:lifting?-1.89:-.59;r<length+7.21;r+=.44){
      let margin=r>length-.31?2.45:lifting?r<4.84?1.36:.83:.79
      if(w.hive&&r<length-.31)margin=narrow?1.096:r<4.84?2.32:1.18
      if(r<.56&&r>-.54&&!lifting)margin=.77
      pos.copy(w.p).addScaledVector(dir,r)
      if(!lifting&&r<length)pos.addScaledVector(right,.33*w.side)
      const h=field.check(pos,r<length?1.99:3.08,margin,.23,filter)
      if(h){
        score-=max(0,.26-h.gap)*(r<length?12:7)
        if(h.gap<0){clear=false;score-=150}
      }
      for(const other of others)if(other!==w&&pos.distanceToSquared(other.stand?.p??other.p)<(margin+(other.hive?.97:.64))**2){score-=68;clear=false}
      for(const line of obstacles){
        line.closestPointToPoint(pos,true,safe)
        if(safe.distanceToSquared(pos)<(r<length?1.65:4.36)**2){score-=49;clear=false}
      }
      if(score<best)break
    }
    if(score>best){
      best=score
      chosen={yaw,dir:dir.clone(),length,clear,narrow}
      if(clear&&score>=4.99)break
    }
  }
  return chosen
}

// An uninjured witness shouldn't make an otherwise safe rescue
// impossible. Pick a reachable place at the edge of the corridor,
// approach it on foot, then keep this person out of the lift team.
function makeRoom(field,w,route,workers,end){
  const path=new Line3(w.p.clone().addScaledVector(route.dir,route.narrow?-1.46:w.hive?-3.65:-2),
    w.p.clone().addScaledVector(route.dir,route.length+7.6))
  const changes=new Map(),nearest=new V(),step=new V()
  for(const person of workers){
    if(person.fall)continue
    const at=person.stand?.p??person.p
    path.closestPointToPoint(at,true,nearest)
    const radius=nearest.distanceTo(w.p)>route.length-.32?3.53:w.hive&&!route.narrow?3.34:2.28
    if(at.distanceTo(nearest)>radius)continue
    const out=at.clone().sub(nearest).setY(0)
    if(out.lengthSq()<.001)out.set(-route.dir.z,0,route.dir.x)
    const yaw=face(out)
    function reachable(q){
      path.closestPointToPoint(q,true,nearest)
      if(nearest.distanceTo(q)<radius)return false
      const n=Math.ceil(person.p.distanceTo(q)/.32)
      for(let k=1;k<=n;k++){
        step.lerpVectors(person.p,q,k/n)
        if(field.check(step,1.93,.36,.01))return false
        for(const other of workers)if(other!==person){
          const p=changes.get(other)?.p??other.stand?.p??other.p
          if(p.distanceToSquared(step)<.92**2)return false
        }
      }
      return true
    }
    let target
    for(let r=1;!target&&r<=6;r+=.41){
      for(let j=0;j<=12;j++){
        const a=yaw+(j%2?1:-1)*Math.ceil(j/2)*.237
        const q=at.clone().add(new V(r*sin(a),0,r*cos(a)))
        if(reachable(q)){target=q;break}
      }
    }
    if(!target)return false
    const start=end+.79+person.index*.14
    const stop=start+person.p.distanceTo(target)/1.15
    changes.set(person,{p:target,start,stop,yaw:face(step.subVectors(target,person.p)),
      facing:face(step.subVectors(w.p,target))})
  }
  for(const [person,stand] of changes)person.stand=stand
  return true
}

export function* escapeSteps(e,slot,target,roster){
  const shift=e.initial.crossing
  if(!shift)return
  const field=dangerField(e,slot,target)
  const workers=pavement.map((_,i)=>worker(shift,i,roster[i]))
  const alert=e.solve.impacts[0]?.time??e.solve.touch+.57
  const end=max(e.solve.duration+1.22,min(field.timeEnd,12))
  for(let k=0;k<=end/dt;k++){
    if(k%32===0)yield
    const t=k*dt
    field.set(t)
    for(const w of workers)evade(w,field,t,alert+.23+w.index*.078,shift)
    crewContact(workers,t)
  }
  field.set(field.timeEnd)
  const injured=workers.filter(w=>w.fall).sort((a,b)=>b.fall.speed-a.fall.speed)
  const paths=[]
  for(const w of injured){
    yield
    // Keep the last pose before contact. The worker may already be
    // ducking, airborne, sprinting or carrying weight on a particular leg.
    w.before=witnessPose({alert,shift},w,w.fall.at-1e-6)
    w.route=avenue(field,w,shift,workers,paths)
    // A truck may be pinned beside the casualty. Hold the medic
    // launch off the roadway until the motor hoist has moved it.
    if(!w.route.clear){
      const detour=avenue(field,w,shift,workers,paths,id=>id!=='vehicle')
      if(detour.clear)w.route={...detour,afterHoist:true}
    }
    if(!w.route.clear){
      const open=avenue(field,w,shift,injured,paths)
      if(open.clear&&makeRoom(field,w,open,workers,end))w.route=open
    }
    if(!w.route.clear){
      // An autonomous cradle fits down the centre if the crew cannot
      // walk safely alongside. Check the entire patient and both rails.
      // Re-test after vehicle removal and at each safe lift height.
      const noCars=id=>id!=='vehicle'
      // With one usable aisle, wait for earlier patients and their
      // shuttles to clear it instead of superimposing two rescues.
      const modes=w.hive?[false,true]:[false]
      const attempts=[{paths,people:injured,serial:false}]
      if(paths.length)attempts.push({paths:[],people:injured.filter(u=>!u.route?.clear),serial:true})
      for(const step of attempts){
        for(const narrow of modes){
          for(const height of [0,1.6,2.6,3.6,4.6,5.6,6.6]){
            yield
            field.set(field.timeEnd,height)
            const detour=avenue(field,w,shift,step.people,step.paths,noCars,narrow)
            if(!detour.clear||!makeRoom(field,w,detour,workers,end))continue
            w.route={...detour,afterHoist:true,lift:height,serial:step.serial}
            break
          }
          if(w.route.clear)break
        }
        if(w.route.clear)break
      }
      field.set(field.timeEnd)
    }
    const {dir,length}=w.route
    paths.push(new Line3(w.p.clone(),w.p.clone().addScaledVector(dir,length+7.6)))
    w.kind=w.fall.speed>=4.55?'stretcher':'limp'
  }
  return {shift,workers,injured,field,alert,end}
}

export function witnessPose(plans,w,t){
  const {shift,alert}=plans
  const simple=(pos,action,time,incident)=>({x:pos.p.x,y:pos.p.y,z:pos.p.z,yaw:pos.yaw,
    action,time,incident,blend:1,from:null})
  const walk=w.speed>.1?w.speed>.85?'walk':'stroll':'scan'
  if(t<0)return simple(staffAt(shift,w.index,t),walk,t+9.2)
  const f=min(w.frames.length-1,t/dt),i=Math.floor(f),a=w.frames[i],b=w.frames[i+1]??a,k=f-i
  const o={p:a.p.clone().lerp(b.p,k),yaw:a.yaw+delta(a.yaw,b.yaw)*k}
  if(w.fall&&t>=w.fall.at){
    const age=t-w.fall.at,prior=w.before
    // Already folded limbs should take the impact from a low position.
    // Use the same clock as the incoming medical team for breathing and feelers.
    const folded=(prior?.incident?.blend??0)*(w.hive?.37:.23)
    const phase=folded+(1-folded)*clamp(age/.94)
    o.yaw=w.fall.yaw+delta(w.fall.yaw,w.route.yaw)*ease(age/.72)
    const incident=w.hive?{mode:'hive',phase,clock:t,side:w.side,row:w.row,ride:true}:
      {mode:phase<1?'fall':'patient',phase,side:w.side}
    const pose=simple(o,'idle',t,incident)
    const duration=prior?.incident?.mode==='leap'?.29:.235
    if(prior&&age<duration){
      pose.from=prior.action
      pose.fromTime=prior.time
      incident.previous=prior.incident?.shield?{...prior.incident,
        recoil:min(.52,age*min(12,w.fall.speed))}:prior.incident
      pose.blend=ease(age/duration)
    }
    return pose
  }
  if(w.stand&&t>w.stand.start){
    const s=w.stand,u=t-s.start
    const f=clamp(u/(s.stop-s.start))
    o.p.lerp(s.p,f)
    o.yaw+=delta(o.yaw,s.yaw)*ease(u/.35)
    o.yaw+=delta(o.yaw,s.facing)*ease((t-s.stop)/.47)
    const state=simple(o,f<1?'walk':'inspect',f<1?u:t-s.stop)
    state.from=f<1?'inspect':'walk'
    state.fromTime=f<1?t:s.stop-s.start
    state.blend=ease((f<1?u:t-s.stop)/.18)
    return state
  }
  const u=t-w.retreat
  if(a.mode==='leap'&&u>=0&&u<.97){
    const overhead=w.fall?.overhead
    const shield=overhead?ease((t-w.fall.at+.22)/.22):0
    return simple(o,'idle',t,{mode:'leap',phase:u/.97,side:w.side,overhead,shield,
      blend:ease(u/.12)*ease((.97-u)/.16)})
  }
  if(a.mode==='duck'&&u>=0&&u<1.64)return simple(o,'idle',t,{mode:'duck',side:w.side,
    blend:ease(u/.34)*ease((1.64-u)/.39)})
  if(a.speed>.16){
    const run=u>=0&&a.speed>1.33
    return simple(o,run?'run':walk,run?a.distance/2.8:t+9.2)
  }
  if(t>max(alert,w.retreat===Infinity?0:w.retreat)+2.48)return simple(o,t<alert+6?'panic':'inspect',t)
  if(t>alert+.27&&!w.escape)return simple(o,'idle',t,{mode:'duck',side:w.side,
    blend:ease((t-alert-.27)/.4)*ease((alert+2.34-t)/.52)})
  return simple(o,t>alert?'panic':walk,t+9.2)
}
