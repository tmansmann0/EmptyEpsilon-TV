import {carriage} from './departures.js'
import {eventAge} from './traffic-order.js'
import {ease,mix} from './choreography.js'
import {pressTruck,stations} from './rescue-crew.js'

const {min,max,abs,PI,sin,cos,hypot}=Math
const fade=(t,a,b)=>ease((t-a)/(b-a))
const post=stations[2]
const arrive=13.55,leave=18.74
const level=.067

// Dispatch the nearest eligible passenger. Forecast on copied records so
// a camera looking back along the queue can't advance the traffic clock.
// Only volunteer on the flat shoulder, with time to return to the SAME
// tractor before it pulls away. Everyone else can visibly object.
export function reliefDuty(traffic,riders){
  const here={}
  const forecast=traffic.trains.map(t=>({...t}))
  const tickets=new WeakMap()
  function find(job,epoch){
    const {roads}=traffic
    const at=traffic.update(epoch+12.82,forecast),choices=[]
    for(const [i,train] of at.entries()){
      const car=train.cars[0]
      if(train.blocked!==job||!riders.has(car))continue
      const d=train.run-car.offset
      const q=carriage(roads,d,4.82*car.sx),{base}=job
      const x=(q.x-base.x)*q.c-(q.z-base.z)*q.s
      if(x> -5||x< -17.2||abs(q.y)>.002||abs(q.sine)>.001)continue
      if(hypot(base.x+q.c*x-q.x,base.z-q.s*x-q.z)>.005||
        abs(q.c-cos(base.yaw))+abs(q.s-sin(base.yaw))>.002)continue
      choices.push({car,i,x,d})
    }
    for(const seat of choices.sort((a,b)=>b.x-a.x)){
      const {i,d,x,car}=seat
      const run=min(4.8,(post.x-x)/2.8+.17)
      const depart=arrive-run,start=depart-1.79
      const seated=leave+(post.x-x)/2.78+2.17
      function stopped(t){
        const train=traffic.update(epoch+t,forecast)[i]
        return train.blocked===job&&abs(train.run-car.offset-d)<.001
      }
      if(stopped(start-.075)&&stopped(seated+.19))
        return {epoch,job,car,x,start,depart,seated}
    }
    return {epoch}
  }
  return (train,t)=>{
    const job=train.blocked
    if(!job)return
    const age=eventAge(job,t),epoch=t-age
    let ticket=tickets.get(job)
    if(!ticket||abs(ticket.epoch-epoch)>.001){
      ticket=find(job,epoch)
      tickets.set(job,ticket)
      job.rider=!!ticket.car
    }
    here.age=age
    here.ticket=ticket.car===train.cars[0]?ticket:null
    return here
  }
}

// Distance and contact timing are independent of the render rate. A small
// acceleration at each end, a few quick strides and a weighted plant.
function run(t,start,end){
  const h=min(.158,(end-start)*.42)
  const a=max(0,min(end-start,t-start)),b=end-start-a
  if(a<h)return a*a/(2*h)/(end-start-h)
  if(b<h)return 1-b*b/(2*h)/(end-start-h)
  return (a-h*.5)/(end-start-h)
}

export function respond(p,b,response,t){
  const {ticket,age:u}=response
  const jam=fade(u,.85,3.21)*fade(u,28.4,25.83)
  b.turn=mix(b.turn,-1.32+.143*sin(t*2.16),jam)
  b.annoyed=jam*(.5+.5*sin(t*1.51))**4
  if(!ticket)return
  const {start,depart,seated,x,job}=ticket
  if(u<start||u>seated)return
  const back=seated-1.13
  const walkOut=start+1.04
  b.annoyed=0
  if(u<walkOut||u>=back)return
  // Feet are now on the pavement. Leave the vehicle-space handholds.
  p.ride=null
  if(u>=post.start&&u<=post.end){
    pressTruck(p,job,u,2)
    return
  }
  let along=x,across=2.327,turn=PI
  p.speed=0
  if(u<depart){
    turn=PI-PI*.5*fade(u,walkOut,walkOut+.36)
    p.action='protest'
    p.time=u-walkOut
    p.from='cling'
    p.previousRide=b
    p.blend=fade(p.time,0,.249)
  }else if(u<post.start||u>=leave){
    const returning=u>=leave
    const from=returning?leave:depart,to=returning?back-.38:arrive
    const f=run(u,from,to),k=returning?1-f:f
    const d=post.x-x
    along=x+d*k
    across=2.327-.335*fade(k,0,.14)+.508*fade(k,.841,1)
    turn=returning?PI+.5*PI*fade(u,from,from+.35)*fade(u,back-.012,to-.2):
      PI*.5+PI*.5*fade(u,to-.218,post.start)
    p.distance=d*f
    p.speed=d/(to-from-.158)
    p.action=u<to?'run':'idle'
    p.time=p.distance/2.8
    p.from=u<to?'protest':'run'
    p.fromTime=u<to?(returning?.93:depart-walkOut):p.time
    p.blend=u<to?fade(u,from,from+.264):fade(u,to,to+.214)
  }else{
    along=post.x
    across=post.z
    const react=u<leave-.93
    p.action=react?'relief':'protest'
    p.time=react?u-post.end:u-leave+.93
    p.from=react?'idle':'relief'
    p.fromTime=u-post.end
    p.blend=fade(p.time,0,.235)
  }
  const {base}=job,c=cos(base.yaw),s=sin(base.yaw)
  p.x=base.x+c*along+s*across
  p.z=base.z-s*along+c*across
  p.y=level
  p.yaw=base.yaw+turn
}

export function dismount(response,open){
  const job=response?.ticket
  if(!job)return open
  const {age}=response
  return max(0,min(1,(age-job.start)/1.04,(job.seated-age)/1.13))
}
