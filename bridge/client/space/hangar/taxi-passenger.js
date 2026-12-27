import {taxiEntrance} from './taxi.js'
import {ease,mix,clamp} from './choreography.js'

const {PI,sin,cos,min,max}=Math
const [deck,lower,upper,sill]=taxiEntrance
export const alightTime=5.48,boardTime=4.42

// Positions are sole centres in the Kite's cabin, not animation frames.
// A boot stays put until its partner has taken the passenger's weight.
// The inside floor is 35 mm higher than the sill.
const right=[
  [0,0,.804,.807,-.52,0],
  [.32,1.04,1.031,.807,-.491,.69],
  [1.64,2.24,sill[0],sill[1],-.49,1],
  [2.96,3.69,lower[0],lower[1],-.49,1],
  [4.49,5.26,deck[0],0,-.49,1]
]
const left=[
  [0,0,.518,.807,-.526,0],
  [1.04,1.64,.808,.807,-.75,1],
  [2.24,2.96,upper[0],upper[1],-.75,1],
  [3.69,4.49,2.286,0,-.75,1]
]
// On the climb the boots occupy opposite sides of the same step. On
// reaching the seat each pivots in turn, without dragging a planted heel.
const boardRight=right.map(([a,b,x,y,z,w],i)=>[a,b,x,y,i?-.75:z,w])
const boardLeft=left.map(([a,b,x,y,z,w],i)=>[a,b,x,y,i?-.49:z,w])
// Keep the wider hip on the vestibule side of the seat arm. The body
// starts to descend while the free boot is still travelling outwards.
const spine=[
  [0,.661,1.271,-.005],[.32,.661,1.271,-.005],[.73,.701,1.106,-.185],
  [1.09,.789,.807,-.405],[1.63,.935,.807,-.59],[2.24,1.154,.786,-.649],
  [2.94,1.488,.581,-.595],[3.68,1.78,.315,-.648],[4.49,2.08,.055,-.588],
  [5.26,2.367,0,-.63],[alightTime,deck[0],0,deck[2]]
]
function path(t,i){
  let k=0
  while(k+2<spine.length&&spine[k+1][0]<t)k++
  const a=spine[k],b=spine[k+1],h=b[0]-a[0],u=clamp((t-a[0])/h)
  const slope=(p,q)=>(q[i]-p[i])/(q[0]-p[0])
  function tangent(p,q){
    const v=slope(p,q),w=slope(a,b)
    return v*w>0?2*v*w/(v+w):0
  }
  const l=k?tangent(spine[k-1],a):0,r=k+2<spine.length?tangent(b,spine[k+2]):0
  return mix(a[i],b[i],ease(u))+u*(1-u)*h*((1-u)*l-u*r)
}

function shoe(f,index,keys,t,board){
  let i=1
  while(i+1<keys.length&&t>keys[i][1])i++
  const a=keys[i-1],b=keys[i],u=clamp((t-b[0])/(b[1]-b[0]))
  // On descent the toe goes beyond the riser before dropping. In
  // reverse the foot first lifts vertically, then lands on the tread.
  const steps=b[3]<a[3]-.15,along=ease(steps?u/.628:u)
  const y=mix(a[3],b[3],ease(steps?(u-.44)/.56:u))+(steps?.092:.063)*sin(u*PI)**2
  const x=mix(a[2],b[2],along),z=mix(a[4],b[4],along)
  const angle=mix(a[5],b[5],ease(u))*PI*.5
  const yaw=PI+(board?angle:-angle)
  const c=cos(f.yaw),s=sin(f.yaw)
  const ax=(x-f.x)*c-(z-f.z)*s,az=(z-f.z)*c+(x-f.x)*s
  f[index]=f.x-az
  f[index+1]=y
  f[index+4]=ax
  f[index+5]=yaw-f.yaw
}
export function taxiPassenger(f,elapsed,board){
  const t=board?alightTime*(1-clamp(elapsed/boardTime)):min(alightTime,max(0,elapsed))
  f.cab=true
  f.x=path(t,1)
  f.y=path(t,2)
  f.z=path(t,3)
  f.sit=1-ease((t-.33)/.89)
  f.pivot=ease((t-.69)/1.04)
  f.yaw=PI+(board?1:-1)*f.pivot*PI/2
  f.press=ease(t/.42)*ease((1.36-t)/.59)
  f.bend=.029*ease((t-1.31)/.73)*ease((5.38-t)/.61)
  f.balance=sin(PI*clamp((t-1.46)/3.94))
  f.swing=sin((t-2.28)*4.28)*f.balance
  f.look=ease(t/.53)*ease((2.12-t)/1.03)*(board?1:-1)
  f.relax=ease((t-5.14)/.34)
  // When climbing in the other direction, the near boot belongs to
  // the other leg. Keep the original seat stance until the rider rises.
  shoe(f,0,board?boardRight:right,t,board)
  shoe(f,2,board?boardLeft:left,t,board)
  return f
}
