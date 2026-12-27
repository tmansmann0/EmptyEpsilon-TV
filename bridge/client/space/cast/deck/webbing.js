import {applique} from './applique.js'
import {color,mix,shade} from './geometry.js'

const {sin,cos,PI}=Math
const cross=[[-.5,-.0015,.44],[-.437,.00165,1.17],[0,.0016,.92],[.437,.00165,1.17],[.5,-.0015,.44]]

// Yarn follows the length of the strap. A single, raised selvage on each
// side catches the light all the way from the buckle to the back of the pack.
function woven(m,b,dye,point,gain,u,v,pin=true){
  const {total}=m.atlas
  const i=m.vertex(b,...point,dye,gain*1.47)
  if(pin)m.pin?.(i)
  // A narrow sample from the plain cross-grain. The straps have
  // their own weave instead of broad repeats of the jacket motifs.
  m.uv[i]=[(total-72+u*52)/total,.054+.892*v]
}

// A central rail lets each half turn over the uniform without the cloth
// passing through the metal on the tightest curve of a full chest.
export function mount(m,b,dye,x,y,z,w,h,d,angle=0){
  if(!m.pin)return m.box(b,dye,x,y,z,w,h,d,angle)
  const first=m.xyz.length/3,c=color(dye)
  const u=cos(angle),v=sin(angle)
  for(const [t,r,g] of [[-.5,.82,.6],[-.41,1,.96],[.41,1,1],[.5,.82,1.12]]){
    for(const k of [1,-1])for(const a of [-.5,0,.5]){
      const s=a*k*w*r
      m.vertex(b,x+s*u-t*h*v,y+t*h*u+s*v,z+k*d*r*.5,c,g)
    }
  }
  m.strip(first,6,4)
  for(const [i,j,k] of [[0,1,5],[1,4,5],[1,2,4],[2,3,4]])
    m.faces.push(first+i,first+k,first+j,first+18+i,first+18+j,first+18+k)
}

// Fit the ribbon after the body measurements settle. This keeps the
// weave width separate from the variation in the jacket's panel widths.
const front=[-.418,-.4,-.39,-.362,-.317,-.306,-.284,-.267,-.249,-.233,
  -.208,-.195,-.182,-.169,-.156,-.144,-.13,-.114,-.098,-.082,-.066,-.051,-.036,-.024,-.012]
const shoulder=[0,.105,.219,.355,.552,.81,1.13,PI/2,2.01,2.33,2.59,2.787,2.923,3.037,PI]
const back=[.013,.032,.066,.098,.13,.176,.205]
const rows=[...front.map(h=>[h,0]),...shoulder.map(t=>[0,t]),...back.map(h=>[-h,PI])]
const blend=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))

export function shoulderStrap(r,s,c){
  const {body:m,chest:b,fit,width}=r
  const first=m.xyz.length/3,dye=color(c)
  const top=.119*width+.13*(fit.shoulder-.188)
  const foot=.056+.235*(fit.waist-.108)
  const center=h=>{
    const t=clamp(-h/.41)
    return s*(blend(top,foot,t)-.009*sin(PI*t)**2)
  }
  const size=cross.length
  // Establish the waist weights at the same stations as the tunic.
  for(const [k,[y]] of rows.entries()){
    for(const [d,,g] of cross)woven(m,b,dye,[0,y,0],g,d,k/(rows.length-1),false)
  }
  m.strip(first,size,rows.length,false)
  const base=m.xyz.length/3
  applique(r,b,'latch')
  // Turn the selvedge in at the shoulder so there is no open gap
  // under the ribbon in profile. Its underside ends on the jacket.
  const begin=front.length-3,end=front.length+shoulder.length+1
  const edge=m.xyz.length/3
  for(let k=begin;k<=end;k++){
    for(let j=0;j<2;j++){
      const i=m.xyz.length/3,a=first+size*k+j*(size-1)
      woven(m,b,dye,[0,0,0],.37,j-.5,k/(rows.length-1),false)
      if(k===begin)continue
      if(j)m.faces.push(a-size,i-2,a,a,i-2,i)
      else m.faces.push(a-size,a,i-2,a,i,i-2)
    }
  }
  // Sample the final cut, after all sizing and the other trim have
  // settled. Each actor pays for the projection only once at creation.
  const settle=m.settle,project=m.jacketDepth
  m.settle=()=>{
    settle()
    const {xyz}=m
    const roll=clamp((fit.belly-fit.front+.004)/.023)
    const sag=.010*roll*roll*(3-2*roll)
    const lines=rows.map(([level,a])=>{
      const dy=(level+.308)/.062
      const h=level-(a?0:sag*Math.exp(-dy*dy))
      const v=sin(a),z=cos(a)
      const x=a?top*s+s*h*.28:center(h)
      const sample=u=>a>0&&a<PI?Math.max(project(x+u,h*z,a),
        .997*project(x+u,0,a+.081),.997*project(x+u,0,a-.081)):project(x+u,h*z,a)
      // Narrow the frontal span as the fabric turns into the side.
      // A central rail spans the convex panels without a long chord.
      const slope=(sample(.015)-sample(-.015))/.03
      const span=.042*(.59+.41/Math.hypot(1,slope))
      const rail=cross.map(([d])=>sample(d*span))
      return {x,h,v,z,span,rail}
    })
    for(let k=0;k<lines.length;k++){
      const {x,h,v,z,span,rail}=lines[k]
      const l=lines[k-1]||lines[k],next=lines[k+1]||lines[k]
      const breadth=span*.5+.25*(l.span+next.span)
      const tuck=k===0||k===lines.length-1?.016:0
      for(let j=0;j<size;j++){
        const [d,dz]=cross[j]
        const i=3*(first+k*size+j)
        const here=rail[j],lip=j===0||j===size-1
        // Smooth the hollow between neighbouring sections without
        // letting the centre sink through a high point on the jacket.
        const mean=.5*here+.25*(l.rail[j]+next.rail[j])
        const inset=lip&&k>=7&&k<=begin?.0023:0
        const out=Math.max(here,mean)+.0078+.002*v+dz-inset-tuck
        xyz[i]=x+d*breadth
        xyz[i+1]=h+v*out
        xyz[i+2]=z*out
        if(lip&&k>=begin&&k<=end){
          const p=3*(edge+2*(k-begin)+(j?1:0)),depth=blend(out-.0002,here-.00085,clamp(Math.min(k-begin,end-k)/3))
          xyz[p]=xyz[i]-d*.001
          xyz[p+1]=h+v*depth
          xyz[p+2]=z*depth
        }
      }
    }
    // Seat both metal panels across the actual angle of the tape.
    // The middle rail on the underside meets the woven face.
    const at=-.126,shrink=lines[front.indexOf(-.13)].span/.042
    for(let k=base;k<edge;k++){
      const i=k*3,dx=xyz[i]*shrink,h=at+xyz[i+1]-s*.19*dx
      const x=center(h)+dx
      xyz[i]=x
      xyz[i+1]=h
      xyz[i+2]+=project(x,h)+.0143
    }
  }
}

// Front placket meets the collar base. Raised lips are narrow enough to
// leave room for the ship badge and the shallow yoke chevron above it.
export function placket(r){
  const {body:m,chest:b,cloth,second,a}=r
  const dye=mix(cloth,second,.44),low=shade(dye,.62)
  const first=m.xyz.length/3,os=a.species==='osari'
  // Seam vertices coincide with each course of the tunic. Even on a
  // strongly curved front the zip remains proud of the surface.
  const path=[-.414,-.39,-.362,-.306,-.267,-.249,-.233,-.208,-.182,-.156,-.13,-.098,-.066,-.036,-.016,.002,.008,os?.012:.016]
  for(let j=0;j<path.length;j++){
    const y=path[j]
    for(const [x,dz,t] of [[-.006,-.001,.6],[-.005,.0015,1.06],[-.001,.0016,.95],[0,.0008,.61],
      [.001,.0016,.95],[.005,.0015,1.08],[.006,-.001,.6]]){
      const z=m.jacketDepth(x,y)
      woven(m,b,x===0?low:dye,[x,y,z+dz],t,x*31,j/(path.length-1))
    }
  }
  m.strip(first,7,path.length,false)
}
