import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {readModel,replaceImages} from '../android/hangar-textures.mjs'
import {packBitmapOptions} from '../client/classic-model.js'
import {packEntries,packs} from '../client/classic-data.js'
import {mobileGraphics} from '../client/space/mobile-graphics.js'
import {Group} from 'three'
import {apronDetail} from '../client/space/hangar/apron-detail.js'

test('mobile browsers share handheld limits without downgrading touch laptops',()=>{
  assert.equal(mobileGraphics({userAgent:'Android'}),true)
  assert.equal(mobileGraphics({userAgent:'iPhone'}),true)
  assert.equal(mobileGraphics({platform:'MacIntel',maxTouchPoints:5}),true)
  assert.equal(mobileGraphics({platform:'MacIntel',maxTouchPoints:0}),false)
  assert.equal(mobileGraphics({platform:'Win32',maxTouchPoints:10}),false)
})
test('Android batches distant deckhands and retires old rigs across camera sweeps',t=>{
  const root=new Group(),team=apronDetail(root,undefined,true)
  t.after(()=>team.dispose())
  const rigs=root.getObjectByName('Nearby deckhands')
  for(let lens=0;lens<7;lens++) {
    const batched=[]
    team.begin()
    for(let i=0;i<18;i++) {
      assert.ok(team.offer({x:i,y:0,z:0,yaw:0,seed:lens*18+i,species:'human',
        role:'guest',outfit:'jacket',action:'dance',time:1.32},30+i))
    }
    assert.equal(team.finish({add:p=>batched.push(p.x)},true),false)
    assert.equal(rigs.children.filter(r=>r.visible).length,8)
    assert.deepEqual(batched,[9,8,7,6,5,4,3,2,1,0])
  }
  // An ordinary camera pass drops the old, no-longer-visible actors.
  for(let i=0;i<3;i++){team.begin();team.finish({})}
  assert.ok(rigs.children.length<=48)
})

test('Android scales large packed PNGs by their header, including legacy .jpg entries',()=>{
  let resized=0,misnamed=0
  for(const pack of packs) {
    const bytes=readFileSync(new URL('../../packs/'+pack,import.meta.url))
    const directory=packEntries(bytes.subarray(0,65536),pack)
    for(const [name,{start,end}] of directory) {
      const entry=bytes.subarray(start,end+1)
      const opts=packBitmapOptions(entry,true)
      assert.equal(packBitmapOptions(entry,false).resizeWidth,undefined)
      if(entry.toString('hex',0,8)!=='89504e470d0a1a0a') {
        assert.equal(opts.resizeWidth,undefined)
        continue
      }
      const w=entry.readUInt32BE(16),h=entry.readUInt32BE(20)
      if(name.endsWith('.jpg'))misnamed++
      if(Math.max(w,h)<=512)assert.equal(opts.resizeWidth,undefined)
      else {
        resized++
        assert.equal(Math.max(opts.resizeWidth,opts.resizeHeight),512)
        assert.equal(opts.resizeWidth*h,opts.resizeHeight*w)
      }
    }
  }
  assert.ok(resized>0 && misnamed>0)
})

test('Android hangar image replacement preserves every non-image buffer and scene reference',()=>{
  const path=new URL('../client/assets/hangar/',import.meta.url)
  const slice=(bin,{byteOffset=0,byteLength})=>bin.subarray(byteOffset,byteOffset+byteLength)
  let replaced=0
  for(const name of readdirSync(path).filter(n=>n.endsWith('.glb'))) {
    const bytes=readFileSync(new URL(name,path))
    const original=readModel(bytes)
    const images=new Map()
    for(const {bufferView:i} of original.json.images??[]) {
      if(i!==undefined)images.set(i,Buffer.alloc(3+i%7,++replaced%256))
    }
    if(!images.size)continue
    const result=readModel(replaceImages(readModel(bytes),images))
    assert.equal(result.json.buffers[0].byteLength,result.bin.length)
    assert.equal(result.bin.length%4,0)
    for(const [i,view] of original.json.bufferViews.entries()) {
      const updated=result.json.bufferViews[i]
      assert.equal(updated.byteOffset%4,(view.byteOffset??0)%4)
      assert.ok(slice(result.bin,updated).equals(images.get(i)??slice(original.bin,view)),name+' #'+i)
    }
    for(const {json} of [original,result]) {
      delete json.buffers
      delete json.bufferViews
    }
    assert.deepEqual(result.json,original.json,name)
  }
  assert.ok(replaced>0)
})
