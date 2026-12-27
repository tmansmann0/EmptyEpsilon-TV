import * as T from 'three'

// Shared by hull shields and engine fires. Use the same noise in all three
// dimensions so multiple windows see one physical plume from different angles.
export let GPU
export function registerVolumeGPU(api) { GPU=api }
export function volumeNoise() { return noise??=mottling() }

let noise
function mottling() {
  const bytes=new Uint8Array(16*16*16*4)
  let seed=7227
  for (let i=0;i<bytes.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    bytes[i]=seed>>>24
  }
  const texture=new T.Data3DTexture(bytes,16,16,16)
  texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping
  // Three's WebGPU mipmap generator expects 2D views.
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}
