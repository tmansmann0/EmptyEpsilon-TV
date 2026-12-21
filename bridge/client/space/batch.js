import * as T from 'three'

// Asteroids, missiles and nebula billboards share a handful of draws.
// Only visible instances enter the GPU buffer.
export function batch(scene,geometry,material) {
  let mesh,count=0
  function release() {
    if (!mesh) return
    scene.remove(mesh)
    mesh.dispose()
  }
  function add(matrix,color) {
    if (!mesh || count>=mesh.instanceMatrix.count) {
      release()
      const next=new T.InstancedMesh(geometry,material,Math.max(16,count*2))
      next.frustumCulled=false
      next.instanceMatrix.setUsage(T.DynamicDrawUsage)
      if (mesh) {
        next.instanceMatrix.array.set(mesh.instanceMatrix.array)
        if (color) {
          next.setColorAt(0,color)
          next.instanceColor.array.set(mesh.instanceColor.array)
        }
      }
      mesh=next
      scene.add(mesh)
    }
    mesh.setMatrixAt(count,matrix)
    if (color) mesh.setColorAt(count,color)
    count++
  }
  function commit() {
    if (!mesh) return
    mesh.visible=count>0
    mesh.count=count
    if (count) {
      mesh.instanceMatrix.needsUpdate=true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate=true
    }
    count=0
  }
  return {add,commit,release}
}
