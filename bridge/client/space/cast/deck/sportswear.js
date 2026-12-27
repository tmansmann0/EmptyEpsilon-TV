import {color,mix} from './geometry.js'
import patterns from './garment-panels.js'

const {min,max,abs,sin,cos}=Math
const clamp=t=>max(0,min(1,t))

// Adjacent panels can use distinct dyes at the same stitch. Copy its
// position, UV and both skin influences so a deep bend stays closed.
function shorts(r,slots,inks){
  const m=r.body,{xyz,rgb,uv,faces,joints,atlas:{w,total}}=m
  const os=r.fit.osari
  const kind=new Map(),copies=new Map()
  const weights=new Map()
  for(const influence of m.blend)if(slots.has(influence[0]))weights.set(influence[0],influence)
  // The front of the shorts starts at zero in each 16-station UV island.
  const col=i=>(uv[i][0]*total-w-432)/481*16
  // Beyond the yoke the shorts share the dense loops of the thigh.
  // Midpoints between the nine rise and seven hem levels, in metres.
  const levels=[-.085,-.074,-.055,-.029,.003,.035,.064,.092,.115,.131,.146,.165,.185,.199,.206]
  // Read the flat pattern so the stripe follows the dipped waist and cuff.
  const drop=i=>(uv[i][1]-.05)/.96-.08
  const course=i=>{
    let k=0
    while(k<levels.length&&drop(i)>=levels[k])k++
    return k
  }
  function apply(i,panel){
    const original=kind.get(i)
    let k=i
    if(original===panel)return i
    if(original===undefined)kind.set(i,panel)
    else{
      const key=i*16+panel
      if(copies.has(key))return copies.get(key)
      k=m.vertex({slot:joints[4*i]},xyz[3*i],xyz[3*i+1],xyz[3*i+2],inks[panel])
      const bind=weights.get(i)
      if(bind)m.blend.push([k,bind[1],bind[2]])
      uv[k]=uv[i]
      m.panelSeams.push([i,k])
      copies.set(key,k)
    }
    const h=-xyz[3*i+1]
    const gain=(panel===3?.57:1.45)*(.89+.16*cos((col(i)-3)*.71)+.11*sin(21*h))
    const ink=inks[panel]
    rgb[3*k]=ink.r*gain;rgb[3*k+1]=ink.g*gain;rgb[3*k+2]=ink.b*gain
    return k
  }
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    if(!slots.has(a)||!slots.has(b)||!slots.has(c))continue
    const h=(drop(a)+drop(b)+drop(c))/3
    let p=0
    const x=col(a),y=col(b),z=col(c)
    // The final edge runs from station 15 to 0 on the inner thigh.
    const u=max(x,y,z)-min(x,y,z)>8?15.5:(x+y+z)/3
    const k=(course(a)+course(b)+course(c))/3
    if(h<-.066)p=h<-.082?2:5
    else if(h>.201)p=3
    else if(h>.18)p=5
    else if(os){
      // Follow existing diagonals from the hip into the side seam.
      const lane=u+max(0,min(4,k-2))+max(0,min(2,k-10))
      if(lane>11&&lane<12)p=4
      else if(lane>10&&lane<11)p=1
      else if(lane>9&&lane<10)p=2
      else if(lane>8&&lane<9&&u>3)p=1
    }else{
      // Run the race stripe just behind the folding edge of the hip.
      if(u>6&&u<7)p=2
      else if(u>5&&u<6||u>7&&u<8)p=1
      else if(u>4&&u<5&&k+u>8)p=1
      else if(u>7&&u<10&&u+k<13)p=4
      else if(u>2&&u<4&&k+u>13&&k+u<14)p=2
      else if(u>2&&u<4&&k+u>14&&k+u<15)p=1
    }
    for(let l=j;l<j+3;l++)faces[l]=apply(faces[l],p)
  }
}

// Clip the embroidery against the finished singlet. Curved fabric and its
// thread have the same silhouette on a broad frame or a narrow cut.
function embroidery(r,active){
  const {body:m,chest}=r,{xyz,faces,uv}=m
  const panels=[]
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    if(!active.has(a)||!active.has(b)||!active.has(c))continue
    if(min(xyz[3*a+1],xyz[3*b+1],xyz[3*c+1])>-.052)continue
    if(max(xyz[3*a+1],xyz[3*b+1],xyz[3*c+1])<-.239)continue
    const x=xyz[3*c],y=xyz[3*c+1],z=xyz[3*c+2]
    const ax=xyz[3*a]-x,ay=xyz[3*a+1]-y,bx=xyz[3*b]-x,by=xyz[3*b+1]-y
    const area=ax*by-ay*bx
    if(abs(area)<1e-9)continue
    panels.push({a,b,c,x,y,z,ax,ay,bx,by,area,
      left:x+min(0,ax,bx),right:x+max(0,ax,bx),bottom:y+min(0,ay,by),top:y+max(0,ay,by)})
  }
  // A point is in a triangle when all three barycentric coordinates
  // are non-negative. Clip each edge exactly, including mirrored panels.
  function clip(path,k){
    const out=[]
    let a=path.at(-1)
    for(const b of path){
      if((a[k]<0)!==(b[k]<0)){
        const u=a[k]/(a[k]-b[k])
        out.push(a.map((v,j)=>v+(b[j]-v)*u))
      }
      if(b[k]>=0)out.push(b)
      a=b
    }
    return out
  }
  // Pattern coordinates are millimetres down from the clavicle.
  return (ink,side,path)=>{
    const at=path.map(([x,y])=>[x*.001,y*-.001])
    const left=min(...at.map(p=>p[0])),right=max(...at.map(p=>p[0]))
    const bottom=min(...at.map(p=>p[1])),top=max(...at.map(p=>p[1]))
    for(const panel of panels){
      if(side*panel.z<.035||panel.right<left||panel.left>right||panel.top<bottom||panel.bottom>top)continue
      const {a,b,c,x,y,ax,ay,bx,by,area}=panel
      let patch=at.map(([px,py])=>{
        const u=((px-x)*by-(py-y)*bx)/area,v=((py-y)*ax-(px-x)*ay)/area
        return [u,v,1-u-v]
      })
      for(let k=0;k<3&&patch.length;k++)patch=clip(patch,k)
      if(patch.length<3)continue
      const start=xyz.length/3
      for(const [u,v,w] of patch){
        const at=k=>u*xyz[3*a+k]+v*xyz[3*b+k]+w*xyz[3*c+k]
        const id=m.vertex(chest,at(0),at(1),at(2)+side*.00071,ink,1.48)
        const tex=k=>u*uv[a][k]+v*uv[b][k]+w*uv[c][k]
        uv[id]=[tex(0),tex(1)]
        ;(m.markNormals??=[]).push([id,a,b,c,u,v])
      }
      for(let i=1;i+1<patch.length;i++){
        const j=start+i,k=j+1
        const p=start*3,d=j*3,e=k*3
        const area=(xyz[d]-xyz[p])*(xyz[e+1]-xyz[p+1])-(xyz[e]-xyz[p])*(xyz[d+1]-xyz[p+1])
        if(abs(area)>1e-12)faces.push(start,side*area>0?j:k,side*area>0?k:j)
      }
    }
  }
}

export function sportswear(r,start){
  const {body:m,fit}=r,{xyz,rgb,uv,joints,atlas:{w,total}}=m
  const os=fit.osari
  // Shorts, yoke, racing stripe, binding, inset, shadow and crest.
  const inks=(os?['#102b48','#125260','#19a89c','#abddd2','#0d3948','#111f36','#fab653']
    :['#1d2446','#405697','#ec572f','#f5f0df','#2c386d','#101a34','#ff9e36']).map(color)
  const [navy,light,signal,ivory,bias,deep,sun]=inks
  const legs=new Set(),top=new Set()
  for(let i=start;i<xyz.length/3;i++){
    const tex=uv[i]?.[0]*total-w
    if(!(tex>=416&&tex<928))continue
    if(joints[4*i]!==r.chest.slot){legs.add(i);continue}
    const p=3*i,h=-xyz[p+1],x=xyz[p],z=xyz[p+2]
    // Preserve the original bright rolled bindings and side piping.
    if(rgb[p+1]>.24||rgb[p]>.26)continue
    top.add(i)
    const scale=r.fit.shoulder/.185
    const t=os?clamp((.212-h-x*.48)/.19):clamp((.202-h-abs(x)*.42)/.18)
    const dye=mix(os?navy:bias,light,t*t)
    const side=clamp((abs(x)/scale-.097)/.054)
    dye.lerp(deep,side*side)
    const g=1.42*(.97+.075*sin(h*60+z*9))*(.95+.05*cos(x*19))
    rgb[p]=dye.r*g;rgb[p+1]=dye.g*g;rgb[p+2]=dye.b*g
  }
  shorts(r,legs,inks)
  const mark=embroidery(r,top)
  const scale=.92+.08*fit.build.shoulders
  if(!os){
    // Use the Blender wing outline. The crest's last point is its fan
    // centre, not a point on the embroidered border.
    for(const [slot,points] of patterns.wing){
      const patch=[],limit=points.length-(slot==='accent'?4:0)
      for(let j=0;j<limit;j+=4)patch.push([points[j]*.152,(fit.female?138:128)-points[j+1]*.152])
      mark(slot==='pearl'?ivory:slot==='accent'?signal:sun,1,patch)
    }
    for(const d of [-1,1]){
      mark(signal,1,[[36*d,166],[90*d*scale,136],[97*d*scale,144],[43*d,170]])
      mark(signal,-1,[[0,194],[95*d*scale,126],[95*d*scale,143],[0,210]])
    }
  }else{
    for(const d of [-1,1]){
      mark(signal,-1,[[0,195],[d*32,138],[d*91,117],[d*61,148]])
      mark(sun,-1,[[0,212],[d*39,169],[d*67,153],[d*47,174]])
    }
    const pearl=[[0,106],[7,116],[0,130],[-7,116]]
    mark(sun,1,pearl)
    const crest=[[-99,211,212],[-64,183,193],[-32,164,182],[12,154,175],[42,147,163],[66,138,152],[88,124,132]]
    for(let j=1;j<crest.length;j++){
      const [x,y,a]=crest[j-1],[X,Y,b]=crest[j]
      mark(signal,1,[[x,y],[X,Y],[X,b],[x,a]])
      mark(ivory,1,[[x,a+6],[X,b+6],[X,b+9],[x,a+9]])
    }
  }
}
