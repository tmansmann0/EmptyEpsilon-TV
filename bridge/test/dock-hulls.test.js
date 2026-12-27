import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { disposeAssembly } from '../client/space/hangar/assembly.js'
import { exteriorHull } from '../client/space/hangar/hulls.js'
import { hullSize,hullTiles } from '../client/space/hangar/hull-sheet.js'

const styles=['orbital','carrier']
const data=file=>readFileSync(new URL('../client/assets/hangar/hull-'+file,import.meta.url))

test('pressure hulls fit their berth envelopes and use one indexed skin per moving part',()=>{
  const normal=new T.Vector3()
  const tri=new T.Triangle()
  for(const style of styles) {
    const {root,ring}=exteriorHull(style)
    const body=root.children[0]
    const box=new T.Box3().setFromObject(body)
    assert.ok(box.min.z>-1.05&&box.max.z<24)
    assert.ok(box.max.x<16&&box.min.x>-16)
    assert.ok(box.max.y<15&&box.min.y>-15)
    assert.equal(root.children.length,style==='orbital'?3:2)
    assert.equal(Boolean(ring),style==='orbital')
    if(ring) {
      assert.equal(ring.parent,root)
      assert.equal(body.material,ring.material)
    }
    let count=0
    for(const mesh of root.children) {
      const {attributes:{position,uv,color,normal:n},index}=mesh.geometry
      count+=index.count/3
      assert.ok(position.array.every(Number.isFinite))
      assert.equal(color.count,position.count)
      assert.equal(uv.count,position.count)
      assert.ok(index.array.every(id=>id<position.count))
      for(let i=0;i<index.count;i+=3){
        tri.setFromAttributeAndIndices(position,index.getX(i),index.getX(i+1),index.getX(i+2))
        assert.ok(tri.getArea()>1e-8,'degenerate panel')
      }
      if(mesh.material.transparent){
        assert.equal(mesh.material.forceSinglePass,true)
        assert.equal(mesh.material.depthWrite,false)
        continue
      }
      const tiles=Object.values(hullTiles)
      for(let i=0;i<position.count;i++){
        assert.ok(Math.abs(normal.fromBufferAttribute(n,i).length()-1)<1e-5)
        const u=uv.getX(i)*hullSize[0],v=uv.getY(i)*hullSize[1]
        assert.ok(tiles.some(([x,y,w,h])=>x<=u&&u<=x+w&&y<=v&&v<=y+h),'UV leaves its trim')
        if(mesh===ring){
          const r=Math.hypot(position.getX(i),position.getY(i))
          assert.ok(r>14.6&&r<18.5,'habitat interferes with hub')
        }
      }
    }
    assert.ok(count<(ring?5400:3600),style+' submitted '+count+' triangles')
    disposeAssembly(root)
  }
})

test('all five lanes and mitred corners remain clear to the terminal, with the sill behind the trim',()=>{
  const ray=new T.Raycaster()
  ray.ray.direction.set(0,0,1)
  for(const style of styles) {
    const {root,ring}=exteriorHull(style)
    if(ring)ring.rotation.z=.271
    root.updateMatrixWorld()
    const solids=root.children.filter(m=>!m.material.transparent)
    function first(x,y){
      ray.ray.origin.set(x,y,-2)
      return ray.intersectObjects(solids,false)[0]?.point.z
    }
    for(const x of [-10.228,-9.79,-8.55,-6.74,-4.6,-2.3,0,2.3,4.6,6.74,8.55,9.79,10.228]){
      const clip=Math.max(0,Math.abs(x)-9.81)
      for(const y of [-2.24+clip,-1.3,.34,1.7,2.92-clip]){
        const z=first(x,y)
        assert.ok(z>18.93&&z<20.52,'pressure opening at '+[x,y,z])
      }
    }
    for(const s of [-1,1]) {
      assert.ok(first(s*10.45,.34)<-.42)
      assert.ok(first(s*10.46,-2.36)<-.42)
      assert.ok(first(s*10.22,2.87)<-.42)
      for(const x of [0,4.6,8.55,9.84]) {
        assert.ok(first(s*x,-2.48)<-.42)
        assert.ok(first(s*x,3.11)<-.42)
      }
    }
    disposeAssembly(root)
  }
})

test('enamel, relief and radiance cover the same padded islands in at most three megapixels',()=>{
  const coat=data('coat.jpg'),relief=data('normal.jpg'),light=data('light.png')
  function dimensions(jpeg) {
    const frame=jpeg.indexOf(Buffer.from([255,192]))
    assert.ok(frame>0)
    return [jpeg.readUInt16BE(frame+7),jpeg.readUInt16BE(frame+5)]
  }
  assert.deepEqual(dimensions(coat),hullSize)
  const half=hullSize.map(n=>n/2)
  assert.deepEqual(dimensions(relief),half)
  assert.deepEqual([light.readUInt32BE(16),light.readUInt32BE(20)],half)
  assert.ok(hullSize[0]*hullSize[1]*1.5<=3*1024**2)
  assert.ok(coat.length+relief.length+light.length<=1100*1024)
  const tiles=Object.values(hullTiles)
  for(const [i,[x,y,w,h]] of tiles.entries()){
    assert.ok(x>=4&&y>=4&&x+w<=hullSize[0]-4&&y+h<=hullSize[1]-4)
    for(const [a,b,u,v] of tiles.slice(i+1))
      assert.ok(x+w+8<=a||a+u+8<=x||y+h+8<=b||b+v+8<=y)
  }
})

test('both stations can share paint, retire during loading and release each bitmap exactly once',async t=>{
  let fetches=0,closed=0,released=0
  const api={
    document:{},
    async fetch(url) {
      assert.ok(url.startsWith('/assets/hangar/hull-'))
      fetches++
      return {ok:true,blob:async()=>data(url.slice('/assets/hangar/hull-'.length))}
    },
    async createImageBitmap(bytes) {
      assert.ok(bytes.length)
      return {close(){closed++}}
    },
  }
  for(const [key,value] of Object.entries(api)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
    globalThis[key]=value
  }
  const early=exteriorHull('orbital').root
  disposeAssembly(early)
  const a=exteriorHull('orbital').root,b=exteriorHull('carrier').root
  const [cancelled,m,n]=await Promise.all([early,a,b].map(o=>o.userData.ready))
  assert.equal(cancelled,null)
  assert.equal(closed,3)
  assert.equal(fetches,6)
  assert.equal(m.normalMap.colorSpace,T.NoColorSpace)
  assert.equal(m.map.colorSpace,T.SRGBColorSpace)
  assert.equal(m.emissiveMap.colorSpace,T.SRGBColorSpace)
  for(const slot of ['map','normalMap','emissiveMap']){
    assert.equal(m[slot],n[slot])
    assert.equal(m[slot].flipY,false)
    m[slot].addEventListener('dispose',()=>released++)
  }
  disposeAssembly(a)
  await Promise.resolve()
  assert.equal(released,0)
  assert.equal(closed,3)
  disposeAssembly(b)
  await Promise.resolve()
  assert.equal(released,3)
  assert.equal(closed,6)
})
