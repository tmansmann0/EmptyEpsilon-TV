import * as T from 'three'

// Resolve the decode before making the image available to the next draw.
// Uploading a just-loaded HTML image otherwise makes some browsers perform
// the complete PNG decode on the first frame that uses the material.
export async function decodedImage(path,flip=false) {
  const url='/classic/resources/'+path
  if (typeof createImageBitmap==='function') {
    try {
      const response=await fetch(url)
      if (response.ok) return await createImageBitmap(await response.blob(),{
        imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'
      })
    } catch { /* Older WebKit lacks the orientation option. */ }
  }
  const image=new Image()
  image.decoding='async'
  image.src=url
  await image.decode()
  return image
}

// Neighboring planets often use the same cloud, surface and atmosphere.
// Keep one set of GPU images while any object references it.
const textures=new Map()
export function sceneryTexture(path,wake) {
  let entry=textures.get(path)
  if (!entry) {
    const map=new T.Texture()
    map.colorSpace=T.SRGBColorSpace
    entry={map,refs:0}
    textures.set(path,entry)
    decodedImage(path,true).then(image=>{
      if (!entry.refs) { image.close?.(); return }
      map.image=image
      map.flipY=typeof ImageBitmap==='undefined' || !(image instanceof ImageBitmap)
      map.needsUpdate=true
      wake?.()
    }).catch(()=>console.warn('Could not load original texture',path))
    map.userData.release=()=>{
      if (--entry.refs) return
      textures.delete(path)
      map.dispose()
      map.image?.close?.()
    }
  }
  entry.refs++
  return entry.map
}
