import * as T from 'three'
import {dark,steel,silver,safety,black} from './assembly.js'
import {Station,honey,teal} from './terminal-surfaces.js'
import {ease} from './choreography.js'

// Measured against the inboard pod of each parked hull, in pad metres.
// The Kite faces opposite ways on the two sides of the shared lift.
export function fillingPoint({distance,s},type){
  const u=distance-5.94
  if(type==='kite')return {u,z:-2.14*s,y:1.23,reach:2.91}
  if(type==='launch')return {u,z:2.28,y:1.38,reach:1.239}
  return {u,z:-1.81,y:1.33,reach:type==='twin'?1.408:1.389}
}

function sleeve(y){
  y.box(dark,0,.11,0,.58,.22,.62,'fblrt')
  y.box(safety,0,.213,0,.531,.074,.575,'fblrt')
  y.rod(steel,[0,.238,0],[0,.77,0],.197,.181,8)
  y.rod(silver,[0,.759,0],[0,1,0],.164,.164,8)
  y.box(black,-.159,.685,0,.158,.424,.357)
  y.side('port',-.24,.708,0,.231,.274)
  y.side(teal,-.24,.543,0,.03,.255)
}
function line(y){
  y.rod(silver,[0,0,0],[1,0,0],.084,.084,8)
  y.rod(black,[0,-.111,0],[.96,-.111,0],.033,.033,6)
  y.rod(dark,[0,0,0],[.55,0,0],.108,.108,8,true)
  for(const x of [.34,.48])y.rod(safety,[x,0,0],[x+.037,0,0],.114,.114,8,true)
}
function cap(y){
  y.rod(steel,[-.245,0,0],[0,0,0],.136,.183,10,true)
  y.rod(honey,[-.218,0,0],[-.166,0,0],.158,.179,10)
  y.rod(black,[-.061,0,0],[.015,0,0],.196,.184,10,true)
}

export function supplyPosts(root,stands){
  const matrix=new T.Matrix4(),scale=new T.Vector3()
  function batch(name,make){
    const y=new Station()
    make(y)
    const source=y.buildMesh(name)
    const mesh=new T.InstancedMesh(source.geometry,source.material,stands.length)
    mesh.name=name
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled=false
    root.add(mesh)
    return mesh
  }
  const jack=batch('Fuel · pop-up hydrant',sleeve)
  const arm=batch('Fuel · telescopic pipe',line)
  const plug=batch('Fuel · collar',cap)
  const batches=[jack,arm,plug]
  return (time,eye)=>{
    let n=0
    for(const {read,pad} of stands){
      const {age,order}=read(time)
      if(order?.connect==null)continue
      const dt=Math.min(age-order.connect,order.release-age)
      if(dt<=0||eye&&eye.sample(pad.x,pad.y+1,pad.z,8)<1.72)continue
      const {base,s}=pad,{u,z,y,reach}=order.socket
      const h=y*ease(dt/1.94),d=.218+(reach-.218)*ease((dt-1.94)/1.89)
      const a=Math.cos(base.yaw),b=Math.sin(base.yaw)
      function place(mesh,du,dy,w=1,tall=1){
        const x=s*(u+du)
        matrix.makeRotationY(base.yaw+(s<0?Math.PI:0)).scale(scale.set(w,tall,1))
        mesh.setMatrixAt(n,matrix.setPosition(base.x+a*x+b*z,base.y+dy,base.z+a*z-b*x))
      }
      place(jack,0,0,1,h)
      const unfold=ease(h/.24)
      if(unfold>.003){
        place(arm,0,h,d,unfold)
        place(plug,d,h,1,unfold)
      }else{
        arm.setMatrixAt(n,matrix.makeScale(0,0,0))
        plug.setMatrixAt(n,matrix)
      }
      n++
    }
    for(const mesh of batches){
      mesh.count=n
      mesh.visible=n>0
      if(n)mesh.instanceMatrix.needsUpdate=true
    }
  }
}
