import test from 'node:test'
import assert from 'node:assert/strict'
import {Engine} from '../server/engine.js'
import {configureClassicSystems} from '../server/sim/classic-systems.js'
import {classicVisibility} from '../server/sim/classic-science.js'
import {stationViews,streamId} from '../server/sim/observations.js'
import {science} from '../client/ui/classic-sensors.js'

const template={reactor:{},impulse_engine:{},science_scanner:{},scan_probe_launcher:{}}
function pilot(engine,id,faction,x,y) {
  const data={...engine.classicPlayerDefaults(),id,name:id,kind:'ship',classicType:'PlayerSpaceship',
    faction,x,y,classicProperties:{canScan:true,canLaunchProbe:true,shortRangeRadarRange:5000,longRangeRadarRange:30000}}
  const ship=id==='player'?Object.assign(engine.state.player,data):engine.addObject(data)
  configureClassicSystems(ship,template)
  return ship
}
function mission(extra=0) {
  return new Engine({legacy:true,factionRelation:(a,b)=>a===b?'ally':'hostile',setup(engine){
    pilot(engine,'player','Red',0,0)
    pilot(engine,'second','Blue',150,100)
    engine.addObject({id:'cloud',kind:'beacon',classicType:'Nebula',x:80,y:0,radarBlockRadius:20})
    engine.addObject({id:'relay-station',kind:'station',faction:'Red',classicShareRadar:true,x:150,y:20})
    engine.addObject({id:'target',name:'Contact',kind:'ship',classicType:'CpuShip',faction:'Blue',x:150,y:0,classicScanDefault:'none'})
    engine.addObject({id:'probe',kind:'beacon',classicType:'ScanProbe',classicProbeOwner:'player',faction:'Red',x:130,y:0,classicProbeLifetime:600})
    for(let i=0;i<extra;i++)engine.addObject({id:'fleet-'+i,name:'Fleet '+i,kind:'ship',classicType:'CpuShip',
      faction:'Blue',x:10+(i%30),y:-10-Math.floor(i/30),classicScanDefault:'none'})
  }},{multiCrew:true})
}
function project(engine) {
  const crew=[{id:'a',role:'science',shipId:'player'},{id:'b',role:'science',shipId:'second'}]
  const tv=engine.snapshot(undefined,false,true)
  const views=stationViews(engine,crew,tv,{instrumentsOnly:true})
  return {tv,red:views[streamId(crew[0])],blue:views[streamId(crew[1])]}
}
const item=(state,id)=>state.objects.find(o=>o.id===id)

test('Science distinguishes friendly shared visibility from its own scanner and the linked probe',()=>{
  const engine=mission()
  assert.equal(classicVisibility(engine,engine.state.player)(engine.getObject('target')),true)
  let {tv,red,blue}=project(engine)
  assert.equal(item(red,'target').classicScanSources,0)
  assert.equal(item(blue,'target').classicScanSources,undefined)
  assert.equal(item(tv,'target').classicScanSources,undefined)
  const ui={focus:{science:'target'}}
  assert.match(science(red,ui),/data-sensor="scan"[^>]*disabled[^>]*>Signal blocked/)
  assert.doesNotMatch(science(blue,ui),/Signal blocked/)
  assert.equal(engine.act('science',{type:'scan',id:'target',source:'player'},{shipId:'player'}).ok,false)

  engine.state.player.classicRadarLink='probe'
  ;({tv,red}=project(engine))
  assert.equal(item(red,'target').classicScanSources,2)
  assert.equal(item(tv,'target').classicScanSources,undefined)
  assert.match(science(red,ui),/Signal blocked/)
  assert.match(science(red,{...ui,scienceSource:'probe'}),/data-sensor="scan" data-value="target">Scan/)
  assert.equal(engine.act('science',{type:'scan',id:'target',source:'probe'},{shipId:'player'}).ok,true)

  // Even when the mission clock has not advanced, a moved blocker must
  // be reflected by the next authoritative state, not by a stale cache.
  engine.getObject('cloud').x=-500
  ;({red}=project(engine))
  assert.equal(item(red,'target').classicScanSources,3)
})

test('large fleets retain compact radar marks and keep scanner flags off the TV feed',()=>{
  const engine=mission(1000)
  engine.state.player.classicRadarLink='probe'
  const {tv,red}=project(engine)
  assert.equal(tv.objects.length,1005)
  assert.ok(tv.objects.every(o=>o.classicScanSources===undefined))
  assert.ok(red.classicMarks.length>800)
  assert.ok(red.classicMarks.every(mark=>mark.classicScanSources===undefined))
  assert.ok(red.objects.filter(o=>o.classicScannable).every(o=>Number.isInteger(o.classicScanSources)))
})
