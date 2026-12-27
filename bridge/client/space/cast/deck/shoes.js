import {color,shade,mix,tau} from './geometry.js'

const {sin,cos,abs,min,max,sign}=Math
const round=(v,p)=>sign(v)*abs(v)**p

// Transverse sections through the last shape the waist, the ball of
// the foot and the heel seat independently. Both shoes
// still roll around the same two contact points used in runLeg().
export function shoe(r,leg,style){
  if(r.look.cocktail)return fittedShoe(r,leg)
  const {body:m,look:l,fit:{female}}=r
  const {end:f,side:s}=leg
  const {skirt,evening,formal,casual,jacket,osari,fabric}=style
  const runner=casual||jacket
  const size=female?.81:.895
  f.scale.set(size,1,size)
  const sole=shade(l.ink,.55)
  const leather=skirt?mix(l.cloth,l.ink,evening?.35:.55):
    runner?color(l.shoe):mix(l.shoe,l.second,.18)
  const lining=skirt?fabric:leather
  const metal=color(osari?l.trim:l.metal)
  const edge=runner?mix(l.light,l.shoe,.27):mix(leather,metal,evening?.64:.38)
  const contrast=runner?mix(l.cloth,l.second,.1):mix(leather,l.trim,.12)
  const soleHeight=runner?.019:skirt?.006:.01
  const lift=evening?.061:skirt?.031:runner?0:formal?.021:.017
  // Depth along the foot, half width, height of the vamp, lift beneath
  // the arch. The first and last sections end at the support points.
  const shape=[
    [-.0914,0,-.027,1],[-.082,.037,-.007,1],
    [-.059,.054,.013,1],[-.026,.055,.026,1],
    [.002,.052,.034,.87],[.038,.049,.026,.43],
    [.066,.055,.008,.065],[.092,.061,-.015,0],
    [.114,.062,-.029,0],[.134,.055,-.037,0],
    [.157,.043,-.046,0],[.174,.025,-.059,0],[.1834,0,-.072,0]]
  const last=shape.map(([z,w,h,u],k)=>{
    const taper=evening?(k>7?1-.057*(k-7):.94):skirt?.975:runner?1.085:1.035
    const width=taper*w+(k===10||k===11?(runner?.011:!skirt?.005:0):0)
    const x=-s*.008*max(0,min(1,(z-.069)*11))
    const low=-.087+lift*u
    const rise=runner?.014:skirt?-.004:.008
    const top=h+lift*(k===0?.67:k===1?.39:k===2?.16:0)+rise+(k<5&&!skirt?.013:0)
    return {z,width,x,low,top}
  })
  const start=m.xyz.length/3
  for(let k=0;k<last.length;k++){
    const {z,width,x,low,top}=last[k]
    const shoulder=min(low+soleHeight,top-.004)
    const rim=skirt||runner?edge:contrast
    const shell=skirt&&k>2&&k<9?lining:leather
    const stripe=runner&&(k===3||k===4||osari&&k===9)
    const side=stripe?contrast:leather
    const arch=1-(evening?.26:skirt?.16:runner?0:.114)*max(0,1-abs(4.6-k)/2.5)
    const gain=runner?1:k===9?.7:k===10?1.4:1
    const panel=skirt&&k>=3&&k<=7?lining:side
    const row=[
      [-.91,low,sole,.55],[.91,low,sole,.55],
      [1,low+soleHeight*.21,runner?edge:sole,.8],
      [1,shoulder,rim,1.04],
      [.99,shoulder+.002,side,.88],
      [.93,shoulder+(top-shoulder)*.53,panel,1],
      [.65,shoulder+(top-shoulder)*.88,shell,1.08],
      [0,top,shell,1.13],
      [-.65,shoulder+(top-shoulder)*.88,shell,1.08],
      [-.93,shoulder+(top-shoulder)*.53,panel,1],
      [-.99,shoulder+.002,side,.88],
      [-1,shoulder,rim,1.04],
      [-1,low+soleHeight*.21,runner?edge:sole,.8]]
    for(const [u,y,c,g] of row)m.vertex(f,x+u*width*(abs(u)>.98?arch:1),y,z,c,g*gain)
  }
  const n=13,end=start+n*(last.length-1)
  // The two sides meet at a narrow vertical seam, sharing the tip
  // vertices. This closes the sole without a flat plug on either end.
  const base=m.faces.length
  m.strip(start,n,last.length)
  for(let i=base;i<m.faces.length;i++){
    const a=m.faces[i],offset=a>=end?end:start
    const j=a-offset
    if(j===0)m.faces[i]=offset+1
    else if(j>=8&&j<n)m.faces[i]=offset+n+1-j
  }
  // The heel has a separate rubber tip and a broader leather cup.
  if(!runner){
    const heel=evening?.010:skirt?.034:.048
    const rows=[[-.087,heel,evening?.013:skirt?.025:.038,sole],
      [-.082,heel+.001,evening?.014:skirt?.026:.038,sole],
      [-.079,heel,evening?.014:skirt?.026:.038,evening?edge:leather],
      [-.087+.64*lift,evening?.013:skirt?.035:.048,evening?.018:skirt?.031:.039,leather],
      [-.083+lift,.046,.035,leather]]
    const a=m.xyz.length/3
    for(const [y,w,d,ink] of rows)for(let j=0;j<6;j++){
      const t=j*tau/6
      m.vertex(f,w*round(sin(t),.64),y,d-.0914+d*round(cos(t),.64)+(evening&&y>-.078?.008:0),ink,.96+.11*cos(t))
    }
    m.strip(a,6,rows.length)
    for(let j=1;j<5;j++)m.faces.push(a,a+j+1,a+j,a+24,a+24+j,a+25+j)
  }

  // Sew across the actual vamp. Sample the same triangles as the upper
  // so even a diagonal strap follows the crown, then turns into the welt.
  function band(path,width,dye,x=3){
    const i=m.xyz.length/3
    for(let j=-x;j<=x;j++){
      for(let q=-1;q<=1;q+=2){
        const k=path(j/x)+q*width,row=Math.floor(k)
        const p=(start+n*row+7+j*s)*3
        const at=c=>m.xyz[p+c]+(k-row)*(m.xyz[p+c+3*n]-m.xyz[p+c])
        const trim=abs(j)===x
        m.vertex(f,at(0)-s*sign(j)*(trim?.0004:.0035),at(1)+(trim?0:.003),at(2)+.001,dye,j===0?1.23:.98)
      }
    }
    m.strip(i,2,2*x+1,false)
  }
  if(runner){
    const lace=color(l.light)
    for(let j=0;j<4;j++){
      const k=5.49+.68*j
      band(t=>k-.25*t,.085,lace,2)
      band(t=>k+.25*t,.085,lace,2)
    }
    band(t=>4.78+1.7*t*t,.23,contrast)
    band(t=>4.31+1.58*t*t,.089,osari?metal:color(l.light))
  }else if(skirt){
    band(t=>osari?7.3+1.01*t-.73*t*t:6.8+1.44*t,.284,evening?metal:edge)
    if(evening||osari)band(t=>osari?6.93-1.32*t+.62*t*t:6.9-1.39*t,.214,osari?color(l.metal):edge)
    const a=m.xyz.length/3
    // Follow the ankle in section. Keep the inner bevel tucked into
    // the hose while the top of the strap rolls above the flexion line.
    for(const [y,d,g] of [[.027,-.002,.57],[.029,.002,1.14],[.04,.002,.96],[.042,-.002,.69]]){
      for(let j=0;j<12;j++){
        const t=j*tau/12,u=sin(t),z=cos(t)
        const dy=y+(osari?.009*s*u:0)
        const radius=.038+.005*max(0,min(1,(dy-.032)/.011))
        m.vertex(leg.lower,(radius+d)*u,dy-leg.B,((z<0?.046:.048)+d)*z,metal,g*(1+.14*z))
      }
    }
    m.strip(a,12,4)
    if(!osari){
      // The folded tongue turns into a small buckle on the outer ankle.
      const k=.044*s
      m.plate(leg.lower,leather,[[k,.023-leg.B,-.009],[k,.045-leg.B,-.009],
        [k,.045-leg.B,.015],[k,.023-leg.B,.015]],.003)
      m.plate(leg.lower,metal,[[k*1.04,.028-leg.B,-.006],[k*1.04,.04-leg.B,-.006],
        [k*1.04,.04-leg.B,.012],[k*1.04,.028-leg.B,.012]],.002)
    }else{
      // A swept shell clasp, matching the cut of the tidal sash.
      const finish=color(l.metal)
      m.plate(leg.lower,finish,[[s*.035,.039-leg.B,-.043],[s*.046,.065-leg.B,-.036],
        [s*.043,.057-leg.B,-.005],[s*.039,.033-leg.B,.027],[s*.035,.027-leg.B,.005]])
      const gem=m.xyz.length/3
      for(let j=0;j<8;j++){
        const t=j*tau/8
        m.vertex(leg.lower,.042*s,.039+.009*cos(t)-leg.B,.009+.008*sin(t),metal,1+.36*cos(t))
      }
      const p=m.vertex(leg.lower,.05*s,.039-leg.B,.009,metal,1.65)
      for(let j=0;j<8;j++)m.faces.push(p,gem+j,gem+(j+1)%8)
    }
  }else{
    band(t=>6.22-.29*t,.39,formal?leather:contrast)
    band(t=>6.7-.29*t,.118,metal,2)
    band(t=>8.53+.23*t*t,.072,formal?contrast:shade(leather,.59))
  }

  // A side panel swept from the counter down to the outer ball.
  // Taper the second fold back into the first on the Osari cut.
  if(!skirt){
    const rows=osari?[[1,.59,0],[2,.56,.12],[3,.46,.15],[4,.35,.125],[5,.27,.105],[6,.25,.073],[7,.34,.038],[8,.43,0]]:
      [[1,.43,0],[2,.42,.12],[3,.39,.12],[4,.35,.11],[5,.24,.06],[6,.13,0]]
    const a=m.xyz.length/3
    for(const [k,h,w] of rows){
      const {low,top,z}=last[k]
      for(const j of [-1,0,1]){
        const v=h+w*j
        const y=low+soleHeight+(top-low-soleHeight)*v
        const pick=osari?(j===0?metal:contrast):runner?contrast:shade(leather,j===0?.63:1)
        const u=v>.53?2:3
        const p=3*(start+n*k+7-s*u),q=p+3*s
        const t=(y-m.xyz[p+1])/(m.xyz[q+1]-m.xyz[p+1])
        const x=m.xyz[p]+(m.xyz[q]-m.xyz[p])*t
        m.vertex(f,x+s*(w===0?-.0002:j===0?.0038:.0016),y,z,pick,j===0?1.17:.85)
      }
    }
    m.strip(a,3,rows.length,false)
  }
}

// A rising sole and a low-cut vamp. The upper folds back into the
// opening and meets the exposed foot at a second, coincident UV edge.
function fittedShoe(r,leg){
  const {body:m,look:l,fit:{female}}=r
  const {end:f,side:s,ankle}=leg
  const {w,total}=m.atlas
  const study=l.study
  const leather=color(study?l.shoe:l.cloth),ink=color(study?l.trim:l.second),rubber=shade(l.ink,.59)
  const elastic=study&&mix(l.shoe,l.trim,.19)
  const flash=mix(l.cloth,l.light,.093)
  const skin=color(l.skin)
  const size=female?.855:.916
  f.scale.set(size,1,size)
  // Outside sole, upper edge and opening, front to back. The two sides
  // turn inward towards the big toe instead of coming to a central point.
  // The soft training shoe shares the opening and its welded instep
  // with the pump. Its flat rubber sole meets both gait pivots.
  const plan=study?[
    [0,.1834,-.087,-.058,0,.063,-.019],
    [.029,.174,-.087,-.053,.022,.061,-.019],
    [.047,.15,-.087,-.048,.033,.052,-.022],
    [.058,.122,-.087,-.047,.039,.039,-.026],
    [.061,.094,-.087,-.047,.042,.026,-.032],
    [.056,.058,-.087,-.049,.043,.008,-.034],
    [.048,.019,-.082,-.045,.042,-.013,-.031],
    [.045,-.019,-.085,-.039,.041,-.031,-.023],
    [.046,-.052,-.087,-.031,.036,-.049,-.012],
    [.034,-.078,-.087,-.023,.022,-.063,-.006],
    [0,-.0914,-.087,-.014,0,-.071,-.002]
  ]:[
    [0,.1834,-.087,-.066,0,.097,-.019],
    [.026,.172,-.087,-.061,.024,.09,-.021],
    [.045,.15,-.087,-.055,.038,.081,-.026],
    [.057,.12,-.087,-.051,.046,.063,-.033],
    [.059,.094,-.087,-.051,.045,.047,-.034],
    [.051,.062,-.074,-.046,.041,.027,-.021],
    [.044,.025,-.044,-.023,.039,.003,-.005],
    [.043,-.015,-.017,.003,.041,-.018,.015],
    [.048,-.047,-.009,.01,.037,-.045,.014],
    [.036,-.074,-.009,.013,.025,-.059,.019],
    [0,-.086,-.009,.016,0,-.069,.021]]
  const start=m.xyz.length/3,n=20
  const rim=[],ball=[]
  const toe=z=>-s*.008*max(0,min(1,(z-.071)*11))
  const sections=plan.map(([x,z,y,h,rx,rz,ry])=>[
      [.92*x,y,z,rubber,.82],[x,y+.004,z,ink,.84],
      [x,y+.009,z,leather,.92],[.995*x,h-.005,z+.042*(rz-z),leather,1.11],
      [.91*x,h+.004,z+.23*(rz-z),leather,1.2],[rx+.002*(x>0),ry,rz,leather,1.13],
      [rx,ry-.002,rz,study?elastic:ink,.83]])
  for(let row=0;row<7;row++)for(let j=0;j<n;j++){
    const k=j<=10?j:n-j,side=j<=10?1:-1
    const [xx,yy,zz,c,g]=sections[k][row]
    const i=m.vertex(f,side*xx+toe(zz),yy,zz,c,g)
    if(row===6)rim.push(i)
  }
  m.strip(start,n,7)
  for(let k=0;k<10;k++){
    const a=start+k,b=start+(n-k)%n,c=a+1,d=start+n-k-1
    if(k)m.faces.push(a,b,c)
    if(k<9)m.faces.push(c,b,d)
  }
  // Connect the opening to the ankle ring. The narrow rear cup wraps
  // around the heel, the front extends along the arch of the foot.
  // Use pelvis coordinates for the entire exposed foot so the normals
  // share a frame with the shin before the skinned mesh is posed.
  for(let k=0;k<2;k++)for(let j=0;j<n;j++){
    const p=3*rim[j],u=j*tau/n
    const x=m.xyz[p],y=m.xyz[p+1],z=m.xyz[p+2]
    const near=max(0,cos(u))
    const px=k?.53*size*x+.019*sin(u):size*x
    const py=k?.41*y+(study?.011:.016)-.001*near:y
    const pz=k?.54*size*z+.018*cos(u):size*z
    const i=m.vertex(leg.instep,px+leg.upper.position.x,py-leg.A-leg.B,pz,skin,k?1.18:1.08)
    m.uv[i]=[(w+202+178*sin(u))/total,.876+.034*cos(u)]
    if(k)ball.push(i)
  }
  m.strip(rim[0]+n,n,2)
  let i=0,j=0
  const above=k=>ankle[(18+s*k)%16]
  while(i<n||j<16){
    const a=ball[i%n],b=above(j)
    if((i+1)*16<=(j+1)*n)m.faces.push(a,ball[++i%n],b)
    else m.faces.push(a,above(++j),b)
  }
  if(study){
    // Follow the instep with a narrow stretch panel. Its edges share
    // the interpolation of the underlying leather and skin.
    for(const dir of [-1,1]){
      const a=m.xyz.length/3
      for(let k=-5;k<=5;k++)for(const side of [-1,1]){
        const j=(k+n)%n
        const t=(.54+.283*sin(.49*k)*dir+.11*side)*min(1,(5-abs(k))*.55)
        const p=3*(ball[j]-n),q=3*ball[j]
        const at=c=>m.xyz[p+c]*(1-t)+m.xyz[q+c]*t
        const height=abs(k)===5?-.0008:dir>0?.0018:.0011
        m.vertex(leg.instep,at(0)+sin(k*.31)*height,at(1)+height,at(2)+height*.39-.003*side*abs(k*.2),elastic,dir>0?1.42:1.14)
      }
      m.strip(a,2,11,false)
    }
    delete leg.ankle
    delete leg.ankleRadius
    delete leg.strap
    return
  }
  // Slim heel with a rubber tip, curved shank and flared seat under
  // the counter. Its back point is the heel plant used by stride.js.
  const heel=[
    [-.087,.007,.009,-.0824,rubber],[-.081,.007,.009,-.0824,rubber],
    [-.079,.007,.009,-.0824,ink],[-.045,.008,.011,-.077,leather],
    [-.024,.015,.019,-.064,leather],[-.014,.027,.028,-.055,leather],
    [-.007,.039,.035,-.049,leather]]
  const base=m.xyz.length/3
  for(const [y,rx,rz,z,dye] of heel)for(let k=0;k<8;k++){
    const u=k*tau/8
    m.vertex(f,rx*round(sin(u),.83),y,z+rz*round(cos(u),.86),dye,.91+.23*cos(3*u))
  }
  m.strip(base,8,heel.length)
  for(let k=1;k<7;k++)m.faces.push(base,base+k+1,base+k,base+48,base+48+k,base+49+k)
  // A slim silk ankle strap with a folded edge and a riveted clasp.
  const band=m.xyz.length/3
  const radius=leg.ankleRadius
  for(const [y,border,dyed] of [[.043,0,ink],[.044,.003,leather],
    [.057,.003,leather],[.059,.002,flash],[.059,0,ink]])for(let j=0;j<16;j++){
    const a=tau*j/16,c=cos(a),u=sin(a)
    m.vertex(leg.lower,(radius+border)*u,-leg.B+y-.001*c,
      ((c>0?.031:.035)+border)*c,dyed,1+.12*c)
  }
  m.strip(band,16,5)
  const mount=m.xyz.length/3
  for(const [dx,y,z] of [[.003,-.011,0],[.003,0,-.009],[.003,.011,0],[.003,0,.009],
    [.007,0,0]])m.vertex(leg.lower,s*(radius+dx),.051-leg.B+y,z,color(l.metal),1.14)
  for(let i=0;i<4;i++)m.faces.push(mount+4,mount+i,mount+(i+1)%4)
  // Diagonal stays pull the heel cup into the band on a pointed foot.
  for(const side of [-1,1]){
    const link=m.xyz.length/3
    for(const k of [0,1,2]){
      const t=k*.5
      for(const i of [-1,1]){
        const x=side*((.038-.002*i)*(1-t)+(radius+.002)*t+.001*sin(t*Math.PI))
        const y=(.004+.005*i)*(1-t)+.054*t
        const z=(-.026-.012*i)*(1-t)+(-.006-.008*i)*t
        const p=m.vertex(leg.instep,x+leg.upper.position.x,y-leg.A-leg.B,z,leather,1.42)
        m.blend.push([p,leg.strap.slot,t])
      }
    }
    m.strip(link,2,3,false)
  }
  delete leg.ankle
  delete leg.ankleRadius
  delete leg.strap
}
