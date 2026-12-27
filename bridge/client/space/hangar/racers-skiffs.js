import * as T from 'three'
import { rigidHull } from './overhaul-skin.js'
import { paint, sides, black, dark, steel, silver, gold } from './assembly.js'

const {PI,sin}=Math
const {smoothstep,euclideanModulo:wrap}=T.MathUtils
const rubber=paint(0x27262c)
export const inlet={x:3.64,y:1.755,z:2.19}

export function mountPair(model,skeleton,skiffs) {
  const panels=skiffs.flatMap(skiff=>skiff.mount(model))
  rigidHull(model,skeleton,'Race hulls',panels,19)
}

function canopy(rig,bay,pivot,{line,ink,twin}) {
  rig.joint(pivot,'Canopy latch',0,-1.2,4.653)
  // Telescoping dampers share a physical pin on each canopy sill.
  const dampers=[]
  for(const s of sides) {
    const base=rig.joint(bay,'Damper base',s*1.154,1.742,-.772)
    const ram=rig.part(base)
    ram.rod(steel,[0,0,0],[0,0,1],.031)
    ram.rod(ink,[0,0,0],[0,0,.49],.051)
    ram.rod(line,[0,0,.441],[0,0,.502],.054)
    const pin=rig.joint(pivot,'Sill pin',s*1.025,-1.151,.691)
    dampers.push({base,pin})
  }
  const axis=new T.Vector3(0,0,1),v=new T.Vector3()
  return (t,work)=>{
    const a=wrap(t+4.93,27)
    pivot.rotation.x=-(twin?1.038:1.174)*(work?.canopy??(smoothstep(a,.61,3.767)*(1-smoothstep(a,18.119,21.72))))
    for(const {base,pin} of dampers) {
      v.copy(pin.position).applyQuaternion(pivot.quaternion).add(pivot.position).sub(base.position)
      base.scale.z=v.length()
      base.quaternion.setFromUnitVectors(axis,v.normalize())
    }
  }
}

export function jack(y,x,z,h,line) {
  y.box(black,x,.066,z,.637,.132,.942)
  y.box(steel,x,.142,z,.561,.136,.913)
  y.box(line,x,.219,z,.473,.093,.773)
  y.rod(silver,[x,.207,z],[x,h,z-.127],.121)
  y.rod(rubber,[x,.431,z-.042],[x,h,z-.127],.186)
  y.rod(steel,[x,.274,z-.323],[x,h,z+.264],.049)
  y.rod(black,[x,.323,z-.302],[x,h-.043,z+.217],.066)
}

function steps(y,{s,ink,line}) {
  const x=-1.893*s
  y.box(steel,x,1.169,1.736,.904,.111,.753)
  y.box(ink,x,1.238,1.736,.835,.039,.682)
  for(let i=0;i<5;i++) {
    const h=.184+.206*i,z=3.501-.312*i
    y.box(dark,x,h,z,.899,.092,.327)
    y.box(silver,x,h+.058,z,.876,.031,.314)
    y.box(i%2?line:gold,x,h+.036,z+.167,.773,.043,.022)
  }
  for(const k of sides) {
    const u=x+.381*k
    for(const z of [1.479,3.564])y.box(black,u,.045,z,.173,.09,.277)
    y.rod(steel,[u,.047,1.479],[u,1.139,1.479],.059)
    y.rod(steel,[u,.073,3.618],[u,1.127,1.857],.061)
    y.rod(black,[u,.041,1.486],[u,.041,3.538],.04)
    if(k===-s) {
      y.rod(silver,[u,.211,3.497],[u,1.081,3.497],.041)
      y.rod(silver,[u,1.169,1.523],[u,2.112,1.523],.041)
      y.rod(line,[u,1.064,3.519],[u,2.117,1.781],.049)
      y.rod(line,[u,2.117,1.783],[u,2.117,1.482],.049)
    }
  }
}

export function airframe(y,rig,bay,team) {
  const {twin,body,line,s}=team
  const pivot=rig.joint(bay,'Canopy hinge',0,2.962,-.923)
  const trim=rig.joint(bay,twin?'Air brake':'Steering vane',0,twin?4.722:4.336,twin?-6.674:-7.882)
  const intake=rig.joint(bay,'Inboard bypass',-s*inlet.x)
  const fans=[rig.joint(bay,'Aft impeller',0,1.935,-8.832)]
  for(const k of sides) {
    fans.push(rig.joint(bay,'Aft impeller',k*inlet.x,inlet.y,-7.759))
    jack(y,k*3.636,-3.212,1.032,line)
    jack(y,k*3.636,.77,.831,steel)
    jack(y,k*.574,3.992,.957,body)
  }
  steps(y,team)
  const raise=canopy(rig,bay,pivot,team)
  function mount(model) {
    const prefix=twin?'Twin':'Single'
    const canopy=model.getObjectByName(prefix+'Glass')
    canopy.position.set(0,0,0)
    canopy.material=canopy.material.clone()
    canopy.material.depthWrite=false
    canopy.material.forceSinglePass=true
    pivot.add(canopy)
    return [
      ['Body',bay],['Paint',bay,body],['Flash',bay,line],['Intake',intake],
      ['Frame',pivot],['FramePaint',pivot,body],['Control',trim,body],
      ...fans.map((fan,i)=>['Fan'+i,fan]),
    ].map(([part,bone,tint])=>[prefix+part,bone,tint])
  }
  function update(t,work) {
    raise(t,work)
    // A short control-surface sweep and idle run after the cartridge
    // is locked back in. Whole turns keep the fan angles continuous.
    const u=wrap(t+7.9,27)
    const speed=work?.spin??smoothstep(u,1.631,5.714)
    const sweep=work?.sweep??(smoothstep(u,1.634,2.683)*(1-smoothstep(u,4.381,5.926)))
    if(twin)trim.rotation.x=sweep*.829
    else trim.rotation.y=sweep*.629*sin(2.561*(work?.at??u))
    for(let i=0;i<fans.length;i++)fans[i].rotation.z=(i===1?-1:1)*(work?(16+i*2)*PI*speed:(.448+.216*i)*t+10*PI*speed)
  }
  return {mount,update}
}
