import {chartRange, chartRadius, chartZoom, maxChartZoom, radarView} from '../main-screen.js'
import {plotWeapons} from './weapon-traces.js'
import {radarPixel,radarTerrain,sensorTerrain,traceDiameter,traceTint} from './radar-terrain.js'
import {degrees, disabled, esc} from './shared.js'

export const distance = (p, o) => Math.hypot(o.x - p.x, o.y - p.y)
export const bearing = (p, o) => degrees(Math.atan2(o.x - p.x, o.y - p.y) * 180 / Math.PI)
export const km = n => n.toFixed(1) + ' km'
export const rangeLabel = (g, n) => g.classic ? +(n / 10).toFixed(2) + ' u' : km(n)

function destinationArrow(p, object, radius) {
  const d = object && distance(p, object)
  if (!d || d <= radius) return ''
  const x = (object.x - p.x) / d, y = (p.y - object.y) / d
  const a = Math.atan2(x, -y) * 180 / Math.PI
  const name = String(object.name || object.id)
  return `<g color="var(--gold)" fill="currentColor" pointer-events="none">
    <path d="M0 -99l5 10-5-2-5 2Z" transform="rotate(${a})"/>
    <text x="${x * 70}" y="${y * 80 + 2}" text-anchor="${x < -.3 ? 'start' : x > .3 ? 'end' : 'middle'}">${esc(name.length > 16 ? name.slice(0,15) + '…' : name)}</text>
  </g>`
}

const compass = Array.from({length: 72}, (_, i) => {
  const angle = i * 5
  const major = i % 9 === 0
  const tick = `<path d="M0 -100v${major ? 6 : i % 2 ? 2 : 3.8}" transform="rotate(${angle})" stroke-width="${major ? 1.25 : .55}"/>`
  const label = `<text transform="rotate(${angle}) translate(0 -109) rotate(${-angle})" y="2.4" fill="var(--paper)" stroke="none" text-anchor="middle">${angle}</text>`
  return tick + (major ? label : '')
}).join('')

export function objects(g, role, ui = {}) {
  const list = g.objects.filter(o => o.hull !== 0 && o.classicType !== 'Zone')
  if (role === 'weapons') return list.filter(o => o.kind !== 'planet')
  if (role === 'science' && g.classic) {
    const source=scopeOrigin(g,role,ui)
    const contacts=list.concat(g.waypoints || [])
    return source===g.player ? contacts : contacts.filter(o=>distance(source,o)<=scienceRadarRange(g,ui))
  }
  if (role === 'comms' || role === 'helm') return list.concat(g.waypoints || [])
  return list
}

export function selection(g, role, ui) {
  const list = objects(g, role, ui)
  const selected = role === 'weapons' ? g.target : ui.focus?.[role] || (role === 'helm' ? g.player.destination : g.scan?.id)
  const detail=list.find(o=>o.id===selected)
  if(detail)return detail
  if(selected && (role==='science' || role==='comms')) {
    const mark=g.classicMarks?.find(o=>o.id===selected)
    if(mark && (role!=='science' || scopeOrigin(g,role,ui)===g.player || distance(scopeOrigin(g,role,ui),mark)<=scienceRadarRange(g,ui)))return {...mark,markOnly:true}
  }
  return role !== 'weapons' ? list.find(o => role !== 'comms' || canHail(o)) : null
}

export const canHail = o => ['ship', 'station', 'beacon'].includes(o.kind)
export function scopeOrigin(g, role, ui) {
  if (g.classic && role === 'science' && ui.scienceSource==='probe' && g.player.classicRadarLink)
    return g.objects.find(o => o.id === g.player.classicRadarLink && o.classicType==='ScanProbe') || g.player
  if (g.classic && role === 'comms' && ui.relayCenter) return ui.relayCenter
  return g.player
}

export function scienceRadarRange(g,ui={}) {
  const source=scopeOrigin(g,'science',ui)
  return source===g.player ? g.player.classicLongRange ?? 300 : (source.shortRangeRadarRange ?? 5000)/100
}

export function scienceZoomLimit(g,ui={}) {
  if(scopeOrigin(g,'science',ui)!==g.player)return 1
  return Math.max(1,scienceRadarRange(g,ui)/Math.max(.1,g.player.classicShortRange??50))
}

// Both touch/scroll and the step keys operate in ship-centred scale units.
// Relay owns its pan and scale. A linked science probe has a fixed footprint.
export function scopeZoom(g, ui, role) {
  if (role==='captain' && radarView(g.view))
    return {key:'displayZoom',min:1,max:maxChartZoom,value:ui.displayZoom ?? chartZoom(g)}
  const relay=g.classic && role==='comms'
  const key=relay?'relayZoom':'zoom'
  const min=relay ? .25 : 1
  const max=g.classic && role==='science'?scienceZoomLimit(g,ui):8
  return {key,min,max,value:Math.max(min,Math.min(max,ui[key]||1))}
}

function symbol(o) {
  if (o.classicScanLevel === 'none' && o.kind === 'ship') return '<circle r="3.2"/>'
  if (o.classicType === 'ScanProbe') return '<circle r="2"/><circle r="5" fill="none" stroke="currentColor"/>'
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

const blipColor=o=>!o.kind?'lavender':o.classicScanLevel==='none'||o.relation==='unknown'?'muted':
  o.relation==='hostile'?'coral':o.relation==='ally'||o.kind==='probe'?'green':'gold'

// Draw an entire fleet with one path per IFF color. A radar hit is resolved
// in world coordinates, so every ship remains independently selectable even
// when many are close enough to occupy one pixel.
function fleetMarks(marks,p,scale,focus,pixel) {
  const groups=new Map()
  let count=0,selection=''
  const point=n=>Math.round(n*5)/5
  for(const o of marks) {
    const x=(o.x-p.x)*scale,y=(p.y-o.y)*scale
    if(x*x+y*y>10000)continue
    const color=blipColor(o)
    const width=traceDiameter(o,scale,1.8,pixel)
    if(!width)continue
    const mark='M'+point(x)+' '+point(y)
    let path=mark+'h.1'
    if(o.kind==='station')path=mark+'m-1 -1h2v2h-2Z'
    else if(color!=='muted' && Number.isFinite(o.heading)) {
      const a=o.heading*Math.PI/180
      path=mark+'l'+point(1.9*Math.sin(a))+' '+point(-1.9*Math.cos(a))
    }
    const key=color+' '+point(width)
    groups.set(key,(groups.get(key)||'')+path)
    if(o.id===focus)selection='<circle cx="'+point(x)+'" cy="'+point(y)+'" r="5.5" stroke="#fff" stroke-width=".9"/>'
    count++
  }
  if(!count)return ''
  return '<g data-blips="'+count+'" fill="none" stroke-width="1.8" stroke-linecap="round" pointer-events="none">'+
    [...groups].map(([key,path])=>{
      const [color,width]=key.split(' ')
      return '<path stroke="var(--'+color+')" stroke-width="'+width+'" d="'+path+'"/>'
    }).join('')+selection+'</g>'
}

// North is positive Y. The outer ring always has SVG radius 100, so pointer
// input and drawing use the same transform. Original maps have ten steps per u.
export function radar(g, wide = false, role = '', ui = {}, pilot = false) {
  if (ui.externalRadar) return ''
  const p = scopeOrigin(g, role, ui)
  const focus = role && role !== 'captain' ? selection(g, role, ui)?.id :
    (role==='captain' && ui.focus?.captain) || g.target || p.destination
  const selectable = new Set(objects(g, role,ui).map(o => o.id))
  const list = [...g.objects, ...(g.waypoints || [])]
  if (!g.classic) list.push(...(g.probes || []).map(o => ({...o, kind:'probe'})))
  const short = role === 'helm' || role === 'weapons'
  const science = g.classic && role==='science'
  const relay = g.classic && role === 'comms'
  const {min:minZoom,max:maxZoom,value:zoom}=scopeZoom(g,ui,role)
  const projected = role === 'captain' && radarView(g.view)
  let radius
  if (projected) radius = chartRadius(g,zoom)
  else {
    const auto = science ? scienceRadarRange(g,ui) : g.classic ? chartRange(g,short?'tactical':'longRange')
      : Math.ceil(Math.max(36, ...list.map(o => distance(p, o))) / 9) * 10
    radius = Math.max(g.classic ? .1 : 10, auto / zoom)
  }
  const scaleLabel = g.classic ? rangeLabel(g, radius) : +radius.toFixed(projected ? 2 : 1) + ' km'
  const scale = 100 / radius
  const pixel=g.classic?radarPixel():1
  const rings = list.filter(o => o.kind === 'probe' || o.classicType === 'ScanProbe').map(o =>
    `<circle cx="${(o.x - p.x) * scale}" cy="${(p.y - o.y) * scale}" r="${(g.classic ? 50 : g.ranges.scan) * scale}" fill="#72ffbe0f" stroke="var(--green)" stroke-width=".4" stroke-dasharray="2 2"/>`)
  if (g.classic && role!=='science' && role!=='comms') rings.push(plotWeapons(g,scale,role))
  if (role === 'weapons' && !g.classic || role === 'science') {
    const ranges = role === 'weapons' ? [g.ranges.beam, g.ranges.torpedo] : [g.classic ? p.classicShortRange ?? 50 : g.ranges.scan]
    ranges.forEach((n, i) => rings.push(`<circle r="${n * scale}" fill="none" stroke="${i ? '#e7ac85' : 'var(--tint)'}" stroke-width=".6" stroke-dasharray="4 2"/>`))
  }
  if (g.classic) for (const o of list) {
    if (o.classicType === 'Zone' && o.points?.length) {
      const points = o.points.map(v => [(v.x-p.x)*scale,(p.y-v.y)*scale].join(',')).join(' ')
      rings.push(`<polygon points="${points}" fill="#91befc1a" stroke="#91befc99" stroke-width=".4"/>`)
    }
    const size = o.warpJammerRadius
    if (!size || distance(o,p) > radius + size) continue
    const color = o.warpJammerRadius ? '#ff8d76' : '#ad81f3'
    rings.push(`<circle cx="${(o.x-p.x)*scale}" cy="${(p.y-o.y)*scale}" r="${size*scale}" fill="${color}29" stroke="${color}77" stroke-width=".55"/>`)
  }
  const visible = list.filter(o => o.hull !== 0 && o.classicType !== 'Zone' && distance(p, o) <= radius)
  const sparse=g.classicMarks??[]
  const dense=g.classic && visible.length>48
  const compact=o=>dense && o.id!==focus && o.kind==='ship'
  const blips=fleetMarks(dense?sparse.concat(visible.filter(compact)):sparse,p,scale,focus,pixel)
  const callsigns = g.classic && !blips && visible.filter(o => o.kind === 'ship' || o.kind === 'station').length <= 9
  const marks = visible.filter(o=>!compact(o)).map(o => {
    const x = (o.x - p.x) * scale, y = (p.y - o.y) * scale
    const color = traceTint(o) || 'var(--'+blipColor(o)+')'
    const active = o.id === focus
    const labelToLeft = x < 0 ? x > -49 || wide : x > 49 && !wide
    const select = role && selectable.has(o.id) && (role !== 'captain'||g.classic)
    const label = active || (wide && !g.classic) || (callsigns && (o.kind === 'ship' || o.kind === 'station'))
    const crowded=active && g.classic && blips
    const labelY=crowded ? (y>36 || (y<0 && y>-36) ? -14 : 18) : 2
    const labelX=labelToLeft ? -11 : 11
    // Leave room for the outer compass. The full callsign stays in the
    // native SVG title and the station's destination or target selector.
    let name=o.name
    if (label && !wide && (role==='helm'||role==='weapons') && name?.length>10) {
      const end=Math.min(19,Math.max(10,Math.floor((102+(labelToLeft?x:-x))/5)))
      const letters=Array.from(name)
      if(letters.length>end)name=letters.slice(0,end-1).join('').trimEnd()+'…'
    }
    if (g.classic && o.kind === 'asteroid' && !active) {
      const size=traceDiameter(o,scale,Math.max(4*pixel,(o.radius||1)*scale*2),pixel)
      return `<circle cx="${x}" cy="${y}" r="${size/2}" fill="#a39e96"/>`
    }
    const diameter=g.classic?traceDiameter(o,scale,10,pixel):10
    const glyph=g.classic && radarTerrain(o) ? '' : symbol(o)
    return `<g transform="translate(${x} ${y})" color="${color}" fill="currentColor" ${select ? `data-contact="${esc(o.id)}"` : ''}>
      <title>${esc(o.name)} · ${rangeLabel(g, distance(p, o))}</title>
      ${diameter===10 ? glyph : '<g transform="scale('+diameter/10+')">'+glyph+'</g>'}
      ${active ? '<path fill="none" stroke="#fff" stroke-width="1.2" d="M-8 -3v-5h5m6 0h5v5m0 6v5h-5m-6 0h-5v-5"/>' : ''}
      ${crowded && o.name ? `<path d="M${labelX*.6} ${labelY*.45}L${labelX} ${labelY-2}" stroke="white" stroke-width=".65" fill="none"/>` : ''}
      ${label ? `<text x="${labelX}" y="${labelY}" text-anchor="${labelToLeft ? 'end' : 'start'}" paint-order="stroke" stroke="#081321" stroke-width="1.8">${esc(name)}</text>` : ''}
      ${select ? '<circle r="10" fill="transparent"/>' : ''}
    </g>`
  }).join('')
  const grid = g.classic && short && radius >= 20 && radius <= 100
    ? Array.from({length:Math.ceil(radius / 10) - 1}, (_, i) => `<circle r="${(i + 1) * 10 * scale}"/>`).join('')
    : '<circle r="75"/><circle r="50"/><circle r="25"/>'
  const svg = `<svg class="radar" viewBox="${wide ? '-196 -119 392 238' : '-121 -118 242 236'}" role="img" aria-label="Tactical radar, north up. Outer ring ${scaleLabel}.${pilot?' Tap a contact to lock or open space to steer.':''}${wide?'':' Pinch, scroll or use the zoom buttons to change range.'}" data-range="${radius}" data-scope="${role}"${pilot?' data-pilot':''}>
    <defs>
      <radialGradient id="scope-fill"><stop stop-color="#213b52"/><stop offset=".75" stop-color="#102234"/><stop offset="1" stop-color="#081321"/></radialGradient>
      <clipPath id="sensor"><circle r="100"/></clipPath>
    </defs>
    <circle r="100" fill="url(#scope-fill)" stroke="#879fc7" stroke-width=".85"/>
    ${g.classic ? '<g clip-path="url(#sensor)">'+sensorTerrain(g,p,radius,role,pixel)+'</g>' : ''}
    <g fill="none" stroke="#94b9db" stroke-width=".48" stroke-opacity=".43">
      ${grid}
      <path d="M0 -100v200M-100 0h200M-71 -71L71 71M71 -71L-71 71" stroke-dasharray="1 2"/>
    </g>
    <g stroke="#bbd0e7">${compass}</g>
    <g clip-path="url(#sensor)">${rings.join('')}${blips}</g>
    <g clip-path="url(#sensor)"><g transform="translate(${(g.player.x-p.x)*scale} ${(p.y-g.player.y)*scale})">
    <path d="M0 0V-100" transform="rotate(${g.player.course})" fill="none" stroke="var(--lavender)" stroke-dasharray="2 2"/>
    <path d="M0 -6L5 5H2L0 3L-2 5H-5Z" transform="rotate(${g.player.heading})" fill="white" stroke="#101729" stroke-width=".7"/>
    </g></g>
    ${marks}
    ${g.classic && role === 'helm' ? destinationArrow(p, list.find(o => o.id === focus), radius) : ''}
  </svg>`
  if (wide) return svg
  return `<div class="scope">
    ${svg}
    <span class="scale">${scaleLabel}</span>
    <div class="zoom">
      <button ${relay ? 'data-sensor="relayZoom"' : science ? 'data-sensor="scienceZoom"' : 'data-act="zoom"'} data-value="out" aria-label="Zoom out"${disabled(zoom <= minZoom)}>−</button>
      <button ${relay ? 'data-sensor="relayZoom"' : science ? 'data-sensor="scienceZoom"' : 'data-act="zoom"'} data-value="in" aria-label="Zoom in"${disabled(zoom >= maxZoom)}>+</button>
    </div>
  </div>`
}

export function tapScope(event, svg, s, ui, api) {
  const role = svg.dataset.scope
  if (!role) return
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse())
  tapRadarPoint(point,role,Number(svg.dataset.range),s.game,ui,api,svg.hasAttribute('data-pilot'))
}

// A contact picked from the list needs the same detailed track as a radar
// tap when its ship moves outside the nearest contacts in a crowded sector.
export function focusContact(game,role,id,ui,api,explicitPanel=false) {
  const sparse=game.classicMarks
  if (sparse?.length && (sparse.some(o=>o.id===id) || game.objects.some(o=>o.id===id)))
    api.send({type:'classicTrack',id,...(explicitPanel&&{panel:role})})
  if (role==='weapons') api.send({type:'target',id})
  else ui.focus[role]=id
}

export function tapRadarPoint({x,y},role,radius,game,ui,api,pilot=false) {
  // Resolve overlapping hit areas against actual contact centers. Repeated
  // taps in a tight cluster cycle through its ships, even at identical positions.
  const p = scopeOrigin(game, role, ui), k = radius / 100
  const aim = {x: p.x + x * k, y: p.y - y * k}
  // Plotting is not a selection. In particular, a flag placed over a ship
  // must not count as the first tap in a cycle through nearby contacts.
  if (role === 'comms' && ui.place) {
    if (Math.hypot(x,y) > 100) return
    const action = typeof ui.place === 'string' ? {type: ui.place} : ui.place
    ui.place = ''
    ui.lastTap = null
    api.send({...action, ...aim})
    return
  }
  const sparse=game.classicMarks??[]
  const hits = objects(game, role,ui).concat(sparse)
    .filter(o => (role!=='weapons' || o.kind!=='planet') && distance(o, aim) < 13 * k && distance(o, p) <= 100 * k)
    .sort((a,b) => distance(a, aim) - distance(b, aim) || (a.id<b.id?-1:a.id>b.id?1:0))
  const repeated = ui.lastTap && ui.lastTap.role === role && ui.lastTap.time > performance.now() - 1200 &&
    Math.hypot(x - ui.lastTap.x, y - ui.lastTap.y) < 9
  const index = repeated ? hits.findIndex(o => o.id === ui.lastTap.id) : -1
  const id = (hits[index + 1] || hits[0])?.id
  ui.lastTap = {role, id, x, y, time:performance.now()}
  if (role==='weapons' && game.classic && Number.isFinite(p.classicMissileAim)) {
    api.send({type:'missileAim',heading:Math.round(Math.atan2(x,-y)*180/Math.PI+360)%360})
  } else if (id) {
    focusContact(game,role,id,ui,api,pilot)
  } else if (role === 'captain') delete ui.focus.captain
  else if (role === 'helm' || pilot && !p.docked && !p.docking) {
    api.send({type:'course', heading: Math.round(Math.atan2(x, -y) * 180 / Math.PI + 360) % 360})
  } else if (role === 'weapons') api.send({type:'target', id:null})
}
