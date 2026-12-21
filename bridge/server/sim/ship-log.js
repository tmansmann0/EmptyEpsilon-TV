import {matchesLog} from '../../client/log-match.js'

// Keep the live tail small. Only the host checkpoints the earlier pages.
// Pages of immutable rows also let archive deltas append rather than shift a
// whole mission's transcript every time a new transmission arrives.
const tailSize = 80
const pageSize = 64
const maxPages = 512
const maxChars = 8 * 1024 * 1024
const rowSize = row => row.text.length + (row.speaker?.length || 0) + (row.channel?.length || 0) + 64
const wireBytes = new TextEncoder()

function shelve(engine, shipId, entry) {
  const books = engine.logBooks ??= []
  let book = books.find(book => book.shipId === shipId)
  if (!book) {
    book = {shipId, pages: [[]], chars: 0}
    books.push(book)
  }
  if (book.pages.at(-1).length === pageSize) book.pages.push([])
  book.pages.at(-1).push(entry)
  book.chars += rowSize(entry)
  // Bound runaway mission scripts. Installed hosts also keep the original
  // journal on disk, independently of this live scrollback cache.
  while (book.pages.length > maxPages || book.chars > maxChars) {
    for (const row of book.pages.shift()) book.chars -= rowSize(row)
  }
}

export function appendShipLog(engine, bridge, shipId, text, meta) {
  if (typeof text !== 'string' || !text.trim()) return
  const rows = bridge.log
  // A campaign saved before log pagination may have only time and text.
  if (rows.length && !rows.at(-1).id) rows.forEach((entry,i) => {entry.id = i + 1})
  const row = {id: (rows.at(-1)?.id ?? 0) + 1, time: engine.state.time, text: text.trim().slice(0,4000), category: 'ship'}
  if (meta) {
    row.category = meta.source === 'ai' || meta.source === 'live' ? 'ai' : 'comms'
    row.direction = meta.direction === 'out' ? 'out' : 'in'
    row.source = meta.source || 'script'
    row.speaker = String(meta.speaker || '').trim().slice(0,120)
    row.channel = String(meta.channel || row.speaker).trim().slice(0,120)
  }
  rows.push(row)
  if (rows.length > tailSize) {
    shelve(engine,shipId,rows.shift())
    bridge.logBefore = true
  }
  return row
}

// A handful of long briefings should not crowd out navigation on the wire.
// This only trims the already detached snapshot. Reads still see all rows.
export function trimLogSnapshot(game) {
  let chars = 0
  for (let i = game.log.length - 1; i >= 0; i--) {
    chars += rowSize(game.log[i])
    if (chars > 12000) {
      game.log.splice(0,i + 1)
      game.logBefore = true
      break
    }
  }
}

export function shipLogPage(engine, bridge, shipId, request) {
  const {beforeId = 0, requestId, query = '', category = 'all'} = request
  if (!Number.isSafeInteger(requestId) || requestId <= 0 || !Number.isSafeInteger(beforeId) || beforeId < 0 ||
      !['all','ship','comms','ai'].includes(category) || typeof query !== 'string' || query.length > 120) return null
  const pages = engine.logBooks?.find(book => book.shipId === shipId)?.pages ?? []
  const entries = []
  const search = query.trim().toLowerCase()
  let size = 0, hasMore = false
  // Walk backwards by a stable exclusive ID. New messages can arrive
  // between reads without shifting the boundary or duplicating a result.
  scan: for (let p = pages.length; p >= 0; p--) {
    const page = p === pages.length ? bridge.log : pages[p]
    if (beforeId && page[0]?.id >= beforeId) continue
    for (let i = page.length - 1; i >= 0; i--) {
      const row = page[i]
      if (beforeId && row.id >= beforeId || !matchesLog(row,category,search)) continue
      size += wireBytes.encode(JSON.stringify(row)).byteLength + 1
      if (entries.length >= 48 || size > 28000 && entries.length) {
        hasMore = true
        break scan
      }
      entries.push(row)
    }
  }
  return {type:'shipLog', requestId, shipId, entries:entries.reverse(), hasMore}
}

// A Lua reply may append, replace, or shorten a rolling conversation.
// Only commit rows that the crew actually received on an open channel.
export function newHailLines(previous, next) {
  const lines = previous?.ringing || previous?.generic ? [] : previous?.lines ?? []
  let overlap = Math.min(lines.length, next.length)
  while (overlap && !lines.slice(-overlap).every((line,i) =>
    line.speaker === next[i].speaker && line.text === next[i].text)) overlap--
  return next.slice(overlap)
}
