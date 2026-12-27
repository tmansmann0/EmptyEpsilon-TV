import {applique} from './applique.js'
import {color,mix,shade,tau} from './geometry.js'
const {sin,cos,abs,max,sign}=Math
const rounded=(x,p)=>sign(x)*abs(x)**p
const lerp=(a,b,t)=>a+t*(b-a)

// A hard quarter, textile wraps and a compressed rubber sole. Keep each
// patch in one part of the atlas, sharing positions at fabric changes.
function palette(r){
  const sea=r.fit.osari,guard=r.post==='tide'
  const {cloth,second,accent,a}=r
  const ink=color('#121a25')
  const trim=color(guard?'#e7af67':a.trim)
  return {
    sea,ink,trim,
    cord:color(guard?'#65d6cb':accent),
    rubber:mix(ink,second,.079),leather:mix('#263341',second,.15),
    vamp:mix('#394856',second,.2),wrap:mix(second,cloth,.36),
    fold:mix(second,ink,.59),welt:mix(trim,ink,.14),
    buckle:mix('#bac9ce',trim,guard?.67:.17)
  }
}

// A pair of die-cut keepers that tighten against the forward face.
function catchPlate(m,joint,s,y,z,w,h,d){
  const {ink,trim,buckle,sea,cord}=d
  const first=m.xyz.length/3
  const ankle=h<.014,lip=ankle?.12:sea?.73:.145
  const outline=[[-1,-1],[1,-1+lip],[1,1],[-1,1-lip]]
  for(const [k,t,c]of [[1.09,-.006,ink],[1,.004,buckle],[.76,.005,ink]]){
    for(const [a,b]of outline){
      const i=m.vertex(joint,s*a*w*k,y+h*b*k+.002*a,z+t,c)
      m.uv[i]=[1-20/m.atlas.total,.20]
    }
  }
  m.strip(first,4,3)
  m.faces.push(first+8,first+9,first+11,first+9,first+10,first+11)
  const pin=m.xyz.length/3
  const tongue=ankle?[[-.68,-.19],[.71,-.19],[.71,.19],[-.68,.19]]:
    sea?[[-.59,0],[0,-.57],[.61,.13],[0,.47]]:[[-1.09,-.19],[.23,-.19],[.23,.19],[-1.09,.19]]
  for(const [u,v] of tongue){
    const i=m.vertex(joint,s*u*w,y+h*v+.002*u,z+.006,ankle?buckle:sea?cord:trim)
    m.uv[i]=[1-20/m.atlas.total,.81]
  }
  m.faces.push(pin,pin+1,pin+2,pin,pin+2,pin+3)
}

// Wound facing with the turn-under at the back. The diagonal goes up
// towards the outside of the boot. All stations pivot on the shin.
function gaiter(r,leg,calf,d,ankle){
  const {body:m}=r,{lower:l,side:s}=leg
  const {w,total}=m.atlas
  const {sea,ink,rubber,wrap,leather,trim,fold,cord}=d
  const top=calf+(sea?.008:.006),n=10
  const path=[
    [-.403,.051,.059,0,0,leather,.8],
    [-.376,.052,.058,-.004,0,leather,.95],
    [-.341,.048,.055,-.003,.14,leather,1.13],
    [-.282,calf-.003,.068,-.006,.57,fold,.73],
    [-.270,calf+.002,.073,-.006,.58,wrap,1.31],
    [-.213,calf+.007,.082,-.005,.87,wrap,.86],
    [-.174,top+.007,.088,-.003,.88,wrap,.86],
    [-.119,top+.006,.087,0,.63,fold,.81],
    [-.101,top+.006,.085,0,.61,wrap,1.09],
    [-.066,top+.003,.078,0,.56,wrap,1.19],
    [-.064,top-.011,.06,0,.56,ink,.54]]
  function point(j,row){
    const t=tau*(j+.5)/n,[y,rx,rz,z,g]=path[row]
    const u=sin(t),v=cos(t)
    const bias=(sea?.04:.022)*u*s-.026*max(0,v)**4+.017*max(0,-v)
    return [rx*rounded(u,.91),y+g*bias,rz*rounded(v,.86)+z]
  }
  const start=m.xyz.length/3
  for(let k=0;k<path.length;k++)for(let j=0;j<n;j++){
    const gain=path[k][6]*(j===4||j===5?.66:j===1||j===8?1.14:1)
    const p=point(j,k)
    const i=m.vertex(l,...p,path[k][5],1.49*gain)
    if(!k)m.blend.push([i,leg.instep.slot,.61])
    m.uv[i]=[(w+431+abs(j-4.5)*92)/total,.08+(p[1]+.49)*1.66]
  }
  m.strip(start,n,path.length)
  // Lift a single pair of rows into a separate material, without
  // increasing the number of faces in the tube.
  function band(k,c,g,finish){
    const strip=m.faces.length-(path.length-1-k)*n*6
    const offset=m.xyz.length/3-start-n*k
    for(let t=0;t<2*n;t++){
      const h=m.vertex(l,...point(t%n,k+Math.floor(t/n)),c,t<n?g*.81:g)
      m.uv[h]=[1-20/total,finish]
    }
    for(let q=0;q<n*6;q++)m.faces[strip+q]+=offset
  }
  band(7,sea?trim:cord,1.07,.71)
  band(5,fold,.81,.52)
  band(1,rubber,1.19,.54)
  const a=point(0,5),c=point(-1,6)
  catchPlate(m,l,s,.5*(a[1]+c[1]),.5*(a[2]+c[2])+.001,.025,.017,d)
  catchPlate(m,l,s,-.359,.052,.018,.011,d)

  // The ankle pivots where the foot meets the calf. Bind both sides
  // of the fold in pelvis coordinates for the existing instep driver.
  const x=leg.upper.position.x,v=m.xyz
  for(let i=start;i<v.length/3;i++){
    m.joints[4*i]=leg.tibia.slot
    v[3*i]+=x;v[3*i+1]-=leg.A
  }
  const lower=v.length/3
  for(let j=0;j<12;j++){
    const a=3*(ankle+j),q=leg.end.scale.x
    const i=m.vertex(leg.instep,x+v[a]*q,v[a+1]-leg.A-leg.B,v[a+2]*q,leather)
    m.uv[i]=[1-20/total,.50]
    ;(m.panelSeams??=[]).push([i,ankle+j])
  }
  let i=0,j=0
  while(i<12||j<n){
    const a=lower+i%12,b=start+j%n
    if((i+1)*n<(j+1)*12)m.faces.push(a,lower+(++i)%12,b)
    else m.faces.push(a,start+(++j)%n,b)
  }
}

function sole(m,f,start,d){
  // Exact twelve-point contact polygon from the old last. Cut five
  // shallow chevrons across the footprint. Only the inner lugs rise.
  const first=m.xyz.length/3
  const rows=[0,.5,1,1.5,2,2.5,3,3.5,4,4.5,5]
  for(let k=0;k<rows.length;k++){
    const j=Math.floor(rows[k]),a=3*(start+j),v=m.xyz
    const x=lerp(v[a],v[a+3],rows[k]-j),z=lerp(v[a+2],v[a+5],rows[k]-j)
    for(const u of [1,0,-1]){
      const center=!u&&k>0&&k<rows.length-1
      const i=m.vertex(f,u*x,-.087+(center&&k%2?.002:0),z+(center?.009:0),k%2?d.ink:d.leather,.84)
      m.uv[i]=[1-20/m.atlas.total,.50]
    }
  }
  m.strip(first,3,rows.length,false)
}

function foot(r,leg,d){
  const {body:m}=r,{end:f}=leg
  const {ink,rubber,vamp,leather,fold,welt}=d
  const start=m.xyz.length/3
  const path=[[-.087,.071,.14,0,.046],[-.072,.073,.14,0,.046],[-.066,.074,.14,0,.046],
    [-.032,.071,.13,0,.046],[-.008,.067,.107,0,.032],[.017,.061,.072,0,.006]]
  const base=m.faces.length
  m.loft(f,ink,path,12,.55)
  for(let k=0;k<path.length;k++)for(let j=0;j<12;j++){
    const i=start+12*k+j,t=cos(tau*(j+.5)/12)
    const g=k===2?.84:k===3?.98:k===4?.82:.94
    shade(k<2?ink:t<-.33?rubber:leather,g).toArray(m.rgb,3*i)
    m.uv[i]=[1-20/m.atlas.total,.52]
    if(k===3&&t<0)m.xyz[3*i+1]-=.008*t
    if(k===4&&t>0)m.xyz[3*i+1]-=.013*t
    if(k>=2&&k<=3&&abs(t)<.48)m.xyz[3*i]*=.92
  }
  // Separate the worn welt and polished toe box along the underlying
  // mesh edges. Both meet the sole without adding a second hard shell.
  function facing(k,lo,count,c,finish,gain,edge){
    const first=m.xyz.length/3
    for(let i=0;i<2;i++)for(let j=0;j<=count;j++){
      const point=3*(start+(k+i)*12+(lo+j)%12),v=m.xyz
      const a=m.vertex(f,v[point],v[point+1],v[point+2],c,(i?.97:.67)*gain)
      m.uv[a]=[1-20/m.atlas.total,finish]
      if(edge&&!i)m.panelSeams.push([edge+j,a])
    }
    for(let j=0;j<count;j++){
      const a=first+j,b=a+count+1
      const id=base+6*(k*12+(lo+j)%12)
      m.faces[id]=a;m.faces[id+1]=a+1;m.faces[id+2]=b
      m.faces[id+3]=a+1;m.faces[id+4]=b+1;m.faces[id+5]=b
    }
    return first+count+1
  }
  facing(1,0,12,welt,.51,.59)
  const toe=facing(2,10,3,vamp,.54,.8)
  facing(3,10,3,vamp,.54,1.08,toe)
  const heel=facing(2,4,3,fold,.52,.81)
  facing(3,4,3,fold,.52,1.08,heel)
  // Reinforce the crease over the instep with a narrower cut of
  // the same leather. At the sides the ends disappear into the welt.
  const strap=m.xyz.length/3
  for(const t of [.38,.76])for(let j=9;j<=14;j++){
    const a=3*(start+48+j%12),v=m.xyz
    const at=k=>lerp(v[a+k],v[a+k+36],t)
    const h=j===9||j===14?-.003:.002
    const i=m.vertex(f,at(0),at(1)+h,at(2)+h,ink,t<.5?.88:1.19)
    m.uv[i]=[1-20/m.atlas.total,.53]
  }
  m.strip(strap,6,2,false)
  sole(m,f,start,d)
  return start+60
}

// The visor's ten-point rim is the innermost rail in the Blender
// pattern. Sew it to the pants along the full rectangular knee patch.
// The flexible backing shares every position and weight at its hem.
function visor(r,leg,cut,d){
  const {body:m,fit:{build}}=r,{upper,kneecap,A,side:s}=leg
  const {socket}=cut
  const rim=m.xyz.length/3,depth=.006*build.weight+.005*build.thigh
  const x0=upper.position.x
  applique(r,kneecap,'visor',x0,-A,.077+depth,.94)
  for(let i=3*rim;i<m.xyz.length;i+=3){
    m.xyz[i+1]=lerp(-A,m.xyz[i+1],.94)
    if(i<3*(rim+10)){
      // On each side pull the shell into a shallow continuous dome.
      // The inset hides the underside as the leg extends.
      const x=m.xyz[i]-x0
      m.xyz[i]=x0+x*1.024
      m.xyz[i+2]+=.008*(1-(x/.055)**2)
    }
  }
  const hem=[],n=socket.length-1
  function stitch(row,j){
    hem.push(socket[row][(18+s*j)%16])
  }
  for(let j=-4;j<4;j++)stitch(0,j)
  for(let k=0;k<n;k++)stitch(k,4)
  for(let j=4;j>-4;j--)stitch(n,j)
  for(let k=n;k>0;k--)stitch(k,-4)
  // Cap and rear seam compress independently on the inside of a bend.
  const seams=[0,2,4,6,8,8+n-3,10+n,12+n,14+n,19+n,hem.length]
  // Roll the fitted rim over a padded flange. Its lower corners
  // compress with the calf, while its crown follows the quadriceps.
  const fold=[],v=m.xyz
  for(let j=0;j<10;j++){
    const start=seams[j],end=seams[j+1]
    const a=3*(rim+j),b=3*(rim+(j+1)%10)
    for(let k=start;k<end;k++){
      const w=(k-start)/(end-start)
      const p=3*hem[k]
      const at=axis=>lerp(v[p+axis],lerp(v[a+axis],v[b+axis],w),.59)
      const x=at(0)-x0
      const z=at(2)+.007
      const i=m.vertex(kneecap,x0+x*1.065,at(1),z,d.fold,.89)
      m.uv[i]=[1-20/m.atlas.total,.53]
      fold.push(i)
    }
  }
  for(let k=0;k<hem.length;k++){
    const next=(k+1)%hem.length
    m.faces.push(hem[k],fold[k],hem[next])
    m.faces.push(hem[next],fold[k],fold[next])
  }
  for(let j=0;j<10;j++){
    const start=seams[j],end=seams[j+1],mid=Math.floor((start+end)/2)
    const a=rim+j,b=rim+(j+1)%10
    for(let k=start;k<end;k++)m.faces.push(fold[k],k<mid?a:b,fold[(k+1)%fold.length])
    m.faces.push(fold[mid],a,b)
  }
}

export function serviceBoot(r,leg,cut){
  const d=palette(r)
  visor(r,leg,cut,d)
  const ankle=foot(r,leg,d)
  gaiter(r,leg,cut.calf,d,ankle)
}
