import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
import {bindRangeCommit} from '../client/ui/range-commit.js'
import {Radio} from '../client/radio.js'

function slider(slider='throttle') {
  const input=Object.assign(new EventTarget(),{type:'range',dataset:{slider},isConnected:true,
    value:'100',disabled:false,hasAttribute:name=>name==='data-playhead' && !slider})
  const changes=[]
  bindRangeCommit(input)
  input.addEventListener('change',event=>{
    assert.ok(event.bubbles)
    changes.push(input.value)
  })
  const fire=(type,pointerType='touch')=>input.dispatchEvent(Object.assign(new Event(type,{bubbles:true}),{pointerType}))
  return {input,changes,fire}
}

test('touch-only WebKit rail presses commit the last reported value on release',async()=>{
  for(const key of ['course','throttle','power','coolant','scanTune','jumpDistance','volume','']) {
    const {fire,input,changes}=slider(key)
    fire('pointerdown')
    fire('input')
    input.value='73'
    fire('input')
    fire('pointerup')
    await delay(4)
    assert.deepEqual(changes,['73'])
  }
})

test('native change, cancelled edits and a station change do not duplicate commands',async()=>{
  for(const mode of ['native','before','cancel','removed','next-edit','disabled','stale','mouse']) {
    const {fire,input,changes}=slider()
    fire('pointerdown')
    fire('input')
    if(mode==='before')fire('change')
    if(mode==='cancel')fire('pointercancel')
    fire('pointerup',mode==='mouse'?'mouse':'touch')
    if(mode==='native')fire('change')
    if(mode==='removed')input.isConnected=false
    if(mode==='next-edit')fire('pointerdown')
    if(mode==='disabled')input.disabled=true
    if(mode==='stale')input.value='20'
    await delay(4)
    assert.deepEqual(changes,mode==='native'||mode==='before'?['100']:[],mode)
  }
})

test('missing Web Audio leaves LAN controls usable and never requests a microphone or media',async t=>{
  const requests=[],commands=[]
  const globals={
    window:{isSecureContext:true},AudioContext:undefined,webkitAudioContext:undefined,
    navigator:{mediaDevices:{getUserMedia:()=>{requests.push('mic')}}},
    fetch:()=>{requests.push('file')}
  }
  for(const [key,value] of Object.entries(globals)) {
    const previous=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>previous?Object.defineProperty(globalThis,key,previous):delete globalThis[key])
  }
  const radio=Object.assign(Object.create(Radio.prototype),{tv:true,roomEpoch:0,playing:new Set(),send:p=>commands.push(p)})
  assert.equal(radio.unlock(),false)
  radio.updateTV({settings:{klaxon:true},status:'running',game:{alert:'red'}})
  await radio.play({type:'clip',playId:'silent'})
  radio.playRecorded({})
  assert.deepEqual(commands,[{type:'clipEnd',playId:'silent'}])
  await assert.rejects(radio.devices(),/unavailable/)
  await assert.rejects(radio.armRoom(true),/unavailable/)
  await assert.rejects(radio.capture(()=>{}),/unavailable/)
  assert.deepEqual(requests,[])
  assert.equal(radio.stream,undefined)
  assert.equal(radio.roomArmed,undefined)
})
