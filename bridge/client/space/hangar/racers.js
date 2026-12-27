import {pitShift} from './pit-shift.js'
import { Hardware } from './overhaul-detail.js'
import * as T from 'three'
import { paint, glow, sides, disposeAssembly } from './assembly.js'
import { mountHull } from './fleet-model.js'
import { airframe, mountPair } from './racers-skiffs.js'
import { service, cart } from './racers-pit.js'
import {syncSkins} from './pose-sync.js'

const {imul}=Math
// Teams have a shared stripe and contrasting competition colours. The
// faster-looking single spine and the twin boom prototype trade bays.
const paints=[
  [0xe24b34,0x21aab6,0xffedc4,0x172036,0x7bdee5],
  [0xdab156,0x44788e,0xf4efdf,0x1c2634,0xfccd87],
  [0xeb8131,0x3869a7,0xfff5df,0x161e28,0x78e4ff],
  [0xbe3c48,0x438679,0xffe5aa,0x272036,0x70cfca],
  [0xe7e5d8,0xd5492d,0x52b3c9,0x1f2c3c,0x79eaff],
  [0xedb331,0x126789,0xe5eee7,0x1f1d25,0xffc420],
]

export function racerPaint(seed=0) {
  const [LeftLacquer,RightLacquer]=paints[(seed>>>0)%paints.length]
  return {LeftLacquer,RightLacquer}
}

function livery(key,s) {
  const [left,right,line,ink,lamp]=paints[key%paints.length]
  const twin=(s>0)!==!!(key&32)
  return {s,twin,body:paint(s<0?left:right),
    line:paint(line),ink:paint(ink),lamp:glow(lamp,2.2)}
}

// Place the fixed pit equipment in deck space. Each moving tool or
// test rack shutter follows a single joint in the pit skeleton.
function collect(target,source,transform,index,slots) {
  const p=new T.Vector3()
  for(const [name,layer] of source.layers) {
    if(!target.layers.has(name))target.layers.set(name,{positions:[],colors:[],indices:[]})
    const {positions,colors,indices}=target.layers.get(name)
    const base=positions.length/3
    if(slots&&!slots.has(name))slots.set(name,[])
    const list=slots?.get(name)
    for(let i=0;i<layer.positions.length;i+=3) {
      p.fromArray(layer.positions,i)
      if(transform)p.applyMatrix4(transform)
      positions.push(p.x,p.y,p.z)
      colors.push(layer.colors[i],layer.colors[i+1],layer.colors[i+2])
      if(list)list.push(index,0,0,0)
    }
    for(const i of layer.indices)indices.push(i+base)
  }
}

function finishes(group) {
  for(const mesh of group.children) {
    const m=mesh.material
    if(mesh.name.endsWith('/ enamel')) {
      m.shininess=57
      m.specular.setHex(0x454a58)
    } else if(mesh.name.endsWith('/ bloom')||mesh.name.endsWith('/ shadow')) {
      const floor=mesh.name.endsWith('/ shadow')
      if(floor) {
        const g=mesh.geometry,colors=g.attributes.color
        const rgba=new Float32Array(colors.count*4)
        for(let i=0;i<colors.count;i++)rgba[4*i+3]=colors.getX(i)
        g.setAttribute('color',new T.BufferAttribute(rgba,4))
      }
      mesh.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
        depthWrite:false,transparent:true,forceSinglePass:true,toneMapped:false,
        blending:floor?T.NormalBlending:T.AdditiveBlending})
      m.dispose()
    }
  }
}

function linkages(root) {
  const bones=[],parts=[]
  function joint(parent,name,x=0,y=0,z=0) {
    const b=new T.Bone()
    b.name=name
    b.position.set(x,y,z)
    b.slot=bones.length
    bones.push(b)
    parent.add(b)
    return b
  }
  function part(b) {
    const y=new Hardware()
    parts.push({b,y})
    return y
  }
  function finish() {
    const yard=new Hardware(),slots=new Map()
    for(const {b,y} of parts)collect(yard,y,null,b.slot,slots)
    const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()))
    const result=yard.buildLit('Pit machinery',3.47,slots)
    finishes(result)
    for(const source of result.children) {
      const {geometry:g,material:m,name}=source
      const indices=slots.get(name.split(' / ').at(-1))
      const weights=new Uint8Array(indices.length)
      for(let i=0;i<indices.length;i+=4)weights[i]=255
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4))
      g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true))
      const mesh=new T.SkinnedMesh(g,m)
      mesh.name=name
      mesh.bind(skeleton,new T.Matrix4())
      syncSkins(mesh)
      mesh.boundingSphere=new T.Sphere(new T.Vector3(0,5,0),24)
      root.add(mesh)
    }
    return skeleton
  }
  return {joint,part,finish}
}

export function createRacers({seed=0}={}) {
  const key=seed>>>0
  const offset=27*(imul(key^(key>>>16),2654435761)>>>0)/4294967296
  const root=new T.Group(),fixed=new Hardware(),rig=linkages(root)
  root.name='Switchback · race pit'
  const jobs=[],skiffs=[]
  for(const s of sides) {
    const bay=rig.joint(root,s<0?'Left pit':'Right pit',s*8.42,0,-.37)
    bay.rotation.y=-s*.365
    bay.updateMatrix()
    const y=new Hardware(),team=livery(key,s)
    const skiff=airframe(y,rig,bay,team)
    skiffs.push(skiff)
    const robot=service(y,rig,bay,team)
    collect(fixed,y,bay.matrix)
    const display=cart(fixed,rig,root,team)
    const shift=pitShift(seed,s)
    jobs.push((t,docked)=>{
      const work=docked?shift.read(t):null
      const now=docked?t:t+offset+(s>0?9.71:0)
      display(robot(now,work))
      skiff.update(now,work)
    })
  }
  const pads=fixed.buildLit('Racers and stands',4.3)
  finishes(pads)
  root.add(pads)
  const skeleton=rig.finish()
  const ready=mountHull(root,'racers',model=>{
    mountPair(model,skeleton,skiffs)
  })
  function update(seconds=0,docked=false) {
    jobs[0](seconds,docked)
    jobs[1](seconds,docked)
  }
  update(0)
  return {root,update,ready,dispose(){
    skeleton.dispose()
    disposeAssembly(root)
  }}
}
