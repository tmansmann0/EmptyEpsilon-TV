import {byId,pair,dimensions,notice,wake,display,hide} from './receiver-page.js'
import {fleetDisplay} from './fleet-display.js'
import {crewInvite} from '../fleet-invite.js'

const params=new URLSearchParams(location.search)
const slot=params.get('slot'),fleetMode=params.get('fleet')==='1'
const room=byId('room'),input=byId('room-code'),change=byId('change')
const code=crewInvite(params.get('room')).code
const key='epsilon-screen-'+(/^[\w-]{1,32}$/.test(slot||'')?slot:'default')+(fleetMode?':fleet:'+code:'')
const storage=()=>fleetMode?sessionStorage:localStorage
let token='',persistent=true
try { token=storage().getItem(key)||'' }
catch {persistent=false}
let socket,reconnect,delay=400,leaving=false
const send=action=>{if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(action))}
const fleet=fleetMode?fleetDisplay(send,choose):null

function choose(message) {
  if(socket) {socket.onclose=null;socket.close();socket=null}
  clearTimeout(reconnect)
  fleet?.reset()
  room.hidden=false
  change.hidden=true
  notice('Join multiplayer',message||'Enter the code from the host’s Multiplayer lobby.')
  input.focus()
}
if(fleet) {
  input.setAttribute('aria-label','Multiplayer code')
  input.placeholder='Multiplayer code'
  room.querySelector('button').textContent='Join multiplayer'
  change.onclick=()=>{
    try { storage().removeItem(key) } catch {}
    token=''
    choose()
  }
  room.addEventListener('submit',event=>{
    event.preventDefault()
    const entry=crewInvite(input.value)
    if(!entry.valid||entry.ship||!/^[A-HJ-NP-Z2-9]{8}$/.test(entry.code))return choose('Enter the eight-character multiplayer code.')
    params.set('room',entry.code)
    location.search=params.toString()
  })
}

function open(){
  const scheme=location.protocol==='https:'?'wss':'ws'
  socket=new WebSocket(scheme+'://'+location.host+'/screens')
  socket.onopen=()=>{
    delay=400
    send({type:'screenHello',token,...dimensions(),...(fleet&&{fleetCode:code})})
    void wake()
  }
  socket.onmessage=({data})=>{
    if(!byId('retry').hidden)return
    const msg=JSON.parse(data)
    if(fleet?.receive(msg))return
    switch(msg.type){
      case 'screenToken':
        token=msg.token
        try {
          if(token)storage().setItem(key,token)
          else storage().removeItem(key)
        } catch { persistent=false }
        break
      case 'screenPending':
        notice('Pair this screen',
          'On the bridge admin or main TV, open Settings → Screens & projectors and select this code.'+
          (persistent?(slot?' Bookmark this tab to reopen this screen.':''):' Storage is disabled, so this pairing lasts until you reload.'),msg.code)
        break
      case 'screenState': if(!fleet?.waiting(msg.state))display(msg.state);break
      case 'error': notice('Waiting for the bridge',msg.message); break
    }
  }
  socket.onclose=({code})=>{
    if(leaving)return
    if(code===4000){
      notice('Screen open elsewhere','Another window is using this screen. You can give this window its own view.')
      byId('separate').hidden=false
      return
    }
    // A lost projector connection must never light up a wall with error text.
    // Also invalidate an in-flight import so it can't resurrect the last
    // state if the socket was lost during the first shader load.
    hide()
    if(!pair.hidden)notice('Reconnecting to the bridge…')
    reconnect=setTimeout(open,delay)
    delay=Math.min(5000,delay*1.7)
  }
}
let resizeTimer
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(()=>{
    send({type:'screenSize',...dimensions()})
  },150)
})
window.addEventListener('pagehide',()=>{
  leaving=true
  clearTimeout(reconnect)
  socket?.close()
})
if(fleet) {
  if(/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {change.hidden=false;open()}
  else choose()
} else open()
