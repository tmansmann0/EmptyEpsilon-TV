import {degrees, disabled, esc} from './shared.js'

export const distance = (p, o) => Math.hypot(o.x - p.x, o.y - p.y)
export const bearing = (p, o) => degrees(Math.atan2(o.x - p.x, o.y - p.y) * 180 / Math.PI)
export const km = n => n.toFixed(1) + ' km'

const compass = Array.from({length: 72}, (_, i) => {
  const angle = i * 5
  const major = i % 9 === 0
  const tick = `<path d="M0 -100v${major ? 6 : i % 2 ? 2 : 3.8}" transform="rotate(${angle})" stroke-width="${major ? 1.25 : .55}"/>`
  const label = `<text transform="rotate(${angle}) translate(0 -109) rotate(${-angle})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${angle}</text>`
  return tick + (major ? label : '')
}).join('')

export function objects(g, role) {
  const list = g.objects.filter(o => o.hull !== 0)
  if (role === 'weapons') return list.filter(o => o.kind !== 'planet')
  if (role === 'comms' || role === 'helm') return list.concat(g.waypoints || [])
  return list
}

export function selection(g, role, ui) {
  const list = objects(g, role)
  const selected = role === 'weapons' ? g.target : ui.focus[role] || (role === 'helm' ? g.player.destination : g.scan?.id)
  return list.find(o => o.id === selected) || (role !== 'weapons' ? list.find(o => role !== 'comms' || canHail(o)) : null)
}

export const canHail = o => ['ship', 'station', 'beacon'].includes(o.kind)
function symbol(o) {
  switch (o.kind) {
    case 'planet': return '<circle r="7" fill-opacity=".38" stroke="currentColor"/><ellipse rx="10" ry="2" transform="rotate(-27)" fill="none" stroke="currentColor"/>'
    case 'ship': return `<path d="M0 -5L4 4L0 2L-4 4Z" transform="rotate(${o.heading || 0})"/>`
    case 'station': return '<path fill-rule="evenodd" d="M-4 -4H4V4H-4ZM-2 -2V2H2V-2Z"/>'
    case 'beacon': return '<path d="M0 -4L4 0L0 4L-4 0Z"/>'
    case 'probe': return '<circle r="3"/><circle r="5" fill="none" stroke="currentColor"/>'
    case 'asteroid': return '<circle r="3"/>'
    default: return '<path d="M-2 5V-5L5 -2L-2 1" stroke="currentColor"/>'
  }
}

// World units are kilometres, north is positive Y. The outer ring always has
// SVG radius 100 so pointer input and drawing use the exact same transform.
export function radar(g, wide = false, role = '', ui = {}) {
  const p = g.player
  const focus = role && role !== 'captain' ? selection(g, role, ui)?.id : g.target || p.destination
  const selectable = new Set(objects(g, role).map(o => o.id))
  const list = [...g.objects, ...(g.waypoints || []), ...(g.probes || []).map(o => ({...o, kind:'probe'}))]
  const auto = Math.ceil(Math.max(36, ...list.map(o => distance(p, o))) / 9) * 10
  const radius = Math.max(10, auto / (ui.zoom || 1))
  const scale = 100 / radius
  const rings = list.filter(o => o.kind === 'probe').map(o =>
    `<circle cx="${(o.x - p.x) * scale}" cy="${(p.y - o.y) * scale}" r="${g.ranges.scan * scale}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`)
  if (role === 'weapons' || role === 'science') {
    const ranges = role === 'weapons' ? [g.ranges.beam, g.ranges.torpedo] : [g.ranges.scan]
    ranges.forEach((n, i) => rings.push(`<circle r="${n * scale}" fill="none" stroke="${i ? '#e7ac85' : 'var(--tint)'}" stroke-width=".6" stroke-dasharray="4 2"/>`))
  }
  const marks = list.filter(o => o.hull !== 0 && distance(p, o) <= radius).map(o => {
    const x = (o.x - p.x) * scale, y = (p.y - o.y) * scale
    const color = !o.kind ? 'lavender' : o.relation === 'hostile' ? 'coral' : o.relation === 'ally' || o.kind === 'probe' ? 'green' : 'gold'
    const active = o.id === focus
    const labelToLeft = x < 0 ? x > -49 || wide : x > 49 && !wide
    const select = role && selectable.has(o.id) && role !== 'captain'
    return `<g transform="translate(${x} ${y})" color="var(--${color})" fill="currentColor" ${select ? `data-contact="${esc(o.id)}"` : ''}>
      <title>${esc(o.name)} · ${km(distance(p, o))}</title>
      ${symbol(o)}
      ${active ? '<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>' : ''}
      ${wide || active ? `<text x="${labelToLeft ? -11 : 11}" y="2" text-anchor="${labelToLeft ? 'end' : 'start'}">${esc(o.name)}</text>` : ''}
      ${select ? '<circle r="10" fill="transparent"/>' : ''}
    </g>`
  }).join('')
  const svg = `<svg class="radar" viewBox="${wide ? '-196 -119 392 238' : '-121 -118 242 236'}" role="img" aria-label="Tactical radar, north up. Outer ring ${radius} km." data-range="${radius}" data-scope="${role}">
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      <circle r="75"/><circle r="50"/><circle r="25"/>
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${compass}</g>
    <g clip-path="url(#sensor)">${rings.join('')}</g>
    <path d="M0 0V-100" transform="rotate(${p.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${p.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    ${marks}
  </svg>`
  if (wide) return svg
  return `<div class="scope">
    ${svg}
    <span class="scale">${radius} km</span>
    <div class="zoom"><button data-act="zoom" data-value="out" aria-label="Zoom out"${disabled(!ui.zoom || ui.zoom <= 1)}>−</button><button data-act="zoom" data-value="in" aria-label="Zoom in"${disabled(ui.zoom >= 8)}>+</button></div>
  </div>`
}

export function tapScope(event, svg, s, ui, api) {
  const role = svg.dataset.scope
  if (!role) return
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse())
  const {x, y} = point
  // Resolve overlapping hit areas against actual contact centers. Repeated
  // taps in a tight cluster cycle through its ships, even at identical positions.
  const p = s.game.player, k = Number(svg.dataset.range) / 100
  const aim = {x: p.x + x * k, y: p.y - y * k}
  const hits = objects(s.game, role)
    .filter(o => distance(o, p) <= 100 * k && distance(o, aim) < 13 * k)
    .sort((a,b) => distance(a, aim) - distance(b, aim))
  const repeated = ui.lastTap && ui.lastTap.role === role && ui.lastTap.time > performance.now() - 1200 &&
    Math.hypot(x - ui.lastTap.x, y - ui.lastTap.y) < 9
  const index = repeated ? hits.findIndex(o => o.id === ui.lastTap.id) : -1
  const id = (hits[index + 1] || hits[0])?.id
  ui.lastTap = {role, id, x, y, time:performance.now()}
  if (role === 'comms' && ui.place && Math.hypot(x, y) <= 100) {
    api.send({type: ui.place, ...aim})
    ui.place = ''
  } else if (id) {
    if (role === 'weapons') api.send({type:'target', id})
    else ui.focus[role] = id
  } else if (role === 'helm') {
    api.send({type:'course', heading: Math.round(Math.atan2(x, -y) * 180 / Math.PI + 360) % 360})
  } else if (role === 'weapons') api.send({type:'target', id:null})
}
