import {handheldSession} from '../crew/handheld-link.js'
import {displayMemory,routeHandheld,shipChannel} from '../crew/handheld-online.js'
import {byId,pair,dimensions,notice,wake,display,hide} from '../../client/ui/receiver-page.js'
import {screenConfig} from '../../client/screens.js'
import {joinLink,supported} from '../crew/link.js'
import {codeOf,expand,isCode} from '../crew/protocol.js'
import {incompatible,memory} from '../crew/room-info.js'
import {fleetDisplay} from '../../client/ui/fleet-display.js'

const form=byId('room'), input=byId('room-code'), change=byId('change')
const params=new URLSearchParams(location.search)
const slot=params.get('slot'),fleetMode=params.get('fleet')==='1'
const label=/^[\w-]{1,32}$/.test(slot||'')?slot:'default'
const key=()=> 'epsilon-tv:web-projector:1:'+code+':'+label+(fleetMode?':fleet':'')
let code=codeOf(location.hash.slice(1)),link,generation=0,retry,attempts=0
let current,layout,pose,clock,paired=false,connected=false,relayed=false,resize
const handheld=handheldSession()
const pairing=displayMemory(handheld,memory)
const notifyStation=handheld && fleetMode ? shipChannel(handheld) : null
const fleet=fleetMode?fleetDisplay(send,choose):null
if(fleet) {
  input.setAttribute('aria-label','Multiplayer code')
  input.placeholder='Multiplayer code'
  form.querySelector('button').textContent='Join multiplayer'
}

function stop() {
  ++generation
  clearTimeout(retry)
  connected=false
  link?.stop()
  link=null
  current=layout=pose=null
}
function choose(message) {
  stop()
  fleet?.reset()
  notifyStation?.('')
  code=''
  paired=false
  attempts=0
  history.replaceState(null,'',location.pathname+location.search)
  form.hidden=false
  change.hidden=!handheld
  byId('separate').hidden=true
  notice(fleet?'Join multiplayer':'Connect a display',message || (fleet?'Enter the code from the host’s Multiplayer lobby.':'Use the eight-character room code from the main TV.'))
  input.focus()
}
function fail(reason) {
  stop()
  // A lost connection should leave a physical projection black until
  // its authenticated view can be restored.
  hide()
  if(!paired && (++attempts>2 || reason==='protocol'))
    return choose('Could not connect. Check the code and keep your TV room open.')
  if(!pair.hidden)notice('Reconnecting to the TV…')
  retry=setTimeout(connect,Math.min(8000,650*2**Math.min(4,attempts)))
  if(paired)attempts++
}
function redraw() {
  if(!current || !layout)return
  if(fleet?.waiting(current.state))return
  const testAge=layout.test==='off'?0:layout.testAge+(performance.now()-clock)/1000
  display({...current.state,game:pose??current.state.game,poseOnly:!!pose,relayed,screen:{...layout,testAge}})
}
function receive(packet) {
  if(!byId('retry').hidden)return
  if (packet.kind==='fleetDisplayReady') notifyStation?.(packet.invite?.code)
  if (packet.kind==='fleetDisplayOffer') notifyStation?.('')
  if(fleet?.receive({...packet,type:packet.kind}))return
  switch(packet.kind) {
    case 'screenToken':
      if(!packet.token || /^[a-f0-9]{64}$/.test(packet.token))pairing.save(key(),packet.token||null)
      return
    case 'screenPending':
      if(!/^[A-HJ-NP-Z]{4}$/.test(packet.code))return fail('protocol')
      current=layout=pose=null
      paired=false
      attempts=0
      return notice('Pair this display','On the main TV or admin phone, open Settings → Screens & projectors. Choose the code above.',packet.code)
    case 'screenMoved':
      stop()
      byId('separate').hidden=!!handheld
      return notice('Display open elsewhere','Another window is using this view. Choose a separate screen to pair a second window.')
    case 'screenLayout':
      if(!packet.screen?.config || !Number.isFinite(packet.screen.testAge))return fail('protocol')
      if(layout && layout.shipId!==packet.screen.shipId) {
        current=pose=null
        hide()
      }
      layout={...packet.screen,config:screenConfig(packet.screen.config)}
      paired=true
      attempts=0
      clock=performance.now()
      return redraw()
    case 'screenPose': {
      if(!current || packet.base!==current.revision || !current.state.game ||
          !Array.isArray(packet.motion) || packet.motion.length!==5 || !packet.motion.every(Number.isFinite))return
      const [time,x,y,heading,speed]=packet.motion
      const {game}=current.state
      if(time<=(pose||game).time)return
      pose={...game,time,player:{...game.player,x,y,heading,speed}}
      const {alert,drive}=packet
      if(Array.isArray(alert) && ['red','yellow','green'].includes(alert[0]) && Number.isFinite(alert[1])) {
        pose.alert=alert[0]
        pose.alertSince=alert[1]
      }
      if(Array.isArray(drive) && drive.length===4 && drive.every(Number.isFinite)) {
        const [warpLevel,jumpDelay,justJumped,warp]=drive
        Object.assign(pose.player,{warpLevel,jumpDelay,justJumped,warp:!!warp})
      }
      return redraw()
    }
    case 'frame':case 'delta':case 'packed': {
      if(!layout)return
      const frame=expand(current,packet)
      if(!frame) { link?.send({kind:'sync'});return }
      const state=frame.state
      if(!state?.settings || !['lobby','running','paused','ended'].includes(state.status) ||
        (state.game && (!state.game.player || !Array.isArray(state.game.events) || !Array.isArray(state.game.objects))))
        return fail('protocol')
      current=frame
      pose=null
      return redraw()
    }
    case 'closed':
      pairing.save(key(),null)
      return choose('This TV closed its room. Enter a new code to connect again.')
    case 'error':return notice('Waiting for the TV',String(packet.message||'').slice(0,180))
  }
}
function send(action) {
  if(!link?.send({kind:'projector',action}))fail('closed')
}
async function connect() {
  stop()
  const epoch=generation
  form.hidden=true
  change.hidden=false
  if(!paired)notice('Connecting to the TV…')
  try {
    const next=await joinLink(code,{
      connected(mode){
        if(epoch!==generation)return
        connected=true
        relayed=mode==='relay'
        send({type:'screenHello',token:pairing.load(key()),...dimensions(),...(fleet&&{fleetCode:code})})
        void wake()
      },
      message(packet){if(epoch===generation)receive(packet)},
      failed(reason){if(epoch===generation)fail(reason)}
    })
    if(epoch!==generation)return next.stop()
    link=next
  } catch { if(epoch===generation)fail('unavailable') }
}
form.addEventListener('submit',e=>{
  e.preventDefault()
  const value=codeOf(input.value)
  if(!isCode(value))return choose('Enter eight characters from the TV. I, O, 0 and 1 are never used.')
  code=value
  history.replaceState(null,'',location.pathname+location.search+'#'+code)
  void connect()
})
change.onclick=()=>{
  if(handheld)return routeHandheld('offline')
  if(fleet&&code)pairing.save(key(),null)
  choose()
}
window.addEventListener('pagehide',stop)
window.addEventListener('resize',()=>{
  clearTimeout(resize)
  resize=setTimeout(()=>{if(connected)send({type:'screenSize',...dimensions()})},160)
})
window.addEventListener('online',()=>{if(!connected&&isCode(code))void connect()})
if(handheld) {
  document.body.dataset.handheld='true'
  change.textContent='Return offline'
  byId('fullscreen').hidden=true
}
if(!supported()) notice('Browser unavailable',incompatible)
else if(handheld && params.get('mode')==='crew' && isCode(code) && !pairing.load(key())) {
  input.value=code
  form.hidden=false
  change.hidden=false
  notice('Join as crew','Choose a station in Controls. To use this screen as a display too, connect it and ask the host to approve pairing.')
} else if(isCode(code))void connect()
else choose()
