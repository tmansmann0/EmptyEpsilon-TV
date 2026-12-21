import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {phone, panel} from '../site/crew/ui.js'
import {BrowserRoom} from '../site/crew/room.js'
import {MissionLibrary} from '../legacy/library.js'
import {commonScripts, scenarioSource} from '../server/original-data.js'

const me={id:'a',name:'Pilot',role:'captain',shipId:'player'}
const game={
  time:15, alert:'green', player:{id:'player',x:0,y:0,heading:0,speed:0},
  choices:[], objects:[], objective:'Guard the station', guidance:{captain:'Stay on patrol'},
}
const state={status:'running', me, crew:[me], settings:{}, game}
const consoleHTML=(patch, ui={})=>phone({...state, ...patch, game:{...game,...patch.game}}, ui, {})

test('only offer a ringing Comms shortcut on an unattended ship with an eligible station',()=>{
  const hail={ringing:true,name:'Port <control>'}
  const comms={role:'comms',shipId:'player',connected:true}
  const shortcut=/class="hail-shortcut" data-act="station" data-value="comms"/
  const html=consoleHTML({game:{hail}})
  assert.match(html,shortcut)
  assert.match(html,/Incoming hail from Port &lt;control&gt;\. Switch to Comms/)
  assert.doesNotMatch(html,/data-act="answer"/)
  assert.match(consoleHTML({game:{hail},crew:[me,{...comms,connected:false}]}),shortcut)
  assert.match(consoleHTML({game:{hail},crew:[me,{...comms,shipId:'other'}]}),shortcut)
  assert.doesNotMatch(consoleHTML({game:{hail},crew:[me,comms]}),shortcut)
  assert.doesNotMatch(consoleHTML({game:{hail},replay:{id:'a'}}),shortcut)
  assert.doesNotMatch(consoleHTML({game:{hail:{...hail,ringing:false}}}),shortcut)
  assert.doesNotMatch(consoleHTML({game:{hail,classicPlayerShips:[{id:'player',allowedRoles:['helm','captain']}]}}),shortcut)
  assert.doesNotMatch(consoleHTML({game:{hail,player:{...game.player,classicAllowedPositions:['helm']}}}),shortcut)
})

test('ribbon clears on reading or timeout while Orders retains the full last bulletin',()=>{
  const classicMessage={text:'New order <1>\nStand down',at:13,timeout:3}
  const snapshot=time=>({...state,game:{...game,time,classicMessage}})
  const orders=time=>panel(snapshot(time),{stack:['orders']},{})
  const before=consoleHTML(snapshot(15))
  assert.match(before,/New mission bulletin/)
  assert.match(before,/New order &lt;1&gt;\nStand down/)
  assert.match(orders(15),/Mission bulletin · 00:00:13/)
  const seen=consoleHTML(snapshot(15),{readBulletin:{...classicMessage}})
  assert.doesNotMatch(seen,/New mission bulletin|Stand down/)
  assert.match(seen,/Stay on patrol/)
  const after=consoleHTML(snapshot(16))
  assert.doesNotMatch(after,/Stand down/)
  assert.match(after,/Stay on patrol/)
  assert.match(orders(16),/Last bulletin · 00:00:13/)
  assert.match(orders(16),/New order &lt;1&gt;\nStand down/)
  assert.match(consoleHTML(snapshot(15),{readBulletin:{...classicMessage,at:1}}),/New mission bulletin/)
})

test('a Lua pause can be resumed directly and matching captions retain independent callbacks in script order',t=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  const id=library.add({id:'notice',scripts:[{name:'scenario_notice.lua',source:`-- Name: Bridge check
function init()
  local ship=PlayerSpaceship():setTemplate("Atlantis")
  ship:addCustomButton("Helms","port","Load",function() globalMessage("Port ready") end,10)
  ship:addCustomButton("Helms","starboard","Load",function() globalMessage("Starboard ready") end,-10)
  ship:addCustomMessage("Helms","first","Report ready")
  ship:addCustomMessage("Helms","second","Report ready")
  ship:addCustomButton("Science","scan","Load",function() end)
  pauseGame()
end`} ]})
  const room=new BrowserRoom({library,token:randomUUID})
  t.after(()=>room.session.dispose())
  function send(type,fields={}) {
    const result=room.receive('a',{type,...fields})
    assert.ok(result.ok,result.error)
  }
  function sheet(id) {
    const s=room.snapshot()
    return panel({...s,me:s.crew[0]},{stack:[id]},{})
  }
  send('join',{name:'Pilot',role:'helm',code:'CREWROOM'})
  send('select',{id})
  send('start')
  assert.equal(room.snapshot().status,'running')
  assert.match(sheet('admin'),/data-act="resume">/)
  assert.match(sheet('admin'),/data-act="open" data-value="end"/)
  send('resume')
  assert.match(sheet('admin'),/data-act="pause"/)
  const actions=()=>Array.from(sheet('originalActions').matchAll(/data-act="classicCustom" data-value="([^"]+)"/g),m=>m[1])
  assert.deepEqual(actions(),['starboard','first','second','port'])
  send('classicCustom',{id:'first'})
  assert.deepEqual(actions(),['starboard','second','port'])
  send('classicCustom',{id:'starboard'})
  assert.equal(room.snapshot().game.classicMessage.text,'Starboard ready')
  send('classicCustom',{id:'port'})
  assert.equal(room.snapshot().game.classicMessage.text,'Port ready')
})
