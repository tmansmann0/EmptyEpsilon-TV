import {BufferAttribute} from 'three'
import {handheldDeck} from '../mobile-graphics.js'

// The middle distance still uses the character's own skin, face, clothing,
// bones and attachments. Only simplify triangles smaller than a pixel.
// Work once per rig, before the first upload. Multiple projectors can then
// draw different ranges of the same buffer without rebuilding the model.
// Use the animated crowd batch until an actor warrants an individual rig.
export const rigPixels=handheldDeck?18:5.5
export const fullPixels=handheldDeck?32:16
let cells,keys
let remap=new Uint32Array(0)

function reduce(g,unit){
  const {position,skinIndex,skinWeight}=g.attributes
  const original=g.index.array
  const source=position.array,bones=skinIndex.array,weights=skinWeight.array
  if(!cells){
    cells=new Uint32Array(65536)
    keys=new Int32Array(cells.length)
  }
  if(remap.length<position.count)remap=new Uint32Array(position.count)
  cells.fill(0)
  for(let i=0;i<position.count;i++){
    // Deck meshes use joint-local positions. Never weld two articulated
    // parts even if the same position occurs in both joint spaces.
    const j=i*4
    let k=j
    for(let n=j+1;n<j+4;n++)if(weights[n]>weights[k])k=n
    const x=Math.round(source[i*3]*unit)+128
    const y=Math.round(source[i*3+1]*unit)+128
    const z=Math.round(source[i*3+2]*unit)+128
    if((x|y|z)>>>8||bones[k]>255){remap[i]=i;continue}
    const key=x|y<<8|z<<16|bones[k]<<24
    const h=Math.imul(key,0x9e3779b1)>>>16
    // Resolve hash collisions by opening a new cluster. A few extra
    // vertices cost less than any mis-weld across different cells.
    const prev=cells[h]-1
    if(prev>=0&&keys[h]===key)remap[i]=prev
    else {
      cells[h]=i+1
      keys[h]=key
      remap[i]=i
    }
  }
  const reduced=new original.constructor(original.length)
  let n=0
  for(let i=0;i<original.length;i+=3){
    const a=remap[original[i]],b=remap[original[i+1]],c=remap[original[i+2]]
    if(a!==b&&b!==c&&c!==a){
      reduced[n++]=a
      reduced[n++]=b
      reduced[n++]=c
    }
  }
  return reduced.subarray(0,n)
}

export function crewDetail(root){
  const parts=[]
  const unit=24*(root.userData.stature||1)
  root.traverse(mesh=>{
    const g=mesh.geometry
    if(!mesh.isSkinnedMesh||!g?.index||g.index.count<3600||g.groups.length)return
    const original=g.index.array
    const near=original.length
    const reduced=reduce(g,unit)
    if(!reduced.length||reduced.length>=near)return
    const index=new original.constructor(near+reduced.length)
    index.set(original)
    index.set(reduced,near)
    g.setIndex(new BufferAttribute(index,1))
    g.setDrawRange(0,near)
    parts.push({g,near,medium:reduced.length})
  })
  return pixels=>{
    const full=pixels>=fullPixels
    for(const {g,near,medium} of parts)g.setDrawRange(full?0:near,full?near:medium)
  }
}
