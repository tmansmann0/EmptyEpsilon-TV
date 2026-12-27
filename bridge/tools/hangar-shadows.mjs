// Sample the solid angle occupied by each real mesh under an area light.
// Output a single-channel shadow atlas, in the local metre space of the
// authored pivots. Run offline, once per hull change, never during play.
import * as T from 'three'
import { readFileSync,writeFileSync,openSync,closeSync,readSync } from 'node:fs'
import { deflateSync,crc32 } from 'node:zlib'
import { resolve } from 'node:path'
import { models } from '../legacy/catalog-data.js'
import { packs,packEntries } from '../client/classic-data.js'
import { geometryFor } from '../client/classic-model.js'
import { visitingShips } from '../client/visiting-ships.js'
import { hullExtents } from '../client/hull-extents.js'
import { withHulls } from '../test/fixtures/hulls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const base=resolve(import.meta.dirname,'..'),table=new Map(),files=[]
const cell=160,columns=10,samples=48,guard=6
const tiles=[],keys=new Map(),lookup=new Map()
const {abs,floor,ceil,min,max,sin,cos,sqrt,round}=Math

function png(width,height,bytes){
  const word=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
  function chunk(id,data) {
    const record=Buffer.concat([Buffer.from(id),data])
    return Buffer.concat([word(data.length),record,word(crc32(record))])
  }
  const lines=Buffer.alloc(height*(width+1))
  for(let y=0;y<height;y++)lines.set(bytes.subarray(y*width,(y+1)*width),y*(width+1)+1)
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR',Buffer.concat([word(width),word(height),Buffer.from([8,0,0,0,0])])),
    chunk('IDAT',deflateSync(lines,{level:9})),chunk('IEND',Buffer.alloc(0))])
}

function raster(verts,tri,ox,oz,scale,width,height) {
  const n=width*height,coverage=new Float32Array(n),light=new Uint8Array(n)
  const projected=new Float32Array(verts.length/3*2)
  const weight=new Uint8Array(verts.length/3)
  // Project a stratified disc of overhead lights. The lower the surface,
  // the shorter its penumbra. Only the nearest obstruction contributes to
  // a ray, including at overlapping decks and twin nacelles.
  for(let k=0;k<samples;k++){
    const a=k*2.3999632297,r=.64*((k+.5)/samples)**.81
    const dx=.056+r*cos(a),dz=.044+r*sin(a)
    for(let i=0,j=0;i<verts.length;i+=3,j+=2){
      const y=max(0,verts[i+1])
      projected[j]=(verts[i]-ox+dx*y)*scale-.5
      projected[j+1]=(verts[i+2]-oz+dz*y)*scale-.5
      if(!k)weight[i/3]=round(255*(.54+.24*Math.exp(-y/1.36)))
    }
    light.fill(0)
    for(let i=0;i<tri.length;i+=3){
      const a=tri[i],b=tri[i+1],c=tri[i+2]
      const ax=projected[2*a],ay=projected[2*a+1]
      const bx=projected[2*b],by=projected[2*b+1]
      const cx=projected[2*c],cy=projected[2*c+1]
      const x0=max(0,ceil(min(ax,bx,cx))),x1=min(width-1,floor(max(ax,bx,cx)))
      const y0=max(0,ceil(min(ay,by,cy))),y1=min(height-1,floor(max(ay,by,cy)))
      if(x1<x0||y1<y0)continue
      const u=bx-ax,v=by-ay,m=cx-ax,l=cy-ay,det=u*l-v*m
      if(abs(det)<.00001)continue
      const s=l/det,t=-v/det,w=weight[a],p=weight[b]-w,q=weight[c]-w
      for(let y=y0;y<=y1;y++){
        let i=y*width+x0
        let j=((x0-ax)*l-(y-ay)*m)/det,h=((y-ay)*u-(x0-ax)*v)/det
        for(let x=x0;x<=x1;x++,i++,j+=s,h+=t)
          if(j>=0&&h>=0&&j+h<=1)light[i]=max(light[i],w+j*p+h*q)
      }
    }
    for(let i=0;i<n;i++)coverage[i]+=light[i]
  }
  const data=new Uint8Array(n)
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
    const i=y*width+x
    const blur=coverage[i]*4+2*(coverage[i-1]+coverage[i+1]+coverage[i-width]+coverage[i+width])
      +coverage[i-width-1]+coverage[i-width+1]+coverage[i+width-1]+coverage[i+width+1]
    const border=min(1,min(x,y,width-x-1,height-y-1)/guard)
    data[i]=round(blur*border/(16*samples))
  }
  return data
}

const point=new T.Vector3()
function bake(name,root) {
  root.updateMatrixWorld(true)
  const bounds=new T.Box3(),verts=[],tri=[]
  root.traverseVisible(m=>{
    if(!m.isMesh||m.material.transparent&&m.material.opacity<.16)return
    const g=m.geometry
    const start=verts.length/3
    for(let i=0;i<g.attributes.position.count;i++){
      m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld)
      bounds.expandByPoint(point)
      verts.push(point.x,point.y,point.z)
    }
    const index=g.index?.array
    for(let i=0;i<(index?.length??g.attributes.position.count);i++)tri.push(start+(index?index[i]:i))
  })
  if(!verts.length)throw Error('No surfaces for '+name)
  const extent=bounds.getSize(new T.Vector3())
  const pad=max(max(extent.x,extent.z)*.037,bounds.max.y*.68)
  const scale=(cell-2*guard)/(max(extent.x,extent.z)+2*pad)
  const width=ceil((extent.x+2*pad)*scale-1e-6)+2*guard
  const height=ceil((extent.z+2*pad)*scale-1e-6)+2*guard
  const ox=bounds.min.x-pad-guard/scale,oz=bounds.min.z-pad-guard/scale
  const data=raster(verts,tri,ox,oz,scale,width,height)
  lookup.set(name,tiles.length)
  tiles.push({data,width,height,pose:[ox,oz,width/scale,height/scale].map(x=>round(x*1000)/1000)})
}

for(const file of packs){
  const header=Buffer.alloc(65536),fd=openSync(resolve(base,'../packs',file),'r')
  files.push(fd)
  readSync(fd,header,0,header.length,0)
  for(const [key,value] of packEntries(header,fd))table.set(key,value)
}
for(const [id,model] of Object.entries(models)){
  const render=model.mesh_render
  if(hullExtents[id][5]>180)continue
  const fingerprint=JSON.stringify([render.mesh,render.scale,render.mesh_offset])
  if(keys.has(fingerprint)){lookup.set(id,keys.get(fingerprint));continue}
  const entry=table.get(render.mesh)
  const data=entry?Buffer.alloc(entry.end-entry.start+1):readFileSync(resolve(base,'../resources',render.mesh))
  if(entry)readSync(entry.archive,data,0,data.length,entry.start)
  const g=geometryFor(render,data)
  g.computeBoundingBox()
  const mesh=new T.Mesh(g)
  mesh.scale.setScalar(100)
  mesh.position.y=1.26-100*g.boundingBox.min.y
  bake(id,mesh)
  keys.set(fingerprint,lookup.get(id))
  mesh.material.dispose()
  g.dispose()
}
for(const fd of files)closeSync(fd)

await withHulls(async()=>{
  const load=async name=>(await new GLTFLoader().loadAsync('/assets/hangar/'+name+'.glb')).scene
  const names=['shop-craft','shop-craft-interceptor','cargo-launch','racers','liner','salvager','ferry','overhaul','taxi','freight-tug','forecourt']
  for(const name of names)bake(name,await load(name+'-far'))
  const port=await load('transfer-port-lod')
  const lip=port.getObjectByName('Bridge')
  lip.removeFromParent()
  bake('port',port)
  bake('port-ramp',lip)
  // Take the outline from the actual resting ship, including the struts.
  // The smaller flight-line mesh has gear already fused into the hull.
  const banks=new Map()
  for(const [id,{bank,flyby}] of Object.entries(visitingShips)){
    if(flyby)continue
    if(!banks.has(bank))banks.set(bank,await load(bank))
    const model=banks.get(bank)
    const berth=new T.Group()
    for(const part of ['hull','gear','work','work2']){
      const mesh=model.getObjectByName(id+'-'+part)
      if(mesh)berth.add(mesh)
    }
    bake('visitor-'+id,berth)
  }
  const yard=await load('yard-robots')
  for(const id of ['A','B','C','D'])bake('yard-'+id,yard.getObjectByName(id+'-far'))
  const cart=yard.getObjectByName('Cart-far')
  // Cart's origin is its drawbar pin, 206 mm above the deck.
  cart.position.y+=.206
  bake('yard-cart',cart)
  const kit=await load('road-fleet')
  for(const kind of ['bus','tractor','trailer','courier'])bake('road-'+kind,kit.getObjectByName(kind+'-low'))
})

// Auxiliary contacts for narrow tread patches and rectangular bases.
// Unlike a circular blob, each has a flat weight-bearing centre.
for(const [name,w,d,h,y] of [['plinth',1,1,.64,.49],['sill',1,1,.19,.18]]){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d))
  mesh.position.y=y
  bake(name,mesh)
  mesh.geometry.dispose()
  mesh.material.dispose()
}
for(const [name,rx,h,level] of [['shoe',.44,.136,.133],['pool',.393,.411,.717]]){
  const mesh=new T.Mesh(new T.SphereGeometry(1,20,12))
  mesh.scale.set(rx,h,rx)
  mesh.position.y=level
  bake(name,mesh)
  mesh.geometry.dispose()
  mesh.material.dispose()
}
const width=columns*cell,height=ceil(tiles.length/columns)*cell,atlas=new Uint8Array(width*height)
const poses=[]
for(const [i,tile] of tiles.entries()){
  const x=(i%columns)*cell,y=floor(i/columns)*cell
  for(let row=0;row<tile.height;row++)
    atlas.set(tile.data.subarray(row*tile.width,(row+1)*tile.width),(y+row)*width+x)
  poses.push([...tile.pose,x,y,tile.width,tile.height])
}
const image=png(width,height,atlas)
writeFileSync(resolve(base,'client/assets/hangar/grounding.png'),image)
writeFileSync(resolve(base,'client/space/hangar/shadow-data.js'),
  '// Generated by tools/hangar-shadows.mjs. Pivot-relative metres, then atlas pixels.\n'+
  'export const shadowSize=['+width+','+height+']\nexport const shadowRect=[\n  '+poses.map(p=>JSON.stringify(p)).join(',\n  ')+'\n]\n'+
  'export const shadowIndex='+JSON.stringify(Object.fromEntries(lookup),null,2)+'\n')
console.log(lookup.size,'hulls',poses.length,'unique silhouettes',width,height,image.length,'bytes')
