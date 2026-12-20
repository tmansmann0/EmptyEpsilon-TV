import { Engine } from './engine.js'
import { restore } from './archive.js'

function locate(room,missions,id,at) {
  const record=room.archive.session(id)
  const scenario=missions.find(m=>m.id===record?.scenario)
  if (!record || !scenario) throw Error('Recording or scenario unavailable.')
  const position=Number.isFinite(at)?Math.max(0,Math.min(at,record.duration)):0
  const cursor=room.archive.read(id,position)
  return {record,scenario,cursor}
}

function resumeDirector(room,frame) {
  const {declined,...values}=frame.director
  Object.assign(room.director,values,{declined:new Set(declined)})
  room.speechCount=frame.speechCount
  room.lastStrike=room.engine.state.hail?.impact?.id
  room.voiceLine=room.engine.state.hail?.lines.at(-1)
}

// Continues always start a new session. The old file remains a playable
// record of the original outcome, even when continuing from a past decision.
export function continueFrom(room,missions,id,at) {
  const {record,scenario,cursor}=locate(room,missions,id,at)
  if (cursor.frame.state.outcome) throw Error('Select an earlier point before the ending.')
  const engine=new Engine(scenario)
  restore(engine,cursor.frame)
  engine.history=room.archive.history(id,cursor.at)
  room.stopAudio()
  room.replay?.leave()
  room.selected=record.scenario
  room.engine=null
  room.configure(cursor.frame.settings)
  room.engine=engine
  room.director=room.createDirector()
  resumeDirector(room,cursor.frame)
  room.status='paused'
  room.gmChat.clear()
  room.archive.begin(room,{id,at:cursor.at})
  room.sync()
}

export class Replay {
  constructor(room,missions,id,at=0) {
    const {record,scenario,cursor}=locate(room,missions,id,at)
    this.room=room
    this.record=record
    this.cursor=cursor
    this.revision=0
    this.before={...room.settings}
    room.stopAudio()
    room.gmChat.clear()
    room.selected=record.scenario
    room.engine=new Engine(scenario)
    room.director=null
    room.replay=this
    room.status='running'
    this.seek(cursor.at)
  }
  get summary() {
    const {crew,vocalPose,status}=this.cursor.frame
    return {id:this.record.id,at:this.cursor.at,duration:this.record.duration,crew,revision:this.revision,
      hold:status==='paused',vocalPose:this.room.status==='paused' ? vocalPose : undefined}
  }
  seek(at) {
    if (!Number.isFinite(at)) return
    const {room,record}=this
    room.stopAudio()
    this.revision++
    this.cursor=room.archive.read(record.id,Math.max(0,Math.min(record.duration,at)),this.cursor)
    this.update()
    if (room.status==='running') this.resumeSound()
  }
  update() {
    const {room,cursor}=this
    restore(room.engine,cursor.frame)
    // Replay never opens a live microphone, runs AI, or controls room lights.
    const {rigged,frame}=cursor.frame.settings
    Object.assign(room.settings,{ai:false,gm:false,gmChat:false,ships:false,duplex:false,wled:false,frame,rigged})
    room.sync()
  }
  resumeSound() {
    const {archive}=this.room
    for (const row of archive.activeMedia(this.record.id,this.cursor.at))
      this.emit(row,(this.cursor.at-row.at)/1000)
  }
  emit(row,offset=0) {
    const {room}=this
    const packet=room.archive.playback(row,offset)
    if (packet.type==='silence') return room.stopPlayback()
    // Play the mixed recording once on the TV. If the display is absent the
    // admin can still review a recording on the controller.
    const primary=[...room.clients].find(c=>c.tv) || room.adminSession()?.client
    room.playback=primary
    primary?.send(packet)
  }
  tick(dt) {
    const {room,record}=this
    if (room.status!=='running') return
    const prior=this.cursor.at
    const at=Math.min(record.duration,prior+dt*1000)
    this.cursor=room.archive.read(record.id,at,this.cursor)
    this.update()
    for (const row of room.archive.media(record.id,prior,at)) this.emit(row)
    if (at>=record.duration) {
      // Let the last buffers drain. A seek, stop or manual pause still
      // cancels immediately, without truncating the tail at natural EOF.
      room.status='paused'
      room.sync()
    }
  }
  leave() {
    const {room}=this
    Object.assign(room.settings,this.before)
    room.replay=null
  }
}
