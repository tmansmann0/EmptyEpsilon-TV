import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {flightCamera} from '../client/space/flight.js'
import {bindMainScreen} from '../client/ui/tv.js'
import {cameraSetting,mainScreenEntry,mainScreenPanel,screenControls} from '../client/ui/screen-controls.js'
import {chartRadius,chartRange,flightCameraMode} from '../client/main-screen.js'
import {BrowserRoom} from '../site/crew/room.js'

const view=()=>({
  tv:true,status:'running',settings:{camera:'bridge'},
  game:{view:'front',classic:true,player:{id:'player',name:'Atlantis'}}
})

test('projected charts retain separate scales in browser rooms and checkpoints without changing sensors',t=>{
  let state
  const room=new BrowserRoom({emit:next=>{state=next}}), restored=new BrowserRoom()
  t.after(()=>{ room.session.dispose(); restored.session.dispose() })
  const send=(peer,type,props={})=>room.receive(peer,{type,...props}).ok
  for(const role of ['captain','helm','science']) assert.ok(send(role,'join',{code:'CREWROOM',name:role,role}))
  assert.ok(send('captain','start'))
  const scales={tactical:2,longRange:3,strategic:5}
  for (const [view,zoom] of Object.entries(scales)) {
    assert.ok(send('captain','view',{view}))
    const base=chartRadius(state.game), range=chartRange(state.game)
    for (const peer of ['helm','science']) assert.equal(send(peer,'chartZoom',{view,zoom}),false)
    for (const invalid of [0,.5,9,'3',null,Infinity]) assert.equal(send('captain','chartZoom',{view,zoom:invalid}),false)
    assert.ok(send('captain','chartZoom',{view,zoom}))
    assert.equal(chartRange(state.game),range)
    assert.equal(chartRadius(state.game),base/zoom)
    assert.equal(send('captain','chartZoom',{view:'front',zoom}),false)
  }
  assert.equal(send('captain','chartZoom',{view:'longRange',zoom:2}),false)
  assert.deepEqual(state.game.chartZoom,scales)
  assert.ok(restored.restore(room.checkpoint()))
  assert.deepEqual(restored.session.snapshot().game.chartZoom,scales)
})

test('the TV listens only to keyboard shortcuts, leaving the entire picture passive',t=>{
  const listeners={},sent=[],s=view()
  const before=globalThis.document
  t.after(()=>{if(before)globalThis.document=before;else delete globalThis.document})
  let modal=false
  globalThis.document={
    addEventListener(key,callback){listeners[key]=callback},
    querySelector(){return modal}
  }
  bindMainScreen(()=>s,{send:packet=>sent.push(packet)})
  assert.deepEqual(Object.keys(listeners),['keydown'])
  const key=key=>listeners.keydown({key,target:{},preventDefault(){}})
  key('ArrowLeft')
  key('f')
  s.game.camera='chase'
  key('F')
  key('Home')
  modal=true
  key('Home')
  key('ArrowUp')
  modal=false
  s.game.hail={onScreen:true}
  key('t')
  s.game.hail=null
  s.tv=false
  key('ArrowRight')
  assert.deepEqual(sent,[{type:'view',view:'left'},{type:'view',camera:'chase'},{type:'view',camera:'bridge'},
    {type:'view',camera:'bridge',view:'front'}])
})

test('Main screen reflects the same ship, permissions and active perspective on TV and Captain',()=>{
  const s=view()
  assert.ok(mainScreenEntry(s))
  assert.match(screenControls(s,true),/data-value="bridge".*aria-pressed="true"/)
  s.game.classicRules={longRangeRadar:false}
  s.game.camera='chase'
  s.game.view='target'
  for(const html of [screenControls(s,true),mainScreenPanel(s)]) {
    assert.match(html,/data-act="window"/)
    assert.match(html,/data-value="target" aria-pressed="true"/)
    assert.match(html,/data-value="chase".*aria-pressed="true"/)
    assert.doesNotMatch(html,/data-value="longRange"/)
  }
  assert.match(cameraSetting(s),/value="chase" selected/)
  s.tv=false
  s.me={admin:false}
  assert.equal(mainScreenEntry(s),'')
  s.me.admin=true
  assert.ok(mainScreenEntry(s))
  s.game.classicMulticrew=true
  s.game.classicPrimaryShip='other'
  assert.equal(mainScreenEntry(s),'')
  assert.match(cameraSetting(s),/value="bridge" selected/)
})

test('browser captain camera commands preserve direction, leave radar, and respect room settings',t=>{
  let state
  const r=new BrowserRoom({emit:next=>{state=next}})
  t.after(()=>r.session.dispose())
  const send=(peer,type,extra={})=>r.receive(peer,{type,...extra}).ok
  const mode=()=>flightCameraMode(state.game,state.settings)
  for(const [peer,role] of [['a','helm'],['b','captain'],['c','science']])
    assert.ok(send(peer,'join',{code:'CREWROOM',name:peer,role}))
  assert.ok(send('a','start'))
  assert.equal(mode(),'bridge')
  assert.equal(send('c','view',{camera:'chase'}),false)
  assert.equal(send('b','settings',{patch:{camera:'chase'}}),false)
  assert.equal(send('b','view',{view:'rear',camera:'invalid'}),false)
  assert.equal(send('b','view',{view:'constructor',camera:'chase'}),false)
  assert.equal(send('b','view',{}),false)
  assert.equal(state.game.view,'front')
  assert.equal(mode(),'bridge')
  assert.ok(send('a','view',{view:'right'}))
  assert.ok(send('b','view',{camera:'chase'}))
  assert.equal(mode(),'chase')
  assert.equal(state.game.view,'right')
  assert.ok(send('a','view',{view:'front',camera:'bridge'}))
  assert.equal(state.game.view,'front')
  assert.equal(mode(),'bridge')
  assert.equal(state.settings.camera,'bridge')
  assert.ok(send('tv','view',{view:'strategic'}))
  assert.ok(send('b','view',{camera:'bridge'}))
  assert.equal(state.game.view,'front')
  assert.ok(send('a','settings',{patch:{camera:'chase'}}))
  assert.equal(mode(),'chase')
  assert.ok(send('tv','view',{camera:'bridge'}))
  assert.equal(mode(),'bridge')
  const data=r.checkpoint(),restored=new BrowserRoom()
  t.after(()=>restored.session.dispose())
  assert.ok(restored.restore(data))
  const saved=restored.session.snapshot()
  assert.equal(saved.settings.camera,'chase')
  assert.equal(flightCameraMode(saved.game,saved.settings),'bridge')
})

const player={x:0,y:0,heading:0,turn:0}
const camera=()=>new T.PerspectiveCamera(60,16/9,.1,700)
test('third-person orbit follows the shortest arc with the same damping at 30 and 60 FPS',()=>{
  const orbit=hz=>{
    const eye=camera(),rig=flightCamera(eye),ship=new T.Group()
    const draw=yaw=>rig.update(player,ship,4,0,yaw,0,0,1/hz,false,2)
    draw(350)
    for(let i=0;i<hz/10;i++)draw(10)
    return eye.getWorldDirection(new T.Vector3())
  }
  const a=orbit(30)
  assert.ok(a.distanceTo(orbit(60))<1e-7)
  const heading=T.MathUtils.radToDeg(Math.atan2(a.x,-a.z))
  assert.ok(Math.abs(heading-(10-20*.9**6))<1e-7)
})

test('camera rises before crossing the hull and can reverse or cut directly for reduced motion',()=>{
  const eye=camera(),rig=flightCamera(eye),ship=new T.Group()
  const draw=to=>{
    const k=rig.perspective(to,.01,false)
    rig.update(player,k?ship:null,4,0,0,0,0,.01,false,2,k)
    return k
  }
  assert.equal(draw(false),0)
  assert.ok(eye.position.distanceTo(new T.Vector3(0,.2,-2))<1e-6)
  const frames=[]
  for(let i=0;i<68;i++){
    const k=draw(true)
    frames.push(eye.position.clone())
    if(k>=.28)assert.ok(eye.position.length()>4)
  }
  for(let i=66;i>=0;i--){
    draw(false)
    assert.ok(eye.position.distanceTo(frames[i])<1e-6)
  }
  assert.equal(rig.perspective(true,.01,true),1)
  assert.equal(rig.perspective(false,.01,true),0)
  rig.reset()
  assert.equal(rig.perspective(true,.01,false),1)
})
