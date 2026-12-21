import test from 'node:test'
import assert from 'node:assert/strict'
import {Engine} from '../server/engine.js'
import {Director} from '../server/agents.js'
import {BrowserRoom} from '../site/crew/room.js'

const read=(engine,fields={})=>engine.readShipLog({requestId:7,...fields})

test('search stable pages while fresh events arrive, including large non-ASCII messages',()=>{
  const e=new Engine()
  for(let i=0;i<325;i++) e.log('Order '+i)
  assert.equal(e.state.log.length,80)
  assert.equal(e.snapshot().logBefore,true)
  assert.ok(!JSON.stringify(e.snapshot()).includes('Order 12"'))
  const seen=[]
  let page=read(e,{query:'ORder '})
  for(;;) {
    seen.unshift(...page.entries.map(row=>row.text))
    if(!page.hasMore)break
    e.log('Order extra')
    page=read(e,{beforeId:page.entries[0].id,query:'order '})
  }
  assert.deepEqual(seen,Array.from({length:325},(_,i)=>'Order '+i))
  for(let i=0;i<90;i++)e.log('艦'.repeat(3999))
  assert.ok(Buffer.byteLength(JSON.stringify(read(e)))<30000)
  assert.ok(e.snapshot().log.length<=3)
  for(const bad of [{requestId:-1},{query:['order']},{query:'a'.repeat(121)},{beforeId:-2},{category:'gm'}]) {
    assert.equal(read(e,bad),null)
  }
})

test('an unanswered hail stays private and replacing a script transcript logs only new lines',()=>{
  const e=new Engine()
  const line={speaker:'Dockmaster',text:'Proceed to bay six.'}
  const dial=()=>e.setHail('station',{name:'Dockmaster',lines:[line],ringing:true})
  dial()
  assert.deepEqual(e.snapshot().hail.lines,[])
  e.closeHail()
  assert.deepEqual(read(e).entries,[])
  dial()
  e.act('comms',{type:'screen',enabled:true})
  e.act('comms',{type:'screen',enabled:false})
  e.addLine('station',e.state.player.name,'Acknowledged.')
  e.setHail('station',{lines:[...e.state.hail.lines,{...line,text:'Clear.'}]})
  e.setHail('station',{lines:e.state.hail.lines.slice(-2)})
  e.closeHail()
  assert.deepEqual(read(e,{category:'comms',query:'dockmaster'}).entries.map(e=>[e.direction,e.text]),
    [['in',line.text],['out','Acknowledged.'],['in','Clear.']])
  assert.equal(read(e,{category:'ship'}).entries.length,0)
})

test('AI comms include typed crew and public replies without tool decisions or co-GM notes',async()=>{
  const e=new Engine({ai:{text:true}})
  e.setHail('warden',{name:'Sela Orr',lines:[]})
  const director=new Director(e,{cap:10,interval:1},{ai:true},assert.fail,{})
  director.turn=async()=>({text:'The convoy is safe.',actions:[{goal:'hidden-plot'}]})
  director.gmChatMemory=()=>['private briefing']
  await director.converse('Report on the convoy.')
  await director.converse('A private tool result',true)
  e.applyAI({type:'message',speaker:'Ops',text:'Bay six clear.'})
  e.record('private',{text:'secret'})
  e.log('At anchor.')
  const ai=read(e,{category:'ai'}).entries
  assert.deepEqual(ai.map(e=>[e.direction,e.speaker,e.text]),[
    ['out','USS Epsilon','Report on the convoy.'],['in','Sela Orr','The convoy is safe.'],['in','Ops','Bay six clear.']
  ])
  assert.deepEqual(read(e,{category:'comms'}).entries,ai)
  assert.equal(read(e,{category:'ship'}).entries.length,1)
  assert.doesNotMatch(JSON.stringify(read(e)),/private|hidden-plot|secret/)
})

test('a browser room reload preserves scrollback, with a private reply only to the requesting seat',t=>{
  const pages=[],code='EE43TQAF'
  const open=()=>{
    const room=new BrowserRoom({room:{code},shipLog:(...args)=>pages.push(args)})
    t.after(()=>room.session.dispose())
    return room
  }
  const r=open()
  const join={type:'join',role:'science',name:'Nia',code}
  assert.ok(r.receive('a',join).ok)
  assert.ok(r.receive('a',{type:'start'}).ok)
  for(let i=0;i<321;i++)r.session.engine.log('Beacon '+i)
  const save=JSON.parse(JSON.stringify(r.checkpoint()))
  const restored=open()
  assert.ok(restored.restore(save))
  assert.ok(restored.receive('b',{type:'restore',token:save.seats[0].token}).ok)
  assert.ok(restored.receive('b',{type:'shipLog',requestId:21,query:'beacon 0'}).ok)
  assert.equal(pages.length,1)
  assert.equal(pages[0][0],'b')
  assert.equal(pages[0][1],save.seats[0].id)
  assert.equal(pages[0][2].entries[0].text,'Beacon 0')
  assert.ok(!restored.receive('a',{type:'shipLog',requestId:22}).ok)
})
