import test from 'node:test'
import assert from 'node:assert/strict'
import {adaptive,configureGraphics,frameLimit,fsrModes,graphicsDefaults,graphicsValidators,inputSize,lowDetail,outputSize,tuningDefaults} from '../client/graphics-settings.js'
import {resolutionBudget} from '../client/space/quality.js'
import {hudReadout,performanceHud,rendererName} from '../client/space/performance-hud.js'
import {renderStats} from '../client/space/render-stats.js'
import {graphicsEntry,graphicsPanel} from '../client/ui/graphics.js'

const size=(width,height)=>({width,height})
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)

test('graphics patches accept only validated values and resetting tuning preserves the HUD and preset',()=>{
  const s={...graphicsDefaults}
  assert.deepEqual(Object.keys(graphicsValidators).sort(),Object.keys(s).sort())
  for (const [key,value] of Object.entries(s)) assert.ok(graphicsValidators[key](value),key)
  configureGraphics(s,{quality:'constructor',resolution:'4320',fsrPreset:'ultra-performance',fsrSharpness:'50',
    antialias:true,frameLimit:120,renderScale:101,hudDetail:[],performanceHud:'true',hudPosition:'center',other:true})
  assert.deepEqual(s,graphicsDefaults)
  for (const bad of [NaN,Infinity,-1,101,.25,null]) {
    configureGraphics(s,{renderScale:bad,fsrSharpness:bad})
    assert.deepEqual(s,graphicsDefaults)
  }
  const hud={performanceHud:true,hudDetail:'detailed',hudPosition:'bottom-right'}
  configureGraphics(s,{...hud,quality:'fsr2',frameLimit:'60',resolution:'1080',fsrPreset:'balanced',fsrSharpness:0})
  assert.equal(s.fsrSharpness,0)
  configureGraphics(s,tuningDefaults)
  assert.deepEqual(s,{...graphicsDefaults,...hud,quality:'fsr2'})
})

test('original output budgets remain adaptive unless the admin picks a resolution',()=>{
  const full=(quality,resolution='preset')=>outputSize({quality,resolution},1920,1080,2)
  assert.deepEqual(full('auto'),size(1920,1080))
  assert.deepEqual(full('low'),size(960,540))
  assert.deepEqual(full('high'),size(3840,2160))
  assert.deepEqual(full('fsr2'),size(1920,1080))
  assert.deepEqual(full('low','1080'),size(1920,1080))
  assert.deepEqual(full('auto','native'),size(3840,2160))
  assert.deepEqual(outputSize({resolution:'native'},1080,1920,2),size(2160,3840))
  assert.deepEqual(outputSize({resolution:'1080'},1024,768,1),size(1024,768))
  assert.deepEqual(outputSize({resolution:'720'},1024,768,2),size(960,720))
  assert.deepEqual(outputSize({resolution:'1440'},3440,1440,1),size(2560,1072))
  const budget=resolutionBudget()
  for(let i=0;i<50;i++)budget.observe(100)
  assert.ok(lowDetail(graphicsDefaults,budget.width()))
  assert.ok(!adaptive({...graphicsDefaults,resolution:'1080'}))
  budget.restart()
  assert.equal(budget.width(),1920)
  assert.ok(!lowDetail(graphicsDefaults,budget.width()))
})

test('render scale changes WebGL dimensions independently of FSR input ratios',()=>{
  const expected={quality:[1280,720],balanced:[1129,635],performance:[960,540],ultra:[640,360]}
  for (const fsrPreset of Object.keys(fsrModes)) {
    const s={quality:'fsr2',renderScale:75,fsrPreset}
    assert.deepEqual(inputSize(s,1920,1080,true),size(...expected[fsrPreset]))
    assert.deepEqual(inputSize(s,1920,1080,false),size(1440,810))
  }
  assert.deepEqual(inputSize({},1920,1080,true),size(1280,720))
  assert.deepEqual(inputSize({fsrPreset:'ultra'},1,1,true),size(1,1))
})

test('only the flight camera and moving transitions use the flight limit',()=>{
  const fps=(s,view='',moving=false)=>frameLimit(s,1920,{},view,moving)
  assert.equal(fps(graphicsDefaults),60)
  assert.equal(fps({quality:'low'}),30)
  assert.equal(fps({quality:'low',frameLimit:'60'},'chase/rear'),60)
  assert.equal(fps({quality:'high',frameLimit:'30'}),30)
  const fast={quality:'high',frameLimit:'120'}
  for (const projection of ['hail','tactical','longRange','strategic']) {
    assert.equal(fps(fast,projection),60)
    assert.equal(fps({quality:'high',frameLimit:'30'},projection),30)
    assert.equal(fps({quality:'low'},projection),30)
    assert.equal(fps(fast,projection,true),120)
  }
  assert.equal(frameLimit(fast,1920,null,'',false),30)
})

test('both TV and admin have quick quality, HUD and advanced controls, with separate FSR and WebGL panels',()=>{
  for (const state of [{tv:true},{me:{admin:true}}]) {
    const quick=graphicsEntry(state)
    assert.match(quick,/data-setting="quality"/)
    assert.match(quick,/aria-checked="false" data-act="setting" data-value="performanceHud"/)
    assert.match(quick,/data-act="open" data-value="graphics"/)
    const gl=graphicsPanel(state)
    const gpu=graphicsPanel({...state,settings:{quality:'fsr2',fsrPreset:'ultra',fsrSharpness:0}})
    for(const html of [gl,gpu]) {
      assert.match(html,/data-setting="resolution"/)
      assert.match(html,/data-setting="frameLimit"/)
      assert.match(html,/data-mode="hudDetail"/)
      assert.equal(html.match(/data-mode="hudPosition"/g).length,4)
    }
    assert.match(gl,/data-slider="renderScale"/)
    assert.match(gl,/data-setting="antialias"/)
    assert.doesNotMatch(gl,/data-slider="fsrSharpness"/)
    assert.match(gpu,/value="ultra" selected/)
    assert.match(gpu,/value="0" data-slider="fsrSharpness"/)
    assert.doesNotMatch(gpu,/data-slider="renderScale"/)
  }
  for (const state of [{me:{admin:false}},{tv:false}]) {
    assert.equal(graphicsEntry(state),'')
    assert.equal(graphicsPanel(state),'')
  }
})

test('performance HUD measures composited hail frames, handles stalls, device changes and pauses',()=>{
  const stats=renderStats(), game={view:'front',time:0,hail:{onScreen:true},classic:true,objects:[{classicType:'CpuShip'}],projectiles:[]}
  const state={status:'running',game}
  stats.device(0,'webgpu-fsr2',1920,1080,size(1280,720),size(1920,1080))
  for(let i=0;i<=60;i++){
    const ms=i*1000/30
    game.time=ms/1000
    stats.update(ms,state)
    if(i!==30)stats.drawn(ms,30)
  }
  const data=stats.read(2000)
  assert.equal(data.reason,'hail')
  assert.equal(data.fps,null)
  close(data.displayFps,29.5)
  close(data.displayP95,1000/30)
  assert.equal(data.history.length,64)
  close(Math.max(...data.history),2000/30)
  const details=hudReadout({...graphicsDefaults,quality:'fsr2',hudDetail:'detailed'},data,game)
  for(const text of ['29.5','33.3 ms','1280×720','1920×1080','FSR 2 · Quality','CPU ships','Projectiles'])assert.ok(details.includes(text),text)
  assert.doesNotMatch(hudReadout(graphicsDefaults,data,game),/CPU ships|1280×720/)
  stats.device(2100,'webgpu-fsr2',1920,1080,size(960,540),size(1920,1080))
  assert.equal(stats.read(2100).displayFps,null)
  assert.equal(stats.read(3200).displayFps,0)
  stats.update(3300,{...state,status:'paused'})
  assert.match(hudReadout(graphicsDefaults,stats.read(3300)),/Paused/)
  assert.equal(rendererName({quality:'fsr2'},{backend:'webgl'}),'WebGL 2 · FSR unavailable')
})

test('the TV creates one local HUD, updates at most twice per second and removes it after a mission',t=>{
  const panels=[]
  const original=globalThis.document
  t.after(()=>{if (original===undefined) delete globalThis.document;else globalThis.document=original})
  globalThis.document={
    createElement:()=>({dataset:{},setAttribute(){},remove(){panels.splice(panels.indexOf(this),1)}}),
    body:{append:p=>panels.push(p)}
  }
  let reads=0
  const draw=performanceHud({read(){reads++;return {displayFps:60,backend:'webgl'}}})
  const settings={...graphicsDefaults}
  const state={tv:false,browserCrew:true,game:{},status:'running',settings}
  draw(state,0)
  assert.equal(reads,0)
  settings.performanceHud=true
  for(let i=0;i<60;i++)draw(state,i*1000/60)
  assert.equal(reads,2)
  assert.equal(panels.length,1)
  settings.hudPosition='bottom-right'
  draw(state,990)
  assert.equal(panels[0].dataset.position,'bottom-right')
  draw({...state,status:'lobby'},1000)
  assert.equal(panels.length,0)
  draw(state,1010)
  settings.performanceHud=false
  draw(state,1020)
  assert.equal(panels.length,0)
})
