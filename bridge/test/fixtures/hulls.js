import { readFile } from 'node:fs/promises'
import { Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Node tests exercise the same GLB parser, hierarchy, materials, pivot
// nodes and transforms as the actual hangar. Image decoding belongs to
// the browser tests. Replace only the URL read and image construction.
export async function withHulls(fn) {
  const previousSelf=globalThis.self
  const loadAsync=GLTFLoader.prototype.loadAsync
  globalThis.self=globalThis
  GLTFLoader.prototype.loadAsync=async function(url,...args) {
    if(!/^\/assets\/hangar\/[a-z0-9-]+\.glb$/.test(url))return loadAsync.call(this,url,...args)
    const buffer=await readFile(new URL('../../client'+url,import.meta.url))
    this.register(parser=>({
      name:'HeadlessTexture',
      beforeRoot(){
        // Keep the production shared-sheet plugin in the load chain.
        parser.loadTexture=async()=>{const map=new Texture();map.flipY=false;return map}
      },
    }))
    return this.parseAsync(buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength),'')
  }
  try{return await fn()}
  finally{
    GLTFLoader.prototype.loadAsync=loadAsync
    if(previousSelf===undefined)delete globalThis.self
    else globalThis.self=previousSelf
  }
}
