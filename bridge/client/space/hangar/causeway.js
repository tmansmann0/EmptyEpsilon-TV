import { seedOf } from '../../hangar-traffic.js'
import { reach,dimensions,standOff } from './parking.js'

// Camera bearings and the four straight runs use the same handedness.
export const bearings=['bow','port','aft','starboard']
const {max,sin,cos,hypot,PI,floor}=Math
const half=PI/2, padding=standOff
export const sideOf=yaw=>bearings[((Math.round(-yaw/90)%4)+4)%4]
export function berths(ship) {
  const {span,back,bow}=dimensions(ship)
  return [
    {side:'bow',x:0,z:-bow-reach,y:0,yaw:0,r:bow+padding,length:span*2},
    {side:'port',x:-span-reach,z:0,y:0,yaw:half,r:span+padding,length:bow+back},
    {side:'aft',x:0,z:back+reach,y:0,yaw:PI,r:back+padding,length:span*2},
    {side:'starboard',x:span+reach,z:0,y:0,yaw:-half,r:span+padding,length:bow+back},
  ]
}

export function lanePlan(bays,bend=5.5) {
  const pieces=[]
  let total=0
  for(const [i,bay] of bays.entries()) {
    const prev=bays[(i+3)%4],next=bays[(i+1)%4]
    const a=prev.r-bend,b=next.r-bend
    const start=total
    total+=a+b
    const end=total
    total+=half*bend
    pieces.push({start,end,turn:total,a,b,bay,next})
  }
  function sample(s) {
    s=((s%total)+total)%total
    const {start,end,bay,a,b}=pieces.find(q=>q.turn>s)??pieces[0]
    const heading=bay.yaw
    const u=max(0,s-end)/bend
    const d=u>0?-b-bend*sin(u):a-(s-start)
    const width=bay.r-bend*(1-cos(u))
    const x=d*cos(heading)-width*sin(heading)
    const z=-width*cos(heading)-d*sin(heading)
    return {x,y:0,z,yaw:heading-half+u,side:bay.side}
  }
  return {length:total,pieces,sample}
}

const draw=(seed,key)=>seedOf(seed,key)/4294967296
// One dispatch for the entire ship. The sight gag is a single crossing,
// never a loop, never a separate dice roll per display or per frame.
export function unusualLoad(seed) {
  if((seedOf('misfit',seed)&127)!==0)return
  return {at:35+draw(seed,'rung')*1390,side:bearings[seedOf(seed,'gangway')%4]}
}

// The freight cart's pallet sits aft of its pivot. The stopping point
// aligns the actual case with the roller bed at each transfer cabinet.
export function transferPoints(route,ports) {
  const result=[]
  for(const side of [-1,1]){
    const port=ports.find(p=>Math.sign(p.x)===side)
    if(!port)return []
    const piece=route.pieces[side===-1?1:3]
    const at=piece.start+piece.a-side*port.z+1.228
    if(at<piece.start+2.34||at>piece.end-2.34)return []
    result.push({at,side,z:port.z,x:side*piece.bay.r})
  }
  return result
}

function serviceRun(job,d,speed,stops){
  job.load=d>=stops[0].at && d<stops[1].at?1/3:0
  for(const {at,side} of stops) {
    const gap=d-at,r=Math.abs(gap)
    if(r>=13)continue
    const t=gap/speed,hold=3.16*speed
    const span=13-hold,u=max(0,r-hold)/span
    job.speed=speed*u*(78*(1-u)+span*(3*u-2))/span
    job.d=at+Math.sign(gap)*u*u*(13*(3-2*u)+span*(u-1))
    const ease=t=>(t=Math.min(1,max(0,t)),t*t*(3-2*t))
    job.transfer=side
    job.active=ease((4.91-Math.abs(t))/1.75)
    // The same crate stays on the fork until it is inside the hatch.
    const fraction=ease(.5+t*side/4.22)
    job.slide=5.46*fraction
    job.load=fraction<1?1/3:0
    break
  }
}

export function dispatch(crew,route,stops=[]) {
  const {seed,robots}=crew
  if(!robots.length)return ()=>[]
  const surprise=unusualLoad(seed)
  const types=[...robots,...robots,'freight','freight','courier']
  const count=max(3,Math.round(route.length/(29+draw(seed,'traffic')*15)))
  const spacing=route.length/count
  const speed=1.14+draw(seed,'motor')*.53
  const offset=draw(seed,'shift')*spacing
  const fleet=Array.from({length:count},(_,id)=>{
    const n=seedOf(seed,id,'load')
    const kind=id===0?'freight':types[n%types.length]
    return {id,kind,load:(n>>>8)%4/3,seed:n}
  })
  const passing=surprise&&route.pieces.find(p=>p.bay.side===surprise.side)
  const rare=passing&&Math.round((surprise.at*speed+offset-passing.start-passing.a)/spacing)
  return (t,near)=>{
    const movers=[]
    const progress=t*speed+offset
    for(let j=0;j<count;j++) {
      const lap=floor(progress/spacing)-j
      const d=progress-lap*spacing
      const job={...fleet[(lap%count+count)%count],d,speed,active:0,slide:0}
      if(passing && lap===rare && d>=passing.start&&d<passing.turn){
        job.kind='ladder'
        job.active=1
      }else if(job.kind==='freight'&&stops.length===2)serviceRun(job,d,speed,stops)
      const p=route.sample(job.d)
      if(near&&hypot(near.x-p.x,near.z-p.z)>near.range)continue
      // The body, paint, load and wheel phase survive the wrap to lap two.
      job.distance=job.d+Math.floor(lap/count)*route.length
      movers.push({...p,...job})
    }
    return movers
  }
}
