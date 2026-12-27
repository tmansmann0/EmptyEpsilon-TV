import * as T from 'three'
import { hullSize } from '../../hangars.js'

const {min,max,cos,sin,PI}=Math
const {smoothstep:smooth}=T.MathUtils
const samples=216
// Spend the samples across the crest, independent of the size of the hull.
// In particular the wake of a scout no longer fits in four grid squares.
const steps=[-1.52,-1.13,-.91,-.72,-.6,-.52,-.46,-.41,-.35,-.28,-.2,-.145,
  -.098,-.048,0,.052,.11,.174,.24,.31,.39,.48,.59,.76,.99,1.24,1.52]
const dirs=Array.from({length:samples},(_,i)=>{
  const a=i*(PI*2/samples)
  return {x:cos(a),y:sin(a)}
})

// Sample the double ripple per fragment. The second dimension carries
// incident energy, so the thin caustic fades along the jamb and at the
// end of the wave. Mipmapping preserves the halo from the farthest bay.
function profile() {
  const w=1024,h=48
  const bytes=new Uint8Array(w*h*4)
  for(let i=0;i<w;i++){
    const d=(i/(w-1)-.5)*3.04
    const fog=1/(1+2.3*d*d)
    const crest=1/(1+19*d*d)+.57/(1+62*(d+.41)**2)+.14/(1+50*(d-.42)**2)
    const lines=.018*sin(d*123)+.021*cos(1.9+d*69)
    const energy=(.41*crest+.24*fog+lines*fog)*(1-smooth(Math.abs(d),.91,1.49))
    for(let j=0;j<h;j++){
      const p=j/(h-1)
      const lip=p**4*(.33/(1+1127*(d+.096*p)**2)+.12/(1+815*(d+.38)**2))
      const v=energy*p+lip
      const n=(j*w+i)*4
      bytes[n]=min(255,1+v**3*85)
      bytes[n+1]=min(255,127+v*102)
      bytes[n+2]=255
      bytes[n+3]=min(255,229*v)
    }
  }
  const map=new T.DataTexture(bytes,w,h)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.anisotropy=4
  map.userData.local=true
  map.needsUpdate=true
  return map
}

export function pressureWave(node) {
  const map=profile()
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,forceSinglePass:true,toneMapped:false})
  const g=new T.BufferGeometry(),rings=steps.length,per=rings*samples
  const points=new T.BufferAttribute(new Float32Array(5*per*3),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(5*per*2),2).setUsage(T.DynamicDrawUsage)
  const faces=samples*(rings-1)*6,indices=new Uint16Array(faces*5)
  let index=0
  for(let lane=0;lane<5;lane++)for(let j=0;j<samples;j++) {
    const a=lane*per+j*rings,b=lane*per+((j+1)%samples)*rings
    for(let k=1;k<rings;k++) {
      indices[index++]=a+k-1;indices[index++]=a+k;indices[index++]=b+k
      indices[index++]=a+k-1;indices[index++]=b+k;indices[index++]=b+k-1
    }
  }
  g.setAttribute('position',points)
  g.setAttribute('uv',uv)
  g.setIndex(new T.BufferAttribute(indices,1))
  g.boundingSphere=new T.Sphere(new T.Vector3(),11)
  const mesh=new T.Mesh(g,material)
  mesh.name='Phase · travelling pressure'
  mesh.renderOrder=3
  node.add(mesh)
  let n
  function pulse(ship,scale,t) {
    const out=ship.phase==='launch'||ship.outbound
    const depth=out?-ship.depth:ship.depth
    if(!Number.isFinite(depth)||depth< -4||depth>6.68)return
    const size=ship.fieldSize??hullSize(ship)
    const w=.34+size.wing/scale,h=.34+max(size.roof,size.keel)/scale
    const cx=ship.x,cy=ship.y??0
    // The same signed crossing time works for small, slow apron ferries
    // and for fast departures. Player aborts follow the hull back out.
    const age=ship.crossing??depth/3.2
    const d=depth>0?max(depth,age*2.42):min(depth,age*3.13)
    const light=smooth(d,-2.67,-.16)*(1-smooth(d,1.17,4.78))*(1-smooth(age,.45,1.31))
    if(light<.002)return
    const radius=max(0,(d+1.6)*.57)
    const contact=smooth(d,-2.45,-.36)*(1-smooth(d,.61,3.3))
    for(const a of dirs) {
      const px=a.x*w,py=a.y*h
      const u=cx+px*radius,v=cy+py*radius
      const drift=sin(7*v+t*6),shimmer=cos(12*u+6*v)
      const twist=sin(14.8*v+9*u-3.4*t)
      const bend=(.081*drift+.048*shimmer+.022*twist)*smooth(radius,0,.56)
      const gain=light*(.86+.084*shimmer+.144*drift+.076*twist)
      for(const k of steps) {
        const r=max(0,radius+k+bend+.09*twist*sin(3.51*k))
        const x=cx+r*px,y=cy+r*py
        const edge=smooth(min(10.24-Math.abs(x),2.93-y,y+2.25),0,.37)
        // Bound the surface slope at oblique angles. A folded patch
        // would be blended twice and produce a strip of bright triangles.
        const bow=.44*contact/(1+.87*r*r)
        const z=(out?-1:1)*edge*min(w,h)*(bow+.064*light*cos((r-radius)*7)/(1+3*(r-radius)**2))
        points.setXYZ(n,min(10.24,max(-10.24,x)),min(2.93,max(-2.25,y)),z)
        uv.setXY(n++,max(k,-radius-bend)/3.04+.5,edge*gain)
      }
    }
  }
  return {update(flights,scale,time){
    n=0
    for(const ship of flights)if(ship && n<points.count)pulse(ship,scale,time)
    mesh.visible=n>0
    g.setDrawRange(0,faces*(n/per))
    if(n)for(const attr of [points,uv]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,n*attr.itemSize)
      attr.needsUpdate=true
    }
  },dispose(){mesh.removeFromParent();g.dispose();material.dispose();map.dispose()}}
}
