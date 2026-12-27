import {offset} from './plan.js'
import {separationXZ} from './footways.js'

// The narrow strip between the buildings and the buses is a real
// pavement. Approach it from the side, outside the bollards. Only the
// two marked door paths go right up to a stopped coach.
function platform(roads,stop,side){
  const {x,z,angle}=roads.sample(stop.at)
  const edge={x,z,yaw:-angle}
  const outer=offset(stop,15.71*side,4.26)
  const lane=offset(edge,-15.71*side,3.81)
  return {edge,stop,outer,lane}
}

function corridor(paths,a,b,maxDistance){
  if(separationXZ(a,b)>maxDistance)return
  const route=paths.route(a,b)
  if(!route)return
  let d=0,p=a
  for(const q of route){
    // Reject a route reaching the far side by crossing live tarmac.
    // Longer journeys can use a coach instead.
    if(!paths.clear(p,q,3))return
    d+=separationXZ(p,q)
    if(d>maxDistance*1.32)return
    p=q
  }
  return {route:[a,...route],length:d}
}
function best(options,option,by){
  const i=options.findIndex(q=>q[by]===option[by])
  if(i===-1)options.push(option)
  else if(options[i].length>option.length)options[i]=option
}

export function passengerWays(plan,stands,paths){
  const hotels=plan.ships.filter(q=>q.type==='hotel'&&q.face)
  const stops=plan.stops.filter(q=>q.kind==='gate'||q.kind==='lounge')
  const arrivals=[],destinations=new Map()
  for(const hotel of hotels){
    // Use the open side of the street, out of the restaurant queues.
    for(const sign of [-1,1]){
      const door=offset(hotel.face,sign*18.87,4.1)
      arrivals.push({hotel,door,sign})
      for(const stop of stops){
        if(separationXZ(stop,hotel)>235)continue
        for(const side of [-1,1]){
          const port=platform(plan.roads,stop,side)
          const path=corridor(paths,port.outer,door,184)
          if(!path)continue
          if(!destinations.has(stop))destinations.set(stop,[])
          best(destinations.get(stop),{...port,...path,hotel,sign},'hotel')
        }
      }
    }
  }
  const lines=[]
  for(const stand of stands){
    const {pad,links,clock}=stand
    if(pad.roof||!pad.hulls.includes('kite')||!links.seats.length||!clock.period)continue
    const walk=[],departures=[],bus=[]
    for(const sign of [-1,1]){
      const exit=offset(pad.base,3.94*pad.s,19.11*sign)
      for(const q of arrivals){
        const path=corridor(paths,exit,q.door,186)
        if(path)best(walk,{...q,...path,exit:sign},'hotel')
      }
      for(const stop of stops){
        if(separationXZ(stop,exit)>229)continue
        for(const side of [-1,1]){
          const port=platform(plan.roads,stop,side)
          const path=corridor(paths,exit,port.outer,207)
          if(path)best(departures,{...port,...path,exit:sign},'stop')
        }
      }
    }
    for(const from of departures)for(const [stop,legs] of destinations){
      if(from.stop===stop)continue
      const road=(stop.at-from.stop.at+plan.roads.length)%plan.roads.length
      if(road>10700)continue
      for(const to of legs){
        if(walk.some(q=>q.hotel===to.hotel&&q.length<from.length+to.length))continue
        bus.push({from,to,hotel:to.hotel,exit:from.exit,metres:road,
          cost:road/6.8+from.length+to.length})
      }
    }
    bus.sort((a,b)=>a.cost-b.cost)
    if(bus.length||walk.length)lines.push({stand,walk,bus})
  }
  return lines
}
