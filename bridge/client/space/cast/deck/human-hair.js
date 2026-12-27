import guides from './hair-guides.js'
import * as T from 'three'
import {bell,randomSequence} from '../human/model.js'
import {sides,tau} from './geometry.js'

const {cos,sin,PI,min,max,acos,abs,hypot,floor}=Math
const {smoothstep:step,lerp,clamp}=T.MathUtils
const scale=.000992

function spline(points,t){
  const last=points.length-1
  const u=t*last,i=min(last-1,floor(u)),f=u-i
  const a=points[max(i-1,0)],b=points[i],c=points[i+1],e=points[min(i+2,last)]
  return b.map((p,j)=>p+f*.5*(c[j]-a[j]+f*(2*a[j]-5*p+4*c[j]-e[j]+f*(3*(p-c[j])+e[j]-a[j]))))
}

// The portrait's back is a pair of flat panels. Recycle its vertex slots
// in the head skin, retaining the authored paths of the windswept fringe.
export function humanHair(m,h,a,parts,cocktail=false,style){
  const hair=parts.find(p=>p.name==='Hair')
  if(!hair)return
  const {start,count}=hair,end=start+count,paint=a.hairColor
  const styled=style==='dawn'||style==='dusk'
  const long=!styled&&a.hair==='long',braid=!styled&&a.hair==='braid',curly=!styled&&a.hair==='curled'
  const crop=!styled&&a.hair==='crop',part=a.seed%2?1:-1
  const swept=!styled&&a.hair==='swept'||long
  const {w,total}=m.atlas
  const rand=randomSequence(0x5c98ed^a.seed)
  const gown=cocktail&&long&&a.sex==='female'
  // A broad reflected band across the crown plus a finer glint lower
  // in the wave. Deep pigment catches light mainly on the ridges.
  const dark=1-step(paint.g,.013,.41)
  const accent=sin(1.817*a.seed),sweep=.79+.27*cos(a.seed*1.22)
  const fringe=[]
  // Read the guides after face fitting so the part, temple spacing
  // and hooked tips track the very same seed as the hailing portrait.
  const pos=i=>[m.xyz[3*i]/(a.width*scale),m.xyz[3*i+1]/(a.height*scale),m.xyz[3*i+2]/scale]
  if(crop){
    for(const side of sides)for(let j=side>0?0:1;j<6;j++){
      const k=start+(side>0?597:0)+201+j*66+4
      const [x,y,z]=pos(k+44)
      fringe.push([Math.atan2(x,z),y-6,pos(k+22)[0],pos(k+11)[1]])
    }
  }
  if(swept&&!gown){
    // Two 201-vertex skull panels and two 66-vertex rear locks
    // precede the hand drawn eleven point cross-sections.
    let i=start+534
    for(const n of long?[7,7,6,5,6,6,5]:[7,7,6,5,6,4]){
      const path=[]
      for(let j=0;j<n;j++,i+=11){
        const l=pos(i),r=pos(i+8),top=pos(i+4)
        const x=(l[0]+r[0])*.5,y=(l[1]+r[1])*.5,z=(l[2]+r[2])*.5
        const width=hypot(r[0]-l[0],r[1]-l[1])*.5
        const inner=step(y,56,105)
        const crest=step(y,96,122)
        const offset=5*crest+(j===0?8:0)+4*step(z,91,111)
        path.push([x,y-2.8*inner-3.2*crest,z+1-offset,width*1.1,max(.3,top[2]-z)*(1+.38*crest)])
      }
      fringe.push(path)
    }
  }
  m.faces=m.faces.filter(i=>i<start||i>=end)
  let cursor=start
  function vertex(x,y,z,g,u,v){
    const i=cursor<end?cursor++:m.vertex(h,0,0,0,paint)
    if(!gown&&!styled){
      const depth=step(z,-18,86)
      const crown=step(y,72,131)
      const glint=bell(y,96+15*cos(x*.031+accent),21)
      const sheen=bell(y,15+11*cos(x*.054),14)
      const bend=crown*(.3+.7*depth)
      const weight=sweep*(crop?(a.male?.57:1.18):1)
      x+=part*12*weight*bend
      y+=weight*bend*(6+8*bell(x,part*42,56))
      g*=(.87+.19*dark+(.37+.85*dark)*glint*depth+.42*sheen*depth)
        *(.945+.15*sin(u*74+v*4))
      if(long&&y<55){
        const curl=sin(y*.035+accent+1.05*Math.sign(x))
        x+=step(abs(x),32,83)*step(z,9,61)*step(y,-183,-36)*curl*9
        z+=5*curl*depth
      }
    }
    if(styled){
      const body=step(y,31,92)
      if(a.male){
        if(style==='dawn'){
          const part=step(z,43,97)
          const front=step(y,53,101)
          x+=front*part*(4-13*step(y,73,108))
          y-=part*front*(7+7*bell(x,25,36))
        }else{
          const temple=step(abs(x),52,88)*(1-step(y,57,113))
          x*=1-.052*temple
          y+=body*step(y,75,139)*step(-z,-70,15)*11
          x+=body*step(y,90,156)*-15
          g*=1-.43*temple+.052*body
        }
      }
      const glow=bell(y,94-14*cos(.031*x+accent)+.23*z,12)
      const roll=bell(y,-6+11*cos(.05*x),19)
      g*=.9+.092*sin(43*u+4*v)+(.26+.88*dark)*glow+.52*roll
    }
    m.xyz[3*i]=x*a.width*scale
    m.xyz[3*i+1]=y*a.height*scale
    m.xyz[3*i+2]=z*scale
    m.rgb[3*i]=paint.r*g/.78
    m.rgb[3*i+1]=paint.g*g/.78
    m.rgb[3*i+2]=paint.b*g/.78
    // Hair runs along V on the neutral fiber strip. Inset its edges
    // eight pixels so mipmaps do not pick up thread from the uniform.
    m.uv[i]=[(w+936+368*u)/total,.03+.94*v]
    // Let the longer fall keep following a head turn through the nape,
    // settling against the chest gradually over the shoulder blades.
    if((long||braid||styled&&!a.male)&&y<(gown?0:-30)){
      const blend=styled?.986*step(-y,30,111):gown?step(-y,0,230):.98*step(-y,30,braid?116:140)
      ;(m.hairWeights??=[]).push([i,blend])
    }
    return i
  }
  // The portrait slots and new vertices need not be adjacent. Stitch
  // actual indices and wind the crowns outward for normal-biased shadows.
  function patch(cols,rows,point,closed=false,pole=-1){
    let prev
    for(let i=0;i<=rows;i++){
      const row=new Array(cols)
      if(i===pole)row.fill(point(0,i/rows))
      else for(let j=0;j<cols;j++)row[j]=point(j,i/rows)
      if(prev)for(let k=0;k<cols-(closed?0:1);k++){
        const l=(k+1)%cols
        if(prev[k]!==prev[l])m.faces.push(prev[k],row[k],prev[l])
        if(row[k]!==row[l])m.faces.push(row[k],row[l],prev[l])
      }
      prev=row
    }
  }
  // Place the root of the sideburn just in front of the ear, then
  // follow the helix over the ear and taper behind the mastoid.
  function edge(t){
    const r=acos(clamp(cos(t),-1,1))
    const y=84-5*bell(r,0,.16)-13*step(r,.31,.83)
      -18*step(r,.73,.98)-13*step(r,.99,1.2)
      -31*bell(r,1.254,.147)-13*step(r,1.34,1.53)
      -33*step(r,1.6,1.92)-(crop?33:41)*step(r,1.9,2.53)
      +1.3*sin(12*t+part)+.85*sin(21*t)
      +a.age*4*bell(r,.59,.34)
    // A longer inner cap would fold through the back of the neck.
    if(gown||styled&&!a.male)return max(-19,y)
    return long?lerp(y,-118-9*sin(11*t),step(r,.99,1.55)):y
  }
  // Measured in the portrait's native units. Continue the crown down
  // the mastoid to the neck, or drape it out over the standing collar.
  const latitude=y=>y<34?PI/2+(34-y)/99:acos((y-34)/100)
  function shell(t,v,lift=0,drop=0){
    const end=edge(t)-drop
    const turn=sin(PI*v)
    const comb=crop?lerp(.08,-.136,step(cos(t),-.34,.41)):.26
    const skew=(comb*part-.36*sin(t)+.038*sin(t*4))*turn
    const theta=t+(curly?0:skew)*(long?.51:1)
    const q=cos(theta),s=sin(theta),back=step(-q,-.18,.94)
    const phi=v*latitude(end)
    const radius=sin(min(phi,PI/2)),up=max(0,cos(phi))
    const y=34+100*cos(min(PI/2,phi))-99*max(0,phi-PI/2)
    const crown=step(y,86,134),fall=step(-y,-19,54)
    const ripple=sin(t*26+1.4*v)+.55*sin(39*t-4*v)+.86*cos(15*t+v*3)
    const body=(crop?5:7)+.73*ripple*radius+(swept?6:1.8)*step(q,.3,.88)*turn
    const groom=styled?step(y,64,121)*(a.male?4:12)*(1-.48*step(q,.43,.94)):0
    const relief=body+lift+groom+(crop?2*bell(q,.32,.27)*step(v,.6,.87):0)
    const curtain=long&&!gown?step(-y,-65,91):0
    const width=92-19*fall+4*step(y,49,89)+curtain*37
    const depth=93+19*back-39*back*fall+curtain*(11+45*back)
    const x=s*radius*(width+relief)+part*4*crown**2
    const z=q*radius*(depth+relief)-8*crown**2
    return [x,y+up*relief,z]
  }
  // The outer waves and plait carry the silhouette. Spend fewer rings
  // on their largely concealed underlayer, keeping the fine hairline
  // mesh on short cuts and the original sampling on the visible locks.
  const n=styled?44:curly?48:gown?32:long?37:braid?53:73,rows=styled?8:curly?8:gown?7:long?8:braid?10:13
  patch(n+1,rows+1,(j,v)=>{
    const u=j/n,t=tau*u,l=v*(rows+1)/rows
    const f=min(l,1)
    const feather=sin(13*t)+.46*cos(27*t+1.3*f)
    const g=(.73+.09*feather+.077*sin(37*t-3*f))*(.86+.27*sin(f*PI)-.35*f**6)
    return vertex(...shell(t,f,l>1?-22:-3*f**8,l>1?-4:0),g,abs(1-abs(2-4*u)),f)
  },false,0)
  if(styled)return coiffure(vertex,patch,shell,a,style,rand)
  if(gown)return gala(vertex,patch,rand,step(paint.g,.036,.376))
  function wave(theta,span,top,bottom,bow,height,gain,tip,rows,fine=false){
    const off=.69*rand(),phase=rand()*6
    const turn=step(cos(theta),.31,.83)
    const nape=step(-cos(theta),-.25,.32)
    const settle=long?.5:nape*.86
    const section=fine?[-1,0,1]:[-1,-.57,-.18,.31,.75,1]
    patch(section.length,rows,(j,v)=>{
      const k=section[j],mid=sin(PI*v)
      const wide=span*(.97+.12*sin(5*v+phase))*(1-.92*step(v,(long?.77:.63)+.11*turn,1))
      const w=lerp(top,lerp(bottom,.992,settle),v)
      const angle=theta+k*wide+bow*mid+.04*sin(v*6+phase)*v
      const mound=lerp(mid,bell(v,.65,.28),turn)
      const peak=(1-k*k)*(height*mound+(long?2:0)*v)-3*k*k
      const lift=lerp(peak,long?-3:-8,step(v,.88,1))-5*(1-step(v,0,.32))
      const shading=(1-.39*k*k+.12*sin(k*7+phase))*(.61+.48*mid)
      return vertex(...shell(angle,w,lift,tip*(1-.87*settle)*v**3),gain*shading,off+(.16+.09*turn)*(k*.5+.5),v)
    })
  }
  // Two staggered layers travel around the ear. The second feathers
  // the contour and leaves fine triangular tips along the hairline.
  if(!curly){
    const num=long?23:braid?26:32
    for(let j=0;j<num;j++){
      const t=tau*(j+.28*rand())/num
      const face=step(cos(t),.58,.91)
      const temple=step(cos(t),.25,.75)
      const arc=.13*rand()-.065-.19*part*temple
      if((crop||long)&&cos(t)>.65)continue
      wave(t,(long?.19:.142)+rand()*.06,.045+rand()*.19,.99+rand()*.03,arc,
        (long?8:4.5)+rand()*4+face*2,.82+rand()*.32,rand()*(long?26:4)-7*temple,long?13:10)
      if(temple>.7||long&&j%2===0)continue
      const root=t+.11
      const taper=crop?step(cos(root),-.08,.39):0
      wave(root,.035+.041*rand(),.33+rand()*.26,1.008-.124*taper,.12*(rand()-.5)+arc*.4,
        4+rand()*5,.87+.3*rand(),(2+rand()*(long?22:6))*(1-.52*temple),long?8:6,true)
    }
  }
  // Roll the cropped fringe back from the portrait's actual hairline.
  // Broad locks share a crest with a finer neighbour. Let the ends turn
  // and taper independently before they tuck under the combed surface.
  if(crop){
    const profile=[[.13,-5,.82],[.32,1.5,1.04],[.483,6,1.18],[.622,12,1.22],
      [.762,15,1.16],[.876,16,1.04],[.962,13,.96],[1.016,8,.84],[1.033,2,.58],[1.006,-7,.28]]
    const section=[[-1,0],[-.77,.61],[-.49,.91],[-.21,.98],[.06,.78],[.31,1],[.73,.69],[1,0]]
    for(const [angle,y,mid,high] of fringe){
      const off=.66*rand(),gain=.92+.17*rand()
      const centre=bell(angle,0,.24),sweep=-part
      const roll=bell(angle,part*.16,.41)
      const tip=clamp(edge(angle)-y,-2,2)
      const wavelet=sin(14*angle+.82+.35*cos(a.seed))
      const span=(.155-.053*abs(angle))*(1+.17*wavelet)
      const bend=(mid/95-angle)*.58+sweep*(.205+.033*wavelet)
      patch(section.length,profile.length-1,(j,v)=>{
        const [f,relief,width]=profile[Math.round(v*9)],u=j/7
        const [k,ridge]=section[j],peak=bell(v,.51,.26)
        const shift=bend*peak+sweep*(a.male?.09:.172)*(1-v)-sweep*.018*step(v,.61,.94)
          +centre*wavelet*.018
        const t=angle+shift+k*span*width
        const height=relief+(.13*(high-111)+3.42*wavelet+2.8*centre)*peak
          +(ridge-1)*(5+6*peak)+peak*roll*(a.male?5:9)
        const g=gain*(.66+.49*ridge)*(.76+.28*sin(PI*v)-.41*v**5)
        const fringe=a.male?-3.4:6*roll-1.2
        const drop=tip+(1.6*wavelet+1.58*centre+3.25*ridge-1.93*k*sweep-1.1*sin(u*14)+fringe)*v**3
        return vertex(...shell(t,f,height,drop),g,off+u*.22,v)
      })
    }
  }
  if(!long&&!curly)for(const s of sides){
    // Lay a few fine, unequal tips over the temple. They taper toward
    // the cheek and pick up a little of the shadow under the sideburn.
    for(let j=0;j<4;j++){
      const t=1.11+.066*j+.02*rand()
      wave(s*t,.054,.62,1.001,s*.075,4+2*rand(),.86+rand()*.21,1+2*rand(),8,true)
    }
  }
  // Sculpt a tapered, ridged lock with a closed underside. Width and
  // depth are separate to keep the tips fine at grazing angles.
  function lock(path,gain,steps,fine=false,brow=false){
    const section=fine?[[-1,0],[0,1],[1,0],[0,-.42]]:
      [[-1,0],[-.81,.58],[-.53,.91],[-.21,.79],[.17,1],[.49,.74],[.78,.58],[1,0],[.4,-.75],[-.6,-.6]]
    const stripe=rand()*.52
    let row,dx,dy
    patch(section.length,steps,(j,v)=>{
      if(!j){
        row=spline(path,v)
        const p=spline(path,max(0,v-.025)),q=spline(path,min(1,v+.025))
        const len=hypot(p[0]-q[0],p[1]-q[1])||1
        dx=(p[1]-q[1])/len
        dy=(q[0]-p[0])/len
      }
      const [k,b]=section[j],[x,y,z,width,rise]=row
      const g=(.68+.38*b+.11*sin(11*k))*(.77+.24*sin(PI*v))
      const u=stripe+.22*(k+1)
      const z0=brow?z-dy*k*width*.61*step(y,58,112):z
      return vertex(x+dx*k*width,y+dy*k*width,z0+b*rise,g*gain,u,v)
    },true)
  }
  if(swept)for(const [j,path] of fringe.entries()){
    lock(path,j<4?.96:1.07,2*path.length,false,true)
  }
  // A loose pointed wisp emerges above each ear. Its sweep depends on
  // the comb direction, and the tips stop high enough to clear a collar.
  if(!curly)for(const s of sides){
    const front=long?74:crop?40:54,reach=long?46:crop?-6:9
    const height=11*accent*s
    const turn=s*part
    lock([[s*48,88,52,1,1],[s*68,74+height,front+7,4,5],
      [s*(78-4*turn),47+height,front+6,5,4],[s*(81+5*turn),25,front+2,3,3],
      [s*(77+4*turn),15-reach,front-4,1.6,1.7],[s*(83+4*turn),7-reach,front-14,.2,.2]],
      1.22,11,true)
  }
  // Roll the leading lock up off the temple, then turn it back
  // towards the brow. The thinner tail follows the side of the part.
  if(crop&&!a.male){
    const s=part
    lock([[s*5,121,48,.6,.6],[s*10,115,75,8,7],[s*16,97,97,11,8],
      [s*30,82,100,8,6],[s*43,74,95,5,4],[s*46,65,87,2,2],
      [s*41,60,81,.24,.24]],1.02,14,false,true)
    for(const sign of sides){
      const x=n=>sign*n
      lock([[x(64),76,46,2,2],[x(74),65,64,6,5],[x(81),49,62,5,5],
        [x(80),29,62,4,3.3],[x(81),12,55,2.3,2.3],[x(85),5,49,.36,.33]],1.17,10,true)
    }
  }
  if(braid){
    const s=part,tilt=accent*6
    const path=[[s*55,104,33,3,2],[s*37,117,48,15,10],[s*14,117,73,14,13],
      [-s*13,103,87,10,10],[-s*31,91+tilt,95,7,7],
      [-s*33,79+tilt,94,3,3],[-s*29,73+tilt,89,.4,.4]]
    lock(path,.99,12,false,true)
    lock(path.map(([x,y,z,w,h],j)=>[x-s*(w*.51+4),y-j*.84,z+h*.74,w*.16,h*.24]),1.13,10,true)
  }
  if(long)for(const s of sides){
    function drape(stations,gain,n,fine){
      lock(stations.map(([x,...v])=>[x*s,...v]),gain,n,fine)
    }
    drape([[44,92,55,5,6],[71,64,52,14,15],[89,17,56,18,22],
      [87,-27,58,17,22],[95,-65,53,11,13],[86,-93,54,.5,.8]],1.06,13)
    drape([[39,89,65,2,3],[51,86,79,7,9],[68,70,80,9,11],
      [82,46,74,9,9],[82,18,76,8,8],[76,-14,76,3,5],[75,-53,65,.2,.3]],1.06,13)
    for(let j=0;j<2;j++){
      const z=36-j*32
      drape([[47,107,z,3,5],[82,74,z+8,17,17],[97,24,z+4,21,21],
        [99,-25,z,21,22],[108,-65,z+8,23,26],[119,-98,z+19,23,26],
        [117,-126,z+35,16,16],[113,-157+j*16,z+55,.1,.2]],.97-j*.1,10)
    }
    drape([[79,68,45,2,3],[92,15,51,11,16],[102,-27,64,17,18],
      [113,-83,68,20,18],[116,-127,94,19,20],[114,-162,113,14,17],
      [114,-197,126,8,12],[111,-238,127,.1,.2]],1.06,16)
    drape([[82,46,54,3,4],[87,17,70,7,7],[95,-27,76,5,9],
      [102,-72,84,8,9],[111,-112,103,5,7],[103,-163,125,.1,.3]],1.15,12,true)
  }

  // Coils are modelled all the way around, including their shadowed
  // centres. Twist a shrinking, slightly irregular ring over each root.
  if(curly){
    const V=T.Vector3
    function coil(theta,v,size){
      const p=new V(...shell(theta,v,0))
      const normal=new V(p.x,p.y-35,p.z).normalize()
      const tangent=new V(normal.z,0,-normal.x).normalize()
      const bitangent=new V().crossVectors(normal,tangent)
      const seed=rand()*tau,gain=.78+.4*rand(),stripe=rand()*.52
      const rings=[[.71,-.4,.35],[1,.12,.75],[.8,.62,1.25],[.5,.94,.82],[0,.55,.39]]
      const count=v>.71&&cos(theta)>.15?10:7
      patch(count,4,(k,f)=>{
        const [r,l,shade]=rings[f*4]
        const t=seed+tau*k/count+f*1.09
        const rad=r*size*(1+.14*cos(k*4+seed))
        const high=l*size*(1+.18*r*sin(k*2+seed))
        const vertexPos=p.clone().addScaledVector(tangent,rad*sin(t))
          .addScaledVector(bitangent,rad*cos(t)+.17*f*size).addScaledVector(normal,high)
        return vertex(...vertexPos.toArray(),shade*gain*(1+.11*cos(k*2)),stripe+(f===1?.18:k*.047),f)
      },true,4)
    }
    for(let row=0;row<10;row++){
      const phi=row*.255,n=max(1,Math.round(24*sin(min(PI/2,phi))))
      for(let j=0;j<n;j++){
        const t=tau*(j+.23*rand()+.533*row)/n
        const v=(phi+.044*rand())/latitude(edge(t))
        if(v>.98)continue
        coil(t,v,24.6+rand()*5.2-7*step(v,.65,1)+5*sin(t*2+.3)*step(v,.4,.91))
      }
    }
  }
  // Three plies cross alternately above and below the centre line.
  // At the shoulder the braid rolls forward and rests on the jacket.
  if(braid){
    // The collar has a minimum circumference independent of head width.
    // Sweep out over the trim and return to the same anchor on the chest.
    const clear=max(0,112/a.width-106)
    // Allow for collar breadth and the 14 mm range of head mounting
    // heights. Turn sooner behind the ear when the nape sits lower.
    const roll=(a.male?8:4)+max(0,4-14*a.extra)
    const path=[[58,2,-66],[70,-35,-70],[83+.54*clear+roll,-76,-56-.58*roll],
      [99+clear+.66*roll,-108,-25],
      [108+.81*clear,-122,14],[114+.42*clear,-134,54],[120,-156,90],[122,-186,108],[120,-216,117]]
    const V=T.Vector3
    function axis(t){
      const p=new V(...spline(path,t)),q=new V(...spline(path,min(1,t+.01)))
      const tangent=q.sub(new V(...spline(path,max(0,t-.01)))).normalize()
      const b=new V().crossVectors(tangent,new V(1,0,0)).normalize()
      const n=new V().crossVectors(b,tangent)
      return [p,n,b]
    }
    for(let ply=0;ply<3;ply++){
      const stripe=rand()*.56
      let n,b,p
      patch(8,49,(j,v)=>{
        const f=v*tau*3+ply*tau/3,t=-part*j*tau/8
        const r=1.1-.3*v
        if(!j){
          ;[p,n,b]=axis(v)
          p.addScaledVector(n,r*12*sin(f)).addScaledVector(b,r*8*sin(2*f))
        }
        const q=p.clone().addScaledVector(n,11*r*cos(t)).addScaledVector(b,11*r*sin(t))
        return vertex(part*q.x,q.y,q.z,.8+.18*cos(t*3)+.18*sin(t),stripe+j*.049,v)
      },true)
    }
    const from=m.xyz.length/3
    m.rod(h,a.trim,[part*120*a.width*scale,-208*a.height*scale,117*scale],
      [part*120*a.width*scale,-223*a.height*scale,117*scale],.020,.017,14)
    for(let i=from;i<m.xyz.length/3;i++){
      m.hairWeights.push([i,.98])
      m.uv[i]=[1-20/total,.5]
    }
    for(const s of sides)lock([[120*part,-216,117,9,10],[(120+s*6)*part,-231,121,10,12],
      [(121+s*8)*part,-248,123,7,8],[(125+s*9)*part,-271+s*7,124,.1,.1]],1,6)
  }
}

// A high side part, swept fringe and longer waves. Each outer lock has
// a closed section and a highlight following the twist of its ribbon.
function gala(vertex,patch,rand,pigment){
  const V=T.Vector3,gloss=2.55-1.79*pigment
  const section=[[-1,0],[-.67,.76],[-.12,.93],[.53,.84],[1,0],[.45,-.85],[-.55,-.76]]
  const fine=[[-1,0],[0,1],[1,0],[0,-.75]]
  const axis=new V(),tangent=new V(),wide=new V(),high=new V(),previous=new V(),p=new V()
  // Blend neighbouring guide points before sweeping a ribbon. Concentrate
  // the last few rings where the curl turns most rapidly into the tip.
  function soften(path){
    return path.map((row,i)=>{
      if(!i||i===path.length-1)return row
      const w=.215*step(-row[1],-55,71)
      return row.map((v,j)=>j<3?v+w*(path[i-1][j]+path[i+1][j]-2*v):v)
    })
  }
  function strand(path,normal,gain,rows,shape=section){
    const long=path.at(-1)[1]<-100
    if(long)path=soften(soften(path))
    const phase=rand()*tau,stripe=.62*rand()
    let row
    patch(shape.length,rows,(j,v)=>{
      if(long)v+=.16*v*v*(1-v)
      if(!j){
        row=spline(path,v)
        const a=spline(path,max(0,v-.012)),b=spline(path,min(1,v+.012))
        tangent.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
        axis.fromArray(normal(v))
        wide.crossVectors(axis,tangent)
        if(v&&wide.lengthSq()<.001)wide.copy(previous)
        wide.normalize()
        if(v&&wide.dot(previous)<0)wide.negate()
        high.crossVectors(tangent,wide)
        previous.copy(wide)
      }
      const [k,rise]=shape[j]
      p.fromArray(row).addScaledVector(wide,row[3]*k).addScaledVector(high,row[4]*rise)
      const groove=.095*sin(11*k+phase+v*5)
      const light=.93+.47*bell(v,.32+.04*sin(phase),.117)+.42*bell(v,.65+.06*cos(phase),.07)
      const crown=bell(p.y,111-10*sin(p.x/25),18)*step(p.z,10,74)
      const shine=long?gloss*(.28*bell(p.y,-48+22*sin(p.x/47),33)
        +.33*bell(p.y,-214-31*sin(p.x/61),28)):0
      const sheen=1+(gloss*crown+shine+(.66-.4*pigment)*bell(p.y,-88+31*sin(p.x/37),23))*step(rise,-.15,.75)
      const g=max(.22,.66+.53*rise+groove)*light*sheen*(.86+.19*sin(v*PI))*(long?1-.19*pigment:1)
      return vertex(p.x,p.y,p.z,g*gain,stripe+.14*(k+1),v)
    },true)
  }
  // Keep a common line of gravity through the nape. The side view follows
  // the head first, then settles vertically behind the shoulder blades.
  // Coordinates are centre X, Y, Z, and the two radii at that height.
  const fall=[
    [-14,140,15,11,9],[-9,135,9,47,49],[-3,116,3,76,81],[1,84,-3,96,105],
    [2,44,-8,105,116],[3,3,-27,108,109],[9,-34,-66,106,91],
    [12,-67,-103,103,70],[7,-101,-136,99,53],[-4,-132,-152,98,43],
    [-8,-160,-161,97,38],[0,-189,-169,98,36],[14,-217,-176,93,34],
    [18,-244,-180,86,33],[9,-270,-177,79,31],[-4,-295,-171,68,26],
    [-10,-318,-171,55,21],[-4,-339,-178,44,16],[11,-356,-189,35,12]]
  const silk=[[-1,0],[-.64,.69],[-.17,1],[.56,.78],[1,0],[0,-.77]]
  // The liner tapers first. All visible ends belong to individual locks.
  patch(14,13,(j,v)=>{
    const [x,y,z,w,h]=spline(fall,.834*v)
    const a=tau*j/14,d=.969*(1-.998*step(v,.56,1)),front=cos(a)>0
    const depth=front?min(.9*h,67-z):h*(1-.27*step(v,.27,.62))
    // Hollow the underside to clear the neck on a deep nod.
    const tuck=front?step(-y,-12,19)*(1-step(abs(sin(a)),.45,.96)):0
    const forward=z+d*depth*cos(a)
    const back=lerp(forward,min(-109,z+d*.56*h),tuck)
    return vertex(x+d*(.968*w+22*bell(y,-12,39))*sin(a),y,back,
      .5+.12*sin(11*a+v*6),.5+.45*sin(2*a),v)
  },true)
  // Each stroke travels from the part to a different height. As the
  // section flattens at the neck, fan the ends out across the back.
  function wave(u,a,length,phase){
    const path=[]
    for(let k=0;k<=18;k++){
      const t=k/18,v=t*length
      const [x,y,z,w,h]=spline(fall,v)
      const nape=step(v,.25,.64),curl=step(t,.49,1),tip=step(t,.68,1)
      const turn=a+.27*sin(8*v-1.39)*(1-nape)+.06*sin(7*v+phase)
      const side=lerp(sin(turn),.9-1.8*u,nape)
      const flow=9*sin(9*v+4*u)+11*curl*sin(16*v+phase)
      const root=bell(v,.084,.103)*abs(2*u-1)
      const roll=(8+5*cos(3*phase))*step(t,.75,1)*sin(17*t+phase)
      const depth=h*cos(turn)-10+nape*(11*cos(12*v+phase)+2)
      const size=(8+19*step(v,0,.21))*(1-.1*nape-.36*step(t,.54,.95)-.54*step(t,.8,1))
      path.push([x+(w-9*root)*side+flow+roll,y-6*root,z+depth+11*tip*sin(15*v+phase),
        size+.18,(.5+.025*nape)*size+.12])
    }
    return path
  }
  const strokes=[]
  const ends=[.771,.862,.94,.892,.989,.951,.907,.95,.847,.814]
  for(let j=0;j<10;j++){
    const u=j/9,a=PI*(.5+u)
    const phase=u*7+.57*rand(),length=ends[j]-.027*rand()
    const path=wave(u,a,length,phase)
    strokes.push(path)
    strand(path,v=>[sin(a),1.4*(1-step(v,.025,.27)),cos(a)-1.27*step(v,.32,.69)],
      .94+.42*rand(),26,silk)
  }
  // Two temple sweeps on each side cross behind the ear and release
  // in smaller arcs. Let the underside turn in before the outside.
  const temple=[
    [12,122,20,5],[44,123,45,18],[73,102,61,21],[94,64,57,22],
    [101,27,44,21],[108,-6,26,22],[115,-34,-2,23],[116,-58,-35,22],
    [108,-79,-68,21],[98,-99,-99,20],[91,-118,-122,19],
    [91,-140,-140,20],[97,-164,-146,19],[104,-186,-147,18],
    [102,-207,-147,16],[89,-227,-151,14],[77,-246,-159,10],
    [73,-265,-171,5],[81,-281,-182,.2]]
  for(const s of sides){
    for(let j=0;j<2;j++){
      const phase=rand()*tau
      const path=temple.map(([x,y,z,w],i)=>{
        const t=i/(temple.length-1),neck=step(t,.3,.65),bend=step(t,.5,1)
        return [s*(x+6*j+5*sin(7*t+phase)-7*bell(t,.24,.146))+(s<0?18:1)*neck+11*bend*sin(9*t+s+2*j),
          y+4*j*bell(t,.1,.075)-(j*27+s*9)*bend,z-29*j-13*neck+(s<0?-10:5)*sin(PI*t)+7*bend*cos(14*t+phase),
          w+5*j*bell(t,.19,.087),w*(.93-.34*bend)]
      })
      strand(path,v=>[s*(.35+1.4*sin(PI*v)),.7*(1-v),1],.9+.3*rand(),21,silk)
    }
    // Wisps draw out the contour and taper back into the main volume.
    for(let j=0;j<2;j++){
      const phase=rand()*PI
      const path=temple.map(([x,y,z],k)=>{
        const t=k/(temple.length-1),d=step(t,.08,.51),bow=sin(t*PI)
        const r=.15+bow*(j?5.4:4.6)
        return [s*(x+bow*(20+8*sin(8*t+phase)))+(s<0?16:5)*d,y-12*t*j,
          z-25*j-13*d+11*bow*cos(10*t+phase)+(s<0?-10:3),r,r*.72]
      })
      strand(path,()=>[s,.3,.44],1+.23*rand(),16,fine)
    }
  }
  // Secondary folds share their parent stroke, part over a wave crest
  // and turn under again. This also breaks up the width of the ribbons.
  for(const j of [1,2,4,5,7,8]){
    const path=strokes[j].slice(2).map(([x,y,z,,h],k)=>{
      const v=k/16,bow=sin(PI*v)
      const r=.18+(j%2?7.4:5.8)*bow
      return [x+12*bow*sin(7*v+j),y-v,z-1.12*h*bow-6*bow,r,.72*r]
    })
    strand(path,()=>[0,.2,-1],1.41,15,fine)
  }
  // High side part to a swept-under fringe. Work in radial coordinates
  // above the real hairline, preserving a continuous, rounded canopy.
  function sweep(v,u){
    const t=spline([
      [-1.72+u*1.83,.41-.31*u,-15],
      [-1.21+u*1.76,.63-.33*u,2],
      [-1.03+u*1.72,.86-.31*u,10],
      [-.87+u*1.82,1.09-.35*u,14],
      [-.69+u*1.97,1.28-.34*u,12],
      [-.47+u*1.97,1.412-.23*u+.11*sin(4*u),7],
      [-.22+u*1.98,1.47-.16*u+.072*sin(5*u),2],
      [.064+u*1.94,1.456-.08*u+.068*sin(5*u),-9]],v)
    const a=t[0]
    // A small part over the near brow and a lower wisp on its far side.
    const p=t[1]-step(v,.36,.89)*(.116+.161*bell(a,.473,.237)+.038*bell(a,-.43,.14))
    return [sin(a)*sin(p),cos(p),cos(a)*sin(p),t[2]]
  }
  function front(v,u,d=0){
    const [x,y,z,h]=sweep(v,u)
    return [x*(102+h+d),34+y*(111+h+d),z*(109+h+d)-4]
  }
  patch(20,9,(j,v)=>{
    const u=j/19,rise=bell(v,.55,.37)
    const f=1.7*sin(u*61+v*5)+.68*sin(u*115-v*2)
    return vertex(...front(v,u,rise*(f-2)),(.68+.18*f)*rise,.12+.78*u,v)
  })
  for(let j=0;j<9;j++){
    const u=(j+.24*rand())/9,phase=rand()*tau
    const path=[]
    for(let k=0;k<10;k++){
      const v=k/9
      const peak=sin(v*PI),w=(15.6+2*rand())*peak
      path.push([...front(v,u+.02*sin(6*v+phase),1.92*peak),w+.1,w*(.40+.096*sin(phase))+.2])
    }
    strand(path,v=>sweep(v,u),.81+.46*rand(),10)
  }
  const fly=[[-55,104,62],[-63,88,81],[-51,72,94],[-24,56,108],[-6,54,110],[13,58,103],[24,65,99]]
  strand(fly.map(([x,y,z],i)=>[x,y,z,.2+2*sin(PI*i/6),1.6]),()=>[0,.52,1],1.23,11,fine)
  const point=[
    [-46,126,26,.3,.5],[-62,113,56,4,4],[-62,89,82,6,6],[-43,69,99,7,6],
    [-21,59,111,4,5],[6,56,109,3,4],[21,53,105,.3,.4]]
  for(let j=0;j<2;j++){
    const lock=point.map(([x,y,z,w,h],k)=>[x+5*j,y+3.8*j,z+(k===3?4:1),w*(1-.21*j),h])
    strand(lock,()=>[0,.52,1],.98+.17*j,10)
  }
  const wind=[
    [-28,140,22,.25,.35],[7,131,63,7,7],[30,110,82,9,10],[51,99,84,9,9],
    [72,82,76,8,8],[91,64,68,8,6],[97,50,48,4,4],[86,31,27,.1,.1]]
  for(let j=0;j<2;j++){
    const lock=wind.map(([x,y,z,w,h],k)=>[x-j*4,y-4*j+sin(4*k+j),z+2*j,w,h])
    strand(lock,()=>[0,.52,1],.73+.15*j,9)
  }
}

// The crown, nape and tapered fringe share a single pigment with the
// seeded crew member. The guides control the silhouette in head space.
// Parallel-transport the comb direction around tight bends, so a curled
// tip cannot spin a ribbon over or force a hard specular seam.
function coiffure(vertex,patch,shell,a,style,rand){
  const dusk=style==='dusk',male=a.male
  const dark=1-step(a.hairColor.g,.013,.39)
  const {Vector3:V}=T,norm=new V(),side=new V(),aim=new V(),up=new V(),old=new V()
  const high=1.03+.68*dark
  function wave([normal,gain,fine,path],tail=false){
    const section=fine?[[-1,0],[0,1],[1,0],[0,-.45]]:
      [[-1,0],[-.74,.69],[-.36,.81],[.03,1],[.39,.89],[.72,.57],[1,0],[.45,-.65],[-.52,-.76]]
    const rows=Math.max(7,path.length*2-3)
    const stripe=.58*rand(),variation=.116*rand()
    norm.fromArray(normal).normalize()
    let row
    patch(section.length,rows,(j,v)=>{
      if(!j){
        row=spline(path,v)
        const p=spline(path,max(0,v-.041)),q=spline(path,min(1,v+.041))
        aim.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize()
        side.crossVectors(norm,aim)
        if(side.lengthSq()<.023&&v)side.copy(old)
        if(v&&side.dot(old)<0)side.negate()
        if(v)side.normalize().lerp(old,.43)
        up.crossVectors(aim,side).normalize()
        old.copy(side.crossVectors(up,aim).normalize())
      }
      const [k,b]=section[j],w=k*max(.24,row[3]),d=b*max(.18,row[4])
      const x=row[0]+w*side.x+d*up.x,y=row[1]+w*side.y+d*up.y,z=row[2]+w*side.z+d*up.z
      const gleam=(.19+dark*.94)*bell(v,.45+variation-.08*k,.121)
      const light=(fine?.98:.97+.21*b+.09*cos(k*9))*(.64+.41*sin(PI*v)+gleam)
      const crest=step(y,90,170)
      const volume=male?(dusk?.22:.155):.12
      const fore=step(z,53,110)
      const lift=dusk&&!male?7*fore*step(y,56,98):0
      // Seat the wide end against the temple and bring the return
      // toward the brow. Leave space for the outside corner of the eye.
      const tuck=tail?0:step(abs(x),48,88)*step(45-z,0,51)
      const depth=fore*volume*16+bell(y,85,32)*step(z,71,108)*(male?2.6:3.9)
      const roll=male?step(z,52,97)*step(x,0,49)*(1-step(y,50,80))*14:0
      const space=!male&&dusk?Math.sign(x)*4*step(abs(x),40,61)*bell(y,29,23):0
      return vertex(x*(.996-.147*tuck)+space,y-crest*29*volume*3+lift-10*tuck,z-depth-roll,light*gain*high,stripe+.186*(k+1),v)
    },true)
  }
  for(const guide of guides[style+(male?'M':'F')])wave(guide)
  // A rolled root under the parted forelock joins the part to the
  // combed surface, keeping the shadow along the part narrow.
  patch(19,7,(j,v)=>{
    const t=lerp(-1.21,1.18,j/18),rise=sin(v*PI)
    const lay=step(t,-.69,-.166)
    const h=(male?(dusk?20:12):19)*rise**2*(.69+.41*lay)
    const [x,y,z]=shell(t,.10+.896*v,h-2.4)
    return vertex(x,y,z,(.88+.09*cos(j*3))*high,.056+.047*j,v)
  })
  if(male){
    // Comb the outer hair into the silhouette instead of ending each lock
    // above the scalp. The lower end blends under the existing nape.
    const fans=11
    for(let i=0;i<fans;i++){
      const u=i/(fans-1),alpha=1.21+3.91*u,part=sin(alpha)
      const strand=.27*rand(),turn=.09*rand()
      patch(7,9,(j,v)=>{
        const k=j/3-1,p=.045+.785*v
        const t=alpha+.235*k*(1-.66*step(v,.8,1))+.16*sin(PI*v+turn)
        const crest=sin(PI*v)
        const lift=7*crest*(1-.74*k*k)-8*step(v,.62,.95)
        const [x,y,z]=shell(t,p,lift,0)
        const slope=.93*(.97-.29*k*k)*(.88+.22*crest+.09*cos(k*8))
        return vertex(x-10*part*(1-v),y+4*crest,z+6*crest,slope*high,strand+j*.105,v)
      })
    }
    // Brush the two sides into the nape, clear of the ear and collar.
    for(let i=0;i<16;i++){
      const theta=1.009+i*.283
      const length=.91+.06*rand(),phase=rand()*.22
      patch(5,7,(j,v)=>{
        const k=j*.5-1,arc=sin(v*PI)
        const t=theta+k*.228*(1-.91*v**4)-sin(theta)*.36*arc
        const lift=-4+(8.4+6.7*arc)*(1-k*k)*arc
        const g=(.61+.53*arc)*(1.04-.29*k*k+.11*sin(k*9))*(.83+.31*dark)
        return vertex(...shell(t,.28+(length-.28)*v,lift,0),g,phase+j*.15,v)
      })
    }
    return
  }
  // Run the reflected band continuously over the crown, side and hem.
  // One connected sheet gives the waves a shared, rolled underside.
  // Positions are radial sections (Y, half breadth, rear depth, sweep).
  const lo=dusk?1.09:1.012,hi=tau-1.085
  const crown=[
    [159,0,0,0],[154,34,36,-.21],[140,65,69,-.15],[116,87,94,-.07],
    [84,98,108,.09],[58,105,118,.20],[28,109,124,.245],
    [0,111,127,.135],[-26,112,126,-.04],[-49,110,123,-.11]
  ]
  const contour=crown.concat(dusk?[
    [-68,109,122,-.12],[-87,106,121,-.095],[-106,104,116,-.05],
    [-125,102,108,.025],[-140,101,103,.069],[-153,99,102,.093],
    [-165,96,98,.095],[-173,95,95,.088],[-175,91,93,.095],[-172,88,85,.11],[-165,86,85,.116]
  ]:[
    [-64,108,124,-.089],[-74,105,120,-.042],[-79,99,118,.008],
    [-82,91,111,.053],[-80,86,107,.073],[-74,84,103,.082],[-69,82,102,.091]
  ])
  const waves=14,n=waves*5,edge=4
  const tank=dusk&&(a.uniform==='flight'||a.uniform==='engineering')
  // Let the temple locks roll under the side wave. The tips return
  // behind the ear, in the space above the shoulder.
  if(dusk)for(const s of sides){
    const path=[
      [78,83,42,3,2],[94,59,37,13,10],[104,22,32,19,14],
      [103,-13,28,21,14],[108,-43,-1,24,15],[111,-66,-29,21,13],
      [110,-83,-63,19,12],[106,-97,-95,15,9],
      [101,-112,-122,11,7],[92,-129,-151,.25,.3]
    ]
    wave([[s,0,.36],1.06,false,path.map(([x,y,z,w,d])=>[s*x,y,z,w,d])],true)
  }
  const tint=Array.from({length:waves+1},()=>rand()-.5)
  patch(n+1+2*edge,contour.length-1,(column,v)=>{
    const j=clamp(column-edge,0,n)
    const lip=abs(column-edge-j)/edge
    const u=j/n,t=lerp(lo,hi,u),back=max(0,-cos(t)),q=j/5
    const [level,width,depth,turn]=contour[Math.round(v*(contour.length-1))]
    const split=step(-level,-155,-79)
    const fall=step(-level,-24,150),tip=step(-level,dusk?71:26,dusk?169:83)
    const flow=turn*(.66+.32*sin(t*3))+.044*sin(9*v+2*t)-.048*tip*sin(3*t-v*5)
    const crest=sin(PI*v),theta=lerp(tau*u,t,split)+flow*split
    const ridge=cos(tau*q+.33*sin(v*8+t*3))
    const curl=sin(5*t+5*v)*tip
    const bow=step(v,.08,.36)*(1-.52*step(v,.74,.96))
    const relief=bow*(2.5*ridge+1.1*sin(t*17-v*9)+2.3*sin(t*4+v*7))
    const r=width+relief+curl*3
    const hem=step(v,.862,1)
    // The long layer flattens across the back and turns up sooner
    // when the uniform carries the taller tanks.
    const y=dusk?level+(tank?31*fall:0)+tip*(18*(1-back)+5*curl-1.32*ridge):
      level+tip*(3*curl+5*back-1.15*ridge)
    const t0=(1-2*u)*PI*.5
    const side=lerp(sin(theta),sin(t0),dusk?.73*fall:0)
    const frame=dusk?fall:0
    const taper=split*step(v,0,.34)
    const roll=lip*PI*.83
    const edgeRoll=taper*(1-cos(roll))
    const x=r*side+Math.sign(side)*(-5.1*edgeRoll+frame*5*sin(roll))
    const z=lerp((depth+relief)*cos(theta)-4-3*crest,
      -156-cos(t0)*20-relief*1.1-5*curl+8*hem,frame)+taper*(5*sin(roll)-4*lip)+frame*6*edgeRoll
    const shade=1.02+.105*ridge+.12*tint[Math.round(q)]+.038*sin(q*9+v*7)
    const light=.88+.29*bell(y,38+17*sin(4*t),27)+.2*bell(y,-59+13*sin(3*t+v),19)
    return vertex(x,y,z,high*shade*light*(1-.36*step(v,.80,1))*(1-.25*lip),.08+.84*u,v)
  },false,0)
}
