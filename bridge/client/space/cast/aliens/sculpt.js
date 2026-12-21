import { T, enamel, ratio } from './mesh.js'

// Mouth palette in tools/cast_mouth.py. A tooth carried by the Open
// shape key belongs to the lower jaw, in shadow behind the lip.
const mouthStart=14, tooth=16, tongue=17, rim=19
function liningUV(points,open){
  const uv=new Float32Array(2*points.length)
  points.forEach((pt,i)=>{
    const slot=pt[5]
    if(slot!==0 && slot<mouthStart) return
    uv[2*i]=1
    uv[2*i+1]=slot===tooth?.65:slot===tongue?.24:slot===rim?.31:0
  })
  for(let k=0;k<open.length;k+=4){
    const i=open[k]
    if(points[i][5]===tooth) uv[2*i]=2
  }
  return new T.BufferAttribute(uv,2)
}

export function pigments(model,a) {
  const colors=model.palette.map(hex=>new T.Color('#'+hex))
  colors[0]=ratio(a.skin,'#'+model.palette[0])
  colors[1].set(a.skin)
  colors[2].set(a.hairColor)
  colors[3].set(a.eyes)
  colors[4].set(a.trim)
  return colors
}

// Blender's relative shape keys share one index space. Apply identity keys
// once, then accumulate only the sparse deltas for the current expression.
// Both materials read the same position attribute, including the mouth rim.
function deform(points,keys,weights) {
  for(const name in weights) {
    const a=weights[name], offsets=keys[name]
    if(!a) continue
    for(let n=0;n<offsets.length;n+=4) {
      const i=3*offsets[n]
      points[i]+=a*offsets[n+1]
      points[i+1]-=a*offsets[n+2]
      points[i+2]+=a*offsets[n+3]
    }
  }
}

export function attach(r,model,name,identity,colors,width,sample) {
  const {points,keys,skin,gear}=model.meshes[name]
  const rest=new Float32Array(points.length*3)
  const source=new Float32Array(points.length*2)
  points.forEach(([x,y,z,u,v],i)=>{
    rest.set([x,-y,z],3*i)
    source.set([(416+u)/832,1-v/466],2*i)
  })
  deform(rest,keys,identity)
  const position=new T.BufferAttribute(rest.slice(),3)
  const uv=new T.BufferAttribute(source,2)
  const detail=sample?enamel('face'):r.paint
  for(const indices of [skin,gear]) {
    if(!indices.length) continue
    const glazed=indices===skin
    const pigment=new Float32Array(rest.length)
    // The untextured lining can use its UVs for occlusion and gloss.
    // The contact loop has different shading on either side of the lip.
    points.forEach(([x,y,z,u,v,slot,gain],i)=>{
      // The top edge of the mouth belongs to the skin and the lining.
      // Keep the underside in shadow without duplicating the moving seam.
      if(!glazed && slot===0) slot=5
      if(!sample && r.a.hair==='braid' && y>71 && y<80) slot=4
      const color=colors[slot]
      pigment.set([gain*color.r,gain*color.g,gain*color.b],3*i)
    })
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',position)
    geo.setAttribute('uv',!glazed && sample?liningUV(points,keys.Open):uv)
    geo.setAttribute('color',new T.BufferAttribute(pigment,3))
    geo.setIndex(indices)
    const mesh=new T.Mesh(geo,glazed?r.skin:detail)
    mesh.name=sample?name+(glazed?' skull and mandible':' eyes and mouth lining'):name
    mesh.scale.x=width
    r.head.add(mesh)
  }
  if(!sample) return
  position.setUsage(T.DynamicDrawUsage)
  r.moves.push(p=>{
    position.array.set(rest)
    const weights=sample(p)
    deform(position.array,keys,weights)
    detail.uniforms.aperture.value=weights.Open
    position.needsUpdate=true
  })
}
