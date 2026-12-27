import * as T from 'three'
import {Assembly,ceramic,steel,safety,dark,black,paint,sides,disposeAssembly} from './assembly.js'
import {relative} from './passengers.js'
import {ease,mix} from './choreography.js'
import {crowdAnchor} from './crowd.js'

const {sin,cos,PI}=Math
const signal=paint(0x23d7ff),league=paint(0x205aff),ice=paint(0x9beaff)

// A case has an existence independent of the person carrying it. Keep the
// same handles, seal and lid on the ground, in someone's hands and on board.
function transitCase() {
  const y=new Assembly()
  y.box(safety,0,0,0,.457,.297,.315)
  for(const s of sides) {
    y.box(dark,0,.143*s,0,.48,.037,.326)
    y.box(steel,.18*s,0,0,.046,.32,.34)
    y.box(black,.248*s,0,0,.048,.123,.125)
    y.box(ceramic,.273*s,0,0,.021,.164,.023)
    y.box(ceramic,0,.021,.164*s,.193,.071,.012)
    y.box(ice,-.047,-.064,.164*s,.098,.016,.012)
  }
  return y
}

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
  function batch(y,name,period){
    const src=y.buildFixed(name,period).children[0]
    const mesh=new T.InstancedMesh(src.geometry,src.material,capacity)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    return mesh
  }
  const boxes=batch(transitCase(),'Transit cases',.85)
  const balls=batch(handball(),'Deck handballs',1.48)
  const put=(mesh,{x,y,z,yaw=0},spin=0)=>{
    matrix.makeRotationFromEuler(axis.set(spin,yaw,mesh===balls?.29:0,'YXZ'))
    mesh.setMatrixAt(mesh.count++,matrix.setPosition(x,y,z))
  }
  const pending=[]
  return {begin(){boxes.count=balls.count=pending.length=0},
    parcel:p=>put(boxes,p),ball:(p,spin)=>pending.push(p,spin),
    finish(){
      for(let i=0;i<pending.length;i+=2)put(balls,pending[i],pending[i+1])
      for(const mesh of [boxes,balls]){
        if(!(mesh.visible=mesh.count>0))continue
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
        mesh.instanceMatrix.needsUpdate=true
      }
    },dispose(){disposeAssembly(root)}}
}

export function parcel(p,deck,shift,t) {
  if(!p||t<shift.cargoStart)return
  const down=ease((t-shift.caseAt)/1.31),up=ease((t-shift.caseGone+1.14)/1.14)
  const amount=down-up
  const rest=relative(deck.anchor,-3.38,2.87,.168,PI)
  const free=amount===1
  if(p.from==='stoop')p.fromReach=0
  if(free&&p.action!=='stoop')return rest
  const r=free?ease(1-(t-shift.caseAt-1.31)/1.08)+ease((t-shift.caseGone+2.18)/1.04):amount
  const hand=crowdAnchor({...p,action:'carry'},'tray')
  const pt={x:mix(hand.x,rest.x,r),y:mix(hand.y,rest.y,r),z:mix(hand.z,rest.z,r),yaw:p.yaw}
  const width=.273+(free?.15*(1-r):0)
  p.parcel=true
  if(p.action==='stoop')p.blend=1
  p.right=relative(pt,-width)
  p.left=relative(pt,width)
  p.reach=r
  return free?rest:pt
}
