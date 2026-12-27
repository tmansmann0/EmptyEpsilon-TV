import {damageLocation,impactBearing,markHull,patternFor,mendHull,panelLevels,panelRepairTime,remainingGlass} from '../../damage-zones.js'
import {wallYaw} from '../../screens.js'
import {calibrationCues,smooth} from './calibration.js'

// A paired screen at rest shows the same sky as a clean sector. Keep the
// normal viewing angle, glass and lighting while awaiting the first packet.
const berth={
  time:0,alert:'green',events:[],damageZones:{},
  player:{id:'player',x:0,y:0,heading:0,speed:0,hull:100,energy:100,shields:100,shieldsUp:false,
    systems:{shields:{power:100,health:100},sensors:{power:100,health:100}}},
  objects:[]
}

export const sceneTest=test=>Object.hasOwn(calibrationCues,test)
export const exteriorGame=state=>state.game||berth

export function displayGame(state,age) {
  const {test,config}=state.screen
  const source=exteriorGame(state)
  if(!sceneTest(test))return source
  // Preview events belong to this output only. Supply a separate clock even
  // in a paused mission and discard everything when the operator ends the test.
  const time=age+20
  const nominal={power:100,health:100}
  const p={...source.player,hull:100,energy:100,shields:100,shieldsUp:true,
    systems:{...source.player.systems,sensors:nominal,shields:nominal}}
  delete p.shieldChangedAt
  delete p.shieldStrainAt
  const g={...source,time,alert:'green',alertSince:20,player:p,events:[],damageZones:{},panelBanks:{},
    calibration:test,calibrationAge:age}
  const {hits,alertAt,restoreAt,clearAt,end}=calibrationCues[test]
  if(alertAt==null)return {...g,inspectPanels:test}
  if(age>=alertAt && age<restoreAt)g.alert='red'
  g.alertSince=20+(age<alertAt?0:age>=restoreAt?restoreAt:alertAt)
  if(!hits.length)return g
  const count=config.side==='aft'?2:3
  const order=count===2?[0,1,0,1]:[1,0,2,1]
  const single=config.slot && (config.side==='aft'||config.side==='port'?count-config.slot:config.slot-1)
  for(const [i,{at,absorbed,hullDamage}] of hits.entries()) {
    if(age<at)break
    const pane=config.slot?single:order[Math.max(0,i-1)]
    const bearing=wallYaw[config.side]+90*((pane+.5)/count-.5)
    const a=(p.heading+bearing)*Math.PI/180
    const event={id:10001+i,time:20+at,type:'impact',weapon:'torpedo',
      from:{id:'test',x:p.x+12*Math.sin(a),y:p.y+12*Math.cos(a)},
      to:{id:p.id??'player',x:p.x,y:p.y},heading:p.heading,absorbed,hullDamage}
    p.hull-=event.hullDamage
    p.shields-=event.absorbed
    g.events.push(event)
    // Use a repeatable pattern for the calibration reel, so changing an
    // optical setting lets the operator compare the very same damaged pane.
    const key=damageLocation(bearing).key
    markHull(g,event,patternFor(key),event.to.id)
  }
  if(age>=restoreAt){
    const lost=100-p.hull
    p.hull=100
    if(test==='repair')p.glassRepair=1
    mendHull(g,20+restoreAt)
    // Start all repair tools at the cue, then bring the lighting bus up
    // progressively. Leave time to inspect the repairs before clearing.
    p.hull-=lost*(1-smooth((age-restoreAt)/1.35))
    g.previewLevel=1-smooth((age-clearAt)/(end-.25-clearAt))
  }
  return g
}

// On an early stop or restart let only the outgoing synthetic faults wind
// down. The exterior keeps drawing at its own time, even during a pause.
export function calibrationLayer(){
  let last,tail,elapsed
  return (game,dt,reduced)=>{
    const changed=last && (last.calibration!==game.calibration || last.time>game.time)
    if(changed && last.previewLevel!==0 && (last.events.length || last.inspectPanels)){
      tail=last
      elapsed=0
    }
    last=game.calibration?game:null
    if(reduced || game.inspectPanels || (game.calibration && game.events.length))tail=null
    if(tail){
      elapsed+=dt
      if(elapsed<.48){
        const fade=1-smooth(elapsed/.48)
        const time=tail.time+elapsed
        return {...tail,time,calibration:'settling',previewLevel:(tail.previewLevel??1)*fade,
          alert:game.alert,alertSince:time-(game.time-(game.alertSince??game.time)),
          player:{...tail.player,hull:100-(100-tail.player.hull)*fade}}
      }
      tail=null
    }
    if(!reduced && game.inspectPanels==='repaired')game.previewLevel=smooth(game.calibrationAge/.42)
    return game
  }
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
    if(zone.damage>0 || remainingGlass(zone,time)>0 || (zone.serviceAt!=null && time<zone.healingAt+4.56) ||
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
  return {zones,impacts,bank,scars,inspectPanels:game.inspectPanels,
    calibrationAge:game.calibrationAge,previewLevel:game.previewLevel??1}
}

export function panelState({zones,bank,scars=[],inspectPanels,calibrationAge},index,count,stage,time) {
  if(inspectPanels==='repaired')return {repaired:true}
  if(inspectPanels==='panels'){
    const age=calibrationAge-calibrationCues.panels.openAt[index]
    return age<0?null:{age,sinceHit:age,id:index+101,damage:16}
  }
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
