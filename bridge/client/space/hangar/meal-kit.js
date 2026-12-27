import * as T from 'three'
import { disposeAssembly } from './assembly.js'
import { mountHull } from './fleet-model.js'

const {min,max,abs}=Math
const names=['Tray','Plate','Cup','Wrapper','Crumbs','Bin','Sweeper','Brush']
const dishes=['Burger','Wrap','Greens']
const unit=v=>min(1,max(0,v))
const dynamic=T.DynamicDrawUsage
const ids={burger:0,wrap:1,greens:2}

// One small mutable draw for all three dishes. A bite is a real change
// of outline, independent of the pastry's overall scale. Only changed
// portions need transforming. The rest of the props use rigid instances.
function portions(model,source,capacity) {
  const recipes=dishes.map(name=>source[name].geometry)
  const vertices=recipes[0].attributes.position.count,indices=recipes[0].index.count
  const g=new T.BufferGeometry()
  const pos=new T.BufferAttribute(new Float32Array(capacity*vertices*3),3).setUsage(dynamic)
  const normal=new T.BufferAttribute(new Float32Array(capacity*vertices*3),3).setUsage(dynamic)
  const uv=new T.BufferAttribute(new Float32Array(capacity*vertices*2),2).setUsage(dynamic)
  const index=new T.BufferAttribute(new (capacity*vertices<65536?Uint16Array:Uint32Array)(capacity*indices),1).setUsage(dynamic)
  g.setIndex(index)
  g.setAttribute('position',pos)
  g.setAttribute('normal',normal)
  g.setAttribute('uv',uv)
  const draw=new T.Mesh(g,source.Burger.material)
  draw.name='Portions'
  draw.frustumCulled=false
  model.add(draw)
  const assigned=new Uint8Array(capacity).fill(255)
  const shape=new Float32Array(capacity).fill(-1)
  const last=new Float32Array(capacity*16)
  function transform(dst,base,changes,i,stage,weight,m,translate){
    const lo=stage?changes[stage-1].array:null,hi=changes[stage].array
    const matrix=i*16,start=i*vertices*3
    const tx=translate?m[matrix+12]:0,ty=translate?m[matrix+13]:0,tz=translate?m[matrix+14]:0
    for(let v=0;v<vertices*3;v+=3){
      const x=base[v]+(lo?lo[v]*(1-weight):0)+hi[v]*weight
      const y=base[v+1]+(lo?lo[v+1]*(1-weight):0)+hi[v+1]*weight
      const z=base[v+2]+(lo?lo[v+2]*(1-weight):0)+hi[v+2]*weight
      dst[start+v]=x*m[matrix]+y*m[matrix+4]+z*m[matrix+8]+tx
      dst[start+v+1]=x*m[matrix+1]+y*m[matrix+5]+z*m[matrix+9]+ty
      dst[start+v+2]=x*m[matrix+2]+y*m[matrix+6]+z*m[matrix+10]+tz
    }
  }
  return ({count,matrices,food,left})=>{
    draw.visible=count>0
    let changed=false,recipe=false
    for(let i=0;i<count;i++){
      const type=food[i],src=recipes[type]
      const next=assigned[i]!==type,base=i*16
      let dirty=next||shape[i]!==left[i]
      for(let j=base;j<base+16;j++)if(matrices[j]!==last[j]){
        last[j]=matrices[j]
        dirty=true
      }
      if(!dirty)continue
      if(next){
        assigned[i]=type
        uv.array.set(src.attributes.uv.array,i*vertices*2)
        for(let j=0;j<indices;j++)index.array[i*indices+j]=src.index.array[j]+vertices*i
        recipe=true
      }
      shape[i]=left[i]
      const bite=(1-left[i])*5,stage=min(4,Math.floor(bite))
      transform(pos.array,src.attributes.position.array,src.morphAttributes.position,i,stage,bite-stage,matrices,true)
      transform(normal.array,src.attributes.normal.array,src.morphAttributes.normal,i,stage,bite-stage,matrices,false)
      changed=true
    }
    if(recipe){
      upload(uv,count*vertices*2)
      upload(index,count*indices)
    }
    if(changed){
      upload(pos,count*vertices*3)
      upload(normal,count*vertices*3)
    }
    g.setDrawRange(0,count*indices)
  }
}

function upload(stream,n) {
  stream.clearUpdateRanges()
  stream.addUpdateRange(0,n)
  stream.needsUpdate=true
}

function mounted(model,source,rows,capacity){
  const rigid=names.map(name=>{
    const {geometry,material}=source[name]
    const mesh=new T.InstancedMesh(geometry,material,capacity)
    mesh.name=name
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(dynamic)
    model.add(mesh)
    return mesh
  })
  const serve=portions(model,source,capacity)
  return ()=>{
    for(const mesh of rigid){
      const {count,matrices}=rows[mesh.name]
      mesh.count=count
      mesh.visible=count>0
      if(!count)continue
      const buffer=mesh.instanceMatrix
      let changed=false
      for(let i=0;i<count*16;i++)if(buffer.array[i]!==matrices[i]){
        buffer.array[i]=matrices[i]
        changed=true
      }
      if(changed)upload(buffer,count*16)
      if(changed||mesh.boundingSphere)mesh.boundingSphere=mesh.boundingBox=null
    }
    serve(rows.Food)
  }
}

// Positive Z is forward. All public pivots sit on the resting surface.
// The .46 × .33 tray carries a .234 plate and a .144 tall lidded cup.
// Pass the same dish or seed when moving food from the tray to a hand.
// The open chute centre is at (0, .976, .041). Brush is on the +Z side.
export function createMealKit({wake,capacity=256}={}) {
  const root=new T.Group()
  root.name='Tideline service'
  const rows={}
  for(const name of [...names,'Food'])rows[name]={count:0,matrices:new Float32Array(16*capacity)}
  rows.Food.food=new Uint8Array(capacity)
  rows.Food.left=new Float32Array(capacity)
  const batches=Object.values(rows)
  const base=new T.Matrix4(),part=new T.Matrix4(),axes=new T.Euler(0,0,0,'YXZ')
  const held=[]
  let commit,time=0,total=0,retired=false
  function begin(seconds=0){
    held.length=0
    total=0
    time=seconds
    for(const row of batches)row.count=0
  }
  function place(row,x=0,y=0,z=0,sx=1,sy=1,sz=1,pitch=0){
    part.makeRotationX(pitch)
    const e=part.elements
    e[0]*=sx;e[5]*=sy;e[6]*=sy;e[9]*=sz;e[10]*=sz
    part.setPosition(x,y,z).premultiply(base)
    part.toArray(row.matrices,row.count*16)
    row.count++
  }
  function put(item){
    if(retired||total+held.length>=capacity)return false
    if(item.held){held.push(item);return true}
    return placeItem(item)
  }
  function placeItem({kind,x=0,y=0,z=0,yaw=0,pitch=0,roll=0,amount=1,seed=0,dish,
                empty=false,plate=true,cup=true,wrapper=true}){
    if(retired||total>=capacity)return false
    base.makeRotationFromEuler(axes.set(pitch,yaw,roll,'YXZ')).setPosition(x,y,z)
    amount=unit(amount)
    if(kind==='tray'||kind==='burger'){
      const tray=kind==='tray'
      if(tray){
        place(rows.Tray)
        if(!empty){
          if(plate)place(rows.Plate,-.075,.014,0)
          if(cup)place(rows.Cup,.134,.014,.052)
          if(wrapper)place(rows.Wrapper,.116,.014,-.074,1.19,.119,.94)
        }
      }
      if(amount>0&&!empty){
        const food=rows.Food
        food.food[food.count]=Object.hasOwn(ids,dish)?ids[dish]:abs(seed|0)%3
        food.left[food.count]=amount
        if(tray)place(food,-.075,plate?.027:.014,0)
        else place(food)
      }
    } else if(kind==='bin')place(rows.Bin)
    else if(kind==='sweeper'){
      place(rows.Sweeper)
      place(rows.Brush,0,.053,.244,1,1,1,-time*8.6+(seed%11)*.27)
    } else if(kind==='plate')place(rows.Plate)
    else if(kind==='cup')place(rows.Cup)
    else if(kind==='wrapper')place(rows.Wrapper)
    else if(kind==='crumbs'){
      if(amount>0)place(rows.Crumbs,0,0,0,amount,amount,amount)
    } else return false
    total++
    return true
  }
  const ready=mountHull(root,'meal-kit',model=>{
    const source=Object.fromEntries(model.children.map(o=>[o.name,o]))
    model.clear()
    commit=mounted(model,source,rows,capacity)
    commit()
    wake?.()
  })
  return {root,ready,begin,put,finish(){
    for(const item of held)placeItem(item)
    held.length=0
    commit?.()
    return total
  },
    dispose(){if(!retired){retired=true;commit=null;disposeAssembly(root)}}}
}
