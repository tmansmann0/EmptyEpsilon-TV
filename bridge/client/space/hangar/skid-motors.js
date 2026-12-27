import {airframe} from './skid-airframes.js'
import * as T from 'three'
import {Assembly,paint,glow as light,steel,dark,silver,disposeAssembly} from './assembly.js'
import {signals} from './breakdown-signals.js'
import {mountHull} from './fleet-model.js'
import {fleetBatch} from './busway-fleet.js'
import {createInspector} from './inspector.js'
import {crewDoor,gateAt} from './skid-shift.js'
import {axleSpecs,crossingPlan,tractorHeight} from './skid-traffic.js'
import {surfaceProbe} from './skid-contact.js'
import {shells} from './skid-shells.js'
import {ease} from './choreography.js'

const {abs,max,min,sin,cos,PI,atan2}=Math
const up=new T.Vector3(0,1,0),unitX=new T.Vector3(1,0,0)
const v=(x,y,z)=>new T.Vector3(x,y,z)
const red=new T.Color(0xff3420),amber=new T.Color(0xff9f21),blue=new T.Color(0x38adff)
const arc=new T.Color(0xaafaff),white=new T.Color(0xfafff0)
const track=1.197
const smooth=(t,a,b)=>ease((t-a)/(b-a))
const mix=(a,b,t)=>a+(b-a)*t
const alongside=(p,s)=>v().subVectors(p,s.origin).dot(s.ahead)
const outside=(p,s)=>v().subVectors(p,s.origin).dot(s.out)
const down=t=>3.49*(1-smooth(t,-6.12,-2.6))
const releaseAt=e=>e.roadClear??e.leave??Infinity
const chute=3.12
const sides=[-1,1]
const racks=[-20.9,-30.28]

// The queue starts under a real canopy. In the building's local frame
// X follows the road and negative Z faces out onto the hoist apron.
// Service vehicles use the end shutter. Only a suspended load needs
// the folding roof. The smaller side bays are dedicated to lifting forks.
function motorBay(parent,slot){
  const shift=crossingPlan(slot,0,'solo')
  if(!shift)return
  const shell=new Assembly(),leaves=[]
  const ochre=paint(0xd99439),trim=paint(0xcad1c6),cold=paint(0x58798a)
  const ink=paint(0x17222e),warm=light(0xffbd67,.92),mint=light(0x8af2ed,.71)
  const x0=-35.19,x1=-17.31,mid=(x1+x0)/2,span=x1-x0
  const box=(...args)=>shell.box(...args)
  const count=()=>shell.layers.get('enamel').positions.length
  function shutter(axis,dir,edge,distance,kind,build){
    const begin=count()
    build()
    leaves.push({begin,end:count(),axis,dir,edge,distance,kind,last:0})
  }
  function paintLine(c,x,z,w,d){
    const h=.024
    shell.quad(c,[x-w,h,z-d],[x+w,h,z-d],[x-w,h,z+d],[x+w,h,z+d])
  }
  // The marked throat continues the running strips inside the lift.
  // The two outboard hatches each have a keep-clear area for a launch.
  for(const s of sides){
    for(let i=0;i<6;i++)paintLine(i<2?ochre:trim,x1+.82+i*1.618,1.675*s,.428,.074)
    paintLine(ochre,x1+.293,s*1.26,.159,.472)
    for(const x of racks)for(const end of sides){
      paintLine(ochre,x+s*1.375,-5.593+end*.631,.064,.25)
      paintLine(ochre,x+s*1.182,-5.593+end*.819,.251,.064)
    }
  }
  for(const s of sides)for(let i=0;i<2;i++){
    const a=x1+1.36+i,b=s*.59,h=.024
    shell.quad(ochre,[a,h,0],[a+.21,h,0],[a-.44,h,b],[a-.23,h,b])
  }
  // Inboard wall, back bulkhead and the reinforced partition between
  // the truck well and the two much smaller tool lockers.
  for(const z of [1.88,-1.88]){
    box(steel,mid,1.87,z,span,3.74,.18)
    for(const x of [x0+.15,-32.01,-28.75,-25.16,-21.49,x1-.15]){
      box(ink,x,1.94,z,.263,3.88,.29)
      box(ochre,x,.61,z,.28,1.17,.312)
    }
    box(ink,mid,3.88,z,span+.132,.44,.32)
    box(silver,mid,4.13,z,span+.19,.074,.29)
    box(ochre,mid,3.47,z,span,.099,.228)
  }
  for(let i=0;i<5;i++){
    const x=x0+1.79+3.55*i
    box(cold,x,1.84,1.985,2.82,2.44,.044)
    box(dark,x,2.48,2.013,2.46,.414,.027)
    for(const s of sides)box(i%3?warm:mint,x+s*.592,2.486,2.032,1.086,.182,.018)
    for(let j=0;j<4;j++)box(ink,x-.75,1.01+j*.143,2.013,1.036,.088,.025)
  }
  box(steel,x0,1.88,-1.26,.18,3.76,6.38)
  for(const [a,b] of [[x0,racks[1]-1.83],[racks[1]+1.83,racks[0]-1.83],[racks[0]+1.83,x1]]){
    const x=(a+b)*.5
    box(cold,x,1.873,-3.149,b-a,3.746,2.43)
    box(ink,x,1.819,-4.371,(b-a)*.77,1.913,.062)
    for(let j=0;j<6;j++)box(steel,x,1.104+j*.274,-4.422,(b-a)*.66,.136,.092)
  }
  // Recess the rack mouths rather than placing an opaque wall behind
  // them. Roof condensers, raised cowl edges and a safety nosing give
  // the covered annex a distinct silhouette from the tractor opening.
  box(ink,mid,3.909,-3.223,span+.16,.346,2.607)
  box(trim,mid,4.112,-3.223,span+.19,.121,2.659)
  box(ochre,mid,3.895,-4.524,span,.148,.088)
  for(const x of [x0+.82,-26.19,x1-.82]){
    box(dark,x,4.25,-3.19,1.43,.21,1.91)
    for(let j=0;j<5;j++)box(steel,x-.52+j*.26,4.383,-3.19,.176,.129,1.772)
  }
  // Front winding shutter clears both the 2.905 m cab and the lamps.
  box(steel,x1,3.71,0,.214,.72,3.608)
  box(trim,x1+.089,3.99,0,.116,.21,3.74)
  box(ink,x1+.109,3.565,0,.087,.201,3.61)
  for(const s of sides){
    box(mint,x1+.157,3.559,s*.986,.029,.077,.703)
    box(dark,x1-.016,1.75,s*1.839,.252,3.49,.248)
    for(let j=0;j<6;j++)box(ochre,x1+.123,.283+j*.371,s*1.839,.034,.186,.231)
  }
  shutter(1,1,3.422,3.48,'gate',()=>{
    box(ink,x1-.113,1.715,0,.092,3.429,3.69)
    for(let j=0;j<11;j++)
      box(j===4?trim:steel,x1-.053,.17+j*.302,0,.061,.273,3.599)
    box(ochre,x1-.011,.155,0,.033,.19,3.58)
    for(const s of sides){
      box(ink,x1-.008,2.276,s*.929,.031,.155,1.223)
      box(ochre,x1+.012,2.276,s*.929,.021,.051,1.146)
    }
  })
  // The two roof halves telescope into the end casings. The cut line
  // clears the longest queue's rear coupling even at maximum spacing.
  for(const sign of sides){
    const edge=mid+sign*(span*.5-.246),reach=abs(edge-mid)
    box(ink,edge+.084*sign,4.012,0,.327,.386,3.69)
    box(cold,edge+.084*sign,4.227,0,.368,.083,3.59)
    shutter(0,sign,edge,reach+.15,'roof',()=>{
      box(dark,mid+sign*reach/2,3.942,0,reach,.136,3.61)
      for(let i=0;i<9;i++){
        const x=mid+sign*reach*(i+.5)/9
        box(i===0?ochre:cold,x,4.057,0,reach/9-.033,.112,3.566)
        box(steel,x,4.126,0,.104,.036,3.56)
      }
    })
  }
  for(const [i,x] of racks.entries()){
    box(cold,x,3.428,-3.129,3.66,.624,2.474)
    box(ink,x,.305,-3.154,3.66,.61,2.49)
    box(steel,x,.658,-3.176,2.167,.121,1.976)
    box(ochre,x,.733,-3.12,1.696,.059,1.772)
    box(ink,x,1.861,-2.021,3.66,2.545,.095)
    for(const s of sides)box(mint,x+s*1.375,1.945,-2.087,.072,1.64,.089)
    shutter(1,1,3.131,3.147,'fork'+i,()=>{
      box(ink,x,1.555,-4.433,3.62,3.107,.052)
      for(let j=0;j<8;j++)box(j===0?ochre:steel,x,.233+j*.376,-4.495,3.527,.356,.078)
    })
    for(const s of sides)box(silver,x+s*1.881,1.604,-4.412,.166,3.203,.257)
    box(warm,x,3.255,-4.433,.89,.083,.115)
  }
  // Recessed staff lift between the two locker mouths. Local -Z is
  // outboard on either side. Two sliding leaves keep the shaft enclosed.
  const u=crewDoor
  box(ink,u,2.97,-5.78,4.09,.72,3.18)
  box(trim,u,3.38,-5.78,4.13,.14,3.22)
  box(cold,u,1.36,-4.54,3.97,2.72,.18)
  box(dark,u,1.38,-4.655,2.13,2.68,.051)
  box(mint,u,2.63,-5.65,1.24,.043,.72)
  box(ink,u,3.01,-7.36,1.64,.39,.047)
  box(mint,u,3.01,-7.397,.99,.091,.036)
  for(const s of sides){
    const x=u+s*1.49
    box(steel,x,1.38,-5.73,1,2.76,2.79)
    box(ink,x,1.31,-7.2,1.02,2.62,.15)
    box(trim,x+s*.41,1.32,-7.3,.19,2.63,.13)
    box(ochre,x,.48,-7.29,.65,.46,.04)
    box(mint,x-s*.36,1.53,-7.29,.065,1.71,.045)
    shutter(0,s,u+s*1.99,1.03,'staff',()=>{
      const door=u+s*.502
      box(cold,door,1.33,-7.03,1.007,2.66,.101)
      box(ink,door,1.81,-7.092,.75,.83,.048)
      box(silver,door,1.13,-7.102,.57,.065,.042)
      box(ochre,door,.17,-7.102,.91,.086,.042)
    })
    paintLine(trim,u+s*.97,-7.68,.049,.46)
  }
  const bay=shell.buildFixed('Apron motor pool',2.81)
  bay.position.set(slot.x+shift.origin.x,0,slot.z+shift.origin.z)
  bay.rotation.y=shift.yaw
  parent.add(bay)
  const mesh=bay.children[0]
  mesh.castShadow=mesh.receiveShadow=true
  const attr=mesh.geometry.attributes.position
  attr.setUsage(T.DynamicDrawUsage)
  const rest=attr.array.slice()
  function show(t,r,rows,staff=0){
    const open=rows&&{
      gate:smooth(t,-5.88,-2.79)-smooth(t,1.53,3.21)+smooth(r,.014,2.25)-smooth(r,18.77,20.23),
      roof:rows.some(a=>a.lift)?smooth(r,9.24,11.97)-smooth(r,20.12,21.87):0,
    }
    if(rows)for(const row of rows)if(row.lift)open['fork'+row.i]=
      smooth(r,.01,1.09)-smooth(r,5.17,6.45)+smooth(r,17.21,18.92)-smooth(r,22.28,23.74)
    let dirty=false
    for(const leaf of leaves){
      const f=leaf.kind==='staff'?staff:open?.[leaf.kind]??0
      if(f===leaf.last)continue
      if(!dirty)attr.clearUpdateRanges()
      const {begin,end,axis,dir,edge,distance}=leaf
      for(let k=begin+axis;k<end;k+=3)
        attr.array[k]=f?dir*min(dir*edge,dir*rest[k]+f*distance):rest[k]
      attr.addUpdateRange(begin,end-begin)
      leaf.last=f
      dirty=true
    }
    if(dirty)attr.needsUpdate=true
  }
  return {bay,show}
}

// Twin retracting covers run under the fixed edge channels. The dark well
// hides the continuous hall deck until the rising platform reaches its lip.
// All covers, tread plates and inset safety markings share the same batch.
function liftDeck(root,rows,shift){
  const y=new Assembly(),panels=[]
  const amber=paint(0xd99b42),pit=paint(0x03060a),rubber=paint(0x1c2830)
  const size=()=>y.layers.get('enamel').positions.length
  for(const row of rows){
    function well(center,length,width){
      const x=row.homeU
      function strip(c,h,a,b,u,w){
        y.quad(c,[x+a,h,center+u],[x+b,h,center+u],[x+a,h,center+w],[x+b,h,center+w])
      }
      strip(pit,.013,-length,length,-width,width)
      for(const s of sides){
        const edge=s*width
        strip(dark,.020,-length-.18,length+.18,edge,edge+s*.198)
        strip(silver,.022,-length-.13,length+.13,edge,edge+s*.031)
        strip(steel,.020,length*s,(length+.18)*s,-width,width)
        for(let i=0;i<9;i++){
          const a=i*.658-length+.24
          strip(amber,.023,a,a+.297,edge+s*.052,edge+s*.163)
        }
      }
      const plate=size()
      strip(steel,.017,-length,length,-width,width)
      for(const s of sides){
        strip(rubber,.019,-length,length,s*.91,s*1.388)
        for(const end of sides)strip(silver,.021,s*2.64,s*2.761,end*.53,end*.93)
      }
      const seam=size()
      for(const s of sides){
        strip(dark,.022,-length,length,s*.008,s*width)
        const count=8
        for(let j=0;j<count;j++){
          const dx=(2*length-.06)/count,a=-length+.03+j*dx
          strip(j%3?steel:rubber,.023,a,a+dx-.022,s*.05,s*(width-.056))
          strip(amber,.024,a+.024,a+dx*.36,s*.055,s*.145)
        }
      }
      panels.push({plate,seam,end:size(),center,width})
    }
    // In local road coordinates +Z points inboard for both approaches.
    well(0,3.147,1.635)
  }
  const assembly=y.buildFixed('Service elevator',2.1)
  const attr=assembly.children[0].geometry.attributes.position
  const rest=attr.array.slice()
  attr.setUsage(T.DynamicDrawUsage)
  assembly.position.copy(shift.origin)
  assembly.rotation.y=shift.yaw
  root.add(assembly)
  return {assembly,show(t,r,depth){
    const hatch=smooth(t,-6.85,-6.14)-smooth(r,22.93,23.91)
    let moving=false
    for(const p of panels){
      const open=hatch,travel=depth
      if(p.last===open&&p.travel===travel)continue
      p.last=open
      p.travel=travel
      if(!moving)attr.clearUpdateRanges()
      for(let i=p.plate;i<p.seam;i+=3)attr.array[i+1]=rest[i+1]-travel
      for(let i=p.seam;i<p.end;i+=3){
        const z=rest[i+2]-p.center
        attr.array[i+2]=p.center+Math.sign(z)*min(p.width,abs(z)+open*p.width)
      }
      attr.addUpdateRange(p.plate,p.end-p.plate)
      moving=true
    }
    if(moving)attr.needsUpdate=true
  }}
}

// Survey actual displaced hulls once per incident. A wing can extend well
// beyond the original parking footprint after a broadside. Include space
// for a rolled tractor and its recovery fork before starting the climb.
function corridor(e,shift,start){
  const bodies=e.response?.sample?.(start)??e.solve.sample?.(start)
  const checks=[]
  let lane=shift.port?8.44:7.92
  const pt=v()
  for(const [pose,model] of [[bodies?.a,airframe(bodies?.a).model],[bodies?.b,shift.port?'WespeScout':'AdlerLongRangeScout']]){
    if(!pose)continue
    const {vertices}=shells[model]
    let extent=-Infinity
    for(let i=0;i<vertices.length;i+=3){
      pt.fromArray(vertices,i).multiplyScalar(.01).applyQuaternion(pose.q).add(pose.p).sub(shift.origin)
      extent=max(extent,pt.dot(shift.out))
    }
    lane=max(lane,extent+3.54)
    if(extent< -1.85)continue
    const probe=surfaceProbe(model)
    probe.set(pose)
    checks.push(probe)
  }
  function blocked(from,to,w){
    for(const probe of checks)for(let x=from-1.9;x<=to+1.99;x+=.61){
      const p=shift.point(x,w,1.51)
      if(Number.isFinite(probe.near(p,1.79,pt)))return true
    }
    return false
  }
  // Try the shortest pulls first. Project the same contact spheres the
  // collision solver used along each path to detect a low wingtip or
  // engine pod. An already pinched vehicle may need to slide away from
  // the obstruction before moving outboard.
  function escape(row,preferred,other){
    const {end,car,w}=row
    if(!checks.length||!car.balls?.length)return preferred
    const points=car.balls.map(ball=>({
      point:ball.local.clone().applyQuaternion(end.q).add(end.p),r:ball.radius+.102,
    }))
    const offset=v(),sample=v()
    const distance=row.lane-w
    let best=Infinity,result=preferred
    const n=Math.ceil(distance*2.8)+14
    for(const pull of [preferred,0,1.63,-1.63,3.51,-3.51,5.64,-5.64,8.16,-8.16,11.47,-11.47]){
      // Keep the long rear coupling clear of the hoist annex when
      // extracting a truck that was pinned close to the depot door.
      if(row.u+pull< -13.86)continue
      let total=.0003*abs(pull-preferred)
      for(let i=1;i<=n&&total<best;i++){
        const u=i/n,out=smooth(u,.29,1),side=smooth(u,0,.54)
        if(other){
          const dx=abs(row.u-other.u+side*(pull-other.pull))
          const dz=abs(w+distance*out-mix(other.w,other.lane,out))
          // Allow for a pair initially touching at the pin, but never
          // steer one cab back into the other under a shared overhang.
          if(dx<5.6&&dz<3.12)total+=min(5.6-dx,3.12-dz)**2
        }
        offset.copy(shift.ahead).multiplyScalar(pull*side)
          .addScaledVector(shift.out,distance*out).setY(.115*out)
        for(const {point,r} of points){
          sample.addVectors(point,offset)
          for(const probe of checks){
            const gap=probe.near(sample,r,pt)
            if(gap<r)total+=(r-gap)**2
          }
        }
      }
      if(total<best){best=total;result=pull}
      if(best===0)break
    }
    return result
  }
  return {lane,blocked,escape}
}

// Pull laterally before lifting. A light bumper tap alone need not
// take a working vehicle out of service if it can safely reverse.
function retrieval(e){
  const {cars,shift,hits=[]}=e.solve.traffic
  const start=releaseAt(e)
  const at=Number.isFinite(start)?start:max(16,e.solve.duration??0)
  const guard=corridor(e,shift,at)
  const heading=new T.Quaternion().setFromAxisAngle(up,shift.yaw)
  const rows=cars.map((car,i)=>{
    const end=car.sample(at)
    const origin=car.start??car.sample(-6.85).p
    const u=alongside(end.p,shift),w=outside(end.p,shift)
    const hit=hits.some(h=>(h.a===i||h.kind==='truck'&&h.b===i)&&(h.kind!=='truck'||h.j>car.mass*2.36))
    const lift=hit||abs(w)>.39||end.q.angleTo(heading)>.139||abs(end.p.y-origin.y)>.14||
      guard.blocked(alongside(origin,shift),u,w)
    return {car,i,end,origin,u,w,homeU:alongside(origin,shift),heading,lift}
  })
  // Preserve longitudinal order even if a struck cab has been spun
  // right past the other vehicle. Keep the two hoists on separate lines.
  if(rows.length===2&&rows[0].u<rows[1].u){
    const [a,b]=rows
    a.lift=b.lift=true
    const {origin,homeU}=a
    a.origin=b.origin
    a.homeU=b.homeU
    b.origin=origin
    b.homeU=homeU
  }
  const double=rows.length===2&&rows.every(r=>r.lift)
  const farther=double&&rows[0].w<rows[1].w?1:0
  let other=null
  // The outboard pickup chooses first. Plan the inboard route around it.
  const order=double&&farther?[rows[1],rows[0]]:rows
  for(const row of order){
    const lead=row.homeU> -24
    const aftHoist=lead&&rows[1]?.lift
    row.reverse=aftHoist?8.89:lead?2.66:1.42
    row.park=row.reverse+min(9.62,max(5.83,(row.u-row.homeU)/3.18))
    row.lane=max(row.w+3.62,guard.lane)+(double&&row.i===farther?6.64:0)
    if(row.lift){
      row.pull=guard.escape(row,double?(lead?1.85:-1.85):0,other)
      other=row
    }
    row.height=double&&lead?10.49:6.61
  }
  const bursts=[]
  for(const hit of hits){
    if(hit.closing<2||hit.lost<1600)continue
    const prev=bursts.at(-1)
    if(!prev||hit.time-prev.time>.121)bursts.push(hit)
    else if(hit.lost>prev.lost)bursts[bursts.length-1]=hit
  }
  return {rows,bursts,shift,start}
}

// The simulator owns the complete uncontrolled motion, including wheel
// odometry. Retrieval starts only when the medical team has cleared it.
function retrieve(row,shift,t,r,depth){
  const {car,origin,end,heading,lift}=row
  let body
  if(r<=0)body=car.sample(t)
  else{
    const p=end.p.clone(),q=end.q.clone()
    let distance=end.distance
    if(!lift){
      const drive=smooth(r,row.reverse,row.park)
      p.lerp(origin,drive)
      q.slerp(heading,smooth(drive,0,.33))
      distance-=drive*(row.u-row.homeU)
    }else{
      const pull=smooth(r,6.04,7.78),slide=smooth(r,6.97,9.26),rise=smooth(r,9.12,11.34)
      const along=smooth(r,10.28,15.11),lower=smooth(r,16.43,18.54)
      const across=smooth(r,13.85,16.52)
      const u=mix(row.u+row.pull*pull,row.homeU,along)
      const w=mix(row.w,row.lane,slide)*(1-across)
      const y=mix(mix(end.p.y+.115*slide,row.height,rise),origin.y,lower)
      p.copy(shift.point(u,w,y))
      q.slerp(heading,smooth(r,10.57,12.96))
    }
    body={p,q,distance}
  }
  if(depth)body={...body,p:body.p.clone().setY(body.p.y-depth)}
  return body
}

// Each fork stays on the outboard side, away from the treatment team.
// The two attachment rays intersect the facing side, roof or underside
// as the vehicle is rolled back upright. Nothing hangs from a fixed dot.
function tow(bot,fx,row,body,shift,t){
  const {p,q}=body,{root,tip}=bot
  root.visible=t>.01&&t<23.74
  if(!root.visible)return
  const approach=smooth(t,2.39,5.46),depart=smooth(t,18.92,20.14)
  const exit=smooth(t,1.12,2.31)-smooth(t,21.03,22.18)
  const flight=smooth(t,1.89,2.99)-smooth(t,20.09,20.99)
  const power=smooth(t,5.32,6.04)-smooth(t,18.55,18.93)
  const overhead=smooth(t,9.12,10.88)
  const u=alongside(p,shift)
  const w=max(outside(p,shift)+mix(3.23,1.36,overhead),row.lane*(1-overhead))
  const source=root.position
  const visit=approach*(1-depart)
  const launch=smooth(t,.26,1.03)-smooth(t,22.23,23.18)
  source.copy(shift.point(mix(racks[row.i],u,smooth(visit,.27,1)),
    mix(chute+3.86*exit,w,smooth(visit,0,.62)),mix(1.292+launch*.478+flight*4.34,p.y+mix(2.21,4.57,overhead),visit)))
  const aim=p.clone().lerp(source.clone().add(shift.out),1-visit)
  root.lookAt(root.parent.localToWorld(aim))
  root.scale.setScalar(1.24)
  bot.update(t,power)
  if(power<.001)return
  const from=tip.position.clone().multiplyScalar(1.24).applyQuaternion(root.quaternion).add(source)
  const local=from.clone().sub(p).applyQuaternion(q.clone().invert())
  for(const [x,top,span] of [[-1.41,1.207,1.162],[.71,2.745,1.2]]){
    const h=(top-.34)*.5,y=.34+h-tractorHeight
    const dir=v(0,local.y-y,local.z)
    const k=max(.001,abs(dir.y)/h,abs(dir.z)/span)
    const point=v(x,y,0).addScaledVector(dir,1/k).applyQuaternion(q).add(p)
    const pulse=power*(.9+.1*sin(9*t+x))
    fx.tube(from.x,from.y,from.z,point.x,point.y,point.z,.03,arc,.78*pulse,.048,5)
    fx.tube(from.x,from.y,from.z,point.x,point.y,point.z,.08,blue,.178*pulse,.178,5)
    dir.subVectors(from,point).normalize()
    fx.ring(point.x,point.y,point.z,dir.x,dir.y,dir.z,.19,.027,arc,.71*pulse,12)
    fx.flare(point.x,point.y,point.z,dir.x,dir.y,dir.z,.67,blue,.79*pulse)
  }
}

function lamps(fx,car,body,t,r){
  const {p,q}=body
  const braking=t>=min(car.brakeAt,car.struck)&&r<.54
  const hazard=t>=car.struck&&r<19.3
  const pulse=.5+.5*cos(6.1*t+car.index*1.5)
  const power=hazard?.24+.69*pulse**3:braking?.72:r>0?.22:.12
  const dir=unitX.clone().applyQuaternion(q)
  for(const s of sides){
    const light=v(-2.438,.668-tractorHeight,s*.881).applyQuaternion(q).add(p)
    const {x,y,z}=light
    fx.flare(x,y,z,dir.x,dir.y,dir.z,.42,red,power)
    const stem=v(0,0,.112).applyQuaternion(q)
    fx.tube(x-stem.x,y-stem.y,z-stem.z,x+stem.x,y+stem.y,z+stem.z,
      .036,hazard?amber:red,power)
    if(hazard){
      const f=v(2.358,.75-tractorHeight,.85*s).applyQuaternion(q).add(p)
      fx.flare(f.x,f.y,f.z,dir.x,dir.y,dir.z,.32,amber,.94*pulse**3)
    }
  }
}

function sparks(fx,hit,t){
  const dt=t-hit.time
  if(dt<0||dt>.47)return
  const {point:p,normal:n,motion:m}=hit
  const strength=min(1,Math.sqrt(hit.lost/44000))
  fx.flare(p.x,p.y,p.z,n.x,n.y,n.z,.89,amber,strength*(1-smooth(dt,.013,.116)))
  for(let j=0;j<7;j++){
    const u=max(0,dt-.047),a=j*2.39996+hit.time
    const vx=4.3*cos(a)+m.x*.37+n.x*2.7,vz=4.3*sin(a)+m.z*.37+n.z*2.7
    const vy=1.7+sin(2*a)*2.6+m.y*.16
    const y=p.y+dt*(vy-dt*4.905)
    if(y<=.018)continue
    fx.tube(p.x+vx*dt,y,p.z+vz*dt,p.x+vx*u,p.y+u*(vy-4.905*u),p.z+vz*u,
      .026,j%3?amber:white,strength*(1-smooth(dt,.07,.274+.028*j)),.003,3)
  }
}

// Two tyre trails per truck. Cache a contact only while the actual tyres
// are down, moving and braking. Drawing a prefix makes a rewind exact.
function skidStrips(group,rows){
  const strips=[],axis=new T.Vector3()
  for(const {car} of rows){
    const first=min(car.brakeAt,car.struck)
    if(!Number.isFinite(first))continue
    let last
    for(let i=0;i<min(174,(car.frames?.length??0)/2);i++){
      const time=first+i/30,f=car.sample(time)
      const {p,q}=f
      if(f.v.lengthSq()<2||up.dot(axis.copy(up).applyQuaternion(q))<.87){
        last=null
        continue
      }
      const tyre=v(axleSpecs[0][0],-tractorHeight,0).applyQuaternion(q).add(p)
      if(tyre.y>.16){last=null;continue}
      const points=[]
      for(const s of sides)for(const edge of sides){
        const pt=v(0,0,s*track+edge*.132).applyQuaternion(q).add(tyre)
        points.push([pt.x,.027,pt.z])
      }
      if(last)strips.push({time,points,last})
      last=points
    }
  }
  if(!strips.length)return
  strips.sort((a,b)=>a.time-b.time)
  const xyz=[],indices=[]
  for(const {points,last} of strips)for(const j of [0,2]){
    const a=xyz.length/3
    xyz.push(...last[j],...last[j+1],...points[j],...points[j+1])
    indices.push(a,a+1,a+2,a+1,a+2,a+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(indices)
  const marks=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x10131b,side:T.DoubleSide,
    transparent:true,depthWrite:false,forceSinglePass:true}))
  marks.name='Tractor tyre scuffs'
  group.add(marks)
  return (t,r)=>{
    let end=strips.length
    while(end&&strips[end-1].time>t)end--
    geo.setDrawRange(0,end*12)
    marks.material.opacity=.44*(1-smooth(r,19.3,23.7))
    marks.visible=!!end&&marks.material.opacity>.001
  }
}

function batch(group,source,name,count){
  const mesh=source?new T.InstancedMesh(source.geometry,source.material,count):fleetBatch(name,count)
  mesh.name='Service traffic '+name
  mesh.castShadow=mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.count=0
  group.add(mesh)
  return mesh
}

export function skidMotors(parent,slot,wake){
  const garage=motorBay(parent,slot)
  const root=new T.Group()
  root.name='Apron crossing'
  root.position.set(slot.x,0,slot.z)
  root.visible=false
  parent.add(root)
  let ready,disposed=false,event,last,local,plan,cabs,axles
  const glow=signals(root,'Tractor lamps and salvage beams',true,960)
  const shade=new T.InstancedMesh(new T.CircleGeometry(1,14),new T.MeshBasicMaterial({
    color:0x080c13,transparent:true,opacity:.5,depthWrite:false}),14)
  shade.name='Crossing contact shadows'
  shade.frustumCulled=false
  shade.count=0
  root.add(shade)
  const m=new T.Object3D(),q=new T.Quaternion(),spin=new T.Quaternion()
  const Z=v(0,0,1),dir=new T.Vector3()
  const paint=new T.Color()
  function install(model){
    if(disposed)return
    model?.removeFromParent()
    cabs=batch(root,model?.getObjectByName('tractor'),'tractor',2)
    axles=batch(root,model?.getObjectByName('axle'),'axle',4)
    if(event)render(event)
    wake?.()
  }
  function shadow(p,yaw,x,z){
    m.position.set(p.x,.034,p.z)
    m.scale.set(x,z,1)
    m.rotation.set(-PI/2,yaw,0,'YXZ')
    m.updateMatrix()
    shade.setMatrixAt(shade.count++,m.matrix)
  }
  function truck(row,body,t,r,depth){
    const {p,q:rotation,distance}=body
    const {car,i}=row
    // A sample is the chassis centre of mass. The GLB is registered on
    // the deck at tyre contact, even after a full six-axis overturn.
    const base=v(0,-tractorHeight,0).applyQuaternion(rotation).add(p)
    m.position.copy(base)
    m.quaternion.copy(rotation)
    m.scale.setScalar(1)
    m.updateMatrix()
    const tint=i?0xf6d294:0xe0f3ff
    cabs.setColorAt(i,paint.setHex(tint).multiplyScalar(.38+.62*(1-smooth(depth,.06,3.14))))
    cabs.setMatrixAt(i,m.matrix)
    cabs.count++
    dir.copy(unitX).applyQuaternion(rotation)
    const yaw=atan2(-dir.z,dir.x)
    const size=1-smooth(p.y,2.33,6.1)
    if(depth<.12&&size>.02)shadow(p,yaw,2.94*size,1.48*size)
    for(const [x,radius] of axleSpecs){
      m.position.set(x,radius,0).applyQuaternion(rotation).add(base)
      q.copy(rotation).multiply(spin.setFromAxisAngle(Z,-distance/radius))
      m.quaternion.copy(q)
      m.scale.set(radius,radius,track)
      m.updateMatrix()
      axles.setMatrixAt(axles.count++,m.matrix)
      if(depth<.05)for(const sign of sides){
        const hub=v(x,radius,sign*track).applyQuaternion(rotation).add(base)
        if(hub.y<radius+.123)shadow(hub,yaw,.57,.201)
      }
    }
    if(depth<.66)lamps(glow,car,body,t,r)
  }
  function render(e){
    const {rows,shift,bursts,lift,marks}=plan
    const t=e.age,r=t-plan.start
    garage?.show(t,r,rows,gateAt(e))
    const depth=down(t)+3.49*smooth(r,19.21,22.86)
    const visible=depth<3.08
    lift.show(t,r,depth)
    marks?.(t,r)
    shade.count=cabs.count=axles.count=0
    glow.begin()
    for(const row of rows){
      const body=retrieve(row,shift,t,r,depth)
      if(visible)truck(row,body,t,r,depth)
      if(row.bot)tow(row.bot,glow,row,body,shift,r)
    }
    for(const hit of bursts)sparks(glow,hit,t)
    glow.finish()
    for(const mesh of [shade,cabs,axles]){
      mesh.visible=mesh.count>0
      if(!mesh.visible)continue
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
  function clear(){
    if(!local)return
    for(const row of plan.rows)row.bot?.dispose()
    disposeAssembly(local)
    local=last=plan=null
  }
  function update(e){
    if(disposed)return
    const traffic=e?.solve?.traffic
    event=traffic?.cars?.length&&e.age>=-6.85&&e.age<releaseAt(e)+24?e:null
    root.visible=!!event
    if(!event)return garage?.show(0,0,null,gateAt(e))
    if(traffic!==last||plan.start!==releaseAt(e)){
      clear()
      last=traffic
      local=new T.Group()
      root.add(local)
      plan=retrieval(e)
      plan.lift=liftDeck(local,plan.rows,plan.shift)
      plan.marks=skidStrips(local,plan.rows)
      for(const row of plan.rows)if(row.lift){
        row.bot=createInspector({kind:'fork',seed:slot.seed+row.i,wake})
        row.bot.root.visible=false
        local.add(row.bot.root)
      }
    }
    if(!ready){
      if(typeof self==='undefined'){
        ready=Promise.resolve(null)
        install(null)
        return
      }
      ready=mountHull(root,'road-fleet',install).then(model=>{
        if(!model&&!disposed)install(null)
        return model
      })
    }
    if(cabs)render(e)
  }
  return {root,update,get ready(){return Promise.all([ready,...(plan?.rows??[]).map(row=>row.bot?.ready)])},
    dispose(){
      if(disposed)return
      disposed=true
      clear()
      for(const mesh of [cabs,axles])if(mesh){
        mesh.removeFromParent()
        mesh.dispose()
      }
      if(garage)disposeAssembly(garage.bay)
      disposeAssembly(root)
    }}
}
