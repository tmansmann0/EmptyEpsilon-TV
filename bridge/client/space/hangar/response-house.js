import * as T from 'three'
import {Assembly,paint,glow,steel,voidPanel,dark,black,silver,ice,disposeAssembly} from './assembly.js'
import {responseStation,rampX,rampY,bayCount,pitch,storey,columns,dock,onWatch} from './response-station.js'

import {seedOf} from '../../hangar-traffic.js'
import {createInspector} from './inspector.js'

const navy=paint(0x244056),copper=paint(0xcc6426),rescue=paint(0xa53621)
const white=paint(0xcbc9b6),water=paint(0x428589)
const lamp=glow(0xffad4b,1.27),cool=glow(0xb0ebfb,1.14),red=glow(0xf45534,1.34)
const smoked=paint(0x0d1e2d)
const sides=[-1,1]

// The structure hangs off an existing service shutter. Each lift, beam
// tender and flight crew has its own pocket. Nothing is camera-relative.
export function responseHouse(parent,slot,wake){
  const station=responseStation(slot),root=new T.Group()
  root.name='Emergency workshop · '+(slot.lane===2?'east':'west')
  root.position.copy(station.origin)
  root.position.x+=slot.x;root.position.z+=slot.z
  root.rotation.y=station.yaw
  parent.add(root)
  // Keep the ready pair in pad space. Flight and suppression then move
  // the actual docked models without swapping parents or duplicating them.
  const crew=new T.Group(),standby=new Map()
  crew.name='Response ready room'
  crew.position.set(slot.x,0,slot.z)
  parent.add(crew)
  const cradles=onWatch.map(unit=>({...unit,home:station.home(unit.id,unit.height),idle:false}))
  for(const {name,kind,scale} of cradles){
    const unit=createInspector({kind,seed:seedOf(name,'response'),wake})
    unit.root.scale.setScalar(scale)
    unit.ready.then(model=>model?.traverse(o=>{if(o.isMesh)o.receiveShadow=o.castShadow=true}))
    crew.add(unit.root)
    standby.set(name,unit)
  }
  const b=new Assembly(),shutter=new Assembly()
  const w=pitch*columns,h=storey*4
  b.box(voidPanel,0,h*.5-1,-6.22,w+4,h+8,3.97)
  for(const s of sides){
    const end=s*(w*.5+1.47)
    b.box(dark,end,h*.5,1,3.76,h+6.21,14.05)
    b.box(steel,end,h*.5,8.1,2.03,h+4.2,.44)
    b.box(copper,end,h*.5,8.33,.86,h+1.6,.19)
    b.box(white,end+s*1.41,h*.5,2,.77,h+1.6,7.8)
    for(let k=0;k<4;k++){
      const y=storey*(k+.38)
      b.box(black,end,y,8.48,1.36,3.1,.22)
      b.box(k===0?red:cool,end,y,8.63,.34,2.47,.14)
    }
    b.rod(silver,[end+s*2,-13,-6.36],[end+s*2,.21,5.78],.962,1.32,6)
    b.rod(navy,[end+s*2,h+13,-6.36],[end+s*2,h,5.78],1.13,1.56,6)
  }
  for(let j=0;j<=4;j++){
    const y=j*storey
    b.box(steel,0,y-.68,.96,w,1.34,12.79)
    b.box(black,0,y-.66,7.37,w,.97,.165)
    b.box(silver,0,y-.114,7.37,w,.214,.317)
    if(j===4)break
    for(let c=0;c<columns;c++){
      const id=j*columns+c,x=rampX(id),z=5.63
      const trim=id===dock.fire?rescue:j===3?water:j===2?copper:navy
      b.box(trim,x,y+7.95,z,pitch-.56,.91,1.36)
      b.box(black,x,y+7.91,z+.714,5.61,.47,.158)
      b.box(id===dock.fire?red:cool,x,y+7.85,z+.816,4.94,.115,.045)
      b.box(smoked,x,y+3.92,-3.93,7.2,6.54,.797)
      b.box(steel,x-4.89,y+3.94,1,.98,8.33,10.14)
      b.box(trim,x-4.89,y+3.94,6.26,.76,8.33,.81)
      b.box(trim,x,y-.69,7.51,7.93,.72,.09)
      b.box(black,x,y+.012,.12,6.97,.04,6.94)
      for(const s of sides){
        b.box(steel,x+s*3.3,y+.095,1,.23,.19,8.41)
        b.box(cool,x+s*3.47,y+.128,5.59,.109,.04,3.33)
        b.box(silver,x+s*3.8,y+3.31,-3.29,.25,6.52,.26)
        b.box(lamp,x+s*3.26,y-.66,7.574,.64,.161,.114)
      }
      const seat=cradles.find(craft=>craft.id===id)
      if(seat){
        // Contact the flat belly of each exported model between its arms.
        // The crossbar, pedestal and feed both meet the metal floor.
        const top=seat.height-seat.belly*seat.scale,w=seat.foot
        b.box(steel,x,y+.125,-.36,1.31,.21,1.7)
        b.box(navy,x,y+(top-.08)/2,-.08,.56,top-.30,.55)
        b.box(silver,x,y+top-.136,-.056,w+.4,.158,.54)
        b.box(black,x,y+top-.039,-.026,w,.078,.248)
        b.box(lamp,x,y+top-.13,.218,w*.66,.053,.021)
        b.box(copper,x,y+.17,-2.19,.21,.12,2.61)
      }
      if(id===dock.fire||id===dock.survey||id>=dock.skate&&id<=dock.capstan+1||id===dock.access||id===dock.bench){
        // Twin combs support the fan housings at rest. The carrier
        // translates along them straight out of the stall.
        const rail=y+4.335
        if(!seat)for(const side of sides){
          const at=x+1.52*side
          b.box(steel,at,rail,-1.327,.19,.123,4.07)
          b.box(white,at,rail+.065,-1.385,.12,.023,3.63)
          b.box(copper,at,rail,.713,.196,.15,.284)
          b.box(steel,at,rail-.326,-2.276,.371,.61,1.112)
        }
        for(const s of sides){
          b.box(dark,x+s*3.75,3.85+y,-2,1.06,7.32,2.85)
          b.box(steel,x+s*3.72,4.2+y,-.518,1.02,2.41,.14)
          b.box(white,x+s*3.76,4.2+y,-.331,.47,2.18,.116)
          for(const dy of [-.55,.55])b.box(cool,x+s*3.73,y+4.2+dy,-.207,.33,.071,.134)
        }
      }
      if(id===dock.fire||id>=dock.medic&&id<dock.porter){
        b.box(white,x,y-.69,7.58,1.1,.19,.08)
        b.box(white,x,y-.69,7.59,.19,.663,.09)
      }
      if(c===8)b.box(dark,x+5.13,y+3.94,.53,.53,8.12,10.65)
    }
  }
  // Stiff back and service gallery. The high roof bevel catches light
  // from the original gantry, the dark fascia avoids a flat bright grid.
  b.box(navy,0,h+1.53,.49,w+4.28,3.22,13.4)
  b.box(steel,0,h+2.84,1.19,w+4.38,.745,14.1)
  for(let i=-4;i<=4;i++){
    b.windows(i*10.6,h+1.09,7.25,8.97,12,i<0?cool:ice,.48,1)
    b.box(silver,i*10.6,h+3.25,2,7.12,.64,6.43)
  }
  root.add(b.buildFixed('Rescue lockers',3.4))
  // Sliding shutters retract into recessed lintels. A transparent
  // inspection slot in each leaf keeps the docked equipment visible.
  const leaves=[]
  const y0=7.49
  shutter.box(navy,0,.36,0,9.52,.69,.17)
  shutter.box(steel,0,4.83,0,9.52,5.30,.17)
  shutter.box(silver,0,.7,0,9.52,.087,.192)
  shutter.box(black,0,2.18,0,9.52,.163,.192)
  for(const s of sides){
    shutter.box(navy,s*3.73,1.43,0,2.06,1.53,.16)
    shutter.box(black,s*2.68,1.43,.036,.12,1.54,.15)
    shutter.box(copper,s*4.5,1.83,.031,.51,.47,.18)
  }
  shutter.box(black,0,.26,.111,9.52,.52,.18)
  shutter.box(white,0,.42,.19,9.52,.143,.071)
  for(let i=0;i<4;i++)shutter.box(dark,0,3.64+i*.873,.1,9.52,.098,.06)
  const leaf=shutter.buildFixed('Dock shutter',1.92)
  for(const src of leaf.children){
    const m=new T.InstancedMesh(src.geometry,src.material,bayCount)
    m.name='Dispatch shutters'
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    leaves.push(m);root.add(m)
  }
  const pose=new T.Object3D(),last=new Float32Array(bayCount).fill(-1)
  const open=new Float32Array(bayCount)
  function update(e){
    open.fill(0)
    const plan=e?.response?.dispatch
    for(const slot of cradles){
      if(e?.age>0&&e.age<plan?.finish&&plan.air.some(path=>path.name===slot.name)){
        slot.idle=false
      }else if(!slot.idle){
        const bot=standby.get(slot.name)
        bot.root.position.copy(slot.home)
        bot.root.rotation.set(0,station.yaw,0)
        bot.update(0)
        slot.idle=true
      }
    }
    if(plan){
      const t=e.age
      for(const path of plan.routes){
        const at=t-path.launch,back=path.finish-t
        if(at>=0&&at<8)open[path.id]=path.out.sample(at).open
        else if(back>=0&&back<8)open[path.id]=path.back.sample(back).open
      }
    }
    let changed=false
    for(let i=0;i<bayCount;i++){
      const f=open[i]
      if(f===last[i])continue
      last[i]=f
      changed=true
      pose.position.set(rampX(i),rampY(i)+y0*f,5.06)
      pose.scale.y=Math.max(.001,1-f)
      pose.updateMatrix()
      for(const m of leaves)m.setMatrixAt(i,pose.matrix)
    }
    if(changed)for(const m of leaves)m.instanceMatrix.needsUpdate=true
  }
  update()
  return {root,station,standby,update,dispose(){
    for(const bot of standby.values())bot.dispose()
    crew.removeFromParent()
    disposeAssembly(root)
  }}
}
