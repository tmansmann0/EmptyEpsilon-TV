import test from 'node:test'
import assert from 'node:assert/strict'
import {bindShipLog, logEntry, matchesLog, shipLogPanel} from '../client/ui/log.js'
import {outcome} from '../client/ui/shared.js'

test('crew can open the log during a pause, after a mission and in replay', () => {
  for (const admin of [true, false]) {
    for (const state of [{status:'paused'}, {status:'ended'}, {status:'paused', replay:{at:1000}}]) {
      const screen = {game:{phase:'Battle', objective:'Defend'}, ...state}
      assert.match(outcome({...screen, me:{admin}}), /data-value="log"/)
      assert.doesNotMatch(outcome({...screen, tv:true}), /data-value="log"/)
    }
  }
})

test('ship log keeps elapsed time separate and preserves paragraphs in long broadcasts', () => {
  const body = 'Stakhanov: Epsilon, please come in.\n\n' + 'Asteroids '.repeat(250) + '\r\n\r\nProceed at once.'
  const html = logEntry({time: 0, text: body})
  assert.match(html, /<time datetime="PT0S">00:00<\/time>/)
  assert.match(html, /<p>Stakhanov: Epsilon, please come in\.<\/p><p>Asteroids/)
  assert.match(html, /<p>Proceed at once\.<\/p>/)
  assert.match(logEntry({time: 7261.8, text: 'Later'}), />2:01:01<\/time>/)
  assert.match(shipLogPanel(), /role="region"[^>]*tabindex="0"/)
})

test('comms include both sides of AI calls and literal searches cannot insert markup', () => {
  const row = {time: 2, category: 'ai', direction: 'out', speaker: 'Epsilon <A>',
    channel: 'Hearthline & Co.', text: 'Check <script> and the [a+b] route.'}
  assert.ok(matchesLog(row, 'comms', 'EPSILON'))
  assert.ok(matchesLog(row, 'ai', 'hearth'))
  assert.ok(!matchesLog(row, 'ship', 'route'))
  assert.ok(matchesLog({text: 'Old entry'}, 'ship', 'OLD'))
  const html = logEntry(row, '[A+B]')
  assert.match(html, /Epsilon &lt;A&gt; → Hearthline &amp; Co\./)
  assert.match(html, /<b>AI comms<\/b>/)
  assert.match(logEntry({...row, source:'live'}), /<b>Live<\/b>/)
  assert.match(html, /&lt;script&gt; and the <mark>\[a\+b\]<\/mark>/)
  assert.doesNotMatch(html, /<script>/)
})

// A small event surface exercises publication and page races without a browser.
function reader() {
  class Element extends EventTarget {
    attrs = new Map()
    innerHTML = ''
    scrollTop = 0
    querySelector() { return this }
    getAttribute(name) { return this.attrs.get(name) }
    setAttribute(name, value) { this.attrs.set(name, value) }
    removeAttribute(name) { this.attrs.delete(name) }
    get childElementCount() { return this.innerHTML.split('<li ').length - 1 }
    insertAdjacentHTML(place, html) {
      this.innerHTML = place === 'beforeend' ? this.innerHTML + html : html + this.innerHTML
    }
    replaceChildren() { this.innerHTML = '' }
    focus() {}
    fire(type) { this.dispatchEvent(new Event(type)) }
  }
  const nodes = new Map(), sent = []
  function get(name) {
    if (!nodes.has(name)) nodes.set(name, new Element())
    return nodes.get(name)
  }
  const sheet = {querySelector: get, ownerDocument: {}}
  const log = bindShipLog(sheet, command => sent.push(command))
  const sync = (ids, ship = 'A') => log.sync({player: {id: ship}, logBefore: true,
    log: ids.map(id => ({id, time: 0, text: 'Event ' + id}))})
  return {get, log, sync, sent, list: get('.log'), scroll: get('.log-reader')}
}

test('older rows append without moving the reader and new entries wait for Jump to latest', t => {
  const {get, log, sync, sent, list, scroll} = reader()
  t.after(log.dispose)
  sync([3, 4, 5])
  scroll.scrollTop = 158
  get('.log-older').fire('click')
  const page = sent[0]
  assert.equal(page.beforeId, 3)
  sync([4, 5, 6])
  sync([5, 6, 7])
  assert.equal(get('.log-latest').textContent, '2 new')
  assert.doesNotMatch(list.innerHTML, /Event [67]/)
  log.receive({...page, shipId: 'A', entries: [{id: 2, time: 0, text: 'Earlier'}], hasMore: true})
  assert.match(list.innerHTML, /Event 5.*Event 4.*Event 3.*Earlier/s)
  assert.equal(scroll.scrollTop, 158)
  get('.log-latest').fire('click')
  assert.equal(scroll.scrollTop, 0)
  assert.match(list.innerHTML, /Event 7.*Event 6.*Event 5/s)
  assert.equal(get('.log-latest').hidden, true)
})

test('a delayed search cannot replace newer results or expose an old ship’s entries', t => {
  const {get, log, sync, sent, list} = reader()
  t.after(log.dispose)
  sync([2, 3, 4])
  const search = get('#log-search')
  const filter = get('#log-category')
  search.value = 'first'
  filter.fire('change')
  search.value = 'Event'
  filter.fire('change')
  const stale = {shipId: 'A', entries: [{id: 1, time: 0, text: 'first'}]}
  log.receive({...sent[0], ...stale})
  log.receive({...sent[1], ...stale, shipId: 'B'})
  assert.equal(list.childElementCount, 0)
  sync([3, 4, 5])
  log.receive({...sent[1], shipId: 'A', entries: [{id: 4, time: 0, text: 'Event 4'}]})
  assert.match(list.innerHTML, /<mark>Event<\/mark> 5.*<mark>Event<\/mark> 4/s)
  filter.value = 'comms'
  filter.fire('change')
  sync([1], 'B')
  log.receive({...sent.at(-1), ...stale})
  assert.equal(search.value, '')
  assert.equal(filter.value, 'all')
  assert.match(list.innerHTML, /Event 1/)
  assert.doesNotMatch(list.innerHTML, /first/)
})

test('search handles host replies ahead of snapshots and replay skips past the tail', t => {
  const {get, log, sync, sent, list} = reader()
  t.after(log.dispose)
  sync([2, 3, 4])
  get('#log-search').value = 'Event 5'
  get('#log-category').fire('change')
  log.receive({...sent[0], shipId: 'A', entries: [{id: 5, time: 0, text: 'Event 5'}]})
  sync([3, 4, 5])
  assert.equal(list.childElementCount, 1)
  sync([80, 81, 82])
  assert.equal(sent.length, 2)
  assert.equal(sent[1].beforeId, 0)
})
