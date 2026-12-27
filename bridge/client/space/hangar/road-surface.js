import * as T from 'three'

// One strip across the entire lane. The tyre runs, joint lips, edging,
// studs and dashed guides live in road space even through a bank of turns.
function roadwayMaps(w,h,color,height){
  const surface=(data,format)=>{
    const map=new T.DataTexture(data,w,h,format)
    map.wrapT=T.RepeatWrapping
    map.minFilter=T.LinearMipmapLinearFilter
    map.magFilter=T.LinearFilter
    map.generateMipmaps=true
    map.anisotropy=4
    map.userData.local=true
    map.needsUpdate=true
    return map
  }
  const map=surface(color,T.RGBAFormat)
  map.colorSpace=T.SRGBColorSpace
  return {map,bumpMap:surface(height,T.RedFormat)}
}

function roadMap(){
  const w=256,h=512,color=new Uint8Array(w*h*4),height=new Uint8Array(w*h)
  let seed=73677
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const a=Math.abs(u-127.5),i=v*w+u,j=4*i,t=v%128
    seed=Math.imul(seed,1664525)+1013904223|0
    let tone=0x303e52,relief=137
    let shade=.99+seed/4294967296*.115
    shade-=.171*Math.max(0,1-Math.abs(a-43)/14)
    if(a>121){tone=0x647287;relief=165}
    else if(a>=110&&a<115){tone=u<128?0xf7bb61:0xe2e1d2;relief=149}
    else if(a>=82&&a<85&&v>144&&v<320){tone=0x768393;relief=148}
    if(a>113&&Math.abs(v-256)<14){
      tone=0x081422;relief=117
      if(a>116&&a<127&&Math.abs(v-256)<9){tone=u<128?0x8cecff:0xffc753;relief=192}
    }else if(t===0||a===99.5||a===.5){
      relief=63;shade*=.47
    }else if(t===1||a===98.5||a===1.5)shade*=1.27
    else if((a===94.5||a===5.5)&&(t===5||t===122)){relief=75;shade*=.52}
    height[i]=relief
    color[j]=Math.min(255,(tone>>16)*shade)
    color[j+1]=Math.min(255,(tone>>8&255)*shade)
    color[j+2]=Math.min(255,(tone&255)*shade)
    color[j+3]=255
  }
  return roadwayMaps(w,h,color,height)
}

export function guideway(distances,point) {
  const position=[],uv=[],tri=[]
  // Fit a whole number of repeats to the loop so the last stud matches
  // the first one. Share vertices at every join. Collapse straight runs
  // while retaining the sampled curvature and ramp profiles.
  const repeat=Math.round(distances.length/7.89)/distances.length
  function row(d,p){
    const n=position.length/3
    position.push(...point(p,-2.76),...point(p,2.76))
    uv.push(0,d*repeat,1,d*repeat)
    if(n)tri.push(n-2,n-1,n,n-1,n+1,n)
  }
  let a=distances.sample(0),prior=a
  row(0,a)
  const n=Math.ceil(distances.length/1.73)
  for(let i=1;i<=n;i++){
    const d=i*distances.length/n,b=distances.sample(d)
    // Test with sin/cos since the headings wrap through +/- pi.
    if(i<n && Math.cos(a.angle-b.angle)>.99999998 && !a.y&&!prior.y&&!b.y){
      prior=b
      continue
    }
    if(a!==prior)row(d-distances.length/n,prior)
    row(d,b)
    a=prior=b
  }
  const geometry=new T.BufferGeometry()
  geometry.setIndex(tri)
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,new T.MeshPhongMaterial({...roadMap(),bumpScale:.016,
    specular:0x242932,shininess:28}))
  mesh.name='Apron road · guide strip'
  return mesh
}

// The long express lanes share a single repeat of 22 metres, including
// the two traffic directions, polished wheel tracks and recessed markers.
// They cost the same number of faces between portals 50 m or 2 km apart.
let laneMaps,lanes=0
function expressMap() {
  const w=384,h=768,color=new Uint8Array(w*h*4),height=new Uint8Array(w*h)
  let state=5329
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const i=v*w+u,j=i*4
    const z=(u+.5)/w*10-5,d=Math.abs(z),a=Math.abs(d-2.28)
    const x=22*((z>0?v+.5:h-v-.5)/h),t=x-11
    state=Math.imul(state,1664525)+1013904223|0
    let tone=0x344154,relief=139
    let shade=.992+state/4294967296*.107-.19*Math.max(0,1-Math.abs(a-1.08)/.42)
    const kerb=d>4.49,stud=x%(22/7)
    if(kerb) {
      tone=d>4.61?0x243249:0x586676
      relief=188
      if(d>4.68&&d<4.87) {
        tone=0x0f1c29
        if(stud<1.091){tone=z>0?0x93e7fc:0xffb448;relief=213}
      }
    } else if(Math.abs(d-4.25)<.062)tone=0xf5af42
    else if(Math.abs(d-4.4)<.027)tone=0xaeb5b7
    else if(d>4&&d<4.11&&stud<1.62)tone=0x7b899a
    else if(d>.056&&d<.127||d>.15&&d<.306&&x%11<.423)tone=0xe7e2c9
    else if((a<.84&&Math.abs(t+.64*a)<.275)||(t<0&&t>-2.6&&a<.095))tone=0xe3ded1
    else if(v%96<2||Math.abs(a-1.51)<.03) {
      relief=58
      shade*=v%96===1?1.24:.58
    } else if(v%96===6&&Math.abs(a-1.376)<.049) {
      relief=72
      shade*=.53
    }
    height[i]=relief
    color[j]=Math.min(255,(tone>>16)*shade)
    color[j+1]=Math.min(255,(tone>>8&255)*shade)
    color[j+2]=Math.min(255,(tone&255)*shade)
    color[j+3]=255
  }
  const maps=roadwayMaps(w,h,color,height)
  // The last road to release this atlas owns disposal.
  for(const map of Object.values(maps))map.userData.local=false
  return maps
}

export function expressDeck(length,end) {
  const start=end-6,span=length-2*start
  const position=[],tri=[],uv=[]
  const section=[[-4.94,0],[-4.94,.216],[-4.59,.216],[-4.5,.188],[-4.5,.034],
    [4.5,.034],[4.5,.188],[4.59,.216],[4.94,.216],[4.94,0]]
  for(const [z,h] of section) {
    const i=position.length/3
    position.push(start,h,z,start+span,h,z)
    const u=z*.1+.5
    uv.push(u,0,u,span/22)
    if(i)tri.push(i-2,i,i-1,i-1,i,i+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(position,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(tri)
  g.computeVertexNormals()
  lanes++
  laneMaps??=expressMap()
  const material=new T.MeshPhongMaterial({...laneMaps,bumpScale:.012,specular:0x1f2531,shininess:26})
  material.addEventListener('dispose',function free(){
    material.removeEventListener('dispose',free)
    if(--lanes)return
    for(const map of Object.values(laneMaps))map.dispose()
    laneMaps=null
  })
  const mesh=new T.Mesh(g,material)
  mesh.name='Busway carriageway'
  return mesh
}
