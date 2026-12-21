import {radarView} from '../main-screen.js'

const windowMs=4000

// One fixed ring per clock. Drawing touches two numbers and a cursor.
// Scanning and sorting samples only happens when Settings requests them.
function series(size,simulation=false) {
  const times=new Float64Array(size)
  const values=simulation?new Float64Array(size):null
  let count=0,head=0,since=0
  const reset=ms=>{count=head=0;since=ms}
  function record(ms,value) {
    const last=(head+size-1)%size
    if(count && (ms<times[last] || values && value<values[last]))reset(ms)
    if(count && values && value===values[last])return
    if(count && ms===times[last]) {
      if(values)values[last]=value
      return
    }
    times[head]=ms
    if(values)values[head]=value
    head=(head+1)%size
    count=Math.min(count+1,size)
  }
  function read(now) {
    if(now-since<1000)return null
    const last=(head+size-1)%size
    let first=last,n=0
    const intervals=[]
    while(n<count) {
      const i=(last-n+size)%size
      if(times[i]<now-windowMs)break
      if(n && !values)intervals.push(times[first]-times[i])
      first=i
      n++
    }
    if(n<2)return {hz:0,p95:null,speed:0}
    // Don't carry a last good rate through an actual stall. Allow one
    // ordinary interval between the last sample and the menu refresh.
    const span=times[last]-times[first]
    const idle=now-times[last]
    const duration=idle>Math.max(250,span*2/(n-1))?span+idle:span
    const hz=1000*(n-1)/duration
    if(values)return {hz,speed:1000*(values[last]-values[first])/duration}
    intervals.sort((a,b)=>a-b)
    return {hz,p95:intervals[Math.ceil(intervals.length*.95)-1]}
  }
  return {reset,record,read}
}

function mode(state,hidden) {
  if(hidden)return 'hidden'
  if(!state?.game || state.status==='lobby')return 'inactive'
  if(state.status!=='running' || state.replay?.hold || state.game.classicScriptPaused)return 'paused'
  if(state.game.hail?.onScreen)return 'hail'
  if(radarView(state.game.view))return 'radar'
  return 'active'
}
const running=m=>m==='active'||m==='radar'||m==='hail'

export function renderStats() {
  const frames=series(512),clock=series(256,true)
  let status='inactive',backend='starting',width=0,height=0,at=-Infinity,cached
  function update(ms,state,hidden=false,reset=false) {
    const next=mode(state,hidden)
    if(reset || next!==status) {
      frames.reset(ms)
      if(reset || running(next)!==running(status))clock.reset(ms)
      at=-Infinity
      status=next
    }
    const time=state?.game?.time
    if(running(status) && Number.isFinite(time))clock.record(ms,time)
  }
  function device(ms,key,w=0,h=0) {
    if(key!==backend)frames.reset(ms)
    backend=key
    width=w
    height=h
    at=-Infinity
  }
  function drawn(ms) {
    if(status==='active' && width>0 && height>0)frames.record(ms)
  }
  function read(now) {
    if(now>=at && now-at<500)return cached
    const reason=status!=='active'?status:!width||!height?backend==='failed'?'failed':'starting':null
    const frame=reason?null:frames.read(now)
    const simulation=running(status)?clock.read(now):null
    at=now
    return cached={width,height,backend,reason:reason||(!frame?'warming':null),
      fps:frame?.hz??null,p95:frame?.p95??null,speed:simulation?.speed??null,updates:simulation?.hz??null}
  }
  return {update,device,drawn,read}
}

// The main renderer and its Settings panel share this instance in their
// own JS realm. Neither samples nor rendered values enter room snapshots.
let local
export function startRenderStats() {
  local=renderStats()
  return local
}

const reasons={
  inactive:'Exterior inactive',paused:'Mission paused',hidden:'Tab hidden',
  hail:'Transmission on screen',radar:'Radar on screen',failed:'Graphics unavailable',
  starting:'Starting renderer',warming:'Collecting first second'
}
// Inspect the TV's current world only while Settings is open. Station
// radar sweeps contain a different set of contacts and can omit ships.
function fleetReadout(game) {
  if(!game.classic || !Array.isArray(game.objects))return ''
  let ships=0
  for(const object of game.objects)if(object.classicType==='CpuShip')ships++
  const shots=game.projectiles?.length??0
  return `<div class="fleet-load">
    <span>${ships.toLocaleString('en-US')} CPU ship${ships===1?'':'s'}</span>
    <span>${shots.toLocaleString('en-US')} projectile${shots===1?'':'s'} in flight</span>
  </div>`
}
export function renderReadout(state,stats=local) {
  if(!state.tv || !state.game || !['running','paused'].includes(state.status))return ''
  const data=stats?.read(performance.now())??{reason:'starting'}
  const backend=data.backend==='webgpu-fsr2'?'WebGPU · FSR 2':data.backend==='webgl'?'WebGL 2':''
  const format=(value,digits,unit)=>Number.isFinite(value)?value.toFixed(digits)+unit:'—'
  const field=(title,value)=>'<div><dt>'+title+'</dt><dd>'+value+'</dd></div>'
  const detail=reasons[data.reason]||'Last 4 seconds'
  return `<section class="render-stats" aria-label="TV performance">
    <div><strong>TV performance</strong><span>${backend}</span></div>
    <dl>
      ${field('Exterior',format(data.fps,1,' fps'))}
      ${field('Frame p95',format(data.p95,1,' ms'))}
      ${field('Canvas',data.width&&data.height?data.width+'×'+data.height:'—')}
      ${field('Simulation',format(data.speed,2,'×'))}
    </dl>
    <small>${detail}${data.updates!=null?' · '+format(data.updates,1,' state updates/s'):''}</small>
    ${fleetReadout(state.game)}
  </section>`
}
