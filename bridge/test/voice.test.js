import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {Engine} from '../server/engine.js'
import {liveSession,liveTransport,LiveHail,pcmWave,transcribe,speak,renderLine} from '../server/voice.js'
import {designVoices} from '../server/voice-design.js'

const cfg={liveProvider:'openai',liveKey:'mock-direct',key:'mock-router',liveModel:'openai/gpt-live-1.2',
  voices:{voss:'voice_mock',nera:'willow'},speechVoices:{voss:'voice_realtime'},openAITranscription:'mock-transcribe',transcriptionModel:'mock-whisper',
  openAISpeech:'mock-realtime',speechModel:'mock-speech'}
const fakeEngine=()=>{
  const engine=new Engine({id:'test',title:'Test',setup(e){
    e.story.hidden='GM-only secret'
    e.addObject({id:'alpha',name:'Alpha',x:0,y:5,voice:'voss',agent:{persona:'Alpha brief',goal:'Test'}})
    e.addObject({id:'beta',name:'Beta',x:0,y:10,agent:{persona:'Beta secret',goal:'Conceal'}})
    e.setHail('alpha',{name:'Captain Alpha',voice:'voss',lines:[],options:[]})
  }})
  return engine
}
function mockLive(options={}) {
  const engine=fakeEngine()
  const sent=[],audio=[],ends=[]
  let callbacks,ready=0,closed=0
  const director={
    engine,config:{...cfg,...options.config},epoch:new AbortController(),
    converse:options.converse || (async()=>({text:'Understood.',actions:[{name:'acceptOffer',ok:true,result:{reply:{text:'Treaty accepted.'}}}]}))
  }
  const hail=new LiveHail(director,{ready:()=>ready++,audio:chunk=>audio.push(chunk),end:reason=>ends.push(reason)},
    (_config,events)=>{
      callbacks=events
      return {send:event=>sent.push(event),close:()=>closed++}
    })
  return {engine,director,hail,sent,audio,ends,callbacks,get ready(){return ready},get closed(){return closed}}
}
const started=async session=>{
  session.callbacks.open()
  await Promise.resolve()
  session.callbacks.message({type:'session.started',session:{audio:{format:{type:'audio/pcm',rate:24000}}}})
}

test('voice design previews locally, creates only explicitly requested prompts and keeps project IDs on the direct route',async()=>{
  const output=[],requests=[]
  const env={OPENAI_API_KEY:'mock',LIVE_NERA:'voice_existing'}
  class Client {
    constructor({apiKey}) {
      assert.equal(apiKey,'mock')
      this.audio={voices:{create:async body=>{
        requests.push(body)
        return {id:'voice_custom',type:'prompt'}
      }}}
    }
  }
  const tools={Client,write:s=>output.push(s)}
  await designVoices([],{},tools)
  assert.equal(output.length,4)
  assert.equal(requests.length,0)
  await assert.rejects(()=>designVoices(['--create'],{},tools),/OPENAI_API_KEY/)
  await designVoices(['--create','voss','voss','nera'],env,tools)
  assert.equal(requests.length,1)
  const [body]=requests
  assert.equal(body.type,'prompt')
  assert.match(body.script_hint,/sacred tide/)
  assert.ok(!body.audio_sample && !body.consent)
  assert.ok(output.includes('LIVE_VOSS=voice_custom'))
  const live=liveSession({...cfg,liveProvider:'openrouter'},fakeEngine())
  assert.equal(live.audio.output.voice,'vesper')
  assert.doesNotMatch(JSON.stringify(live),/voice_mock/)
})

test('Live WS starts exactly once with SDK session protocol, configured voice and ship-only context',async t=>{
  const session=mockLive()
  t.after(()=>session.hail.close())
  session.hail.input(Buffer.from([1,2]))
  assert.equal(session.sent.length,0)
  await started(session)
  assert.equal(session.ready,1)
  assert.equal(session.sent[0].type,'session.start')
  assert.equal(session.sent[0].session.model,'gpt-live-1.2')
  assert.deepEqual(session.sent[0].session.audio,{format:{type:'audio/pcm',rate:24000},output:{voice:{id:'voice_mock'}}})
  assert.equal(session.sent[0].session.delegation.type,'client')
  assert.equal(session.sent[0].session.store,false)
  assert.match(session.sent[0].session.instructions,/Alpha brief/)
  assert.ok(!session.sent[0].session.instructions.includes('Beta secret'))
  assert.ok(!session.sent[0].session.instructions.includes('GM-only secret'))
  session.callbacks.message({type:'session.started'})
  assert.equal(session.ready,1)
  session.hail.input(new Uint8Array([0,128,255,127]))
  session.hail.input(Buffer.from([1]))
  session.hail.input(Buffer.alloc(12002))
  session.hail.input('invalid')
  assert.deepEqual(session.sent[1],{type:'session.input_audio.append',audio:'AID/fw=='})
  assert.equal(session.sent.length,2)
  session.callbacks.message({type:'session.output_audio.delta',delta:'AQ=='})
  session.callbacks.message({type:'session.output_audio.delta',delta:'AgM='})
  session.callbacks.message({type:'session.output_audio.delta',delta:'BA=='})
  session.callbacks.message({type:'session.output_audio.delta',delta:'not!audio'})
  assert.deepEqual(session.audio,[Buffer.from([1,2]),Buffer.from([3,4])])
  session.hail.close()
  assert.equal(session.sent.at(-1).type,'session.close')
  assert.equal(session.closed,1)
  assert.equal(session.ends.length,1)
})

test('live log records both sides once through an immediate hangup and ignores late audio transcripts',async t=>{
  const s=mockLive()
  t.after(()=>s.hail.close())
  await started(s)
  const say=(who,delta)=>s.callbacks.message({type:'session.'+who+'_transcript.delta',delta})
  say('input','Please ')
  say('input','stand down.')
  say('output','Confirmed.')
  assert.equal(s.engine.state.log.length,0)
  s.engine.closeHail()
  s.engine.setHail('beta',{lines:[]})
  say('output','Unheard after disconnect.')
  const page=s.engine.readShipLog({requestId:1,category:'ai'})
  assert.deepEqual(page.entries.map(row=>[row.source,row.direction,row.speaker,row.text]),[
    ['live','out','USS Epsilon','Please stand down.'],['live','in','Captain Alpha','Confirmed.']
  ])
  assert.ok(page.entries.every(row=>row.channel==='Captain Alpha'))
  assert.equal(s.engine.state.hail.lines.length,0)
  assert.equal(s.engine.beforeHailEnd,undefined)
})

test('Live on an open channel receives each new scene, authored cue and written exchange once',async t=>{
  const s=mockLive()
  t.after(()=>s.hail.close())
  s.engine.scenario.ai={brief:(e,id)=>id+' at '+e.state.phase}
  s.engine.setPhase('Hearing','Private objective',{})
  s.hail.scene()
  s.hail.scene()
  s.hail.scripted({speaker:'Captain Alpha',text:'My people accept shared flow.'})
  s.hail.scripted({speaker:s.engine.state.player.name,text:'Ignored crew echo.'})
  assert.equal(s.sent.length,0)
  await started(s)
  s.hail.written('Keep it quiet.','Agreed.')
  s.hail.scene()
  const cues=s.sent.filter(e=>e.type==='session.instructions.append')
  assert.equal(cues.length,3)
  assert.equal(new Set(cues.map(e=>e.event_id)).size,3)
  assert.match(cues[0].content,/alpha at Hearing/)
  assert.match(cues[1].content,/accept shared flow/)
  assert.match(cues[2].content,/Keep it quiet.*Agreed/)
  assert.doesNotMatch(JSON.stringify(cues),/Private objective|GM-only secret|Ignored crew echo/)
  const count=s.sent.length
  s.engine.setHail('beta',{name:'Captain Beta',lines:[],options:[]})
  s.hail.scripted({speaker:'Captain Beta',text:'New channel.'})
  s.hail.written('Do not send.','Channel closed.')
  assert.equal(s.sent.length,count)
})

test('Live reports a missile at impact, with firing-time allegiance even if the launcher is gone',async t=>{
  const s=mockLive()
  t.after(()=>s.hail.close())
  await started(s)
  const {engine}=s
  const hits=()=>s.sent.filter(event=>event.type==='session.instructions.append')
  engine.getObject('alpha').shields=5
  const wing=engine.getObject('beta')
  wing.faction=engine.state.player.faction
  wing.relation='ally'
  engine.launch('beta','alpha','torpedo',26)
  wing.faction='Other'
  engine.removeObject('beta')
  engine.tick(.1)
  assert.equal(hits().length,0)
  engine.tick(.25)
  const impact=engine.state.hail.impact
  assert.equal(hits().length,1)
  assert.equal(hits()[0].event_id,'impact_'+impact.id)
  assert.match(hits()[0].content,/Another ship in Epsilon’s faction/)
  assert.match(hits()[0].content,/"name":"Beta"/)
  assert.match(hits()[0].content,/"shieldLoss":5,"hullLoss":21/)
  assert.match(hits()[0].content,/mid-sentence/)
  assert.equal(impact.attacker.sameFaction,true)
  assert.equal(impact.attacker.player,false)
  engine.damage('player',5,'alpha','beam')
  assert.equal(hits().length,1)
  engine.launch('player','alpha','torpedo',8)
  engine.tick(.35)
  assert.match(hits()[1].content,/Epsilon fired on your ship/)
  engine.damage('alpha',2,'unknown','beam')
  assert.match(hits()[2].content,/Unidentified source/)
  engine.damage('alpha',2)
  assert.match(hits()[3].content,/Environmental damage/)
  s.hail.close()
  assert.equal(engine.impactListeners.size,0)
  engine.damage('alpha',4,'player','beam')
  assert.equal(hits().length,4)
})

test('a hit during pickup is reported once on readiness and only to the original call',async t=>{
  const s=mockLive()
  t.after(()=>s.hail.close())
  const secondary=s.engine.getObject('beta')
  secondary.faction='Rescue Service'
  secondary.relation='ally'
  s.engine.damage('alpha',8,'beta','torpedo')
  assert.deepEqual(s.sent,[])
  await started(s)
  assert.equal(s.sent.length,2)
  assert.match(s.sent[1].content,/separate vessel/)
  assert.match(s.sent[1].content,/"relation":"ally"/)
  s.callbacks.message({type:'session.started'})
  s.engine.closeHail()
  s.engine.setHail('alpha',{name:'Different call'})
  s.engine.damage('alpha',9,'player','torpedo')
  assert.equal(s.sent.length,2)
})

test('partial Live transcripts direct listening and speech without clobbering an authored expression',async t=>{
  const s=mockLive()
  t.after(()=>s.hail.close())
  await started(s)
  const {hail}=s.engine.state
  const say=delta=>s.callbacks.message({type:'session.input_transcript.delta',delta})
  say('We can help.')
  assert.equal(hail.listening.tone,'offer')
  say(' Please do not attack.')
  assert.equal(hail.listening.tone,'challenge')
  s.callbacks.message({type:'session.output_transcript.delta',delta:'We need help.'})
  assert.equal(hail.performance.emotion,'concern')
  hail.performance={emotion:'resolve',intensity:1,until:10}
  s.callbacks.message({type:'session.output_transcript.delta',delta:' You dare?'})
  assert.equal(hail.performance.emotion,'resolve')
})

test('native delegation correlates by ID; preview fallback sends explicit null and shares the result without duplicate game tools',async t=>{
  let calls=0
  const session=mockLive({config:{liveProvider:'openrouter'},converse:async(_text,live,control)=>{
    calls++
    assert.equal(live,true)
    assert.ok(control.guard())
    assert.equal(control.signal.aborted,false)
    return {text:'Treaty confirmed.',actions:[{name:'acceptOffer',ok:true}]}
  }})
  t.after(()=>session.hail.close())
  await started(session)
  session.callbacks.message({type:'session.input_transcript.delta',delta:'I accept '})
  session.callbacks.message({type:'session.input_transcript.delta',delta:'your terms.'})
  // Trigger the same review used when the preview's transcript-only fallback fires.
  await session.hail.delegate()
  await session.hail.delegate('delegation-1')
  await session.hail.delegate('delegation-1')
  assert.equal(calls,1)
  assert.equal(session.engine.state.hail.lines[0].text,'I accept your terms.')
  const results=session.sent.filter(event=>event.type==='session.commentary.append')
  assert.deepEqual(results.map(event=>event.delegation_id),[null,'delegation-1'])
  assert.match(results[1].content,/Confirmed acceptOffer/)
  session.callbacks.message({type:'session.input_transcript.delta',delta:'And another request.'})
  await session.hail.delegate('delegation-2')
  assert.equal(calls,2)
  assert.equal(session.sent.at(-1).delegation_id,'delegation-2')
})

test('same-channel menu updates stay live, but reopened same-ID channels and closed links reject old delegation results',async t=>{
  let release,control
  const gate=new Promise(resolve=>{release=resolve})
  const session=mockLive({converse:async(_text,_live,guard)=>{control=guard;await gate;return {text:'Stale result.'}}})
  t.after(()=>session.hail.close())
  await started(session)
  const id=session.engine.state.hail.session
  session.engine.setHail('alpha',{options:[{id:'new',label:'New option'}]})
  assert.equal(session.engine.state.hail.session,id)
  session.callbacks.message({type:'session.input_transcript.delta',delta:'Old question'})
  const pending=session.hail.delegate('old')
  assert.equal(control.guard(),true)
  session.engine.closeHail()
  session.engine.setHail('alpha',{name:'Captain Alpha',lines:[]})
  assert.equal(control.guard(),false)
  session.callbacks.message({type:'session.output_transcript.delta',delta:'Old actor text'})
  assert.equal(control.signal.aborted,true)
  release()
  await pending
  assert.equal(session.engine.state.hail.lines.length,0)
  assert.ok(!session.sent.some(event=>event.type==='session.commentary.append'))
  assert.equal(session.closed,1)
})

test('live transport selects SDK direct WS or router preview, handles malformed events, and never relies on other provider credentials',()=>{
  class FakeClient { constructor(options){ this.options=options } }
  class FakeDirect extends EventEmitter {
    constructor(client,options){super();this.client=client;this.options=options;this.socket=new EventEmitter();FakeDirect.last=this}
    send(event){this.sent=event}
    close(){this.closed=true}
  }
  class FakeRouter extends EventEmitter {
    constructor(url,options){super();this.url=url;this.options=options;FakeRouter.last=this}
    send(json){this.sent=json}
    close(){this.closed=true}
  }
  const messages=[],errors=[]
  const events={open:()=>{},message:event=>messages.push(event),error:()=>errors.push(true),close:()=>{}}
  const mocks={Client:FakeClient,Direct:FakeDirect,RouterSocket:FakeRouter}
  const direct=liveTransport(cfg,events,mocks)
  assert.equal(FakeDirect.last.client.options.apiKey,cfg.liveKey)
  assert.equal(FakeDirect.last.options.maxPayload,1048576)
  direct.send({type:'session.start'})
  assert.deepEqual(FakeDirect.last.sent,{type:'session.start'})
  FakeDirect.last.emit('event',{type:'session.started'})
  direct.close()
  assert.equal(FakeDirect.last.closed,true)
  const router=liveTransport({...cfg,liveProvider:'openrouter'},events,mocks)
  assert.match(FakeRouter.last.url,/openai%2Fgpt-live-1.2/)
  assert.equal(FakeRouter.last.options.headers.Authorization,'Bearer '+cfg.key)
  router.send({type:'session.start'})
  assert.equal(FakeRouter.last.sent,'{"type":"session.start"}')
  FakeRouter.last.emit('message',Buffer.from('{"type":"session.started"}'))
  FakeRouter.last.emit('message',Buffer.from('invalid'))
  assert.equal(messages.length,2)
  assert.equal(errors.length,1)
  assert.throws(()=>liveTransport({...cfg,liveKey:undefined},events,mocks),/not configured/)
  assert.throws(()=>liveTransport({...cfg,liveProvider:'openrouter',key:undefined},events,mocks),/not configured/)
})

test('PCM WAV header and transcription/provider selection use the intended format and transport',async()=>{
  const pcm=Buffer.from([0,128,255,127])
  const wave=pcmWave(pcm)
  assert.equal(wave.length,48)
  assert.equal(wave.toString('ascii',0,4),'RIFF')
  assert.equal(wave.toString('ascii',8,16),'WAVEfmt ')
  assert.equal(wave.readUInt32LE(4),40)
  assert.equal(wave.readUInt16LE(20),1)
  assert.equal(wave.readUInt16LE(22),1)
  assert.equal(wave.readUInt32LE(24),24000)
  assert.equal(wave.readUInt16LE(34),16)
  assert.equal(wave.readUInt32LE(40),4)
  assert.deepEqual(wave.subarray(44),pcm)
  assert.throws(()=>pcmWave(Buffer.from([1])),/whole 16-bit/)
  let direct
  class Client {
    constructor(options){direct=options;this.audio={transcriptions:{create:async({file,model})=>{
      assert.equal(model,cfg.openAITranscription)
      assert.equal(file.type,'audio/wav')
      assert.deepEqual(Buffer.from(await file.arrayBuffer()),wave)
      return {text:'Direct transcript'}
    }}}}
  }
  const data=wave.toString('base64')
  const mockedRequest=async(url,opts)=>{
    assert.equal(opts.headers.Authorization,'Bearer '+cfg.key)
    const body=JSON.parse(opts.body)
    if (url.endsWith('transcriptions')) {
      assert.equal(body.model,cfg.transcriptionModel)
      assert.deepEqual(body.input_audio,{data,format:'wav'})
      return {ok:true,json:async()=>({text:'Router transcript'})}
    }
    assert.equal(body.model,cfg.speechModel)
    assert.equal(body.voice,'Charon')
    return {ok:true,arrayBuffer:async()=>new Uint8Array([1,2]).buffer}
  }
  assert.equal(await transcribe({...cfg,audioProvider:'openai'},data,{Client}),'Direct transcript')
  assert.equal(direct.apiKey,cfg.liveKey)
  assert.equal(await transcribe({...cfg,audioProvider:'openrouter'},data,{request:mockedRequest}),'Router transcript')
  await assert.rejects(transcribe({...cfg,audioProvider:'openai'},'UklG',{Client}),/Invalid audio/)
  assert.equal(await speak({...cfg,audioProvider:'openrouter'},'voss','Line',{request:mockedRequest}),'AQI=')
  assert.equal(await speak({...cfg,audioProvider:'openai'},'voss','Line',{render:async(c,who,text)=>{
    assert.equal(c.liveKey,cfg.liveKey);assert.equal(who,'voss');assert.equal(text,'Line');return 'wave'
  }}),'wave')
})

test('direct Realtime speech renders a single no-conversation response and wraps returned PCM',async()=>{
  class Client {constructor(options){this.options=options}}
  class Socket extends EventEmitter {
    constructor(opts,client){super();this.opts=opts;this.client=client;this.socket=new EventEmitter();Socket.last=this}
    send(event){this.event=event}
    close(){this.closed=true}
  }
  const promise=renderLine(cfg,'voss','Read this.',{Client,Socket})
  const ws=Socket.last
  assert.equal(ws.opts.model,cfg.openAISpeech)
  ws.emit('session.created')
  assert.equal(ws.event.type,'response.create')
  assert.equal(ws.event.response.conversation,'none')
  assert.deepEqual(ws.event.response.output_modalities,['audio'])
  assert.deepEqual(ws.event.response.audio.output.voice,{id:'voice_realtime'})
  ws.emit('response.output_audio.delta',{delta:'AQIDBA=='})
  ws.emit('response.done',{response:{status:'completed'}})
  assert.deepEqual(Buffer.from(await promise,'base64').subarray(44),Buffer.from([1,2,3,4]))
  assert.equal(ws.closed,true)
})
