import {test} from 'node:test'
import assert from 'node:assert/strict'
import {BrowserRoom} from './room.js'
import {tv} from './ui.js'
import {characterNPC,generateNPC,normalizeNPC} from '../../client/npc.js'
import {MissionLibrary} from '../../legacy/library.js'
import {start as startDevice} from './device.js'
import {seatMemory} from '../../client/seat-memory.js'
import {randomUUID} from 'node:crypto'

function setup(options={}) {
  const pages=[], notices=[], errors=[], states=[]
  const room=new BrowserRoom({scenario:'dawn',...options,
    cast:(peer,seatId,page)=>pages.push({peer,seatId,page}),
    notice:(peer,seatId,message)=>notices.push({peer,seatId,message}),
    error:(peer,message)=>errors.push({peer,message}),
    emit:state=>states.push(state)})
  for(const [peer,name,role] of [['admin','Ada','helm'],['comms','Bo','comms']])
    assert.ok(room.receive(peer,{type:'join',code:room.room.code,name,role}).ok)
  return {room,pages,notices,errors,states}
}
const start=room=>{
  const result=room.receive('admin',{type:'start'})
  assert.ok(result.ok,result.error)
  return room.session.engine
}
const vessel=(engine,name,id)=>engine.addObject({id,name,faction:'Independent',x:engine.state.player.x+1,y:engine.state.player.y})

test('only a connected admin or TV can request private character pages and assign or spawn in a live mission',()=>{
  const {room,pages,errors,notices,states}=setup()
  assert.equal(room.receive('tv',{type:'cast'}).ok,false)
  const engine=start(room)
  const contact=vessel(engine,'Local Test Vessel','test-vessel')
  const design=characterNPC('swarm')
  assert.equal(room.receive('stranger',{type:'cast'}).ok,false)
  assert.equal(room.receive('comms',{type:'cast'}).ok,false)
  assert.equal(room.receive('comms',{type:'posting',npc:design,contactId:contact.id}).ok,false)
  assert.equal(contact.npc,undefined)
  assert.equal(pages.length,0)
  assert.match(errors.at(-1).message,/Admin/)

  assert.ok(room.receive('admin',{type:'cast'}).ok)
  const initial=pages.at(-1)
  assert.equal(initial.peer,'admin')
  assert.equal(initial.seatId,room.admin().id)
  assert.ok(initial.page.contacts.some(row=>row.id===contact.id))
  assert.ok(Array.isArray(initial.page.roster))
  assert.ok(room.receive('admin',{type:'posting',npc:design,contactId:contact.id}).ok)
  assert.deepEqual(contact.npc,design)
  assert.equal(notices.at(-1).peer,'admin')
  assert.match(notices.at(-1).message,/Swarm Command/)
  assert.equal(states.at(-1).game.objects.find(row=>row.id===contact.id).npc,undefined)

  assert.ok(room.receive('admin',{type:'cast',search:'swarm',offset:0}).ok)
  assert.equal(pages.at(-1).page.contacts,undefined)
  assert.deepEqual(pages.at(-1).page.roster,[design])
  assert.ok(room.receive('admin',{type:'cast',contactSearch:'local test',contactsOffset:0}).ok)
  assert.deepEqual(pages.at(-1).page.contacts.map(row=>row.id),[contact.id])
  assert.equal(pages.at(-1).page.roster,undefined)
  assert.ok(room.receive('tv',{type:'cast'}).ok)
  assert.equal(pages.at(-1).peer,'tv')
  assert.equal(pages.at(-1).seatId,undefined)

  assert.ok(room.receive('admin',{type:'pause'}).ok)
  const full=normalizeNPC({...generateNPC({species:'human',seed:1943}),name:'"'.repeat(48),persona:'"'.repeat(320),goal:'\\'.repeat(200),greeting:'"'.repeat(300)})
  const command={type:'posting',npc:full,contactId:''}
  assert.ok(JSON.stringify({kind:'command',deflate:true,action:command}).length>2048)
  const spawned=room.receive('tv',command)
  assert.ok(spawned.ok,spawned.error)
  assert.deepEqual(engine.getObject(spawned.id).npc,full)
  assert.equal(room.receive('admin',command).ok,false)
  assert.equal(room.receive('admin',{type:'posting',npc:{...design,seed:0}}).ok,false)
  assert.equal(room.receive('admin',{type:'posting',npc:{...design,extraField:{bad:true}}}).ok,false)
  assert.equal(room.receive('admin',{type:'cast',search:'x',contactSearch:'y'}).ok,false)

  room.disconnect('admin')
  assert.equal(room.receive('admin',{type:'cast'}).ok,false)
})

test('roster and contact pages are bounded, searchable and paginate through current NPCs',()=>{
  const {room,pages}=setup()
  const engine=start(room)
  for(let i=0;i<50;i++) {
    const object=vessel(engine,'Roster vessel '+i,'roster-'+i)
    object.npc=normalizeNPC({...generateNPC({species:'human',seed:1000+i}),name:'Roster officer '+i,
      persona:'"'.repeat(320),goal:'\\'.repeat(200),greeting:'\u2603'.repeat(300)})
  }
  const ids=[], contacts=[]
  for(let offset=0;;) {
    assert.ok(room.receive('admin',{type:'cast',search:'Roster officer',offset}).ok)
    const page=pages.at(-1).page
    assert.equal(page.offset,offset)
    assert.equal(page.contacts,undefined)
    assert.ok(page.roster.length>0&&page.roster.length<=40)
    assert.ok(Buffer.byteLength(JSON.stringify(page.roster))<=24*1024+2)
    ids.push(...page.roster.map(npc=>npc.seed))
    if(!page.more)break
    offset+=page.roster.length
  }
  assert.deepEqual(ids,Array.from({length:50},(_,i)=>1000+i))
  for(let contactsOffset=0;;) {
    assert.ok(room.receive('admin',{type:'cast',contactSearch:'Roster vessel',contactsOffset}).ok)
    const page=pages.at(-1).page
    assert.equal(page.contactsOffset,contactsOffset)
    assert.equal(page.roster,undefined)
    assert.ok(page.contacts.length>0&&page.contacts.length<=96)
    assert.ok(Buffer.byteLength(JSON.stringify(page.contacts))<=40*1024)
    contacts.push(...page.contacts.map(contact=>contact.id))
    if(!page.contactsMore)break
    contactsOffset+=page.contacts.length
  }
  assert.equal(new Set(contacts).size,50)
})

test('the hosted TV keeps the outgoing portrait for the wipe without extending the call',t=>{
  const {room,states}=setup()
  t.after(()=>room.session.dispose())
  const engine=start(room)
  const contact=vessel(engine,'Local Vessel','test-vessel')
  const send=action=>assert.ok(room.receive('comms',action).ok)
  assert.ok(room.receive('admin',{type:'posting',npc:characterNPC('swarm'),contactId:contact.id}).ok)
  send({type:'hail',id:contact.id})
  send({type:'screen',enabled:true})
  const caller=states.at(-1).game.hail
  assert.ok(caller.onScreen && caller.npc)
  const visible=tv(states.at(-1),{})
  assert.match(visible,/class="actor"/)
  send({type:'screen',enabled:false})
  assert.equal(states.at(-1).game.hail.npc,undefined)
  assert.equal(tv(states.at(-1),{},caller),visible)
  send({type:'hangup'})
  assert.ok(!states.at(-1).game.hail)
  assert.equal(tv(states.at(-1),{},caller),visible)
  assert.doesNotMatch(tv(states.at(-1),{}),/class="channel"/)
})

test('web checkpoints preserve assigned NPCs and an active on-screen character hail',()=>{
  for(const design of [characterNPC('swarm'),generateNPC({species:'human',seed:173})]) {
    const {room}=setup()
    const engine=start(room)
    const contact=vessel(engine,'Local Vessel','test-vessel')
    assert.ok(room.receive('admin',{type:'posting',npc:design,contactId:contact.id}).ok)
    assert.ok(room.receive('comms',{type:'hail',id:contact.id}).ok)
    assert.ok(room.receive('comms',{type:'screen',enabled:true}).ok)
    assert.equal(engine.state.hail.onScreen,true)
    assert.deepEqual(engine.state.hail.npc,normalizeNPC(design))
    const restoredPages=[]
    const restored=new BrowserRoom({scenario:'dawn',cast:(peer,seat,page)=>restoredPages.push(page)})
    assert.ok(restored.restore(room.checkpoint()))
    assert.deepEqual(restored.session.engine.getObject(contact.id).npc,normalizeNPC(design))
    assert.deepEqual(restored.session.engine.state.hail.npc,normalizeNPC(design))
    assert.equal(restored.session.engine.state.hail.onScreen,true)
    assert.equal(restored.session.status,'paused')
    assert.ok(restored.receive('admin-returned',{type:'restore',token:room.admin().token}).ok)
    assert.ok(restored.receive('admin-returned',{type:'cast'}).ok)
    assert.equal(restoredPages.at(-1).contacts.some(row=>row.id===contact.id),false)
    assert.ok(restoredPages.at(-1).roster.some(npc=>npc.seed===design.seed))
  }
})

test('classic Lua missions also restore a posted character and its active multicrew hail',()=>{
  const library=new MissionLibrary()
  const scenario=library.add({id:'cast-test',scripts:[{name:'scenario_cast.lua',source:`
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      CpuShip():setTemplate("MT52 Hornet"):setFaction("Independent"):setCallSign("NPC Vessel"):setPosition(400,0):orderIdle()
    end
  `}]})
  const {room}=setup({scenario,library})
  const engine=start(room)
  const contact=engine.state.objects.find(object=>object.name==='NPC Vessel')
  const design=characterNPC('swarm')
  assert.ok(room.receive('admin',{type:'posting',npc:design,contactId:contact.id}).ok)
  assert.ok(room.receive('comms',{type:'hail',id:contact.id}).ok)
  assert.ok(room.receive('comms',{type:'screen',enabled:true}).ok)
  assert.equal(engine.state.player.classicStationState.hail.onScreen,true)
  const restored=new BrowserRoom({scenario,library})
  assert.ok(restored.restore(room.checkpoint()))
  const savedEngine=restored.session.engine
  assert.deepEqual(savedEngine.getObject(contact.id).npc,design)
  assert.deepEqual(savedEngine.state.player.classicStationState.hail.npc,design)
  assert.equal(savedEngine.state.player.classicStationState.hail.onScreen,true)
  assert.equal(restored.session.status,'paused')
  room.session.engine.scenario.dispose(engine)
  savedEngine.scenario.dispose(savedEngine)
})

test('the browser controller accepts private cast pages and notices only while it owns a live admin seat',async t=>{
  const code='ABCDEFGH', id=randomUUID(), token=randomUUID()
  const window=new EventTarget(),document=new EventTarget()
  const dialog={open:false,addEventListener(){},setAttribute(){},querySelector(){return {}},showModal(){},close(){}}
  Object.assign(document,{hidden:false,createElement:()=>dialog,body:{dataset:{},append(){}},querySelector:()=>null})
  const store=()=>{
    const values=new Map()
    return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value),removeItem:key=>values.delete(key)}
  }
  const globals={window,document,location:new URL('https://example.test/join/#'+code),history:{replaceState(){}},
    sessionStorage:store(),localStorage:store(),addEventListener:window.addEventListener.bind(window)}
  const prior=Object.getOwnPropertyDescriptors(globalThis)
  for(const [key,value] of Object.entries(globals))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true})
  t.after(()=>{
    for(const key of Object.keys(globals)) {
      if(prior[key])Object.defineProperty(globalThis,key,prior[key])
      else delete globalThis[key]
    }
  })
  seatMemory('epsilon-tv:web-seat:1:'+code).remember(token,'Ada')
  const received=[],errors=[],sent=[]
  let handlers
  const controller=await startDevice({code,publish(){},silence(){},cast:page=>received.push(page),error:message=>errors.push(message)},
    {renderQR:async room=>room,async openLink(_,callbacks){
      handlers=callbacks
      return {send:packet=>{sent.push(packet);return true},stop(){},lastReceived:Date.now()}
    }})
  handlers.connected('relay')
  handlers.message({kind:'welcome',id,token})
  let revision=0
  const frame=(admin,status)=>handlers.message({kind:'frame',revision:++revision,state:{crew:[{id,name:'Ada',role:'helm',admin,connected:true}],
    settings:{volume:75},scenarios:[{id:'tutorial'}],selected:'tutorial',status,game:status==='lobby'?null:{}}})
  frame(true,'running')
  const design=generateNPC({species:'human',seed:999})
  const page={contacts:[{id:'vessel',name:'Vessel',npc:design}],roster:[design],offset:0,more:false}
  controller.send({type:'cast'})
  assert.equal(sent.at(-1).action.type,'cast')
  handlers.message({kind:'cast',page})
  handlers.message({kind:'notice',message:'Posting saved.'})
  assert.deepEqual(received,[page])
  assert.equal(errors.at(-1),'Posting saved.')
  frame(false,'running')
  handlers.message({kind:'cast',page})
  handlers.message({kind:'notice',message:'Another posting saved.'})
  assert.equal(received.length,1)
  assert.equal(errors.length,1)
  controller.send({type:'posting',npc:design,contactId:'vessel'})
  assert.match(errors.at(-1),/admin/)
  assert.equal(sent.at(-1).action.type,'cast')

  frame(true,'lobby')
  handlers.message({kind:'cast',page})
  assert.equal(received.length,1)
  document.hidden=true
  document.dispatchEvent(new Event('visibilitychange'))
})
