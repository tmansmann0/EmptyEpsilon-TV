import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {ScreenRegistry,metadata,stored} from './sim/screen-registry.js'
import {visualGame} from './sim/screen-scene.js'
import { classicBridge, classicObserverView, primaryClassicShip } from './sim/classic-crews.js'
import { classicVisibility } from './sim/classic-science.js'

export const MAX_SCREEN_CONNECTIONS=24

const credentials={
  pick:randomInt,
  token:()=>randomBytes(32).toString('hex'),
  id:randomUUID,
  key:token=>createHash('sha256').update(token).digest('hex'),
}

// These credentials live in their own save file: pairing changes should
// neither participate in nor commit an ongoing campaign recording.
export class ScreenHost extends ScreenRegistry {
  constructor(directory,invite,tls,changed) {
    const url=(tls?'https://':'http://')+(invite.address||'localhost')+'/screen'
    super({code:invite.code,url,changed,credentials})
    this.storageReady=true
    if (!directory || directory===':memory:') return
    this.file=join(directory,'screens.json')
    try {
      mkdirSync(directory,{recursive:true,mode:0o700})
      let records
      try {records=JSON.parse(readFileSync(this.file,'utf8'))}
      catch (error) {if (error.code==='ENOENT') return;throw error}
      this.restore(records)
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
  sync(room) {
    if (![...this.devices.values()].some(device=>device.client)) return
    const {settings,status,selected,replay}=room
    const source=status==='lobby'?null:room.engine?.state
    const observer=source?.classic?primaryClassicShip(room.engine):null
    const pilot=source?.classic?classicObserverView(room.engine):source?.player
    const bridge=source?.classic?observer?classicBridge(room.engine,observer):source.classicWreck??{alert:'green'}:source
    const canSee=source?.classic?classicVisibility(room.engine,pilot):null
    const game=visualGame(source,pilot,bridge,room.engine?.projectiles,canSee)
    const state={settings:{quality:settings.quality,reduced:settings.reduced},status,selected,game}
    if (replay) state.replay={revision:replay.revision,hold:replay.cursor.frame.status==='paused'}
    for (const device of this.devices.values()) {
      if (!device.client) continue
      const {id,name,config,test,testAge}=metadata(device)
      device.client.send({type:'screenState',state:{...state,screen:{id,name,config,test,testAge}}})
    }
  }
}
