import {icon} from './icons.js'
import {clock, control, esc} from './shared.js'
import {matchesLog} from '../log-match.js'

export {matchesLog}

export function shipLogPanel(nested=false) {
  return `<div class="sheet-body" data-key="log">
    <header>
      <h2 id="sheet-title" tabindex="-1">Ship’s log</h2>
      <div class="log-tools" role="search">
        <input type="search" id="log-search" placeholder="Search log" aria-label="Search ship’s log"
          aria-controls="log-entries" maxlength="120" enterkeyhint="search" autocomplete="off">
        <select id="log-category" aria-label="Filter ship’s log" aria-controls="log-entries">
          <option value="all">All entries</option><option value="ship">Ship events</option>
          <option value="comms">Comms</option><option value="ai">AI &amp; Live</option>
        </select>
      </div>
      <button class="log-latest" hidden>${icon('down')}<span>Latest</span></button>
      ${nested ? control('back', 'right', 'Back') : control('close', 'close', 'Close ship’s log')}
    </header>
    <div class="log-reader" role="region" aria-label="Log entries, newest first" tabindex="0">
      <ol id="log-entries" class="log" role="list"></ol>
      <p class="log-note" hidden></p>
      <button class="log-older" hidden><span>Earlier entries</span> ${icon('down')}</button>
    </div>
    <span class="log-status" role="status"></span>
  </div>`
}

function highlight(text, query) {
  if (!query) return esc(text)
  const literal = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return String(text).split(new RegExp('(' + literal + ')', 'iu'))
    .map((part, i) => i % 2 ? `<mark>${esc(part)}</mark>` : esc(part)).join('')
}

export function logEntry(entry, query = '') {
  const {speaker, channel, direction, text} = entry
  const kind = entry.category === 'ai' ? 'ai' : entry.category === 'comms' ? 'comms' : 'ship'
  const name = kind === 'ai' ? (entry.source === 'live' ? 'Live' : 'AI comms') : kind === 'comms' ? 'Comms' : 'Ship'
  const seconds = Math.max(0, Math.floor(entry.time || 0))
  const hours = Math.floor(seconds / 3600)
  const time = (hours ? hours + ':' : '') + clock(seconds % 3600)
  const voices = [speaker, channel !== speaker && channel].filter(Boolean).map(v => highlight(v, query))
  const who = voices.join(direction === 'out' ? ' → ' : ' · ')
  const paragraphs = text.split(/\r?\n(?:[ \t]*\r?\n)+/).map(part => `<p>${highlight(part, query)}</p>`)
  return `<li data-category="${kind}">
    <div class="log-meta">
      <time datetime="PT${seconds}S">${time}</time>
      <b>${name}</b>${who ? `<span>${who}</span>` : ''}
    </div>
    <div class="log-text" dir="auto">${paragraphs.join('')}</div>
  </li>`
}

// IDs outlive an individual opening of the sheet. Late replies must not
// reappear after changing ship, editing a query or closing and reopening.
let nextRequest = 0

export function bindShipLog(sheet, send) {
  const find = selector => sheet.querySelector(selector)
  const reader = find('.log-reader'), list = find('.log')
  const search = find('#log-search'), filter = find('#log-category')
  const latest = find('.log-latest'), older = find('.log-older')
  const jumpLabel = latest.querySelector('span'), pageLabel = older.querySelector('span')
  const note = find('.log-note'), status = find('.log-status')
  let ship, tail = [], hasHistory, oldest, newest, pending, debounce, timeout
  let unseen = 0, query = '', category = 'all'

  function cancel() {
    clearTimeout(debounce)
    clearTimeout(timeout)
    pending = null
  }

  function showLatest() {
    latest.hidden = !unseen && reader.scrollTop <= 1
    const label = unseen ? `Jump to latest, ${unseen} new` : 'Jump to latest'
    if (label === latest.getAttribute('aria-label')) return
    jumpLabel.textContent = unseen > 99 ? '99+ new' : unseen ? `${unseen} new` : 'Latest'
    latest.setAttribute('aria-label', label)
  }

  function showPage(entries, more, append = false) {
    const html = entries.slice().reverse().map(entry => logEntry(entry, query)).join('')
    const firstAdded = list.childElementCount
    if (append) list.insertAdjacentHTML('beforeend', html)
    else {
      newest = entries.at(-1)?.id || 0
      list.innerHTML = html
      reader.scrollTop = 0
      unseen = 0
      showLatest()
    }
    oldest = entries[0]?.id
    const count = list.childElementCount
    note.hidden = count > 0
    note.textContent = query || category !== 'all' ? 'No matching entries.' : 'No entries yet.'
    status.textContent = count ? `${count} ${count === 1 ? 'entry' : 'entries'} shown` : note.textContent
    if (append && sheet.ownerDocument.activeElement === older) {
      const first = list.children[firstAdded]
      if (first) first.tabIndex = -1
      const target = first || reader
      target.focus({preventScroll: true})
    }
    older.hidden = !(more && oldest)
    older.removeAttribute('aria-disabled')
    pageLabel.textContent = 'Earlier entries'
    reader.removeAttribute('aria-busy')
  }

  function request(beforeId) {
    const requestId = ++nextRequest
    pending = {requestId, beforeId, at: tail.at(-1)?.id || 0}
    older.setAttribute('aria-disabled', 'true')
    pageLabel.textContent = 'Loading…'
    reader.setAttribute('aria-busy', 'true')
    timeout = setTimeout(() => {
      pending = null
      reader.removeAttribute('aria-busy')
      note.hidden = false
      note.textContent = status.textContent = 'Couldn’t load log entries.'
      older.removeAttribute('aria-disabled')
      older.hidden = false
      pageLabel.textContent = 'Try again'
    }, 8000)
    send({type: 'shipLog', beforeId, query, category, requestId})
  }

  function refresh() {
    cancel()
    category = filter.value
    query = search.value.trim()
    if (hasHistory && (query || category !== 'all')) {
      list.replaceChildren()
      note.hidden = false
      note.textContent = status.textContent = 'Searching…'
      older.hidden = true
      oldest = 0
      unseen = 0
      showLatest()
      request(0)
    } else {
      showPage(tail.filter(entry => matchesLog(entry, category, query)), hasHistory)
    }
  }

  function receive({shipId, requestId, entries, hasMore}) {
    if (!pending || pending.requestId !== requestId || shipId !== ship) return
    const {beforeId, at} = pending
    cancel()
    // The simulation may have sent a newer snapshot while a search was in flight.
    const since = Math.max(at, entries.at(-1)?.id || 0)
    const newer = beforeId ? [] : tail.filter(entry => entry.id > since && matchesLog(entry, category, query))
    showPage(entries.concat(newer), hasMore, !!beforeId)
  }

  function sync(game) {
    const id = game?.player?.id || 'player'
    const entries = game?.log || []
    const last = tail.at(-1), current = entries.at(-1)
    const changed = ship !== id
    const history = !!(game?.logBefore && entries[0]?.id)
    if (!changed && history === hasHistory && last?.id === current?.id && last?.time === current?.time &&
        last?.text === current?.text && entries.length === tail.length) return
    const start = last && entries.findLastIndex(entry => last.id ? entry.id === last.id :
      entry.time === last.time && entry.text === last.text)
    tail = entries
    hasHistory = history
    if (changed) {
      ship = id
      filter.value = 'all'
      search.value = ''
    }
    if (changed || !last || !current || current.id < last.id || current.time < last.time) return refresh()
    if (pending?.beforeId === 0) return
    // A search response can arrive before the snapshot containing its newest rows.
    const incoming = entries.slice(start + 1).filter(entry =>
      (!entry.id || entry.id > newest) && matchesLog(entry, category, query))
    if (!incoming.length) {
      // After a large seek, matches may lie entirely outside the new tail.
      if (start < 0 && current.id > newest && reader.scrollTop <= 1) refresh()
      return
    }
    // Freeze the text under the reader, including when the tail rolls over.
    if (reader.scrollTop > 1 || unseen) {
      unseen += incoming.length
      status.textContent = `${unseen} new ${unseen === 1 ? 'entry' : 'entries'}. Jump to latest to read.`
      showLatest()
    } else if (start < 0 || !current.id || !list.childElementCount) refresh()
    else {
      newest = incoming.at(-1).id
      list.insertAdjacentHTML('afterbegin', incoming.reverse().map(entry => logEntry(entry, query)).join(''))
      status.textContent = `${incoming.length} new ${incoming.length === 1 ? 'entry' : 'entries'}`
    }
  }

  reader.addEventListener('scroll', () => {
    if (reader.scrollTop <= 1 && unseen) refresh()
    else showLatest()
  }, {passive: true})
  latest.addEventListener('click', () => {
    reader.focus({preventScroll: true})
    if (unseen) refresh()
    else reader.scrollTop = 0
  })
  older.addEventListener('click', () => { if (!pending) request(oldest || 0) })
  filter.addEventListener('change', refresh)
  search.addEventListener('input', () => {
    cancel()
    debounce = setTimeout(refresh, 180)
  })
  search.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      refresh()
      reader.focus({preventScroll: true})
    }
  })
  return {sync, receive, dispose: cancel}
}
