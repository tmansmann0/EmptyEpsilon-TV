import * as T from 'three'
import {nearCut,splitSkin} from './skid-breakup.js'
import {unit} from './parking.js'

// Rebuild only the two affected instances. The loader's shared buffer,
// paint, other copies of this livery and simulation data stay intact.
function streams(){
  const positions=[],normals=[],texcoords=[]
  return {add(p,v){
    positions.push(p.x,p.y,p.z)
    normals.push(v.n.x,v.n.y,v.n.z)
    texcoords.push(v.uv.x,v.uv.y)
  },build(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(texcoords,2))
    return g
  }}
}
function triangles(poly,write){
  for(let i=1;i<poly.length-1;i++){
    write(poly[0])
    write(poly[i])
    write(poly[i+1])
  }
}

// The render mesh is in world units. Cuts and detached pieces use metres.
// Carry the actual ship paint across the seam, retaining its UV islands.
export function tearGeometry(original,cut){
  const {position,normal,uv}=original.attributes
  const intact=streams(),sheet=streams()
  const char=[],color=[],p=new T.Vector3(),origin=new T.Vector3()
  function hull(v){return p.copy(v).applyQuaternion(cut.basis).add(cut.point).multiplyScalar(unit)}
  function keep(poly){triangles(poly,v=>intact.add(hull(v),v))}
  function rim(v){
    const p=hull(v)
    char.push(p.x,p.y,p.z)
    color.push(.44,.36,.29)
  }
  function bent(v){
    origin.copy(v)
    const d=Math.max(Math.abs(v.x),Math.abs(v.y)*1.38)/cut.width
    const rib=Math.abs(Math.sin(16*v.x+4*v.y))**6
    const depth=.023+(.04+.24*Math.max(0,1-d))*(.86+.14*rib)
    origin.z-=depth
    const point=hull(origin)
    char.push(point.x,point.y,point.z)
    const value=(d>.77?.24:.042)+rib*.077
    color.push(value*1.17,value*.84,value*.63)
  }
  function piece(v){
    v.n.applyQuaternion(cut.inverse)
    sheet.add(p.copy(v).sub(cut.center),v)
    v.n.applyQuaternion(cut.basis)
  }
  for(let i=0;i<position.count;i+=3){
    const points=[]
    for(let j=i;j<i+3;j++){
      const v=new T.Vector3().fromBufferAttribute(position,j).multiplyScalar(1/unit)
      v.n=new T.Vector3().fromBufferAttribute(normal,j)
      v.uv=new T.Vector2().fromBufferAttribute(uv,j)
      points.push(v)
    }
    if(!nearCut(cut,points)){
      for(const v of points)intact.add(v.multiplyScalar(unit),v)
      continue
    }
    const island=splitSkin(cut,points,keep)
    if(!island.length)continue
    triangles(island,piece)
    // Crumpled inner pressure skin and bright shear faces around the wound.
    const center=island.reduce((a,v)=>a.add(v),new T.Vector3()).divideScalar(island.length)
    for(let j=0;j<island.length;j++){
      const a=island[j],b=island[(j+1)%island.length]
      bent(a);bent(b);bent(center)
      rim(a);rim(b);bent(a)
      rim(b);bent(a);bent(b)
    }
  }
  const dent=new T.BufferGeometry()
  dent.setAttribute('position',new T.Float32BufferAttribute(char,3))
  dent.setAttribute('color',new T.Float32BufferAttribute(color,3))
  dent.computeVertexNormals()
  return {hull:intact.build(),plate:sheet.build(),dent}
}

function fracture(parent,source,part,original){
  const geometry=tearGeometry(original,part.cut)
  const lining=new T.Mesh(geometry.dent,new T.MeshStandardMaterial({vertexColors:true,roughness:.82,
    metalness:.37,side:T.DoubleSide}))
  lining.name='Exposed inner skin'
  source.add(lining)
  const detached=new T.Mesh(geometry.plate,source.material.clone())
  detached.name='Torn plating'
  detached.material.side=T.DoubleSide
  parent.add(detached)
  const patch=new T.Mesh(geometry.plate,source.material.clone())
  patch.name='Reinforced patch'
  patch.material.side=T.DoubleSide
  patch.material.color.multiplyScalar(.76)
  patch.position.copy(part.cut.center).applyQuaternion(part.cut.basis)
    .add(part.cut.point).addScaledVector(new T.Vector3(0,0,1).applyQuaternion(part.cut.basis),.017).multiplyScalar(unit)
  patch.quaternion.copy(part.cut.basis)
  patch.scale.setScalar(unit)
  source.add(patch)
  function present(state){
    if(state)source.geometry=geometry.hull
    lining.visible=state
    detached.visible=state
  }
  return {hull:geometry.hull,update(t,job){
    present(t>=part.time)
    patch.visible=!!job?.patch&&t>=job.end
    if(job&&t>=job.end)detached.visible=false
    if(detached.visible)(job??part).sample(t,detached.position,detached.quaternion)
  },dispose(){
    present(false)
    for(const m of [detached,lining,patch]){m.removeFromParent();m.material.dispose()}
    for(const g of Object.values(geometry))g.dispose()
  }}
}

export function wreckage(parent){
  const group=new T.Group()
  group.name='Separated hardware'
  parent.add(group)
  const tmp=new T.Object3D(),rotation=new T.Euler(),p=new T.Vector3(),q=new T.Quaternion()
  let current,shoes,chips,stains
  const tears=new Map(),surfaces=new Map()
  function clear(){
    for(const [mesh,geometry] of surfaces)mesh.geometry=geometry
    surfaces.clear()
    for(const m of tears.values())m.dispose()
    tears.clear()
    if(chips){chips.geometry.dispose();chips.material.dispose();chips.dispose()}
    if(stains){stains.geometry.dispose();stains.material.dispose();stains.dispose()}
    // The shoes borrow the actual GLB geometry and material from the
    // struts. Only dispose this set of instances.
    shoes?.dispose()
    group.clear()
    shoes=chips=stains=current=null
  }
  function add(g,m,n,name){
    const mesh=new T.InstancedMesh(g,m,n)
    mesh.frustumCulled=false
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  function stamp(m){
    tmp.updateMatrix()
    m.setMatrixAt(m.count++,tmp.matrix)
  }
  function update(e,ship,parked){
    const {parts}=e.solve
    if(current!==parts){
      clear()
      current=parts
      if(parts.length){
        const chip=new T.BoxGeometry(2,2,2)
        const v=chip.attributes.position
        for(let i=0;i<v.count;i++)v.setX(i,v.getX(i)*(.81+.16*v.getY(i))+.14*v.getZ(i))
        chips=add(chip,new T.MeshStandardMaterial({metalness:.52,roughness:.57}),parts.length,'Buckled metal')
        const color=new T.Color()
        for(let i=0;i<parts.length;i++)chips.setColorAt(i,color.setHex([0x353c48,0x92949a,0x634b41,0xd2bb90][i%4]))
        stains=add(new T.CircleGeometry(1,10),new T.MeshBasicMaterial({transparent:true,
          depthWrite:false,color:0x030914,opacity:.48}),parts.length,'Debris contact shadows')
      }
    }
    group.visible=parts.length>0
    if(!group.visible)return
    const foot=ship?.shoe()
    if(!shoes&&foot)shoes=add(foot.geometry,foot.material,4,'Sheared landing shoes')
    if(shoes)shoes.count=0
    chips.count=stains.count=0
    // Time-sorted cuts are cumulative. Restore each pristine buffer
    // before sampling so reverse seeks work in any order.
    for(const [mesh,geometry] of surfaces)mesh.geometry=geometry
    for(const part of parts){
      const job=e.response?.salvage?.parts.get(part)
      if(part.kind==='skin'){
        const source=(part.cut.side==='a'?ship:parked)?.skin()
        if(source&&!tears.has(part)&&e.age>=part.time){
          if(!surfaces.has(source))surfaces.set(source,source.geometry)
          tears.set(part,fracture(group,source,part,source.geometry))
        }
        tears.get(part)?.update(e.age,job)
      }
      if(e.age<part.time||job&&e.age>=job.end)continue
      ;(job??part).sample(e.age,p,q)
      tmp.position.copy(p)
      tmp.quaternion.copy(q)
      if(part.kind==='shoe'&&shoes){
        tmp.scale.setScalar(1)
        tmp.translateY(-.28)
        stamp(shoes)
      }else if(part.kind==='chip'){
        tmp.scale.copy(part.half)
        stamp(chips)
      }
      if(p.y<1.42){
        tmp.position.set(p.x,.026,p.z)
        tmp.rotation.set(-Math.PI/2,0,rotation.setFromQuaternion(q,'YXZ').y)
        tmp.scale.set(part.half.x*1.23,Math.max(part.half.y,part.half.z)*1.24,1)
        stamp(stains)
      }
    }
    for(const m of [chips,shoes,stains])if(m){
      m.visible=m.count>0
      if(m.visible)m.instanceMatrix.needsUpdate=true
    }
  }
  return {update,clear}
}
