import {deflateSync,Inflate} from 'three/addons/libs/fflate.module.js'
import {validateScriptName,validateSource} from '../../legacy/metadata.js'
import {validNonce} from './protocol.js'

const maxFiles=160, maxSourceBytes=24*1024*1024
const maxPackBytes=maxSourceBytes+4+maxFiles*(8+720)
const chunkBytes=8192
export const importFrameLimit=12000
const encoder=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const requestKinds=new Set(['importBegin','importChunk','importEnd','importCancel'])
const responseKinds=new Set(['importAck','importResult'])

function encodePack(scripts) {
  if(!Array.isArray(scripts)||scripts.length<1||scripts.length>maxFiles)throw Error('Choose up to 160 Lua files.')
  const names=new Set(), files=[]
  let total=0, size=4
  for(const file of scripts) {
    const {name,source}=file??{}
    validateScriptName(name)
    const length=validateSource(source,name)
    if(names.has(name))throw Error('Duplicate script '+name+'. Choose the folder to preserve paths.')
    if(/[\uD800-\uDFFF]/u.test(name)||/[\uD800-\uDFFF]/u.test(source))throw Error('Lua files must contain UTF-8 text.')
    if((total+=length)>maxSourceBytes)throw Error('Choose a Lua folder with up to 24 MB of text.')
    names.add(name)
    const path=encoder.encode(name), bytes=encoder.encode(source)
    files.push({path,bytes})
    size+=8+path.length+bytes.length
  }
  const raw=new Uint8Array(size), header=new DataView(raw.buffer)
  header.setUint32(0,files.length)
  let offset=4
  for(const {path,bytes} of files) {
    header.setUint32(offset,path.length)
    header.setUint32(offset+4,bytes.length)
    raw.set(path,offset+8)
    raw.set(bytes,offset+8+path.length)
    offset+=8+path.length+bytes.length
  }
  const compressed=deflateSync(raw,{level:3})
  return compressed.length<raw.length ? {wire:compressed,codec:'deflate',size} : {wire:raw,codec:'raw',size}
}

function decodePack({wire,codec,size}) {
  let raw=wire
  if(codec==='deflate') {
    raw=new Uint8Array(size)
    let written=0
    const inflated=new Inflate(bytes=>{
      if(written+bytes.length>size)throw Error('Invalid compressed Lua folder.')
      raw.set(bytes,written)
      written+=bytes.length
    })
    // Stop after the declared size, even if an untrusted compressed stream
    // would expand far beyond it. Keep each inflate operation bounded, too.
    for(let start=0;start<wire.length;start+=4096) {
      const end=Math.min(start+4096,wire.length)
      inflated.push(wire.subarray(start,end),end===wire.length)
    }
    if(written!==size)throw Error('Invalid compressed Lua folder.')
  }
  const header=new DataView(raw.buffer,raw.byteOffset,raw.byteLength), count=header.getUint32(0)
  if(count<1||count>maxFiles)throw Error('Choose up to 160 Lua files.')
  const names=new Set(), scripts=[]
  let offset=4,total=0
  for(let index=0;index<count;index++) {
    if(offset+8>size)throw Error('Incomplete Lua folder.')
    const pathLength=header.getUint32(offset), length=header.getUint32(offset+4)
    offset+=8
    if(pathLength<1||pathLength>720||length<1||length>1024*1024||offset+pathLength+length>size||(total+=length)>maxSourceBytes)
      throw Error('Invalid or oversized Lua file.')
    const name=validateScriptName(decoder.decode(raw.subarray(offset,offset+pathLength)))
    offset+=pathLength
    const source=decoder.decode(raw.subarray(offset,offset+length))
    offset+=length
    validateSource(source,name)
    if(names.has(name))throw Error('Duplicate script '+name+'. Choose the folder to preserve paths.')
    names.add(name)
    scripts.push({name,source})
  }
  if(offset!==size)throw Error('Unexpected data after the Lua folder.')
  return scripts
}

const usable=(size,max)=>Number.isSafeInteger(size)&&size>0&&size<=max
const detail=message=>String(message||'Unable to import Lua files.').slice(0,600)

// The same reliable authenticated channel carries an upload and its ACKs.
// Each 8 KiB chunk takes three ordinary wire frames. Acknowledging one at
// a time and spacing sends leaves capacity for the relay's 60-frame/s limit,
// including room traffic and heartbeats.
export class ImportSender {
  constructor({send,authorized,pace=80,timeout=20000}) {
    Object.assign(this,{send,authorized,pace,timeout})
  }

  async start(scripts,onProgress) {
    if(this.active)throw Error('An import is already in progress.')
    if(!this.authorized())throw Error('Only the connected bridge admin can import Lua in the lobby.')
    const job=this.active={id:crypto.randomUUID()}
    const report=fraction=>onProgress?.(fraction)
    try {
      report(0)
      const {wire,codec,size}=encodePack(scripts)
      await this.request(job,{kind:'importBegin',codec,size,length:wire.length},0)
      for(let offset=0;offset<wire.length;) {
        await delay(this.pace)
        const end=Math.min(offset+chunkBytes,wire.length)
        const data=btoa(String.fromCharCode(...wire.subarray(offset,end)))
        await this.request(job,{kind:'importChunk',offset,data},end)
        offset=end
        report(.99*(offset/wire.length))
      }
      const mission=await this.request(job,{kind:'importEnd'},null,60000)
      report(1)
      return mission
    } catch(error) {
      if(this.active===job)this.cancel(error.message)
      throw error
    } finally {
      if(this.active===job)this.active=null
    }
  }

  request(job,packet,expected,timeout=this.timeout) {
    if(this.active!==job||!this.authorized())throw Error('The import was interrupted. Return to the lobby and try again.')
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>this.cancel('The TV did not acknowledge the import. Try again.'),timeout)
      job.wait={expected,resolve,reject,timer}
      if(!this.send({...packet,id:job.id}))this.cancel('The connection was interrupted during the import.',false)
    })
  }

  receive(packet) {
    if(!responseKinds.has(packet.kind))return false
    const job=this.active, wait=job?.wait
    if(!wait||packet.id!==job.id)return true
    if(packet.kind==='importResult'&&packet.error) {
      this.cancel(detail(packet.error),false)
    } else if(packet.kind==='importAck'&&wait.expected===packet.received||packet.kind==='importResult'&&wait.expected===null&&typeof packet.mission==='string'&&/^import-[a-z0-9_-]{1,80}$/i.test(packet.mission)) {
      clearTimeout(wait.timer)
      job.wait=null
      wait.resolve(packet.mission)
    } else this.cancel('The TV returned an invalid import acknowledgement.')
    return true
  }

  cancel(message,notify=true) {
    const job=this.active
    if(!job)return
    this.active=null
    clearTimeout(job.wait?.timer)
    job.wait?.reject(Error(message))
    if(notify)this.send({kind:'importCancel',id:job.id})
  }
}

export class ImportReceiver {
  constructor({authorized,available,commit,now=()=>Date.now(),timeout=30000}) {
    Object.assign(this,{authorized,available,commit,now,timeout})
  }

  get busy(){return !!this.active}

  acceptsChunk(peer,client,packet) {
    return packet.kind==='importChunk'&&this.owns(peer,client,packet.id)&&!this.active.finishing&&this.authorized(peer,client)
  }

  owns(peer,client,id) {
    return this.active?.peer===peer&&this.active.client===client&&this.active.id===id
  }

  receive(peer,client,packet) {
    if(!requestKinds.has(packet.kind))return false
    if(!validNonce(packet.id))return true
    const reject=message=>client.send({kind:'importResult',id:packet.id,error:detail(message)})
    if(packet.kind==='importBegin') {
      if(!this.authorized(peer,client))reject('Only the connected bridge admin can import Lua in the lobby.')
      else if(this.busy||!this.available())reject('An import is already in progress.')
      else if(!usable(packet.size,maxPackBytes)||packet.size<4||!usable(packet.length,maxPackBytes)||
        (packet.codec==='raw'?packet.length!==packet.size:packet.codec!=='deflate'||packet.length>=packet.size))reject('Invalid or oversized Lua folder.')
      else {
        this.active={peer,client,id:packet.id,wire:new Uint8Array(packet.length),codec:packet.codec,size:packet.size,offset:0,at:this.now()}
        this.ack()
      }
      return true
    }
    if(!this.owns(peer,client,packet.id)) {
      if(packet.kind!=='importCancel')reject('There is no active import for this connection.')
      return true
    }
    const job=this.active
    if(job.finishing)return true
    if(packet.kind==='importCancel')this.active=null
    else if(!this.authorized(peer,client))this.fail('Import requires a connected admin in the lobby.')
    else if(packet.kind==='importChunk') {
      const count=Math.min(chunkBytes,job.wire.length-job.offset), data=packet.data
      if(count===0||packet.offset!==job.offset||typeof data!=='string'||data.length!==Math.ceil(count/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
        this.fail('Invalid or out-of-order Lua upload chunk.')
        return true
      }
      let bytes
      try {bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))} catch {this.fail('Invalid Lua upload chunk.');return true}
      if(bytes.length!==count){this.fail('Incomplete Lua upload chunk.');return true}
      job.wire.set(bytes,job.offset)
      job.offset+=count
      job.at=this.now()
      this.ack()
    } else if(job.offset!==job.wire.length)this.fail('The Lua folder upload is incomplete.')
    else {
      try {
        const scripts=decodePack(job)
        job.finishing=true
        delete job.wire
        Promise.resolve(this.commit(peer,client,scripts)).then(mission=>{
          if(this.active!==job)return
          this.active=null
          client.send({kind:'importResult',id:job.id,mission})
        },error=>{if(this.active===job)this.fail(error.message)})
      } catch(error) {this.fail(error.message)}
    }
    return true
  }

  ack() {
    const job=this.active
    if(!job.client.send({kind:'importAck',id:job.id,received:job.offset}))this.active=null
  }

  fail(message) {
    const job=this.active
    if(!job)return
    this.active=null
    job.client.send({kind:'importResult',id:job.id,error:detail(message)})
  }

  check() {
    const job=this.active
    if(job&&!job.finishing) {
      if(!this.authorized(job.peer,job.client))this.fail('Import requires a connected admin in the lobby.')
      else if(this.now()-job.at>this.timeout)this.fail('The Lua upload timed out. Choose the files again.')
    }
  }

  disconnect(peer) {
    if(this.active?.peer===peer)this.active=null
  }
}
