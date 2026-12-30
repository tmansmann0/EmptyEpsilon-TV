import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bindHandheldController} from './handheld-controller.js'
import {flightControls,stickCourse} from '../../client/flight-controls.js'

function cockpit(t) {
  t.mock.timers.enable({apis:['setInterval']})
  const player={id:'ship',throttle:0,heading:0,course:0,classicWeaponTubes:[{}],classicCombat:{charge:1},combatBoostSpeed:4,combatStrafeSpeed:2}
  const state={game:{classic:true,player,objects:[]},status:'running',me:{role:'helm',classicConsole:'single'},settings:{}}
  const calls=[],attributes=new Set()
  const before=[globalThis.window,globalThis.document]
  globalThis.window=new EventTarget()
  globalThis.document=Object.assign(new EventTarget(),{
    querySelector:selector=>selector==='dialog[open]'&&state.dialog?{querySelectorAll:()=>[]}:null,
    documentElement:{
      toggleAttribute:(name,on)=>on?attributes.add(name):attributes.delete(name),
      setAttribute:name=>attributes.add(name),
      removeAttribute:name=>attributes.delete(name),
    }
  })
  t.after(()=>{[globalThis.window,globalThis.document]=before})
  bindHandheldController({state:()=>state,send:action=>{
    calls.push(action)
    if (action.control==='throttle') player.throttle=action.value
    if (action.control==='course') player.course=action.heading
    if (action.control==='missileAim') player.classicMissileAim=action.heading
  }})
  const event=detail=>window.dispatchEvent(new CustomEvent('epsilon-controller',{detail}))
  return {player,state,calls,attributes,tick:()=>t.mock.timers.tick(100),
    axes:(x=0,y=0,rx=0,ry=0)=>event({axes:[x,y,rx,ry]}),
    key:(key,down=true,repeat=false)=>event({key,down,repeat})}
}

test('stick trims from live impulse, coasts on release, brakes at zero and requires a fresh push',t=>{
  const {player,axes,tick,key}=cockpit(t)
  player.throttle=32
  axes(0,-20)
  assert.equal(player.throttle,33)
  axes()
  tick()
  assert.equal(player.throttle,33)
  axes(0,-100)
  for(let i=0;i<15;i++) tick()
  assert.equal(player.throttle,100)
  axes(0,100)
  tick()
  assert.equal(player.throttle,92)
  for(let i=0;i<20;i++) tick()
  assert.equal(player.throttle,0)
  axes()
  axes(0,100)
  assert.equal(player.throttle,-3)
  key('l3')
  tick()
  assert.equal(player.throttle,0)
  axes()
  player.reverseMaxSpeed=0
  axes(0,100)
  tick()
  assert.equal(player.throttle,0)
})

test('simultaneous course, throttle, independent missile aim and ship-dependent steering',t=>{
  const {player,axes,tick}=cockpit(t)
  axes(100,-60,100,0)
  assert.equal(player.classicMissileAim,90)
  assert.ok(player.course>0 && player.throttle>0)
  const held=player.throttle
  axes(100,0,0,100)
  tick()
  assert.equal(player.throttle,held)
  assert.equal(player.classicMissileAim,180)
  const turn=rotationRate=>stickCourse({heading:0,course:0,rotationRate},100)
  assert.ok(turn(60)>turn(10))
  assert.equal(stickCourse({heading:0,course:90},100),90)
})

test('hold, combine and independently release thrusters, including manual bay lift',t=>{
  const {player,key,calls}=cockpit(t)
  key('left')
  key('r3')
  key('left',false)
  key('r3',false)
  assert.deepEqual(calls.map(({control,strafe,boost})=>[control,strafe,boost]),
    [['maneuver',-1,undefined],['maneuver',undefined,1],['maneuver',0,undefined],['maneuver',undefined,0]])
  player.manual={lift:0}
  key('down')
  window.dispatchEvent(new Event('blur'))
  assert.deepEqual(calls.slice(-2).map(a=>[a.control,a.value]),[['deckLift',-1],['deckLift',0]])
})

test('D-pad trim detent, unsupported thrusters, TV bursts, dialog and focus navigation',t=>{
  const {player,state,key,calls,attributes}=cockpit(t)
  player.classicProperties={canCombatManeuver:false}
  assert.equal(flightControls(state.game).boost,false)
  key('r3')
  assert.equal(calls.length,0)
  key('left')
  assert.equal(player.course,355)
  player.throttle=2
  key('down')
  key('down',true,true)
  assert.equal(player.throttle,0)
  key('down')
  assert.equal(player.throttle,-5)
  key('b')
  assert.ok(attributes.has('data-controller-navigation'))
  key('up')
  key('b')
  assert.equal(player.throttle,-5)
  state.dialog=true
  key('up')
  assert.equal(player.throttle,-5)
  state.dialog=false
  state.game.classic=false
  key('right')
  key('r3')
  assert.deepEqual(calls.slice(-2).map(a=>a.control),['strafe','boost'])
})

test('remote or paused stations cannot gain helm from local assist',t=>{
  const {state,key,axes,calls}=cockpit(t)
  state.me={role:'science'}
  state.remote=true
  state.settings.controllerAssist=true
  axes(0,-100)
  key('up')
  state.remote=false
  state.status='paused'
  key('up')
  assert.equal(calls.length,0)
  state.status='running'
  key('up')
  assert.equal(calls[0].value,5)
})

test('Start opens the same menu at a remote station and B goes back one level',t=>{
  const {state,key,calls}=cockpit(t)
  state.remote=true
  const actions=[]
  const button=action=>({click:()=>actions.push(action)})
  const panel={querySelector:selector=>button(selector.includes('data-act=back')?'back':'close')}
  document.querySelector=selector=>selector==='dialog[open]' && state.dialog ? panel :
    selector==='.handheld-console [data-value=admin]' ? button('menu') : null
  key('start')
  state.dialog=true
  key('start',true,true)
  key('b')
  key('b',true,true)
  key('start')
  assert.deepEqual(actions,['menu','back','close'])
  assert.deepEqual(calls,[])
})
