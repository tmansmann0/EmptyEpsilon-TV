import test from 'node:test'
import assert from 'node:assert/strict'
import {MockLanguageModelV4} from 'ai/test'
import {Engine} from '../server/engine.js'
import {Director,contextFor,sameHail,toolsFor} from '../server/agents.js'
import {tickNPCs} from '../server/sim/flight.js'
import dawn from '../scenarios/dawn.js'

const usage={inputTokens:{total:20,noCache:20},outputTokens:{total:10,text:10}}
const response=text=>({content:[{type:'text',text}],finishReason:{unified:'stop',raw:'stop'},usage})
const call=(toolName,args)=>({content:[{type:'tool-call',toolCallId:'tool-1',toolName,input:JSON.stringify(args)}],
  finishReason:{unified:'tool-calls',raw:'tool-calls'},usage})
const mission={
  id:'director-test',title:'AI test',ai:{text:true,ships:true,gm:true,duplex:true,assist:false,
    prompt:'Respect the test mission and protected ships.',acts:{test:'Current act instructions.'},protected:['alpha']},
  setup(engine) {
    engine.story.act='test'
    engine.story.secret='Internal plot secret'
    engine.addObject({id:'alpha',name:'Alpha',x:10,y:20,description:'Alpha description',agent:{persona:'Alpha secret',goal:'Observe'}})
    engine.addObject({id:'beta',name:'Beta',x:10,y:30,description:'Beta description',agent:{persona:'Beta secret',goal:'Conceal'}})
    engine.setPhase('Test','Private player objective',{comms:'Private player instructions'})
    engine.state.choices=[{id:'hidden',label:'Hidden captain choice'}]
  },
  onAction(engine,role,action) {
    if (role==='comms' && action.type==='reply' && action.id==='accept') {
      engine.story.accepted=true
      engine.setHail('alpha',{name:'A',lines:[...engine.state.hail.lines,{speaker:'A',text:'Scripted commitment.'}],
        options:[{id:'new',label:'A new option'}]})
    }
  }
}
function setup(responses,settings={}) {
  const engine=new Engine(mission)
  const model=new MockLanguageModelV4({doGenerate:responses})
  const notices=[]
  const flags={ai:true,gm:true,ships:true,duplex:true,...settings}
  const director=new Director(engine,{cap:20,interval:30},flags,notice=>notices.push(notice),model)
  return {engine,model,director,notices}
}
function open(engine,id='alpha') {
  engine.setHail(id,{name:id==='alpha'?'A':'B',lines:[{speaker:id==='alpha'?'A':'B',text:'Greetings '+id}],
    options:[{id:'accept',label:'I accept your terms'}]})
  return engine.state.hail
}

test('ship views retain only their own history and private brief; GM retains plot context and every contact',()=>{
  const {engine}=setup([])
  open(engine)
  engine.addLine('alpha','USS Epsilon','Alpha private transmission')
  engine.closeHail()
  open(engine,'beta')
  engine.addLine('beta','USS Epsilon','Beta private transmission')
  engine.closeHail()
  open(engine)
  const first=engine.state.hail
  engine.setHail('alpha',{lines:[...first.lines,{speaker:'A',text:'Current response'}]})
  const own=contextFor(engine,'alpha')
  const ship=JSON.stringify(own)
  assert.match(ship,/Alpha secret/)
  assert.match(ship,/Alpha private transmission/)
  assert.match(ship,/Current response/)
  assert.equal(own.dialogueHistory.length,1)
  assert.ok(!ship.includes('Beta secret'))
  assert.ok(!ship.includes('Beta private transmission'))
  assert.ok(!ship.includes('Internal plot secret'))
  assert.ok(!ship.includes('Private player objective'))
  assert.ok(!ship.includes('Hidden captain choice'))
  const gm=JSON.stringify(contextFor(engine))
  assert.match(gm,/Internal plot secret/)
  assert.match(gm,/Alpha private transmission/)
  assert.match(gm,/Beta private transmission/)
  assert.match(gm,/Private player objective/)
  assert.match(gm,/Hidden captain choice/)
  assert.equal(sameHail(first,engine.state.hail),true)
  engine.closeHail()
  open(engine)
  assert.equal(sameHail(first,engine.state.hail),false)
})

test('acceptOffer can execute an existing scripted response with autonomous ship AI disabled',async()=>{
  const {engine,director,model,notices}=setup([call('acceptOffer',{option:'accept'}),response('Understood. We will honor it.')],{ships:false})
  const channel=open(engine)
  const result=await director.converse('I accept your terms.')
  assert.ok(result)
  assert.equal(result.actions[0].ok,true)
  assert.equal(result.actions[0].result.reply.text,'Scripted commitment.')
  assert.equal(engine.story.accepted,true)
  assert.equal(sameHail(channel,engine.state.hail),true)
  assert.notEqual(channel,engine.state.hail)
  assert.equal(engine.state.hail.lines.at(-1).text,'Understood. We will honor it.')
  assert.deepEqual(notices,[])
  const names=model.doGenerateCalls[0].tools.map(tool=>tool.name)
  assert.ok(names.includes('acceptOffer'))
  assert.ok(!names.includes('maneuver'))
})

test('a reopened same-ID hail invalidates outstanding tool calls and radio replies',async()=>{
  let release,startedResolve
  const started=new Promise(resolve=>{startedResolve=resolve})
  const gate=new Promise(resolve=>{release=resolve})
  const {engine,director,notices}=setup(async()=>{
    startedResolve();await gate;return call('acceptOffer',{option:'accept'})
  })
  const previous=open(engine)
  const turn=director.converse('I accept your terms.')
  await started
  engine.closeHail()
  const next=open(engine)
  assert.equal(sameHail(previous,next),false)
  release()
  await turn
  assert.equal(engine.story.accepted,undefined)
  assert.equal(engine.state.hail.lines.length,1)
  assert.deepEqual(notices,[])
})

test('ship tools can only command their designated character, and may only accept one current explicit option',async()=>{
  const {engine}=setup([])
  open(engine)
  const tools=toolsFor(engine,'alpha',()=>true,true,true)
  assert.equal((await tools.maneuver.execute({id:'beta',order:'approach',target:'player'})).ok,true)
  assert.equal(engine.getObject('alpha').order,'approach')
  assert.equal(engine.getObject('beta').order,undefined)
  assert.equal((await tools.acceptOffer.execute({option:'accept'})).ok,true)
  assert.equal((await tools.acceptOffer.execute({option:'new'})).ok,false)
  engine.setHail('beta',{options:[{id:'accept',label:'A new option'}]})
  const stale=toolsFor(engine,'alpha',()=>true,false,true)
  assert.equal((await stale.acceptOffer.execute({option:'accept'})).ok,false)
})

test('no rescue turn is triggered solely by low hull when assist is false; scheduled GM respects current arc instructions',async()=>{
  const {engine,director,model}=setup([response('No intervention is warranted.')],{ships:false})
  engine.state.player.hull=15
  engine.state.time=1
  director.update()
  assert.equal(model.doGenerateCalls.length,0)
  engine.state.time=31
  director.update()
  await director.automatic
  assert.equal(model.doGenerateCalls.length,1)
  const prompt=JSON.stringify(model.doGenerateCalls[0].prompt)
  assert.match(prompt,/Current act instructions/)
  assert.match(prompt,/There is no safety net/)
  assert.equal(engine.state.player.hull,15)
})

test('Dawn allows character beats while reserving routes, witnesses and urgent hails for the script',async()=>{
  const engine=new Engine(dawn)
  const model=new MockLanguageModelV4({doGenerate:[]})
  const director=new Director(engine,{cap:12,interval:30},{ai:true,ships:true},()=>{},model)
  const gm=toolsFor(engine,null,()=>true)
  for (const id of ['crown','lantern','hearthline']) {
    const actor=toolsFor(engine,id,()=>true,true,true)
    assert.equal((await actor.maneuver.execute({order:'retreat',target:'player'})).ok,false)
    assert.equal((await actor.diplomacy.execute({relation:'hostile'})).ok,false)
    assert.equal((await gm.balance.execute({id,shieldDelta:-20,aggression:90})).ok,false)
  }
  engine.story.act='hearing'
  engine.state.hail=null
  for (const id of ['crown','lantern','hearthline']) assert.equal(await director.accepts(id),true)
  assert.equal(model.doGenerateCalls.length,0)
  assert.match(contextFor(engine,'crown').direction,/hearing/i)
  engine.setHail('crown',{name:'Voss',options:[],lines:[]})
  const actor=toolsFor(engine,'crown',()=>true,true,true)
  assert.equal((await actor.showEmotion.execute({emotion:'wary',intensity:.89})).ok,true)
  assert.equal(engine.state.hail.performance.emotion,'wary')
})

test('Dawn limits hostile backup, including stance changes, expiry and the start of the hearing',async()=>{
  const engine=new Engine(dawn)
  const gm=()=>toolsFor(engine,null,()=>true)
  const spec={id:'picket',name:'Shale',kind:'ship',model:'patrol',faction:'Osari Tide Guard',relation:'hostile',
    x:engine.state.player.x+50,y:engine.state.player.y,hull:55,shields:35,aggression:100,
    description:'Scout.',persona:'Proud sentry.',goal:'Keep the corridor clear.'}
  assert.equal((await gm().place.execute(spec)).ok,false)
  engine.story.act='collector'
  assert.equal((await gm().place.execute({...spec,x:engine.state.player.x+22})).ok,false)
  const posted=await gm().place.execute(spec)
  assert.equal(posted.ok,true)
  const object=engine.getObject(posted.id)
  assert.equal(object.npc.name,posted.captain)
  assert.equal(object.aggression,60)
  assert.equal(object.damage,3)
  assert.equal((await gm().place.execute({...spec,id:'other'})).ok,false)
  const second=await gm().place.execute({...spec,id:'other',relation:'neutral'})
  assert.equal(second.ok,true)
  const challenge=()=>gm().diplomacy.execute({id:second.id,relation:'hostile'})
  assert.equal((await challenge()).ok,false)
  assert.equal((await gm().maneuver.execute({id:posted.id,order:'attack',target:'hearthline'})).ok,false)
  engine.state.time+=64.99
  tickNPCs(engine,.01)
  assert.equal(object.relation,'hostile')
  engine.state.time+=.02
  tickNPCs(engine,.02)
  assert.equal(object.order,'retreat')
  assert.equal(object.relation,'neutral')
  assert.equal((await gm().diplomacy.execute({id:posted.id,relation:'hostile'})).ok,false)
  assert.equal((await challenge()).ok,true)
  engine.story.act='hearing'
  tickNPCs(engine,.01)
  assert.equal(engine.getObject(second.id).order,'retreat')
  assert.equal((await challenge()).ok,false)
  engine.state.time+=19
  tickNPCs(engine,.01)
  assert.ok(!engine.getObject(posted.id) && !engine.getObject(second.id))
})
