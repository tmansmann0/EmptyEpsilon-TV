import * as T from 'three'
import {glBlast} from './blast-shaders.js'
import {patternFor} from '../damage-zones.js'

const shapes = new Map()
let field

function randomSource(seed) {
  return () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}

// Tileable turbulence shared by both effects. Red carries the height field,
// green its ridges and blue/alpha a low frequency flow for advecting the fire.
function turbulence() {
  const n=128, random=randomSource(7624)
  const data=new Uint8Array(n*n*4)
  const noise=new Float32Array(n*n)
  const samples=new Float32Array(n*n*4)
  for (let k=8,amp=.65;k<=n;k*=2,amp*=.67) {
    for (let i=0;i<k*k;i++) noise[i]=random()-.5
    for (let y=0;y<n;y++) {
      const v=y*k/n, iy=v|0, fy=v-iy, dy=fy*fy*(3-2*fy)
      const a=k*iy, b=k*((iy+1)%k)
      for (let x=0;x<n;x++) {
        const u=x*k/n, ix=u|0, fx=u-ix, dx=fx*fx*(3-2*fx), j=(ix+1)%k
        const h=(noise[a+ix]*(1-dx)+noise[a+j]*dx)*(1-dy)+(noise[b+ix]*(1-dx)+noise[b+j]*dx)*dy
        const i=4*(y*n+x)
        samples[i]+=h*amp
        samples[i+1]+=(.18-Math.abs(h))*amp*1.7
        if(k===8 || k===16) samples[i+(k===8?2:3)]=h
      }
    }
  }
  for(let i=0;i<data.length;i++) data[i]=Math.min(255,Math.max(0,128+255*samples[i]))
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// Build the 64 KiB field between frames when possible. A replay that opens
// in the middle of a battle can still generate it synchronously.
globalThis.requestIdleCallback?.(()=>{field??=turbulence()})

// A packet carries a fixed 3D heading and four independent random numbers.
// Expand in view space so even end-on splinters stay readable.
function geometry(kind,count) {
  const key=kind+count
  if (shapes.has(key)) return shapes.get(key)
  const pos=[],uv=[],seeds=[],index=[]
  const random=randomSource(1226)
  // Trim the transparent corners of the billows and broad lens glow.
  const disc=[[-1,-.41],[-.41,-1],[.41,-1],[1,-.41],[1,.41],[.41,1],[-.41,1],[-1,.41]]
  const strip=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let i=0;i<count;i++){
    const y=random()*2-1,a=random()*Math.PI*2,r=Math.sqrt(1-y*y)
    const values=[random(),random(),random(),random()]
    // The first component selects core, flying debris (1–2) or lens (<0).
    // Keep each fragment on the same trajectory in both draw calls.
    const heavy=[2,3,6,14,17].includes(i)
    if(kind==='light') {
      if(!i) values[0]=-1
      else if(heavy) values[0]+=1
    } else if(i<2) values[0]*=.25
    else if(kind==='body' && heavy) values[0]+=1
    else values[0]=.26+.59*values[0]
    const first=pos.length/3
    const corners=kind==='light' && i ? strip : disc
    for(const [u,v] of corners){
      pos.push(r*Math.cos(a),y,r*Math.sin(a))
      uv.push(u,v)
      seeds.push(...values)
    }
    for(let j=2;j<corners.length;j++) index.push(first,first+j-1,first+j)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
  geo.setIndex(index)
  geo.boundingSphere=new T.Sphere(new T.Vector3(),4.5)
  shapes.set(key,geo)
  return geo
}

// Two torn sheets race away from the core in slightly different planes.
function waveGeometry() {
  if(shapes.has('wave')) return shapes.get('wave')
  const pos=[],uv=[],index=[]
  for(let band=0;band<2;band++) {
    const start=pos.length/3
    for(let i=0;i<=64;i++) {
      const a=i*Math.PI/32
      for(const edge of [-1,1]){
        pos.push(Math.cos(a),band,Math.sin(a))
        uv.push(i/64,edge)
      }
      const n=start+2*i
      if(i)index.push(n-2,n-1,n,n,n-1,n+1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index)
  geo.boundingSphere=new T.Sphere(new T.Vector3(),3)
  shapes.set('wave',geo)
  return geo
}

// The FSR entry point registers node materials only on clients that load it.
let gpuMaterial
export function registerBlastGPU(factory) { gpuMaterial=factory }

export function blastOption(group,e,low,reduced,style,gpu=false) {
  const plasma=style==='plasma'
  const seed=Math.imul(patternFor(String(e.id)),0x9e3779b1)
  const random=randomSource(seed^(seed>>>16))
  const size=Math.max(.15,e.size??e.radius??2)
  group.position.set(e.x??e.to.x,0,-(e.y??e.to.y))
  group.scale.setScalar(size)
  group.rotation.set(.19+random()*.68,random()*6.28,1.31*random()-.65)
  const uniforms={
    linear:{value:false},age:{value:0},level:{value:1},shift:{value:random()},
    spread:{value:reduced ? .77 : 1},field:{value:field??=turbulence()}
  }
  // Premultiplied blending lets a single draw carry both opaque soot and
  // additive emission. Only the materials belong to this event.
  function add(geo,kind) {
    const mat=gpu ? gpuMaterial(uniforms,plasma,kind) : new T.ShaderMaterial({
      uniforms,...glBlast(kind,plasma),
      transparent:true,depthWrite:false,premultipliedAlpha:true,toneMapped:false,
      side:kind==='wave'?T.DoubleSide:T.FrontSide
    })
    if (!gpu) mat.onBeforeRender=renderer=>{uniforms.linear.value=!!renderer.getRenderTarget()}
    mat.forceSinglePass=true
    const obj=new T.Mesh(geo,mat)
    group.add(obj)
    return obj
  }
  add(geometry(reduced?'quiet':'body',low||reduced?10:19),'body')
  const arcs=plasma&&!reduced&&add(waveGeometry(),'wave')
  const flare=!reduced&&add(geometry('light',low?12:26),'light')
  return (f,player,contacts,camera) => {
    const distance=camera ? camera.position.distanceTo(group.position)/size : Infinity
    const level=.16+.84*T.MathUtils.smoothstep(distance,.28,1.85)
    uniforms.age.value=reduced ? .23+.35*f : f
    uniforms.level.value=level*(reduced ? .55*T.MathUtils.smoothstep(f,0,.15)*(1-T.MathUtils.smoothstep(f,.53,1)) : 1)
    if(arcs)arcs.visible=f<.96
    if(flare)flare.visible=f<.995
  }
}
