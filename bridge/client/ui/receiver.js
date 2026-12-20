import {projectionMatrix} from '../screens.js'

const byId=id=>document.getElementById(id)
const pair=byId('pair'),projection=byId('projection'),full=byId('fullscreen')
const slot=new URLSearchParams(location.search).get('slot')
const key='epsilon-screen-'+(/^[\w-]{1,32}$/.test(slot||'')?slot:'default')
let token='',persistent=true
try { token=localStorage.getItem(key)||'' }
catch {persistent=false}
let receiver,loading,last,socket,reconnect,delay=400,awake,leaving=false

function dimensions(){
  return {width:innerWidth,height:innerHeight}
}
function notice(title,hint='',code='') {
  last=null
  receiver?.update(null)
  projection.hidden=true
  pair.hidden=false
  byId('title').textContent=title
  byId('hint').textContent=hint
  byId('code').hidden=!code
  byId('code').textContent=code
}
async function wake() {
  if(document.hidden || !navigator.wakeLock || awake)return
  try {
    awake=await navigator.wakeLock.request('screen')
    awake.addEventListener('release',()=>{awake=null},{once:true})
  } catch { /* Wake locks require a secure context and device support. */ }
}
async function fullscreen() {
  try {
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { /* Browser or kiosk may already own the screen. */ }
  void wake()
}
full.hidden=!document.fullscreenEnabled
full.onclick=fullscreen
projection.addEventListener('click',()=>{if(!document.fullscreenElement)void fullscreen()})
document.addEventListener('fullscreenchange',()=>{
  full.textContent=document.fullscreenElement?'Exit full screen':'Full screen'
})
document.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='f' && !e.ctrlKey && !e.metaKey)void fullscreen()
})
document.addEventListener('visibilitychange',wake)
byId('retry').onclick=()=>location.reload()
byId('separate').onclick=()=>{
  const url=new URL(location.href)
  url.searchParams.set('slot',Array.from(crypto.getRandomValues(new Uint32Array(2)),n=>n.toString(36)).join('-'))
  location.replace(url)
}
function transform(){
  if(!last)return
  const {xx,xy,yx,yy,px,py}=projectionMatrix(last.screen.config,innerWidth/innerHeight)
  projection.style.transform=px||py||xy ?
    'matrix3d('+[xx,yx,0,px/innerHeight,xy,yy,0,py/innerHeight,0,0,1,0,0,0,0,1].join(',')+')':'none'
}
function failure(error){
  console.error('Auxiliary display unavailable',error)
  notice('Display unavailable','Check that WebGL 2 is enabled, then try again.')
  byId('retry').hidden=false
}
function display(state){
  const changed=state.screen.config
  if(!last || ['tilt','keystoneX','keystoneY'].some(k=>changed[k]!==last.screen.config[k])){
    last=state
    transform()
  }
  last=state
  if(receiver){
    document.title=state.screen.name+' · EmptyEpsilon TV'
    pair.hidden=true
    projection.hidden=false
    receiver.update(state)
  }else if(!loading){
    pair.hidden=true
    loading=import('../space/windows/display.js').then(({createReceiver})=>{
      receiver=createReceiver(byId('exterior'),byId('alignment'),failure)
      if(last)display(last)
    }).catch(failure)
  }
}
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
    last=null
    receiver?.update(null)
    projection.hidden=true
    if(!pair.hidden)notice('Reconnecting to the bridge…')
    reconnect=setTimeout(open,delay)
    delay=Math.min(5000,delay*1.7)
  }
}
let resizeTimer
window.addEventListener('resize',()=>{
  transform()
  clearTimeout(resizeTimer)
  resizeTimer=setTimeout(()=>{
    if(socket.readyState===WebSocket.OPEN)socket.send(JSON.stringify({type:'screenSize',...dimensions()}))
  },150)
})
window.addEventListener('pagehide',()=>{
  leaving=true
  clearTimeout(reconnect)
  socket.close()
  awake?.release()
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
open()
