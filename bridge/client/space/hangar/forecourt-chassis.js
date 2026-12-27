import * as T from 'three'
import { disposeAssembly, paint } from './assembly.js'
import { mountHull } from './fleet-model.js'
import { rigidHull } from './overhaul-skin.js'

// The packed truck, its service sleeve, and the independent reader share
// an atlas. Only the neutral service stripe receives per-vehicle dye.
// Bones exist synchronously, so a late load adopts the current hose pose.
export function forecourtChassis(accent) {
  const root=new T.Group(),bones=[],parts=[]
  root.name='Forecourt'
  function joint(parent,name,x=0,y=0,z=0,mesh) {
    const bone=new T.Bone()
    bone.name=name
    bone.position.set(x,y,z)
    bone.slot=bones.length
    bones.push(bone)
    parent.add(bone)
    if(mesh)parts.push([mesh,bone])
    return bone
  }
  const base=joint(root,'Tanker',0,0,0,'Body')
  parts.push(['Lacquer',base,paint(accent)])
  let skeleton,disposed=false
  function load() {
    skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
    return mountHull(root,'forecourt',model=>rigidHull(model,skeleton,'Fuel service',parts,9.38))
  }
  function dispose() {
    if(disposed)return
    disposed=true
    skeleton.dispose()
    disposeAssembly(root)
  }
  return {root,base,joint,load,dispose}
}
