// Capture the original shipyard's rendered indexed buffers, intrinsic paint,
// and loft boundaries. Instrumentation is confined to this Node process.
import { writeFile,mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { Box3,Vector3 } from 'three'
import { createModel,disposeModels } from '../../client/space/models.js'
import { Yard } from '../../client/space/models/yard.js'

const specs={epsilon:270,bastion:108,frontier:86,sounder:92,hearthline:150,crown:640,lantern:114,patrol:38}
const folder=process.argv[2]
if(!folder)throw Error('Provide a working directory')
await mkdir(folder,{recursive:true})
const yard=Yard.prototype
const skin=yard.skin
const originals={hull:yard.hull,blade:yard.blade}
let patches,paint,raw
yard.skin=function(tint,rings,closed=false,cap=false) {
  const {finish}=tint
  const layer=this.layers.get(finish)
  const start=(layer?.positions.length??0)/3,offset=layer?.indices.length??0
  const index=patches.length
  for(const row of rings)for(const p of row)raw.expandByPoint(new Vector3(...p))
  skin.call(this,tint,rings,closed,cap)
  patches.push({index,finish,start,offset,closed,cap,rows:rings.length,cols:rings[0].length,
    count:this.layers.get(finish).indices.length-offset,paint})
}
for(const [method,make] of Object.entries(originals)){
  yard[method]=function(...args){
    const base=patches.length,shell=make.apply(this,args)
    patches[base].stations=shell.stations
    patches[base].method=method
    const strip=shell.strip
    shell.strip=function(color,from,to,a,b,lift){
      paint={base,from,to,a,b,lift:lift??.012}
      try{return strip.call(this,color,from,to,a,b,lift)}
      finally{paint=undefined}
    }
    return shell
  }
}

try{
  for(const [name,metres] of Object.entries(specs)){
    patches=[]
    raw=new Box3()
    const source=createModel(name)
    if(source.name!==name)throw Error('Missing ship '+name)
    const layers={},buffers=[]
    let bytes=0
    function channel(array){
      const data=Buffer.from(array.buffer,array.byteOffset,array.byteLength)
      const result=[bytes,array.length,array.constructor.name]
      buffers.push(data)
      bytes+=data.length
      return result
    }
    for(const mesh of source.children){
      const {index,attributes:{position,color,normal,uv}}=mesh.geometry
      layers[mesh.name.slice(name.length+1)]={
        position:channel(position.array),color:channel(color.array),
        normal:channel(normal.array),indices:channel(index.array),uv:uv?channel(uv.array):undefined,
      }
      if(name==='epsilon'&&mesh.material.map){
        const plate=mesh.material.map.image.data
        await writeFile(join(folder,'plating.raw'),plate.filter((v,i)=>i%4===0))
      }
    }
    const center=raw.getCenter(new Vector3()).toArray()
    const factor=metres/Math.max(...raw.getSize(new Vector3()).toArray())
    const size=new Box3().setFromObject(source,true).getSize(new Vector3()).multiplyScalar(metres).toArray()
    console.log(name,patches.length,bytes,'bytes',size.map(n=>n.toFixed(2)).join(' × '))
    await writeFile(join(folder,name+'.bin'),Buffer.concat(buffers))
    await writeFile(join(folder,name+'.json'),JSON.stringify({name,metres,center,factor,size,patches,layers}))
  }
}finally{
  yard.skin=skin
  Object.assign(yard,originals)
  disposeModels()
}
