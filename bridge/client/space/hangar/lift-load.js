import {seedOf} from '../../hangar-traffic.js'
import {ease,mix} from './choreography.js'

// Box axes before the quarter turn onto the lift. Measurements include
// the boots and both handles. Mass is the packed weight in kilograms.
const parcel=[.283,.164,.17],trunk=[.283,.283,.292],spar=[.531,.216,.168]
export const caseSize=kind=>kind==='spar'?spar:kind==='trunk'?trunk:parcel
const masses=[11.7,9.3,5.4,6.2]
const track=.223
// Shared contact dimensions for the model, handle, impact and reload.
export const railHeight=.23,handle=-1.107,bed=.868,gripX=.228

// An optics carrier takes two adjacent stations on the same rail.
// The hamper instead straddles both rails at a single station. Neither
// can be loaded across a case which is already on the near rail.
export function cargoList(job){
  const {sa,sb,from,to,seed,spacing,count}=job
  const left=sa*from.pad.s,right=-sb*to.pad.s
  const style=seedOf(seed,'shipment')%7
  const long=count<=5&&(style===3||style===0)
  const wide=count<=5&&(style===1||style===5)
  const list=[]
  function slot(side,row,kind){
    const i=list.length,lot=seedOf(seed,'seal',i)
    const take=(job.loadAt??job.start)+42.1+spacing*i
    const size=caseSize(kind)
    const mass=kind==='spar'?13.6:kind==='trunk'?8.9:masses[lot&3]
    const impact=job.out?.impact
    const reload=impact?.spill.loads.find(r=>r.item.lot===lot)?.recovery
    const reset=reload?impact.time+impact.response.start+reload.set:Infinity
    list.push({reset,reverse:!!reload?.reverse,side:reload?.side,x:track*left*side,z:row*.606,lot,take,size,mass,kind,rail:kind==='trunk'?.113:track})
  }
  if(long){
    if(count>=4)slot(-1,1)
    if(count>=3)slot(-1,0)
    if(count===5)slot(-1,-1)
    slot(1,.5,'spar')
    slot(1,-1)
  }else{
    if(wide)slot(0,1,'trunk')
    const rows=wide?2:3
    const first=list.length
    for(let i=first;i<count;i++)slot(i+rows<count?-1:1,1-first-(i-first)%rows)
  }
  // For either direction of arrival, unload the accessible cases first.
  const sequence=list.slice().sort((a,b)=>(b.x-a.x)*right||a.z-b.z)
  for(const [i,item] of sequence.entries())item.give=(job.drop??job.arrive)+31.1+i*spacing
  return list
}

// A short pop-up transfer table sits under each pair of slots. The
// tray lifts only after the clamps close and settles before they open.
export function rollerX(job,item,t){
  const r=ease((t-item.take-3.08)/1.36),l=ease((t-item.give+2.12)/1.36)
  const x=t>=item.reset?mix(item.rail*item.side,item.x,ease((t-item.reset-.69)/1.36)):
    mix(item.rail*job.sa*job.from.pad.s,item.x,r)
  return mix(x,-item.rail*job.sb*job.to.pad.s,l)
}

export function rollerLift(job,item,t){
  const up=item.x!==item.rail*job.sa*job.from.pad.s
  const off=item.x!==-item.rail*job.sb*job.to.pad.s
  const rise=up?ease((t-item.take-2.72)/.36)*ease((item.take+4.8-t)/.36):0
  const fall=off?ease((t-item.give+2.48)/.36)*ease((item.give-.4-t)/.36):0
  const reloaded=t>=item.reset&&item.x!==item.rail*item.side?
    ease((t-item.reset-.33)/.36)*ease((item.reset+2.41-t)/.36):0
  return .0315*(rise+fall+reloaded)
}
