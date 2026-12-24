import {execFile} from 'node:child_process'
import {join} from 'node:path'
import {dialogueEmotion} from '../client/performance.js'

// Only the two stock embeddings shipped with the pinned ZONOS3 voices.
// The crew and the model never specify a voice ID or a synthesis control.
const speakers={
  lake:{speaker_embedding_id:'default_de4d191ca7574982',language:'en_us',seed:801},
  reed:{speaker_embedding_id:'default_3765f0d1140c05c0',language:'en_gb',seed:880},
}
const acting={
  resolve:{'mood.arousal':.8,'delivery.loud':.4},
  wary:{'mood.arousal':.3,'mood.valence':-.6},
  concern:{'emotions.scared':.5,'mood.valence':-.8},
  anger:{'emotions.angry':1.3,'delivery.loud':.6},
  relief:{'emotions.happy':1.1,'emotions.serene':.8},
  surprise:{'emotions.confused':.8,'mood.arousal':1.2},
  fear:{'emotions.scared':1.5,'mood.arousal':1.1},
  grief:{'emotions.sad':1.3,'delivery.tempo':-.6},
  neutral:{'emotions.serene':.6}
}

// Preserve every word in the caption. Pronounce ship IDs and sector
// references as a radio operator would, and never speak stage directions.
function pronounce(line){
  return line.replace(/<[^>]*>|\[[^\]]*\]|\*[^*]*\*/g,' ')
    .replace(/\bJC-?88\b/gi,'Jay C eighty-eight')
    .replace(/\bAtlantis-1\b/gi,'Atlantis One')
    .replace(/\bF-1\b/g,'F One').replace(/\bWP (\d+)\b/g,'waypoint $1')
    .replace(/\b([A-Z])(\d+)\b/g,'$1 $2').replace(/\b100%/g,'one hundred percent')
    .replace(/\s+/g,' ').trim()
}

// Spoken direction and the animated officer read the same mission beat.
export function officerMood(line){
  if(/\b(?:stamped your tag|stamped and on the rail|brought her home|welcome home|clamps locked|all systems are go)\b/i.test(line))
    return 'relief'
  if(/\bdrawer under my desk for blank tags\b/i.test(line))return 'concern'
  return dialogueEmotion(line)||'neutral'
}

export function voiceRequest(voice,line,emotion,{radioStyle=1,radioFocus=1}={}){
  if(!Object.hasOwn(speakers,voice))throw Error('Unknown Atlantis officer.')
  const text=pronounce(line)
  if(!text)throw Error('No spoken dialogue.')
  const mood=emotion||officerMood(line)
  const controls={'delivery.tempo':[.9,0,-.2][radioStyle]}
  const direction=acting[mood]??acting.neutral
  for(const [key,value] of Object.entries(direction))controls[key]=value*[.45,1,1.5][radioFocus]
  const request={text,...speakers[voice],speaker_mode:'embedding',stream:true,format:'pcm',controls,laci:true}
  // Native steering uses Unicode code points in the normalized request.
  // Soften a personal phrase without changing the engineering instructions.
  const beat=/\b(?:bring her home|your brass tag|amber light|last pilot|stay with me|welcome home)\b/i.exec(text)
  if(beat&&radioFocus!==0){
    const start=Array.from(text.slice(0,beat.index)).length
    request.control_spans=[{start,end:start+Array.from(beat[0]).length,
      controls:{'emotions.serene':1.3,'delivery.whisper':radioFocus===2?1.25:.6}}]
  }
  return request
}

// The native v2 endpoint streams little-endian float32 mono at 44.1 kHz.
// Preserve the fractional phase and split samples over arbitrary HTTP reads.
// The existing radio, archive, envelope and speaker handoff use 24 kHz s16.
export async function* radioPCM(stream){
  let tail=Buffer.alloc(0), phase=0,previous=0, count=0
  let packet=Buffer.allocUnsafe(4800), pos=0
  for await(const chunk of stream){
    const data=tail.length?Buffer.concat([tail,chunk]):Buffer.from(chunk)
    const end=data.length-data.length%4
    tail=data.subarray(end)
    for(let i=0;i<end;i+=4){
      const sample=data.readFloatLE(i)
      if(!Number.isFinite(sample)||++count>44100*60)throw Error('Invalid local audio.')
      if(phase<=0){
        const value=sample+(sample-previous)*phase/80
        packet.writeInt16LE(Math.round(Math.max(-32768,Math.min(32767,value*32768))),pos)
        pos+=2
        if(pos===packet.length){
          yield packet
          packet=Buffer.allocUnsafe(4800)
          pos=0
        }
        phase+=147
      }
      previous=sample
      phase-=80
    }
  }
  if(tail.length||!count)throw Error('Incomplete local audio.')
  if(pos)yield packet.subarray(0,pos)
}

export function transcribeLocal(home,wav,signal){
  return new Promise((resolve,reject)=>{
    // With "-" as both input and default output, whisper-cli suppresses
    // its segment callback. Give it a non-stdout base and enable NO output
    // file formats. The WAV travels over stdin and only text leaves stdout.
    const args=['--model',join(home,'ggml-base.en.bin'),'--language','en','--threads','4',
      '--no-gpu','--beam-size','1','--best-of','1','--no-fallback',
      '--no-prints','--no-timestamps','--output-file','/dev/null','--file','-']
    const proc=execFile(join(home,'bin/whisper-cli'),args,{signal,timeout:30000,maxBuffer:65536},
      (error,stdout)=>{
        if(error)return reject(error)
        const text=stdout.replace(/\[[^\]]*\]/g,'').replace(/\s+/g,' ').trim().slice(0,500)
        resolve(text)
      })
    proc.stdin?.on('error',reject)
    proc.stdin?.end(wav)
  })
}
