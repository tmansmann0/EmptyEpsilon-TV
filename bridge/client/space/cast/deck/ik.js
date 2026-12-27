import * as T from 'three'

// Limb lengths in metres. The hand or foot keeps an independently specified
// orientation in the space of the shoulder or hip's parent. All intermediates
// are scratch values, no scene graph or world matrix traversal in update().
const aim=new T.Vector3(),pole=new T.Vector3(),first=new T.Vector3(),second=new T.Vector3()
const down=new T.Vector3(0,-1,0),rotation=new T.Quaternion()
export function solve({upper,lower,end,A,B},x,y,z,px,py,pz,orientation){
  aim.set(x,y,z).sub(upper.position)
  const d=Math.max(Math.abs(A-B)+.0001,Math.min(A+B-.0001,aim.length()))
  if(aim.lengthSq()<1e-10)aim.copy(down)
  aim.normalize()
  pole.set(px,py,pz)
  pole.addScaledVector(aim,-aim.dot(pole))
  if(pole.lengthSq()<1e-9){
    if(Math.abs(aim.z)<.8)pole.set(0,0,1)
    else pole.set(1,0,0)
    pole.addScaledVector(aim,-aim.dot(pole))
  }
  pole.normalize()
  const projection=(A*A-B*B+d*d)/(2*d)
  first.copy(aim).multiplyScalar(projection).addScaledVector(pole,Math.sqrt(Math.max(0,A*A-projection*projection)))
  second.copy(aim).multiplyScalar(d).sub(first).normalize()
  upper.quaternion.setFromUnitVectors(down,first.normalize())
  rotation.setFromUnitVectors(down,second)
  lower.quaternion.copy(upper.quaternion).invert().multiply(rotation)
  if(end){
    end.quaternion.copy(rotation).invert()
    if(orientation)end.quaternion.multiply(orientation)
  }
}
