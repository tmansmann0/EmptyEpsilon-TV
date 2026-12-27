import {airframe} from './skid-airframes.js'
import {Vector3 as V,Ray,Triangle} from 'three'
import {flightLeg,dock} from './response-station.js'
import {shells} from './skid-shells.js'
import {ease,clamp,mix} from './choreography.js'

const {min,max,sin,cos}=Math

// Project onto an actual triangle on the outboard feed, away from the
// gap between the engine and the steering vane. Keep the chosen port in
// body coordinates even when a wing rolls onto the deck. The cut prisms
// may have carried one section of the casing away with the wreckage.
export function ventAt(solve,side){
  const {model,vents,jet}=airframe(solve)
  const {vertices,faces}=shells[model]
  const tri=new Triangle(),hit=new V()
  const seam=new V()
  let best,margin=-Infinity
  for(const z of vents){
    const ray=new Ray(new V(side*jet[0],12,z),new V(0,-1,0))
    let high=-Infinity,vent,normal
    for(let i=0;i<faces.length;i+=3){
      tri.a.fromArray(vertices,3*faces[i]).multiplyScalar(.01)
      tri.b.fromArray(vertices,3*faces[i+1]).multiplyScalar(.01)
      tri.c.fromArray(vertices,3*faces[i+2]).multiplyScalar(.01)
      if(!ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit)||hit.y<=high)continue
      high=hit.y
      vent=hit.clone()
      normal=tri.getNormal(new V())
      if(normal.y<0)normal.negate()
    }
    if(!vent)continue
    let free=Infinity
    for(const {cut} of solve.parts??[]){
      if(cut?.side!=='a')continue
      seam.subVectors(vent,cut.point).applyQuaternion(cut.inverse)
      free=min(free,max(Math.abs(seam.x)-cut.width,Math.abs(seam.y)-.73*cut.width,Math.abs(seam.z)-.19*cut.width))
    }
    if(free>margin){margin=free;best={vent,normal}}
    if(free>1.18)break
  }
  return best
}

// Damage to the retro circuit or sufficient work dissipated by a belly
// strike can breach one feed. A clean high speed stop is never on fire.
export function fuelLeak(solve){
  if(solve.failure){
    const {side}=solve.failure
    return {...ventAt(solve,side),side,start:.012,end:13.22,blown:true}
  }
  const hits=[...solve.scrapes,...solve.impacts].sort((a,b)=>a.time-b.time)
  let work=0
  for(const h of hits){
    work+=h.lost
    const nozzle=h.time>=solve.cutoff
    if(!nozzle&&work<19e6)continue
    const body=solve.sample(h.time).a
    const local=h.point.clone().sub(body.p).applyQuaternion(body.q.clone().invert())
    const side=nozzle?(solve.brokenNozzle?1:-1):(local.x>0?1:-1)
    const {vent,normal}=ventAt(solve,side)
    const start=h.time+.066,end=start+min(17,6.5+work/3.7e6)
    return {vent,normal,start,end,side}
  }
}

// The pilot can shut the pump down but residual fuel keeps burning.
// The thermal state below only changes as suppressant *arrives*. If the
// feed is still open it can light again between the two passes.
export function containFire(solve,key,station){
  const leak=fuelLeak(solve)
  if(!leak)return
  const rest=solve.sample(solve.duration).a
  const seat=leak.vent.clone().applyQuaternion(rest.q).add(rest.p)
  const outward=new V(leak.side,0,0).applyQuaternion(rest.q).setY(0).normalize()
  const tangent=new V(-outward.z,0,outward.x)
  const flashback=(key&2)===0||solve.brokenNozzle!==undefined
  const alert=leak.start+.38
  // The nearest suppression unit must actually clear its shutter
  // and reach the approach point before beginning the foam run.
  const approach=seat.clone().addScaledVector(outward,36.9).addScaledVector(tangent,17.63)
    .add(new V(0,24.53,0))
  const respond=station?flightLeg(station,dock.fire,approach,{fast:true,height:1.34}).duration:0
  const arrive=max(solve.duration+.98,leak.start+3.87,station?alert+respond+5.79:0)+(key%13)*.021
  const flight=.4,first=arrive+.43
  const next=first+(flashback?4.45:3.18)
  const last=next+(flashback?4.34:2.17)
  const shut=first+(flashback?3.85:.53)
  function pump(t){
    const pulse=(a,b)=>ease((t-a)/.21)*ease((b-t)/.27)
    return pulse(first,first+(flashback?2.55:2.86))+pulse(next,last)
  }
  const frames=[]
  let heat=1,film=0,steam=0,end=0
  const dt=1/60
  for(let i=0;i<=(last+7)*60;i++){
    const t=i*dt,open=1-ease((t-shut)/.8)
    const dose=pump(t-flight)
    film=clamp(film+dt*(.42*dose-.22*film))
    heat=clamp(heat+dt*(open*(1.12-.97*film)*(1-heat)-(.7*dose+.19*(1-open)+.15*film)))
    steam+=(dose*(.53+heat*.8)-steam)*dt*1.78
    const fire=ease((t-leak.start)/.135)*heat
    frames.push({fire,steam,film,open})
    if(fire>.006)end=t
  }
  function at(t){
    const k=min(frames.length-1,max(0,t*60)),i=Math.floor(k)
    const a=frames[i],b=frames[i+1]??a
    return {fire:mix(a.fire,b.fire,k-i),steam:mix(a.steam,b.steam,k-i),film:mix(a.film,b.film,k-i),open:a.open}
  }
  const safe=last+flight+2.29
  const launch=arrive-5.78
  const position=t=>{
    const bank=ease((t-next+2.2)/2.93)
    const fly=1-ease((t-launch)/(arrive-launch))
    const exit=ease((t-safe)/5.9)
    return seat.clone().addScaledVector(outward,5.9+.22*sin(1.53*t)+31*fly+42*exit)
      .addScaledVector(tangent,3.63-6.96*bank+.13*sin(t*1.73)+14*fly-35*exit)
      .add(new V(0,5.53+.32*cos(t*.87)+19*fly+27*exit,0))
  }
  const aim=t=>seat.clone().addScaledVector(outward,.097*sin(t*5.2)).addScaledVector(tangent,.48*sin(4.41*t))
  return {...leak,end,first,launch,arrive,next,shut,last,seat,outward,tangent,position,aim,pump,flight,safe,at,flashback}
}
