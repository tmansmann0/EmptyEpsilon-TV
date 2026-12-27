import * as T from 'three'

const {degToRad:rad,lerp,clamp}=T.MathUtils
const difference=(from,to)=>((to-from)%360+540)%360-180

// The native observer can remain at the last known position while a new
// player ship is chosen. Never fly the camera across the map on reassignment.
export function changedObserver(before,after) {
  const a=before?.player,b=after?.player
  return a?.id!==b?.id || a?.classicModel!==b?.classicModel ||
    (!!before?.classicWaiting && !after?.classicWaiting) || (a?.hull===0 && b?.hull>0)
}

export function liveHull(game) {
  return !game.classicWaiting && !game.player.classicDestroyed && game.player.hull!==0
}

export function viewYaw(game,player=game?.player,target) {
  if (game?.view==='target') {
    target||=game.objects.find(o=>o.id===game.target)
    if (target) return Math.atan2(target.x-player.x,target.y-player.y)*180/Math.PI-player.heading
  }
  return game?.view==='left'?-90:game?.view==='right'?90:game?.view==='rear'?180:0
}

// On losing a lock, the original main screen holds the scene of the last
// contact for three simulation seconds, even as the observer flies past.
export function targetCamera() {
  const last={}
  let until=-Infinity
  return (game,p,target)=>{
    if(!game || game.view!=='target' || !game.classic) {
      until=-Infinity
      return viewYaw(game,p,target)
    }
    if(target) {
      last.x=target.x
      last.y=target.y
      until=game.time+3
    }
    return viewYaw(game,p,game.time<until?last:target)
  }
}

// A packet arrives at a slightly different point within each display frame.
// Advance with the display clock and correct small timing differences slowly.
// Keep just over one 8–10 Hz tick in reserve. Never predict a future pose.
export function flightClock() {
  let shown,latest
  return (tick,elapsed,dt,still)=>{
    if (!tick || still) {
      shown=latest=undefined
      return Infinity
    }
    const expected=elapsed-.135
    const delta=expected-(shown+dt)
    if (latest===undefined || tick.time<latest || Math.abs(delta)>.15) shown=expected
    else shown+=dt*(1+clamp(3*delta,-.15,.15))
    latest=tick.time
    return Math.min(shown,latest)
  }
}

// A crowded, relayed wall can receive several camera positions between
// two fleet packets. Buffer those contacts by one measured snapshot
// interval. Keep the camera and the practical lights on their own clock.
export function fleetClock() {
  let latest,shown,lag=0
  return {
    receive(time) {
      const gap=time-latest
      latest=time
      if(!Number.isFinite(gap)||gap<0||gap>.95) {
        lag=0
        shown=undefined
      } else if(gap>.01) {
        lag=clamp(Math.max(gap-.105,lag-.04),0,.8)
      }
    },
    sample(time,dt) {
      if(!Number.isFinite(time) || latest===undefined) {
        shown=undefined
        return time
      }
      const want=Math.min(time-lag,latest)
      if(shown===undefined || time<shown || time-shown>1)shown=want
      else shown=Math.min(time,latest,shown+dt*(1+clamp(3*(want-shown-dt),-.25,.25)))
      return shown
    }
  }
}

// Keep the preceding interval as well, so an early packet doesn't retire
// a transform that the observer, a beam or a missile is still displaying.
export function track(tick,object,time,gapLimit=.35) {
  const same=tick?.time===time
  const previous=same?tick.previous:tick?.current
  const start=same?tick.start:tick?.time
  const span=time-start
  if (!previous || !(span>0 && span<=gapLimit) ||
      Math.hypot(object.x-previous.x,object.y-previous.y)>Math.max(3,span*(35+Math.abs(object.speed||0)))) {
    return {start:time,time,previous:object,current:object}
  }
  return {start,time,previous,current:object,older:same?tick.older:tick.previous,before:same?tick.before:tick.start}
}

export function sample(tick,time,out) {
  const older=time<tick.start && tick.older
  const a=older||tick.previous, b=older?tick.previous:tick.current
  const start=older?tick.before:tick.start
  const span=(older?tick.start:tick.time)-start
  const k=span>0?clamp((time-start)/span,0,1):1
  out.x=lerp(a.x,b.x,k)
  out.y=lerp(a.y,b.y,k)
  const turn=difference(a.heading||0,b.heading||0)
  out.heading=(a.heading||0)+turn*k
  out.turn=span>0?turn/span:0
  out.speed=lerp(a.speed||0,b.speed||0,k)
  out.vx=span>0?(b.x-a.x)/span:0
  out.vy=span>0?(b.y-a.y)/span:0
  return out
}

export function flightCamera(camera,porthole=false) {
  const target=new T.Vector3(),arm=new T.Vector3()
  let trailing,bank=0,travel
  function reset() {
    travel=undefined
    trailing=undefined
    bank=0
  }
  // Rise above the hull before travelling astern. Reversing the control
  // retraces the same arc without a snap, including during rapid switches.
  function perspective(chase,dt,still) {
    const to=chase?1:0
    if (travel===undefined || still) travel=to
    else if (travel!==to) travel=clamp(travel+(to?1:-1)*dt/.68,0,1)
    return travel
  }
  function update(p,ship,length,pitch,yaw,shake,elapsed,dt,reduced,classicRadius,travelAmount=1,eye,bay=0,sinking=0,height=0) {
    target.set(p.x,0,-p.y)
    let heading=p.heading+yaw
    if (ship) {
      // ViewportMainScreen advances 10% of the angle per draw. Scale to
      // elapsed time and orbit the current ship so warp never outruns it.
      const {smoothstep}=T.MathUtils
      const lift=smoothstep(travelAmount,0,.32)
      const pull=smoothstep(travelAmount,.24,1)
      const inertia=reduced?0:Math.pow(.9,60*dt)*lift
      const lag=trailing===undefined?0:difference(heading,trailing)
      trailing=heading+lag*inertia
      bank=lerp(reduced?0:clamp((p.turn||0)/65,-1,1),bank,inertia)
      ship.position.copy(target)
      ship.rotation.set(0,-rad(p.heading),-.145*bank*(1-bay),'YXZ')
      heading=trailing
      // Keep the original elevated view on classic hulls while leaving
      // the flight plane clear of the top edge of the TV's window.
      const boom=length*Math.max(classicRadius?2.06:1.78,.85+.9/camera.aspect)
      const dist=lerp(boom,clamp(boom,1.87,3.89),bay)
      const elevation=rad(classicRadius?20.5:27)
      const back=lerp(-(classicRadius||0),dist*Math.cos(elevation),pull),angle=rad(heading)
      const rise=lerp(classicRadius?classicRadius*.1:.12,lerp(length*1.16,Math.min(1.65,length*1.16),bay),lift)
      arm.set(-Math.sin(angle)*back,lerp(rise,dist*Math.sin(elevation),pull),Math.cos(angle)*back)
      pitch-=rad(classicRadius?7.5+bay*5:17)*pull
      if(sinking) {
        // The last part of a landing arcs gently to the aft quarter.
        // This keeps the landing gear and the crew concourse in one shot.
        const d=clamp(length*1.17+.362,1.03,3.82)
        const h=Math.min(1.91-height,d*.513)
        const weight=sinking*pull
        heading-=43*weight
        const view=rad(heading)
        const ahead=lerp(back,d,weight)
        arm.set(-Math.sin(view)*ahead,lerp(arm.y,h,weight),Math.cos(view)*ahead)
        pitch=lerp(pitch,-Math.atan2(h,d)-.032,weight)
      }
      camera.position.copy(target).add(arm)
    } else {
      trailing=undefined
      bank=0
      const angle=rad(heading)
      const bow=classicRadius||0
      // WindowScreen looks level with the hull and offsets one original
      // metre in X. ViewportMainScreen raises the eye by a tenth radius.
      const side=porthole && bow
      if (porthole && eye) camera.position.set(eye.x,eye.z,-eye.y)
      else camera.position.set(p.x+Math.sin(angle)*bow+(side?.01:0),side?0:bow?classicRadius*.1:.12,-p.y-Math.cos(angle)*bow)
    }
    camera.rotation.set(pitch+Math.sin(elapsed*59)*.016*shake,-rad(heading),
      Math.sin(elapsed*24)*.01*shake,'YXZ')
    camera.updateMatrixWorld()
  }
  // Flybys can put a large ship or asteroid between the boom and the
  // player. Cull only the obstructing object, never the player or its target.
  const delta=new T.Vector3()
  function obstructs(position,radius) {
    delta.subVectors(position,target)
    const fraction=delta.dot(arm)/arm.lengthSq()
    if (fraction<=0) return false
    return delta.addScaledVector(arm,-Math.min(1,fraction)).lengthSq()<radius*radius
  }
  return {update,obstructs,perspective,reset}
}
