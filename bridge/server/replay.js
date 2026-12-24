import { Engine } from './engine.js'
import { restore } from './archive.js'
import { isAtlantis, releaseRadio, startRadio } from './atlantis-host.js'

function locate(room,missions,id,at) {
  const record=room.archive.session(id)
  if(!record)throw Error('Recording unavailable.')
  const position=Number.isFinite(at)?Math.max(0,Math.min(at,record.duration)):0
  const cursor=room.archive.read(id,position)
  const scenario=missions.find(m=>m.id===record.scenario)??(cursor.frame.legacy && room.library?.build(record.scenario,cursor.frame.legacy))
  if(!scenario)throw Error('Recording or scenario unavailable.')
  return {record,scenario,cursor}
}

function resumeDirector(room,frame) {
  const {declined,...values}=frame.director
  Object.assign(room.director,values,{declined:new Set(declined)})
  room.speechCount=frame.speechCount
  room.resetRadio(true,frame.handledRadio)
}

// Continues always start a new session. The old file remains a playable
// record of the original outcome, even when continuing from a past decision.
export function continueFrom(room,missions,id,at) {
  const {record,scenario,cursor}=locate(room,missions,id,at)
  if (cursor.frame.state.outcome) throw Error('Select an earlier point before the ending.')
  const engine=new Engine(scenario,{restoring:!!scenario.legacy})
  restore(engine,cursor.frame)
  if (scenario.legacy) {
    try {scenario.restore(engine,room.archive.missionInputs(id,cursor.frame.legacy))}
    catch(error) {scenario.dispose?.(engine);throw error}
  }
  engine.history=room.archive.history(id,cursor.at)
  room.stopAudio()
  room.replay?.leave()
  releaseRadio(room)
  room.selected=record.scenario
  room.engine=null
  room.configure(cursor.frame.settings)
  room.engine=engine
  room.director=room.createDirector()
  resumeDirector(room,cursor.frame)
  room.status='paused'
  if(isAtlantis(room))startRadio(room,!!cursor.frame.settings.ai,cursor.frame.settings)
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
    room.stopAudio()
    releaseRadio(room)
    this.before={...room.settings}
    room.gmChat.clear()
    room.selected=record.scenario
    room.engine=new Engine(scenario,{restoring:!!scenario.legacy})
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
    const {rigged,frame,camera='bridge',flightHud=false}=cursor.frame.settings
    Object.assign(room.settings,{ai:false,gm:false,gmChat:false,ships:false,duplex:false,wled:false,frame,rigged,camera,flightHud})
    room.sync()
  }
  resumeSound() {
    const {archive}=this.room
    this.startedAt=archive.now()
    for (const row of archive.activeMedia(this.record.id,this.cursor.at))
      this.emit(row,(this.cursor.at-row.at)/1000)
    this.soundAt=this.cursor.at
    this.scheduleSound()
  }
  pause() {
    // The operator can pause between state frames, after audio has played.
    // Keep the subframe position so resume starts on the next sample.
    const elapsed=Math.max(0,Math.min(125,this.room.archive.now()-this.startedAt))
    this.room.status='paused'
    this.seek(this.cursor.at+elapsed)
  }
  cancelSound() {
    clearTimeout(this.alarm)
    this.alarm=null
  }
  // A simulation frame is 125 ms, longer than a mic packet. Keep one
  // frame of audio on deck and wake only when something is due. The next
  // simulation tick catches up a late timer, without repeating a sample.
  scheduleSound() {
    const origin=this.cursor.at
    const started=performance.now()
    const rows=this.room.archive.media(this.record.id,this.soundAt,Math.min(origin+125,this.record.duration))
    let index=0
    const schedule=()=>{
      if (index>=rows.length) return
      const at=rows[index].at
      this.alarm=setTimeout(()=>{
        do this.emit(rows[index++])
        while (index<rows.length && rows[index].at===at)
        this.soundAt=at
        schedule()
      },Math.ceil(at-origin-(performance.now()-started))).unref()
    }
    schedule()
  }
  emit(row,offset=0) {
    const {room}=this
    const packet=room.archive.playback(row,offset)
    if (packet.type==='silence') return room.stopPlayback()
    if (packet.type==='pcm') packet.recorded=true
    // Play the mixed recording once on the TV. If the display is absent the
    // admin can still review a recording on the controller.
    const primary=[...room.clients].find(c=>c.tv) || room.adminSession()?.client
    room.playback=primary
    primary?.send(packet)
  }
  tick(dt,now) {
    const {room,record}=this
    if (room.status!=='running') return
    this.cancelSound()
    const prior=this.cursor.at
    // A seek or resume can happen midway through the host's frame.
    const elapsed=now===undefined ? dt*1000 : Math.min(dt*1000,Math.max(0,now-this.startedAt))
    this.startedAt=now??room.archive.now()
    const at=Math.min(record.duration,prior+elapsed)
    this.cursor=room.archive.read(record.id,at,this.cursor)
    this.update()
    if (at>this.soundAt) {
      for (const row of room.archive.media(record.id,this.soundAt,at)) this.emit(row)
      this.soundAt=at
    }
    if (at>=record.duration) {
      // Let the last buffers drain. A seek, stop or manual pause still
      // cancels immediately, without truncating the tail at natural EOF.
      room.status='paused'
      room.sync()
    } else this.scheduleSound()
  }
  leave() {
    this.cancelSound()
    const {room}=this
    Object.assign(room.settings,this.before)
    room.replay=null
    if(isAtlantis(room))startRadio(room,false)
  }
}
