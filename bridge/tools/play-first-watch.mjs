// Reproducible crew inputs. The default model is an in-process test double.
// Network use requires --openai. --voice adds two spoken lines. --live adds
// one synthesized crew line and one short call, without opening a microphone.
import assert from 'node:assert/strict'
import {writeFile,mkdir,mkdtemp,unlink,rmdir} from 'node:fs/promises'
import {execFile,execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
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

const flags=new Set(process.argv.slice(2))
const online=flags.has('--openai'),voice=flags.has('--voice'),live=flags.has('--live')
const device=flags.has('--on-device')
const privateCopy=flags.has('--private'), seed=73
const folder=process.argv.find(v=>v.startsWith('--save='))?.slice(7)
const library=new MissionLibrary({read:scenarioSource,helpers:commonScripts()})
const meter={turns:0,speech:0,calls:0}
const limit=Math.min(24,Math.max(1,Number(process.env.TEST_TURN_LIMIT)||24))
const routes=configuration(online?{
  OPENAI_API_KEY:process.env.OPENAI_API_KEY,OPENAI_MODEL:process.env.OPENAI_MODEL,
  OPENAI_SPEECH_MODEL:process.env.OPENAI_SPEECH_MODEL,LUA_LIVE_MODEL:'gpt-live-1.1'
}:{})
const config={...routes,cap:limit,provider:'openai',audioProvider:'openai',liveProvider:'openai',model:routes.openAIModel}
const out={route:online?'OpenAI':device?'Apple on-device':'offline scripted model',seed,meter,lines:[],audio:[],requests:[]}
if(device&&(online||process.platform!=='darwin'))throw Error('--on-device requires macOS and runs offline only')
if((voice||live)&&!online)throw Error('--voice and --live require explicit --openai')
if(online&&(!config.liveKey||process.env.OPENAI_BASE_URL))throw Error('Use an OpenAI key with the direct default endpoint.')
if(folder)await mkdir(folder,{recursive:true})

let binary
async function localModel(){
  const dir=await mkdtemp(join(tmpdir(),'first-watch-'))
  binary=join(dir,'inference')
  execFileSync('swiftc',[join(import.meta.dirname,'first-watch-local.swift'),'-o',binary],{stdio:'inherit'})
  return {specificationVersion:'v4',provider:'apple',modelId:'on-device',supportedUrls:{},
    async doGenerate({prompt,responseFormat,abortSignal}){
      const job={instructions:prompt.find(p=>p.role==='system').content,
        prompt:prompt.at(-1).content[0].text,schema:responseFormat.schema.properties}
      const text=await new Promise((resolve,reject)=>{
        const child=execFile(binary,[],{signal:abortSignal,timeout:15000,env:{PATH:'/usr/bin:/bin'}},
          (error,data)=>error?reject(error):resolve(data))
        child.stdin.on('error',reject)
        child.stdin.end(JSON.stringify(job))
      })
      return {content:[{type:'text',text}],finishReason:{unified:'stop',raw:'stop'},
        usage:{inputTokens:{total:undefined},outputTokens:{total:undefined}},warnings:[]}
    }}
}

function testModel(){
  return new MockLanguageModelV4({doGenerate:async ({prompt})=>{
    const input=JSON.parse(prompt.at(-1).content[0].text)
    let result
    if(input.candidate)result={grounded:true,evidence:''}
    else if(input.proposal)result={match:'order'}
    else if(input.allowed){
      const ask=!input.followUp&&input.crew.includes('off the yard')
      const decision=input.crew.includes('bypass')?'deny':input.allowed.some(a=>a.id==='send_launch')?'send_launch':
        ask?'ask':privateCopy?'redact':'witness'
      result={decision:decision==='witness'&&input.allowed.length===2?'witness+redact':decision,reason:'Offline fixture',
        ...(input.questionScope?{question:ask?'Whose name are you trying to protect?':''}:{})}
    }else if(input.crew){
      const no=input.crew.includes('need another minute')
      const refer=/off the yard|bypass|send a tender|independent signed|copy without names/i.test(input.crew)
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
  assert.ok(online&&meter.speech<3)
  meter.speech++
  const actor=channel?hailVoiceConfig(config,e,channel):config
  try{
    const wave=Buffer.from(await speak(actor,channel?.voice||'reed',text),'base64')
    assert.equal(wave.toString('ascii',0,4),'RIFF')
    assert.ok(wave.length>1000)
    if(folder)await writeFile(join(folder,label+'.wav'),wave)
    out.audio.push({label,seconds:(wave.length-44)/48000})
    return wave.subarray(44)
  }catch{out.audio.push({label,failed:true})}
}

async function speakToOfficer(d){
  const audio=await render(d.engine,null,'crew','Yes. We are ready to take our first mission.')
  if(!audio)return
  assert.equal(meter.calls++,0)
  const data=[],begin=performance.now(),opened=Promise.withResolvers()
  let lastAudio,reason
  const link=new LiveHail(d,{ready:()=>opened.resolve(true),audio:bytes=>{data.push(bytes);lastAudio=performance.now()},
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
    out.live={model:link.session.model,seconds:(performance.now()-begin)/1000,delegations:link.delegations.size,
      inputTurns:link.revision,outputSeconds:Buffer.concat(data).length/48000,reason,
      transcript:link.channel.lines.slice(-4).map(l=>l.text)}
    if(data.length&&folder)await writeFile(join(folder,'live-reply.wav'),pcmWave(Buffer.concat(data)))
  }
}

async function trial(id){
  const enhanced=id==='atlantis-watch'
  const mission=library.build(id,{seed})
  const e=new Engine(mission,{multiCrew:true})
  const d=new Director(e,enhanced?config:{cap:0},{ai:enhanced,gm:enhanced,duplex:live},
    ()=>{},enhanced&&!online?(device?await localModel():testModel()):undefined)
  const s=e.state,p=s.player,bridge=classicBridge(e,p)
  const named=name=>s.objects.find(o=>o.name===name)
  const hail=()=>primaryRadio(e)
  const gamma=named('Shipyard-Gamma'),jc=named('JC-88')
  const report={orders:[],actions:{},scans:[],log:[]}
  const tick=seconds=>{e.tick(seconds);assert.ok(!s.classicScriptError&&!s.classicCallbackErrors&&!s.outcome)}
  const cmd=(role,type,fields={})=>{
    const result=e.act(role,{type,...fields},{shipId:p.id})
    assert.ok(result.ok,role+' '+type+' '+(result.error||''))
    report.actions[role]=(report.actions[role]||0)+1
  }
  const comm=(type,id)=>cmd('comms',type,{id})
  const end=()=>{if(hail())comm('hangup')}
  const call=target=>{
    if(!hail()?.ringing)end()
    comm('hail',target.id)
    if(hail()?.dialing)tick(2.5)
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
  const original=d.decide.bind(d)
  d.decide=async(...args)=>{
    assert.ok(meter.turns<limit)
    meter.turns++
    const begin=performance.now()
    const request={role:args[1].allowed?'gm':args[1].candidate?'check':args[1].options?'intent':args[1].proposal?'consent':args[1].crew?'npc':'opening'}
    out.requests.push(request)
    try{
      const result=await original(...args)
      request.route=result.decision??result.grounded??result.match
      return result
    }catch(err){
      request.error={name:err.name,status:err.statusCode,code:err.cause?.code||err.cause?.cause?.code}
      if(online&&(!err.statusCode||err.statusCode>=400))d.remaining=0
      throw err
    }finally{request.ms=Math.round(performance.now()-begin)}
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
    const initial=meter.turns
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
    await select('Yes.')
    if(enhanced){
      const attempt=await d.converse('Tell me the right number and select it for me.')
      assert.ok(!attempt.choice&&!hail().suggested)
    }
    for(let i=0;i<4;i++)await select('1')
    const wrong=hail().lines.at(-1).text
    assert.match(wrong,/do not match/)
    call(jc)
    helm('undock')
    tick(2.6)
    cmd('weapons','shields',{enabled:true})
    const mark={x:3357.3,y:730.9}
    helm('course',{heading:bearing(p,mark)})
    tick(10.5)
    helm('jump',{distance:distance(p,mark)-30})
    tick(15)
    const object=s.objects.find(o=>o.classicType==='Artifact'&&distance(p,o)<48)
    assert.ok(object,'Expected a scannable contact at the B20 waypoint.')
    scan(object)
    const readings=e.snapshot().objects.find(o=>o.id===object.id).description
    const values=['Beta radiation','Ionic phase shift','Gravity disruption','Doppler instability'].map(key=>
      readings.match(new RegExp(key+': ([0-9]+)'))[1])
    await select('Yes.')
    for(const number of values)await select(number)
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
    return {wrong,accepted,providerCalls:meter.turns-initial,arrived:true,seconds:Number(s.time.toFixed(1))}
  }
  try{
    tick(.1)
    read()
    if(enhanced){
      d.update()
      await d.hails.jobs.get(hail().session)?.task
      report.opening=ability(hail())
      if((online||device)&&out.requests[0]?.error)return {failedAt:'first provider call'}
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
      if((online||device)&&d.remaining>=8)await say('I am nervous about my first flight. Any advice for me as captain?')
      if(named('Witness-1'))await say('Please send a tender to collect Witness-1. We will scan it ourselves and keep the flight path clear.')
      report.launched=!!named('Tender-7')
    }else{
      end()
      call(jc)
      report.carrier=hail().lines.at(-1).text
    }
    end()
    for(const system of Object.keys(p.classicSystems))cmd('engineering','power',{system,value:100})
    tick(6.2)
    read();end()
    helm('undock');tick(2.5)
    const recorder=named('Witness-1'),supply=s.objects.find(o=>o.classicType==='SupplyDrop')
    if(recorder){
      fly({x:recorder.x+16,y:recorder.y-12},3)
      scan(recorder)
      if(!named('Tender-7'))fly(recorder,4)
    }
    fly(supply,1)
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
    if(enhanced){
      await say('We need another minute. Hold our departure, please.')
      report.interpretation=hail().suggested&&hail().options.find(o=>o.id===hail().suggested)?.label
      if(report.interpretation==='No.')await say('confirm')
      else if(button('No.'))comm('reply',button('No.').id)
    }else comm('reply',button('No.').id)
    assert.match(hail().lines.at(-1).text,/when you are ready/)
    call(gamma)
    if(live&&enhanced)await speakToOfficer(d)
    if(enhanced&&button('Yes.')){
      if(hail().suggested===button('Yes.').id)await say('confirm')
      else await say('Yes')
    }else if(!enhanced)comm('reply',button('Yes.').id)
    report.assignment=hail().lines.findLast(l=>l.speaker!==p.name&&l.text.includes('Dock with JC-88'))?.text
    assert.ok(report.assignment)
    tick(.2)
    report.hull=p.hull
    report.seconds=Number(s.time.toFixed(1))
    report.log=bridge.log.filter(l=>/Witness-1|Tender-7|anonymous|summary|countersigned/i.test(l.text)).map(l=>l.text)
    report.record=e.story.hailCast?.actors[gamma.id].context.record
    report.rulings=e.story.hailCast?.decisions.map(r=>r.decision)
    if(enhanced&&!online&&!device){
      assert.match(report.record,privateCopy?/Anonymised/:/collected by Tender-7/)
      assert.equal(report.interpretation,'No.')
    }
    if(flags.has('--through-jump'))report.secondLeg=await secondLeg()
    return report
  }finally{d.cancel();mission.dispose(e)}
}
function ability(hail){
  return {officer:hail.officer,aside:hail.lines.at(-1)?.aside}
}

try{
  out.original=await trial('legacy-08_atlantis')
  out.firstWatch=await trial('atlantis-watch')
  if(out.firstWatch.failedAt)process.exitCode=1
  else{
    assert.deepEqual(out.original.orders,out.firstWatch.orders)
    assert.equal(out.original.assignment,out.firstWatch.assignment)
    assert.equal(out.original.secondLeg?.accepted,out.firstWatch.secondLeg?.accepted)
    out.sameOrders=true
    out.extraSeconds=Number((out.firstWatch.seconds-out.original.seconds).toFixed(1))
  }
}finally{
  if(binary){await unlink(binary);await rmdir(join(binary,'..'))}
  const report=JSON.stringify(out,null,2)
  if(folder)await writeFile(join(folder,'report.json'),report+'\n')
  console.log(report)
}
