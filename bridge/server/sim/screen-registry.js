import {screenConfig} from '../../client/screens.js'
import {objectId,plain} from './rules.js'
import {shipInvite} from '../../client/fleet-invite.js'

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
  const {id,name,config,test,started,width,height,client,shipId,shipName}=device
  return {id,name,config,test,testAge:test==='off'?0:(performance.now()-started)/1000,online:!!client,width,height,
    ...(shipId && {shipId,shipName}),...(device.fleetCode&&{fleet:true})}
}

export const screenActions=new Set(['screenPair','screenUpdate','screenTest','screenRemove','screenShip'])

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
    this.ships=new Map()
  }
  setFleet(mission,ships) {
    let changed=this.mission!==mission
    if (changed) {
      this.mission=mission
      for (const device of this.devices.values()) {
        if (device.fleetCode)continue
        delete device.shipId
        delete device.shipName
      }
    }
    if (!changed) changed=ships.length!==this.ships.size || ships.some(s=>this.ships.get(s.id)!==s.name)
    if (changed) {
      this.ships=new Map(ships.map(s=>[s.id,s.name]))
      for (const device of this.devices.values())
        if (this.ships.has(device.shipId)) device.shipName=this.ships.get(device.shipId)
    }
    return changed
  }
  updateInvitations(fleet,room,title) {
    this.fleet=fleet
    this.fleetRoom=room
    this.fleetTitle=title
    for (const device of this.devices.values()) {
      if (!device.fleetCode || device.fleetCode===fleet?.joinCode)continue
      this.devices.delete(device.id)
      clearTimeout(device.timer)
      if (device.client) {
        device.client.device=null
        device.client.fleetExpired=true
        device.client.send({type:'fleetUnavailable'})
      }
    }
    for (const client of this.clients) {
      if (client.fleetCode && client.fleetCode!==fleet?.joinCode) {
        if (!client.device && !client.fleetExpired)client.send({type:'fleetUnavailable'})
        client.fleetExpired=true
      } else this.fleetOffer(client)
    }
  }
  fleetTaken(shipId) {
    return [...this.devices.values()].some(device=>device.fleetCode===this.fleet?.joinCode&&device.shipId===shipId&&device.client) ||
      [...this.clients].some(client=>client.fleetRequest?.shipId===shipId)
  }
  fleetOffer(client) {
    if (!client.fleetCode || client.device)return
    const fleet=this.fleet
    if (fleet?.joinCode!==client.fleetCode)return
    const offer={title:this.fleetTitle,ships:fleet.ships.map(ship=>({
      id:ship.id,name:ship.name,faction:ship.faction,template:ship.template,locked:ship.locked,
      unavailable:ship.id===fleet.hostShip?'Host display':this.fleetTaken(ship.id)?'Display connected':null,
    })),templates:fleet.spawnable.map(({id,label})=>({id,label})),factions:fleet.factions??[]}
    const key=JSON.stringify(offer)
    if (key===client.fleetOfferKey)return
    client.fleetOfferKey=key
    client.send({type:'fleetDisplayOffer',offer})
  }
  fleetCrewInvite(client) {
    const ship=this.fleet?.ships.find(ship=>ship.id===client.device?.shipId)
    if (ship)client.send({type:'fleetDisplayReady',name:ship.name,invite:shipInvite(this.fleetRoom,ship)})
  }
  requestFleetShip(client,a) {
    if (!client.fleetCode || !this.fleetCommand)return client.error('Enter a multiplayer code for this display.')
    if (client.device || client.fleetRequest)return client.error('This display already has a ship assignment.')
    if (this.fleet?.joinCode!==client.fleetCode)return client.send({type:'fleetUnavailable'})
    if (this.devices.size+[...this.clients].filter(c=>c.fleetRequest).length>=MAX_SCREENS)
      return client.error('Screen limit reached.')
    if (a.shipId && this.fleetTaken(a.shipId))return client.error('That ship already has a main screen.')
    const request=client.fleetRequest={shipId:a.shipId}
    this.fleetCommand({code:client.fleetCode,shipId:a.shipId,template:a.template,faction:a.faction,access:a.access},result=>{
      if(client.fleetRequest!==request)return
      delete client.fleetRequest
      if (!this.clients.has(client))return
      if (result.error)return client.error(result.error)
      if (this.fleet?.joinCode!==client.fleetCode)return client.send({type:'fleetUnavailable'})
      const ship=this.fleet.ships.find(ship=>ship.id===result.id)
      if (!ship || this.fleetTaken(ship.id))return client.error('That player ship is unavailable.')
      for (const device of this.devices.values())
        if (device.fleetCode===client.fleetCode&&device.shipId===ship.id&&!device.client)this.devices.delete(device.id)
      const token=this.credentials.token()
      const device={id:this.credentials.id(),name:ship.name,tokenHash:this.credentials.key(token),config:screenConfig({preset:'viewport'}),
        test:'off',started:0,width:client.width,height:client.height,client,shipId:ship.id,shipName:ship.name,fleetCode:client.fleetCode}
      this.devices.set(device.id,device)
      client.device=device
      client.send({type:'screenToken',token})
      this.fleetCrewInvite(client)
      this.changed()
      for (const peer of this.clients)this.fleetOffer(peer)
    })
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
    if (client.fleetCode)for (const peer of this.clients)this.fleetOffer(peer)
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
    if (client.code || client.device || client.fleetCode) return
    client.width=size(a.width)
    client.height=size(a.height)
    const token=typeof a.token==='string' && tokenPattern.test(a.token)?this.credentials.key(a.token):null
    if (a.fleetCode!==undefined) {
      if (!a.fleetCode || a.fleetCode!==this.fleet?.joinCode)return client.send({type:'fleetUnavailable'})
      client.fleetCode=a.fleetCode
    }
    const device=token && [...this.devices.values()].find(d=>d.tokenHash===token&&d.fleetCode===client.fleetCode)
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
      if (client.fleetCode)this.fleetCrewInvite(client)
    } else {
      if (typeof a.token==='string' && a.token) client.send({type:'screenToken',token:''})
      if (client.fleetCode)this.fleetOffer(client)
      else this.pending(client)
    }
    this.changed()
  }
  receive(client,a) {
    if (!this.clients.has(client)) return
    if (a?.type==='screenHello') return this.hello(client,a)
    if (a?.type==='screenFleet') return this.requestFleetShip(client,a)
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
      } else if (a.type==='screenShip') {
        if (device.fleetCode)return client.error('This main screen was assigned in the Multiplayer lobby.')
        if (a.shipId===null) {
          delete device.shipId
          delete device.shipName
        } else {
          if (!objectId(a.shipId) || !this.ships.has(a.shipId)) return client.error('Choose an available player ship.')
          device.shipId=a.shipId
          device.shipName=this.ships.get(a.shipId)
        }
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
          if (device.fleetCode) {
            screen.device=null
            screen.send({type:'fleetUnavailable'})
          } else this.pending(screen)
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
      devices:[...this.devices.values()].map(metadata),ships:[...this.ships].map(([id,name])=>({id,name})),warning:this.warning}
  }
  close() {
    clearTimeout(this.resizeTimer)
    for (const device of this.devices.values()) clearTimeout(device.timer)
    this.clients.clear()
    this.devices.clear()
  }
}
