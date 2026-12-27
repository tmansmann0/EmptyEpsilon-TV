import { hangars } from '../../hangars.js'
import { seedOf,serviceTrack,serviceX,serviceStop } from '../../hangar-traffic.js'
import { clamp,ease } from './choreography.js'
import { approachSolution,locker,reaction,recoverySeconds } from './approach-dynamics.js'
export { locker }

const {floor,sqrt,PI,max,min}=Math
export const gate=(time,start,end)=>ease((time-start)/(end-start))
export const band=(time,a,b,c,d)=>gate(time,a,b)-gate(time,c,d)
export const watchLength=540
export const bumperX=9.685
export const padBank={z:2.431,pitch:.249,halfWidth:.1145,stroke:.038}

// Actual native vertices in metres after the same scaling as serviceTrack.
// Each row gives the two wingtip offsets (-X y,z then +X y,z), followed
// by a roof attachment. Inbound yaw is 180 degrees at first contact.
const hornet=[14.0888,-.3384,11.6634,-1.2035,11.6634,-3.896,5.5354,-1.8936]
const sockets={
  dark_fighter_6:[86.6679,-8.6412,-13.5738,-8.6412,-13.5738,24.9692,19.6394,28.7001],
  small_frigate_3:[91.0406,28.0247,33.708,28.0247,40.9732,-88.9169,29.2508,39.2451],
  LindwurmFighterYellow:[16.9043,.6847,26.2281,-.563,26.2281,-9.4945,5.9132,26.2281],
  WespeScoutYellow:hornet,WespeScoutRed:hornet,
  AdlerLongRangeScoutGreen:[16.7895,8.5866,25.565,8.5866,25.565,-7.3112,10.1011,34.3965],
  transport_1_1:[109.1746,3.3488,22.9261,3.3488,25.9318,0,52.8628,5.7927],
  transport_2_1:[88.3961,-34.3295,16.4705,27.0592,16.4705,-1.9226,57.5836,-116.2808],
  transport_4_1:[96.8664,1.1249,94.3518,1.1249,94.3518,-54.2972,58.8147,40.988],
  AtlasHeavyFighterRed:[66.4064,4.9271,-10.8273,4.9271,-10.8273,-31.7283,28.1677,83.1532],
  HeavyCorvetteYellow:[49.5118,11.5938,7.6596,11.5938,7.6596,-18.6141,26.9051,24.8929],
}

function arrival(style,ship,sign,kind,key,crossing){
  const scale=hangars[style].scale,k=.01/scale
  const stop=serviceStop(sign)
  const row=sockets[ship.classicModel],j=sign>0?1:3
  const tip=[-sign*row[0]*k,row[j]*k,row[j+1]*k]
  const inner=[sign*row[0]*k,row[4-j]*k,row[5-j]*k]
  const roof=row.slice(5).map(v=>v*k)
  const ferryTip=[-sign*19.575*k,9.836*k,18.877*k]
  const catchOnly=kind==='catch',graze=kind==='graze'
  const unit=name=>seedOf(key,'cargo guidance',name)/4294967296
  const freight=unit('payload'),delay=unit('restart')
  // Aim a glancing strike at the face of a segment, clear of the gaps.
  const rib=2.197+.391*unit('rib')
  const pad=padBank.z+Math.round((rib-padBank.z)/padBank.pitch)*padBank.pitch
  const zFace=pad+min(.098,max(-.098,rib-pad))
  const contact=graze?[sign*9.03,.71+.11*unit('level'),2.547+.154*unit('rib')]:
    [sign*bumperX,.456+.412*unit('level'),zFace]
  const x=catchOnly?serviceX+.095+.083*unit('drift'):sign*(contact[0]+tip[0])
  const y=catchOnly?-.137-.142*unit('sink'):contact[1]-tip[1]
  const z=catchOnly?2.537+.36*unit('run'):contact[2]+tip[2]
  // The existing service track sets the speed while crossing the field.
  // Solve for the time the remaining braking burn will reach the tangent.
  const speed=2*sqrt(stop*(stop+19))/6.7
  const residual=(catchOnly?112+43*unit('idle'):63+34*unit('idle'))*k
  const hit=2*z/(speed+residual)
  // Establish a lateral slip while still on the final leg of the
  // inbound dogleg, after the warp flare. This avoids a last-instant
  // sideways lunge from the centre of the service track.
  const lead=(graze?.77:sign>0?1.57:1.19)+.22*unit('fault')
  const side=catchOnly?.04+.37*unit('jet'):graze?3.84+1.17*unit('jet'):15+10*unit('jet')
  const climb=catchOnly?-22+7*unit('trim'):graze?-7-7*unit('trim'):-13+26*unit('trim')
  const ferryIn=4.91+1.392*unit('pilot'),ferryClimb=1.93+1.71*unit('altitude')
  const ferrySpeed=38+29*unit('power')
  return {model:ship.classicModel,radius:ship.radius,sign,kind,key,k,stop,tip,inner,roof,ferryTip,
    contact,x,y,z,hit,lead,speed,residual,side,climb,freight,delay,ferrySpeed,ferryIn,ferryClimb,
    crossing,impact:crossing+hit,begin:crossing-6,end:crossing+14.4}
}

// A service slot remains the owner of the whole pass. Never reschedule
// either rail, lend a playable berth, or consume the simulation RNG.
// About one third of nine-minute watches nominate one arrival. A short
// turnaround or unsuitable hull can only reduce this rate.
export function incidentPlan(style,traffic){
  if(traffic?.mode!=='transit')return null
  const tracks=[-1,1].map(sign=>serviceTrack(style,traffic,sign))
  function inbound(side,kind,start,end,step,minCrossing=-Infinity){
    const track=tracks[side]
    for(let t=start;t<end;t+=step){
      const p=track(t)
      if(!p||p.outbound||p.crossing===undefined||!sockets[p.classicModel])continue
      if(kind==='graze'&&p.radius>.31)continue
      const crossing=t-p.crossing
      if(crossing<minCrossing)continue
      const parked=track(crossing+14.42)
      if(parked?.secured===1&&parked.classicModel===p.classicModel)return {p,crossing}
    }
  }
  const window=index=>{
    if(index<0)return null
    const key=seedOf(traffic.seed,'outer approach',index)
    if(key%100>=34)return null
    const side=(key>>>8)&1,sign=side?1:-1
    const roll=(key>>>11)%10
    const kind=roll<5?'catch':roll<8?'strike':'graze'
    const watch=traffic.at+index*watchLength
    const start=watch+21+(key>>>16)%298
    const pass=inbound(side,kind,start,watch+watchLength-26,8)
    return pass?arrival(style,pass.p,sign,kind,key,pass.crossing):null
  }
  // The dispatcher nominates an actual arriving flight. Skip time already
  // reserved by a normal emergency, even when it is on the opposite rail.
  function next(kind,earliest){
    let best
    for(let side=0;side<2;side++){
      const end=earliest+600
      for(let start=earliest;start<end;){
        const pass=inbound(side,kind,start,end,2,start)
        if(!pass)break
        const at=pass.crossing
        if(best&&at>=best.at)break
        const organic=window(floor((at-traffic.at)/watchLength))
        if(!organic||at+15<organic.begin||at-6>organic.end){
          best={sign:side?1:-1,at}
          break
        }
        start=organic.end+7
      }
    }
    return best
  }
  let last,candidate,directed
  return {window,next,at(time){
    const cue=traffic.events?.find(e=>e.sign&&time>=e.at-6&&time<e.at+14.4)
    if(cue){
      if(directed?.crossing!==cue.at||directed?.key!==cue.key){
        const p=tracks[cue.sign>0?1:0](cue.at)
        if(p&&sockets[p.classicModel])directed=arrival(style,p,cue.sign,cue.kind,cue.key,cue.at)
      }
      if(directed?.crossing===cue.at)return directed
    }
    const index=floor((time-traffic.at)/watchLength)
    if(last!==index){
      candidate=window(index)
      last=index
    }
    return candidate&&time>=candidate.begin&&time<candidate.end?candidate:null
  }}
}

// Minimum-jerk guidance between two states, carrying velocity through
// each boundary. Position, velocity and acceleration come from the same
// integrated command. The impact solver has no terminal pose constraint.
function flight(p,v,target,speed,seconds,duration){
  const u=clamp(seconds/duration)
  const d=target-p-duration*v,dv=speed-v
  const displacement=p+v*duration*u+d*u**3*(10-15*u+6*u*u)+dv*duration*u**3*(-4+7*u-3*u*u)
  const velocity=v+30*d/duration*u*u*(1-u)**2+dv*u*u*(-12+28*u-15*u*u)
  const acceleration=60*d/duration**2*u*(1-u)*(1-2*u)+dv/duration*u*(-24+84*u-60*u*u)
  return {p:displacement,v:velocity,a:acceleration}
}
const degrees=180/PI
function approaching(e,t,ship){
  const {hit,sign:s,k}=e
  // The bad lateral trim starts just before the pressure field. A bank
  // into the slip bleeds off as the ship levels with its real wingtip.
  const u=t+e.lead,T=hit+e.lead
  const side=flight(0,0,e.x-serviceX,e.side*k,u,T)
  const climb=flight(0,0,e.y,e.climb*k,u,T)
  const bank=side.v-e.side*k*ease(u/T),lift=climb.v-e.climb*k*ease(u/T)
  const speed=e.speed+(e.residual-e.speed)*max(0,t)/hit
  const crab=s*degrees*Math.atan2(bank,speed)*.43
  const flare=1-gate(t,-.192,hit*.76)
  return {...ship,x:ship.x+s*side.p,y:(ship.y??0)+climb.p,
    depth:t<0?ship.depth:t*(e.speed+.5*(e.residual-e.speed)*t/hit),
    yaw:ship.yaw-crab,roll:(ship.roll??0)-s*min(8,bank*7.12),pitch:(ship.pitch??0)+lift*4.175,
    thrust:clamp(ship.thrust*flare),secured:0}
}

function incoming(e,t,a,ship,main){
  if(!ship||ship.classicModel!==e.model||ship.outbound||t< -e.lead||t>=14)return ship
  if(a<0)return approaching(e,t,ship)
  const {k,sign:s}=e
  const rejoin=e.hit+recoverySeconds,run=t-rejoin
  const {x,y,z,vx,vy,vz,pitch,yaw,roll,wx,wy,wz,az}=main
  const finish=10.66+.614*e.delay
  const steer=flight(0,0,161*s,0,t-8.951,4.041)
  const coast=run>0
  const line=(i,v,end)=>flight(i*k,v*k,end,0,run,8.893-rejoin).p
  const trim=(i,v)=>coast?flight(i,v,0,0,run,8.893-rejoin).p:i
  const depth=flight(z*k,vz*k,e.stop,0,run,finish-rejoin)
  const force=coast?depth.a/k:az
  return {...ship,x:coast?line(x,vx,s*serviceX):x*k,y:coast?line(y,vy,0):y*k,depth:depth.p,
    yaw:180+steer.p-degrees*trim(yaw,wy),roll:-degrees*trim(roll,wz),pitch:-degrees*trim(pitch,wx),
    thrust:clamp(force/194),crossing:t,secured:gate(t,11.617,14),flare:0,stretch:1}
}

function tender(e,t,a,other){
  const {k,sign:s,contact,ferryTip}=e
  const open=band(t,-5.18,-4.43,11.81,12.58)
  const slide=band(t,-4.28,-2.16,9.658,11.56)
  const berth=locker.x+(8.92-locker.x)*slide
  if(t< -2.12||t>=9.53)return {x:s*berth,y:locker.y,depth:locker.z,yaw:0,pitch:0,roll:0,open,
    reaction:0,thrust:.061*slide,alarm:0}
  if(a<0){
    const inbound=(v,end,speed,start)=>flight(v,0,end,speed*k,t-start,e.hit-start)
    const z=inbound(locker.z,contact[2]-ferryTip[2],-e.ferrySpeed,-2.12)
    const x=inbound(8.92,s*(contact[0]-ferryTip[0]),-e.ferryIn,-.864)
    const y=inbound(locker.y,contact[1]-ferryTip[1],e.ferryClimb,-.864)
    return {x:s*x.p,y:y.p,depth:z.p,yaw:0,pitch:0,roll:0,open,reaction:0,
      thrust:clamp(.061-z.a/(k*293)),alarm:0}
  }
  const {x,y,z,vx,vy,vz,pitch,yaw,roll,wx,wy,wz,control,power,az}=other
  const start=e.hit+recoverySeconds,u=t-start
  const steer=(v,rate,end,stop)=>u<=0?v:flight(v,rate,end,0,u,stop-start).p
  const trim=(v,rate)=>steer(v,rate,0,7.43)
  const zTurn=flight(z*k,vz*k,locker.z,0,u,9.478-start)
  return {x:steer(x*k,vx*k,s*8.92,7.51),y:steer(y*k,vy*k,locker.y,7.51),depth:zTurn.p,
    roll:trim(roll,wz),yaw:trim(yaw,wy),pitch:trim(pitch,wx),open,
    thrust:clamp(.061-(u>0?zTurn.a/k:az)/236),
    reaction:clamp(control+power*.49)*(1-gate(u,0,.33)),alarm:.167*band(a,.121,.427,1.522,2.57)}
}

export function incidentState(e,time,base){
  const t=time-e.crossing,a=time-e.impact
  const f=approachSolution(e),r=reaction(f,a)
  const ship=incoming(e,t,a,base,r.main)
  const ferry=e.kind==='graze'?tender(e,t,a,r.other):null
  const assist=(1-gate(a,recoverySeconds,recoverySeconds+.38))*gate(a,0,.107)
  const jets=clamp(r.main.control+.33*r.main.power)*assist
  // The arrestor is fitted only to the missed-burn outcome. The other
  // vessels carry the hold load with their own attitude jets.
  const line=e.kind==='catch'?clamp(r.tension/(f.cap*f.mass)):0
  const tractor=e.kind==='catch'?max(line,band(a,-.056,-.003,.004,.083)):0
  const wing=e.kind==='graze'
  const shock=f.heat?clamp((r.work+r.heat)/(.31*(f.work+f.heat)))*
    (1-gate(a,f.contactEnd+.043,f.contactEnd+(wing?.17:.26))):0
  return {e,t,a,ship,ferry,tractor,hold:max(jets,tractor),shock,jets,trace:f.rub,
    alert:.207*band(a,.029,.143,.797,1.78),physical:r}
}
