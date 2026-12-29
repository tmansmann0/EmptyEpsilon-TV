import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import WebSocket from 'ws'
import { host } from '../server/main.js'
import { configuration } from '../server/lan.js'
import { Room } from '../server/room.js'
import { Engine } from '../server/engine.js'
import { screenConfig } from '../client/screens.js'
import { classicBridge } from '../server/sim/classic-crews.js'

const config=configuration({BIND:'127.0.0.1',LAN_IP:'127.0.0.1',JOIN_HOST:'127.0.0.1',
  LAN_NAME:'epsilon-screens-test',MDNS:'0',SAVE_DIR:':memory:',OPENAI_API_KEY:'private-test-provider-key'})
const invite={code:'JOIN',url:'http://127.0.0.1:8080/?room=JOIN',address:'127.0.0.1:8080',qr:'test-qr'}
const pending=packet=>packet.type==='screenPending'
const token=packet=>packet.type==='screenToken'
const visual=predicate=>packet=>packet.type==='screenState' && predicate(packet.state)
const state=predicate=>packet=>packet.type==='state' && predicate(packet.state)
const error=predicate=>packet=>packet.type==='error' && packet.message.includes(predicate)

class SocketPeer {
  constructor(site,path,origin=site.http) {
    this.packets=[]
    this.checks=new Set()
    this.ws=new WebSocket(site.ws+path,{origin})
    this.opened=new Promise((resolve,reject)=>{
      this.ws.once('open',resolve)
      this.ws.once('error',reject)
    })
    this.ws.on('error',()=>{})
    this.closed=new Promise(resolve=>this.ws.once('close',resolve))
    this.ws.on('message',data=>{
      this.packets.push(JSON.parse(data.toString()))
      for (const check of this.checks) check()
    })
  }
  get state() {return this.packets.findLast(packet=>packet.type==='state')?.state}
  send(packet) {this.ws.send(JSON.stringify(packet))}
  wait(predicate,from=0) {
    return new Promise((resolve,reject)=>{
      const cleanup=()=>{this.checks.delete(check);clearTimeout(timer)}
      const check=()=>{
        const packet=this.packets.slice(from).find(predicate)
        if (packet) {cleanup();resolve(packet)}
      }
      const timer=setTimeout(()=>{cleanup();reject(Error('Expected screen or management packet'))},3000)
      this.checks.add(check)
      check()
    })
  }
  command(action,predicate) {
    const from=this.packets.length
    this.send(action)
    return this.wait(predicate,from)
  }
  async close() {
    this.ws.close()
    return this.closed
  }
}

async function localHost(t) {
  let instance
  try {instance=await host({...config,port:0})}
  catch (error) {
    if (['EPERM','EACCES'].includes(error.code)) {
      t.skip('This execution sandbox prohibits a loopback listener.')
      return null
    }
    throw error
  }
  t.after(()=>instance.close())
  const port=instance.server.address().port
  return {...instance,http:'http://127.0.0.1:'+port,ws:'ws://127.0.0.1:'+port}
}
function fake(tv=false) {
  const packets=[]
  return {tv,packets,send:packet=>packets.push(structuredClone(packet)),error:message=>packets.push({type:'error',message}),
    close(){this.closed=true},get state(){return packets.findLast(packet=>packet.type==='state')?.state},
    get visual(){return packets.findLast(packet=>packet.type==='screenState')?.state},
    get token(){return packets.findLast(token)?.token},get pendingCode(){return packets.findLast(pending)?.code}}
}
function connect(room,credential,width=1920,height=1080) {
  const peer=fake()
  room.screens.attach(peer)
  room.screens.receive(peer,{type:'screenHello',token:credential,width,height})
  return peer
}

test('a second desktop uses the fleet code to add a ship and gets its own main screen',async t=>{
  const site=await localHost(t)
  if (!site)return
  const tv=new SocketPeer(site,'/display'),screen=new SocketPeer(site,'/screens'),crew=new SocketPeer(site,'/crew')
  await Promise.all([tv.opened,screen.opened,crew.opened])
  await tv.wait(state(()=>true))
  const id='legacy-00_basic'
  await tv.command({type:'select',id},state(s=>s.selected===id))
  const {state:staged}=await tv.command({type:'prepareFleet'},state(s=>s.fleet?.planning))
  const fleetCode=staged.fleet.joinCode
  assert.match(fleetCode,/^[A-HJ-NP-Z2-9]{8}$/)
  const offer=packet=>packet.type==='fleetDisplayOffer'
  const opened=await screen.command({type:'screenHello',fleetCode},offer)
  assert.equal(opened.offer.ships[0].unavailable,'Host display')
  assert.ok(opened.offer.templates.some(template=>template.id==='Phobos M3P'))
  const claim={type:'screenFleet',template:'Phobos M3P',faction:'Human Navy'}
  await crew.command(claim,error('Join the bridge'))
  const ready=await screen.command(claim,packet=>packet.type==='fleetDisplayReady')
  const credential=(await screen.wait(token)).token
  const ship=(await tv.wait(state(s=>s.fleet?.ships.length===2))).state.fleet.ships[1]
  assert.equal(ready.invite.code,ship.joinCode)
  await screen.command(claim,error('already has a ship'))
  await crew.command({type:'join',name:'Pilot',role:'helm',code:ship.joinCode},state(s=>s.me?.shipId===ship.id))
  await tv.command({type:'start'},state(s=>s.status==='running' && s.game?.player.id===staged.fleet.hostShip))
  await screen.wait(visual(s=>s.status==='running'&&s.game?.player.id===ship.id))
  crew.send({type:'throttle',value:100})
  await screen.wait(visual(s=>s.game?.player.id===ship.id&&s.game.player.speed>0))
  assert.equal(tv.state.game.player.speed,0)
  await screen.close()
  const restored=new SocketPeer(site,'/screens')
  await restored.opened
  await restored.command({type:'screenHello',fleetCode,token:credential},packet=>packet.type==='fleetDisplayReady')
  await restored.wait(visual(s=>s.game?.player.id===ship.id))
})

test('a LAN screen pairs independently of crew sessions and receives only sanitized visual telemetry',async t=>{
  const site=await localHost(t)
  if (!site) return
  assert.equal((await fetch(site.http+'/screen')).status,200)
  assert.equal((await fetch(site.http+'/classic-model.js')).status,200)
  assert.equal((await fetch(site.http+'/legacy/catalog-data.js')).status,200)
  const resource=await fetch(site.http+'/classic/packs/Angryfly.pack',{headers:{Range:'bytes=0-127'}})
  assert.equal(resource.status,206)
  assert.equal((await resource.arrayBuffer()).byteLength,128)
  const wrong=new SocketPeer(site,'/screens','http://wrong-origin.invalid')
  await assert.rejects(wrong.opened)
  const tv=new SocketPeer(site,'/display')
  const admin=new SocketPeer(site,'/crew')
  const helm=new SocketPeer(site,'/crew')
  const visitor=new SocketPeer(site,'/crew')
  const screen=new SocketPeer(site,'/screens')
  await Promise.all([tv,admin,helm,visitor,screen].map(peer=>peer.opened))
  await Promise.all([tv,admin,helm,visitor].map(peer=>peer.wait(state(()=>true))))
  assert.equal(tv.state.screens.url,site.http+'/screen')
  assert.equal(admin.state.screens,undefined)
  const roomCode=tv.state.room.code
  await admin.command({type:'join',role:'captain',name:'Captain',code:roomCode},state(s=>s.me?.admin))
  const adminCredential=admin.packets.find(packet=>packet.type==='token').token
  await helm.command({type:'join',role:'helm',name:'Pilot',code:roomCode},state(s=>s.me?.name==='Pilot'))
  const {code}=await screen.command({type:'screenHello',width:1920,height:1080},pending)
  assert.match(code,/^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/)
  assert.notEqual(code,roomCode)
  await tv.wait(state(s=>s.screens?.pending.some(row=>row.code===code)))
  await admin.wait(state(s=>s.screens?.pending.some(row=>row.code===code)))
  assert.deepEqual(admin.state.screens.pending,[{code,width:1920,height:1080}])
  for (const peer of [helm,visitor]) {
    assert.equal(peer.state.screens,undefined)
    await peer.command({type:'screenPair',code,name:'Unauthorized'},error('Admin access required'))
  }
  for (const packet of [{type:'join',role:'captain',name:'Imposter',code:roomCode},
    {type:'restore',token:adminCredential},{type:'start',tv:true},{type:'armTV',enabled:true},
    {type:'screenPair',code,name:'Imposter'},{type:'archive'},{type:'gmChat',text:'Imposter'}]) {
    await screen.command(packet,error('display-only'))
  }
  assert.equal(site.room.sessions.size,2)
  assert.equal(site.room.status,'lobby')
  assert.equal(site.room.settings.tvMic,false)
  assert.equal(screen.packets.some(packet=>packet.type==='state' || packet.type==='screenState'),false)

  tv.send({type:'screenPair',code,name:'Starboard',config:{preset:'starboard-triple',yaw:10,private:'ignore'}})
  const credential=(await screen.wait(token)).token
  assert.match(credential,/^[0-9a-f]{64}$/)
  const paired=(await screen.wait(visual(s=>s.screen.name==='Starboard'))).state
  const {id}=paired.screen
  assert.equal(paired.game,null)
  assert.deepEqual(paired.screen.config,screenConfig({preset:'starboard-triple',yaw:10}))
  assert.deepEqual(Object.keys(paired.settings).sort(),['quality','reduced'])
  await tv.wait(state(s=>s.screens?.devices.some(row=>row.id===id && row.online)))
  assert.equal(tv.state.screens.pending.length,0)

  await admin.command({type:'screenUpdate',id,name:'Side projector',config:{yaw:-9}},state(s=>
    s.screens?.devices[0]?.name==='Side projector' && s.screens?.devices[0].config.yaw===-9))
  await screen.wait(visual(s=>s.screen.config.yaw===-9))
  screen.send({type:'screenSize',width:2200,height:1500})
  await admin.wait(state(s=>s.screens?.devices[0]?.width===2200 && s.screens?.devices[0].height===1500))
  await admin.command({type:'screenTest',id,test:'grid'},state(s=>s.screens?.devices[0]?.test==='grid'))
  await screen.wait(visual(s=>s.screen.test==='grid'))
  await screen.wait(visual(s=>s.screen.test==='grid' && s.screen.testAge>.05))
  await tv.command({type:'screenTest',id,test:'off'},state(s=>s.screens?.devices[0]?.test==='off'))
  await screen.wait(visual(s=>s.screen.test==='off' && s.screen.testAge===0))

  await admin.command({type:'settings',patch:{voice:false,quality:'low',reduced:true}},state(s=>s.settings.reduced))
  await admin.command({type:'start'},state(s=>s.status==='running'))
  const game=site.room.engine.state
  game.log.push({time:game.time,text:'screen-private-marker'})
  game.player.private='screen-private-marker'
  game.player.systems.sensors.private='screen-private-marker'
  game.objects[0].agent={persona:'screen-private-marker'}
  game.objects[0].description='screen-private-marker'
  site.room.engine.damage('player',11,'environment','hazard',{id:'environment',x:-12,y:0,attacker:{name:'screen-private-marker'}})
  const active=(await screen.wait(visual(s=>s.game?.events.some(e=>e.type==='impact')))).state
  assert.equal(active.status,'running')
  assert.deepEqual(active.settings,{quality:'low',reduced:true})
  assert.ok(active.game.objects.length && active.game.events.length)
  assert.ok(Number.isFinite(active.game.player.systems.sensors.power))
  assert.ok(active.game.events.every(e=>!Object.hasOwn(e,'attacker') && !Object.hasOwn(e.from,'attacker')))
  assert.ok(active.game.objects.every(o=>!Object.hasOwn(o,'agent') && !Object.hasOwn(o,'description')))
  for (const key of ['room','me','crew','gmChat','recording','hostInputs','tv','screens']) assert.equal(active[key],undefined)
  for (const key of ['hail','log','story','objective','guidance','choices']) assert.equal(active.game[key],undefined)
  assert.ok(!JSON.stringify(screen.packets).includes('screen-private-marker'))
  assert.ok(!JSON.stringify(screen.packets).includes(config.liveKey))
  assert.ok(!JSON.stringify(screen.packets).includes(adminCredential))

  // Audio and binary input do not use the auxiliary display route.
  let audioInputs=0
  site.room.inputAudio=()=>audioInputs++
  screen.ws.send(Buffer.alloc(2401))
  await screen.command({type:'roomMic',enabled:true},error('display-only'))
  assert.equal(audioInputs,0)
  site.room.play({type:'clip',url:'private-audio'})
  await screen.wait(visual(s=>s.game?.time>active.game.time))
  assert.ok(screen.packets.every(packet=>['screenState','screenPending','screenToken','error'].includes(packet.type)))

  const moved=new SocketPeer(site,'/screens')
  await moved.opened
  const resumed=(await moved.command({type:'screenHello',token:credential,width:1280,height:720},visual(s=>s.screen.id===id))).state
  assert.equal(resumed.screen.name,'Side projector')
  assert.equal(await screen.closed,4000)
  assert.ok(!JSON.stringify([tv.packets,admin.packets,helm.packets,visitor.packets]).includes(credential))

  await admin.command({type:'screenRemove',id},state(s=>s.screens?.devices.length===0 && s.screens.pending.length===1))
  assert.equal((await moved.wait(token)).token,'')
  const fresh=(await moved.wait(pending)).code
  assert.match(fresh,/^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/)
  const stale=new SocketPeer(site,'/screens')
  await stale.opened
  const unpaired=(await stale.command({type:'screenHello',token:credential},pending)).code
  assert.notEqual(fresh,unpaired)
  assert.equal((await stale.wait(token)).token,'')
  assert.ok(!stale.packets.some(packet=>packet.type==='screenState'))
})

test('classic auxiliary displays follow the TV primary ship and receive only native visual fields', async t=>{
  const room=new Room({...config},invite)
  t.after(()=>room.close())
  const tv=fake(true)
  room.attach(tv)
  const screen=connect(room)
  await room.receive(tv,{type:'screenPair',code:screen.pendingCode,name:'Native window'})
  const second=connect(room)
  await room.receive(tv,{type:'screenPair',code:second.pendingCode,name:'Second bridge'})
  const secret='private-classic-screen-marker'
  room.engine=new Engine({legacy:true,setup(engine){
    const first=Object.assign(engine.state.player,{kind:'ship',classicType:'PlayerSpaceship',
      classicModel:'battleship_destroyer_1_upgraded',classicProperties:{controlCode:secret},radius:3,heading:30})
    const second=engine.addObject({...engine.classicPlayerDefaults(),id:'rival',kind:'ship',classicType:'PlayerSpaceship',
      classicModel:'SensorBuoyMKI',faction:'Kraylor',x:55,y:34,heading:95,speed:12,impulseActual:.8,warpLevel:2,
      radius:1.2,classicShieldMax:[30,30],classicShieldLevels:[18,20],classicProperties:{controlCode:secret}})
    classicBridge(engine,first).alert='green'
    Object.assign(classicBridge(engine,second),{alert:'red',log:[{text:secret}],damageZones:{port1:{damage:15,at:0,id:4,bearing:290,private:secret}}})
    engine.addObject({id:'world',kind:'planet',classicType:'Planet',x:80,y:70,z:-20,radius:30,surfaceTexture:'planets/planet-1.png',
      atmosphereColor:[.5,.6,1],cloudRadius:32,axialRotationTime:30,description:secret})
    engine.addObject({id:'zone',kind:'beacon',classicType:'Zone',x:12,y:0,localSkybox:'purple',skyboxFadeDistance:15,
      points:[{x:0,y:0,private:secret},{x:15,y:0},{x:0,y:15}],classicProperties:{private:secret}})
    engine.addObject({id:'internal',kind:'ship',x:80,y:75,internalDocked:true})
    engine.state.legacyScenery=[{id:'scenery',classicType:'VisualAsteroid',kind:'asteroid',x:48,y:40,z:5,radius:.5,private:secret},
      {id:'flash',classicType:'BeamEffect',x:0,y:0,lifetimeAt:10,lifetimeDuration:3,classicEffectSource:'player',classicEffectTarget:'rival',
        classicEffectSourceOffset:[40,70,16,77],classicEffectRing:false,classicEffectTexture:'texture/beam_blue.png',classicEffectSound:secret}]
    engine.projectiles.push({id:'missile-1',type:'homing',x:55,y:35,heading:0,speed:12,scale:1,attacker:{name:secret}})
    engine.emit('fire',{id:first.id,x:0,y:0,attacker:{name:secret}},{id:second.id,x:55,y:34},
      {weapon:'beam',offset:[10,20,5],targetOffset:[2,1,0],texture:'beam_green',duration:.5,private:secret})
    engine.emit('explosion',{id:'missile-1',x:50,y:30},{id:second.id,x:50,y:30},{weapon:'emp',electrical:true,size:9})
  }},{multiCrew:true})
  room.status='running'
  assert.equal(room.engine.selectClassicPrimaryShip('rival'),true)
  room.sync()
  const game=screen.visual.game
  assert.equal(tv.state.game.player.id,'rival')
  assert.equal(game.player.id,tv.state.game.player.id)
  assert.equal(game.classic,true)
  assert.equal(game.player.classicModel,'SensorBuoyMKI')
  assert.equal(game.player.warpLevel,2)
  assert.equal(game.player.impulseActual,.8)
  assert.deepEqual(game.player.classicShieldLevels,[18,20])
  assert.equal(game.alert,'red')
  assert.equal(game.damageZones.port1.damage,15)
  assert.equal(game.objects.some(o=>o.id==='rival'||o.id==='internal'),false)
  assert.equal(game.objects.find(o=>o.id==='player').classicModel,'battleship_destroyer_1_upgraded')
  assert.equal(game.objects.find(o=>o.id==='world').surfaceTexture,'planets/planet-1.png')
  assert.equal(game.objects.find(o=>o.id==='world').axialRotationTime,30)
  assert.equal(game.objects.find(o=>o.id==='zone').skyboxFadeDistance,15)
  assert.deepEqual(game.objects.find(o=>o.id==='zone').points[0],{x:0,y:0})
  assert.deepEqual(game.legacyScenery,[{id:'scenery',kind:'asteroid',classicType:'VisualAsteroid',x:48,y:40,z:5,radius:.5},
    {id:'flash',classicType:'BeamEffect',x:0,y:0,lifetimeAt:10,lifetimeDuration:3,classicEffectSource:'player',classicEffectTarget:'rival',
      classicEffectSourceOffset:[40,70,16],classicEffectRing:false,classicEffectTexture:'texture/beam_blue.png'}])
  assert.deepEqual(game.projectiles,[{id:'missile-1',type:'homing',x:55,y:35,heading:0,speed:12,scale:1}])
  assert.deepEqual(game.events[0].offset,[10,20,5])
  assert.equal(game.events[1].electrical,true)
  assert.equal(game.events[1].size,9)
  assert.ok(!JSON.stringify(screen.packets).includes(secret))
  for(const key of ['classicCrew','classicCrews','classicPrimaryShip','target','scan','hail','log','story','objective'])assert.equal(game[key],undefined)
  const device=tv.state.screens.devices.find(d=>d.name==='Second bridge')
  await room.receive(tv,{type:'screenShip',id:device.id,shipId:'player'})
  assert.equal(second.visual.game.player.id,'player')
  assert.equal(second.visual.game.alert,'green')
  assert.equal(screen.visual.game.player.id,'rival')
  assert.equal(second.visual.screen.shipId,'player')
  room.screens.detach(second)
  const restored=connect(room,second.token)
  assert.equal(restored.visual.game.player.id,'player')
  await room.receive(tv,{type:'screenShip',id:device.id,shipId:'rival'})
  assert.equal(restored.visual.game.player.id,'rival')
  assert.equal(room.engine.selectClassicPrimaryShip('player'),true)
  room.sync()
  assert.equal(screen.visual.game.player.id,'player')
  assert.equal(screen.visual.game.alert,'green')
  assert.deepEqual(screen.visual.game.damageZones,{})
  assert.equal(restored.visual.game.player.id,'rival')
  room.engine.destroyClassicEntity('player')
  room.sync()
  assert.equal(screen.visual.game.player.id,'rival')
  room.engine.destroyClassicEntity('rival')
  room.sync()
  assert.equal(restored.visual.game,null)
  assert.equal(restored.visual.screen.shipId,'rival')
  assert.equal(screen.visual.game.player.id,'rival')
  assert.equal(screen.visual.game.player.x,55)
  assert.equal(screen.visual.game.player.y,34)
  assert.equal(screen.visual.game.player.heading,95)
  assert.equal(screen.visual.game.player.hull,0)
  assert.ok(screen.visual.game.events.some(event=>event.type==='destroy'&&event.to.id==='rival'))
  const wreck=room.engine.state.classicWreck
  assert.deepEqual(screen.visual.game.shipLoss,{id:wreck.shipLoss.id,at:wreck.shipLoss.at})
  assert.equal(screen.visual.game.damageZones.port1.damage,15)
  assert.ok(Object.values(screen.visual.game.panelBanks).some(bank=>bank.trips.length===3))
  assert.ok(!JSON.stringify(screen.packets).includes(secret))
})

test('saved screen names, calibration and revoked credentials survive a fresh room; display tests expire',async t=>{
  const directory=mkdtempSync(join(tmpdir(),'bridge-screens-'))
  let room
  t.after(async()=>{if (room) await room.close();rmSync(directory,{recursive:true,force:true})})
  const open=()=>new Room({...config,saveDir:directory},invite)
  room=open()
  let tv=fake(true)
  room.attach(tv)
  let screen=connect(room)
  const name='Projector '+ 'x'.repeat(80)
  await room.receive(tv,{type:'screenPair',code:screen.pendingCode,name,config:{preset:'port-triple',yaw:24,spacing:165,private:'drop'}})
  const credential=screen.token
  const id=screen.visual.screen.id
  assert.equal(screen.visual.screen.name.length,40)
  assert.deepEqual(screen.visual.screen.config,screenConfig({preset:'port-triple',yaw:24,spacing:165}))
  const path=join(directory,'screens.json')
  assert.ok(!readFileSync(path,'utf8').includes(credential))
  assert.equal(statSync(path).mode & 0o777,0o600)

  await room.receive(tv,{type:'screenUpdate',id,config:{preset:'aft-pair'}})
  assert.deepEqual(screen.visual.screen.config,screenConfig({preset:'aft-pair'}))
  await room.receive(tv,{type:'screenUpdate',id,name:'Aft',config:{scale:160,panelRepair:'refit',repairedBrightness:63}})
  assert.equal(screen.visual.screen.config.scale,160)
  assert.equal(screen.visual.screen.config.preset,'aft-pair')
  await room.receive(tv,{type:'screenTest',id,test:'damage'})
  assert.equal(screen.visual.screen.test,'damage')
  await room.close()
  room=open()
  tv=fake(true)
  room.attach(tv)
  assert.equal(tv.state.screens.devices.length,1)
  assert.equal(tv.state.screens.devices[0].online,false)
  assert.equal(tv.state.screens.devices[0].test,'off')
  assert.equal(tv.state.screens.devices[0].name,'Aft')
  assert.equal(tv.state.screens.devices[0].config.scale,160)
  screen=connect(room,credential,1024,768)
  assert.equal(screen.visual.screen.id,id)
  assert.equal(screen.visual.screen.config.panelRepair,'refit')
  assert.equal(screen.visual.screen.config.repairedBrightness,63)
  assert.equal(tv.state.screens.devices[0].online,true)
  assert.equal(tv.state.screens.devices[0].width,1024)

  t.mock.timers.enable({apis:['setTimeout']})
  for (const [mode,duration] of [['identify',8000],['alert',12000],['damage',21000],['repair',10000],['panels',300000],['repaired',300000],['grid',300000]]) {
    await room.receive(tv,{type:'screenTest',id,test:mode})
    assert.equal(screen.visual.screen.test,mode)
    t.mock.timers.tick(duration-1)
    assert.equal(tv.state.screens.devices[0].test,mode)
    t.mock.timers.tick(1)
    assert.equal(screen.visual.screen.test,'off')
    assert.equal(tv.state.screens.devices[0].test,'off')
  }
  await room.receive(tv,{type:'screenTest',id,test:'identify'})
  t.mock.timers.tick(7000)
  await room.receive(tv,{type:'screenTest',id,test:'identify'})
  t.mock.timers.tick(1000)
  assert.equal(screen.visual.screen.test,'identify')
  t.mock.timers.tick(7000)
  assert.equal(screen.visual.screen.test,'off')
  t.mock.timers.reset()

  await room.receive(tv,{type:'screenRemove',id})
  assert.equal(screen.token,'')
  assert.match(screen.pendingCode,/^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/)
  await room.close()
  room=open()
  tv=fake(true)
  room.attach(tv)
  assert.equal(tv.state.screens.devices.length,0)
  screen=connect(room,credential)
  assert.equal(screen.token,'')
  assert.equal(screen.visual,undefined)
})

test('many screen registrations do not consume crew slots; paired, pending and size metadata are bounded',async t=>{
  const room=new Room({...config},invite)
  t.after(()=>room.close())
  const tv=fake(true)
  room.attach(tv)
  const candidates=Array.from({length:17},()=>connect(room,undefined,999999,-20))
  const pendingCodes=tv.state.screens.pending.map(row=>row.code)
  assert.equal(new Set(pendingCodes).size,candidates.length)
  assert.ok(tv.state.screens.pending.every(entry=>entry.width===16384 && entry.height===0))
  for (const [i,screen] of candidates.entries()) {
    await room.receive(tv,{type:'screenPair',code:screen.pendingCode,name:'Screen '+i})
  }
  assert.equal(tv.state.screens.devices.length,16)
  assert.equal(tv.state.screens.devices.filter(row=>row.online).length,16)
  assert.equal(tv.state.screens.pending.length,1)
  assert.equal(room.clients.size,1)
  assert.equal(room.sessions.size,0)
  assert.equal(candidates.at(-1).visual,undefined)
  const actualCrew=fake()
  room.attach(actualCrew)
  await room.receive(actualCrew,{type:'join',name:'Helm',role:'helm',code:invite.code})
  assert.equal(actualCrew.state.me.admin,true)
  assert.equal(actualCrew.state.screens.devices.length,16)
})

test('paused mission and replay keep paired visual state, while calibration survives seeking and returning to lobby',async t=>{
  let time=0
  const room=new Room({...config,saveClock:()=>time},invite)
  t.after(()=>room.close())
  const tv=fake(true)
  room.attach(tv)
  const screen=connect(room)
  await room.receive(tv,{type:'screenPair',code:screen.pendingCode,name:'Window'})
  const screenId=screen.visual.screen.id
  await room.receive(tv,{type:'settings',patch:{voice:false}})
  await room.receive(tv,{type:'screenTest',id:screenId,test:'grid'})
  assert.equal(screen.visual.screen.test,'grid')
  await room.receive(tv,{type:'select',id:'dawn'})
  await room.receive(tv,{type:'start'})
  assert.equal(screen.visual.screen.test,'off')
  const recording=room.archive.active
  assert.equal(screen.visual.game.player.shieldChangedAt,undefined)
  assert.ok(room.engine.act('weapons',{type:'shields',enabled:true}).ok)
  room.sync()
  assert.equal(screen.visual.game.player.shieldChangedAt,0)
  assert.equal(screen.visual.game.player.shieldsUp,true)
  assert.deepEqual(screen.visual.game.player.systems.shields,{power:100,health:100})
  assert.ok(room.engine.act('engineering',{type:'power',system:'shields',value:70}).ok)
  room.sync()
  assert.equal(screen.visual.game.player.shieldStrainAt,0)
  room.engine.state.damageZones.starboard1={damage:.4,at:0,id:123,bearing:60,previous:0,private:'private-zone'}
  time=125
  room.tick(.125,time)
  assert.deepEqual(screen.visual.game.damageZones.starboard1,{damage:.4,at:0,id:123,bearing:60,previous:0})
  const recorded=screen.visual.game.time
  await room.receive(tv,{type:'pause'})
  assert.equal(screen.visual.status,'paused')
  const before=screen.packets.length
  time=250
  room.tick(.125,time)
  assert.ok(screen.packets.length>before)
  assert.equal(screen.visual.game.time,recorded)
  const idle=screen.packets.length
  for(let delta=125;delta<1000;delta+=125)room.tick(.125,time+delta)
  assert.equal(screen.packets.length,idle)
  room.tick(.125,time+1000)
  assert.equal(screen.packets.length,idle+1)
  await room.receive(tv,{type:'lobby'})
  assert.equal(screen.visual.game,null)

  await room.receive(tv,{type:'replay',id:recording,at:125})
  assert.equal(screen.visual.game.time,recorded)
  assert.ok(Number.isInteger(screen.visual.replay.revision))
  assert.deepEqual(Object.keys(screen.visual.replay).sort(),['hold','revision'])
  assert.ok(!JSON.stringify(screen.visual).includes(recording))
  await room.receive(tv,{type:'screenUpdate',id:screenId,config:{preset:'port-1',yaw:5}})
  assert.equal(screen.visual.screen.config.preset,'port-1')
  const revision=screen.visual.replay.revision
  await room.receive(tv,{type:'seek',at:0})
  assert.ok(screen.visual.replay.revision>revision)
  assert.equal(screen.visual.game.time,0)
  assert.equal(screen.visual.screen.config.yaw,5)
  await room.receive(tv,{type:'lobby'})
  assert.equal(screen.visual.game,null)
  assert.equal(screen.visual.replay,undefined)
  assert.equal(screen.visual.screen.config.preset,'port-1')
})

test('shield visual timing records actual manual and forced changes only',()=>{
  const engine=new Engine()
  const player=engine.state.player
  const shields=enabled=>engine.act('weapons',{type:'shields',enabled})
  const power=value=>engine.act('engineering',{type:'power',system:'shields',value})
  assert.equal(player.shieldChangedAt,undefined)
  assert.ok(shields(false).ok)
  assert.equal(player.shieldChangedAt,undefined)
  engine.tick(1)
  assert.ok(shields(true).ok)
  const raised=engine.state.time
  assert.equal(player.shieldChangedAt,raised)
  engine.tick(1)
  assert.ok(shields(true).ok)
  assert.equal(player.shieldChangedAt,raised)
  assert.ok(shields(false).ok)
  const lowered=engine.state.time
  assert.equal(player.shieldChangedAt,lowered)
  engine.tick(1)
  assert.ok(shields(false).ok)
  assert.equal(player.shieldChangedAt,lowered)
  assert.ok(shields(true).ok)
  assert.ok(power(0).ok)
  engine.tick(.1)
  const cutoff=engine.state.time
  assert.equal(player.shieldChangedAt,cutoff)
  assert.equal(player.shieldsUp,false)
  engine.tick(1)
  assert.equal(player.shieldChangedAt,cutoff)
  assert.equal(shields(true).ok,false)
  assert.equal(player.shieldChangedAt,cutoff)
  assert.ok(power(100).ok)
  assert.ok(shields(true).ok)
  player.energy=0
  engine.tick(.1)
  assert.equal(player.shieldChangedAt,engine.state.time)
  assert.equal(player.shieldsUp,false)
})

test('shield strain starts once at weak power or charge and ends on recovery or stand down',()=>{
  const engine=new Engine()
  const player=engine.state.player
  const shields=enabled=>engine.act('weapons',{type:'shields',enabled})
  const power=value=>engine.act('engineering',{type:'power',system:'shields',value})
  assert.ok(power(70).ok)
  assert.equal(player.shieldStrainAt,undefined)
  assert.ok(shields(true).ok)
  assert.equal(player.shieldStrainAt,0)
  engine.tick(1)
  assert.ok(power(65).ok)
  assert.equal(player.shieldStrainAt,0)
  assert.ok(power(75).ok)
  assert.equal(player.shieldStrainAt,undefined)
  player.shields=20
  engine.tick(.1)
  const strained=engine.state.time
  assert.equal(player.shieldStrainAt,strained)
  engine.tick(1)
  assert.equal(player.shieldStrainAt,strained)
  player.shields=31
  engine.tick(.1)
  assert.equal(player.shieldStrainAt,undefined)
  player.systems.shields.health=50
  engine.tick(.1)
  assert.equal(player.shieldStrainAt,engine.state.time)
  assert.ok(shields(false).ok)
  assert.equal(player.shieldStrainAt,undefined)
  assert.ok(shields(true).ok)
  assert.ok(power(0).ok)
  engine.tick(.1)
  assert.equal(player.shieldsUp,false)
  assert.equal(player.shieldStrainAt,undefined)
})

test('a recording keeps the original break pattern, repair time and remaining glass on multiple displays',async t=>{
  let time=0
  const room=new Room({...config,saveClock:()=>time},invite)
  t.after(()=>room.close())
  const tv=fake(true)
  room.attach(tv)
  const right=connect(room), middle=connect(room)
  for(const [screen,preset] of [[right,'starboard-triple'],[middle,'starboard-2']]){
    await room.receive(tv,{type:'screenPair',code:screen.pendingCode,name:preset,config:{preset}})
  }
  await room.receive(tv,{type:'settings',patch:{voice:false}})
  await room.receive(tv,{type:'select',id:'dawn'})
  await room.receive(tv,{type:'start'})
  const recording=room.archive.active
  const engine=room.engine
  engine.state.player.shieldsUp=false
  engine.state.player.heading=0
  engine.damage('player',18,'test','torpedo',{id:'test',x:18,y:0})
  time=125
  room.tick(.125,time)
  const before=right.visual.game.damageZones.starboard2
  assert.ok(Number.isInteger(before.seed))
  const bankBefore=right.visual.game.panelBanks.starboard
  assert.equal(bankBefore.damage,18)
  assert.equal(bankBefore.trips.length,1)
  assert.equal(bankBefore.trips[0].openedAt,bankBefore.trips[0].at)
  assert.deepEqual(bankBefore,middle.visual.game.panelBanks.starboard2)
  assert.equal(before.damage,18)
  assert.deepEqual(before,middle.visual.game.damageZones.starboard2)
  engine.adjustAI({id:'player',hull:100})
  engine.state.damageZones.starboard2.repairs[0].notes='host-only'
  engine.state.panelBanks.starboard.trips[0].notes='host-only'
  engine.state.panelBanks.private={trips:[{at:2}]}
  time=250
  room.tick(.125,time)
  const after=right.visual.game.damageZones.starboard2
  assert.equal(after.damage,0)
  assert.equal(after.seed,before.seed)
  assert.equal(after.healAmount,.1)
  assert.equal(after.glassDamage,18)
  assert.deepEqual(after.repairs,[{at:.125,level:7,heat:11}])
  const bankAfter=right.visual.game.panelBanks.starboard
  assert.equal(bankAfter.trips[0].heat,11)
  assert.ok(bankAfter.trips[0].closedAt>.125)
  assert.equal(bankAfter.trips[0].notes,undefined)
  assert.equal(right.visual.game.panelBanks.private,undefined)
  assert.deepEqual(after,middle.visual.game.damageZones.starboard2)
  // Wait until the repair has settled, damage the same equipment and
  // replay across both faults. The second shot has no new cover to eject.
  for(let i=0;i<32;i++)room.tick(.125,time+=125)
  engine.damage('player',18,'test','torpedo',{id:'test',x:18,y:0})
  time+=125
  room.tick(.125,time)
  const again=right.visual.game.panelBanks.starboard
  assert.equal(again.trips[0].openedAt,bankBefore.trips[0].at)
  assert.ok(again.trips[0].at>bankAfter.trips[0].closedAt+3)
  assert.equal(again.trips[0].closedAt,undefined)
  assert.deepEqual(again,middle.visual.game.panelBanks.starboard2)
  const retripAt=time
  room.tick(.125,time+=125)
  await room.receive(tv,{type:'lobby'})
  await room.receive(tv,{type:'replay',id:recording,at:retripAt})
  assert.deepEqual(again,middle.visual.game.panelBanks.starboard)
  await room.receive(tv,{type:'seek',at:250})
  assert.deepEqual(bankAfter,middle.visual.game.panelBanks.starboard)
  assert.deepEqual(after,middle.visual.game.damageZones.starboard2)
  await room.receive(tv,{type:'seek',at:125})
  assert.deepEqual(before,right.visual.game.damageZones.starboard2)
  assert.deepEqual(bankBefore,right.visual.game.panelBanks.starboard)
  await room.receive(tv,{type:'seek',at:0})
  assert.deepEqual(right.visual.game.panelBanks,{})
  assert.deepEqual(right.visual.game.damageZones,{})
})
