import {deltaFrom,expandDelta} from '../../client/game-delta.js'
import {deflateSync,inflateSync} from 'three/addons/libs/fflate.module.js'

// The invite is only carried in the URL fragment. The service sees an opaque
// rendezvous ID. Both devices verify the code before exchanging game data.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const encoder = new TextEncoder()
const version = 'eetv1'
export const codeOf = value => String(value || '').toUpperCase().replace(/[-\s]/g, '')
export const isCode = code => /^[A-HJ-NP-Z2-9]{8}$/.test(code)
export const pretty = code => code.slice(0,4) + ' ' + code.slice(4)
export const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(n => alphabet[n & 31]).join('')
export const nonce = () => crypto.randomUUID()
export const validNonce = x => typeof x === 'string' && /^[0-9a-f-]{36}$/.test(x)
const hex = data => [...new Uint8Array(data)].map(n => n.toString(16).padStart(2,'0')).join('')

export async function invite(code) {
  if (!isCode(code)) throw Error('Enter the eight characters shown on your TV.')
  const id = version + '-' + hex(await crypto.subtle.digest('SHA-256',encoder.encode(version + '/' + code))).slice(0,32)
  const key = await crypto.subtle.importKey('raw',encoder.encode(code),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  const message = (side,host,guest) => encoder.encode([version,side,host,guest].join('/'))
  return {
    id,
    async sign(...args) {
      return hex(await crypto.subtle.sign('HMAC',key,message(...args)))
    },
    verify(signature,...args) {
      if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature)) return false
      const bytes = Uint8Array.from(signature.match(/../g),pair => parseInt(pair,16))
      return crypto.subtle.verify('HMAC',key,bytes,message(...args))
    },
  }
}

// Bound each WebRTC message, including multibyte call signs. Reliable ordered
// delivery lets every connection keep a single partial snapshot at a time.
const sliceLength = 4000
const maxDecoded = 2*1024*1024
const decoder = new TextDecoder('utf-8',{fatal:true})

// Scenario databases, contact names and beam arrays repeat heavily. Compress
// only the already-redacted station stream, never handshake data or commands.
// A single wire representation is shared by every seat on the same bridge.
function deflateFrame(text) {
  if (text.length < 2048 || text.length > maxDecoded) return text
  const raw = encoder.encode(text)
  if (raw.length>maxDecoded) return text
  const compressed = deflateSync(raw,{level:1})
  if (compressed.length*1.4>=text.length) return text
  let binary=''
  for(let i=0;i<compressed.length;i+=8192)binary+=String.fromCharCode(...compressed.subarray(i,i+8192))
  return JSON.stringify({kind:'packed',size:raw.length,body:btoa(binary)})
}

function inflateFrame({size,body}) {
  if(!Number.isSafeInteger(size) || size<=0 || size>maxDecoded || typeof body!=='string' || body.length>256000)return null
  try {
    const compressed=Uint8Array.from(atob(body),c=>c.charCodeAt(0))
    const bytes=inflateSync(compressed,{out:new Uint8Array(size+1)})
    if(bytes.length!==size)return null
    const frame=JSON.parse(decoder.decode(bytes))
    if(frame?.kind==='frame'||frame?.kind==='delta')return frame
  } catch { /* Request a new full snapshot on corrupt data. */ }
  return null
}
export function write(link, text) {
  if (!link?.open || text.length > 256000) return false
  let offset = 0
  while (text.length - offset > sliceLength) {
    let end = offset + sliceLength
    if (/[\uD800-\uDBFF]/.test(text[end-1])) --end
    if (link.send('+' + text.slice(offset,end)) === false) return false
    offset = end
  }
  return link.send('=' + text.slice(offset)) !== false
}

export function reader(accept, reject, max=256000) {
  let partial = ''
  return value => {
    if (typeof value !== 'string' || value.length > sliceLength+1 ||
        !['+','='].includes(value[0]) || partial.length+value.length-1 > max) {
      partial = ''
      return reject()
    }
    partial += value.slice(1)
    if (value[0] === '+') return
    let data
    try { data = JSON.parse(partial) } catch { partial = ''; return reject() }
    partial = ''
    if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.kind !== 'string') return reject()
    accept(data)
  }
}

// Avoid rebuilding a full frame after every skipped update on a busy relay.
// Only the last successfully sent snapshot is retained per controller.

export class Frames {
  revision = 0
  update(snapshot) {
    this.prior=this.current
    const {room,...state}=snapshot
    this.current=state
    this.full=this.delta=this.packedFull=null
    this.bases=new Map()
    ++this.revision
  }
  wire(previous,compress=false,base,telemetry=false) {
    if(!compress)return this.next(previous)
    if(previous===this.revision-1)base=this.prior
    if(base?.game && this.current.game && previous>0) {
      const key=telemetry?-previous:previous
      if(!this.bases.has(key)) {
        const delta=deltaFrom(base,this.current,previous,this.revision,true,telemetry)
        this.bases.set(key,deflateFrame(delta))
      }
      return this.bases.get(key)
    }
    return this.packedFull??=deflateFrame(this.next(0))
  }
  next(previous) {
    if (this.prior?.game && this.current.game && previous===this.revision-1) {
      return this.delta??=deltaFrom(this.prior,this.current,previous,this.revision,false)
    }
    return this.full ??= JSON.stringify({kind:'frame',revision:this.revision,state:this.current})
  }
}

export function expand(previous,packet) {
  if (packet?.kind==='packed') packet=inflateFrame(packet)
  return expandDelta(previous,packet)
}
