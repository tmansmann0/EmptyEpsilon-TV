import OpenAI from 'openai'

const hosts=new Set(['localhost','127.0.0.1','[::1]'])
const addresses=new Set(['127.0.0.1','::1','::ffff:127.0.0.1'])
const models=new Set(['gpt-live-1.1','gpt-live-1.2'])
const eagerness=new Set(['low','medium','high'])
const voiceID=/^voice_[a-zA-Z0-9_-]{1,122}$/
const consentID=/^cons_[a-zA-Z0-9_-]{1,123}$/
const apiKeyPattern=/^[!-~]{1,512}$/
const recordingLimit=10*1024*1024
const voiceUploadLimit=2*recordingLimit+65536
const recordingTypes={wav:'audio/wav',mp3:'audio/mpeg',mpeg:'audio/mpeg',ogg:'audio/ogg',oga:'audio/ogg',
  aac:'audio/aac',flac:'audio/flac',webm:'audio/webm',mp4:'audio/mp4',m4a:'audio/mp4'}
const audioTypes=new Set([...Object.values(recordingTypes),'audio/x-wav'])
const simulationContext='This call takes place in a fictional starship encounter in the EmptyEpsilon TV Live Comms Lab. Epsilon, the character’s ship and the other enemy are fictional ships. Torpedoes, hits and hull HP refer to the game state. The caller is roleplaying Epsilon’s crew. Combat tools act only on the simulated ships named in the lab updates.'
const delegation={type:'responses',responses:{
  model:'gpt-6-luna',reasoning:{effort:'none'},max_output_tokens:240,parallel_tool_calls:false,tool_choice:'auto',
  instructions:simulationContext+'\n\nHandle a single tactical choice for the character. Use the latest Combat revision and ship status supplied by the lab. Only if the character decides to fire and the current rules allow it, call fire_torpedo once with the chosen target and that exact revision. Epsilon is target epsilon and the other enemy is target enemy. You may hold fire if it fits the situation. After a tool result, summarize the confirmed outcome briefly for the voice model. End the decision there, even if the tool declined the shot.',
  tools:[{type:'function',name:'fire_torpedo',description:'Apply one simulated torpedo hit to the chosen ship’s hull HP in the lab.',strict:true,
    parameters:{type:'object',additionalProperties:false,required:['target','combat_revision'],properties:{
      target:{type:'string',enum:['epsilon','enemy']},combat_revision:{type:'integer',description:'The exact latest Combat revision number given by the lab.'}
    }}}]
}}

export function labLocal(req) {
  return addresses.has(req.socket.remoteAddress) && hosts.has(req.headers.host?.toLowerCase().replace(/:\d+$/,''))
}

function labReply(res,status,body) {
  return res.writeHead(status,{
    'Content-Type':'application/json', 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'
  }).end(JSON.stringify(body))
}

function labOrigin(req,tls) {
  const origin=(tls?'https://':'http://')+req.headers.host.toLowerCase().replace(tls?/:443$/:/:80$/,'')
  return req.headers.origin===origin
}

function providerReference(error) {
  const id=error?.request_id
  return typeof id==='string' && /^req_[A-Za-z0-9_-]{1,96}$/.test(id)?{reference:id}:{}
}

export async function createLabSession(req,res,{liveKey,tls,voices}) {
  const reply=(status,body)=>labReply(res,status,body)
  if (!labLocal(req)) return reply(404,{error:'Open the lab on the computer running the host.'})
  if (req.method==='GET') return reply(200,{hasHostKey:!!liveKey})
  if (req.method!=='POST') return reply(405,{error:'Use POST to start a call.'})
  if (!labOrigin(req,tls)) return reply(403,{error:'Open the lab directly on the local host.'})
  if (req.headers['content-type']!=='application/json') return reply(415,{error:'Expected a JSON session request.'})

  let request
  try {
    let raw='', size=0
    req.setEncoding('utf8')
    for await (const chunk of req.iterator({destroyOnReturn:false})) {
      size+=Buffer.byteLength(chunk)
      if (size>65536) return reply(413,{error:'The session request is too large.'})
      raw+=chunk
    }
    request=JSON.parse(raw)
  } catch {
    if (!res.destroyed) reply(400,{error:'Invalid session request.'})
    return
  }
  const {sdp,model,instructions,voice,casting,pace,apiKey,customVoice,greeting,preview=false}=request??{}
  if (typeof sdp!=='string' || !sdp.startsWith('v=0') || !sdp.includes('m=audio') ||
      typeof preview!=='boolean' || (preview && sdp.includes('m=video')) ||
      !models.has(model) || !eagerness.has(pace) || typeof voice!=='string' || !/^[a-z]{2,20}$/.test(voice) ||
      typeof instructions!=='string' || !instructions.trim() || instructions.length>14000 ||
      typeof greeting!=='string' || greeting.length>350 || typeof casting!=='string' || casting.length>32 ||
      (customVoice!==undefined && (typeof customVoice!=='string' || !voiceID.test(customVoice))) ||
      (apiKey!==undefined && (typeof apiKey!=='string' || !apiKeyPattern.test(apiKey))))
    return reply(400,{error:'Invalid model, prompt, key or audio offer.'})
  const key=apiKey || liveKey
  if (!key) return reply(400,{error:preview?'Paste an OpenAI API key to preview the AI voice.':'Paste an OpenAI API key to start a call.'})
  const savedVoice=customVoice || (voices && Object.hasOwn(voices,casting) && voices[casting])
  const outputVoice=voiceID.test(savedVoice) ? {id:savedVoice} : voice

  const abort=new AbortController()
  res.once('close',()=>abort.abort())
  try {
    const client=new OpenAI({apiKey:key,baseURL:'https://api.openai.com/v1',maxRetries:0,timeout:18000})
    const {session,transport}=await client.live.create({
      session:{model,instructions:simulationContext+'\n\n'+instructions,speech_eagerness:pace,store:false,audio:{output:{voice:outputVoice}},
        ...(!preview && {delegation}),
        ...(greeting && {input:[{type:'message',role:'developer',content:[{type:'input_text',text:greeting}]}]})},
      transport:{type:'webrtc',sdp}
    },{signal:abort.signal})
    if (!session?.id || transport?.type!=='webrtc' || !transport.sdp)
      return reply(502,{error:'OpenAI returned an incomplete WebRTC answer.'})
    reply(201,{id:session.id,sdp:transport.sdp})
  } catch (error) {
    if (abort.signal.aborted) return
    const status=error?.status
    const message=status===401 ? 'OpenAI rejected the API key.' :
      [403,404].includes(status) ? 'Check that the OpenAI project can use this GPT-Live model.' :
      [402,429].includes(status) ? 'Check the project billing, quota or rate limit.' :
      status===400 && typeof outputVoice==='object' ? 'OpenAI declined the session. Check the configured custom voice and its project key.' :
      status===400 ? 'OpenAI declined the WebRTC offer or session settings.' : 'Could not reach OpenAI Live. Try starting another call.'
    reply(502,{error:message,...providerReference(error)})
  }
}

function asAudio(file) {
  const media=file.type.split(';',1)[0].trim().toLowerCase()
  const extension=file.name.split('.').at(-1).toLowerCase()
  const type=audioTypes.has(media)?media:Object.hasOwn(recordingTypes,extension)?recordingTypes[extension]:null
  return type && new File([file],file.name,{type})
}

export async function createLabVoice(req,res,{liveKey,tls}) {
  const reply=(status,body)=>labReply(res,status,body)
  if (!labLocal(req)) return reply(404,{error:'Open the lab on the computer running the host.'})
  if (req.method!=='POST') return reply(405,{error:'Use POST to upload the recordings.'})
  if (!labOrigin(req,tls)) return reply(403,{error:'Open the lab directly on the local host.'})
  const contentType=req.headers['content-type']
  if (!/^multipart\/form-data;/i.test(contentType || '')) return reply(415,{error:'Choose audio files to upload.'})
  if (Number(req.headers['content-length'])>voiceUploadLimit) return reply(413,{error:'Each recording must be 10 MiB or smaller.'})

  let form
  try {
    const chunks=[]
    let size=0
    for await (const chunk of req.iterator({destroyOnReturn:false})) {
      size+=chunk.byteLength
      if (size>voiceUploadLimit) return reply(413,{error:'Each recording must be 10 MiB or smaller.'})
      chunks.push(chunk)
    }
    form=await new Response(Buffer.concat(chunks,size),{headers:{'Content-Type':contentType}}).formData()
  } catch {
    if (!res.destroyed) reply(400,{error:'The recording upload could not be read.'})
    return
  }
  if (res.destroyed) return

  const text=field=>typeof form.get(field)==='string'?form.get(field).trim():''
  const name=text('name'), language=text('language'), pastedKey=text('apiKey')
  let consent=text('consentId')
  if (!name || name.length>80 || !/^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/i.test(language) || language.length>35 ||
      (pastedKey && !apiKeyPattern.test(pastedKey)) || (consent && !consentID.test(consent)))
    return reply(400,{error:'Check the voice name, consent language and OpenAI key.'})
  const key=pastedKey || liveKey
  if (!key) return reply(400,{error:'Paste an OpenAI API key to create a voice.'})
  const recordings=consent?[form.get('sample')]:[form.get('sample'),form.get('recording')]
  if (recordings.some(file=>!(file instanceof File) || !file.size))
    return reply(400,{error:'Choose a consent recording and a voice reference sample.'})
  if (recordings.some(file=>file.size>recordingLimit)) return reply(413,{error:'Each recording must be 10 MiB or smaller.'})
  const [sample,recording]=recordings.map(asAudio)
  if (!sample || (!consent && !recording)) return reply(415,{error:'Use WAV, MP3, OGG, AAC, FLAC, WebM or MP4 audio.'})

  const abort=new AbortController()
  res.once('close',()=>abort.abort())
  try {
    const client=new OpenAI({apiKey:key,baseURL:'https://api.openai.com/v1',maxRetries:0,timeout:60000})
    if (!consent) {
      const saved=await client.audio.voiceConsents.create({name,language,recording},{signal:abort.signal})
      if (!consentID.test(saved?.id)) return reply(502,{error:'OpenAI did not return a consent ID.'})
      consent=saved.id
    }
    const voice=await client.audio.voices.create({name,type:'audio_sample',audio_sample:sample,consent},{signal:abort.signal})
    if (!voiceID.test(voice?.id)) return reply(502,{error:'OpenAI did not return a voice ID.',consentId:consent})
    reply(201,{voiceId:voice.id,consentId:consent})
  } catch (error) {
    if (abort.signal.aborted) return
    const status=error?.status
    const message=status===401?'OpenAI rejected the API key.':
      [403,404].includes(status)?'Check this OpenAI project’s custom voice access and voice permissions.':
      [402,429].includes(status)?'Check the project billing, quota or rate limit.':
      status===400 || status===422 ? (consent?'OpenAI rejected the reference sample. Check the recording and speaker.':'OpenAI rejected the consent recording. Check the required wording and language.'):
      'The voice request did not complete. Check the connection and try again.'
    reply(502,{error:message,...(consent && {consentId:consent}),...providerReference(error)})
  }
}
