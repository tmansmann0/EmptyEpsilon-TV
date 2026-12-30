import {radarView,screenNames} from '../main-screen.js'
import {fleetLoad} from './render-stats.js'
import {graphicsValidators,outputSize} from '../graphics-settings.js'
import {projectorPowered} from './projection.js'

// Never send the comparison settings to the room. Both bundled decks
// share origin storage, including when a renderer is recreated.
const key='epsilon-tv:thor-compare'
let active=false
function refresh() {
  active=localStorage.getItem(key)==='on'
  window.dispatchEvent(new Event('thor-compare'))
}
if (globalThis.EpsilonDiagnostics) {
  active=localStorage.getItem(key)==='on'
  window.addEventListener('storage',event=>{if(event.key===key || event.key===null)refresh()})
}
export const thorComparing=()=>active
export function toggleThorTest() {
  if (!globalThis.EpsilonDiagnostics) return
  if (active) localStorage.removeItem(key)
  else localStorage.setItem(key,'on')
  refresh()
}

export const thorTestPreset=Object.freeze({
  quality:'high',resolution:'1080',frameLimit:'60',renderScale:100,antialias:'off',
  performanceHud:true,hudDetail:'detailed'
})

export function thorDisplayState(snapshot,enabled=active) {
  return enabled && snapshot.game ?
    {...snapshot,settings:{...snapshot.settings,...thorTestPreset,thorCompare:true}} : snapshot
}

export function flatTactical(state,enabled=active) {
  const game=state.game
  return enabled && game?.view==='tactical' && !!game.player && !game.hail?.onScreen && projectorPowered(game)
}

// Reuse the visible feed. Record only completed paints, independently of
// the simulation tick and without running either WebGL scene.
export function flatChart(stats,paint,now=()=>performance.now()) {
  let next=0,previous
  return (ms,scope,state,dpr)=>{
    if (!scope?.clientWidth || !scope.clientHeight) return
    const size=outputSize(thorTestPreset,scope.clientWidth,scope.clientHeight,dpr)
    const resized=scope!==previous || scope.width!==size.width || scope.height!==size.height
    if (resized) {
      scope.width=size.width
      scope.height=size.height
      stats.device(ms,'canvas2d',scope.width,scope.height)
      previous=scope
      next=0
    }
    if (ms<next-2) return
    next=Math.max(next+1000/60,ms+500/60)
    paint(scope,state.game,false)
    scope.frameChanged=true
    if (state.status==='running' && !state.replay?.hold && !state.game.classicScriptPaused) stats.drawn(now(),60)
  }
}

const number=(n,digits=0)=>Number.isFinite(n)?n.toFixed(digits):'-'
const size=s=>s?number(s.width)+'x'+number(s.height):'-'
const setting=(s,key)=>graphicsValidators[key](s[key])?s[key]:'-'

// Use the display clock for both views. The exterior-only clock stops
// during a projection. Never include custom mission names or crew data.
export function thorSample({game,settings:s,selected},data) {
  const id=typeof selected==='string' && /^(?!import-)[a-z0-9_-]{1,80}$/.test(selected)?selected:'custom'
  const view=game.hail?.onScreen?'hail':Object.hasOwn(screenNames,game.view)?game.view:'unknown'
  const group=view==='tactical'?'Tactical':radarView(view)||view==='hail'||view==='unknown'?'Other':'3D'
  const load=fleetLoad(game)
  const line=[
    id,view,number(game.time)+'s',data.backend,s.thorCompare?'comparison':'normal',
    'quality='+setting(s,'quality'),'limit='+setting(s,'resolution')+'/'+setting(s,'frameLimit'),
    'aa='+setting(s,'antialias'),'render='+size(data.input),'output='+size(data.output),
    'cap='+number(data.cap),'fps='+number(data.displayFps,1),'p95ms='+number(data.displayP95,1),
    'maxMs='+number(data.history?.length?Math.max(...data.history):null,1),
    'sim='+number(data.speed,2),'updates/s='+number(data.updates,1),
    'cpuShips='+number(load?.ships),'shots='+number(load?.shots)
  ].join(' ')
  return [group,line]
}

export function thorSampler(stats,bridge=globalThis.EpsilonDiagnostics) {
  if (!bridge) return
  let next=0
  return (ms,state)=>{
    if (ms<next || !state.game || state.status!=='running') return
    next=ms+2000
    const data=stats.read(ms)
    if (data.displayFps==null && data.reason!=='failed') return
    bridge.sample(...thorSample(state,data))
  }
}
