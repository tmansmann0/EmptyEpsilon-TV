// The TV makes the only offer. Both ends keep the encrypted WebSocket open
// during negotiation. If ICE is blocked the TV selects the fallback once,
// before any station command or snapshot can be sent on either path.
export const canDial = () => typeof RTCPeerConnection === 'function'

export function direct({host,signal,opened,data,failed}) {
  const peer = new RTCPeerConnection({
    iceServers:[{urls:'stun:stun.cloudflare.com:3478'},{urls:'stun:stun.l.google.com:19302'}],
  })
  let channel, stopped = false, active = false
  const candidates = []
  const fail = () => { if (!stopped) failed() }

  function ready() {
    if (stopped || active) return
    active = true
    opened(channel)
  }
  function attach(dc) {
    if (stopped || channel || dc.label !== 'eetv' || !dc.ordered) { dc.close(); return }
    channel = dc
    dc.onclose = dc.onerror = fail
    dc.onopen = () => {
      if (!host || stopped) return
      dc.send('ready')
      ready()
    }
    dc.onmessage = event => {
      if (stopped) return
      if (active) data(event.data)
      else if (!host && event.data === 'ready') ready()
      else fail()
    }
  }
  peer.onconnectionstatechange = () => {
    if (['failed','closed'].includes(peer.connectionState)) fail()
  }
  peer.onicecandidate = ({candidate}) => {
    if (!stopped && !active && candidate) signal(['ice',candidate.toJSON()])
  }
  if (host) attach(peer.createDataChannel('eetv',{ordered:true}))
  else peer.ondatachannel = ({channel}) => attach(channel)
  async function describe(description) {
    await peer.setLocalDescription(description)
    if (!stopped) signal(['description',peer.localDescription.toJSON()])
  }
  return {
    async offer() { await describe(await peer.createOffer()) },
    async receive([kind,value]) {
      if (stopped || active) return
      if (kind === 'description' && value.type === (host ? 'answer' : 'offer') && !peer.remoteDescription) {
        await peer.setRemoteDescription(value)
        if (!host) await describe(await peer.createAnswer())
        for (const ice of candidates) await peer.addIceCandidate(ice)
      } else if (kind === 'ice') {
        if (peer.remoteDescription) await peer.addIceCandidate(value)
        else if (candidates.length < 32) candidates.push(value)
      }
    },
    stop() {
      stopped = true
      channel?.close()
      peer.close()
    },
  }
}
