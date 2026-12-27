// Run after the Blender exports. Replace only byte-identical JPEG sheets
// with standard glTF relative references. Leave every other image embedded.
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dir=resolve(import.meta.dirname,'../../client/assets/hangar')
const pending=new Map(),sheets=new Map()
function padded(n){return Math.ceil(n/4)*4}

function convert(name,prefix) {
  const path=resolve(dir,name+'.glb')
  const data=readFileSync(path)
  assert.equal(data.readUInt32LE(0),0x46546c67)
  assert.equal(data.readUInt32LE(4),2)
  const end=20+data.readUInt32LE(12)
  assert.equal(data.readUInt32LE(end+4),0x004e4942)
  const doc=JSON.parse(data.subarray(20,end))
  assert.equal(doc.buffers.length,1)
  const bin=data.subarray(end+8)
  const removed=new Set()
  for(const img of doc.images) {
    assert.equal(img.mimeType,'image/jpeg')
    assert.match(img.name,/^[a-z0-9-]+$/i)
    const file=prefix+img.name.toLowerCase()+'.jpg'
    let bytes
    if(img.uri) {
      assert.equal(img.uri,file)
      bytes=readFileSync(resolve(dir,file))
    } else {
      const view=doc.bufferViews[img.bufferView]
      const start=view.byteOffset||0
      bytes=bin.subarray(start,start+view.byteLength)
      removed.add(img.bufferView)
      delete img.bufferView
      img.uri=file
    }
    assert.equal(bytes.readUInt16BE(0),0xffd8)
    if(sheets.has(file))assert.ok(sheets.get(file).equals(bytes),
      file+' differs on '+name+'. Re-export the whole family with the same sheets.')
    sheets.set(file,bytes)
  }
  if(!removed.size)return
  // These Blender exports use a single BIN chunk and plain accessors.
  // Reject layout changes instead of damaging a new animation or rig.
  const ix=new Map(),views=[],parts=[]
  let size=0
  for(const [i,v] of doc.bufferViews.entries()) {
    if(removed.has(i))continue
    assert.equal(v.buffer,0)
    const start=v.byteOffset||0,chunk=bin.subarray(start,start+v.byteLength)
    assert.equal(chunk.length,v.byteLength)
    ix.set(i,views.length)
    views.push({...v,byteOffset:size})
    parts.push(chunk,Buffer.alloc(padded(chunk.length)-chunk.length))
    size+=padded(chunk.length)
  }
  doc.bufferViews=views
  doc.buffers[0].byteLength=size
  const json=Buffer.from(JSON.stringify(doc,(key,value)=>{
    if(key!=='bufferView')return value
    assert.ok(ix.has(value))
    return ix.get(value)
  }))
  const head=Buffer.alloc(20),mid=Buffer.alloc(8)
  data.copy(head,0,0,20)
  head.writeUInt32LE(28+padded(json.length)+size,8)
  head.writeUInt32LE(padded(json.length),12)
  mid.writeUInt32LE(size)
  mid.writeUInt32LE(0x004e4942,4)
  pending.set(path,Buffer.concat([head,json,Buffer.alloc(padded(json.length)-json.length,32),mid,...parts]))
}

for(const name of ['liner','salvager','cargo-launch','transfer-port'])convert(name,'dockyard-')
for(const name of ['shop-craft-far','shop-craft-interceptor-far'])convert(name,'')
if(pending.size) {
  for(const [name,data] of sheets)writeFileSync(resolve(dir,name),data)
  for(const [path,data] of pending)writeFileSync(path,data)
}
console.log('Checked',sheets.size,'shared sheets. Repacked',pending.size,'models.')
