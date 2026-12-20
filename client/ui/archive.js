import {clock, esc, disabled, stations} from './shared.js'
import {icon} from './icons.js'

const elapsed = ms => clock(Math.max(0, ms) / 1000)
const date = new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'short'})
const station = role => stations[role]?.[0] || role
const label = word => String(word || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase())

function pager(action, list, size) {
  if (!list.offset && !list.more) return ''
  return `<div class="archive-page">
    <button class="btn soft" data-act="${action}" data-value="${list.offset - size}"${disabled(!list.offset)}>Previous</button>
    <span>${list.offset + 1}–${list.offset + list.items.length}</span>
    <button class="btn soft" data-act="${action}" data-value="${list.offset + size}"${disabled(!list.more)}>Next</button>
  </div>`
}

export function archive(s, ui) {
  const list = ui.library
  if (!list) return '<p>Reading the host archive…</p>'
  if (!list.items.length) return '<p>Your first mission will appear here. The host saves sessions and active mic audio automatically and keeps them until you remove them.</p>'
  return `<div class="library">
    <p>Replay shares recorded mic audio with the whole bridge.</p>
    ${list.items.map(row => {
      const result = row.report?.outcome
      const id = esc(row.id)
      return `<article class="voyage" data-key="${id}">
        <small class="between">${esc(date.format(row.started))}<b>${elapsed(row.duration)}</b></small>
        <h3>${esc(row.title)}</h3>
        <p>${row.ai ? 'AI-assisted' : 'Scripted'} · ${esc(result?.title || row.report?.phase || 'Interrupted')}</p>
        ${row.parent ? `<small>Continued from ${elapsed(row.parent_at)}</small>` : ''}
        <div>
          <button class="btn" data-act="replay" data-value="${id}">${icon('play')} Replay</button>
          <button class="btn soft" data-act="journal" data-value="${id}">Log</button>
          ${!result ? `<button class="btn soft" data-act="continue" data-value="${id}" data-at="${row.duration}">Continue</button>` : ''}
        </div>
      </article>`
    }).join('')}
    ${pager('archive', list, 20)}
  </div>`
}

function actionText({type, ...args}, contact) {
  if (type === 'screen') return args.enabled ? 'Hail on screen' : 'Audio only'
  if (type === 'hangup') return 'Ended hail'
  if (type === 'course') return `Course · ${Math.round(args.heading)}°`
  if (type === 'throttle') return `Throttle · ${args.value}%`
  if (type === 'strafe') return args.direction < 0 ? 'Strafe to port' : 'Strafe to starboard'
  if (type === 'repair' && !args.system) return 'Stopped repairs'
  if (type === 'target' && !args.id) return 'Target cleared'
  const values = Object.entries(args).map(([key, value]) => {
    if (key === 'enabled') return value ? 'On' : 'Off'
    if (key === 'id') return contact(value)
    return typeof value === 'number' ? Math.round(value * 10) / 10 : value
  })
  return [label(type), ...values].join(' · ')
}

function entry(e, contact) {
  switch (e.type) {
    case 'action': return [[e.operator, station(e.role)].filter(Boolean).join(' · ') || 'Crew', actionText(e.action, contact)]
    case 'damage': return [e.attacker?.name || contact(e.fromId), `${label(e.weapon)} hit ${contact(e.id)} · Shields −${Math.round(e.absorbed)} · Hull −${Math.round(e.hullDamage)}`]
    case 'crew': return ['Bridge', e.crew.map(p => p.name + ' · ' + station(p.role) + (p.connected===false?' (disconnected)':'')).join(', ') || 'No stations occupied']
    case 'control': return ['Bridge', e.status==='paused'?'Mission paused':'Mission resumed']
    case 'hailDecision': return [contact(e.id), e.accept?'Hail accepted':e.reason || 'Hail declined']
    case 'hail': return [e.name, e.lines.at(-1)?.text || 'Channel opened']
    case 'hangup': return ['Channel closed', contact(e.id)]
    case 'line': return [e.speaker, e.text]
    case 'posting': return [e.npc.name, e.name + ' · ' + e.faction]
    case 'ai': return ['GM / ship', [label(e.action.type), e.action.object?.name || e.action.text || contact(e.action.id)].filter(Boolean).join(' · ')]
    case 'order': return [contact(e.id), [label(e.order), contact(e.target)].filter(Boolean).join(' · ')]
    case 'phase': case 'outcome': return [e.title, e.text || e.objective]
    case 'spawn': return ['New contact', e.name]
    case 'remove': return ['Contact departed', e.name]
    case 'destroy': return ['Contact destroyed', contact(e.id)]
    case 'log': return ['Ship’s log', e.text]
    default: return [label(e.type), e.text || e.name || contact(e.id) || e.message || '']
  }
}

export function journal(s, ui) {
  const log = ui.journal
  if (!log) return '<p>Reading mission log…</p>'
  const names = new Map([['player', 'USS Epsilon']])
  const contact = id => names.get(id) || id
  // The first few entries describe every contact on the initial map.
  // Keep those together so crew can jump straight to the first decision.
  const initial = log.items.filter(({event}) => event.type === 'spawn' && event.time === 0)
  const eventButton = ({at, event}) => {
    const [who, text] = entry(event, contact)
    return `<button data-act="${s.replay ? 'jump' : 'replay'}" data-value="${esc(ui.journalId)}" data-at="${Math.max(0, at - 1000)}">
      <time>${elapsed(at)}</time><span><strong>${esc(who)}</strong>${esc(text)}</span>${icon('play')}
    </button>`
  }
  return `<div class="journal">
    <p>${s.replay && s.status === 'paused' ? 'Choose an event, then press Play to watch it.' : 'Choose an event to watch from just before it happened.'}</p>
    ${log.items.map(item => {
      const {event} = item
      if (event.type === 'spawn') names.set(event.id, event.name)
      if (initial.length > 1 && initial.includes(item)) {
        if (item !== initial[0]) return ''
        return `<details><summary><time>${elapsed(item.at)}</time>${initial.length} initial contacts ${icon('down')}</summary>
          ${initial.map(eventButton).join('')}</details>`
      }
      return eventButton(item)
    }).join('')}
    ${pager('journalPage', log, 50)}
  </div>`
}

// The bridge keeps this label intact while a drag is in progress.
export function previewTime(input) {
  const time = elapsed(input.valueAsNumber)
  input.closest('label').querySelector('output').textContent = time
  input.setAttribute('aria-valuetext', time)
}

export function playback(s, screens = '') {
  const {at, duration, id, crew} = s.replay
  const playing = s.status === 'running'
  return `<section class="playback">
    <div class="playback-timeline">
      <h3>${esc(s.game.phase)}</h3>
      <label>
        <span class="between"><small class="overline">${playing ? 'Playing' : at >= duration ? 'End of replay' : 'Paused'}</small><b><output aria-live="off">${elapsed(at)}</output> / ${elapsed(duration)}</b></span>
        <input aria-label="Playback position" aria-valuetext="${elapsed(at)}" type="range" data-playhead min="0" max="${duration}" step="any" value="${at}">
      </label>
      <nav aria-label="Playback">
        <button class="btn soft" data-act="skipReplay" data-value="-15000" aria-label="Back 15 seconds">−15s</button>
        <button class="btn" data-act="${playing ? 'pause' : 'resume'}">${icon(playing ? 'pause' : 'play')}${playing ? 'Pause' : at >= duration ? 'Restart' : 'Play'}</button>
        <button class="btn soft" data-act="skipReplay" data-value="15000" aria-label="Forward 15 seconds">+15s</button>
      </nav>
    </div>
    <div class="menu">
      <button class="btn soft" data-act="journal" data-value="${esc(id)}">${icon('log')} Event log</button>
      ${screens}
      <button class="btn soft" data-act="continue" data-value="${esc(id)}" data-at="${at}"${disabled(!!s.game.outcome)}>Continue as new session</button>
      <button class="btn soft" data-act="lobby">Return to lobby</button>
    </div>
    <p>${s.game.outcome ? 'Rewind before the ending to continue.' : 'Continuing keeps the original recording.'} Live mics stay off until reopened.</p>
    <div class="roster"><h3>Recorded crew</h3>
      ${crew.map(c => `<div data-role="${esc(c.role)}">${icon(c.role)}<span>${esc(c.name)}</span><b>${esc(station(c.role))}</b></div>`).join('') || '<p>No stations occupied</p>'}
    </div>
  </section>`
}
