// The relay counts both legs of each sealed WebSocket message against its
// 800,000 bytes/s room allowance. Reserve capacity for commands, signaling,
// heartbeats and late joins. Never block the authoritative simulation or an
// independent direct connection when one relay link needs to catch up.
const rate=600000, burst=715000
const encoder=new TextEncoder()
export class RelayBudget {
  constructor(now=()=>performance.now()) {
    this.now=now
    this.time=now()
    this.tokens=burst
    this.reserveUntil=0
    this.shares=new WeakMap()
  }
  ready(link,count) {
    if(link.direct)return true
    const now=this.now()
    this.tokens=Math.min(burst,this.tokens+(now-this.time)*rate/1000)
    this.time=now
    const peer=this.shares.get(link)
    if(!peer)return true
    // Rebuild a spent burst even if all seats are drawing their entire
    // share. A second ship loss can require six new radar snapshots at once.
    const share=rate/Math.max(1,count)*(this.tokens<burst*.8 ? .9 : 1)
    peer.tokens=Math.min(share*.25,peer.tokens+(now-peer.time)*share/1000)
    peer.time=now
    return peer.tokens>=0 && this.tokens>=1000
  }
  take(link,text,initial=false) {
    if(link.direct)return true
    const cost=Math.ceil(encoder.encode(text).byteLength*8/3)+140*Math.ceil(text.length/3999)
    if(this.tokens<cost) {
      // Small updates from the first seats in iteration order can otherwise
      // starve the last seat indefinitely. Give a boarding snapshot time
      // to fit, then retry. Pose, status and control traffic still flows.
      if(initial)this.reserveUntil=this.time+Math.min(300,(cost-this.tokens)*1000/rate+100)
      return false
    }
    if(!initial && cost>2048 && this.time<this.reserveUntil)return false
    this.tokens-=cost
    const peer=this.shares.get(link)??{time:this.now(),tokens:0}
    // Boarding another ship needs a full frame. Charge the entire packet to
    // the room, but do not stall this helm for the next second repaying its
    // personal share. Allow this only once per link per five seconds.
    if(initial && (peer.boarded==null||peer.time-peer.boarded>=5000)) {
      peer.boarded=peer.time
      peer.tokens=Math.min(peer.tokens,0)
    } else peer.tokens-=cost
    this.shares.set(link,peer)
    return true
  }
}
