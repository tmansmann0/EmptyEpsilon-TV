import {disabled,esc,stations} from './shared.js'
import {icon} from './icons.js'

export const radioScales={
  radioLoad:['AI load',['CPU only','Shared GPU','Larger batches'],
    ['Keep the graphics card free for flight.','Share graphics with Qwen in small batches.','Give Qwen more GPU time while reading a message.']],
  radioStyle:['Pace',['Quick','Conversational','Immersive'],
    ['One clipped line, spoken faster.','Short radio exchanges.','More room for character and a slower delivery.']],
  radioFocus:['Focus',['Dialogue','Balanced','Voice'],
    ['More dialogue history and light voice direction.','Recent exchanges and natural inflection.','Shorter memory and stronger vocal expression.']]
}

export function radioScale(key,value){
  const [title,labels,descriptions]=radioScales[key]
  return `<label class="radio-scale"><span>${title} <output>${labels[value]}</output></span>
    <input type="range" min="0" max="2" step="1" value="${value}" data-radio-scale="${key}" aria-label="${title}" aria-valuetext="${labels[value]}">
    <small>${descriptions[value]}</small></label>`
}

export function radioLabel(info){
  return {officers:'Starting Qwen',voices:'Starting ZONOS3',rehearsal:'Rehearsing first calls',
    ready:info.voice?'Officers ready':'Text officers ready',off:'Written replies',
    missing:'Local models missing',failed:'Local radio unavailable'}[info.phase]||'Preparing radio'
}

function inputSetup(s,ui,api){
  const {tvMic,atlantis:info}=s.settings
  if(!info.dictation)return info.ready?'<p>Type in Comms. Install Whisper on the host for dictation.</p>':''
  if(!s.tv)return `<p>${tvMic?'Host microphone shared.':'Choose a microphone on the TV or use the Comms phone or laptop.'} Comms reviews each message before sending.</p>`
  const choices=ui.mics||[]
  const select=`<select id="mic" aria-label="Host microphone"${disabled(tvMic||ui.arming||ui.loadingMics||api.roomArmed)}>
    <option value="">System default</option>
    ${choices.map((mic,i)=>`<option value="${esc(mic.deviceId)}" ${mic.deviceId===api.micId?'selected':''}>${esc(mic.label||'Input '+(i+1))}</option>`).join('')}
  </select>`
  const check=ui.loadingMics?'Finding microphones…':ui.micMessage?'Check again':'Find microphones'
  return `<div class="radio-mic">
    <h3>${icon('mic')} ${tvMic?'Host microphone shared':'Comms microphone'}</h3>
    <div class="radio-inputs">
      ${choices.length||tvMic?select:''}
      ${choices.length||tvMic?`<button class="btn ${tvMic?'soft':''}" data-act="tvMic"${disabled(ui.arming||ui.loadingMics)}>${tvMic?'Stop sharing':ui.arming?'Checking…':'Share with Comms'}</button>`:
        `<button class="btn soft" data-act="mics"${disabled(ui.loadingMics)}>${check}</button>`}
    </div>
    ${ui.micMessage?`<p role="status">${esc(ui.micMessage)}</p>`:''}
    <p>${tvMic?'Comms can tap to record up to 6.5 seconds on this input.':'Leave sharing off to use a Comms phone or laptop.'} Comms reviews each draft. Dictated audio is saved with the mission on this host.</p>
  </div>`
}

export function radioSetup(s,ui,api={}){
  const st=s.settings,info=st.atlantis
  const {ready,loading,voice}=info
  const summary=info.phase==='missing'?'Run <code>npm run setup:atlantis</code> on the host, then try again. You can launch with written replies now.':
    info.phase==='failed'?'Check the host installation and try again. Written replies still work.':
    info.phase==='off'?'The original trials are ready to fly with written replies.':
    ready?`Qwen3.5-4B${st.gm?' · Local GM':''}${voice&&st.voice?' · ZONOS3-Mini':' · Captions only'}${info.dictation?' · Whisper':''}`:
    'The host is preparing Gamma and JC-88. You can choose a microphone while they get ready.'
  const stationNames=new Set((s.crew||[]).filter(m=>m.connected!==false).map(m=>m.role))
  return `<section class="radio-setup" data-key="atlantis-radio">
    <div class="radio-state ${ready?'ready':loading?'loading':''}" role="status">
      <b>${radioLabel(info)}</b><p>${summary}</p>
    </div>
    ${inputSetup(s,ui,api)}
    <div class="watch-list" aria-label="Crew stations">${Object.entries(stations).map(([key,[name]])=>
      `<span class="${stationNames.has(key)?'aboard':''}">${stationNames.has(key)?icon('check'):''}${name}</span>`).join('')}</div>
    ${ready||loading?`<details class="classic-rules radio-tuning">
      <summary>Tune the radio ${icon('down')}</summary>
      ${Object.keys(radioScales).filter(key=>key!=='radioLoad'||!info.cpuOnly).map(key=>radioScale(key,st[key]??1)).join('')}
      <p>${info.cpuOnly?'This host has a CPU-only build.':'Changing AI load restarts the officers. Voice and transcription use the CPU.'}</p>
      ${ready?['gm',...(voice?['voice']:[])].map(key=>`<button class="switch" role="switch" data-act="setting" data-value="${key}" aria-checked="${!!st[key]}"><span>${key==='gm'?'GM assistance':'Officer voices'}</span><i></i></button>`).join(''):''}
      ${ready&&!voice?'<button class="btn soft" data-act="radioMode" data-value="retry">Retry voices</button>':''}
    </details>`:''}
    ${info.phase==='failed'&&st.radioLoad>0?'<button class="btn soft" data-act="radioMode" data-value="cpu">Retry on CPU only</button>':''}
    <button class="radio-mode" data-act="radioMode" data-value="${loading||ready?'off':'retry'}">
      ${loading||ready?'Use written replies only':info.phase==='off'?'Start local officers':'Try local radio again'}
    </button>
    <button class="radio-mode" data-act="original" data-value="legacy-08_atlantis">Switch to the original Birth of the Atlantis</button>
  </section>`
}

export function localMic(s,ui,api){
  const recording=ui.dictating
  const local=!api.tvMic
  const file=local&&(!globalThis.isSecureContext||!globalThis.navigator?.mediaDevices?.getUserMedia||ui.useVoiceFile)
  const phase={opening:'Opening…',listening:'Listening…',writing:'Writing…'}[ui.dictationPhase]
  const name=recording?phase:local?file?'Audio note':'This mic':'Host mic'
  const source=s.settings.tvMic?`<button type="button" class="mic-swap" data-act="swapMic" aria-label="Switch to ${local?'host':'this device'} microphone"${disabled(recording)}>${icon('down')}</button>`:''
  const unavailable=recording||s.game.hail.pending
  return `<div class="local-mic">${file?`<label class="note-mic" tabindex="0" role="button" aria-label="Record or choose an audio note, up to ten seconds">${icon('mic')} ${name}<input type="file" accept="audio/*" capture hidden data-audio-note${disabled(unavailable)}></label>`:
    `<button type="button" class="${recording?'active':''}" data-act="dictate" aria-label="Dictate with ${local?'this device':'host microphone'}"${disabled(unavailable)}>${icon('mic')} ${name}</button>`}${source}</div>`
}
