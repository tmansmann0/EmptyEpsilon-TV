import { lanePlan,bearings } from './causeway.js'

const {sin,cos,atan2,tan,PI,hypot}=Math
const half=PI/2
// A truck turns out of the one-way perimeter onto the right side of the
// access road. A second curve joins the next perimeter in the same direction.
// All distances, including those used to articulate trailers, are arc length.
const radius=13.5
const lane=3.07
const axis=angle=>({x:cos(angle),z:sin(angle)})
const along=(p,v,d)=>({x:p.x+d*v.x,z:p.z+d*v.z})
const delta=(a,b)=>atan2(sin(b-a),cos(b-a))
export function perimeter(site) {
  const path=lanePlan(bearings.map((side,i)=>({side,r:(i%2?site.w:site.d)-.85,yaw:i*half})),14.7)
  const c=cos(site.yaw),s=sin(site.yaw)
  return {...path,site,sample(d){
    const p=path.sample(d)
    return {x:site.x+c*p.x+s*p.z,z:site.z+c*p.z-s*p.x,angle:half-p.yaw-site.yaw}
  }}
}
function junction(loop,side,u) {
  const piece=loop.pieces[side]
  const d=piece.start+piece.a+u
  if(d<piece.start||d>piece.end)return
  return {...loop.sample(d),loop,d,side}
}
function turn(p,angle,arc) {
  const center=along(p,axis(angle+half),radius)
  const length=arc*radius
  return {length,sample(s){
    const theta=angle+s/radius
    return {x:center.x+radius*sin(theta),z:center.z-radius*cos(theta),angle:theta}
  }}
}
function channel(a,b) {
  const dx=b.x-a.x,dz=b.z-a.z
  const angle=atan2(dz,dx),v=axis(angle)
  const A=delta(a.angle,angle),B=delta(angle,b.angle)
  if(A<.5||B<.5||A>2.54||B>2.54)return
  const from=a.d-lane/sin(A)-radius*tan(A/2)
  const to=b.d+lane/sin(B)+radius*tan(B/2)
  if(from<a.loop.pieces[a.side].start || to>b.loop.pieces[b.side].end)return
  const first=turn(a.loop.sample(from),a.angle,A)
  const line=first.sample(first.length)
  const end=b.loop.sample(to)
  const center=along(end,axis(b.angle+half),radius)
  const tail=along(center,axis(angle-half),radius)
  const straight=(tail.x-line.x)*v.x+(tail.z-line.z)*v.z
  if(straight<1)return
  const last=turn(tail,angle,B)
  const length=first.length+straight+last.length
  return {a:a.loop,b:b.loop,from,to,first,straight,last,length,sample(s){
    if(s<first.length)return first.sample(s)
    s-=first.length
    if(s<straight)return {...along(line,v,s),angle}
    return last.sample(s-straight)
  }}
}
export function link(a,i,u,b,j,v) {
  const p=junction(a,i,u),q=junction(b,j,v)
  if(!p||!q)return
  const out=channel(p,q),back=channel(q,p)
  if(!out||!back)return
  // Reserve the swept pavement for both directions. No parked hull or
  // walking route may be placed across this space by the infill pass.
  const blocks=[]
  for(const road of [out,back]){
    const {first,last}=road
    const span=(p,q,h=3.4)=>{
      const dx=q.x-p.x,dz=q.z-p.z
      blocks.push({type:'access',x:(q.x+p.x)/2,z:(q.z+p.z)/2,
        w:hypot(dx,dz)/2+.62,d:h,yaw:atan2(-dz,dx)})
    }
    span(first.sample(first.length),last.sample(0))
    for(const arc of [first,last]){
      const n=Math.ceil(arc.length/6)
      for(let k=0;k<n;k++)span(arc.sample(arc.length*k/n),arc.sample(arc.length*(k+1)/n),3.85)
    }
  }
  return {out,back,blocks}
}

// Each junction is specified by the two berth numbers, the side on each
// and the signed distance from its midpoint. The two styles have different
// tram pillar spacing and use different spans for the east/west overpasses.
const local=[
  [1,0,42,4,2,58], [2,0,126,5,2,29], [3,0,-84,6,2,0],
  [4,1,-49,7,2,-6], [4,0,0,10,1,10],
  [5,0,-58,8,2,6], [8,1,-10,11,0,12],
  [6,0,58,9,3,10], [6,0,-43,12,1,-20],
]
const expressways={
  orbital:[[1,1,-112,2,2,147,0],[1,3,112,3,1,156,1]],
  carrier:[[4,1,66,5,3,49,0],[4,3,0,6,1,-49,1]],
}

function grade(road,street) {
  const p=road.first.sample(road.first.length),c=cos(p.angle)
  const mid=(street.x-p.x)/c
  const span=11.6/Math.abs(c)
  const ramp=Math.min(mid,road.straight-mid)-span-1
  const top=7.6
  if(ramp<53)throw Error('Insufficient clearance at busway')
  const at=road.first.length+mid
  road.span={at,ramp,span,top,street}
  road.height=s=>{
    const u=Math.min(1,Math.max(0,1-(Math.abs(s-at)-span)/ramp))
    return top*u*u*(3-2*u)
  }
}

// A spanning tree of paired slip roads joins every apron perimeter. At a
// junction follow the outward lane, visit the connected stands, then return
// on the other side of the median. There is no teleport at a route boundary.
export function linkedRoads(berths,style,streets) {
  const rings=berths.map(perimeter)
  const edges=[],blocks=[]
  for(const [i,s,u,j,t,v,bridge] of [...local,...expressways[style]]){
    const pair=link(rings[i-1],s,u,rings[j-1],t,v)
    if(!pair)throw Error('Impossible access road between '+i+' and '+j)
    const {out,back}=pair
    if(bridge!==undefined)for(const road of [out,back])grade(road,streets[bridge])
    edges.push(out,back)
    blocks.push(...pair.blocks)
  }
  const pieces=[]
  let length=0
  function append(lengthHere,piece) {
    if(lengthHere<=0)throw Error('Overlapping slip roads')
    pieces.push({...piece,start:length,end:length+lengthHere})
    length+=lengthHere
  }
  const ahead=(d,period)=>(d+period)%period
  let road=edges[0]
  do {
    append(road.length,{road})
    const ring=road.b,from=road.to
    const next=edges.filter(r=>r.a===ring).sort((p,q)=>
      ahead(p.from-from,ring.length)-ahead(q.from-from,ring.length))[0]
    append(ahead(next.from-from,ring.length),{ring,from})
    road=next
  }while(road!==edges[0])
  if(pieces.length!==edges.length*2)throw Error('Disconnected apron')
  // Map a stop or crossing on a straight to its address on the shared route.
  // Omit crossings where the curb was cut away for a turning lane.
  function address(site,side,u=0,margin=0) {
    const ring=rings[site.bay-1],p=ring.pieces[side]
    if(u-margin < -p.a || u+margin>p.b)return
    const d=p.start+p.a+u
    for(const part of pieces)if(part.ring===ring){
      const s=part.start+ahead(d-part.from,ring.length)
      if(s>=part.start+margin && s<=part.end-margin)return s
    }
  }
  function sample(distance) {
    const s=ahead(distance%length,length)
    let lo=0,hi=pieces.length-1
    while(lo<hi){
      const j=(lo+hi)>>1
      if(s>=pieces[j].end)lo=j+1
      else hi=j
    }
    const {road,ring,start,from}=pieces[lo]
    const d=s-start
    const p=ring?ring.sample(d+from):road.sample(d)
    p.y=road?.height?.(d)??0
    return p
  }
  return {length,pieces,blocks,edges,address,sample}
}
