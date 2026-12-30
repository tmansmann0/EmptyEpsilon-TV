import {frameLimit,fsrModes,graphicsDefaults,resolutions,tuningDefaults} from '../graphics-settings.js'
import {localRenderStats} from '../space/render-stats.js'
import {thorComparing} from '../space/thor-diagnostics.js'
import {dimensions,performanceLine,rendererName} from '../space/performance-hud.js'
import {icon} from './icons.js'

const qualities=[['auto','Auto'],['high','High'],['low','Low'],['fsr2','FSR 2']]
const outputOptions=resolutions.filter(v=>v!=='preset').map(v=>[v,v==='native'?'Native · up to 4K':v+'p'])
const limits=[['30','30 fps'],['60','60 fps'],['120','120 fps']]
const fsrOptions=Object.entries(fsrModes).map(([v,{name,ratio}])=>[v,name+' · '+ratio+'×'])
const positions=[['top-left','Top left'],['top-right','Top right'],['bottom-left','Bottom left'],['bottom-right','Bottom right']]

function select(s,key,label,options) {
  return `<label class="select-label">${label}<select data-setting="${key}">${options.map(([value,text])=>
    `<option value="${value}"${s[key]===value?' selected':''}>${text}</option>`).join('')}</select></label>`
}

function choices(s,key,label,options) {
  return `<div class="graphics-choices" role="group" aria-label="${label}">${options.map(([value,text])=>
    `<button data-act="graphics" data-mode="${key}" data-value="${value}" aria-pressed="${s[key]===value}">${text}</button>`).join('')}</div>`
}

function slider(s,key,label,min) {
  return `<label class="slider"><span class="between">${label}<output>${s[key]}%</output></span>
    <input type="range" min="${min}" max="100" step="5" value="${s[key]}" data-slider="${key}" data-unit="%"></label>`
}

function hudToggle(s) {
  return `<button class="switch" role="switch" aria-checked="${s.performanceHud}" data-act="setting" data-value="performanceHud">
    <span>Performance HUD<small>Show live FPS on the main TV during missions.</small></span><i></i></button>`
}

export function graphicsEntry(state) {
  const diagnostics=globalThis.EpsilonDiagnostics?
    '<button class="btn soft" data-act="thorDiagnostics">Local diagnostics</button>':''
  if (!state.tv && !state.me?.admin) return diagnostics
  if (diagnostics && !state.remote && thorComparing()) return `<section class="graphics-entry">
    <strong>1080p / 60 fps comparison active</strong>
    <small>High quality, 100% scale, MSAA off, detailed HUD. Fly in Front (3D) and Tactical (2D only) for 10 seconds each, then copy the report.</small>
    ${diagnostics}
    <button class="btn soft" data-act="thorTest">End test and restore graphics</button>
  </section>`
  const s={...graphicsDefaults,...state.settings}
  return `<section class="graphics-entry" aria-label="TV graphics">
    ${select(s,'quality','Graphics quality',qualities)}
    ${s.resolution!=='preset' || s.frameLimit!=='preset'?'<small>Custom limits apply across presets.</small>':''}
    ${hudToggle(s)}
    ${diagnostics && !state.remote?`<button class="btn soft" data-act="thorTest">Test 1080p / 60 fps</button>
    <small>Compare Front (3D) with Tactical (2D only) on this device.</small>`:''}
    ${diagnostics}
    <button class="btn soft" data-act="open" data-value="graphics">${icon('settings')} Advanced graphics ${icon('right')}</button>
  </section>`
}

function status(data,s) {
  return `<div class="graphics-status">
    <span>${icon('tv')} Main TV</span>
    ${data ? `<strong>${rendererName(s,data)}</strong>
    ${data.input && data.output ? `<div>Render <b>${dimensions(data.input)}</b>${icon('right')}Output <b>${dimensions(data.output)}</b></div>` : ''}`
      : '<small>Changes apply live on the TV.</small>'}
  </div>`
}

function tuning(s) {
  if (s.quality==='fsr2') return `<div class="graphics-fsr">
    ${select(s,'fsrPreset','FSR 2 preset',fsrOptions)}
    ${slider(s,'fsrSharpness','Sharpening',0)}
    <small>FSR 2 upscales the forward view with WebGPU. Higher ratios render fewer pixels. The TV uses WebGL 2 if FSR is unavailable.</small>
  </div>`
  return `${slider(s,'renderScale','3D render scale',50)}
    ${select(s,'antialias','Anti-aliasing',[['preset','Use preset'],['on','MSAA on'],['off','Off']])}
    <small>Lower the 3D scale for smoother flight. The bridge and text stay sharp.</small>`
}

export function graphicsPanel(state,ui={}) {
  if (!state.tv && !state.me?.admin) return ''
  const s={...graphicsDefaults,...state.settings}
  const data=state.tv && localRenderStats()
  const customized=Object.entries(tuningDefaults).some(([key,value])=>s[key]!==value)
  const section=ui.graphicsPage==='monitor'?'monitor':'rendering'
  const size={auto:'Adaptive',high:'4K',low:'540p',fsr2:'1080p'}[s.quality]
  const hz=s.quality==='low'?'30':s.quality==='auto' && s.resolution==='preset'?'30–60':'60'
  return `<section class="graphics-panel" data-section="${section}">
    ${status(data,s)}
    <div class="graphics-tabs graphics-choices" role="group" aria-label="Graphics section">
      <button data-act="graphicsPage" data-value="rendering" aria-pressed="${section==='rendering'}">Rendering</button>
      <button data-act="graphicsPage" data-value="monitor" aria-pressed="${section==='monitor'}">Performance HUD</button>
    </div>
    <div class="graphics-columns">
      <section class="graphics-rendering">
        <h3>Rendering</h3>
        ${choices(s,'quality','Graphics quality',qualities)}
        ${select(s,'resolution','Output limit',[['preset','Preset · '+size],...outputOptions])}
        ${select(s,'frameLimit','Flight limit',[['preset','Preset · '+hz+' fps'],...limits])}
        <small>${s.quality==='auto' && s.resolution==='preset'?'Auto adjusts resolution to keep up with the scene.':'Output fits the TV without stretching.'} Hails and charts use up to ${frameLimit(s,1920,true,'hail',false)} fps.</small>
        <div class="graphics-tuning">${tuning(s)}</div>
        <button class="btn soft" data-act="resetGraphics"${customized?'':' disabled'}>Reset tuning</button>
      </section>
      <section class="graphics-monitor">
        <h3>Live monitor</h3>
        ${hudToggle(s)}
        ${choices(s,'hudDetail','HUD detail',[['compact','Compact'],['detailed','Detailed']])}
        <small>${s.hudDetail==='compact'?'FPS and a four-second frame-time graph.':'Adds frame time, simulation speed, updates, resolution and renderer.'}</small>
        <div class="graphics-position">
          <strong>HUD position</strong>
          ${choices(s,'hudPosition','HUD position',positions)}
        </div>
        ${data && state.game ? `<div class="graphics-preview">
          ${performanceLine(data)}
          <small>Frame time · Last 4 seconds · Guide at 33 ms</small>
        </div>` : ''}
      </section>
    </div>
  </section>`
}
