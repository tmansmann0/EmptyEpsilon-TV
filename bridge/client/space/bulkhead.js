import * as T from 'three'

// The picture sits on z=0. In these units a 16:9 camera sees 16 by 9 at
// that plane. Sweep the whole wall section around a shallow, asymmetric arch.
export function aperture() {
  const path=new T.Path()
  path.moveTo(0,4.02)
  path.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65)
  path.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75)
  path.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54)
  path.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36)
  path.bezierCurveTo(4.71,-3.36,2.14,-3.30,0,-3.30)
  const half=path.getPoints(24)
  return half.concat(half.slice(1,-1).reverse().map(p=>new T.Vector2(-p.x,p.y)))
}

// Distance from the glass, depth towards the viewer, baked ambient occlusion.
// A narrow recessed rubber seal separates the glass from the cast shell.
const seal=[
  [0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],
  [.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]
]
const shell=[
  [.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],
  [.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],
  [.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],
  [.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]
]

function section(points,profile,tint) {
  const positions=[], colors=[], uv=[], index=[]
  const n=points.length
  const base=new T.Color(tint)
  for (let j=0;j<profile.length;j++) {
    const [d,z,ao]=profile[j]
    for (let i=0;i<n;i++) {
      const normal=points[(i+1)%n].clone().sub(points[(i+n-1)%n]).normalize()
      const x=points[i].x-d*normal.y, y=points[i].y+d*normal.x
      const contact=Math.max(0,Math.abs(x)-4.63)
      const shadow=y<0 ? Math.exp(-contact*5-Math.max(0,y+3.78)*9) : 0
      const value=ao*(1-.74*shadow)
      positions.push(x,y,z)
      colors.push(base.r*value,base.g*value,base.b*value)
      uv.push((x+z*.72)*.68,(y-z*.7)*.68)
      if (!j) continue
      const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n
      index.push(a,b,a+n,b,b+n,a+n)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

function powderCoat() {
  let seed=245
  const bytes=new Uint8Array(256*256)
  for (let i=0;i<bytes.length;i++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    bytes[i]=seed>>>24
  }
  const map=new T.DataTexture(bytes,256,256,T.RedFormat)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

// The two trim strips leave the sloping return free for the projectors.
export function dressFrame(wall,desk) {
  const edge=aperture()
  function strip(name,tint,profile,roughness,metalness) {
    const rail=new T.Mesh(section(edge,profile,tint),new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}))
    rail.name=name
    wall.add(rail)
  }
  strip('Ferrule',0x979da8,[[.055,.063,.24],[.064,.102,.64],[.079,.118,.96],[.092,.13,.65],[.099,.131,.24],[.117,.147,.27],[.129,.156,.88],[.14,.157,.4]],.3,.66)
  strip('Pinstripe',0x7a838c,[[.324,.32,.38],[.337,.332,.13],[.348,.336,.16],[.353,.343,1],[.37,.342,.86],[.388,.335,.16],[.41,.334,.21],[.423,.332,.54]],.28,.58)
  const surface=wall.children[1].material, enamel=desk.children[0].material
  surface.color.setHex(0x888e9a)
  surface.roughness=.47
  surface.metalness=.38
  surface.bumpScale=.0019
  enamel.color.copy(surface.color).multiplyScalar(1.18)
  enamel.bumpMap=surface.bumpMap
  enamel.bumpScale=.00112
  enamel.roughness=.47
  enamel.metalness=.247
  desk.children[1].material.roughness=.43
  wall.children[0].material.roughness=.29
}

export function buildBulkhead() {
  const group=new T.Group()
  group.name='Viewscreen recess'
  const edge=aperture()
  group.add(new T.Mesh(section(edge,seal,0x343336),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.46})))
  group.add(new T.Mesh(section(edge,shell,0xb5b3b1),
    new T.MeshStandardMaterial({vertexColors:true,roughness:.8,bumpMap:powderCoat(),bumpScale:.0032})))
  return group
}
