import * as T from 'three'
import {listenerCue} from '../acting.js'
import {attackContact, canAttack, combatReadout, contactAttitude, fireFromContact, freshCombat, maxHull} from '../lab-combat.js'
import {characterNPC, generateNPC, voiceBy} from '../npc.js'
import {characters, factionBy, raceBy, ships} from '../peoples/catalog.js'
import {labVoiceFor} from '../peoples/live-voice.js'
import {articulation, dialogueEmotion, emotions, speechLevel} from '../performance.js'
import {animatePortrait, releasePortrait} from '../portraits.js'
import {Radio} from '../radio.js'
import {reception, remoteImpact, signalState} from '../signal.js'
import {createTube} from '../space/crt.js'
import {LabCall} from './live-lab-call.js'
import {createVoiceFilters} from './live-lab-filters.js'
import {VoiceRecorder} from './live-lab-recordings.js'

const $=id=>document.getElementById(id)
const actor=document.querySelector('.actor')
const viewport=$('viewport'), signal=$('signal'), selfView=$('self-view')
const incomingHit=$('incoming-hit'), attackButton=$('attack')
const enemyAttackButton=$('attack-enemy'), torpedoStatus=$('torpedo-status')
const firstStrike=$('first-strike')
const voicePrompt=$('voice-prompt'), voiceFilter=$('voice-filter'), previewButton=$('preview-voice')
const voiceDrafts=new Map()
const recordingKinds=['consent','sample']
const recordedTakes={}
const voiceRecorder=new VoiceRecorder(updateRecording)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const initialPrompt='You have answered a hail from the crew of Epsilon. Speak in short, natural exchanges. Stay in character, react to interruptions, and let your voice convey what is at stake.'
const state={status:'running',settings:{rigged:true},game:{time:0,hail:{id:'lab',onScreen:true},events:[],
  player:{id:'player',hull:maxHull,energy:100,systems:{sensors:{power:100,health:100}}}}}
const hail=state.game.hail
const radio=new Radio(()=>{},message=>feedback(message,true),()=>{})
const captions={input:{},output:{}}
let npc, call, connectedAt, audioSource, samples, bins, display, hitId=0, audition, cameraBusy=false, hasHostKey
let combat=freshCombat(), attitude=contactAttitude(combat), combatRevision=0
let returnHitTime=-Infinity
let selectVoiceFilter, previewTimer, lastPreviewSound
let voiceUpload, retryConsent

function feedback(message,error=false) {
  $('feedback').textContent=message
  $('feedback').dataset.error=String(error)
}

function refreshAttack(time) {
  const live=call?.state==='live' && !call.preview
  const disabled=!live || !canAttack(combat,time)
  const enemyDisabled=!live || !canAttack(combat,time,'enemy')
  const waiting=live && time<combat.returnFireUntil
  if (attackButton.disabled!==disabled) attackButton.disabled=disabled
  if (enemyAttackButton.disabled!==enemyDisabled) enemyAttackButton.disabled=enemyDisabled
  if (torpedoStatus.hidden===waiting) torpedoStatus.hidden=!waiting
}

function showCombat(next) {
  combat=next
  combatRevision++
  const nextAttitude=contactAttitude(combat)
  if (nextAttitude!==attitude) hail.performance=null
  attitude=nextAttitude
  state.game.player.hull=combat.player
  for (const side of ['player','contact','enemy']) {
    const hp=combat[side]
    $(side+'-hp').textContent=hp?`${hp} HP`:'0 HP · Disabled'
    $(side+'-meter').value=hp
    $(side+'-hull').dataset.hull=hp===0?'disabled':hp<=30?'critical':hp<=55?'damaged':'sound'
  }
  $('contact-attitude').textContent='· '+attitude.label
  refreshAttack(performance.now()/1000)
}

function combatInstructions(next,revision) {
  const target=performance.now()/1000<next.returnFireUntil?next.returnFireTarget:null
  const permission=firstStrike.checked
    ? 'First strike is enabled. You may fire at Epsilon or the other enemy when their hull is above zero, even before they fire at you. Choose according to your goals and the conversation. You may also hold fire.'
    : 'First strike is off. You may fire only at the ship that just hit you while a return shot is available.'
  const window=target?`A return shot at ${target==='player'?'Epsilon':'the other enemy'} is available for a brief time.`:'No return shot is pending.'
  return `Simulation update. Combat revision ${revision}. ${combatReadout(next)} ${permission} ${window}`
}

function resetCombat(next=freshCombat()) {
  hail.impact=hail.performance=hail.listening=null
  state.game.events.length=0
  returnHitTime=-Infinity
  incomingHit.hidden=true
  radio.effects?.stop()
  showCombat(next)
}

function refreshControls() {
  const phase=call?.state
  const previewing=!!call?.preview
  const uploading=!!voiceUpload
  const recording=voiceRecorder.current
  const ready=phase==='live' && !previewing
  const sharing=!!call?.cameraTrack
  $('setup-fields').disabled=!!call || uploading
  $('start-call').hidden=!!call && !previewing
  $('start-call').disabled=previewing || uploading || !!recording
  $('end-call').hidden=!call || previewing
  $('end-call').disabled=phase==='closing'
  $('end-call').textContent=phase==='connecting'?'Cancel':phase==='closing'?'Ending call…':'End call'
  $('mute-mic').disabled=!ready
  $('mute-mic').setAttribute('aria-pressed',String(!!call?.muted))
  $('mute-mic').textContent=call?.muted?'Unmute mic':'Mute mic'
  $('camera').disabled=!ready || !call.videoCanSend || cameraBusy
  $('camera').setAttribute('aria-pressed',String(sharing))
  $('camera').textContent=sharing?'Stop sharing camera':'Share camera'
  $('reset-hulls').disabled=!ready
  firstStrike.disabled=previewing || phase==='connecting' || phase==='closing'
  refreshAttack(performance.now()/1000)
  $('sample').disabled=!!call || uploading || !!recording || !voiceBy(npc?.voice)?.sample
  $('impact').disabled=previewing || uploading || !!recording
  previewButton.disabled=uploading || !!recording || (!!call && (!previewing || phase==='closing'))
  previewButton.textContent=previewing?(phase==='closing'?'Finishing preview…':'Stop preview'):'Preview AI voice'
  $('create-voice').textContent=uploading?'Creating voice…':'Create voice & preview on 1.1'
  $('create-voice').disabled=!!recording
  $('voice-language').disabled=!!recording
  $('character').disabled=$('random').disabled=!!recording
  for (const kind of recordingKinds) {
    const button=$('record-'+kind), active=recording?.kind===kind
    button.disabled=!!recording && (!active || recording.stage==='saving')
    button.dataset.recording=String(active && recording.stage==='recording')
    const label=kind==='consent'?'consent':'voice sample'
    button.textContent=active?{permission:'Cancel microphone request',recording:`Stop ${label} recording`,saving:'Saving recording…'}[recording.stage]:
      `${recordedTakes[kind]?'Re-record':'Record'} ${label}`
    $('voice-'+kind).disabled=!!recording
    $('recorded-'+kind).hidden=!!recording || !recordedTakes[kind]
  }
  const video=$('model').value==='gpt-live-1.2'
  $('start-camera').disabled=!video
  $('camera-note').textContent=video?'GPT-Live 1.2 can see the camera you share.':'GPT-Live 1.1 supports voice calls.'
}

function selectCharacter(id) {
  stopSample()
  npc=id==='random'?generateNPC():characterNPC(id)
  hail.npc=npc
  resetCombat()
  releasePortrait(actor)
  actor.dataset.key='npc-'+npc.seed
  actor.getContext('2d',{alpha:false}).clearRect(0,0,actor.width,actor.height)
  actor.setAttribute('aria-label',npc.name+' on the viewscreen')
  $('character').value=id
  $('voice-name').placeholder=npc.name
  voicePrompt.value=voiceDrafts.get(npc.character) ?? labVoiceFor(npc).direction
  $('contact-name').textContent=npc.name
  $('contact-posting').textContent=[raceBy(npc.species)?.label || raceBy(npc.species)?.name || npc.species,
    factionBy(npc.faction)?.name].filter(Boolean).join(' · ')
  $('caption-name').textContent=npc.name
  $('viewport-note').textContent='Loading character…'
  clearCaptions()
  refreshControls()
}

function unlockVoice() {
  if (!radio.unlock()) return false
  selectVoiceFilter ||= createVoiceFilters(radio.ctx,radio.meter,radio.master,voiceFilter.value)
  return true
}

function clearCaptions() {
  captions.input={}
  captions.output={}
  $('caption-input').textContent='Your speech appears here.'
  $('caption-output').textContent='The character’s speech appears here.'
}

function receive(event) {
  if (event?.type==='session.closed' || event?.type==='session.usage.updated') {
    if (Number.isFinite(event.usage?.seconds)) $('elapsed').title=`OpenAI usage: ${event.usage.seconds} seconds`
    return
  }
  const who=event?.type==='session.input_transcript.delta'?'input':event?.type==='session.output_transcript.delta'?'output':null
  if (!who || typeof event.delta!=='string') return
  const lane=captions[who]
  const start=event.start_ms, end=event.end_ms
  const newLine=lane.end!=null && Number.isFinite(start) && start-lane.end>1300
  lane.text=((newLine?'':lane.text || '')+event.delta).slice(-1600)
  lane.end=Number.isFinite(end)?end:lane.end
  const el=$('caption-'+who)
  el.textContent=lane.text
  el.scrollTop=el.scrollHeight
  const time=state.game.time
  if (who==='input') {
    const cue=listenerCue(lane.text.slice(-140),time)
    if (!hail.listening || time-hail.listening.at>2.4 || cue.tone!==hail.listening.tone) hail.listening=cue
  } else {
    const emotion=dialogueEmotion(lane.text.slice(-140))
    if (emotion) hail.performance={emotion,intensity:.75,until:time+2.6}
  }
}

function audioTrack(track) {
  audioSource?.disconnect()
  audioSource=null
  const playback=$('remote-audio')
  const stream=track?new MediaStream([track]):null
  playback.srcObject=stream
  if (!track) return
  // Keep the received media track playing while the radio graph handles
  // the audible output and measures the same signal for the mouth and trace.
  void playback.play().catch(()=>{})
  audioSource=radio.ctx.createMediaStreamSource(stream)
  audioSource.connect(radio.gain)
}

function cameraTrack(track,busy) {
  cameraBusy=busy
  if ((selfView.srcObject?.getVideoTracks()[0] ?? null)!==(track ?? null)) {
    selfView.srcObject=track?new MediaStream([track]):null
    selfView.hidden=!track
    if (track) void selfView.play().catch(()=>{})
  }
  refreshControls()
}

function updatePhase(phase,message,preview=!!call?.preview) {
  if (phase==='live' && preview) {
    const session=call
    lastPreviewSound=null
    previewTimer=setTimeout(()=>session.end(lastPreviewSound==null?'No audio came through in the AI preview.':'AI voice preview finished.'),20000)
    message='Waiting for the AI greeting…'
  } else if (phase==='live') connectedAt=performance.now()
  if (phase==='closing' || phase==='idle' || phase==='error') clearTimeout(previewTimer)
  if (phase==='idle' || phase==='error') {
    connectedAt=null
    call=null
    hail.listening=hail.performance=null
  }
  const badge=$('call-state')
  badge.dataset.state=phase
  badge.textContent=preview?{idle:'Standby',error:'Preview failed',live:'Voice preview',connecting:'Preparing preview',closing:'Ending preview'}[phase]:
    {idle:'Standby',error:'Call failed',live:'Live',connecting:'Connecting',closing:'Ending'}[phase]
  feedback(message,phase==='error')
  $('setup-error').textContent=phase==='error'?message:''
  refreshControls()
}

function startSession(preview=false) {
  if (call || voiceUpload || voiceRecorder.current || !$('setup').reportValidity()) return
  const apiKey=$('api-key').value.trim()
  if (!apiKey && hasHostKey===false) {
    updatePhase('error',preview?'Paste an OpenAI API key to preview the AI voice.':'Paste an OpenAI API key to start a call.',preview)
    $('api-key').focus()
    return
  }
  stopSample()
  if (!unlockVoice()) return updatePhase('error','Web Audio is unavailable in this browser.',preview)
  clearCaptions()
  $('elapsed').textContent='00:00'
  $('elapsed').removeAttribute('title')
  if (!preview) resetCombat()
  const {voice}=labVoiceFor(npc)
  const direction=voicePrompt.value.trim()
  const performanceBrief=[`You are ${npc.name}, a ${raceBy(npc.species)?.name || npc.species} serving with ${factionBy(npc.faction)?.name} aboard a ${ships[npc.ship]}.`,
    npc.persona, direction && 'Voice performance\n'+direction,
    'Speak dialogue only. Convey emotions naturally without naming acting cues.']
  const instructions=(preview?[...performanceBrief,'Perform one brief greeting as a voice audition. Speak immediately, then wait silently.']:
    [...performanceBrief, `Your goal: ${npc.goal}`,
    $('prompt').value.trim(),
    'A ship at zero HP is disabled and cannot fire. Stay on the hail after a ship is disabled. Treat the latest lab combat update as authoritative.',
    'Delegation policy. When you choose to fire under the current combat rules, immediately delegate a torpedo shot at the target you chose. Give the backend the exact target and latest Combat revision. When holding fire or speaking without attacking, stay in character without delegating. Wait for confirmation before claiming you fired or hit a ship.',
    combatInstructions(combat,combatRevision)
  ]).filter(Boolean).join('\n')
  const settings={model:$('model').value,pace:$('pace').value,voice,casting:npc.voice,instructions,preview,
    apiKey:apiKey || undefined,
    customVoice:$('custom-voice').value.trim() || undefined,
    greeting:(preview?'Say this line now and then wait silently: ':'Greet the caller now in character, using this line as your opening: ')+npc.greeting}
  const withCamera=!preview && $('start-camera').checked && !$('start-camera').disabled
  const previewInput=preview?radio.ctx.createMediaStreamDestination().stream:null
  $('api-key').type='password'
  $('reveal').textContent='Show'
  $('reveal').setAttribute('aria-pressed','false')
  call=new LabCall({phase:updatePhase,event:receive,camera:cameraTrack,audio:audioTrack,notice:feedback,fire:contactFire,preview})
  void call.start(settings,withCamera,previewInput)
}

function voiceUploadStatus(message,error=false) {
  const status=$('voice-upload-status')
  status.textContent=message
  status.dataset.error=String(error)
}

function clearVoiceTake(kind) {
  const previous=recordedTakes[kind]
  if (!previous) return
  const player=$('recorded-'+kind)
  player.pause()
  player.hidden=true
  player.removeAttribute('src')
  player.load()
  URL.revokeObjectURL(previous.url)
  delete recordedTakes[kind]
}

function updateRecording({kind,stage,file,cancelled,error}) {
  const status=$('voice-recording-status')
  const label=kind==='consent'?'Consent recording':'Voice sample'
  if (file) {
    clearVoiceTake(kind)
    $('voice-'+kind).value=''
    if (kind==='consent') retryConsent=null
    const url=URL.createObjectURL(file)
    recordedTakes[kind]={file,url}
    $('recorded-'+kind).src=url
  }
  status.textContent=error || (cancelled?'Recording cancelled.':file?`${label} ready to play or upload.`:
    {permission:'Allow microphone access to record.',recording:`Recording ${label.toLowerCase()}…`,saving:'Saving your take…'}[stage] || '')
  status.dataset.error=String(!!error)
  refreshControls()
}

function recordVoice(kind) {
  if (call || voiceUpload) return
  if (voiceRecorder.current) {
    if (voiceRecorder.current.kind===kind) voiceRecorder.stop()
    return
  }
  stopSample()
  radio.effects?.stop()
  for (const take of recordingKinds) $('recorded-'+take).pause()
  void voiceRecorder.start(kind)
}

function showConsentPhrase() {
  const english=$('voice-language').value==='en'
  $('english-consent').hidden=!english
  $('other-consent').hidden=english
}

async function createVoice() {
  if (call || voiceUpload || voiceRecorder.current) return
  const apiKey=$('api-key').value.trim()
  if (!apiKey && hasHostKey===false) {
    voiceUploadStatus('Paste an OpenAI API key to create a voice.',true)
    $('api-key').focus()
    return
  }
  const recording=recordedTakes.consent?.file || $('voice-consent').files[0]
  const sample=recordedTakes.sample?.file || $('voice-sample').files[0]
  if (!recording?.size || !sample?.size) return voiceUploadStatus('Record or choose a consent take and a voice reference sample.',true)
  if (Math.max(recording.size,sample.size)>10*1024*1024) return voiceUploadStatus('Each recording must be 10 MiB or smaller.',true)
  if (!unlockVoice()) return voiceUploadStatus('Enable Web Audio in this browser to preview the voice.',true)
  stopSample()

  const language=$('voice-language').value
  const reuse=retryConsent?.recording===recording && retryConsent.language===language && retryConsent.apiKey===apiKey
  const form=new FormData()
  form.set('name',$('voice-name').value.trim() || npc.name)
  form.set('language',language)
  form.set('sample',sample)
  if (reuse) form.set('consentId',retryConsent.id)
  else form.set('recording',recording)
  if (apiKey) form.set('apiKey',apiKey)

  const upload=voiceUpload=new AbortController()
  voiceUploadStatus(reuse?'Creating the voice with the saved consent…':'Uploading the recordings to OpenAI…')
  refreshControls()
  let voiceId
  try {
    const response=await fetch('/api/live-lab/voice',{method:'POST',body:form,cache:'no-store',signal:upload.signal})
    const result=await response.json().catch(()=>({}))
    if (upload.signal.aborted) return
    if (/^cons_[a-zA-Z0-9_-]{1,123}$/.test(result.consentId))
      retryConsent={id:result.consentId,recording,language,apiKey}
    if (!response.ok || !/^voice_[a-zA-Z0-9_-]{1,122}$/.test(result.voiceId)) {
      const message=result.error || 'The local host could not create the voice.'
      throw Error(result.reference?`${message} OpenAI request ${result.reference}.`:message)
    }
    voiceId=result.voiceId
  } catch (error) {
    if (!upload.signal.aborted) voiceUploadStatus(error.message || 'The voice upload failed.',true)
  } finally {
    voiceUpload=null
    refreshControls()
  }
  if (!voiceId || upload.signal.aborted) return

  retryConsent=null
  for (const kind of recordingKinds) clearVoiceTake(kind)
  $('voice-recording-status').textContent=''
  $('voice-consent').value=$('voice-sample').value=''
  $('custom-voice').value=voiceId
  $('model').value='gpt-live-1.1'
  voiceUploadStatus('Voice saved to your OpenAI project. GPT-Live 1.1 is selected.')
  startSession(true)
}

function stopSample() {
  audition=null
  radio.silence()
  $('sample').textContent='Play sample'
}

async function playSample() {
  if (audition) return stopSample()
  const url=voiceBy(npc.voice)?.sample
  if (!url || !unlockVoice()) return feedback('The voice sample is unavailable.',true)
  const pending=audition={}
  $('sample').textContent='Stop sample'
  try {
    await radio.play({type:'clip',url})
    if (audition!==pending) return
    const source=[...radio.playing][0]
    if (!source) return stopSample()
    source.addEventListener('ended',()=>{ if (audition===pending) stopSample() })
  } catch {
    if (audition!==pending) return
    stopSample()
    feedback('The recorded voice sample could not play.',true)
  }
}

function playImpact(side,damage,attacker) {
  const player=side==='player'
  const impact={type:'impact',id:++hitId,time:performance.now()/1000,weapon:'torpedo',
    from:{x:player?-5:5,y:4},to:{id:side==='contact'?hail.id:side,x:0,y:0},heading:0,
    damage,hullDamage:damage,absorbed:0,attacker}
  if (player) state.game.events=[impact]
  else if (side==='contact') hail.impact=impact
  if (radio.unlock()) radio.effects.play(impact)
}

function impact() {
  if (call?.preview) return
  playImpact('contact',22)
  call?.direct('You felt an abrupt jolt aboard your ship. React now in character, even mid-sentence. No torpedo was fired and hull HP is unchanged. Keep talking with the caller.')
}

function attack(source) {
  if (call?.state!=='live' || call.preview) return
  const shot=attackContact(combat,performance.now()/1000,source)
  if (!shot) return
  const epsilon=source==='epsilon'
  const attacker=epsilon?{id:'player',name:'Epsilon',player:true}:{id:'other-enemy',name:'Another enemy',player:false,sameFaction:false}
  const attribution=epsilon?'':'Epsilon did not fire this torpedo. '
  const sent=call.direct(`${attacker.name} fired a torpedo and hit your ship for ${shot.damage} hull HP. ${attribution}${combatInstructions(shot.combat,combatRevision+1)} Break off mid-sentence if you are speaking and react in character. If you choose to fire in response, delegate immediately.`)
  if (!sent) return feedback('Could not send the torpedo hit to the live call.',true)
  showCombat(shot.combat)
  playImpact('contact',shot.damage,attacker)
  feedback(combat.contact?`${attacker.name} hit ${npc.name}’s ship for ${shot.damage} HP.`:`${attacker.name} disabled ${npc.name}’s ship. The hail is still open.`)
}

function contactFire(args) {
  if (args?.combat_revision!==combatRevision)
    return {ok:false,message:'Combat changed before this shot. End the decision without claiming a hit.'}
  const choice=args.target==='epsilon'?'player':args.target==='enemy'?'enemy':null
  const shot=fireFromContact(combat,performance.now()/1000,choice,firstStrike.checked)
  if (!shot) return {ok:false,message:'That shot is unavailable under the current combat rules. End the decision without claiming a hit.'}
  showCombat(shot.combat)
  playImpact(shot.target,shot.damage,{id:hail.id,name:npc.name})
  const target=shot.target==='player'?'Epsilon':'the other enemy'
  const label=shot.target==='player'?'Epsilon':'Other enemy'
  incomingHit.dataset.target=shot.target
  incomingHit.textContent=`${label} hit · −${shot.damage} HP`
  returnHitTime=performance.now()/1000
  const action=shot.reactive?'returned fire at':'fired at'
  const targetHull=combat[shot.target]
  feedback(targetHull?`${npc.name} ${action} ${target} for ${shot.damage} HP.`:`${npc.name} disabled ${target}. The hail is still open.`)
  const status=combatInstructions(combat,combatRevision)
  call.direct(`${status} Update your situational awareness quietly. The backend will confirm the shot.`)
  return {ok:true,target,damage:shot.damage,targetHull,status}
}

function resetHulls() {
  if (call?.preview) return
  const next=freshCombat()
  const sent=call?.direct(`The lab operator reset combat. ${combatInstructions(next,combatRevision+1)} Treat earlier combat updates as history. Any pending return shot was cancelled. Continue the current conversation in your usual demeanor.`)
  if (!sent) return feedback('Could not sync the hull reset with the live call.',true)
  resetCombat(next)
  feedback(`All ships restored to ${maxHull} HP.`)
}

function changeFirstStrike() {
  if (call?.state!=='live' || call.preview) return
  const sent=call.direct(`${combatInstructions(combat,++combatRevision)} Use the new rules now. If you choose to fire, delegate one shot and name your target. Keep speaking in character.`)
  if (!sent) return feedback('The rule changed locally. The live call could not receive the update.',true)
  feedback(firstStrike.checked?'First strike enabled. The character can choose either target.':'First strike off. The character can still return fire.')
}

function createDisplay() {
  try {
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=.95
    const node=renderer.domElement, scene=new T.Scene(), camera=new T.Camera()
    const tube=createTube(renderer)
    scene.add(tube.mesh)
    node.className='tube'
    node.setAttribute('aria-hidden','true')
    viewport.insertBefore(node,$('viewport-note'))
    node.addEventListener('webglcontextlost',()=>{
      delete actor.tvRenderer
      viewport.dataset.crt='off'
      display=null
    })
    actor.tvRenderer=renderer
    viewport.dataset.crt='on'
    return {renderer,node,scene,camera,tube}
  } catch {
    return null
  }
}

function drawTrace(level) {
  const voltage=(x,width)=>level?Math.tanh(samples[Math.floor(x*samples.length/width)]*4.8):0
  if (display && signal.voltages) {
    if (!level && signal.silent) return
    for (let x=0; x<signal.voltages.length; x++) signal.voltages[x]=Math.round(128+127*voltage(x,signal.voltages.length))
    signal.silent=!level
    signal.frameChanged=true
  } else if (!display) {
    const ctx=signal.getContext('2d'),{width,height}=signal
    ctx.clearRect(0,0,width,height)
    ctx.strokeStyle='#68efab'
    ctx.lineWidth=3
    ctx.beginPath()
    for (let x=0; x<width; x++) ctx.lineTo(x,height*(.5-.42*voltage(x,width)))
    ctx.stroke()
  }
}

let lastFrame=-Infinity
function render(now) {
  requestAnimationFrame(render)
  if (now-lastFrame<31) return
  lastFrame=now
  const time=state.game.time=now/1000
  refreshAttack(time)
  let shape, level=0
  if (radio.meter && (audioSource || radio.playing.size) && radio.ctx.state==='running') {
    samples ||= new Float32Array(radio.meter.fftSize)
    bins ||= new Float32Array(radio.meter.frequencyBinCount)
    radio.meter.getFloatTimeDomainData(samples)
    level=speechLevel(samples)
    if (level) {
      radio.meter.getFloatFrequencyData(bins)
      shape=articulation(bins,radio.ctx.sampleRate)
    }
  }
  if (call?.preview && call.state==='live') {
    if (level>0) {
      if (lastPreviewSound==null) feedback('Playing the AI voice preview.')
      lastPreviewSound=now
    } else if (lastPreviewSound!=null && now-lastPreviewSound>=1800) call.end('AI voice preview finished.')
  }
  const manual=$('emotion').value
  const auto=hail.performance
  if (manual!=='auto') hail.performance={emotion:manual,intensity:1,until:Infinity}
  else if (!(auto?.until>time) && attitude.emotion!=='neutral') hail.performance={emotion:attitude.emotion,intensity:.6,until:Infinity}
  animatePortrait(actor,now,level,state,shape)
  const expression=hail.performance?.until>time?hail.performance.emotion:'neutral'
  hail.performance=auto
  const mode=actor.rig?.flat?' · 2D fallback':''
  const label='Expression · '+expression[0].toUpperCase()+expression.slice(1)+mode
  if ($('active-emotion').textContent!==label) $('active-emotion').textContent=label
  if (actor.rigShown) $('viewport-note').textContent=''
  else if (actor.rigToken==='unavailable') $('viewport-note').textContent='Character video unavailable.'
  drawTrace(level)
  const struck=time-returnHitTime<1.6
  if (incomingHit.hidden===struck) incomingHit.hidden=!struck
  const bridgeSignal=signalState(state.game,time,reduced.matches)
  viewport.style.setProperty('--bridge-kick',`${bridgeSignal.kick*bridgeSignal.side*13}px`)
  viewport.style.setProperty('--bridge-impact',bridgeSignal.hit*.92)
  if (display) {
    const {renderer,node,scene,camera,tube}=display
    const w=Math.min(1440,Math.round(viewport.clientWidth*devicePixelRatio))
    const h=Math.round(w*viewport.clientHeight/Math.max(1,viewport.clientWidth))
    if (node.width!==w || node.height!==h) renderer.setSize(w,h,false)
    const quality=reception(bridgeSignal,remoteImpact(state.game,time,reduced.matches))
    tube.update(state.game,quality,time,reduced.matches,false,w,h,{id:'hail',phase:1,live:true},{width:.95,height:.94,center:.5})
    renderer.render(scene,camera)
  }
  $('enable-audio').hidden=!radio.ctx || radio.ctx.state==='running' || (!call && !audition)
  if (connectedAt!=null) {
    const sec=Math.max(0,Math.floor((now-connectedAt)/1000))
    const duration=[Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':')
    if ($('elapsed').textContent!==duration) $('elapsed').textContent=duration
  }
}

for (const character of characters) $('character').add(new Option(character.name,character.id))
for (const mood of emotions) $('emotion').add(new Option(mood[0].toUpperCase()+mood.slice(1),mood))
$('prompt').value=initialPrompt
$('character').addEventListener('change',event=>selectCharacter(event.target.value))
$('random').addEventListener('click',()=>selectCharacter('random'))
$('model').addEventListener('change',refreshControls)
$('setup').addEventListener('submit',event=>{event.preventDefault();startSession()})
voicePrompt.addEventListener('input',()=>{if (npc.character) voiceDrafts.set(npc.character,voicePrompt.value)})
$('reset-voice-prompt').addEventListener('click',()=>{
  voiceDrafts.delete(npc.character)
  voicePrompt.value=labVoiceFor(npc).direction
  voicePrompt.focus()
})
voiceFilter.addEventListener('change',()=>selectVoiceFilter?.(voiceFilter.value))
previewButton.addEventListener('click',()=>{
  if (call?.preview) call.end('AI voice preview stopped.')
  else startSession(true)
})
$('create-voice').addEventListener('click',createVoice)
for (const kind of recordingKinds) {
  $('record-'+kind).addEventListener('click',()=>recordVoice(kind))
  $('voice-'+kind).addEventListener('change',()=>{
    clearVoiceTake(kind)
    if (kind==='consent') retryConsent=null
    $('voice-recording-status').textContent=''
    refreshControls()
  })
}
$('voice-language').addEventListener('change',showConsentPhrase)
$('end-call').addEventListener('click',()=>call?.end())
$('camera').addEventListener('click',()=>{ if (call?.videoCanSend) void call.setCamera(!call.cameraTrack) })
attackButton.addEventListener('click',()=>attack('epsilon'))
enemyAttackButton.addEventListener('click',()=>attack('enemy'))
$('reset-hulls').addEventListener('click',resetHulls)
firstStrike.addEventListener('change',changeFirstStrike)
$('mute-mic').addEventListener('click',()=>{ call?.mute(!call.muted);refreshControls() })
$('enable-audio').addEventListener('click',unlockVoice)
$('sample').addEventListener('click',playSample)
$('impact').addEventListener('click',impact)
$('reveal').addEventListener('click',()=>{
  const show=$('api-key').type==='password'
  $('api-key').type=show?'text':'password'
  $('reveal').textContent=show?'Hide':'Show'
  $('reveal').setAttribute('aria-pressed',String(show))
})
window.addEventListener('pagehide',()=>{
  voiceRecorder.cancel()
  for (const kind of recordingKinds) clearVoiceTake(kind)
  $('voice-recording-status').textContent=''
  voiceUpload?.abort()
  retryConsent=null
  if (call?.state==='live') call.send({type:'session.close'})
  call?.finish('Call ended.')
  stopSample()
  $('api-key').value=''
  refreshControls()
})
display=createDisplay()
selectCharacter('voss')
showConsentPhrase()
fetch('/api/live-lab/session',{cache:'no-store'}).then(response=>response.ok?response.json():null).then(info=>{
  if (typeof info?.hasHostKey!=='boolean') return
  hasHostKey=info.hasHostKey
  $('key-note').textContent=hasHostKey?'Kept in this tab. Leave blank to use the host’s key.':'Kept in this tab. Paste a project key with GPT-Live access.'
}).catch(()=>{})
requestAnimationFrame(render)
