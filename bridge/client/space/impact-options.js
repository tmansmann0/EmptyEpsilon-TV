import * as T from 'three'
import {shieldPalette,shieldStrength} from '../combat-styles.js'
import {impactBearing} from '../damage-zones.js'

// The collision radius can be quite different from the rendered hull. Build a
// small continuous skin once per shared model, in model space, so the wings,
// nacelles and gaps in a station survive even at oblique viewing angles.
const skins=new WeakMap(), simpleSkins=new WeakMap()
const identity=new T.Matrix4()
let GPU
// Set by the lazy FSR module. WebGL-only clients don't import WebGPU or TSL.
export function registerShieldGPU(api) { GPU=api }

function envelope(parts,span) {
  const bounds=new T.Box3()
  for (const {geometry,matrix} of parts) {
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    bounds.union(geometry.boundingBox.clone().applyMatrix4(matrix))
  }
  const size=bounds.getSize(new T.Vector3())
  const length=Math.max(size.x,size.y,size.z)
  if (!(length>0)) return
  // Budget by the diagonal: a narrow freighter gets more samples from
  // bow to stern than a station with three equally long axes.
  const step=size.length()/span
  const min=bounds.min.addScalar(-4*step)
  const [w,h,d]=size.toArray().map(n=>Math.ceil(n/step)+9)
  const layer=w*h
  const field=new Uint8Array(layer*d)
  // Sample even very large, sparsely triangulated panels. Thicken each
  // occupied cell by one neighbour in all directions to bridge fine seams.
  for (const {geometry,matrix} of parts) {
    const {attributes:{position}}=geometry
    const index=geometry.index?.array
    const attr=matrix.equals(identity)?position:position.clone().applyMatrix4(matrix)
    for (let i=0,n=index?.length??attr.count;i<n;i+=3) {
      const a=index?index[i]:i, b=index?index[i+1]:i+1, c=index?index[i+2]:i+2
      const x=attr.getX(a), y=attr.getY(a), z=attr.getZ(a)
      const bx=attr.getX(b)-x, by=attr.getY(b)-y, bz=attr.getZ(b)-z
      const cx=attr.getX(c)-x, cy=attr.getY(c)-y, cz=attr.getZ(c)-z
      const count=Math.max(1,Math.ceil(Math.max(Math.abs(bx),Math.abs(by),Math.abs(bz),
        Math.abs(cx),Math.abs(cy),Math.abs(cz))/step))
      for (let j=0;j<=count;j++) for (let k=0;k<=count-j;k++) {
        const p=Math.round((x-min.x+(j*bx+k*cx)/count)/step)
          +w*Math.round((y-min.y+(j*by+k*cy)/count)/step)
          +layer*Math.round((z-min.z+(j*bz+k*cz)/count)/step)
        if (field[p]===2) continue
        for (let z=p-layer;z<=p+layer;z+=layer) for (let q=z-w;q<=z+w;q+=w) {
          field[q-1] ||= 1
          field[q] ||= 1
          field[q+1] ||= 1
        }
        field[p]=2
      }
    }
  }

  // Dual grid. Every exposed voxel face shares its four corners with
  // adjacent faces, including across material boundaries and UV seams.
  const corners=new Uint32Array(field.length), vertices=[], indices=[], weights=[]
  function vertex(i) {
    if (!corners[i]) {
      vertices.push(min.x+(i%w-.5)*step, min.y+(Math.floor(i/w)%h-.5)*step, min.z+(Math.floor(i/layer)-.5)*step)
      corners[i]=vertices.length/3
      weights.push(0)
    }
    weights[corners[i]-1]+=4
    return corners[i]-1
  }
  function face(i,u,v) {
    const a=vertex(i), b=vertex(i+u), c=vertex(i+u+v), d=vertex(i+v)
    indices.push(a,b,c,c,d,a)
  }
  for (let i=0;i<field.length;i++) if (field[i]) {
    if (!field[i-1]) face(i,layer,w)
    if (!field[i+1]) face(i+1,w,layer)
    if (!field[i-w]) face(i,1,layer)
    if (!field[i+w]) face(i+w,layer,1)
    if (!field[i-layer]) face(i,w,1)
    if (!field[i+layer]) face(i+layer,1,w)
  }
  if (!vertices.length) return
  // Relax each corner towards the mean of the surrounding face centres.
  const points=new Float32Array(vertices), sums=new Float32Array(vertices.length)
  for (let pass=0;pass<4;pass++) {
    sums.fill(0)
    for (let i=0;i<indices.length;i+=6) {
      const a=3*indices[i], b=3*indices[i+1], c=3*indices[i+2], d=3*indices[i+4]
      for (let k=0;k<3;k++) {
        const sum=points[a+k]+points[b+k]+points[c+k]+points[d+k]
        sums[a+k]+=sum; sums[b+k]+=sum; sums[c+k]+=sum; sums[d+k]+=sum
      }
    }
    for (let i=0;i<weights.length;i++) for (let k=3*i;k<3*i+3;k++) points[k]=sums[k]/weights[i]
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(points,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return {geometry,length}
}

function skinFor(root,low) {
  // Batched contacts expose the shared geometry on their transform proxy.
  // The player and procedural models are groups of rigid submeshes.
  const key=root.geometry || root.children?.find(child=>child.isMesh)?.geometry || root
  const cache=low?simpleSkins:skins
  if (cache.has(key)) return cache.get(key)
  const parts=[]
  function visit(node,matrix) {
    if (node.geometry?.attributes?.position && !node.isSprite) parts.push({geometry:node.geometry,matrix})
    for (const child of node.children||[]) if (child.visible && !child.isSprite) {
      if (child.matrixAutoUpdate) child.updateMatrix()
      visit(child,matrix.clone().multiply(child.matrix))
    }
  }
  visit(root,identity)
  if (!parts.length) return
  const skin=envelope(parts,low?32:44)
  if (!skin) return
  cache.set(key,skin)
  const source=parts[0].geometry
  function release() {
    source.removeEventListener('dispose',release)
    skin.geometry.dispose()
    cache.delete(key)
  }
  source.addEventListener('dispose',release)
  return skin
}

// Bias the point towards the incident ray but allow an off-axis nose, or
// two prongs separated by a gap, to catch a shot aimed at the centreline.
function strike({geometry,length},direction) {
  const p=new T.Vector3(), best=new T.Vector3()
  const vertices=geometry.attributes.position
  let score=-Infinity
  for (let i=0;i<vertices.count;i++) {
    p.fromBufferAttribute(vertices,i)
    const along=p.dot(direction)
    const value=.17*length*along-(p.lengthSq()-along*along)
    if (value>score) {score=value; best.copy(p)}
  }
  return best.divideScalar(length)
}

// A single 16 KiB volume for all mottled shields. Sample it in model
// space so the light flows around a wing without stretching at the edge.
let noise
function mottling() {
  const bytes=new Uint8Array(16*16*16*4)
  let seed=7227
  for (let i=0;i<bytes.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    bytes[i]=seed>>>24
  }
  const texture=new T.Data3DTexture(bytes,16,16,16)
  texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping
  // Three's WebGPU mipmap generator expects 2D views.
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

const vertexShader=`
  uniform float invSize;
  varying vec3 hull,eye,n;
  void main() {
    vec4 view=modelViewMatrix*vec4(position,1.);
    eye=-view.xyz;
    n=normalMatrix*normal;
    hull=position*invSize;
    gl_Position=projectionMatrix*view;
  }
`
// Share the wave, cell and light calculations between GLSL and WGSL. The
// two languages differ in local declarations and texture sampler bindings.
function lighting(style,gpu) {
  const scalar=gpu?'let':'float', vector=gpu?'let':'vec3', rgba=gpu?'let':'vec4'
  const common=`
    ${vector} p=hull-hit;
    ${scalar} r=length(p);
    ${scalar} angle=1.-abs(dot(normalize(n),normalize(eye)));
    ${scalar} rim=angle*angle;
    ${gpu?'let':'bool'} switching=sweep.z>0.;
    ${scalar} facing=select(smoothstep(-.26,.14,dot(hull,side)),1.,switching);
    ${scalar} spark=select(bell(r/.105)*bell((phase-.14)/.125),0.,switching);
    ${vector} flare=mix(highlight,vec3(1.,1.,.79),.59);
    ${scalar} radius=.072+.79*phase*(1.6-.65*phase);
    ${scalar} front=select(r-radius,.55*(hull.y*sweep.x+sweep.y-phase*sweep.z),switching);
    // Charge lingers behind the rising front, ahead of the falling one.
    ${scalar} held=smoothstep(-.075,.075,select(front,-front,sweep.x>0.));
  `
  if (style==='lattice') return common+`
    // The nearest sites of two interleaved cubic grids form one continuous
    // 3D lattice. No planar UV projection to pinch at a keel or wing tip.
    ${vector} q=hull*13.;
    ${vector} a=fract(q+vec3(.5))-vec3(.5);
    ${vector} b=fract(q)-vec3(.5);
    ${vector} delta=select(b,a,dot(a,a)<dot(b,b));
    ${vector} cell=q-delta;
    ${vector} v=abs(delta);
    ${scalar} edge=min(.5-max(max(v.x,v.y),v.z),(.75-v.x-v.y-v.z)*.57735);
    ${scalar} aa=max(.012,.57*length(fwidth(q)));
    ${scalar} line=(1.-smoothstep(.024-aa,.024+aa,edge))*min(1.,.063/aa);
    ${scalar} seed=fract(dot(cell,vec3(.183,.719,.357)));
    ${scalar} wave=select(length(cell/13.-hit)-radius,front,switching)+.052*seed;
    ${scalar} flash=bell(wave/.098);
    ${scalar} after=select(bell((wave+.12)/.21),held,switching);
    ${vector} color=baseColor*(flash*(.13+.29*seed)+.09*after)+edgeColor*(
      line*(.94*flash+.42*after)+rim*(.74*flash+.40*after))
      +highlight*.26*flash*line+flare*.81*spark;
  `
  if (style==='mottled') {
    const sample=gpu?'field(volume,filtering,':'field('
    return common+`
    // Overlapping pools of light, like the diffusion on the bridge glass.
    ${rgba} soft=${sample}hull*5.4+vec3(-.61,1.26,.54)*phase);
    ${rgba} grain=${sample}hull*13.1+soft.zwx*.82+vec3(.86,-1.33,.69)*phase);
    ${rgba} mote=${sample}hull*25.3+grain.xyz*.84+vec3(-1.17,-.74,.83)*phase);
    ${scalar} islands=.34*soft.z+.50*grain.x+.26*mote.w;
    ${scalar} cells=smoothstep(-.12,.25,islands);
    ${scalar} glint=smoothstep(.10,.41,islands+.29*grain.y);
    ${scalar} flecks=clamp(.17+.63*soft.x+.62*grain.z,0.,.91);
    ${scalar} amber=select(flecks,mix(flecks,1.,.36+.56*smoothstep(.09,.79,phase*1.31)),sweep.x<0.);
    ${scalar} wave=front+.10*soft.w+.048*grain.z;
    ${scalar} crest=bell(wave/.088);
    ${scalar} pool=select(bell((wave+.14)/.22)*(1.-smoothstep(.01,.18,wave)),held,switching);
    ${vector} color=mix(baseColor,edgeColor,amber)*(
      pool*(.08+.38*cells+.32*rim)+crest*(.14+.28*cells+.42*rim))
      +highlight*.54*glint*(pool+.56*crest)+flare*.87*spark;
    `
  }
  return common+`
    ${scalar} width=max(.006,fwidth(front)*.72);
    ${scalar} bend=sin(34.*p.x+14.*p.z+phase*7.)*sin(37.*p.y-22.*p.z-phase*6.);
    ${scalar} wave=front+.014*bend;
    ${scalar} crest=bell(wave/width)*min(1.,.011/width);
    ${scalar} echo=bell((wave+.084+.012*bend)/(.83*width))*min(1.,.008/width);
    ${scalar} surge=bell(wave/.049);
    ${scalar} trail=select(bell((wave+.11)/.18),held,switching);
    ${vector} color=baseColor*(.42*trail+.53*surge)
      +edgeColor*(.34*echo+.16*surge+rim*(.72*trail+.66*surge))
      +highlight*.89*crest+flare*.88*spark;
  `
}

const shaders=new Map(), nodes=new Map()
function glShader(style) {
  if (!shaders.has(style)) shaders.set(style,`
    varying vec3 hull,eye,n;
    uniform vec3 hit,side,sweep;
    uniform vec3 baseColor,edgeColor,highlight;
    uniform float phase,energy;
    #define select(a,b,c) ((c)?(b):(a))
    ${style==='mottled'?`
    precision highp sampler3D;
    uniform sampler3D volume;
    vec4 field(vec3 p) {
      return texture(volume,(floor(p)+smoothstep(0.,1.,fract(p))+.5)/16.)-.5;
    }`:''}
    float bell(float x) { return exp2(-x*x); }
    void main() {
      ${lighting(style,false)}
      gl_FragColor=vec4(color,energy*(.13+.87*facing));
    }
  `)
  return shaders.get(style)
}

function gpuShader(style) {
  const mottled=style==='mottled'
  if (!nodes.has(style)) nodes.set(style,GPU.TSL.wgslFn(`
    fn shieldLight(hull:vec3f,eye:vec3f,n:vec3f,hit:vec3f,side:vec3f,sweep:vec3f,
      baseColor:vec3f,edgeColor:vec3f,highlight:vec3f,phase:f32,energy:f32
      ${mottled?',volume:texture_3d<f32>,filtering:sampler':''})->vec4f {
      ${lighting(style,true)}
      // FSR composites into linear HDR. Weight by the glow itself so
      // unlit parts contribute neither light nor motion to the history.
      let glow=min(1.,max(color.x,max(color.y,color.z)));
      return vec4f(color,min(1.,glow*energy*(.13+.87*facing)));
    }
    fn bell(x:f32)->f32 { return exp2(-x*x); }
    ${mottled?`
    fn field(volume:texture_3d<f32>,filtering:sampler,p:vec3f)->vec4f {
      let q=floor(p)+smoothstep(vec3(0.),vec3(1.),fract(p))+vec3(.5);
      return textureSample(volume,filtering,q/16.)-vec4(.5);
    }`:''}
  `))
  return nodes.get(style)
}

function surface(style,charge,side,gpu) {
  const {base,edge,highlight}=shieldPalette(style,charge)
  const options={transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}
  const values={phase:0,energy:0,invSize:1,side:side||new T.Vector3(),hit:new T.Vector3(),sweep:new T.Vector3(),
    baseColor:new T.Color(base),edgeColor:new T.Color(edge),highlight:new T.Color(highlight)}
  const uniforms={}
  for (const [name,value] of Object.entries(values)) uniforms[name]=gpu?GPU.TSL.uniform(value):{value}
  if (style==='mottled') {
    noise??=mottling()
    uniforms.volume=gpu?GPU.TSL.texture3D(noise):{value:noise}
  }
  if (!gpu) {
    const material=new T.ShaderMaterial({...options,uniforms,vertexShader,fragmentShader:glShader(style)})
    return {material,uniforms}
  }
  // A color node keeps the motion attachment that FSR needs for reprojection.
  const {positionGeometry,positionViewDirection,normalViewGeometry,sampler}=GPU.TSL
  const material=new GPU.MeshBasicNodeMaterial(options)
  const {invSize,...inputs}=uniforms
  if (uniforms.volume) inputs.filtering=sampler(uniforms.volume)
  material.colorNode=gpuShader(style)({...inputs,hull:positionGeometry.mul(invSize),
    eye:positionViewDirection,n:normalViewGeometry})
  return {material,uniforms}
}

export function impactOption(group,e,g,low,reduced,style,target) {
  if (!(e.absorbed>0)) return
  const id=e.to.id, onboard=id===(g.player.id??'player')
  target??=onboard?g.player:g.objects?.find(o=>o.id===id)
  if (!target) return
  const charge=shieldStrength(target,e)
  const intensity=(.78+.30*charge)*(.78+.27*Math.min(1,e.absorbed/10))
  // e.from is the beam contact or detonation, e.to the centre at impact.
  // Freeze this bearing on the hull, even while the target rolls or turns.
  const angle=T.MathUtils.degToRad(impactBearing(e,target))
  const side=new T.Vector3(Math.sin(angle),0,-Math.cos(angle))
  return hullEffect(group,{id,onboard,style,low,reduced,charge,intensity,side})
}

export function transitionOption(group,target,style,low,reduced,onboard) {
  if (!Number.isFinite(target.shieldChangedAt)) return
  const charge=shieldStrength(target)
  return hullEffect(group,{id:target.id,onboard,style,low,reduced,charge,
    intensity:.56+.28*charge,rise:target.shieldsUp?1:-1})
}

function hullEffect(group,{id,onboard,style,low,reduced,charge,intensity,side,rise}) {
  let root,shield,uniforms,backend
  return (f,player,contacts,camera,time,own)=>{
    const model=onboard?own:contacts.get(id)?.mesh
    group.visible=!!model?.visible && f>=0 && f<(rise?1:.95)
    if (!group.visible) return
    const gpu=camera?.coordinateSystem===T.WebGPUCoordinateSystem
    if (model!==root || gpu!==backend) {
      const skin=skinFor(model,low)
      if (!skin) {group.visible=false; return}
      root=model
      if (!shield || gpu!==backend) {
        const next=surface(style,charge,side,gpu)
        uniforms=next.uniforms
        if (shield) {
          shield.material.dispose()
          shield.material=next.material
        } else {
          shield=new T.Mesh(skin.geometry,next.material)
          group.add(shield)
        }
        backend=gpu
      }
      shield.geometry=skin.geometry
      uniforms.invSize.value=1/skin.length
      if (rise) {
        // Scale the glass sweep to this ship's keel and dorsal extremes.
        // The front crosses the glass before the trailing light fades.
        const {min,max}=skin.geometry.boundingBox
        const height=max.y-min.y
        uniforms.sweep.value.set(rise*skin.length/height,.055+(rise>0?-min.y:max.y)/height,
          rise>0?1.68*2.58/2:1.31*2.75/2)
      } else uniforms.hit.value=strike(skin,side)
    }
    group.position.copy(model.position)
    group.quaternion.copy(model.quaternion)
    group.scale.copy(model.scale)
    const {smoothstep}=T.MathUtils
    const fade=rise ? smoothstep(f,0,.15)*(1-smoothstep(f,rise>0 ? .48 : .32,1)) : 1-smoothstep(f,.22,.95)
    uniforms.phase.value=reduced ? (rise ? .26 : .18) : f
    if (rise<0) {
      const palette=shieldPalette(style,charge,1.31*uniforms.phase.value)
      uniforms.baseColor.value.setHex(palette.base)
      uniforms.edgeColor.value.setHex(palette.edge)
      uniforms.highlight.value.setHex(palette.highlight)
    }
    uniforms.energy.value=intensity*(reduced ? .53 : 1)*fade
  }
}
