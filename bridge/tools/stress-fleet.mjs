// Reproducible stock or sustained Battlefield run. No sockets, credentials, audio, displays
// or persistent storage. "web" exercises a worker copy and both station frame
// streams; "installed" uses the real SQLite recorder in memory and JSON clients.
import {serialize,deserialize} from 'node:v8'
import {readFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {performance} from 'node:perf_hooks'
import {strict as assert} from 'node:assert'
import {randomUUID} from 'node:crypto'
import {MissionLibrary} from '../legacy/library.js'
import {commonScripts,scenarioSource} from '../server/original-data.js'
import {BrowserRoom} from '../site/crew/room.js'
import {Frames,expand} from '../site/crew/protocol.js'
import {streamId} from '../server/sim/observations.js'
import {RelayBudget} from '../site/crew/relay-budget.js'
import {lanStreams} from '../server/lan-stream.js'
import {Room} from '../server/room.js'

const {values}=parseArgs({options:{
  seconds:{type:'string',default:'60'},mode:{type:'string',default:'web'},
  hz:{type:'string',default:'10'},seed:{type:'string',default:'19023'},
  raw:{type:'boolean'},fleet:{type:'string',default:'Huge'},replay:{type:'boolean'},save:{type:'boolean',default:true},
  sustained:{type:'boolean',default:false},
}})
const seconds=Number(values.seconds),hz=Number(values.hz),seed=Number(values.seed),mode=values.mode
assert.ok(Number.isInteger(seconds)&&seconds>0 && hz>=5 && hz<=60 && Number.isInteger(hz) && Number.isSafeInteger(seed))
assert.ok(['installed','web','simulation','relay'].includes(mode))
const roles=['helm','comms','weapons','engineering','science','captain']
if(values.sustained&&(seconds>600||values.fleet!=='Huge'))throw Error('Use --sustained on its own for up to 600 seconds.')
const streams=new Map(),histogram=new Map()
let clock=0,wireBytes=0,enabled=false,tv,largestPacket=0,delivered=0
const measure=(name,fn)=>{
  if (!enabled)return fn()
  const start=performance.now(),result=fn()
  if(!histogram.has(name))histogram.set(name,[])
  histogram.get(name).push(performance.now()-start)
  return result
}
const report=(name,samples)=>{
  const sorted=samples.slice().sort((a,b)=>a-b)
  const at=f=>+sorted[Math.ceil(f*sorted.length)-1].toFixed(2)
  const sum=samples.reduce((a,b)=>a+b,0)
  return {name,count:samples.length,totalMs:Math.round(sum),meanMs:+(sum/samples.length).toFixed(2),p50:at(.5),p95:at(.95),p99:at(.99),maxMs:at(1)}
}
const wrap=(obj,key,category=key)=>{
  const original=obj[key]
  obj[key]=function(...args){return measure(category,()=>original.apply(this,args))}
}
const relay=new RelayBudget(()=>clock)
const receivers=new Map()
const installed=mode==='installed'
if (values.replay&&!installed)throw Error('Replay verification needs --mode installed.')
const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
function emit(state,views) {
  tv=state
  if(!enabled||!views||mode==='simulation')return
  const [copy,stations]=measure('worker copy',()=>structuredClone([state,views]))
  measure('crew encoding',()=>{
    for(const [key,game] of Object.entries(stations)){
      let stream=streams.get(key)
      if(!stream)streams.set(key,stream={frames:new Frames()})
      stream.frames.update({...copy,game})
      const clients=copy.crew.filter(c=>key===streamId(c))
      if(mode==='relay') {
        for(const seat of clients) {
          if(!receivers.has(seat.id))receivers.set(seat.id,{count:0})
          const client=receivers.get(seat.id)
          if(!relay.ready(client,roles.length))continue
          const text=stream.frames.wire(client.packet?.revision??-1,true,client.base,true)
          assert.ok(text.length<=256000)
          if(!relay.take(client,text,!client.packet))continue
          largestPacket=Math.max(largestPacket,text.length)
          wireBytes+=text.length
          delivered++
          client.count++
          client.packet=expand(client.packet,JSON.parse(text))
          client.base=stream.frames.current
          assert.equal(client.packet.state.game.time,game.time)
        }
      } else {
        const bytes=stream.frames.wire(stream.packet?.revision??-1,true)
        assert.ok(bytes.length<=256000,'station packet exceeds protocol limit')
        largestPacket=Math.max(largestPacket,bytes.length)
        wireBytes+=bytes.length*clients.length
        delivered+=clients.length
        stream.packet=expand(stream.packet,JSON.parse(bytes))
        assert.ok(stream.packet)
        assert.equal(stream.packet.state.game.time,game.time)
      }
    }
  })
}
const room=installed?new Room({saveDir:':memory:',saveClock:()=>clock,cap:24,interval:15},{code:'TEST'})
  :new BrowserRoom({library,token:randomUUID,emit})
const registry=room.library
const build=registry.build.bind(registry)
registry.build=(choice,opts)=>build(choice,{seed,...opts})
const makeStream=lanStreams()
function client(isTV) {
  const encode=values.raw?JSON.stringify:makeStream()
  const value={tv:isTV,error(e){throw Error(e)},send(packet) {
    if(packet.type!=='state')return
    if(isTV)tv=packet.state
    if(enabled)measure('JSON send',()=>{
      const bytes=Buffer.byteLength(encode(packet))
      largestPacket=Math.max(largestPacket,bytes)
      wireBytes+=bytes
      if(!isTV)delivered++
    })
  }}
  room.attach(value)
  return value
}
const clients=new Map()
if(installed)clients.set('tv',client(true))
async function send(peer,type,props={}) {
  if(installed)await room.receive(clients.get(peer),{type,...props})
  else {
    const result=room.receive(peer,{type,...props})
    assert.ok(result.ok,result.error)
  }
}
const start=performance.now()
try {
  let id='legacy-99_battlefield'
  if(values.sustained) {
    const name='scenario_continuous_battlefield.lua'
    const scripts=[{name,source:readFileSync(new URL('../examples/'+name,import.meta.url),'utf8')}]
    id=installed?registry.upload(scripts):registry.add({id:'tv-continuous',scripts})
  }
  for(const role of roles) {
    if(installed)clients.set(role,client(false))
    await send(role,'join',{role,name:role,code:installed?'TEST':'CREWROOM'})
  }
  await send('tv','select',{id})
  const options=registry.get(id).settings[0].options
  const index=options.findIndex(o=>o.value===(values.sustained?'10 minutes':values.fleet))
  assert.ok(index>=0)
  await send('tv','classicOption',{id,key:0,value:index})
  await send('tv','start')
  const engine=room.engine??room.session.engine
  if (!engine.primaryClassicShip())await send('tv','classicSpawn',{x:0,y:0,id:'Atlantis'})
  const npcs=engine.state.objects.filter(o=>o.classicType==='CpuShip').length
  if(values.fleet==='Huge')assert.equal(npcs,values.sustained?1000:1066)
  await send('helm','throttle',{value:100})
  await send('weapons','shields',{enabled:true})
  const initial={x:tv.game.player.x,y:tv.game.player.y}
  let fired=0,impacts=0,destroyed=0,peakMissiles=0,fullFleetSteps=0
  const emit=engine.emit.bind(engine)
  engine.emit=(type,...args)=>{
    if(type==='fire')fired++
    return emit(type,...args)
  }
  const observer=engine.onRecord
  engine.onRecord=event=>{
    observer?.(event)
    if(event.type==='damage')impacts++
    if(event.type==='destroy')destroyed++
  }
  const probes=[]
  const probeTicks=new Set([1,Math.floor(hz*4.7),...Array.from({length:5},(_,i)=>Math.floor(seconds*hz*(i+1)/5))])
  const began=performance.now()
  enabled=true
  wrap(engine,'tick','simulation')
  wrap(engine,'snapshot')
  if(installed)wrap(room.archive,'capture','archive')
  const chunk=hz*10
  let recent=began
  for(let i=1;i<=seconds*hz;i++) {
    clock=i*1000/hz
    measure('step',()=>{
      if(installed)room.tick(1/hz,clock)
      else if(mode==='simulation')engine.tick(1/hz)
      else room.step(1/hz)
      if(['web','relay'].includes(mode)&&values.save&&i%(hz*4)===0)measure('checkpoint + copy',()=>structuredClone(room.checkpoint()))
    })
    if(values.replay && probeTicks.has(i)) probes.push([clock,deserialize(serialize({
      state:engine.state,story:engine.story,npcs:[...engine.npcs],projectiles:engine.projectiles,
    }))])
    if(engine.state.classicScriptError)throw Error(engine.state.classicScriptError)
    peakMissiles=Math.max(peakMissiles,engine.projectiles.length)
    if(values.sustained) {
      assert.equal(engine.state.classicCallbackErrors,undefined)
      let navy=0,exuari=0
      for(const o of engine.state.objects)if(o.classicType==='CpuShip') {
        if(o.faction==='Human Navy')navy++
        if(o.faction==='Exuari')exuari++
      }
      assert.equal(navy,500,'Navy strength at step '+i)
      assert.equal(exuari,500,'Exuari strength at step '+i)
      fullFleetSteps++
    }
    if(i%chunk===0) {
      const now=performance.now()
      console.error(Math.round(clock/1000)+'s',Math.round(now-recent)+' ms',engine.state.objects.length+' objects',impacts+' hits')
      recent=now
    }
    if(engine.state.outcome)break
  }
  enabled=false
  const elapsed=performance.now()-began,sim=engine.state.time
  const live=engine.primaryClassicShip()
  const result={mode,fleet:values.sustained?'Continuous':values.fleet,seed,hz,npcs,peakMissiles,
    ...(values.sustained&&{fullFleetSteps}),startedMs:Math.round(began-start),elapsedMs:Math.round(elapsed),
    seconds:+sim.toFixed(2),realTime:+(sim*1000/elapsed).toFixed(2),
    remaining:engine.state.objects.length,impacts,destroyed,fired,
    player:live?{id:live.id,x:live.x,y:live.y,hull:live.hull}:null,initial,
    delivered,largestPacket,bytesPerSecond:Math.round(wireBytes/sim),timings:[...histogram].map(args=>report(...args))}
  if(mode==='relay')result.hzPerPhone=[...receivers.values()].map(c=>+(c.count/sim).toFixed(2))
  if(installed)result.frameBytes=room.archive.db.prepare('SELECT SUM(length(data)) AS bytes FROM frames').get().bytes
  if(values.replay) {
    let cursor
    result.replaySeeks=0
    for(const [time,expected] of [...probes,...probes.toReversed()]) {
      cursor=room.archive.read(room.archive.active,time,cursor)
      for(const key of Object.keys(expected))assert.deepEqual(cursor.frame[key],expected[key],key+' diverged at '+time+'ms')
      result.replaySeeks++
    }
  }
  console.log(JSON.stringify(result))
  assert.equal(result.seconds,seconds)
  if(mode==='relay')assert.ok(result.hzPerPhone.length===roles.length&&result.hzPerPhone.every(h=>h>=1))
  else if(mode!=='simulation')assert.equal(delivered,roles.length*seconds*hz)
  assert.ok(!live||Math.hypot(live.x-initial.x,live.y-initial.y)>0)
  if(values.fleet==='Huge'&&seconds>=60)assert.ok(impacts>0)
} finally {
  if(installed)await room.close()
  else room.session.dispose()
}
