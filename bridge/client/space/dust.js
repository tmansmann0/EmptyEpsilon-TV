import * as T from 'three'

const {clamp,smoothstep}=T.MathUtils

// A stationary, repeating volume around the observer. The two ends of
// each mote trace the actual displacement, including reverse and strafe.
// Wrap in world axes, so a turn pans across dust instead of dragging it.
export function spaceDust(scene,random) {
  const count=1024
  const points=new Float32Array(count*3)
  for (let i=0;i<points.length;i++) points[i]=random()-.5
  const lines=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  const color=new T.BufferAttribute(new Float32Array(count*6),3).setUsage(T.DynamicDrawUsage)
  lines.setAttribute('position',position)
  lines.setAttribute('color',color)
  const mat=new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,toneMapped:false})
  const motes=new T.LineSegments(lines,mat)
  motes.frustumCulled=false
  scene.add(motes)
  const wrap=n=>n-Math.round(n)
  return (camera,p,game,reduced)=>{
    const speed=Math.hypot(p.vx,p.vy)
    motes.visible=!!game && !reduced && !game.player.berth && speed>.01
    if (!motes.visible) return
    const warp=game.player.warpLevel??(game.player.warp?1:0)
    const power=clamp(warp,0,1)*smoothstep(speed,2,5)
    const exposure=Math.min(.046+.16*power,2.2/speed)
    const dx=p.vx*exposure,dz=-p.vy*exposure
    const size=game.classic?10:8
    const cx=camera.position.x/size,cy=camera.position.y/size,cz=camera.position.z/size
    motes.position.copy(camera.position)
    mat.opacity=.73*smoothstep(speed,0,game.classic?.58:1.35)+.13*power
    mat.color.setHex(game.classic && !power?0xffd4ad:0xb4ddff)
    let n=0
    for (let i=0;i<points.length;i+=3) {
      const a=wrap(points[i]-cx),b=wrap(points[i+1]-cy),c=wrap(points[i+2]-cz)
      const dist=a*a+b*b+c*c
      if (dist>.25 || dist<.008) continue
      const light=(1-smoothstep(dist,.11,.25))*smoothstep(dist,.008,.022)
      const x=a*size,y=b*size,z=c*size
      position.setXYZ(n,x,y,z)
      color.setXYZ(n,light,light,light)
      position.setXYZ(n+1,x+dx,y,z+dz)
      color.setXYZ(n+1,.015*light,.08*light,.16*light)
      n+=2
    }
    lines.setDrawRange(0,n)
    position.needsUpdate=color.needsUpdate=true
  }
}
