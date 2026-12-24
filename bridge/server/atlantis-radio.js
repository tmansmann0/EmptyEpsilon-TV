import {spawn} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {atlantisQwen} from './atlantis-qwen.js'
import {voiceRequest,radioPCM,transcribeLocal} from './atlantis-audio.js'
import {scenarioSource} from './original-data.js'

const host='127.0.0.1'
const model='Qwen3.5-4B-Q4_K_M.gguf'

export function installedRadio(home){
  const has=(...paths)=>!!home&&paths.every(path=>existsSync(join(home,path)))
  // Our source installer records the compiled backend. A manually supplied
  // executable without a receipt can still use either runtime profile.
  let cpuOnly=false
  if(has('bin/llama-server.version')){
    try{cpuOnly=readFileSync(join(home,'bin/llama-server.version'),'utf8').trim().endsWith('-CPU')}catch{}
  }
  return {
    cpuOnly,
    text:has('bin/llama-server',model),
    voice:has('bin/zonos3-server','backbone-ptq.gguf','zac-keep2.gguf','steer.gguf','voices/English','heads.json'),
    dictation:has('bin/whisper-cli','ggml-base.en.bin')
  }
}

export function qwenArgs(home,load){
  const cpu=load===0
  return ['--model',join(home,model),'--alias','qwen3.5-4b','--ctx-size','4096','--parallel','1',
    '--gpu-layers',cpu?'0':'all','--batch-size','256','--ubatch-size',load===2?'128':'64',
    '--threads',cpu?'8':'4','--threads-batch',cpu?'8':'6','--poll','0','--cache-ram','512',
    '--jinja','--reasoning','off','--no-ui',...(cpu?['--device','none','--no-op-offload','--no-kv-offload']:[])]
}

function zonosArgs(home){
  const heads=join(home,'heads.json')
  return [join(home,'backbone-ptq.gguf'),'--cpu','--zac',join(home,'zac-keep2.gguf'),
    '--steer',join(home,'steer.gguf'),'--tts-default-voices-dir',join(home,'voices'),
    '--batch','1','--zac-threads','1','--laci-heads','en_us='+heads,'--laci-heads','en_gb='+heads]
}

async function freePort(){
  const server=createServer()
  return new Promise((resolve,reject)=>{
    server.once('error',reject)
    server.listen(0,host,()=>{
      const {port}=server.address()
      server.close(()=>resolve(port))
    })
  })
}

// These are short-lived, private child processes. Their command line,
// environment, loopback URL and token are never sent to the LAN.
async function service(home,binary,args,signal,onExit){
  const voice=binary==='zonos3-server'
  const token=randomBytes(32).toString('hex')
  const port=await freePort()
  signal.throwIfAborted()
  const env={}
  for(const key of ['HOME','PATH','TMPDIR','LANG','LD_LIBRARY_PATH','XDG_RUNTIME_DIR','XDG_CACHE_HOME','VK_DRIVER_FILES'])
    if(process.env[key])env[key]=process.env[key]
  if(voice)Object.assign(env,{ZONOS3_ACCESS_TOKEN:token,ZAC_THREADS:'4'})
  else env.LLAMA_API_KEY=token
  const child=spawn(join(home,'bin',binary),[...args,'--host',host,'--port',String(port)],{
    cwd:home,env,stdio:'ignore',windowsHide:true
  })
  let ready=false,dead=false,timer
  const kill=()=>{if(!dead)child.kill('SIGKILL')}
  const stop=()=>{
    if(dead||timer)return
    child.kill('SIGTERM')
    timer=setTimeout(kill,2500).unref()
  }
  const done=()=>{
    if(dead)return
    dead=true
    process.off('exit',kill)
    signal.removeEventListener('abort',stop)
    clearTimeout(timer)
    if(ready&&!signal.aborted)onExit()
  }
  process.once('exit',kill)
  signal.addEventListener('abort',stop,{once:true})
  child.once('error',done)
  child.once('exit',done)
  const request=(path,data,abort)=>{
    if(dead||timer)throw Error('Local service stopped.')
    return fetch('http://'+host+':'+port+path,{
      method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:data?JSON.stringify(data):undefined,redirect:'error',signal:AbortSignal.any([signal,abort])
    })
  }
  try{
    const attempt=AbortSignal.any([signal,AbortSignal.timeout(120000)])
    while(!dead){
      await delay(200,undefined,{signal:attempt})
      try{
        const result=await request(voice?'/v2/health':'/health',null,AbortSignal.any([attempt,AbortSignal.timeout(2000)]))
        if(result.ok&&(await result.json()).status==='ok'&&!dead){
          ready=true
          return request
        }
      }catch{attempt.throwIfAborted()}
    }
    throw Error('Could not start '+binary+'.')
  }catch(error){
    stop()
    throw error
  }
}

// Rehearse only the two mission-authored calls in the lobby. Never cache
// a player utterance or a reply that depends on this crew's decisions.
export function openingCalls(){
  const script=scenarioSource('scenario_atlantis_plus.lua')
  return [['lake','firstCall'],['reed','carrierCall']].map(([voice,key])=>({
    voice,line:script.match(new RegExp('^local '+key+' = "([^"]+)"','m'))?.[1]
  })).filter(call=>call.line)
}

export function localSpeaker(post){
  const takes=new Map()
  async function* speak(request,signal){
    const response=await post('/v2/generate',request,AbortSignal.any([signal,AbortSignal.timeout(120000)]))
    if(!response.ok||!response.body)throw Error('Local voice failed.')
    yield* radioPCM(response.body)
  }
  return {
    async rehearse(settings,signal){
      for(const {voice,line} of openingCalls()){
        const request=voiceRequest(voice,line,null,settings)
        const frames=[]
        for await(const frame of speak(request,signal))frames.push(frame)
        takes.set(voice+'|'+line,frames)
      }
    },
    async *stream(voice,line,emotion,settings,signal){
      const request=voiceRequest(voice,line,emotion,settings)
      const frames=takes.get(voice+'|'+line)
      if(frames)yield* frames
      else yield* speak(request,signal)
    }
  }
}

// The host decides the installation directory. Nothing is downloaded when
// selecting the mission. Missing speech or mic support never blocks text.
export async function prepareRadio({home,settings,signal,progress,lost,textOnly=false}){
  const installed=installedRadio(home)
  if(!installed.text)throw Error('Missing local model.')
  progress('officers')
  const load=installed.cpuOnly?0:settings.radioLoad
  const post=await service(home,'llama-server',qwenArgs(home,load),signal,()=>lost('text'))
  const radio={model:atlantisQwen(post,load===0)}
  if(textOnly)return radio
  if(installed.dictation)radio.transcribe=(wav,abort)=>transcribeLocal(home,wav,AbortSignal.any([signal,abort]))
  if(installed.voice&&settings.voice){
    const voice=new AbortController()
    const active=AbortSignal.any([signal,voice.signal])
    try{
      progress('voices')
      const generate=await service(home,'zonos3-server',zonosArgs(home),active,()=>lost('voice'))
      const speaker=localSpeaker(generate)
      progress('rehearsal')
      await speaker.rehearse(settings,active)
      radio.speaker=speaker
    }catch{
      voice.abort()
      signal.throwIfAborted()
    }
  }
  return radio
}
