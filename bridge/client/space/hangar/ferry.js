import * as T from 'three'
import {Assembly,disposeAssembly,glow,sides} from './assembly.js'
import {mountHull} from './fleet-model.js'
import {ferryHull} from './ferry-hull.js'
import {ferryEntrance} from './ferry-boarding.js'

export {ferryEntrance}
const {sin,cos,PI}=Math

// Exhaust effects use vertex falloff, no textures or live
// lights. Local Z is the main exhaust axis, local -Y the lift fan axis.
function wash(y,color,rows,place,n=20) {
  const rings=rows.map(([d,r])=>Array.from({length:n},(_,i)=>{
    const a=i*2*PI/n
    return place(r*sin(a),r*cos(a),d)
  }))
  y.skin(color,rings,true)
  const {colors}=y.layers.get('light'),stride=n*3
  let offset=colors.length-stride*rows.length
  for(const [,,brightness] of rows)for(let j=0;j<stride;j++)colors[offset++]*=brightness
}

function additive(y,name) {
  const result=y.buildFixed(name).children[0]
  Object.assign(result.material,{blending:T.AdditiveBlending,depthWrite:false,transparent:true,forceSinglePass:true,toneMapped:false})
  result.renderOrder=1
  return result
}

function engines(root) {
  const main=new Assembly(),lift=new Assembly()
  const blue=glow(0x328dff,1),bright=glow(0x9cfbff,1.9)
  for(const s of sides) {
    const aft=(u,v,d)=>[13.61*s+u,8.03+v,d]
    // Concentric layers soften the plume edge at grazing angles and put
    // the hot core behind the cooler expanding gas when viewed from aft.
    for(let i=0;i<5;i++) {
      const r=.41+.576*i,k=1-i*.17
      wash(main,i<2?bright:blue,[[.174,r*.714,.211*k],[1.034,r,.172*k],[2.367,r*.791,.071*k],
        [3.128,r*.718,.112*k],[6.398-.37*i,r*.533,0]],aft,12)
    }
    wash(main,blue,[[1,.001,.589],[1,1.644,.211],[1,3.398,.051],[1,5.791,0]],aft,12)
    for(const [x,z] of [[7.891,-19.88],[13.61,13.83]]) {
      const down=(u,v,d)=>[s*x+u,-d,z+v]
      for(let i=0;i<4;i++) {
        const r=.284+.493*i,k=1-.245*i
        wash(lift,i<2?bright:blue,[[0,r,.268*k],[.69,r*1.125,.149*k],[1.716,r*1.215,.061*k],
          [2.842,r*1.391,0]],down,10)
      }
    }
  }
  const exhaust=additive(main,'Ferry main plume'),hover=additive(lift,'Ferry lift jets')
  exhaust.position.z=27.358
  hover.position.y=2.912
  root.add(exhaust,hover)
  return (t,power)=>{
    const flutter=.963+.023*cos(29.3*t)+.014*sin(47.11*t)
    exhaust.visible=hover.visible=power>.001
    exhaust.scale.z=(.22+.78*power)*flutter
    hover.scale.y=(.38+.62*power)*flutter
    exhaust.material.opacity=power*1.33*flutter
    hover.material.opacity=power*(2.21-1.03*power)*flutter
  }
}

// Local metres, -Z forward. Store the latest command during a cold load
// so an already airborne ferry never spends one frame on its landing pads.
export function createFerry({seed=0}={}) {
  const root=new T.Group()
  const number=10+((seed>>>0)*37+17)%90
  root.name='Orbital ferry '+number
  let disposed=false,pose,burn,skeleton
  let time=number*.21,door=0,pads=1,power=0,warning=0
  function apply() {
    pose(time,door,pads,power,warning)
    burn(time,power)
  }
  const ready=mountHull(root,'ferry',model=>{
    // Doors, rotors, gear and gangway are rigid joints in one GPU skin.
    // Reconnect the cloned hierarchy before it leaves the loading pose.
    const mechanism=model.getObjectByName('Mechanism')
    if(mechanism){
      const source=mechanism.skeleton
      skeleton=new T.Skeleton(source.bones.map(bone=>model.getObjectByName(bone.name)),source.boneInverses)
      mechanism.bind(skeleton,mechanism.bindMatrix)
      mechanism.boundingSphere=new T.Sphere(new T.Vector3(0,6,0),24)
    }
    pose=ferryHull(model,seed)
    burn=engines(root)
    apply()
  })
  function update(seconds,{open=0,gear=1,thrust=0,alarm=0}={}) {
    if(disposed)return
    time=seconds+number*.21
    door=open
    pads=gear
    power=T.MathUtils.clamp(thrust,0,1)
    warning=alarm
    if(pose)apply()
  }
  return {root,ready,entrance:ferryEntrance,update,dispose() {
    if(disposed)return
    disposed=true
    skeleton?.dispose()
    disposeAssembly(root)
  }}
}
