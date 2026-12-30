import test from 'node:test'
import assert from 'node:assert/strict'
import {flatChart,flatTactical,thorDisplayState,thorSampler,thorTestPreset} from '../client/space/thor-diagnostics.js'
import {frameLimit,graphicsValidators,outputSize} from '../client/graphics-settings.js'
import {renderStats} from '../client/space/render-stats.js'
import {graphicsEntry} from '../client/ui/graphics.js'

test('Thor test caps both Front and settled Tactical at 60, respecting the actual display',()=>{
  for(const [key,value] of Object.entries(thorTestPreset)) assert.ok(graphicsValidators[key](value))
  for(const view of [null,'tactical']) assert.equal(frameLimit(thorTestPreset,960,true,view,false),60)
  assert.deepEqual(outputSize(thorTestPreset,1920,1080,2),{width:1920,height:1080})
  assert.deepEqual(outputSize(thorTestPreset,1280,720,1),{width:1280,height:720})
})

test('Android diagnostics presents local controls without granting crew access to graphics',()=>{
  assert.doesNotMatch(graphicsEntry({tv:true}),/thorTest|thorDiagnostics/)
  globalThis.EpsilonDiagnostics={}
  try {
    assert.match(graphicsEntry({tv:true}),/thorTest/)
    assert.match(graphicsEntry({me:{admin:false}}),/thorDiagnostics/)
    assert.doesNotMatch(graphicsEntry({me:{admin:false}}),/thorTest/)
  } finally { delete globalThis.EpsilonDiagnostics }
})

test('only sampled display measurements and safe configuration reach the native recorder',()=>{
  const stats=renderStats(),rows=[]
  assert.equal(thorSampler(stats),undefined)
  const sample=thorSampler(stats,{sample:(...args)=>rows.push(args)})
  const state={status:'running',selected:'legacy-99_battlefield',settings:thorTestPreset,
    game:{view:'front',time:0,player:{name:'private'},classic:true,objects:[{classicType:'CpuShip'}]},
    room:{code:'PRIVATE'}}
  stats.device(0,'webgl',1280,720)
  for(let ms=0;ms<=8000;ms+=20){
    if(ms===3000) state.game.view='tactical'
    if(ms===5000) state.selected='import-private'
    if(ms===7000) state.status='paused'
    state.game.time=ms/1000
    stats.update(ms,state)
    stats.drawn(ms,60)
    sample(ms,state)
  }
  assert.deepEqual(rows.map(row=>row[0]),['3D','Tactical','Tactical'])
  assert.match(rows[0][1],/^legacy-99_battlefield front /)
  assert.match(rows[1][1],/tactical .*output=1280x720 cap=60 fps=50.0 p95ms=20.0 maxMs=20.0/)
  assert.match(rows[2][1],/^custom tactical /)
  for(const [,line] of rows) {
    assert.doesNotMatch(line,/private/i)
    assert.match(line,/^[a-zA-Z0-9 _.,%=/+-]{1,400}$/)
  }
})

test('comparison is a local override and only bypasses the powered Tactical view',()=>{
  const raw={game:{view:'tactical',player:{}},settings:{quality:'low',performanceHud:false}}
  const testState=thorDisplayState(raw,true)
  assert.equal(testState.settings.quality,'high')
  assert.equal(testState.settings.performanceHud,true)
  assert.equal(raw.settings.quality,'low')
  assert.equal(thorDisplayState(raw,false),raw)
  assert.equal(flatTactical(testState,false),false)
  assert.equal(flatTactical(testState,true),true)
  for(const view of ['front','longRange','strategic','rear','deck']) {
    assert.equal(flatTactical({game:{view,player:{}}},true),false)
  }
  assert.equal(flatTactical({game:{...raw.game,hail:{onScreen:true}}},true),false)
  assert.equal(flatTactical({game:{...raw.game,player:{energy:0}}},true),false)
  assert.equal(flatTactical({},true),false)
})

test('flat Tactical uses finished chart paints at a 60 Hz cap and records real backing dimensions',()=>{
  const stats=renderStats(),rows=[]
  const state=thorDisplayState({status:'running',selected:'tutorial',
    game:{view:'tactical',player:{},time:0},settings:{}},true)
  const scope={clientWidth:1280,clientHeight:720}
  let ms,paints=0
  const draw=flatChart(stats,(chart,game,frame)=>{
    assert.equal(chart,scope)
    assert.equal(game,state.game)
    assert.equal(frame,false)
    paints++
  },()=>ms+1)
  const sample=thorSampler(stats,{sample:(...args)=>rows.push(args)})
  stats.device(0,'webgl',960,540)
  for(let i=0;i<=240;i++){
    ms=i*1000/120
    state.game.time=ms/1000
    stats.update(ms,state)
    draw(ms,scope,state,1)
    sample(ms,state)
  }
  assert.equal(paints,121)
  assert.equal(rows[0][0],'Tactical')
  assert.match(rows[0][1],/canvas2d comparison .*render=1280x720 output=1280x720 cap=60 fps=60.0 p95ms=16.7/)
  ms=2020
  draw(ms,scope,state,2)
  assert.deepEqual(stats.read(ms).output,{width:1920,height:1080})
  assert.equal(stats.read(ms).displayFps,null)
  stats.device(ms,'webgl',1920,1080)
  assert.equal(stats.read(ms).backend,'webgl')
  assert.equal(stats.read(ms).displayFps,null)
})

test('the two Android decks share the local comparison toggle and reload the active choice',async()=>{
  const store=new Map()
  const window=new EventTarget()
  const signal=()=>window.dispatchEvent(Object.assign(new Event('storage'),{key:'epsilon-tv:thor-compare'}))
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const local={getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)}
  Object.defineProperty(globalThis,'localStorage',{value:local,configurable:true})
  globalThis.window=window
  globalThis.EpsilonDiagnostics={}
  try {
    const top=await import('../client/space/thor-diagnostics.js?top')
    const bottom=await import('../client/space/thor-diagnostics.js?bottom')
    assert.equal(top.thorComparing(),false)
    bottom.toggleThorTest()
    signal()
    assert.equal(top.thorComparing(),true)
    const restart=await import('../client/space/thor-diagnostics.js?restart')
    assert.equal(restart.thorComparing(),true)
    restart.toggleThorTest()
    signal()
    assert.equal(bottom.thorComparing(),false)
    assert.equal(store.size,0)
  } finally {
    delete globalThis.window
    delete globalThis.EpsilonDiagnostics
    if(previous) Object.defineProperty(globalThis,'localStorage',previous)
    else delete globalThis.localStorage
  }
})
