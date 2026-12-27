import * as T from 'three'
import { mountHull } from './fleet-model.js'
import { disposeAssembly } from './assembly.js'

// A distant model is a rigid, baked copy of the same ship. Share its GLB
// with every window. Only the active camera's instance transforms and
// operator colours are private. Keep small articulated loads independent.
export function fleetBatch(root,name,capacity,wake) {
  const holder=new T.Group()
  holder.name=name+' · distant'
  root.add(holder)
  const parts=[]
  const matrix=new T.Matrix4()
  let failed=false,disposed=false
  const ready=mountHull(holder,name+'-far',model=>{
    model.removeFromParent()
    model.updateMatrixWorld(true)
    model.traverse(node=>{
      if(!node.isMesh)return
      const mesh=new T.InstancedMesh(node.geometry,node.material,capacity)
      mesh.name=node.name
      mesh.frustumCulled=false
      mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      holder.add(mesh)
      parts.push({mesh,local:node.matrixWorld})
    })
  }).then(model=>{
    if(disposed)return
    failed=!model||!parts.length
    wake?.()
    return !failed
  })
  return {
    ready,
    get available(){return parts.length>0},
    get failed(){return failed},
    begin(){for(const {mesh} of parts)mesh.count=0},
    write(transform,tint,load,prefix) {
      for(const {mesh,local} of parts){
        if(prefix&&!mesh.name.startsWith(prefix))continue
        matrix.multiplyMatrices(transform,local)
        if(load&&mesh.name==='Battery'){
          if(!load.load)continue
          const slide=load.slide??0,e=transform.elements
          matrix.elements[12]+=e[0]*slide
          matrix.elements[13]+=e[1]*slide
          matrix.elements[14]+=e[2]*slide
        }
        if(tint?.[mesh.name])mesh.setColorAt(mesh.count,tint[mesh.name])
        mesh.setMatrixAt(mesh.count++,matrix)
      }
    },
    finish(){
      for(const {mesh} of parts){
        mesh.visible=mesh.count>0
        if(!mesh.visible)continue
        mesh.instanceMatrix.needsUpdate=true
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      }
    },
    dispose(){
      if(disposed)return
      disposed=true
      disposeAssembly(holder)
      parts.length=0
    },
  }
}
