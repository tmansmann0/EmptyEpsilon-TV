import {sportswear} from './sportswear.js'
import {closeBody,muscleTone} from './frame.js'
import {color,mix,tau} from './geometry.js'
import {neckline} from './neckline.js'
import {paintFashion} from './wardrobe.js'

const {min,max,cos,sin,abs,exp,hypot}=Math
const bell=x=>exp(-x*x)

// Slip a rolled band over the finished skin. Its inner stitches coincide
// with each cut edge, letting the two fabrics change colour without a gap.
function facing(r){
  const {body:m,chest,look}=r,cache=new Map()
  const silk=mix(look.cloth,look.second,.2)
  const strip=[[.001,-.001,.72],[0,.003,1.34],[-.005,.0045,1.15],[-.009,-.003,.57]]
  function stitch(i){
    if(cache.has(i))return cache.get(i)
    const x=m.xyz[i*3],y=m.xyz[i*3+1],z=m.xyz[i*3+2]
    const n=hypot(.67*x,z)
    const u=.67*x/n,v=z/n
    const start=m.xyz.length/3
    for(const [h,l,g] of strip){
      const out=l-h*max(0,v)*.68
      const k=m.vertex(chest,x+u*out,y+h,z+v*out,silk)
      paintFashion(r,k,silk,g)
    }
    cache.set(i,start)
    return start
  }
  return (a,b)=>{
    const x=stitch(a),y=stitch(b)
    for(let j=0;j<strip.length-1;j++)m.faces.push(x+j,x+j+1,y+j,x+j+1,y+j+1,y+j)
  }
}

// Stitch the returned top edge to the arm, then drape the flounce over
// the triceps. The inside edge stays close to the body and stops short
// of the inner elbow when the forearm comes up.
function sleeves(r){
  const {body:m,look}=r
  const silk=color(look.cloth),border=mix(look.cloth,look.second,.44),n=20
  const path=[[0,.053,.66],[0,.0605,.78],[0,.064,1.26],
    [.19,.067,1.06],[.526,.074,1.16],
    [.865,.083,1.29],[1,.084,.98],[.97,.081,.61]]
  for(const {biceps,side,w,rim} of r.arms){
    const base=m.xyz.length/3
    // Pull the hem closer on broad arms at full elbow flexion.
    const ease=max(0,w-.86)*.032
    const {w:tile,total}=m.atlas
    for(const [k,[t,d,g]] of path.entries())for(let j=0;j<=n;j++){
      const a=-tau*(j%n)/n,c=cos(a),s=sin(a),outside=s*side
      const inner=max(0,-outside),front=max(0,c)
      const cut=.107+.011*outside-.013*c+.024*inner**2
      const fold=.67*sin(4*a+1.27*t+.56)+.33*cos(3*a+.6*t)
      const turn=.005*sin(3*a+.37)+.003*cos(4*a-t)
      const hem=.201+.010*outside-.041*c+turn*(1-.73*front)
        -.014*inner**2-(.010+ease)*front**2-.007*outside**2
      const h=k===0?.112:k===1?(.112+.27*(cut-.112)):cut+(hem-cut)*t
      const spread=.012*max(0,-c)-.010*(inner**2+front**3)
      const radius=w*(d+((.010-.006*front)*fold+spread)*(.08+.92*t))
      let x=radius*s,z=.004+(radius+.005*w)*c
      if(k===0){
        // Keep the original twelve points on the armhole. The extra
        // folds start on the first row of the cloth.
        const p=3*(rim+(18-Math.round(12*j/n))%12)
        x=m.xyz[p]
        z=m.xyz[p+2]
      }
      const i=m.vertex(biceps,x,-h,z,k<=2?border:silk,1.49*g*(1+(.065+.15*t)*fold))
      m.uv[i]=[(tile+433+474*j/n)/total,.26+2*h]
      if(j===n)m.panelSeams.push([i-n,i])
    }
    m.strip(base,n+1,path.length,false)
  }
}

export function cocktail(r,start,end){
  const {body:m,fit,look}=r
  const count=m.faces.length
  // A shallow hollow under each clavicle, tapering at the deltoid.
  // Keep the armhole rim fixed for all elevations of the upper arm.
  for(let k=13;k<=17;k++)for(let d=-5;d<=5;d++){
    const p=3*(start+33*k+16+d)
    const x=abs(m.xyz[p]),shape=bell((x-.057)/.044)*(1-.54*fit.build.weight)
    m.xyz[p+2]+=shape*[-.0011,-.0023,-.0008,.0014,-.0004][k-13]
  }
  if(look.study){
    r.gownEdge=()=>{
      trainingTop(r,start,end,count)
      sportswear(r,start)
    }
    return
  }
  m.satin=true
  const scale=fit.shoulder/.182
  const opening=(x,y,z)=>{
    const u=x/scale
    const front=.108+.041*bell((u-.007)/.058)-.026*bell((abs(u)-.076)/.063)+.074*u
    const rear=.12+.097*bell(u/.12)+.065*u
    const blend=min(1,max(0,(z+.066)/.128))
    return y+rear+(front-rear)*blend*blend*(3-2*blend)
  }
  r.gownEdge=()=>{
    const trim=facing(r),links=new Map()
    function connect(i,j){
      if(!links.has(i))links.set(i,[])
      links.get(i).push(j)
    }
    neckline(r,start,end,opening,look.skin,(i,j)=>{
      trim(i,j)
      connect(i,j);connect(j,i)
    },true,count)
    cowl(r,start,end,opening,links)
    sleeves(r)
  }
}

// Replace the panel below the turned neckline. Follow the seam's
// actual intersections before easing the folds into regular stations.
// Both ends terminate on the existing vertices, so the waist and the
// skin above remain closed even through a twist or a deep bow.
function cowl(r,start,end,opening,links){
  const {body:m,look,hip,chest}=r,{faces,xyz}=m
  const waist=hip.children.find(b=>b.name==='Waist')
  const step=(v,a,b)=>{const t=max(0,min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
  const on=i=>links.has(i)||i>=start&&i<end&&opening(xyz[i*3],xyz[i*3+1],xyz[i*3+2])<-.000001
  // Pull out the flat fabric, retaining every edge of the original cut.
  let n=0
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    if(on(a)&&on(b)&&on(c))continue
    faces[n++]=a;faces[n++]=b;faces[n++]=c
  }
  faces.length=n
  const top=[]
  const tips=[...links.keys()].filter(i=>links.get(i).length===1)
  let last,at=tips.find(i=>xyz[links.get(i)[0]*3]<0)
  while(at!=null&&top.length<links.size){
    top.push(at)
    const next=links.get(at).find(i=>i!==last)
    last=at;at=next
  }
  if(top.length!==links.size)throw new Error('Cocktail neckline must be continuous')
  m.panelSeams.push([top[0],top.at(-1)])
  // The knot order is monotone around the bust even at deep V cuts.
  function angle(i){
    return Math.atan2(xyz[3*i],xyz[3*i+2])/tau+.5
  }
  const base=r.skirtJoin
  delete r.skirtJoin
  const silk=color(look.cloth)
  // Distance down the drape, outward turn, weft value
  const rows=[
    [.031,.007,1.38],[.064,.011,1.17],[.088,.007,.91],
    [.114,.004,.82],[.147,.008,1.14],[.186,.013,1.32],
    [.24,.005,.91],[.305,0,.74],[.373,.006,1.13],[.447,.008,1.22],
    [.511,-.001,.89],[.595,-.002,.86],[.669,.004,1.12],
    [.745,.006,1.12],[.834,.001,.93],[.919,0,.97]
  ]
  const rings=rows.map(()=>[])
  for(let j=0;j<=32;j++){
    const a=tau*(j/32-.5),s=sin(a),c=cos(a),front=step(c,.26,.91)
    const reach=step(-c,-.22,.98)
    const col=k=>3*(start+k*33+j)
    const line=(k,v,d)=>xyz[col(k)+d]*(1-v)+xyz[col(k+1)+d]*v
    // Intersect this generator of the unpleated silk with the neckline.
    let low=1,high=13
    for(let i=0;i<16;i++){
      const y=.5*(low+high),k=Math.floor(y),v=y-k
      if(opening(line(k,v,0),line(k,v,1),line(k,v,2))>=0)high=y
      else low=y
    }
    const k0=Math.floor(low)
    const neckline=-line(k0,low-k0,1)
    for(let l=0;l<rows.length;l++){
      const [t,d,g]=rows[l]
      const roll=sin(t*Math.PI)
      // Let the sweetheart edge lead the first folds. Turn the bias
      // gently across the waist, with every column arriving at the
      // same level on the skirt, even in the short section at the back.
      const bias=.011*s-.010*c+.009*sin(2*a+t*2.2)+.005*cos(3*a+.42)
      const h=neckline+(.403-neckline)*t+roll*bias
      let k=1
      while(k<12&&-xyz[col(k+1)+1]>h)k++
      const v=(h+xyz[col(k)+1])/(xyz[col(k)+1]-xyz[col(k+1)+1])
      const x=line(k,v,0),z=line(k,v,2)
      const phase=a+.036*sin(3*a+3*(t-1))+.038*(t-1)
      const pleat=.65*sin(9*phase+.6)+.31*sin(12*phase-.38)+.2*cos(17*phase-.64)
      const drop=step(h,.193,.29)*(1-step(h,.325,.408))
      const crest=sin(a*4+t*3+.8)
      const swing=step(t,0,.33)*(1-step(t,.57,1))
      const pull=(.38+.40*reach+.12*crest)*(1-.85*front*step(t,0,.41))
      const twist=bell((t-.47)/.24)*sin(3*a+6*t)
      const depth=d*pull+.004*drop*pleat+.0025*swing*crest+.0018*drop*cos(a*6-5*t)+.002*twist
      const value=1+(g-1)*pull+.14*drop*pleat+.084*swing*crest+.06*twist
      const i=m.vertex(chest,x+depth*s,-h,z+depth*c,silk,1.49*value)
      const {w,total}=m.atlas
      m.uv[i]=[(w+432+479*(1-abs(j-16)/16))/total,.24+(.39-h)*1.91]
      if(h>.245)m.blend.push([i,waist.slot,step(h,.245,.40)])
      rings[l].push(i)
    }
  }
  for(const ring of rings)m.panelSeams.push([ring[0],ring[32]])
  let lower=base
  for(const row of rings.reverse()){
    let p=0,q=0
    while(p<lower.length-1||q<32){
      const a=lower[p],b=row[q]
      if((p+1)*32<=(q+1)*(lower.length-1))faces.push(a,lower[++p],b)
      else faces.push(a,row[++q],b)
    }
    lower=row
  }
  let i=0,j=0
  while(i<32||j<top.length-1){
    if(j===top.length-1||i<32&&(j===top.length-2||i<31&&angle(lower[i+1])<angle(top[j+1]))){
      faces.push(lower[i],lower[i+1],top[j])
      i++
    }else{
      faces.push(lower[i],top[j+1],top[j])
      j++
    }
  }
}

// A narrow strap can fit entirely within one diagonal of the shoulder
// grid. Intersect the neck and arm openings separately so both edges
// are present even where neither endpoint is on the garment.
function strapCut(r,start,end,count,inside,outside,bind){
  const {body:m,look,chest}=r,{xyz,faces}=m
  const skin=color(look.skin),fabric=color(look.cloth)
  const facing=r.fit.female
  const scale=xyz[3*(start+16*33+24)]/.125
  const values=[[],[]],lines=[inside,outside],cuts=[new Map(),new Map()]
  function sample(i,k){
    const p=i*3
    return values[k][i-start]??=lines[k](xyz[p],xyz[p+1],xyz[p+2])
  }
  function tint(i,bare){
    const g=1-.2*max(0,xyz[3*i+1]/.055)-.048*max(0,-xyz[3*i+2]/.125)
    let ink=bare?skin:fabric
    if(facing&&!bare&&xyz[3*i+2]>.024){
      const side=abs(xyz[3*i])/scale,h=-xyz[3*i+1]
      // The front and side pieces follow the same bias seam as the
      // curved edge. Differentiate the two panels in the fabric itself.
      const round=bell((h-.166)/.069)*bell((side-.078)/.042)
      const seam=bell((side-.100-.43*(h-.135))/.021)*bell((h-.184)/.086)
      const bridge=bell(side/.024)*bell((h-.186)/.067)
      ink=mix(fabric,look.trim,(r.fit.osari?.064:.039)*round+.017*seam)
      ink.multiplyScalar(1-.30*bridge-.16*bell((h-.249+.018*bell(side/.042))/.012))
    }
    paintFashion(r,i,ink,g,bare)
  }
  for(let i=start;i<end;i++)tint(i,sample(i,0)>0||sample(i,1)>0)
  // Settle the supported surface before cutting the fabric. A shared
  // midpoint cache prevents a gap at the boundary of the refined area.
  const midpoints=new Map(),waist=facing&&r.hip.children.find(b=>b.name==='Waist')
  function midpoint(a,b){
    const A=a-start,B=b-start
    const x=(A%33+B%33)*.5,y=(A+B-2*x)/66
    const row=Math.floor(y),j=abs(x-16)
    // The binding has its own edge on course 5. Stop before
    // the arm opening, whose edge is shared with the moving sleeve.
    if(y<=5||row>13||j>(row>10?5:5.5))return
    const key=min(A,B)*(end-start)+max(A,B)
    if(midpoints.has(key))return midpoints.get(key)
    const u=x%1,v=y%1,anchor=3*(start+33*row+Math.floor(x))
    const between=(a,b,c,d)=>(9*(b+c)-a-d)/16
    const at=i=>u?between(xyz[i-3],xyz[i],xyz[i+3],xyz[i+6]):xyz[i]
    const coord=i=>v?between(at(i-99),at(i),at(i+99),at(i+198)):at(i)
    const k=m.vertex(chest,coord(anchor),coord(anchor+1),coord(anchor+2),fabric)
    if(xyz[k*3+1]<-.245)m.blend.push([k,waist.slot,(-xyz[k*3+1]-.245)/.155])
    tint(k,sample(k,0)>0||sample(k,1)>0)
    midpoints.set(key,k)
    return k
  }
  const cut=(a,b,c)=>emit(separate(separate([a,b,c],0),1))
  function refine(a,b,c){
    const d=midpoint(a,b),e=midpoint(b,c),f=midpoint(c,a)
    if(d&&e&&f){cut(a,d,f);cut(d,b,e);cut(e,c,f);cut(d,e,f);return}
    if(!d&&!e&&!f){cut(a,b,c);return}
    function trim(a,b,c,d,e){
      cut(a,d,c)
      if(e){cut(d,b,e);cut(d,e,c)}
      else cut(d,b,c)
    }
    if(d&&!f)trim(a,b,c,d,e)
    else if(e&&!d)trim(b,c,a,e,f)
    else trim(c,a,b,f,d)
  }
  function cross(a,b,k){
    const key=min(a,b)+","+max(a,b)
    if(cuts[k].has(key))return cuts[k].get(key)
    const v=sample(a,k),w=sample(b,k)
    const at=(d,t)=>xyz[a*3+d]*(1-t)+xyz[b*3+d]*t
    let lo=0,hi=1,t=v/(v-w)
    for(let j=0;j<10;j++){
      const s=lines[k](at(0,t),at(1,t),at(2,t))
      if(abs(s)<.000001)break
      if((s>0)===(v>0))lo=t
      else hi=t
      t=(hi+lo)*.5
    }
    const i=xyz.length/3
    for(const bare of [false,true]){
      const p=m.vertex(chest,at(0,t),at(1,t),at(2,t),fabric)
      tint(p,bare)
    }
    m.panelSeams.push([i,i+1])
    cuts[k].set(key,i)
    return i
  }
  function emit(poly){
    for(let i=2;i<poly.length;i++)faces.push(poly[0],poly[i-1],poly[i])
  }
  // Resolve long chords on a curved neckline. The intermediate knot
  // stays on the original triangle and belongs to both cut surfaces.
  function curve(first,last,poly,bare,cloth,k){
    if(!facing)return
    const a=3*first,b=3*last
    const x=.5*(xyz[a]+xyz[b]),y=.5*(xyz[a+1]+xyz[b+1]),z=.5*(xyz[a+2]+xyz[b+2])
    if(abs(z)<.054||hypot(xyz[a]-x,xyz[a+1]-y,xyz[a+2]-z)<.009)return
    const u=lines[k](x,y,z)
    if(abs(u)<.00059)return
    let target,best=0
    for(const i of poly){
      const s=sample(i,k)
      if(s*u<0&&abs(s)>best){target=3*i;best=abs(s)}
    }
    if(best<abs(u)*1.4)return
    const dx=xyz[target]-x,dy=xyz[target+1]-y,dz=xyz[target+2]-z
    let lo=0,hi=1
    for(let j=0;j<11;j++){
      const t=.5*(lo+hi)
      if(u*lines[k](x+t*dx,y+t*dy,z+t*dz)>0)lo=t
      else hi=t
    }
    const knot=xyz.length/3
    for(const [side,arr,left] of [[false,cloth,first],[true,bare,last+1]]){
      const p=m.vertex(chest,x+hi*dx,y+hi*dy,z+hi*dz,fabric)
      tint(p,side)
      arr.splice(arr.indexOf(left)+1,0,p)
      // The cut may be concave on either side. Fan from the new
      // knot so a shortcut across the curved edge cannot flip a face.
      arr.push(...arr.splice(0,arr.indexOf(p)))
    }
    m.panelSeams.push([knot,knot+1])
    return knot
  }
  function separate(poly,k){
    const bare=[],cloth=[]
    let first,last
    for(let j=0;j<poly.length;j++){
      const a=poly[j],b=poly[(j+1)%poly.length]
      const free=sample(a,k)>0
      if(free)bare.push(a)
      else cloth.push(a)
      if(free===(sample(b,k)>0))continue
      const q=cross(a,b,k)
      cloth.push(q);bare.push(q+1)
      if(free)last=q
      else first=q
    }
    if(first!==undefined){
      const knot=curve(first,last,poly,bare,cloth,k)
      if(knot===undefined)bind(first,last)
      else{bind(first,knot);bind(knot,last)}
    }
    emit(bare)
    return cloth
  }
  // Keep other pieces, including the two moving sockets, unmodified.
  let n=0
  for(let j=0;j<count;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    if(a<start||a>=end){
      faces[n++]=a;faces[n++]=b;faces[n++]=c
    }else if(facing)refine(a,b,c)
    else cut(a,b,c)
  }
  faces.copyWithin(n,count)
  faces.length-=count-n
}

function smoothEdge(xyz,piping){
  const links=new Map()
  function connect(a,b){
    if(!links.has(a))links.set(a,[])
    links.get(a).push(b)
  }
  for(const [a,b] of piping){connect(a,b);connect(b,a)}
  // Remove sawtooth kinks along a curved edge. Move the fabric and
  // skin copies together, leaving the outermost shoulder seam fixed.
  const distance=(i,j)=>hypot(xyz[3*i]-xyz[3*j],xyz[3*i+1]-xyz[3*j+1],xyz[3*i+2]-xyz[3*j+2])
  for(let step=0;step<3;step++){
    const next=[]
    for(const [i,pair] of links){
      if(pair.length!==2)continue
      const [a,b]=pair,u=distance(a,i),v=distance(i,b)
      const t=u/(u+v)
      if(!(t>0&&t<1))continue
      const along=k=>xyz[3*a+k]*(1-t)+xyz[3*b+k]*t-xyz[3*i+k]
      const dx=along(0),dy=along(1),dz=along(2)
      const f=min(.52,.095*min(u,v)/max(.00001,hypot(dx,dy,dz)))
      next.push([i,f*dx,f*dy,f*dz])
    }
    for(const [i,dx,dy,dz] of next)for(const j of [3*i,3*i+3]){
      xyz[j]+=dx;xyz[j+1]+=dy;xyz[j+2]+=dz
    }
  }
}

// A single-layer exercise top. Cut two nested arcs through the actual
// yoke, carrying the straps right over the clavicles. The outer arc
// stays inside the moving socket. No body mesh lies under the jersey.
function trainingTop(r,start,end,count){
  const {body:m,fit,look,hip,chest}=r,{faces,xyz}=m
  const waist=hip.children.find(b=>b.name==='Waist')
  const scale=xyz[3*(start+16*33+24)]/.125
  const neck=xyz[3*(start+20*33+24)]/scale
  const radius=max(fit.female?.066:.062,neck+.004)
  const cut=fit.female?.096:.075,back=fit.female?.059:.045
  const inside=(x,y,z)=>radius-hypot(x/scale,max(0,-y)*radius/(z>0?cut:back))
  const outside=(x,y,z)=>{
    const u=abs(x)/scale,h=max(0,-y)
    const under=.082+.049*bell(z/.067)+y
    const side=u-.114+.03*min(1,h/.070)*bell(z/.079)
    return .5*(under+side-hypot(under-side,.029))
  }
  const opening=(x,y,z)=>max(inside(x,y,z),outside(x,y,z))
  // A rounded pearl edge, carried by the same joint as the shoulder.
  const trim=color(look.trim),stitches=new Map()
  const piping=(fit.female||fit.osari)?[]:null
  function stitch(i){
    if(stitches.has(i))return stitches.get(i)
    const p=i*3,x=xyz[p],y=xyz[p+1],z=xyz[p+2]
    const slope=max(0,min(1,(y+.044)/.046)),l=hypot(4*x,slope,8*z)
    const u=4*x/l,v=slope/l,w=8*z/l
    const dx=opening(x+.001,y,z)-opening(x-.001,y,z)
    const dy=opening(x,y+.001,z)-opening(x,y-.001,z)
    const dz=opening(x,y,z+.001)-opening(x,y,z-.001)
    const dot=u*dx+v*dy+w*dz
    const a=dx-dot*u,b=dy-dot*v,c=dz-dot*w
    const d=.0048/max(.00001,hypot(a,b,c))
    const first=xyz.length/3
    for(const [t,h,g] of [[-.83,-.0004,.53],[-.58,.0021,1.05],[0,.0022,.94],[.16,-.0004,.63]]){
      const k=m.vertex(chest,x+d*t*a+u*h,y+d*t*b+v*h,z+d*t*c+w*h,trim)
      paintFashion(r,k,trim,g)
    }
    stitches.set(i,first)
    return first
  }
  function pipe(i,j){
    const a=stitch(i),b=stitch(j)
    for(let k=0;k<3;k++)faces.push(a+k,a+k+1,b+k,a+k+1,b+k+1,b+k)
  }
  if(piping){
    strapCut(r,start,end,count,inside,outside,(a,b)=>piping.push([a,b]))
    smoothEdge(xyz,piping)
    for(const [a,b] of piping)pipe(a,b)
  }else neckline(r,start,end,opening,look.skin,pipe,true,count)
  // Keep the lower rib course on the full singlet. The short jersey
  // replaces that course with a separate rolled binding.
  const singlet=!fit.female
  const bottom=start+4*33,top=bottom+33,limit=singlet?top:top+33
  let write=0
  for(let j=0;j<faces.length;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    if(min(a,b,c)>=start&&max(a,b,c)<limit)continue
    faces[write++]=a;faces[write++]=b;faces[write++]=c
  }
  faces.length=write
  const share=i=>{
    const f=max(0,min(1,(-xyz[3*i+1]-.245)/.155))
    m.blend.push([i,waist.slot,f])
  }
  for(let i=bottom;i<top;i++){
    share(i);share(i+33)
    if(!singlet)paintFashion(r,i,look.skin,.96,true)
  }
  if(singlet)return trainingVest(r,start,bottom,waist)
  const last=midriff(r,bottom,waist)
  const jersey=color(look.cloth)
  const band=[bottom]
  let prev
  for(const [t,d,ink,g] of [[0,0,jersey,.48],[.12,.0019,jersey,.78],[.19,.0025,trim,.88],
    [.36,.0028,trim,1],[.45,.0023,jersey,.9],[.89,.0018,jersey,1.05],[1,0,jersey,.87]]){
    const row=xyz.length/3
    for(let j=0;j<=32;j++){
      const q=3*(bottom+j)
      const at=k=>xyz[q+k]+(xyz[q+k+99]-xyz[q+k])*t
      const a=(j/32-.5)*tau
      const i=m.vertex(chest,at(0)+sin(a)*d,at(1),at(2)+cos(a)*d,ink)
      paintFashion(r,i,ink,g)
      share(i)
      if(t===0||t===1)m.panelSeams.push([i,(t?top:bottom)+j])
      if(j&&prev!==undefined)faces.push(prev+j-1,prev+j,i-1,prev+j,i,i-1)
    }
    m.panelSeams.push([row,row+32])
    prev=row
    band.push(row)
  }
  roundBand(r,[...band,top],share)
  closeBody(r,last)
}


// The singlet eases off the chest and falls into a turned hem at
// the waistband. Its nine courses use the same lumbar weights as
// the short top so the complete panel follows a twist or deep bend.
function trainingVest(r,start,bottom,waist){
  const {body:m,look,fit}=r,{xyz}=m
  const cloth=color(look.cloth),side=mix(cloth,look.trim,.073)
  const last=midriff(r,bottom,waist)
  closeBody(r,last,true)
  // Bridge the hollow at the sternum, leave ease over the abdomen
  // and pinch in just above the bright waistband of the shorts.
  const rows=Array.from({length:16},(_,k)=>k<7?start+33*(10-k):last-33*(15-k))
  const tone=muscleTone(fit)
  for(const [k,row] of rows.entries())for(let j=0;j<=32;j++){
    const i=row+j,p=3*i,a=tau*(j/32-.5),s=sin(a),c=cos(a)
    const ease=max(0,min(1,(-xyz[p+1]-.143)/.083))
    const width=k<7?.006*ease:[.006,.007,.008,.007,.008,.006,.007,.008,.004][k-7]
    const fold=k<7?0:.0018*sin(5*a+.95*(k-7))*sin(Math.PI*(k-7)/8)
    xyz[p]+=s*(width+fold)
    xyz[p+2]+=c*(width+fold)
    if(c>0&&k<7)xyz[p+2]+=tone*(.010*bell(s/.177)-.006*bell((abs(s)-.216)/.228)*ease)
    paintFashion(r,i,k&&abs(j-16)===8?side:cloth,k===15?.75:k===14?1.12:1)
  }
  // Insert two lines of piping into the side panels. Subdivide the
  // original courses directly to keep the lines attached under flexion.
  const removed=new Set(),ink=mix(cloth,look.trim,.82)
  const {faces}=m,n=faces.length
  for(const j of [8,24])for(const d of [-1,1]){
    const tri=(a,b,c)=>{if(a!==b&&b!==c&&a!==c)faces.push(a,d<0?c:b,d<0?b:c)}
    let prev
    for(const [k,row] of rows.entries()){
      const i=row+j
      removed.add(i);removed.add(i+d)
      const arc=[i]
      if(!k||k===15)arc.push(i,i,i)
      else for(const [t,dye] of [[.29,side],[.525,ink],[.76,cloth]]){
        const u=t*(.75+.39*sin(Math.PI*k/15))
        const at=c=>xyz[3*i+c]+(xyz[3*(i+d)+c]-xyz[3*i+c])*u
        const p=m.vertex(r.chest,at(0),at(1),at(2),dye)
        paintFashion(r,p,dye,1)
        if(at(1)<-.245)m.blend.push([p,waist.slot,(-at(1)-.245)/.155])
        arc.push(p)
      }
      arc.push(i+d)
      if(prev)for(let h=0;h<4;h++){
        tri(arc[h],arc[h+1],prev[h])
        tri(arc[h+1],prev[h+1],prev[h])
      }
      prev=arc
    }
  }
  let write=0
  for(let j=0;j<n;j+=3){
    const a=faces[j],b=faces[j+1],c=faces[j+2]
    if(removed.has(a)&&removed.has(b)&&removed.has(c))continue
    faces[write++]=a;faces[write++]=b;faces[write++]=c
  }
  faces.copyWithin(write,n)
  faces.length-=n-write
}

// Continue the refinement across the seven binding rows. Each edge
// has one midpoint, including the duplicate stations of both UV seams.
function roundBand(r,rows,share){
  const {body:m,chest}=r,{faces,xyz,rgb,uv}=m
  const mids=new Map()
  for(const row of rows)for(let x=12;x<20;x++){
    const j=row+x,k=3*j
    const mid=p=>(9*(xyz[p]+xyz[p+3])-xyz[p-3]-xyz[p+6])/16
    const id=m.vertex(chest,mid(k),mid(k+1),mid(k+2),r.look.cloth)
    for(let d=0;d<3;d++)rgb[id*3+d]=.5*(rgb[k+d]+rgb[k+3+d])
    uv[id]=[.5*(uv[j][0]+uv[j+1][0]),.5*(uv[j][1]+uv[j+1][1])]
    share(id)
    mids.set(j,id)
  }
  for(const [a,b] of [[0,1],[rows.length-2,rows.length-1]]){
    for(let x=12;x<20;x++)m.panelSeams.push([mids.get(rows[a]+x),mids.get(rows[b]+x)])
  }
  // Connect adjacent midpoints down the centre of the binding. A full
  // diagonal across a curved strip can cross the next row as it twists.
  const end=faces.length
  for(let i=0;i<end;i+=3){
    if(faces[i]<rows[0]&&faces[i+1]<rows[0]&&faces[i+2]<rows[0])continue
    const a=faces[i],b=faces[i+1],c=faces[i+2]
    if(a>=rows[1]&&b===a+1&&faces[i+3]===b&&faces[i+4]===c+1&&faces[i+5]===c
      &&mids.has(a)&&mids.has(c)){
      const u=mids.get(a),v=mids.get(c)
      faces[i+1]=u
      faces[i+5]=v
      faces.push(u,v,c,u,b,v)
      i+=3
      continue
    }
    for(let j=0;j<3;j++){
      const a=faces[i+j],b=faces[i+(j+1)%3]
      if(abs(a-b)!==1)continue
      const k=mids.get(min(a,b))
      if(k===undefined)continue
      faces[i+(j+1)%3]=k
      faces.push(k,b,faces[i+(j+2)%3])
      break
    }
  }
}

// From the rib band to the pelvis, follow the changing transverse
// sections of the body. The small of the back is below the last rib,
// slightly higher than the hollow at the side of the waist.
function midriff(r,upper,waist){
  const {body:m,chest,fit,look}=r,{xyz,faces}=m
  const {belt,front,rear,belly,back,build}=fit
  const soft=build.weight,lean=1-.68*soft
  const strength=(fit.female?.41:1)*muscleTone(fit)
  const span=fit.waistSpan
  const width=fit.waistBack
  const shallow=fit.waistDepth
  const skin=color(fit.female?look.skin:look.cloth)
  const mix=(a,b,t)=>a+t*(b-a)
  const curve=(y,a,b)=>{
    const t=max(0,min(1,(y-a)/(b-a)))
    return t*t*(3-2*t)
  }
  // Give a full abdomen a longer return from the supported ribs.
  const fall=fit.female?curve(shallow,.121,.182):0
  const shaper=[.280,.294,.308,.323,.338,.352,.366,.380,.393]
  let prev=upper,navel
  for(const h of shaper){
    const row=xyz.length/3
    for(let j=0;j<=32;j++){
      const a=tau*(j/32-.5),s=sin(a),c=cos(a),u=abs(s)
      const x=Math.sign(s)*u**.89,z=Math.sign(c)*abs(c)**.90
      const p=3*(upper+j)
      const inwards=curve(h,.243,.324),outwards=curve(h,.298,.431)
      let flank=mix(mix(xyz[p],span*x,inwards),belt*x,outwards)
      const hollow=mix(xyz[p+2],z*(c>0?shallow:width),curve(h,.251,c>0?.311+.043*fall:.323))
      let depth=mix(hollow,z*(c>0?front:rear),curve(h,c>0?.311+.029*fall:.310,.413))
      const ripple=sin(Math.PI*(h-.267)/.136)
      const ribs=bell((h-.281-.031*u*u)/.019)*bell((u-.44)/.39)
      const plane=bell((u-.264)/.227)-.71*bell((u-.58+.11*outwards)/.135)
      const backLine=bell(u/.173)-.42*bell((u-.31)/.24)
      if(c>0){
        depth+=ripple*lean*(.007*ribs+.0037*plane)
        depth+=.006*bell((h-.366)/.034)*curve(c,.43,1)*ripple
      }else depth+=.0048*lean*backLine*ripple-.0045*lean*ripple*bell(u/.554)
      const centre=bell(u/.126),pad=bell((u-.268)/.237)
      const groove=bell((h-.292-.007*u)/.009)+bell((h-.342+.008*u)/.008)
      flank+=strength*x*ripple*.006*bell((h-.349)/.04)
      depth+=strength*ripple*(c>0?.005*pad-.0033*centre-.0034*groove*pad+.0028*bell((u-.71)/.24):.003*backLine)
      const i=m.vertex(chest,flank,-h,depth,skin)
      if(fit.female)paintFashion(r,i,skin,.958+.036*lean*ripple*(c>0?plane+ribs:-backLine),true)
      m.blend.push([i,waist.slot,(h-.245)/.155])
      if(j)faces.push(i-1,i,prev+j-1,i,prev+j,prev+j-1)
      if(j===16&&h===.352)navel=i
    }
    m.panelSeams.push([row,row+32])
    prev=row
  }
  if(fit.female)abdomen(r,navel,waist)
  return prev
}

// Recess the navel into the exposed waist. Split only the six incident
// triangles, interpolating their actual weights so the dimple stays
// attached when the pelvis turns away from the chest.
function abdomen(r,center,waist){
  const {body:m,chest,look}=r,{faces,xyz}=m
  const n=faces.length,c=center*3
  const border=new Map(),tone=color(look.skin)
  const weight=y=>{
    const v=max(0,min(1,(-y-.245)/.155))
    return v
  }
  function edge(j){
    if(border.has(j))return border.get(j)
    const d=3*j,x=xyz[d]-xyz[c],y=xyz[d+1]-xyz[c+1]
    const t=.0085/hypot(1.38*x,y)
    const h=xyz[c+1]+t*y
    const v=m.vertex(chest,t*x,h,xyz[c+2]+t*(xyz[d+2]-xyz[c+2])+.0007,tone)
    paintFashion(r,v,tone,y>0?.88:1.01,true)
    m.blend.push([v,waist.slot,weight(h)])
    border.set(j,v)
    return v
  }
  for(let j=0;j<n;j+=3){
    const k=faces[j]===center?0:faces[j+1]===center?1:faces[j+2]===center?2:-1
    if(k<0)continue
    const a=faces[j+(k+1)%3],b=faces[j+(k+2)%3],u=edge(a),v=edge(b)
    faces[j]=center;faces[j+1]=u;faces[j+2]=v
    faces.push(u,a,b,u,b,v)
  }
  xyz[c+2]-=.0025
  paintFashion(r,center,tone,.54,true)
}
