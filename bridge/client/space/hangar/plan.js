import { moorings,hangars,terminals,paintLayout } from '../../hangars.js'
import { seedOf } from '../../hangar-traffic.js'
import { linkedRoads } from './links.js'
import { visitorStands } from './visitor-stands.js'
import { unit } from './parking.js'

// Survey coordinates. x runs to starboard and z runs in from the field.
// This module has no camera, player or time inputs. A place in the hall
// has a single address, shared by arriving, parked and departing ships.
const {cos,sin,PI,abs,max,hypot,sqrt}=Math
const deg=PI/180
const sides=['bow','port','aft','starboard']
const livery=['Blue','Green','Yellow','White','Red','Grey']
const yard={
  ferry:[24,35],repair:[81,56],freight:[92,56],salvage:[23,30],
  // 'race' is the surveyed 42 x 32 m plot. It now admits two independent
  // flights. Keep the key stable for existing seeded station layouts.
  race:[21,16],courier:[6.2,8.45],cutter:[7.44,7.45],taxi:[4.51,5.33],hotel:[31,9],control:[31,9],
  WespeScout:[17,27],LindwurmFighter:[19,31],AdlerLongRangeScout:[20,41],
  LightCorvette:[32,70],MissileCorvette:[53,59],MineLayerCorvette:[47,73],
  HeavyCorvette:[54,94],MultiGunCorvette:[67,81],LaserCorvette:[72,93],
  small_fighter_1:[68,73],express:[34,34],
}
export {paintLayout}

export function offset(p,u=0,v=0,turn=0){
  const a=cos(p.yaw),b=sin(p.yaw)
  return {x:p.x+u*a+v*b,z:p.z+v*a-u*b,yaw:p.yaw+turn}
}
export function separation(a,b) {
  const dx=b.x-a.x,dz=b.z-a.z
  const c=abs(cos(a.yaw-b.yaw)),s=abs(sin(a.yaw-b.yaw))
  const ac=cos(a.yaw),as=sin(a.yaw),bc=cos(b.yaw),bs=sin(b.yaw)
  return max(
    abs(dx*ac-dz*as)-a.w-b.w*c-b.d*s,
    abs(dx*as+dz*ac)-a.d-b.d*c-b.w*s,
    abs(dx*bc-dz*bs)-b.w-a.w*c-a.d*s,
    abs(dx*bs+dz*bc)-b.d-a.d*c-a.w*s)
}

export function harbourPlan(style,seed=0,platformsOnly=false,crew,limit=hangars[style].limit){
  const scale=hangars[style].scale,k=scale/unit
  const berths=[],blocks=[],streets=[],ships=[],platforms=[],terminalsByRail=[],stops=[]
  const west=-9.87*k,east=-west,edge=16.09*k
  // A complete survey tries thousands of placements. Index occupied patches
  // in metre space once. Preserve insertion order and perform the same exact
  // oriented test on neighbours, including the extra clearance at a bus lane.
  const cells=new Map()
  const tile=x=>Math.floor(x/80)
  function reserve(...items) {
    for(const p of items) {
      blocks.push(p)
      const w=abs(cos(p.yaw))*p.w+abs(sin(p.yaw))*p.d
      const d=abs(sin(p.yaw))*p.w+abs(cos(p.yaw))*p.d
      for(let x=tile(p.x-w);x<=tile(p.x+w);x++)for(let z=tile(p.z-d);z<=tile(p.z+d);z++){
        const key=x+64*z
        let list=cells.get(key)
        if(!list)cells.set(key,list=[])
        list.push(p)
      }
    }
  }
  function clear(p,margin=2.5){
    const w=abs(cos(p.yaw))*p.w+abs(sin(p.yaw))*p.d
    const d=abs(cos(p.yaw))*p.d+abs(sin(p.yaw))*p.w
    if (p.x-w<west || p.x+w>east || p.z-d<24 || p.z+d>edge)return false
    const pad=Math.SQRT2*(margin+2)
    for(let x=tile(p.x-w-pad);x<=tile(p.x+w+pad);x++)for(let z=tile(p.z-d-pad);z<=tile(p.z+d+pad);z++){
      const near=cells.get(x+64*z)
      if(!near)continue
      for(const q of near) {
        if(abs(q.x-p.x)>w+q.w+q.d+margin || abs(q.z-p.z)>d+q.w+q.d+margin)continue
        if(separation(p,q)<margin+(q.type==='bay'?2:0))return false
      }
    }
    return true
  }
  function hold(type,x,z,w,d,yaw=0) {
    reserve({type,x,z,w,d,yaw})
  }
  // Two service berths and the existing engine shop remain unobstructed.
  hold('service',-8.55*k,11.85*k,1.31*k,1.87*k)
  hold('service',8.55*k,5.4*k,1.31*k,1.87*k)
  hold('workshop',-1.57*k,16.918*k,1.29*k,.77*k)
  hold('refit',-5.24*k,12.727*k,1.33*k,1.24*k)
  hold('refit',5.81*k,15.139*k,1.71*k,1.31*k)
  for (const site of moorings[style]){
    const berth={...site,type:'bay',x:site.x*k,z:site.depth*k,yaw:-site.yaw*deg,platforms:[]}
    berths.push(berth)
    reserve(berth)
  }
  // The long transit lines run between the three independent flight
  // paths. Shorter lines link the outer ramps to the inner transfer halls.
  function road(x,z,x1,z1,density){
    const length=hypot(x1-x,z1-z)
    const b={type:'road',x:(x1+x)/2,z:(z1+z)/2,yaw:Math.atan2(z-z1,x1-x),w:length/2,d:6.58,length,density}
    if(!clear(b,2))return
    reserve(b)
    streets.push(b)
    return b
  }
  for(const s of [-1,1])road(s*2.3*k,62,s*2.3*k,14.77*k,.105)
  road(-7.2*k,37,7.6*k,37,.163)

  const roads=linkedRoads(berths,style,streets)
  reserve(...roads.blocks)

  function park(type,p,tag,margin=3.2) {
    const [w,d]=yard[type]
    const b={...p,type,w,d}
    if(!clear(b,margin))return
    const key=seedOf(seed,'port',tag)
    const classicModel=type==='express'?(key%2?'WespeScout':'LindwurmFighter')+livery[key%6]:
      type==='small_fighter_1'?type: type[0]===type[0].toUpperCase()?type+livery[key%6]:undefined
    reserve(b)
    const obj={...b,tag,seed:key,classicModel}
    ships.push(obj)
    return obj
  }
  function platform(berth,i,wall=false) {
    const {bay}=berth
    const side=sides[i],key=seedOf(bay,i,'pier')
    const face=offset(berth,0,0,i*PI/2)
    const r=i%2?berth.w:berth.d
    const drift=(key%19-9)*.046
    const push=(key%2?1:-1)*(.22+.42*(key%37/36))*(i%2?berth.d:berth.w)
    for(const delta of [0,9,22,45,71]){
      for(const u of wall?[0,-21,21,-52,52]:[push,push+4,push-4,-push,0,15,-15,33,-33,59,-59]){
        const theta=wall?0:delta===0?drift:0
        const place=offset(face,u,-r-8.77-delta-abs(sin(theta))*15.3,theta)
        const centre=offset(place,0,-5.11)
        const b={...centre,type:'activity',w:15.32,d:11.42}
        if(!clear(b,.32))continue
        const back=offset(place,0,-32.61)
        if(wall&&!clear({...back,w:31,d:9},2))continue
        const p={...place,y:0,side,bay,wall}
        if(wall) {
          const building=park('hotel',back,'hotel'+bay,2)
          building.face=offset(place,0,-23.61)
          terminalsByRail[berth.lane]=p
        }
        berth.platforms.push(p)
        platforms.push(p)
        reserve(b)
        return p
      }
    }
  }
  for(const b of berths.slice(6,9)) {
    platform(b,3,true) || platform(b,1,true) || platform(b,2,true)
  }
  for(const b of berths){
    for(const i of [0,1,2,3])if(!b.platforms.some(p=>p.side===sides[i]))platform(b,i)
    b.platforms.sort((a,b)=>sides.indexOf(a.side)-sides.indexOf(b.side))
  }
  // A fixed camera only needs the locations above. Its first cut must
  // never lay out the parked fleet a second time.
  if(platformsOnly)return {scale,berths,terminalsByRail}
  // Passenger gates, the twin transfer pads and the pressure locks
  // each have a permanent address. Large overhauls use the deep aprons.
  const terminalsM=terminals.map(p=>({x:p.x*k,z:p.depth*k,yaw:0}))
  function here(lane,x,z,yaw=0){return offset(terminalsM[lane],x,z,yaw*deg)}
  // Where a transfer point is already booked, move out along the
  // building grid. The search uses the complete swept footprint of
  // machinery, stairs, skiffs and lift doors, not just a hull's centre.
  function locate(type,at,tag,radius=105,margin=3.2,adjust=17) {
    for(let r=0;r<=radius;r+=9){
      const steps=r?Math.ceil(PI*2*r/11):1
      for(let i=0;i<steps;i++){
        const a=2*PI*i/steps
        const p={x:at.x+r*cos(a),z:at.z+r*sin(a),yaw:at.yaw}
        for(const angle of adjust?[0,-adjust,adjust]:[0]) {
          p.yaw=at.yaw+angle*deg
          const obj=park(type,p,tag,margin)
          if(obj)return obj
        }
      }
    }
  }
  for(const [lane,x,z,angle] of [[0,-38,-247,150],[1,38,-218,138],[2,-75,-207,168]]){
    const shuttle=locate('express',here(lane,x,z,angle),'express'+lane,115,4,0)
    if(shuttle)shuttle.lane=lane
  }
  // A pair of real cross streets behind the passenger pier.
  road(-9*k,1.15*k,-7*k,3.61*k,.133)
  road(6.49*k,.52*k,6.49*k,7.63*k,.119)
  road(-6.93*k,8.1*k,-6.93*k,15.41*k,.097)
  road(-8.87*k,15.32*k,-3.32*k,15.63*k,.104)
  road(2.77*k,12.83*k,9.71*k,12.83*k,.128)
  for(const [type,x,z,angle] of [
    ['freight',-1.24,8.54,17],['repair',1.14,8.17,-28],
    ['repair',-3.18,12.48,97],['freight',3.37,13.65,-102],
    ['freight',-8,3.38,-53],['repair',8.19,10.08,-69]
  ])locate(type,{x:x*k,z:z*k,yaw:deg*angle},[type,x],140)
  for(const [lane,x,z,angle,type] of [
    [0,-129,-225,-53,'ferry'],[1,16,-212,-48,'ferry'],[2,13,-216,61,'ferry'],
    [0,53,-164,-18,'race'],[1,153,-30,17,'race'],[2,-84,52,-56,'race'],
    [0,-181,-89,-80,'salvage'],[1,151,121,90,'salvage'],[2,182,13,25,'salvage'],
    [0,-155,99,-76,'AdlerLongRangeScout'],[1,71,73,.83,'LightCorvette'],[2,-150,144,142,'HeavyCorvette'],
    [0,149,-233,-57,'LightCorvette'],[1,-177,-105,-18,'MissileCorvette'],[2,140,-250,-13,'AdlerLongRangeScout'],
    [0,166,84,-13,'LindwurmFighter'],[1,161,-61,26,'WespeScout'],[2,-161,-130,-72,'WespeScout'],
    [0,-68,-22,64,'WespeScout'],[1,-94,-50,11,'LindwurmFighter'],[2,16,-84,-142,'LindwurmFighter'],
    [0,-123,237,-45,'MineLayerCorvette'],[1,-204,186,10,'AdlerLongRangeScout'],[2,-29,230,-135,'small_fighter_1']
  ])locate(type,here(lane,x,z,angle),[lane,x,type],112)
  for (const [type,x,z,angle] of [
    ['ferry',-1.47,15.24,-1],['race',-8.31,9.58,37],['salvage',7.66,12.11,47],
    ['MineLayerCorvette',-7.24,6.98,-119],['HeavyCorvette',1.41,15.38,-62],
    ['MultiGunCorvette',-3.91,10.3,148],['small_fighter_1',7.83,7.4,47],
    ['LightCorvette',-7.98,14.52,-56],['LaserCorvette',8.66,14.71,49],
    ['control',-3.6,15.23,0],['control',1.96,10.66,-85],['control',6.69,11.7,-72],
    ['LindwurmFighter',-3.3,5.13,-73],['AdlerLongRangeScout',-3.1,9.36,43],
    ['AdlerLongRangeScout',-1.5,10.2,-58],['ferry',7.54,12.06,-102]
  ]) {
    const ship=locate(type,{x:x*k,z:z*k,yaw:angle*deg},[type,x,z],122)
    if(ship && type==='control')ship.face=offset(ship,0,9)
  }
  // Distribute landings along the working faces of the passenger
  // terminals and the inner turnoffs. Leave clear swept access for the
  // traffic moving above them. The station keeps these even when empty.
  for(const lane of [0,1,2]) {
    const x=terminals[lane].x*k
    const key=seedOf(seed,'line',lane)
    for(const [i,u] of [-155,-78,15,109,172].entries()){
      const type=['LightCorvette','AdlerLongRangeScout','LindwurmFighter','WespeScout','AdlerLongRangeScout'][(i+lane)%5]
      locate(type,{x:x+u,z:97+((key>>i)&3)*10,yaw:(118+((key>>i)&7)*7)*deg},[lane,'rim',i],72)
    }
  }
  // Discrete parking banks. Start with deep berths, then work toward
  // the regional stands. A safety margin separates every footprint.
  const order=['WespeScout','LindwurmFighter','AdlerLongRangeScout','LightCorvette']
  for(const [index,b] of berths.entries()){
    for(const [j,[x,z,angle]] of [[-1.18,-.43,67],[.32,-1.32,136],[1.25,.06,-27],[-.49,1.28,-70]].entries()){
      const origin=offset(b,x*(b.w+23),z*(b.d+25),angle*deg)
      const i=(j+index)%order.length
      const type=b.kind==='heavy'&&i>1?'MissileCorvette':order[i]
      locate(type,origin,[b.bay,'dock',j],77,2.4,24)
    }
  }
  // Short-hop craft fill narrow fingers of apron between full-size gates.
  for(const b of berths)for(const s of [-1,1]){
    const p=offset(b,(b.w+13)*s,(b.d-5)*s,((b.bay%4)+1)*s*.53)
    locate((b.bay+(s<0?1:0))%2?'courier':'cutter',p,[b.bay,s],74,2.86)
  }
  // A curbside facility occupies a vacant piece of pavement next to
  // the footway. Nothing is relocated to make a sightline for a pilot.
  for(const b of berths.slice().sort((a,b)=>a.d-b.d)){
    const omit=seedOf(seed,b.bay,'street')%4
    // Try the quiet side last if the busier ones have no free curb.
    const priority=[0,1,2,3].filter(i=>i!==omit).concat(omit)
    for(const i of priority){
      const t=b.platforms[i]
      if(t.wall||i===omit&&stops.some(s=>s.bay===b.bay))continue
      const face=offset(b,0,0,i*PI/2),r=i%2?b.w:b.d,w=i%2?b.d:b.w
      const s=Math.sign(cos(face.yaw)*(face.x-t.x)-sin(face.yaw)*(face.z-t.z))||1
      const key=seedOf(seed,b.bay,i,'stop')
      const u=w*(.44+(key%5)*.061)
      const kind=['lounge','pump','tower','gate'][(b.bay+i)%4]
      out:for(const z of [9.8,13,19])for(const side of [s,-s])for(const x of [u,Math.min(w-23,w*.77),w*.33,w*.13]) {
        const at=roads.address(b,i,-x*side,6.5)
        if(at===undefined)continue
        const slot={...offset(face,x*side,-r-z),type:'stop',kind,bay:b.bay,
          seed:key,at,index:i,w:13.55,d:6.04}
        if(!clear(slot,1.15))continue
        reserve(slot)
        stops.push(slot)
        break out
      }
    }
  }
  // Infill the gaps between through roads and working piers. Each strip
  // belongs to a physical address, even if nobody visits its adjoining bay.
  // Bound the loading ramps and the workers as well as the closed hull.
  for(const b of berths.slice().sort((a,b)=>a.w-b.w))for(const i of [0,1,2,3]){
    const face=offset(b,0,0,i*PI/2),r=i%2?b.w:b.d,w=i%2?b.d:b.w
    const key=seedOf(seed,'spur',b.bay,i)
    const sign=key&1?1:-1
    const targets=b.kind==='heavy'?[.18,-.41,.65]:b.kind==='medium'?[.24,-.39]:[.48]
    for(const [n,dist] of targets.entries()){
      const pick=seedOf(key,n)
      const order=['courier','taxi','cutter','taxi','courier']
      const type=order[pick%order.length]
      const choices=b.kind!=='light'&&pick%7===1?['race',type,'taxi']:[type,'taxi']
      const turn=deg*((pick>>>9)%119-59+((pick&8)?0:143))
      const u=dist*w*sign
      pocket:for(const kind of new Set(choices))for(const y of [13.5,21,31,40]){
        for(const x of [u,u-12,u+12,-u,-u-11,-u+11]){
          if(abs(x)>w-9)continue
          const p=offset(face,x,-r-y,turn)
          const slot=park(kind,p,[b.bay,i,'spur',n],1.8)
          if(slot){
            slot.curb=b.bay
            break pocket
          }
        }
      }
    }
  }
  // A strip between the two carriageways is wide enough to set down
  // a small taxi parallel to the curb. The outboard ends of the broad
  // aprons can also take cargo launches with their ramps extended.
  for(const b of berths){
    const {center}=paintLayout(b)
    b.ranks=[]
    const small=b.kind==='light',large=b.kind==='heavy'
    for(const end of [-1,1]){
      const key=seedOf(seed,b.bay,end,'rank')
      if(small && end!==(b.bay%2?1:-1))continue
      const sign=key%2?1:-1
      const seats=small?[sign]:large?[sign,-sign,sign*2,-sign*2]:
        (key%4===0?[sign]:[sign,-sign])
      const taxiSide=key&4?1:-1
      for(const side of seats){
        const id=seedOf(side,key,'parking')
        const taxi=small || (large?id%2===0:side===taxiSide)
        const type=taxi?'taxi':'courier'
        const w=taxi?4.4:5,d=yard[type][1]
        const base=small?15:large?26:side===(key&8?1:-1)?17:25
        const x=side*(base+(id>>>9)%(small?4:large?23:17))
        const r=b.d-center
        // The forward and aft locations stay outside the full rated
        // landing circle, independent of which hull comes to visit.
        if(r-w<b.limit/2+1 || abs(x)+d>b.w-19)continue
        const yaw=(id&2?1:-1)*PI/2+(taxi&&!small?(id%13-6)*.012:0)
        const place=offset(b,x,end*r,yaw)
        if(b.ranks.some(q=>q.end===end&&abs(x-q.x)<d+q.half+2))continue
        const rank={...place,type,w,d,seed:id,rank:b.bay}
        b.ranks.push({x,end,half:d+1})
        ships.push(rank)
      }
    }
  }
  // Retain the terminal origins for the physical approach and the
  // cutaway. Never synthesize a collider for an unbuilt terminal.
  const fronts=ships.filter(s=>s.face).map(s=>({...s.face,type:s.type,seed:s.seed}))
  for(const s of ships)if(s.type==='express')s.terminals=fronts.filter(p=>Math.hypot(p.x-s.x,p.z-s.z)<240)
  // The service-road shelter occupies real space even on a quiet shift.
  for(const s of ships)if(s.type==='express'&&s.z>=260&&s.lane!==1&&limit>=60){
    const port=s.lane===2
    reserve({type:'motorShelter',x:s.x+(port?-28.75:85.96),z:s.z+(port?75.86:-1.25),
      w:9.05,d:3.3,yaw:port?Math.PI:-Math.PI/2})
  }
  const visitors=visitorStands({seed,crew,limit:Math.min(limit,hangars[style].limit),berths,clear,reserve})
  return {scale,berths,blocks,streets,ships,platforms,terminalsByRail,stops,roads,visitors}
}
