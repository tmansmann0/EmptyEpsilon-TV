import { randomUUID } from 'node:crypto'
import { Engine } from './engine.js'
import { Director } from './agents.js'
import { GMChat } from './gm-chat.js'
import { Wled } from './wled.js'
import { LiveHail, speak, transcribe } from './voice.js'
import tutorial from '../scenarios/tutorial.js'
import dawn from '../scenarios/dawn.js'

const missions = [tutorial,dawn]
const roles = ['captain','helm','weapons','engineering','science','comms']
const admin = ['start','pause','resume','lobby','select','settings']
const capabilities = ['gm','ships','duplex','voice','text']
const catalogue = missions.map(({id,title,duration,description,ai})=>({id,title,duration,description,
  ai:Object.fromEntries(capabilities.map(k=>[k,!!ai[k]]))}))
const providers = ['provider','audioProvider','liveProvider']
const voiceNames = ['voss','nera','sela']

export class Room {
  constructor(config,invite) {
    this.config=config
    this.invite=invite
    this.sessions=new Map()
    this.clients=new Set()
    this.gmChat=new GMChat()
    this.selected=tutorial.id
    this.status='lobby'
    this.wled=new Wled(config.wled,text=>this.notify(text))
    const hasOpenAI=!!config.liveKey, hasOpenRouter=!!config.key
    const provider=hasOpenRouter?'openrouter':'openai'
    this.settings={ai:false,gm:false,gmChat:false,ships:false,duplex:false,voice:true,wled:false,frame:true,tvMic:false,reduced:false,klaxon:true,
      quality:'auto',volume:75,hasOpenAI,hasOpenRouter,hasKey:hasOpenAI||hasOpenRouter,hasLiveKey:hasOpenAI||hasOpenRouter,
      hasWled:!!config.wled,model:config.model,liveModel:config.liveModel,provider,audioProvider:provider,liveProvider:hasOpenAI?'openai':'openrouter'}
    this.configure(config.routes || {})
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
    for (const key of ['ai','gm','gmChat','ships','voice','duplex','wled','frame','reduced','klaxon']) {
      if (typeof patch[key]==='boolean') s[key]=patch[key]
    }
    if (!s.hasKey) s.ai=false
    if (!s.hasWled) s.wled=false
    if (['high','low','auto','fsr2'].includes(patch.quality)) s.quality=patch.quality
    if (Number.isFinite(patch.volume)) s.volume=Math.max(0,Math.min(100,Math.round(patch.volume)))
    for (const k of providers) {
      if ((s.hasOpenAI && patch[k]==='openai') || (s.hasOpenRouter && patch[k]==='openrouter')) s[k]=patch[k]
    }
    s.model=s.provider==='openai'?this.config.openAIModel:this.config.model
    if (wasPrivateGM && (!s.gmChat || !s.gm || !s.ai)) {
      this.gmChat.cancel(this.engine?.state.time)
      this.director?.cancelPrivateGM()
    }
    if (this.engine && Object.keys(patch).some(k=>[...providers,'ai','gm','ships','duplex'].includes(k))) {
      this.gmChat.cancel(this.engine.state.time)
      this.stopAudio()
      this.director.cancel()
      const {remaining,declined}=this.director
      this.director=this.createDirector()
      Object.assign(this.director,{remaining,declined})
    }
  }
  createDirector() {
    const director=new Director(this.engine,this.routes(),this.settings,t=>this.notify(t))
    director.gmChatMemory=()=>this.adminSession()?.client ? this.gmChat.memory() : []
    return director
  }
  adminSession() {
    return this.sessions.values().next().value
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
    if (client===this.tvMic) this.armTV(client,false)
    if (client===this.microphone) this.stopAudio()
    const session=client.member
    if (!session || session.client!==client) return
    if (session===this.adminSession()) {
      this.gmChat.cancel(this.engine?.state.time)
      this.director?.cancelPrivateGM()
    }
    session.client=null
    session.timeout=setTimeout(()=>{
      if (!session.client) {
        this.sessions.delete(session.token)
        this.sync()
      }
    },15000).unref()
  }
  armTV(client,enabled) {
    if (!client.tv || typeof enabled!=='boolean') return
    if (this.live) this.stopAudio()
    this.tvMic=enabled?client:null
    this.settings.tvMic=enabled
    this.sync()
  }
  leave(client) {
    if (this.microphone===client) this.stopAudio()
    if (client.member) {
      if (this.joinedAdmin(client)) {
        this.gmChat.clear()
        this.director?.cancelPrivateGM()
      }
      this.sessions.delete(client.member.token)
      client.member=null
      client.send({type:'token',token:''})
    }
  }
  sync(only) {
    if (this.gmChat.setOwner(this.adminSession()?.id || null)) this.director?.cancelPrivateGM()
    const crew=[...this.sessions.values()].map(({id,name,role},i)=>({id,name,role,admin:i===0}))
    const game=this.engine?.snapshot() || null
    if (game?.hail) game.hail.pending=!!this.director.pending
    const common={scenarios:catalogue,selected:this.selected,settings:this.settings,status:this.status,notice:''}
    for (const client of only?[only]:this.clients) {
      const me=crew.find(c=>c.id===client.member?.id) || null
      const admitted=!!me || client.tv
      const room=admitted ? this.invite : {code:'',url:'',address:'',local:'',qr:''}
      client.send({type:'state',state:{...common,room,me,tv:client.tv,
        crew:admitted ? crew : crew.map(()=>({})),game:admitted ? game : null,
        ...(this.joinedAdmin(client) ? {gmChat:this.gmChat.snapshot()} : {})}})
    }
  }
  notify(message) {
    for (const c of this.clients) if (c.tv || c.member) c.error(message)
  }
  admin(client,action) {
    if (!client.tv && (!client.member || client.member!==this.sessions.values().next().value)) return client.error('Admin access required.')
    switch (action.type) {
      case 'settings': this.configure(action.patch); break
      case 'select':
        if (this.status==='lobby' && missions.some(m=>m.id===action.id)) this.selected=action.id
        break
      case 'start':
        if (this.status!=='lobby') return
        this.gmChat.clear()
        this.engine=new Engine(missions.find(m=>m.id===this.selected))
        this.director=this.createDirector()
        this.status='running'
        this.voiceLine=null
        this.speechCount=0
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
      case 'resume': if (this.status==='paused') this.status='running'; break
      case 'lobby':
        this.gmChat.clear()
        this.status='lobby'
        this.stopAudio()
        this.director?.cancel()
        this.engine=this.director=null
        break
    }
    this.sync()
  }
  async receive(client,a) {
    if (!a || typeof a.type!=='string') return
    if (a.type==='envelope') {
      if (client!==this.playback || this.status!=='running' || this.engine?.state.hail?.session!==a.session ||
          !Number.isInteger(a.level) || a.level<0 || a.level>255) return
      for (const other of this.clients) {
        if (client!==other && (other.tv || other.member?.role==='comms'))
          other.send({type:'envelope',session:a.session,level:a.level})
      }
      return
    }
    if (a.type==='armTV') return this.armTV(client,a.enabled)
    if (a.type==='restore' && !client.tv && !client.member) {
      const session=this.sessions.get(a.token)
      if (session) {
        clearTimeout(session.timeout)
        if (session.client && session.client!==client) {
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
      }
      return this.sync(client)
    }
    if (a.type==='join' && !client.tv && !client.member) {
      if (a.code!==this.invite.code) return client.error('Check the four-letter code on the TV.')
      if (typeof a.name!=='string' || !a.name.trim() || !roles.includes(a.role)) return client.error('Choose a name and station.')
      if (this.sessions.size>=32) return client.error('Bridge full.')
      const token=randomUUID()
      client.member={id:randomUUID(),token,name:a.name.trim().slice(0,20),role:a.role,client}
      this.sessions.set(token,client.member)
      client.send({type:'token',token})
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
      if (this.microphone===client) this.stopAudio()
      client.member.role=a.role
      return this.sync()
    }
    if (this.status!=='running') return client.error('Mission is not running.')
    const engine=this.engine, role=client.member.role, director=this.director
    if (role==='comms') {
      const channel=engine.state.hail
      if (a.type==='liveStop') {
        if (this.microphone===client) this.stopAudio()
        return
      }
      if (a.type==='liveStart') {
        if (!channel || !director.enabled('duplex') || this.live) return client.error('Live link is unavailable or already in use.')
        if (!!a.tvMic!==!!this.tvMic) return client.error('Microphone changed. Start the link again.')
        this.microphone=client
        this.audioSource=this.tvMic || client
        this.stopPlayback()
        this.live=new LiveHail(director,{
          ready:()=>{
            this.tvMic?.send({type:'tvCapture',active:true})
            client.send({type:'live',active:true})
          },
          audio:buffer=>this.play({type:'pcm',data:buffer.toString('base64')}),
          end:reason=>{
            this.tvMic?.send({type:'tvCapture',active:false})
            this.live=this.microphone=this.audioSource=null
            client.send({type:'live',active:false})
            if (reason) client.error(reason)
          }
        })
        return
      }
      if (a.type==='dictate') {
        if (!channel || !director.enabled('text') || this.dictating || Date.now()<this.nextDictation) return client.error('Dictation is unavailable.')
        this.dictating=true
        this.nextDictation=Date.now()+8000
        try {
          const text=await transcribe(this.routes(),a.data)
          if (director===this.director && this.status==='running' && engine.state.hail?.session===channel.session &&
            client.member?.role==='comms') client.send({type:'dictation',text})
        } catch { client.error('Transcription failed. Check the voice service.') }
        finally { this.dictating=false }
        return
      }
      if (a.type==='say') {
        if (!channel || !director.enabled('text') || director.pending || !a.text?.trim?.()) return client.error('No open AI channel.')
        await director.converse(a.text.trim().slice(0,500))
        return
      }
      if (a.type==='hail' && engine.distance(a.id)<=100 && director.enabled('ships')) {
        if (this.dialing) return client.error('Waiting for a reply.')
        this.dialing=true
        try {
          client.send({type:'notice',message:'Hailing contact…'})
          if (!await director.accepts(a.id)) return client.error('Contact declined. See ship’s log or retry.')
          if (this.director!==director || this.status!=='running' || engine.state.hail!==channel || client.member?.role!==role) return
        } finally { this.dialing=false }
      }
    }
    const result=engine.act(role,a)
    if (!result.ok) return client.error(result.error)
    this.checkAudio()
    this.sync()
  }
  stopAudio() {
    this.live?.close()
    this.stopPlayback()
  }
  stopPlayback() {
    this.playback=null
    for (const c of this.clients) if (c.member || c.tv) c.send({type:'silence'})
  }
  play(packet) {
    const screen=this.engine?.state.hail?.onScreen
    const tv=[...this.clients].find(c=>c.tv)
    const primary=screen && tv || this.microphone || [...this.clients].find(c=>c.member?.role==='comms') || tv
    if (this.playback && this.playback!==primary) this.stopPlayback()
    this.playback=primary
    primary?.send({...packet,session:this.engine?.state.hail?.session})
  }
  checkAudio() {
    const channel=this.engine.state.hail
    if (this.live && this.live.channel.session!==channel?.session) this.stopAudio()
    if (!channel) {
      if (this.voiceLine) this.stopAudio()
      this.voiceLine=null
      return
    }
    const line=channel.lines.at(-1)
    if (!line || line===this.voiceLine) return
    if (!this.live && this.voiceLine) this.stopPlayback()
    this.voiceLine=line
    if (this.live || !this.settings.voice || !this.engine.scenario.ai.voice || line.speaker==='USS Epsilon') return
    const greeting=channel.voice && voiceNames.includes(channel.voice) && this.engine.scenario.greetings?.[channel.id]
    if (greeting && line.text===greeting) {
      this.play({type:'clip',url:'/assets/voice/'+channel.voice+'.mp3'})
    } else if (this.settings.ai && this.settings.hasKey && this.speechCount++ < this.config.cap) {
      const director=this.director
      const mime=this.settings.audioProvider==='openai'?'audio/wav':'audio/mpeg'
      speak(this.routes(),channel.voice,line.text).then(data=>{
        if (director===this.director && line===this.voiceLine && this.settings.voice && this.settings.ai && !this.live && this.status==='running')
          this.play({type:'clip',url:'data:'+mime+';base64,'+data})
      }).catch(()=>{ if (this.speechCount===1) this.notify('Voice generation unavailable. Captions remain on.') })
    }
  }
  tick(dt) {
    if (this.status==='running') {
      this.engine.tick(dt)
      this.director.update()
      this.checkAudio()
      if (this.engine.state.outcome) {
        this.status='ended'
        this.gmChat.clear()
        this.director.cancel()
        this.stopAudio()
      }
      this.sync()
    }
    this.wled.update(this.engine?.state,this.status==='running' && this.settings.wled,Date.now(),this.settings.reduced)
  }
  async close() {
    this.gmChat.clear()
    this.director?.cancel()
    this.stopAudio()
    for (const s of this.sessions.values()) clearTimeout(s.timeout)
    await this.wled.close()
  }
}
