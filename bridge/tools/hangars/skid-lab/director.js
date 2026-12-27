import {Vector3 as V} from 'three'
import {salvagePose} from '../../../client/space/hangar/skid-dispatch.js'
import {surfaceProbe} from '../../../client/space/hangar/skid-contact.js'
import {musterStart,crewDoor} from '../../../client/space/hangar/skid-shift.js'
import {photoFlight} from '../../../client/space/hangar/service-logistics.js'
import {incidentPose} from '../../../client/space/hangar/skid-watch.js'
import {ease,clamp} from '../../../client/space/hangar/choreography.js'

const {max,min}=Math
const up=new V(0,1,0)

// Test the actual camera ray against both stranded hulls. Check the path
// to the repair bot as well, a neighbouring engine pod can hide just the
// tool even when the surface being worked on is visible.
const repairAngles=new WeakMap()
function repairView(run,job,at,preferred,m,tool){
  const prior=repairAngles.get(job)
  if(prior?.m===m)return prior.offset
  const {a,b}=run.response.sample(job.at)
  const probes=[a,b].map(body=>{
    const p=surfaceProbe(body.model)
    p.set(body)
    return p
  })
  const tmp=new V(),nearest=new V()
  const clear=(eye,target,limit)=>{
    const length=eye.distanceTo(target)
    for(let d=0;d<length-limit;d+=.21){
      tmp.copy(eye).lerp(target,d/length)
      if(probes.some(p=>p.near(tmp,.174,nearest)<.174))return false
    }
    return true
  }
  const eye=new V()
  const fits=d=>{
    eye.copy(at).addScaledVector(d,m)
    return eye.y>.49&&eye.distanceTo(tool)>5.2&&clear(eye,at,.29)&&clear(eye,job.point,.63)&&clear(eye,tool,.23)
  }
  const offset=preferred.clone()
  if(!fits(offset)){
    const side=new V(-job.normal.z,0,job.normal.x).normalize()
    alternatives:for(const depth of [9.8,7.54,4.34,1.84])for(const rise of [2.34,-2.23,6.14,11.42]){
      for(const k of [-.97,.76,-.46,.34,0]){
        offset.copy(job.normal).multiplyScalar(depth).addScaledVector(side,depth*k)
        offset.y+=rise
        if(fits(offset))break alternatives
      }
    }
  }
  repairAngles.set(job,{m,offset})
  return offset
}

export function chapters(run){
  const {rig:g,leak:f,inspect,tow}=run.response
  const times=[['Inbound',run.begin,'inbound'],[run.solve.failure?'Flameout':'Landing',run.solve.failure?max(run.begin,-1.13):0,'touch']]
  if(run.emergency&&run.begin<0)times.unshift(['Crew door',musterStart,'muster'])
  if(runs()){
    const first=runs()
    times.push(['Dispatch',max(run.solve.duration,first.launch-.18),'dispatch'])
  }
  function runs(){return run.response.dispatch?.air[0]}
  if(f)times.push(['Fire crew',f.first-1.64,'foam'])
  const hit=run.solve.impacts[0]
  const jack=run.emergency?.lift
  const witnesses=hit?max(hit.time+7.95,!jack&&f?f.first+4.34:0):0
  if(jack){
    const {route,transfer}=run.emergency.patients.find(v=>v.w.route.lift)
    times.push(['Clearance',jack.lift-2.06,'clearance'],['Medics',route.at-3.31,'aid'],
      ['Extraction',transfer.lift-3.61,'extraction'])
  }
  if(hit)times.push(['Witnesses',witnesses,'witness'])
  if(g){
    const after=max(g.rollIn+.45,witnesses+4.18)
    if(!g.beam){
      times.push(['Lifts',after,'jacks'])
      times.push(['Hitch',g.relays[1].meet-2.36,'hook'])
    }else if(!jack&&after<g.push-3.2)times.push(['Survey',after,'jacks'])
    times.push(['Crew',max(g.push-.51,g.beam?after:g.relays[1].reverse+3.29),'hands'])
    times.push([g.beam?'Tractors':'Winches',g.atJack-(g.beam?5.9:.5),'haul'])
    if(g.roll)times.push(['Righting',g.atLevel-.73,'righting'])
    if(!g.beam)times.push(['Unpin',g.relays[3].unpin-3.37,'release'])
    times.push(['Repairs',g.raised+.49,'repair'])
  }else times.push(['Inspection',max(inspect+4,witnesses+4.18),'check'])
  times.push([tow?'Tow out':'Departure',run.leave-6.45,'exit'])
  if(run.service){
    times.push(['Return to bay',run.leave+5.93,'towBack'])
    for(const row of run.service.events)times.push([row.label,row.at+run.leave,row.id])
  }
  return times.sort((a,b)=>a[1]-b[1])
}

export function directed(run,t,cast,aspect,slot,other,stop,scale){
  const r=run.response
  const {site,rig,leak,patches}=r
  const {a,b}=r.sample(t)
  const {axis,right,point}=site
  const port=site.b.p.x<0
  const shots=run.shots
  const chapter=shots.findLast(v=>v[1]<=t)??shots[0]
  const age=t-chapter[1],id=chapter[2]
  const m=1+max(0,1.54-aspect)*.65
  const upper=(ref,v)=>ref.clone().addScaledVector(up,v)
  const look=(at,offset,fov=39,key=id)=>({at:at.clone(),eye:at.clone().addScaledVector(offset,m),fov,key,chapter})
  const side=(x,y,z)=>new V(0,y,0).addScaledVector(right,x).addScaledVector(axis,z)
  if(id==='muster'){
    const shift=run.initial.crossing
    const shot=(x,y,z,dx,dy,dz,k,fov=42)=>{
      const at=shift.point(x,z,y)
      return look(at,shift.point(x+dx,z+dz,y+dy).sub(at),fov,k)
    }
    const start=t-musterStart
    if(start<6.7)return shot(crewDoor,1.27,7.37,3.4,1,6.23,'door')
    if(start<13.25)return shot(crewDoor+6,1.07,9.64,2.6,1.12,8,'east')
    if(start<20.74)return shot(crewDoor,1.26,7.37,-3.16,.86,6.23,'door2')
    if(start<27.1)return shot(crewDoor+1,1.23,7.33,6.42,1.52,5.18,'door3')
    if(start<44)return shot(-6,1.57,7.45,-7,4.1,19,'yard')
    return shot(2,1.3,6,21,2.33,11,'wait')
  }
  const jack=run.emergency?.lift
  if(jack&&(id==='clearance'||id==='aid'||id==='extraction')){
    const {w,landing,route,transfer}=run.emergency.patients.find(v=>v.w.route.lift)
    const offset=(dx,dy,dz)=>new V(dx,dy,dz).applyAxisAngle(up,w.route.yaw)
    const above=upper(w.p,.56)
    if(id==='clearance'){
      if(t<jack.lift+.57)return look(upper(b.p,3.17),offset(-28,12,32),43,'tenders')
      return look(upper(w.p,2.21),offset(-6.32,-.58,9.87),49,'stabilise')
    }
    if(id==='aid'){
      if(t<route.at+4.53)return look(above.lerp(landing,.54),offset(-14,5,-1.24),54,'land')
      if(t<transfer.aid-1.26)return look(above.lerp(landing,.22),offset(-6.7,1.06,4.82),46,'approach')
      return look(above,offset(-4.2,1.22,2.37),43,'aid')
    }
    if(t>transfer.board-2.53)return look(upper(landing,1.26),offset(3.13,1.36,-5.94),45,'doors')
    const pt=cast[8+w.index]??w.p
    return look(upper(pt,.78),offset(-5.56,1.27,3.57),38,'carry')
  }
  if(run.service&&t>=run.leave+5.93){
    const desk=run.service,site=desk.site,u=t-run.leave
    if(u<desk.tow.ready+.8){
      const pose=desk.tow.pose(u)
      return look(pose.p,side(57,24,53),42,'reseat')
    }
    // The camera follows a named person or a real world point on the
    // parked ship. There is no camera-relative version of the machinery.
    const sample=desk.at(u)
    const {tech,height:h,step:op,runner}=sample
    const relief=u>=desk.proof.relief
    const survey=relief?null:tech[0],worker=relief?tech[0]:tech[1],owner=tech[2]
    const s=site.direction
    function place(p,d,fov,tag){
      const at=site.point(...p),off=site.point(...d).sub(site.origin)
      return look(at,off,fov,tag)
    }
    const bank=(p,y,off,tag,fov=39)=>place([p.x,p.y+y,p.z],off,fov,tag)
    const proof=desk.proof,age=u-proof.at
    if(proof.type==='burst'&&age>-.89&&u<proof.relief){
      const call=proof.call
      const block=proof.worker.end
      if(age<2.81){
        const catchUp=ease((age-.16)/1.47)
        return place([-s*(1.74+3.52*catchUp),h*(.94-.43*catchUp),-1.71-4.17*catchUp],
          [-s*2.86,3.11,-15.46],44,'blast')
      }
      if(u>proof.spray+1.41&&u<proof.out+.93){
        return place([s*1.4,site.height,-1.72],[-s*5.69,1.98,-7.87],44,'foamOnFeed')
      }
      if(u>proof.right-3.41)return place([0,4.01,-2.1],[-12.82,3.71,-14.16],45,'rescueLift')
      if(t>=call.route.at-2.81&&t<call.route.at+1.56)return place([block.x,1.92,block.z-5.11],
        [s*11.4,3.52,5.34],46,'medApproach')
      if(t>=call.route.at-2.81&&t<call.route.end){
        if(t>call.transfer.board-4.04)return look(upper(call.landing,1.18),
          site.point(-4.66,1.24,5.96).sub(site.origin),43,'medVan')
        if(t>call.transfer.lift-.41&&worker){
          return bank(worker,1.12,[-4.81,1.4,1.86],'medLift',41)
        }
        return place([block.x,.74,block.z],[4.57,1.26,2.71],43,'medTeam')
      }
      if(u>=proof.spray-5.61&&u<proof.safe){
        return place([s*1.29,site.height,-1.49],[-s*6.55,1.74,-8.77],42,'fireTender')
      }
      if(worker&&age<10.9)return bank(worker,.61,[4.84,1.82,3.36],'medCall',39)
      return place([-s*2.53,2.65,-2.67],[-s*5.67,3.31,-15.62],42,'overturn')
    }
    if(proof.type==='bot'&&u>proof.spray-6.01&&u<proof.safe){
      return place([s*1.73,site.height,-1.28],[-s*6.14,1.34,-7.11],43,'fireTender')
    }
    if(proof.type==='crew'&&age>-.44&&age<13.69){
      return place([.53,site.height,-.07],[-2.31,.56,-1.77],43,'suppression')
    }
    if(desk.robot&&u>=desk.photos[0].at-4.93&&u<desk.surveyEnd+.5){
      const {x,y,z}=photoFlight(desk,u)
      if(sample.photo===desk.photos[1]){
        return place([x*.49,(y+site.height)*.5,(z+.72)*.42],[-s*4.31,1.81,-6.27],42,'drone-profile')
      }
      return place([x,y,z],[s*1.72,.24,2.19],36,'drone-lens')
    }
    if(u<desk.start+1.9||u<desk.plantAt&&!survey){
      return place([0,site.height,0],[-21,5.41,-16.8],43,'struck')
    }
    if(survey&&u<desk.surveyEnd+.45){
      if(!sample.photo&&u<desk.photos[0].at-3.7)return bank(survey,1,[-5.3,1.4,2.8],'arrival',41)
      if(sample.photo===desk.photos[1]){
        return place([survey.x*.52,2.79,(survey.z+.81)*.56],[-s*5.18,1.11,-6.8],43,'shutter')
      }
      return bank(survey,1.3,[s*1.86,.47,2.12],'camera',35)
    }
    if(u<desk.park+1.11)return place([0,2,-.565-28*sample.cart],[-8.41,3.93,-7.05],42,'platform')
    if(runner?.visible&&runner.flying){
      const {dispatch,drop,collect,deliver}=desk.run
      if(u>dispatch+.7&&u<deliver-1.26){
        const p=runner.base.p
        if(Math.abs(u-drop)<5.3||Math.abs(u-collect)<5.3){
          return place([site.shop,1.45,-8.85],[2.74,.78,2.78],38,'counter')
        }
        return place([p.x,p.y-.08,p.z],[-s*3.81,1.77,2.41],39,'porter')
      }
    }
    if(worker&&op){
      if(op.action==='rise'||op.action==='lower'){
        if(u-op.at<2.67)return place([1.12,h+1.14,-.485],[-.65,.52,1.02],39,'lever')
        return place([.74,h+.74,-.45],[-4.55,1.49,-6.76],42,'goingUp')
      }
      if(op.action==='transfer'){
        return place([0,h+1.11,-.39],[2.46,1.3,-.99],37,'give')
      }
      if(op.action==='tablet'||op.action==='pass')return place([0,h+1.29,.18],[2.13,.63,-1.36],42,'tablet')
      if(op.action==='fault')return place([0,h+1.29,.263],[-1.98,.44,-1.35],39,'stress')
      const elapsed=u-op.at
      if(['driver','wrench','probe','braze','vent','purge'].includes(op.action)){
        if(elapsed>3.64&&elapsed<op.duration-3.51){
          return place([-.113,h+1.206,.39],[-1.25,.33,-.79],31,'socket')
        }
        return place([-.13,h+1.15,.04],[-1.86,.91,-1.52],37,'grip')
      }
      return place([.052,h+1.31,.206],[1.91,.42,-1.51],39,'open')
    }
    if(worker){
      if(Math.hypot(worker.x-site.shop,worker.z+6.76)<1.3){
        return place([site.shop,1.33,-7.76],[3.88,.79,2.61],44,'wait')
      }
      if(owner&&Math.hypot(worker.x-owner.x,worker.z-owner.z)<2.17){
        return place([.5*(worker.x+owner.x),1.18,.5*(worker.z+owner.z)],[1.07,.47,3.44],38,'crewBreak')
      }
      if(worker.y>0||Math.abs(worker.z+1)<.72)return bank(worker,.87,[-3.89,1.26,-3.83],'boarding',42)
      return bank(worker,1.09,[4.06,1.17,-3.19],'home')
    }
    return place([0,site.level,0],[-15.71,6.2,-11.8],42,'cleared')
  }
  if(run.solve.failure&&t>=-2.41&&t<run.solve.touch+.357){
    // Track the exposed nacelle into contact. The direction of the
    // tracking camera follows which lift circuit has actually failed.
    const v=run.solve.failure.side
    const at=t<0?incidentPose({...run,age:t},slot,other,stop,scale).active:null
    const q=at?.q??a.q
    const p=at?new V(0,stop.keel,0).applyQuaternion(q).add(new V(at.x-slot.x,at.y,at.z)):a.p
    return look(upper(p,.45),new V(v*48.3,14.41,-36.74).applyAxisAngle(up,Math.PI+run.initial.course),42,'flare')
  }
  if(t<0){
    const pose=incidentPose({...run,age:t},slot,other,stop,scale).active
    const focus=new V(pose.x-slot.x,pose.y,pose.z).add(new V(0,stop.keel,0).applyQuaternion(pose.q))
    // Keep the final descent and the impact in a single tracking shot.
    return look(focus,port?new V(-68,25,12):new V(54,25,-56),39,'touch')
  }
  if(id==='dispatch'&&leak&&t>max(leak.start+.7,r.dispatch.air[0].launch+9.7)&&t<leak.first-1.64){
    const focus=leak.seat.clone().lerp(a.p,.11)
    const wide=t<leak.first-9.8
    const eye=leak.outward.clone().multiplyScalar(wide?28:17).addScaledVector(leak.tangent,wide?-32:12)
    eye.y=wide?15.88:7.6
    return look(focus,eye,43,wide?'burning':'fireline')
  }
  if(id==='dispatch'){
    const flight=r.dispatch.air[0]
    const leg=flight.sample(t)
    if(leg){
      const p=leg.p.clone()
      const {inboard,right}=r.station
      const d=t-flight.launch
      if(d<3.6)return look(p,upper(inboard.clone().multiplyScalar(9.1).addScaledVector(right,4.17),2.47),41,'locker')
      if(d<9.7){
        const bundle=r.dispatch.road.get(20)??r.dispatch.air[1]
        if(bundle&&bundle.launch<t+3){
          const off=inboard.clone().multiplyScalar(34).addScaledVector(right,-19)
          return look(bundle.out.origin,upper(off,8.1),38,'workshop')
        }
      }
      return look(p,upper(right.clone().multiplyScalar(8).addScaledVector(inboard,-9.78),4.51),42,'dispatch')
    }
  }
  if(id==='dispatch'&&leak){
    const bot=leak.position(t)
    return look(bot,upper(r.station.right.clone().multiplyScalar(7.41),2.25),39,'runIn')
  }
  if(id==='touch'||id==='dispatch'){
    const focus=a.p.clone().lerp(b.p,.28*clamp((96-a.p.distanceTo(b.p))/57))
    return look(focus,port?new V(-68,25,12):new V(54,25,-56))
  }
  if(id==='foam'||id==='witness'&&leak&&t>leak.next+2.8&&t<leak.safe){
    const p=leak.seat.clone().lerp(leak.position(t),.31)
    const eye=leak.outward.clone().multiplyScalar(12.6).addScaledVector(leak.tangent,-14.8)
    eye.y=5.11
    return look(p,eye,45,'fire')
  }
  if(id==='witness'){
    const p=cast[5].clone().lerp(cast[6],.5)
    const toward=p.clone().sub(b.p).setY(0).normalize()
    const eye=toward.multiplyScalar(5.51)
    eye.y=.91
    return look(upper(p,1),eye,38)
  }
  if(id==='jacks'){
    const sweep=r.salvage?.sweep[0]
    if(sweep&&(rig.beam||t>rig.rollIn+10)&&t<min(sweep.finish-8,rig.rollIn+15,rig.atJack-5.23)){
      const aim=sweep.sample(t,new V())
      const off=aim.clone().sub(a.p).setY(0).normalize().multiplyScalar(5.32)
      return look(aim,off.setY(2.26),39,'sweep')
    }
    if(rig.beam){
      if(t>rig.push-8.4){
        const at=upper(cast[0],1.08)
        return look(at,side(5.14,1.56,-6.23),44,'runner')
      }
      return look(a.p.clone().lerp(b.p,.44),side(-49,11,43),44,'survey')
    }
    const post=rig.trolley(1,t,a,run.leave)
    const at=upper(post.p,1.02)
    return look(at,side(-6.4,.75,5.91),43,'skates')
  }
  if(id==='hook'||id==='release'){
    const coupling=id==='hook'
    const index=coupling?1:3,s=rig.relays[index]
    const w=rig.wincher(index,t,a,run.leave)
    const eye=point(s.z+rig.motion(t).x+1.48,s.eye,.754)
    if(coupling?t<s.reverse+1.17:t<s.back+1.58){
      const close=coupling?t>s.meet-.64:t>s.unpin-1.9
      if(close)return look(eye,side(-1.96,.63,.41),32,'pin')
      return look(eye.clone().lerp(w.hook,.47),side(-4.32,1.24,1.73),38,'engage')
    }
    if(!coupling)return look(a.p,side(28,7,37),41,'cradle')
    const at=w.tractor.clone().lerp(eye,.3).setY(.85)
    return look(at,side(-15.76,5.23,6.3),47,'reverse')
  }
  if(id==='hands'){
    const at=upper(cast[0],1.03)
    return look(at,side(-5.12,1.53,3.11),42,'walk')
  }
  if(id==='righting'){
    const eye=new V(18,11,-70).applyQuaternion(rig.leveled.q)
    return look(upper(a.p,6.45),eye,45,'righting')
  }
  if(id==='haul'){
    if(rig.roll){
      const motion=(t-rig.atPull)/rig.rope.duration
      const focus=upper(a.p,9.1)
      return motion<.26?look(focus,side(-49,11,28),48,'recover'):
        look(focus,side(35,14,48),46,'clearance')
    }
    if(rig.beam&&t<rig.atPull+1.33){
      return look(upper(a.p,4.28),side(-23,7,27),46,'beam')
    }
    if(!rig.beam&&t<rig.atPull-.61){
      const at=upper(cast[0],1.07)
      return look(at,side(-3.07,.51,-1.18),39,'lines')
    }
    if(!rig.beam&&t<rig.atPull+1.83){
      const w=rig.wincher(1,t,a,run.leave)
      return look(upper(w.tractor,.94),side(-4.52,1.86,-4.3),47,'drum')
    }
    if(!rig.beam&&rig.check.grind.length&&t>rig.atPull+rig.rope.duration*.43&&t<rig.atPull+rig.rope.duration*.71){
      const c=rig.check.grind[0]
      const at=point(c.z+rig.motion(t).x,c.x,.52)
      return look(at,side((c.x<0?-1:1)*9.88,.34,-3.2),42,'sparks')
    }
    if(!rig.beam&&t<rig.atLock+2.51){
      const a=upper(cast[0],1.04)
      if(t<rig.atPull+rig.rope.duration*.39)return look(a,side(-4.71,.75,-1.41),36,'tug')
      const p=point(rig.winch+.85,rig.relays[1].eye,.9)
      return look(a.lerp(p,.56),side(-11.77,3.96,3.14),51,'heavy')
    }
    if(!rig.beam&&t>rig.atLock+2.51){
      const w=rig.wincher(3,t,a,run.leave)
      return look(upper(w.tractor,.83),side(8.95,2.72,7.45),42,'reel')
    }
    const focus=rig.beam?upper(a.p,3.39):a.p.clone().lerp(rig.place,.31)
    return look(focus,side(-42,16,38),46)
  }
  if(id==='repair'){
    const job=[...patches,...rig.jobs].find(j=>t>j.at-1.54&&t<j.finish+1.89)
    if(job){
      const normal=job.normal
      const lift=r.salvage?.heavy.find(h=>h.patch===job)
      const tool=lift?salvagePose(lift,job.at+1.3,0).p:upper(job.point.clone().addScaledVector(normal,3.53),.32)
      const p=job.point.clone().lerp(tool,.44)
      const offset=new V(-normal.z,0,normal.x).multiplyScalar(job.cut?6.67:5.87).addScaledVector(normal,job.cut?7.54:6.96)
      offset.y=job.cut?2.85:1.13-p.y
      return look(p,repairView(run,job,p,offset,m,tool),job.cut?46:39,job)
    }
    if(t>rig.lower){
      const focus=a.p.clone().lerp(b.p,.18)
      return look(focus,side(-41,10,48),42,'safe')
    }
    return look(a.p.clone().lerp(b.p,.5),side(52,31,16),44,'overview')
  }
  if(id==='check'){
    if(age>14)return look(a.p.clone().lerp(b.p,.2),side(-33,13,46),47,'safe')
    return look(point(site.extent*.74,0,4),side(15,6,30),46)
  }
  if(id==='exit'){
    const offset=t-run.leave
    const departure=incidentPose({...run,age:t},slot,other,stop,scale).active
    const at=new V(departure.x-slot.x,departure.y+a.keel+3,departure.z)
    return look(at,side(-46,9,22),43,'lift-out')
  }
  return look(a.p,side(53,16,38),44,'landing')
}
