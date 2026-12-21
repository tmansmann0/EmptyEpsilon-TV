import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { listenerCue, moodKeys } from '../client/acting.js'
import { Performance, articulation, emotions, speechLevel, dialogueEmotion } from '../client/performance.js'
import { reception, remoteImpact } from '../client/signal.js'
import { generateNPC, normalizeNPC, voiceOptions } from '../client/npc.js'
import { Room } from '../server/room.js'
import { recordings } from '../scenarios/recordings.js'
import { distress } from '../scenarios/impact.js'
import { performances } from '../scenarios/delivery.js'

function contact(overrides={}) {
  return {session:2,id:'alpha',onScreen:true,lines:[],...overrides}
}
const strike={time:0,id:17,damage:27,hullDamage:22,absorbed:5,from:{x:-6,y:0},to:{id:'alpha',x:0,y:0},weapon:'torpedo'}
const step=(face,hail,t,level=0,reduced=false)=>({...face.step(t*1000,level,null,hail,t,reduced,remoteImpact({hail},t,reduced))})
const span=values=>Math.max(...values)-Math.min(...values)

test('nonhuman acting cues blend through neutral, speech, listening and damage',()=>{
  const weight=p=>moodKeys.reduce((v,k)=>v+p[k],0)
  const direct=(emotion,intensity=1)=>contact({performance:{emotion,intensity,until:30}})
  for(const character of ['ghost','exuari','ktlitan']){
    const face=new Performance(character)
    for(const emotion of emotions) {
      const pose=face.step(0,0,null,direct(emotion,.8),null,false,null,true)
      assert.equal(weight(pose),emotion==='neutral'?0:.8)
      for(const key of moodKeys) assert.equal(pose[key],key.slice(4).toLowerCase()===emotion?.8:0)
    }
    const speaking=step(face,direct('relief'),.07,.6)
    assert.ok(speaking.moodGrief>0 && speaking.moodRelief>0 && speaking.jaw>0)
    const scripted=contact({delivery:{at:1,marks:[[0,'wary',.84]]}})
    assert.equal(face.step(1200,0,null,scripted,1.2,false,null,true).moodWary,.84)
    const offer=contact({listening:listenerCue('We can offer a truce.',2)})
    assert.ok(step(face,offer,2.6).moodRelief>.3)
    const challenge=contact({listening:listenerCue('Surrender!',3)})
    assert.ok(step(face,challenge,3.6).moodAnger>.35)
    const hit=contact({impact:{...strike,time:4}})
    const reaction=step(face,hit,4.23)
    assert.ok(reaction.moodSurprise>.5 && weight(reaction)<=1)
    for(let i=0;i<16;i++) step(face,direct('neutral'),5+i/10)
    assert.equal(weight(face.pose),0)
  }
})

test('named and generated rigs keep breathing, blinking and shifting attention while silent',()=>{
  for (const character of ['sela','voss','nera','human','osari']) {
    const face=new Performance(character)
    const hail=contact({npc:{seed:117}})
    const poses=Array.from({length:900},(_,i)=>step(face,hail,i/30))
    for (const key of ['breath','gazeX','shift']) assert.ok(span(poses.map(p=>p[key]))>.4,character+' '+key)
    assert.ok(poses.filter(p=>p.blink>.8).length>5)
    assert.ok(poses.every(p=>p.jaw===0 && p.teeth===0 && p.round===0 && p.wide===0))
    assert.ok(poses.every(p=>Object.values(p).every(Number.isFinite)))
    const direct=new Performance(character)
    assert.deepEqual(poses,Array.from({length:900},(_,i)=>step(direct,hail,i/30)))
  }
})

test('a hit closes the eyes, produces a visible search, and gives way to normal breathing with a closed mouth',()=>{
  const face=new Performance('voss'),hail=contact({impact:strike})
  const poses=Array.from({length:870},(_,i)=>step(face,hail,i/30,i<128?.45:0))
  assert.ok(poses[7].blink>.9)
  assert.ok(poses[7].pitch>.1)
  assert.ok(poses[181].gazeX<-.5 && poses[181].yaw<-.08)
  assert.ok(poses[240].gazeY<-.28 && poses[240].pitch>.02)
  assert.ok(poses[181].frown>poses[810].frown)
  assert.ok(poses.slice(134).every(p=>p.jaw===0 && p.teeth===0))
  assert.ok(span(poses.slice(680).map(p=>p.breath))>.7)
  assert.equal(remoteImpact({hail},9),null)
  const reduced=new Performance('voss')
  for(let i=0;i<240;i++) {
    const pose=step(reduced,hail,i/30,0,true)
    assert.equal(pose.blink+pose.breath+pose.shift+Math.abs(pose.yaw),0)
  }
})

test('scripted direction has valid clips and gives each spoken beat a distinct silent expression on seek',()=>{
  for(const [file,marks] of Object.entries(performances)){
    assert.ok(readFileSync(new URL('../client/assets/voice/'+file+'.mp3',import.meta.url)).length>5000)
    assert.equal(marks[0][0],0)
    assert.ok(marks.every(([at,,intensity],i)=>intensity>=0 && intensity<=1 && (!i || at>marks[i-1][0])))
    const current=contact({delivery:{at:20,marks}})
    for (const [at] of marks) {
      const pose=step(new Performance(file.split('-')[0]),current,20+at+.38)
      assert.ok(Object.values(pose).every(Number.isFinite),file)
    }
  }
  const story=contact({delivery:{at:17,marks:performances['voss-dry']}})
  const seek=at=>new Performance('voss').step(0,0,null,story,17+at,false,null,true)
  const memory=seek(3.6), threat=seek(7)
  assert.ok(memory.gazeY<-.5 && memory.frown>.6)
  assert.ok(threat.flare>.7 && threat.browFurrow>memory.browFurrow)
  assert.equal(memory.jaw+threat.jaw,0)
  story.performance={emotion:'relief',until:30,intensity:1}
  assert.ok(seek(7).smile>.6)
})

test('an officer holds a more confrontational gaze when the shot came from Epsilon',()=>{
  const sample=attacker=>step(new Performance('voss'),contact({impact:{...strike,attacker}}),10.26)
  const self=sample({player:true}),fleet=sample({sameFaction:true}),other=sample({})
  assert.ok(self.squint>fleet.squint && fleet.squint>other.squint)
  assert.ok(self.browFurrow>other.browFurrow)
  assert.ok(Math.abs(self.gazeX)<Math.abs(other.gazeX))
  assert.equal(self.jaw,0)
})

test('holding eye contact after a hit still shows a breath, a change of weight and a return to duty',()=>{
  const hail=contact({impact:{...strike,attacker:{player:true}}})
  const read=(character,time,channel=hail)=>new Performance(character).step(0,0,null,channel,time,false,null,true)
  const held=read('voss',9.61),released=read('voss',10.94)
  assert.ok(held.breath-released.breath>1.3 && released.pitch-held.pitch>.09)
  assert.ok(Math.abs(held.gazeX)<.1 && Math.abs(released.gazeX)<.1)
  assert.ok(Math.abs(released.shift-held.shift)>.5)
  assert.ok(read('voss',12.28).blink>.9)
  const report=read('voss',13.36)
  assert.ok(report.gazeY<-.5 && report.pitch>.1 && report.jaw===0)
  assert.ok(read('sela',14.1).gazeY<-.5)
  assert.ok(read('nera',11.12).gazeX<-.6)
  const graze=contact({impact:{...hail.impact,weapon:'beam',damage:1,hullDamage:0,absorbed:1}})
  const unhurt=read('voss',9.61,contact())
  assert.ok(Math.abs(read('voss',9.61,graze).breath-unhurt.breath)<.08)
  assert.ok(Math.abs(read('voss',10,graze).squint-unhurt.squint)<.1)
})

test('fear and concern have distinct cues and only Ghosts keep a full wary tilt',()=>{
  assert.equal(dialogueEmotion('I am afraid.'),'fear')
  assert.equal(dialogueEmotion('We are not afraid.'),null)
  assert.equal(dialogueEmotion('I am worried about the wounded.'),'concern')
  for(const species of ['human','osari','kraylor','arlenian','ghost','exuari','ktlitan']){
    const pose=emotion=>new Performance(species).step(0,0,null,
      {npc:{species},performance:{emotion,until:1}},null,false,null,true)
    const wary=pose('wary'), concern=pose('concern'), fear=pose('fear')
    assert.ok(species==='ghost'?wary.browBias>.5:wary.browBias<.3)
    assert.ok(concern.pitch>0 && fear.pitch<0 && fear.browRaise>concern.browRaise+.5)
    assert.equal(fear.moodConcern,0)
    assert.equal(fear.moodFear,1)
  }
})

test('offer, challenge, authored emotion and spoken syllables give different facial cues',()=>{
  const reaction=text=>{
    const hail=contact({listening:listenerCue(text,0)})
    const face=new Performance('sela')
    let pose
    for(let i=0;i<18;i++) pose=step(face,hail,i/30)
    return pose
  }
  const challenge=reaction('Surrender or we open fire.'),offer=reaction('Can we help?')
  assert.ok(challenge.browFurrow>offer.browFurrow+.4)
  assert.ok(offer.smile>challenge.smile+.23)
  assert.ok(challenge.browBias*offer.browBias<0)
  assert.equal(dialogueEmotion('We lost them.'),'grief')
  const face=new Performance('nera')
  const hail=contact({performance:{emotion:'relief',intensity:1,until:5},lines:[{speaker:'Nera',text:'You dare!'}]})
  const pose=face.step(0,.87,[0,1,.2,.7],hail,1,false,null,true)
  assert.ok(pose.smile>.6 && pose.jaw>.2 && pose.wide>.8)
  assert.equal(face.step(200,0,null,hail,2,false,null,true).jaw,0)
  assert.equal(speechLevel(null),0)
  assert.equal(speechLevel([.001,-.001]),0)
  assert.equal(speechLevel([.25,-.25]),1)
  const formant=hz=>{
    const bins=new Float32Array(1024).fill(-Infinity)
    bins[Math.round(hz*2048/48000)]=-16
    return articulation(bins,48000)
  }
  assert.ok(formant(1100)[0]>.9 && formant(2200)[1]>.9 && formant(5100)[2]>.9)
})

test('a remote hit only breaks up the relevant visible feed, and reduced motion suppresses dropout',()=>{
  const hail=contact({impact:strike}),base={brightness:1,fault:0,stress:0}
  const damaged=reception(base,remoteImpact({hail},.067))
  assert.ok(damaged.brightness<.15 && damaged.stress>.9)
  assert.equal(reception(base,remoteImpact({hail},.067,true)),base)
  for (const patch of [{onScreen:false},{ringing:true},{id:'other'}])
    assert.equal(remoteImpact({hail:{...hail,...patch}},.067),null)
})

test('every lead response, combat take and supporting voice has a bundled audio file',()=>{
  const paths=new Set()
  for (const [voice,lines] of Object.entries(recordings)) {
    paths.add(voice)
    for (const name of [...Object.keys(lines),...Object.keys(distress[voice])]) paths.add(voice+'-'+name)
  }
  for(const {id} of voiceOptions) paths.add(id+'-hail')
  assert.ok(paths.size>=104)
  for (const path of paths) {
    const bytes=readFileSync(new URL('../client/assets/voice/'+path+'.mp3',import.meta.url))
    assert.ok(bytes.length>5000,path)
    assert.ok(bytes.toString('ascii',0,3)==='ID3' || bytes[0]===255,path)
  }
})

test('scripted Dawn stays offline with keys present and hides the actor until explicitly on screen',async t=>{
  let calls=0
  const room=new Room({key:'mock',liveKey:'mock',cap:80,interval:60,saveDir:':memory:',
    routes:{provider:'openai'},liveTransport:()=>calls++,transcriber:()=>calls++},{code:'JOIN'})
  t.after(()=>room.close())
  const packets=[],errors=[]
  const client={tv:false,send:p=>packets.push(p),error:m=>errors.push(m)}
  room.attach(client)
  const send=a=>room.receive(client,a)
  await send({type:'join',role:'comms',name:'Player',code:'JOIN'})
  await send({type:'settings',patch:{ai:true,gm:true,ships:true,duplex:true}})
  await send({type:'select',id:'dawn',mode:'scripted'})
  await send({type:'start'})
  const {engine}=room
  assert.equal(room.settings.ai,false)
  assert.deepEqual(engine.snapshot().hail.lines,[])
  for (const type of ['liveStart','dictate','say','reply']) await send({type,text:'Hello'})
  assert.equal(errors.length,4)
  assert.ok(!packets.some(p=>p.type==='clip'))
  await send({type:'screen',enabled:false})
  assert.equal(packets.find(p=>p.type==='clip').url,'/assets/voice/sela.mp3')
  assert.equal(engine.snapshot().hail.portrait,undefined)
  assert.equal(engine.snapshot().hail.delivery,undefined)
  await send({type:'screen',enabled:true})
  assert.equal(engine.snapshot().hail.portrait,'/assets/portraits/sela.gif')
  assert.deepEqual(engine.snapshot().hail.delivery.marks,performances.sela)
  await send({type:'screen',enabled:false})
  assert.equal(engine.snapshot().hail.portrait,undefined)
  await send({type:'hangup'})
  assert.equal(engine.snapshot().hail,null)
  assert.equal(packets.filter(p=>p.type==='clip').length,1)
  assert.ok(packets.some(p=>p.type==='silence'))
  for(let i=0;i<55;i++)room.tick(50)
  assert.equal(room.status,'ended')
  assert.equal(room.director.remaining,80)
  assert.equal(room.speechCount,0)
  assert.equal(calls,0)
})

test('resolved NPCs round trip without recasting, and unsafe editor values are bounded',()=>{
  for(const species of ['human','osari']) for(const sex of ['male','female']) {
    const options={seed:1935827,species,sex}
    const npc=generateNPC(options)
    assert.deepEqual(npc,generateNPC(options))
    assert.deepEqual(normalizeNPC(JSON.parse(JSON.stringify(npc))),npc)
    const fixed=normalizeNPC({...npc,skin:'url(/other)',background:'https://outside.invalid',weight:2,age:-1})
    assert.equal(fixed.weight,1)
    assert.equal(fixed.age,0)
    assert.match(fixed.skin,/^#[0-9a-f]{6}$/)
    assert.ok(['voss','sela','nera'].includes(fixed.background))
  }
})
