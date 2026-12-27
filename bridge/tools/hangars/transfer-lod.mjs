// Run from bridge after the Blender exports with node tools/hangars/transfer-lod.mjs.
// Bake the closed flight pose, including the second race intake but no workshop
// furniture. Sample the real paint sheets once, offline (Python 3 + Pillow).
// The runtime only has to upload positions and pigment, no extra textures.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'

const dir=resolve(import.meta.dirname,'../../client/assets/hangar')
const scene=new T.Scene()
const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.73})
await reduce.ready

// The Blender files are single-buffer GLBs with one indexed primitive per
// rigid part. No image loading or headless WebGL context is needed.
function read(name){
  const file=readFileSync(resolve(dir,name+'.glb'))
  const end=20+file.readUInt32LE(12),doc=JSON.parse(file.subarray(20,end))
  const bin=file.subarray(end+8)
  const views=id=>{
    const {byteOffset=0,byteLength,byteStride}=doc.bufferViews[id]
    assert.ok(!byteStride)
    return bin.subarray(byteOffset,byteOffset+byteLength)
  }
  function values(i){
    const {bufferView,componentType,byteOffset=0,count,type}=doc.accessors[i]
    const TArray={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[componentType]
    const data=views(bufferView)
    return new TArray(data.buffer,data.byteOffset+byteOffset,count*({VEC3:3,VEC2:2,SCALAR:1})[type])
  }
  const sheets=new Map()
  function pigment(id) {
    const tex=doc.materials[id].pbrMetallicRoughness.baseColorTexture
    if(!tex)return null
    const source=doc.textures[tex.index].source
    if(!sheets.has(source)){
      const {uri,bufferView}=doc.images[source]
      const input=uri?readFileSync(resolve(dir,uri)):views(bufferView)
      const rgb=execFileSync('python3',['-c',`from PIL import Image
import io,sys
img=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").resize((256,256),Image.Resampling.BOX)
sys.stdout.buffer.write(img.tobytes())`],{input})
      sheets.set(source,rgb)
    }
    return sheets.get(source)
  }
  return function part(key,mirror=false) {
    const node=doc.nodes.find(n=>n.name===key)
    const [m]=doc.meshes[node.mesh].primitives
    const position=values(m.attributes.POSITION),index=values(m.indices),uv=values(m.attributes.TEXCOORD_0)
    const origin=new T.Vector3().fromArray(node.translation||[0,0,0])
    const rotation=new T.Quaternion()
    if(name==='racers'){
      origin.x-=doc.nodes.find(n=>n.name===key.slice(0,key.indexOf('Single')===0?6:4)+'Body').translation[0]
      if(mirror)origin.x=-origin.x
    }else if(key==='Ramp'){
      origin.set(0,.62,-.218)
      rotation.setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
    }else assert.ok(!node.rotation)
    return {position,index,uv,rgb:pigment(m.material),origin,rotation}
  }
}

function batch(name,source,parts,limit) {
  const vertices=[],colors=[],indices=[]
  const p=new T.Vector3(),c=new T.Color()
  for(const key of parts){
    const {position,index,uv,rgb,origin,rotation}=source(key.replace('*',''),key.startsWith('*'))
    const start=vertices.length/3
    for(let n=0;n<position.length;n+=3){
      p.fromArray(position,n).applyQuaternion(rotation).add(origin)
      vertices.push(p.x,p.y,p.z)
      if(rgb) {
        const x=(Math.floor(uv[n/3*2]*256)&255),y=(Math.floor(uv[n/3*2+1]*256)&255)
        const i=(y*256+x)*3
        c.setRGB(rgb[i]/255,rgb[i+1]/255,rgb[i+2]/255,T.SRGBColorSpace)
      }else c.setHex(0x214760)
      colors.push(c.r,c.g,c.b)
    }
    for(const i of index)indices.push(i+start)
  }
  const points=new Float32Array(vertices),tint=new Float32Array(colors)
  const [simple]=reduce.simplifyWithAttributes(new Uint32Array(indices),points,3,tint,3,
    [.032,.032,.032],null,Math.min(3*limit,indices.length),.04,['Permissive','RegularizeLight','Prune'])
  const [map,size]=reduce.compactMesh(simple)
  const positions=new Float32Array(size*3),pigment=new Uint8Array(size*3)
  for(let i=0;i<map.length;i++)if(map[i]<size){
    positions.set(points.subarray(i*3,i*3+3),map[i]*3)
    for(let k=0;k<3;k++)pigment[map[i]*3+k]=Math.round(255*tint[i*3+k])
  }
  assert.ok(simple.length>=90&&simple.length<=limit*4)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(positions,3))
  g.setAttribute('color',new T.BufferAttribute(pigment,3,true))
  g.setIndex(new T.BufferAttribute(new Uint16Array(simple),1))
  const mesh=new T.Mesh(g,material)
  mesh.name=name
  scene.add(mesh)
  console.log(name,simple.length/3,'triangles')
}

const racers=read('racers')
for(const prefix of ['Single','Twin']){
  const keys=names=>names.map(n=>prefix+n)
  batch(prefix,racers,[...keys(['Body','Flash','Intake','Glass','Frame','Fan0','Fan1','Fan2']),'*'+prefix+'Intake'],550)
  batch(prefix+'Livery',racers,keys(['Paint','FramePaint','Control']),524)
}
const freight=read('cargo-launch')
batch('Launch',freight,['Hull','Bow','Engines','Ramp'],920)
batch('LaunchLivery',freight,['Livery'],215)

// GLTFExporter targets browsers. Node's Blob supplies the same asynchronous read.
globalThis.FileReader=class {
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const glb=await new GLTFExporter().parseAsync(scene,{binary:true})
writeFileSync(resolve(dir,'transfer-far.glb'),Buffer.from(glb))
