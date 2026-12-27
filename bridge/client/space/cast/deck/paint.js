import * as T from 'three'

// Keep the synchronous factory usable for authoring under Node as well.
// Separate texture handles let each rig own disposal and its UV convention.
const images=new Map()
export function deckMap(src,name){
  const texture=new T.Texture()
  texture.name=name
  texture.colorSpace=T.SRGBColorSpace
  texture.userData.deckImage=src
  if(typeof Image!=='undefined'){
    let image=images.get(src)
    if(!image){
      image=new Image()
      images.set(src,image)
      image.src=src
    }
    const load=()=>{texture.image=image;texture.needsUpdate=true}
    if(image.complete&&image.naturalWidth)load()
    else image.addEventListener('load',load,{once:true})
    texture.addEventListener('dispose',()=>image.removeEventListener('load',load))
  }
  return texture
}

// Most shifts include several people with the same mesh atlas. Keep one
// GPU texture per species until the last uniform using it is retired.
const shared=new Map()
// Surface response shares a single small two-channel lookup per weave.
// Green is roughness, blue is metalness. The middle of the last strip
// stays plain white for painted eyes, lettering and legacy trim.
function surfaceMap(w,total,satin){
  const rows=16,data=new Uint8Array(total*rows*4)
  for(let row=0;row<rows;row++)for(let x=0;x<total;x++){
    const i=4*(row*total+x),trim=x>=total-36
    const metal=trim&&row<7,enamel=trim&&row>8
    const cloth=satin&&x>=w+416&&x<w+928
    data[i]=data[i+3]=255
    data[i+1]=metal?122:enamel?97:cloth?189:255
    data[i+2]=metal?125:enamel?31:14
  }
  const t=new T.DataTexture(data,total,rows)
  t.name=(satin?'Satin':'Twill')+' • hardware and enamel'
  t.needsUpdate=true
  return t
}

export function applyAtlas(material,{id,src,w,total},satin=false){
  let record=shared.get(id)
  if(!record){
    record={map:deckMap(src,id+' • pigment and weave'),users:0}
    record.map.userData.portraitWidth=w
    shared.set(id,record)
  }
  record.users++
  material.map=record.map
  const weave=satin?'satin':'twill'
  record[weave]??=surfaceMap(w,total,satin)
  material.metalness=1
  material.roughnessMap=material.metalnessMap=record[weave]
  function release(){
    material.removeEventListener('dispose',release)
    if(--record.users===0){
      shared.delete(id)
      record.map.dispose()
      record.satin?.dispose()
      record.twill?.dispose()
    }
  }
  material.addEventListener('dispose',release)
}
