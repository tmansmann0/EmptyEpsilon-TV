import {WebScreens} from '../projector/host.js'
import {RelayBudget} from './relay-budget.js'
import {stationState,streamId} from '../../server/sim/observations.js'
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
  // Streams never share a delta base across ships. Changing ship, leaving
  // admin or reconnecting always starts with a fresh, sanitized frame.
  const streams = new Map()
  const relayBudget=new RelayBudget()
  const framesFor = client => {
    if (!last) return null
    const seat=last.crew.find(s=>s.id===client.seat)
    if (!seat) return null
    return streams.get(last.game?.classicMulticrew?streamId(seat):'bridge')
  }
  let last, links, render, speaker, closed = false, warned = false, busy = false, loading = false
  let pairing = supported() ? 'opening' : 'unsupported'
  let problem = supported() ? '' : incompatible
  const clients = () => links?.clients.values() || []
  const screens=new WebScreens({code,clients,budget:relayBudget,show,error:api.error})
  const room=info(code)
  const worker=new Worker(new URL('./runtime-worker.js?v=0.3.1',import.meta.url), {type:'module',name:'EmptyEpsilon simulation'})
  const send=(type,...args)=>{ if(!closed)worker.postMessage({type,args}) }
  let resolveReady, rejectReady, upload
  const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject})
  const handlers={
    ready:resolveReady,
    failed(message){rejectReady(Error(message))},
    loading(value){loading=value; show()},
    stepped(){busy=false},
    imported(id){upload?.resolve(id);upload=null},
    importFailed(message){upload?.reject(Error(message));upload=null},
    checkpoint(data) {
      if(!closed && !memory.save(checkpoint,{...data,resumeKey}) && !warned) {
        warned=true
        api.error('Tab storage is unavailable. Keep this page open to preserve your room.')
      }
    },
    emit(state,views) {
      if (closed) return
      last = state
      screens.update(state)
      show()
      render?.(state)
      const active = views ?? {bridge:stationState(state.game,undefined,{instrumentsOnly:true})}
      for (const key of streams.keys()) if (!Object.hasOwn(active,key)) streams.delete(key)
      for (const [key,game] of Object.entries(active)) {
        if(!streams.has(key))streams.set(key,new Frames())
        streams.get(key).update({...state,game})
      }
      for (const client of clients()) {
        if (client.seat) transmit(client)
        else if (client.ready && !client.projector) availability(client)
      }
    },
    welcome(peer,{id,token,reason}) {
      const client = links?.clients.get(peer)
      if (!client) return
      client.seat = id
      client.revision = 0
      client.base = client.stream = null
      client.send({kind:'welcome',id,token,reason})
      screens.admin(client)
    },
    shipLog(peer,seatId,page) {
      if (peer==='tv') return api.shipLog?.(page)
      const client=links?.clients.get(peer)
      if (client?.seat && client.seat===seatId) client.send({kind:'shipLog',page})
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
  }
  worker.onmessage=({data})=>{
    if (!closed && Object.hasOwn(handlers,data.type)) handlers[data.type](...data.args)
  }
  worker.onerror=event=>{
    const error=Error(event.message||'Unable to run the simulation worker.')
    console.error(error)
    rejectReady(error)
    upload?.reject(error)
    api.error('The simulation stopped. Reload this TV tab to reopen the room.')
  }
  const params=new URLSearchParams(location.search)
  send('start',{info:room,scenario:params.get('mission'),initial:location.search.slice(0,2048),saved})

  function show() {
    if (last && !closed) api.publish({...last,tv:true,pairing,problem,loading,screens:screens.snapshot()})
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
    const frames=framesFor(client)
    if (!frames || client.stream===frames && client.revision===frames.revision) return
    const full=client.stream!==frames || !client.revision
    if(!client.link.direct && !relayBudget.ready(client.link,[...clients()].filter(c=>c.ready&&(c.seat||c.projector?.device)&&!c.link.direct).length))return
    const payload=frames.wire(full?-1:client.revision,client.deflate,full?null:client.base,!client.link.direct)
    if (payload.length>256000) {
      if (!client.oversize) {
        client.send({kind:'error',message:'This mission exceeds the browser station limit. Try the desktop host.'})
        api.error('A station update is too large. The installed host supports larger mission data.')
      }
      client.oversize=true
      return
    }
    client.oversize=false
    // Loss → waiting → launch changes streams twice. Save the per-link
    // boarding allowance for the new ship, even during a very fast relaunch.
    const boarding=full && frames.current.game && !frames.current.game.classicWaiting
    if (relayBudget.take(client.link,payload,boarding) && write(client.link,payload)) {
      client.base=frames.current
      client.stream=frames
      client.revision=frames.revision
    }
  }
  function save() {send('save')}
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
    send('command',peer,action)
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
          if(screens.receive(id,client,packet))return
          if (packet.kind === 'command') {
            client.deflate=packet.deflate===true
            command(id,packet.action)
          }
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
        closed(id) { if (!closed && !screens.detach(id)) send('disconnect',id) },
      },resumeKey)
      if (closed || attempt !== generation) next.stop()
      else links = next
    } catch { status('failed') }
  }

  await ready
  withQR(room).then(invite => {
    send('qr',invite.qr)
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
    if (!document.hidden && !busy && !loading) {
      busy=true
      send('step',Math.min(.25,(now-previous)/1000))
      previous=now
    }
    for (const client of clients()) {
      if (client.ready && client.seat) transmit(client)
    }
    screens.tick()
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
    screens.close()
    worker.terminate()
    links?.stop()
    api.silence()
  }
  addEventListener('pagehide',() => { save(); stop() },{once:true})

  let previousMouth = -Infinity
  return {
    sound:show,
    importScripts(scripts) {
      if(upload) return Promise.reject(Error('An import is already in progress.'))
      return new Promise((resolve,reject)=>{
        upload={resolve,reject}
        send('import',scripts)
      })
    },
    send(action) { if (!screens.manage(action)) command('tv',action) },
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
      screens.forget()
      const active = [...clients()].filter(c=>c.ready)
      for (const client of active) client.send({kind:'closed'})
      // Allow encrypted goodbye packets to reach the socket before teardown.
      await Promise.race([Promise.all(active.map(c=>c.link.flush())),new Promise(resolve=>setTimeout(resolve,350))])
      stop()
      location.replace('../')
    },
  }
}
