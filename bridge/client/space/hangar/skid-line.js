// A powered hauling winch has a standing wire on its bow drum and
// returning hand tails on the after face. Each tail is on a one-way
// clutch. Taking in a tail can never back-drive the suspended ship.
import {clamp,ease} from './choreography.js'

const {min,max,sin,PI}=Math
export const drumIndex=i=>i%2?3:1

// Keep a worker's stance clear of the windlass and of the next worker.
// Lines exit separate fairleads. A shared clock drives the crew, capstan
// and the glowing load cells, including scrubs to the middle of a pull.
export function linePosition(rig,i){
  const index=drumIndex(i),s=rig.relays[index],side=i<2?-s.sign:s.sign
  const paired=i>=2||i+2<rig.hands
  const socket=paired?side*.43:0
  const offset=paired?side*.86:0
  return {index,side,socket,offset,x:s.eye+offset,z:rig.winch+2.51}
}

export function tailAt(rig,t,i){
  const slot=linePosition(rig,i)
  const {atJack,atPull,atLock,rope}=rig
  const take=rig.parked+.18*i
  const drop=atLock+1.3+.13*i
  const grip=ease((t-take+1.32)/1.21)*ease((drop-t)/.85)
  const active=ease((t-take)/1.06)*ease((drop-.91-t)/.39)
  const u=t-atPull
  // Test the ratchet with three short pulls, then walk the full tail
  // away under load. The grips are retrieved only once released.
  const phase=clamp((t-atJack-.12*i)/(atPull-atJack-.65))*3
  const heave=sin(PI*phase)**2
  const launch=ease((u+1.26)/1.1)
  const force=rig.motion(t)
  const running=launch*ease((atLock+.19-t)/.86)
  const ratio=min(1,11.2/max(.01,rope.length))
  const travel=.54+rope.length*ratio
  const distance=.54*launch+force.x*ratio
  const load=active*(.08+.72*heave+(.39+.52*force.load)*running)
  const stagger=sin(PI*(distance*2.72+i*.47))
  const depth=.546-.204*heave-.109*running-.044*load+.032*running*stagger
  const height=1.049+.099*heave+.046*running-.043*load+.028*running*stagger
  const returnTime=1.15+travel/3.5
  const pay=ease((drop+.42+returnTime-t)/returnTime)
  const z=slot.z+distance
  const gripZ=1.775+pay*(z-depth-rig.winch-1.775)
  const y=1.014+(height-1.014)*pay
  const spread=slot.socket+(slot.offset-slot.socket)*pay
  return {...slot,z,gripZ,y,spread,depth,grip,heave,active,phase,load,travel,distance,
    sag:min(.349,(gripZ-1.56)*.077)*(1-.95*active)}
}
