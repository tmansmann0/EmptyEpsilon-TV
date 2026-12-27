import * as T from 'three'
import {Assembly,ceramic,steel,paint,sides,disposeAssembly} from './assembly.js'
import {caseType,transitCases,largeCases} from './transit-cases.js'
import {relative} from './passengers.js'
import {ease,mix} from './choreography.js'
import {crowdAnchor} from './crowd.js'

const {sin,cos,PI}=Math
const signal=paint(0x23d7ff),league=paint(0x205aff)

export {caseType}

function handball() {
  const y=new Assembly()
  const ring=a=>Array.from({length:10},(_,i)=>[.109*cos(a)*cos(i*.2*PI),
    .109*sin(a),.109*cos(a)*sin(i*.2*PI)])
  // Two enamel caps, with a pale band that shows spin in flight.
  for(const s of sides) {
    const band=(color,...angles)=>y.skin(color,(s>0?angles:angles.reverse()).map(a=>ring(a*s)),true)
    band(steel,0,.075)
    band(ceramic,.075,.31)
    band(s>0?signal:league,.31,.78,1.21,PI*.5)
  }
  return y
}

export function shiftGear(parent,capacity){
  const root=new T.Group(),axis=new T.Euler(),matrix=new T.Matrix4()
  parent.add(root)
  function batch(src,name){
    const mesh=new T.InstancedMesh(src.geometry,src.material,capacity)
    mesh.name=name
    mesh.visible=false
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return mesh
  }
  const boxes={},small=transitCases()
  for(const src of small){
    const mesh=batch(src,src.type===caseType()?'Transit cases':'Transit cases · '+src.type)
    mesh.userData.caseType=src.type
    boxes[src.type]=mesh
  }
  for(const src of largeCases(small[0].material)){
    const mesh=batch(src,'Oversize freight · '+src.type)
    mesh.userData.freightType=src.type
    boxes[src.type]=mesh
  }
  const balls=batch(handball().buildFixed('Deck handballs',1.48).children[0],'Deck handballs')
  const batches=[...Object.values(boxes),balls]
  const ranges=batches.map(()=>({start:0,count:0}))
  const put=(mesh,{x,y,z,yaw=0,roll:pitch=0,rotation},spin=0)=>{
    if(rotation)matrix.makeRotationFromQuaternion(rotation)
    else matrix.makeRotationFromEuler(axis.set(spin,yaw,mesh===balls?.29:pitch,'YXZ'))
    mesh.setMatrixAt(mesh.count++,matrix.setPosition(x,y,z))
  }
  const pending=[]
  return {begin(){
      pending.length=0
      for(const mesh of batches)mesh.count=0
    },
    parcel:(p,lot)=>put(boxes[p.kind??caseType(lot)],p),
    ball:(p,spin)=>pending.push(p,spin),
    finish(){
      for(let i=0;i<pending.length;i+=2)put(balls,pending[i],pending[i+1])
      for(let i=0;i<batches.length;i++){
        const mesh=batches[i]
        if(!(mesh.visible=mesh.count>0))continue
        ranges[i].count=mesh.count*16
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.updateRanges.push(ranges[i])
        mesh.instanceMatrix.needsUpdate=true
      }
    },dispose(){disposeAssembly(root)}}
}

export function parcel(p,deck,shift,t) {
  if(!p||t<shift.cargoStart)return
  return handleCase(p,relative(deck.anchor,-3.38,2.87,.168,PI),t,shift.caseAt,shift.caseGone)
}

// Once the box rests on a roller, the arms are free. Continue from the
// relaxed pose on the first step back, without lifting an imaginary tray.
export function releasedCase(p){
  if(p.from==='tray')p.from='idle'
}

export function handleCase(p,rest,t,caseAt,caseGone,counter=false,kind,raised=0) {
  const down=ease((t-caseAt)/1.31),up=ease((t-caseGone+1.14)/1.14)
  const amount=down-up
  const free=amount===1
  if(p.from==='stoop')p.fromReach=0
  if(free&&(counter?p.action!=='tray':p.action!=='stoop')){
    if(counter)releasedCase(p)
    return rest
  }
  const r=free?ease(1-(t-caseAt-1.31)/1.08)+ease((t-caseGone+2.18)/1.04):amount
  // Carry through a turn or a stop on one clock. The action clock
  // restarts on each step, which otherwise also resets a floating carrier.
  const hand=crowdAnchor({...p,action:'carry',time:t},'tray')
  if(kind){
    const extra=kind==='trunk'?.125:.096
    hand.x+=extra*Math.sin(p.yaw)
    hand.z+=extra*Math.cos(p.yaw)
    if(kind==='trunk')hand.y-=.035
  }
  if(raised)hand.y=mix(hand.y,rest.y+.086,raised)
  const pt={x:mix(hand.x,rest.x,r),y:mix(hand.y,rest.y,r),z:mix(hand.z,rest.z,r),yaw:p.yaw}
  const width=(kind==='spar'?.306:.273)+(free?(counter?.075:.15)*(1-r):0)
  p.parcel=true
  if(counter){
    p.reachAcross=r*(rest.y>1.3?1.72:1)
    // Reach around the case while it is stationary, then take its weight.
    // Release in the opposite order before stepping away from the vehicle.
    if(free)p.parcelGrip=ease(r)
  }
  if(p.action==='stoop')p.blend=1
  const grip=kind==='spar'?-.16:0
  p.right=relative(pt,-width,grip)
  p.left=relative(pt,width,grip)
  p.reach=r
  return free?rest:pt
}
