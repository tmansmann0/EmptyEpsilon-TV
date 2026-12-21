import {byId,pair,dimensions,notice,wake,display,hide} from './receiver-page.js'

const slot=new URLSearchParams(location.search).get('slot')
const key='epsilon-screen-'+(/^[\w-]{1,32}$/.test(slot||'')?slot:'default')
let token='',persistent=true
try { token=localStorage.getItem(key)||'' }
catch {persistent=false}
let socket,reconnect,delay=400,leaving=false

function open(){
  const scheme=location.protocol==='https:'?'wss':'ws'
  socket=new WebSocket(scheme+'://'+location.host+'/screens')
  socket.onopen=()=>{
    delay=400
    socket.send(JSON.stringify({type:'screenHello',token,...dimensions()}))
    void wake()
  }
  socket.onmessage=({data})=>{
    if(!byId('retry').hidden)return
    const msg=JSON.parse(data)
    switch(msg.type){
      case 'screenToken':
        token=msg.token
        try {
          if(token)localStorage.setItem(key,token)
          else localStorage.removeItem(key)
        } catch { persistent=false }
        break
      case 'screenPending':
        notice('Pair this screen',
          'On the bridge admin or main TV, open Settings → Screens & projectors and select this code.'+
          (persistent?(slot?' Bookmark this tab to reopen this screen.':''):' Storage is disabled, so this pairing lasts until you reload.'),msg.code)
        break
      case 'screenState': display(msg.state);break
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
    if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:'screenSize',...dimensions()}))
  },150)
})
window.addEventListener('pagehide',()=>{
  leaving=true
  clearTimeout(reconnect)
  socket.close()
})
open()
