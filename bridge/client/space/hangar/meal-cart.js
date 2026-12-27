import * as T from 'three'
import { disposeAssembly } from './assembly.js'
import { mountHull,releaseHulls } from './fleet-model.js'
import { groundShadows } from './ground-shadows.js'
import { movingParts } from './yard-parts.js'

const {cos,sin}=Math
const waiting=new T.Color(0xffae36),pickup=new T.Color(0x47ffbd)
const wheelbase=[-.254,0,.254],tracks=[-.244,.244]

// Three small illuminated inserts over the existing glass on D's scanner
// and side rails. Instance colour changes without tinting the shared paint.
function indicators(capacity) {
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute([
    .383,.394,.037, .383,.394,-.037, .383,.404,-.037, .383,.404,.037,
    -.122,.476,.232, .144,.476,.232, .144,.488,.232, -.122,.488,.232,
    .144,.476,-.232, -.122,.476,-.232, -.122,.488,-.232, .144,.488,-.232,
  ],3))
  g.setIndex([0,1,2,2,3,0,4,5,6,6,7,4,8,9,10,10,11,8])
  return new T.InstancedMesh(g,new T.MeshBasicMaterial({toneMapped:false}),capacity)
}

// Positions are in the same metre space as the parent. The caller owns
// the delivery schedule and the order. The lid angle is linear in open.
export function mealCarts(parent,capacity,wake) {
  const depot=new T.Group(),root=new T.Group(),m=new T.Matrix4()
  root.name='Delivery rovers'
  parent.add(root)
  const used=new Uint8Array(capacity),tint=new T.Color()
  const parts=[],wheels=[]
  let eye,rig,lid,flag,near,far,lights,marks,disposed=false
  function batch(mesh,name) {
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.visible=false
    mesh.count=0
    root.add(mesh)
    return mesh
  }
  function install(model) {
    rig=model.getObjectByName('D')
    rig.matrixAutoUpdate=false
    lid=rig.getObjectByName('D-Lid')
    flag=rig.getObjectByName('D-Flag')
    rig.traverse(node=>{
      if(node.isMesh)parts.push(node)
      if(node.name.startsWith('D-Roll'))wheels.push(node)
    })
    const shell=model.getObjectByName('D-far')
    far=batch(new T.InstancedMesh(shell.geometry,shell.material,capacity),'Delivery rovers · distant')
    near=movingParts(root,'Delivery rovers · articulated',shell.material)
    lights=batch(indicators(capacity),'Order signals')
    marks=groundShadows(root,capacity*7,wake)
  }
  const ready=mountHull(depot,'yard-robots',install).then(model=>{
    if(!disposed)wake?.()
    return model
  })
  function begin(view) {
    eye=view
    used.fill(0)
    if(!rig||disposed)return
    near.begin()
    far.count=lights.count=0
  }
  function place(i,{x,y=0,z,yaw=0,pitch=0,distance=0,turn=0,open=0,flex=0}) {
    if(!rig||disposed||i<0||i>=capacity||used[i])return false
    const size=eye?(eye.projected?.(x,y+.58,z,.96)??eye.sample(x,y+.58,z,.96)):Infinity
    if(size<1)return false
    used[i]=1
    const c=cos(yaw),s=sin(yaw),l=cos(pitch),k=sin(pitch)
    m.set(c*l,-c*k,s,x, k,l,0,y, -s*l,s*k,c,z, 0,0,0,1)
    marks.stamp('yard-D',x,y+.026,z,yaw,1,1,1,pitch)
    // Keep the working lid visible while a package is being transferred,
    // even when the stowed silhouette would normally suffice.
    if(size<38 && (open<=0||size<5)) {
      far.setMatrixAt(far.count++,m)
      return true
    }
    if(size>70) {
      const strength=.84*T.MathUtils.smoothstep(size,70,135)
      for(const u of wheelbase)for(const v of tracks)
        marks.stamp('shoe',x+u*c*l+v*s,y+.022+u*k,z-u*s*l+v*c,yaw,.087,.076,strength,pitch)
    }
    const amount=T.MathUtils.clamp(open,0,1)
    rig.matrix.copy(m)
    lid.rotation.z=1.79*amount
    flag.rotation.z=T.MathUtils.clamp(flex,-.25,.32)
    for(const wheel of wheels)wheel.rotation.z=-(distance+wheel.position.z*turn)/.092
    rig.updateMatrixWorld(true)
    near.add(parts,1)
    lights.setColorAt(lights.count,tint.lerpColors(waiting,pickup,T.MathUtils.smoothstep(amount,.08,.87)))
    lights.setMatrixAt(lights.count++,m)
    return true
  }
  function finish() {
    if(!rig||disposed)return
    marks.finish()
    near.finish()
    far.visible=far.count>0
    lights.visible=lights.count>0
    if(far.visible)far.instanceMatrix.needsUpdate=true
    if(lights.visible) {
      lights.instanceMatrix.needsUpdate=true
      lights.instanceColor.needsUpdate=true
    }
  }
  function dispose() {
    if(disposed)return
    disposed=true
    near?.dispose()
    disposeAssembly(root)
    releaseHulls(depot)
  }
  return {ready,begin,place,finish,dispose}
}
