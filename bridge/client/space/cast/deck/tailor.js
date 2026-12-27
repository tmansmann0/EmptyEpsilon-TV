import {saurianCoat} from './saurian-garb.js'
import {serviceBoot} from './uniform-boots.js'
import {saurianBoots} from './saurian-limbs.js'
import {applique} from './applique.js'
import {tee,teeHem} from './tee.js'
import {cutSockets} from './shoulders.js'
import {shoulders,joinNeck} from './wardrobe.js'
import {humanFashion} from './human-fashion.js'
import {osariFashion} from './osari-fashion.js'
import {civilBelt,civilLeg} from './hems.js'
import {waistband,trousers} from './trousers.js'
import {shoulderStrap,placket,mount} from './webbing.js'
import {yoke,yokeCount} from './yoke.js'
import {neckline} from './collars.js'
import {fitNeck} from './neck.js'
import {sides,shade,mix,color} from './geometry.js'
import {likeness} from './faces.js'

const rubber='#17212d',iron='#475360'

// Project trim onto the triangles of the cut jacket, in its bind pose.
// This supports different shoulder widths and lets the same fitting
// deformation carry every layer (cloth, webbing, metalwork) together.
function surface(m,start,end=m.faces.length,fit=false){
  const {xyz,faces}=m
  // Store the three points underneath each stitch. The body measurements
  // act on the tunic once. The attached trim then follows the resulting
  // triangle, including on builds where the front of the chest curves.
  let i0,i1,i2,w1,w2
  if(fit){
    const pins=[]
    m.pin=i=>{
      if(i0===undefined)return
      pins.push(3*i,i0,i1,i2,w1,w2)
      for(let k=0;k<3;k++)pins.push(xyz[3*i+k]-
        ((1-w1-w2)*xyz[i0+k]+w1*xyz[i1+k]+w2*xyz[i2+k]))
    }
    m.seamPin=(i,a,b,t,c=a,v=0)=>{
      i0=3*a;i1=3*b;i2=3*c;w1=t;w2=v
      m.pin(i)
    }
    m.settle=()=>{
      for(let j=0;j<pins.length;j+=9){
        const i=pins[j],a=pins[j+1],b=pins[j+2],c=pins[j+3],u=pins[j+4],v=pins[j+5]
        for(let k=0;k<3;k++)xyz[i+k]=(1-u-v)*xyz[a+k]+u*xyz[b+k]+v*xyz[c+k]+pins[j+6+k]
      }
    }
  }
  // Rotate the sampling ray through the shoulder to drape the harness
  // down the back. Zero pitch gives the ordinary frontal projection.
  return (x,y,pitch=0)=>{
    let depth=0
    i0=undefined
    const s=Math.sin(pitch),c0=Math.cos(pitch)
    for(let j=start;j<end;j+=3){
      const a=3*faces[j],b=3*faces[j+1],c=3*faces[j+2]
      if(x<Math.min(xyz[a],xyz[b],xyz[c])||x>Math.max(xyz[a],xyz[b],xyz[c]))continue
      const ay=c0*xyz[a+1]-s*xyz[a+2],vy=c0*xyz[b+1]-s*xyz[b+2],wy=c0*xyz[c+1]-s*xyz[c+2]
      if(y<Math.min(ay,vy,wy)||y>Math.max(ay,vy,wy))continue
      const bx=xyz[b]-xyz[a],by=vy-ay,cx=xyz[c]-xyz[a],cy=wy-ay
      const det=bx*cy-cx*by
      if(Math.abs(det)<1e-10)continue
      const dx=x-xyz[a],dy=y-ay,u=(dx*cy-dy*cx)/det,v=(dy*bx-dx*by)/det
      if(u< -1e-6||v< -1e-6||u+v>1.000001)continue
      const d=(xyz[a+2]*(1-u-v)+xyz[b+2]*u+xyz[c+2]*v)*c0+
        (xyz[a+1]*(1-u-v)+xyz[b+1]*u+xyz[c+1]*v)*s
      if(d>depth){
        depth=d
        i0=a;i1=b;i2=c;w1=u;w2=v
      }
    }
    return depth
  }
}

function stitch(m,start,plane,offset){
  for(let i=start;i<m.xyz.length;i+=3){
    const z=m.jacketDepth(m.xyz[i],m.xyz[i+1])
    if(z>0){m.xyz[i+2]+=z-plane+offset;m.pin?.(i/3)}
  }
}

// Conform the webbing to the turned chest, including over the waist taper.
// Depth, edge binding and a woven centre are built into one continuous strip.
function strap(m,b,c,x0,x1,w=.043,stand=.008,y0=.027,y1=-.411){
  const first=m.xyz.length/3
  const steps=16
  for(let j=0;j<=steps;j++){
    const t=j/steps,y=y0+(y1-y0)*t
    const x=x0+(x1-x0)*t
    for(const [d,dz,g] of [[-.5,-.009,.54],[-.47,.001,1.31],[-.39,.002,.82],[.39,.002,1],[.47,.001,1.27],[.5,-.009,.54]]){
      const a=x+d*w,z=m.jacketDepth(a,y)
      const i=m.vertex(b,a,y,z+stand+dz-(j===steps?.008:0),shade(c,g))
      m.pin?.(i)
    }
  }
  m.strip(first,6,steps+1,false)
}

function badge(r,b,x,y,z,scale=1){
  const {body:m,post:p,accent,light}=r
  const start=m.xyz.length
  m.box(b,rubber,x,y,z,.067,.071,.015)
  for(const s of sides){
    if(p==='usn'){
      for(const d of sides)m.box(b,s>0?light:accent,x+s*.014,y-s*.006+d*.008,z+.011,.009,.026,.005,s*d*.82)
    }else if(p==='navy'||p==='tide'){
      m.plate(b,light,[[x,y+.028,z+.01],[x+s*.022,y-.018,z+.01],[x,y-.008,z+.01]],.004)
      m.box(b,accent,x+s*.012,y-.02+s*.003,z+.012,.027,.005,.006,.21)
    }else if(p==='cuf'){
      m.arc(b,accent,x,y,z+.01,.023,.0025,0,Math.PI*s,9)
      m.box(b,light,x,y,z+.012,s>0?.008:.031,s>0?.041:.007,.005)
    }else{
      m.plate(b,s>0?accent:light,[[x,y+.027,z+.011],[x+s*.019,y+.009,z+.011],[x,y-.024,z+.011]],.004)
    }
  }
  if(scale!==1)for(let i=start;i<m.xyz.length;i+=3){
    m.xyz[i]=x+scale*(m.xyz[i]-x)
    m.xyz[i+1]=y+scale*(m.xyz[i+1]-y)
  }
  stitch(m,start,z,.0055)
}

export function jacket(r) {
  const {a,post:p,body:m,glow:g,cloth,second,accent,light,joint,chest:b,hip,kr,ex}=r
  likeness(r)
  const W=r.width
  const work=a.uniform==='engineering',dress=a.uniform==='command',fly=a.uniform==='flight'
  const trim=a.trim
  if(r.look){
    const pigment=r.fit.osari?shade(a.skin,1.06):shade(r.jaw.pigment,1.07)
    r.look.skin='#'+pigment.getHexString()
  }
  const neck=fitNeck(r)
  m.skinEnd=m.xyz.length/3
  const garment=m.xyz.length/3,panel=m.faces.length
  const tailored=!kr&&!ex
  const block=[
    [-.434,.146,.092,0,0,.59],[-.362,.146,.103,0,0,.84],[-.306,.141,.1],
    [-.267,(.152*W+.141)/2,.1065],[-.233,.152*W,.113],[-.182,.1677*W,.121,0,.004],
    [-.13,.183*W,.129,0,.008],[-.098,.192*W,.1275,0,.007],[-.066,.201*W,.126,0,.006],
    [.002,.205*W,.1]]
  if(kr){
    // Flexible cloth curves inward below the lamellar armour. The upper
    // hem and plated hips keep their width even on the narrowest build.
    const w=.13+.018*r.waist,d=.093+.012*r.waist
    block.splice(0,3,[-.434,.143,.092,0,0,.53],[-.398,.151,.102,0,0,.7],
      [-.374,w+.005,d+.003,0,0,.92],[-.336,w,d],[-.306,w+.002,d+.001],
      [-.284,w+.009,d+.004,0,0,.93])
  }
  let cut,collar
  if(tailored){
    // Extra stations for the natural waist, underbust and upper chest.
    for(const y of [-.39,-.249,-.208,-.156,-.036]){
      const j=block.findIndex(([h])=>h>y),p=block[j-1],q=block[j],t=(y-p[0])/(q[0]-p[0])
      const at=(k,d=0)=>(1-t)*(p[k]??d)+t*(q[k]??d)
      block.splice(j,0,[y,at(1),at(2),0,at(4),at(5,1)])
    }
    m.panel(b,cloth,block,yokeCount,.85,0,.59)
    if(r.look){
      collar=shoulders(r,neck)
      cutSockets(r,garment,panel)
    }
    else cut=yoke(r,neck)
  }else{
    block.push([.036,.154*W,.08],[.051,.083,.069])
    m.panel(b,cloth,block,kr?24:16,.85)
  }
  m.jacketDepth=surface(m,panel,cut,tailored)
  if(!tailored)neckline(r,neck)
  if(kr||ex)return saurianCoat(r,garment,fork)
  if(r.look){
    if(r.fit.osari&&!r.look.study)osariFashion(r,neck,garment)
    else if(r.look.id==='tee')tee(r,neck,garment)
    else humanFashion(r,neck,garment)
    joinNeck(r,collar)
  }else{
    const sea=r.fit.osari
    const webbed=p==='usn'||p==='independent'||p==='cuf'||((work||fly)&&p!=='exuari'&&!(sea&&p==='tide'))
    if(!sea||webbed)placket(r)
    applique(r,b,sea?(webbed?'shoal':'reef'):'flight',0,0,.0008,1,true)
    if(dress&&!sea&&(p==='navy'||p==='tide')){
      const pins=m.xyz.length
      mount(m,b,shade(second,.64),-.077,-.111,0,.076,.065,.009)
      for(let j=0;j<3;j++)mount(m,b,light,-.077,-.13+.019*j,.007,.054,.008,.009)
      stitch(m,pins,0,.004)
    }
    if(p==='exuari'){
      for(let j=0;j<3;j++)strap(m,b,j===1?shade(accent,.49):accent,.035+j*.038,-.137+j*.038,.021,.014)
      const mark=m.xyz.length
      m.box(b,light,.093,-.184,0,.045,.045,.013,.79)
      stitch(m,mark,0,.004)
    }
    if(webbed){
      const c=p==='usn'?accent:p==='cuf'?light:p==='independent'?accent:trim
      for(const s of sides){
        if(s>0&&(p==='independent'||p==='exuari'))continue
        shoulderStrap(r,s,c)
      }
    }
    if(p==='tsn'&&!webbed)strap(m,b,accent,.121,-.104,.033,.021)
    for(const s of sides){
      if((webbed&&(s<0||p!=='independent'))||s<0&&(p==='tsn'||p==='exuari'))continue
      // A contoured pocket mouth follows the abdomen across triangle
      // boundaries. The two ends and the lower roll turn into the jacket.
      const welt=m.xyz.length/3
      const edge=[[-.012,-.004,color(cloth)],[-.009,.007,shade(cloth,.51)],
        [-.001,.009,shade(second,.85)],[.009,.007,color(second)],[.012,-.003,color(cloth)]]
      for(let j=0;j<7;j++){
        const t=j/6,x=s*(.052+.078*t),y=-.277-.034*t
        for(const [d,z,dye] of edge){
          const i=m.vertex(b,x,y+d,m.jacketDepth(x,y+d)+z-((j===0||j===6)?.01:0),dye)
          m.pin?.(i)
        }
      }
      m.strip(welt,5,7,false)
    }
    if(sea&&!webbed)applique(r,b,'tidePearl',.057*W,-.059,.0096,1.00,true)
    else if(p==='navy')applique(r,b,'flightTab',webbed?.043:.062,-.078,.003,webbed?.83:1,true)
    else if(webbed)badge(r,b,.039,-.077,.136,.74)
    else if(p==='exuari'||p==='tsn'&&!webbed)badge(r,b,-.06,-.067,.136)
    else badge(r,b,.05,-.077,.136)
  }
  delete m.jacketDepth
  delete m.pin
  delete m.seamPin
  // Back of the uniform remains readable as crew walk away.
  const tank=work||fly
  m.packStart=m.xyz.length/3
  if(!r.look){
    m.box(b,shade(cloth,.78),0,-.123,-.126,tank?.23:.197,tank?.253:.17,tank?.098:.036)
    m.box(b,second,0,-.113,tank?-.179:-.148,.17,tank?.188:.121,.022)
    if(tank)for(const s of sides){
      // Rolled top and bottom plugs meet the pack from either side.
      const x=.107*s
      const cap=m.xyz.length/3
      const rings=[[-.227,0,.49],[-.227,.022,.8],[-.216,.031,.61],[-.208,.031,1.21],
        [-.198,.03,.76],[-.049,.03,.96],[-.035,.031,1.23],[-.025,.031,.75],
        [-.016,.023,1.18],[-.016,0,1.16]]
      m.loft(b,iron,rings.map(([y,q,g])=>[y,q,q,x,-.155,g]),7,.87)
      for(let i=cap;i<m.xyz.length/3;i++)m.uv[i]=[1-17/m.atlas.total,.18]
    }
    applique(r,b,'sealBack',0,-.125,tank?-.191:-.16,1,false,true)
    g.box(b,light,0,-.098,tank?-.202:-.171,.079,.009,.005)
  }
  m.packEnd=m.xyz.length/3
  // The tunic, lower straps and zip turn into the waistband together.
  // Spread the bend across the lower ribs. A short eased transition
  // concentrates the weights at the navel and folds back on a deep bow.
  const waist=joint(hip,'Waist',0,.49)
  const ribs=r.look?.cocktail?.245:.20
  for(let i=garment;i<m.xyz.length/3;i++){
    const t=Math.min(1,Math.max(0,(-m.xyz[i*3+1]-ribs)/(.40-ribs)))
    if(t>0&&m.joints[i*4]===b.slot)m.blend.push([i,waist.slot,(!r.look?.cocktail||r.look?.study)?t:t*t*(3-2*t)])
  }
  // Hip belt, fasteners and hanging panels.
  if(r.look?.id==='tee')return teeHem(r,waist,garment)
  if(r.look)return civilBelt(r)
  return waistband(r)
}

// A closed, tapered gusset under the utility belt. Let the centre rise
// extend just below the old cut. Recess the sides inside the wide-set
// thighs to preserve the stance and leave clearance for the tail socket.
function fork(r){
  const {body:m,cloth,hip,kr}=r
  const trouser=mix(cloth,rubber,.48),first=m.xyz.length/3
  const folded=kr?.081:.079,steps=16
  const path=[[-folded,.064,.037,0,.006,.64],[-.07,.093,.081,0,.006,.88],
    [-.051,.135,.099,0,.005,.98],[-.021,.164,.111,0,.005,1],
    [.014,.174,.119,0,.004,1],[.064,.17,.114,0,.002,.82],[.126,.127,.09,0,0,.63]]
  m.panel(hip,trouser,path,steps,.866,0,.26)
  for(let k=0;k<path.length;k++)for(let j=0;j<=steps;j++){
    const v=first+k*(steps+1)+j,i=3*v,forward=m.xyz[i+2]>0
    const f=m.xyz[i]/path[k][1]
    m.xyz[i+1]+=(1-Math.min(k/4,1))*.023*f*f
    if(forward){
      const u=Math.abs(f)
      m.xyz[i+2]-=.0045*u*(1-u)
      if(u<.001)for(let a=0;a<3;a++)m.rgb[i+a]*=.83
    }
  }
  for(let j=1;j<steps-1;j++)m.faces.push(first,first+j+1,first+j)
  // Welt down one edge, rolled into the binding and under the fold.
  const seam=m.xyz.length/3,thread=shade(trouser,.72)
  for(let k=0;k<=5;k++){
    const i=3*(first+k*(steps+1)+steps/2)
    const y=m.xyz[i+1],z=m.xyz[i+2],tuck=k===0||k===5?.004:0
    for(const [x,d,g] of [[-.006,-.001,.5],[-.005,.002,1.16],[0,.0015,.93],[.001,-.0006,.73]])
      m.vertex(hip,x,y,z+d-tuck,thread,g)
  }
  m.strip(seam,4,6,false)
}

export function boots(r,leg){
  if(r.kr||r.ex)return saurianBoots(r,leg)
  if(r.look)return civilLeg(r,leg)
  const shoe=r.a.sex==='female'?.81:.895
  leg.end.scale.set(shoe,1,shoe)
  serviceBoot(r,leg,trousers(r,leg))
}
