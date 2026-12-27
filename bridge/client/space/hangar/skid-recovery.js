import {airframe} from './skid-airframes.js'
import {Vector3 as V} from 'three'
import {responseStation,flightLeg,dock} from './response-station.js'
import {ease,clamp} from './choreography.js'
import {salvagePlan} from './skid-salvage.js'
import {containFire} from './skid-fire.js'
import {raiseLoad,rigSite,solveHaul,standOff,rightingLift} from './skid-haul.js'
import {contactPair} from './skid-contact.js'
import {complete} from './skid-work.js'
import {structures} from './skid-structures.js'
import {survey,rigging,unrig,machines} from './skid-plant.js'
import {outboundTow} from './skid-sling.js'
import {fittings} from './fittings.js'

const {min,max,sin,PI}=Math
export const localPoint=(p,body)=>p.clone().applyQuaternion(body.q).add(body.p)
export const attend=(t,start,end,fade=.56)=>ease((t-start)/fade)*ease((end-t)/fade)
export function stationHome(slot,i){
  // Home is on the opposite shoulder of the flight lane. It does not
  // depend on the outcome of the next landing.
  const side=slot.lane===2?1:-1
  return new V(side*(21.6+3.25*(i%3)),0,-13.9+4.9*Math.floor(i/3)+.91*(i%3))
}

function recoverGear(e,slot,target,site,leak,count,available,prelift=0){
  const {initial,key,solve}=e
  const {a,point,extent}=site
  const {mass}=initial
  const check=survey(site,target.type,mass,solve.failures)
  const clearance=standOff(site,target.type)
  // A clear patch with no neighbour overhead only needs a vertical
  // rescue. Never drag a ship extra metres to make a recovery look busy.
  const stationary=!solve.impacts.length&&!clearance
  // Prefer hands on the lighter craft whenever a safe line exists.
  // On a loaded ship do not send people into the bight of a stalled
  // cable when the estimated breakaway load exceeds the drum rating.
  const suspended=a.q.angleTo(site.flat)>.41||a.p.y>a.keel+.21
  if(suspended)check.reason.push('Roll clearance required')
  const bound=!!(key&32)||!!check.grind.length
  if(!check.beam&&bound&&mass*9.81*.028>39200)check.reason.push('High breakout load')
  const beam=!!check.reason.length||stationary||!count
  const sticky=!beam&&bound
  const meters=stationary?0:max(clearance,solve.impacts.length?7+(key%38)*.1:3.6+(key%19)*.1)
  const winch=extent+meters+3.65
  const place=point(winch)
  const wait=max(solve.duration+1.65,leak?.safe??0)
  const rollIn=max(wait+1.27,available+13.54)
  const lock=beam?rollIn+6.3:rigging(check,rollIn,winch)
  const {relays}=check
  // A pitched nose can be trapped beneath a parked wing. Initially
  // just unload it. Levelling waits for a positive separating distance.
  const lift=raiseLoad(mass,max(prelift,suspended&&a.p.y>a.keel?1.73:clearance>0?.012:.31),2)
  const height=max(.05,a.keel+.55-a.p.y-lift.sample(lift.duration).rise)
  const roll=suspended?rightingLift(site,mass,lift.sample(lift.duration).rise):null
  const righting=roll??raiseLoad(mass,height,2)
  const rope=solveHaul({mass,length:meters,helpers:count,sticky,beam,drag:!!check.grind.length})
  const station=winch+6.05
  const travel=min(11.2,rope.length)+.54
  const hands=beam?0:count
  const staging=max(...Array.from({length:5},(_,i)=>{
    const home=stationHome(slot,i)
    const away=home.clone().sub(a.p).dot(site.axis)
    const length=home.distanceTo(point(station+travel+2))
    return length+max(0,winch+5-away)*.24
  }))
  // The capstans reverse to their final positions, set their clamps
  // and park before anyone is allowed onto the drum lane.
  const push=max(lock+.42,solve.duration+staging/2.73+5.1)
  const parked=push+(beam?4.08:5.73)
  const atJack=parked+1.99
  const atPull=atJack+max(lift.duration+3.2,6.2)
  const atLock=atPull+rope.duration
  const atLevel=beam?atLock+.98:unrig(relays,winch,atLock,rope.length)
  const raised=atLevel+righting.duration
  const tow=!!roll||!!solve.failure||solve.brokenNozzle!==undefined||solve.failures.length>2||!!leak&&!!solve.impacts.length
  const jobs=[]
  const sockets=fittings[slot.classicModel][1]
  const base=a.p.clone().addScaledVector(site.axis,rope.length)
  base.y=a.keel+.55
  const leveled={p:base,q:site.flat}
  let ready=raised+1.44
  // A folded cylinder can be pinned and re-extended on the apron. If
  // the oil circuit or engine is open it has to leave in a sling.
  if(!tow)for(const fail of solve.failures){
    const index=fail.index
    const point=localPoint(new V(...sockets[index]),leveled)
    const at=ready
    const finish=at+(fail.breakage?5.4:3.85)
    const normal=new V(index%2?1:-1,0,0).applyQuaternion(site.flat)
    jobs.push({at,finish,point,normal,index,shoe:!!fail.breakage})
    ready=finish+4.92
  }
  const work=raised+max(8,solve.parts.filter(p=>p.cut).length*10.15)
  const lower=max(work,ready)+2.7
  const lowered=lower+(tow?0:3.52)
  const clear=lowered+(beam?6.15:13.35)
  const stowed=atLock+2.1
  const finish=max(clear+3,stowed+staging/2.72+8.22,atLevel+22)
  const unit=site.axis
  function motion(t){
    const u=t-atPull
    const pull=rope.sample(u)
    const hydraulic=lift.sample(t-atJack)
    const trim=righting.sample(t-atLevel)
    const vertical=hydraulic.rise+trim.rise-(tow?0:.55*ease((t-lower)/3.52))
    const align=trim.align??ease(trim.rise/height)
    const raised=hydraulic.rise+trim.rise
    return {...pull,align,vertical,raised,pressure:hydraulic.pressure+trim.pressure}
  }
  function transform(t,body){
    if(t<atJack)return body
    const state=motion(t)
    body.p.addScaledVector(unit,state.x)
    body.p.y+=state.vertical
    body.q.slerp(site.flat,state.align)
    body.v.copy(unit).multiplyScalar(state.v)
    for(const j of jobs){
      const release=ease((t-j.finish+.24)/2.15)
      body.short[j.index]*=1-release
    }
    return body
  }
  const rig={roll,rollIn,station,place,winch,meters,clearance,rope,atPull,atLock,atJack,atLevel,raised,leveled,lower,
    lowered,clear,finish,sticky,tow,relays,transform,motion,jobs,check,beam,stationary,
    lock,hands,travel,push,parked,stowed}
  if(!beam)Object.assign(rig,machines(site,rig))
  return rig
}

function welds(e,rig){
  const jobs=[]
  let next=rig.raised+4.9
  for(const {cut} of e.solve.parts.filter(p=>p.cut)){
    const at=next
    const body=cut.side==='a'?rig.leveled:e.solve.sample(e.solve.duration).b
    const q=body.q.clone().multiply(cut.basis)
    const point=localPoint(cut.point,body)
    const normal=new V(0,0,1).applyQuaternion(q)
    const mid=cut.center.clone().applyQuaternion(q).add(point)
    const finish=at+5.48
    jobs.push({at,finish,cut,normal,point:mid,body,aim(t){
      const r=(t-at)/(finish-at)*PI*2
      // A ragged piece is rarely centred on the clipping prism. Follow
      // the actual fragment triangles, including on a curved nacelle.
      const target=new V(.68*cut.width*sin(r),.39*cut.width*sin(r+PI/2),.04).add(cut.center)
      const probe=new V(),contact=new V()
      let best=Infinity
      for(const panel of cut.panels){
        panel.closestPointToPoint(target,probe)
        const d=probe.distanceToSquared(target)
        if(d<best){best=d;contact.copy(probe)}
      }
      return contact.applyQuaternion(q).add(point).addScaledVector(normal,.026)
    }})
    next=finish+4.52
  }
  return jobs
}

// This plan is rebuilt from the same impact records for every display.
// The shortest separation from the second ship can point into a
// concourse. Sweep the actual poses, including the widest point of the
// roll, and steer the tractors out along the nearest clear bearing.
function* clearHaul(slot,target,solve,site,rig,make){
  if(!rig||!rig.meters)return {rig,site}
  const {a,b}=site
  const near=structures(slot,target,a.p,69+rig.meters)
  if(!near.length)return {rig,site}
  function* fits(job,other){
    const body=solve.sample(solve.duration).a
    // A wingtip on the taller airframe can travel more than a metre
    // between roll samples. Subdivide where a wall is close enough to
    // enter the sweep, down to the clearance skin.
    const radius=airframe(a).radius
    let checks=0
    function* clear(start,end,p,q){
      if(++checks%10===0)yield
      body.p.copy(a.p)
      body.q.copy(a.q)
      job.transform(end,body)
      const travel=p.distanceTo(body.p)+radius*q.angleTo(body.q)
      const guard=.018+travel
      let split=false
      for(const w of near){
        const h=w.first.query(body,w,guard)
        if(h&&h.gap<.018)return false
        if(h&&travel>.003)split=true
      }
      if(other?.query(body,b,.011))return false
      if(!split)return true
      const mid=(start+end)*.5
      if(end-start<.00001||!(yield* clear(start,mid,p,q)))return false
      return yield* clear(mid,end,body.p.clone(),body.q.clone())
    }
    const phases=[job.atJack,job.atPull,job.atLock,job.atLevel,job.raised]
    for(let k=1;k<phases.length;k++){
      const start=phases[k-1],end=phases[k]
      const n=k===4?64:k===2?36:9
      for(let i=1;i<=n;i++){
        if(!(yield* clear(start+(end-start)*(i-1)/n,start+(end-start)*i/n,body.p.clone(),body.q.clone())))return false
      }
    }
    return true
  }
  if(yield* fits(rig))return {rig,site}
  const other=contactPair(airframe(a).model,target.type)
  // When the tip is already resting on a roof, moving laterally
  // can hook the eaves. Have the tenders unweight it before pulling.
  if(rig.beam){
    const raised=make(site,0,1.34)
    if(yield* fits(raised,other)){
      raised.check.reason.push('Clear roof before moving')
      return {site,rig:raised}
    }
  }
  for(let j=1;j<=8;j++)for(const side of [-1,1]){
    const proposal=rigSite(a,b,side*j*PI/16)
    // Redirect a suspended load, never side-load the winch drums.
    if(proposal.axis.dot(a.p.clone().sub(b.p))<0)continue
    yield
    const next=make(proposal,0)
    if(next.meters>max(22,rig.meters*1.25)||!(yield* fits(next,other)))continue
    next.check.reason.push('Alternate bearing clears terminal')
    return {site:proposal,rig:next}
  }
  return {rig,site}
}

// Work only starts after the last damaging contact. Handled hardware and
// the severity of the fuel breach determine the kind of release.
export function recoveryPlan(e,slot,target,options){
  return complete(recoverySteps(e,slot,target,options))
}

export function* recoverySteps(e,slot,target,options={}){
  const {key,solve}=e
  const {a,b}=solve.sample(solve.duration)
  const initialSite=rigSite(a,b)
  const station=responseStation(slot)
  const leak=containFire(solve,key,station)
  const report=min(solve.duration,solve.touch+.49)
  const available=report+flightLeg(station,dock.capstan,a.p,{heavy:true}).duration+5.4
  const damage=solve.failures.length+solve.impacts.length+solve.scrapes.length
  const mass=e.initial.mass
  const assigned=mass<105000?4:mass<120000?3:mass>=135000?2:2+((key>>>7)&1)
  const count=max(0,min(4,Math.floor(options.hands??assigned)))
  const make=(bearing,hands,prelift)=>recoverGear(e,slot,target,bearing,leak,hands,available,prelift)
  const start=damage&&solve.settled?make(initialSite,count):null
  yield
  const {site,rig}=yield* clearHaul(slot,target,solve,initialSite,start,make)
  const patches=rig?welds(e,rig):[]
  const inspect=max(solve.duration+1.5,leak?.safe??0,
    report+flightLeg(station,dock.survey,a.p).duration+6.48)
  const tow=!!solve.failure||(rig?.tow??!!damage)
  const ready=rig?.finish??(inspect+(damage?50:31))
  function sample(t){
    const poses=solve.sample(t)
    rig?.transform(t,poses.a)
    if(e.emergency?.lift)poses.b.p.y+=e.emergency.lift.travel(t)
    return poses
  }
  function phase(t,leave){
    if(solve.failure&&t>=0&&t<solve.touch)return solve.failure.side===1?'Starboard lift failure':'Port lift failure'
    if(t>leave)return tow?'Tractor escort':'Departure'
    const jack=e.emergency?.lift
    if(jack&&t>=jack.arrive&&t<jack.end){
      if(t<jack.ready)return 'Lifting the wing clear'
      return t<jack.down?'Holding for the medics':'Lowering the wing'
    }
    if(t<solve.duration&&!leak?.start)return
    if(leak&&t>=leak.start&&t<leak.safe){
      if(t<leak.first)return 'Engine fire'
      if(t<leak.shut)return t>leak.first+3?'Fuel still flowing':'First foam pass'
      return t<leak.end?'Feed isolated':'Cooling the nacelle'
    }
    if(t<solve.duration)return
    if(!rig)return t<ready-6?'Safety inspection':tow?'Sling transfer':'Cleared for flight'
    if(t<inspect)return 'Response crew en route'
    if(t<rig.rollIn+4)return 'Checking the damage'
    if(!rig.beam){
      const s=rig.relays[1]
      if(t<s.meet-.55)return 'Driving the lifts in'
      if(t<s.reverse+2.43)return 'Pinning the drawbars'
      if(t<rig.lock)return 'Paying out cable'
    }
    if(t<rig.parked)return rig.beam?'Marshalling the tractors':t<rig.push?'Securing the drums':'Taking the hand lines'
    if(t<rig.atJack)return rig.beam?'Acquiring tractor lock':'Anchors down'
    if(t<rig.atPull)return 'Taking the weight'
    if(t<rig.atPull+rig.rope.release)return rig.beam?'Matching tractor loads':rig.sticky?'Bound roller':'Taking up slack'
    if(t<rig.atLock)return 'Pulling clear'
    if(t<rig.atLevel&&!rig.beam)return t<rig.relays[3].unpin?'Recovering both lines':'Releasing the pins'
    if(rig.roll&&t<rig.raised){
      if(t<rig.atLevel+rig.roll.up)return 'Lifting for clearance'
      return t<rig.atLevel+rig.roll.up+rig.roll.turn?'Righting the hull':'Settling into sling'
    }
    if(t<rig.raised)return 'Levelling the hull'
    if(t<rig.lower)return 'Field repairs'
    if(t<rig.clear)return tow?'Securing the sling':'Testing the struts'
    return tow?'Awaiting tow':'Cleared for flight'
  }
  const response={station,site,leak,rig,patches,tow,inspect,ready,sample,phase,count}
  if(tow)response.flight=outboundTow(slot,sample(ready).a,e.initial.mass)
  yield
  response.salvage=salvagePlan(e,response,target)
  response.ready=max(ready,(response.salvage?.finish??0)+2)
  return response
}
