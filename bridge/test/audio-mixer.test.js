import test from 'node:test'
import assert from 'node:assert/strict'
import resources from '../legacy/resources.json' with {type:'json'}
import { audioDefaults, configureAudio } from '../client/audio-settings.js'
import { FlightSound } from '../client/flight-sound.js'
import { Music, playlists, resourceURL } from '../client/music.js'
import { cueType, MissionAudio } from '../client/mission-audio.js'

const delay = ()=>new Promise(resolve=>setImmediate(resolve))
const voice='audio/scenario/34/sa_34_WelcomeToTiberius.ogg'
const effect='sfx/laser.wav'

function harness(t,read) {
  const starts=[], requests=[]
  const original=globalThis.document
  globalThis.document={hidden:false}
  t.after(()=>{if(original===undefined)delete globalThis.document;else globalThis.document=original})
  t.mock.method(globalThis,'fetch',async (url,{signal})=>{
    const name=decodeURIComponent(url).split('/classic/resources/')[1]
    requests.push(name)
    return {ok:true,arrayBuffer:async()=>read ? read(name,signal) : name}
  })
  const param=()=>({value:1,setTargetAtTime(v){this.value=v},setValueAtTime(v){this.value=v},
    linearRampToValueAtTime(v){this.value=v},cancelScheduledValues(){}})
  const connect=node=>node
  const ctx={state:'running',currentTime:10,
    createGain:()=>({connect,gain:param()}),createStereoPanner:()=>({connect,pan:param()}),
    createBufferSource:()=>({connect,playbackRate:param(),start(at=0,offset=0){this.offset=offset;starts.push(this)},
      stop(at=ctx.currentTime){this.stopped=at}}),
    decodeAudioData:async name=>({name,duration:120})}
  const state={status:'running',settings:{...audioDefaults},game:{time:0,musicThreat:0,classic:true,player:{id:'player',x:0,y:0,heading:0},
    events:[],objects:[],classicSoundCues:[]}}
  function cue(file) {
    const cues=state.game.classicSoundCues
    cues.push({id:cues.length+1,at:state.game.time,file})
  }
  return {ctx,requests,starts,state,cue}
}

test('all bundled tracks and all 208 scenario recordings are addressable through the original resource tree',()=>{
  const paths=Object.keys(resources).filter(path=>/^resources\/.*\.(wav|ogg)$/i.test(path)).map(path=>path.slice(10))
  const all=Object.values(playlists).flat()
  assert.equal(all.length,10)
  assert.deepEqual(all.sort(),paths.filter(a=>a.startsWith('music/')).sort())
  assert.equal(paths.filter(p=>p.startsWith('audio/scenario/')).length,208)
  assert.equal(paths.filter(p=>p.startsWith('sfx/')).length,14)
  for(const path of paths) {
    assert.ok(cueType(path),path)
    assert.equal(decodeURIComponent(resourceURL(path)),'/classic/resources/'+path)
  }
  for (const path of ['https://example.test/voice.ogg','../sfx/laser.wav','sfx/../laser.wav','music/unknown.ogg',
    'audio/scenario/33/unsafe.ogg?url=x','audio/scenario/33/../../../file.ogg','//audio/scenario/33/test.ogg'])assert.equal(cueType(path),undefined)
})

test('music rotates without repeats, ducks speech, crossfades both directions, stops on hold and resumes at the right offset',async t=>{
  const {ctx,starts,state}=harness(t)
  const music=new Music(ctx,ctx.createGain())
  for(let i=0;i<5;i++){
    music.update(state)
    await delay()
    assert.equal(starts.length,i+1)
    assert.ok(playlists.ambient.includes(starts[i].buffer.name))
    if(i<4)starts[i].onended()
  }
  assert.equal(new Set(starts.map(s=>s.buffer.name)).size,5)
  music.update(state,{speaking:true})
  assert.ok(music.bus.gain.value<.1)
  state.game.musicThreat=20000
  state.game.time=3
  music.update(state)
  await delay()
  assert.ok(playlists.combat.includes(starts[5].buffer.name))
  assert.ok(starts[4].stopped>ctx.currentTime)
  ctx.currentTime+=.5
  state.status='paused'
  music.update(state)
  assert.equal(starts[4].stopped,ctx.currentTime)
  assert.equal(starts[5].stopped,ctx.currentTime)
  state.status='running'
  music.update(state)
  assert.equal(starts[6].offset,.5)
  state.game.time=140
  state.game.musicThreat=0
  music.update(state)
  await delay()
  assert.ok(playlists.ambient.includes(starts[7].buffer.name))
  state.replay={revision:1,hold:true}
  music.update(state)
  assert.ok(starts.every(s=>s.stopped!=null||starts.indexOf(s)<4))
  state.settings.musicVolume=0
  state.replay.hold=false
  music.update(state)
  await delay()
  assert.equal(starts.length,8)
  state.status='ended'
  music.update(state)
  assert.equal(music.track,null)
})

test('a cancelled or failed music download cannot start in the lobby or retry each frame',async t=>{
  const job=Promise.withResolvers()
  const {ctx,starts,requests,state}=harness(t,()=>job.promise)
  const music=new Music(ctx,ctx.createGain())
  music.update(state)
  music.update(state)
  assert.equal(requests.length,1)
  state.status='lobby'
  music.update(state)
  job.resolve('retired')
  await delay()
  assert.equal(starts.length,0)
  t.mock.method(globalThis,'fetch',async()=>{requests.push('failed');throw Error('offline')})
  state.status='running'
  music.update(state)
  await delay()
  for(let i=0;i<100;i++)music.update(state)
  assert.equal(requests.length,6)
})

test('Lua preserves repeated same-tick effects and ordered speech through pause and victory',async t=>{
  const {ctx,starts,state,cue}=harness(t)
  const script=new MissionAudio(ctx,ctx.createGain())
  cue(effect);cue(effect);cue(voice);cue(voice)
  script.update(state)
  script.update(state)
  await delay()
  assert.equal(starts.length,3)
  assert.equal(starts.filter(s=>s.buffer.name===effect).length,2)
  assert.equal(script.speaking,true)
  ctx.currentTime+=2
  state.status='paused'
  script.update(state)
  assert.equal(starts.filter(s=>s.stopped).length,3)
  state.status='running'
  script.update(state)
  await delay()
  assert.equal(starts[3].offset,2)
  state.status='ended'
  cue('sfx/shield_down.wav')
  script.update(state)
  starts[3].onended()
  await delay()
  assert.deepEqual(starts.slice(4).map(s=>s.buffer.name).sort(),[voice,'sfx/shield_down.wav'])
  script.update(state)
  state.status='lobby'
  script.update(state)
  assert.equal(script.queue.length,0)
  assert.equal(script.current,null)
})

test('mute, seek, hidden tabs and stale packets never unleash a backlog of script sounds',async t=>{
  const {ctx,starts,state,cue}=harness(t)
  const script=new MissionAudio(ctx,ctx.createGain())
  cue(effect)
  script.update(state,false)
  document.hidden=true
  cue(voice)
  script.update(state)
  document.hidden=false
  state.replay={revision:2}
  cue(effect)
  script.update(state)
  state.settings.missionVolume=0
  cue(voice)
  script.update(state)
  state.settings.missionVolume=100
  cue(effect)
  state.game.time=50
  script.update(state)
  await delay()
  assert.deepEqual(starts,[])
  cue(playlists.ambient[0])
  script.update(state)
  await delay()
  assert.equal(script.music,true)
  assert.equal(starts.length,1)
  script.stop()
})

test('story ships use actual impulse, engine power, shield changes and modern torpedo launches',async t=>{
  const {ctx,starts,state}=harness(t)
  const flight=new FlightSound(ctx,ctx.createGain())
  const ship=state.game.player
  state.game.classic=false
  ship.systems={engines:{health:100,power:100}}
  ship.shieldsUp=false
  flight.update(state,false)
  await delay()
  assert.ok(starts[0].loop)
  const idle=starts[0].playbackRate.value
  ship.impulseSpeed=2
  ship.shieldsUp=true
  state.game.events=[{id:1,time:.1,type:'fire',from:{x:0,y:0},weapon:'torpedo'}]
  state.game.time=.1
  flight.update(state,false)
  await delay()
  assert.ok(starts[0].playbackRate.value>idle)
  assert.deepEqual(starts.slice(1).map(s=>s.buffer.name).sort(),['sfx/rlaunch.wav','sfx/shield_up.wav'])
  ship.systems.engines.power=0
  flight.update(state,false)
  assert.ok(starts[0].stopped)
  state.status='ended'
  flight.update(state,false)
  assert.ok(starts.every(s=>s.stopped))
  const mix={...audioDefaults}
  configureAudio(mix,{volume:138,musicVolume:-4,effectsVolume:81.5,missionVolume:NaN})
  assert.deepEqual(mix,{volume:100,musicVolume:0,effectsVolume:82,missionVolume:100})
})

test('terminal hull impact sounds once on the TV without replay after reconnect, mute or seek',async t=>{
  const {ctx,starts,state}=harness(t)
  const flight=new FlightSound(ctx,ctx.createGain())
  const g=state.game
  flight.update(state,false)
  g.shipLoss={id:11,at:.15}
  g.time=.15
  g.classicWaiting=true
  state.status='ended'
  for(let i=0;i<4;i++)flight.update(state,false)
  await delay()
  assert.deepEqual(starts.map(source=>source.buffer.name),['sfx/explosion.wav'])
  assert.ok(starts[0].playbackRate.value<1)
  flight.stop()
  assert.ok(starts[0].stopped)
  flight.update(state,false)
  new FlightSound(ctx,ctx.createGain()).update(state,false)
  state.status='running'
  g.classicWaiting=false
  delete g.shipLoss
  g.time=1
  flight.update(state,false)
  state.replay={revision:1}
  g.shipLoss={id:21,at:1.1}
  g.time=1.1
  flight.update(state,false)
  await delay()
  assert.equal(starts.length,1)
})
