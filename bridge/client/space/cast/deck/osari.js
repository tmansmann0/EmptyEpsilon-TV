import {features,randomSequence} from '../osari/form.js'
import {crestProfile} from './portrait.js'
import {color,mix} from './geometry.js'

const {abs,sin,cos,PI,max,min,sqrt}=Math
const unit=.00106
const lerp=(a,b,t)=>a+(b-a)*t
function ease(x){const t=min(1,max(0,x));return t*t*(3-2*t)}
const bell=(u,w)=>Math.exp(-(u*u)/(w*w))

// These are the original landmark strips of osari/face.js. First come
// the lids, then crown to orbit, malar plates, lips and two jaw strips.
// The last 41 x 7 vertices of each side run from the outline to the nape.
const outline=[...Array.from({length:13},(_,i)=>72+i),
  97,110,123,136,149,162,175,188,214,227,240,338,348,366,379,
  ...Array.from({length:13},(_,i)=>392-i)]

function dye(m,i,c,gain=1){
  m.rgb[3*i]=c.r*gain
  m.rgb[3*i+1]=c.g*gain
  m.rgb[3*i+2]=c.b*gain
}

// Preserve the facial landmarks of the hailing rig. Coordinate units here
// are those of the model sheet. Both the iris and the morph target travel
// through this transform so the margins still close on the cornea.
function proportions(a){
  const rand=randomSequence(Math.imul(a.seed,398578753)^0x35ae71cf)
  const sym=()=>2*rand()-1
  return {
    vault:1+.035*sym(),occiput:110+8*sym(),
    cheek:.958+.018*sym()+.019*a.fullness,
    brow:1.8*sym()+2.5*(a.brow-.5),
    eye:1.00+.04*sym()+.038*(1-a.male)+.265*(1-a.eyeShape)+.095*a.age,
    nose:1.5*sym()+1.1*a.nose,
    smile:1.52*sym()+2.85-.45*a.male,
    mandible:a.mandible*.64+a.width*(.64+.09*a.male)*.36+2*sym(),
    chin:a.chin-28+1.7*sym(),pattern:sym(),
    mouth:a.mouthW*(.921-.065*a.male+.051*sym()),
  }
}

function shape(x,y,z,a,p){
  const u=abs(x),mask=ease((z-29)/50)
  const eye=bell(u-a.eyeX,29)*bell(y-a.eyeY,20)*mask
  const ridge=bell(y-a.eyeY+26,17)*mask
  const tip=bell(y-a.noseH,9)*bell(u,19)*mask
  const lower=ease((y-174)/136)
  const malar=bell(u-47,26)*bell(y-a.mouthY+9,28)*mask
  // Roll the complete socket toward level. The globe, upper brow and
  // both closing lid arcs must inherit exactly the same cant.
  const cant=(u-a.eyeX)*(a.male?.132:.113)*bell(u-a.eyeX,41)*bell(y-a.eyeY+4,34)*mask
  const drift=bell(y-a.eyeY+2,50)*mask*ease(u/26)*(1-ease((u-a.eyeX-16)/31))
  return [x*(1+(p.vault-1)*ease((132-y)/78)+.019*malar)-Math.sign(x)*(a.male?4.7:2.6)*drift,
    y-10-11*lower+(y-a.eyeY)*(p.eye-1)*eye-.32*p.brow*ridge+cant-4*ease((y-211)/41),
    .88*z-7-3*lower*mask+p.brow*ridge+(p.nose-4)*tip+eye+2.0*malar-3.2*ridge]
}

// Two distinct lip rolls meet along a narrow contact seam. The inner jaw
// is broadest beneath the corners of the mouth. Its outer edge sweeps from
// the front of the chin back and up towards the gill hinge.
function jawline(a,p,get,set){
  const w=p.mouth,hinge=p.mandible
  const [,cy,cz]=get(268)
  const high=6.25+4.21*a.lips,low=7.97+5.24*a.lips
  for(let j=0;j<=8;j++){
    const u=j/8,t=u+.045*sin(PI*u)*u
    const roll=(1-t**2.5)**.80,arch=sin(PI*t*1.57)**2*(1-t)
    const x=w*t,z=cz-13.2*t*t,y=cy+(1.7-p.smile)*t*t-.93*arch+.96*sin(PI*t)**2
    set(250+j,x,y-high*roll-2.33*arch,z-1.3*roll)
    set(259+j,x,y-.46*high*roll-.85*arch,z+1.83*roll)
    set(268+j,x,y,z-.36*roll)
    set(277+j,x,y,z-.36*roll)
    set(286+j,x,y+.46*low*roll,z+1.93*roll)
    set(295+j,x,y+low*roll,z-2.7*roll)
  }
  const chinWidth=.75*a.chinWidth+4
  for(let j=0;j<=12;j++){
    const t=j/12,u=j/8,k=max(0,(j-8)/4)
    const width=w*1.04
    const x=k?lerp(width,hinge,sin(PI*k/2)):width*u
    const depth=k?lerp(cz-22,-6,k**1.3):cz-11-11*u*u
    const y=cy+low+5.8+1.5*sin(t*PI)-14*t**3
    if(j<=8)set(304+j,x,y,depth)
    if(j>=8){
      set(349+j-8,x,y,depth)
      set(344+j-8,lerp(w,.94*hinge+.07*a.width,sin(k*PI/2)),
        cy+1.7-p.smile-10*k,lerp(cz-13.2,-5,k**1.31))
    }
    set(354+j,x,y,depth)
    const s=j<=7?j/7:1,b=max(0,(j-7)/5)
    const zx=lerp(chinWidth*1.19,.936*hinge,sin(b*PI/2))
    const ym=lerp(cy+low+10,p.chin-14,.62)
    set(367+j,zx*s,ym-4*s*s-(ym-cy-11)*b,
      lerp(cz-10-10*s*s,-6,b**1.37))
    const front=min(1,j/6),turn=max(0,(j-6)/6)
    set(380+j,front*lerp(chinWidth,.802*hinge,sin(turn*PI/2)),
      p.chin-6-6*front*front-(p.chin-cy-31)*turn**1.08,
      lerp(cz-15-7*front*front,-6,turn**1.32))
  }
}

// The portrait chart contains a full hand-painted pair of faces, including
// the recessed orbital pigment, the alae, philtrum and lip contact. Retain
// those UVs. Move the very last column off the original illustration's rim.
function pigment(m,a,start,i,s,x){
  const id=start+i,{male,skin,age}=a
  const uv=m.uv[id]
  const center=male?458:1332
  let u=(uv[0]*m.atlas.total-center)*s
  let v=(1-uv[1])*887
  let dyeColor=skin,gain=1
  if(i<72){
    const layer=Math.floor(i%36/9)
    gain=[.135,.35,1.09,1.28][layer]
    if(layer<2)dyeColor=a.ink
    if(i>=36){
      gain*=[1.17,2.7,1.32,.93][layer]
      if(layer===1)dyeColor=mix(a.ink,a.skin,.58)
    }
  }else if(i>=137&&i<176){
    gain=i<150?1.03:i<163?.91:1.30
  }else if(i>=202&&i<215){
    gain=1.06-.21*age*bell(x-a.eyeX,24)
  }else if(i>=250&&i<304){
    const row=Math.floor((i-250)/9),t=(i-250)%9/8
    const area=1-ease((t-.57)/.43)
    gain=lerp(1.26,[1.1,1.48,.88,.88,1.34,.98][row],area)
    if(t<1&&row>0&&row<5){
      // Soften grazing normals at each commissure. The opposed lip
      // edges stay distinct for speech, even at a fully closed smile.
      const corner=.82*ease((t-.53)/.47),rim=(row===2||row===3)?.22:0
      const flank=start+(row<3?250:295)+(i-250)%9
      ;(m.markNormals??=[]).push([id,id,flank,start+258,(1-rim)*(1-corner),rim*(1-corner)])
    }
    dyeColor=mix(skin,'#623347',area*(.24+.14*(1-male)))
    u=(male?89:65)*t
  }else if(i>=367&&i<393){
    const j=(i-367)%13,front=min(1,j/(i<380?7:6)),side=max(0,(j-(i<380?7:6))/(i<380?5:6))
    u=(male?54:34)*front+(male?91:86)*side
    v=(i<380?(male?616:611):(male?647:637))-5*front*front-(i<380?45:85)*side
  }
  if((a.beard==='full'||a.beard==='stubble'||a.beard==='goatee')&&
    (i>=304&&i<313||i>=349&&i<393)){
    const f=1-ease((abs(x)-(a.beard==='goatee'?8:28))/23)
    const tint=a.beard==='full'?.19:a.beard==='stubble'?.072:.102
    dyeColor=mix(skin,a.crest,tint*f*.78)
    gain*=1-.23*f
  }
  if(i===335||i===345||i===350||i===376){
    u=male?132:117
    v=i===335?493:i===345?530:i===350?569:587
  }
  if(i>=98&&i<137){
    u-=ease((u-125)/58)*(male?18:14)
  }

  if(u>145){
    u=145+(u-145)*.90
    gain*=1+.19*ease((u-150)/52)
  }
  m.uv[id]=[(center+s*u)/m.atlas.total,1-v/887]
  dye(m,id,dyeColor,gain/(male?.087:.212))
}

function half(m,a,start,s,p){
  const get=i=>{
    const j=3*(start+i)
    return [s*m.xyz[j]/unit,177-m.xyz[j+1]/unit,m.xyz[j+2]/unit]
  }
  function set(i,x,y,z){
    const j=3*(start+i)
    m.xyz[j]=s*x*unit
    m.xyz[j+1]=(177-y)*unit
    m.xyz[j+2]=z*unit
  }
  const w=a.width
  for(let i=0;i<393;i++){
    let [x,y,z]=get(i)
    const side=ease((x-w*.56)/(w*.44))
    // Turn both canthi inward over the globe. Move the full fold
    // together, including its duplicate along the painted socket rim.
    const rim=(i-176)%13
    if(i<72||i>=176&&i<202&&rim>=2&&rim<=10){
      const t=((i<72?i%9:rim-2)-4)/4
      z-=1.86*t*t
    }else if(i>=124&&i<176||i>=176&&i<202&&(i-176)%13>=11){
      // The outer brow turns under the temple before the eye corners.
      z-=side*(i<137?2:i<176?5:1)
      if(i<176){
        // Blend the flat ledge into a rounded orbital return. Stay proud
        // of the upper lids centrally, then turn under at the temple.
        const row=Math.floor((i-124)/13),t=x/w
        const bridge=bell(x-13,14),arch=bell(x-a.eyeX-4,30)
        const h=a.eyeY-29-8.2*arch+5.8*bell(x-22,18)-4.1*bell(x-a.eyeX-13,21)
        const level=h+[-23,-7,0,6.2][row]
        const f=1-ease((t-.69)/.32)
        y=lerp(y,level,[.38,.70,.74,.66][row]*f)
        const curve=101.85+1.8*bridge+1.3*p.brow-16*t*t-28*t**5
        z=lerp(z,curve+[-9,-1.2,0,-3.1][row],f*[.38,.68,.74,.63][row])
      }
      x*=1-.023*side
    }else if(i>=202&&i<241||i>=313&&i<326){
      const row=i>=313?2:Math.floor((i-202)/13)
      const j=i>=313?i-313:(i-202)%13
      if(j===12)z=[0,-1,-4][row]
      if(row===1&&j<3){
        z-=[2,2.9,.43][j]
        y+=[1.4,.8,0][j]
      }
      if(j>=6){
        const outer=(j-6)/6
        const fall=ease(outer)
        x*=lerp(1,p.cheek,fall)
        z-=[2.4,2.3,0][row]*sin(PI*outer)
        if(row===2){
          const k=(j-6)/6
          x=lerp(a.eyeX+9,.908*w*p.cheek,sin(k*PI/2))
          z=lerp(85+4.2*a.fullness,-4,k**1.43)
        }
      }
    }else if(i>=335&&i<339||i>=340&&i<344){
      const k=(i<339?i-334:i-339)/4
      x=lerp(p.mouth,.84*w,sin(k*PI/2))
      z=lerp(.88*108-9,-5,k**1.26)
    }
    set(i,x,y,z)
  }
  jawline(a,p,get,set)
  for(let i=0;i<393;i++){
    pigment(m,a,start,i,s,get(i)[0])
  }

  // The support swatch covers the posterior hemisphere and the throat.
  // Separate UVs at the temple and mandibular rim share the facial normals.
  const rearTop=get(outline[20])[1],nape=216+.17*(get(379)[1]-210)
  for(let i=0;i<outline.length;i++){
    const [x,y,z]=get(outline[i])
    const onset=ease((y-20)/105),slope=ease((i-20)/7)
    const rear=lerp(-p.occiput*sqrt(onset),-80,slope)
    for(let j=0;j<=(i>=28?0:6);j++){
      const t=j/6,theta=PI*t/2,k=393+7*i+j
      const q=x*cos(theta)
      let h=y-(y-190)*slope*.65*t*t
      let d=lerp(z,rear,sin(theta))
      if(i>20){
        // Lower portrait rings crowd together behind the hanging gills.
        // Redistribute them around the skull in one arc and match its
        // tangent where the first return edge turns into the neck.
        const run=(i-20)/7,amount=ease(t*1.77)
        const terminal=lerp(y,nape,ease(t))
        h=lerp(h,lerp(rearTop,terminal,run),amount)
        const radius=lerp(-p.occiput,-80,run**1.48)
        d=lerp(d,lerp(z,radius,sin(theta)),amount)
      }
      if(i<13){
        const span=i/12
        h=y-6*sin(theta)*span
        d=lerp(z,-34*span,sin(theta))
      }
      set(k,q,h,d)
    }
  }
  return get
}

// Weld the portrait's overlapping strips to one manifold before smoothing.
// Upper and lower eyelids are mirrored about their opening in the original
// two-sided mesh. Their windings need to agree across the outer canthus.
function weld(m,part){
  const lo=part.start,hi=lo+part.count
  const near=new Map(),links=[],f=m.faces,free=[]
  // Reuse the old under-chin fan's vertices to build the throat rings.
  const underside=i=>{
    const j=(i-lo)%680-589
    return j>0&&j%7!==0
  }
  for(let i=lo;i<hi;i++){
    if(underside(i)){free.push(i);continue}
    // The lips coincide in the bind pose. Weld their common corners
    // and centre seams, but keep the moving lower margin independent.
    const k=(i-lo)%680
    const key=(k>=277&&k<285?'lower:':'')+[0,1,2].map(c=>Math.round(m.xyz[3*i+c]*1e6)).join(',')
    if(!near.has(key))near.set(key,i)
    links[i]=near.get(key)
  }
  const edges=new Map()
  function edge(i,j){
    if(!edges.has(i))edges.set(i,new Set())
    edges.get(i).add(j)
  }
  let next=0
  for(let i=0;i<f.length;i+=3){
    const a=f[i],b=f[i+1],c=f[i+2]
    if(a<lo||a>=hi){f[next++]=a;f[next++]=b;f[next++]=c;continue}
    if(underside(a)||underside(b)||underside(c))continue
    const flip=(a<lo+680)!==((a-lo)%680<36)
    const x=links[a],y=links[flip?c:b],z=links[flip?b:c]
    if(x===y||y===z||z===x)continue
    f[next++]=x;f[next++]=y;f[next++]=z
    edge(x,y);edge(y,x);edge(y,z);edge(z,y);edge(z,x);edge(x,z)
  }
  f.length=next
  function side(start){
    const rim=[]
    for(let i=40;i>=28;i--)rim.push(links[start+393+i*7])
    for(let j=1;j<=6;j++)rim.push(links[start+582+j])
    return rim
  }
  const rim=side(lo+680).concat(side(lo).slice(1,-1).reverse())
  for(let k=0;k<3;k++){
    const prev=m.xyz.slice()
    for(const [i,neighbors] of edges){
      const id=(i-lo)%680
      if(id<72||id>=241&&id<313)continue
      const tip=(id>=215&&id<219)||(id>=228&&id<232)
      const wrap=ease((.092-prev[3*i+2])/.075)
      const cheek=id>=202&&id<241&&((id-202)%13)>=6
      const amt=tip?.082:lerp(id<137?.15:id<176?.18:cheek?.29:id>=354?.192:.161,.47,wrap)
      for(let n=0;n<3;n++){
        const v=3*i+n
        let sum=0
        for(const j of neighbors)sum+=prev[3*j+n]
        m.xyz[v]=lerp(prev[v],sum/neighbors.size,amt)
      }
    }
  }
  for(let i=lo;i<hi;i++){
    if(links[i]!==undefined)for(let k=0;k<3;k++)m.xyz[3*i+k]=m.xyz[3*links[i]+k]
  }
  return {rim,free}
}

// Unwrap each side in separate facial and posterior charts. The painted
// landmarks stay on the front of the brow, cheek and mouth. Turn the grain
// through the temple in polar coordinates at full resolution on the back.
function wrap(r,a,part){
  const {body:m,head:h,jaw}=r
  const offset=m.xyz.length/3,side=new Map(),lo=part.start,hi=lo+part.count,{w,total}=m.atlas
  const front=i=>{
    const j=(i-lo)%680
    if(j<72)return true
    if(j<202)return (j-72)%13<=10
    if(j<241)return (j-202)%13<=(j<215?7:j<228?6:5)
    if(j<313)return true
    if(j<339)return (j-313)%13<=(j<326?5:9)
    if(j<354)return (j-339)%5<=1
    if(j<380)return (j-354)%13<=9
    return j<388
  }
  function copy(i){
    if(side.has(i))return side.get(i)
    const x=m.xyz[3*i],y=m.xyz[3*i+1],z=m.xyz[3*i+2]
    const phi=Math.atan2(abs(x),z)/PI
    const radial=Math.hypot(x,z)
    const height=177-y/unit
    const rim=jaw.rim.includes(i)
    const crown=1-ease((height-39)/54)
    const u=lerp(14+385*phi,160+180*phi,crown)
    const v=rim?.385:min(.991,.388+.56*(1-(height-41)/(258-83*phi))+.12*crown*(.5-radial/.106))
    const id=(i-lo)%680
    const temple=bell(height-132,26)*ease((.5-phi)*5)
    const lower=bell(height-202,21)*ease((.57-phi)*5)
    let gain=.84-.172*temple-.126*lower-.15*ease((height-212)/66)
    // Continue the edge luminance of each strip in the neutral swatch.
    // Only the crown and inner orbital fold have sex-specific values.
    if(id<72)gain*=id>=63?(id===70?.55:.69):a.male?.30:.34
    if(id>=72&&id<85)gain*=a.male?.59:.36
    if(id>=85&&id<137&&(id-72)%13===10){
      gain*=(a.male?[.86,.76,.72,1.23]:[.52,.55,.72,.96])[Math.floor((id-85)/13)]
    }
    if(id>=137&&id<163)gain*=id===160?(a.male?.96:1.04):1.24
    if(id>=163&&id<176)gain*=a.male?.37:.54
    if(id>=176&&id<202)gain*=.56
    if(id>=202&&id<215)gain*=(a.male?1.18:1.09)-.075*(a.age-.5)
    if(id>=215&&id<228)gain*=1.06+.19*bell(id-223,1.4)-.22*bell(id-221,1.35)
    if(id===233||id===246)gain*=id===233?1.18:1.26
    if(id===247)gain*=1.09
    if(id===248)gain*=.918
    if(id===249)gain*=.85
    if(id>=228&&id<241)gain*=.735+.09*bell(id-233,1.65)
    if(id>=335&&id<380)gain*=id===335||id===376?.56:id===345&&!a.male?.60:.70
    if(id>=380&&id<389)gain*=a.male?1.43-.066*(id-380):1.08-.016*(id-380)
    if(id===375&&a.male)gain*=1.19
    const j=front(i)?m.vertex(h,x,y,z,a.skin,gain*1.18):i
    if(i===j)dye(m,j,a.skin,gain*1.18)
    m.uv[j]=[(w+u)/total,v]
    side.set(i,j)
    return j
  }
  for(let i=0;i<m.faces.length;i+=3){
    const f=m.faces
    if(f[i]<lo||f[i]>=hi)continue
    if(front(f[i])&&front(f[i+1])&&front(f[i+2]))continue
    for(let k=i;k<i+3;k++)f[k]=copy(f[k])
  }
  const rim=jaw.rim.map(copy)
  const limit=m.xyz.length/3
  let prev=rim
  // Two closely spaced turns give the chin a rounded lower edge.
  for(const [t,f] of [[.41,.005],[1,.007]]){
    const next=rim.map((i,k)=>{
      const x=m.xyz[3*i],y=m.xyz[3*i+1],z=m.xyz[3*i+2]
      const fraction=min(k,rim.length-k)/(rim.length*.5)
      const q=ease((.75-fraction)/.5)
      // The two return edges are for the front of the chin. At the
      // gill roots aim the strips down the nape to avoid a second jaw.
      const back=ease((fraction-.45)/.369)
      const j=m.vertex(h,x*(1-(.089-.046*back)*t),y-f*(1+.3*q)-.006*back*t,
        z-.013*q*t+.006*(1-q)*t,a.skin,.79-(.13-.074*back)*t)
      m.uv[j]=[m.uv[i][0],.385-.052*t]
      return j
    })
    for(let j=0;j<rim.length;j++){
      const k=(j+1)%rim.length
      m.faces.push(next[j],next[k],prev[j],next[k],prev[k],prev[j])
    }
    prev=next
  }
  // Lift the hinge into the hollow behind the last gill. Carry the
  // turn into the lower cheek and both UV copies of the jaw, so the
  // throat can descend without folding even on a long face.
  function hinge(first,end){
    for(let i=first;i<end;i++){
      const j=3*i,x=m.xyz[j],y=m.xyz[j+1],z=m.xyz[j+2]
      const angle=ease((abs(x)-.017)/.027)*ease((-y-.019)/.048)
      const lift=angle*ease((z+.055)/.053)*ease((.076-z)/.046)
      m.xyz[j+1]+=.0118*lift
      m.xyz[j]*=1+.05*lift
    }
  }
  hinge(lo,hi)
  hinge(offset,m.xyz.length/3)
  jaw.rim=prev
  return [offset,limit]
}

// Tiny inset chromatophores. Interpolate the existing crest/cheek triangles
// so each spot sits on the skull of this individual at every angle.
function markings(r,a,s,get,rand,pattern){
  const {body:m,head:h}=r
  const spot=(p,x,y,rad,tint)=>{
    const [x0,y0,z0]=get(p),[x1,y1,z1]=get(p+1),[x2,y2,z2]=get(p+13)
    const f=m.xyz.length/3
    for(let j=0;j<7;j++){
      const t=-s*j*PI/3
      const u=x+(j===0?0:rad*cos(t)/max(1,Math.hypot(x1-x0,y1-y0,z1-z0)))
      const v=y+(j===0?0:rad*.82*sin(t)/max(1,Math.hypot(x2-x0,y2-y0,z2-z0)))
      const px=x0+u*(x1-x0)+v*(x2-x0)
      const py=y0+u*(y1-y0)+v*(y2-y0)
      const pz=z0+u*(z1-z0)+v*(z2-z0)
      m.vertex(h,s*px*unit,(177-py)*unit,(pz+(j===0?.71:.36))*unit,tint,j===0?1.28:.93)
    }
    for(let i=0;i<6;i++)m.faces.push(f,f+1+i,f+1+(i+1)%6)
  }
  const pearl=mix(a.skin,a.pearl,.69+.12*pattern)
  for(let j=4;j<=10;j++){
    const k=.64+.76*rand()+.1*pattern
    spot(124+j,.29,.43-.04*(j-4)+.13*pattern,k*2.71,pearl)
    if(j>=6&&pattern<.49)spot(124+j,.61,.07,1+rand(),mix(a.skin,pearl,.66))
  }
  for(let j=6;j<=10;j++){
    spot(202+j,.29,.32,1.59+rand(),mix(a.skin,pearl,.64))
    spot(202+j,.18,.6,.73+rand(),mix(a.skin,a.ink,.44))
    if(j>7&&pattern>-.58)spot(202+j,.66,.16,1+rand(),mix(a.skin,pearl,.33))
  }
}

// The live portrait paints its marks into a canvas. Here the same features
// sit on the actual mesh, including the two different planes of a cheek.
// Clip a narrow pigment ribbon to each intersected source triangle, without
// a second material, texture, or transparent surface.
function scars(r,a,part,temples){
  const {body:m,head:h}=r
  const {scar,scarSide:s,eyeY,noseH,mouthY,width:w,chin}=a
  const path={
    cheek:[[.84,eyeY+18,67],[.61,eyeY+52,84],[.65,eyeY+54,81],[.41,mouthY-11,90]],
    jaw:[[.70,mouthY-18,59],[.58,mouthY+5,66],[.39,chin-25,76]],
    brow:[[.78,eyeY-76],[.57,eyeY-43],[.60,eyeY-39],[.37,eyeY-26]],
    double:[[.69,eyeY-71],[.57,eyeY-48],[.6,eyeY-45],[.36,eyeY-28]],
    nose:[[.34,noseH-26],[.19,noseH-25],[.1,noseH-21],[.04,noseH-16],
      [-.08,noseH-13],[-.2,noseH-14],[-.32,noseH-12]]
  }[scar]
  if(!path)return
  // Project the side marks obliquely to prevent the incision widening
  // over a steep cheek or wrapping onto the back of the jaw.
  const theta=s*(scar==='jaw'?.93:scar==='cheek'?.47:0)
  const c=cos(theta),b=sin(theta)
  const light=mix(a.skin,'#ffd8b7',.56)
  const dark=mix(a.skin,'#31192c',.49)
  const tris=[]
  const end=part.start+part.count
  for(let i=0;i<m.faces.length;i+=3){
    const f=m.faces[i]
    if((f<part.start||f>=end||(f-part.start)%680<72)&&(f<temples[0]||f>=temples[1]))continue
    const v=[]
    for(let j=0;j<3;j++){
      const id=m.faces[i+j]*3
      const px=m.xyz[id]/unit,pz=m.xyz[id+2]/unit
      v.push([c*px-b*pz,177-m.xyz[id+1]/unit,c*pz+b*px])
    }
    if(v.every(p=>p[2]>18))tris.push([v,m.faces[i],m.faces[i+1],m.faces[i+2]])
  }
  function segment(x,y,u,v){
    const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)
    for(const [tri,i0,i1,i2] of tris){
      // Carry barycentric coordinates through clipping. The scar follows
      // the cheek normal, including narrow triangles at the crease.
      const line=tri.map(([px,py,pz],index)=>[px,py,pz,((px-x)*dx+(py-y)*dy)/d,
        ((px-x)*dy-(py-y)*dx)/d,Number(index===0),Number(index===1)])
      if(line.every(p=>p[3]<0)||line.every(p=>p[3]>d)||
        line.every(p=>p[4]<-2)||line.every(p=>p[4]>2))continue
      // Separately clip the lighter ridge and the darker margin, keeping
      // the slope of the ridge constant through every triangle boundary.
      for(const [left,right] of [[-1.85,-.36],[-.36,1.85]]){
        let band=line
        for(const [index,bound,sign] of [[3,-.16,1],[3,d+.16,-1],[4,left,1],[4,right,-1]]){
          const ring=[]
          let p=band.at(-1)
          for(const q of band){
            const b=sign*(p[index]-bound),c=sign*(q[index]-bound)
            if(b*c<0)ring.push(p.map((x,j)=>lerp(x,q[j],b/(b-c))))
            if(c>=0)ring.push(q)
            p=q
          }
          band=ring
          if(!band.length)break
        }
        if(band.length<3)continue
        const start=m.xyz.length/3
        for(const [px,py,pz,,across,p,q] of band){
          const t=abs(across+.36)/(across<-.36?1.49:2.21)
          const z=pz+.67-.15*t
          const k=m.vertex(h,(c*px+b*z)*unit,(177-py)*unit,(c*z-b*px)*unit,mix(light,dark,t))
          m.uv[k]=[1-20/m.atlas.total,.5]
          ;(m.markNormals??=[]).push([k,i0,i1,i2,p,q])
        }
        for(let k=1;k<band.length-1;k++)m.faces.push(start,start+k,start+k+1)
      }
    }
  }
  for(let i=0;i<(scar==='double'?2:1);i++){
    const points=path.map(([x,y,z=0])=>[c*s*(x*w+i*11)-b*z,y-10-11*ease((y-174)/136)])
    for(let k=1;k<points.length;k++)segment(...points[k-1],...points[k])
  }
}

export function osari(r,parts){
  const a=features(r.a),p=proportions(a),m=r.body,rand=randomSequence(a.seed+594)
  const deltas=new Map(m.blink.map(d=>[d[0],d]))
  const fair=fairing(m,r.head)
  for(const part of parts){
    if(part.name.startsWith('Pearlescent iris')||part.name==='Scalloped gill membranes'&&m.xyz[3*part.start]>0){
      const end=part.start+part.count
      for(let j=0;j<m.faces.length;j+=3)if(m.faces[j]>=part.start&&m.faces[j]<end){
        const b=m.faces[j+1]
        m.faces[j+1]=m.faces[j+2]
        m.faces[j+2]=b
      }
    }
    for(let i=part.start;i<part.start+part.count;i++){
      const x=m.xyz[3*i]/unit,y=177-m.xyz[3*i+1]/unit,z=m.xyz[3*i+2]/unit
      const [X,Y,Z]=shape(x,y,z,a,p)
      const d=deltas.get(i)
      if(d){
        const [u,v,w]=shape(x+d[1]/unit,y-d[2]/unit,z+d[3]/unit,a,p)
        d[1]=(u-X)*unit;d[2]=(Y-v)*unit;d[3]=(w-Z)*unit
      }
      m.xyz[3*i]=X*unit;m.xyz[3*i+1]=(177-Y)*unit;m.xyz[3*i+2]=Z*unit
      if(part.name.startsWith('Pearlescent iris')){
        m.xyz[3*i+2]-=.00055
      }
      if(part.name==='Scalloped gill membranes'){
        // Sink just the roots of the lower fans into the cheek. Their
        // coloured outer rays should remain free of the moving throat.
        const fold=ease((Y-177)/56)*ease((a.width+29-abs(X))/36)
        m.xyz[3*i]*=1-.182*fold
        m.xyz[3*i+1]+=.007*fold
        m.xyz[3*i+2]+=.028*fold
      }
      if(part.name==='Palate and lip lining'){
        m.xyz[3*i+2]-=.016
      }
      if(part.name.startsWith('Dorsal keel')){
        const off=i-part.start
        const u=24+350*(.5+.5*sin((off%10)*PI/5-1.25))
        const v=.53+.39*Math.tanh((100-Y+Z*.28)/87)
        m.uv[i]=[(m.atlas.w+u)/m.atlas.total,v]
        for(let c=0;c<3;c++)m.rgb[3*i+c]*=1.17
      }
      if(part.name==='Mental quills'){
        const index=i-part.start
        const short=a.beard==='stubble'||a.beard==='full'&&index>=13*48
        const edge=ease(abs(X)/(a.chinWidth+17))
        if(short){
          m.xyz[3*i]*=.85
          m.xyz[3*i+1]+=.012
          // A short quill has two four-point rings and two caps.
          // Tuck the hidden base into the jaw on narrow chin seeds.
          if(index%8>=4)m.xyz[3*i+2]+=.005
          for(let ch=0;ch<3;ch++)m.rgb[3*i+ch]*=.42
        }else{
          // Lift the roots around the corners, leaving the tips trailing.
          const h=.27+.73*(1-ease((y-a.chin+24)/42))
          // Each six-ring quill includes both cap rings. The small
          // goatee also has a seven-sided clasp after the third quill.
          const band=a.beard==='goatee'&&index>=144
          const lead=(index-(band?28:0))%48
          const basal=lead>=0&&(lead<6||lead>=36&&lead<42)
          m.xyz[3*i+1]+=h*(.017+.004*edge)
          if(a.beard==='full')m.xyz[3*i+1]+=.003*(1-h)*edge
          m.xyz[3*i+2]+=h*(basal?.004:.015-.002*edge)
          const root=ease((y-a.chin+26)/31)
          const pigment=band&&index<172?1:.35+.65*root
          for(let ch=0;ch<3;ch++)m.rgb[3*i+ch]*=pigment
          m.xyz[3*i]*=.94
        }
      }
      if(part.name==='Maxillary barbels'){
        m.xyz[3*i]*=.018+p.mouth/a.mouthW
        m.xyz[3*i+1]+=.0012
        m.xyz[3*i+2]-=.010*ease((abs(X)-26)/30)
        // The short secondary barb sprouts behind the main sweep.
        // Seat its first five-point ring and its matching cap.
        const k=(i-part.start)%106
        if(k>=66&&k<71||k>=96&&k<101)m.xyz[3*i+2]-=.0075
      }
    }
    if(part.name==='Scalloped gill membranes')finSurface(m,part,a,fair)
    if(part.name.startsWith('Dorsal keel'))keel(m,part,a,fair,r.portrait)
    if(!part.name.startsWith('Cranium')||part.count!==1360)continue
    const right=half(m,a,part.start,-1,p)
    const left=half(m,a,part.start+680,1,p)
    r.jaw=weld(m,part)
    const temples=wrap(r,a,part)
    // Darken the small hollow between the gill hinge and the zygoma.
    for(let i=part.start;i<temples[1];i++){
      const k=i*3,x=abs(m.xyz[k]),y=m.xyz[k+1],z=m.xyz[k+2]
      const plane=bell(x-.072,.021)*bell(y+.037-.54*(x-.067),.012)*ease((z-.015)/.03)
      for(let c=0;c<3;c++)m.rgb[k+c]*=1-.136*plane
    }
    m.smoothSeams=[part.start,m.xyz.length/3]
    scars(r,a,part,temples)
    markings(r,a,-1,right,rand,p.pattern)
    markings(r,a,1,left,rand,p.pattern)
  }
  fair.stitch()
}

// Insert a section halfway between selected pairs of stations. Use
// interpolating cubic splines along the spines and linear UVs across the
// pigment. Retain the original edges, cap vertices and triangle winding.
function fairing(m,h){
  const q=m.xyz,p=m.rgb,rows=new Map(),ink=color(0)
  function split(base,n,width,from=0,to=n-1){
    for(let row=from;row<to;row++){
      const a=base+row*width
      for(let j=a;j<a+width;j++){
        const i=m.vertex(h,0,0,0,ink),step=3*width
        for(let ch=0;ch<3;ch++){
          const b=3*j+ch
          const middle=.5*(q[b]+q[b+step])
          const prev=row>0?q[b-step]:2*q[b]-q[b+step]
          const next=row<n-2?q[b+step+step]:2*q[b+step]-q[b]
          q[3*i+ch]=middle+(2*middle-prev-next)*.073
          p[3*i+ch]=.5*(p[b]+p[b+step])
        }
        m.uv[i]=[.5*(m.uv[j][0]+m.uv[j+width][0]),.5*(m.uv[j][1]+m.uv[j+width][1])]
        rows.set(j,[a+width,i-j,width])
      }
    }
  }
  function stitch(){
    const f=m.faces,length=f.length
    for(let j=0;j<length;j+=3){
      // Both triangles of a source quad begin on the first row.
      const pair=rows.get(f[j])
      if(!pair)continue
      const [next,offset,width]=pair
      for(let k=j;k<j+3;k++){
        const v=f[k]
        if(v<next)f.push(v+offset)
        else{
          f.push(v)
          f[k]=v+offset-width
        }
      }
    }
  }
  return {split,stitch}
}

// The hinge has two or three folded membranes. Bow their spars as a
// fan, open the scallop below each one, and taper the luminous leading
// edge towards the free tip. Keep the hinge fixed under the cheek.
function finSurface(m,part,a,fair){
  const side=Math.sign(m.xyz[3*part.start])
  const opening=.84+.28*cos(7.18*a.seed),rows=a.male?[8,8,7]:[8,8]
  const q=m.xyz,p=m.rgb
  // The six-point cap follows each source blade. One blade has a shorter
  // spar, so use its own interval count for the return at the lower jaw.
  const cap=6,stride=7
  if(rows.reduce((n,t)=>n+stride*t+cap,0)!==part.count)return
  let base=part.start
  for(const [k,n] of rows.entries()){
    const rank=k/(rows.length-1)
    for(let row=1;row<n;row++){
      const t=row/(n-1),tip=t*t,arc=sin(PI*t)
      const i=base+stride*row
      for(let col=0;col<7;col++){
        const j=3*(i+col),edge=col===0||col===6,shaft=col===2
        const catchLight=edge?2.48:shaft?1.81:col===3?.61:1
        q[j]+=side*(.002*arc-.003*tip)
        q[j+1]+=(.027-.041*rank)*tip*opening-.006*arc*(.84-rank)
          +(edge?.009:shaft?.001:-.002)*arc
        q[j+2]+=(.009+.004*rank)*arc-.017*tip
        const sheen=ease((t-.09)/.72),fade=1-sheen*.19
        const pearl=sheen*(edge?.92:shaft?.39:.035)*(1+.26*cos(21*t+3*k))
        p[j]=p[j]*fade*catchLight+pearl*a.pearl.r
        p[j+1]=p[j+1]*fade*catchLight+pearl*a.pearl.g
        p[j+2]=p[j+2]*fade*catchLight+pearl*a.pearl.b
      }
    }
    fair.split(base,n,stride)
    base+=stride*n+cap
  }
}

// The crest has a central spine and two different faces. Carry its
// raised edge through the crown. Neck tendrils share the colour, but
// never the motion of the shorter blade at their root.
function keel(m,part,a,fair,look){
  const crop=a.hair==='crop'
  const rows=({swept:[6,6,7],crop:[5,5,5,5,5,5],long:[8,8],braid:[8,6,8,6]})[a.hair]||[6]
  let base=part.start
  for(const count of rows){
    if(base+10*count>part.start+part.count)break
    const side=Math.sign(m.xyz[3*(base+5)])
    const low=a.hair==='bare'||a.hair==='curled'
    const inner=crop?1-((base-part.start)/50%3)*.5:0
    const drift=sin(1.93*a.seed),curl=cos(3.65*a.seed)
    if(crop){
      // Sink the tapered root of each spine into the crown.
      for(let j=base*3;j<(base+10)*3;j+=3){
        m.xyz[j]*=.9
        m.xyz[j+1]-=.006
        m.xyz[j+2]-=.012
      }
    }
    for(let k=1;k<count;k++){
      const t=k/(count-1),arch=sin(PI*t)
      for(let j=0;j<10;j++){
        const i=3*(base+10*k+j)
        const keel=j===5,edge=j===1||j===7,h=ease((m.xyz[i+1]-.048)/.071)
        const tip=(low?0:h*t*t)
        m.xyz[i]+=h*arch*(.012*drift+.005*side)
        m.xyz[i+1]+=h*(arch*(.012+.007*curl)+t*(.009+.006*drift))-(low?.042*t**5:0)
        m.xyz[i+2]+=h*arch*(keel?.013:edge?.003:.007)-tip*(.023+.011*curl)
        if(crop){
          // Central spines climb higher. Give the outer pair their
          // own silhouette and let the inner ridges catch the light.
          m.xyz[i]+=h*t*(side*(1-inner)*.023+drift*(a.male?.01:.037))
          m.xyz[i+1]+=h*t*(inner*(a.male?.007:.011)-(1-inner)*.012)
          m.xyz[i+2]-=h*t*t*(inner*(a.male?.006:.024)-(1-inner)*.017)
        }
        const highlight=(keel?1.47:j===4?1.17:edge?.76:.9)*(.79+.38*t)
        const pearl=(keel?.34:edge?.15:.016)*(.71*arch+tip)
        m.rgb[i]=m.rgb[i]*highlight+pearl*a.pearl.r
        m.rgb[i+1]=m.rgb[i+1]*highlight+pearl*a.pearl.g
        m.rgb[i+2]=m.rgb[i+2]*highlight+pearl*a.pearl.b
      }
    }
    const long=a.hair==='long'
    if(look)crestProfile(m,a,base,count,look)
    fair.split(base,count,10,long?2:0,count-1)
    if(long){
      // The three pendent fronds are seven-point rings with two caps.
      // The centre one keeps its pale crest stripe as it twists forward.
      const {w,total}=m.atlas
      let root=base+count*10
      for(let tail=0;tail<3;tail++){
        for(let row=0;row<7;row++){
          const t=row/6,u=t*t
          for(let col=0;col<7;col++){
            const j=root+row*7+col,i=3*j
            const turn=cos(2*PI*col/7+1.85*t)
            const reach=sin((t-.25)*2*PI+.35*tail)
            m.xyz[i]+=side*(u*(.012*reach+.014*tail+.018*u*(tail-1))-.024*(1-t)**8)
            m.xyz[i+1]+=u*(.019-.007*tail)-.045*(1-t)**5
            m.xyz[i+2]+=u*(.011*drift*(1-tail)-.012*tail)-.018*(1-t)**6
            m.uv[j]=[(w+23+167*(1+turn))/total,.87-.79*t]
            const glint=tail===1?.23:.08
            for(let ch=0;ch<3;ch++)m.rgb[i+ch]*=.97+glint+.37*turn
          }
        }
        // The end caps own separate UVs. Pin both to the path again.
        for(const end of [0,1])for(let col=0;col<7;col++){
          const i=root+49+7*end+col,j=root+42*end+col
          for(let c=0;c<3;c++)m.xyz[3*i+c]=m.xyz[3*j+c]
          m.uv[i]=m.uv[j]
        }
        fair.split(root,7,7,2,6)
        root+=63
      }
    }
    base+=long?part.count/2:10*count
  }
}
