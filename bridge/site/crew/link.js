import {invite, nonce, reader, write} from './protocol.js'
import {makePipe} from './pipe.js'
import {importFrameLimit} from './import-transfer.js'

export const supported = () => typeof WebSocket === 'function' && !!crypto.subtle && !!crypto.randomUUID
export const congested = link => link.buffered > 65536
const ttl = 18000
const idOK = id => Number.isSafeInteger(id) && id > 0

// The static build pins this endpoint and restricts connect-src to it.
// No room codes, names or bearer tokens appear in request URLs.
function directory(hello,deliver,ended) {
  const socket = new WebSocket(__RELAY_URL__)
  let stopped = false, last = Date.now(), online = false
  function send(packet) {
    if (stopped || socket.readyState !== WebSocket.OPEN || socket.bufferedAmount > 2*1024*1024) return false
    socket.send(JSON.stringify(packet))
    return true
  }
  function stop(reason) {
    if (stopped) return
    stopped = true
    clearInterval(pulse)
    socket.close()
    if (reason) ended(reason)
  }
  const pulse = setInterval(() => {
    if (Date.now()-last > (online ? ttl : 30000)) stop('timeout')
    else if (online) send(['ping'])
  },4000)
  socket.onopen = () => send(hello)
  socket.onclose = socket.onerror = () => stop('disconnected')
  socket.onmessage = event => {
    if (stopped) return
    try {
      const packet = JSON.parse(event.data)
      if (!Array.isArray(packet)) return stop('protocol')
      last = Date.now()
      if (packet[0] === 'error') return stop(packet[1] || 'failed')
      if (packet[0] === 'online' || packet[0] === 'seat') online = true
      if (packet[0] !== 'pong') deliver(packet)
    } catch { stop('protocol') }
  }
  return {send, stop}
}

export async function hostLinks(code,{status,connected,message,closed,allowLarge},resumeKey = nonce()) {
  const auth = await invite(code)
  const clients = new Map()
  let service, stopped = false, timer, retries = 0
  function start() {
    if (stopped) return
    const routes = new Map()
    const connection = service = directory(['host',auth.id,resumeKey],receive,disconnected)

    function receive([kind,target,body]) {
      if (kind === 'online') { retries = 0; status('open'); return }
      if (!idOK(target)) return
      if (kind === 'enter' && !routes.has(target)) {
        if (clients.size >= 20) return connection.send(['drop',target])
        accept(target)
      } else if (kind === 'exit') {
        const link = routes.get(target)
        routes.delete(target)
        if (link && !link.direct) link.drop()
      } else if (kind === 'from') routes.get(target)?.accept(body)
    }
    function accept(target) {
      const id = nonce()
      let budget = 40, previous = performance.now(), packetLength=0
      const receivePacket=reader(packet => {
        const length=packetLength
        packetLength=0
        const now = performance.now()
        budget = Math.min(40,budget+(now-previous)*.025)-1
        previous = now
        if (budget < 0) return link.drop()
        if (length>2048&&!allowLarge?.(id,client,packet,length))return link.drop()
        client.last = Date.now()
        if (packet.kind !== 'pong') message(id,client,packet)
      },()=>link.drop(),allowLarge?importFrameLimit:2048)
      const link = makePipe({
        auth,host:true,
        forward:raw => connection.send(['to',target,raw]),
        opened() {
          client.ready = true
          connected(id,client)
        },
        received(text) {
          if(typeof text==='string')packetLength+=text.length-1
          receivePacket(text)
        },
        closed() {
          if (routes.delete(target)) connection.send(['drop',target])
          clients.delete(id)
          if (client.ready) closed(id)
        },
      })
      const client = {
        link, last:Date.now(), ready:false, revision:0, seat:null,
        send:packet => write(link,JSON.stringify(packet)), drop:link.drop,
      }
      routes.set(target,link)
      clients.set(id,client)
    }
    function disconnected(reason) {
      for (const link of routes.values()) if (!link.direct) link.drop()
      routes.clear()
      if (stopped) return
      if (['replaced','taken','invalid'].includes(reason)) return status('failed',reason)
      status('retrying',reason)
      timer = setTimeout(start,Math.min(10000,700 * 2 ** Math.min(4,retries++)))
    }
  }
  start()
  const pulse = setInterval(() => {
    const now = Date.now()
    for (const client of clients.values()) {
      if (now-client.last > ttl) client.drop()
      else if (client.ready && !congested(client.link)) client.send({kind:'ping'})
    }
  },4000)
  return {
    clients,
    stop() {
      stopped = true
      clearTimeout(timer)
      clearInterval(pulse)
      service?.stop()
      for (const client of clients.values()) client.drop()
    },
  }
}

export async function joinLink(code,{connected,message,failed}) {
  const auth = await invite(code)
  let link, stopped = false, last = Date.now()
  const service = directory(['join',auth.id],([kind,id,body]) => {
    if (kind === 'seat' && idOK(id) && !link) {
      last = Date.now()
      link = makePipe({
        auth,host:false,
        forward:raw=>service.send(['to',0,raw]),
        opened() {
          // Direct rooms use the service for setup only. Existing data
          // channels keep working if the directory restarts mid-session.
          if (link.direct) service.stop()
          last = Date.now()
          connected(link.direct ? 'direct' : 'relay')
        },
        received:reader(packet => {
          last = Date.now()
          if (packet.kind === 'ping') send({kind:'pong'})
          else message(packet)
        },()=>fail('protocol')),
        closed:()=>fail('closed'),
      })
    } else if (kind === 'from' && id === 0) link?.accept(body)
  },fail)
  const pulse = setInterval(() => {
    if (link && Date.now()-last > ttl) fail('timeout')
  },2000)
  function stop() {
    if (stopped) return
    stopped = true
    clearInterval(pulse)
    link?.drop()
    service.stop()
  }
  function fail(reason) {
    if (stopped) return
    stop()
    failed(reason)
  }
  function send(packet) {
    return !stopped && write(link,JSON.stringify(packet))
  }
  return {stop,send,get lastReceived(){return last}}
}
