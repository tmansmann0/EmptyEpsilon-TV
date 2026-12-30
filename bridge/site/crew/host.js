import {WebScreens} from '../projector/host.js'
import {RelayBudget} from './relay-budget.js'
import {stationState,streamId} from '../../server/sim/observations.js'
import {shipVoicePacketLimit} from '../../server/sim/ship-voice.js'
import {hostLinks, supported, congested} from './link.js'
import {Frames, isCode, newCode, nonce, validNonce, write} from './protocol.js'
import {incompatible, info, memory, withQR} from './room-info.js'
import {ImportReceiver} from './import-transfer.js'
import {fleetOffer} from '../../client/fleet-invite.js'
import {directoryKeys,deviceOnly} from './handheld-online.js'
import {handheldHost} from './handheld-link.js'

const checkpoint = 'epsilon-tv:web-room:1'
const retryMessage = 'Reconnecting to the room directory. Keep this TV open and check your internet connection.'

export async function start(api) {
  const offline=api.handheld && !api.mode
  const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload'
  const saved = reload && memory.load(checkpoint)
  const code = api.handheld && isCode(api.code) ? api.code : isCode(saved?.code) ? saved.code : newCode()
  const keys=api.mode==='host'?directoryKeys(code):null
  const resumeKey = keys ? keys(code) : validNonce(saved?.resumeKey) ? saved.resumeKey : nonce()
  api.code = code
  // Streams never share a delta base across ships. Changing ship, leaving
  // admin or reconnecting always starts with a fresh, sanitized frame.
  const streams = new Map()
  const relayBudget=new RelayBudget()
  const framesFor = client => {
    if (!last) return null
    const seat=last.crew.find(s=>s.id===client.seat)
    if (!seat) return null
    return streams.get(last.game?.classicMulticrew?streamId(seat):seat.admin&&fleetAccess?'bridge/admin':'bridge')
  }
  let last, fleetAccess, links, render, speaker, closed = false, warned = false, busy = false, loading = false
  let pairing = supported() ? 'opening' : 'unsupported'
  let problem = supported() ? '' : incompatible
  const peers = new Map()
  const shipLinks = new Map()
  const fleetRequests=new Map()
  let fleetRequestId=0
  const savedShipLinks = new Map((Array.isArray(saved?.shipLinks)?saved.shipLinks:[])
    .filter(entry=>isCode(entry?.code)&&validNonce(entry.resume)&&Array.isArray(entry.seats))
    .map(entry=>[entry.code,entry]))
  const clients = () => peers.values()
  const authorizedCast=client=>!closed&&['running','paused'].includes(last?.status)&&!!last?.game&&client?.ready&&client.link.open&&
    !!client.seat&&last.crew.some(member=>member.id===client.seat&&member.admin&&member.connected)
  const relayCount=()=>[...clients()].filter(c=>c.ready&&(c.seat||c.projector?.device)&&!c.link.direct).length
  const screens=new WebScreens({code,clients,budget:relayBudget,show,error:api.error,
    fleetCommand:(action,resolve)=>{
      const id=++fleetRequestId
      fleetRequests.set(id,resolve)
      send('fleetDisplay',id,action)
    },
    requestShips:ids=>send('screenShips',ids)})
  const room=info(code)
  // The static build fingerprints the simulation separately from the UI.
  const worker=new Worker(new URL(document.body.dataset.worker, document.baseURI), {type:'module',name:'EmptyEpsilon simulation'})
  const send=(type,...args)=>{ if(!closed)worker.postMessage({type,args}) }
  let resolveReady, rejectReady, upload
  const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject})
  const imports=new ImportReceiver({
    authorized(peer,client) {
      return !closed&&!loading&&last?.status==='lobby'&&client.ready&&client.link.open&&!!client.seat&&
        peers.get(peer)===client&&last.crew.some(member=>member.id===client.seat&&member.admin&&member.connected)
    },
    available:()=>!upload,
    commit:(peer,client,scripts)=>importOnWorker(scripts,peer,client.seat),
  })
  function importOnWorker(scripts,peer='tv',seat) {
    if(upload)return Promise.reject(Error('An import is already in progress.'))
    if(closed||loading||last?.status!=='lobby')return Promise.reject(Error('Return to the lobby before importing files.'))
    return new Promise((resolve,reject)=>{
      upload={resolve,reject}
      send('import',scripts,peer,seat)
    })
  }
  const handlers={
    fleetDisplay(id,result) {
      const resolve=fleetRequests.get(id)
      fleetRequests.delete(id)
      resolve?.(result)
    },
    ready:resolveReady,
    failed(message){rejectReady(Error(message))},
    loading(value){loading=value;imports.check();show()},
    stepped(){busy=false},
    imported(id){upload?.resolve(id);upload=null},
    importFailed(message){upload?.reject(Error(message));upload=null},
    checkpoint(data) {
      const aliases=[...shipLinks].map(([code,link])=>({code,resume:link.resume,seats:[...link.seats]}))
      if(!closed && !memory.save(checkpoint,{...data,resumeKey,shipLinks:aliases}) && !warned) {
        warned=true
        api.error('Tab storage is unavailable. Keep this page open to preserve your room.')
      }
    },
    emit(state,views,feeds,access) {
      if (closed) return
      last = state
      fleetAccess=access
      syncShipLinks()
      imports.check()
      screens.update(state,feeds)
      show()
      render?.(state)
      const active = views ?? {bridge:stationState(state.game,undefined,{instrumentsOnly:true})}
      if(fleetAccess)active['bridge/admin']=active.bridge
      for (const key of streams.keys()) if (!Object.hasOwn(active,key)) streams.delete(key)
      for (const [key,game] of Object.entries(active)) {
        if(!streams.has(key))streams.set(key,new Frames())
        streams.get(key).update({...state,game,...(key==='bridge/admin'&&fleetAccess&&{fleetAccessCodes:fleetAccess})})
      }
      for (const client of clients()) {
        if (client.seat) transmit(client)
        else if (client.ready && !client.projector) availability(client)
      }
    },
    welcome(peer,{id,token,reason}) {
      const client = peers.get(peer)
      if (!client) return
      client.seat = id
      if(id)shipLinks.get(client.code)?.seats.add(id)
      client.castReplies=[]
      imports.check()
      client.revision = 0
      client.base = client.stream = null
      client.send({kind:'welcome',id,token,reason})
      screens.admin(client)
    },
    shipLog(peer,seatId,page) {
      if (peer==='tv') return api.shipLog?.(page)
      const client=peers.get(peer)
      if (client?.seat && client.seat===seatId) client.send({kind:'shipLog',page})
    },
    shipVoice(peer,seatId,packet) {
      const client=peers.get(peer)
      if (client?.seat===seatId)client.send({kind:'shipVoice',packet})
    },
    cast(peer,seatId,page) {
      if(peer==='tv')return api.cast?.(page)
      const client=peers.get(peer)
      if(authorizedCast(client)&&client.seat===seatId) {
        const type=page.contacts&&page.roster?'initial':page.contacts?'contacts':'roster'
        const replies=client.castReplies??=[]
        if(type==='initial')replies.length=0
        const reply={seatId,type,payload:JSON.stringify({kind:'cast',page})}
        const prior=replies.findIndex(pending=>pending.type===type)
        if(prior===-1)replies.push(reply)
        else replies[prior]=reply
        transmit(client)
      }
    },
    notice(peer,seatId,message) {
      if(peer==='tv')return api.error(message)
      const client=peers.get(peer)
      if(authorizedCast(client)&&client.seat===seatId)client.send({kind:'notice',message})
    },
    error(peer,message) {
      if (peer === 'tv') api.error(message)
      else peers.get(peer)?.send({kind:'error',message})
    },
    clip(packet) {
      // The Android WebViews share one speaker and one native model.
      // Start synthesis on the host, which already has the latest hail.
      if (api.handheld && packet.type==='qwen') return api.playback(packet)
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
    upload=null
    imports.fail('The simulation stopped during the import.')
    api.error('The simulation stopped. Reload this TV tab to reopen the room.')
  }
  const params=new URLSearchParams(location.search)
  send('start',{info:room,scenario:params.get('mission'),initial:location.search.slice(0,2048),saved,
    ...(api.handheld&&{handheld:true,settings:{quality:'high',resolution:'native',frameLimit:'60',antialias:'on',musicVolume:0,...api.handheldSettings}})})

  function show() {
    if (last && !closed) api.publish({...last,tv:true,pairing,problem,loading,screens:screens.snapshot(),
      ...(fleetAccess&&{fleetAccessCodes:fleetAccess})})
  }
  function availability(client) {
    const invitedShip=last.fleet?.ships.find(ship=>ship.joinCode===client.code)
    const roles = last.crew.filter(member=>!invitedShip||member.shipId===invitedShip.id).map(member=>member.role)
    const fleet=fleetOffer(last.fleet,last.crew,client.code,last.scenarios.find(mission=>mission.id===last.selected)?.title)
    const key = JSON.stringify([roles,fleet])
    if (client.occupancy === key) return
    client.occupancy = key
    client.send({kind:'available',roles,...(fleet&&{fleet})})
  }
  function transmit(client) {
    if (!client.ready || !client.seat || congested(client.link)) return
    if(client.castReplies?.length) {
      const {seatId,payload}=client.castReplies[0]
      if(!authorizedCast(client)||client.seat!==seatId)client.castReplies.length=0
      else if(payload.length>256000) {
        client.castReplies.shift()
        client.send({kind:'error',message:'This character page is too large. Try a narrower search.'})
      } else {
        // Requested character pages share the relay allowance with snapshots.
        // Hold this seat's next frame briefly until the private page can fit.
        if(!client.link.direct&&(!relayBudget.ready(client.link,relayCount())||!relayBudget.take(client.link,payload,true)))return
        if(!write(client.link,payload))return
        client.castReplies.shift()
        return
      }
    }
    const frames=framesFor(client)
    if (!frames || client.stream===frames && client.revision===frames.revision) return
    const full=client.stream!==frames || !client.revision
    if(!client.link.direct && !relayBudget.ready(client.link,relayCount()))return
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

  function openLink(inviteCode,roomStatus,resume,listen=hostLinks) {
    return listen(inviteCode,{
        status:roomStatus,
        connected(id,client) {
          client.code=inviteCode
          peers.set(id,client)
          // Only the local BroadcastChannel can select the host's cockpit.
          if (listen!==hostLinks && api.handheld) send('handheldPeer',id)
          availability(client)
        },
        allowLarge:(id,client,packet,length)=>imports.acceptsChunk(id,client,packet)||
          (length<=shipVoicePacketLimit&&!!client.seat&&packet.kind==='command'&&packet.action?.type==='shipVoice')||
          (length<=4096&&packet.kind==='command'&&packet.action?.type==='posting'&&authorizedCast(client)),
        message(id,client,packet) {
          if(imports.receive(id,client,packet))return
          if(screens.receive(id,client,packet))return
          if (packet.kind === 'command') {
            if (listen===hostLinks && deviceOnly(packet.action))
              return client.send({kind:'error',message:'Use the controls for your assigned station.'})
            client.deflate=packet.deflate===true
            if(packet.action?.type==='join'&&packet.action.code!==inviteCode)
              return client.send({kind:'error',message:'Check the room code on the TV.'})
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
        closed(id) { peers.delete(id);imports.disconnect(id);if (!closed && !screens.detach(id)) send('disconnect',id) },
      },resume)
  }

  function syncShipLinks() {
    if(offline||!supported())return
    const live=new Set(last.fleet?.ships.map(ship=>ship.joinCode)??[])
    if(last.fleet?.joinCode)live.add(last.fleet.joinCode)
    const seats=new Set(last.crew.map(member=>member.id))
    for (const [alias,link] of shipLinks) {
      for(const id of link.seats)if(!seats.has(id))link.seats.delete(id)
      if(live.has(alias)||link.seats.size||[...peers.values()].some(client=>client.code===alias&&client.projector?.device))continue
      shipLinks.delete(alias)
      link.connections?.stop()
    }
    for (const entry of savedShipLinks.values()) {
      if(entry.seats.some(id=>seats.has(id)))live.add(entry.code)
    }
    for(const alias of live) {
      if(!isCode(alias)||alias===code||shipLinks.has(alias))continue
      const restored=savedShipLinks.get(alias)
      const link={resume:keys?.(alias)??restored?.resume??nonce(),seats:new Set(restored?.seats.filter(id=>seats.has(id)))}
      shipLinks.set(alias,link)
      openLink(alias,()=>{},link.resume).then(connections=>{
        if(closed||shipLinks.get(alias)!==link)connections.stop()
        else link.connections=connections
      }).catch(()=>{ if(shipLinks.get(alias)===link)shipLinks.delete(alias) })
    }
    savedShipLinks.clear()
  }

  let generation = 0
  async function connect() {
    if (closed || !supported()) return
    const attempt = ++generation
    status('opening')
    links?.stop()
    try {
      const listen = offline ? (_code,handlers) => handheldHost(api.handheld,handlers) : hostLinks
      const next = await openLink(code,status,resumeKey,listen)
      if (closed || attempt !== generation) next.stop()
      else links = next
    } catch { status('failed') }
  }

  await ready
  // Remote directory retries must never drop the local player's controls.
  const local=api.mode==='host' ? await openLink(code,()=>{},null,
    (_code,handlers)=>handheldHost(api.handheld,handlers)) : null
  if (!offline) withQR(room).then(invite => {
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
    imports.check()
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
    imports.fail('The TV closed during the import.')
    upload?.reject(Error('The TV closed during the import.'))
    upload=null
    clearInterval(tick)
    clearInterval(safety)
    screens.close()
    worker.terminate()
    local?.stop()
    links?.stop()
    for(const link of shipLinks.values())link.connections?.stop()
    shipLinks.clear()
    api.silence()
  }
  addEventListener('pagehide',() => { save(); stop() },{once:true})

  let previousMouth = -Infinity
  return {
    sound:show,
    async importScripts(scripts,onProgress) {
      if(imports.busy)throw Error('An import is already in progress.')
      onProgress?.(0)
      const id=await importOnWorker(scripts)
      onProgress?.(1)
      return id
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
      if (!api.handheld) location.replace('../')
    },
  }
}
