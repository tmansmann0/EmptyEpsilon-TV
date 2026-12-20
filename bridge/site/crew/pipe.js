import {ephemeral} from './secure-link.js'
import {canDial, direct} from './direct.js'

// One reliable path per player. Never race game commands over both paths.
// The room service cannot supply a trusted identity or assign a station.
export function makePipe({auth,host,forward,opened,received,closed}) {
  let mode, stopped = false, channel, rtc, timeout, box, pending = 0
  let input = Promise.resolve(), output = Promise.resolve(), waiting = 0
  let phase = host ? 'response' : 'greeting'
  const local = ephemeral()
  const handshaking = setTimeout(drop,13000)
  const link = {
    get open() { return !!mode && !stopped },
    get direct() { return mode === 'direct' },
    get buffered() { return channel?.bufferedAmount || waiting },
    send(text) {
      if (!link.open) return false
      if (mode === 'relay') return queue(text)
      if (channel.readyState !== 'open') { drop(); return false }
      try { channel.send(text); return true }
      catch { drop(); return false }
    },
    accept(raw) {
      if (stopped || mode === 'direct') return
      if (typeof raw !== 'string' || raw.length > 16384 || ++pending > 96) return drop()
      input = input.then(async () => {
        if (!stopped && mode !== 'direct') await receive(raw)
        --pending
      }).catch(drop)
    },
    flush:()=>output,
    drop,
  }
  function drop() {
    if (stopped) return
    stopped = true
    clearTimeout(timeout)
    clearTimeout(handshaking)
    rtc?.stop()
    closed()
  }
  function rawSend(raw) {
    if (!stopped && mode !== 'direct' && !forward(raw)) drop()
  }
  function queue(text) {
    if (stopped || !box || mode === 'direct') return false
    if (waiting + text.length > 262144) { drop(); return false }
    waiting += text.length
    output = output.then(async () => {
      if (!stopped && mode !== 'direct') rawSend(await box.seal(text))
      waiting -= text.length
    }).catch(drop)
    return true
  }
  function signal(data) { return queue(JSON.stringify(data)) }
  function activate(path,dc) {
    if (mode || stopped) return
    mode = path
    channel = dc
    clearTimeout(timeout)
    clearTimeout(handshaking)
    if (path === 'relay') rtc?.stop()
    opened(link)
  }
  function fallback() {
    if (stopped || mode === 'relay') return
    if (mode === 'direct') return drop()
    if (!host) {
      rtc?.stop()
      return signal(['fallback'])
    }
    if (signal(['relay'])) activate('relay')
  }
  async function negotiate(info) {
    const [kind,available] = info
    if (mode) return
    if (!host && kind === 'relay') return activate('relay')
    if (host && kind === 'fallback') return fallback()
    try {
      if (host && kind === 'dial' && !rtc) {
        if (!available || !canDial()) return fallback()
        timeout = setTimeout(fallback,2600)
        rtc = direct({host,signal,opened:dc=>activate('direct',dc),data:received,failed:fallback})
        await rtc.offer()
      } else if (kind === 'ice' || kind === 'description') {
        if (!rtc && !host) rtc = direct({host,signal,opened:dc=>activate('direct',dc),data:received,failed:fallback})
        await rtc?.receive(info)
      }
    } catch { fallback() }
  }

  let remote
  if (host) local.then(key=>rawSend(JSON.stringify(['hello',key.pub]))).catch(drop)
  else local.catch(drop)
  async function receive(raw) {
    if (!box) {
      const [kind,value,proof] = JSON.parse(raw)
      const key = await local
      if (phase === 'greeting' && kind === 'hello' && typeof value === 'string' && value.length === 88) {
        remote = value
        phase = 'check'
        const signature = await auth.sign('guest',remote,key.pub)
        rawSend(JSON.stringify(['proof',key.pub,signature]))
      } else if (phase === 'response' && kind === 'proof' && typeof value === 'string' &&
                 value.length === 88 && await auth.verify(proof,'guest',key.pub,value)) {
        box = await key.agree(value,host)
        rawSend(JSON.stringify(['check',await auth.sign('host',key.pub,value)]))
      } else if (phase === 'check' && kind === 'check' && await auth.verify(value,'host',remote,key.pub)) {
        box = await key.agree(remote,host)
        signal(['dial',canDial()])
      } else drop()
      return
    }
    const plain = await box.open(raw)
    if (stopped) return
    if (plain.startsWith('[')) return negotiate(JSON.parse(plain))
    if (mode === 'relay') received(plain)
    else drop()
  }
  return link
}
