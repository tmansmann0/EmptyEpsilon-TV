import { visitingShips,isVisitingShip } from '../../visiting-ships.js'
import { factionBy,raceBy } from '../../peoples/catalog.js'
import { seedOf } from '../../hangar-traffic.js'

const {PI,cos,sin,max}=Math

export function visitorStands({seed,crew,limit,berths,clear,reserve}){
  const requested=crew?.fleet?.filter(isVisitingShip)
  const local=factionBy(crew?.faction)?.ships??[]
  const familiar=new Set((crew?.species??[]).flatMap(id=>raceBy(id)?.ships??[]))
  const order=requested??Object.keys(visitingShips)
  const stands=[]
  const jobs=order.map((model,i)=>{
    const type=visitingShips[model]
    const w=type.width/2+(type.beam||0)+7
    const d=type.length/2+(type.aft||0)+7
    const key=seedOf(seed,'stand',model,i)
    return {type:'visitor',model,w,d,seed:key,priority:local.includes(model)?2:familiar.has(model)?1:0}
  }).filter(o=>2*max(o.w-7,o.d-7)<=limit&&!visitingShips[o.model].flyby)
  // A heavy ship needs the deep stands, a short ship can take the gap
  // between two piers. Keep the entire working area off the taxiways.
  for(const ship of jobs.sort((a,b)=>b.w*b.d-a.w*a.d||b.priority-a.priority)){
    const list=berths.slice().sort((a,b)=>{
      const score=p=>seedOf(ship.seed,p.bay)%100+
        (ship.w>84&&p.kind!=='heavy'?110:p.kind==='heavy'&&ship.priority?55:0)
      return score(a)-score(b)
    })
    let parked=false
    for(const b of list){
      const a=seedOf(b.bay,ship.seed)%360*PI/180
      const r=max(b.w,b.d)+Math.min(ship.w,ship.d)+14
      for(let n=0;n<120;n++){
        const angle=a+n*2.3999632297
        const radius=r-11+n*3.1
        ship.x=b.x+radius*cos(angle)
        ship.z=b.z+radius*sin(angle)
        for(const turn of [0,PI*.5,-PI*.25]){
          ship.yaw=(ship.seed%18-9)*.023+turn+PI*(ship.seed%2)
          if(!clear(ship,3.8))continue
          reserve(ship)
          stands.push(ship)
          parked=true
          break
        }
        if(parked)break
      }
      if(parked)break
    }
  }
  return stands
}
