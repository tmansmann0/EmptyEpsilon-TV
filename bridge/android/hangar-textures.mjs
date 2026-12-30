// A 32-bit Android WebView can run out of address space while decoding the
// carrier's embedded textures. Resize only the staged images, before the
// renderer needs to allocate the originals. Keep every mesh and animation.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const align=n=>(n+3)&~3

export function readModel(bytes) {
  const offset=20+bytes.readUInt32LE(12)
  if(bytes.toString('ascii',0,4)!=='glTF' || bytes.readUInt32LE(4)!==2 ||
     bytes.toString('ascii',16,20)!=='JSON' || bytes.readUInt32LE(offset+4)!==0x004e4942 ||
     offset+8+bytes.readUInt32LE(offset)!==bytes.length)throw Error('Expected a two-chunk GLB 2 model')
  const json=JSON.parse(bytes.toString('utf8',20,offset))
  const bin=bytes.subarray(offset+8)
  return {json,bin}
}

// GLB buffer views may appear out of order. Keep their indices, gaps and
// alignment stable, including the binary data after the last image.
export function replaceImages({json,bin},images) {
  const parts=[]
  let cursor=0,delta=0
  const views=json.bufferViews.map((view,index)=>({view,index,offset:view.byteOffset??0}))
  for(const {view,index,offset} of views.sort((a,b)=>a.offset-b.offset)) {
    if(view.buffer!==0 || offset<cursor)throw Error('Overlapping or external GLB buffer')
    view.byteOffset=offset+delta
    const image=images.get(index)
    if(!image)continue
    const length=align(image.length)
    parts.push(bin.subarray(cursor,offset),image,Buffer.alloc(length-image.length))
    cursor=offset+align(view.byteLength)
    delta+=length-align(view.byteLength)
    view.byteLength=image.length
  }
  parts.push(bin.subarray(cursor))
  const data=Buffer.concat(parts)
  json.buffers[0].byteLength=data.length
  const text=Buffer.from(JSON.stringify(json))
  const header=Buffer.alloc(20+align(text.length)+8,32)
  header.write('glTF')
  header.writeUInt32LE(2,4)
  header.writeUInt32LE(header.length+data.length,8)
  header.writeUInt32LE(align(text.length),12)
  header.write('JSON',16)
  text.copy(header,20)
  header.writeUInt32LE(data.length,header.length-8)
  header.writeUInt32LE(0x004e4942,header.length-4)
  return Buffer.concat([header,data])
}

function prepare(directory) {
  const tmp=mkdtempSync(join(tmpdir(),'epsilon-textures-'))
  const models=[]
  try {
    for(const name of readdirSync(directory).filter(file=>file.endsWith('.glb'))) {
      const path=join(directory,name)
      const {json,bin}=readModel(readFileSync(path))
      const files=new Map()
      for(const {bufferView:index,mimeType} of json.images??[]) {
        if(index===undefined)continue
        if(!['image/jpeg','image/png'].includes(mimeType))throw Error('Unsupported GLB image '+mimeType)
        const {byteOffset=0,byteLength}=json.bufferViews[index]
        const file=join(tmp,name+'-'+index+(mimeType==='image/jpeg'?'.jpg':'.png'))
        writeFileSync(file,bin.subarray(byteOffset,byteOffset+byteLength))
        files.set(index,file)
      }
      if(files.size)models.push({path,files})
    }
    const java=join(process.env.JAVA_HOME,'bin','java')
    const tool=fileURLToPath(new URL('./TextureScale.java',import.meta.url))
    execFileSync(java,['-Djava.awt.headless=true','-Xmx384m',tool,'512',tmp],{stdio:'inherit'})
    for(const {path,files} of models) {
      const images=new Map([...files].map(([i,file])=>[i,readFileSync(file)]))
      const model=readModel(readFileSync(path))
      writeFileSync(path+'.tmp',replaceImages(model,images))
      renameSync(path+'.tmp',path)
    }
  } finally {
    rmSync(tmp,{recursive:true,force:true})
  }
}

if(process.argv[1]===fileURLToPath(import.meta.url))prepare(process.argv[2])
