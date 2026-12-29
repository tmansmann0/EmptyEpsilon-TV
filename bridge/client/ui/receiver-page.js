import {projectionMatrix} from '../screens.js'

const byId=id=>document.getElementById(id)
const pair=byId('pair'),projection=byId('projection'),full=byId('fullscreen')
let receiver,loading,last,awake
function dimensions(){
  return {width:innerWidth,height:innerHeight}
}
function notice(title,hint='',code='') {
  hide()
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
  if(!e.target.closest?.('input,textarea,select') && e.key.toLowerCase()==='f' && !e.ctrlKey && !e.metaKey)void fullscreen()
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
  const {shipId,shipName,test}=state.screen
  if (shipId && !state.game && state.status!=='lobby' && test==='off') {
    const title=shipName||'Assigned ship'
    if (pair.hidden || byId('title').textContent!==title)
      notice(title,'Waiting for the assigned ship.')
    return
  }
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

function hide() {
  last=null
  receiver?.update(null)
  projection.hidden=true
}
window.addEventListener('resize',transform)
window.addEventListener('pagehide',()=>awake?.release())
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
export {byId,pair,dimensions,notice,wake,display,hide}
