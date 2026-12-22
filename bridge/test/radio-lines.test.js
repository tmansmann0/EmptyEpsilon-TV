import test from 'node:test'
import assert from 'node:assert/strict'
import { Room } from '../server/room.js'
import { classicBridge } from '../server/sim/classic-crews.js'

const mission=[{name:'scenario_radio.lua',source:`-- Name: Radio test
-- Description: Two independent bridges.
function init()
  PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Alpha"):setPosition(0,0)
  PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Beta"):setPosition(0,1000)
  SpaceStation():setTemplate("Small Station"):setCallSign("Port"):setPosition(1000,0):setFaction("Human Navy")
    :setCommsScript(""):setCommsFunction(function()
      setCommsMessage("Greetings "..comms_source:getCallSign())
      addCommsReply("Send team",function()
        setCommsMessage("Dock clearance confirmed.")
        addCommsReply("Long instructions",function() setCommsMessage(string.rep("Proceed to the docking bay. ",60).."Done.") end)
        addCommsReply("Crew only",function() end)
      end)
      return true
    end)
end
function update(dt) end
`}]

function client(tv=false) {
  return {tv,packets:[],errors:[],send(p){this.packets.push(structuredClone(p))},error(e){this.errors.push(e)},
    get clips(){return this.packets.filter(p=>p.type==='clip')}}
}

async function fixture(t,settings={ai:true},cap=24,files=mission) {
  const requests=[]
  let now=0
  const room=new Room({saveDir:':memory:',saveClock:()=>now,liveKey:'stub',openAIModel:'stub',
    cap,interval:15,speaker:(routes,voice,text)=>new Promise(resolve=>requests.push({routes,voice,text,resolve}))},{code:'TEST'})
  t.after(()=>room.close())
  const tv=client(true),comms=client(),other=client()
  room.attach(tv)
  for (const [c,name] of [[comms,'First crew'],[other,'Second crew']]) {
    room.attach(c)
    await room.receive(c,{type:'join',name,code:'TEST',role:'comms'})
  }
  room.admin(tv,{type:'select',id:room.library.upload(files)})
  room.admin(tv,{type:'settings',patch:settings})
  room.admin(tv,{type:'start'})
  const {engine}=room
  const alpha=engine.state.player,beta=engine.state.objects.find(o=>o.name==='Beta')
  const port=engine.state.objects.find(o=>o.name==='Port')
  await room.receive(other,{type:'classicBoard',id:beta.id,role:'comms'})
  assert.equal(engine.classicCrewShip(comms.member.id),alpha.id)
  assert.equal(engine.classicCrewShip(other.member.id),beta.id)
  const action=async(c,a)=>{
    const errors=c.errors.length
    await room.receive(c,a)
    assert.equal(c.errors.length,errors,c.errors.at(-1))
  }
  const hail=c=>action(c,{type:'hail',id:port.id})
  const screen=(c,enabled)=>action(c,{type:'screen',enabled})
  const answer=(c,ship)=>action(c,{type:'reply',id:classicBridge(engine,ship).hail.options[0].id})
  const resolve=async request=>{request.resolve('AQI=');await Promise.resolve()}
  return {room,engine,requests,tv,comms,other,alpha,beta,port,action,hail,screen,answer,resolve,
    step(){now+=100;room.tick(.1)}}
}

test('AI-off video is unavailable, and optional casting preserves the original Lua contact and transcript',async t=>{
  const f=await fixture(t,{ai:false})
  const {room,engine,alpha,port,tv,comms,requests}=f
  const snapshot=()=>engine.snapshot(alpha.id).hail
  await f.hail(comms)
  const text=snapshot()
  assert.equal(text.canScreen,false)
  assert.deepEqual(text.lines.map(l=>l.text),['Greetings Alpha'])
  assert.equal(engine.act('comms',{type:'screen',enabled:true},comms.member.id).ok,false)
  assert.deepEqual(snapshot(),text)
  await f.action(tv,{type:'settings',patch:{ai:true}})
  assert.equal(snapshot().canScreen,true)
  assert.equal(snapshot().npc,undefined)
  assert.equal(requests.length,0)
  await f.screen(comms,true)
  const visible=snapshot()
  assert.equal(visible.npc.faction,'navy')
  assert.equal(visible.npc.persona,undefined)
  assert.equal(port.npc,undefined)
  assert.deepEqual(visible.options,text.options)
  assert.deepEqual(visible.lines,text.lines)
  assert.equal(requests.length,1)
  await f.action(tv,{type:'settings',patch:{ai:false}})
  assert.deepEqual(snapshot(),text)
  await f.resolve(requests[0])
  assert.equal(tv.clips.length,0)
  assert.equal(room.settings.ai,false)
  await f.action(tv,{type:'settings',patch:{ai:true}})
  await f.action(comms,{type:'hangup'})
  await f.hail(comms)
  await f.screen(comms,true)
  assert.deepEqual(snapshot().npc,visible.npc)
  assert.equal(room.archive.query('SELECT COUNT(*) n FROM postings WHERE session=? AND ship=?').get(room.archive.active,port.id).n,1)
})

function opening(callback,init='') {
  return [{name:'scenario_opening.lua',source:`-- Name: Opening channel
-- Description: Test the transition from an incoming hail.
function init()
  local p=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Alpha"):setPosition(0,0)
  PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Beta"):setPosition(0,1000)
  local s=SpaceStation():setTemplate("Small Station"):setCallSign("Port"):setPosition(1000,0):setFaction("Human Navy")
    :setCommsScript(""):setCommsFunction(function()
      ${callback}
      return true
    end)
  ${init}
end
function update(dt) end`}]
}

test('a Lua overlay in init uses the same host settings as a crew video request',async t=>{
  const files=opening('',`s:sendCommsMessage(p,"Open the channel now")
    p:commandAnswerCommHail(true)
    p:commandMainScreenOverlay("showcomms")`)
  for (const ai of [false,true]) {
    const {engine,alpha,room,requests}=await fixture(t,{ai},12,files)
    const hail=engine.snapshot(alpha.id).hail
    assert.equal(hail.onScreen,ai)
    assert.equal(hail.canScreen,ai)
    assert.equal(!!hail.npc,ai)
    assert.equal(requests.length,ai?1:0)
    if (ai) {
      assert.equal(requests[0].text,'Open the channel now')
      assert.equal(room.archive.roster().roster.length,1)
    }
  }
})

test('a GM taking a scripted hail keeps its text channel and drops any caller video',async t=>{
  const f=await fixture(t,{ai:true},12,opening('commsSwitchToGM()','s:openCommsTo(p)'))
  const {engine,comms,alpha,requests}=f
  assert.equal(engine.snapshot(alpha.id).hail.canScreen,true)
  await f.screen(comms,true)
  const channel=classicBridge(engine,alpha).hail
  assert.equal(channel.classicChat,'gm')
  assert.equal(channel.npc,undefined)
  assert.equal(channel.onScreen,false)
  assert.equal(engine.snapshot(alpha.id).hail.canScreen,false)
  assert.equal(engine.act('comms',{type:'screen',enabled:true},comms.member.id).ok,false)
  assert.equal(requests.length,0)
})

test('the GM intercept rule also applies to an existing posted portrait',async t=>{
  const f=await fixture(t)
  const {engine,tv,port,comms,alpha,requests}=f
  await f.action(tv,{type:'posting',contactId:port.id,npc:{seed:41}})
  engine.state.classicRules.interceptAllComms=true
  await f.hail(comms)
  assert.equal(engine.snapshot(alpha.id).hail.canScreen,false)
  assert.equal(engine.act('comms',{type:'screen',enabled:true},comms.member.id).ok,false)
  assert.equal(requests.length,0)
  assert.equal(port.npc.seed,41)
})

test('a menu-only opening keeps the crew reply in the transcript and reads just the scripted answer',async t=>{
  const f=await fixture(t,{ai:true},12,opening('addCommsReply("Crew asks",function() setCommsMessage("Port answers") end)'))
  const {engine,comms,alpha,requests}=f
  await f.hail(comms)
  await f.screen(comms,true)
  assert.equal(requests.length,0)
  await f.answer(comms,alpha)
  const channel=classicBridge(engine,alpha)
  assert.deepEqual(channel.hail.lines.map(l=>l.text),['Crew asks','Port answers'])
  assert.deepEqual(channel.log.filter(row=>row.category==='comms').map(row=>row.text),['Crew asks','Port answers'])
  assert.deepEqual(requests.map(r=>r.text),['Port answers'])
})

test('Lua speaks the visible current NPC using the selected host provider and records its actual channel',async t=>{
  const f=await fixture(t)
  const {room,engine,requests,tv,comms,alpha,beta}=f
  await f.hail(comms)
  const channel=()=>classicBridge(engine,alpha).hail
  assert.equal(channel().lines.at(-1).text,'Greetings Alpha')
  await f.screen(comms,false)
  assert.equal(requests.length,0)
  await f.screen(comms,true)
  assert.equal(requests.length,1)
  assert.equal(channel().automatic,true)
  assert.equal(channel().voice,null)
  assert.equal(requests[0].voice,channel().npc.voice)
  assert.equal(requests[0].routes.audioProvider,'openai')
  assert.equal(requests[0].text,'Greetings Alpha')
  await f.resolve(requests[0])
  assert.equal(tv.clips.length,1)
  assert.equal(tv.clips[0].session,channel().session)
  assert.equal(comms.clips.length,0)
  const rows=room.archive.media(room.archive.active,-1,1000)
  assert.equal(rows.at(-1).channel,channel().session)
  assert.equal(rows.at(-1).speaker,'Port')
  await f.action(tv,{type:'envelope',session:channel().session,level:128})
  assert.ok(comms.packets.some(p=>p.type==='envelope'))
  assert.ok(!f.other.packets.some(p=>p.type==='envelope'))
  f.step()
  const frame=room.archive.read(room.archive.active,100).frame
  assert.equal(frame.vocalPose.session,channel().session)
  assert.equal(classicBridge(engine,beta).hail,null)
  await f.answer(comms,alpha)
  assert.equal(requests[1].text,'Dock clearance confirmed.')
  await f.resolve(requests[1])
  assert.equal(tv.clips.length,2)
  await f.action(comms,{type:'reply',id:channel().options.find(o=>o.label==='Crew only').id})
  assert.equal(requests.length,2)
})

test('turning the screen off invalidates a pending take and reopening repeats no audio until new dialogue',async t=>{
  const f=await fixture(t)
  const {room,requests,tv,comms,alpha}=f
  await f.hail(comms)
  await f.screen(comms,true)
  await f.screen(comms,false)
  await f.screen(comms,true)
  await f.resolve(requests[0])
  assert.equal(tv.clips.length,0)
  assert.equal(requests.length,1)
  await f.answer(comms,alpha)
  await f.resolve(requests[1])
  assert.equal(tv.clips.length,1)
  await f.screen(comms,false)
  assert.equal(room.clip,null)
  assert.equal(comms.clips.length,0)
  await f.screen(comms,true)
  assert.equal(requests.length,2)
  await f.action(comms,{type:'hangup'})
  await f.hail(comms)
  await f.screen(comms,true)
  assert.equal(requests.length,3)
  await f.action(comms,{type:'hangup'})
  await f.hail(comms)
  await f.screen(comms,true)
  await f.resolve(requests[2])
  assert.equal(tv.clips.length,1)
  await f.resolve(requests[3])
  assert.equal(tv.clips.length,2)
})

test('secondary bridge dialogue is not heard until it is selected, and switching cancels stale requests',async t=>{
  const f=await fixture(t)
  const {room,requests,tv,comms,other,alpha,beta}=f
  await f.hail(comms)
  await f.screen(comms,true)
  await f.hail(other)
  await f.screen(other,true)
  assert.equal(requests.length,1)
  await f.action(tv,{type:'classicObserve',id:beta.id})
  assert.equal(requests[1].text,'Greetings Beta')
  await f.resolve(requests[0])
  await f.resolve(requests[1])
  assert.equal(tv.clips.length,1)
  const betaSession=classicBridge(f.engine,beta).hail.session
  assert.equal(tv.clips.at(-1).session,betaSession)
  await f.action(tv,{type:'classicObserve',id:alpha.id})
  assert.equal(requests.length,2)
  assert.equal(room.clip,null)
  assert.equal(comms.clips.length,0)
  assert.equal(other.clips.length,0)
})

test('long Lua lines use sequential capped takes and muted calls never contact speech services',async t=>{
  const f=await fixture(t,{ai:true,voice:false},3)
  const {room,engine,requests,tv,comms,alpha}=f
  await f.hail(comms)
  await f.screen(comms,true)
  assert.equal(requests.length,0)
  await f.action(tv,{type:'settings',patch:{voice:true}})
  f.step()
  assert.equal(requests.length,1)
  await f.answer(comms,alpha)
  const channel=classicBridge(engine,alpha).hail
  await f.action(comms,{type:'reply',id:channel.options[0].id})
  assert.equal(requests.length,3)
  const first=requests[2]
  assert.ok(first.text.length<=600)
  await f.resolve(first)
  const clip=tv.clips.at(-1)
  await f.action(tv,{type:'clipEnd',playId:clip.playId})
  assert.equal(requests.length,3,'three provider calls used, additional parts are capped')
  assert.equal(room.speechCount,3)
  await f.resolve(requests[0])
  await f.resolve(requests[1])
  assert.equal(tv.clips.length,1)
})

test('a completed long line advances only on its matching playback completion and preserves every word',async t=>{
  const f=await fixture(t)
  const {engine,tv,comms,alpha,requests}=f
  await f.hail(comms)
  await f.screen(comms,true)
  await f.answer(comms,alpha)
  const channel=classicBridge(engine,alpha).hail
  await f.action(comms,{type:'reply',id:channel.options[0].id})
  for (let index=2;index<5;index++) {
    assert.equal(requests.length,index+1)
    await f.resolve(requests[index])
    const clip=tv.clips.at(-1)
    await f.action(comms,{type:'clipEnd',playId:clip.playId})
    await f.action(tv,{type:'clipEnd',playId:'obsolete'})
    assert.equal(requests.length,index+1)
    await f.action(tv,{type:'clipEnd',playId:clip.playId})
  }
  assert.equal(requests.length,5)
  assert.ok(requests.slice(2).every(r=>r.text.length<=600))
  assert.equal(requests.slice(2).map(r=>r.text).join(' '),classicBridge(engine,alpha).hail.lines.at(-1).text)
})

test('manual NPCs still need AI and voice, while GM and player radio remain private text',async t=>{
  const f=await fixture(t,{ai:false})
  const {room,engine,tv,comms,other,port,alpha,beta,requests}=f
  await f.action(tv,{type:'posting',contactId:port.id,npc:{seed:41}})
  await f.hail(comms)
  await f.screen(comms,true)
  const channel=classicBridge(engine,alpha).hail
  assert.ok(channel.npc)
  assert.equal(channel.automatic,undefined)
  assert.equal(requests.length,0)
  await f.action(tv,{type:'settings',patch:{ai:true}})
  f.step()
  assert.equal(requests.length,1)
  await f.action(tv,{type:'settings',patch:{ai:false}})
  await f.resolve(requests[0])
  assert.equal(tv.clips.length,0)
  assert.ok(classicBridge(engine,alpha).hail.npc,'the manual casting remains')
  await f.action(tv,{type:'settings',patch:{ai:true}})
  await f.action(comms,{type:'hangup'})
  await f.action(tv,{type:'classicChannel',operation:'hail',id:alpha.id,name:'Controller'})
  const gm=classicBridge(engine,alpha).hail
  await f.action(comms,{type:'screen',enabled:false})
  await f.action(tv,{type:'classicChannel',id:alpha.id,operation:'send',session:gm.session,text:'GM private text'})
  await f.action(comms,{type:'classicSend',text:'Crew response'})
  await f.action(comms,{type:'hangup'})
  await f.action(comms,{type:'hail',id:beta.id})
  room.tick(2.1)
  await f.action(other,{type:'screen',enabled:false})
  await f.action(other,{type:'classicSend',text:'Other crew private text'})
  assert.equal(requests.length,1)
  assert.equal(tv.clips.length,0)
})

test('AI-assisted Dawn does not speak an uncast generic contact until the screen is selected',async t=>{
  const requests=[]
  const room=new Room({saveDir:':memory:',liveKey:'stub',openAIModel:'stub',cap:24,interval:15,
    speaker:async(routes,voice,text)=>{requests.push({voice,text});return 'AQI='}},{code:'TEST'})
  t.after(()=>room.close())
  const tv=client(true),comms=client()
  room.attach(tv)
  room.attach(comms)
  await room.receive(comms,{type:'join',name:'Crew',code:'TEST',role:'comms'})
  room.admin(tv,{type:'select',id:'dawn',mode:'assisted'})
  room.admin(tv,{type:'settings',patch:{gm:false,ships:false}})
  room.admin(tv,{type:'start'})
  const {engine}=room
  const contact=engine.addObject({id:'generic-radio',kind:'ship',name:'Courier',model:'cutters',faction:'Human Navy',
    relation:'neutral',x:engine.state.player.x+1,y:engine.state.player.y+1})
  engine.setHail(contact?.id??'generic-radio',{name:'Courier',lines:[{speaker:'Courier',text:'Generic message'}]})
  room.checkAudio()
  assert.equal(requests.length,0)
  await room.receive(comms,{type:'screen',enabled:true})
  assert.equal(comms.errors.length,0,comms.errors.at(-1))
  assert.equal(requests.length,1)
  assert.equal(requests[0].voice,engine.state.hail.npc.voice)
  assert.equal(requests[0].text,'Generic message')
})

test('continuing a recording preserves whether its current line has already requested a take',async t=>{
  const f=await fixture(t)
  const {room,tv,comms,requests}=f
  await f.hail(comms)
  await f.screen(comms,false)
  f.step()
  const privateId=room.archive.active
  await f.action(tv,{type:'lobby'})
  await f.action(tv,{type:'continue',id:privateId,at:100})
  await f.action(tv,{type:'resume'})
  await f.screen(comms,true)
  assert.equal(requests.length,1)
  await f.resolve(requests[0])
  await f.screen(comms,false)
  f.step()
  const spokenId=room.archive.active
  await f.action(tv,{type:'lobby'})
  await f.action(tv,{type:'continue',id:spokenId,at:100})
  await f.action(tv,{type:'resume'})
  await f.screen(comms,true)
  assert.equal(requests.length,1)
})
