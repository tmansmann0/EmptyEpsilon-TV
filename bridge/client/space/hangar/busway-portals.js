import * as T from 'three'

// The shared sheet in tools/hangars/road_fleet_portals.py bakes the static
// edge lighting and relief of the fans, ducts, hatches, signs and cableways.
// Its eight-pixel gutters keep neighbouring charts out of oblique mip levels.
const charts={
  vent:[0,0,256,256],entry:[256,0,256,256],fan:[512,0,256,256],louvre:[768,0,256,256],
  switchgear:[0,256,256,256],rear:[256,256,512,192],rail:[256,448,512,64],
  tunnel:[768,256,256,256],roof:[0,512,256,192],seam:[256,512,256,192],
  skirt:[0,704,512,128],front:[512,512,512,320],board:[0,832,512,96],
  ceiling:[0,928,512,96],pylon0:[512,832,128,192],pylon1:[640,832,128,192],
  white:[768,832,128,192],steel:[896,832,128,192]
}
const sides=[-1,1],square=[[0,0],[1,0],[1,1],[0,1]]
const black=0x030509,steel=0x56657b,slate=0x293749,ice=0xb2e8ff
let atlas,users=0
function sheet(){
  if(!atlas){
    atlas=globalThis.document?.createElementNS?new T.TextureLoader().load('/assets/hangar/busway-portals.webp'):new T.Texture()
    atlas.colorSpace=T.SRGBColorSpace
    atlas.anisotropy=4
  }
  users++
  return atlas
}

// All the visible faces, including the signal colours, form one draw for
// both tunnels. A polygon can have its own projection onto the same chart.
function panels(){
  const xyz=[],uv=[],rgb=[],index=[],color=new T.Color()
  function face(key,points,tint=0xffffff,coords=square){
    const [x,y,w,h]=charts[key],first=xyz.length/3
    color.setHex(tint)
    for(let i=0;i<points.length;i++){
      const [u,v]=coords[i]
      xyz.push(...points[i])
      uv.push((x+8+u*(w-16))/1024,1-(y+8+v*(h-16))/1024)
      rgb.push(color.r,color.g,color.b)
      if(i>1)index.push(first,first+i-1,first+i)
    }
  }
  function wall(key,x0,x1,lo,hi,z,tint){
    face(key,[[x0,hi,z],[x1,hi,z],[x1,lo,z],[x0,lo,z]],tint)
  }
  function end(key,x,lo,hi,z0,z1,tint){
    face(key,[[x,hi,z1],[x,hi,z0],[x,lo,z0],[x,lo,z1]],tint)
  }
  function top(key,x0,x1,y,z0,z1,tint){
    face(key,[[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],tint)
  }
  function beacon(x,z){
    const first=xyz.length/3
    const [u,v]=charts.white
    for(const [r,h] of [[.233,7.205],[.176,7.535]]){
      for(const [s,t] of square){
        xyz.push(x+r*(2*s-1),h,z+r*(2*t-1))
        uv.push((u+64)/1024,1-(v+96)/1024)
        rgb.push(1,.068,.019)
      }
    }
    for(let i=0;i<4;i++){
      const a=first+i,b=first+(i+1)%4
      index.push(a,a+4,b,b,a+4,b+4)
    }
    index.push(first+4,first+5,first+6,first+4,first+6,first+7)
  }
  function build(){
    const geometry=new T.BufferGeometry()
    geometry.setIndex(index)
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage))
    return geometry
  }
  return {face,wall,end,top,beacon,build,rgb}
}

function profile(x,w,height,k){
  return [[x,0,-w],[x,height-k,-w],[x,height,k-w],[x,height,w-k],[x,height-k,w],[x,0,w]]
}

function throat(y,d,back,trim){
  const inner=x=>profile(x,4.819,4.682,.675)
  const join=(a,b,i)=>[a[i],b[i],b[i+1],a[i+1]]
  // The return must remain solid all the way to the ground. Its precise
  // X coordinate determines when the bus can pitch down behind the wall.
  y.end('white',back,-.01,4.803,-4.886,4.886,black)
  const mouth=inner(d),returnWall=inner(back),outer=profile(d,5.746,6.159,.96)
  const band=profile(d+.057,5.123,4.996,.83),lip=profile(d+.057,5.346,5.219,.93)
  const projection=pts=>pts.map(([,h,z])=>[.5-z/11.492,1-h/6.159])
  for(let i=0;i<5;i++){
    const shell=join(mouth,outer,i)
    y.face('front',shell,0xffffff,projection(shell))
    if(i!==2)y.face('rail',join(band,lip,i),trim)
    if(i===2){
      y.top('ceiling',back,d,4.682,-4.144,4.144)
    }else{
      const points=i<2?[returnWall[i+1],mouth[i+1],mouth[i],returnWall[i]]:join(returnWall,mouth,i)
      if(i===1||i===3)y.face('white',points,0x0b1621)
      else y.face('tunnel',points)
    }
  }
  // Lit jambs and the visor stand proud of the mouth, visible even from
  // down the side wall. Positive Z is the outbound (red) half of the sign.
  for(const s of sides){
    const a=s*4.864,b=s*5.949
    y.end(s>0?'pylon0':'pylon1',d+.308,0,4.382,a,b)
    y.wall('white',d-.18,d+.308,0,4.382,a,slate)
    y.wall('steel',d-.818,d+.308,0,4.382,b)
    y.top('white',d-.31,d+.308,4.382,a,b,steel)
    y.wall('white',d,d+.396,4.808,6.076,s*4.161,slate)
    y.wall('white',d-.827,d+.155,6.076,6.433,s*4.955,steel)
  }
  y.top('white',d,d+.396,4.808,-4.161,4.161,black)
  y.top('white',d,d+.396,6.076,-4.161,4.161,steel)
  y.top('rail',d-.827,d+.155,6.433,-4.955,4.955,trim)
  y.end('white',d+.155,6.076,6.433,-4.955,4.955,steel)
  y.end('white',d-.827,6.076,6.433,-4.955,4.955,slate)
}

function shell(y,d,trim){
  const start=5.46,finish=d-.694,bays=Math.max(3,Math.round((d-6.25)/4.14))
  const step=(finish-start)/bays
  // A continuous weather skin from the low service end over the ductwork
  // to the arch. The rear face follows the chamfers at the top corners.
  const rake=[profile(.0145,5.48,3.33,1.05),profile(1.81,5.683,4.721,1.05),
    profile(start,5.969,6.243,1.365)]
  y.face('rear',rake[0],0xffffff,rake[0].map(([,h,z])=>[.5+z/10.96,1-h/3.33]))
  for(let n=0;n<2;n++){
    const a=rake[n],b=rake[n+1]
    for(let i=0;i<5;i++){
      if(i===2&&n===1)continue
      const key=i===2?'seam':n===1&&(i===0||i===4)?'switchgear':'steel'
      y.face(key,i<2?[a[i+1],b[i+1],b[i],a[i]]:[a[i],b[i],b[i+1],a[i+1]])
    }
  }
  const b=profile(finish,5.969,6.243,1.365),c=profile(d,5.746,6.159,.96)
  for(let i=0;i<5;i++)y.face('steel',[b[i],c[i],c[i+1],b[i+1]])
  for(const s of sides){
    const z=s*5.969
    y.face('louvre',[[start,6.243,0],[start,6.243,s*4.604],
      [1.81,4.721,s*4.633],[1.81,4.721,0]])
    for(let j=0;j<bays;j++){
      const x=start+j*step,u=x+step
      y.face('seam',[[x,6.243,s*4.604],[u,6.243,s*4.604],[u,4.878,z],[x,4.878,z]],0x8496a9)
      y.wall(j===1?'entry':'vent',x,u,0,4.878,z)
      y.wall('rail',x+step*.12,u-step*.12,4.116,4.479,z+.009*s,trim)
    }
    // Walkable-looking two-step sill and a raised sill rail along both sides.
    const door=start+step*1.5
    for(const [w,h,width] of [[.973,.36,6.472],[.892,.60,6.384]]){
      const q=width*s
      y.top('skirt',door-w,door+w,h,z,q)
      y.wall('white',door-w,door+w,0,h,q,steel)
      for(const t of sides)y.end('white',door+t*w,0,h,z,q,slate)
    }
    for(const [left,right] of [[1.81,door-.896],[door+.896,finish]]){
      y.wall('rail',left,right,.421,.61,6.121*s,trim)
      y.top('white',left,right,.61,5.638*s,6.121*s,steel)
    }
    y.face('rail',[[start,5.447,s*5.417],[finish,5.447,s*5.417],
      [finish,5.255,s*5.609],[start,5.255,s*5.609]],trim)
  }
}

function roof(y,d,trim){
  const x0=5.46,x1=d-.694,length=x1-x0
  const count=Math.max(2,Math.floor((d-6.36)/4.39))
  for(const s of sides){
    for(let i=0;i<6;i++){
      const x=x0+i*length/6
      y.top('roof',x,x+length/6,6.243,1.926*s,4.604*s)
      if(!(i%2))y.top('white',x+length/12-.411,x+length/12+.411,6.375,4.005*s,4.265*s,ice)
    }
    y.wall('white',x0,x1,6.243,6.36,4.35*s,steel)
    y.top('rail',x0,x1,6.36,3.897*s,4.35*s,trim)
  }
  // Raised fan housings keep the roof readable at grazing incidence.
  // The blades, grille, hub, vents and fasteners share the same UV island.
  for(let i=0;i<count;i++){
    const x=x0+length*(i+.5)/count
    const plate=[[x-1.926,6.243,-1.926],[x+1.926,6.243,-1.926],
      [x+1.926,6.243,1.926],[x-1.926,6.243,1.926]]
    const corner=plate.map(([u,,v])=>[x+(u-x)*.949,6.619,v*.949])
    y.face('fan',corner)
    for(let j=0;j<4;j++){
      const k=(j+1)%4
      y.face('white',[plate[j],plate[k],corner[k],corner[j]],j%2?slate:steel)
    }
    const edge=i?x-length/count+1.926:x0
    y.top('seam',edge,x-1.926,6.243,-1.926,1.926)
    if(i===count-1)y.top('seam',x+1.926,x1,6.243,-1.926,1.926)
  }
  for(const s of sides){
    const x=d-1.274,z=3.58*s
    for(const t of sides){
      y.wall('white',x-.166,x+.166,6.243,7.207,z+t*.166,steel)
      y.end('white',x+t*.166,6.243,7.207,z-.166,z+.166,slate)
      y.wall('white',x-.281,x+.281,7.078,7.21,z+t*.281,slate)
      y.end('white',x+t*.281,7.078,7.21,z-.281,z+.281,black)
    }
  }
}

function signals(y,d){
  const lamps=[]
  for(const s of sides){
    const start=y.rgb.length
    y.beacon(d-1.274,3.58*s)
    const board=y.rgb.length,side=s*4.161,u=s>0?0:1
    lamps.push({start,end:board,phase:s*1.57})
    y.face('board',[[d+.396,6.076,side],[d+.396,6.076,0],[d+.396,4.808,0],[d+.396,4.808,side]],
      0xffffff,[[u,0],[.5,0],[.5,1],[u,1]])
    lamps.push({start:board,end:y.rgb.length,phase:s*.72,sign:true})
  }
  return lamps
}

export function buswayPortals(length,seed){
  const depth=Math.min(30.81,length*.352),back=depth-5.49
  const y=panels(),trim=[0xf39532,0x4fabb3,0xdd663a,0xb89d54][seed&3]
  throat(y,depth,back,trim)
  shell(y,depth,trim)
  roof(y,depth,trim)
  const lights=signals(y,depth)
  const geometry=y.build()
  const material=new T.MeshBasicMaterial({map:sheet(),vertexColors:true,side:T.DoubleSide})
  const mesh=new T.InstancedMesh(geometry,material,2)
  mesh.name='Busway portals'
  mesh.setMatrixAt(1,new T.Matrix4().makeRotationY(Math.PI).setPosition(length,0,0))
  mesh.addEventListener('dispose',function release(){
    mesh.removeEventListener('dispose',release)
    geometry.dispose()
    material.dispose()
    if(--users===0){atlas.dispose();atlas=undefined}
  })
  const colour=geometry.getAttribute('color')
  const first=lights[0].start,source=colour.array.slice(first)
  return {mesh,depth,back,update(t){
    for(const {start,end,phase,sign} of lights){
      const pulse=(.5+.5*Math.sin(5.63*t+phase+seed%31))**2
      const intensity=sign?.81+.91*pulse:.27+1.85*pulse
      for(let j=start;j<end;j++)colour.array[j]=source[j-first]*intensity
    }
    colour.clearUpdateRanges()
    colour.addUpdateRange(first,source.length)
    colour.needsUpdate=true
  }}
}
