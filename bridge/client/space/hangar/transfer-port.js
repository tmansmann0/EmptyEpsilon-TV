import * as T from 'three'
import { disposeAssembly } from './assembly.js'
import { mountHull } from './fleet-model.js'
import { reflections } from './liner-art.js'
import { rig } from './salvager-rig.js'

const {smoothstep,clamp}=T.MathUtils
const {PI,max,min,hypot,sqrt,atan2}=Math
const travel=5.46,radius=travel/(22*PI),axle=.667-radius,link=.744

// A single linked shaft in transfer-port.blend. The first seven drums
// travel and lift with the leveller. Eleven turns per stroke gives the
// same witness marks at both ends, including across a dispatch reset.
function conveyor(model) {
  const source=model.getObjectByName('Roll')
  source.removeFromParent()
  const rolls=new T.InstancedMesh(source.geometry,source.material,31)
  rolls.name='Drums'
  rolls.instanceMatrix.setUsage(T.DynamicDrawUsage)
  rolls.boundingSphere=new T.Sphere(new T.Vector3(3.37,.5,0),hypot(2.66,.62))
  rolls.boundingBox=new T.Box3()
  rolls.boundingBox.max.set(5.919+radius,axle+radius,.5691)
  model.add(rolls)
  const m=new T.Matrix4()
  let previousAngle,previousX,previousDrop
  return (x,drop,slide)=>{
    const a=slide===travel?0:-slide/radius
    const count=a===previousAngle?7:31
    if(count===7&&previousX===x&&previousDrop===drop)return
    for(let i=0;i<count;i++) {
      m.makeRotationZ(i*.47+a).setPosition(.819+i*.17+(i<7?x:0),axle-(i<7?drop:0),0)
      rolls.setMatrixAt(i,m)
    }
    rolls.instanceMatrix.needsUpdate=true
    // A rotated box overestimates a drum by up to sqrt(2). Bound the
    // rolling envelope to keep the measured 45 mm gap at the cart.
    rolls.boundingBox.min.set(.819+x-radius,axle-drop-radius,-.5691)
    previousAngle=a
    previousX=x
    previousDrop=drop
  }
}

function connect(model,side,seed) {
  rig(model,['DoorL','DoorR','JawL','JawR','Bridge','Truck','Outside','Inside'],[.73,0,-1.8],[6.2,1.7,1.8])
  const part=id=>model.getObjectByName(id)
  part(side===1?'Boarding':'Fuel').removeFromParent()
  const left=part('DoorL'),right=part('DoorR'),a=part('JawL'),b=part('JawR')
  const bridge=part('Bridge'),truck=part('Truck')
  const outer=part('Outside'),inner=part('Inside')
  const drive=conveyor(model),lamps=part('Signal')
  lamps.material=lamps.material.clone()
  lamps.material.emissive.setHex(side===1?0xffdb8c:(seed&1)?0x8bffcc:0x93f6ff)
  const lighting=reflections()
  lighting.add(5.12,.024,0,2.75,4.172,0x020710,.91)
  lighting.add(3.082,.015,0,2.482,2.833,0x01040c,.94)
  lighting.add(5.114,.680,0,1.789,1.312,0xffad4e,.13)
  const pools=lighting.build()
  pools.name='Apron contact light'
  model.add(pools)
  return (active,slide,load,gate,dx,drop)=>{
    left.position.z=-.844*gate
    right.position.z=.844*gate
    bridge.position.set(dx,-drop,0)
    truck.position.x=dx
    const rise=.313-drop,run=sqrt(link*link-rise*rise)
    const pitch=atan2(rise,run)
    outer.position.set(.987+dx,.151,0)
    inner.position.set(.987+dx+run,.151,0)
    outer.rotation.z=pitch
    inner.rotation.z=PI-pitch
    drive(dx,drop,slide)
    // The empty carriage waits 2.431 m from the lane centre. A short
    // parabolic approach matches the velocity of the two retention bands.
    const u=clamp(slide-2.271,0,.32)
    const track=max(slide,2.431+u*u/.64)
    const x=travel+(track-travel)*smoothstep(active,.2,.982)
    const gap=.096*(1-smoothstep(slide,2.592,2.921))
    a.position.set(x,0,-gap)
    b.position.set(x,0,gap)
    lamps.material.emissiveIntensity=.38+active*(.81+min(1,load*3)*2.6)
  }
}

// The distant model has one baked roller surface and a vertical pocket
// door. Once retracted the tongue is entirely inside the fixed bed.
function distant(model) {
  const door=model.getObjectByName('Door'),bridge=model.getObjectByName('Bridge')
  return (active,slide,load,gate,dx,drop)=>{
    door.position.y=.907*gate
    bridge.position.set(dx,-drop,0)
    bridge.visible=dx<1.178
  }
}

// Local +X runs from the road into the ship. All joints sample the same
// causeway profile as the tug. No time integration, even for rollers.
export function createTransferPort({side=-1,seed=0,lod=false}={}) {
  const root=new T.Group()
  root.name=side===1?'Propellant transfer port':'Boarding transfer port'
  let position,level=0,station=0,charge=0,extension=1.178
  function apply() {
    // The shutter closes after the trailing grip clears its pocket.
    // On pickup the same position curve opens before the case emerges.
    const gate=smoothstep(level,.02,.42)*(1-smoothstep(station,4.79,5.428))
    extension=1.178*(1-smoothstep(level,.041,.748))
    const drop=.245*(1-smoothstep(level,.748,.995))
    position(level,station,charge,gate,extension,drop)
  }
  const ready=mountHull(root,lod?'transfer-port-lod':'transfer-port',model=>{
    position=lod?distant(model):connect(model,side,seed)
    apply()
  })
  function update(t,state) {
    const active=clamp(state?.active??0,0,1)
    const slide=active?clamp(state?.slide??0,0,travel):0
    const load=active?clamp(state?.load??0,0,1):0
    if(active===level&&slide===station&&load===charge)return
    level=active
    station=slide
    charge=load
    if(position)apply()
  }
  return {root,ready,update,get extension(){return extension},dispose:()=>disposeAssembly(root)}
}
