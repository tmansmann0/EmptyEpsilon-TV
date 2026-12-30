import test from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import {readFile} from 'node:fs/promises'
import {lanProtocol,lanDecoder} from '../client/game-delta.js'
import {host} from '../server/main.js'
import {configuration,invitation} from '../server/lan.js'

const ROUTER_MARKER='offline-router-placeholder-key'
const DIRECT_MARKER='offline-direct-placeholder-key'
const TIMEOUT=3000
const isState=(predicate)=>packet=>packet.type==='state' && predicate(packet.state)
const isError=(text)=>packet=>packet.type==='error' && packet.message.includes(text)

async function localHost(t) {
  const config=configuration({
    BIND:'127.0.0.1',LAN_IP:'127.0.0.1',JOIN_HOST:'127.0.0.1',
    LAN_NAME:'epsilon-test',MDNS:'0',SAVE_DIR:':memory:',
    // These test-only markers verify that configured credentials are not
    // serialized to clients. AI remains disabled; no provider is called.
    OPENROUTER_API_KEY:ROUTER_MARKER,OPENAI_API_KEY:DIRECT_MARKER
  })
  let instance
  try {
    instance=await host({...config,port:0})
  } catch (error) {
    if (['EPERM','EACCES'].includes(error.code)) {
      t.skip('This execution sandbox prohibits a loopback listener.')
      return null
    }
    throw error
  }
  const port=instance.server.address().port
  let closed=false
  const close=async()=>{
    if (closed) return
    closed=true
    await instance.close()
  }
  t.after(close)
  return {...instance,close,port,http:'http://127.0.0.1:'+port,ws:'ws://127.0.0.1:'+port}
}

class Peer {
  constructor(site,path='/crew',options={}) {
    this.packets=[]
    this.listeners=new Set()
    const {deltas,...socketOptions}=options
    const decode=lanDecoder()
    this.socket=new WebSocket(site.ws+path,deltas?[lanProtocol]:[],{origin:site.http,...socketOptions})
    this.socket.on('message',data=>{
      const packet=decode(JSON.parse(data.toString()))
      assert.ok(packet,'Invalid frame stream')
      this.packets.push(packet)
      for (const listener of [...this.listeners]) listener()
    })
    this.closed=new Promise(resolve=>this.socket.once('close',(code,reason)=>resolve({code,reason:reason.toString()})))
    this.opened=new Promise((resolve,reject)=>{
      this.socket.once('open',resolve)
      this.socket.once('error',reject)
    })
    // Keep later socket failures from becoming unhandled events.
    this.socket.on('error',()=>{})
  }
  get latest() {
    return this.packets.findLast(packet=>packet.type==='state')?.state
  }
  mark() { return this.packets.length }
  wait(predicate,from=0,label='state change') {
    return new Promise((resolve,reject)=>{
      const cleanup=()=>{
        clearTimeout(timer)
        this.listeners.delete(check)
      }
      const check=()=>{
        const packet=this.packets.slice(from).find(predicate)
        if (packet) { cleanup();resolve(packet) }
      }
      const timer=setTimeout(()=>{
        cleanup()
        reject(Error('Timed out waiting for '+label+' ('+this.latest?.status+', t='+this.latest?.game?.time+', '+
          (this.packets.slice(from).find(p=>p.type==='error')?.message??'no server error')+')'))
      },TIMEOUT)
      this.listeners.add(check)
      check()
    })
  }
  async ready() {
    await this.opened
    return (await this.wait(isState(()=>true))).state
  }
  send(action) {
    this.socket.send(JSON.stringify(action))
  }
  async command(action,predicate) {
    const from=this.mark()
    this.send(action)
    return this.wait(predicate,from,action.type)
  }
  async disconnect() {
    this.socket.close()
    return this.closed
  }
}

async function join(peer,name,role,code) {
  const mark=peer.mark()
  peer.send({type:'join',name,role,code})
  const token=(await peer.wait(packet=>packet.type==='token' && !!packet.token,mark)).token
  const state=(await peer.wait(isState(s=>s.me?.name===name),mark)).state
  return {token,state}
}

async function accepted(url,options={}) {
  return new Promise((resolve,reject)=>{
    const socket=new WebSocket(url,{handshakeTimeout:1000,...options})
    const timer=setTimeout(()=>{socket.terminate();reject(Error('Upgrade did not settle'))},TIMEOUT)
    const finish=value=>{clearTimeout(timer);resolve(value)}
    socket.once('open',()=>{socket.close();finish(true)})
    socket.once('error',()=>finish(false))
    socket.once('unexpected-response',(_request,response)=>{response.resume();socket.terminate();finish(false)})
  })
}

test('desktop TV invitations prefer the LAN over virtual routes and preserve explicit overrides', async () => {
  const entry = address => [{family:'IPv4',address,internal:false}]
  const virtual = Object.fromEntries(['vEthernet (Default Switch)','VMware Network Adapter VMnet8',
    'VirtualBox Host-Only Network','Npcap Loopback Adapter','WireGuard','utun2','docker0',
    'Ethernet (OpenVPN)','Local Area Connection* 2 Wi-Fi Direct'].map((name,i)=>[name,entry('10.0.0.'+(i+1))]))
  const all = {...virtual,unused:undefined,ethernet:entry('169.254.0.1'),'Wi-Fi':entry('192.168.8.2')}
  assert.equal(configuration({},all).joinHost,'192.168.8.2')
  assert.equal(configuration({LAN_IP:'10.0.0.2'},all).joinHost,'10.0.0.2')
  assert.equal(configuration({},virtual).joinHost,'10.0.0.1')
  assert.equal(configuration({},{}).ip,'127.0.0.1')
})

test('LAN configuration validates addresses, TLS pairs and ports; invitations omit standard ports',async()=>{
  assert.throws(()=>configuration({PORT:'0'}),/PORT/)
  assert.throws(()=>configuration({PORT:'70000'}),/PORT/)
  assert.throws(()=>configuration({PORT:'invalid'}),/PORT/)
  assert.throws(()=>configuration({TLS_CERT:'missing-key.pem'}),/both TLS_CERT and TLS_KEY/)
  assert.throws(()=>configuration({JOIN_HOST:'http://bad.example'}),/JOIN_HOST/)
  const config=configuration({LAN_IP:'127.0.0.1',LAN_NAME:'Epsilon-Test',MDNS:'0'})
  assert.equal(config.hostname,'epsilon-test.local')
  assert.equal(config.mdns,false)
  const http=await invitation({joinHost:'192.168.1.20',hostname:'epsilon.local',port:80,mdns:true})
  assert.equal(http.address,'192.168.1.20')
  assert.equal(http.local,'epsilon.local')
  assert.equal(http.url,'http://192.168.1.20/?room='+http.code)
  const https=await invitation({tls:{},joinHost:'bridge.local',hostname:'epsilon.local',port:443,mdns:true})
  assert.equal(https.address,'bridge.local')
  assert.equal(https.local,'bridge.local')
  assert.equal(https.url,'https://bridge.local/?room='+https.code)
})

test('loopback host serves health, display, assets and invitation while rejecting private files and invalid upgrades',async t=>{
  const site=await localHost(t)
  if (!site) return
  assert.ok(site.port>0)
  assert.equal(site.server.address().address,'127.0.0.1')
  const health=await fetch(site.http+'/health')
  assert.equal(health.status,200)
  assert.equal(await health.text(),'Ready')
  for (const path of ['/','/tv']) {
    const response=await fetch(site.http+path)
    assert.equal(response.status,200)
    assert.match(response.headers.get('content-type'),/text\/html/)
    assert.match(response.headers.get('content-security-policy'),/frame-ancestors 'none'/)
    const body=await response.text()
    assert.ok(!body.includes(ROUTER_MARKER) && !body.includes(DIRECT_MARKER))
  }
  const head=await fetch(site.http+'/',{method:'HEAD'})
  assert.equal(head.status,200)
  assert.equal(await head.text(),'')
  for (const path of ['/server/main.js','/.env','/package.json','/%2e%2e/server/room.js']) {
    assert.equal((await fetch(site.http+path)).status,404,path)
  }

  const tv=new Peer(site,'/display')
  const display=await tv.ready()
  assert.equal(display.tv,true)
  assert.equal(display.me,null)
  assert.equal(display.status,'lobby')
  assert.match(display.room.code,/^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/)
  assert.equal(display.room.url,site.http+'/?room='+display.room.code)
  assert.equal(display.room.address,'127.0.0.1:'+site.port)
  assert.equal(display.room.local,display.room.address)
  assert.match(Buffer.from(display.room.qr.split(',')[1],'base64').toString(),/<svg/)
  assert.equal(display.settings.hasOpenAI,true)
  assert.equal(display.settings.hasOpenRouter,true)
  assert.equal(display.settings.ai,false)
  assert.ok(!JSON.stringify(display).includes(ROUTER_MARKER))
  assert.ok(!JSON.stringify(display).includes(DIRECT_MARKER))

  assert.equal(await accepted(site.ws+'/crew',{origin:site.http}),true)
  assert.equal(await accepted(site.ws+'/crew',{origin:'http://untrusted.invalid'}),false)
  assert.equal(await accepted(site.ws+'/crew'),false)
  assert.equal(await accepted(site.ws+'/display',{origin:'http://untrusted.invalid'}),false)
  assert.equal(await accepted(site.ws+'/invalid',{origin:site.http}),false)
  assert.equal(await accepted(site.ws+'/crew',{origin:'http://untrusted.invalid:'+site.port,
    headers:{Host:'untrusted.invalid:'+site.port}}),false)

  const ended=tv.closed
  await site.close()
  await ended
  await assert.rejects(fetch(site.http+'/health'))
})

test('loopback bridge admits crew, relays authorized station actions, enforces admin controls and restores sessions',async t=>{
  const site=await localHost(t)
  if (!site) return
  const tv=new Peer(site,'/display'),admin=new Peer(site),helm=new Peer(site),visitor=new Peer(site)
  await Promise.all([tv.ready(),admin.ready(),helm.ready(),visitor.ready()])
  const code=tv.latest.room.code
  for (const peer of [admin,helm,visitor]) {
    assert.equal(peer.latest.tv,false)
    assert.equal(peer.latest.me,null)
    assert.equal(peer.latest.room.code,'')
    assert.equal(peer.latest.game,null)
    assert.equal(Object.hasOwn(peer.latest,'gmChat'),false)
  }
  await visitor.command({type:'start',tv:true},isError('Admin access required'))
  await visitor.command({type:'course',heading:90},isError('Join the bridge first'))
  const wrong=code==='ZZZZ'?'AAAA':'ZZZZ'
  await admin.command({type:'join',name:'Imposter',role:'captain',code:wrong},isError('room code'))
  assert.equal(admin.latest.me,null)
  await admin.command({type:'join',name:'Captain',role:'invalid',code},isError('name and station'))
  let visitorMark=visitor.mark()
  const admittedAdmin=await join(admin,'Captain','captain',code)
  assert.equal(admittedAdmin.state.me.admin,true)
  assert.equal(admittedAdmin.state.room.code,code)
  assert.deepEqual(admittedAdmin.state.gmChat,{messages:[],pending:false})
  const admittedHelm=await join(helm,'Helm','helm',code)
  assert.equal(admittedHelm.state.me.admin,false)
  assert.equal(admittedHelm.state.room.code,code)
  assert.equal(Object.hasOwn(admittedHelm.state,'gmChat'),false)
  const masked=(await visitor.wait(isState(s=>s.crew.length===2),visitorMark)).state
  assert.deepEqual(masked.crew,[{},{}])
  assert.equal(masked.room.url,'')
  assert.equal(masked.me,null)
  assert.equal(masked.game,null)

  await helm.command({type:'settings',patch:{volume:5}},isError('Admin access required'))
  await helm.command({type:'settings',patch:{performanceHud:true,resolution:'720'}},isError('Admin access required'))
  await helm.command({type:'gmChat',text:'Unauthorized'},isError('Joined admin access required'))
  const settings=(await admin.command({type:'settings',patch:{volume:135,quality:'low',wled:true,
      performanceHud:true,hudDetail:'detailed',resolution:'1080',renderScale:75,fsrSharpness:101,fsrPreset:'balanced',
      voice:false,gmChat:true,frame:false,reduced:true,provider:'openai',privateKey:'spoof-key'}},
    isState(s=>s.settings.volume===100 && s.settings.quality==='low'))).state.settings
  assert.equal(settings.wled,false)
  assert.equal(settings.performanceHud,true)
  assert.equal(settings.hudDetail,'detailed')
  assert.equal(settings.resolution,'1080')
  assert.equal(settings.renderScale,75)
  assert.equal(settings.fsrSharpness,35)
  assert.equal(settings.fsrPreset,'balanced')
  assert.equal(settings.voice,false)
  assert.equal(settings.gmChat,true)
  assert.equal(settings.frame,false)
  assert.equal(settings.reduced,true)
  assert.equal(settings.provider,'openai')
  assert.equal(settings.model,'gpt-6.2-sol')
  assert.equal(Object.hasOwn(settings,'privateKey'),false)

  // Only the trusted local display may arm its microphone.
  helm.send({type:'armTV',enabled:true})
  await helm.command({type:'role',role:'helm'},isState(s=>s.me?.role==='helm'))
  assert.equal(helm.latest.settings.tvMic,false)
  const armed=(await tv.command({type:'armTV',enabled:true},isState(s=>s.settings.tvMic===true))).state
  assert.equal(Object.hasOwn(armed.room,'qr'),false)
  await tv.command({type:'armTV',enabled:false},isState(s=>s.settings.tvMic===false))

  assert.equal(tv.latest.selected,'legacy-34_cadet')
  await tv.command({type:'select',id:'tutorial'},isState(s=>s.selected==='tutorial'))
  visitorMark=visitor.mark()
  const displayStart=tv.mark()
  const adminStart=admin.mark()
  await tv.command({type:'start'},isState(s=>s.status==='running' && !!s.game))
  const runningAdmin=(await admin.wait(isState(s=>s.status==='running'),adminStart)).state
  const runningTV=(await tv.wait(isState(s=>s.status==='running'),displayStart)).state
  assert.equal(runningAdmin.selected,'tutorial')
  assert.equal(runningTV.game.phase,runningAdmin.game.phase)
  assert.equal((await visitor.wait(isState(s=>s.status==='running'),visitorMark)).state.game,null)
  await visitor.command({type:'restore',token:'invalid-token'},isState(s=>s.me===null))
  await admin.command({type:'gmChat',text:'Private test'},isError('Enable AI'))
  await helm.command({type:'alert',level:'red'},isError('cannot perform'))
  const alertTV=tv.mark()
  await admin.command({type:'alert',level:'yellow'},isState(s=>s.game?.alert==='yellow'))
  await tv.wait(isState(s=>s.game?.alert==='yellow'),alertTV)
  const courseAdmin=admin.mark()
  const courseTV=tv.mark()
  await helm.command({type:'course',heading:90},isState(s=>s.game?.player.course===90))
  await admin.wait(isState(s=>s.game?.player.course===90),courseAdmin)
  await tv.wait(isState(s=>s.game?.player.course===90),courseTV)
  await helm.command({type:'throttle',value:55},isState(s=>s.game?.player.throttle===55))

  // The mission clock pauses, but ownership survives. The display cannot
  // masquerade as a station, and a station cannot acquire admin through role changes.
  await tv.command({type:'course',heading:180},isError('Join the bridge first'))
  const paused=(await admin.command({type:'pause'},isState(s=>s.status==='paused'))).state
  await helm.command({type:'throttle',value:0},isError('Mission is not running'))
  assert.equal(helm.latest.game.time,paused.game.time)
  const resumeMark=tv.mark()
  await admin.command({type:'resume'},isState(s=>s.status==='running'))
  await tv.wait(isState(s=>s.status==='running' && s.game.time>paused.game.time),resumeMark)

  const oldHelmId=admittedHelm.state.me.id
  await helm.disconnect()
  const restoredHelm=new Peer(site)
  await restoredHelm.ready()
  const restored=(await restoredHelm.command({type:'restore',token:admittedHelm.token},
    isState(s=>s.me?.id===oldHelmId))).state
  assert.equal(restored.me.name,'Helm')
  assert.equal(restored.me.role,'helm')
  assert.equal(restored.me.admin,false)
  assert.equal(restored.settings.lockCrewRoles,false)
  await restoredHelm.command({type:'role',role:'science'},isState(s=>s.me?.role==='science'))
  await admin.command({type:'settings',patch:{lockCrewRoles:true}},isState(s=>s.settings.lockCrewRoles===true))
  await restoredHelm.command({type:'role',role:'captain'},isError('Crew roles are locked'))
  await admin.command({type:'settings',patch:{lockCrewRoles:false}},isState(s=>s.settings.lockCrewRoles===false))
  await restoredHelm.command({type:'role',role:'captain'},isState(s=>s.me?.role==='captain'))
  await restoredHelm.command({type:'pause'},isError('Admin access required'))

  // Restoring an active token moves that one session, preserving the admin.
  const movedAdmin=new Peer(site)
  await movedAdmin.ready()
  const moved=(await movedAdmin.command({type:'restore',token:admittedAdmin.token},
    isState(s=>s.me?.id===admittedAdmin.state.me.id))).state
  assert.equal(moved.me.admin,true)
  assert.equal(moved.me.role,'captain')
  assert.equal((await admin.closed).code,4000)
  assert.deepEqual(moved.gmChat,{messages:[],pending:false})

  // Leaving a session invalidates its token and makes the next enrolled crew member admin.
  const transferMark=restoredHelm.mark()
  await movedAdmin.command({type:'leave'},isState(s=>s.me===null))
  const successor=(await restoredHelm.wait(isState(s=>s.me?.admin===true),transferMark)).state
  assert.equal(successor.me.id,oldHelmId)
  assert.deepEqual(successor.gmChat,{messages:[],pending:false})
  assert.equal(Object.hasOwn(movedAdmin.latest,'gmChat'),false)
  await movedAdmin.command({type:'restore',token:admittedAdmin.token},isState(s=>s.me===null))
  await movedAdmin.command({type:'pause'},isError('Admin access required'))

  // Selection is available only in the lobby. Starting the main mission does
  // not serialize private scene notes, ship personas or provider credentials.
  await restoredHelm.command({type:'select',id:'dawn'},isState(s=>s.selected==='tutorial'))
  await restoredHelm.command({type:'lobby'},isState(s=>s.status==='lobby'))
  await restoredHelm.command({type:'select',id:'dawn'},isState(s=>s.selected==='dawn'))
  const dawn=(await tv.command({type:'start'},isState(s=>s.status==='running' && s.selected==='dawn'))).state
  assert.ok(dawn.game.objects.length>0)
  assert.ok(dawn.game.objects.every(object=>!Object.hasOwn(object,'agent')))
  assert.equal(Object.hasOwn(dawn.game,'story'),false)
  const publicPackets=JSON.stringify([...tv.packets,...visitor.packets,...restoredHelm.packets])
  assert.ok(!publicPackets.includes(ROUTER_MARKER))
  assert.ok(!publicPackets.includes(DIRECT_MARKER))
  assert.ok(!publicPackets.includes(admittedAdmin.token))
  assert.ok(!JSON.stringify(tv.packets).includes(admittedHelm.token))
  assert.ok(!JSON.stringify(visitor.packets).includes(admittedHelm.token))
  assert.equal(visitor.latest.game,null)

  const livePeers=[tv,restoredHelm,visitor,movedAdmin]
  await site.close()
  await Promise.all(livePeers.map(peer=>peer.closed))
})

test('the LAN TV stages bundled Basic Battle and the admin phone can remove a crew member',async t=>{
  const site=await localHost(t)
  if (!site) return
  const tv=new Peer(site,'/display',{deltas:true}),admin=new Peer(site),crew=new Peer(site)
  await Promise.all([tv.ready(),admin.ready(),crew.ready()])
  const id='legacy-00_basic',code=tv.latest.room.code
  await tv.command({type:'select',id},isState(s=>s.selected===id))
  await tv.command({type:'prepareFleet'},isState(s=>s.fleet?.planning))
  const multiplayerCode=tv.latest.fleet.joinCode
  assert.match(multiplayerCode,/^[A-HJ-NP-Z2-9]{8}$/)
  const hostShip=tv.latest.fleet.hostShip
  assert.equal(tv.latest.game,null)
  assert.equal(tv.latest.fleet.ships.length,1)
  assert.equal(crew.latest.fleet,null)
  await crew.command({type:'fleetLookup',code:multiplayerCode},isState(s=>s.fleetOffer?.ships[0]?.id===hostShip))
  assert.equal(Object.hasOwn(crew.latest.fleetOffer,'templates'),false)
  await join(admin,'Morgan','helm',code)
  const {token,state}=await join(crew,'Sato','science',code)
  assert.equal(state.me.shipId,hostShip)
  const spawn={type:'fleetSpawn',template:'Phobos M3P',faction:'Kraylor'}
  await admin.command(spawn,isError('Mission is not running'))
  await tv.command(spawn,isError('Join the bridge'))
  const screen=new Peer(site,'/screens')
  await screen.opened
  await screen.command({type:'screenHello',fleetCode:multiplayerCode},packet=>packet.type==='fleetDisplayOffer')
  const ready=await screen.command({...spawn,type:'screenFleet'},packet=>packet.type==='fleetDisplayReady')
  const {state:staged}=await tv.wait(isState(s=>s.fleet?.ships.length===2))
  const wing=staged.fleet.ships.find(s=>s.id!==hostShip)
  assert.equal(ready.invite.code,wing.joinCode)
  assert.equal(staged.fleet.relations['Human Navy'].Kraylor,'hostile')
  const guest=new Peer(site)
  await guest.ready()
  assert.match(wing.joinCode,/^[A-HJ-NP-Z2-9]{4}$/)
  await guest.command({type:'join',fleet:true,code:multiplayerCode,shipId:wing.id,name:'Mei',role:'weapons'},
    isState(s=>s.me?.shipId===wing.id))
  assert.equal(guest.latest.me.admin,false)
  assert.equal(guest.latest.room.code,wing.joinCode)
  await crew.command({type:'classicBoard',id:wing.id,role:'weapons'},isError('already reserved'))
  await crew.command({type:'role',role:'helm'},isError('already reserved'))
  const duplicate=new Peer(site)
  await duplicate.ready()
  await duplicate.command({type:'join',name:'Wing',code:wing.joinCode,role:'weapons'},isError('already reserved'))
  await guest.command({type:'leave'},isState(s=>s.me===null))
  await crew.command({type:'classicBoard',id:wing.id},isState(s=>s.me?.shipId===wing.id))
  await tv.command({type:'start'},isState(s=>s.status==='running' && s.fleet?.ships.length===2))
  await tv.command({type:'pause'},isState(s=>s.status==='paused'))
  const left=crew.mark()
  await admin.command({type:'removeCrew',id:state.me.id},isState(s=>s.crew.length===1))
  await crew.wait(p=>p.type==='token'&&p.reason==='removed',left)
  await crew.command({type:'restore',token},isError('removed your station'))
  assert.equal(tv.latest.room.code,code)
})

test('imported Huge Battlefield runs over the LAN with both full and delta clients',async t=>{
  const site=await localHost(t)
  if(!site)return
  const tv=new Peer(site,'/display',{deltas:true}),admin=new Peer(site,'/crew',{deltas:true}),other=new Peer(site)
  await Promise.all([tv.ready(),admin.ready(),other.ready()])
  assert.equal(tv.socket.protocol,lanProtocol)
  const code=tv.latest.room.code
  await join(admin,'Anna','helm',code)
  await join(other,'Ben','science',code)
  await tv.command({type:'select',id:'legacy-00_basic'},isState(s=>s.selected==='legacy-00_basic'))
  await tv.command({type:'prepareFleet'},isState(s=>s.fleet?.planning))
  const name='scenario_99_battlefield.lua'
  const source=await readFile(new URL('../../scripts/'+name,import.meta.url),'utf8')
  const response=await fetch(site.http+'/import-lua',{method:'POST',body:JSON.stringify({scripts:[{name,source}]}),
    headers:{origin:site.http,'content-type':'application/json'}})
  assert.equal(response.status,201)
  const {id}=await response.json()
  assert.match(id,/^import-/)
  await tv.wait(isState(state=>state.selected===id),0,'Lua upload')
  assert.equal(tv.latest.fleet,null)
  const option=tv.latest.classicOptions.settings[0].options.findIndex(e=>e.value==='Huge')
  await tv.command({type:'classicOption',id,key:0,value:option},isState(s=>s.classicOptions?.values.Enemies==='Huge'))
  await tv.command({type:'classicOption',id,key:'seed',value:19023},isState(s=>s.classicOptions?.seed===19023))
  await tv.command({type:'start'},isState(s=>s.game?.classicWaiting))
  assert.equal(tv.latest.game.objects.filter(o=>o.classicType==='CpuShip').length,1066)
  await admin.command({type:'classicSpawn',id:'Atlantis',x:0,y:24},isState(s=>s.game?.player.classicTemplate==='Atlantis'))
  await admin.command({type:'throttle',value:100},isState(s=>s.game?.player.speed>0))
  await other.wait(isState(s=>s.game?.player.speed>0),0,'uncompressed science frame')
  assert.ok(other.latest.game.classicMarks.length>500)
  assert.equal(other.latest.game.classicGM,undefined)
  assert.equal(other.packets.some(p=>p.frame),false)
  for(const p of [tv,admin])assert.ok(p.packets.some(m=>m.frame?.kind==='delta'))
  await admin.command({type:'classicMap',op:'watch',enabled:true},isState(s=>s.game?.classicMap?.length>1000))
  await other.command({type:'classicMap',op:'watch',enabled:true},isError('Admin access required'))
  assert.ok(other.packets.every(p=>!p.state?.game?.classicMap))
  await tv.command({type:'lobby'},isState(s=>s.status==='lobby'))
})
