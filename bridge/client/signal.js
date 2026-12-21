// The main screen and the repeaters at Comms share the sensor feed. Using
// mission time keeps fading, interference and recovery in sync across stations.
export const klaxonPeriod=1.96
const clamped=x=>Math.min(1,Math.max(0,x))
const pulse=(age,center,width)=>Math.exp(-(((age-center)/width)**2))
function noise(x) {
  const n=Math.sin(x*527.43+75.2)*137.13
  return n-Math.floor(n)
}

// Only the remote camera breaks up when its ship is hit. Leave Epsilon's
// own deck, alert and power indicators attached to its own simulation.
export function remoteImpact(game,time=game.time,reduced=false) {
  const channel=game.hail, impact=channel?.impact
  if (!channel?.onScreen || channel.ringing || channel.id!==impact?.to.id) return null
  const age=time-impact.time
  if (age<0 || age>=8) return null
  const dx=impact.from.x-impact.to.x, dy=impact.from.y-impact.to.y
  const heading=(impact.heading || 0)*Math.PI/180
  const lateral=dx*Math.cos(heading)-dy*Math.sin(heading)
  const side=Math.abs(lateral)<.001 ? (impact.id%2 ? 1 : -1) : Math.sign(lateral)
  const shield=!impact.hullDamage && impact.absorbed>0
  const base=impact.weapon==='torpedo' ? .68 : .16
  const strength=clamped(base+(impact.hullDamage+.48*impact.absorbed)/32)
  return {id:impact.id,age,side,shield,strength,reduced}
}

export function reception(state,impact) {
  if (!impact || impact.reduced || impact.age>1.8) return state
  const {age,strength}=impact
  const interruption=strength*(pulse(age,.067,.05)+.51*pulse(age,.365,.046)+.19*pulse(age,.665,.071))
  const lostSync=strength*Math.exp(-age*2.85)
  return {...state,stress:clamped(state.stress+.88*lostSync+.82*interruption),
    fault:clamped(state.fault+.54*lostSync),
    brightness:state.brightness*(1-.91*interruption)}
}

export function signalState(game,time,reduced=false) {
  const p=game.player
  const e=game.events.findLast(e=>e.type==='impact' && e.to.id===(p.id??'player'))
  const age=e?Math.max(0,time-e.time):Infinity
  let hit=0, kick=0, dip=0, side=0
  if (age<1.4 && !reduced) {
    const dx=e.from.x-e.to.x,dy=e.from.y-e.to.y
    const a=(e.heading??p.heading)*Math.PI/180
    side=(dx*Math.cos(a)-dy*Math.sin(a))/Math.max(.01,Math.hypot(dx,dy))
    const weight=.22+.78*clamped((e.hullDamage+e.absorbed*.42)/14)
    hit=weight*Math.exp(-age*5.6)
    kick=weight*Math.sin(age*26)*Math.exp(-age*7.2)
    dip=weight*(.9*pulse(age,.19,.082)+.44*pulse(age,.435,.058)+.24*pulse(age,.74,.16))
  }

  // Sensor power and damage affect feed voltage, as do low reserves.
  const sensor=p.systems.sensors
  const supply=clamped(sensor.power*.01*sensor.health*.01)
  const reserve=clamped(p.energy/35)
  const voltage=Math.sqrt(supply*reserve)
  const damage=clamped((94-p.hull)/80)
  const fault=clamped(.72*damage**1.45+.88*(1-voltage))
  // Irregular groups of dropped fields. Avoid continuous, full-screen flashes.
  const slot=Math.floor(time/1.67)
  const dropout=reduced ? 0 : fault*pulse(time-slot*1.67,.24+noise(slot)*1.05,.09+.13*fault)
  const stress=clamped(.93*hit+.81*dip+.84*dropout)
  const brightness=(.41+.59*voltage)*(1-.18*damage)*(1-.41*dip-.23*dropout)
  const bus=(.36+.64*voltage)*(1-.19*damage)*(1-dip)*(1-.72*dropout)
  const flicker=offset=>{
    if (reduced) return 1
    const interruption=noise(Math.floor(time*9+offset*.7)+offset*51)
    return 1-clamped(fault*.43+stress*1.16)*interruption**2
  }
  return {hit,kick,dip,side,shield:!!e?.absorbed && !e.hullDamage,voltage,fault,
    brightness,stress,bus,flicker}
}
