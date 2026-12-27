import {surfaceProbe} from './skid-contact.js'
import {airframe} from './skid-airframes.js'
import {Vector3 as V,Quaternion as Q} from 'three'
import {clamp,ease} from './choreography.js'
import {shells} from './skid-shells.js'
const {min,max,PI,sin,cos,hypot}=Math

function rest(part){
  const p=new V(),q=new Q()
  part.sample(part.time+part.duration+1,p,q)
  return {p,q,part}
}

// Find an open column for the lift. A shoe can skid *under* its owner.
// Draw it out horizontally first, keeping the same face on the deck.
function silhouette(body,model){
  const {vertices}=shells[model],pts=[]
  for(let i=0;i<vertices.length;i+=3){
    const p=new V().fromArray(vertices,i).multiplyScalar(.01).applyQuaternion(body.q).add(body.p)
    pts.push(p)
  }
  const planes=[]
  for(let i=0;i<24;i++){
    const c=cos(i*PI/12),s=sin(i*PI/12)
    let d=-Infinity
    for(const p of pts)d=max(d,p.x*c+p.z*s)
    planes.push([c,s,d])
  }
  return (x,z,r)=>planes.some(([a,b,d])=>x*a+z*b>d+r)
}

function clearSpot(start,open,r){
  for(let d=0;d<48;d+=1.5){
    for(let i=0;i<24;i++){
      const a=i*PI/12
      const x=start.x+cos(a)*d,z=start.z+sin(a)*d
      if(open.every(test=>test(x,z,r)))return new V(x,start.y,z)
    }
  }
  return start.clone()
}

// The tender must reach a belly plate from the side. Test the
// receiving column and a route in under the wing against the lifted
// hull and its neighbour. Also reserve the return stroke of the tool.
function approach(aim,normal,open,probes,r,high){
  const tmp=new V(),near=new V()
  function safe(a,b,radius){
    let pos=0
    const d=a.distanceTo(b)
    while(pos<d){
      tmp.copy(a).lerp(b,pos/d)
      const gap=min(probes[0].near(tmp,radius+4.6,near),probes[1].near(tmp,radius+4.6,near))
      if(gap<radius)return false
      pos+=max(.12,min(4.55,gap-radius))
    }
    return true
  }
  const below=normal.y<-.19
  const gate=aim.clone().addScaledVector(normal,3.68)
  gate.y=max(max(1.63,r+.35),gate.y-(below?1.69:0))
  const side=new V(-normal.z,0,normal.x).normalize()
  const angle=Math.atan2(normal.z,normal.x)
  const direct=gate.clone().setY(high)
  const overhead=!below&&safe(gate,direct,r)
  // For a tight gap, move the robot to the side of the load.
  let fallback
  for(const [reach,y,shift] of [[3.89,below?-1.3:2.27,0],[2.96,1.61,-2.69],[2.96,1.61,2.69],
    [2.41,-2.1,2.57],[2.41,-2.1,-2.57],[2.71,.18,0],[1.99,3.42,0]]){
    const hand=normal.clone().multiplyScalar(reach).addScaledVector(side,shift)
    hand.y=max(1.22-gate.y,1.22-aim.y,hand.y+y)
    const out=gate.clone().add(hand),source=aim.clone().add(hand)
    const grip={hand,gate,source,out}
    fallback??=grip
    if(!safe(source,out,1.09)||!safe(source,aim.clone().lerp(source,.17),.19))continue
    if(overhead&&shift===0&&y===2.27&&safe(out,direct.clone().add(hand),1.18))return
    let best,score=Infinity
    for(let i=0;i<18;i++){
      const theta=angle+Math.ceil(i/2)*(i%2?1:-1)*PI/10
      const dir=new V(cos(theta),0,sin(theta))
      for(let d=2;d<44;d+=2.25){
        if(d+i*.24>=score)break
        const p=gate.clone().addScaledVector(dir,d),q=p.clone().add(hand)
        if(!safe(gate,p,r)||!safe(out,q,1.14))break
        if(!safe(p,p.clone().setY(high),r)||!safe(q,q.clone().setY(high+hand.y),1.14))continue
        best={p,q,...grip}
        score=d+i*.24
        break
      }
    }
    if(best)return best
  }
  const p=clearSpot(gate,open,r+1.37)
  return {p,q:p.clone().add(fallback.hand),...fallback}
}

function pickup(row,start,end,aim,orientation,normal,open,exit,probes){
  const {part,p,q}=row
  const lane=clearSpot(p,open,1+max(part.half.x,part.half.z))
  const depart=start+min(4.5,lane.distanceTo(p)/3.8)
  const cross=depart+2.41,land=end-1.42
  const high=(probes?25.31:16.43)+(exit%3)*2.2
  const entry=probes&&approach(aim,normal,open,probes,min(2.52,max(.98,part.half.x)),high)
  const slide=entry?min(4.51,max(2,entry.p.distanceTo(entry.gate)/5.7)):0
  const lower=land-slide,down=lower-(entry?3.61:2.95)
  const gate=entry?.gate??aim.clone().addScaledVector(normal,3.68)
  gate.y=max(1.36,gate.y)
  const a=lane.clone().setY(high),b=(entry?.p??gate).clone().setY(high)
  function sample(t,out,spin){
    if(t<start)return part.sample(t,out,spin)
    if(t<depart)out.copy(p).lerp(lane,ease((t-start)/(depart-start)))
    else if(t<cross)out.copy(lane).lerp(a,ease((t-depart)/(cross-depart)))
    else if(t<down)out.copy(a).lerp(b,ease((t-cross)/(down-cross)))
    else if(t<lower)out.copy(b).lerp(entry?.p??gate,ease((t-down)/(lower-down)))
    else if(t<land)out.copy(entry.p).lerp(gate,ease((t-lower)/slide))
    else out.copy(gate).lerp(aim,ease((t-land)/(end-land)))
    spin.copy(q).slerp(orientation,ease((t-depart-1.12)/max(1,down-depart)))
  }
  return {part,start,end,lane,depart,down,normal,sample,aim,exit,entry}
}

// Slice the debris field into two sweeps, then visit the nearest piece
// in each. Each intake passes over the measured final contact of that
// shard. The small pieces disappear only inside the sweeper's housing.
function route(rows,first,index){
  if(!rows.length)return
  const stops=[]
  let p=rows[0].p.clone(),time=first
  p.y=.52
  p.z-=18
  const origin=p.clone()
  while(rows.length){
    let best=0
    for(let j=1;j<rows.length;j++){
      if(rows[j].p.distanceToSquared(p)<rows[best].p.distanceToSquared(p))best=j
    }
    const row=rows.splice(best,1)[0]
    const dest=row.p.clone().setY(.52)
    const start=time,from=p
    time+=.48+hypot(p.x-dest.x,p.z-dest.z)/4.85
    stops.push({...row,from,dest,start,at:time})
    time+=.59
    p=dest
  }
  const end=p.clone().add(new V(index?25:-25,10,-52))
  return {first,stops,origin,finish:time+7.8,sample(t,v){
    for(const stop of stops)if(t<stop.at+.59){
      return v.copy(stop.from).lerp(stop.dest,ease((t-stop.start)/(stop.at-stop.start)))
    }
    return v.copy(p).lerp(end,ease((t-time)/7.8))
  }}
}

export function salvagePlan(e,r,target){
  const rows=e.solve.parts.map(rest)
  if(!rows.length)return
  const {rig,site,patches}=r
  const heavy=[],parts=new Map(),sweep=[]
  const clearance=max(r.inspect,...rows.map(({part})=>part.time+part.duration))
  const bits=rows.filter(x=>x.part.kind==='chip').sort((a,b)=>a.p.z-b.p.z)
  const n=bits.length>8?2:1
  for(let j=0;j<n;j++){
    const routeRows=bits.slice(Math.floor(j*bits.length/n),Math.floor((j+1)*bits.length/n))
    const s=route(routeRows,clearance+j*1.61,j)
    if(!s)continue
    sweep.push(s)
    for(const stop of s.stops){
      parts.set(stop.part,{end:stop.at+.47,sample(t,p,q){
        if(t<stop.at)return stop.part.sample(t,p,q)
        p.copy(stop.p).lerp(stop.dest,ease((t-stop.at)/.47))
        q.copy(stop.q)
      }})
    }
  }
  const model=airframe(site.a).model
  const open=[silhouette(site.a,model),silhouette(site.b,target.type)]
  if(rig)open.push(silhouette(rig.leveled,model))
  const probes=[surfaceProbe(model),surfaceProbe(target.type)]
  probes[0].set(rig?.leveled??site.a)
  probes[1].set(site.b)
  for(const row of rows){
    const {part}=row
    if(part.kind==='chip')continue
    const patch=part.cut&&patches.find(job=>job.cut===part.cut)
    const shoe=part.kind==='shoe'&&rig?.jobs.find(job=>job.index===part.index)
    const idx=heavy.length
    let job
    if(patch){
      const q=patch.body.q.clone().multiply(part.cut.basis)
      const aim=patch.point.clone().addScaledVector(patch.normal,.017)
      job=pickup(row,patch.at-22,patch.at,aim,q,patch.normal,open,idx,probes)
      job.patch=patch
    }else if(shoe){
      // Carry the recovered shoe to the raised stub. The retracting ram
      // and the loose shoe share a world pose on their transfer frame.
      const pt=rig.leveled.p.clone().add(new V(0,-site.a.keel+site.a.short[part.index]+.28,0))
      pt.x=shoe.point.x;pt.z=shoe.point.z
      job=pickup(row,shoe.finish-18,shoe.finish,pt,site.flat,shoe.normal,open,idx)
      job.shoe=shoe
    }else{
      const first=clearance+4.81+idx*2.06
      const apron=site.point(107,33*idx-42,26)
      job=pickup(row,first,first+21,apron,new Q(),site.right,open,idx)
      job.retire=true
    }
    heavy.push(job)
    parts.set(part,job)
  }
  return {sweep,heavy,parts,finish:max(clearance,...sweep.map(s=>s.finish),...heavy.map(h=>h.end+5))}
}
