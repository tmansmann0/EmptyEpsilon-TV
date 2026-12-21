import {damageLocation,impactBearing,markHull,patternFor,mendHull,panelLevels,panelRepairTime,remainingGlass} from '../../damage-zones.js'
import {wallYaw} from '../../screens.js'

// The side windows always look out into the sector, even when the main TV
// has been switched to a conversation or a chart. Before launch every
// receiver sees the same small anchorage for alignment.
const berth={
  time:0,alert:'green',events:[],damageZones:{},
  player:{id:'player',x:0,y:0,heading:0,speed:0,hull:100,energy:100,shields:100,shieldsUp:false,
    systems:{shields:{power:100,health:100},sensors:{power:100,health:100}}},
  objects:[
    {id:'planet',kind:'planet',model:'veyra',x:41,y:29},
    {id:'visitor',kind:'ship',model:'crown',x:19,y:0,heading:246},
    {id:'traffic',kind:'ship',model:'hearthline',x:26,y:-19,heading:44},
    {id:'escort',kind:'ship',model:'lantern',x:-17,y:0,heading:40},
    {id:'guard',kind:'ship',model:'patrol',x:-18,y:-12,heading:164},
    {id:'tender',kind:'ship',model:'hearthline',x:9,y:-19,heading:223},
    {id:'buoy',kind:'ship',model:'collector',x:-8,y:-16,heading:115}
  ]
}

export function sceneTest(test) {
  return test==='damage' || test==='alert' || test==='repair' || test==='panels' || test==='repaired'
}

export function displayGame(state,age) {
  const {test,config}=state.screen
  const source=state.game||berth
  if(!sceneTest(test))return source
  // Preview events belong to this output only. Supply a separate clock even
  // in a paused mission and discard everything when the operator ends the test.
  const time=test==='repaired'?20:age+20
  const nominal={power:100,health:100}
  const p={...source.player,hull:100,energy:100,shields:100,shieldsUp:true,
    systems:{...source.player.systems,sensors:nominal,shields:nominal}}
  delete p.shieldChangedAt
  delete p.shieldStrainAt
  const g={...source,time,alert:'red',alertSince:20,player:p,events:[],damageZones:{},panelBanks:{}}
  if(test==='alert')return g
  if(test==='panels' || test==='repaired')return {...g,alert:'green',inspectPanels:test}
  const repair=test==='repair'
  const alertAt=repair?.84:2.65
  const restoreAt=repair?3.84:14.7
  if(age<alertAt || age>=restoreAt)g.alert='green'
  g.alertSince=20+(age<alertAt?0:age>=restoreAt?restoreAt:alertAt)
  const count=config.side==='aft'?2:3
  const order=count===2?[0,1,0,1]:[1,0,2,1]
  const single=config.slot && (config.side==='aft'||config.side==='port'?count-config.slot:config.slot-1)
  const times=repair?[.93]:[1.15,3,6.1,9.3,12.3]
  const amounts=repair?[22]:[0,16,19,21,14]
  for(let i=0;i<times.length;i++) {
    if(age<times[i])break
    const pane=config.slot?single:order[Math.max(0,i-1)]
    const bearing=wallYaw[config.side]+90*((pane+.5)/count-.5)
    const a=(p.heading+bearing)*Math.PI/180
    const event={id:10001+i,time:20+times[i],type:'impact',weapon:'torpedo',
      from:{id:'test',x:p.x+12*Math.sin(a),y:p.y+12*Math.cos(a)},
      to:{id:p.id??'player',x:p.x,y:p.y},heading:p.heading,absorbed:i||repair?0:24,hullDamage:amounts[i]}
    p.hull-=event.hullDamage
    p.shields-=event.absorbed
    g.events.push(event)
    // Use a repeatable pattern for the calibration reel, so changing an
    // optical setting lets the operator compare the very same damaged pane.
    const key=damageLocation(bearing).key
    markHull(g,event,patternFor(key))
  }
  if(age>=restoreAt){
    p.hull=100
    if(repair)p.glassRepair=1
    mendHull(g,20+restoreAt)
  }
  return g
}

// Map sustained damage to physical locations, independently of the outside
// camera's aim. A single cracked port doesn't break the opposite window.
export function localDamage(config,game,time) {
  const zones=[],scars=[]
  const visible=bearing=>{
    const hit=damageLocation(bearing)
    if(config.side!==hit.side || (config.slot && config.slot!==hit.slot))return null
    const n=hit.side==='aft'?2:3
    return config.slot?hit.x*n%1:hit.x
  }
  for(const [key,zone] of Object.entries(game.damageZones||{})){
    const x=visible(zone.bearing)
    if(x==null)continue
    // The row follows the nearest compartment. Its history survives
    // complete glass regeneration on ships with self-healing panes.
    const trips=game.panelBanks?.[key]?.trips
    if(config.panelLayout==='row' && trips?.length)scars.push({x,trips})
    if(zone.damage>0 || remainingGlass(zone,time)>0 ||
        zone.repairs?.some(r=>time-r.at<panelRepairTime)) {
      zones.push({...zone,x,age:Math.max(0,time-zone.at),time})
    }
  }
  const impacts=[]
  for(const event of game.events){
    if(event.type!=='impact' || event.to.id!==(game.player?.id??'player') || time-event.time>2.4 || time<event.time)continue
    const x=visible(impactBearing(event))
    if(x!=null)impacts.push({event,x,age:time-event.time})
  }
  const bank=game.panelBanks?.[config.side+(config.slot||'')]
  return {zones,impacts,bank,scars,inspectPanels:game.inspectPanels}
}

export function panelState({zones,bank,scars=[],inspectPanels},index,count,stage,time) {
  if(inspectPanels==='repaired')return {repaired:true}
  if(inspectPanels==='panels')return {age:time,sinceHit:time,id:index+101,damage:16}
  if(stage==null) {
    // A row panel may be hit from more than one compartment. Its cover
    // belongs to whichever one opened it first, even after glass repair.
    let first=Infinity
    for(const {x,trips} of scars){
      const d=Math.abs(index-Math.min(count-1,Math.floor(x*count)))
      const trip=trips[d]
      if(trip)first=Math.min(first,trip.openedAt??trip.at)
    }
    const active=panelDamage(zones,index,count)
    if(active)return {...active,openAge:Math.max(active.age,time-first)}
    return first<=time?{repaired:true}:null
  }
  const trip=bank?.trips[stage]
  if(!trip)return null
  const openAge=time-(trip.openedAt??trip.at)
  if(openAge<0)return null
  // A heavy hit can trigger several faults at staggered times. Keep the
  // previous repaired appearance until this particular fault begins.
  if(time<trip.at)return {repaired:true}
  const age=time-trip.at
  const elapsed=trip.closedAt!=null && time>=trip.closedAt?time-trip.closedAt:null
  if(elapsed!=null && elapsed>=panelRepairTime)return {repaired:true}
  return {age,openAge,sinceHit:age,id:trip.id,elapsed,damage:trip.heat??bank.damage-panelLevels[stage]}
}

export function panelDamage(zones,index,count) {
  let state=null,closing=null
  for(const z of zones){
    const d=Math.abs(index-Math.min(count-1,Math.floor(z.x*count)))
    const threshold=panelLevels[d]
    const damage=z.damage-threshold
    if(damage>=0) {
      if(!state || damage>state.damage)
        state={damage,age:z.previous>=threshold?Infinity:z.age,sinceHit:z.age,id:z.id}
    } else {
      const repair=z.repairs?.find(r=>r.level===threshold)
      if(!repair)continue
      const elapsed=z.time-repair.at
      if(elapsed>=0 && elapsed<panelRepairTime && (!closing || elapsed<closing.elapsed))
        closing={elapsed,damage:repair.heat,age:z.age,sinceHit:z.age,id:z.id}
    }
  }
  return state||closing
}
