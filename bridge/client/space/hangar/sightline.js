import * as T from 'three'

// All distances here are in a local, uniformly scaled, metre-space frame.
// Use the real lens, including an off-axis projector, to estimate apparent
// size. Measure against a 1080-line reference so changing render scale or
// engaging FSR doesn't cause detail to oscillate between successive draws.
export function sightline() {
  const planes=new T.Frustum(),matrix=new T.Matrix4()
  const volume=new T.Sphere(),axis=new T.Vector4()
  let focal=0,displayScale=1
  return {
    set(root,camera) {
      this.camera=camera
      if(!camera)return null
      displayScale=(camera.userData?.outputHeight||1080)/1080
      root.updateWorldMatrix(true,false)
      matrix.multiplyMatrices(camera.matrixWorldInverse,root.matrixWorld)
      const e=matrix.elements
      axis.set(-e[2],-e[6],-e[10],-e[14])
      focal=540*Math.abs(camera.projectionMatrix.elements[5])*Math.hypot(e[2],e[6],e[10])
      matrix.premultiply(camera.projectionMatrix)
      planes.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth)
      return this
    },
    // Dynamic objects use output pixels per metre, including the off-axis
    // crop already encoded by the porthole's projection matrix.
    projected(x,y,z,radius){
      return this.sample(x,y,z,radius)*displayScale
    },
    // Reference pixels per metre at the centre. Zero means the bounding volume
    // has cleared the window, even if the source lies across its edge.
    sample(x,y,z,radius) {
      volume.center.set(x,y,z)
      volume.radius=radius
      if(!planes.intersectsSphere(volume))return 0
      return focal/Math.max(1e-6,x*axis.x+y*axis.y+z*axis.z+axis.w)
    },
  }
}
