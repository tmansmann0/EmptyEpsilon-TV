import {color,shade,mix,sides,tau} from './geometry.js'
const {abs,sin,cos,pow,max,min,sign}=Math

// Pick the solid samples on the existing species atlas. Leave the
// rest of the garment on the fabric and grain strips.
export function inlay(m,build,metal=true){
  const start=m.xyz.length/3
  build()
  const uv=[1-20/m.atlas.total,metal?.20:.81]
  for(let i=start;i<m.xyz.length/3;i++)m.uv[i]=uv
}

export function regalia(r){
  if(r.dye)return r.dye
  const {cloth,second,accent,light,a,kr}=r
  const shadow=kr?'#231923':'#191734'
  return r.dye={base:color(cloth),shell:mix(second,cloth,.4),
    dark:mix(cloth,shadow,.74),ink:mix(cloth,shadow,.93),
    edge:color(accent),fire:color(light),tape:color(a.trim),
    pale:mix(kr?accent:light,'#ffeac2',.34),
    flight:a.uniform==='flight',command:a.uniform==='command',work:a.uniform==='engineering'}
}

// A bias-cut wrap pulled taut over the actual block. Terminate the
// strip under the belt and at the back lip of the high collar.
function sash(r,x0,x1,y0,y1,w,c,border,z,bow=0){
  const {body:m,chest:b}=r,start=m.xyz.length/3
  const n=14
  for(let k=0;k<=n;k++){
    const t=k/n,x=x0*(1-t)+x1*t+bow*sin(Math.PI*t),y=y0*(1-t)+y1*t
    for(const [u,v,dye] of [[-.5,-.007,c],[-.47,.001,border],[-.37,.002,c],[.32,.002,c],[.47,.001,border],[.5,-.007,c]]){
      const a=x+w*u,d=m.jacketDepth(a,y)
      m.vertex(b,a,y,d+z+v-(k===n||k===0?.012:0),dye)
    }
  }
  m.strip(start,6,n+1,false)
}

// Build the setting all the way into the backing. The last two
// facets meet along the glowing vertical slit of the insignia.
function jewel(r,b,x,y,z,h,signet=false){
  const {body:m,glow}=r,{edge,pale,fire,ink}=regalia(r)
  const points=[[0,1],[.77,.21],[.56,-.52],[0,-1.18],[-.56,-.52],[-.77,.21]]
  inlay(m,()=>{
    const base=m.xyz.length/3
    for(const [k,d,c]of[[.84,-.057,ink],[1.16,-.003,ink],[1.11,.002,ink],[.99,.006,edge],[.72,.011,edge],[.68,.012,signet?pale:fire]])
      for(const [u,v] of points)m.vertex(b,x+u*h*k,y+v*h*k,z+d,c)
    m.strip(base,points.length,6)
    m.plate(b,signet?pale:fire,points.map(([u,v])=>[x+u*h*.69,y+v*h*.69,z+.012]),.01)
    for(const s of sides)m.plate(b,s<0?pale:ink,[[x,y+h*.42,z+.018],
      [x+s*h*.285,y+h*.09,z+.019],[x,y-h*.56,z+.018]],.004)
  })
  glow.plate(b,fire,[[x,y+h*.31,z+.023],[x+.002,y,z+.023],[x,y-h*.39,z+.023]],.001)
}

// Spurs nest under each preceding lame. A deeper ridge down the
// centre leaves a continuous field for the vow seal.
function corselet(r){
  const {body:m,chest:b}=r,{shell,edge,dark,ink,pale,command,flight}=regalia(r)
  for(let k=0;k<4;k++){
    const top=k===3
    const n=22,width=[.167,.19,.215,.231][k]
    const bottom=[-.287,-.22,-.151,-.08][k]
    const height=[.093,.096,.103,.115][k]
    const first=m.xyz.length/3
    const dye=shade(shell,.76+.12*k)
    for(const [h,lip,g,c] of [[0,-.022,.58,dark],[.032,.001,1.1,ink],[.101,.007,1,k===0||top?edge:dye],
      [.19,.01,1.12,dye],[.78,.006,.95,dye],[.963,.002,.74,dye],[1,-.017,.41,dark]]){
      for(let j=0;j<n;j++){
        const a=tau*j/n,side=sin(a),f=cos(a),q=abs(f)
        const x=width*sign(side)*pow(abs(side),.78)*(1+.048*h)+side*lip
        const scallop=pow(q,4)*(f>0?.057:.028)
        const roll=top?max(0,(h-.36)/.64):0
        const y=bottom+h*height-scallop*(1-.74*h)+.017*abs(side)**3
          +roll*(.034*pow(abs(sin(2*a)),2)-.035*abs(side)**3+.001)
        const depth=(.126+k*.004+lip)*(top?1.05:1)
        const z=sign(f)*pow(q,.83)*(depth-.043*roll*roll)
          +max(0,f)**8*(.027-.013*h)
        const i=m.vertex(b,x*(1-.143*roll*roll),y,z,c,g*(.91+.12*q))
        if(c===edge||h>.14)m.uv[i]=[1-20/m.atlas.total,c===edge?.20:.81]
      }
    }
    m.strip(first,n,7)
    if(top){
      // Roll the cuirass into the collar. Keep the outer cap off the
      // brachial seam, even with the arm fully raised.
      for(const u of [.34,1])for(let j=0;j<n;j++){
        const i=3*(first+6*n+j),a=tau*j/n,v=m.xyz
        const x=v[i]*(1-u)+.079*sin(a)*u
        const y=v[i+1]*(1-u)+.013*u
        const z=v[i+2]*(1-u)+.062*cos(a)*u
        m.vertex(b,x,y,z,u<.5?dye:dark,.84)
      }
      m.strip(first+6*n,n,3)
    }
  }
  if(flight)for(const side of sides){
    const first=m.xyz.length/3
    for(let i=0;i<=10;i++){
      const t=i/10,x=side*(.122-.239*t),y=.028-.317*t
      const z=.152+.034*sin(Math.PI*t)-.066*abs(2*t-1)**3-.009*max(0,1-abs(t-.43)*6)+(side<0?.004:0)
      for(const [w,d,c]of [[-.022,-.009,ink],[-.02,.001,edge],[-.012,.003,dark],[.017,.003,dark],[.022,-.003,ink]])
        m.vertex(b,x+w,y,z+d,c)
    }
    m.strip(first,5,11,false)
  }
  for(const s of sides){
    const p=[[s*.008,-.095,.181],[s*.074,-.046,.165],[s*.149,.013,.115],[s*.143,-.041,.136],[s*.043,-.108,.177]]
    inlay(m,()=>{
      const foot=m.xyz.length/3
      for(const depth of [-.046,0])for(const [x,y,z]of p)m.vertex(b,x,y,z+depth,edge,.61)
      m.strip(foot,p.length,2)
      m.plate(b,command&&s>0?pale:edge,p,.011)
    })
  }
  jewel(r,b,0,-.11,.184,.051,command)
}

// A hanging silk has a shaped, turned edge. The free end lags
// the step via the ordinary deck pendulum controls.
function pennant(r,b,s,length,x,z,w,split){
  const {body:m,kr}=r,{shell,edge,dark,ink,tape}=regalia(r)
  const n=6,start=m.xyz.length/3
  for(let k=0;k<=n;k++){
    const t=k/n
    const width=w*(.67+.57*t)*(k===n?.77:1)
    for(const [a,c,fold] of [[-1,edge,0],[-.87,tape,.007],[-.74,dark,.009],[0,shell,.017],[.74,dark,.009],[.87,tape,.007],[1,edge,0]]){
      const tip=pow(t,4)*(kr?.071*abs(a):.039*a*s+.068*a*a)
      const u=x+width*a+s*t*t*(split?.053:.017)
      const y=-length*t+tip
      const d=z+(split?-.124:.018)*t+fold+.012*sin(4*t+s)-.018*(1-t)**7
      m.vertex(b,u,y,d,k===n?ink:c,.81+.19*sin(t*7))
    }
  }
  m.strip(start,7,n+1,false)
}

function court(r){
  const {body:m,chest:b}=r,{edge,dark,ink,shell,pale,tape,command,work,flight}=regalia(r)
  // A pearl edged inset sweeps from jaw hinge to opposite hip.
  const first=m.xyz.length/3
  for(let j=0;j<=18;j++){
    const t=j/18,y=.039-.456*t,mid=.088-.167*t+.041*sin(t*3.46)
    const width=.081+.025*sin(3*t)
    for(const [u,d,c] of [[-.66,-.011,dark],[-.6,.004,edge],[-.5,.005,ink],[-.19,.009,shell],[-.09,.01,tape],
      [.04,.01,tape],[.14,.005,ink],[.45,.01,shell],[.55,.009,edge],[.61,-.007,dark]]){
      const x=mid+u*width
      const z=m.jacketDepth(x,y)+.006+d-(j===18||j===0?.029:0)
      m.vertex(b,x,y,z,c)
    }
  }
  m.strip(first,10,19,false)
  if(command)sash(r,-.089,.11,.035,-.411,.054,ink,pale,.009,-.041)
  if(flight)sash(r,-.067,-.123,.035,-.381,.032,dark,edge,.007,-.022)
  if(work)for(let n=0;n<3;n++)inlay(m,()=>m.box(b,n===1?pale:tape,-.074,-.108-.017*n,.131,.068,.01,.01,.28))
  jewel(r,b,.083,-.074,.137,.038,command)
}

function belt(r){
  const {body:m,hip:h,kr}=r,{dark,ink,edge,tape,command}=regalia(r)
  const start=m.xyz.length/3
  for(const [y,w,d,c] of [[.004,.164,.112,ink],[.01,.192,.136,dark],[.017,.195,.139,kr?edge:tape],[.028,.194,.14,dark],
    [.064,.183,.14,dark],[.09,.177,.139,ink],[.099,.174,.139,kr?edge:tape],[.113,.155,.122,ink]]){
    for(let j=0;j<20;j++){
      const a=tau*j/20
      m.vertex(h,w*sign(sin(a))*pow(abs(sin(a)),.79),y,d*sign(cos(a))*pow(abs(cos(a)),.79),c)
    }
  }
  m.strip(start,20,8)
  jewel(r,h,0,.064,.144,.033,true)
  if(kr){
    for(const s of sides){
      const b=r.joint(h,'Oath cord'+(s>0?'.L':'.R'),.039*s,.041,.124)
      r.ties.push(b)
      pennant(r,b,s,s===1?.327:.249,0,0,.041,false)
    }
  }else{
    const b=r.joint(h,'Revel sash',.091,.047,.094)
    r.ties.push(b)
    pennant(r,b,1,command?.422:.276,0,0,.051,false)
  }
}

function tail(r){
  const {body:m,hip,kr,joint,a}=r
  const root=r.tail=joint(hip,kr?'Caudal plates':'Coat train',0,.034,-.099)
  if(!kr){
    for(const s of sides)pennant(r,root,s,.496,.083*s,-.02,.067,true)
    return
  }
  const ridge=mix(a.skin,'#edac65',.32)
  let part=root
  r.caudal=[]
  for(let i=0;i<7;i++){
    const radius=.084-.01*i,len=.096-.002*i,angle=.42+.47*sin(.73*i)
    const y=-len*sin(angle),z=-len*cos(angle)
    m.rod(part,shade(a.skin,.69),[0,-.11*y,-.11*z],[0,y,z],radius,radius*.78,9)
    m.rod(part,shade(a.skin,1.11),[0,0,0],[0,.57*y,.57*z],radius*1.035,radius*.97,9)
    for(const s of sides)m.plate(part,ridge,[[0,radius*.92,0],[s*radius*.61,radius*.71,0],
        [0,radius*.47+y,z],[0,radius*1.63+y*.53,z*.66]],-.008)
    if(i<6){
      part=joint(part,'Tail '+(i+1),0,y,z)
      r.caudal.push(part)
    }else m.rod(part,ridge,[0,y,z],[0,y+.019,z-.071],radius*.79,.001)
  }
}

export function saurianCoat(r,first,fork){
  const {body:m,chest:b,hip,kr}=r
  const {shell,edge,dark,ink,fire}=regalia(r)
  if(kr)corselet(r)
  else court(r)
  // A heraldic keel repeats the element visible on the front,
  // so the livery reads from either side of a service bay.
  const z=kr?-.179:-.149
  for(const side of sides){
    const arm=side*(kr?.132:.136)
    const points=kr?
      [[0,.016,z+.026],[arm,-.03,-.134],[arm*.77,-.167,-.152],[0,-.273,z+.017]]:
      [[0,.016,z+.02],[arm,-.013,-.075],[arm*.69,-.167,-.125],[0,-.273,z+.03]]
    const first=m.xyz.length/3
    for(const d of [.058,0])for(const [x,y,h]of points)m.vertex(b,x,y,h+d,dark)
    m.strip(first,4,2)
    m.plate(b,side>0?dark:shell,points,kr?-.01:-.024)
    inlay(m,()=>m.rod(b,edge,[0,-.231,z+(kr?.006:.014)],[arm*.79,-.127,kr?-.151:-.134],.009,.005,6))
  }
  inlay(m,()=>{
    const first=m.xyz.length/3
    for(const depth of [.053,-.016])for(const [x,y]of[[0,.009],[-.04,-.073],[0,-.173],[.04,-.073]])
      m.vertex(b,x,y,z+depth,ink)
    m.strip(first,4,2)
    m.plate(b,edge,[[0,.009,z-.016],[-.04,-.073,z-.016],[0,-.173,z-.016],[.04,-.073,z-.016]],-.011)
  })
  r.glow.plate(b,fire,[[0,-.039,z-.024],[.011,-.073,z-.027],[0,-.123,z-.023],[-.011,-.073,z-.027]],-.004)
  delete m.jacketDepth
  const waist=r.joint(hip,'Waist',0,.49)
  for(let i=first;i<m.xyz.length/3;i++){
    const t=max(0,min(1,(-m.xyz[i*3+1]-.245)/.155))
    if(t>0&&m.joints[i*4]===b.slot)m.blend.push([i,waist.slot,t*t*(3-2*t)])
  }
  fork(r)
  belt(r)
  tail(r)
}
