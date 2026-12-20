// Offline unless the operator explicitly supplies --create and a key.
// Only a written brief and the authored opening line leave the host.
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import OpenAI from 'openai'
import dawn from '../scenarios/dawn.js'

const cast={
  voss:['Ilyr Voss','crown','A middle-aged man with a deep, resonant bass voice, a rough double reed texture, speaking precise British English. Measured and grave, almost tender. An admiral delivering an ultimatum.'],
  nera:['Nera Tal','lantern','A woman in her thirties, a low smooth British English voice, precise staccato consonants, confidential, urgent, holding back fear. A technical pilot revealing a secret.'],
  sela:['Sela Orr','hearthline','A woman in her late fifties. American English, strong warm mid-low voice with a dry slight rasp. Exhausted but still in charge, speaking naturally and with feeling, last line is a plea.']
}

export async function designVoices(args,env,{Client=OpenAI,write=console.log}={}) {
  const create=args.includes('--create')
  const names=args.filter(s=>s!=='--create')
  if (!names.length) names.push(...Object.keys(cast))
  if (!names.every(key=>Object.hasOwn(cast,key))) throw Error('Choose voss, nera or sela.')
  if (create && !env.OPENAI_API_KEY) throw Error('To create voices set OPENAI_API_KEY in the host environment.')
  const client=create && new Client({apiKey:env.OPENAI_API_KEY,maxRetries:0})
  if (!create) write('Preview only. Use --create to save voice designs in the configured OpenAI project.')
  for (const key of new Set(names)) {
    const [name,id,prompt]=cast[key]
    const body={type:'prompt',name:'EmptyEpsilon TV · '+name,prompt,model:'auto',script_hint:dawn.greetings[id]}
    if (!create) {write(JSON.stringify(body,null,2));continue}
    const variable='LIVE_'+key.toUpperCase()
    if (env[variable]?.startsWith('voice_')) {write('# '+variable+' already configured. Skipping.');continue}
    const voice=await client.audio.voices.create(body)
    if (voice.type!=='prompt' || !/^voice_[a-zA-Z0-9_-]+$/.test(voice.id)) throw Error('Unrecognized voice response for '+name+'.')
    write(variable+'='+voice.id)
  }
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  designVoices(process.argv.slice(2),process.env).catch(error=>{
    console.error(error instanceof OpenAI.APIError ? 'Voice design request failed. Check project access and billing. HTTP '+(error.status??'unavailable') : error.message)
    process.exitCode=1
  })
}
