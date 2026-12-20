import {BrowserRoom} from './room.js'
import {hostLinks, supported, congested} from './link.js'
import {Frames, isCode, newCode, nonce, validNonce, write} from './protocol.js'
import {incompatible, info, memory, withQR} from './room-info.js'

const checkpoint = 'epsilon-tv:web-room:1'
const retryMessage = 'Reconnecting to the room directory. Keep this TV open and check your internet connection.'

export async function start(api) {
  const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload'
  const saved = reload && memory.load(checkpoint)
  const code = isCode(saved?.code) ? saved.code : newCode()
  const resumeKey = validNonce(saved?.resumeKey) ? saved.resumeKey : nonce()
  api.code = code
  const frames = new Frames()
  let last, links, render, speaker, closed = false, dirty = false, warned = false
  let pairing = supported() ? 'opening' : 'unsupported'
  let problem = supported() ? '' : incompatible
  const clients = () => links?.clients.values() || []
  const room = new BrowserRoom({
    scenario:new URLSearchParams(location.search).get('mission'),
    room:info(code),
    emit(state) {
      if (closed) return
      last = state
      dirty = true
      show()
      render?.(state)
      frames.update(state)
      for (const client of clients()) {
        if (client.seat) transmit(client)
        else if (client.ready) availability(client)
      }
    },
    welcome(peer,{id,token}) {
      const client = links?.clients.get(peer)
      if (!client) return
      client.seat = id
      client.revision = 0
      client.send({kind:'welcome',id,token})
    },
    error(peer,message) {
      if (peer === 'tv') api.error(message)
      else links?.clients.get(peer)?.send({kind:'error',message})
    },
    clip(packet) {
      if (last.game?.hail?.onScreen && api.audioReady) return api.playback(packet)
      // One speaker per channel. On a TV awaiting a user gesture, the
      // Comms station can handle the first spoken hail instead.
      const target = [...clients()].find(c => c.seat && last.crew.some(m => m.id === c.seat && m.role === 'comms'))
      if (target) {
        speaker = target
        target.send({kind:'clip',packet})
      }
    },
    silence() {
      speaker = null
      api.silence()
      for (const client of clients()) if (client.seat) client.send({kind:'silence'})
    },
  })

  function show() {
    if (last && !closed) api.publish({...last,tv:true,pairing,problem})
  }
  function availability(client) {
    // A scanned but unclaimed invitation receives occupancy only.
    const roles = last.crew.map(member => member.role)
    const key = roles.join('/')
    if (client.occupancy === key) return
    client.occupancy = key
    client.send({kind:'available',roles})
  }
  function transmit(client) {
    if (!client.ready || !client.seat || congested(client.link)) return
    if (write(client.link,frames.next(client.revision))) client.revision = frames.revision
  }
  function save() {
    if (closed || !last || !dirty) return
    dirty = false
    if (!memory.save(checkpoint,{...room.checkpoint(),resumeKey}) && !warned) {
      warned = true
      api.error('Tab storage is unavailable. Keep this page open to preserve your room.')
    }
  }
  function status(stage,reason) {
    pairing = stage
    problem = stage === 'retrying' ? retryMessage : stage === 'failed'
      ? ['taken','replaced'].includes(reason)
        ? 'Another TV has this room. Close this tab and open a fresh TV room.'
        : 'Couldn’t open the room. Check your internet connection and try again.'
      : ''
    show()
  }
  function command(peer,action) {
    return room.receive(peer,action)
  }

  let generation = 0
  async function connect() {
    if (closed || !supported()) return
    const attempt = ++generation
    status('opening')
    links?.stop()
    try {
      const next = await hostLinks(code,{
        status,
        connected(id,client) { availability(client) },
        message(id,client,packet) {
          if (packet.kind === 'command') command(id,packet.action)
          // When a TV still needs a user gesture to unlock audio, Comms
          // plays the packaged line and sends just its mouth animation.
          if (packet.kind === 'mouth' && client === speaker && client.seat &&
              last.game?.hail?.onScreen && last.game.hail.session === packet.session &&
              last.crew.some(c => c.id === client.seat && c.role === 'comms') &&
              Number.isFinite(packet.level) && packet.level >= 0 && packet.level <= 1) {
            const shape = packet.shape
            const valid = Array.isArray(shape) && shape.length === 4 && shape.every(n=>Number.isFinite(n) && n >= 0 && n <= 1)
            api.audio(null,packet.level,valid ? shape : null)
          }
          if (packet.kind === 'sync' && client.seat) {
            client.revision = 0
            transmit(client)
          }
        },
        closed(id) { if (!closed) room.disconnect(id) },
      },resumeKey)
      if (closed || attempt !== generation) next.stop()
      else links = next
    } catch { status('failed') }
  }

  if (!saved || !room.restore(saved)) room.publish()
  withQR(room.room).then(invite => {
    room.room.qr = invite.qr
    room.publish()
  }).catch(() => api.error('QR image unavailable. Join with the room code.'))
  import('../../client/space/view.js').then(async ({createView}) => {
    render = await createView(document.querySelector('#space'))
    if (last) render(last)
  }).catch(() => api.error('The viewscreen needs WebGL 2. The bridge stations are still available.'))
  void connect()

  // Keep the simulation clock independent of the TV refresh rate. A
  // backgrounded tab must never advance combat or replay delayed commands.
  let previous = performance.now()
  const tick = setInterval(() => {
    const now = performance.now()
    if (!document.hidden) room.step(Math.min(.25,(now-previous)/1000))
    previous = now
    for (const client of clients()) {
      if (client.ready && client.seat && client.revision !== frames.revision) transmit(client)
    }
  },100)
  const safety = setInterval(save,4000)
  document.addEventListener('visibilitychange',() => {
    previous = performance.now()
    if (document.hidden && !closed) {
      if (last.status === 'running') command('tv',{type:'pause'})
      save()
    }
  })
  function stop() {
    closed = true
    clearInterval(tick)
    clearInterval(safety)
    links?.stop()
    api.silence()
  }
  addEventListener('pagehide',() => { save(); stop() },{once:true})

  let previousMouth = -Infinity
  return {
    sound:show,
    send:action => command('tv',action),
    retry:connect,
    envelope(level,shape) {
      if (!last?.game?.hail?.onScreen) return
      const now = performance.now()
      if (now-previousMouth < 66) return
      previousMouth = now
      for (const client of clients()) {
        if (client.seat && !congested(client.link) && last.crew.some(m => m.id === client.seat && m.role === 'comms')) {
          client.send({kind:'mouth',level,shape})
        }
      }
    },
    async close() {
      closed = true
      memory.save(checkpoint,null)
      const active = [...clients()].filter(c=>c.ready)
      for (const client of active) client.send({kind:'closed'})
      // Allow encrypted goodbye packets to reach the socket before teardown.
      await Promise.race([Promise.all(active.map(c=>c.link.flush())),new Promise(resolve=>setTimeout(resolve,350))])
      stop()
      location.replace('../')
    },
  }
}
