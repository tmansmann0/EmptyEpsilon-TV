// In-memory transport for browser crews. Payloads are opaque to the relay.
const origin = Bun.env.EPSILON_ORIGIN || 'https://tmansmann0.github.io'
const maxRooms = 64, maxSockets = 256, maxPending = 64, maxGuests = 20
const maxFrame = 20000, maxPayload = 16384
const handshakeMs = 5000, reservationMs = 60000
const roomRate = 800000, relayRate = 4000000
const validRoom = (value: unknown): value is string =>
  typeof value === 'string' && value.length === 38 && /^eetv1-[0-9a-f]{32}$/.test(value)
const validKey = (value: unknown): value is string =>
  typeof value === 'string' && value.length === 36 && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)
const validId = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0

type Fault = 'missing' | 'taken' | 'full' | 'invalid' | 'replaced' | 'closed' | 'busy'
type Bucket = { left: number, at: number }
type Timer = ReturnType<typeof setTimeout>
type SocketData = {
  role: 'pending' | 'host' | 'guest' | 'closed'
  room: Room | null
  id: number
  timeout: Timer | null
  messages: Bucket
}
type Client = Bun.ServerWebSocket<SocketData>
type Room = {
  name: string
  key: string
  host: Client | null
  guests: Map<number, Client>
  nextId: number
  traffic: Bucket
  timeout: Timer | null
}

const rooms = new Map<string, Room>()
let sockets = 0, pending = 0

const bucket = (capacity: number): Bucket => ({ left: capacity, at: performance.now() })
const relayTraffic = bucket(relayRate)
function consume(account: Bucket, capacity: number, rate: number, amount: number) {
  const now = performance.now()
  account.left = Math.min(capacity, account.left + (now - account.at) * rate / 1000)
  account.at = now
  if (account.left < amount) return false
  account.left -= amount
  return true
}

function clearDeadline(data: SocketData) {
  if (data.timeout !== null) clearTimeout(data.timeout)
  data.timeout = null
}

function direct(client: Client, text: string) {
  try { return client.send(text, false) > 0 }
  catch { return false }
}

function send(client: Client, packet: unknown[]) {
  if (direct(client, JSON.stringify(packet))) return true
  stop(client, 'busy')
  return false
}

function reserve(room: Room) {
  room.timeout = setTimeout(() => {
    if (!room.host && rooms.get(room.name) === room) rooms.delete(room.name)
  }, reservationMs)
}

function detach(client: Client, fault?: Fault) {
  const { role, room, id } = client.data
  if (role === 'closed') return
  client.data.role = 'closed'
  client.data.room = null
  clearDeadline(client.data)
  if (role === 'pending') pending--
  if (!room) return
  if (role === 'host' && room.host === client) {
    room.host = null
    for (const guest of room.guests.values()) stop(guest, fault === 'replaced' ? 'replaced' : 'closed')
    reserve(room)
  } else if (role === 'guest' && room.guests.get(id) === client) {
    room.guests.delete(id)
    if (room.host) send(room.host, ['exit', id])
  }
}

function stop(client: Client, fault: Fault) {
  if (client.data.role === 'closed') return
  detach(client, fault)
  // Error delivery is best effort. A congested socket must never accumulate
  // further application messages after it has lost relay membership.
  direct(client, JSON.stringify(['error', fault]))
  try { client.close(1008, fault) } catch { /* Already closed. */ }
}

function register(client: Client, room: Room, role: 'host' | 'guest', id: number) {
  clearDeadline(client.data)
  pending--
  Object.assign(client.data, { role, room, id, messages: bucket(role === 'host' ? 500 : 100) })
}

function host(client: Client, name: string, key: string) {
  let room = rooms.get(name)
  if (room) {
    if (room.key !== key) return stop(client, 'taken')
    if (room.host) stop(room.host, 'replaced')
    if (room.timeout !== null) clearTimeout(room.timeout)
    room.timeout = null
  } else {
    if (rooms.size === maxRooms) return stop(client, 'full')
    room = { name, key, host: null, guests: new Map(), nextId: 1, traffic: bucket(roomRate), timeout: null }
    rooms.set(name, room)
  }
  register(client, room, 'host', 0)
  room.host = client
  send(client, ['online'])
}

function join(client: Client, name: string) {
  const room = rooms.get(name)
  if (!room?.host) return stop(client, 'missing')
  if (room.guests.size === maxGuests) return stop(client, 'full')
  const id = room.nextId++
  register(client, room, 'guest', id)
  room.guests.set(id, client)
  if (send(client, ['seat', id]) && room.host) send(room.host, ['enter', id])
}

function receive(client: Client, message: string | Buffer) {
  const { role, room, id, messages } = client.data
  if (role === 'closed') return
  const hostTraffic = role === 'host'
  if (!consume(messages, hostTraffic ? 500 : 100, hostTraffic ? 300 : 60, 1)) return stop(client, 'busy')
  if (typeof message !== 'string' || Buffer.byteLength(message) > maxFrame) return stop(client, 'invalid')
  const incomingBytes = Buffer.byteLength(message)
  if (!consume(relayTraffic, relayRate, relayRate, incomingBytes)) return stop(client, 'busy')
  let packet: unknown
  try { packet = JSON.parse(message) } catch { return stop(client, 'invalid') }
  if (!Array.isArray(packet)) return stop(client, 'invalid')

  if (role === 'pending') {
    if (packet.length === 3 && packet[0] === 'host' && validRoom(packet[1]) && validKey(packet[2]))
      return host(client, packet[1], packet[2])
    if (packet.length === 2 && packet[0] === 'join' && validRoom(packet[1])) return join(client, packet[1])
    return stop(client, 'invalid')
  }
  if (!room?.host) return stop(client, 'closed')
  if (packet.length === 1 && packet[0] === 'ping') return send(client, ['pong'])
  if (role === 'host' && packet.length === 2 && packet[0] === 'drop' && validId(packet[1])) {
    const guest = room.guests.get(packet[1])
    if (guest) stop(guest, 'closed')
    return
  }
  if (packet.length !== 3 || packet[0] !== 'to' ||
      (role === 'host' ? !validId(packet[1]) : packet[1] !== 0) ||
      typeof packet[2] !== 'string' || packet[2].length > maxPayload) return stop(client, 'invalid')

  const target = role === 'host' ? room.guests.get(packet[1]) : room.host
  // A host can have queued updates for a guest that has just disconnected.
  // Count the inbound packet even when its destination has already departed.
  if (!target) {
    if (!consume(room.traffic, roomRate, roomRate, incomingBytes)) stop(client, 'busy')
    return
  }
  const output = JSON.stringify(['from', id, packet[2]])
  const outgoingBytes = Buffer.byteLength(output)
  if (!consume(room.traffic, roomRate, roomRate, incomingBytes + outgoingBytes) ||
      !consume(relayTraffic, relayRate, relayRate, outgoingBytes)) return stop(client, 'busy')
  if (!direct(target, output)) stop(target, 'busy')
}

Bun.serve<SocketData>({
  port: Number(Bun.env.PORT || 3000),
  hostname: Bun.env.EPSILON_BIND || '0.0.0.0',
  fetch(request, server) {
    const { pathname } = new URL(request.url)
    if (request.method === 'GET' && pathname === '/health') {
      const headers = { 'Cache-Control': 'no-store', ...(
        request.headers.get('origin') === origin ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}) }
      return Response.json({ version: 1, status: 'ok' }, { headers })
    }
    if (pathname !== '/v1') return new Response(null, { status: 404 })
    if (request.headers.get('origin') !== origin) return new Response(null, { status: 403 })
    if (request.method !== 'GET' || request.headers.get('upgrade')?.toLowerCase() !== 'websocket')
      return new Response(null, { status: 426 })
    if (sockets >= maxSockets || pending >= maxPending) return new Response(null, { status: 503 })
    sockets++
    pending++
    const data: SocketData = { role: 'pending', room: null, id: -1, timeout: null, messages: bucket(100) }
    if (server.upgrade(request, { data })) return
    sockets--
    pending--
    return new Response(null, { status: 400 })
  },
  websocket: {
    maxPayloadLength: maxFrame,
    backpressureLimit: 128000,
    closeOnBackpressureLimit: true,
    perMessageDeflate: false,
    idleTimeout: 60,
    sendPings: false,
    open(client) {
      client.data.timeout = setTimeout(() => stop(client, 'invalid'), handshakeMs)
    },
    message: receive,
    close(client) {
      sockets--
      detach(client)
    },
  },
})
