// Run actual Lua imports in a disposable local simulation. No network, AI,
// audio, microphone, browser, real saves or user database are involved.
// node tools/verify-missions.mjs --seconds 120 --exercise --restore
import { parseArgs } from 'node:util'
import { readFileSync,statSync,readdirSync } from 'node:fs'
import { basename,join,relative } from 'node:path'
import { performance } from 'node:perf_hooks'
import { classicMissions } from '../client/classic-missions.js'
import { MissionLibrary } from '../legacy/library.js'
import { commonScripts,scenarioSource } from '../server/original-data.js'
import { Engine } from '../server/engine.js'
import { classicBridge,classicPlayerShips } from '../server/sim/classic-crews.js'
import { stationState } from '../server/sim/observations.js'
import { restore } from '../server/archive.js'
import { distance } from '../server/sim/rules.js'

const {values,positionals}=parseArgs({allowPositionals:true,options:{
  seconds:{type:'string',default:'15'}, seed:{type:'string',default:'52387'},
  raw:{type:'boolean'}, filter:{type:'string',default:''}, delta:{type:'string',default:'0.1'},
  variant:{type:'string',default:'default'}, restore:{type:'boolean'}, exercise:{type:'boolean'},
}})
const duration=Number(values.seconds),dt=Number(values.delta)
if(!Number.isFinite(duration)||duration<0||!(dt>0&&dt<=.2))throw Error('Specify finite seconds and a step between 0 and 0.2.')
const crew=['helm','engineering','weapons','science','comms','captain'].map(role=>({role,id:'test-'+role}))
const match=new RegExp(values.filter,'i')
const entries=positionals.length?positionals:classicMissions.map(m=>m.filename)
const helpers=commonScripts()
function packageFiles(file) {
  if (!positionals.length)return [{name:file,source:scenarioSource(file)}]
  if (statSync(file).isFile())return [{name:basename(file),source:readFileSync(file,'utf8')}]
  return readdirSync(file,{recursive:true,withFileTypes:true}).filter(item=>item.isFile()&&/\.lua$/i.test(item.name)).map(item=>{
    const path=join(item.parentPath,item.name)
    return {name:relative(file,path).replaceAll('\\','/'),source:readFileSync(path,'utf8')}
  })
}

function engage(e,second,n) {
  const ship=e.primaryClassicShip()
  if (!ship) return
  const bridge=classicBridge(e,ship)
  const send=(role,action)=>{if(e.act(role,action,{shipId:ship.id}).ok)n.commands++}
  if (second===1) {
    send('weapons',{type:'shields',enabled:true})
    send('helm',{type:'throttle',value:40})
    const loaded=ship.classicWeaponTubes?.findIndex(t=>t.allow_homing!==false)
    if(loaded>=0)send('weapons',{type:'loadTube',tube:loaded,ammo:'homing'})
  }
  if (second===4)send('helm',{type:'throttle',value:0})
  if (bridge.hail?.ringing) {
    send('comms',{type:'hail',id:bridge.hail.id})
    ++n.hails
  } else if(bridge.hail?.options?.length && second%6===3 && n.replies<10){
    send('comms',{type:'reply',id:bridge.hail.options[0].id})
    ++n.replies
  } else if (bridge.hail && second%13===0) send('comms',{type:'hangup'})
  if (second%15!==2) return
  const contacts=stationState(e.snapshot(ship.id,true)).objects.filter(o=>o.kind==='ship'||o.kind==='station')
    .sort((a,b)=>distance(a,ship)-distance(b,ship))
  const station=contacts.find(o=>o.kind==='station'&&o.relation!=='hostile')??contacts[0]
  if(station&&!bridge.hail&&n.hails<4) {
    send('comms',{type:'hail',id:station.id})
    if (bridge.hail)++n.hails
  }
  const enemy=contacts.find(o=>o.relation==='hostile'&&distance(o,ship)<50)
  if(enemy)send('weapons',{type:'target',id:enemy.id})
  if (station&&ship.classicProperties?.canScan&&!bridge.scan)send('science',{type:'scan',id:(enemy??station).id})
  if(bridge.target && ship.classicWeaponTubes?.some(t=>t.state==='loaded')) {
    const tube=ship.classicWeaponTubes.findIndex(t=>t.state==='loaded')
    send('weapons',{type:'fireTube',tube})
  }
}

function checkpoint(e) {
  const runtime=e.scenario.checkpoint(e)
  const frame=structuredClone({state:e.state,story:e.story,npcs:[...e.npcs],projectiles:e.projectiles,
    markId:e.markId,hailId:e.hailId,eventId:e.eventId,lastPlayerHit:e.lastPlayerHit})
  const other=new Engine(e.scenario,{restoring:true})
  const start=performance.now()
  try {
    restore(other,frame)
    e.scenario.restore(other,runtime)
    if (!other.state.outcome) other.tick(dt)
    if(other.state.classicScriptError)throw Error(other.state.classicScriptError)
    return {inputs:runtime.tape.length,journalBytes:JSON.stringify(runtime.tape).length,restoreMs:Math.round(performance.now()-start)}
  } finally {e.scenario.dispose(other)}
}

const results=[]
function run(name,lib,id) {
  const stat={name,commands:0,hails:0,replies:0}
  results.push(stat)
  let e
  const start=performance.now()
  try {
    lib.select(id)
    const specs=lib.get(id).settings
    if (values.variant!=='default') for(const [key,spec] of specs.entries()) {
      if(!spec.options.length)continue
      const index=values.variant==='last'?spec.options.length-1:Math.abs(+values.variant)%spec.options.length
      lib.configure(id,key,index)
    }
    const scenario=lib.build(id,{seed:+values.seed})
    stat.corrected=!!scenario.corrected
    e=new Engine(scenario,{multiCrew:true,crew})
    const allowed=e.scenario.spawnableTemplates(e)
    if(!classicPlayerShips(e).length&&allowed.length) {
      const template=allowed.find(c=>c.id==='Atlantis')??allowed[0]
      scenario.spawnPlayer(e,{template:template.id})
    }
    stat.startMs=Math.round(performance.now()-start)
    stat.players=classicPlayerShips(e).length
    stat.objects=e.state.objects.length
    stat.maxStationBytes=0
    let second=-1
    for(let i=0;i<duration/dt&&!e.state.outcome;i++) {
      const now=Math.floor(e.state.time+1e-7)
      if (now!==second) {
        if (values.exercise) engage(e,now,stat)
        if (now%10===0) {
          const view=stationState(e.snapshot(undefined,true))
          stat.maxStationBytes=Math.max(stat.maxStationBytes,Buffer.byteLength(JSON.stringify(view)))
          if (!Number.isFinite(view.player.x+view.player.y) || view.objects.some(o=>!Number.isFinite(o.x+o.y)))throw Error('Non-finite physics state')
        }
        second=now
      }
      e.tick(dt)
    }
    stat.seconds=+e.state.time.toFixed(2)
    stat.end=e.state.outcome?.title??'running'
    stat.tickMs=Math.round(performance.now()-start-stat.startMs)
    if(e.state.classicCallbackErrors?.length)stat.warnings=structuredClone(e.state.classicCallbackErrors)
    if(e.state.classicScriptError)throw Error(e.state.classicScriptError)
    if(e.state.classicUpdateDisabled)throw Error('Mission update stopped after repeated script errors')
    if (values.restore)Object.assign(stat,checkpoint(e))
    stat.ok=true
  } catch(error) {
    stat.ok=false
    stat.error=String(error.stack??error).slice(0,1400)
  } finally { if(e)e.scenario.dispose(e) }
  console.log(JSON.stringify(stat))
}

for(const file of entries.filter(file=>match.test(file))) {
  try {
    const lib=new MissionLibrary({helpers,read:scenarioSource})
    if(!positionals.length&&!values.raw) {
      run(file,lib,classicMissions.find(m=>m.filename===file).id)
      continue
    }
    lib.add({id:'trial',scripts:packageFiles(file)})
    for(const [id,{meta}] of lib.imports)run(meta.filename,lib,id)
  } catch(error) {const result={name:file,ok:false,error:error.message};results.push(result);console.log(JSON.stringify(result))}
}
const passed=results.filter(r=>r.ok)
const warnings=results.filter(r=>r.warnings?.length)
if(warnings.length)console.error('Callback warnings in '+warnings.map(r=>r.name).join(', ')+'. See JSON records for source locations.')
console.error(`${passed.length}/${results.length} mission runs passed. Simulated ${duration}s at ${dt}s per step with seed ${values.seed} and ${values.variant} settings.`)
if (!results.length||passed.length!==results.length)process.exitCode=1
