import {createWindowRenderer} from '../../client/space/windows/display.js'
import {screenConfig} from '../../client/screens.js'
const el=id=>document.getElementById(id)
const stage=el('stage'),canvas=el('sky'),clock=el('clock'),ticker=el('ticks'),panel=el('panel')
const motion=matchMedia('(prefers-reduced-motion:reduce)')
const state={settings:{quality:'auto',reduced:motion.matches},screen:{test:'off'},status:'lobby',game:null}
let renderer,preset='starboard-long',start,previous=-1000,edge=true,init,show=false,failed=false
let count=0,fpsAt=0,atFrame=0
const stamp=now=>String(Math.round(now-init)%1000000).padStart(6,'0')
function configure(){
 state.screen.config=screenConfig({preset})
 renderer.configure(state,1920,1080)
 el('res').textContent=canvas.width+' × '+canvas.height
}
function failure(e){
 console.error(e)
 failed=true
 el('trouble').hidden=false
 el('fps').textContent='No WebGL'
 clock.hidden=true
 el('timer').disabled=true
 el('damage').disabled=el('restart').disabled=true
}
function frame(now){
 if(failed)return
 if(init==null){init=now;start=now;fpsAt=now}
 if(now-previous>=1000/30-1){
   try{
    if(edge){configure();edge=false}
    const dt=Math.max(0,Math.min((now-previous)/1000,.1))
    renderer.draw(state,dt,((now-start)/1000)%21,0,motion.matches)
    if(show)ticker.textContent=stamp(now)
    previous=now;count++
    if(now-fpsAt>1690){
     el('fps').textContent=Math.round((count-atFrame)*1000/(now-fpsAt))+' FPS'
     fpsAt=now;atFrame=count
    }
   }catch(e){return failure(e)}
 }
 requestAnimationFrame(frame)
}
function setClock(){
 if(failed)return
 show=!show;clock.hidden=!show
 el('timer').setAttribute('aria-pressed',String(show))
 el('label').textContent=show?'Clock on':'Clock off'
}
const full=()=>Boolean(document.fullscreenElement||document.webkitFullscreenElement||document.body.classList.contains('max'))
function resize(){
 el('expandText').textContent=full()?'Exit full screen':'Full screen'
 el('expand').setAttribute('aria-pressed',String(full()))
}
async function toggleFull(){
 if(document.body.classList.contains('max'))document.body.classList.remove('max')
 else if(full())await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
 else{
  try{await (stage.requestFullscreen||stage.webkitRequestFullscreen).call(stage)}
  catch{document.body.classList.add('max')}
 }
 resize()
}
document.addEventListener('fullscreenchange',resize)
document.addEventListener('webkitfullscreenchange',resize)
function choose(shape){
 preset='starboard-'+shape
 for(const btn of document.querySelectorAll('[data-shape]'))btn.setAttribute('aria-pressed',String(btn.dataset.shape===shape))
 edge=true
}
function setDamage(on){
 if(failed)return
 state.screen.test=on?'damage':'off'
 el('damage').setAttribute('aria-pressed',String(on))
 el('damage').textContent=on?'Stop test':'Test damage'
 el('restart').hidden=!on
 canvas.setAttribute('aria-label',on?'Starboard projection showing simulated impacts and repairs on a 21-second loop':
   'Starboard windows looking out into empty space')
 start=performance.now()
}
const toggleDamage=()=>setDamage(state.screen.test!=='damage')
const restart=()=>setDamage(true)
for(const btn of document.querySelectorAll('[data-shape]'))btn.onclick=()=>choose(btn.dataset.shape)
el('timer').onclick=setClock
el('expand').onclick=toggleFull
el('damage').onclick=toggleDamage
el('restart').onclick=restart
stage.onclick=()=>{if(full())toggleFull()}
document.addEventListener('keydown',event=>{
 if(event.target.matches('input') || event.ctrlKey||event.metaKey||event.altKey||event.repeat)return
 const key=event.key.toLowerCase()
 if(key==='f')toggleFull()
 if(key==='t')setClock()
 if(key==='d')toggleDamage()
 if(key==='1')choose('long')
 if(key==='2')choose('triple')
 if(key==='r')restart()
 if(key==='escape'&&document.body.classList.contains('max'))toggleFull()
})
const local=el('local'),projected=el('projected'),result=el('delta'),feedback=el('feedback')
function readings(){
 const ok=local.value!==''&&projected.value!==''
 const ms=(Number(local.value)-Number(projected.value)+1000000)%1000000
 const reversed=ms>500000
 result.textContent=ok&&!reversed?String(ms):'—'
 feedback.textContent=!ok?'Use numbers from the same photo. Try a few shots during impacts.':reversed?'Check the order. Enter the computer reading first.':
   ms===0?'Both screens show the same frame. Repeat during another impact.':
   'About '+(ms*.03).toFixed(1)+' frames at 30 fps. Try a few photos to see if the delay varies.'
}
for(const field of [local,projected])field.addEventListener('input',()=>{
 field.value=field.value.replace(/[^0-9]/g,'').slice(0,6)
 readings()
})
document.addEventListener('visibilitychange',()=>{if(!document.hidden){fpsAt=performance.now();count=atFrame=0}})
canvas.addEventListener('webglcontextlost',()=>failure('GPU unavailable'))
try{
 renderer=createWindowRenderer(canvas)
 configure();edge=false
 renderer.draw(state,.033,0,0,motion.matches)
 requestAnimationFrame(frame)
}catch(e){failure(e)}
