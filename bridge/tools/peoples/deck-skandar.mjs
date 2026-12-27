// Fit and shade a deck copy of Tavi Kel's Blender export.
// Run with node tools/peoples/deck-skandar.mjs, ffmpeg and cwebp on PATH.
import { readFileSync,writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { deflateRawSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { Ray,Triangle,Vector3 } from 'three'

const file=new URL('../../docs/peoples/skandar.glb',import.meta.url)
const bytes=readFileSync(file), jsonLength=bytes.readUInt32LE(12)
const gltf=JSON.parse(bytes.toString('utf8',20,20+jsonLength))
const {images,materials,meshes,nodes,textures,skins,accessors,bufferViews}=gltf
const bin=bytes.subarray(28+jsonLength)
const encode=data=>deflateRawSync(Buffer.from(data.buffer,data.byteOffset,data.byteLength),{level:9}).toString('base64')
function view(i){
  const {byteOffset=0,byteLength,byteStride}=bufferViews[i]
  assert.equal(byteStride,undefined)
  return bin.subarray(byteOffset,byteOffset+byteLength)
}
const formats={5121:Uint8Array,5123:Uint16Array,5126:Float32Array}
function values({componentType,bufferView,byteOffset=0},count){
  return new formats[componentType](bin.buffer,view(bufferView).byteOffset+byteOffset,count)
}
function read(index){
  const a=accessors[index]
  const step={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type],size=a.count*step
  if(a.bufferView!==undefined)return values(a,size)
  const array=new Float32Array(size)
  if(a.sparse){
    const {indices,values:raw,count}=a.sparse
    const ids=values(indices,count),data=values({componentType:a.componentType,...raw},count*step)
    for(let i=0;i<count;i++)array.set(data.subarray(i*step,(i+1)*step),step*ids[i])
  }
  return array
}

// Retain the artist's texel density. The tiling swatches use up to one
// and a half repeats across the circumference of the limbs.
const W=2048,H=1408,atlas=Buffer.alloc(W*H*3,255)
const layout=[
  [1600,24,256,640,384],[1600,700,256,128,384],[0,0,1536,1024,1536],
  [1600,857,256,128,384],[1600,1030,256,128,256],[24,1070,256,640,256,true]
]
function convert(args,input){
  return execFileSync('ffmpeg',['-v','error',...args],{input,maxBuffer:16*1024*1024})
}
for(const [id,{bufferView}] of images.entries()){
  const [x,y,w,h,repeat,swap]=layout[id]
  const rgb=convert(['-i','pipe:0','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],view(bufferView))
  assert.equal(rgb.length,w*h*3)
  for(let i=-16;i<repeat+16;i++)for(let j=-16;j<h+16;j++){
    const px=x+(swap?j:i),py=y+(swap?i:j)
    if(px<0||py<0)continue
    const k=((j+h)%h*w+(i+w)%w)*3,idx=(py*W+px)*3
    atlas[idx]=rgb[k]
    atlas[idx+1]=rgb[k+1]
    atlas[idx+2]=rgb[k+2]
  }
}
const ppm=Buffer.concat([Buffer.from('P6\n'+W+' '+H+'\n255\n'),atlas])
const webp=execFileSync('cwebp',['-quiet','-lossless','-o','-','--','-'],{input:ppm,maxBuffer:10000000})
const skin=skins[0]
assert.equal(skin.joints.length,88)
const rig=skin.joints.map((i,k)=>{
  const {translation,rotation,name}=nodes[i]
  const parent=skin.joints.findIndex(j=>nodes[j].children?.includes(i))
  assert(parent<k)
  return [name,parent,translation,rotation]
})
const parts=meshes.flatMap(m=>m.primitives)
const count=parts.reduce((n,p)=>n+accessors[p.attributes.POSITION].count,0)
assert(count<65536)
const coords=new Float32Array(3*count),normal=new Float32Array(3*count),uv=new Float32Array(2*count)
const bone=new Uint8Array(4*count),weight=new Float32Array(4*count),rgb=new Float32Array(3*count)
const morphs={},index=[],regions=[],iris=[]

// Pin each fold to the outer wrap along the front projection. The three
// corners of the hit triangle supply depth and the body's blend weights.
// This bakes the fit once instead of running a cloth solver on every NPC.
const wrap=meshes.find(m=>m.name==='Wrap • four bound armholes').primitives[0]
const xyz=read(wrap.attributes.POSITION),ids=read(wrap.indices)
const joints=read(wrap.attributes.JOINTS_0),weights=read(wrap.attributes.WEIGHTS_0)
function projectFold(i,lift){
  const ray=new Ray(new Vector3(coords[3*i],coords[3*i+1],.2),new Vector3(0,0,-1))
  const triangle=new Triangle(),hit=new Vector3(),bary=new Vector3()
  for(let j=0;j<ids.length;j+=3){
    triangle.a.fromArray(xyz,3*ids[j])
    triangle.b.fromArray(xyz,3*ids[j+1])
    triangle.c.fromArray(xyz,3*ids[j+2])
    if(!ray.intersectTriangle(triangle.a,triangle.b,triangle.c,false,hit)||hit.z<=0)continue
    coords[3*i+2]=hit.z+lift
    triangle.getBarycoord(hit,bary)
    const blend=new Map()
    for(let k=0;k<3;k++)for(let n=0;n<4;n++){
      const p=4*ids[j+k]+n,w=weights[p]*bary.getComponent(k)
      if(w>0)blend.set(joints[p],(blend.get(joints[p])||0)+w)
    }
    assert(blend.size<=4)
    let p=4*i
    weight.fill(0,p,p+4)
    for(const [id,w] of blend){
      bone[p]=id
      weight[p++]=w
    }
    return
  }
  throw new Error('Lapel no longer overlaps the front of the wrap')
}

// Match the two shin axes in make_leg(). The 16-sided brass hoops must
// clear the tips of the 12-sided leather straps even between vertices.
function fitCostume(mesh,name,start,n,triangles){
  if(name==='clasp'){
    const point=new Vector3(),axis=new Vector3(),radial=new Vector3()
    for(let i=start;i<start+n;i++){
      point.fromArray(coords,i*3)
      const side=Math.sign(point.x)
      axis.set(side*13,-207,-10).normalize()
      radial.set(side*.166,.566,.02).sub(point)
      radial.addScaledVector(axis,-radial.dot(axis)).normalize()
      point.addScaledVector(radial,-.0028).toArray(coords,i*3)
    }
  }
  if(mesh==='Waist and knot'){
    for(let i=start;i<start+n;i++){
      const y=3*i+1
      coords[y]-=.245*(coords[y]-1.12)
    }
  }
  if(name==='pants'){
    for(let i=start;i<start+n;i++){
      const k=i*3,f=Math.max(0,Math.min(1,(coords[k+1]-.847)/.21))
      coords[k]*=1-.18*f
      coords[k+2]*=1-.21*f
    }
  }
  if(mesh==='Wrap • four bound armholes'){
    // Tuck the hidden shirt tail under the moving riding panels.
    for(let i=start;i<start+n;i++){
      const k=3*i,f=Math.max(0,(1.136-coords[k+1])/.11)
      coords[k]*=1-.14*f
      coords[k+2]*=1-.22*f
    }
  }
  if(mesh==='Piping and front folds'&&['braid','edge','coat','border'].includes(name)){
    // The raised wrap shares a material with the arm openings. Follow the
    // connected strip from its tail, leaving the bound armholes alone.
    const strip=new Set()
    for(let i=0;i<n;i++){
      if(name==='coat'||name==='border'||coords[3*(i+start)+1]<1.20)strip.add(i)
    }
    if(strip.size<n){
      const links=Array.from({length:n},()=>[])
      for(let i=0;i<triangles.length;i+=3){
        const a=triangles[i],b=triangles[i+1],c=triangles[i+2]
        links[a].push(b,c)
        links[b].push(a,c)
        links[c].push(a,b)
      }
      for(const i of strip)for(const j of links[i])strip.add(j)
    }
    for(const i of strip){
      const k=3*(start+i),x=coords[k],y=coords[k+1]
      if(y>1.4)continue
      const u=Math.max(0,(1.36-y)/.17)
      // Turn both outside selvedges back into the wrap to close the gap
      // visible edge-on. Positions are in metres along the S2 diagonal.
      const across=x-(.054-.52*(1.588-y))
      const edge=Math.max(0,-across/.012,(across-.034)/.012)
      const lift={border:.005,coat:.008,braid:.011,edge:.013}[name]
      if(x<-.046)coords[k]=-.046-.05*Math.tanh((-x-.046)/.05)
      coords[k+1]-=.024*u*u*u
      projectFold(start+i,(lift-(lift+.001)*edge**4)*Math.min(1,(y-1.19)/.035))
    }
  }
}

// The source marks whole cloth panels flat. Rejoin coincident face corners
// for lighting only, within each material. Weight by corner angle so the
// diagonal of a triangulated quad doesn't skew a highlight along a sleeve.
// Keep the authored splits at hard edges (caps, sole, flaps and buckles).
function smoothFabric(name,start,n,triangles){
  if(!['coat','pants','leather','boot','border','braid','edge','sash','wrist','cuff','clasp'].includes(name))return
  const points=new Map(),groups=[]
  for(let i=0;i<n;i++){
    const pos=new Vector3().fromArray(coords,3*(start+i))
    const key=pos.toArray().join(',')
    if(!points.has(key))points.set(key,[])
    const options=points.get(key)
    const ref=new Vector3().fromArray(normal,3*(start+i))
    let group=options.find(g=>g.ref.dot(ref)>.5)
    if(!group){
      group={pos,ref,sum:new Vector3()}
      options.push(group)
    }
    groups.push(group)
  }
  const a=new Vector3(),b=new Vector3(),face=new Vector3()
  for(let i=0;i<triangles.length;i+=3)for(let j=0;j<3;j++){
    const g=groups[triangles[i+j]]
    a.subVectors(groups[triangles[i+(j+1)%3]].pos,g.pos)
    b.subVectors(groups[triangles[i+(j+2)%3]].pos,g.pos)
    face.crossVectors(a,b).normalize()
    g.sum.addScaledVector(face,a.angleTo(b))
  }
  for(const [i,{sum}] of groups.entries()){
    if(sum.lengthSq()>0)sum.normalize().toArray(normal,3*(start+i))
  }
}
let start=0
for(const m of meshes)for(const p of m.primitives){
  const a=p.attributes,n=accessors[a.POSITION].count
  regions.push([materials[p.material].name,start,n])
  coords.set(read(a.POSITION),start*3)
  normal.set(read(a.NORMAL),start*3)
  bone.set(read(a.JOINTS_0),start*4)
  weight.set(read(a.WEIGHTS_0),start*4)
  const triangles=read(p.indices)
  fitCostume(m.name,materials[p.material].name,start,n,triangles)
  smoothFabric(materials[p.material].name,start,n,triangles)
  for(const id of triangles)index.push(start+id)
  const mat=materials[p.material].pbrMetallicRoughness
  const dye=mat.baseColorFactor?.slice(0,3)||[1,1,1]
  const source=read(a.TEXCOORD_0)
  const tex=mat.baseColorTexture&&textures[mat.baseColorTexture.index].source
  const [x,y,w,h,,swap]=layout[tex]??[1100,1190,0,0]
  for(let i=0;i<n;i++){
    const u=source[2*i]*w,v=source[2*i+1]*h
    uv[2*(i+start)]=(x+(swap?v:u))/W
    uv[2*(i+start)+1]=(y+(swap?u:v))/H
    rgb.set(dye,3*(start+i))
    if(materials[p.material].name==='iris'){
      // Only recolor the gold in the painted iris. Neutral highlights,
      // dark pupils and lid edges share the very same swatch.
      const id=3*(Math.floor(x+u)+W*Math.floor(y+v))
      const r=atlas[id],g=atlas[id+1],b=atlas[id+2]
      const mask=Math.min(1,(r-b-16)/60,(g-b-7)/33)
      iris.push(Math.round(255*Math.max(0,mask)))
    }
  }
  for(const [j,t] of (p.targets||[]).entries()){
    const attr=read(t.POSITION)
    const name=m.extras.targetNames[j],d=morphs[name]??=[]
    for(let i=0;i<n;i++){
      const x=attr[3*i],y=attr[3*i+1],z=attr[3*i+2]
      if(x||y||z)d.push(start+i,x,y,z)
    }
  }
  start+=n
}
const morph=Object.fromEntries(Object.entries(morphs).map(([k,d])=>[k,encode(new Float32Array(d))]))
const payload={rig,regions,iris:encode(new Uint8Array(iris)),inv:encode(read(skin.inverseBindMatrices)),xyz:encode(coords),normal:encode(normal),uv:encode(uv),
  bone:encode(bone),weight:encode(weight),rgb:encode(rgb),index:encode(new Uint16Array(index)),morph,
  image:'data:image/webp;base64,'+webp.toString('base64')}
const out=new URL('../../client/space/cast/deck/skandar-data.js',import.meta.url)
const body='// Generated by tools/peoples/deck-skandar.mjs from docs/peoples/skandar.glb\nexport default '+JSON.stringify(payload,null,2)+'\n'
writeFileSync(out,body)
console.log(count,'vertices',index.length/3,'triangles',Object.keys(morph).length,'shape keys',body.length,'bytes')
