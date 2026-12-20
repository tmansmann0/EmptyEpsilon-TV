import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { screenConfig } from '../client/screens.js'
import { objectId, plain, SYSTEMS } from './sim/rules.js'

export const MAX_SCREEN_CONNECTIONS=24
const MAX_SCREENS=16
const letters='ABCDEFGHJKLMNPQRSTUVWXYZ'
const codePattern=/^[ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/
const tokenPattern=/^[0-9a-f]{64}$/
const testDuration={grid:300000,panels:300000,repaired:300000,alert:12000,damage:21000,repair:10000,identify:8000}
const zoneNames=['port1','port2','port3','starboard1','starboard2','starboard3','aft1','aft2','forward1','forward2','forward3']
const hash=token=>createHash('sha256').update(token).digest('hex')
const size=value=>Number.isFinite(value)?Math.round(Math.max(0,Math.min(16384,value))):0
const nameOf=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f-\u009f]/g,'').trim().slice(0,40):''
const numbers=(object,fields)=>Object.fromEntries(fields.filter(key=>Number.isFinite(object?.[key])).map(key=>[key,object[key]]))
const strings=(object,fields)=>Object.fromEntries(fields.filter(key=>typeof object?.[key]==='string').map(key=>[key,object[key]]))
const endpoint=object=>({id:object.id,...numbers(object,['x','y'])})
const hasPosition=object=>objectId(object?.id) && Number.isFinite(object.x) && Number.isFinite(object.y)

// The auxiliary displays only need flight geometry and visual effects. Keep
// this allowlist independent of the crew snapshot, even for recorded games.
function visualGame(game) {
  if (!game) return null
  const p=game.player
  const systems=Object.fromEntries(SYSTEMS.map(system=>[system,numbers(p.systems?.[system],['power','health'])]))
  const objects=game.objects.filter(hasPosition).map(object=>({
    ...endpoint(object),...strings(object,['kind','model']),...numbers(object,['heading','hull','shields'])
  }))
  const events=game.events.filter(event=>['fire','impact','destroy'].includes(event.type) &&
    hasPosition(event.from) && hasPosition(event.to)).map(event=>({
    ...numbers(event,['id','time','heading','damage','absorbed','hullDamage','hull','shields','bearing']),
    ...strings(event,['type','weapon']),from:endpoint(event.from),to:endpoint(event.to)
  }))
  const damageZones=Object.fromEntries(zoneNames.filter(zone=>plain(game.damageZones?.[zone]))
    .map(zone=>{
      const source=game.damageZones[zone]
      const record=numbers(source,['damage','at','id','bearing','previous','seed','glassDamage','previousRadius','healingAt','healAmount'])
      if(Array.isArray(source.repairs))record.repairs=source.repairs.slice(-3).map(r=>numbers(r,['at','level','heat']))
      return [zone,record]
    }))
  const panelBanks={}
  for(const key of ['port','starboard','aft','forward',...zoneNames]){
    const bank=game.panelBanks?.[key]
    if(!Array.isArray(bank?.trips) || !bank.trips.length)continue
    panelBanks[key]={...numbers(bank,['damage']),trips:bank.trips.slice(0,3).map(t=>numbers(t,['at','id','openedAt','closedAt','heat']))}
  }
  return {...numbers(game,['time','alertSince']),alert:game.alert,player:{
    ...endpoint(p),...numbers(p,['heading','speed','throttle','impulse','hull','shields','energy','shieldChangedAt','shieldStrainAt','glassRepair']),
    warp:!!p.warp,shieldsUp:!!p.shieldsUp,systems
  },objects,events,damageZones,panelBanks}
}

function stored(device) {
  const {id,name,tokenHash,config}=device
  return {id,name,tokenHash,config}
}
function metadata(device) {
  const {id,name,config,test,started,width,height,client}=device
  return {id,name,config,test,testAge:test==='off'?0:(performance.now()-started)/1000,online:!!client,width,height}
}

// These credentials live in their own save file: pairing changes should
// neither participate in nor commit an ongoing campaign recording.
export class ScreenHost {
  constructor(directory,invite,tls,changed) {
    this.changed=changed
    this.inviteCode=invite.code
    this.url=(tls?'https://':'http://')+(invite.address||'localhost')+'/screen'
    this.clients=new Set()
    this.devices=new Map()
    this.storageReady=true
    if (!directory || directory===':memory:') return
    this.file=join(directory,'screens.json')
    try {
      mkdirSync(directory,{recursive:true,mode:0o700})
      let records
      try {records=JSON.parse(readFileSync(this.file,'utf8'))}
      catch (error) {if (error.code==='ENOENT') return;throw error}
      if (!Array.isArray(records) || records.length>MAX_SCREENS) throw Error('Invalid screens file')
      const tokens=new Set()
      for (const record of records) {
        if (!plain(record) || !objectId(record.id) || typeof record.tokenHash!=='string' || !tokenPattern.test(record.tokenHash) || !nameOf(record.name) ||
          this.devices.has(record.id) || tokens.has(record.tokenHash)) throw Error('Invalid saved screen')
        tokens.add(record.tokenHash)
        this.devices.set(record.id,{...stored(record),config:screenConfig(record.config),name:nameOf(record.name),
          client:null,width:0,height:0,test:'off',started:0})
      }
    } catch {
      this.devices.clear()
      this.storageReady=false
      this.warning='Unable to read saved screens. Check the save folder and restart the host.'
    }
  }
  persist(records) {
    if (!this.storageReady) return false
    if (!this.file) return true
    const temporary=this.file+'.'+randomUUID()+'.tmp'
    try {
      writeFileSync(temporary,JSON.stringify(records.map(stored)),{flag:'wx',mode:0o600})
      renameSync(temporary,this.file)
      this.warning=undefined
      return true
    } catch {
      this.warning='Unable to save screens. Check the save folder and free space.'
      try {rmSync(temporary,{force:true})} catch {}
      return false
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
      code=Array.from({length:4},()=>letters[randomInt(letters.length)]).join('')
    } while(code===this.inviteCode || [...this.clients].some(other=>other.code===code))
    client.device=null
    client.code=code
    client.send({type:'screenPending',code})
  }
  hello(client,a) {
    if (client.code || client.device) return
    client.width=size(a.width)
    client.height=size(a.height)
    const token=typeof a.token==='string' && tokenPattern.test(a.token)?hash(a.token):null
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
      },125).unref()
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
      const token=randomBytes(32).toString('hex')
      const device={id:randomUUID(),tokenHash:hash(token),name,config:screenConfig(plain(a.config)?a.config:{}),test:'off',started:0,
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
        },testDuration[a.test]).unref()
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
  snapshot() {
    return {url:this.url,pending:[...this.clients].filter(c=>c.code).map(({code,width,height})=>({code,width,height})),
      devices:[...this.devices.values()].map(metadata),warning:this.warning}
  }
  sync(room) {
    if (![...this.devices.values()].some(device=>device.client)) return
    const {settings,status,selected,replay}=room
    const game=status==='lobby'?null:visualGame(room.engine?.state)
    const state={settings:{quality:settings.quality,reduced:settings.reduced},status,selected,game}
    if (replay) state.replay={revision:replay.revision,hold:replay.cursor.frame.status==='paused'}
    for (const device of this.devices.values()) {
      if (!device.client) continue
      const {id,name,config,test,testAge}=metadata(device)
      device.client.send({type:'screenState',state:{...state,screen:{id,name,config,test,testAge}}})
    }
  }
  close() {
    clearTimeout(this.resizeTimer)
    for (const device of this.devices.values()) clearTimeout(device.timer)
    this.clients.clear()
    this.devices.clear()
  }
}
