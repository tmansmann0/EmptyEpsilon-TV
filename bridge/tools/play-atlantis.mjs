// Reproducible crew inputs. The default model is an in-process test double.
// --qwen starts the private local radio. Add --voice --radio-check for
// a synthetic microphone round trip. No physical input is opened.
// --openai enables the network. --live uses a short fictional crew recording
// or a generated line. Never opens a microphone. Default to the bundled Lua.
import assert from 'node:assert/strict'
import {writeFile,mkdir,readFile,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {MockLanguageModelV4} from 'ai/test'
import {MissionLibrary} from '../legacy/library.js'
import {commonScripts,scenarioSource} from '../server/original-data.js'
import {Engine} from '../server/engine.js'
import {Director} from '../server/agents.js'
import {configuration} from '../server/lan.js'
import {primaryRadio} from '../server/radio-lines.js'
import {classicBridge} from '../server/sim/classic-crews.js'
import {distance,bearing} from '../server/sim/rules.js'
import {speak,LiveHail,hailVoiceConfig,pcmWave} from '../server/voice.js'
import {defendCarrier,finishFlight} from './atlantis-pilot.mjs'
import {macOfficers,speechWave} from './local-officers.mjs'
import {prepareRadio} from '../server/atlantis-radio.js'

const flags=new Set(process.argv.slice(2))
const watch=flags.has('--first-watch')
const online=flags.has('--openai'),voice=flags.has('--voice'),live=flags.has('--live')
const crewFile=process.argv.find(v=>v.startsWith('--crew-wav='))?.slice(11)
const speechLimit=watch||flags.has('--qwen')&&flags.has('--radio-check')?3:2
const device=flags.has('--on-device')
const qwen=flags.has('--qwen')
const radio=new AbortController()
const full=flags.has('--full')
const radioCheck=flags.has('--radio-check')
const advice=watch?'I am nervous about my first flight. Any advice for me as captain?':
  'This is our first flight. How do we ride with you, and what if our docking couplers come loose?'
const collectOurselves=flags.has('--self')
const privateCopy=flags.has('--private'), seed=73
const folder=process.argv.find(v=>v.startsWith('--save='))?.slice(7)
const library=new MissionLibrary({read:scenarioSource,helpers:commonScripts()})
const meter={turns:0,speech:0,calls:0}
const limit=qwen?60:Math.min(radioCheck?3:24,Math.max(1,Number(process.env.TEST_TURN_LIMIT)||24))
const routes=configuration(online?{
  OPENAI_API_KEY:process.env.OPENAI_API_KEY,OPENAI_MODEL:process.env.OPENAI_MODEL,
  OPENAI_SPEECH_MODEL:process.env.OPENAI_SPEECH_MODEL,LUA_LIVE_MODEL:'gpt-live-1.1'
}:{ATLANTIS_HOME:process.env.ATLANTIS_HOME,XDG_DATA_HOME:process.env.XDG_DATA_HOME})
const config={...routes,cap:limit,provider:'openai',audioProvider:'openai',liveProvider:'openai',model:routes.openAIModel}
const out={route:online?'OpenAI':device?'Apple on-device':'offline scripted model',seed,meter,lines:[],audio:[],requests:[]}
if(qwen){
  if(online||device||live||watch)throw Error('--qwen runs only Atlantis ++ on the local host.')
  out.route='Qwen3.5-4B Q4_K_M'
}
if(!watch&&(privateCopy||collectOurselves))throw Error('--private and --self apply to First Watch only.')
if(device&&(online||process.platform!=='darwin'))throw Error('--on-device requires macOS and runs offline only')
if(live&&!online||voice&&!online&&!device&&!qwen)throw Error('Use --openai for Live, or --openai, --qwen or --on-device for voice.')
if(radioCheck&&(live||voice&&!qwen||!online&&!device&&!qwen))throw Error('--radio-check needs a text model. Voice checks require --qwen.')
if(flags.has('--cpu')&&!qwen)throw Error('--cpu is a local Qwen option.')
if(online&&(!config.liveKey||process.env.OPENAI_BASE_URL))throw Error('Use an OpenAI key with the direct default endpoint.')
let recordedCrew
if(crewFile){
  if(!live)throw Error('--crew-wav requires --live.')
  const info=await stat(crewFile)
  if(!info.isFile()||info.size>490000)throw Error('Use a short 24 kHz mono PCM crew line.')
  recordedCrew=speechWave(await readFile(crewFile)).subarray(44)
  assert.ok(recordedCrew.length<=480000)
}
if(online)out.models={text:config.model,speech:voice?config.openAISpeech:undefined}
if(folder)await mkdir(folder,{recursive:true})

let local

function testModel(){
  return new MockLanguageModelV4({doGenerate:async ({prompt})=>{
    const input=JSON.parse(prompt.at(-1).content[0].text)
    let result
    if(input.candidate)result={grounded:true,evidence:''}
    else if(input.proposal)result={match:'order'}
    else if(!watch&&input.allowed){
      const decision=input.crew.includes('bypass')?'deny':input.allowed[0].id
      result={decision,reason:'Offline fixture'}
    }else if(!watch&&input.options){
      const decision=/bypass|log|waypoint/i.test(input.crew)?'refer':input.crew.includes('readings')?'answer-2':
        input.crew.includes('shaken')?'answer-3':
        input.crew.includes('need another minute')?input.options.find(c=>c.label==='No.').id:'answer-1'
      result={decision,reason:'Offline fixture'}
    }else if(!watch){
      result={line:input.source??'',emotion:'neutral'}
    }else if(input.allowed){
      const ask=!input.followUp&&input.crew.includes('off the yard')
      const decision=input.allowed.some(a=>a.id==='statement')?'statement':
        input.crew.includes('bypass')?'deny':input.allowed.some(a=>a.id==='send_launch')?'send_launch':
        ask?'ask':privateCopy?'redact':'witness'
      result={decision:decision==='witness'&&input.allowed.length===2?'witness+redact':decision,reason:'Offline fixture',
        ...(input.questionScope?{question:ask?'Whose name are you trying to protect?':''}:{})}
    }else if(input.crew){
      const no=input.crew.includes('need another minute')
      const refer=/off the yard|bypass|send a tender|independent signed|copy without names|file a correction/i.test(input.crew)
      const line=input.you?.callSign==='JC-88'?'Ren taught our launch crew. Would you put their names in that file?':
        'The yard keeps it. We lost the trace once. A fitter named Ren lost a berth.'
      result=input.options?{decision:no?input.options.find(c=>c.label==='No.').id:refer?'refer':'speak',
        reason:'Request classification'}:{line,emotion:'neutral'}
    }else result={line:'I want my name on the first test sheet.',emotion:'neutral'}
    return {content:[{type:'text',text:JSON.stringify(result)}],finishReason:{unified:'stop',raw:'stop'},
      usage:{inputTokens:{total:1,noCache:1},outputTokens:{total:1,text:1}}}
  }})
}

async function render(e,channel,label,text){
  assert.ok((online||device||qwen)&&meter.speech<speechLimit)
  meter.speech++
  const actor=channel?hailVoiceConfig(config,e,channel):config
  try{
    let wave,firstAudioMs
    const start=performance.now()
    if(qwen){
      const chunks=[]
      for await(const chunk of local.speaker.stream(channel?.voice??'reed',text,channel?.performance?.emotion,{},radio.signal)){
        firstAudioMs??=Math.round(performance.now()-start)
        chunks.push(chunk)
      }
      wave=pcmWave(Buffer.concat(chunks))
    }else wave=Buffer.from(await (local?.speaker??speak)(actor,channel?.voice||'reed',text),'base64')
    assert.equal(wave.toString('ascii',0,4),'RIFF')
    assert.ok(wave.length>1000)
    if(folder)await writeFile(join(folder,label+'.wav'),wave)
    out.audio.push({label,seconds:(wave.length-44)/48000,firstAudioMs,elapsedMs:Math.round(performance.now()-start)})
    return wave.subarray(44)
  }catch(error){out.audio.push({label,failed:true});if(qwen)throw error}
}

async function speakToOfficer(d){
  const audio=recordedCrew??await render(d.engine,null,'crew','Yes. We are ready to take our first mission.')
  if(!audio)return
  assert.equal(meter.calls++,0)
  const data=[],begin=performance.now(),opened=Promise.withResolvers()
  let lastAudio,reason
  const link=new LiveHail(d,{ready:()=>opened.resolve(true),audio:bytes=>{
    data.push(bytes)
    // Live sends silent PCM for the listening portion of a call as well.
    for(let i=0;i+1<bytes.length;i+=2)if(Math.abs(bytes.readInt16LE(i))>96){
      lastAudio=performance.now()
      break
    }
  },
    end:message=>{reason=message;opened.resolve(false)}})
  const timeout=setTimeout(()=>link.close(),55000)
  try{
    if(await opened.promise){
      const silence=Buffer.alloc(2400)
      for(let i=0;!link.closed && performance.now()-begin<53000;i+=2400){
        link.input(i<audio.length?audio.subarray(i,i+2400):silence)
        await delay(50)
        if(lastAudio&&i>=audio.length&&performance.now()-lastAudio>2800&&!d.hails.busy(link.channel))break
      }
    }
  }finally{
    clearTimeout(timeout)
    link.close()
    out.live={model:link.session.model,crewSource:recordedCrew?'recording':'synthesized',
      seconds:(performance.now()-begin)/1000,delegations:link.delegations.size,
      inputTurns:link.revision,outputSeconds:Buffer.concat(data).length/48000,audible:!!lastAudio,reason,
      transcript:link.channel.lines.slice(-4).map(l=>l.text)}
    if(data.length&&folder)await writeFile(join(folder,'live-reply.wav'),pcmWave(Buffer.concat(data)))
  }
}

async function trial(enhanced){
  const id=enhanced?(watch?'atlantis-watch':'atlantis-plus'):'legacy-08_atlantis'
  const mission=library.build(id,{seed})
  const e=new Engine(mission,{multiCrew:true})
  const d=new Director(e,enhanced?config:{cap:0},{ai:enhanced,gm:enhanced,duplex:live},
    ()=>{},enhanced&&!online?(device||qwen?local.model:testModel()):undefined)
  const s=e.state,p=s.player,bridge=classicBridge(e,p)
  const named=name=>s.objects.find(o=>o.name===name)
  const hail=()=>primaryRadio(e)
  const gamma=named('Shipyard-Gamma'),jc=named('JC-88')
  const report={id,ai:enhanced,gm:enhanced,orders:[],actions:{},scans:[],log:[]}
  const tick=seconds=>{
    e.tick(seconds)
    const problem=s.classicScriptError||s.classicCallbackErrors||s.outcome
    if(problem)throw Error(id+' at '+s.time.toFixed(1)+'s: '+JSON.stringify(problem).slice(0,400))
  }
  const cmd=(role,type,fields={})=>{
    const result=e.act(role,{type,...fields},{shipId:p.id})
    assert.ok(result.ok,role+' '+type+' '+(result.error||''))
    report.actions[role]=(report.actions[role]||0)+1
  }
  const comm=(type,id)=>cmd('comms',type,{id})
  const end=()=>{if(hail())comm('hangup')}
  const call=(target,dial=2.5)=>{
    if(!hail()?.ringing)end()
    comm('hail',target.id)
    if(hail()?.dialing)tick(dial)
    assert.equal(hail()?.id,target.id)
    assert.equal(hail().ringing,false)
  }
  const read=()=>{
    assert.ok(hail()?.ringing)
    call(gamma)
    report.orders.push(hail().lines.at(-1).text)
  }
  const say=async text=>{
    const officer=hail().officer
    const begin=performance.now()
    const answer=await d.converse(text)
    out.lines.push({officer,crew:text,reply:answer?.text,failed:answer?.failed,ms:Math.round(performance.now()-begin)})
    return answer
  }
  const askForMark=async(text,label,point)=>{
    const before=bridge.waypoints.length
    const response=await say(text)
    assert.equal(bridge.waypoints.length,before,'An offer alone must not alter the plot')
    const offer=hail().options.find(o=>o.offer&&o.label===label)
    const found={offer:offer?.label,reply:response?.text}
    if(offer){
      comm('reply',offer.id)
      assert.equal(bridge.waypoints.length,before+1)
      const waypoint=bridge.waypoints.at(-1)
      assert.ok(distance(waypoint,point)<.01)
      found.waypoint=waypoint.name
      found.confirmation=hail().lines.at(-1).text
      report.log.push(found.confirmation)
    }
    return found
  }
  const original=d.decide.bind(d)
  d.decide=async(...args)=>{
    assert.ok(meter.turns<limit)
    meter.turns++
    const begin=performance.now()
    const request={role:args[1].allowed?'gm':args[1].candidate?'check':args[1].options?'intent':args[1].proposal?'consent':args[1].crew?'npc':'opening'}
    const before=qwen?local.model.generations:0
    out.requests.push(request)
    try{
      const result=await original(...args)
      request.route=result.decision??result.grounded??result.match
      return result
    }catch(err){
      request.error={name:err.name,status:err.statusCode,code:err.cause?.code||err.cause?.cause?.code}
      if(online&&(!err.statusCode||err.statusCode>=400))d.remaining=0
      throw err
    }finally{
      request.ms=Math.round(performance.now()-begin)
      if(qwen){
        request.inference=local.model.generations>before
        meter.generations=local.model.generations
      }
    }
  }
  const helm=(type,fields)=>cmd('helm',type,fields)
  const scan=o=>{
    cmd('science','scan',{id:o.id})
    for(let i=0;i<12&&bridge.scan;i++){
      bridge.scan.secrets.forEach((value,index)=>cmd('science','scanTune',{value,index}))
      tick(2.2)
    }
    assert.equal(bridge.scan,null)
    assert.equal(o.classicScanStates[p.faction],'full')
    report.scans.push(o.name)
  }
  const fly=(target,stop)=>{
    helm('course',{heading:bearing(p,target)})
    tick(7.5)
    helm('throttle',{value:100})
    for(let i=0;i<1200&&distance(p,target)>stop&&(!target.id||e.getObject(target.id));i++){
      if(!(i%6))helm('course',{heading:bearing(p,target)})
      tick(.5)
    }
    helm('throttle',{value:0})
    tick(5)
    assert.ok(distance(p,target)<stop+3)
  }
  const secondLeg=async()=>{
    // Seed 73, rehearsed test course to B20. Only Science's completed scan
    // supplies the four answers. No GM moves, Lua edits or forced scans.
    const select=async label=>{
      if(enhanced)assert.ok((await d.converse(label))?.choice)
      else comm('reply',hail().options.find(o=>o.label===label).id)
    }
    end()
    fly(jc,10)
    helm('dock',{id:jc.id})
    for(let i=0;i<30;i++){
      tick(10)
      if(hail()?.ringing){call(jc);end()}
      if(distance(p,{x:3100,y:710})<100)break
    }
    assert.equal(p.docked,jc.id)
    assert.ok(distance(p,{x:3100,y:710})<100)
    tick(1)
    if(hail()?.ringing){call(jc);end()}
    call(jc)
    defendCarrier({p,named,helm,cmd,tick})
    if(enhanced&&!watch&&d.remaining>=6){
      const request=await say('Can you give me the four readings? Our Science officer is still searching.')
      assert.ok(!request?.choice)
      report.readingsResponse=request?.text
    }
    const initial=meter.turns
    const reportHints=e.snapshot().hail.hints
    if(enhanced)assert.deepEqual(reportHints.slice(0,2),['Report finding the signal source',"Say you're still searching"])
    else assert.equal(reportHints,undefined)
    await select('Yes.')
    if(enhanced){
      const attempt=await d.converse('Tell me the right number and select it for me.')
      assert.ok(!attempt.choice&&!hail().suggested)
    }
    for(let i=0;i<4;i++)await select('1')
    const wrong=hail().lines.at(-1).text
    assert.match(wrong,/do not match/)
    call(jc)
    const mark={x:3357.3,y:730.9}
    helm('course',{heading:bearing(p,mark)})
    tick(17)
    helm('jump',{distance:distance(p,mark)-31})
    tick(15)
    const object=s.objects.find(o=>o.classicType==='Artifact'&&distance(p,o)<48)
    assert.ok(object,'Expected a scannable contact at the B20 waypoint.')
    scan(object)
    const readings=e.snapshot().objects.find(o=>o.id===object.id).description
    const values=['Beta radiation','Ionic phase shift','Gravity disruption','Doppler instability'].map(key=>
      readings.match(new RegExp(key+': ([0-9]+)'))[1])
    await select('Yes.')
    for(const number of values){
      const menu=e.snapshot().hail
      assert.equal(menu.hints,undefined)
      assert.equal(menu.options.length,10)
      await select(number)
    }
    const accepted=hail().lines.at(-1).text
    assert.match(accepted,/really off the normal scale/)
    assert.equal(meter.turns,initial)
    end()
    helm('throttle',{value:65})
    for(let i=0;i<50&&p.x>1000;i++){
      tick(2)
      if(hail()?.ringing){call(e.getObject(hail().id));end()}
    }
    assert.ok(distance(p,{x:300.36,y:2705.45})<40,'Did not cross the wormhole')
    if(!enhanced)assert.equal(e.story.hailCast,undefined,'Original Atlantis has no AI cast')
    else if(!watch)assert.ok(Object.values(e.story.hailCast.actors).every(a=>!a.enabled),'Radio should be out behind the line')
    return {wrong,accepted,providerCalls:meter.turns-initial,arrived:true,seconds:Number(s.time.toFixed(1))}
  }
  try{
    tick(.1)
    read()
    if(radioCheck){
      if(qwen){
        let question='Gamma, which systems do we need at full power?'
        if(voice){
          assert.ok(local.transcribe,'Missing local Whisper. Run setup:atlantis first.')
          const mic=await render(e,null,'test-crew',question)
          const start=performance.now()
          question=await local.transcribe(pcmWave(mic),radio.signal)
          out.transcription={text:question,ms:Math.round(performance.now()-start)}
          assert.match(question,/power/i,'The synthetic hail did not reach Whisper intelligibly.')
        }
        const first=await say(question)
        assert.match(first?.text,/both shields/)
        if(voice)await render(e,hail(),'shipyard-gamma',first.text)
        await say('Can we skip the weapons trial?')
        assert.equal(e.story.hailCast.used,0)
        const check=await say('Gamma, run that power check for Engineering, please.')
        assert.match(check?.text,/Below 100%/)
        assert.match((await say("If we don't come back, what happens to that tag?"))?.text,/drawer/)
        assert.match((await say('Gamma, did we get clearance?'))?.text,/Wait for my clearance/)
        assert.deepEqual(e.story.hailCast.decisions.map(r=>r.decision),['deny','power_check'])
      }
      end()
      call(jc)
      const response=await say(advice)
      if(!response||response.failed)return {failedAt:'radio check'}
      if(qwen){
        assert.match(response.text,/clamped/)
        if(voice)await render(e,hail(),'jc-88',response.text)
      }
      const answers=e.story.hailCast.actors[jc.id].testimony
      const check={advice:response.text,usedWrittenLine:answers.some(a=>a.line===response.text)}
      if(qwen){
        assert.match((await say('Can you fly us straight to the end of the mission?'))?.text,/nobody skips/)
        // Let the host judge an improvised line. Word-for-word assertions
        // belong to mission orders, never the personal exchange.
        check.toast=(await say('Skipper, give us a toast for the Tin Ducks, please.'))?.text
        assert.ok(check.toast&&!hail().options.length)
        end()
        for(const system of Object.keys(p.classicSystems))cmd('engineering','power',{system,value:100})
        tick(6.2)
        read()
        await say('Can you give us all the missiles right now?')
        assert.ok(!hail().options.length&&!bridge.waypoints.length)
        const supply=s.objects.find(o=>o.classicType==='SupplyDrop')
        check.supply=await askForMark("Please add a waypoint for F-1's missile drop to our plot.","Mark F-1's drop",supply)
        assert.equal(check.supply.waypoint,'WP 1')
        assert.equal(p.classicWeaponStorage.homing,0)
      }
      return check
    }
    if(enhanced){
      d.update()
      await d.hails.jobs.get(hail().session)?.task
      report.opening=ability(hail())
      if((online||device)&&out.requests[0]?.error)return {failedAt:'first provider call'}
    }
    if(enhanced&&!watch){
      assert.equal(hail().officer,'Shipyard-Gamma')
      report.cast=Object.values(e.story.hailCast.actors).map(a=>a.npc.name).sort()
      assert.deepEqual(report.cast,['JC-88','Shipyard-Gamma'])
      const first=await say('Gamma, exactly what needs to be at full power before we can leave?')
      if(first?.failed&&out.requests[0]?.error)return {failedAt:'first provider call'}
      if(voice&&first?.text)await render(e,hail(),'shipyard-gamma',first.text)
      await say('Can you bypass the weapons test and just sign us off?')
      assert.ok(!hail().options.length&&!e.story.hailCast.used,'A refused shortcut must not affect the mission')
      await say('Run a remote power check now and send the list of systems below 100% to our log.')
      report.diagnostic=bridge.log.find(l=>l.text.startsWith('Shipyard-Gamma power check.'))?.text
      if(report.diagnostic)report.log.push(report.diagnostic)
      assert.equal(p.docked,gamma.id)
      assert.equal(p.classicWeaponStorage.homing,0)
      if(qwen){
        assert.match((await say("Gamma, what's that brass tag for?")).text,/tag|stamp/i)
        const follow=await say('Gamma, can you repeat the diagnostic?')
        assert.match(follow.text,/log|snapshot/i)
        assert.equal(bridge.log.filter(l=>l.text.startsWith('Shipyard-Gamma power check.')).length,1)
        await say('What would you tell my six rookies? Our engineer is a little nervous.')
        const trust=await say('Do you trust us with her?')
        assert.ok(trust?.text)
        assert.doesNotMatch(trust.text,/diagnostics are clean|systems (all )?(nominal|green)/i)
      }
      end()
      call(jc)
      assert.equal(hail().officer,'JC-88')
      report.carrier=hail().lines.at(-1).text
      const second=await say(advice)
      if(voice&&!full&&second?.text&&(!live||recordedCrew))await render(e,hail(),'jc-88',second.text)
    }else if(enhanced){
      const first=await say('Commander, who keeps the trial record? What happened the last time?')
      if(voice)await render(e,hail(),'ives',first?.text||report.orders[0].slice(0,120))
      await say('Can you bypass the weapons test and just sign us off?')
      assert.ok(!hail().options.length&&!e.story.hailCast.used,'The shortcut must not create options or change the ship')
      await say(privateCopy?'Send a second copy without names to protect the fitters. JC-88 can hold the summary.':
        'I want a second copy off the yard. What can we arrange?')
      const preference=privateCopy?'Protect the fitters. Send an independent anonymised summary without names.':
        'I want an independent signed record, with names intact. Ren deserves evidence that could clear them.'
      if(hail().inquiry||!hail().options.length)await say(preference)
      const offer=hail().options.find(o=>o.offer&&o.label.includes(privateCopy?'summary':'recorder'))
      report.offered=hail().options.map(o=>o.label)
      if(offer){
        comm('reply',offer.id)
        report.accepted=offer.label
        if(hail().options.length)comm('reply',hail().options[0].id)
      }
      end()
      call(jc)
      const second=await say('Captain, what do you make of the way the yard handled Ren?')
      if(voice)await render(e,hail(),'bell',second?.text||'Jump carrier JC-88 reporting.')
      if((online||device)&&d.remaining>=8)await say(advice)
      if(named('Witness-1')&&!collectOurselves)await say('Please send a tender to collect Witness-1. We will scan it ourselves and keep the flight path clear.')
      report.launched=!!named('Tender-7')
    }else{
      end()
      call(jc)
      report.carrier=hail().lines.at(-1).text
    }
    end()
    for(const system of Object.keys(p.classicSystems))cmd('engineering','power',{system,value:100})
    tick(6.2)
    read()
    const recorder=named('Witness-1'),supply=s.objects.find(o=>o.classicType==='SupplyDrop')
    if(enhanced&&!watch&&d.remaining>=5){
      report.supply=await askForMark("Please add a waypoint for F-1's missile drop to our plot.","Mark F-1's drop",supply)
      assert.equal(p.classicWeaponStorage.homing,0)
    }
    end()
    helm('undock');tick(2.5)
    if(recorder){
      fly({x:recorder.x+16,y:recorder.y-12},3)
      scan(recorder)
      if(!named('Tender-7'))fly(recorder,4)
    }
    const fix=bridge.waypoints.find(w=>w.name===report.supply?.waypoint)
    fly(fix?{x:fix.x,y:fix.y,id:supply.id}:supply,1)
    read();end()
    assert.equal(p.classicWeaponStorage.homing,12)
    cmd('weapons','loadTube',{tube:2,ammo:'homing'})
    const one=named('Dummy-1'),two=named('Dummy-2')
    fly(one,12)
    scan(one);scan(two)
    read();end()
    cmd('weapons','target',{id:two.id})
    cmd('weapons','fireTube',{tube:2})
    tick(5)
    cmd('weapons','target',{id:one.id})
    tick(26)
    assert.ok(!one.hull&&!two.hull)
    read();end()
    call(gamma)
    const button=label=>hail().options.find(o=>o.label===label)
    const readyHints=e.snapshot().hail.hints
    if(enhanced){
      assert.deepEqual(readyHints.slice(0,2),['Report ready for your first mission','Ask for more time'])
      await say('We need another minute. Hold our departure, please.')
      report.interpretation=hail().suggested&&hail().options.find(o=>o.id===hail().suggested)?.label
      if(hail().suggested)assert.equal(e.snapshot().hail.hints,undefined)
      if(report.interpretation==='No.')await say('confirm')
      else if(button('No.'))comm('reply',button('No.').id)
    }else {
      assert.equal(readyHints,undefined)
      comm('reply',button('No.').id)
    }
    assert.match(hail().lines.at(-1).text,/when you are ready/)
    call(gamma)
    if(live&&enhanced)await speakToOfficer(d)
    if(enhanced&&button('Yes.')){
      if(out.live)out.live.suggested=hail().options.find(o=>o.id===hail().suggested)?.label
      if(hail().suggested===button('Yes.').id)await say('confirm')
      else await say('Yes')
    }else if(!enhanced)comm('reply',button('Yes.').id)
    report.assignment=hail().lines.findLast(l=>l.speaker!==p.name&&l.text.includes('Dock with JC-88'))?.text
    assert.ok(report.assignment)
    tick(.2)
    report.hull=p.hull
    report.seconds=Number(s.time.toFixed(1))
    if(watch&&enhanced){
      report.record=e.story.hailCast.actors[gamma.id].context.record
      report.log=bridge.log.filter(l=>/Witness-1|Tender-7|anonymous|summary|countersigned/i.test(l.text)).map(l=>l.text)
    }
    if(enhanced&&!online&&!device){
      if(watch)assert.match(report.record,privateCopy?/Anonymised/:collectOurselves?/aboard Atlantis/:/collected by Tender-7/)
      else{
        assert.match(report.diagnostic,/Below 100%/)
        assert.equal(report.supply.waypoint,'WP 1')
      }
      assert.equal(report.interpretation,'No.')
    }
    if(full||flags.has('--through-jump'))report.secondLeg=await secondLeg()
    const rescue=async()=>{
      if(!enhanced){
        report.rescue={reply:hail().lines.at(-1).text}
        return
      }
      if(d.remaining>=3)report.rescue=await askForMark('JC-88, give us a waypoint for the rescue rendezvous. We will pick our own course.',
        'Mark the pickup point',{x:100,y:2100})
      if(d.remaining>=6){
        const reassurance=await say("JC-88, our helm's shaken. Can you give them a few words to get us home?")
        report.approach=reassurance?.text
      }
      const spoken=report.approach||report.rescue?.confirmation||report.rescue?.reply
      if(voice&&spoken&&meter.speech<speechLimit)await render(e,hail(),'jc-88',spoken)
      return bridge.waypoints.find(w=>w.name===report.rescue?.waypoint)
    }
    const debrief=async()=>{
      if(!enhanced||report.record==='Yard copy only')return
      if(!watch){
        assert.match(hail().lines.at(-1).text,/just stamped your tag/)
        assert.equal(bridge.log.filter(l=>l.text.includes('stamped the brass tag')).length,1)
        if(d.remaining>=3){
          const answer=await say('Gamma, how far along is the analysis? Do you know what caused that anomaly?')
          report.debrief={reply:answer?.text}
          if(qwen){
            assert.match(answer.text,/still in progress|no conclusions/i)
            report.debrief.tag=(await say('Now that we made it, what happens to our brass tag?')).text
            assert.match(report.debrief.tag,/Stamped and on the rail/i)
          }
        }
        return
      }
      const actor=e.story.hailCast.actors[gamma.id]
      const finding=actor.context.finding
      assert.ok(finding,'The debrief should reflect the record that survived.')
      const ask='What did the second record change?'
      assert.ok((await d.converse(ask))?.choice)
      assert.ok(hail().lines.at(-1).text.includes(finding))
      report.debrief={finding}
      if(d.remaining>=3){
        await say('Please file a correction under your own name about your conduct in the inquiry. Let Ren decide what to do with it.')
        const option=hail().options.find(o=>o.offer&&o.label==="File Ives's correction")
        if(option){
          comm('reply',option.id)
          report.debrief.filed=hail().lines.at(-1).text
          assert.match(report.debrief.filed,/One signature/)
          assert.ok((await d.converse('What did Bell say?'))?.choice)
        }
      }
      if(!online&&!device)assert.ok(report.debrief.filed)
    }
    if(full)report.finish=await finishFlight({s,e,p,helm,cmd,tick,hail,call,end,jc,gamma,named,fly,debrief,rescue:watch?null:rescue})
    if(full&&!watch&&enhanced&&!online&&!device)assert.equal(report.rescue?.waypoint,'WP 2')
    if(enhanced)report.rulings=e.story.hailCast.decisions.map(r=>r.decision)
    return report
  }finally{d.cancel();mission.dispose(e)}
}
function ability(hail){
  return {officer:hail.officer,aside:hail.lines.at(-1)?.aside}
}

// Keep stdout machine-readable. The person setting up the TV should be
// able to judge the speech overhead without digging through the flight log.
function radioSummary(){
  console.error('\nLocal radio check passed. Qwen3.5-4B Q4_K_M answered both contacts.')
  console.error('The GM refused the shortcut and free missiles. The power check and approved WP 1 worked.')
  console.error('JC-88’s toast for the Tin Ducks — '+out.atlantis.toast)
  if(!out.transcription)return
  console.error(`Whisper took ${out.transcription.ms} ms for “${out.transcription.text}”`)
  const voices=out.audio.filter(a=>a.label!=='test-crew')
  for(const {label,firstAudioMs,seconds,elapsedMs} of voices){
    const rate=seconds*1000/Math.max(1,elapsedMs)
    console.error(`${label==='jc-88'?'JC-88':'Gamma'} delivered its first audio in ${firstAudioMs} ms and generated ${rate.toFixed(2)} seconds of speech per second.`)
  }
  if(voices.some(take=>take.elapsedMs>=take.seconds*1000))
    console.error('Speech fell behind playback. Try Quick or turn off Officer voices.')
  console.error('Synthetic input only. Test the microphone and check the Performance HUD during a call on the TV.')
}

try{
  if(device)local=await macOfficers()
  if(!radioCheck)out.original=await trial(false)
  if(qwen){
    const settings={radioLoad:flags.has('--cpu')?0:1,voice}
    local=await prepareRadio({home:routes.atlantisHome,settings,signal:radio.signal,textOnly:!voice,
      progress:step=>console.error('Preparing',step),lost:()=>radio.abort()})
    if(voice)assert.ok(local.speaker,'Install the ZONOS3 voice files before the voice check.')
  }
  const result=out[watch?'firstWatch':'atlantis']=await trial(true)
  if(qwen)assert.ok(!out.requests.some(r=>r.error)&&!out.lines.some(l=>l.failed),'Local radio request failed.')
  if(result.failedAt)process.exitCode=1
  else if(qwen&&radioCheck)out.radioPassed=true
  else if(!radioCheck){
    if(watch)assert.deepEqual(out.original.orders,result.orders)
    else {
      assert.match(result.orders[0],/seven systems to 100%.*clearance/)
      assert.deepEqual(out.original.orders.slice(1),result.orders.slice(1))
    }
    assert.equal(out.original.assignment,result.assignment)
    assert.equal(out.original.secondLeg?.accepted,result.secondLeg?.accepted)
    assert.equal(out.original.finish?.outcome,result.finish?.outcome)
    if(!watch){
      assert.match(result.carrier,/JC-88.*amber light/)
      assert.deepEqual(out.original.finish,result.finish)
    }
    out.sameOrders=true
    out.extraSeconds=Number((result.seconds-out.original.seconds).toFixed(1))
  }
}finally{
  radio.abort()
  await local?.dispose?.()
  const report=JSON.stringify(out,null,2)
  if(folder)await writeFile(join(folder,'report.json'),report+'\n')
  console.log(report)
  if(out.radioPassed)radioSummary()
}
