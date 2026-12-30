import {screenConfig, screenLayout, screenPresets, projectPoint, projectionMatrix} from '../screens.js'
import {icon} from './icons.js'
import {control, disabled, esc} from './shared.js'
import {cameraDiagram, fieldReading, mountAt, mountDrag, mountPatch, mountPicker} from './camera-map.js'

const tabs = {layout: 'Layout', camera: 'Camera', effects: 'Effects', bays: 'Panels', device: 'Device'}
const sides = {port: 'Port', forward: 'Forward', starboard: 'Starboard', aft: 'Aft'}
const modes = {rim: 'Frames on black', recess: 'Recess on black', deep: 'Deep cut on black', glass: 'Glass on black', wall: 'Solid wall', view: 'Full screen'}
const contents = {junction: 'Sparking wires', pipes: 'Coolant pipes', breaker: 'Power &amp; fire'}
const shapes = {round: 'Round', long: 'Long porthole', cabin: 'Cabin', wide: 'Wide', square: 'Square'}
const tests = {identify: 'Identify', grid: 'Grid', alert: 'Alert', damage: 'Damage'}
const testNames = {...tests, repair: 'Glass repair', panels: 'Open panels', repaired: 'Repaired panels'}
const allowed = s => (!s.handheld || s.online) && (s.tv || s.me?.admin) && s.screens
const dimensions = d => d.width && d.height ? `${d.width} × ${d.height}` : ''
const aspect = d => d.width && d.height ? d.width / d.height : 16 / 9
const preset = id => screenPresets.find(p => p.id === id) || screenPresets[0]
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const clamp = (n, min, max) => Math.min(max, Math.max(min, Math.round(n * 10) / 10))
const portAt = (c, i) => i >= 0 && i < c.count && c.mode !== 'view' ? i : -1

export function screenEntry(s) {
  if (!allowed(s)) return ''
  const count = s.screens.pending.length
  return `<button class="btn soft" data-act="open" data-value="screens">${icon('tv')} Screens &amp; projectors${count ? ` <b aria-label="${count} waiting to pair">${count}</b>` : ''}</button>`
}

export function displayShortcut(s) {
  if (!s.me?.admin || !s.screens) return ''
  const {devices, pending} = s.screens
  const n = pending.length
  const summary = n ? n+' waiting' : devices.length ?
    devices.filter(d => d.online).length+' / '+devices.length+' online' : 'Add display'
  return `<button class="paired-entry" data-act="manageDisplays" data-pending="${!!n}">
    ${icon('tv')}<span>${n ? 'Pair display' : 'Screens &amp; projectors'}</span>
    <small aria-live="polite">${summary}</small>${icon('right')}
  </button>`
}

// Share only the receiver address and room code. The display still needs
// separate approval. Never pass along a controller link or saved device key.
export function displayLink({url,roomCode}) {
  let target
  try { target = new URL(url) } catch { return '' }
  if (!['http:', 'https:'].includes(target.protocol) || !/\/screen\/?$/.test(target.pathname)) return ''
  target.username = target.password = target.search = ''
  target.hash = roomCode || ''
  return target.href
}

async function copyLink(sheet, url, notify) {
  try {
    await navigator.clipboard.writeText(url)
    return notify('Display link copied.')
  } catch {
    // LAN hosts commonly use HTTP, where the Clipboard API is unavailable.
    const address = sheet.querySelector('.sc-address')
    if (!address || address.textContent !== url) return
    const selection = window.getSelection()
    selection.selectAllChildren(address)
    if (document.execCommand?.('copy')) {
      selection.removeAllRanges()
      return notify('Display link copied.')
    }
    notify('Press and hold the link to copy it.')
  }
}

function status(d) {
  const summary = [d.online ? 'Online' : 'Offline', d.shipName, dimensions(d), testNames[d.test] && 'Test · ' + testNames[d.test], d.config.blank && 'Blackout']
  return `<small class="sc-status" data-online="${d.online}">${summary.filter(Boolean).join(' · ')}</small>`
}

// All positions use the receiver's aspect ratio. Convert from ship coordinates
// to the SVG's top-left origin only after projector alignment.
function diagram(c, ratio, selected = -1, interactive = false, clip = 'sc-aperture', bay = -1) {
  const {width, height, ports, lamps, beacons, panels} = screenLayout(c, ratio)
  function point(x, y) {
    // A window can be dragged well beyond the output. Keep its off-screen
    // outline in front of the projection plane, then clip to the actual wall.
    if (c.keystoneX || c.keystoneY) {
      x = Math.max(-width*.6, Math.min(width*.6, x))
      y = Math.max(-height*.6, Math.min(height*.6, y))
    }
    const p = projectPoint(c, ratio, {x, y})
    return [+(p.x + width / 2).toFixed(3), +(height / 2 - p.y).toFixed(3)]
  }
  function outline({x, y, w, h, shape}, radius = .08) {
    const r = Math.min(w, h) * (shape === 'round' ? .5 : shape === 'square' ? .082 : shape === 'long' ? .36 : radius)
    if (shape === 'cabin') {
      const a = w / 2, b = h / 2, top = a - .128*Math.min(w,h), bottom = a - .179*Math.min(w,h)
      return `M${point(x + top, y + b)}L${point(x - top, y + b)}
        C${point(x - a, y + b)} ${point(x - a, y - b)} ${point(x - bottom, y - b)}L${point(x + bottom, y - b)}
        C${point(x + a, y - b)} ${point(x + a, y + b)} ${point(x + top, y + b)}Z`
    }
    const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
    return corners.map(([sx, sy], i) => {
      const xx = x + sx * w / 2, yy = y + sy * h / 2
      const k = .447715 * r // Cubic approximation of a quarter circle.
      const points = [point(xx, yy - sy*r), point(xx, yy - sy*k), point(xx - sx*k, yy), point(xx - sx*r, yy)]
      if (i % 2) points.reverse()
      return `${i ? 'L' : 'M'}${points[0]}C${points.slice(1).join(' ')}`
    }).join('') + 'Z'
  }
  const fixtures = (list, cls) => list.map((p,i) => {
    const shape = p.mount === 'wall' ? 'round' : p.shape
    if (cls === 'panel') {
      const [x,y] = point(p.x,p.y)
      return `<g data-bay="${i}" class="${i === bay ? 'sc-selected' : ''}">
        <path class="sc-panel" d="${outline(p)}"/>${bay >= 0 ?
         `<text x="${x}" y="${y}" dy=".32em" font-size="${p.h*.8}">${i+1}</text>` : ''}</g>`
    }
    const spill = (c.wallLight || c.mode === 'wall') ?
      `<path fill="url(#${clip}-${cls})" d="${outline({...p, shape, w:p.w+1.9, h:p.h+1.9})}"/>` : ''
    return spill + `<path class="sc-${cls}" d="${outline({...p,shape}, p.mount ? .27 : .08)}"/>`
  }).join('')
  const windows = ports.map((p, i) => {
    const [x, y] = point(p.x, p.y)
    // screenLayout sizes the clear glass. Add the cabin model's trim on both sides.
    const size = Math.min(p.w, p.h), deep = c.mode === 'deep'
    const trim = size * (deep ? .33 : c.mode === 'recess' ? .242 : p.shape === 'round' ? .42 : p.shape === 'long' ? .272 : .23)
    const dx = deep ? .044 * size * Math.min(1, Math.max(-1, p.x / (.316*width) + .3)) : 0
    const dy = deep ? .041 * size : 0
    const rim = t => outline({...p, x: p.x + dx*t, y: p.y + dy*t, w: p.w + trim*t, h: p.h + trim*t}, .185)
    return `<g data-port="${i}" class="${bay < 0 && (selected === i || selected === -1) ? 'sc-selected' : ''}">
      <path d="${rim(1)}" class="sc-rim"/>
      ${deep ? `<path d="${rim(.5)}" class="sc-reveal"/>` : ''}
      <path d="${rim(0)}" class="sc-glass"/>
      <text x="${x}" y="${y}" dy=".33em" font-size="${Math.min(p.w, p.h, 3) * .45}">${p.slot || i + 1}</text>
    </g>`
  }).join('')
  const view = c.mode === 'view'
  const boundary = outline({x: 0, y: 0, w: width, h: height}, 0)
  return `<svg class="sc-map" data-mode="${c.mode}" data-wall-light="${c.wallLight || c.mode === 'wall'}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${view ? 'Full screen' : ports.length + ' window'} layout"${interactive && !view ? ' data-drag' : ''}>
    <defs><clipPath id="${clip}"><path d="${boundary}"/></clipPath>
      <radialGradient id="${clip}-lamp"><stop stop-color="#ffe4ab" stop-opacity=".56"/><stop offset="1" stop-color="#ffe4ab" stop-opacity="0"/></radialGradient>
      <radialGradient id="${clip}-beacon"><stop stop-color="#ff5036" stop-opacity=".65"/><stop offset="1" stop-color="#ff5036" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${width}" height="${height}" fill="#020409"/>
    <path class="sc-boundary" d="${boundary}"/>
    <g clip-path="url(#${clip})">
    <path class="sc-axis" d="M0 ${height/2}H${width}M${width/2} 0V${height}"/>
    ${view ? `<text x="${width/2}" y="${height/2}" dy=".33em" font-size=".85">FULL VIEW</text>` :
      fixtures(lamps, 'lamp') + fixtures(beacons, 'beacon') + windows + fixtures(panels, 'panel')}
    </g>
  </svg>`
}

function list(screens) {
  const {url, pending, devices, warning, roomCode} = screens
  const link = displayLink(screens)
  return `<div class="sc-list">
    <section><h3>Add a screen</h3>
      ${warning ? `<p role="alert">${esc(warning)}</p>` : ''}
      <div class="sc-pairing${pending.length?' has-code':''}">
        <p>${pending.length?'Tap the code shown on the display.':'Waiting for the display’s four-letter code…'}</p>
      <div class="sc-queue" aria-live="polite">${pending.map(d =>
        `<button data-sc="pair" data-value="${esc(d.code)}" data-key="${esc(d.code)}">
          <b>${esc(d.code)}</b><small>${dimensions(d)}</small>Pair ${icon('right')}</button>`).join('')}</div>
      </div>
      <p>${roomCode?'Open this link on the extra TV or projector.':'Open this link on a display on the same network.'}</p>
      <strong class="sc-address">${esc(link || url)}</strong>
      <div class="sc-links">
        ${link ? `<button data-sc="copy">Copy link</button>
        ${typeof globalThis.navigator?.share==='function'?'<button data-sc="share">Share link</button>':''}` : ''}
        <button data-sc="launch" aria-label="Open display in a new tab here">Open here</button>
      </div>
      ${roomCode?`<p class="sc-manual">Or open <b>${esc(url)}</b> and enter <b class="sc-room">${esc(roomCode.slice(0,4))} ${esc(roomCode.slice(4))}</b>.</p>`:''}
    </section>
    <section><h3>Saved screens <small>${devices.length}</small></h3>
      ${devices.map((d, i) => `<button class="sc-device" data-sc="edit" data-key="${esc(d.id)}" data-value="${esc(d.id)}">
        ${diagram(d.config, aspect(d), -1, false, 'sc-aperture-' + i)}<span>${esc(d.name)}${status(d)}</span>${icon('right')}
      </button>`).join('') || `<div class="sc-example">${diagram(screenConfig({preset: 'starboard-triple'}), 16/9)}
        <p>Pair a screen to choose a view, align the windows and test the lights.</p></div>`}
    </section>
  </div>`
}

function presetPicker(model, d, pairing) {
  const choice = preset(model.preset)
  const config = screenConfig({preset: choice.id})
  return `<div class="sc-picker">
    <figure>${diagram(config, aspect(d))}<figcaption>${esc(choice.description)}</figcaption></figure>
    <form id="sc-apply">
      ${pairing ? `<label>Screen name<input name="name" maxlength="40" placeholder="${esc(choice.label)}" autocomplete="off"></label>` : ''}
      <label>Starting layout<select name="preset">${screenPresets.map(p =>
        `<option value="${esc(p.id)}"${choice.id === p.id ? ' selected' : ''}>${esc(p.label)}</option>`).join('')}</select></label>
      ${pairing ? '' : '<p>This replaces the current layout, alignment and effects. You can undo the change.</p>'}
      <button type="submit" class="sc-primary"${disabled(pairing && model.pairing)}>
        ${icon('check')} ${pairing ? model.pairing ? 'Pairing…' : 'Pair screen' : 'Apply preset'}
      </button>
    </form>
  </div>`
}

const bayFields = {bayX:'x',bayY:'y',baySize:'scale',bayKind:'kind',bayLid:'lid'}
function controls(c, tab, index, d, bayIndex) {
  const port = c.ports[index]
  const field = key => Object.hasOwn(bayFields,key) ? c.bays[bayIndex][bayFields[key]] : port && ['x', 'y', 'portScale'].includes(key)
    ? port[key === 'portScale' ? 'scale' : key] : c[key]
  const range = (key, label, min = -100, max = 100, unit = '%', step = .1) => {
    const value = field(key)
    const reading = fieldReading(key,value,unit)
    const bump = (sign, name) => `<button data-sc="bump" data-value="${key}" data-step="${sign * step}" aria-label="${name} ${label}">${sign > 0 ? '+' : '−'}</button>`
    return `<div class="sc-range" data-key="${key}">
      <label for="sc-${key}">${label}</label><output for="sc-${key}">${reading}</output>
      ${bump(-1, 'Decrease')}<input id="sc-${key}" data-field="${key}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-valuetext="${reading}" style="--amount:${100*(value-min)/(max-min)}%">${bump(1, 'Increase')}
    </div>`
  }
  const toggle = (key, label) => `<button class="switch" role="switch" data-sc="toggle" data-value="${key}" aria-checked="${!!c[key]}">${label}<i></i></button>`
  const select = (key, label, options) => `<label>${label}<select data-field="${key}">${Object.entries(options).map(([value, text]) =>
    `<option value="${value}"${String(field(key)) === value ? ' selected' : ''}>${text}</option>`).join('')}</select></label>`
  switch (tab) {
    case 'camera':
      return `${mountPicker(c)}
        ${select('side', 'Facing', sides)}
        ${c.count === 1 ? select('slot', 'View segment', c.side === 'aft' ?
          {0: 'Full width', 1: 'Port · 1', 2: 'Starboard · 2'} :
          {0: 'Full width', 1: 'First · 1', 2: 'Centre · 2', 3: 'Last · 3'}) : ''}
        <h3>Lens</h3>
        ${range('yaw', 'Turn left / right', -180, 180, '°')}
        ${range('pitch', 'Pitch down / up', -80, 80, '°')}
        ${range('fov', 'Field of view', 25, 140, '°')}
        <small>Adjust the lens as the pier rises. Launch restores your flight settings.</small>
        <h3>Position on hull</h3>
        <small>Zero is amidships. Move from the centre to the edge of your ship.</small>
        ${range('eyeFore', 'Aft / bow', -100, 100, '%', 1)}
        ${range('eyeRight', 'Port / starboard', -100, 100, '%', 1)}
        ${range('eyeUp', 'Below / above', -100, 100, '%', 1)}
        <button data-sc="reset" data-value="camera">Reset camera</button>`
    case 'effects':
      return `${toggle('windowSound', 'Sound on main TV')}
        <small>Hear tests, hits and repairs for this screen. Adjust Ship effects on the main TV to change the volume.</small>
        ${toggle('reduced', 'Reduce motion and flicker')}
        ${c.mode === 'view' ? '' : range('glass', 'Glass effect', 0, 150)}
        ${toggle('cracks', 'Cracked glass')}
        ${c.cracks ? range('crackVisibility', 'Crack visibility', 40, 200) +
          range('refraction', 'Shard refraction', 0, 175) : ''}
        ${c.cracks || d.test === 'repair' ? `<button data-sc="test" data-value="repair" aria-pressed="${d.test === 'repair'}"${disabled(!d.online && d.test !== 'repair')}>${d.test === 'repair' ? 'Stop glass repair test' : 'Preview self-healing glass'}</button>` : ''}
        ${c.mode === 'view' ? '<p>Choose a window layout to add lights and damage panels.</p>' : `
          <h3>Lighting</h3>
          ${toggle('lamp', 'Overhead lights')}
          ${select('beacon', 'Alert beacons', {none: 'None', single: 'One', pair: 'Two'})}
          ${c.beacon === 'none' ? '' : select('mount', 'Beacon mount', {ceiling: 'Ceiling · hanging', wall: 'Wall · face out'})}
          ${c.mode === 'wall' ? '' : toggle('wallLight', 'Cast light on bare wall')}
          ${range('lampY', 'Light height')}
          ${toggle('flicker', 'Light flicker')}
          <button data-sc="tab" data-value="bays">Edit damage panels</button>`}`
    case 'bays': {
      if (c.mode === 'view') return '<p>Choose a window layout to add damage panels.</p>'
      const panels = screenLayout(c,aspect(d)).panels
      const bay = panels[bayIndex]
      const auto = c.bays[bayIndex]?.kind === 'auto' ? ' · '+contents[bay?.kind] : ''
      return `${select('panels','Panels',{0:'None',1:'One',2:'Two',3:'Three'})}
        ${bay || d.test === 'panels' ? `<button data-sc="test" data-value="panels" aria-pressed="${d.test === 'panels'}"${disabled(!d.online && d.test !== 'panels')}>${d.test === 'panels' ? 'End panel preview' : 'Hold panels open'}</button>` : ''}
        ${bay ? `${select('panelLayout','Placement',{scatter:'Scattered',mirror:'Mirrored scatter',row:'Row · nearest hit'})}
          <div class="sc-segments" role="group" aria-label="Edit a panel">${panels.map((p,i)=>
            `<button data-sc="bay" data-value="${i}" aria-pressed="${i===bayIndex}">Panel ${i+1}</button>`).join('')}</div>
          ${select('bayKind','Contents',{auto:'Auto'+auto,...contents})}
          ${select('bayLid','Cover',{auto:'Auto',hinged:'Swing open',eject:'Blow off'})}
          <small>${bay.stage == null ? 'The panel nearest the hit opens first.' :
            'Opens '+['first','second','third'][bay.stage]+'. Smaller panels open first.'}</small>
          ${range('bayX','Left / right')}${range('bayY','Down / up')}${range('baySize','Size',50,175)}
          <button data-sc="reset" data-value="bay">Reset panel ${bayIndex+1}</button>
          <h3>All panels</h3>
          ${range('panelY','Height of all panels')}
          ${c.mode === 'wall' ? '' : select('panelRepair','After repairs',{open:'Leave exposed',refit:'Refit covers'}) +
            (c.panelRepair === 'open' ? range('repairedBrightness','Repaired brightness',20,100,'%',1) +
              '<small>Equipment stays visible until the mission ends. A second hit can damage it again.</small>' :
              range('seam','Repaired seams',0,180) +
              '<small>Set to 0% to return repaired covers to black.</small>')}` : ''}
        ${(bay && c.mode !== 'wall') || d.test === 'repaired' ? `<button data-sc="test" data-value="repaired" aria-pressed="${d.test === 'repaired'}"${disabled(!d.online && d.test !== 'repaired')}>${d.test === 'repaired' ? 'End repair preview' : 'Show repaired panels'}</button>` : ''}
        ${toggle('sparks','Sparks')}${toggle('steam','Steam')}${toggle('fire','Fire')}`
    }
    case 'device':
      return `<form id="sc-rename"><label>Screen name
        <input name="name" value="${esc(d.name)}" maxlength="40" required autocomplete="off" data-key="${esc(d.name)}"></label>
        <button>Rename</button></form>
        ${select('quality', 'Graphics quality', {auto: 'Auto', low: 'Low', high: 'High'})}
        <h3>Projector alignment</h3>
        ${range('tilt', 'Rotation', -30, 30, '°')}
        ${range('keystoneX', 'Horizontal keystone', -40, 40)}
        ${range('keystoneY', 'Vertical keystone', -40, 40)}
        <button data-sc="reset" data-value="alignment">Reset alignment</button>
        <button class="sc-danger" data-sc="remove">Remove screen</button>`
    case 'layout':
      return `${select('mode', 'Projection', modes)}
        ${c.mode === 'view' ? '<p>Full screen shows space without the wall. Adjust the view in Camera.</p>' : `
          <div class="sc-segments" role="group" aria-label="Move and resize">
            <button data-sc="port" data-value="-1" aria-pressed="${index === -1}">All</button>
            ${screenLayout(c).ports.map(({slot}, i) =>
              `<button data-sc="port" data-value="${i}" aria-pressed="${index === i}">Port ${slot || i+1}</button>`).join('')}
          </div>
          ${port ? range('x', 'Left / right') + range('y', 'Down / up') + range('portScale', 'Size', 30, 200) :
            `<div class="sc-row">${select('count', 'Windows', {1: 'One', 2: 'Two', 3: 'Three'})}${select('shape', 'Shape', shapes)}</div>
              ${range('scale', 'Size', 30, 200)}
              ${c.count > 1 ? range('spacing', 'Spacing', 25, 200) : ''}
              ${range('offsetX', 'Left / right')}${range('offsetY', 'Down / up')}`}
          <button data-sc="reset" data-value="position">Reset ${port ? 'window' : 'all positions'}</button>`}`
  }
}

function shipPicker(device, ships = []) {
  if (device.fleet)return `<p class="sc-ship">Fleet ship · ${esc(device.shipName)}</p>`
  if (ships.length < 2 && !device.shipId) return ''
  const available=ships.some(ship=>ship.id===device.shipId)
  return `<label class="sc-ship">Ship
    <select data-sc-ship>
      <option value=""${!device.shipId?' selected':''}>Follow main TV</option>
      ${device.shipId && !available?`<option value="${esc(device.shipId)}" selected disabled>${esc(device.shipName)} (unavailable)</option>`:''}
      ${ships.map(ship=>`<option value="${esc(ship.id)}"${ship.id===device.shipId?' selected':''}>${esc(ship.name)}</option>`).join('')}
    </select></label>`
}

function editor(model, d, ships) {
  const c = d.config, i = portAt(c, model.port)
  const bay = Math.min(model.bay || 0,c.panels-1)
  return `<div class="sc-editor">
    <section class="sc-preview">
      <div class="sc-segments">
        <button data-sc="presets">Presets</button>
        <button data-sc="undo"${disabled(!model.history.length)}>Undo</button>
        <button data-sc="toggle" data-value="blank" aria-pressed="${c.blank}">Blackout</button>
      </div>
      <figure>${model.tab === 'camera' ? cameraDiagram(c,aspect(d)) :
        diagram(c, aspect(d), i, true, 'sc-aperture', model.tab === 'bays' ? bay : -1)}</figure>
      <small>${!d.online ? 'Offline · Changes apply on reconnect' :
        testNames[d.test] ? testNames[d.test] + ' test running' :
        c.blank ? 'Blackout on · Tests still visible' :
        model.tab === 'camera' ? 'Tap a mount or drag the camera on the ship' :
        c.mode === 'view' ? 'Full screen · Changes are live' : model.tab === 'bays' && bay >= 0 ? 'Drag a numbered panel to move it' : 'Drag a window or the background to move'}</small>
      <div class="sc-segments sc-tests" role="group" aria-label="Test this screen">
        ${Object.entries(tests).map(([key, name]) => `<button data-sc="test" data-value="${key}" aria-pressed="${d.test === key}" aria-label="${d.test === key ? 'Stop ' : ''}${name} test"${disabled(!d.online && d.test !== key)}>${d.test === key ? 'Stop' : name}</button>`).join('')}
      </div>
    </section>
    <section class="sc-controls">
      ${shipPicker(d,ships)}
      <nav class="sc-segments" aria-label="Screen settings">
        ${Object.entries(tabs).map(([id, name]) => `<button data-sc="tab" data-value="${id}" aria-pressed="${model.tab === id}">${name}</button>`).join('')}
      </nav>
      <div class="sc-scroll"><div class="sc-fields" data-key="${model.tab}">${controls(c, model.tab, i, d, bay)}</div></div>
    </section>
  </div>`
}

export function screenPanel(s, ui) {
  const id = ui.stack.at(-1), model = ui.screens
  const screens = allowed(s)
  let title = 'Screens &amp; projectors', content = '', info = ''
  if (screens) {
    if (id === 'screens') content = list(screens)
    else if (id === 'screenPair') {
      const d = screens.pending.find(p => p.code === model.code)
      title = 'Pair · ' + esc(model.code)
      if (d) content = presetPicker(model, d, true)
    } else {
      const device = screens.devices.find(d => d.id === model.id)
      if (device) {
        const d = {...device, ...model.drafts.get(model.id)}
        if (id === 'screenPreset') {
          title = 'Choose a preset'
          content = presetPicker(model, d, false)
        } else if (id === 'screenRemove') {
          title = 'Remove screen?'
          content = `<section class="sc-confirm"><p>Remove <b>${esc(d.name)}</b> and its saved settings? You’ll need to pair it again.</p>
            <div class="sc-row"><button data-act="back">Keep screen</button><button class="sc-danger" data-sc="confirm">Remove</button></div></section>`
        } else {
          title = esc(d.name)
          info = status(d)
          content = editor(model, d, screens.ships)
        }
      }
    }
  }
  return `<div class="sheet-body sc" data-key="${id}">
    <header>${control('back', 'right', 'Back')}<h2 id="sheet-title" tabindex="-1"><span>${title}</span>${info}</h2>${control('close', 'close', 'Close menu')}</header>
    ${content || '<p>This screen is no longer available. Go back to see current screens.</p>'}
  </div>`
}

// Intersect the pointer with the unwarped projection plane so dragging remains
// one-to-one after rotation, keystone correction or letterboxing.
export function layoutPosition({x, y}, config, ratio) {
  const {xx, xy, yx, yy, px, py} = projectionMatrix(config, ratio)
  x = x / 9 - ratio / 2
  y = .5 - y / 9
  const a = xx - x*px, b = x*py - xy, c = -yx - y*px, d = yy + y*py
  const det = a*d - b*c
  if (det <= 0) return null
  return {x: 100*(x*d - b*y)/det/ratio, y: 100*(a*y - x*c)/det}
}

function changeField(config, index, key, value, bay) {
  if (key === 'eyeMount') return mountPatch(Number(value),config)
  if (key === 'side') return {side:value,slot:0,yaw:0}
  if (Object.hasOwn(bayFields,key)) {
    return {bays:config.bays.map((b,i)=>i===bay?{...b,[bayFields[key]]:value}:b)}
  }
  if (index !== -1 && ['x', 'y', 'portScale'].includes(key)) {
    const field = key === 'portScale' ? 'scale' : key
    return {ports: config.ports.map((p, i) => i === index ? {...p, [field]: value} : p)}
  }
  return {[key]: value, ...(key === 'count' ? {slot: 0} : {})}
}

// Keep the local value on screen until the host echoes it. Older snapshots
// may arrive during a gesture. Send the last sample even after leaving setup.
export function screenUpdates({send, notify, refresh}) {
  const drafts = new Map(), pending = new Map(), timeouts = new Map()
  let last = -Infinity, timer
  function clear(id) {
    drafts.delete(id)
    pending.delete(id)
    clearTimeout(timeouts.get(id))
    timeouts.delete(id)
  }
  function flush() {
    timer = null
    if (!pending.size) return
    const delay = last + 125 - performance.now()
    if (delay > 0) {
      timer = setTimeout(flush, Math.ceil(delay))
      return
    }
    const [id, patch] = pending.entries().next().value
    pending.delete(id)
    last = performance.now()
    send({type: 'screenUpdate', id, ...patch})
    if (pending.size) flush()
  }
  function update(id, patch) {
    drafts.set(id, {...drafts.get(id), ...patch})
    pending.set(id, {...pending.get(id), ...patch})
    clearTimeout(timeouts.get(id))
    timeouts.set(id, setTimeout(() => {
      clear(id)
      notify('The host did not confirm this screen change. Check the connection.')
      refresh()
    }, 4000))
    if (!timer) flush()
  }
  function sync(devices) {
    for (const [id, patch] of drafts) {
      const d = devices.find(device => device.id === id)
      if (!d || (!pending.has(id) && Object.keys(patch).every(k => same(d[k], patch[k])))) clear(id)
    }
  }
  return {drafts, update, sync, clear}
}

export function screenControls({sheet, ui, send, notify, refresh}) {
  const updates = screenUpdates({send, notify, refresh})
  const model = ui.screens = {drafts: updates.drafts}
  let screens, drag, slider, pairTimeout
  const page = () => ui.stack.at(-1)
  const device = () => screens?.devices.find(d => d.id === model.id)
  const config = () => model.drafts.get(model.id)?.config || device()?.config

  function edit(id) {
    Object.assign(model, {id, tab: 'layout', port: -1, bay: 0, history: []})
    ui.stack.push('screenEdit')
  }
  function sync(s) {
    screens = allowed(s) || null
    updates.sync(screens?.devices || [])
    if (page() !== 'screenEdit' || !device()) drag = slider = null
    if (!screens) {
      if (ui.stack.includes('screens')) ui.stack = []
      return
    }
    const pairing = model.pairing
    if (pairing && !screens.pending.some(d => d.code === model.code)) {
      clearTimeout(pairTimeout)
      model.pairing = null
      if (page() !== 'screenPair') return
      const paired = screens.devices.find(d => !pairing.ids.has(d.id) && d.name === pairing.name)
      ui.stack.pop()
      if (paired) edit(paired.id)
      else notify('That code is no longer available.')
    }
  }
  function apply(patch, remember = true) {
    const before = config()
    const next = screenConfig({...before, ...patch})
    if (same(before, next)) return
    if (remember) {
      model.history.push(before)
      if (model.history.length > 40) model.history.shift()
    }
    model.port = portAt(next, model.port)
    model.bay = Math.max(0,Math.min(model.bay,next.panels-1))
    updates.update(model.id, {config: next})
  }
  function reset(group) {
    const c = config(), defaults = screenConfig({preset: c.preset})
    if (group === 'bay') return apply({bays: c.bays.map((b,i) => i === model.bay ? defaults.bays[i] : b)})
    if (group === 'alignment') return apply({tilt: 0, keystoneX: 0, keystoneY: 0})
    if (group === 'camera') return apply({side: defaults.side, slot:c.count === 1 ? defaults.slot : 0,
      yaw:0, pitch:0, fov:defaults.fov, eyeFore:defaults.eyeFore, eyeRight:defaults.eyeRight, eyeUp:0})
    if (model.port < 0) return apply({offsetX: 0, offsetY: 0, scale: 100, spacing: 100, ports: defaults.ports})
    apply({ports: c.ports.map((p, i) => i === model.port ? defaults.ports[i] : p)})
  }

  sheet.addEventListener('submit', event => {
    if (!screens || !event.target.closest('.sc')) return
    event.preventDefault()
    const name = new FormData(event.target).get('name')?.trim()
    if (event.target.id === 'sc-rename') {
      if (!name) return notify('Enter a screen name.')
      updates.update(model.id, {name})
    } else if (page() === 'screenPair') {
      if (model.pairing) return
      const label = name || preset(model.preset).label
      model.pairing = {name: label, ids: new Set(screens.devices.map(d => d.id))}
      pairTimeout = setTimeout(() => { model.pairing = null; refresh() }, 4000)
      send({type: 'screenPair', code: model.code, name: label, config: screenConfig({preset: model.preset})})
    } else if (page() === 'screenPreset' && device()) {
      const {blank, quality, reduced, windowSound} = config()
      apply({...screenConfig({preset: model.preset}), blank, quality, reduced, windowSound})
      model.port = -1
      model.bay = 0
      model.tab = 'layout'
      ui.stack.pop()
    }
    refresh()
  })

  sheet.addEventListener('click', event => {
    const button = event.target.closest('button[data-sc]')
    if (!screens || !button || button.disabled) return
    const {sc, value, step} = button.dataset
    const id = model.id, c = config()
    switch (sc) {
      case 'copy':
      case 'share': {
        const url = displayLink(screens)
        if (!url) return notify('The display link is unavailable.')
        if (sc === 'copy' || !navigator.share) void copyLink(sheet,url,notify)
        else navigator.share({title:'EmptyEpsilon TV display',url}).catch(error => {
          if (error.name !== 'AbortError') notify('Can’t share here. Use Copy link.')
        })
        return
      }
      case 'launch': {
        const slot = crypto.getRandomValues(new Uint32Array(2)).join('-')
        const url = new URL(screens.roomCode ? '../screen/' : '/screen',location.href)
        url.searchParams.set('slot','desk-'+slot)
        if(screens.roomCode)url.hash=screens.roomCode
        window.open(url.href, '_blank', 'noopener')
        return
      }
      case 'pair':
        clearTimeout(pairTimeout)
        Object.assign(model, {code: value, preset: screenPresets[0].id, pairing: null})
        ui.stack.push('screenPair')
        break
      case 'edit': edit(value); break
      case 'presets': model.preset = c.preset; ui.stack.push('screenPreset'); break
      case 'tab': model.tab = value; break
      case 'port': model.port = Number(value); break
      case 'bay': model.bay = Number(value); break
      case 'toggle': apply({[value]: !c[value]}); break
      case 'reset': reset(value); break
      case 'undo': apply(model.history.pop(), false); break
      case 'bump': {
        const input = button.parentElement.querySelector('input')
        apply(changeField(c, model.port, value, input.valueAsNumber + Number(step), model.bay))
        break
      }
      case 'test': return send({type: 'screenTest', id, test: device().test === value ? 'off' : value})
      case 'remove': ui.stack.push('screenRemove'); break
      case 'confirm':
        updates.clear(id)
        send({type: 'screenRemove', id})
        ui.stack.splice(ui.stack.indexOf('screens') + 1)
        break
    }
    refresh()
  })

  sheet.addEventListener('input', ({target}) => {
    if (!screens || !target.matches('.sc input[data-field]')) return
    apply(changeField(config(), model.port, target.dataset.field, target.valueAsNumber, model.bay), slider !== target)
    slider = target
    refresh()
  })
  sheet.addEventListener('change', ({target}) => {
    slider = null
    if (!screens || !target.matches('.sc select')) return
    if (target.dataset.scShip!==undefined)
      return send({type:'screenShip',id:model.id,shipId:target.value||null})
    const key = target.dataset.field
    if (target.name === 'preset') model.preset = target.value
    else {
      const value = ['panels', 'count', 'slot'].includes(key) ? Number(target.value) : target.value
      apply(changeField(config(), model.port, key, value, model.bay))
    }
    refresh()
  })

  sheet.addEventListener('pointerdown', event => {
    const svg = event.target.closest('svg[data-drag],svg[data-position]')
    if (!svg || !device() || drag || event.button !== 0) return
    const transform = svg.getScreenCTM().inverse()
    const ratio = aspect(device()), c = config()
    if (svg.dataset.position === 'camera') {
      const position = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(transform)
      const start = position(event)
      if (start.x<0 || start.x>400 || start.y<0 || start.y>220) return
      drag = {id:event.pointerId, position, start, c, camera:true}
      svg.setPointerCapture(event.pointerId)
      return
    }
    const position = e => layoutPosition(new DOMPoint(e.clientX, e.clientY).matrixTransform(transform), c, ratio)
    const start = position(event)
    if (!start) return
    const bay = event.target.closest('[data-bay]')
    if (bay) {
      model.bay = Number(bay.dataset.bay)
      model.tab = 'bays'
    } else {
      model.port = Number(event.target.closest('[data-port]')?.dataset.port ?? -1)
      model.tab = 'layout'
    }
    drag = {id: event.pointerId, position, start, c, index: bay ? model.bay : model.port, bay: !!bay}
    svg.setPointerCapture(event.pointerId)
    sheet.querySelector('.sc-fields').scrollTop = 0
    refresh()
  })
  sheet.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return
    const {position, start, c, index} = drag
    const point = position(event)
    if (!point) return
    const dx = point.x - start.x, dy = point.y - start.y
    if (drag.camera) {
      if (!drag.moved && Math.hypot(dx,dy)<3) return
      apply(mountDrag(start,point,c),!drag.moved)
      drag.moved = true
      refresh()
      return
    }
    if (!drag.moved && Math.hypot(dx, dy) < .4) return
    if (index === -1) {
      apply({offsetX: clamp(c.offsetX + dx, -100, 100), offsetY: clamp(c.offsetY + dy, -100, 100)}, !drag.moved)
    } else {
      const key = drag.bay ? 'bays' : 'ports'
      const items = c[key].map((p, i) => i !== index ? p :
        {...p, x: clamp(p.x + dx, -100, 100), y: clamp(p.y + dy, -100, 100)})
      apply({[key]: items}, !drag.moved)
    }
    drag.moved = true
    refresh()
  })
  sheet.addEventListener('pointerup', event => {
    if (!drag?.camera || drag.id!==event.pointerId) return
    if (!drag.moved) apply(mountAt(drag.start,drag.c))
    drag=null
    refresh()
  })
  sheet.addEventListener('lostpointercapture', event => {
    if (drag?.id === event.pointerId) drag = null
  })
  sheet.addEventListener('pointercancel', () => { drag = slider = null })
  return {sync}
}
