import { Group } from 'three'
import {relative} from './passengers.js'
import {separationXZ} from './footways.js'
import {movement,delta,ease,mix} from './choreography.js'
import {mealCarts} from './meal-cart.js'
import {Assembly,steel,silver,black,dark,ceramic,paint,glow,disposeAssembly} from './assembly.js'
import {seedOf} from '../../hangar-traffic.js'

const {PI,sin,max}=Math
const half=PI/2
const kitchenX=-15.64
const stow=.285,raised=.688,transfer=1.08
const pulse=(t,a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))

// The rover points along its local X. Turn on its own wheelbase before
// setting off, so the tray stays upright even when the path doubles back.
function drive(start,points,end){
  const path=movement([start.x,start.z,start.yaw+half])
  for(const p of points){
    if(separationXZ(path.end,p)<.04)continue
    const heading=Math.atan2(p.x-path.end.x,p.z-path.end.z)
    path.hold(.53,'turn',path.end.yaw+delta(path.end.yaw,heading))
    path.go(p.x,p.z,'drive',1.88)
    path.end.yaw=path.pieces.at(-2).yaw
  }
  path.hold(.64,'turn',path.end.yaw+delta(path.end.yaw,end.yaw+half))
  return path
}

function journey(kitchen,slot,walkways){
  const oven=relative(kitchen.face,kitchenX,0)
  const base=relative(oven,0,.99)
  const anchor=relative(slot,0,2.52)
  const door=relative(anchor,2.87,5.64)
  // There is no pathfinding through a moving service lane. A hatch serves
  // only a short, clear pavement on its own side of the road.
  const a=relative(oven,0,2.81),b=relative(door,0,1.20)
  if(separationXZ(a,b)>67||!walkways.clear(a,b,3))return
  const outbound=drive(base,[a,b,door],door),inbound=drive(door,[b,a,base],base)
  const approach=-3.86-outbound.at,returnAt=3.56
  const load=approach-5.18
  const roundTrip=outbound.end.distance+inbound.end.distance
  const spin=outbound.end.yaw-outbound.start.yaw
  const seed=seedOf('rover',slot.seed)
  // A crew sometimes packs both of its own trays. Other days a guest
  // orders a hot meal. Leave the kitchen and its robot in place either way.
  const ordered=n=>n===0||seedOf(seed,Math.floor(n/3))%3!==((n%3)+3)%3
  function pose(dt,counter=raised){
    const home=dt-approach
    const coming=dt<returnAt
    const p=coming?outbound.pose(home):inbound.pose(dt-returnAt)
    const angle=p.yaw-half
    const steer=p.yaw-(coming?outbound:inbound).start.yaw+(coming?0:spin)
    const lift=pulse(home,-4.12,-3.64,-1.71,-.99)
    const rise=pulse(dt,-1.75,-.66,1.99,2.63)
    const served=home>=-4.12&&dt<transfer
    const open=pulse(home,-5.18,-4.12,-.98,-.06)+pulse(dt,-2.84,-1.83,2.66,3.5)
    const platform=relative({...p,yaw:angle},-.009,0,mix(mix(stow,raised,lift),counter,rise))
    const slide=pulse(home,-3.46,-2.17,-1.77,-.85)
    let tray=null
    if(served){
      if(home<-2.17)tray=relative(oven,-.009,mix(-.021,.99,slide),raised)
      else if(open>0)tray=platform
    }
    return {x:p.x,z:p.z,y:0,yaw:angle,distance:p.distance+(coming?0:outbound.end.distance),
      turn:steer,open,flex:-.04*p.speed+.008*sin(p.distance*6)*p.speed,platform,tray,slide}
  }
  return {slot,base,oven,door,approach,load,returnAt,outbound,inbound,roundTrip,ordered,pose,transfer}
}

export function takeawayPlan(plan,crew,walkways){
  const routes=new Map()
  if(!crew.robots?.includes('attendant'))return routes
  const berths=plan.ships.filter(s=>s.type==='courier')
  for(const site of plan.ships)if(site.type==='hotel'&&site.face){
    const service=relative(site.face,kitchenX,2.81)
    const distance=s=>separationXZ(service,relative(s,2.87,9.36))
    for(const slot of berths.filter(s=>!routes.has(s)).sort((a,b)=>distance(a)-distance(b))){
      if(distance(slot)>67)break
      const run=journey(site,slot,walkways)
      if(!run)continue
      routes.set(slot,run)
      break
    }
  }
  return routes
}

// One heated takeaway hatch at the end of a real Tideline counter. The
// telescoping runners align with the short lift inside the delivery well.
function hatch(root,oven){
  const stand=new Group(),shell=new Assembly(),lift=new Assembly(),rails=new Assembly()
  const tea=paint(0x176168),brass=paint(0xcc8135),hot=glow(0xffc069,1.33)
  stand.position.set(oven.x,0,oven.z)
  stand.rotation.y=oven.yaw
  shell.box(dark,0,.10,-.01,.959,.2,.65)
  shell.box(tea,0,.406,-.01,1.002,.481,.711)
  shell.box(steel,0,.76,-.287,1.001,.67,.178)
  shell.box(black,0,.833,-.181,.675,.32,.06)
  shell.box(ceramic,0,1.058,-.034,1.08,.142,.811)
  shell.box(brass,0,.621,0,1.012,.06,.742)
  shell.box(dark,0,.413,.36,.813,.311,.054)
  shell.box(steel,0,.416,.393,.778,.254,.015)
  for(const s of [-1,1]){
    shell.box(tea,s*.422,.82,-.01,.158,.37,.712)
    shell.box(silver,s*.347,.816,-.012,.023,.329,.684)
    shell.box(hot,s*.308,.96,.004,.025,.031,.611)
    shell.box(brass,s*.425,.841,.36,.109,.186,.019)
    for(let i=-1;i<=1;i++)shell.box(black,s*.193,.429+i*.061,.402,.311,.032,.009)
    rails.box(silver,s*.106,.647,-.246,.038,.041,.493)
    rails.box(dark,s*.106,.661,-.074,.033,.033,.228)
  }
  shell.box(hot,0,.968,.268,.602,.024,.036)
  lift.box(steel,0,-.016,0,.403,.027,.305)
  lift.box(dark,0,-.135,0,.13,.213,.121)
  lift.box(silver,0,-.39,0,.084,.312,.084)
  const platform=lift.buildFixed('Tray lift',.51),slide=rails.buildFixed('Takeaway runners',.47)
  stand.add(shell.buildFixed('Tideline hot shelf',.64),slide)
  root.add(stand,platform)
  return {stand,platform,slide}
}

export function takeaways(root,routes,wake){
  if(!routes.size)return
  const station=new Group()
  root.add(station)
  const carts=mealCarts(station,routes.size,wake)
  const entries=Array.from(routes.values(),r=>({r,...hatch(station,r.oven)}))
  return {ready:carts.ready,update(t,eye,kit){
    carts.begin(eye)
    for(let i=0;i<entries.length;i++){
      const {r,stand,platform,slide}=entries[i]
      const order=r.lunch.order(t)
      const dt=order?t-order.pick:Infinity
      const p=r.pose(dt,order?.counter)
      const visible=carts.place(i,p)
      stand.visible=!eye||eye.sample(r.oven.x,.7,r.oven.z,1.37)>1.45
      slide.visible=p.slide>0
      slide.position.z=.352+.567*p.slide
      platform.visible=visible&&p.open>0
      if(platform.visible){
        const a=p.platform
        platform.position.set(a.x,a.y,a.z)
        platform.rotation.y=a.yaw
        platform.scale.y=Math.min(1.22,(a.y-.142)/.54)
      }
      if(p.tray&&(visible||stand.visible))kit.put({kind:'tray',...p.tray,seed:order.seed,amount:1})
    }
    carts.finish()
  },dispose(){
    carts.dispose()
    disposeAssembly(station)
  }}
}
