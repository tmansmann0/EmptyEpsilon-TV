import {cocktail} from './cocktail.js'
import {Vector3} from 'three'
import {neckline} from './neckline.js'
import {color,mix,sides,tau} from './geometry.js'
import {paintFashion} from './wardrobe.js'

const {sin,cos,abs,min,max,hypot,exp}=Math
const lerp=(a,b,t)=>a+t*(b-a)

// Rows of a turned edge are specified in the flat pattern. Project each
// row onto the underlying fabric before moving the torso into its final fit.
function tailor(r){
  const {body:m,chest}=r
  function pin(x,y,out,dye,gain=1,back=false){
    const z=back?-m.jacketDepth(x,-y,Math.PI):m.jacketDepth(x,y)
    const height=out*.68*max(0,min(1,(y-.001)/.03))
    const i=m.vertex(chest,x,y+height,z+(back?-out:out),color(dye))
    m.pin(i)
    paintFashion(r,i,dye,gain)
    return i
  }
  function strip(rows,section,back=false){
    const first=m.xyz.length/3
    for(const [x,y,u,v,h=0] of rows)for(const [t,d,c,g] of section)
      pin(lerp(x,u,t),lerp(y,v,t),d+h,c,g,back)
    m.strip(first,section.length,rows.length,false)
  }
  function face(rows,dye,rise=.009,back=false){
    strip(rows,[[0,-.001,dye,.47],[.036,rise,dye,1.14],[.28,rise+.001,dye,1],
      [.68,rise-.001,dye,.89],[.968,rise-.003,dye,.75],[1,-.001,dye,.43]],back)
  }
  function line(path,w,dye,out=.004,back=false){
    const rows=path.map(([x,y],j)=>{
      const a=path[max(j-1,0)],b=path[min(j+1,path.length-1)]
      const dx=b[0]-a[0],dy=b[1]-a[1],s=w*.5/hypot(dx,dy)
      return [x-s*dy,y+s*dx,x+s*dy,y-s*dx]
    })
    strip(rows,[[0,-.001,dye,.57],[.17,out,dye,.86],[.74,out,dye,1.18],[1,-.001,dye,.57]],back)
    const end=m.xyz.length/3
    return [end-2,end-3]
  }
  function stud(x,y,w,dye,out=.005,n=9,sy=1,back=false){
    const first=m.xyz.length/3
    for(const [s,z,g] of [[1,-.001,.46],[1,out,.84],[.72,out+.002,1.32]])
      for(let j=0;j<n;j++){
        const a=tau*j/n
        pin(x+s*w*cos(a),y+s*w*sin(a)*sy,z,dye,g*(1+.18*sin(a)),back)
      }
    m.strip(first,n,3)
    const center=pin(x,y,out+.002,dye,.74,back)
    for(let j=0;j<n;j++)m.faces.push(first+2*n+j,first+2*n+(j+1)%n,center)
  }
  return {strip,face,line,stud}
}

export function humanFashion(r,neck,start){
  const end=r.body.xyz.length/3
  const {look}=r,cut=tailor(r)
  if(look.study)return cocktail(r,start,end)
  switch(look.id){
    case 'suit':case 'formal':return suit(r,cut,start,end)
    case 'jacket':return bomber(r,cut,start,end)
    case 'casual':return casual(r,cut,start,end)
    case 'cocktail':return cocktail(r,start,end)
    case 'dress':case 'evening':return dress(r,cut,neck,start,end)
  }
}

function suit(r,{face,line,stud},start,end){
  const {cloth,second,metal,light,ink,trim,id}=r.look
  const dinner=id==='formal'
  const satin=dinner?second:mix(cloth,light,.052)
  const point=dinner?.197:.243
  const opening=y=>max(.001,(point+y)*.066/point)
  const rows=[.011,.002,-.018,-.036,-.054,-.066,-.098,-.13,-.156,-.182]
  if(!dinner)rows.push(-.208,-.233)
  rows.push(-point)
  // Woven shirt band under a turned collar and lapels.
  sash(r,start,[[16.92,0,satin,.55,-.002],[17,.004,satin,.86,.003],
    [17.67,.005,satin,1.02,.005],[17.74,.007,light,.83,.008],
    [18.7,.006,light,1.03,.009],[19.12,.003,light,.96,.004],[19.4,-.004,second,.57,-.002]],3)
  for(const s of sides){
    const lapel=rows.map(y=>{
      const t=(y+point)/(point+.011),u=opening(y)
      const width=dinner?.077*t**.82*(1-.38*t**6):.066*t**.76+.012
      return [s*max(.0002,u-.004),y,s*(u+width),y-.003]
    })
    if(!dinner){
      lapel[0][2]=s*.09;lapel[1][2]=s*.103
      lapel[2][2]=s*.119
      lapel[3][2]=s*.104;lapel[3][3]=-.033
      lapel[4][2]=s*.139;lapel[4][3]=-.026
    }
    lapel.unshift([s*.047,.027,s*.074,.022,.007],[s*.05,.023,s*(dinner?.105:.088),.018,.009])
    face(lapel,satin,.011)
    // White collar points tuck between the cravat and the revers.
    face([[s*.008,.033,s*.042,.03,.002],[s*.012,.027,s*.059,.023,.007],[s*.011,.023,s*.065,.018,.004],[s*.012,.01,s*.065,-.006],
      [s*.018,-.012,s*.057,-.031],[s*.034,-.066,s*.04,-.055]],light,.014)
    if(dinner){
      face([[s*.009,.012,s*.057,.018,.012],[s*.01,-.014,s*.059,-.007,.012],
        [s*.013,-.023,s*.054,-.046,.008],[s*.015,-.027,s*.047,-.046,.004]],second,.011)
    }
    // Hip pocket flaps.
    face([.071,.086,.105,.121,.137].map(x=>[s*x,-.299-.17*x,s*x,-.319-.17*x]),cloth,.006)
    if(dinner)for(const y of [-.228,-.28,-.332])stud(.051*s,y,.0095,metal,.008)
  }
  if(dinner){
    for(const y of [-.067,-.111,-.154])stud(0,y,.0042,ink,.004,7)
    r.placket=line([[0,-.199],[.043,-.213],[.074,-.228],[.073,-.267],[.071,-.306],
      [.066,-.362],[.064,-.39]],.007,second)
  }else{
    face(rows.slice(2,-1).map(y=>{
      const w=min(opening(y),.009-.068*y)
      return [-w,y,w,y]
    }),trim,.009)
    line([[-.018,-.124],[0,-.12],[.017,-.117]],.006,metal,.013)
    r.placket=line([[0,-.233],[.011,-.267],[.012,-.306],[.016,-.362],[.019,-.39]],.007,second)
    stud(.008,-.265,.011,metal,.008)
  }
  face([[-.019,.026,.019,.026,.005],[-.021,.017,.021,.017,.011],[-.022,.001,.022,.001,.013],
    [-.012,-.026,.012,-.026,.012],[-.01,-.028,.01,-.028,.008]],dinner?second:trim,.013)
  // Folded pocket square and welt.
  face([[.095,-.126,.096,-.113],[.114,-.126,.122,-.096],
    [.126,-.126,.132,-.108],[.147,-.116,.146,-.105]],dinner?trim:light,.01)
  face([.09,.113,.129,.147].map(x=>[x,-.14+.15*x,x,-.153+.15*x]),cloth,.013)
  for(const s of sides){
    line([[s*.096,.027],[s*.096,.014],[s*.094,-.012],[s*.091,-.066],
      [s*.081,-.13],[s*.065,-.182],[s*.058,-.233],[s*.056,-.267],
      [s*.054,-.306],[s*.059,-.362],[s*.061,-.39]],.004,mix(cloth,second,.49),.0025,true)
  }
  neckline(r,start,end,(x,y,z)=>min(z-.002,opening(y)-abs(x),y+point),light)
}

// Knit ribs and waist sashes run round the original rings. Every row
// inherits its own blend into the belt when the person bends at the waist.
function sash(r,start,rows,gap=0){
  const {chest,body:m}=r
  const span=gap?16-gap:32,first=m.xyz.length/3
  for(const base of gap?[0,16+gap]:[0]){
    const side=m.xyz.length/3
    for(const [t,out,dye,g,h=0] of rows){
      const k=Math.floor(t)
      for(let j=base;j<=base+span;j++){
        const a=start+33*k+j,b=a+33
        const p=n=>lerp(m.xyz[3*a+n],m.xyz[3*b+n],t-k)
        const theta=tau*(j%32)/32
        const split=gap&&abs(j-16)===gap
        const x=p(0)-out*sin(theta),y=p(1)+(split?-.002:h)
        const z=p(2)-(split?-.003:out)*cos(theta)
        const i=m.vertex(chest,x,y,z,color(dye))
        paintFashion(r,i,dye,g)
        m.seamPin(i,a,b,t-k)
      }
    }
    m.strip(side,span+1,rows.length,false)
  }
  for(let j=0;j<rows.length;j++){
    const left=first+j*(span+1)
    m.panelSeams.push([left,left+span+(gap?rows.length*(span+1):0)])
  }
}

// Stitch into the same triangles as the yoke. Projecting from a fixed
// chest width misses the top of a narrow shoulder and bridges the socket.
function raglan(r,start,s,dye,front=false,cross=false){
  const {body:m,chest}=r,{xyz}=m
  const first=xyz.length/3
  const steps=cross?11:13
  for(let j=0;j<=steps;j++){
    const t=j/steps,u=cross?5.05*t:3.7+1.35*(1-(1-t)**2)
    const v=cross?10.61+.39*t*t:16.25-5.25*t
    for(const [shift,out,g] of [[-.5,-.0005,.66],[-.28,.0025,.85],[.28,.0027,1.13],[.5,-.0005,.72]]){
      const side=u+(cross?0:.20*shift),turn=max(0,min(1,(v-13.7)/2.6))*1.36
      const col=front?16+s*side:s>0?32-side:side
      const row=v+(cross?.18*shift:0)
      const x=min(31,Math.floor(col)),y=Math.floor(row),a=col-x,b=row-y
      const flip=a+b>1,i=start+33*y+x+(flip?34:0),dir=flip?-1:1
      const p=i+dir,q=i+dir*33,w=flip?1-a:a,h=flip?1-b:b
      const at=k=>(1-w-h)*xyz[3*i+k]+w*xyz[3*p+k]+h*xyz[3*q+k]
      const theta=tau*(col-16)/32,d=out*cos(turn)
      const id=m.vertex(chest,at(0)+d*sin(theta),at(1)+out*sin(turn),at(2)+d*cos(theta),color(dye))
      m.seamPin(id,i,p,w,q,h)
      paintFashion(r,id,dye,g)
    }
  }
  m.strip(first,4,steps+1,false)
}

function bomber(r,{face,line,stud,strip},start,end){
  const {cloth,trim,second,metal,light}=r.look
  const knit=mix(second,cloth,.22),tee=mix(light,trim,.12)
  sash(r,start,[[16.32,0,knit,.45,-.002],[16.53,.005,knit,.85,.005],
    [17.07,.006,knit,1,.007],[17.39,.007,trim,.9,.008],[17.61,.007,knit,1,.01],
    [18.74,.005,knit,1.1,.009],[19.38,.001,knit,.63,-.002]],4)
  sash(r,start,[[.07,.004,knit,.45],[.19,.022,knit,.75],[.54,.024,knit,.95],
    [.66,.023,trim,.86],[.78,.022,knit,.8],[1,.02,knit,.94],[1.54,.015,knit,.9],
    [1.74,.012,knit,.72],[1.82,.002,cloth,.63]])
  const open=y=>max(.012,.074+y*.186)
  for(const s of sides){
    const rows=[.021,.016,.002,-.012,-.036,-.066,-.098,-.13,-.156,-.182,-.208,
      -.233,-.249,-.267,-.306,-.345,-.362,-.39,-.406].map(y=>{
      const x=open(y)-max(0,y)*.5
      return [s*(x-.008),y,s*(x+.018),y]
    })
    strip(rows,[[0,-.001,knit,.49],[.075,.008,knit,.9],[.14,.011,metal,.95],
      [.23,.01,metal,.81],[.26,.009,knit,.79],[.69,.011,cloth,1.02],[1,-.001,cloth,.86]])
    // Slashed, bound pocket openings and curved shoulder seams.
    const pocket=[.062,.073,.085,.099,.111,.124].map(x=>[s*x,-.097-1.92*x])
    line(pocket,.028,knit,.007)
    line(pocket,.004,second,.008)
    raglan(r,start,s,knit,true)
    raglan(r,start,s,knit)
    stud(s*.08,-.049,.006,metal,.006,8)
  }
  face([[-.094,-.086,-.062,-.086],[-.094,-.098,-.061,-.098]],trim,.006)
  face([[.032,-.155,.054,-.155,.007],[.027,-.183,.044,-.183,.008],
    [.031,-.19,.041,-.19,.006]],metal,.009)
  neckline(r,start,end,(x,y,z)=>min(z-.017,open(y)-abs(x)),tee)
}

function casual(r,{strip,line,stud},start,end){
  const {cloth,second,trim,metal,skin}=r.look
  const hem=mix(second,cloth,.57)
  sash(r,start,[[1.02,-.001,hem,.69],[1.28,.005,hem,1],[1.52,.005,hem,.9],
    [1.65,.005,cloth,1.04],[1.78,.004,hem,.97],[1.92,-.001,cloth,.88]])
  // Twice around the nape, then over and under each other at the throat.
  sash(r,start,[[16.29,-.001,second,.51,-.003],[16.46,.005,second,.87,.005],
    [16.9,.011,second,1.05,.011],[17.3,.008,second,.71,.009],
    [17.58,.01,second,.9,.013],[17.91,.011,trim,1.1,.014],
    [18.12,.009,second,.97,.013],[18.78,.007,second,.78,.007],
    [19.39,0,second,.55,-.003]],3)
  for(const s of sides){
    const rows=[[.097,.022,.034,.026],[.094,.005,.019,.001],[.076,-.036,.005,-.029],
      [.051,-.064,-.023,-.049],[.027,-.092,-.05,-.066],[-.017,-.119,-.078,-.088],
      [-.038,-.138,-.092,-.109],[-.05,-.16,-.097,-.139],
      [-.062,-.179,-.101,-.159],[-.072,-.192,-.103,-.179],
      [-.092,-.203,-.109,-.184],[-.11,-.208,-.112,-.203]]
    strip(rows.map(([x,y,u,v],j)=>{
      const drop=s>0?max(0,j-6)*.004:0
      const depth=(s>0?.012:.001)*min(1,(11-j)/4)
      return [s*x,y-drop,s*u,v-drop,depth-(j===11?.019:j===0?.005:0)]
    }),
      [[0,-.002,second,.44],[.07,.008,second,.92],[.135,.011,trim,1.12],[.213,.012,second,.91],
        [.36,.017,second,1.13],[.57,.01,second,.64],[.83,.013,second,1.03],[1,-.002,second,.56]])
    raglan(r,start,s,hem)
    raglan(r,start,s,hem,false,true)
  }
  stud(.062,-.107,.017,metal,.022,12)
  stud(.062,-.107,.011,trim,.025,6)
  neckline(r,start,end,(x,y,z)=>y+.031-12*x*x-.45*(.089-z),skin)
}

// Dress binding wraps over the shoulder and down the back. Project the
// cut's gradient along the surface to keep this narrow trim a fixed width.
function binding(r,opening,dye,w){
  const {body:m,chest}=r,{xyz}=m,cache=new Map()
  function lip(i){
    if(cache.has(i))return cache.get(i)
    const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2]
    const scale=min(1,max(0,(y+.011)*31))
    const v=hypot(x*4,scale,z*8)
    const a=x*4/v,b=scale/v,c=z*8/v
    const dx=opening(x+.001,y,z)-opening(x-.001,y,z)
    const dy=opening(x,y+.001,z)-opening(x,y-.001,z)
    const dz=opening(x,y,z+.001)-opening(x,y,z-.001)
    const d=a*dx+b*dy+c*dz
    const u=dx-d*a,t=dy-d*b,s=dz-d*c
    const k=w/max(1e-6,hypot(u,t,s))
    const first=xyz.length/3
    for(const [j,h,g] of [[-.82,-.001,.52],[-.65,.002,.94],[-.06,.0026,1.19],[.15,-.001,.67]]){
      const p=m.vertex(chest,x+k*j*u+h*a,y+k*j*t+h*b,z+k*j*s+h*c,color(dye))
      paintFashion(r,p,dye,g)
      m.seamPin?.(p,i,i,0)
    }
    cache.set(i,first)
    return first
  }
  return (a,b)=>{
    if(r.look.id==='dress'&&abs(xyz[3*a])>.102&&abs(xyz[3*b])>.102)return
    const p=lip(a),q=lip(b)
    for(let j=0;j<3;j++)m.faces.push(p+j,p+j+1,q+j,p+j+1,q+j+1,q+j)
  }
}

// Trace one loop across the fitted panel, including the diagonals of its
// triangles. The sides of the V meet the nape on the same surface edges.
function necklace(r,start,evening){
  const {body:m,chest,look}=r,{metal}=look
  const point=i=>new Vector3().fromArray(m.xyz,3*(start+i))
  const radius=point(19*33+24).x
  // Half-widths on rows 12–19 in multiples of the fitted neck radius.
  const side=[-.28,.071,.302,.392,.517,.591,.667,.785]
  function field(i){
    const k=Math.floor(i/33)
    const x=abs(m.xyz[3*(start+i)])
    if(abs(i%33-16)>=8)return k===20?-.008:.016
    if(k===20)return min(-.008,x-radius*.89)
    return x-radius*side[k-12]
  }
  function normal(i){
    if(i%33===0)i+=32
    const across=point(i+(i%33===32?-31:1)).sub(point(i-1))
    return across.cross(point(i>=20*33?i:i+33).sub(point(i-33))).normalize()
  }
  const loop=[]
  function edge(a,b){
    const x=field(a),y=field(b)
    if((x>0)===(y>0))return
    const t=x/(x-y),p=point(a).lerp(point(b),t),n=normal(a).lerp(normal(b),t).normalize()
    const k=lerp(Math.floor(a/33),Math.floor(b/33),t)
    const j=lerp(a%33,b%33,t)-16
    loop.push({p,n,order:Math.sign(j)*(k+abs(j)*.04)})
  }
  for(let k=12;k<20;k++)for(let j=0;j<32;j++){
    const a=k*33+j
    edge(a,a+33)
    edge(a,a+1)
    if(k!==19)edge(a+1,a+33)
  }
  loop.sort((a,b)=>a.order-b.order)
  const drop=loop.find(({order})=>order===0)
  // Closely spaced edge crossings would twist the bevel. Keep a station
  // at the pendant itself and at each bend of the chain.
  for(let j=loop.length-1;j>=0;j--){
    const prev=loop[(j+loop.length-1)%loop.length]
    if(loop[j]!==drop&&prev.p.distanceTo(loop[j].p)<.0015)loop.splice(j,1)
  }
  // Take up slack in both directions from the pendant. Let the chain
  // bridge shallow hollows without moving inward through the skin.
  const count=loop.length
  for(let pass=0;pass<4;pass++){
    for(let j=0;j<count;j++){
      const i=pass%2?count-1-j:j
      if(loop[i]===drop)continue
      const {p,n}=loop[i],a=loop[(i+count-1)%count].p,b=loop[(i+1)%count].p
      const u=p.distanceTo(a),v=p.distanceTo(b)
      const shift=a.clone().lerp(b,u/(u+v)).sub(p)
      const height=n.dot(shift)
      shift.addScaledVector(n,min(.00035,max(0,height))-height)
      p.addScaledVector(shift,.7)
    }
  }
  const first=m.xyz.length/3
  function vertex(p,dye,g){
    const i=m.vertex(chest,p.x,p.y,p.z,color(dye))
    paintFashion(r,i,dye,g)
  }
  for(let j=0;j<count;j++){
    const {p,n}=loop[j]
    const axis=loop[(j+1)%count].p.clone().sub(loop[(j+count-1)%count].p)
    const cross=axis.cross(n).normalize()
    vertex(p.clone().addScaledVector(cross,-.002),metal,.78)
    vertex(p.clone().addScaledVector(n,.0029),metal,1.42)
    vertex(p.clone().addScaledVector(cross,.002),metal,.97)
  }
  m.strip(first,3,count,false)
  const last=first+3*(count-1)
  for(let i=0;i<2;i++)m.faces.push(last+i,last+i+1,first+i,last+i+1,first+i+1,first+i)

  // A faceted drop seated on the sternum. Its upper point covers the
  // junction of the chain and the inset follows the slope of the chest.
  const down=point(12*33+16).sub(point(13*33+16)).normalize()
  const out=new Vector3(0,down.z,-down.y)
  const gem=evening?mix(look.second,look.cloth,.56):look.trim
  const base=m.xyz.length/3
  for(const [s,h,dye,g] of [[1,.0003,metal,.72],[1,.0038,metal,1.05],
      [.77,.005,metal,1.4],[.69,.005,gem,1]]){
    for(let j=0;j<8;j++){
      const a=tau*j/8
      const p=drop.p.clone().addScaledVector(down,.0105-.012*s*cos(a)).addScaledVector(out,h)
      p.x-=.008*s*sin(a)*(1-.39*cos(a))
      vertex(p,dye===gem&&j===1?mix(gem,look.light,.55):dye,g*(1+.21*cos(3*a)))
    }
  }
  m.strip(base,8,4)
  const tip=m.xyz.length/3
  vertex(drop.p.clone().addScaledVector(down,.013).addScaledVector(out,.008),gem,1.7)
  for(let j=0;j<8;j++)m.faces.push(base+24+j,base+24+(j+1)%8,tip)
}

function dress(r,{face,line,stud,strip},neck,start,end){
  const {cloth,second,skin,metal,trim,id,light}=r.look
  const evening=id==='evening'
  r.body.satin=evening
  const frame=(r.fit.shoulder-.063*r.fit.sleeve)/.145
  const opening=(x,y,z)=>{
    // Reserve the neck's fitted radius plus room for the chain before
    // sizing the dress to the shoulder width.
    const clearance=min(y+.012,r.body.xyz[3*(start+33*19+24)]+.006-hypot(x,z+.003))
    x/=frame
    // Cut around the moving socket in the plane of the arm. This
    // keeps the side of the breast and the shoulder blade in the dress
    // even if the chest projects farther than the foot of the armhole.
    const oval=.107-hypot((z+.002)/r.fit.sleeve,1.13*(y+.022))
    const inset=abs(x)-.114-.003*min(1,max(0,(y+.065)/.066))
    const arm=max(clearance,(oval+inset-hypot(oval-inset,.041))*.5)
    if(!evening)return max(arm,y+.117-1.43*abs(x)-.46*(.1-z))
    const rise=min(1,max(0,(x-.034)/.056))
    const front=.075+.105*exp(-(((x+.004)/.060)**2))+
      .039*(max(0,-x-.052)/.115)**1.7-.15*rise*rise*(3-2*rise)
    const back=.075-(.96+.27*min(1,max(0,(y+.015)/.035)))*x-6*x*x+.64*max(-z,0)
    const upper=lerp(back,front,min(1,max(0,(z+.015)/.056)))
    const under=min(1,max(0,(-x-.075)/.047))
    // At the bare arm the edge runs around the ribs. Grade by depth
    // so that a wider front cannot kink it upwards in the armpit.
    const round=under*under*(3-2*under)
    const allowance=r.fit.female&&!r.fit.osari?.04*max(0,z):0
    const top=y+lerp(upper,.122-.196*z-allowance,round*min(1,max(0,(z+.072)/.048)))
    return (arm+top+hypot(arm-top,.019*under))*.5
  }
  if(evening){
    const flower=(x,y)=>{
      for(let k=0;k<5;k++){
        const a=tau*k/5
        stud(x+.012*cos(a),y+.013*sin(a),.007,trim,.008,4,1.07)
      }
      stud(x,y,.01,metal,.015,8)
      stud(x,y,.006,second,.017,6)
    }
    flower(.105,-.039)
    // Echo the fall of the necklace across the open back.
    for(const drop of [0,.021]){
      const path=[[.086,-.024],[.066,-.044],[.047,-.062],[.022,-.078],
        [0,-.089],[-.024,-.099],[-.047,-.105],[-.07,-.109],
        [-.113,-.116],[-.13,-.129],[-.14,-.151]]
      line(path.map(([x,y],i)=>[x,y-drop*sin(Math.PI*i/(path.length-1))]),.004,metal,.0038,true)
    }
    stud(-.068,-.138,.008,metal,.004,8,1.42,true)
    stud(-.068,-.138,.004,second,.006,7,1.36,true)
    line([[0,-.166],[0,-.182],[0,-.208],[0,-.233],[0,-.267],[0,-.306],[0,-.362],[0,-.398]],.005,second,.0025,true)
  }else{
    // The top layer of the wrap tucks into the waist rosette.
    sash(r,start,[[2.25,-.003,second,.62],[2.38,.004,second,.97],
      [2.68,.008,second,1.11],[3,.006,second,.86],
      [3.36,.006,second,1.08],[3.48,-.003,second,.55]])
    face([[.111,-.295,.121,-.296,-.006],[.089,-.312,.119,-.328],
      [.068,-.348,.101,-.36],[.041,-.367,.071,-.388]],second,.012)
    stud(.115,-.303,.018,metal,.015,12)
    stud(.115,-.303,.011,second,.017,8)
    for(const s of sides){
      line([[s*.089,.007],[s*.103,.003],[s*.103,-.016],[s*.103,-.036],[s*.09,-.098],[s*.079,-.13],
        [s*.065,-.182],[s*.054,-.233],[s*.044,-.267],[s*.041,-.295]],.005,second,.003,true)
    }
    for(let j=0;j<3;j++)stud(0,-.056-.024*j,.005,metal,.004,6,1,true)
  }
  // Cut on the fitted body. A cut made on the flat pattern would
  // zigzag as the yoke rows roll over a rounded shoulder.
  const faceEnd=r.body.faces.length
  r.gownEdge=()=>{
    neckline(r,start,end,opening,skin,binding(r,opening,evening?trim:second,evening?.006:.007),true,faceEnd)
    if(!evening)dayWrap(r,start,opening)
    else if(r.fit.female)biasFold(r,start)
  }
  r.necklace=()=>necklace(r,start,evening)
}

// Extend the V into a bias-cut fold. Trace each ridge along the final
// triangles so its underside stays sewn down even on the fullest cuts.
function dayWrap(r,start,opening){
  const {body:m,chest,look}=r
  const waist=r.hip.children.find(b=>b.name==='Waist')
  const point=(k,j)=>new Vector3().fromArray(m.xyz,3*(start+k*33+j))
  const weights=[]
  for(const [i,b,w] of m.blend){
    if(b===waist.slot&&i>=start&&i<start+12*33)weights[i-start]=w
  }
  // Find the intersection with the centre seam of the fitted dress.
  let top
  for(let k=11;k>4;k--){
    const a=point(k,16),b=point(k-1,16)
    const u=opening(0,a.y,a.z),v=opening(0,b.y,b.z)
    if(u>=0&&v<=0){top=a.lerp(b,u/(u-v));break}
  }
  if(!top)return
  const hem=point(3,20).lerp(point(3,21),.58)
  const facing=mix(look.cloth,look.second,.50)
  const tip=m.vertex(chest,top.x,top.y,top.z+.0018,color(facing))
  paintFashion(r,tip,look.second)
  const grid=[]
  for(let k=3;k<=11;k++){
    const t=(top.y-point(k,16).y)/(top.y-hem.y)
    const x=hem.x*t*(.8+.2*t)
    for(let j=16;j<=22;j++){
      const i=33*k+j,p=point(k,j)
      grid[i]={p,t,d:p.x-x,w:weights[i]??0}
    }
  }
  // Keep every intersection with a panel edge, including the diagonal
  // inside each quad. The two sides can have different stitch counts.
  let prev
  for(const [offset,lift,gain] of [[-.017,-.001,.6],[-.014,.002,.94],[-.007,.003,1.05],
    [.001,.004,1.14],[.003,.003,.78],[.006,-.001,.46]]){
    const row=[]
    const field=a=>a.d-offset*min(1,max(0,a.t*3))
    function edge(a,b){
      const x=field(a),y=field(b)
      if((x>0)===(y>0))return
      const u=x/(x-y),p=a.p.clone().lerp(b.p,u),t=lerp(a.t,b.t,u)
      if(p.x<.0001)return
      row.push({p,t,w:lerp(a.w,b.w,u)})
    }
    for(let k=3;k<=11;k++)for(let j=16;j<22;j++){
      const i=k*33+j
      edge(grid[i],grid[i+1])
      if(k<11){
        edge(grid[i+1],grid[i+33])
        edge(grid[i+1],grid[i+34])
      }
    }
    row.sort((a,b)=>a.t-b.t)
    for(const knot of row){
      const {p,w}=knot
      const i=m.vertex(chest,p.x,p.y,p.z+lift,color(facing))
      paintFashion(r,i,facing,gain)
      if(w)m.blend.push([i,waist.slot,w])
      knot.i=i
    }
    row.unshift({i:tip,t:0})
    if(prev){
      let i=0,j=0
      while(i+1<prev.length||j+1<row.length){
        const a=prev[i].i,b=row[j].i
        const next=(prev[i+1]?.t??2)<(row[j+1]?.t??2)?prev[++i]:row[++j]
        if(a!==b)m.faces.push(a,next.i,b)
      }
    }
    prev=row
  }
}

// A shallow bias fold runs down to the clasp. Replace three courses
// inside the front panel, preserving the original side and waist seams.
// The new stitches take both their UVs and waist weights from the cut.
function biasFold(r,start){
  const {body:m,chest,hip}=r,{xyz,uv,rgb,faces}=m
  const waist=hip.children.find(b=>b.name==='Waist')
  const weights=new Map()
  for(const [i,slot,w] of m.blend)if(slot===waist.slot)weights.set(i,w)
  const first=9,last=23
  const pin=(k,j)=>start+33*k+j
  const on=i=>i>=pin(1,first)&&i<=pin(4,last)&&(i-start)%33>=first&&(i-start)%33<=last
  let write=0
  for(let k=0;k<faces.length;k+=3){
    const a=faces[k],b=faces[k+1],c=faces[k+2]
    if(on(a)&&on(b)&&on(c))continue
    faces[write++]=a;faces[write++]=b;faces[write++]=c
  }
  faces.length=write
  let previous
  for(let j=first;j<=last;j++){
    const a=(j-16)*tau/32
    const span=min(1,(j-first)/3,(last-j)/3)
    const knot=exp(-((j-19)**2)/12)
    const level=.344+.026*sin(a)-.019*cos(a*2+.72)
    const width=.021-.008*knot
    const row=[]
    for(let k=1;k<=3;k++){
      const lo=pin(k,j),hi=lo+33
      const steps=k===1?3:k===2?6:4
      for(let d=0;d<steps;d++){
        if(d&&span===0){row.push(lo);continue}
        const t=d/steps
        let i=lo
        if(d){
          const at=c=>lerp(xyz[3*lo+c],xyz[3*hi+c],t)
          i=m.vertex(chest,at(0),at(1),at(2),color(r.look.cloth))
          const w=lerp(weights.get(lo)??0,weights.get(hi)??0,t)
          if(w)m.blend.push([i,waist.slot,w])
          for(let c=0;c<3;c++)rgb[i*3+c]=lerp(rgb[3*lo+c],rgb[3*hi+c],t)
          uv[i]=[lerp(uv[lo][0],uv[hi][0],t),lerp(uv[lo][1],uv[hi][1],t)]
        }
        if(span&&k+d>1){
          const h=-xyz[3*i+1]
          const fade=span*min(1,(h-.267)/.023,(.39-h)/.015)
          const u=(h-level)/width
          const wave=x=>exp(-x*x)
          const relief=.8*wave(u)-.45*wave(1.8*(u-.95))+.52*wave(1.25*(u-1.78))
          const out=(.005+.003*knot)*fade*relief
          xyz[3*i]+=out*sin(a)
          xyz[3*i+2]+=out*cos(a)
          for(let c=0;c<3;c++)rgb[3*i+c]*=1+fade*.23*relief
        }
        row.push(i)
      }
    }
    row.push(pin(4,j))
    if(previous)for(let d=0;d<row.length-1;d++){
      const a=previous[d],b=row[d],c=previous[d+1],e=row[d+1]
      if(a!==c)faces.push(a,b,c)
      if(b!==e)faces.push(b,e,c)
    }
    previous=row
  }
}
