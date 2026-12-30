import { defaultProjectionStyle, validProjectionStyle } from '../client/main-screen.js'
import { audioDefaults, configureAudio } from '../client/audio-settings.js'
import { crewRoleChangeError } from '../client/crew-settings.js'
import { graphicsDefaults, configureGraphics } from '../client/graphics-settings.js'
import { randomUUID } from 'node:crypto'
import { classicBridge } from './sim/classic-crews.js'
import { openRadios, primaryRadio, sameTranscript, speechParts } from './radio-lines.js'
import { boardShip, missionCommand, stationChangeError } from './sim/mission-commands.js'
import { InstalledLibrary } from './mission-library.js'
import { stationState, stationViews, streamId, syncCrews } from './sim/observations.js'
import { Engine } from './engine.js'
import { Archive } from './archive.js'
import { Replay, continueFrom } from './replay.js'
import { Director } from './agents.js'
import { GMChat } from './gm-chat.js'
import { Wled } from './wled.js'
import { ScreenHost } from './screen-host.js'
import { screenActions } from './sim/screen-registry.js'
import { ShipCalls } from './sim/ship-voice.js'
import { assignInvitedCrew,fleetAccessCodes,fleetLobby,joinFleet,prepareFleet,selectFleetDisplayShip,shipForInvite } from './sim/fleet-lobby.js'
import { fleetOffer,shipInvite } from '../client/fleet-invite.js'
import { LiveHail, speak, transcribe, hailVoiceConfig } from './voice.js'
import { defaultMission } from '../client/mission-catalog.js'
import tutorial from '../scenarios/tutorial.js'
import dawn from '../scenarios/dawn.js'
import { recordings } from '../scenarios/recordings.js'
import { distress, distressLine } from '../scenarios/impact.js'
import { specialVoices } from '../client/peoples/catalog.js'
import { voiceOptions } from '../client/npc.js'
import { callersEnabled, castingPage, configureCallers, createPosting } from './cast.js'
import { seatGraceMs, adminGraceMs } from '../client/seat-memory.js'

const missions = [tutorial,dawn]
const roles = ['captain','helm','weapons','engineering','science','comms']
const admin = ['start','pause','resume','lobby','select','settings','classicOption','classicMap','classicGM','classicChannel','classicGMClick','classicTransfer','classicSpawn','classicObserve',
  'prepareFleet','removeCrew']
const capabilities = ['gm','ships','duplex','voice','text']
const catalogue = missions.map(({id,title,duration,description,ai})=>({id,title,duration,description,
  ai:Object.fromEntries(capabilities.map(k=>[k,!!ai[k]]))}))
const providers = ['provider','audioProvider','liveProvider']
const voiceNames = ['voss','nera','sela']
const bank=new Map(Object.entries(recordings).flatMap(([voice,lines])=>Object.entries(lines)
  .map(([cue,text])=>[voice+'|'+text,'/assets/voice/'+voice+'-'+cue+'.mp3'])))
for (const v of [...voiceOptions,...specialVoices]) bank.set(v.id+'|'+v.greeting,v.sample)
for (const [speaker,variants] of Object.entries(distress)) for (const [blame,line] of Object.entries(variants))
  bank.set(speaker+'|'+line,'/assets/voice/'+speaker+'-'+blame+'.mp3')

export class Room {
  constructor(config,invite) {
    this.config=config
    this.invite=invite
    this.sessions=new Map()
    this.revokedSeats=new Map()
    this.seatClock=config.seatClock || (()=>Date.now())
    this.clients=new Set()
    const storageFailure=error=>{
      console.error('Recording stopped.',error.code,error.message)
      this.storageWarning='Recording stopped. Check the save folder and free space, then restart the host. Play can continue without a recording.'
      this.roomSource=null
      this.notify(this.storageWarning)
    }
    try {this.archive=new Archive(config.saveDir,config.saveClock,storageFailure)}
    catch (error) {
      if (!/^(ERR_SQLITE|SQLITE_|ENOSPC|EIO|EACCES|EROFS|ENOTDIR|EEXIST)/.test(error.code)) throw error
      this.archive=new Archive(':memory:',config.saveClock)
      this.archive.failed=true
      storageFailure(error)
    }
    this.library=new InstalledLibrary(this.archive.db)
    this.gmChat=new GMChat()
    this.tvInputs=[]
    this.speechQueue=[]
    this.radioLines=new Map()
    this.selected=defaultMission
    this.status='lobby'
    this.wled=new Wled(config.wled,text=>this.notify(text))
    const hasOpenAI=!!config.liveKey, hasOpenRouter=!!config.key
    const provider=hasOpenRouter?'openrouter':'openai'
    this.settings={ai:false,gm:false,gmChat:false,ships:false,duplex:false,voice:true,wled:false,frame:true,projectionStyle:defaultProjectionStyle,camera:'bridge',flightHud:false,rigged:true,tvMic:false,reduced:false,klaxon:true,lockCrewRoles:false,
      ...graphicsDefaults,...audioDefaults,hasOpenAI,hasOpenRouter,hasKey:hasOpenAI||hasOpenRouter,hasLiveKey:hasOpenAI||hasOpenRouter,
      hasWled:!!config.wled,model:config.model,liveModel:config.liveModel,hailLiveModel:config.hailLiveModel||'gpt-live-1.1',
      provider,audioProvider:provider,liveProvider:hasOpenAI?'openai':'openrouter'}
    this.configure(config.routes || {})
    this.screens=new ScreenHost(config.saveDir,invite,config.tls,()=>this.sync(null,true))
    this.screens.fleetCommand=(action,reply)=>{
      let result
      try {
        result=selectFleetDisplayShip(this.replay?null:this.engine,this.status==='lobby',action)
        if(result.id)this.sync()
      } catch {
        result={error:'The mission could not assign a ship to this display.'}
      }
      reply(result)
    }
    this.shipCalls=new ShipCalls((id,packet)=>{
      for (const member of this.sessions.values()) if (member.id===id) member.client?.send(packet)
    })
  }
  routes() {
    const {provider,liveProvider,audioProvider}=this.settings
    return {...this.config,provider,liveProvider,audioProvider,model:this.settings.model}
  }
  configure(patch) {
    if (!patch || typeof patch!=='object') return
    const s=this.settings
    const wasPrivateGM=s.gmChat && s.gm && s.ai
    if (s.voice && patch.voice===false && !this.live) this.stopPlayback()
    for (const key of ['ai','gm','gmChat','ships','voice','duplex','wled','frame','flightHud','rigged','reduced','klaxon','lockCrewRoles']) {
      if (typeof patch[key]==='boolean') s[key]=patch[key]
    }
    if (!s.hasKey) s.ai=false
    if (!s.hasWled) s.wled=false
    if (['bridge','chase'].includes(patch.camera)) s.camera=patch.camera
    configureGraphics(s,patch)
    if (validProjectionStyle(patch.projectionStyle)) s.projectionStyle=patch.projectionStyle
    configureAudio(s,patch)
    for (const k of providers) {
      if ((s.hasOpenAI && patch[k]==='openai') || (s.hasOpenRouter && patch[k]==='openrouter')) s[k]=patch[k]
    }
    s.model=s.provider==='openai'?this.config.openAIModel:this.config.model
    if (wasPrivateGM && (!s.gmChat || !s.gm || !s.ai)) {
      this.gmChat.cancel(this.engine?.state.time)
      this.director?.cancelPrivateGM()
    }
    if (this.engine && this.director && Object.keys(patch).some(k=>[...providers,'ai','gm','ships','duplex'].includes(k))) {
      this.gmChat.cancel(this.engine.state.time)
      this.stopAudio()
      this.director.cancel()
      const {remaining,declined}=this.director
      this.director=this.createDirector()
      Object.assign(this.director,{remaining,declined})
    }
  }
  createDirector() {
    configureCallers(this.engine,this.settings)
    const director=new Director(this.engine,this.routes(),this.settings,t=>this.notify(t))
    director.gmChatMemory=()=>this.adminSession()?.client ? this.gmChat.memory() : []
    return director
  }
  adminSession() {
    return [...this.sessions.values()].find(session=>!session.fleetGuest)
  }
  transferAdmin() {
    const next=[...this.sessions.values()].find(session=>session.client&&!session.fleetGuest)
    if(!next || next===this.adminSession())return false
    this.sessions=new Map([[next.token,next],...([...this.sessions].filter(([token])=>token!==next.token))])
    return true
  }
  expireSeats(publish=true) {
    const previous=this.adminSession(), now=this.seatClock()
    let changed=false
    for(const [token,{expiresAt}] of this.revokedSeats)if(now>=expiresAt)this.revokedSeats.delete(token)
    for(const [token,session] of this.sessions) {
      if(!session.client && now>=session.expiresAt) {
        this.sessions.delete(token)
        changed=true
      }
    }
    if(!this.sessions.has(previous?.token) || !previous.client && now>=previous.expiresAt-seatGraceMs+adminGraceMs)
      changed=this.transferAdmin() || changed
    if(changed && publish)this.sync()
  }
  joinedAdmin(client) {
    return !client.tv && !!client.member && client.member.client===client && client.member===this.adminSession()
  }
  privateGMAvailable(client,director=this.director) {
    return this.joinedAdmin(client) && this.status==='running' && director===this.director && !!director &&
      this.settings.gmChat && this.settings.ai && this.settings.gm && this.settings.hasKey && director.enabled('gm')
  }
  async privateGMMessage(client,text) {
    if (!this.joinedAdmin(client)) return client.error('Joined admin access required.')
    if (!this.privateGMAvailable(client)) return client.error('Enable AI, Game Master and GM chat during a supported mission.')
    const director=this.director
    const request=this.gmChat.submit({
      owner:client.member.id,text,director,current:()=>this.privateGMAvailable(client,director)
    })
    this.sync(client)
    const result=await request
    if (!result.ok && this.joinedAdmin(client)) client.error(result.error)
    if (this.joinedAdmin(client)) this.sync(client)
  }
  attach(client) {
    this.clients.add(client)
    this.sync(client)
  }
  detach(client) {
    this.clients.delete(client)
    if (client===this.playback) this.stopPlayback()
    if (client===this.roomSource) this.roomSource=null
    if (client===this.pendingDictation?.client) this.cancelDictation()
    if (client===this.tvMic) this.armTV(client,false)
    if (client===this.microphone) this.stopAudio()
    const session=client.member
    if (!session || session.client!==client) return
    if (session===this.adminSession()) {
      this.gmChat.cancel(this.engine?.state.time)
      this.director?.cancelPrivateGM()
    }
    session.client=null
    client.member=null
    session.expiresAt=this.seatClock()+seatGraceMs
    this.sync()
  }
  armTV(client,enabled,inputs=[]) {
    if (!client.tv || typeof enabled!=='boolean') return
    if (this.audioSource===this.tvMic && this.live) this.stopAudio()
    this.cancelDictation()
    this.tvMic=enabled?client:null
    this.tvInputs=enabled && Array.isArray(inputs)?inputs.filter(x=>typeof x==='string').slice(0,16).map(x=>x.slice(0,72)):[]
    this.settings.tvMic=enabled
    this.sync()
  }
  cancelDictation() {
    const job=this.pendingDictation
    if (!job) return
    this.pendingDictation=null
    clearTimeout(job.timeout)
    this.tvMic?.send({type:'tvCapture',active:false})
    job.client.send({type:'dictation',text:''})
  }
  // Mic streams are never broadcast live to other browsers. Room capture
  // is available only from a locally authorized display and stays local.
  inputAudio(client,data) {
    if (this.replay || this.status!=='running' || !Buffer.isBuffer(data)) return
    if (client.tv && client===this.roomSource && data.length===2401 && data[0]===1) {
      return this.archive.audio('room','pcm',data.subarray(1),'Bridge')
    }
    if (client!==this.audioSource || !this.live?.ready || !data.length || data.length>12000 || data.length%2) return
    this.archive.audio('crew','pcm',data,this.microphone?.member?.name||'Comms')
    this.live.input(data)
  }
  async dictation(client,data,channel,mirrored=false) {
    const director=this.director
    this.dictating=true
    this.nextDictation=Date.now()+8000
    try {
      if (typeof data!=='string' || data.length>800000) throw Error('Input too large.')
      const wav=Buffer.from(data,'base64')
      if (wav.length<46 || wav.length%2 || wav.toString('ascii',0,4)!=='RIFF' ||
          wav.toString('ascii',8,16)!=='WAVEfmt ' || wav.readUInt16LE(20)!==1 || wav.readUInt16LE(22)!==1 ||
          wav.readUInt32LE(24)!==24000 || wav.readUInt16LE(34)!==16 || wav.toString('ascii',36,40)!=='data' ||
          wav.readUInt32LE(40)!==wav.length-44) throw Error('Invalid audio')
      this.archive.dictation(wav.subarray(44),client.member.name,mirrored)
      const text=await (this.config.transcriber || transcribe)(this.routes(),data)
      if (director===this.director && this.status==='running' && primaryRadio(this.engine)?.session===channel.session &&
        this.primaryComms(client)) client.send({type:'dictation',text})
    } catch { client.error('Transcription failed. Check the voice service.') }
    finally { this.dictating=false }
  }
  leave(client) {
    if (client.member)this.removeMember(client.member,'left')
  }
  removeMember(member,reason) {
    const client=member.client, wasAdmin=member===this.adminSession()
    if (client && this.microphone===client) this.stopAudio()
    if (client && this.pendingDictation?.client===client) this.cancelDictation()
    if (wasAdmin) {
      this.gmChat.clear()
      this.director?.cancelPrivateGM()
    }
    this.sessions.delete(member.token)
    this.revokedSeats.set(member.token,{reason,expiresAt:this.seatClock()+seatGraceMs})
    if(this.revokedSeats.size>128)this.revokedSeats.delete(this.revokedSeats.keys().next().value)
    if (client) {
      client.member=null
      client.send({type:'token',token:'',reason})
      if(reason==='removed')client.error('The bridge admin removed your station.')
    }
    if(wasAdmin)this.transferAdmin()
  }
  buildMission() {
    const scenario=missions.find(m=>m.id===this.selected)??this.library.build(this.selected)
    return new Engine(scenario,{autoCast:callersEnabled(scenario,this.settings),multiCrew:!!scenario.legacy,
      crew:[...this.sessions.values()].map(m=>scenario.legacy?{id:m.id,role:m.role}:m.role)})
  }
  discardFleet() {
    if(this.status!=='lobby' || !this.engine)return
    this.engine.scenario.dispose?.(this.engine)
    this.engine=null
  }
  sync(only,screenChange=false) {
    if (this.gmChat.setOwner(this.adminSession()?.id || null)) this.director?.cancelPrivateGM()
    const admin=this.adminSession()
    const crew=[...this.sessions.values()].map(member=>{
      const {id,name,role,client}=member
      return {id,name,role,connected:!!client,admin:member===admin}
    })
    if(!this.replay) {
      syncCrews(this.engine,crew)
      if(this.engine?.state.classicMulticrew) {
        let i=0
        for(const member of this.sessions.values()) {
          const next=crew[i++]
          if(member.role===next.role)continue
          if(member.client&&this.microphone===member.client)this.stopAudio()
          if(member.client&&this.pendingDictation?.client===member.client)this.cancelDictation()
          member.role=next.role
        }
      }
    }
    if (this.archive.active && !only && !screenChange) this.archive.capture(this)
    this.shipCalls.prune(this.status==='running'&&!this.replay?this.engine:null)
    const game=this.status==='lobby'?null:this.engine?.snapshot(undefined,false,!!this.engine.state.classicMulticrew) || null
    const fleet=this.replay?null:fleetLobby(this.engine,this.status==='lobby',this.invite.code)
    const access=fleetAccessCodes(this.engine,fleet?.planning)
    const views=!this.replay && stationViews(this.engine,crew,game)
    const instruments=views?null:stationState(game)
    for(const view of [game,...Object.values(views||{})]) {
      if(view?.hail)view.hail.pending=!!(this.director?.pending||this.director?.hails?.busy(view.hail))
    }
    const common={...this.library.public(this.selected,catalogue,this.status==='lobby'),selected:this.selected,settings:this.settings,status:this.status,notice:''}
    // Scripts may register a character in a required helper after startup.
    if(this.engine?.story.hailCast||this.engine?.story.scriptChoices) {
      const mission=common.scenarios.find(m=>m.legacy&&m.id===this.selected)
      if(mission&&this.engine.story.hailCast)Object.assign(mission.ai,{actors:true,text:true,gm:true,voice:true,duplex:true})
      if(mission&&this.engine.story.scriptChoices)mission.ai.choices=true
    }
    this.screens.updateFleet(this,fleet,common.scenarios.find(entry=>entry.id===this.selected)?.title)
    const screens=this.screens.snapshot()
    for (const client of only?[only]:this.clients) {
      const managesScreens=client.tv || this.joinedAdmin(client)
      if (screenChange && !managesScreens) continue
      const me=crew.find(c=>c.id===client.member?.id) || null
      const admitted=!!me || client.tv
      const guest=client.member?.fleetGuest
      const guestCode=guest&&(fleet?.ships.find(ship=>ship.id===me?.shipId)?.joinCode??client.member.inviteCode)
      const room=guestCode?{...this.invite,code:guestCode,url:shipInvite(this.invite,{joinCode:guestCode})?.url??'',qr:''}:
        admitted ? this.invite : {code:'',url:'',address:'',local:'',qr:''}
      client.send({type:'state',state:{...common,room,me,tv:client.tv,
        crew:admitted ? crew : crew.map(()=>({})),game:client.tv ? game : admitted ? (views ? views[streamId(me)] : instruments) : null,
        fleet:admitted?fleet:null,
        ...(!admitted&&client.fleetLookup&&{fleetOffer:fleetOffer(fleet,crew,client.fleetLookup,
          common.scenarios.find(scenario=>scenario.id===this.selected)?.title)}),
        replay:admitted ? this.replay?.summary : undefined, recording:!!this.archive.active,
        storageWarning:this.storageWarning,
        roomMic:!!this.roomSource, callMic:!!this.pendingDictation || !!this.live?.ready,
        hostInputs:me?.role==='comms'?this.tvInputs:undefined,
        ...(managesScreens ? {screens,...(access&&{fleetAccessCodes:access})} : {}),
        ...(this.joinedAdmin(client) ? {gmChat:this.gmChat.snapshot()} : {})}})
    }
    if (!only) this.screens.sync(this)
  }
  notify(message) {
    for (const c of this.clients) if (c.tv || c.member) c.error(message)
  }
  admin(client,action) {
    if (!client.tv && !this.joinedAdmin(client)) return client.error('Admin access required.')
    if(action.type==='removeCrew') {
      const member=[...this.sessions.values()].find(seat=>seat.id===action.id)
      if(!member)return client.error('That station is no longer on the bridge.')
      if(member===client.member)return client.error('Use Leave crew to leave your own station.')
      this.removeMember(member,'removed')
      return this.sync()
    }
    if (this.replay) {
      if (action.type==='pause' && this.status==='running') return this.replay.pause()
      if (action.type==='resume') {
        if (this.status==='paused') {
          this.status='running'
          if (this.replay.cursor.at>=this.replay.record.duration) this.replay.seek(0)
          else this.replay.resumeSound()
        }
      }
      if (action.type==='settings') {
        const {volume,musicVolume,effectsVolume,missionVolume,reduced,klaxon}=action.patch||{}
        configureGraphics(this.settings,action.patch||{})
        this.configure({volume,musicVolume,effectsVolume,missionVolume,reduced,klaxon})
      }
      if (action.type!=='lobby') return this.sync()
      this.replay.leave()
    }
    switch (action.type) {
      case 'settings':
        this.configure(action.patch)
        if (['bridge','chase'].includes(action.patch?.camera)) this.engine?.useCameraPreference()
        break
      case 'classicOption':
        if (this.status!=='lobby' || action.id!==this.selected) return
        try {this.library.configure(this.selected,action.key,action.value)}
        catch(error) {return client.error(error.message)}
        this.discardFleet()
        break
      case 'prepareFleet':
        if(this.status!=='lobby'||!this.library.fleetRules(this.selected).enabled)
          return client.error('Select a mission that supports fleet setup.')
        try {this.engine??=prepareFleet(this.buildMission())}
        catch(error){return client.error(String(error.message).slice(0,500))}
        break
      case 'classicMap': case 'classicGM': case 'classicChannel': case 'classicGMClick': case 'classicSpawn': case 'classicObserve': case 'classicTransfer': {
        if(!['running','paused'].includes(this.status))return
        const message=missionCommand(this.engine,action)
        if(message)return client.error(message)
        if (this.status==='running') this.checkAudio()
        break
      }
      case 'select':
        if (this.status!=='lobby') return
        if(this.library.get(action.id)) {
          this.configure({ai:false,gm:false,gmChat:false,ships:false,duplex:false})
          if(action.id!==this.selected)this.discardFleet()
          this.selected=this.library.select(action.id,this.library.options.get(action.id))
          break
        }
        if (!missions.some(m=>m.id===action.id)) return
        if (action.mode==='assisted') {
          if (action.id!==dawn.id || !this.settings.hasKey) return client.error('Add an OpenAI or OpenRouter key to use AI-assisted play.')
          this.configure({ai:true,gm:true,ships:true})
        } else if (action.mode==='scripted') this.configure({ai:false})
        else if (action.mode!==undefined) return client.error('Select a valid mission mode.')
        if(action.id!==this.selected)this.discardFleet()
        this.selected=action.id
        break
      case 'start':
        if (this.status!=='lobby') return
        this.gmChat.clear()
        try {this.engine??=this.buildMission()}
        catch(error) {return client.error(String(error.message).slice(0,500))}
        this.director=this.createDirector()
        this.screens.endCalibration()
        this.status='running'
        this.resetRadio()
        this.speechCount=0
        this.archive.begin(this)
        this.checkAudio()
        break
      case 'pause':
        if (this.status==='running') {
          this.status='paused'
          this.gmChat.cancel(this.engine.state.time)
          this.director.cancel()
          this.stopAudio()
        }
        break
      case 'resume':
        if (this.status==='paused') this.status='running'
        if (this.engine?.state.classicScriptPaused) this.engine.state.classicScriptPaused=false
        break
      case 'lobby':
        this.gmChat.clear()
        this.stopAudio()
        this.archive.end(this)
        this.status='lobby'
        this.director?.cancel()
        this.library.saveStorage(this.engine,true)
        this.engine?.scenario.dispose?.(this.engine)
        this.engine=this.director=null
        break
    }
    this.sync()
  }
  async receive(client,a) {
    this.expireSeats()
    if (!a || typeof a.type!=='string') return
    if (a.type==='shipLog') {
      if (!client.tv && client.member?.client !== client) return client.error('Join the bridge first.')
      const page=this.engine?.readShipLog(a,client.tv || this.replay ? undefined : client.member.id)
      return page ? client.send(page) : client.error('That log is unavailable.')
    }
    if (screenActions.has(a.type)) {
      if (!client.tv && !this.joinedAdmin(client)) return client.error('Admin access required.')
      return this.screens.manage(client,a)
    }
    if (a.type==='shipVoice') {
      if (!client.member || client.member.client!==client)return client.error('Join a Comms station first.')
      const error=this.shipCalls.receive(this.status==='running'&&!this.replay?this.engine:null,client.member.id,a)
      if(error)client.error(error)
      return
    }
    if (a.type==='clipEnd') {
      if (client===this.playback && this.clip && a.playId===this.clip.playId) {
        this.clip=null
        const job=this.radioSpeech
        if (job?.playId===a.playId) {
          if (job.parts.length) void this.speakRadio(job)
          else this.radioSpeech=null
        }
      }
      return
    }
    if (['archive','journal','replay','seek','continue'].includes(a.type)) {
      if (!client.tv && !this.joinedAdmin(client)) return client.error('Admin access required.')
      if (a.type==='archive') return client.send({type:'archive',...this.archive.list(a.offset)})
      if (a.type==='journal') {
        if (!this.archive.session(a.id)) return client.error('Recording not found.')
        return client.send({type:'archive',id:a.id,journal:this.archive.journal(a.id,a.offset)})
      }
      if (a.type==='seek') return this.replay?.seek(a.at)
      if (this.status!=='lobby' && !(this.replay && a.type==='continue' && this.replay.record.id===a.id))
        return client.error('Return to the lobby to open a recording.')
      try {
        if (a.type==='continue') return continueFrom(this,missions,a.id,a.at)
        new Replay(this,missions,a.id,a.at)
      } catch (e) {
        client.error(e.message==='Select an earlier point before the ending.' ? e.message : 'Unable to open that checkpoint.')
      }
      return
    }
    if (a.type==='envelope') {
      if (client!==this.playback || this.status!=='running' || primaryRadio(this.engine)?.session!==a.session ||
          (!this.replay && !client.tv && !this.primaryComms(client)) ||
          !Number.isInteger(a.level) || a.level<0 || a.level>255) return
      const shape=this.settings.rigged && Array.isArray(a.shape) && a.shape.length===4 &&
        a.shape.every(v=>Number.isInteger(v) && v>=0 && v<=255) ? a.shape : undefined
      if (!this.replay) this.vocalPose=a.level ?
        {session:a.session,time:this.engine.state.time,level:a.level,shape} : null
      for (const other of this.clients) {
        if (client!==other && (other.tv || this.primaryComms(other)))
          other.send({type:'envelope',session:a.session,level:a.level,shape})
      }
      return
    }
    if (a.type==='armTV') return this.armTV(client,a.enabled,a.inputs)
    if (a.type==='roomMic' && client.tv) {
      if (a.enabled===true && this.archive.active && this.status==='running') this.roomSource=client
      else if (client===this.roomSource) this.roomSource=null
      return this.sync()
    }
    if (a.type==='hostDictation' && client===this.tvMic) {
      const job=this.pendingDictation
      if (!job || job.id!==a.id || this.status!=='running' || this.replay) return
      this.pendingDictation=null
      clearTimeout(job.timeout)
      const channel=primaryRadio(this.engine)
      if (!a.data || job.session!==channel?.session || !this.primaryComms(job.client))
        return job.client.error('Host microphone unavailable.')
      return this.dictation(job.client,a.data,channel,a.mirrored===true)
    }
    if (a.type==='cast' || a.type==='posting') {
      if (!client.tv && !this.joinedAdmin(client)) return client.error('Admin access required.')
      if (!['running','paused'].includes(this.status) || !this.engine || this.replay) return client.error('Start a live mission to assign a character.')
      if (a.type==='cast') {
        if (a.contactSearch!==undefined) return client.send({type:'cast',...castingPage(this.engine,a)})
        const page=this.engine.campaign?.roster(a.search,a.offset) || {roster:[],more:false}
        if (a.search!==undefined) return client.send({type:'cast',...page})
        return client.send({type:'cast',...castingPage(this.engine),...page})
      }
      const result=createPosting(this.engine,a)
      if (!result.ok) return client.error(result.error)
      client.send({type:'notice',message:result.name+' is now aboard '+this.engine.getObject(result.id).name+'.'})
      return this.sync()
    }
    if (a.type==='restore' && !client.tv && !client.member) {
      const session=this.sessions.get(a.token)
      if (session) {
        if (session.client && session.client!==client) {
          if(a.offlineOnly===true) {
            client.send({type:'token',token:'',reason:'occupied'})
            client.error('That station is already active in another tab.')
            return this.sync(client)
          }
          if (session===this.adminSession()) {
            this.gmChat.cancel(this.engine?.state.time)
            this.director?.cancelPrivateGM()
          }
          session.client.member=null
          if (this.microphone===session.client) this.stopAudio()
          session.client.close()
        }
        client.member=session
        session.client=client
        session.expiresAt=null
        this.expireSeats(false)
        client.send({type:'token',token:session.token})
        return this.sync()
      }
      const reason=this.revokedSeats.get(a.token)?.reason??'expired'
      client.send({type:'token',token:'',reason})
      client.error(reason==='removed'?'The bridge admin removed your station.':
        reason==='left'?'You left this station. Join the crew again.':'Your station reservation expired. Join the crew again.')
      return this.sync(client)
    }
    if (a.type==='fleetLookup' && !client.tv && !client.member) {
      client.fleetLookup=typeof a.code==='string' && a.code.length<=8 ? a.code : null
      return this.sync(client)
    }
    if (a.type==='join' && !client.tv && !client.member) {
      if (typeof a.name!=='string' || !a.name.trim() || !roles.includes(a.role)) return client.error('Choose a name and station.')
      if (this.sessions.size>=32) return client.error('Bridge full.')
      const engine=this.replay?null:this.engine
      const {ship,error}=a.fleet===true?joinFleet(engine,this.status==='lobby',a):shipForInvite(engine,a,this.invite.code)
      if(error)return client.error(error)
      const token=randomUUID()
      client.member={id:randomUUID(),token,name:a.name.trim().slice(0,20),role:a.role,client,expiresAt:null,
        fleetGuest:a.fleet===true||!!ship,inviteCode:a.code}
      this.sessions.set(token,client.member)
      if(ship)assignInvitedCrew(engine,ship,client.member)
      this.expireSeats(false)
      client.send({type:'token',token})
      return this.sync()
    }
    if ((a.type==='view' || a.type==='combatStyle') && this.status==='running' && this.engine && !this.replay &&
        (client.tv || this.joinedAdmin(client) && client.member.role!=='captain' && this.engine.onTVBridge(client.member.id))) {
      const result=this.engine.act('captain',a)
      if (!result.ok)return client.error(result.error)
      return this.sync()
    }
    if (admin.includes(a.type)) return this.admin(client,a)
    if (a.type==='gmChat') return this.privateGMMessage(client,a.text)
    if (!client.member) return client.error('Join the bridge first.')
    if (a.type==='leave') {
      this.leave(client)
      return this.sync()
    }
    if (a.type==='role' && roles.includes(a.role)) {
      const role=this.engine?.classicCrewSeat(client.member.id)?.role??client.member.role
      const locked=crewRoleChangeError(this,role,a.role)
      if(locked)return client.error(locked)
      if(a.position!==undefined && (this.replay || !this.engine?.state.classicMulticrew))
        return client.error('Choose a native console during a live mission.')
      if(!this.replay&&this.engine?.state.classicMulticrew) {
        const message=stationChangeError(this.engine,client.member.id,a.role,a.position)
        if(message)return client.error(message)
      }
      if (this.microphone===client) this.stopAudio()
      if (this.pendingDictation?.client===client) this.cancelDictation()
      client.member.role=a.role
      if (this.status==='running' && !this.replay) this.checkAudio()
      return this.sync()
    }
    if (this.replay) return client.error('This is a recording. Continue from this point to take command.')
    if (a.type==='classicBoard' && this.engine && ['lobby','running','paused'].includes(this.status)) {
      const message=boardShip(this.engine,client.member.id,a,this)
      if(message)return client.error(message)
      if (this.microphone===client) this.stopAudio()
      if (this.pendingDictation?.client===client) this.cancelDictation()
      client.member.role=this.engine.classicCrewSeat(client.member.id).role
      if (this.status==='running') this.checkAudio()
      return this.sync()
    }
    if (this.status!=='running') return client.error('Mission is not running.')
    const engine=this.engine, director=this.director
    const role=engine.state.classicMulticrew ? engine.classicCrewSeat(client.member.id)?.role : client.member.role
    const shipId=engine.state.classicMulticrew ? engine.classicCrewShip(client.member.id) : undefined
    if (shipId===null)return client.error('Choose a ship from the station menu.')
    if (role==='comms') {
      const channel=classicBridge(engine,shipId).hail
      if (channel?.ringing && ['liveStart','dictate','say','reply'].includes(a.type)) return client.error('Answer the hail first.')
      if (a.type==='liveStop') {
        if (this.microphone===client) this.stopAudio()
        return
      }
      if (a.type==='liveStart') {
        if (!channel || channel!==primaryRadio(engine) || !director.enabled('duplex') || this.live) return client.error('Live link is unavailable or already in use.')
        if(director.hails?.busy(channel))return client.error('Wait for the officer to finish replying.')
        director.hails?.startLive(channel)
        if (this.pendingDictation || (a.tvMic && !this.tvMic)) return client.error('Microphone unavailable. Start the link again.')
        this.microphone=client
        this.audioSource=a.tvMic ? this.tvMic : client
        delete channel.delivery
        this.stopPlayback()
        this.live=new LiveHail(director,{
          ready:()=>{
            if (this.audioSource===this.tvMic) this.tvMic.send({type:'tvCapture',active:true,input:a.input})
            client.send({type:'live',active:true})
          },
          audio:buffer=>this.play({type:'pcm',data:buffer.toString('base64')}),
          end:reason=>{
            if (this.audioSource===this.tvMic) this.tvMic.send({type:'tvCapture',active:false})
            this.live=this.microphone=this.audioSource=null
            client.send({type:'live',active:false})
            if (reason) client.error(reason)
          }
        },this.config.liveTransport)
        return
      }
      if (a.type==='dictate') {
        if (!channel || channel!==primaryRadio(engine) || !director.enabled('text') || this.dictating || this.live || this.pendingDictation || Date.now()<this.nextDictation) return client.error('Dictation is unavailable.')
        if (!a.tvMic) return this.dictation(client,a.data,channel)
        if (!this.tvMic) return client.error('The host microphone is unavailable.')
        const id=randomUUID()
        this.pendingDictation={client,id,session:channel.session,timeout:setTimeout(()=>this.cancelDictation(),10000)}
        this.tvMic.send({type:'tvDictate',input:a.input,id})
        return
      }
      if (a.type==='say') {
        if (!channel || !director.enabled('text',channel) || director.pending || director.hails?.busy(channel) ||
            typeof a.text!=='string'||!a.text.trim()) return client.error('No open AI channel.')
        const text=a.text.trim().slice(0,500)
        const live=this.live?.channel.session===channel.session?this.live:null
        const member=client.member
        const guard=()=>this.status==='running'&&this.director===director&&client.member===member&&
          member.client===client&&member.role==='comms'&&(!shipId||engine.classicCrewShip(member.id)===shipId)
        const answer=await director.converse(text,false,{channel,shipId,guard})
        if (live && this.live===live && answer?.text && !primaryRadio(engine)?.actorLine) live.written(text,answer.text)
        if(guard()){this.checkAudio();this.sync()}
        return
      }
      if (a.type==='hail' && engine.distance(a.id)<=100 && director.enabled('ships')) {
        if (this.dialing) return client.error('Waiting for a reply.')
        this.dialing=true
        try {
          client.send({type:'notice',message:'Hailing contact…'})
          if (!await director.accepts(a.id)) return client.error('Contact declined. See ship’s log or retry.')
          if (this.director!==director || this.status!=='running' || classicBridge(engine,shipId).hail!==channel || client.member?.role!==role) return
        } finally { this.dialing=false }
      }
    }
    engine.operator=client.member.name
    const result=engine.act(role,a,{shipId,seatId:client.member.id})
    engine.operator=null
    if (!result.ok) return client.error(result.error)
    if (role==='comms' && a.type==='reply' && this.primaryComms(client) && !primaryRadio(engine)?.autonomy)
      this.live?.scripted(primaryRadio(engine)?.lines.at(-1))
    this.checkAudio()
    this.sync()
  }
  stopAudio() {
    this.cancelDictation()
    this.replay?.cancelSound()
    if (this.replay) for (const client of this.clients) if (client.tv || client.member) client.send({type:'mixStop'})
    this.live?.close()
    this.stopPlayback()
  }
  stopPlayback() {
    if (this.playback) this.archive.packet({type:'silence'},undefined,this.playbackChannel)
    this.clip=null
    this.radioSpeech=null
    this.speechQueue.length=0
    this.vocalPose=null
    this.playback=null
    this.playbackChannel=null
    for (const c of this.clients) if (c.member || c.tv) c.send({type:'silence'})
  }
  primaryComms(client) {
    return client.member?.role==='comms' &&
      (this.replay || !this.engine?.state.classicMulticrew || this.engine.onTVBridge(client.member.id))
  }
  speakerDevice() {
    const screen=primaryRadio(this.engine)?.onScreen
    const tv=[...this.clients].find(c=>c.tv)
    return screen && tv || this.microphone || [...this.clients].find(c=>this.primaryComms(c)) || tv
  }
  expireSpeech(now) {
    while (this.speechQueue.length && this.speechQueue[0].end<=now) this.speechQueue.shift()
  }
  // Move the unplayed part to the new speaker without manufacturing a
  // second take or a false interruption in the recording.
  movePlayback() {
    const now=this.archive.clock()
    this.expireSpeech(now)
    const session=primaryRadio(this.engine)?.session
    if (!session || session!==(this.clip || this.speechQueue[0])?.session) return
    const next=this.speakerDevice()
    if (!next) return this.stopPlayback()
    if (next===this.playback) return
    this.playback?.send({type:'silence'})
    this.playback=next
    this.vocalPose=null
    if (this.clip) {
      const {packet,playId,at}=this.clip
      next.send({...packet,session,playId,offset:Math.max(0,(now-at)/1000)})
    }
    for (const {data,at} of this.speechQueue) {
      const offset=Math.max(0,Math.floor((now-at)*24))*2
      const tail=offset ? Buffer.from(data,'base64').subarray(offset).toString('base64') : data
      if (tail) next.send({type:'pcm',session,data:tail})
    }
  }
  play(packet) {
    const primary=this.speakerDevice()
    if (this.playback && this.playback!==primary) this.movePlayback()
    this.playback=primary
    const channel=primaryRadio(this.engine)
    const session=channel?.session
    this.playbackChannel=channel
    const now=this.archive.clock()
    let at=now
    if (packet.type==='pcm') {
      this.expireSpeech(now)
      // Match the browser's continuous Web Audio queue at 24 kHz mono
      // s16. Several provider messages can arrive in one network read.
      at=Math.max(now,this.speechQueue.at(-1)?.end??now)
      const end=at+Buffer.byteLength(packet.data,'base64')/48
      if (end-now>12000 || this.speechQueue.length>=1024) {
        this.stopPlayback()
        this.live?.close('Voice provider sent too much buffered audio. Reconnect to continue.')
        return
      }
      this.speechQueue.push({session,at,end,data:packet.data})
    } else this.speechQueue.length=0
    this.archive.packet(packet,at,channel)
    this.clip=packet.type==='clip' && session ? {session,packet,at,playId:randomUUID()}:null
    primary?.send({...packet,session,...(this.clip && {playId:this.clip.playId})})
  }
  resetRadio(restored=false,handled) {
    this.voiceSession=null
    this.lastStrike=null
    this.radioLines.clear()
    if (restored) {
      const channel=primaryRadio(this.engine)
      this.voiceSession=channel?.session
      this.lastStrike=channel?.impact?.id
      // Continuing from a checkpoint must not repeat dialogue already heard
      // in the recording, even if the TV later observes another player ship.
      for (const radio of openRadios(this.engine)) {
        if (handled ? handled.includes(radio.session) : !this.engine.scenario.legacy)
          this.radioLines.set(radio.session,{lines:radio.lines.slice(),handled:true})
      }
    }
  }
  canSpeakOnScreen(channel) {
    return !!(channel?.onScreen && !channel.ringing && !channel.dialing && !channel.classicChat &&
      (channel.npc || channel.automatic) && this.settings.ai && this.settings.hasKey && this.settings.voice)
  }
  currentSpeech(job) {
    const channel=primaryRadio(this.engine)
    return this.radioSpeech===job && job.director===this.director && this.status==='running' && !this.replay &&
      !this.live && this.settings.voice && this.settings.ai && this.settings.hasKey && channel?.session===job.session &&
      !channel.ringing && !channel.classicChat && sameTranscript(channel.lines,job.record.lines) &&
      (!job.screenOnly || this.canSpeakOnScreen(channel))
  }
  async speakRadio(job) {
    if (!this.currentSpeech(job) || this.speechCount>=this.config.cap) return
    const part=job.parts.shift()
    if (!part) return
    this.speechCount++
    try {
      const data=await (this.config.speaker || speak)(hailVoiceConfig(this.routes(),this.engine,primaryRadio(this.engine)),job.voice,part)
      if (!this.currentSpeech(job)) return
      this.play({type:'clip',url:'data:'+job.mime+';base64,'+data})
      job.playId=this.clip?.playId
    } catch {
      if (this.currentSpeech(job) && this.speechCount===1) this.notify('Voice generation unavailable. Captions remain on.')
    }
  }
  checkAudio() {
    const channel=primaryRadio(this.engine)
    if(channel?.actorLine&&!channel.ringing&&!this.replay)this.director?.hails?.update(this.live?.channel.session)
    if (this.pendingDictation && this.pendingDictation.session!==channel?.session) this.cancelDictation()
    if (this.live && this.live.channel.session!==channel?.session) this.stopAudio()
    if (!channel || channel.ringing) {
      if (this.voiceSession!=null || this.playback || this.live) this.stopAudio()
      this.voiceSession=null
      return
    }
    if (channel.session!==this.voiceSession) {
      if (this.voiceSession!=null) this.stopAudio()
      this.voiceSession=channel.session
      const sessions=new Set(openRadios(this.engine).map(radio=>radio.session))
      for (const key of this.radioLines.keys()) if (!sessions.has(key)) this.radioLines.delete(key)
    }
    const job=this.radioSpeech
    if (job?.screenOnly && !this.canSpeakOnScreen(channel)) this.stopPlayback()
    const hit=channel.impact
    this.live?.scene?.()
    if (hit && hit.id!==this.lastStrike) {
      this.lastStrike=hit.id
      if (!this.live && this.engine.state.time-hit.time<.5) {
        const reaction=distressLine(channel,hit)
        if (reaction && (channel.lastCry==null || hit.time-channel.lastCry>4)) {
          channel.lastCry=hit.time
          this.engine.addLine(channel.id,channel.name,reaction)
        }
      }
    }
    const line=channel.lines.at(-1)
    if (!line) return
    if(this.director?.hails?.jobs.get(channel.session)?.kind==='opening')return
    let record=this.radioLines.get(channel.session)
    if (!record || !sameTranscript(record.lines,channel.lines)) {
      if (!this.live && (record || this.playbackChannel?.session!==channel.session && this.playback)) this.stopPlayback()
      record={lines:channel.lines.slice(),handled:false}
      this.radioLines.set(channel.session,record)
      delete channel.delivery
      if (this.live && line.announcement) this.live.scripted(line)
    }
    if (record.handled) {
      this.movePlayback()
      return
    }
    const scenario=this.engine.scenario
    const screenOnly=!channel.autonomy && !!(scenario.legacy || channel.automatic || !channel.portrait && !channel.npc && !channel.voice)
    const player=this.engine.primaryClassicShip()
    if (this.live || channel.classicChat || line.speaker===player?.name?.trim() || line.speaker==='USS Epsilon' ||
        (!scenario.legacy && !scenario.ai?.voice)) {
      record.handled=true
      return
    }
    // Private Lua text and generated callers wait for the crew to put the
    // current inbound line on the main screen. A previously attempted
    // take stays handled through screen changes and primary-ship switches.
    if (screenOnly && !this.canSpeakOnScreen(channel)) return
    record.handled=true
    const voice=channel.voice ?? channel.npc?.voice
    const greeting=voice && voiceNames.includes(voice) && scenario.greetings?.[channel.id]
    const clip=channel.autonomy ? null : greeting && line.text===greeting ? '/assets/voice/'+voice+'.mp3' : bank.get(voice+'|'+line.text)
    const marks=clip && scenario.performances?.[clip.split('/').at(-1).slice(0,-4)]
    if (marks) channel.delivery={at:this.engine.state.time,marks}
    if (!this.settings.voice) return
    if (clip) {
      this.play({type:'clip',url:clip})
      if (screenOnly) this.radioSpeech={session:channel.session,screenOnly,parts:[],playId:this.clip?.playId}
    } else if (this.settings.ai && this.settings.hasKey && this.speechCount < this.config.cap) {
      const mime=this.settings.audioProvider==='openai'?'audio/wav':'audio/mpeg'
      this.radioSpeech={director:this.director,session:channel.session,screenOnly,record,voice,mime,parts:speechParts([line.text,line.aside].filter(Boolean).join(' '))}
      void this.speakRadio(this.radioSpeech)
    }
  }
  changeMission() {
    const prior=this.engine
    let next
    try {
      this.library.saveStorage(prior,true)
      const scenario=this.library.next(prior)
      const crew=[...this.sessions.values()].map(m=>({id:m.id,role:m.role,connected:!!m.client}))
      next=new Engine(scenario,{autoCast:callersEnabled(scenario,this.settings),multiCrew:true,crew})
    } catch(error) {
      prior.state.classicScriptError=String(error.message).slice(0,500)
      delete prior.state.classicNextScenario
      prior.setOutcome({title:'Mission change failed',success:false,text:prior.state.classicScriptError})
      return
    }
    this.gmChat.clear()
    this.director.cancel()
    this.stopAudio()
    const parent=this.archive.active && {id:this.archive.active,at:this.archive.clock()}
    this.archive.end(this,'completed')
    prior.scenario.dispose(prior)
    this.engine=next
    this.selected=this.library.select(next.scenario.id,next.scenario.legacySettings,next.state.classicRules)
    this.director=this.createDirector()
    this.resetRadio()
    this.speechCount=0
    this.archive.begin(this,parent)
  }
  tick(dt,now) {
    this.expireSeats()
    // Static outputs get an occasional refresh for backpressure recovery.
    // Edits and tests still sync immediately via the screen host.
    const clock=now??performance.now()
    if (this.status==='running') this.nextScreenRefresh=0
    else if (clock>=(this.nextScreenRefresh??0)) {
      this.nextScreenRefresh=clock+1000
      this.screens.sync(this)
    }
    if (this.replay) return this.replay.tick(dt,now)
    if (this.speechQueue.length) this.expireSpeech(this.archive.clock())
    if (this.status==='running') {
      // Lua shutdown only closes this game. The host and paired devices
      // stay available in the lobby, even for an untrusted import.
      if (this.engine.state.classicScriptShutdown) return this.admin({tv:true},{type:'lobby'})
      if (this.engine.state.classicNextScenario) this.changeMission()
      else this.engine.tick(dt)
      this.library.saveStorage(this.engine,!!this.engine.state.outcome)
      this.director.update(this.live?.channel.session)
      this.checkAudio()
      if (this.engine.state.outcome) {
        this.status='ended'
        this.gmChat.clear()
        this.director.cancel()
        this.stopAudio()
        this.archive.end(this)
      }
      this.sync()
    }
    this.wled.update(this.engine?.state,this.status==='running' && this.settings.wled,Date.now(),this.settings.reduced)
  }
  async close() {
    this.screens.close()
    this.gmChat.clear()
    this.director?.cancel()
    this.stopAudio()
    this.archive.end(this)
    if(!this.replay)this.library.saveStorage(this.engine,true)
    this.engine?.scenario.dispose?.(this.engine)
    this.archive.close()
    await this.wled.close()
  }
}
