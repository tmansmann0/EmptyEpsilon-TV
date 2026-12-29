import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import {ScreenRegistry,metadata,stored} from './sim/screen-registry.js'
import {displayScene,displayShips} from './sim/screen-scene.js'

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
      writeFileSync(temporary,JSON.stringify(records.filter(device=>!device.fleetCode).map(stored)),{flag:'wx',mode:0o600})
      renameSync(temporary,this.file)
      this.warning=undefined
      return true
    } catch {
      this.warning='Unable to save screens. Check the save folder and free space.'
      try {rmSync(temporary,{force:true})} catch {}
      return false
    }
  }
  updateFleet(room,fleet,title) {
    this.updateInvitations(fleet,room.invite,title)
    const mission=room.replay?null:room.engine
    this.setFleet(mission,displayShips(mission))
  }
  sync(room) {
    if (![...this.devices.values()].some(device=>device.client)) return
    const {settings,status,selected,replay}=room
    const source=status==='lobby'?null:room.engine
    const scenes=new Map()
    const state={settings:{quality:settings.quality,reduced:settings.reduced},status,selected}
    if (replay) state.replay={revision:replay.revision,hold:replay.cursor.frame.status==='paused'}
    for (const device of this.devices.values()) {
      if (!device.client) continue
      const {id,name,config,test,testAge,shipId,shipName}=metadata(device)
      const key=shipId??null
      if (!scenes.has(key)) scenes.set(key,displayScene(source,key))
      device.client.send({type:'screenState',state:{...state,game:scenes.get(key),
        screen:{id,name,config,test,testAge,...(shipId&&{shipId,shipName})}}})
    }
  }
}
