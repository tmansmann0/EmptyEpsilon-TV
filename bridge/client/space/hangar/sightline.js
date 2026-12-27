import * as T from 'three'

// All distances here are in a local, uniformly scaled, metre-space frame.
// Use the real lens, including an off-axis projector, to estimate apparent
// size. Measure against a 1080-line reference so changing render scale or
// engaging FSR doesn't cause detail to oscillate between successive draws.
export function sightline() {
  const planes=new T.Frustum(),matrix=new T.Matrix4()
  const volume=new T.Sphere(),axis=new T.Vector4()
  const interior=new T.Frustum(),crop=new T.Matrix4()
  let focal=0,displayScale=1,covered=false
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
      const cover=camera.userData?.cover
      covered=!!cover
      if(cover){
        // Intersect the settled image with the actual lens. Shrinking
        // the rectangle keeps the rounded rim and projector light clear.
        const w=cover.width-.064,h=cover.height-.064
        crop.set(1/w,0,0,0, 0,1/h,0,(1-2*cover.center)/h, 0,0,1,0, 0,0,0,1)
        interior.setFromProjectionMatrix(crop.multiply(matrix),camera.coordinateSystem,camera.reversedDepth)
      }
      return this
    },
    // Dynamic objects use output pixels per metre, including the off-axis
    // crop already encoded by the porthole's projection matrix.
    projected(x,y,z,radius){
      return this.sample(x,y,z,radius)*displayScale
    },
    person(x,y,z,radius){
      return this.sample(x,y,z,radius,true)*displayScale
    },
    // Reference pixels per metre at the centre. Zero means the bounding volume
    // has cleared the window, even if the source lies across its edge.
    sample(x,y,z,radius,person=false) {
      volume.center.set(x,y,z)
      volume.radius=radius
      if(!planes.intersectsSphere(volume))return 0
      const depth=Math.max(1e-6,x*axis.x+y*axis.y+z*axis.z+axis.w)
      const size=focal/depth
      if(!covered)return size
      // At most 3.3% of the light behind a settled feed gets through.
      // Keep silhouettes moving. Use full detail when any part of a
      // sphere reaches a rim, even on a portrait or asymmetric display.
      for(const plane of interior.planes)if(plane.distanceToPoint(volume.center)<radius)return size
      return person?Math.min(size,Math.max(3/displayScale,size*.04)):size*.07
    },
  }
}
