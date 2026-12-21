import assert from 'node:assert/strict'
import test from 'node:test'
import {markHull,mendHull} from '../client/damage-zones.js'
import {screenConfig} from '../client/screens.js'
import {calibrationCues} from '../client/space/windows/calibration.js'
import {screenControls,screenPanel} from '../client/ui/screens-ui.js'
import {Radio} from '../client/radio.js'
import {WindowSound} from '../client/window-sound.js'
import {foleyNames,foleyRate,renderFoley} from '../client/window-foley.js'

// Only retain the graph and PCM in memory. No audio device or microphone.
function silentContext() {
  const starts=[]
  const param=()=>({value:1,setTargetAtTime(value){this.value=value}})
  function connect(node){this.output=node;return node}
  return {
    state:'running',currentTime:20,starts,addEventListener(){},destination:{},
    createGain:()=>({connect,gain:param()}),createAnalyser:()=>({connect}),
    createStereoPanner:()=>({connect,pan:param()}),
    createBuffer:(count,n,rate)=>({channels:[],duration:n/rate,copyToChannel(data,i){
      assert.ok(i<count && data.length===n)
      this.channels[i]=data
    }}),
    createBufferSource:()=>({connect,start(at){this.at=at;starts.push(this)},stop(at){this.stopAt=at}})
  }
}
function setup(config={},preview='off') {
  const ctx=silentContext(),mixer=new WindowSound(ctx,ctx.createGain())
  const device={id:'first',test:preview,testAge:0,online:true,config:screenConfig(config)}
  const game={time:0,player:{id:'pilot',x:0,y:0,heading:56,hull:100,glassRepair:1},events:[],damageZones:{}}
  const state={status:preview==='off'?'running':'lobby',settings:{klaxon:true},screens:{devices:[device]},game}
  const update=(audible=true,speaking=false)=>mixer.update(state,audible,speaking)
  function strike(bearing,damage=17,target='pilot',absorbed=0) {
    const heading=56,a=(bearing+heading)*Math.PI/180
    const event={type:'impact',id:game.events.length+1,time:game.time,heading,hullDamage:damage,absorbed,
      from:{x:Math.sin(a),y:Math.cos(a)},to:{id:target,x:0,y:0}}
    game.events.push(event)
    markHull(game,event,324,'pilot')
    update()
  }
  function advance(dt){ctx.currentTime+=dt;game.time+=dt}
  const voices=name=>[...mixer.playing].filter(v=>!name || v.name===name)
  return {ctx,mixer,device,state,game,update,strike,advance,voices}
}

test('the screen editor retains an explicit TV sound preference when replacing presets',t=>{
  assert.equal(screenConfig().windowSound,true)
  assert.equal(screenConfig({windowSound:'false'}).windowSound,true)
  const {state,device}=setup({windowSound:false})
  const ui={stack:['screens']},events={},sent=[]
  const sheet={addEventListener:(key,fn)=>events[key]=fn}
  const controls=screenControls({sheet,ui,send:msg=>sent.push(msg),notify:assert.fail,refresh(){}})
  controls.sync({...state,tv:true})
  const click=(sc,value)=>events.click({target:{closest:()=>({dataset:{sc,value}})}})
  click('edit',device.id)
  click('tab','effects')
  assert.match(screenPanel({...state,tv:true},ui),/data-value="windowSound" aria-checked="false">Sound on main TV/)
  click('presets')
  events.change({target:{matches:()=>true,dataset:{},name:'preset',value:'aft-pair'}})
  t.mock.method(globalThis,'FormData',function(){return new Map()})
  events.submit({target:{closest:()=>true},preventDefault(){}})
  assert.equal(sent[0].config.preset,'aft-pair')
  assert.equal(sent[0].config.windowSound,false)
  controls.sync({...state,tv:true,screens:{devices:[]}})
})

test('one lobby packet schedules the complete take, without doubling mirrored outputs or mutating the mission',()=>{
  const {ctx,state,device,update,voices,advance}=setup({},'damage')
  const second={...device,id:'second'}
  state.screens.devices.push(second)
  state.game=null
  const before=structuredClone(state)
  update()
  assert.deepEqual(state,before)
  const {hits,restoreAt}=calibrationCues.damage
  assert.equal(voices('shield').length,1)
  assert.equal(voices('shield')[0].when,20+hits[0].at)
  assert.deepEqual(voices('hull').map(v=>v.when),hits.slice(1).map(h=>20+h.at))
  assert.equal(voices('hinge').length,2)
  for(const name of ['eject','fracture','fire','arc','steam'])assert.ok(voices(name).length,name)
  for(const name of ['splice','seal'])assert.equal(voices(name)[0].when,20+restoreAt)
  const count=ctx.starts.length
  advance(hits[0].at+.1)
  device.online=false
  second.testAge=hits[0].at+.1
  second.config={...device.config,yaw:30}
  update()
  assert.equal(ctx.starts.length,count)
  assert.ok(voices().every(v=>v.owners.size===1 && v.owners.has(second.id)))
  second.test='off'
  update()
  assert.equal(voices().length,0)
  assert.ok(ctx.starts.every(src=>src.stopAt<=ctx.currentTime+.1 && src.output.gain.value===0))
  assert.ok(ctx.starts[0].stopAt>ctx.currentTime)
})

test('paused previews obey the panel, material and master switches and cannot replay stale cues',()=>{
  const {state,device,ctx,voices,update,mixer,advance}=setup({preset:'port-2',blank:true,sparks:false,steam:false,fire:false},'repair')
  state.status='paused'
  state.replay={hold:true,revision:1}
  device.testAge=.4
  update()
  assert.deepEqual(voices().map(v=>v.name).sort(),['fracture','hinge','hull','refit','seal','splice'])
  assert.ok(voices().every(v=>v.gain.output.pan.value<0))
  assert.ok(Math.abs(voices('seal')[0].when-(20+calibrationCues.repair.restoreAt-.4))<1e-6)
  advance(1.2)
  update(false)
  assert.equal(voices().length,0)
  update(true,true)
  assert.ok(mixer.bus.gain.value<.3)
  assert.deepEqual(voices().map(v=>v.name).sort(),['refit','seal','splice'])
  device.config.windowSound=false
  update()
  assert.equal(voices().length,0)
  device.config.windowSound=true
  device.testAge=9
  update()
  const n=ctx.starts.length
  for(const test of ['identify','grid','repaired','off']){device.test=test;update()}
  assert.equal(ctx.starts.length,n)
  device.test='alert'
  device.testAge=.01
  update()
  update()
  assert.equal(voices('alert').length,1)
  state.settings.klaxon=false
  update()
  assert.equal(voices().length,0)
  state.settings.klaxon=true
  update()
  assert.equal(voices().length,0)
})

test('a ship-relative hit matches only its physical slot, and remembered events stay silent on seeks and reconnects',()=>{
  const {state,device,ctx,voices,update,advance,strike,game}=setup({preset:'port-1'})
  update()
  advance(.1)
  for(const bearing of [0,90,180,240,270])strike(bearing)
  strike(300,18,'target')
  assert.equal(ctx.starts.length,0)
  strike(300,0,'pilot',16)
  assert.equal(voices().length,1)
  assert.equal(voices('shield').length,1)
  advance(.14)
  strike(300)
  assert.ok(voices('hinge').length && voices('fracture').length)
  assert.ok(voices().every(v=>v.gain.output.pan.value<0))
  const n=ctx.starts.length
  update()
  device.online=false
  update()
  device.online=true
  update()
  device.config.blank=true
  update()
  device.config.blank=false
  update()
  state.replay={revision:4,hold:true}
  advance(.1)
  update()
  state.replay={revision:5,hold:false}
  game.time-=.1
  update()
  advance(.1)
  update()
  assert.equal(ctx.starts.length,n)
})

test('staggered breakers, pipe pressure and exposed repairs use actual trips, without ejecting the same cover twice',()=>{
  const {voices,update,strike,advance,game}=setup()
  update()
  advance(1)
  strike(90,51)
  assert.equal(voices('hinge').length,1)
  assert.equal(voices('steam').length,0)
  advance(.4)
  update()
  assert.equal(voices('steam').length,1)
  assert.equal(voices('eject').length,0)
  advance(.4)
  update()
  assert.equal(voices('eject').length,1)
  assert.ok(voices().every(v=>v.gain.output.pan.value>0))
  advance(1)
  mendHull(game)
  update()
  assert.equal(voices('splice').length,1)
  assert.equal(voices('seal').length,1)
  advance(1.6)
  update()
  assert.equal(voices('refit').length,0)
  advance(3)
  strike(90,51)
  advance(.4)
  update()
  advance(.4)
  update()
  assert.equal(voices('hinge').length,2)
  assert.equal(voices('eject').length,1)
  assert.equal(voices('steam').length,4)
})

test('another breach interrupts a seal before the cover can latch',()=>{
  const {voices,update,strike,advance,game}=setup({panelRepair:'refit'})
  update()
  advance(1)
  strike(90)
  advance(1)
  mendHull(game)
  update()
  const [seal]=voices('seal')
  assert.ok(seal)
  advance(.84)
  update()
  assert.equal(voices('seal').length,1)
  strike(90)
  assert.equal(seal.gain.gain.value,0)
  assert.equal(voices('splice').length,0)
  advance(.8)
  update()
  assert.equal(voices('refit').length,0)
})

test('a hidden wall, a bare viewport and a disabled receiver cannot turn global damage into local sound',()=>{
  const {state,device,ctx,update,advance,strike}=setup()
  state.screens.devices=[
    {blank:true},{preset:'viewport'},{panels:0,glass:0,cracks:false},{windowSound:false},
    {preset:'glass',offsetX:100}
  ].map((c,id)=>({...device,config:screenConfig(c),id}))
  update()
  advance(.1)
  strike(90)
  advance(.5)
  update()
  assert.equal(ctx.starts.length,0)
})

test('the TV routes through its own effects bus and the crew has no projector audio graph',t=>{
  const globals={localStorage:{getItem(){}},document:{hidden:false,addEventListener(){}},
    window:{addEventListener(){}},AudioContext:class {constructor(){return silentContext()}}}
  for(const [key,value] of Object.entries(globals)) {
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>old?Object.defineProperty(globalThis,key,old):delete globalThis[key])
  }
  const {state}=setup({},'alert')
  state.game=null
  state.settings.effectsVolume=48
  const phone=new Radio(),tv=new Radio()
  tv.tv=true
  assert.equal(phone.unlock(),true)
  assert.equal(phone.windows,undefined)
  assert.equal(tv.unlock(),true)
  tv.setVolume(.63)
  tv.updateTV(state)
  assert.equal(tv.windows.bus.output,tv.effectsBus)
  assert.equal(tv.effectsBus.gain.value,.48)
  assert.equal(tv.master.gain.value,.63)
  assert.equal(tv.ctx.starts.length,1)
  tv.mute(true)
  assert.equal(tv.master.gain.value,0)
  assert.equal(tv.windows.playing.size,0)
  tv.mute(false)
  assert.equal(tv.ctx.starts.length,1)
  state.settings.effectsVolume=0
  state.screens.devices[0].test='damage'
  tv.updateTV(state)
  assert.equal(tv.ctx.starts.length,1)
  tv.stopMix()
  assert.equal(tv.windows.tracks.size,0)
})

test('short cached takes start and end at rest, and a complete damage mix has headroom',()=>{
  let bytes=0
  for(const name of foleyNames) {
    const pcm=renderFoley(name)
    bytes+=pcm.byteLength
    const peak=pcm.reduce((m,s)=>Math.max(m,Math.abs(s)),0)
    assert.ok(peak>.15 && peak<1,name)
    assert.ok(!pcm[0] && !pcm.at(-1),name)
  }
  assert.ok(bytes<2*1024*1024)
  const {update,voices}=setup({},'damage')
  update()
  const mix=new Float32Array(foleyRate*calibrationCues.damage.end)
  for(const v of voices()) {
    const at=Math.round((v.when-20)*foleyRate)
    v.source.buffer.channels[0].forEach((x,i)=>mix[at+i]+=x*v.gain.gain.value)
  }
  const peak=mix.reduce((m,s)=>Math.max(m,Math.abs(s)),0)
  assert.ok(peak>.2 && peak<.7,peak)
  assert.ok(mix.subarray(-foleyRate).every(x=>!x))
})
