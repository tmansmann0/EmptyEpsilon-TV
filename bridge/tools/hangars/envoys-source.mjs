// Offline shipyard input. Export actual createModel buffers, including
// original linear-RGB layers, and keep the builders' cross-section boundaries.
// This runs in its own Node process. No game code imports this tool.
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { Box3, Vector3 } from 'three'
import { createModel, disposeModels } from '../../client/space/models.js'
import { Yard } from '../../client/space/models/yard.js'

const classes={votive:98,meridian:93,needle:27,carapace:42,queen:200,relay:72}
const dir=resolve(process.argv[2]||'/tmp/ee-envoys-native')
await mkdir(dir,{recursive:true})
const original={}
let source
for(const type of ['hull','wing','blade','rod','box','skin']){
  original[type]=Yard.prototype[type]
  Yard.prototype[type]=function(...args){
    if(type!=='skin'&&!source.current){
      const ordinal=source.ordinals[type]||0
      source.ordinals[type]=ordinal+1
      source.current={type,ordinal}
      try{return original[type].apply(this,args)}
      finally{source.current=null}
    }
    if(type!=='skin')return original[type].apply(this,args)
    const [paint,rings,closed=false,capped=false]=args
    const prev=this.layers.get(paint.finish)
    const offset=(prev?.positions.length||0)/3
    const index=prev?.indices.length||0
    for(const ring of rings)for(const v of ring)source.bounds.expandByPoint(new Vector3(...v))
    const result=original.skin.apply(this,args)
    const current=this.layers.get(paint.finish)
    const id=source.current||{type:'orbit',ordinal:source.orbits++}
    source.patches.push({...id,layer:paint.finish,offset,index,count:current.indices.length-index,
                         rows:rings.length,cols:rings[0].length,closed,capped})
    return result
  }
}

const output={}
try {
  for(const [name,size] of Object.entries(classes)){
    const bounds=new Box3(),patches=[]
    source={patches,bounds,current:null,ordinals:{},orbits:0}
    const model=createModel(name)
    const layers={}
    for(const mesh of model.children) {
      const {attributes:a,index}=mesh.geometry
      layers[mesh.name.slice(name.length+1)]={positions:Array.from(a.position.array),
                                            colors:Array.from(a.color.array),
                                            indices:Array.from(index.array)}
    }
    const scale=size/Math.max(...bounds.getSize(new Vector3()).toArray())
    const centre=bounds.getCenter(new Vector3()).toArray()
    const height=bounds.getSize(new Vector3()).y*scale
    const triangles=patches.reduce((sum,p)=>sum+p.count/3,0)
    output[name]={size,scale,centre,height,triangles,layers,patches}
    console.log(name,triangles,'triangles',scale.toFixed(5),'m/unit',centre.map(v=>+v.toFixed(4)),height.toFixed(2)+'m tall')
  }
  await writeFile(join(dir,'fleet.json'),JSON.stringify(output))
}finally{
  Object.assign(Yard.prototype,original)
  disposeModels()
}
