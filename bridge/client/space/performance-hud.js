import { fsrModes } from '../graphics-settings.js'
import { fleetLoad } from './render-stats.js'

const metric=(n,digits=1)=>Number.isFinite(n)?n.toFixed(digits):'—'
export const dimensions=size=>size?.width && size?.height ? size.width+'×'+size.height : '—'

export function rendererName(settings,data) {
  if (data?.backend==='canvas2d') return 'Test · Tactical 2D only'
  if (data?.backend==='failed') return 'Graphics unavailable'
  if (!data || data.backend==='starting') return 'Starting renderer'
  if (data.backend==='webgpu-fsr2') return 'FSR 2 · '+(fsrModes[settings.fsrPreset]??fsrModes.quality).name
  if (settings.thorCompare) return 'Test · WebGL 2'
  return settings.quality==='fsr2'?'WebGL 2 · FSR unavailable':'WebGL 2'
}

// The height of each bar shows the longest frame in that slice of the
// last four seconds. The guide sits at 33 ms. A gap means no frames.
function chart(history=[]) {
  let path=''
  for (let i=0;i<history.length;i++) {
    if (history[i]>0) path+='M'+(2+3*i)+' 36v-'+Math.min(36,Math.max(1,Math.round(history[i]*.6)))
  }
  return `<svg viewBox="0 0 193 38" preserveAspectRatio="none" aria-label="Frame times over four seconds" role="img">
    <path d="M0 16H193" stroke="#85a4ce" stroke-dasharray="4 4" opacity=".55"/>
    <path d="${path}" stroke="currentColor" stroke-width="2"/>
  </svg>`
}

export function performanceLine(data) {
  const fps=data.displayFps
  const label={paused:'Paused',failed:'Offline',starting:'Starting'}[data.reason] || (fps==null?'Measuring':'FPS')
  const slow=fps!=null && fps<Math.min(30,data.cap??60)*.9
  return `<div class="perf-line${slow?' slow':''}"><strong>${metric(fps)}</strong>
    <span>${label}</span>${chart(data.history)}</div>`
}

export function hudReadout(s,data,game) {
  const main=performanceLine(data)
  const fallback=s.quality==='fsr2' && data.backend==='webgl'
  if (s.hudDetail!=='detailed') return main+(fallback?'<small>WebGL 2 · FSR unavailable</small>':'')
  const load=fleetLoad(game)
  const row=(title,text)=>`<div><dt>${title}</dt><dd>${text}</dd></div>`
  return main+`<dl>
    ${data.cap ? row('Frame limit',data.cap+' fps'):''}
    ${row('Frame p95',metric(data.displayP95)+' ms')}
    ${row('Simulation',metric(data.speed,2)+'×')}
    ${row('Updates',metric(data.updates)+'/s')}
    ${row('Render',dimensions(data.input))}
    ${row('Output',dimensions(data.output))}
    ${load ? row('CPU ships',load.ships.toLocaleString('en-US'))+row('Projectiles',load.shots.toLocaleString('en-US')):''}
  </dl><small>${rendererName(s,data)}</small>`
}

// Kept outside the reconciled mission DOM and off the network. This clock
// can refresh a paused label even after the last gameplay draw.
export function performanceHud(stats) {
  let panel,at=-Infinity,detail,position
  return (state,ms)=>{
    const s=state.settings
    // Only the main TV constructs this renderer. The web host also sends
    // its raw room snapshot here, before adding the TV flag for menu UI.
    if (!s.performanceHud || !state.game || !['running','paused'].includes(state.status)) {
      if (panel) {
        panel.remove()
        panel=null
      }
      return
    }
    if (!panel) {
      panel=document.createElement('aside')
      panel.id='performance-hud'
      panel.setAttribute('aria-label','TV performance')
      document.body.append(panel)
      at=-Infinity
    }
    if (ms-at<500 && detail===s.hudDetail && position===s.hudPosition) return
    at=ms
    detail=s.hudDetail
    position=s.hudPosition
    panel.dataset.position=position??'top-left'
    panel.dataset.framed=String(s.frame!==false)
    panel.innerHTML=hudReadout(s,stats.read(performance.now()),state.game)
  }
}
