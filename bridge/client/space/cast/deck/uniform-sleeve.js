import {bridge} from './shoulders.js'
import {color,mix,tau} from './geometry.js'
import {yokeCount} from './yoke.js'

// Sew the gauntlet, rank bands and service sleeve into the same strip.
// All the braid turns on one frame above the twist of the humerus.
export function servicePattern(r,arm){
  const {a,cloth,second}=r,{A,B,w}=arm
  arm.service=true
  const wool=mix(cloth,second,.218),gold=color(a.trim),leather=color('#1c2531')
  const fore=mix(second,wool,.24),fold=mix(second,wool,.781)
  const facing=mix(second,cloth,r.fit.osari?.32:.45)
  const high=a.uniform==='command'||a.uniform==='flight'
  const h=high?-.177:-.189,c=-A-B
  const path=[]
  function row(y,x,ink,gain=1,depth=.004){
    path.push([y,x*w,(x+depth)*w,0,0,gain,ink])
  }
  row(c-.004,.027,leather,.64,0)
  row(c,.041,leather,.87)
  row(c+.035,.045,leather,1)
  row(c+.039,.046,gold,.78)
  row(c+.051,.047,gold,1.03)
  row(c+.053,.047,leather,.67)
  row(c+.065,.047,leather,.85)
  row(c+.068,.040,fore,.82)
  const inset=path.length-1
  row(c+.096,.043,fore,.98)
  row(-A-.137,.048,fore,1.025)
  row(-A-.096,.053,fore,1.03)
  row(-A-.065,.054,mix(fore,fold,.41))
  const foldStart=path.length-inset
  row(-A-.043,.054,mix(fore,fold,.79),.978)
  row(-A-.021,.055,fold,1.015)
  const bend=path.length-inset
  row(-A,.053,mix(fold,wool,.57),.967)
  row(-A+.023,.056,mix(fold,wool,.86),.993)
  row(-A+.068,.058,wool,1.04)
  const ease=[0,0,0,.084,.235,.458,.741,1,.712,.15]
  row(-.225,.059,wool,1.05)
  row(-.205,.059,wool,1.02)
  // Independent paint at coincident edges keeps the braid sharp.
  // compact() drops the collapsed strips after the normals are pinned.
  const top=h+(high?.038:.036)
  row(h,.060,wool,.84)
  row(h,.060,gold,.93)
  row(h+.009,.061,gold,1.06)
  row(h+.009,.061,facing)
  row(h+.030,.063,facing)
  row(h+.030,.063,gold)
  row(top,.064,gold,1.05)
  row(top,.064,facing)
  row(-.124,.065,facing)
  return {path,inset,ease,fold:foldStart,bend}
}

const step=yokeCount+1
const rim=[
  [15,0],[15,1],[15,2],[14,2],[13,2],[12,2],[11,2],[11,1],
  [11,0],[11,-1],[11,-2],[12,-2],[13,-2],[14,-2],[15,-2],[15,-1]
]
const stages=[[.218,.423],[.415,.716],[.628,1.265],[.839,1.673]]
function curve(a,b,c,d,t){
  const u=1-t
  return a*u*u*u+3*t*u*(b*u+c*t)+d*t*t*t
}

export function joinUniform(r){
  const {body:m,chest,joint}=r
  const {xyz,faces,skinEnd:first}=m
  // The final course here is the first turn of the collar. Keep the
  // boundary vertices so the harness stays pinned to the same triangles.
  function opening(i){
    const t=i-first
    return t>=11*step&&t<16*step&&Math.abs(t%step%16-8)<=2
  }
  let dst=faces.indexOf(first)
  for(let i=dst;i<faces.length;i+=3){
    if(opening(faces[i])&&opening(faces[i+1])&&opening(faces[i+2]))continue
    faces[dst++]=faces[i];faces[dst++]=faces[i+1];faces[dst++]=faces[i+2]
  }
  faces.length=dst
  for(const arm of r.arms){
    const {upper,cap,side:s,w,label,rim:start}=arm
    const {x,y}=upper.position
    arm.knit=true
    arm.raise=.24
    arm.shrug=.014
    arm.blade=joint(chest,'Scapula'+label)
    arm.axilla=joint(arm.blade,'Axilla'+label)
    arm.gills=r.fit.osari
    const biceps=arm.biceps=joint(upper,'Biceps'+label)
    const twist=arm.twist=[joint(upper,'HumerusLow'+label)]
    const socket=joint(biceps,'Socket'+label,-x,-y)
    const deltoid=joint(cap,'Deltoid'+label,-x,-y)
    // The plain cloth below the braid eases from the elbow fold
    // to the upper arm. Carry the rank tape on one rigid frame.
    for(let i=arm.firstSoft;i<start+13;i++){
      const row=Math.floor((i-arm.firstSoft)/13)
      m.joints[4*i]=(row===0?arm.clothFold:row===1?twist[0]:biceps).slot
      // Let the cloth relax above the joint. Stopping the pressure
      // abruptly below the braid would leave a shelf inside the fold.
      const d=arm.A+xyz[3*i+1]
      const pressure=Math.max(0,1-(d-.091)/.092)
      if(row>0&&pressure>0)m.blend.push([i,arm.clothFold.slot,pressure])
      if(row>2&&xyz[3*i+1]===xyz[3*(i-13)+1])m.panelSeams.push([i-13,i])
    }
    const from=rim.map(([k,j])=>first+k*step+16+s*(8-j))
    // Tuck the underside of the armhole closely beneath the uniform.
    // Turn the front and rear of the sleeve head into the shoulder line.
    for(let j=0;j<16;j++){
      const a=3*from[j],q=Math.cos(j*tau/16),f=Math.sin(j*tau/16)
      const under=Math.max(0,-q),fold=Math.max(0,f)*under
      xyz[a]=x-s*w*(.029+.012*q+.052*under*under+.014*Math.max(0,-f)**2+.006*fold)
      xyz[a+1]=-.038+.058*q-.011*under
      xyz[a+2]=f*(.064*w+.009)-.001-.017*fold
    }
    const facing=mix(r.second,r.cloth,r.fit.osari?.32:.45)
    const end=Array.from({length:12},(_,j)=>start+(18+s*(3-j))%12)
    const firstRing=xyz.length/3
    let prev=from
    for(const [t,weight] of stages){
      const paint=mix(r.cloth,facing,t*t*(3-2*t))
      const next=end.map((edge,j)=>{
        const k=4*j/3,l=Math.floor(k),u=k-l
        const at=axis=>(1-u)*xyz[3*from[l]+axis]+u*xyz[3*from[l+1]+axis]
        const q=Math.cos(j*tau/12),f=Math.sin(j*tau/12)
        const top=Math.max(0,q),under=Math.max(0,-q)
        const a=curve(at(0),x+s*w*(.001-.06*under*under),x+s*w*(.104*top-.084*Math.min(.76,under)),x+s*w*.065*q,t)
        const b=curve(at(1),at(1)-.001*top-.018*under,y+.018*top-.089*under,y-.124,t)
        const c=curve(at(2),.083*w*f,.085*w*f,w*.069*f,t)
        // Tuck the armhole under the shoulder blade and ease the cloth
        // outward again before the rank tape. Allow extra depth under
        // the leading edge for reaches across a broad chest.
        const roll=.221*t*(1-t)*(t-.49)*(f*f+under*under)
        // Leave a little room either side of the first turn. The
        // next turn carries the deltoid past the front of the fold.
        const front=Math.max(0,f),rear=Math.max(0,-f)
        const face=front*(under+.2)
        const ease=(.015*face+.012*rear)*Math.max(0,.5-t)
          +.08*Math.max(0,t-.42)*(1-t)*face
        const reach=.08*t*(1-t)*(t-.55)*front*under
        const inner=under>.65?arm.axilla:arm.blade
        const v=m.vertex(weight<1?inner:deltoid,a+s*(roll+ease),b,c+reach,paint,1.46*(1-.22*under+.051*top))
        const uv=m.uv[edge]
        m.uv[v]=[uv[0],.95-.19*(1-t)]
        m.blend.push([v,weight<1?deltoid.slot:socket.slot,weight%1])
        return v
      })
      bridge(faces,prev,next,s)
      prev=next
    }
    // Carry each side's shading across the lowest course. At full
    // lift the axilla turns almost a quarter-turn relative to the
    // ribs, but neither surface should light like a sharp ridge.
    const marks=m.markNormals??=[]
    for(let j=7;j<=9;j++){
      const v=from[j]
      marks.push([v,v,v-step,v-2*step,.25,.34])
    }
    for(let j=4;j<=8;j++){
      const v=firstRing+j
      const hold=j===6?.14:j===4||j===8?.56:.34
      marks.push([v,v,v+end.length,v+2*end.length,hold,.73*(1-hold)])
    }
    const seam=end.map(i=>{
      const j=3*i
      const v=m.vertex(socket,x+xyz[j],y+xyz[j+1],xyz[j+2],facing)
      m.uv[v]=m.uv[i]
      m.panelSeams.push([v,i])
      for(let d=0;d<3;d++)m.rgb[3*v+d]=m.rgb[j+d]
      return v
    })
    bridge(faces,prev,seam,s)
  }
}
