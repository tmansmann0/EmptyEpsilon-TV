import { networkInterfaces, homedir } from 'node:os'
import { join } from 'node:path'
import { randomInt } from 'node:crypto'
import { readFileSync } from 'node:fs'
import mdns from 'multicast-dns'
import QRCode from 'qrcode'

// A desktop often lists Hyper-V, containers or a VPN before its Wi-Fi
// adapter. Prefer the physical LAN for the TV code, retaining LAN_IP and
// the first virtual address as options for intentionally tunneled rooms.
const virtualAdapter = /^(?:utun|tun|tap|docker|veth|br-|tailscale|wg|vmnet|vboxnet|vpn|zerotier|hamachi|awdl|llw)|virtualbox|vmware|wireguard|openvpn|loopback|host.only|wi-fi direct/i
export function configuration(env = process.env, interfaces = networkInterfaces()) {
  const addresses = Object.entries(interfaces).flatMap(([iface, entries]) =>
    (entries || []).filter(a => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
      .map(({ address }) => ({ iface, address })))
  const local = addresses.find(a => !virtualAdapter.test(a.iface))
  const ip = env.LAN_IP || local?.address || addresses[0]?.address || '127.0.0.1'
  const name = (env.LAN_NAME || 'epsilon').toLowerCase()
  if (!/^[a-z0-9-]{1,63}$/i.test(name)) throw new Error('Invalid LAN_NAME')
  if (!!env.TLS_CERT !== !!env.TLS_KEY) throw new Error('Set both TLS_CERT and TLS_KEY to enable HTTPS.')
  const tls = env.TLS_CERT && env.TLS_KEY
    ? { cert: readFileSync(env.TLS_CERT), key: readFileSync(env.TLS_KEY) } : null
  const port = Number(env.PORT || 8080)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.')
  const hostname = name + '.local'
  const joinHost = (env.JOIN_HOST || ip).toLowerCase()
  const dataHome=join(env.XDG_DATA_HOME || join(env.HOME || homedir(),'.local','share'),'emptyepsilon-tv')
  if (!/^[a-z0-9.-]+$/.test(joinHost)) throw new Error('Set JOIN_HOST to just a DNS name or IPv4 address.')
  return {
    ip, port, hostname, tls, bind: env.BIND || '0.0.0.0', mdns: env.MDNS !== '0' && ip !== '127.0.0.1',
    saveDir:env.SAVE_DIR || join(dataHome,'recordings'),
    atlantisHome:env.ATLANTIS_HOME || join(dataHome,'atlantis'),
    atlantisCap:Math.max(1, Number(env.AGENT_TURNS) || 320),
    joinHost, wled: env.WLED_URL, key: env.OPENROUTER_API_KEY,
    liveKey: env.OPENAI_API_KEY, model: env.GM_MODEL || 'openai/gpt-6.2-sol',
    openAIModel:env.OPENAI_MODEL || 'gpt-6.2-sol',
    openAISpeech:env.OPENAI_SPEECH_MODEL || 'gpt-realtime-2.1-mini',
    openAITranscription:env.OPENAI_TRANSCRIPTION_MODEL || 'gpt-transcribe',
    routes:{provider:env.AI_PROVIDER,liveProvider:env.LIVE_PROVIDER,audioProvider:env.AUDIO_PROVIDER},
    decisionModels:{openai:env.OPENAI_DECISION_MODEL || 'gpt-6-luna',openrouter:env.DECISION_MODEL || 'liquid/d1.2'},
    liveModel: env.LIVE_MODEL || 'gpt-live-1.2', speechModel: env.SPEECH_MODEL || 'google/gemini-2.5-flash-tts',
    hailLiveModel:env.LUA_LIVE_MODEL || env.LIVE_MODEL || 'gpt-live-1.1',
    // Scripts may reference an alias. Only the host resolves it to a
    // project voice, never a URL, filename or arbitrary environment entry.
    actorVoices:Object.fromEntries(Object.entries(env)
      .filter(([key,value])=>/^HAIL_VOICE_[A-Z][A-Z0-9_]{0,39}$/.test(key)&&/^voice_[A-Za-z0-9_-]{1,120}$/.test(value))
      .map(([key,value])=>[key.slice('HAIL_VOICE_'.length).toLowerCase(),value])),
    transcriptionModel: env.TRANSCRIPTION_MODEL || 'openai/whisper-1',
    voices: { voss: env.LIVE_VOSS || 'vesper', nera: env.LIVE_NERA || 'willow', sela: env.LIVE_SELA || 'gleam',
      flint:'stone',reed:'cedar',kite:'verse',lake:'marin',vale:'sage',lark:'shimmer' },
    speechVoices: { voss: env.SPEECH_VOSS, nera: env.SPEECH_NERA, sela: env.SPEECH_SELA },
    interval: Math.max(30, Number(env.GM_INTERVAL) || 90),
    cap: Math.max(1, Number(env.AGENT_TURNS) || 80)
  }
}

export async function invitation({tls, joinHost, hostname, port, mdns}) {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const code = Array.from({length: 4}, () => letters[randomInt(letters.length)]).join('')
  const suffix = port === (tls ? 443 : 80) ? '' : ':' + port
  const address = joinHost + suffix
  const url = (tls ? 'https://' : 'http://') + address + '/?room=' + code
  const svg = await QRCode.toString(url, {type:'svg', margin:4, errorCorrectionLevel:'M'})
  return { code, url, address, local: mdns===false || tls ? address : hostname + suffix, qr: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') }
}

export function announce({ip, hostname}) {
  const dns = mdns({interface:ip})
  dns.on('error', () => console.warn('mDNS unavailable. Join using the IP address.'))
  const advertise = ttl => dns.respond({answers:[{name:hostname,type:'A',flush:true,ttl,data:ip}]})
  dns.on('query', packet => {
    if (packet.questions.some(q => ['ANY','A'].includes(q.type) && q.name.toLowerCase() === hostname.toLowerCase())) advertise(60)
  })
  dns.on('ready', () => advertise(60))
  return () => { advertise(0); dns.destroy() }
}
