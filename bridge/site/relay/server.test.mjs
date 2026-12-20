// Run on a machine with Bun and the bridge's npm dependencies:
// node --test bridge/site/relay/server.test.mjs
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { after, before, test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import WebSocket from 'ws'

const origin = 'http://localhost:5173'
const production = 'https://tmansmann0.github.io'
const script = fileURLToPath(new URL('./server.ts', import.meta.url))
const room = () => 'eetv1-' + randomBytes(16).toString('hex')
const key = () => randomUUID()
const active = new Set(), children = new Set()

async function start(override) {
  const listener = createServer()
  listener.listen(0, '127.0.0.1')
  await once(listener, 'listening')
  const port = listener.address().port
  await new Promise((resolve, reject) => listener.close(error => error ? reject(error) : resolve()))
  const env = { ...process.env, PORT: String(port), EPSILON_BIND: '127.0.0.1' }
  delete env.EPSILON_ORIGIN
  if (override) env.EPSILON_ORIGIN = override
  const child = spawn('bun', [script], { env, stdio: ['ignore', 'pipe', 'pipe'] })
  children.add(child)
  let failure = ''
  child.on('error', error => { failure = error.message })
  child.stderr.on('data', data => { failure = (failure + data).slice(-2000) })
  const base = 'http://127.0.0.1:' + port
  for (let i = 0; i < 100; i++) {
    const ready = await fetch(base + '/health').catch(() => null)
    if (ready?.ok) return base
    if (failure || child.exitCode !== null) break
    await delay(25)
  }
  throw Error('Relay failed to start: ' + failure)
}

async function connect(base, requestOrigin = origin, path = '/v1') {
  const ws = new WebSocket(base.replace('http:', 'ws:') + path, { origin: requestOrigin })
  active.add(ws)
  const inbox = [], readers = []
  const closed = new Promise(resolve => ws.once('close', code => {
    active.delete(ws)
    resolve(code)
  }))
  ws.on('error', () => {})
  ws.on('message', data => {
    const packet = JSON.parse(data.toString())
    const reader = readers.shift()
    if (reader) reader(packet)
    else inbox.push(packet)
  })
  await once(ws, 'open')
  return {
    ws, closed,
    send(packet) { ws.send(JSON.stringify(packet)) },
    next(timeout = 3000) {
      if (inbox.length) return Promise.resolve(inbox.shift())
      return new Promise((resolve, reject) => {
        const reader = packet => { clearTimeout(timer); resolve(packet) }
        const timer = setTimeout(() => {
          readers.splice(readers.indexOf(reader), 1)
          reject(Error('Timed out waiting for relay packet'))
        }, timeout)
        readers.push(reader)
      })
    },
    async fault(reason) {
      assert.deepEqual(await this.next(), ['error', reason])
      await this.closed
    },
  }
}

let base, defaultBase
before(async () => {
  base = await start(origin)
  defaultBase = await start()
})
after(async () => {
  for (const ws of active) ws.terminate()
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null || !child.pid) continue
    const exited = once(child, 'exit')
    child.kill('SIGTERM')
    await exited
  }
})

async function host(name, resumeKey) {
  const client = await connect(base)
  client.send(['host', name, resumeKey])
  assert.deepEqual(await client.next(), ['online'])
  return client
}

async function join(name, owner) {
  const client = await connect(base)
  client.send(['join', name])
  const [type, id] = await client.next()
  assert.equal(type, 'seat')
  assert.ok(Number.isSafeInteger(id) && id > 0)
  assert.deepEqual(await owner.next(), ['enter', id])
  return { ...client, id }
}

test('HTTP health is non-sensitive and WebSocket origin matches exactly', async () => {
  const health = await fetch(base + '/health', { headers: { Origin: origin } })
  assert.deepEqual(await health.json(), { version: 1, status: 'ok' })
  assert.equal(health.headers.get('access-control-allow-origin'), origin)
  assert.equal((await fetch(base + '/health', { headers: { Origin: 'https://invalid.example' } })).headers.get('access-control-allow-origin'), null)
  assert.equal((await fetch(base + '/unknown')).status, 404)
  assert.equal((await fetch(base + '/v1', { headers: { Origin: origin } })).status, 426)
  await assert.rejects(() => connect(base, production), /403/)
  await assert.rejects(() => connect(base, origin + '.evil.test'), /403/)
  await assert.rejects(() => connect(defaultBase, origin), /403/)
  await assert.rejects(() => connect(defaultBase, production + '/'), /403/)
  const allowed = await connect(defaultBase, production)
  allowed.ws.close()
  await allowed.closed
})

test('opaque messages route only between the addressed guest and its host', async () => {
  const name = room(), owner = await host(name, key())
  const first = await join(name, owner)
  const second = await join(name, owner)
  assert.notEqual(first.id, second.id)
  const independentName = room(), independent = await host(independentName, key())
  const other = await join(independentName, independent)
  first.send(['to', 0, 'encrypted-alpha'])
  second.send(['to', 0, 'encrypted-beta'])
  assert.deepEqual(new Map([await owner.next(), await owner.next()].map(([, id, data]) => [id, data])),
    new Map([[first.id, 'encrypted-alpha'], [second.id, 'encrypted-beta']]))
  owner.send(['to', first.id, 'ciphertext-A'])
  owner.send(['to', second.id, 'ciphertext-B'])
  independent.send(['to', other.id, 'independent-ciphertext'])
  assert.deepEqual(await first.next(), ['from', 0, 'ciphertext-A'])
  assert.deepEqual(await second.next(), ['from', 0, 'ciphertext-B'])
  assert.deepEqual(await other.next(), ['from', 0, 'independent-ciphertext'])
  owner.send(['ping'])
  first.send(['ping'])
  assert.deepEqual(await owner.next(), ['pong'])
  assert.deepEqual(await first.next(), ['pong'])

  first.ws.close()
  await first.closed
  assert.deepEqual(await owner.next(), ['exit', first.id])
  owner.send(['to', first.id, 'queued-stale-update'])
  owner.send(['to', second.id, 'still-online'])
  assert.deepEqual(await second.next(), ['from', 0, 'still-online'])
  owner.send(['drop', second.id])
  await second.fault('closed')
  assert.deepEqual(await owner.next(), ['exit', second.id])
  owner.ws.close()
  independent.ws.close()
  await Promise.all([owner.closed, independent.closed, other.fault('closed')])
})

test('host replacement requires its private key and closes the previous guests', async () => {
  const name = room(), secret = key()
  const owner = await host(name, secret)
  const guest = await join(name, owner)
  const interloper = await connect(base)
  interloper.send(['host', name, key()])
  await interloper.fault('taken')
  guest.send(['ping'])
  assert.deepEqual(await guest.next(), ['pong'])
  const replacement = await host(name, secret)
  await Promise.all([owner.fault('replaced'), guest.fault('replaced')])

  const newGuest = await join(name, replacement)
  replacement.ws.close()
  await Promise.all([replacement.closed, newGuest.fault('closed')])
  const missing = await connect(base)
  missing.send(['join', name])
  await missing.fault('missing')
  const reserved = await connect(base)
  reserved.send(['host', name, key()])
  await reserved.fault('taken')
  const resumed = await host(name, secret)
  const rejoined = await join(name, resumed)
  rejoined.send(['to', 0, 'resumed'])
  assert.deepEqual(await resumed.next(), ['from', rejoined.id, 'resumed'])
  resumed.ws.close()
  await Promise.all([resumed.closed, rejoined.fault('closed')])
})

test('admission, guest limits, malformed packets and size bounds fail closed', async () => {
  const name = room(), owner = await host(name, key())
  const malformed = await connect(base)
  malformed.send(['join', name + '\n'])
  await malformed.fault('invalid')
  const missing = await connect(base)
  missing.send(['join', room()])
  await missing.fault('missing')
  const crew = []
  for (let i = 0; i < 20; i++) crew.push(await join(name, owner))
  const overflow = await connect(base)
  overflow.send(['join', name])
  await overflow.fault('full')

  const first = crew.shift()
  first.send(['to', crew[0].id, 'cross-guest-route'])
  await first.fault('invalid')
  assert.deepEqual(await owner.next(), ['exit', first.id])
  const replacement = await join(name, owner)
  replacement.send(['to', 0, 'x'.repeat(16385)])
  await replacement.fault('invalid')
  assert.deepEqual(await owner.next(), ['exit', replacement.id])
  const binary = await join(name, owner)
  binary.ws.send(Buffer.from([1, 2, 3]))
  await binary.fault('invalid')
  assert.deepEqual(await owner.next(), ['exit', binary.id])
  const frame = await join(name, owner)
  frame.send(['to', 0, 'x'.repeat(21000)])
  await frame.closed
  assert.deepEqual(await owner.next(), ['exit', frame.id])
  owner.ws.close()
  await Promise.all([owner.closed, ...crew.map(guest => guest.fault('closed'))])
})

test('guest spam and excess room traffic are bounded without interrupting another room', async () => {
  const name = room(), owner = await host(name, key())
  const spammer = await join(name, owner)
  for (let i = 0; i < 150; i++) spammer.send(['ping'])
  while (true) {
    const packet = await spammer.next()
    if (packet[0] === 'error') { assert.deepEqual(packet, ['error', 'busy']); break }
    assert.deepEqual(packet, ['pong'])
  }
  await spammer.closed
  assert.deepEqual(await owner.next(), ['exit', spammer.id])
  const bulk = await join(name, owner)
  for (let i = 0; i < 60; i++) bulk.send(['to', 0, 'A'.repeat(16384)])
  let delivered = 0
  while (true) {
    const packet = await owner.next()
    if (packet[0] === 'exit') { assert.deepEqual(packet, ['exit', bulk.id]); break }
    assert.deepEqual(packet, ['from', bulk.id, 'A'.repeat(16384)])
    delivered++
  }
  assert.ok(delivered > 0 && delivered < 60)
  await bulk.fault('busy')
  owner.send(['ping'])
  assert.deepEqual(await owner.next(), ['pong'])
  const independentName = room(), independent = await host(independentName, key())
  const guest = await join(independentName, independent)
  guest.send(['to', 0, 'available'])
  assert.deepEqual(await independent.next(), ['from', guest.id, 'available'])
  owner.ws.close()
  independent.ws.close()
  await Promise.all([owner.closed, independent.closed, guest.fault('closed')])
})

test('a socket must register within the handshake deadline', async () => {
  const waiting = await connect(base)
  assert.deepEqual(await waiting.next(7000), ['error', 'invalid'])
  await waiting.closed
})
