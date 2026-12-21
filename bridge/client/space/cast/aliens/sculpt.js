import { T, ratio } from './mesh.js'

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
  for(const indices of [skin,gear]) {
    if(!indices.length) continue
    const glazed=indices===skin
    const pigment=new Float32Array(rest.length)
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
    geo.setAttribute('uv',uv)
    geo.setAttribute('color',new T.BufferAttribute(pigment,3))
    geo.setIndex(indices)
    const mesh=new T.Mesh(geo,glazed?r.skin:r.paint)
    mesh.name=sample?name+(glazed?' skull and mandible':' eyes and mouth lining'):name
    mesh.scale.x=width
    r.head.add(mesh)
  }
  if(!sample) return
  position.setUsage(T.DynamicDrawUsage)
  r.moves.push(p=>{
    position.array.set(rest)
    deform(position.array,keys,sample(p))
    position.needsUpdate=true
  })
}
