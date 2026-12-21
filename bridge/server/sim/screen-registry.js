import {screenConfig} from '../../client/screens.js'
import {objectId,plain} from './rules.js'

const MAX_SCREENS=16
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ'
const codePattern=/^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/
const tokenPattern=/^[0-9a-f]{64}$/
const testDuration={grid:300000,panels:300000,repaired:300000,alert:12000,damage:21000,repair:10000,identify:8000}
const size=value=>Number.isFinite(value)?Math.round(Math.max(0,Math.min(16384,value))):0
const nameOf=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f-\u009f]/g,'').trim().slice(0,40):''
export function stored(device) {
  const {id,name,tokenHash,config}=device
  return {id,name,tokenHash,config}
}
export function metadata(device) {
  const {id,name,config,test,started,width,height,client}=device
  return {id,name,config,test,testAge:test==='off'?0:(performance.now()-started)/1000,online:!!client,width,height}
}

// Pairing, dimensions, test timers and the editable layout are common to
// LAN and browser rooms. Each host supplies its own storage and token policy.
export class ScreenRegistry {
  constructor({code,url,changed,credentials}) {
    this.inviteCode=code
    this.url=url
    this.changed=changed
    this.credentials=credentials
    this.clients=new Set()
    this.devices=new Map()
  }
  restore(records) {
    if (!Array.isArray(records) || records.length>MAX_SCREENS) throw Error('Invalid screens file')
    const tokens=new Set()
    for (const record of records) {
      if (!plain(record) || !objectId(record.id) || typeof record.tokenHash!=='string' || !tokenPattern.test(record.tokenHash) || !nameOf(record.name) ||
        this.devices.has(record.id) || tokens.has(record.tokenHash)) throw Error('Invalid saved screen')
      tokens.add(record.tokenHash)
      this.devices.set(record.id,{...stored(record),config:screenConfig(record.config),name:nameOf(record.name),
        client:null,width:0,height:0,test:'off',started:0})
    }
  }
  attach(client) {
    this.clients.add(client)
  }
  detach(client) {
    if (!this.clients.delete(client)) return
    const {device,code}=client
    if (device?.client===client) {
      device.client=null
      this.changed()
    } else if (code) this.changed()
  }
  pending(client) {
    let code
    do {
      code=Array.from({length:4},()=>letters[this.credentials.pick(letters.length)]).join('')
    } while(code===this.inviteCode || [...this.clients].some(other=>other.code===code))
    client.device=null
    client.code=code
    client.send({type:'screenPending',code})
  }
  hello(client,a) {
    if (client.code || client.device) return
    client.width=size(a.width)
    client.height=size(a.height)
    const token=typeof a.token==='string' && tokenPattern.test(a.token)?this.credentials.key(a.token):null
    const device=token && [...this.devices.values()].find(d=>d.tokenHash===token)
    if (device) {
      if (device.client) {
        const old=device.client
        old.device=null
        this.clients.delete(old)
        device.client=null
        old.close()
      }
      client.device=device
      device.client=client
      device.width=client.width
      device.height=client.height
    } else {
      if (typeof a.token==='string' && a.token) client.send({type:'screenToken',token:''})
      this.pending(client)
    }
    this.changed()
  }
  receive(client,a) {
    if (!this.clients.has(client)) return
    if (a?.type==='screenHello') return this.hello(client,a)
    if (a?.type==='screenSize') {
      if (!client.code && !client.device) return
      const width=size(a.width),height=size(a.height)
      if (width===client.width && height===client.height) return
      Object.assign(client,{width,height})
      if (client.device) Object.assign(client.device,{width,height})
      // A browser resize may emit a burst. Coalesce management snapshots
      // independently of the mission clock.
      if (!this.resizeTimer) this.resizeTimer=setTimeout(()=>{
        this.resizeTimer=null
        this.changed()
      },125)
      this.resizeTimer.unref?.()
      return
    }
    client.error('Screens are display-only.')
  }
  storageError(client) {
    client.error(this.warning)
    this.changed()
  }
  manage(client,a) {
    if (a.type==='screenPair') {
      const code=typeof a.code==='string'?a.code.trim().toUpperCase():''
      const screen=codePattern.test(code) && [...this.clients].find(c=>c.code===code)
      const name=nameOf(a.name)
      if (!screen) return client.error('Screen code is no longer available.')
      if (!name) return client.error('Enter a screen name.')
      if (this.devices.size>=MAX_SCREENS) return client.error('Screen limit reached.')
      const token=this.credentials.token()
      const device={id:this.credentials.id(),tokenHash:this.credentials.key(token),name,config:screenConfig(plain(a.config)?a.config:{}),test:'off',started:0,
        width:screen.width,height:screen.height,client:screen}
      if (!this.persist([...this.devices.values(),device])) return this.storageError(client)
      this.devices.set(device.id,device)
      screen.device=device
      delete screen.code
      screen.send({type:'screenToken',token})
    } else {
      const device=this.devices.get(a.id)
      if (!device) return client.error('Screen not found.')
      if (a.type==='screenUpdate') {
        const next={...device}
        if (a.name!==undefined) {
          next.name=nameOf(a.name)
          if (!next.name) return client.error('Enter a screen name.')
        }
        if (plain(a.config)) {
          const presetChanged=typeof a.config.preset==='string' && a.config.preset!==device.config.preset
          next.config=screenConfig(presetChanged?a.config:{...device.config,...a.config})
        }
        if (!this.persist([...this.devices.values()].map(d=>d===device?next:d))) return this.storageError(client)
        Object.assign(device,{name:next.name,config:next.config})
      } else if (a.type==='screenTest') {
        if (typeof a.test!=='string' || (a.test!=='off' && !Object.hasOwn(testDuration,a.test))) return client.error('Unknown screen test.')
        clearTimeout(device.timer)
        device.test=a.test
        device.started=performance.now()
        if (a.test!=='off') device.timer=setTimeout(()=>{
          device.test='off'
          device.started=0
          this.changed()
        },testDuration[a.test])
        device.timer?.unref?.()
      } else if (a.type==='screenRemove') {
        if (!this.persist([...this.devices.values()].filter(d=>d!==device))) return this.storageError(client)
        clearTimeout(device.timer)
        this.devices.delete(device.id)
        const screen=device.client
        if (screen) {
          screen.send({type:'screenToken',token:''})
          this.pending(screen)
        }
      }
    }
    this.changed()
  }
  endCalibration() {
    let changed=false
    for (const device of this.devices.values()) {
      if (device.test==='off') continue
      clearTimeout(device.timer)
      device.test='off'
      device.started=0
      changed=true
    }
    return changed
  }
  snapshot() {
    return {url:this.url,pending:[...this.clients].filter(c=>c.code).map(({code,width,height})=>({code,width,height})),
      devices:[...this.devices.values()].map(metadata),warning:this.warning}
  }
  close() {
    clearTimeout(this.resizeTimer)
    for (const device of this.devices.values()) clearTimeout(device.timer)
    this.clients.clear()
    this.devices.clear()
  }
}
