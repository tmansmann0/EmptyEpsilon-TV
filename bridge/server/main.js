import http from 'node:http'
import {lanProtocol} from '../client/game-delta.js'
import {lanStreams} from './lan-stream.js'
import https from 'node:https'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { WebSocketServer, WebSocket } from 'ws'
import { serveOriginal } from './original-data.js'
import { acceptUpload } from './mission-library.js'
import { Room } from './room.js'
import { configuration, invitation, announce } from './lan.js'
import { MAX_SCREEN_CONNECTIONS } from './screen-host.js'
import { shipVoicePacketLimit } from './sim/ship-voice.js'
import { createLabSession, createLabVoice, labLocal } from './live-lab.js'

const root=resolve(import.meta.dirname,'..')
const maps={
  gif:'node_modules/modern-gif/dist',
  palette:'node_modules/modern-palette/dist',
  three:'node_modules/three/build'
}
const content={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.svg':'image/svg+xml',
  '.webmanifest':'application/manifest+json','.wgsl':'text/plain; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.gif':'image/gif','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.woff2':'font/woff2'}
const loopback=ip=>['127.0.0.1','::1','::ffff:127.0.0.1'].includes(ip)
async function serve(req,res) {
  const path=new URL(req.url,'http://localhost').pathname
  if (path==='/live-lab.html' && !labLocal(req)) return res.writeHead(404).end()
  if (path.startsWith('/classic/')) return serveOriginal(path,req,res)
  if (path==='/health') return res.writeHead(200,{'Content-Type':'text/plain'}).end('Ready')
  if (path==='/tv' && !loopback(req.socket.remoteAddress)) return res.writeHead(302,{Location:'/'}).end()
  if (path==='/favicon.ico') return res.writeHead(204).end()
  const parts=(path==='/screen'?'/screen.html':path.replace(/^\/(tv)?$/,'/index.html')).split('/').slice(1)
  if (parts.some(p=>!p || p.startsWith('.') || /[^A-Za-z0-9_.-]/.test(p))) throw Error('Invalid path')
  let base='client'
  if (['/legacy/catalog-data.js','/legacy/database-data.js','/legacy/metadata.js'].includes(path)) base='.'
  else if (path==='/three/addons/loaders/GLTFLoader.js'
    || path==='/three/addons/utils/BufferGeometryUtils.js'
    || path==='/three/addons/utils/SkeletonUtils.js') {
    parts.splice(0,2)
    base='node_modules/three/examples/jsm'
  }
  else if (path==='/three/fflate.module.js') {
    parts.shift()
    base='node_modules/three/examples/jsm/libs'
  }
  else if (Object.hasOwn(maps,parts[0])) base=maps[parts.shift()]
  else if (parts[0]==='fonts') {
    parts.shift()
    base='node_modules/@fontsource/'+(parts[0]?.startsWith('barlow-condensed')?'barlow-condensed':'barlow')+'/files'
  }
  const file=resolve(root,base,...parts)
  const mime=content[extname(file)]
  if (!mime || !(await stat(file)).isFile()) throw Error('Missing resource')
  res.writeHead(200,{'Content-Type':mime,'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
    'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; connect-src 'self' data: blob: ws: wss:",
    'Cache-Control':path.startsWith('/assets/') || path.startsWith('/fonts/')?'public, max-age=3600':'no-cache'})
  if (req.method==='HEAD') return res.end()
  createReadStream(file).on('error',()=>res.destroy()).pipe(res)
}

export async function host(config=configuration()) {
  let room
  const listener=(req,res)=>{
    if (req.url==='/api/live-lab/session') return void createLabSession(req,res,config)
    if (req.url==='/api/live-lab/voice') return void createLabVoice(req,res,config)
    if (req.url==='/import-lua') {
      if(!room)return res.writeHead(503).end()
      return void acceptUpload(req,res,room).catch(()=>res.writeHead(500).end())
    }
    void serve(req,res).catch(()=>res.writeHead(404).end())
  }
  const server=config.tls?https.createServer(config.tls,listener):http.createServer(listener)
  // Crowded bridge and projector frames repeat thousands of model and
  // subsystem names. Compress each large state independently, off the main
  // thread. Tokens, microphone packets and control messages stay separate.
  const perMessageDeflate={threshold:4096,zlibDeflateOptions:{level:1},serverNoContextTakeover:true,clientNoContextTakeover:true}
  const stationStream=lanStreams()
  const sockets=new WebSocketServer({noServer:true,maxPayload:840000,perMessageDeflate})
  const screens=new WebSocketServer({noServer:true,maxPayload:3000,perMessageDeflate})
  await new Promise((ok,no)=>server.once('error',no).listen(config.port,config.bind,ok))
  config.port=server.address().port
  room=new Room(config,await invitation(config))
  const withdraw=config.mdns?announce(config):null
  const allowed=new Set(['127.0.0.1','localhost','[::1]',config.ip,config.hostname,config.joinHost])
  const failures=new Map()
  server.on('upgrade',(req,socket,head)=>{
    const addr=req.socket.remoteAddress
    const host=req.headers.host?.toLowerCase()
    // The HTTP Origin omits standard ports, including for websocket upgrades.
    const originHost=host?.replace(config.tls?/:443$/:/:80$/,'')
    const displayOnly=req.url==='/screens'
    const channel=displayOnly?screens:sockets
    if (!['/crew','/display','/screens'].includes(req.url) || !allowed.has(host?.replace(/:\d+$/,'')) ||
        req.headers.origin!==(config.tls?'https://':'http://')+originHost ||
        (req.url==='/display' && !loopback(addr)) || channel.clients.size>=(displayOnly?MAX_SCREEN_CONNECTIONS:64)) return socket.destroy()
    channel.handleUpgrade(req,socket,head,ws=>{
      let last=Date.now(),budget=60,qrSent=false
      const encode=!displayOnly&&ws.protocol===lanProtocol?stationStream():JSON.stringify
      const client={
        tv:req.url==='/display', close:()=>ws.close(4000,'Session moved'),
        send:packet=>{
          if (ws.readyState!==WebSocket.OPEN || ws.bufferedAmount>=512000) return
          // A QR image never changes during the lifetime of this connection.
          // Exclude it from 8 Hz snapshots after its initial delivery.
          const room=packet.state?.room
          if (room?.qr && qrSent) {
            packet={...packet,state:{...packet.state,room:{...room,qr:undefined}}}
          } else if (room) qrSent=!!room.qr
          ws.send(encode(packet),{compress:packet.type==='state'||packet.type==='screenState'})
        },
        error:message=>client.send({type:'error',message})
      }
      ws.alive=true
      // Browser transports may pong automatically while the phone's page is
      // frozen. New crew clients also acknowledge a lightweight app-level
      // heartbeat, so an abandoned socket cannot block a station reclaim.
      let appHeartbeat=null
      if(req.url==='/crew')ws.crewHeartbeat=()=>{
        if(appHeartbeat===null)return true
        if(Date.now()-appHeartbeat>25000)return false
        client.send({type:'heartbeat'})
        return true
      }
      ws.on('pong',()=>{ws.alive=true})
      ws.on('close',()=>displayOnly?room.screens.detach(client):room.detach(client))
      ws.on('error',()=>ws.terminate())
      ws.on('message',(data,binary)=>{
        if (binary) {
          if (!displayOnly) room.inputAudio(client,data)
          return
        }
        const now=Date.now()
        budget=Math.min(60,budget+(now-last)*0.025)-1
        last=now
        if (budget<0) return
        let a
        try { a=JSON.parse(data.toString()) } catch { return }
        if(req.url==='/crew' && a?.type==='heartbeat') {appHeartbeat=now;return}
        if (displayOnly) {
          try {room.screens.receive(client,a)} catch {client.error('Unable to process that screen command.')}
          return
        }
        if (data.length>3000 && a?.type!=='dictate' && !(client.tv && a?.type==='hostDictation') &&
            !(a?.type==='shipVoice' && data.length<=shipVoicePacketLimit) &&
            !(a?.type==='posting' && data.length<=10000)) return
        if (a?.type==='join') {
          const attempts=failures.get(addr) || []
          const recent=attempts.filter(t=>now-t<30000)
          if (recent.length>=10) return client.error('Please wait 30 seconds before joining again.')
          if (a.code!==room.invite.code) failures.set(addr,[...recent,now])
        }
        room.receive(client,a).catch(()=>client.error('Unable to process that command.'))
      })
      if (displayOnly) room.screens.attach(client)
      else room.attach(client)
    })
  })
  const heartbeat=setInterval(()=>{
    for (const ws of [...sockets.clients,...screens.clients]) {
      if (!ws.alive || ws.crewHeartbeat?.()===false) ws.terminate()
      else { ws.alive=false; ws.ping() }
    }
  },10000)
  let last=performance.now()
  const clock=setInterval(()=>{
    const now=performance.now()
    room.tick(Math.min((now-last)/1000,0.5),now)
    last=now
  },125)
  const close=async()=>{
    clearInterval(heartbeat)
    clearInterval(clock)
    withdraw?.()
    await room.close()
    for (const ws of [...sockets.clients,...screens.clients]) ws.terminate()
    sockets.close()
    screens.close()
    server.closeAllConnections()
    await new Promise(done=>server.close(done))
  }
  return {room,server,close}
}

if (import.meta.url===pathToFileURL(process.argv[1]||'').href) {
  const {room,close}=await host()
  const {tls,port}=room.config
  console.log('TV      '+(tls?'https':'http')+'://localhost:'+port+'/tv')
  console.log('Lab     '+(tls?'https':'http')+'://localhost:'+port+'/live-lab.html')
  console.log('Crew    '+room.invite.url)
  const shutdown=()=>void close().then(()=>process.exit(0))
  process.once('SIGTERM',shutdown)
  process.once('SIGINT',shutdown)
}
