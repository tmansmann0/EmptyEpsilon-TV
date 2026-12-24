import { media } from '../../../peoples/media.js'
import * as T from 'three'
import { mix, clamp } from './model.js'

// Only the decoded sheet is shared. Closing a preview disposes its own
// GPU texture, without invalidating a performance on another stage.
let sheet
export function prepareSheet() {
  if (typeof document === 'undefined') return null
  sheet ??= new T.ImageLoader().loadAsync(media('/assets/portraits/human.webp')).catch(() => {
    sheet = null
    return null
  })
  return sheet
}

export async function portrait() {
  const image = await prepareSheet()
  if (!image) return null
  const map = new T.Texture(image)
  map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}

// UVs are independent of the customized bind pose. Distances are measured
// from the two midlines on the artist's 1774 by 887 sheet.
export function uv(p, a, x, y, strength=1) {
  p.plate = [((a.male ? 446 : 1327)+x)/1774,1-y/887,strength]
  return p
}

// The profile follows the frontal bone and cheek planes. Close-set
// landmarks at the nose keep the nostrils on the flaring wing.
const male = [
  [21,0],[42,105],[82,172],[152,219],[218,254],[268,258],[310,254],[333,252],
  [342,251],[365,248],[404,245],[436,243],[462,239],[484,236],[501,231],
  [510,228],[517,226],[531,224],[553,222],
]
const female = [
  [23,0],[42,87],[80,156],[152,207],[220,243],[267,249],[317,248],[342,246],
  [350,243],[378,240],[414,236],[449,231],[478,226],[502,222],[514,218],
  [522,216],[530,214],[542,211],[559,207],
]

export function textureFace(rows, side, columns, a) {
  const anchors = a.male ? male : female
  rows.forEach((row,j) => row.forEach((p,i)=>{
    const [v, width] = anchors[j]
    const d = columns[i]
    const lower = clamp((j-9)/5)
    const scale = mix(2.785,a.male ? 3.17 : 2.63,lower * clamp((40-d)/17))
    const u = j < 4 ? d*width/90 : mix(d*scale,width*d/90,clamp((d-42)/48))
    const tip = clamp(1 - d/16) * clamp((j-13)/3) * clamp((18-j)/2)
    uv(p,a,side*u,v+tip*5)
  }))
}

// Three's indexed surface keeps each strip's bind-pose points in order.
// Only projected skin vertices have a nonzero blend with the plate.
export function mount(surface, rig, name) {
  const move = surface.mount(rig.head, rig.skin, name)
  if (rig.source) {
    const geometry = rig.head.children.at(-1).geometry
    const coords = new Float32Array(surface.points.length*3)
    surface.points.forEach((p,i)=>{ if (p.plate) coords.set(p.plate,3*i) })
    geometry.setAttribute('plate',new T.BufferAttribute(coords,3))
    geometry.computeVertexNormals()
    // The two halves of the face have opposite winding. Orient their
    // smooth normals the same way before blending with the moving facets.
    const normal = geometry.attributes.normal
    for (let i=0; i<normal.count; i++) {
      if (normal.getZ(i)<0) normal.setXYZ(i,-normal.getX(i),-normal.getY(i),-normal.getZ(i))
    }
  }
  rig.animate.push(move)
}
