import * as T from 'three'

const {cos,sin,PI,acos,atan2,hypot}=Math
const {smoothstep,lerp}=T.MathUtils
const deck=2.4,bay=6.84,elbow=8.25,shoulder=5.95,axis=1.2,eyes=3.087,stow=3.04,stand=16.724

// The sectional door follows its guide into the actual roof cavity.
// All sixteen armoured leaves share one instanced draw.
function shutter(leaf) {
  const pitch=.721,n=16,r=2.064,straight=10.835
  leaf.removeFromParent()
  const gate=new T.InstancedMesh(leaf.geometry,leaf.material,n)
  gate.name='Roll-away shutter'
  gate.instanceMatrix.setUsage(T.DynamicDrawUsage)
  gate.boundingSphere=new T.Sphere(new T.Vector3(0,9,1.364),11.92)
  const m=new T.Matrix4()
  let last
  function set(open) {
    if(open===last)return
    last=open
    for(let j=0;j<n;j++) {
      const d=(j+.5)*pitch+open*13.01
      const run=Math.max(0,d-straight),angle=Math.min(PI/2,run/r)
      const h=deck+Math.min(d,straight)+r*sin(angle)
      const z=bay-r*(1-cos(angle))-Math.max(0,run-PI*r/2)
      gate.setMatrixAt(j,m.makeRotationX(-angle).setPosition(0,h,z))
    }
    gate.instanceMatrix.needsUpdate=true
    gate.boundingBox=null
  }
  return {gate,set}
}

export function davit(model,pools,spec) {
  function joint(id,title) {
    const item=model.getObjectByName(id)
    item.name=title
    return item
  }
  const base=joint('Shoulder','Shoulder booms'),outer=joint('Forearm','Outer booms')
  const wrist=joint('Winch','Levelling head'),frame=joint('Yoke','Magnetic lifting frame')
  const skiff=joint('Skiff','Recovery skiff'),scanner=joint('Scanner','Scan mast')
  const cables=joint('Cables','Lift falls'),door=shutter(model.getObjectByName('Slat'))
  model.add(door.gate)
  base.position.set(0,shoulder,axis)
  const shadow=pools.add(0,.035,stand,10.6,6.46,0x030710,.76)
  const inside=pools.add(0,deck+.049,stow,10.6,6.46,0x030710,.64)
  const shade=pools.build()
  shade.name='Salvage yard · reflected light'
  model.add(shade)
  let lastZ
  const cycle=114+spec.id%18,offset=spec.id%113
  function update(t) {
    const phase=((t+offset)%cycle+cycle)%cycle*114/cycle
    const u=Math.min(phase,114-phase)
    door.set(smoothstep(u,1,7))
    const latch=smoothstep(u,7.5,11.15),raise=smoothstep(u,12.26,15.48)
    const swing=smoothstep(u,15.8,31.58),lower=smoothstep(u,31.9,40.61)
    const release=smoothstep(u,41.52,47.81),retract=smoothstep(u,48.11,55.15)
    const z=lerp(stow,stand,swing),h=lerp(deck+raise*1.22,0,lower)
    skiff.position.set(0,h,z)
    scanner.position.set(-1.651,h+2.711+1.384*smoothstep(u,48.71,52.98),z)
    const out=lerp(z,7.758,retract)
    const top=9.7+sin(PI*swing)*.84+retract*.682
    const bottom=lerp(lerp(8.187,h+eyes,latch),7.466,release)
    // Equal-length links. Solve the elbow in the Y/Z plane, keep the
    // crosshead level and pay out just enough line to meet the eyes.
    const dz=out-axis,dy=top-shoulder
    const pitch=atan2(dy,dz),bend=acos(hypot(dy,dz)/(2*elbow))
    base.rotation.x=-(pitch+bend)
    outer.position.set(0,shoulder+elbow*sin(pitch+bend),axis+elbow*cos(pitch+bend))
    outer.rotation.x=-(pitch-bend)
    wrist.position.set(0,top,out)
    frame.position.set(0,bottom,out)
    cables.position.set(0,bottom+.515,out)
    cables.scale.y=top-bottom-.904
    if(lastZ!==z) {
      const end=Math.min(bay,z+3.23),start=Math.min(end,z-3.23)
      pools.place(inside,0,deck+.049,(start+end)/2,10.6,end-start)
      pools.place(shadow,0,.035,z,10.6,6.46)
      lastZ=z
    }
  }
  return update
}
