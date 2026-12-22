import test from 'node:test'
import assert from 'node:assert/strict'
import {scopeZoom} from '../client/ui/scope.js'
import {scaleScope, scopeController, wheelScale} from '../client/ui/scope-zoom.js'
import {lossClock,shipDestroyed} from '../client/ship-loss.js'
import {lossNotice} from '../client/ui/shared.js'

const game={classic:true,player:{classicLongRange:300,classicShortRange:50,classicRadarLink:'probe'},
  objects:[{id:'probe',classicType:'ScanProbe'}]}

test('only the active Captain chart shares zoom, and changing views cancels queued gestures', async()=>{
  const ui={zoom:3},packets=[]
  const s={status:'running',game:{...game,view:'front',player:{...game.player,id:'us'}},me:{role:'captain'}}
  const controller=scopeController(ui,()=>s,a=>packets.push(a))
  controller.change('captain',2)
  assert.equal(ui.zoom,6)
  s.game.view='strategic'
  controller.change('captain',2)
  controller.change('captain',1.5)
  assert.equal(scopeZoom(s.game,ui,'captain').value,3)
  assert.equal(scopeZoom(s.game,ui,'helm').value,6)
  s.game.chartZoom={strategic:2}
  controller.sync()
  assert.equal(ui.displayZoom,3)
  s.game.view='tactical'
  controller.sync()
  assert.equal(ui.displayZoom,undefined)
  await new Promise(resolve=>setTimeout(resolve,100))
  assert.deepEqual(packets,[{type:'chartZoom',view:'strategic',zoom:2}])
  controller.change('captain',50)
  assert.equal(packets.at(-1).zoom,8)
  s.game.chartZoom.tactical=8
  controller.sync()
  assert.equal(ui.displayZoom,undefined)
  s.me.role='helm'
  controller.change('helm',.5)
  assert.equal(packets.length,2)
})

test('wheel and pinch scaling share +/− limits without changing relay position or ship controls',()=>{
  const ui={relayCenter:{x:20,y:1},zoom:1}
  const step=(role,factor)=>scaleScope(game,ui,role,factor)
  assert.ok(step('helm',1.65))
  assert.equal(scopeZoom(game,ui,'helm').value,1.65)
  assert.ok(step('helm',12))
  assert.equal(ui.zoom,8)
  assert.equal(step('helm',2),false)
  assert.equal(step('helm',0),false)
  assert.equal(step('helm',NaN),false)
  assert.ok(step('comms',.05))
  assert.equal(ui.relayZoom,.25)
  assert.equal(ui.zoom,8)
  assert.ok(step('comms',1.5))
  assert.equal(ui.relayZoom,.375)
  assert.deepEqual(ui.relayCenter,{x:20,y:1})
  assert.equal(scopeZoom(game,ui,'science').value,6)
  assert.ok(step('science',.5))
  assert.equal(ui.zoom,3)
  ui.scienceSource='probe'
  assert.equal(scopeZoom(game,ui,'science').value,1)
  assert.equal(step('science',1.4),false)
  assert.equal(scopeZoom({...game,classic:false},ui,'comms').value,3)
  for(const role of ['helm','weapons','captain']) {
    step(role,.01)
    assert.equal(ui.zoom,1)
    step(role,4.5)
    assert.equal(ui.zoom,4.5)
  }
})

test('scrolling up zooms in, scrolling down reverses it for pixels, lines and pages',()=>{
  for(const deltaMode of [0,1,2])for(const ctrlKey of [true,false]) {
    const scale=deltaY=>wheelScale({deltaMode,ctrlKey,deltaY})
    assert.equal(scale(0),1)
    assert.ok(scale(-1)>1 && scale(1)<1)
    assert.ok(Math.abs(scale(3)*scale(-3)-1)<1e-9)
    assert.ok(scale(-999)<2 && scale(999)>.5)
  }
})

test('only an actual loss marks the bridge destroyed and frozen time still allows glass to fracture',()=>{
  const game={player:{id:null,hull:0,name:'CM 2'},classicWaiting:true,time:89}
  const state={game,status:'ended'}
  const step=lossClock()
  assert.equal(shipDestroyed(game),false)
  assert.equal(lossNotice(game),'')
  game.shipLoss={name:'Epsilon <A>',id:1,at:89}
  assert.equal(shipDestroyed(game),true)
  const notice=lossNotice(game,true)
  assert.match(notice,/Ship destroyed/)
  assert.match(notice,/Epsilon &lt;A&gt;/)
  assert.match(notice,/00:01:29/)
  assert.ok(step(state,.2,false)>0)
  assert.equal(step(state,.2,false),.4)
  assert.equal(step(state,.2,true),4)
  assert.equal(step({...state,replay:{hold:true}},.2,false),0)
  assert.equal(step({...state,status:'paused'},.2,false),0)
  assert.equal(game.time,89)
  game.shipLoss.relievedAt=89
  assert.equal(shipDestroyed(game),false)
  assert.match(lossNotice(game),/Now aboard CM 2/)
  assert.equal(step(state,.2,false),0)
})
