import {importFrameLimit} from './import-transfer.js'
import {nonce, reader, validNonce, write} from './protocol.js'

export function handheldSession() {
  if (typeof __ANDROID_BUILD__ === 'undefined' || !__ANDROID_BUILD__) return null
  const session = new URLSearchParams(location.search).get('handheld')
  return validNonce(session) ? session : null
}

// Each launch gives its two bundled WebViews a private, same-origin channel.
// Use the normal room framing on this link so crew permissions, Lua console
// ownership and reconnect behavior match the other station transports.
const channelName = session => 'epsilon-tv:handheld:' + session
const timeout = 18000

export function handheldHost(session, {status, connected, message, closed, allowLarge}) {
  const channel = new BroadcastChannel(channelName(session))
  const clients = new Map()
  const post = (id, type, body) => channel.postMessage({id, type, body})

  function accept(id) {
    let length = 0
    let budget = 40
    let previous = performance.now()
    const drop = () => {
      if (!clients.delete(id)) return
      post(id, 'closed')
      closed(id)
    }
    const link = {direct: true, buffered: 0, flush: async () => {},
      get open() { return clients.has(id) },
      send(text) { if (!link.open) return false; post(id, 'frame', text); return true },
    }
    const client = {link, drop, ready: true, revision: 0, seat: null, last: Date.now(),
      send: packet => write(link, JSON.stringify(packet)),
      receive(text) {
        if (typeof text === 'string') length += text.length - 1
        read(text)
      },
    }
    const read = reader(packet => {
      const bytes = length
      length = 0
      const now = performance.now()
      budget = Math.min(40, budget + (now - previous) * .025) - 1
      previous = now
      if (budget < 0 || bytes > 2048 && !allowLarge?.(id, client, packet, bytes)) return drop()
      client.last = Date.now()
      if (packet.kind !== 'pong') message(id, client, packet)
    }, drop, importFrameLimit)
    clients.set(id, client)
    post(id, 'opened')
    connected(id, client)
  }

  channel.onmessage = ({data}) => {
    const {id, type, body} = data ?? {}
    if (!validNonce(id)) return
    const client = clients.get(id)
    if (type === 'connect') {
      if (client) post(id, 'opened')
      else if (clients.size < 2) accept(id)
    } else if (type === 'command') client?.receive(body)
    else if (type === 'disconnect') client?.drop()
  }
  const pulse = setInterval(() => {
    const now = Date.now()
    for (const client of clients.values()) {
      if (now - client.last > timeout) client.drop()
      else client.send({kind:'ping'})
    }
  }, 4000)
  status('open')
  return {stop() {
    clearInterval(pulse)
    for (const client of clients.values()) client.drop()
    channel.close()
  }}
}

export function handheldStation(session, {connected, message, failed}) {
  const channel = new BroadcastChannel(channelName(session))
  const id = nonce()
  let stopped = false, opened = false, last = Date.now()
  const post = (type, body) => channel.postMessage({id, type, body})
  const link = {get open() { return opened && !stopped },
    send(text) { if (!link.open) return false; post('command', text); return true },
  }
  const send = packet => write(link, JSON.stringify(packet))
  const read = reader(packet => {
    last = Date.now()
    if (packet.kind === 'ping') send({kind:'pong'})
    else message(packet)
  }, () => fail('protocol'))
  function stop() {
    if (stopped) return
    stopped = true
    clearInterval(pulse)
    post('disconnect')
    channel.close()
  }
  function fail(reason) { stop(); failed(reason) }
  channel.onmessage = ({data}) => {
    if (data?.id !== id || stopped) return
    if (data.type === 'opened' && !opened) {
      opened = true
      last = Date.now()
      connected('handheld')
    } else if (data.type === 'frame' && opened) read(data.body)
    else if (data.type === 'closed') fail('closed')
  }
  const pulse = setInterval(() => {
    if (Date.now() - last > timeout) return fail('timeout')
    if (!opened) post('connect')
  }, 500)
  post('connect')
  return {stop, send, get lastReceived() { return last }}
}
