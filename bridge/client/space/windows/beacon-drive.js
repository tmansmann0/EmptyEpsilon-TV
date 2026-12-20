import { klaxonPeriod } from '../../signal.js'

const speed = 4*Math.PI/klaxonPeriod
const runUp = .56
const maxCoast = 3.2

// The filament cools faster than the bearings run down. A quadratic falloff
// leaves a final dull glow after the bright beam has swept past.
export const afterglow = age => Math.max(0, 1-age/2.3)**2

// An operator can cancel and restart the Alert test while the mission
// clock is stopped. Keep only the lights on the calibration clock until
// the last motor has stopped, without advancing any gameplay or replay.
export function calibrationClock() {
  const clock = {time:0, alertSince:0, coasting:false}
  let lastRed=-Infinity, offset=0
  return (testing, game, dt, reduced) => {
    if (testing) {
      if (clock.coasting) offset = clock.time-game.alertSince
      if (game.alert==='red') lastRed = game.time+offset
      else if (game.time+offset<clock.time) lastRed = -Infinity
      else if (lastRed===clock.time) lastRed = game.alertSince+offset
      clock.coasting = false
      clock.time = game.time+offset
      clock.alertSince = game.alertSince+offset
      return clock
    }
    if (!reduced && game.alert!=='red' && clock.time-lastRed<maxCoast) {
      clock.coasting = true
      clock.time += dt
      clock.alertSince = lastRed
      return clock
    }
    clock.coasting = false
    offset = 0
    lastRed = -Infinity
    return null
  }
}

export function beaconDrive(index) {
  // Starting here, a half-speed average during run-up puts the first
  // forward sweep on the klaxon peak, then two turns per klaxon.
  const rest = (runUp/2-.58)*speed + index*1.04
  const rotor = {phase:rest, drive:0}
  let powered=false, lastTime=-Infinity, lastSince
  let switched, angle, duration, initialSpeed, initialDrive, velocity=0, lastDemand=0

  // Integrate a linear speed ramp analytically. Sampling at a switch
  // (even between frames) gives a new starting angle AND angular speed.
  function sample(time, demand) {
    if (switched == null) return
    const age = Math.max(0,time-switched)
    const ramp = Math.min(duration,age)
    const target = powered ? 1 : 0
    velocity = age>=duration ? target : initialSpeed+(target-initialSpeed)*ramp/duration
    rotor.phase = angle + speed*((initialSpeed+velocity)*.5*ramp + target*(age-ramp))
    rotor.drive = powered
      ? demand + (initialDrive-demand)*Math.max(0,1-age/.18)**2
      : initialDrive*afterglow(age)
  }

  return power => {
    const {beaconTime:time=power.time, alert, alertSince, alarm, bus, reduced, flicker} = power
    const active = alert === 'red'
    const demand = active ? (.75+.25*alarm)*(.28+.72*bus)*flicker(index) : 0
    if (reduced || time+.25 < lastTime) {
      // Drop transient motion on a seek. A new calibration loop can
      // start from the actual parked angle left by the previous loop.
      if (reduced) rotor.phase = -.66+index*1.32
      else if (powered || velocity) rotor.phase = rest
      switched = lastSince = undefined
      powered = false
      velocity = 0
      rotor.drive = reduced ? demand : 0
    }
    if (!reduced && (powered !== active || (active && lastSince !== alertSince))) {
      const at = alertSince != null && alertSince !== lastSince ? Math.min(time,alertSince) : time
      sample(at,lastDemand)
      angle = rotor.phase
      initialSpeed = velocity
      initialDrive = rotor.drive
      switched = at
      powered = active
      // Slightly different drag for each bearing and cutoff, repeatable
      // across receivers. A partly spun-up rotor stops correspondingly sooner.
      duration = active ? runUp*(1-velocity) :
        velocity*(maxCoast-.32+.32*Math.sin(at*2.37+index*2.1))
    }
    if (!reduced) sample(time,demand)
    lastDemand = demand
    lastTime = time
    lastSince = alertSince
    return rotor
  }
}
