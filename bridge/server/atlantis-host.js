import {installedRadio,prepareRadio} from './atlantis-radio.js'

export const isAtlantis=room=>room.selected==='atlantis-plus'&&!room.config.localOfficers
export const tuning=['radioLoad','radioStyle','radioFocus']

function unshare(room){
  room.cancelDictation()
  room.tvMic?.send({type:'releaseTVMic'})
  room.tvMic=null
  room.tvInputs=[]
  room.settings.tvMic=false
}

export function releaseRadio(room){
  if(!room.atlantis)return
  const {controller,previousVoice}=room.atlantis
  room.atlantis=null
  controller.abort()
  unshare(room)
  const s=room.settings
  delete s.atlantis
  Object.assign(s,{ai:false,gm:false,voice:previousVoice,localOfficers:!!room.config.localOfficers})
}

export function startRadio(room,enabled=true,saved){
  if(!isAtlantis(room)||room.replay)return
  const {settings:s,config}=room
  const installed=installedRadio(config.atlantisHome)
  room.atlantisMic=installed.text&&installed.dictation
  if(saved)for(const key of tuning)if([0,1,2].includes(saved[key]))s[key]=saved[key]
  if(installed.cpuOnly)s.radioLoad=0
  const previousVoice=room.atlantis?.previousVoice??s.voice
  // Restarting Qwen must respect the host's explicit GM and voice switches.
  // Keep preferences separate from availability while a service is loading.
  const preferences=room.atlantis?.preferences??{gm:saved?.gm!==false,voice:saved?.voice!==false}
  if(!room.atlantis)unshare(room)
  room.atlantis?.controller.abort()
  const current=room.atlantis={controller:new AbortController(),previousVoice,preferences}
  const {signal}=current.controller
  const info=s.atlantis={phase:enabled?'officers':'off',ready:false,loading:enabled,voice:false,
    dictation:enabled&&installed.dictation&&installed.text,cpuOnly:installed.cpuOnly}
  Object.assign(s,{localOfficers:false,ai:false,gm:false,ships:false,duplex:false,gmChat:false,voice:enabled})
  if(!enabled){
    unshare(room)
    return
  }
  if(!installed.text&&!config.prepareRadio){
    Object.assign(info,{phase:'missing',loading:false})
    return
  }
  const progress=phase=>{
    if(!signal.aborted&&info.phase!==phase){
      info.phase=phase
      room.sync()
    }
  }
  const lost=part=>{
    if(signal.aborted)return
    if(part==='text'){
      current.controller.abort()
      unshare(room)
      current.services=null
      Object.assign(info,{phase:'failed',ready:false,loading:false,voice:false,dictation:false})
      s.localOfficers=false
      room.configure({ai:false,gm:false})
    }else{
      info.voice=false
      room.configure({voice:false})
    }
    room.sync()
  }
  current.ready=(async()=>{
    try{
      const services=await (config.prepareRadio??prepareRadio)({home:config.atlantisHome,settings:{...s},signal,progress,lost})
      if(signal.aborted)return
      current.services=services
      Object.assign(info,{phase:'ready',loading:false,ready:true,voice:!!services.speaker,dictation:!!services.transcribe})
      s.localOfficers=true
      room.configure({ai:true,gm:preferences.gm,voice:preferences.voice&&info.voice})
      if(!info.dictation)unshare(room)
      room.sync()
    }catch{lost('text')}
  })()
}

// Only selecting or continuing the bundled mission can start the radio.
// Neither a copied title nor station settings can opt another mission in.
export function radioSettings(room,patch){
  if(!isAtlantis(room))return
  const s=room.settings
  if(s.atlantis?.ready&&room.atlantis){
    const {preferences}=room.atlantis
    if(typeof patch.gm==='boolean')preferences.gm=patch.gm
    if(s.atlantis.voice&&typeof patch.voice==='boolean')preferences.voice=patch.voice
  }
  if(room.status==='lobby'&&room.atlantis){
    const previous=s.radioLoad
    for(const key of tuning)if([0,1,2].includes(patch[key]))s[key]=patch[key]
    if(s.atlantis.cpuOnly||patch.radioMode==='cpu')s.radioLoad=0
    if(patch.radioMode==='off')startRadio(room,false)
    else if(patch.radioMode==='retry'||previous!==s.radioLoad&&s.atlantis.phase!=='off')startRadio(room)
  }
  s.gmChat=s.ships=s.duplex=false
  if(!s.atlantis?.ready||!room.atlantis?.services?.model)s.ai=false
  if(!s.ai)s.gm=false
  if(!s.atlantis?.voice&&!s.atlantis?.loading)s.voice=false
}
