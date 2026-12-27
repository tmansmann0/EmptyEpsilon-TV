import * as T from 'three'
import { Assembly,paint,steel,dark,silver,black,gold,ice,sides,disposeAssembly } from './assembly.js'
import { fleet } from './busway.js'
import { guideway } from './road-surface.js'
import { motorPool } from './motor-pool.js'
import { doorCentres } from './busway-fleet.js'
import { rider } from './shuttle-stop.js'
import { apronTraffic,carriage } from './departures.js'
import { runningBoards } from './running-boards.js'

const {ceil,cos,sin}=Math
const curb=paint(0x617384),painted=paint(0xc7d0c6),amber=paint(0xf4ba64)
const level=.067

function point(q,u,h=0) {
  return [q.x-u*sin(q.angle),level+q.y+h,q.z+u*cos(q.angle)]
}

function flyover(y,road) {
  const {at,span,ramp}=road.span
  for(const s of sides) {
    // Leave the entire express busway, both sidewalks and the tram piers
    // under a clear span. The two carriageways have independent supports.
    const count=ceil(ramp/24)
    for(let i=0;i<count;i++){
      const q=road.sample(at+s*(span+i*ramp/count)),h=road.height(at+s*(span+i*ramp/count))
      if(h<1.33)continue
      q.y=0
      const [x,,z]=point(q,0)
      y.box(dark,x,.21,z,2.2,.48,2.2)
      y.box(amber,x,.51,z,1.94,.19,1.94)
      y.rod(steel,[x,.41,z],[x,h-.56,z],.724,.825,8)
      for(const a of sides)y.rod(steel,point(q,0,h*.42),point(q,a*2.1,h-.67),.206)
    }
  }
}

function paving(y,plan) {
  const {roads}=plan
  for(const piece of roads.pieces) {
    const {road,start,end}=piece
    if(!road?.span)continue
    flyover(y,road)
    const n=ceil((end-start)/2.63)
    let p=roads.sample(start)
    for(let i=0;i<n;i++) {
      const q=roads.sample(start+(i+1)*(end-start)/n)
      const strip=(a,b,h,c)=>y.quad(c,point(p,a,h),point(p,b,h),point(q,a,h),point(q,b,h))
      const bridge=p.y>.035||q.y>.035
      if(bridge)strip(-2.75,2.75,-.639,dark)
      for(const s of sides) {
        if(bridge) {
          const a=s*2.73
          const panel=(lo,hi,c)=>y.quad(c,point(p,a,lo),point(p,a,hi),point(q,a,lo),point(q,a,hi))
          panel(-.65,.241,steel)
          panel(.241,.341,amber)
          panel(.906,1.016,silver)
          if(i%2===0) {
            const pillar=(q,d)=>point(q,a,d)
            y.quad(steel,pillar(p,.34),pillar(p,.94),point({...p,x:p.x+.108*cos(p.angle),z:p.z+.108*sin(p.angle)},a,.34),
              point({...p,x:p.x+.108*cos(p.angle),z:p.z+.108*sin(p.angle)},a,.94))
          }
          if(i%3===0)panel(-.51,-.43,ice)
        }
      }
      p=q
    }
  }

  const stretch=(at,i,j,x,width,mat,h=.035)=>{
    const a=roads.sample(at+i),b=roads.sample(at+j)
    y.quad(mat,point(a,x-width,h),point(a,x+width,h),point(b,x-width,h),point(b,x+width,h))
  }
  function arrows(at) {
    for(let j=0;j<3;j++){
      const d=at+j*1.19,q=roads.sample(d),p=roads.sample(d+.84)
      for(const s of sides)y.quad(painted,point(q,.954*s,.024),point(q,1.183*s,.024),
        point(p,-.084*s,.024),point(p,.171*s,.024))
    }
  }
  for(const site of plan.berths)for(let i=0;i<4;i++){
    const mid=roads.address(site,i,0,5)
    if(mid===undefined)continue
    for(let j=-3;j<=3;j++)stretch(mid,j*.67-.171,j*.67+.171,0,1.92,painted)
    for(const s of sides)stretch(mid,3.1*s,3.24*s,0,2.346,amber)
    if(roads.address(site,i,0,14)!==undefined)arrows(mid-12)
  }
  for(const piece of roads.pieces)if(piece.road){
    const {first,straight}=piece.road
    if(straight>8)arrows(piece.start+first.length+3)
    for(let x=22;x<straight-12;x+=48)arrows(piece.start+first.length+x)
  }
  // A paved landing from the boarding edge to each real destination.
  for(const stop of plan.stops) {
    const {at,kind}=stop
    const p=roads.sample(at)
    const width=Math.hypot(stop.x-p.x,stop.z-p.z)-5.27
    const stripe=kind==='gate'||kind==='lounge'?ice:gold
    stretch(at,-6.27,6.27,(2.7+width)/2,(width-2.7)/2,curb,.048)
    for(const s of sides){
      stretch(at,s*5.1,s*5.4,3.46,.727,painted,.058)
      stretch(at,s*1.5,s*5.4,2.99,.118,stripe,.067)
    }
    for(let i=-2;i<=2;i++)stretch(at,i*.543-.16,i*.543+.16,3.76,.91,painted,.059)
  }
}

export function apronShuttles(plan,crew,staff,pool) {
  const root=new T.Group(),paved=new Assembly()
  root.name='Apron shuttles'
  const traffic=apronTraffic(plan,crew)
  const boards=runningBoards(root,traffic,crew,staff)
  paving(paved,plan)
  root.add(guideway(plan.roads,point),paved.buildFixed('Apron crossings',3.3))
  if(staff)for(const stop of plan.stops)if(stop.kind==='gate'||stop.kind==='lounge') {
    staff.scheduled(rider(stop,plan.roads,traffic,crew))
    staff.scheduled(rider(stop,plan.roads,traffic,crew,true))
  }
  const depot=pool??motorPool(root)
  const stock=depot.route(root,[traffic],fleet,true,plan.roads)
  const door=new T.Matrix4()
  const m=new T.Matrix4()
  return {root,traffic,update(t,camera,eye){
    if(!pool)depot.begin(eye)
    stock.start()
    boards?.begin()
    for(const train of traffic.update(t)) {
      if(train.spills)continue // These lorries have a working bed and a jack.
      for(const car of train.cars){
        const {kind,sx,sy,sz}=car
        const {size,tyres,track}=fleet[kind]
        const d=train.run-car.offset
        const {x,y,z,c,s,cosine:l,sine:k}=carriage(plan.roads,d,size*sx)
        m.set(c*l*sx,-c*k*sy,s*sz,x, k*sx,l*sy,0,level+y, -s*l*sx,s*k*sy,c*sz,z, 0,0,0,1)
        boards?.place(car,m,t,train.dismount,eye)
        if(!stock.vehicle(car,m,1,t,d,train.open))continue
        if(kind==='bus'){
          for(const u of doorCentres)for(const side of sides){
            door.makeTranslation(u+side*(.321+.639*train.open),0,1.526)
            stock.part('leaf',door.premultiply(m))
          }
        }
        for(const [at,r,beam=track] of tyres) {
          const radius=r*sy,theta=Math.atan2(k,l)-d/radius
          const u=cos(theta)*radius,v=sin(theta)*radius
          const forward=l*at*sx-k*radius
          m.set(c*u,-c*v,s*beam*sz,x+c*forward,
            v,u,0,level+y+k*at*sx+l*radius,
            -s*u,s*v,c*beam*sz,z-s*forward,0,0,0,1)
          stock.part('axle',m)
        }
      }
    }
    boards?.finish()
    if(!pool)depot.finish()
  },dispose(){
    if(!pool)depot.dispose()
    disposeAssembly(root)
  }}
}
