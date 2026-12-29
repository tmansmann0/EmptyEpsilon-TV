import {bearing, canHail, distance, objects, radar, rangeLabel, scopeOrigin, selection, scienceRadarRange} from './scope.js'
import {scaleScope} from './scope-zoom.js'
import {frequencyDamage} from '../classic-ballistics.js'
import {clock, degrees, disabled, esc, meter, pct, plotButton, relayReadouts} from './shared.js'
import {icon} from './icons.js'
import {flightVelocity,systemName,glassServiceButton} from './classic-flight.js'

const stat = (label, value) => `<div class="stat"><span>${label}</span><b>${value}</b></div>`
const control = (type, label, value = '', off = false, pressed) =>
  `<button class="btn" data-sensor="${type}" data-value="${esc(value)}"${pressed === undefined ? '' : ' aria-pressed="' + !!pressed + '"'}${disabled(off)}>${label}</button>`
const action = (type, label, value = '', off = false) =>
  `<button class="btn" data-act="${type}" data-value="${esc(value)}"${disabled(off)}>${label}</button>`
const tab = (key, active, pages) => `<div class="segments" role="group" aria-label="${key==='scienceDetails'?'Contact report':'Hack game'}">${pages.map(([value, name]) =>
  control(key, name, value, false, active === value)).join('')}</div>`

let database
async function openDatabase(ui, game, name, refresh) {
  ui.sciencePage = 'database'
  ui.dbSearch = ''
  ui.dbError = false
  if (!database) {
    refresh()
    try { database = (await import('../../legacy/database-data.js')).science }
    catch { ui.dbError = true; refresh(); return }
  }
  ui.dbEntry = name ? databaseRows(game, database).findIndex(row => row?.[0] === name) : ui.dbEntry
  refresh()
}

// Keep all controls scoped to the native console. Ordinary course, waypoint,
// comms and alert controls use the shared bridge action dispatcher.
export function bindSensors(ui, state, send, refresh) {
  bindPan(ui, state, refresh)
  registerModelPreview()
  let lastTune = 0, lastInput, lastValue
  document.addEventListener('click', event => {
    const key = event.target.closest?.('[data-sensor]:enabled')
    if (!key) return
    const g = state()?.game
    if (!g?.classic) return
    const {sensor, value} = key.dataset
    switch (sensor) {
      case 'scan': return send({type:'scan', id:value, source:scopeOrigin(g,'science',ui).id || 'player'})
      case 'linkProbe': return send({type:'linkProbe', id:value || null})
      case 'scanCancel': case 'hackReset': case 'hackClose': return send({type:sensor})
      case 'hack':
        ui.puzzleFlag = false
        ui.hackTarget = null
        return send({type:'hack', id:value, system:key.dataset.system, game:key.dataset.game})
      case 'hackCell': {
        const i = Number(value), n = g.hack?.size
        if (n) send({type:'hackCell',x:i%n,y:Math.floor(i/n),flag:g.hack.game === 'mines' && !!ui.puzzleFlag})
        return
      }
      case 'puzzleFlag': ui.puzzleFlag = !ui.puzzleFlag; break
      case 'database': return openDatabase(ui, g, value, refresh)
      case 'dbEntry':
        ui.dbEntry = Number(value)
        ui.dbSearch = ''
        key.closest('.classic-database').querySelector('[data-db-search]').value = ''
        break
      case 'center': ui.relayCenter = null; break
      case 'relayZoom': case 'scienceZoom':
        scaleScope(g,ui,sensor==='relayZoom'?'comms':'science',value==='in'?2:.5)
        break
      case 'hackTarget':
        ui.place = ''
        ui.hackTarget = value
        break
      case 'sciencePage': case 'scienceDetails': case 'hackSystem': case 'hackGame':
        ui[sensor] = value
        break
    }
    refresh()
  })
  document.addEventListener('input', ({target}) => {
    if (target.hasAttribute('data-db-search')) {
      ui.dbSearch = target.value
      refresh()
    }
    if (target.dataset.slider !== 'scanTune') return
    // Continuous feedback while dragging, followed by an exact final value.
    if (performance.now() - lastTune < 60) return
    lastTune = performance.now()
    tune(target)
  })
  function tune(input) {
    const scan = state()?.game?.scan
    if (scan?.id !== input.dataset.target || scan.stage !== +input.dataset.stage) return
    if (lastInput === input && lastValue === input.value) return
    lastInput = input
    lastValue = input.value
    send({type:'scanTune',index:+input.dataset.value,value:+input.value / 100})
  }
  document.addEventListener('change', ({target}) => {
    if (target.dataset.slider === 'scanTune') { tune(target); lastInput = null }
    if (target.hasAttribute('data-hack-system')) { ui.hackSystem = target.value; refresh() }
    if (target.hasAttribute('data-scan-source')) {
      ui.zoom=1
      ui.scienceSource=target.value?'probe':'ship'
      if(target.value && state()?.game?.player.classicRadarLink!==target.value)send({type:'linkProbe',id:target.value})
      refresh()
    }
    if(target.dataset.scienceFrequency) {
      ui.scienceFrequencies={...ui.scienceFrequencies,[target.dataset.scienceFrequency]:+target.value}
      refresh()
    }
  })
}

function bindPan(ui, state, refresh) {
  let pan
  document.addEventListener('scopepinch',()=>{pan=null})
  document.addEventListener('pointerdown', e => {
    const svg = e.target.closest?.('.classic-relay svg[data-scope]')
    if (!svg || ui.place || pan || e.button !== 0) return
    const p = scopeOrigin(state().game, 'comms', ui)
    const matrix = svg.getScreenCTM()
    pan = {svg, id:e.pointerId, x:e.clientX, y:e.clientY, cx:p.x, cy:p.y, scale:Number(svg.dataset.range)/(100*matrix.a)}
    svg.setPointerCapture(e.pointerId)
  })
  document.addEventListener('pointermove', e => {
    if (e.pointerId !== pan?.id) return
    const dx = e.clientX - pan.x, dy = e.clientY - pan.y
    if (!pan.moved && Math.hypot(dx,dy) < 6) return
    pan.moved = true
    ui.relayCenter = {x:pan.cx - pan.scale*dx,y:pan.cy + pan.scale*dy}
    refresh()
  })
  for (const type of ['pointercancel','lostpointercapture','pointerup']) document.addEventListener(type, e => {
    if (pan?.id !== e.pointerId) return
    const {svg, moved} = pan
    pan = null
    if (type === 'pointerup' && moved) {
      const stop = e => e.stopImmediatePropagation()
      svg.addEventListener('click', stop, {once:true})
      setTimeout(() => svg.removeEventListener('click', stop), 200)
    }
  })
}

function scanLevel(o) {
  return o.classicScanLevel || (o.scanned || o.kind !== 'ship' ? 'full' : 'none')
}

function trackList(g, role, focus, ui={}) {
  const p = role === 'science' ? scopeOrigin(g, role, ui) : g.player
  const list = objects(g, role,ui)
  const preferred = o => o.kind !== 'asteroid' && !['Nebula', 'Mine'].includes(o.classicType)
  const contacts = list.filter(preferred).concat(list.filter(o => !preferred(o)))
  return `<div class="contacts" aria-label="Contacts">
    ${g.classicMarks?.length ? '<small>'+g.classicMarks.length+' more · Tap radar</small>' : ''}
    ${contacts.map(o => {
      const relation = scanLevel(o) === 'none' ? 'unknown' : o.relation || 'waypoint'
      return `<button class="contact" data-act="focus" data-value="${esc(o.id)}" data-relation="${esc(relation)}" aria-pressed="${o.id === focus?.id}">
        <span>${esc(o.name || o.classicType)}</span><small>${bearing(p,o)} · ${rangeLabel(g,distance(p,o))}</small>
      </button>`
    }).join('') || '<p>No contacts in range.</p>'}
  </div>`
}

function acquiring(g,p,o) {
  return `<div class="acquiring" aria-live="polite">
    ${stat('Bearing',bearing(p,o))}
    ${stat('Range',rangeLabel(g,distance(p,o)))}
    <small>Acquiring contact…</small>
  </div>`
}

function probePicker(g,ui) {
  const probes = g.objects.filter(o => o.classicType === 'ScanProbe' && (o.classicCanLinkProbe ?? (o.relation === 'ally')))
  if (!probes.length) return ''
  const id = ui.scienceSource==='probe'?g.player.classicRadarLink:null
  return `<select data-scan-source aria-label="Science radar source">
    <option value="">Ship radar</option>
    ${probes.map(o => `<option value="${esc(o.id)}"${id === o.id ? ' selected' : ''}>Probe ${esc(o.name)}</option>`).join('')}
  </select>`
}

// Each curve represents the same signal. The orange curve deviates only by
// the combined error supplied by the simulation, even for multi-axis scans.
function wave(noise) {
  const strength = Math.min(1, Math.sqrt(Math.max(0, noise)))
  const line = Array.from({length:121}, (_, i) => {
    const base = 44 + 15 * Math.sin(i * Math.PI / 15) + 5 * Math.cos(i * Math.PI / 10)
    const error = strength * (14 * Math.sin(i * 1.24) + 9 * Math.cos(i * 3.51))
    return i * 2 + ',' + (base + error).toFixed(1)
  })
  return line.join(' ')
}
const referenceWave = wave(0)

function scanner(g) {
  const scan = g.scan
  const name = g.objects.find(o => o.id === scan.id)?.name || 'Contact'
  const lock = scan.noise < .05
  const noise = +(scan.noise * 100).toFixed(1)
  const time = (Math.max(0,2-scan.lock)).toFixed(1) + 's'
  return `<section class="classic-scan" data-key="scan-${esc(scan.id)}-${scan.stage}">
    <div class="bank scan-signal">
      <h3>${icon('science')} ${esc(name)}</h3>
      ${stat(esc(scan.label), 'Stage ' + scan.stage + '/' + scan.depth)}
      <svg viewBox="0 0 240 88" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 44H240M120 0V88" stroke="#7d91a9" stroke-dasharray="2 4"/>
        <polyline points="${referenceWave}" stroke="var(--green)" stroke-width="3"/>
        <polyline points="${wave(scan.noise)}" stroke="var(--gold)" stroke-width="1.2"/>
      </svg>
      ${meter('Scan', scan.progress, 'green')}
    </div>
    <div class="bank scan-controls">
      ${scan.complexity ? `
        ${stat(lock ? 'Signal locked' : 'Signal error', lock ? time : noise + '%')}
        <p>Match the green wave. Hold error below 5% for 2s.</p>
        ${scan.values.map((v,i) => `<label class="slider">
          <span class="between">Channel ${i+1}<output>${+(v*100).toFixed(1)}%</output></span>
          <input type="range" data-slider="scanTune" data-unit="%" data-value="${i}" data-target="${esc(scan.id)}" data-stage="${scan.stage}" aria-label="Channel ${i+1}"
            min="0" max="100" step=".1" value="${(v*100).toFixed(1)}" style="--amount:${v*100}%">
        </label>`).join('')}` : stat('Scan time left', Math.ceil(scan.duration * (1-scan.progress/100)) + 's')}
      ${control('scanCancel', 'Cancel scan')}
    </div>
  </section>`
}

function signatures(o) {
  if (!o.classicSignature?.length) return ''
  const names = ['Gravity', 'Electrical', 'Biological']
  return `<div class="signatures">${o.classicSignature.slice(0,3).map((value,i) => {
    const v = Number(value) || 0
    return `<div>${stat(names[i],v.toFixed(2))}
      <div class="track"><i style="width:${Math.min(100,Math.abs(v)*100)}%"></i></div></div>`
  }).join('')}</div>`
}

function readings(g, p, o) {
  const d = distance(p,o)
  const target=flightVelocity(o),observer=flightVelocity(p)
  const relative=d>0 ? ((o.x-p.x)*(target.x-observer.x)+(o.y-p.y)*(target.y-observer.y))*6/d : 0
  const level = scanLevel(o)
  const identified = level === 'full' || level === 'simple'
  return `<div class="sensor-vector">
      ${stat('Range',rangeLabel(g,d))}
      ${stat('Bearing',bearing(p,o))}
      ${stat('Rel. speed',relative.toFixed(1) + ' u/min')}
    </div>
    ${level !== 'none' && o.faction ? stat('Faction',esc(o.faction)) : ''}
    ${identified ? stat('Type',esc(o.classicTemplate || o.classicType || o.kind)) : ''}
    ${identified ? integrity(o) : ''}
    ${signatures(o)}`
}

function integrity(o) {
  const hull=Number.isFinite(o.classicHullMax) && Number.isFinite(o.hull) ? `${Math.ceil(o.hull*o.classicHullMax/100)}/${Math.ceil(o.classicHullMax)}` : Number.isFinite(o.hull)?pct(o.hull):''
  const shields=o.classicShieldLevels?.length ? o.classicShieldLevels.map((value,i)=>o.classicShieldMax?.[i]!==undefined?`${Math.ceil(value)}/${Math.ceil(o.classicShieldMax[i])}`:Math.ceil(value)).join(' · ') : Number.isFinite(o.shields)&&o.shields>0?pct(o.shields):''
  return (hull?stat('Hull',hull):'')+(shields?stat('Shields',shields):'')
}

function tactical(g, o) {
  const beams = o.classicBeamCount ?? o.classicBeamWeapons?.length
  return `${stat('Heading', degrees(o.heading || 0))}
    ${integrity(o)}
    ${g.classicFrequencies!==false&&Number.isFinite(o.beamFrequency) && o.beamFrequency>=0 ? stat('Beam band', (400+20*o.beamFrequency)+' THz') : ''}
    ${g.classicFrequencies!==false&&Number.isFinite(o.shieldFrequency) && o.shieldFrequency>=0 ? stat('Shield band', (400+20*o.shieldFrequency)+' THz') : ''}
    ${o.fireRange ? stat('Beam range', rangeLabel(g,o.fireRange)) : ''}
    ${beams ? stat('Beams',beams) : ''}
    ${o.damage ? stat('Beam damage',+o.damage.toFixed(1)) : ''}`
}

const bandLabel=i=>`${400+20*i} THz`
function frequencyChart(title,calculate,own,attack,ui,key) {
  const exact=Array.from({length:21},(_,i)=>calculate(i)*100)
  const index=exact.indexOf((attack?Math.max:Math.min)(...exact))
  const values=exact.map(Math.round), best=values[index]
  const selected=ui.scienceFrequencies?.[key]??index
  return `<section class="science-frequency"><h4>${title}</h4>
    ${stat('Best tuning',bandLabel(index)+' · '+best+'%')}
    ${Number.isInteger(own)&&own>=0&&own<values.length?stat('Current',bandLabel(own)+' · '+values[own]+'%'):''}
    <div class="frequency-curve" role="img" aria-label="${title}: most favorable damage at ${bandLabel(index)} is ${best}%.">${values.map((v,i)=>`<i style="--bar:${Math.max(4,(v-40)/110*100)}%;--color:var(--${v===best?'green':attack?v>=100?'gold':'coral':v<=100?'gold':'coral'})"${i===own?' data-current="true"':''} title="${bandLabel(i)}: ${v}%"></i>`).join('')}</div>
    <label class="frequency-inspect">All tuning options<select data-science-frequency="${esc(key)}" aria-label="${title} frequency damage">${values.map((v,i)=>`<option value="${i}"${i===selected?' selected':''}>${bandLabel(i)} · ${v}% damage</option>`).join('')}</select></label>
  </section>`
}

function hasFrequencyData(g,o) {
  return g.classicFrequencies!==false&&(attackFrequency(g,o)||defenseFrequency(g,o))
}

const attackFrequency=(g,o)=>Number.isFinite(o.shieldFrequency)&&o.shieldFrequency>=0&&g.player.classicBeamWeapons?.length&&o.classicShieldMax?.length
const defenseFrequency=(g,o)=>Number.isFinite(o.beamFrequency)&&o.beamFrequency>=0&&g.player.classicShieldMax?.length&&(o.classicBeamCount??o.classicBeamWeapons?.length)>0

function frequencyReport(g,o,ui) {
  const p=g.player
  return (attackFrequency(g,o) ? frequencyChart('Damage from our beams',i=>frequencyDamage(i,o.shieldFrequency),p.beamFrequency,true,ui,o.id+'-beam'):'')+
    (defenseFrequency(g,o) ? frequencyChart('Damage to our shields',i=>frequencyDamage(o.beamFrequency,i),p.shieldFrequency,false,ui,o.id+'-shield'):'')
}

function engineeringReport(o) {
  return Object.entries(o.classicSystemHealth).map(([key,health]) => {
    const hacked = o.classicHacked?.[key]
    return `<div class="sensor-system">
      ${stat(esc(systemName(key)),pct(health))}
      <div class="track"><i style="width:${Math.max(0,Math.min(health,100))}%;background:var(--${health<50?'coral':'green'})"></i></div>
      ${hacked > 0 ? stat('Hacked',pct(hacked)) : ''}
    </div>`
  }).join('')
}

// Keep the target, scan command and view selector in reach while reading.
// A new contact or view starts at the top. Simulation updates retain the node.
export function scienceReport(ui, title, key, content, command = '', views = '') {
  const expanded = !!ui.scienceExpanded
  return `<div class="bank right science-report">
    <div class="sensor-heading">
      <h3 id="sensor-heading" title="${esc(title)}">${esc(title)}</h3>
      ${command}
      <button class="sensor-page" data-act="reportPage" aria-controls="sensor-report">
        <span>More</span><span>Top</span>${icon('down')}
      </button>
      <button class="science-expand" data-act="scienceExpand" aria-expanded="${expanded}" aria-controls="sensor-report"
        aria-label="${expanded ? 'Show radar and contacts' : 'Expand report'}">
        ${icon(expanded ? 'shrink' : 'fullscreen')}<span>${expanded ? 'Radar' : 'Expand'}</span>
      </button>
    </div>
    ${views}
    <div class="bank sensor-data" role="region" tabindex="0" aria-labelledby="sensor-heading" id="sensor-report" data-key="${esc(key)}">${content}</div>
  </div>`
}

function details(g, ui, o) {
  if (!o) return scienceReport(ui, 'No signal', 'empty', '<p>Select a contact on the radar or in the list.</p>')
  const source = scopeOrigin(g,'science',ui)
  if(o.markOnly)return scienceReport(ui,'Radar contact',o.id,acquiring(g,source,o))
  if(!o.kind)return scienceReport(ui,o.name,o.id,stat('Waypoint',rangeLabel(g,distance(g.player,o)))+stat('Bearing',bearing(g.player,o)))
  const level = scanLevel(o)
  const known = level === 'full' || level === 'simple'
  const scannable = o.classicScannable ?? (!known || level === 'simple')
  const canScan = g.player.classicProperties?.canScan !== false
  const inRange=distance(source,o)<=scienceRadarRange(g,ui)&&!o.outOfRange
  const scannerVisible=o.classicScanSources===undefined||!!(o.classicScanSources&(source===g.player?1:2))
  const pages = [['readings','Signal']]
  if (level === 'full' && ['ship','station'].includes(o.kind)) pages.push(['tactical','Tactical'])
  if (o.classicSystemHealth) pages.push(['systems','Systems'])
  if (level==='full' && hasFrequencyData(g,o)) pages.push(['frequencies','<span>Frequencies</span><span aria-hidden="true">Freq</span>'])
  const page = pages.some(([key]) => key === ui.scienceDetails) ? ui.scienceDetails : 'readings'
  const description = o.classicScanDescription ?? (known && o.description)
  const label = level === 'simple' ? 'Deep scan' : 'Scan'
  const lookup = known && o.classicTemplate ? control('database','Look up ship',o.classicTemplate) : ''
  const command = scannable ? control('scan',!canScan?'No scanner':!inRange?'Outside scanner range':!scannerVisible?'Signal blocked':label,o.id,!canScan||!inRange||!scannerVisible) : lookup
  const content = `
    ${page === 'systems' ? engineeringReport(o) : page === 'tactical' ? tactical(g,o) : page==='frequencies' ? frequencyReport(g,o,ui) : readings(g,g.player,o)}
    ${page==='readings'&&source!==g.player?stat('From probe',rangeLabel(g,distance(source,o))):''}
    ${page === 'readings' && description ? `<p>${esc(description)}</p>` : ''}
    ${scannable ? lookup : ''}`
  return scienceReport(ui, o.name, o.id + '-' + page, content, command, pages.length > 1 ? tab('scienceDetails',page,pages) : '')
}

export function science(g, ui) {
  if (g.scan?.classic) return scanner(g)
  if (ui.sciencePage === 'database') return databasePage(g,ui)
  const focus = selection(g,'science',ui)
  return `<section class="instruments classic-sensors classic-science science-console" data-key="science">
    <div class="bank left">
      ${control('database',icon('log') + ' Database')}
      ${probePicker(g,ui)}
      ${trackList(g,'science',focus,ui)}
    </div>
    ${radar(g,false,'science',ui)}
    ${details(g,ui,focus)}
  </section>`
}

// The preview owns its canvas in a shadow root. Live console reconciliation
// leaves it alone, and changing articles releases its mesh and renderer.
function registerModelPreview() {
  if (!window.customElements || customElements.get('ee-ship-preview')) return
  customElements.define('ee-ship-preview', class extends HTMLElement {
    connectedCallback() {
      const root = this.shadowRoot || this.attachShadow({mode:'open'})
      if (this.hasAttribute('data-fleet-preview') && typeof IntersectionObserver==='function') {
        this.visibility=new IntersectionObserver(([entry])=>{
          if (entry.isIntersecting) this.mount(root)
          else if (this.connection) this.unmount()
        })
        this.visibility.observe(this)
      } else this.mount(root)
    }
    mount(root) {
      if (this.connection)return
      const connection = this.connection = {}
      root.textContent = 'Loading model…'
      import('./classic-preview.js').then(({preview}) => {
        if (this.connection === connection) this.dispose = preview(root, this.dataset.model,{
          turntable:this.hasAttribute('data-turntable'), reduced:this.hasAttribute('data-reduced-motion'),
          rotationToggle:!this.hasAttribute('data-fleet-preview')
        })
      }).catch(() => { if (this.connection === connection) root.textContent = 'Model unavailable' })
    }
    disconnectedCallback() {
      this.visibility?.disconnect()
      this.visibility=null
      this.unmount()
    }
    unmount() {
      this.connection = null
      this.dispose?.()
      this.dispose = null
      this.shadowRoot.replaceChildren()
    }
  })
}

function hackSetup(g, ui, focus) {
  const systems = focus.classicHackable
  const system = systems.includes(ui.hackSystem) ? ui.hackSystem : systems[0]
  const mode = g.classicHackingGames
  const forced = ['lights','mines'].includes(mode)
  const game = forced ? mode : ui.hackGame || 'lights'
  return `<div class="bank right">
    <h3>${esc(focus.name)}</h3>
    <select data-hack-system aria-label="Disrupt system">
      ${systems.map(key => `<option value="${esc(key)}"${key === system ? ' selected' : ''}>${esc(systemName(key))}</option>`).join('')}
    </select>
    ${forced ? '' : tab('hackGame',game,[['lights','Lights'],['mines','Mines']])}
    <button class="btn" data-sensor="hack" data-value="${esc(focus.id)}" data-system="${esc(system)}" data-game="${game}">Start ${game}</button>
    ${control('hackTarget','Cancel')}
  </div>`
}

function hackBoard(g, ui) {
  const hack = g.hack
  const mines = hack.game === 'mines'
  const target = g.objects.find(o => o.id === hack.id)
  const active = hack.status === 'active'
  const status = active ? '' : hack.status === 'success' ? 'System breached' : 'Link failed'
  return `<section class="classic-hack" data-key="hack-${esc(hack.id)}-${hack.game}">
    <div class="puzzle-wrap">
      <div class="puzzle" style="--cells:${hack.size}" role="group" aria-label="${mines ? 'Mines' : 'Lights'}">
        ${hack.board.map((cell,i) => {
          const state = !mines ? cell ? 'lit' : 'dark' : cell === null ? 'covered' : cell === 'flag' ? 'marked' : cell === 'X' ? 'mine' : 'clear'
          const symbol = mines ? cell === 'flag' ? '⚑' : cell || '' : cell ? '●' : '○'
          const label = `Row ${Math.floor(i/hack.size)+1}, column ${i%hack.size+1}, ${state}${state === 'clear' ? ', '+cell+' adjacent' : ''}`
          return `<button data-sensor="hackCell" data-value="${i}" data-cell="${state}" aria-label="${esc(label)}"${disabled(!active || state === 'clear' || state === 'mine')}>${esc(symbol)}</button>`
        }).join('')}
      </div>
    </div>
    <div class="bank puzzle-controls">
      ${relayReadouts(g)}
      <h3>${esc(target?.name || 'Relay')} · ${esc(systemName(hack.system))}</h3>
      ${meter(mines ? 'Mines' : 'Lights', hack.progress, 'green')}
      ${active ? `
        <p>${mines ? 'Reveal every safe square. Numbers count adjacent mines.' : 'Light every square. Tapping one flips it and its four neighbors.'}</p>
        ${mines ? stat('Attempts',hack.attempts) + control('puzzleFlag','Mark mines','',false,ui.puzzleFlag || false) : ''}` : `<h3 role="status">${status}</h3>`}
      <div class="segments">${control('hackReset','Reset','',!active)}${control('hackClose','Close')}</div>
    </div>
  </section>`
}

function relayActions(g, ui, focus) {
  const p = g.player
  const probe = focus?.classicType === 'ScanProbe'
  const waypoint = focus && !focus.kind
  const hack = focus?.classicHackable?.length && p.classicProperties?.canHack !== false
  if (hack && ui.hackTarget === focus.id) return hackSetup(g,ui,focus)
  let contact = ''
  if (focus?.markOnly) contact=acquiring(g,p,focus)
  else if (waypoint) contact = plotButton(ui.place,'moveWaypoint','Move waypoint',false,focus.id) + action('removeWaypoint','Remove waypoint',focus.id)
  else if (probe) {
    const linked = p.classicRadarLink === focus.id
    const marker = g.probes?.find(o => o.id === focus.id)
    contact = control('linkProbe',linked ? 'Unlink probe' : 'Link to Science',linked ? '' : focus.id,!(focus.classicCanLinkProbe ?? (focus.relation === 'ally')),linked)
    if (marker) contact += stat(marker.moving ? 'In transit' : 'Active',clock(marker.remaining))
  } else if (!g.hail && focus && canHail(focus) && !['Nebula','BlackHole','WormHole','Mine'].includes(focus.classicType)) {
    contact = action('hail','Hail',focus.id)
  }
  return `<div class="bank right">
    <h3>${esc(focus?.name || 'Relay')}</h3>
    ${focus?.faction && ['simple','full'].includes(scanLevel(focus)) ? stat('Faction',esc(focus.faction)) : ''}
    ${contact}${hack ? control('hackTarget','Hack system',focus.id) : ''}
    ${glassServiceButton(p)}
    ${plotButton(ui.place,'waypoint','Add waypoint')}
    ${p.classicProperties?.canLaunchProbe === false ? '' : plotButton(ui.place,'probe','Probe · '+(p.probes ?? 0),!p.probes)}
    <select aria-label="Alert level" data-select="alert">
      ${['green','yellow','red'].map(v => `<option value="${v}"${g.alert===v?' selected':''}>${v[0].toUpperCase()+v.slice(1)} alert</option>`).join('')}
    </select>
  </div>`
}

export function relay(g, ui) {
  if (g.hack) return hackBoard(g,ui)
  const focus = selection(g,'comms',ui)
  return `<section class="instruments classic-sensors relay classic-relay" data-key="relay">
    <div class="bank left">
      ${relayReadouts(g)}
      ${g.hail ? action('relay','Back to hail') : ''}
      ${trackList(g,'comms',focus)}
      ${control('center','Center on ship','',!ui.relayCenter)}
    </div>
    ${radar(g,false,'comms',ui)}
    ${relayActions(g,ui,focus)}
  </section>`
}

// Database IDs are 1-based and persistent. Deletions leave gaps so that
// child relationships survive script edits, serialization and replay.
export function databaseRows(g, base) {
  const rows = [null, ...base]
  for (const [id,row] of Object.entries(g.classicDBChanges || {})) {
    if (Number.isInteger(+id) && +id > 0 && +id <= 100000) rows[+id] = row
  }
  return rows
}

function article(row, id) {
  if (!row) return '<article><h2>Science database</h2><p>Choose a category or search by name.</p></article>'
  const [name,,description,model,image,pairs] = row
  const img = /^[a-z0-9_/-]+\.(?:png|jpg|webp)$/i.test(image)
  return `<article data-key="record-${id}">
    <h2>${esc(name)}</h2>
    ${model ? `<ee-ship-preview data-key="${esc(model)}" data-model="${esc(model)}"></ee-ship-preview>` :
      img ? `<img alt="${esc(name)}" src="/classic/resources/${esc(image)}">` : ''}
    <p>${esc(description)}</p>
    <dl>${(pairs || []).map(([key,v]) => `<dt>${esc(key)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
  </article>`
}

export function databasePage(g, ui, base = database) {
  const close = control('sciencePage',icon('science') + ' Radar','radar')
  if (!base) return `<section class="classic-database">
    <div class="bank">${close}<p role="status">${ui.dbError ? 'Database unavailable' : 'Loading database…'}</p></div>
  </section>`
  const rows = databaseRows(g,base)
  const id = rows[ui.dbEntry] ? ui.dbEntry : 0
  const row = rows[id]
  const parent = rows[row?.[1]] ? row[1] : 0
  const folder = rows.some(r => r && r[1] === id) ? id : parent
  const query = (ui.dbSearch || '').trim().toLowerCase()
  const entries = rows.map((entry, key) => {
    if (!entry || (query ? !entry[0].toLowerCase().includes(query) : entry[1] !== folder)) return ''
    return control('dbEntry',esc(entry[0]),key,false,id === key)
  }).join('')
  return `<section class="classic-database" data-key="database">
    <div class="bank">
      <div class="segments">${close}${control('dbEntry','Up',parent,!id)}${control('dbEntry','Home',0,!id && !query)}</div>
      <input type="search" data-db-search aria-label="Search database" placeholder="Search database" value="${esc(ui.dbSearch)}">
      <div class="db-list" data-key="folder-${folder}-${esc(query)}">${entries || '<p>No matches</p>'}</div>
    </div>
    ${article(row,id)}
  </section>`
}
