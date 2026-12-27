import { Hardware, falloff } from './overhaul-detail.js'
import * as T from 'three'
import { paint, disposeAssembly } from './assembly.js'
import { fleetHull, seam } from './overhaul-hull.js'
import { berth } from './overhaul-berth.js'
import { createWelder } from './overhaul-welder.js'

const {sin,cos,abs}=Math
const {smoothstep,euclideanModulo:wrap,lerp}=T.MathUtils
const additive={transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}
const beam={...additive,side:T.DoubleSide,forceSinglePass:true,vertexColors:true}
const hullStripes=[0xd95032,0x208994,0xd4652b,0x416f94]

// These keys are the mesh names on the parked, instanced model.
export function overhaulPaint(seed=0) {
  return {Livery:hullStripes[seed&3]}
}

// Work lamps, arc and cooling metal all use the same additive falloff.
// Leading vertices hold the moving flash. The tail of the buffer holds
// the fixed deck pools. The bead samples the peak of the same texture.
function weldLighting(root,lights,pose) {
  const arc=[[0,0,.41,24,19,0x009aff,2.83],[0,0,.619,11,10,0xf1ffff,4.34],
    [0,0,.885,28,2.7,0x9defff,2.71],[0,0,1.796,12,12,0x228cff,.74]]
  const g=new T.BufferGeometry(),coords=[],rgb=[],indices=[],uv=[]
  for(const [x,h,z,w,d,tint,gain] of [...arc,...lights]) {
    const p=coords.length/3,c=new T.Color(tint).multiplyScalar(gain).toArray()
    for(let i=0;i<4;i++) {
      const a=i%2,b=i>>1
      coords.push(x+w*(a-.5),h+d*(b-.5),z)
      uv.push(a,b)
      rgb.push(...c)
    }
    indices.push(p,p+1,p+2,p+1,p+3,p+2)
  }
  const start=coords.length/3,n=44
  for(let j=0;j<n*2;j++){
    coords.push(0,0,0)
    rgb.push(0,0,0)
    uv.push(.5,.5)
    const k=start+j
    if(j>=2&&j%2===0)indices.push(k-2,k-1,k,k,k-1,k+1)
  }
  const xyz=new T.Float32BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage)
  const colors=new T.Float32BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage)
  g.setIndex(indices)
  g.setAttribute('position',xyz)
  g.setAttribute('color',colors)
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({...beam,map:falloff()}))
  mesh.name='Weld and work lights'
  mesh.frustumCulled=false
  root.add(mesh)
  return (t,intensity,{x,y,z})=>{
    const scale=.788+intensity*.388
    for(let i=0;i<arc.length*12;i+=3) {
      xyz.setXYZ(i/3,x+coords[i]*scale,y+coords[i+1]*scale,z+coords[i+2]*scale)
      colors.setXYZ(i/3,rgb[i]*1.17*intensity,rgb[i+1]*1.17*intensity,rgb[i+2]*1.17*intensity)
    }
    // Sample absolute times so a seek immediately reconstructs the trail.
    for(let j=0;j<n;j++) {
      const u=j/(n-1)
      const {x,y,strike}=pose(t-u*2.257)
      const heat=strike*(1-u),d=.019*(1-.5*u)
      const dx=(x-seam.x)*d,dy=(y-seam.y)*d
      for(let k=0;k<2;k++) {
        xyz.setXYZ(start+2*j+k,x+(k?dx:-dx),y+(k?dy:-dy),seam.z+.062)
        colors.setXYZ(start+2*j+k,2.91*heat,.79*heat**3,.065*heat**5)
      }
    }
    xyz.needsUpdate=colors.needsUpdate=true
  }
}

function welding(root,lights,welder,rate) {
  const scratch={}
  // The tool lifts before each change of direction. Both the particle
  // emitter and the arm solver use this absolute pose and contact gate.
  function pose(t) {
    const angle=1.255*sin(rate*t),speed=abs(cos(rate*t))
    scratch.rest=1-smoothstep(speed,.113,.433)
    scratch.strike=smoothstep(speed,.439,.513)
    scratch.x=seam.x+seam.r*cos(angle)
    scratch.y=seam.y+seam.r*sin(angle)
    scratch.z=seam.z+scratch.rest*4.21
    return scratch
  }
  const sparks=new T.InstancedMesh(new T.TetrahedronGeometry(1.27),new T.MeshBasicMaterial(additive),149)
  sparks.frustumCulled=false
  sparks.name='Spatter'
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  root.add(sparks)
  const burn=weldLighting(root,lights,pose)
  const scatter=Array.from({length:sparks.count},(_,j)=>{
    const f=j*2.39996,v=10.73+10.89*(.5+.5*sin(1.87*j))
    return {x:v*cos(f),y:v*sin(f),z:6.21+3.04*cos(f*.707),
      life:.937+.418*sin(f*3.51),phase:(j*.618034)%1,w:.112+.103*(1+sin(j*4.52))*.5}
  })
  const object=new T.Object3D(),axis=new T.Vector3(0,1,0),velocity=new T.Vector3()
  const color=new T.Color(),hot=new T.Color(0xfff6a7),cold=new T.Color(0xff4409)
  return t=>{
    const now=pose(t)
    const intensity=now.strike*(.784+.154*cos(34.17*t)+.061*sin(64.21*t))
    welder.update(t,now,now.rest,intensity)
    burn(t,intensity,now)
    let n=0
    for(const p of scatter) {
      const u=wrap(t/p.life+p.phase,1),dt=u*p.life
      const start=pose(t-dt)
      if(!start.strike)continue
      const h=start.y+dt*(p.y-4.905*dt)
      if(h<.25)continue
      object.position.set(start.x+p.x*dt,h,seam.z+.18+p.z*dt)
      velocity.set(p.x,p.y-9.81*dt,p.z)
      object.scale.set(p.w,.217+.071*velocity.length(),p.w).multiplyScalar(1-u*.677)
      object.quaternion.setFromUnitVectors(axis,velocity.normalize())
      object.updateMatrix()
      sparks.setMatrixAt(n,object.matrix)
      sparks.setColorAt(n++,color.copy(hot).lerp(cold,Math.sqrt(u)).multiplyScalar(4.11*start.strike*(1-u)))
    }
    sparks.count=n
    sparks.instanceMatrix.needsUpdate=true
    if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true
  }
}

export function createOverhaul({seed=0}={}) {
  const root=new T.Group(),y=new Hardware(),lights=[]
  root.name='Meridian · fleet tender'
  const fraction=(Math.imul(seed,2654435761)>>>0)/4294967296
  const trim=paint(overhaulPaint(seed).Livery)
  const dock=berth(root,y,trim,lights)
  const {wheel,ready}=fleetHull(root,y,trim,lights,dock)
  const welder=createWelder(root,y)
  root.add(y.buildLit('Tender and service decks',22.61))
  const weld=welding(root,lights,welder,.337+.067*fraction)
  function update(t=0) {
    const clock=t+fraction*35
    const order=wrap(clock+10.5,36)
    const open=smoothstep(order,1.92,6.52)*(1-smoothstep(order,26.44,31.23))
    const out=smoothstep(order,7.41,12.055)*(1-smoothstep(order,20.36,25.36))
    const lift=wrap(clock+2.6,51)
    const floor=lerp(.841,10,smoothstep(lift,1.1,6.58)*(1-smoothstep(lift,41.49,46.71)))+
      18*smoothstep(lift,12.2,20.31)*(1-smoothstep(lift,27.24,35.88))
    dock.move(open,out,floor)
    wheel.rotation.z=.22*clock+.261*sin(.489*clock)
    weld(clock)
  }
  update()
  return {root,update,ready,dispose(){
    welder.dispose()
    disposeAssembly(root)
  }}
}
