// JS port of src/packResourceProvider.cpp and the mesh layouts in src/mesh.cpp.
// The game distributes complete original packs. A view can ask for just the
// byte ranges it needs without materializing texture or model files on disk.
export const packs = ['Angryfly.pack','Asteroids.pack','msgamedev-1.pack','msgamedev-2.pack']
const utf8 = new TextDecoder('utf-8',{fatal:true})
const directorySize = 65536

export function packEntries(bytes,archive) {
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  if (view.getUint32(0)!==0) throw Error('Unsupported resource pack version')
  const entries = new Map(), count = view.getUint32(4)
  if (count>8192) throw Error('Invalid pack entry count')
  let at=8
  for (let i=0;i<count;i++) {
    const length=bytes[at++]
    const name=utf8.decode(bytes.subarray(at,at+length))
    at+=length
    const start=view.getUint32(at), size=view.getUint32(at+4)
    if (!length || !size || start<at+8 || size>64*1024*1024) throw Error('Invalid pack entry')
    entries.set(name,{archive,start,end:start+size-1})
    at+=8
  }
  return entries
}

const whole=new Map()
let index
async function range(archive,start,end) {
  if (whole.has(archive)) return (await whole.get(archive)).subarray(start,end+1)
  const url='/classic/packs/'+archive
  if (typeof __ANDROID_BUILD__!=='undefined' && __ANDROID_BUILD__) {
    // WebView can seek a Range request again after shouldInterceptRequest
    // has already sliced the stream. Request an exact local resource instead.
    const response=await fetch(url+'?slice='+start+'-'+end)
    if (!response.ok) throw Error('Unavailable local pack slice: '+archive+' ('+response.status+')')
    const bytes=new Uint8Array(await response.arrayBuffer())
    if(bytes.length!==end-start+1)throw Error('Incomplete local pack slice: '+archive)
    return bytes
  }
  const response=await fetch(url,{headers:{Range:'bytes='+start+'-'+end}})
  if (!response.ok) throw Error('Resource pack unavailable: '+archive)
  // A static server is permitted to ignore Range and return the entire file.
  if (response.status===200) {
    const bytes=response.arrayBuffer().then(b=>new Uint8Array(b))
    whole.set(archive,bytes)
    return (await bytes).subarray(start,end+1)
  }
  const bytes=new Uint8Array(await response.arrayBuffer())
  if (response.status!==206 || bytes.length!==end-start+1) throw Error('Incomplete asset range')
  return bytes
}
async function directory() {
  return new Map((await Promise.all(packs.map(async pack=>
    [...packEntries(await range(pack,0,directorySize-1),pack)]))).flat())
}

export async function asset(name) {
  if (typeof name!=='string' || !name.length || name.includes('..') || name.startsWith('/') ||
      !/^[A-Za-z0-9_./, -]+$/.test(name)) throw Error('Invalid game resource')
  if (name.startsWith('mesh/')) {
    const response=await fetch('/classic/resources/'+name)
    if (!response.ok) throw Error('Missing '+name)
    return new Uint8Array(await response.arrayBuffer())
  }
  index ??= directory().catch(error=>{index=null;throw error})
  const entry=(await index).get(name)
  if (!entry) throw Error('Unknown original resource '+name)
  return range(entry.archive,entry.start,entry.end)
}

export function meshVertices(name,bytes) {
  if (name.endsWith('.model')) {
    // The count in the header is big endian. Each vertex is eight native
    // little endian floats for position, normal and UV, in that order.
    const count=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0)
    if (!count || count%3!==0 || count*32+4!==bytes.length) throw Error('Malformed model '+name)
    const raw=bytes.subarray(4)
    return raw.byteOffset%4===0 ? new Float32Array(raw.buffer,raw.byteOffset,count*8)
      : new Float32Array(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
  }
  if (!name.endsWith('.obj')) throw Error('Unsupported mesh type')
  const points=[], normals=[], uvs=[], data=[]
  function vertex(s) {
    const [v,t,n]=s.split('/').map(Number)
    const p=points[v-1], normal=normals[n-1], uv=uvs[t-1]
    if (!p || !normal || !uv) throw Error('Missing OBJ data in '+name)
    data.push(p[0],p[2],p[1],normal[0],normal[2],normal[1],uv[0],1-uv[1])
  }
  for (const line of utf8.decode(bytes).split(/\r?\n/)) {
    const [type,...fields]=line.trim().split(/\s+/)
    if (type==='v') points.push(fields.map(Number))
    else if (type==='vn') normals.push(fields.map(Number))
    else if (type==='vt') uvs.push(fields.map(Number))
    else if (type==='f') for (let i=2;i<fields.length;i++) {
      vertex(fields[0])
      vertex(fields[i-1])
      vertex(fields[i])
    }
  }
  if (!data.length || data.some(n=>!Number.isFinite(n))) throw Error('Invalid mesh '+name)
  return new Float32Array(data)
}
