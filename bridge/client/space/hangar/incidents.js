import * as T from 'three'
import { unit } from './parking.js'
import { plume } from './plume.js'
import { pixels } from './assembly.js'
import { mix } from './choreography.js'
import { bayX,bayZ } from './work-orders.js'

const {sin,cos,max,PI}=Math
const color=new T.Color(),matrix=new T.Matrix4(),aim=new T.Vector3(),src=new T.Vector3()
const point=new T.Vector3(),rotation=new T.Quaternion(),size=new T.Vector3(),up=new T.Vector3(0,1,0)
const angle=new T.Euler(),twist=new T.Quaternion()
const f=n=>n-Math.floor(n)
const hash=i=>f(Math.sin(i*178.37+11.31)*13753.61)

// Secondary effects only. Use one draw per material, including the fallout
// after the pressure jet reaches the open compartment.
function pool(group,count,additive,streak=false) {
  const map=pixels(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#fff')
    g.addColorStop(streak?.53:.16,streak?'#fffffffe':'#ffffffd8')
    g.addColorStop(.69,streak?'#ffffff72':'#ffffff3d')
    g.addColorStop(1,'#ffffff00')
    c.fillStyle=g
    c.fillRect(0,0,64,64)
  })
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,
    forceSinglePass:true,blending:additive?T.AdditiveBlending:T.NormalBlending})
  const geometry=new T.PlaneGeometry(1,1)
  const mesh=new T.InstancedMesh(geometry,material,count)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.renderOrder=additive?6:5
  group.add(mesh)
  let n=0
  return {
    start(strength) {
      mesh.visible=strength>.001
      material.opacity=strength
      n=0
      return mesh.visible
    },
    put(p,q,w,h,r,g,b) {
      mesh.setMatrixAt(n,matrix.compose(p,q,size.set(w,h,1)))
      mesh.setColorAt(n++,color.setRGB(r,g,b))
    },
    finish() {
      mesh.count=n
      mesh.instanceMatrix.needsUpdate=true
      if(n)mesh.instanceColor.needsUpdate=true
    },
  }
}

function nozzlePosition(group,actor) {
  if(actor.source)return src.copy(actor.source)
  const nozzle=actor.nozzle??actor.root.getObjectByName('Foam nozzle')
  if(nozzle)return group.worldToLocal(nozzle.getWorldPosition(src))
  return src.set(0,1.27,.57).applyQuaternion(actor.root.quaternion).add(actor.root.position)
}

export function incident(group,gpu=false,{lit=true,originX=bayX,originZ=bayZ}={}) {
  const volume=plume(group,gpu)
  const sparks=pool(group,125,true,true),foam=pool(group,162,false)
  const wash=pool(group,4,true)
  const lamp=new T.PointLight(0xff7020,0,13.8*unit,1.91)
  if(lit)group.add(lamp)
  return (frame,people)=>{
    const {script:s,local:t}=frame
    const read=k=>s.read(k,t)
    const blaze=read('fire'),spread=read('spread'),weld=read('weld'),blast=read('sparks')
    const mist=read('steam'),smog=read('smoke'),jet=read('foam')
    const x=originX,z=originZ+.24+read('tow')*1.31,y=1.18,seed=s.job.id%700
    const flash=weld*(.35+.65*sin(38*t)**4)
    lamp.position.set(x,y+.367,z+.462)
    lamp.color.setHex(weld>0?0x73daff:0xff6916)
    lamp.intensity=.016*(unit*100)**1.91*(blaze*(1.63+.389*sin(t*18)+.287*cos(13*t))+blast*.6+flash*.52)
    volume(x,z,t+seed*.357,blaze,spread,smog,mist,jet)
    const fuel=max(blaze,spread)*(1-.34*jet)
    if(wash.start(fuel*(.91+.09*sin(t*21)))) {
      rotation.identity()
      point.set(x,y+.31,z+1.03)
      wash.put(point,rotation,5.7+4*spread,4.8,.198,.027,.0012)
      point.set(x+.46*sin(8.8*t),y+.14,z+.81)
      wash.put(point,rotation,2.71,2.42,.189,.052,.0026)
      rotation.setFromEuler(angle.set(-PI/2,0,0))
      point.set(x,.055,z+1.19)
      wash.put(point,rotation,6+spread*4,3.92,.265,.044,.003)
      point.set(x-.22,.063,z+1.1)
      wash.put(point,rotation,2.13,3.753,.171,.04,.003)
      wash.finish()
    }
    const arc=max(blast,flash)
    if(sparks.start(max(arc,fuel))) {
      if(arc>.01)for(let i=0;i<81;i++){
        const k=seed+i,u=f(1.22*t+hash(k+41))
        const v=u*(blast?.85:.51),dx=hash(k)*6.8-3.4,dy=hash(k+10)*4.2,dz=hash(k+17)*3.4
        const h=y+v*(dy-6.5*v)
        if(h<.046)continue
        point.set(x+v*dx,h,z+v*dz-.16)
        aim.set(dx,dy-13*v,dz).normalize()
        rotation.setFromUnitVectors(up,aim)
        sparks.put(point,rotation,(.013+.029*(1-u))*arc,(.24*(1-u)+.035)*arc,
          weld?.37:3.85,weld?2.39:1.32,weld?5.12:.27)
      }
      // Buoyancy carries a few cinders out of the vent and into the curl.
      if(fuel>.01)for(let i=0;i<44;i++) {
        const k=i+seed,u=f(hash(k)+t*(.57+.76*hash(k+3)))
        const hot=sin(PI*u)**.62
        const h=u*(2.1+2.84*hash(k+13))
        const dx=(hash(k+4)-.5)*(1.46+3*spread+h*.24)+h*h*.049
        point.set(x+dx+.16*sin(11*u+k),y+h,z+.87+.26*cos(12*u+k))
        rotation.setFromEuler(angle.set(0,0,-.21+.66*sin(k+11*u)))
        const w=hot*(.019+.021*hash(k+6))
        sparks.put(point,rotation,w,w*(1.91+2.47*hash(k+2)),2.71,.16+.78*(1-u),.032)
      }
      sparks.finish()
    }
    const actor=people[s.nozzle]
    if(foam.start(jet*.83) && actor) {
      const from=nozzlePosition(group,actor)
      const target=actor.target
      const tx=target?.x??x,ty=target?.y??y,tz=target?.z??z+.61
      // A coherent jet, then turbulent mixing and droplets thrown back
      // toward the operator. Launch times are spaced along the jet.
      for(let i=0;i<122;i++) {
        const k=seed+i,u=f(t*3.89+i/122)
        const scatter=u*u
        const radius=.006+.362*scatter
        const diam=.068+.261*scatter
        const a=k*31.253+u*4
        point.set(mix(from.x,tx,u)+radius*sin(a),
          mix(from.y,ty,u)+.18*sin(PI*u)+radius*cos(a),
          mix(from.z,tz,u)+radius*(hash(k+4)-.5))
        aim.set(tx-from.x,ty-from.y+.59*cos(PI*u),tz-from.z).normalize()
        // A straight-on quench must remain visible in the side windows.
        // Rotate each soft streak about the jet so an entire spray can't
        // turn edge-on when the worker turns towards the next target.
        rotation.setFromUnitVectors(up,aim).multiply(twist.setFromAxisAngle(up,i*2.4))
        foam.put(point,rotation,diam,diam*1.89+.061,.71,.858,1)
      }
      for(let i=0;i<40;i++) {
        const k=seed+i,u=f(t*1.95+hash(k+87))
        point.set(tx+u*(hash(k)*2-1),ty+u*(1.51*hash(k+8)-2.9*u),tz+u*(.42+.65*hash(k+17)))
        if(point.y<.06)continue
        rotation.setFromEuler(angle.set(0,0,hash(k+42)*2-1))
        foam.put(point,rotation,.053,.095,.753,.849,.953)
      }
      foam.finish()
    }
    return lamp
  }
}
