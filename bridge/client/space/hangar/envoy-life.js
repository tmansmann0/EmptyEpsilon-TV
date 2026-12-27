import * as T from 'three'
import {seedOf} from '../../hangar-traffic.js'
import {movement} from './choreography.js'
import {disposeAssembly} from './assembly.js'
import {quench,scope} from './envoy-life-engines.js'
import {moult,nursery,nurseryHeight,nurseryZ} from './envoy-life-hive.js'
import {handshake,parallax} from './envoy-life-optics.js'

const {cos,sin,PI}=Math
const speciesFor={votive:'kraylor',needle:'exuari',meridian:'arlenian',carapace:'ktlitan',queen:'ktlitan',relay:'ghost'}
const fixtures={votive:quench,needle:scope,meridian:parallax,carapace:moult,queen:nursery,relay:handshake}

// Work on the starboard cooler. The operator returns to the pressure
// panel if the nearer valve has to be cleared a second time.
function cool(p,s,i){
  const monitor=[13,-43.3],valve=[4.43,-31]
  const path=movement(i?[16.72,-50.8,0]:[10.54,-49.66,0])
  if(i)path.hold(1.18).go(16.24,-45.8).until(.168*p,'guide',monitor)
    .until(.291*p,'point',valve).until(.344*p,'scan',valve)
  else path.hold(.78).go(12.95,-46.54).until(.122*p,'repair',monitor)
    .until(.174*p,'inspect',monitor).until(.327*p,'scan',valve)
  if(s.retry){
    if(i)path.hold(1.64,'panic',valve).go(16.41,-48.74,'hurry',1.65)
      .until(.552*p,'guide',monitor).until(.742*p,'point',valve)
    else path.hold(1.62,'inspect',monitor).go(10.34,-46.72).go(10.34,-43.74)
      .until(.573*p,'diag',monitor).go(10.34,-46.72).until(.748*p,'scan',valve)
    path.hold(2.31,'relief',valve)
  }else path.until(.59*p,i?'chat':'negotiate',[i?13:16,-46.37]).hold(2.81,'inspect',monitor)
  return path.back()
}

// Keep the bore technicians in the side aisle until both the cold
// inspections and the hot run are over. Centreline exhaust is off limits.
function diagnose(p,s,i){
  const path=movement(i?[17.3,17.316,-PI/2]:[16.76,11.46,-PI/2])
  const bore=[4.66,9.8]
  if(i)path.hold(1.5).go(10.87,17.231).until(.181*p,'point',bore)
    .until(.302*p,'scan',bore).go(8.61,16.796)
  else path.hold(.531).go(14.886,14.635,'hurry',1.65).go(7.483,14.635,'hurry',1.65)
    .go(6.714,12.48,'hurry',1.65).until(.174*p,'inspect',bore)
    .until(.287*p,'scan',bore).until(.384*p,'point',[-4.66,10.63])
  if(s.retry)path.hold(2.5,i?'help':'diag',bore).until(.557*p,'inspect',bore)
  else path.until(.547*p,i?'chat':'guide',i?[6.71,12.48]:[8.61,14.84])
  if(!i)path.go(7.483,14.635,'hurry',1.65)
  return path.go(i?14.441:14.776,i?17.442:14.635,'hurry',1.65)
    .until(.707*p,'guide',bore).until(.813*p,i?'scan':'inspect',bore)
    .hold(1.812,i?'salute':'relief',bore).back()
}

function tend(p,s,i){
  const sign=i?1:-1
  const station=[2.3*sign,-1.621],larva=[-6.83+4.554*((s.variant+s.load*2)%4),-7]
  const path=movement([3.286*sign,.146,PI])
  path.hold(1.19+i).go(2.295*sign,.041)
    .until(.12*p,'scan',station).until(.202*p,'idle',PI)
    .until(.267*p,i?'point':'inspect',larva)
    .until(.322*p,'guide',station).until(.386*p,'scan',larva)
  if(s.retry)path.hold(2.89,i?'help':'point',larva).until(.491*p,'repair',station)
    .until(.532*p,'inspect',larva)
  else path.until(.437*p,'inspect',larva).until(.498*p,i?'guide':'scan',station)
  return path.until(.576*p,i?'cheer':'relief',larva)
    .until(.623*p,'inspect',larva).until(.69*p,'scan',station)
    .until(.79*p,i?'chat':'negotiate',-sign*PI/2).back()
}

function collect(p,s,i){
  const cage=[22.35,11.47],wing=[16,11]
  const path=movement(i?[25.461,15.06,-PI/2]:[24.848,8.881,-PI/2])
  if(i)path.hold(2.872).go(22.79,14.41).until(.157*p,'inspect',wing)
    .until(.239*p,'guide',wing).until(.354*p,'scan',cage)
  else path.hold(1.266).go(22.98,8.795).until(.169*p,'scan',wing)
    .until(.283*p,'inspect',wing).go(24.614,10.776)
  path.until(.439*p,i?'point':'diag',i?wing:cage).until(.563*p,i?'guide':'inspect',wing)
  if(s.retry){
    path.hold(1.461,'panic',cage).go(i?25.497:26.23,i?15.14:9.271,'hurry',1.65)
      .until(.752*p,i?'point':'guide',[24.5,12.23]).until(.812*p,'relief',cage)
  }else path.until(.693*p,'inspect',cage).until(.768*p,i?'greet':'cheer',cage)
  return path.back()
}

function sight(p,s,i){
  const map=[17.78,40.383],scope=[15.84,43.277]
  const path=movement(i?[21.18,47.42,PI]:[10.947,46.234,PI])
  path.hold(1.2+i).go(i?18.087:13.461,43.81).until(.201*p,i?'guide':'diag',scope)
    .until(.266*p,'scan',map).until(.343*p,i?'point':'inspect',map)
  if(s.retry)path.hold(2.882,i?'help':'scan',scope).until(.49*p,i?'guide':'repair',scope)
  else path.until(.479*p,i?'inspect':'scan',map)
  return path.until(.557*p,'point',map).until(.642*p,'relief',map)
    .until(.749*p,i?'negotiate':'chat',i?-PI/2:PI/2).back()
}

function respond(p,s,i){
  const ghost=[37.96,-14.39]
  const path=movement(i?[42.658,-12.935,-PI/2]:[42.834,-18.057,-PI/2])
  path.hold(2.7+i).go(i?40.591:41.71,i?-12.742:-16.524)
    .until(.153*p,'scan',ghost).until(.247*p,i?'inspect':'greet',ghost)
  if(s.retry)path.hold(1.462,i?'panic':'help',ghost).until(.376*p,i?'point':'diag',ghost)
  else path.until(.372*p,i?'chat':'negotiate',ghost)
  return path.until(.483*p,'inspect',ghost).until(.621*p,i?'negotiate':'chat',i?PI:0)
    .until(.711*p,'guide',ghost).until(.81*p,i?'salute':'greet',ghost)
    .hold(1.561,s.retry?'relief':'inspect',ghost).back()
}
const paths={votive:cool,needle:diagnose,meridian:sight,carapace:collect,queen:tend,relay:respond}

// The third position belongs to the pilot, even when the other watches
// change at the turn boundary. Flight age is measured from the end of
// the ground run, positive on either side of the airborne interval.
function rider(slot,crew,clock,staff,rig,disposed){
  if(!crew.species.includes('exuari'))return
  const seed=seedOf(crew.seed,slot.seed,'pilot',0)
  const id={seed,species:'exuari',faction:crew.faction,form:'full',outfit:'uniform',role:'pilot'}
  const {events}=clock,c=cos(slot.yaw),s=sin(slot.yaw)
  const travel=rig.gear.userData.parts.find(p=>p.name==='lift-car').travel[1]
  const z=rig.gear.userData.access[1],deck=.214
  const home=[17.66,9.21,-.811],aboard=[.044,z,PI/2,deck]
  const inward=movement(home).hold(1.186,'salute',-.811)
    .go(15.671,2.94,'hurry',1.65).go(12.452,z,'hurry',1.65)
    .go(6.542,z,'hurry',1.65).go(1.287,z)
    .go(.865,z,'walk',.88,deck).go(.044,z,'walk',.91,deck)
    .hold(.637,'idle',PI/2).hold(.683)
  const outward=movement(aboard).hold(.386)
    .go(.865,z,'walk',.91,deck).go(1.287,z,'walk',.88)
    .go(6.542,z).go(12.452,z,'hurry',1.65).go(15.671,2.94,'hurry',1.65)
    .go(home[0],home[1]).hold(.611,'idle',home[2])
  const rest=movement(home).hold(3.721,'idle',home[2]).hold(4.477,'inspect',-1.31)
    .hold(2.45,'scan',-1.72).hold(2.239,'idle',home[2])
  const trip=movement(aboard).hold(8)
  let planned=-Infinity
  staff.scheduled({sample(p,t){
    if(disposed())return false
    // Populate a lookahead only on the flight timetable. Re-read the
    // current sample after planning so the next camera sees the same time.
    if(events&&t+inward.at>=planned){
      planned=t+inward.at+clock.period
      clock.read(planned)
    }
    const state=clock.read(t)
    if(state.away){
      const f=state.flight
      if(!f||f.age>2.681)return false
      trip.pose(f.age,p)
      p.y=deck+travel*f.lift
    }else if(events){
      let lo=0,hi=events.length
      while(lo<hi){
        const mid=(lo+hi)>>>1
        if(events[mid].out<t)lo=mid+1
        else hi=mid
      }
      const next=(events[lo]?.out??Infinity)-t
      const last=t-(events[lo-1]?.arrival??-Infinity)
      if(next<=inward.at)inward.pose(inward.at-next,p)
      else if(last<=outward.at)outward.pose(last,p)
      else rest.pose(t%rest.at,p)
    }else {
      // A berth without an active traffic schedule can still check the
      // platform switch during the two idle portions of a maintenance run.
      const local=state.elapsed
      const at=clock.period*.372
      if(local<inward.at)inward.pose(local,p)
      else if(local<at)trip.pose(local-inward.at,p)
      else if(local<at+outward.at)outward.pose(local-at,p)
      else rest.pose(t%rest.at,p)
    }
    const X=p.x,Z=p.z
    p.x=slot.x+X*c+Z*s
    p.z=slot.z+Z*c-X*s
    p.yaw+=slot.yaw
    p.time=p.action==='idle'?t:p.seconds
    if(p.from==='idle')p.fromTime=t
    Object.assign(p,id)
    return p
  }})
}

export function envoyLife({slot,crew,clock,staff,rig}){
  const {model,yaw}=slot,c=cos(yaw),s=sin(yaw),isTender=model==='queen'
  const props=new T.Group()
  props.name='Watch · '+model
  rig.close.add(props)
  const play=fixtures[model](props,rig,clock.period)
  let disposed=false
  if(crew.species.length)for(let i=0;i<2;i++){
    const seed=seedOf(crew.seed,slot.seed,'watch',i)
    const native=speciesFor[model]
    const species=(!i||isTender)&&crew.species.includes(native)?native:crew.species[seed%crew.species.length]
    const id={seed,species,form:'full',faction:crew.faction,outfit:'uniform'}
    let turn,route
    staff.scheduled({sample(p,t){
      if(disposed)return false
      const state=clock.read(t)
      if(turn!==state.turn){
        route=paths[model](clock.period,state,i)
        turn=state.turn
      }
      route.pose(Math.max(0,state.u*clock.period),p)
      const x=p.x,z=p.z+(isTender?nurseryZ(state.u):0)
      p.x=slot.x+x*c+z*s
      p.z=slot.z+z*c-x*s
      if(isTender)p.y+=nurseryHeight(state.u)
      p.yaw+=yaw
      p.time=p.action==='idle'?t:p.seconds
      if(p.from==='idle')p.fromTime=t
      Object.assign(p,id)
      return p
    }})
  }
  if(model==='needle')rider(slot,crew,clock,staff,rig,()=>disposed)
  return {
    update(t,state,ppm){
      if(disposed)return
      props.visible=ppm>=.61
      if(props.visible)play(t,state)
    },
    dispose(){
      if(disposed)return
      disposed=true
      disposeAssembly(props)
    },
  }
}
