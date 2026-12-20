import * as T from 'three'

// Rasterize the neutral model sheet once at half resolution. Its depth
// discontinuities are the hairline, edges of the collar, braid, straps etc.
// Reading this relief in bind coordinates keeps contact shadows attached
// to moving parts without a second camera or live shadow pass.
const width = 432, height = 248

function draw(data, positions, indices) {
  for (let i=0; i<indices.length; i+=3) {
    const a=3*indices[i], b=3*indices[i+1], c=3*indices[i+2]
    const x = positions[a], y = positions[a+1], z = positions[a+2]
    const dx = positions[b]-x, dy = positions[b+1]-y, dz = positions[b+2]-z
    const ex = positions[c]-x, ey = positions[c+1]-y, ez = positions[c+2]-z
    const area = dx*ey-ex*dy
    if (Math.abs(area) < .01) continue
    const start = Math.max(0,Math.ceil(x+Math.min(0,dx,ex)))
    const end = Math.min(width-1,Math.floor(x+Math.max(0,dx,ex)))
    const top = Math.max(0,Math.ceil(y+Math.min(0,dy,ey)))
    const bottom = Math.min(height-1,Math.floor(y+Math.max(0,dy,ey)))
    for (let v=top; v<=bottom; v++) {
      for (let u=start; u<=end; u++) {
        const s = ((u-x)*ey-(v-y)*ex)/area
        const t = ((v-y)*dx-(u-x)*dy)/area
        if (s < 0 || t < 0 || s+t > 1) continue
        const k = v*width+u
        data[k] = Math.max(data[k], z+s*dz+t*ez)
      }
    }
  }
}

export function relief(actor) {
  const data = new Uint8ClampedArray(width*height)
  actor.traverse(mesh => {
    if (!mesh.material?.isShaderMaterial) return
    const geo = mesh.geometry
    const vertex = geo.attributes.position
    const points = new Float32Array(vertex.count*3)
    const fabric = new Float32Array(vertex.count*2)
    for (let i=0; i<vertex.count; i++) {
      points[i*3] = vertex.getX(i)*.5+width*.5-.5
      points[i*3+1] = -vertex.getY(i)*.5+7.5
      points[i*3+2] = vertex.getZ(i)+40
      fabric[i*2] = mesh.parent === actor ? 1 : 0
      fabric[i*2+1] = vertex.getZ(i)
    }
    draw(data,points,geo.index.array)
    geo.setAttribute('fabric',new T.BufferAttribute(fabric,2))
  })
  const map = new T.DataTexture(new Uint8Array(data.buffer),width,height,T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
