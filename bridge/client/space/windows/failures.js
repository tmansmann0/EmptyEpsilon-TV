import * as T from 'three'
import {buildPanel,buildSeam} from './panel.js'
import {sparking} from './sparks.js'
import {densityNoise,buildPlume} from './plume.js'
import {panelState} from './state.js'
import {buildJet} from './steam-jet.js'
import {panelRepairTime} from '../../damage-zones.js'

const saturate=x=>Math.max(0,Math.min(1,x))
function hinge(age) {
  if(!Number.isFinite(age)||age>1.15)return 1
  const t=Math.max(0,age-.048)
  return Math.min(1.12,1-Math.exp(-5.8*t)*(Math.cos(10*t)+.58*Math.sin(10*t)))
}
const pulse=(a,center,width)=>Math.exp(-(((a-center)/width)**2))

// Use mission time for every step. A receiver arriving half way through
// a repair should see exactly the same door angle and cable position.
export function bayMotion(state,reduced,leaveOpen=false) {
  const {smoothstep}=T.MathUtils
  if(!state)return {open:0,cooling:1,reconnect:1,projectionFade:0}
  const {elapsed:t,age,openAge=age}=state
  if(state.repaired || (reduced && t!=null)){
    const open=leaveOpen?1:0
    return {open,cooling:1,reconnect:1,projectionFade:open}
  }
  const swing=reduced?1:hinge(leaveOpen?openAge:age)
  if(t==null)return {open:swing,cooling:0,reconnect:0,projectionFade:1}
  const settle=t>2.25 ? .041*Math.sin((t-2.25)*19)*Math.exp(-8.5*(t-2.25)):0
  return {
    open:leaveOpen?swing:saturate(swing*(1-smoothstep(t,1.5,2.25))+Math.abs(settle)),
    cooling:smoothstep(t,0,.62),
    reconnect:smoothstep(t,.4,1.4),
    projectionFade:leaveOpen?1:1-smoothstep(t,2.67,panelRepairTime)
  }
}

// The original meshes pivot at the hinge. For a sheared keeper move the
// centre of mass along a ballistic arc and rotate the cover about that
// centre. Only layouts that refit covers get a replacement on repair.
function coverFlight(door,index) {
  const pin=door.position.clone(),arm=new T.Vector3(pin.x,pin.y,0)
  const sign=index%2?-1:1
  return (eject,state,reduced,leaveOpen)=>{
    door.position.copy(pin)
    door.visible=true
    if(!eject || !state)return
    if(state.repaired){
      door.visible=!leaveOpen
      return
    }
    const age=leaveOpen?(state.openAge??state.age):state.age
    const elapsed=leaveOpen?null:state.elapsed
    if(reduced){
      door.visible=elapsed!=null
      return
    }
    if(elapsed!=null && elapsed>=1.05) {
      const arrive=T.MathUtils.smoothstep(elapsed,1.05,1.51)
      door.position.y-=(1-arrive)*.61
      door.position.z-=(1-arrive)*.91
      return
    }
    const t=Math.max(0,age-.041)
    if(t>1.62){
      door.visible=false
      return
    }
    door.rotation.set(4.53*t,sign*1.21*t,sign*.52*t,'ZXY')
    door.position.copy(arm).applyQuaternion(door.quaternion)
    door.position.x+=sign*.61*t
    door.position.y+=.36*t-5.67*t*t
    door.position.z+=pin.z+2.94*t
  }
}

export function buildFailures({mode,panels,width,height,quality}) {
  const group=new T.Group()
  if(mode==='view')return {group,update(){}}
  const low=quality==='low'
  const sparks=sparking(low)
  const noise=densityNoise()
  const arcColor=new T.Color(0xa2e6ff)
  const bays=panels.map((spec,i)=>{
    const hardware=buildPanel(spec,i,quality)
    const seam=mode==='wall'?null:buildSeam(spec)
    const plume=spec.kind==='pipes'?buildJet(noise,low,i):spec.kind==='junction'?null:buildPlume(noise,low,i)
    const light=new T.PointLight(0xff7018,0,4.4,2)
    light.position.set(spec.x,spec.y+.14,1.08)
    group.add(hardware.group,light)
    if(seam)group.add(seam.group)
    if(plume)group.add(plume.box)
    return {hardware,plume,light,seam,fly:coverFlight(hardware.door,i)}
  })
  const vent=buildPlume(noise,low,4)
  group.add(vent.box,sparks.mesh)
  function arrange(layout){
    panels=layout
    for(const [i,{hardware,seam}] of bays.entries()){
      const {x,y,w,h,kind}=panels[i]
      hardware.group.position.set(x,y,.14)
      hardware.group.scale.set(w/(kind==='junction'?1.2:2.4),h,h)
      if(seam){
        seam.group.position.set(x,y,.14+.54*h)
        seam.group.scale.copy(hardware.group.scale)
      }
    }
  }
  function update(config,local,{time,bus,alarm,reduced}) {
    const {impacts,previewLevel=1}=local
    const spit=config.sparks&&!reduced
    const leaveOpen=mode!=='wall' && config.panelRepair!=='refit'
    let ventHit
    for (const {event,x,age} of impacts) {
      if(!event.hullDamage)continue
      ventHit={x,age}
      if(spit && event.hullDamage>=3) {
        const origin=(x-.5)*width*.92
        const count=Math.min(90,15+event.hullDamage*3.5)
        sparks.burst(event.id,origin,height*.5+.06,age,count,true)
        if(event.hullDamage>11)sparks.burst(event.id+311,origin+.36,height*.5+.06,age-.39,count*.34,true)
      }
    }
    let venting=false
    for(const [i,bay] of bays.entries()){
      const {hardware,plume,light,seam,fly}=bay
      const {x,y,w,h,kind,stage,eject}=panels[i]
      const state=panelState(local,i,bays.length,stage,time)
      const {damage=0,age=0,sinceHit=Infinity,id=0}=state||{}
      const motion=bayMotion(state,reduced,leaveOpen)
      const {cooling,reconnect,projectionFade}=motion
      const open=mode==='wall'?motion.open*previewLevel:motion.open
      const repairing=state?.elapsed!=null || state?.repaired
      seam?.set(!leaveOpen && repairing?(1-projectionFade)*config.seam/100*previewLevel:0)
      hardware.group.visible=mode==='wall'||projectionFade*previewLevel>0
      if(hardware.group.visible){
        // Keep the repaired metal and steady indicators visible. Fade the
        // work light after the splice and valve have finished moving.
        const settled=state?.repaired || (reduced && repairing) ? 1 :
          T.MathUtils.smoothstep(state?.elapsed??0,1.25,2.55)
        const level=leaveOpen?T.MathUtils.lerp(1,config.repairedBrightness/100,settled):projectionFade
        const reveal=local.calibrationAge!=null && !reduced && state && !repairing ?
          T.MathUtils.smoothstep(state.openAge??age,0,.14):1
        hardware.door.rotation.set(0,0,0)
        hardware.update({time,reduced,open,age,damage:leaveOpen?damage*(1-reconnect):damage,bus,reconnect,
          projectionFade:mode==='wall'?1:level*previewLevel*reveal})
        fly(eject,state,reduced,leaveOpen)
      }
      const release=saturate(open*1.38-.35)*previewLevel
      light.intensity=0
      if(!release || (repairing && reconnect===1)){
        if(plume)plume.box.visible=false
        continue
      }
      if(kind==='pipes'){
        // The wheel isolates this line before the collar slides over it.
        const pressure=config.steam?release*(1-T.MathUtils.smoothstep(reconnect,.03,.36)):0
        plume.update(x,y,w,h,time,sinceHit,pressure,alarm,reduced)
        venting=true
        continue
      }
      const junction=kind==='junction'
      // Only the high-current breaker sustains a fire. A small relay
      // showers sparks from the gap between its torn copper strands.
      const surge=reduced?.28:Math.exp(-Math.max(0,sinceHit-.8)*.58)
      const ventingOff=repairing && !reduced?pulse(state.elapsed,.48,.33):0
      const steam=!junction&&config.steam?release*((.21+.79*surge)*(1-cooling)+.67*ventingOff):0
      const fire=!junction&&config.fire?release*saturate((damage-2)/10)*(.65+.35*surge)*(1-cooling):0
      const cycle=(sinceHit+i*.91)%(junction?1.96:3.2)
      const arc=spit&&!repairing?pulse(sinceHit,.24,.084)+.56*pulse(cycle,.115,.053)
        +(junction?.78*pulse(cycle,.3,.076)+.38*pulse(cycle,.49,.041):0):0
      const heat=reduced?.87:.81+.09*Math.sin(time*11.7+i)+.1*Math.sin(time*18.1)
      const clock=reduced?3:time
      const sway=.129*Math.sin(3.1*clock+5.17*i-1.2)+.126*Math.sin(5.17*i+1.12)
      light.position.set(x+sway*fire*.51,y+h*(.12+.17*fire*heat),.14+h*.84)
      light.color.setHex(i===0?0xff781b:i===1?0xff6316:0xff5913)
      if(junction)light.color.copy(arcColor)
      else if(arc>.12)light.color.lerp(arcColor,saturate(arc))
      light.intensity=(fire*heat*1.69+arc*release*1.82)*h*h
      if(spit && !repairing) {
        if(junction)sparks.arc(id,x,y,w,h,time,arc*release)
        sparks.burst(id*17+i,x,y+(junction?0:.07),sinceHit-.14,63)
        sparks.burst(id*41+i,x+.08,y,cycle,14)
      }
      if(steam>0 && sinceHit<1.8)venting=true
      plume?.update(x,y,Math.min(w,2.2),h*(1.94+surge*1.04),clock,steam,fire,alarm,h)
    }
    if(config.steam && ventHit && !venting && !reduced && (!bays.length||config.panelLayout==='row')) {
      const {x,age}=ventHit
      vent.update((x-.5)*width*.86,-height*.5,1.75,2.62,time,
        previewLevel*T.MathUtils.smoothstep(age,0,.12)*(1-T.MathUtils.smoothstep(age,.48,2.33)),0,alarm)
    } else vent.box.visible=false
    sparks.flush(previewLevel)
  }
  return {group,update,arrange}
}
