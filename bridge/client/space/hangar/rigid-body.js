import {Vector3 as V,Quaternion as Q} from 'three'

const torque=new V(),spin=new V(),axis=new V(),delta=new Q(),start=new Q()

// Principal moments in m² per kilogram. Impulses act at the contact
// arm in world coordinates. Ships and the pieces they shed use the same
// inertia, contact velocity and angular momentum integration.
export function rigidBody(center,q,moments,mass){
  const inertia=new V().fromArray(moments).multiplyScalar(mass)
  const inverse=new Q().copy(q).invert(),L=new V(),v=new V(),w=new V()
  // Angular momentum is retained in the fixed frame even as the inertia
  // tensor rotates. Inertia is from the ship mesh, not a bounding sphere.
  function toRate(out,l){
    return out.copy(l).applyQuaternion(inverse).divide(inertia).applyQuaternion(q)
  }
  function kick(r,d,j){
    v.addScaledVector(d,j/mass)
    L.addScaledVector(torque.crossVectors(r,d),j)
    toRate(w,L)
  }
  function speed(out,r){
    return out.crossVectors(w,r).add(v)
  }
  function invMass(r,d){
    torque.crossVectors(r,d)
    return 1/mass+toRate(spin,torque).dot(torque)
  }
  function rotate(seconds){
    const rate=w.length()
    if(rate>1e-10)q.premultiply(delta.setFromAxisAngle(axis.copy(w).multiplyScalar(1/rate),seconds*rate)).normalize()
    inverse.copy(q).invert()
    toRate(w,L)
  }
  function advance(dt,angularDrag=0){
    center.addScaledVector(v,dt)
    // A rotating shard may have a very small moment around its long
    // axis. Integrate the rate at the midpoint in short angular steps.
    const turns=Math.max(1,Math.ceil(w.length()*dt/.105))
    const before=L.dot(w)
    for(let i=0;i<turns;i++){
      start.copy(q)
      rotate(.5*dt/turns)
      q.copy(start)
      rotate(dt/turns)
    }
    if(angularDrag){
      // Air drag removes rotational energy. Bound truncation gain on a
      // fast thin body where the principal moments differ by > 20x.
      const after=L.dot(w)
      const k=(after>before?Math.sqrt(before/after):1)/(1+angularDrag*dt*w.length())
      w.multiplyScalar(k)
      L.multiplyScalar(k)
    }
  }
  function energy(){return .5*(mass*v.lengthSq()+L.dot(w))}
  return {p:center,q,w,v,L,mass,kick,speed,invMass,advance,energy,
    setSpin(rate){L.copy(rate).applyQuaternion(inverse).multiply(inertia).applyQuaternion(q);w.copy(rate)}}
}
