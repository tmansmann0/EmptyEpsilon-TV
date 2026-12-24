// Optional development route. No cloud credentials, sockets or arbitrary
// programs are passed into a mission. Structured output uses the same schema.
import {execFile} from 'node:child_process'
import {mkdtemp,readFile,unlink,rmdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {promisify} from 'node:util'
import {voiceBy} from '../client/npc.js'
import {pcmWave} from '../server/voice.js'

const run=promisify(execFile)
const input=(program,args,body,signal)=>new Promise((resolve,reject)=>{
  const child=execFile(program,args,{signal,timeout:20000,env:{PATH:'/usr/bin:/bin'}},
    (err,data)=>err?reject(new Error('On-device service unavailable.')):resolve(data))
  child.stdin.on('error',reject)
  child.stdin.end(body)
})

// macOS pads the audio header. Return the same mono 24 kHz PCM container as
// the host's normal radio playback path.
export function speechWave(wave){
  if(wave.toString('ascii',0,4)!=='RIFF'||wave.toString('ascii',8,12)!=='WAVE')throw Error('Expected local WAV audio.')
  let pcm=false
  for(let i=12;i+8<=wave.length;){
    const length=wave.readUInt32LE(i+4),tag=wave.toString('ascii',i,i+4)
    i+=8
    if(i+length>wave.length)break
    if(tag==='fmt '&&length>=16)pcm=wave.readUInt16LE(i)===1&&wave.readUInt16LE(i+2)===1&&
      wave.readUInt32LE(i+4)===24000&&wave.readUInt16LE(i+14)===16
    if(tag==='data'&&pcm&&length>0)return pcmWave(wave.subarray(i,i+length))
    i+=length+(length%2)
  }
  throw Error('Local speech was empty or in an unexpected format.')
}

export async function macSpeech(_config,who,text){
  const dir=await mkdtemp(join(tmpdir(),'officer-speech-'))
  const path=join(dir,'line.wav')
  const voice=voiceBy(who)?.sex==='female'?'Karen':'Daniel'
  try{
    // stdin keeps dialogue out of command arguments. Strip embedded
    // synthesizer commands before passing the text to the local voice.
    await input('/usr/bin/say',['-v',voice,'--file-format=WAVE','--data-format=LEI16@24000','-o',path,'-f','-'],
      text.slice(0,600).replace(/[\[\]\x00-\x1f]/g,' '))
    return speechWave(await readFile(path)).toString('base64')
  }finally{
    await unlink(path).catch(()=>{})
    await rmdir(dir).catch(()=>{})
  }
}

export async function macOfficers(){
  if(process.platform!=='darwin')throw Error('Local officers require macOS with Apple Intelligence and Swift.')
  const dir=await mkdtemp(join(tmpdir(),'first-watch-'))
  const binary=join(dir,'officer')
  const dispose=async()=>{
    await unlink(binary).catch(()=>{})
    await rmdir(dir).catch(()=>{})
  }
  try{
    await run('/usr/bin/swiftc',[join(import.meta.dirname,'first-watch-local.swift'),'-o',binary],{timeout:90000})
    await run(binary,['--check'],{timeout:15000,env:{PATH:'/usr/bin:/bin'}})
  }catch{
    await dispose()
    throw Error('Local inference unavailable. Check Apple Intelligence, the system model and the Swift command line tools.')
  }
  const model={specificationVersion:'v4',provider:'apple',modelId:'on-device',supportedUrls:{},
    async doGenerate({prompt,responseFormat,abortSignal}){
      const job={instructions:prompt.find(p=>p.role==='system').content,
        prompt:prompt.at(-1).content[0].text,schema:responseFormat.schema.properties}
      const text=await input(binary,[],JSON.stringify(job),abortSignal)
      return {content:[{type:'text',text}],finishReason:{unified:'stop',raw:'stop'},
        usage:{inputTokens:{total:undefined},outputTokens:{total:undefined}},warnings:[]}
    }}
  return {model,speaker:macSpeech,dispose}
}
