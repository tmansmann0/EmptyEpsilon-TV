import * as T from 'three'

// On ANGLE and WebKit a full 2K sRGB texSubImage2D can stall the render
// thread for several frames. Three r187 uses texImage2D for video frames,
// and shares GL allocations by source + sampler settings. Stage a static
// bitmap as one frame, then retain the regular texture for all drawing.
// Recheck the sharing and colour path before enabling on a new revision.
const unsupported=new WeakSet()
function largePaint(map) {
  return T.REVISION==='187' && map?.colorSpace===T.SRGBColorSpace && !map.onUpdate &&
    map.format===T.RGBAFormat && map.type===T.UnsignedByteType && map.internalFormat===null &&
    map.generateMipmaps && !map.mipmaps.length && map.version && map.source.dataReady &&
    typeof ImageBitmap!=='undefined' && map.image instanceof ImageBitmap &&
    map.image.width*map.image.height>=1024*512
}
function stage(renderer,map) {
  if(renderer.properties.has(map))return
  const frame=new T.VideoTexture(map.image,map.mapping,map.wrapS,map.wrapT,
    map.magFilter,map.minFilter,map.format,map.type,map.anisotropy)
  // Mark the staging texture ready BEFORE borrowing the shared source.
  // Dirtying that source would invalidate every other projector.
  frame.needsUpdate=true
  frame.source=map.source
  frame.colorSpace=map.colorSpace
  frame.generateMipmaps=map.generateMipmaps
  frame.mipmapsAutoUpdate=map.mipmapsAutoUpdate
  frame.flipY=map.flipY
  frame.premultiplyAlpha=map.premultiplyAlpha
  frame.unpackAlignment=map.unpackAlignment
  try {
    // Force hardware sRGB decoding, including the generated mip chain.
    // The real material never uses a video shader or a video colour curve.
    frame.internalFormat=map.internalFormat='SRGB8_ALPHA8'
    renderer.initTexture(frame)
    renderer.initTexture(map)
  }catch{
    // A renderer that cannot stage a frame can still use its normal loader.
    unsupported.add(renderer)
  }finally{
    // WebGPU shares the same source object and chooses its own format.
    map.internalFormat=null
    frame.dispose()
  }
  if(unsupported.has(renderer))renderer.initTexture(map)
}
export function warmTexture(renderer,map) {
  if(renderer.isWebGLRenderer && !unsupported.has(renderer) && largePaint(map))stage(renderer,map)
  else renderer.initTexture(map)
}
function firstUse(renderer) {
  if(!renderer.isWebGLRenderer||unsupported.has(renderer))return
  if(largePaint(this.map))stage(renderer,this.map)
  if(largePaint(this.emissiveMap))stage(renderer,this.emissiveMap)
}
export function preparePaint(material) {
  if(material.onBeforeRender!==T.Material.prototype.onBeforeRender)return
  if(largePaint(material.map)||largePaint(material.emissiveMap))material.onBeforeRender=firstUse
}
