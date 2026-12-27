import {mix,sides} from './geometry.js'

const {PI,cos,sin,abs,max,min,exp}=Math
const bell=x=>exp(-x*x)
const smooth=x=>{const t=max(0,min(1,x));return t*t*(3-2*t)}

// A cheek display sprouts from the outer head rail. The leading
// cartilage opens first, followed by the scalloped, pigmented web.
function fan(r,start,d,s,key){
  const {body:m,head,a}=r
  const base=m.xyz.length/3
  const dusk=mix(a.skin,'#301d3b',.55)
  const fin=mix(a.skin,a.hairColor,.21),pearl=mix(a.skin,a.hairColor,.58)
  const reach=.81+.23*a.extra
  for(let j=0;j<=18;j++){
    const t=j/18,h=5+9*t
    const p=3*(start+Math.floor(h)*d.step+(s>0?d.ear:0))
    const at=l=>m.xyz[p+l]+(m.xyz[p+3*d.step+l]-m.xyz[p+l])*(h%1)
    const x=at(0),y=at(1),z=at(2)
    const ray=j%6===0,scallop=(.926+.074*cos(t*6*PI))*(.28+.72*sin(t*PI)**.78)*reach
    const arc=(.54-t)*.046
    for(const [k,c,g] of [[0,dusk,.56],[.27,dusk,.85],[.52,fin,.87],[.91,fin,.81],[.946,pearl,.71],[1,pearl,.48]]){
      const u=scallop*k
      const i=m.vertex(head,x+s*(-.018+.072*u),y+arc*k+.032*u,
        z-.03-.147*u+.005*Number(ray)*k,ray&&k>.34?pearl:c,g*(ray?.96:.81))
      if(k)key.push([i,.032*s*u,.04*(.84-t)*u,.022*u])
    }
  }
  m.strip(base,6,19,false)
}

// Work in the portrait's own coordinate frame. A common continuous
// field carries both sides of the seam, the lining and separate lip roll.
export function saurianFace(r,parts,d,roll){
  const {kr,a,body:m,head}=r
  const {xyz:v,rgb,blink}=m
  const {columns:n,iris,upper,lower}=d
  const keys=m.faceKeys={Smile:[],Brow:[],GazeX:[],GazeY:[],Focus:[],Signal:[]}
  const start=parts[0].start,end=v.length/3
  const span=kr?12:14
  const limit=n*(iris+upper+lower)
  const glint=kr?18:54
  for(const s of sides){
    const base=parts[1].start+d.eye[s<0?0:1]
    const center=3*(base+((iris-1)*n+n-1)/2)
    const cx=v[center],cy=v[center+1]
    const pupil=base+limit
    const count=kr?22:108
    const dx=kr?.0085:.012,dy=kr?.0037:.0066
    for(let j=0;j<count;j++){
      const i=pupil+j,x=v[3*i]-cx,y=v[3*i+1]-cy
      const glimmer=j>=glint
      // The inlaid pupil tracks along the tangent of the convex lens.
      const xz=-s*(kr?.72:.78)-x*(kr?11:10)
      const yz=-(y-(kr?.001:.002))*(kr?19:24)
      keys.GazeX.push([i,dx,s*dx*(kr?.21:.24),dx*xz])
      keys.GazeY.push([i,0,dy,dy*yz])
      const focus=kr?-.44:-.235
      keys.Focus.push([i,x*focus,y*focus*.24,focus*(x*xz+y*.24*yz)])
      if(glimmer)for(let c=0;c<3;c++)rgb[3*i+c]*=1.5
    }
    // Etch the inner margin. Broad lid planes soften into a raised
    // brow on Exuari. The Kraylor lift the scute over the eye instead.
    for(let k=n*iris;k<limit;k++){
      const idx=base+k
      const top=k<n*(iris+upper)
      const row=Math.floor(k/n)-iris-(top?0:upper)
      const t=(k%n)/(n-1),w=sin(t*PI)
      const e=row/(top?upper-1:lower-1)
      const gain=row===0?.45:row===1?.74:1+.17*w
      for(let c=0;c<3;c++)rgb[3*idx+c]*=gain
      keys.Focus.push([idx,0,(top?-1:1)*w*(1-e)*(kr?.0013:.0038),.00034*w])
      if(top)keys.Brow.push(kr?[idx,0,(.0013+.0024*e)*w,.00079*w]:
        [idx,0,(.002*e+.009*sin(PI*e))*w,.0038*sin(PI*e)*w])
    }
    if(kr)for(let j=0;j<56;j++){
      // The two indexed portrait surfaces share vertex positions.
      // The skull owns the scute faces, the lining owns the eyelids.
      const i=parts[0].start+d.eye[s<0?0:1]+limit+22+j
      const t=Math.floor(j/8)/6,u=(j%8)/7
      const lift=(1-smooth((u-.34)/.66))*(.36+.64*sin(t*PI))
      keys.Brow.push([i,s*.0016*lift,(.015-.008*u)*lift,.003*lift])
    }
  }
  // Keep the glints buried throughout the last part of a blink.
  for(const [i] of blink){
    if(i<start)continue
    for(const j of d.eye){
      const n=i-j-parts[1].start-limit
      if(n>=0&&n<(kr?22:108))v[3*i+2]+=.00033
    }
  }
  for(let i=start;i<end;i++){
    const p=3*i,x=v[p],y=v[p+1],z=v[p+2],u=abs(x)
    const c=kr?-.077:-.073
    const mask=bell((y-c)/(kr?.035:.041))*smooth((z-(kr?.115:.064))/(kr?.046:.042))
    const corner=bell((u-(kr?.048:.078))/(kr?.033:.046))
    const t=mask*corner
    if(t>.001){
      const raise=(kr?.0092:.0178)*t
      keys.Smile.push([i,Math.sign(x)*t*(kr?.004:.009),raise,-.0034*t])
      if(!kr)v[p+1]+=.002*t
    }
    // A restrained signal pulsates through the rostrum. Give the lip
    // lining a shallow aperture and do not disturb the throat anchor.
    if(mask>.003){
      let h=(y-c)*4.8
      if(i>=roll){
        const j=(i-roll)%11,w=Math.floor((i-roll)/11)/span-1
        h=(j<=4?.104:-.054)*(1-w**4)*(kr?1:.49)
      }
      keys.Signal.push([i,.024*mask*x,.01*mask*h,.003*mask])
    }
  }
  if(!kr){
    for(const s of sides)fan(r,start,d,s,keys.Signal)
    return
  }
  // Swept canines emerge over the corners of the upper lip.
  for(const s of sides){
    const q=3*(roll+(span+8*s)*11+2)
    const x=v[q],y=v[q+1],z=v[q+2]
    const tooth=v.length/3,bone=mix(a.skin,'#f6deb5',.83)
    m.loft(head,bone,[[-.027,.0006,.0006,-s*.004,.002,.78],[-.014,.004,.004,-s*.002,.006,.94],
      [-.004,.0057,.005,0,.004,1.08],[.001,.0063,.005,0,-.001,.97],[.008,.005,.004,0,-.01,.55]],7)
    for(let i=tooth;i<v.length/3;i++){
      v[i*3]+=x;v[i*3+1]+=y;v[i*3+2]+=z
      keys.Smile.push([i,s*.0036,.0082,-.003])
      keys.Signal.push([i,0,.002,.002])
    }
  }
}
