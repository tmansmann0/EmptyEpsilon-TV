import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Room } from '../server/room.js'
import { contextFor, toolsFor } from '../server/agents.js'
import { differences, applyDifferences } from '../server/archive.js'
import { generateNPC, npcKey } from '../client/npc.js'

const invite={code:'TEST',url:'private-invite.test',address:'secret-address',local:'private-local',qr:'secret-qr'}
const config={model:'private-model',openAIModel:'private-model',liveModel:'private-live-model',cap:24,interval:15}
function client(tv=false) {
  return {tv,packets:[],errors:[],send(packet){this.packets.push(structuredClone(packet))},error(message){this.errors.push(message)},close(){},
    get state(){return this.packets.findLast(packet=>packet.type==='state')?.state}}
}
async function fixture(t) {
  const saveDir=mkdtempSync(join(tmpdir(),'bridge-archive-'))
  let time=0
  const rooms=new Set()
  async function close(room) {
    if (rooms.delete(room)) await room.close()
  }
  t.after(async()=>{
    try { for (const room of rooms) await close(room) }
    finally { rmSync(saveDir,{recursive:true,force:true}) }
  })
  async function open() {
    const room=new Room({...config,saveDir,saveClock:()=>time},invite)
    rooms.add(room)
    const admin=client(),helm=client(),weapons=client(),comms=client(),tv=client(true),visitor=client()
    room.attach(tv)
    room.attach(visitor)
    for (const [c,name,role] of [[admin,'Captain Quinn','captain'],[helm,'Ensign Vega','helm'],[weapons,'Lt. Aki','weapons'],[comms,'Lt. Rana','comms']]) {
      room.attach(c)
      await room.receive(c,{type:'join',code:invite.code,name,role})
      assert.ok(c.member)
    }
    return {room,admin,helm,weapons,comms,tv,visitor}
  }
  return {open,close,crash(room){if (rooms.delete(room)) room.archive.close()},setTime(ms){time=ms},advance(ms){time+=ms},saveDir}
}
async function start(room,admin,scenario='tutorial') {
  await room.receive(admin,{type:'settings',patch:{voice:false}})
  await room.receive(admin,{type:'select',id:scenario,mode:'scripted'})
  await room.receive(admin,{type:'start'})
  assert.equal(room.status,'running')
  assert.ok(room.archive.active)
  return room.archive.active
}
function engineState(engine) {
  const {state,story,projectiles,eventId,hailId,markId,lastPlayerHit,npcs}=engine
  return structuredClone({state,story,projectiles,eventId,hailId,markId,lastPlayerHit,npcs:[...npcs]})
}
function assertFrame(archive,id,at,expected,cursor) {
  const read=archive.read(id,at,cursor)
  const fields=Object.fromEntries(Object.keys(expected).map(key=>[key,read.frame[key]]))
  assert.deepEqual(fields,expected,`checkpoint at ${at}ms`)
  return read
}
function journal(archive,id) {
  const events=[]
  for (let offset=0;;offset+=50) {
    const page=archive.journal(id,offset)
    events.push(...page.items)
    if (!page.more) return events
    assert.equal(page.items.length,50)
  }
}

test('the editor pages through the whole archive and searches past 200 captains without leaking to crew',async t=>{
  const f=await fixture(t)
  const {room,admin,helm}=await f.open()
  await start(room,admin,'dawn')
  const ids=new Set()
  for(let i=1;i<=213;i++){
    const npc=generateNPC({seed:i,species:i%2?'osari':'human'})
    npc.name=i===1?'Ash of the Shore':`Officer ${i}`
    room.archive.remember(npc,{ship:'test',vessel:'Survey',faction:'Explorers',relation:'neutral'})
    ids.add(npcKey(npc))
  }
  const read=async(search,offset)=>{
    await room.receive(admin,{type:'cast',search,offset})
    return admin.packets.findLast(p=>p.type==='cast')
  }
  const first=await read()
  assert.ok(first.contacts && first.more)
  assert.equal(first.roster.length,40)
  for(let page=first;;page=await read('',page.offset+40)){
    for(const npc of page.roster)assert.equal(ids.delete(npcKey(npc)),true)
    if(!page.more)break
  }
  assert.equal(ids.size,0)
  const ash=await read('ASH OF THE SHORE',0)
  assert.equal(ash.roster.length,1)
  assert.equal(ash.roster[0].seed,1)
  assert.equal(ash.more,false)
  assert.ok((await read('human',0)).roster.every(npc=>npc.species==='human'))
  assert.equal((await read('%',0)).roster.length,0)
  await room.receive(helm,{type:'cast',search:'Shore'})
  assert.match(helm.errors.at(-1),/admin access/i)
  assert.ok(!helm.packets.some(p=>p.type==='cast'))
})

test('the journal marks seat changes, disconnects, reconnects and pauses without retaining join tokens',async t=>{
  const f=await fixture(t)
  const {room,admin,helm,visitor}=await f.open()
  const id=await start(room,admin,'dawn')
  const token=helm.member.token
  await room.receive(helm,{type:'role',role:'science'})
  f.advance(100)
  room.detach(helm)
  f.advance(100)
  await room.receive(visitor,{type:'restore',token})
  await room.receive(admin,{type:'pause'})
  f.advance(9500)
  await room.receive(admin,{type:'resume'})
  await room.receive(admin,{type:'lobby'})
  const events=journal(room.archive,id).map(r=>r.event)
  assert.ok(!JSON.stringify(events).includes(token))
  const crew=events.filter(e=>e.type==='crew').map(e=>e.crew.find(p=>p.name==='Ensign Vega'))
  assert.deepEqual(crew.map(p=>[p.role,p.connected]),[
    ['helm',true],['science',true],['science',false],['science',true]
  ])
  assert.deepEqual(events.filter(e=>e.type==='control').map(e=>e.status),['paused','running'])
})

test('a line can move to the screen and back without restarting it or duplicating the archived sound',async t=>{
  const f=await fixture(t)
  const {room,admin,comms,tv}=await f.open()
  const id=await start(room,admin,'dawn')
  await room.receive(admin,{type:'settings',patch:{voice:true}})
  const screen=enabled=>room.receive(comms,{type:'screen',enabled})
  const clips=c=>c.packets.filter(p=>p.type==='clip')
  await screen(false)
  const first=clips(comms)[0]
  assert.equal(first.url,'/assets/voice/sela.mp3')
  assert.ok(first.playId)
  f.advance(1300)
  room.tick(1.3)
  await screen(true)
  assert.ok(comms.packets.some(p=>p.type==='silence'))
  assert.ok(Math.abs(clips(tv)[0].offset-1.3)<1e-6)
  assert.equal(clips(tv)[0].url,first.url)
  await room.receive(comms,{type:'clipEnd',playId:first.playId})
  await room.receive(tv,{type:'clipEnd',playId:'stale'})
  f.advance(2200)
  room.tick(2.2)
  await screen(false)
  assert.ok(Math.abs(clips(comms)[1].offset-3.5)<1e-6)
  assert.equal(clips(comms)[1].playId,first.playId)
  f.advance(8500)
  room.tick(8.5)
  await room.receive(comms,{type:'clipEnd',playId:first.playId})
  await screen(true)
  assert.equal(clips(tv).length,1)
  assert.deepEqual(room.archive.media(id,-1,12000).map(r=>r.kind),['clip'])
})

test('burst audio can be handed off and sought mid-syllable without replaying unheard buffers',async t=>{
  const f=await fixture(t)
  const {room,admin,comms,tv}=await f.open()
  const id=await start(room,admin,'dawn')
  const screen=enabled=>room.receive(comms,{type:'screen',enabled})
  const samples=client=>client.packets.filter(p=>p.type==='pcm').map(p=>Buffer.from(p.data,'base64'))
  await screen(false)
  // One provider callback delivers 150 ms. The hardware plays it in order.
  const chunks=[Buffer.alloc(2400,11),Buffer.concat([Buffer.alloc(1200,22),Buffer.alloc(1200,23)]),Buffer.alloc(2400,33)]
  for (const chunk of chunks) room.play({type:'pcm',data:chunk.toString('base64')})
  assert.deepEqual(samples(comms),chunks)
  const media=()=>room.archive.media(id,-1,1000).filter(r=>r.track==='character')
  assert.deepEqual(media().map(r=>r.at),[0,50,100])
  f.advance(75)
  await screen(true)
  assert.deepEqual(samples(tv),[chunks[1].subarray(1200),chunks[2]])
  const live=room.archive.activeMedia(id,75)
  assert.equal(live.length,1)
  const packet=room.archive.playback(live[0],(75-live[0].at)/1000)
  assert.deepEqual(Buffer.from(packet.data,'base64'),chunks[1].subarray(1200))
  f.advance(10)
  await screen(false)
  assert.deepEqual(samples(comms).slice(3),[chunks[1].subarray(1680),chunks[2]])
  room.stopPlayback()
  assert.deepEqual(media().map(r=>[r.at,r.kind]),[[0,'pcm'],[50,'pcm'],[85,'silence']])
  assert.equal(room.archive.activeMedia(id,105).length,0)
  // The original, interrupted take remains accounted for in the archive.
  const all=room.archive.query("SELECT data FROM media WHERE session=? AND track='character' AND data IS NOT NULL ORDER BY seq").all(id)
  assert.deepEqual(all.map(r=>Buffer.from(r.data)),chunks)
  f.advance(5)
  room.play({type:'pcm',data:chunks[0].toString('base64')})
  assert.equal(media().at(-1).at,90)
  assert.equal(room.archive.activeMedia(id,105).length,1)
})

test('replay schedules between frames and pause resumes inside each active audio buffer',async t=>{
  const f=await fixture(t)
  const {room,admin,tv}=await f.open()
  const id=await start(room,admin)
  const pcm=Buffer.alloc(4800)
  for(let i=0;i<2400;i++) pcm.writeInt16LE(i,i*2)
  room.archive.audio('crew','pcm',pcm,'Crew')
  f.setTime(20)
  room.archive.audio('room','pcm',pcm,'Bridge')
  f.setTime(500)
  room.tick(.5)
  await room.receive(admin,{type:'lobby'})
  await room.receive(admin,{type:'replay',id,at:0})
  const heard=()=>tv.packets.filter(p=>p.type==='recorded')
  assert.equal(heard().length,1)
  // The room packet is due before the next 125 ms state update.
  await new Promise(resolve=>setTimeout(resolve,42))
  assert.deepEqual(heard().map(p=>p.track),['crew','room'])
  f.advance(50)
  await room.receive(admin,{type:'pause'})
  assert.equal(room.replay.cursor.at,50)
  f.advance(1000)
  await room.receive(admin,{type:'pause'})
  assert.equal(room.replay.cursor.at,50)
  await room.receive(admin,{type:'resume'})
  assert.deepEqual(heard().slice(2).map(p=>Buffer.from(p.data,'base64').readInt16LE()),[1200,720])
  f.advance(25)
  room.tick(.125,1575)
  assert.equal(room.replay.cursor.at,75)
  await room.receive(admin,{type:'seek',at:0})
  await room.receive(admin,{type:'lobby'})
  const count=heard().length
  await new Promise(resolve=>setTimeout(resolve,42))
  assert.equal(heard().length,count)
})

test('frame edits faithfully retain non-JSON values, growing arrays and deleted keys',()=>{
  const before={a:[{time:0,value:1},{time:1,value:2}],nested:{departed:true,still:null},npcs:[['id',{lastHit:-Infinity}]]}
  const after={a:[{time:1,value:2},{time:2,value:3},{time:3,value:4}],nested:{still:undefined,newValue:Infinity},npcs:[]}
  const clone=structuredClone(before)
  assert.deepEqual(applyDifferences(clone,differences(before,after)),after)
  assert.equal(Object.hasOwn(clone.nested,'still'),true)
  assert.equal(Object.hasOwn(clone.nested,'departed'),false)
  const shifted={a:[{time:2,value:3},{time:3,value:4},{time:4,value:5}],nested:{newValue:-0},npcs:[['new',{lastHit:NaN}]]}
  assert.deepEqual(applyDifferences(structuredClone(after),differences(after,shifted)),shifted)
})

test('permanent session reopens with exact keyframes, deltas, hidden runtime and reversible seek',async t=>{
  const f=await fixture(t)
  const {room,admin,helm,weapons,comms}=await f.open()
  const id=await start(room,admin)
  assert.equal(room.archive.list().items.length,0)
  const first=engineState(room.engine)
  const npc=generateNPC({seed:3123,species:'human',sex:'female'})
  npc.name='Captain Test'
  f.setTime(100)
  await room.receive(admin,{type:'posting',npc})
  const contact=room.engine.state.objects.find(o=>o.npc?.seed===npc.seed)
  assert.ok(contact)
  await room.receive(comms,{type:'hail',id:contact.id})
  await room.receive(weapons,{type:'target',id:contact.id})
  await room.receive(weapons,{type:'fire',weapon:'torpedo'})
  assert.equal(room.engine.projectiles.length,1)
  room.engine.story.testContinuity={pending:undefined,danger:Infinity,decision:'keep the corridor open'}
  room.director.remaining=17
  room.director.cursor=3
  room.director.nextGM=12
  room.director.nextShip=8
  room.director.cooldown=9
  room.director.declined.add(contact.id)
  room.speechCount=4
  room.sync()
  const mid=engineState(room.engine)
  const director=structuredClone({remaining:17,cursor:3,nextGM:12,nextShip:8,cooldown:9,declined:[contact.id]})
  f.setTime(300)
  await room.receive(helm,{type:'navigate',id:contact.id})
  room.tick(.2)
  const beforeRemoval=engineState(room.engine)
  assert.equal(room.engine.state.player.destination,contact.id)
  f.setTime(5000)
  room.tick(.1)
  const key=engineState(room.engine)
  f.setTime(5200)
  room.engine.removeObject(contact.id)
  room.sync()
  const removed=engineState(room.engine)
  assert.equal(room.engine.state.target,null)
  assert.equal(room.engine.state.hail,null)
  assert.equal(room.engine.state.player.destination,null)
  assert.equal(room.engine.npcs.has(contact.id),false)
  f.setTime(5500)
  room.tick(.3)
  const last=engineState(room.engine)
  await f.close(room)

  const reopened=await f.open(), archive=reopened.room.archive
  assert.ok(readFileSync(join(f.saveDir,'campaign.sqlite')).length>0)
  assert.equal(archive.session(id).duration,5500)
  assert.equal(archive.session(id).status,'suspended')
  assert.equal(archive.list().items[0].id,id)
  const frameKinds=archive.db.prepare('SELECT DISTINCT base FROM frames WHERE session=? ORDER BY base').all(id).map(row=>row.base)
  assert.deepEqual(frameKinds,[0,1])
  let cursor=assertFrame(archive,id,0,first)
  cursor=assertFrame(archive,id,99,first,cursor)
  cursor=assertFrame(archive,id,100,mid,cursor)
  for (const [name,value] of Object.entries(director)) assert.deepEqual(cursor.frame.director[name],value)
  assert.equal(cursor.frame.speechCount,4)
  cursor=assertFrame(archive,id,299,mid,cursor)
  cursor=assertFrame(archive,id,300,beforeRemoval,cursor)
  cursor=assertFrame(archive,id,5000,key,cursor)
  cursor=assertFrame(archive,id,5200,removed,cursor)
  cursor=assertFrame(archive,id,5500,last,cursor)
  assertFrame(archive,id,100,mid,cursor)
  const entries=journal(archive,id)
  const fire=entries.find(e=>e.event.type==='action' && e.event.action.type==='fire')
  assert.equal(fire.event.operator,'Lt. Aki')
  assert.ok(entries.some(e=>e.event.type==='remove' && e.event.id===contact.id))
  assert.equal(archive.encounters(npcKey(npc))[0].fate,'departed')

  await reopened.room.receive(reopened.tv,{type:'replay',id,at:100})
  assert.deepEqual(engineState(reopened.room.engine),mid)
  await reopened.room.receive(reopened.tv,{type:'seek',at:5200})
  assert.deepEqual(engineState(reopened.room.engine),removed)
  await reopened.room.receive(reopened.admin,{type:'seek',at:0})
  assert.deepEqual(engineState(reopened.room.engine),first)
  reopened.room.tick(.3)
  assert.deepEqual(engineState(reopened.room.engine),beforeRemoval)
})

test('continuing from a historical checkpoint restores an unfinished scene and protects the original ending',async t=>{
  const f=await fixture(t)
  const {room,admin,weapons,comms}=await f.open()
  const original=await start(room,admin)
  const npc=generateNPC({seed:7731,species:'osari',sex:'male'})
  f.setTime(100)
  await room.receive(admin,{type:'posting',npc})
  const target=room.engine.state.objects.find(o=>o.npc?.seed===npc.seed).id
  await room.receive(comms,{type:'hail',id:target})
  await room.receive(weapons,{type:'target',id:target})
  await room.receive(weapons,{type:'fire',weapon:'torpedo'})
  room.engine.addLine(target,npc.name,'The old promise still matters.')
  room.engine.story.truce={accepted:true}
  await room.receive(admin,{type:'settings',patch:{frame:false,rigged:false,quality:'low',projectionStyle:'converge',
    performanceHud:true,hudPosition:'bottom-right',frameLimit:'60',resolution:'900',antialias:'off',renderScale:80,fsrPreset:'ultra',fsrSharpness:40}})
  room.director.remaining=15
  room.director.declined.add(target)
  room.sync()
  const checkpoint=engineState(room.engine)
  assert.equal(checkpoint.projectiles.length,1)
  f.setTime(1400)
  room.engine.damage(target,1000,'player','beam')
  room.engine.setOutcome({title:'Original defeat',text:'The diplomatic option was lost.',success:false})
  room.tick(.01)
  assert.equal(room.archive.session(original).status,'completed')
  const oldEnding=room.archive.read(original,1400).frame.state.outcome
  const oldJournal=journal(room.archive,original)
  await f.close(room)

  const next=await f.open()
  await next.room.receive(next.admin,{type:'continue',id:original,at:1400})
  assert.equal(next.room.status,'lobby')
  assert.match(next.admin.errors.at(-1),/earlier point/)
  await next.room.receive(next.admin,{type:'replay',id:original,at:100})
  assert.equal(next.room.replay.summary.id,original)
  await next.room.receive(next.admin,{type:'continue',id:original,at:100})
  assert.equal(next.room.replay,null)
  assert.equal(next.room.status,'paused')
  assert.deepEqual(engineState(next.room.engine),checkpoint)
  assert.equal(next.room.director.remaining,15)
  assert.equal(next.room.settings.frame,false)
  assert.equal(next.room.settings.rigged,false)
  assert.equal(next.room.settings.quality,'low')
  for (const key of ['performanceHud','hudPosition','frameLimit','resolution','antialias','renderScale','fsrPreset','fsrSharpness'])
    assert.equal(next.room.settings[key],room.settings[key],key)
  assert.equal(next.room.settings.projectionStyle,'converge')
  next.room.configure({projectionStyle:'toString'})
  assert.equal(next.room.settings.projectionStyle,'converge')
  assert.ok(next.room.director.declined.has(target))
  assert.ok(next.room.engine.history.some(event=>event.text==='The old promise still matters.'))
  const past=next.room.archive.encounters(npcKey(npc))
  assert.ok(!past.some(encounter=>encounter.fate==='lost' || encounter.moments.some(moment=>moment?.damage===1000)))
  assert.ok(!next.room.archive.brief().past.some(report=>report.outcome?.title==='Original defeat'))
  const branch=next.room.archive.active
  assert.notEqual(branch,original)
  await next.room.receive(next.admin,{type:'resume'})
  f.advance(1000)
  next.room.tick(1)
  assert.equal(next.room.engine.projectiles.length,0)
  assert.ok(next.room.engine.getObject(target))
  assert.ok(next.room.engine.history.some(event=>event.type==='damage' && event.id===target && event.weapon==='torpedo'))
  next.room.engine.setOutcome({title:'New outcome',text:'The ship endured.',success:true})
  f.advance(100)
  next.room.tick(.1)
  const branchRecord=next.room.archive.session(branch)
  assert.equal(branchRecord.parent,original)
  assert.equal(branchRecord.parent_at,100)
  assert.equal(branchRecord.report.outcome.success,true)
  assert.deepEqual(next.room.archive.read(original,1400).frame.state.outcome,oldEnding)
  assert.deepEqual(journal(next.room.archive,original),oldJournal)
  assert.ok(!journal(next.room.archive,branch).some(entry=>entry.event.type==='destroy' && entry.event.id===target))
  assert.ok(journal(next.room.archive,branch).some(entry=>entry.event.type==='damage' && entry.event.weapon==='torpedo'))
  assert.equal(next.room.archive.list().items.length,2)
  await f.close(next.room)
  const future=await f.open()
  await start(future.room,future.admin)
  const reports=future.room.archive.brief().past
  assert.ok(reports.some(report=>report.outcome?.title==='New outcome'))
  assert.ok(!reports.some(report=>report.outcome?.title==='Original defeat'))
  assert.ok(future.room.archive.session(original))
  assert.ok(!future.room.archive.encounters(npcKey(npc)).some(encounter=>encounter.fate==='lost'))
})


test('a continuation preserves an active thruster burst, docking offsets and partial resupply timers',async t=>{
  const f=await fixture(t)
  const {room,admin,helm,weapons,comms}=await f.open()
  const id=await start(room,admin)
  const initialDock=structuredClone({offset:room.engine.dockOffset,resupply:room.engine.resupply})
  f.setTime(100)
  await room.receive(helm,{type:'strafe',direction:1})
  f.setTime(300)
  room.tick(.2)
  const burstAt=300, burst=structuredClone(room.engine.burst)
  assert.ok(burst.left>0 && burst.left<.7)
  f.setTime(900)
  room.tick(.6)
  const afterBurst=engineState(room.engine)
  assert.equal(room.engine.burst,null)
  await room.receive(weapons,{type:'target',id:'academy'})
  await room.receive(weapons,{type:'fire',weapon:'torpedo'})
  await room.receive(comms,{type:'probe',x:10,y:10})
  await room.receive(helm,{type:'navigate',id:'academy'})
  f.advance(20000)
  room.tick(20)
  await room.receive(helm,{type:'dock',id:'academy'})
  assert.equal(room.engine.state.player.docked,'academy')
  f.advance(14000)
  room.tick(14)
  const dockedAt=34900, dock=structuredClone(room.engine.dockOffset), resupply=room.engine.resupply
  assert.ok(resupply>13 && resupply<15)
  assert.equal(room.engine.state.player.torpedoes,9)
  assert.equal(room.engine.state.player.probes,3)
  f.advance(1500)
  room.tick(1.5)
  const dockedState=engineState(room.engine), suppliedTimer=room.engine.resupply
  assert.equal(dockedState.state.player.torpedoes,10)
  assert.equal(dockedState.state.player.probes,4)
  await f.close(room)

  const next=await f.open()
  await next.room.receive(next.admin,{type:'replay',id,at:dockedAt})
  assert.deepEqual(next.room.engine.dockOffset,dock)
  assert.equal(next.room.engine.resupply,resupply)
  await next.room.receive(next.admin,{type:'seek',at:burstAt})
  assert.deepEqual(next.room.engine.burst,burst)
  assert.deepEqual({offset:next.room.engine.dockOffset,resupply:next.room.engine.resupply},initialDock)
  await next.room.receive(next.admin,{type:'seek',at:0})
  assert.ok(!next.room.engine.burst)
  await next.room.receive(next.admin,{type:'continue',id,at:burstAt})
  assert.deepEqual(next.room.engine.burst,burst)
  await next.room.receive(next.admin,{type:'resume'})
  f.advance(600)
  next.room.tick(.6)
  assert.deepEqual(engineState(next.room.engine),afterBurst)
  await next.room.receive(next.admin,{type:'lobby'})
  await next.room.receive(next.admin,{type:'continue',id,at:dockedAt})
  assert.deepEqual(next.room.engine.dockOffset,dock)
  assert.equal(next.room.engine.resupply,resupply)
  await next.room.receive(next.admin,{type:'resume'})
  f.advance(1500)
  next.room.tick(1.5)
  assert.deepEqual(engineState(next.room.engine),dockedState)
  assert.equal(next.room.engine.resupply,suppliedTimer)
})

test('the last committed checkpoint remains available after a host stops without finalizing its active session',async t=>{
  const f=await fixture(t)
  const {room,admin,helm}=await f.open()
  const id=await start(room,admin)
  f.setTime(100)
  await room.receive(helm,{type:'throttle',value:50})
  f.setTime(5000)
  room.tick(4.9)
  const checkpoint=engineState(room.engine)
  f.setTime(5010)
  room.engine.log('Pending action')
  room.archive.audio('crew','pcm',Buffer.alloc(2400))
  f.crash(room)
  const next=await f.open()
  assert.ok(next.room.archive.list().items.some(item=>item.id===id))
  assert.ok(!journal(next.room.archive,id).some(e=>e.event.text==='Pending action'))
  assert.deepEqual(next.room.archive.media(id,5000,5500),[])
  assertFrame(next.room.archive,id,5000,checkpoint)
  await next.room.receive(next.admin,{type:'continue',id,at:5000})
  assert.equal(next.room.status,'paused')
  assert.deepEqual(engineState(next.room.engine),checkpoint)
  assert.notEqual(next.room.archive.active,id)
})

test('a failed write rolls back the whole tick, warns the crew and preserves the playable last frame',async t=>{
  const f=await fixture(t)
  const {room,admin,tv,comms}=await f.open()
  const id=await start(room,admin)
  f.setTime(1000)
  room.tick(1)
  const checkpoint=engineState(room.engine)
  const warning=t.mock.method(console,'error',()=>{})
  room.archive.db.exec("CREATE TEMP TRIGGER no_space BEFORE INSERT ON frames BEGIN SELECT RAISE(ABORT, 'disk full'); END")
  f.setTime(2000)
  await room.receive(tv,{type:'roomMic',enabled:true})
  room.engine.log('Should never be committed')
  room.archive.audio('crew','pcm',Buffer.alloc(2400))
  room.tick(1)
  assert.equal(warning.mock.callCount(),1)
  assert.equal(room.archive.active,null)
  for (const c of [admin,tv,comms]) {
    assert.match(c.state.storageWarning,/Recording stopped/)
    assert.equal(c.state.recording,false)
    assert.equal(c.state.roomMic,false)
  }
  room.tick(1)
  assert.ok(Math.abs(room.engine.state.time-3)<1e-9)
  await f.close(room)
  const reopened=await f.open()
  const archive=reopened.room.archive
  assert.equal(archive.session(id).duration,1000)
  assertFrame(archive,id,1000,checkpoint)
  assert.ok(!journal(archive,id).some(row=>row.event.text==='Should never be committed'))
  assert.deepEqual(archive.media(id,-1,2200),[])
})

test('scrubbing a paused call recovers its speech pose, then clears it when the line ends',async t=>{
  const f=await fixture(t)
  const {room,admin,tv}=await f.open()
  const id=await start(room,admin)
  room.engine.setHail('academy',{onScreen:true})
  const {session}=room.engine.state.hail
  room.play({type:'clip',url:'/assets/voice/flint-hail.mp3'})
  const shape=[5,62,13,222]
  await room.receive(tv,{type:'envelope',session,level:193,shape})
  f.setTime(100)
  room.tick(.1)
  room.stopPlayback()
  f.setTime(200)
  room.tick(.1)
  await room.receive(admin,{type:'lobby'})
  await room.receive(admin,{type:'replay',id})
  await room.receive(admin,{type:'pause'})
  await room.receive(admin,{type:'seek',at:100})
  const first=tv.state.replay
  assert.deepEqual(first.vocalPose,{session,time:0,level:193,shape})
  await room.receive(admin,{type:'seek',at:200})
  assert.equal(tv.state.replay.vocalPose,null)
  assert.ok(tv.state.replay.revision>first.revision)
})

test('journals survive bounded runtime history and log eviction over a long recorded session',async t=>{
  const f=await fixture(t)
  const {room,admin}=await f.open()
  const id=await start(room,admin)
  for (let i=0;i<555;i++) {
    f.advance(1000)
    room.engine.tick(.1)
    room.engine.log(`Archive event ${i}`)
    room.archive.capture(room)
  }
  assert.equal(room.engine.history.length,500)
  assert.equal(room.engine.state.log.length,80)
  assert.ok(!room.engine.history.some(event=>event.text==='Archive event 0'))
  await f.close(room)
  const next=await f.open(), archive=next.room.archive
  assert.equal(archive.session(id).duration,555000)
  const events=journal(archive,id).filter(entry=>entry.event.text?.startsWith('Archive event '))
  assert.equal(events.length,555)
  for (const [i,entry] of events.entries()) {
    assert.equal(entry.event.text,`Archive event ${i}`)
    assert.equal(entry.at,(i+1)*1000)
  }
  const early=archive.read(id,1000)
  assert.equal(early.frame.state.log.at(-1).text,'Archive event 0')
  const late=archive.read(id,555000,early)
  assert.equal(late.frame.state.log.at(-1).text,'Archive event 554')
  assert.notEqual(late.frame.state.time,1)
  assert.equal(archive.read(id,1000,late).frame.state.log.at(-1).text,'Archive event 0')
  const query={type:'shipLog',requestId:5,category:'ship',query:'Archive event 1'}
  await next.room.receive(next.admin,{type:'replay',id,at:555000})
  await next.room.receive(next.admin,{type:'seek',at:555000})
  await next.room.receive(next.admin,query)
  const entries=next.admin.packets.findLast(packet=>packet.type==='shipLog')
  assert.equal(entries.entries.at(-1).text,'Archive event 199')
  assert.ok(entries.hasMore)
  await next.room.receive(next.admin,{type:'seek',at:1000})
  await next.room.receive(next.admin,{...query,requestId:6})
  assert.deepEqual(next.admin.packets.findLast(packet=>packet.requestId===6).entries,[])
})

test('a GM-created captain keeps their design and specific recorded consequences across a restart and fresh mission',async t=>{
  const f=await fixture(t)
  const {room,admin}=await f.open()
  const original=await start(room,admin)
  f.setTime(100)
  const tools=toolsFor(room.engine,null,()=>true)
  const placed=await tools.place.execute({id:'surveyor',name:'Survey Rendezvous',kind:'ship',model:'patrol',faction:'Independent',relation:'neutral',
    x:23,y:0,hull:72,shields:38,aggression:0,description:'A testing vessel.',persona:'Remembers promises.',goal:'Keep the route open.'})
  assert.equal(placed.ok,true)
  const vessel=room.engine.getObject(placed.id)
  assert.ok(vessel.npc)
  const design=structuredClone(vessel.npc)
  const key=npcKey(design)
  assert.equal(placed.key,key)
  assert.equal(room.engine.applyAI({type:'relation',id:vessel.id,relation:'hostile'}).ok,true)
  room.engine.setHail(vessel.id,{onScreen:true})
  room.engine.addLine(vessel.id,design.name,'I will remember the attack.')
  room.engine.addLine(vessel.id,'USS Epsilon','We will reconcile.')
  room.engine.damage(vessel.id,8,'player','beam')
  room.engine.setOutcome({title:'First voyage',text:'A strained truce.',success:true})
  f.setTime(200)
  room.tick(.1)
  await f.close(room)

  const next=await f.open()
  await start(next.room,next.admin)
  await next.room.receive(next.helm,{type:'cast'})
  assert.match(next.helm.errors.at(-1),/admin access/i)
  await next.room.receive(next.visitor,{type:'posting',npc:design})
  assert.match(next.visitor.errors.at(-1),/admin access/i)
  await next.room.receive(next.tv,{type:'cast'})
  assert.ok(next.tv.packets.findLast(packet=>packet.type==='cast').roster.some(npc=>npcKey(npc)===key))
  const gm=toolsFor(next.room.engine,null,()=>true)
  const result=await gm.findCaptain.execute({query:key})
  assert.equal(result[0].name,design.name)
  assert.deepEqual(next.room.archive.recall(key),design)
  const prior=result[0].encounters.find(encounter=>encounter.vessel==='Survey Rendezvous')
  assert.equal(prior.relation,'hostile')
  assert.equal(prior.fate,'last seen')
  assert.ok(prior.moments.some(moment=>moment.text==='I will remember the attack.'))
  assert.ok(prior.moments.some(moment=>moment.text==='We will reconcile.'))
  assert.ok(prior.moments.some(moment=>moment.by==='USS Epsilon' && moment.weapon==='beam' && moment.damage===8))
  const newPosting=await gm.place.execute({id:'carryover',name:'New Vessel',kind:'ship',model:'patrol',faction:'Independent',relation:'neutral',
    x:30,y:0,hull:72,shields:38,aggression:0,description:'A second testing vessel.',persona:'A traveler.',goal:'Keep watch.'})
  assert.equal(newPosting.ok,true)
  const returning=await gm.cast.execute({id:newPosting.id,rosterKey:key})
  assert.equal(returning.ok,true)
  const object=next.room.engine.getObject(newPosting.id)
  assert.deepEqual(object.npc,design)
  assert.equal(object.voice,design.voice)
  assert.deepEqual(contextFor(next.room.engine,newPosting.id).self.previousEncounters,result[0].encounters)
  assert.ok(contextFor(next.room.engine).campaign.past.some(report=>report.outcome?.title==='First voyage'))
  assert.ok(next.room.archive.session(original))
  assert.equal(next.room.engine.applyAI({type:'relation',id:object.id,relation:'hostile'}).ok,true)
  next.room.engine.damage(object.id,1000,'player','beam')
  next.room.sync()
  f.advance(100)
  await next.room.receive(next.admin,{type:'lobby'})
  assert.equal(next.room.archive.encounters(key).find(entry=>entry.vessel==='New Vessel').fate,'lost')
  const replaced=next.room.archive.encounters(newPosting.key).find(entry=>entry.vessel==='New Vessel')
  assert.notEqual(replaced.fate,'lost')
  assert.equal(replaced.relation,'neutral')
  assert.ok(!replaced.moments.some(moment=>moment?.damage===1000))
})

test('player, bridge, character PCM and voice clips are saved and replayed through authorized clients',async t=>{
  const f=await fixture(t)
  const {room,admin,helm,comms,tv,visitor}=await f.open()
  const id=await start(room,admin)
  const crewAudio=Buffer.alloc(2400,7),roomAudio=Buffer.alloc(2400,9),npcAudio=Buffer.alloc(2400,11)
  const laterCrewAudio=Buffer.concat([Buffer.alloc(1200,17),Buffer.alloc(1200,18)])
  const laterNpcAudio=Buffer.concat([Buffer.alloc(1200,19),Buffer.alloc(1200,20)])
  const tailAudio=Buffer.alloc(2400,21)
  const dataClip=Buffer.from([1,3,5,7,9])
  const mediaClip='/assets/voice/flint-hail.mp3'
  const mediaAsset=readFileSync(new URL('../client'+mediaClip,import.meta.url))
  const inputs=[]
  room.engine.setHail('academy',{name:'Recorded NPC',onScreen:true})
  const channel=room.engine.state.hail.session
  // Inject the transport seam after setup. No microphone or provider is used.
  room.audioSource=room.microphone=comms
  room.live={ready:true,channel:{session:channel},input:data=>inputs.push(Buffer.from(data)),close(){room.live=null}}
  await room.receive(tv,{type:'roomMic',enabled:true})
  room.inputAudio(visitor,crewAudio)
  room.inputAudio(helm,crewAudio)
  room.inputAudio(comms,Buffer.alloc(3))
  room.inputAudio(comms,Buffer.alloc(12002))
  room.inputAudio(comms,crewAudio)
  room.play({type:'pcm',data:npcAudio.toString('base64')})
  room.inputAudio(tv,Buffer.concat([Buffer.from([1]),roomAudio]))
  assert.deepEqual(inputs,[crewAudio])
  f.setTime(50)
  room.archive.dictation(Buffer.concat([Buffer.alloc(2400,13),Buffer.alloc(2400,15)]),'Lt. Rana')
  f.setTime(100)
  room.inputAudio(comms,laterCrewAudio)
  room.play({type:'pcm',data:laterNpcAudio.toString('base64')})
  f.setTime(200)
  room.play({type:'clip',url:'data:audio/wav;base64,'+dataClip.toString('base64')})
  f.setTime(500)
  room.play({type:'clip',url:mediaClip})
  f.setTime(1000)
  room.stopPlayback()
  f.setTime(1200)
  room.inputAudio(comms,tailAudio)
  room.tick(.1)
  await f.close(room)

  const next=await f.open(), archive=next.room.archive
  const rows=archive.media(id,-1,archive.session(id).duration)
  const pcmTrack=track=>rows.filter(row=>row.track===track && row.kind==='pcm')
  const crew=pcmTrack('crew')
  assert.deepEqual(crew.map(row=>Buffer.from(row.data)),[crewAudio,Buffer.alloc(2400,13),Buffer.alloc(2400,15),laterCrewAudio,tailAudio])
  assert.ok(crew.every(row=>row.speaker==='Lt. Rana' && row.channel===channel))
  assert.deepEqual(pcmTrack('room').map(row=>Buffer.from(row.data)),[roomAudio])
  assert.deepEqual(pcmTrack('character').map(row=>Buffer.from(row.data)),[npcAudio,laterNpcAudio])
  assert.ok(rows.some(row=>row.track==='character' && row.kind==='silence'))
  const dynamic=rows.find(row=>row.kind==='audio/wav'), staticClip=rows.find(row=>row.kind==='clip')
  assert.deepEqual(Buffer.from(archive.playback(dynamic).url.split(',')[1],'base64'),dataClip)
  assert.deepEqual(Buffer.from(archive.playback(staticClip).url.split(',')[1],'base64'),mediaAsset)
  const unauthorized=[next.helm,next.visitor]
  for (const c of unauthorized) {
    for (const action of [{type:'archive'},{type:'journal',id},{type:'replay',id},{type:'continue',id,at:0},{type:'seek',at:0}])
      await next.room.receive(c,action)
    assert.equal(c.errors.filter(message=>/admin access/i.test(message)).length,5)
  }
  await next.room.receive(next.admin,{type:'archive'})
  assert.equal(next.admin.packets.findLast(packet=>packet.type==='archive').items[0].id,id)
  await next.room.receive(next.tv,{type:'replay',id,at:0})
  next.room.tick(.15)
  assert.ok(next.tv.packets.some(packet=>packet.type==='pcm' && packet.data===npcAudio.toString('base64')))
  assert.ok(next.tv.packets.some(packet=>packet.type==='recorded' && packet.track==='crew' && packet.data===crewAudio.toString('base64')))
  assert.ok(next.tv.packets.some(packet=>packet.type==='recorded' && packet.track==='room' && packet.data===roomAudio.toString('base64')))
  assert.ok(unauthorized.every(c=>!c.packets.some(packet=>['recorded','pcm','clip'].includes(packet.type))))
  for (const [at,offset] of [[100,0],[125,1200]]) {
    const since=next.tv.packets.length
    await next.room.receive(next.tv,{type:'seek',at})
    const packets=next.tv.packets.slice(since)
    const character=packets.find(packet=>packet.type==='pcm')
    const player=packets.find(packet=>packet.type==='recorded' && packet.track==='crew')
    assert.ok(character,`character audio at ${at}ms`)
    assert.ok(player,`crew audio at ${at}ms`)
    assert.deepEqual(Buffer.from(character.data,'base64'),laterNpcAudio.subarray(offset))
    assert.deepEqual(Buffer.from(player.data,'base64'),laterCrewAudio.subarray(offset))
    const after=next.tv.packets.length
    next.room.tick(.01)
    assert.ok(!next.tv.packets.slice(after).some(packet=>['pcm','recorded'].includes(packet.type)))
  }
  const afterPCM=next.tv.packets.length
  await next.room.receive(next.tv,{type:'seek',at:150})
  assert.ok(!next.tv.packets.slice(afterPCM).some(packet=>['pcm','recorded'].includes(packet.type)))
  await next.room.receive(next.tv,{type:'seek',at:750})
  const seekClip=next.tv.packets.findLast(packet=>packet.type==='clip')
  assert.equal(seekClip.offset,.25)
  assert.deepEqual(Buffer.from(seekClip.url.split(',')[1],'base64'),mediaAsset)
  const clipCount=next.tv.packets.filter(packet=>packet.type==='clip').length
  await next.room.receive(next.tv,{type:'seek',at:1100})
  assert.equal(next.tv.packets.filter(packet=>packet.type==='clip').length,clipCount)
  const initialNpcCount=()=>next.tv.packets.filter(packet=>packet.type==='pcm' && packet.data===npcAudio.toString('base64')).length
  const count=initialNpcCount()
  await next.room.receive(next.admin,{type:'seek',at:0})
  next.room.tick(.15)
  assert.equal(initialNpcCount(),count+1)
  await next.room.receive(next.admin,{type:'pause'})
  await next.room.receive(next.admin,{type:'seek',at:0})
  assert.equal(initialNpcCount(),count+1)
  await next.room.receive(next.admin,{type:'resume'})
  next.room.tick(.15)
  assert.equal(initialNpcCount(),count+2)
  await next.room.receive(next.helm,{type:'course',heading:75})
  assert.match(next.helm.errors.at(-1),/recording/i)
  await next.room.receive(next.tv,{type:'seek',at:archive.session(id).duration-100})
  const tailStart=next.tv.packets.length
  next.room.tick(.2)
  assert.equal(next.room.status,'paused')
  const tail=next.tv.packets.slice(tailStart)
  const final=tail.findIndex(packet=>packet.type==='recorded' && packet.data===tailAudio.toString('base64'))
  assert.ok(final>=0)
  assert.ok(!tail.slice(final+1).some(packet=>packet.type==='mixStop'))
})

test('archive omits invitation, credentials, session tokens and private co-GM conversation',async t=>{
  const f=await fixture(t)
  const {room,admin,helm,visitor}=await f.open()
  const id=await start(room,admin)
  const privateText='This co-GM draft must stay private.'
  const secrets=[...Object.values(invite),admin.member.token,admin.member.id,helm.member.token,room.settings.model,config.liveModel,privateText,
    'secret-openai-key','secret-router-key','secret-wled-url'].filter(Boolean)
  room.config.liveKey='secret-openai-key'
  room.config.key='secret-router-key'
  room.config.wled='secret-wled-url'
  room.gmChat.append('admin',privateText,room.engine.state.time)
  f.setTime(100)
  room.sync()
  assert.ok(admin.state.gmChat.messages.some(message=>message.text===privateText))
  assert.ok(!JSON.stringify(helm.state).includes(privateText))
  assert.ok(!visitor.state.game)
  await f.close(room)
  const next=await f.open(), archive=next.room.archive
  const frame=archive.read(id,100).frame
  assert.ok(frame.crew.some(crew=>crew.name==='Captain Quinn' && crew.role==='captain'))
  const stored=JSON.stringify([frame,archive.session(id),journal(archive,id),archive.brief()])
  for (const secret of secrets) assert.ok(!stored.includes(secret),`Recording leaked ${secret}`)
})
