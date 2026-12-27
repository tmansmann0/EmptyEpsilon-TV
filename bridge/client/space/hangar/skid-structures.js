import {airframe} from './skid-airframes.js'
import {Vector3,Quaternion} from 'three'
import {buildingShapes,motorAnchor} from './apron-buildings.js'
import {contactPair} from './skid-contact.js'

// The walls use the same triangle/edge sweep as the ships. Compile the
// shared geometry once, with a separate pose for every actual building.
function shell(pieces){
  const vertices=[],faces=[]
  for(const [x,y,z,w,h,d] of pieces){
    const index=vertices.length/3
    for(let i=0;i<8;i++){
      vertices.push(100*x+(i&1?50:-50)*w,100*y+(i&2?50:-50)*h,100*z+(i&4?50:-50)*d)
    }
    for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,1,5,4],[2,6,7,3],[1,3,7,5],[0,4,6,2]])
      faces.push(index+a,index+b,index+c,index+a,index+c,index+d)
  }
  return {vertices,faces}
}

const shapes=Object.fromEntries(Object.entries(buildingShapes).map(([key,v])=>[key,shell(v)]))
const up=new Vector3(0,1,0)
const fixed={mass:Infinity,speed:v=>v.set(0,0,0),invMass:()=>0,kick(){},energy:()=>0}
export function structures(slot,target,from,range){
  const fixtures=[...(slot.terminals??[])]
  if(slot.z>=260&&slot.lane!==1)fixtures.push(motorAnchor(slot))
  const walls=[]
  for(const {type,x,z,yaw} of fixtures){
    const model=shapes[type]
    const p=new Vector3(x-slot.x,0,z-slot.z)
    if(from&&p.distanceToSquared(from)>range*range)continue
    const q=new Quaternion().setFromAxisAngle(up,yaw)
    walls.push({type,p,q,...fixed,first:contactPair(airframe(slot).model,model),second:contactPair(target.type,model)})
  }
  return walls
}
