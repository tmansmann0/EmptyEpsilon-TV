// WLED is optional and receives requests only at the configured LAN controller.
// Own the first segment while active; serialize writes so slow responses cannot
// reorder a damage flash, a scene change and restoration of the user's lights.
const scenes = {
  green:         {rgb:[18, 80, 110], fx:0, bri:90},
  yellow:        {rgb:[255, 112, 8], fx:0, bri:145},
  red:           {rgb:[255, 6, 0], fx:2, bri:185},
  'red-steady':  {rgb:[255, 6, 0], fx:0, bri:185},
  warp:          {rgb:[42, 135, 255], fx:28, bri:165},
  'warp-steady': {rgb:[42, 135, 255], fx:0, bri:165},
  hit:           {rgb:[255, 213, 136], fx:0, bri:205}
}
const RETRY_DELAY=15000
const FLASH_LENGTH=380
const FLASH_INTERVAL=1500
const UNKNOWN=Symbol('scene write not confirmed')

function captureState(state) {
  const segment=state?.seg?.[0]
  if (!segment || typeof state.on!=='boolean' || !Number.isFinite(state.bri) ||
      typeof segment.on!=='boolean' || (!Array.isArray(segment.col) || !segment.col.length) ||
      !['fx','sx','ix','pal'].every(key=>Number.isFinite(segment[key]))) {
    throw Error('WLED controller returned an incomplete state')
  }
  const {id,fx,col,sx,ix,pal,on:active}=segment
  return {on:state.on,bri:state.bri,seg:[{id:id??0,fx,col:structuredClone(col),sx,ix,pal,on:active}]}
}

export class Wled {
  constructor(url, warn, request=fetch) {
    this.warn=warn
    this.request=request
    this.retry=0
    this.hitUntil=0
    this.nextHit=0
    this.lastEvent=0
    this.wanted=null
    this.sent=null
    this.dirty=false
    if (url) {
      try {
        const controller=new URL('/json/state',url)
        if (!['http:','https:'].includes(controller.protocol) || controller.username || controller.password)
          throw Error('Invalid WLED address')
        this.url=controller
      } catch {
        // A malformed optional address must never stop the bridge.
        this.invalidAddress=true
      }
    }
  }
  update(game,enabled,now=Date.now(),reduced=false) {
    if (this.closing) return this.busy
    this.now=now
    if (this.invalidAddress && enabled && !this.warnedAddress) {
      this.warnedAddress=true
      this.warn('WLED unavailable. Check the controller address.')
    }

    if (game!==this.game) {
      this.game=game
      this.lastEvent=0
      this.hitUntil=0
      this.nextHit=0
    }
    const bridge=game?.classicMulticrew && game.classicPrimaryShip
      ? (game.classicPrimaryShip===game.player.id ? game.player : game.objects.find(o=>o.id===game.classicPrimaryShip))
      : game?.player
    const shipId=bridge?.id??'player'
    if (this.shipId!==shipId) {
      this.shipId=shipId
      this.hitUntil=0
    }
    let hit=false
    for (const event of game?.events || []) {
      if (!Number.isFinite(event.id) || event.id<=this.lastEvent) continue
      this.lastEvent=event.id
      if (event.type==='impact' && event.to?.id===shipId && event.damage>0) hit=true
    }
    let next=null
    if (this.url && enabled && game && !game.outcome) {
      if (reduced) {
        this.hitUntil=0
      } else if (hit && now>=this.nextHit) {
        this.hitUntil=now+FLASH_LENGTH
        this.nextHit=now+FLASH_INTERVAL
      }
      const requested=bridge?.classicStationState?.alert??game.alert
      const alert=['green','yellow','red'].includes(requested) ? requested : 'green'
      next=now<this.hitUntil ? 'hit' : bridge?.warp ? 'warp' : alert
      if (reduced && ['red','warp'].includes(next)) next+='-steady'
    } else {
      // Keep observing event IDs while disabled, so enabling lights mid-mission
      // cannot replay a flash from an impact that already passed.
      this.hitUntil=0
      this.nextHit=0
    }
    if (next===null && this.wanted!==null && this.dirty) this.retry=0
    this.wanted=next
    if (this.busy || !this.needsWrite() || now<this.retry) return this.busy
    this.busy=this.write().catch(()=>{
      this.retry=this.now+RETRY_DELAY
      this.warn('WLED unavailable. Check the controller address.')
    }).finally(()=>{this.busy=null})
    return this.busy
  }
  needsWrite() {
    return this.wanted===null ? this.dirty : this.sent!==this.wanted
  }
  async http(body) {
    const response=await this.request(this.url,{
      signal:AbortSignal.timeout(1300),redirect:'error',
      ...(body && {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    })
    if (!response.ok) throw Error('WLED failed')
    if (body && response.status===204) return
    const result=await response.json()
    if (result?.success===false || result?.error) throw Error('WLED rejected the state')
    return result
  }
  async restore() {
    if (!this.dirty) {
      this.original=null
      this.sent=null
      return
    }
    await this.http({...this.original,tt:0})
    this.original=null
    this.dirty=false
    this.sent=null
  }
  async write() {
    while (this.needsWrite()) {
      if (this.wanted===null) {
        await this.restore()
        continue
      }
      if (!this.original) {
        this.original=captureState(await this.http())
        // The controller may have taken long enough for the game to disable
        // lights or change alerts. Only send the latest scene after the GET.
        if (this.wanted===null) {
          this.original=null
          this.sent=null
          return
        }
      }
      const next=this.wanted
      const {rgb,fx,bri}=scenes[next]
      // A timed-out POST may have been applied. Preserve the original snapshot
      // and treat the write as unconfirmed until the controller acknowledges it.
      this.dirty=true
      this.sent=UNKNOWN
      const col=this.original.seg[0].col.map((_color,index)=>index===0 ? rgb : [0,0,0])
      await this.http({on:true,bri,tt:next==='hit' ? 0 : 3,
        seg:[{id:this.original.seg[0].id,on:true,col,fx,sx:next==='warp' ? 190 : 60,ix:120,pal:0}]})
      this.sent=next
    }
  }
  async close() {
    this.closing=true
    this.wanted=null
    await this.busy
    if (this.dirty) {
      try { await this.restore() }
      catch { this.warn('WLED restore failed.') }
    }
  }
}
