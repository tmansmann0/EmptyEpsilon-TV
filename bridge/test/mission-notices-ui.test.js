import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {phone, panel} from '../site/crew/ui.js'
import {BrowserRoom} from '../site/crew/room.js'
import {MissionLibrary} from '../legacy/library.js'
import {commonScripts, scenarioSource} from '../server/original-data.js'
import {syncMissionActions} from '../client/ui/mission-tray.js'
import {unmappedMissionPositions} from '../client/classic-roles.js'
import {crewRoleSwitch} from '../client/ui/shared.js'

const me={id:'a',name:'Pilot',role:'captain',shipId:'player'}
const game={
  time:15, alert:'green', player:{id:'player',x:0,y:0,heading:0,speed:0},
  choices:[], objects:[], objective:'Guard the station', guidance:{captain:'Stay on patrol'},
}
const state={status:'running', me, crew:[me], settings:{}, game}
const consoleHTML=(patch, ui={})=>phone({...state, ...patch, game:{...game,...patch.game}}, ui, {})

test('the host sees the role lock switched off unless explicitly enabled',()=>{
  assert.match(crewRoleSwitch({tv:true}),/aria-checked="false"/)
  assert.match(crewRoleSwitch({me:{admin:true},settings:{lockCrewRoles:true}}),/aria-checked="true"/)
  assert.equal(crewRoleSwitch(state),'')
})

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
  assert.doesNotMatch(consoleHTML({game:{hail},settings:{lockCrewRoles:true}}),shortcut)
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
  assert.match(sheet('admin'),/data-act="open" data-value="missionMenu"/)
  assert.match(sheet('missionMenu'),/data-act="open" data-value="end"/)
  send('resume')
  assert.match(sheet('admin'),/data-act="pause"/)
  const actions=()=>Array.from(sheet('originalActions').matchAll(/data-act="classicCustom" data-value="([^"]+)"/g),m=>m[1])
  assert.deepEqual(actions(),['starboard','port','first','second'])
  send('classicCustom',{id:'first'})
  assert.deepEqual(actions(),['starboard','port','second'])
  send('classicCustom',{id:'starboard'})
  assert.equal(room.snapshot().game.classicMessage.text,'Starboard ready')
  send('classicCustom',{id:'port'})
  assert.equal(room.snapshot().game.classicMessage.text,'Port ready')
})

test('the Mission tray shows the active console and gives a shared registration one action',()=>{
  const control=(id,position,label,type='button',extra={})=>({entity:'player',id,position,label,type,...extra})
  const controls=[
    control('main','Engineering','Activate'),
    control('backup','PowerManagement','Activate'),
    control('joint','Engineering','Connect','button',{positions:['Engineering','PowerManagement','Relay']}),
    control('other','DamageControl','Unavailable'),
    control('unmapped','ExtraConsole','Private'),
    control('charge','Engineering','Charge 40%','info'),
    control('notice','Engineering','Confirm <status>','message'),
  ]
  const s={...state,me:{...me,role:'engineering'},game:{...game,classicMulticrew:true,classicPlayerShips:[],
    player:{...game.player,name:'Meridian',classicAllowedPositions:['engineering','powermanagement']},
    classicControls:controls}}
  const ui={stack:['originalActions']}
  syncMissionActions(s,ui,true)
  const tray=panel(s,ui,{})
  assert.match(tray,/data-kind="actions"/)
  assert.match(tray,/data-kind="messages"/)
  assert.match(tray,/data-kind="readouts"/)
  assert.match(tray,/Engineering/)
  assert.doesNotMatch(tray,/Power Management|data-value="backup"/)
  assert.equal([...tray.matchAll(/data-act="classicCustom" data-value="joint"/g)].length,1)
  assert.match(tray,/Confirm &lt;status&gt;/)
  assert.doesNotMatch(tray,/Unavailable|Private/)
  assert.deepEqual(unmappedMissionPositions(s.game),['ExtraConsole'])
  const power={...s,me:{...s.me,classicConsole:'powermanagement'}}
  const powerTray=panel(power,ui,{})
  assert.match(powerTray,/Power Management/)
  assert.match(powerTray,/data-value="backup"/)
  assert.match(powerTray,/data-value="joint"/)
  assert.doesNotMatch(powerTray,/Charge 40%|data-value="main"|Confirm/)
  assert.match(panel(s,{stack:['station']},{}),/data-value="powermanagement"/)

  ui.newMissionActions.clear()
  controls.find(c=>c.id==='charge').label='Charge 41%'
  syncMissionActions(s,ui)
  assert.equal(ui.newMissionActions.size,0)
  ui.missionAction={id:'main',label:'Activate'}
  controls.splice(0,1)
  controls.push(control('ready','Engineering','Send signal'))
  syncMissionActions(s,ui)
  assert.deepEqual([...ui.newMissionActions],['ready'])
  assert.match(panel(s,ui,{}),/Charge 41%/)
  assert.match(panel(s,ui,{}),/<b>Activate<\/b> sent/)
  syncMissionActions({...s,game:{...s.game,classicWaiting:true}},ui)
  assert.equal(ui.newMissionActions.size,0)
  assert.doesNotMatch(panel({...s,game:{...s.game,classicWaiting:true}},ui,{}),/data-act="classicCustom"/)
})

test('browser crew actions require the assigned native console', t=>{
  const library=new MissionLibrary({helpers:commonScripts(),read:scenarioSource})
  const id=library.add({id:'console',scripts:[{name:'scenario_console.lua',source:`-- Name: Console check
function init()
  local ship=PlayerSpaceship():setTemplate("Atlantis")
  ship:addCustomButton("Engineering","engineering","Activate",function() ship:removeCustom("engineering") end)
  ship:addCustomButton("PowerManagement","power","Activate",function()
    assert(ship:hasPlayerAtPosition("PowerManagement") and not ship:hasPlayerAtPosition("Engineering"))
    ship:removeCustom("power")
  end)
end`} ]})
  const room=new BrowserRoom({library,token:randomUUID})
  t.after(()=>room.session.dispose())
  const send=(type,fields={})=>room.receive('a',{type,...fields})
  assert.ok(send('join',{name:'Engineer',role:'engineering',code:'CREWROOM'}).ok)
  assert.ok(send('select',{id}).ok)
  assert.ok(send('start').ok)
  assert.equal(send('classicCustom',{id:'power',position:'powermanagement'}).ok,false)
  assert.equal(send('role',{role:'engineering',position:'relay'}).ok,false)
  assert.ok(send('role',{role:'engineering',position:'powermanagement'}).ok)
  assert.equal(room.snapshot().crew[0].classicConsole,'powermanagement')
  assert.equal(send('classicCustom',{id:'engineering'}).ok,false)
  assert.ok(send('classicCustom',{id:'power'}).ok)
  const snapshot=room.snapshot()
  assert.equal(snapshot.crew[0].classicConsole,'powermanagement')
  assert.deepEqual(snapshot.game.classicControls.map(control=>control.id),['engineering'])
  assert.ok(!snapshot.game.classicCallbackErrors?.length)
})

test('the Mission footer prioritizes pending messages and stays hidden during boarding',()=>{
  const controls=[
    {entity:'player',position:'Captain',id:'check',type:'button',label:'Check'},
    {entity:'player',position:'Captain',id:'warning',type:'message',label:'Incoming'},
    {entity:'player',position:'Captain',id:'count',type:'info',label:'Stage 2'},
  ]
  const open=consoleHTML({game:{classicControls:controls}},{newMissionActions:new Set(['check'])})
  assert.match(open,/data-attention="message"/)
  assert.match(open,/aria-label="Mission, 3 items, 1 pending message, 1 new action"/)
  assert.match(open,/Stage 2/)
  const boarding=consoleHTML({game:{classicControls:controls,classicWaiting:true}})
  assert.doesNotMatch(boarding,/class="station-action"/)
})
