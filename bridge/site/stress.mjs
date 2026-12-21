// Full, silent Huge Battlefield run. Local build, real WebSockets through the
// checked-in relay, no external services. See docs/battlefield.md.
import assert from 'node:assert/strict'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createReadStream} from 'node:fs'
import {mkdtemp,rm,stat} from 'node:fs/promises'
import {createServer} from 'node:http'
import {createServer as reserve} from 'node:net'
import {tmpdir} from 'node:os'
import {extname,join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {parseArgs} from 'node:util'
import {chromium,webkit} from 'playwright'

const {values:{browser:name,camera,seconds:duration,import:fromFile,sustained}}=parseArgs({options:{
  browser:{type:'string',default:'webkit'},camera:{type:'string',default:'bridge'},seconds:{type:'string',default:'60'},
  import:{type:'boolean',default:false},sustained:{type:'boolean',default:false},
}})
const file=sustained?'../examples/scenario_continuous_battlefield.lua':'../../scripts/scenario_99_battlefield.lua'
const preset=sustained?'10 minutes':'Huge'
const seconds=Number(duration)
assert.ok(['webkit','chromium'].includes(name) && ['bridge','chase'].includes(camera))
assert.ok(Number.isSafeInteger(seconds) && seconds>=10 && seconds<=600)
const local='127.0.0.1', base='/EmptyEpsilon-TV/', temp=await mkdtemp(join(tmpdir(),'eetv-fleet-'))
const types={'.js':'application/javascript','.html':'text/html','.json':'application/json','.css':'text/css',
  '.webp':'image/webp','.png':'image/png','.gif':'image/gif','.woff2':'font/woff2','.svg':'image/svg+xml','.wasm':'application/wasm'}
let origin,browser,relay
const server=createServer(async(req,res)=>{
  const end=code=>{res.writeHead(code);res.end()}
  try {
    let id=decodeURIComponent(new URL(req.url,origin).pathname)
    if(req.method!=='GET'||!id.startsWith(base)||id.includes('..')||id.includes('\\')||/\.(wav|mp3|ogg)$/i.test(id))return end(403)
    if(id.endsWith('/'))id+='index.html'
    const file=join(temp,id), info=await stat(file)
    if(!info.isFile())return end(404)
    const size=info.size
    const headers={'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':size,'Accept-Ranges':'bytes'}
    let range
    if(req.headers.range) {
      const found=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
      if(!found)return end(416)
      const start=Number(found[1]),endByte=found[2]?Math.min(size-1,Number(found[2])):size-1
      if(start>endByte)return end(416)
      range={start,end:endByte}
      headers['Content-Length']=endByte-start+1
      headers['Content-Range']='bytes '+start+'-'+endByte+'/'+size
    }
    res.writeHead(range?206:200,headers)
    createReadStream(file,range).on('error',()=>res.destroy()).pipe(res)
  } catch {end(404)}
})

async function host() {
  server.listen(0,local)
  await once(server,'listening')
  origin='http://'+local+':'+server.address().port
  const unused=reserve().listen(0,local)
  await once(unused,'listening')
  const port=unused.address().port
  await new Promise(resolve=>unused.close(resolve))
  const url=local+':'+port
  const env={...process.env,EPSILON_RELAY:'ws://'+url+'/v1'}
  execFileSync(process.execPath,[join(import.meta.dirname,'build.mjs'),join(temp,base)],{env,stdio:'inherit'})
  relay=spawn('bun',[join(import.meta.dirname,'relay/server.ts')],{
    stdio:'inherit',env:{PATH:process.env.PATH,EPSILON_ORIGIN:origin,EPSILON_BIND:local,PORT:String(port)},
  })
  let error
  relay.on('error',e=>{error=e})
  for(let i=0;i<120;i++) {
    if(error)throw error
    if(relay.exitCode!==null)break
    if((await fetch('http://'+url+'/health').catch(()=>null))?.ok)return
    await delay(25)
  }
  throw Error('Local relay did not start. Install Bun and check the loopback port.')
}

// WebKit headless can cap animation frames at 30 Hz. Measure a blank page on
// this machine, actual WebGL frames, changed camera offsets and simulation time
// separately so identical draws or a slow simulation cannot inflate the result.
function instrument(role) {
  window.AudioContext=window.webkitAudioContext=window.Audio=undefined
  HTMLMediaElement.prototype.play=function(){this.muted=true;return Promise.resolve()}
  Object.defineProperty(navigator,'mediaDevices',{value:undefined})
  window.RTCPeerConnection=window.webkitRTCPeerConnection=undefined
  if(role==='phone') {
    window.received=[]
    const parse=JSON.parse
    let packed=0, waiting=false
    JSON.parse=(...args)=>{
      const data=parse(...args)
      if(data?.kind==='packed')packed=args[0].length
      if(data?.kind==='delta'||data?.kind==='frame') {
        const g=data.state?.game||data.fields
        if(data.kind==='frame'||g?.classicWaiting!==undefined)waiting=!!g?.classicWaiting
        window.received.push({at:performance.now(),revision:data.revision,kind:data.kind,
          time:g?.time,waiting,bytes:packed||args[0].length})
        packed=0
      }
      return data
    }
    return
  }
  if(role==='tv')window.Worker=class extends Worker {
    constructor(...args) {
      super(...args)
      this.addEventListener('message',({data})=>{
        const g=data.type==='emit'&&data.args[0]?.game,p=g?.player
        if(!p)return
        if(window.initialCount===undefined) {
          window.initialCount=g.objects.length
          window.initialShips=g.objects.filter(o=>o.classicType==='CpuShip').length
        }
        if(g.time<600) {
          let ships=0
          for(const o of g.objects)if(o.classicType==='CpuShip')ships++
          window.minShips=Math.min(window.minShips??ships,ships)
          window.maxShips=Math.max(window.maxShips??ships,ships)
          window.samples=(window.samples??0)+1
        }
        window.highWater=Math.max(window.highWater||0,g.projectiles?.length||0)
        window.latest={t:g.time,objects:g.objects.length,speed:p.speed,x:p.x,y:p.y,throttle:p.throttle,course:p.course,hull:p.hull}
      })
    }
  }
  const gl=WebGL2RenderingContext.prototype, clear=gl.clear, uniform=gl.getUniformLocation, matrix=gl.uniformMatrix4fv
  const views=new WeakSet(),offscreen=new WeakSet(),auxViews=new WeakSet()
  const bind=gl.bindFramebuffer
  let auxFrames=0,auxMoves=0,auxOffset,auxDraw,auxUpdate
  // A live pursuit view now draws to its own texture in the same context
  // as the frame. Count it separately from both the bow and the bulkhead.
  gl.bindFramebuffer=function(target,framebuffer) {
    if (this.canvas.id==='viewscreen' && target!==this.READ_FRAMEBUFFER) {
      if (framebuffer) offscreen.add(this)
      else offscreen.delete(this)
    }
    return bind.apply(this,arguments)
  }
  let t=0,when=0,frames=0,times=[],moves=0,lastOffset,lastUpdate
  const sample=ms=>{t=ms;frames++;requestAnimationFrame(sample)}
  requestAnimationFrame(sample)
  const exterior=canvas=>['space','exterior'].includes(canvas.id)
  gl.getUniformLocation=function(program,key) {
    const location=uniform.apply(this,arguments)
    if(key==='viewMatrix'&&location&&exterior(this.canvas))views.add(location)
    if(key==='viewMatrix' && location && this.canvas.id==='viewscreen')auxViews.add(location)
    return location
  }
  gl.uniformMatrix4fv=function(location,transpose,data) {
    if(views.has(location)) {
      const v=data[14]+data[12]
      if(lastUpdate!==t&&Math.abs(v-(lastOffset??v))>1e-5) { moves++;lastUpdate=t }
      lastOffset=v
    }
    if(offscreen.has(this) && auxViews.has(location)) {
      const offset=data[14]+data[12]
      if(auxUpdate!==t && Math.abs(offset-(auxOffset??offset))>1e-5){auxMoves++;auxUpdate=t}
      auxOffset=offset
    }
    return matrix.apply(this,arguments)
  }
  gl.clear=function(){
    if(exterior(this.canvas)&&times.at(-1)!==t)times.push(t)
    if(offscreen.has(this) && auxDraw!==t){auxFrames++;auxDraw=t}
    return clear.apply(this,arguments)
  }
  window.begin=()=>{when=performance.now();times=[];moves=frames=auxFrames=auxMoves=0}
  window.metrics=()=>{
    const elapsed=(performance.now()-when)/1000
    const dt=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b)
    const hz=n=>+(n/elapsed).toFixed(2)
    const c=document.querySelector('#space,#exterior')
    const projection=document.getElementById('viewscreen')?.dataset.projection
    return {projection,projectedDraw:hz(auxFrames),projectedMotion:hz(auxMoves),refresh:hz(frames),draw:hz(times.length),motion:hz(moves),p95:dt[Math.floor(dt.length*.95)],
      p99:dt[Math.floor(dt.length*.99)],maxGap:dt.at(-1),gapsOver200ms:dt.filter(v=>v>200).length,
      canvas:c?[c.width,c.height]:null,game:window.latest,initial:window.initialCount,
      ships:window.initialShips,minShips:window.minShips,maxShips:window.maxShips,
      samples:window.samples,peakMissiles:window.highWater}
  }
}

const errors=[]
async function page(width,height,role) {
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:role==='tv'?2:1,permissions:[],hasTouch:role==='phone'})
  await p.addInitScript(instrument,role)
  await p.route('**',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
  p.setDefaultTimeout(20000)
  p.on('pageerror',e=>errors.push(role+' '+e.message))
  return p
}
const click=(p,id)=>p.locator(id).first().click()
const wait=(p,id)=>p.locator(id).first().waitFor({state:'visible'})
const roles=['helm','engineering','captain','comms','science','weapons']
async function joinCrew(root,code) {
  const crew={}
  for(const role of roles) {
    const phone=crew[role]=await page(844,390,'phone')
    await phone.goto(root+'join/#'+code)
    await phone.locator('#name').fill(role)
    await click(phone,'.tile[data-value='+role+']')
    await click(phone,'#join button[type=submit]:enabled')
    await wait(phone,'.role-select')
    if(role!=='helm')assert.equal(await phone.locator('[data-value=screens]').count(),0)
  }
  return crew
}
async function pair(root,code,tv) {
  const screen=await page(1920,1080,'projector')
  await screen.goto(root+'screen/')
  await screen.locator('#room-code').fill(code)
  await click(screen,'#room button[type=submit]')
  await wait(screen,'#code')
  assert(await screen.locator('#projection').isHidden())
  await click(tv,'.launch [data-value=settings]')
  await tv.locator('select[data-setting=camera]').selectOption(camera)
  await click(tv,'[data-value=screens]')
  await wait(tv,'[data-sc=pair]')
  assert.equal(await tv.locator('[data-sc=pair] b').first().textContent(),await screen.locator('#code').textContent())
  await click(tv,'[data-sc=pair]')
  await tv.locator('#sc-apply input').fill('Starboard')
  await tv.locator('#sc-apply select').selectOption('starboard-triple')
  await click(tv,'#sc-apply button[type=submit]')
  await wait(tv,'[data-sc=test]')
  await wait(screen,'#projection')
  await screen.reload()
  await wait(screen,'#projection')
  await click(tv,'[data-sc=tab][data-value=camera]')
  await wait(tv,'[data-position=camera]')
  const mount=tv.locator('[data-field=eyeMount]')
  const original=await mount.inputValue()
  await mount.selectOption({label:'Port · forward'})
  await tv.waitForFunction(()=>document.querySelector('[data-field=side]')?.value==='port')
  await click(tv,'[data-sc=undo]')
  await tv.waitForFunction(expected=>document.querySelector('[data-field=eyeMount]')?.value===expected,original)
  await click(tv,'[data-sc=test][data-value=grid]')
  await wait(screen,'#alignment')
  await tv.keyboard.press('Escape')
  if(await tv.locator('dialog[open] [data-act=close]').count())await click(tv,'dialog[open] [data-act=close]')
  return screen
}
async function fly(helm) {
  // WebKit can leave a touch edit at input without a native change.
  // A synthetic pair of DOM events would miss a stationary ship.
  async function drive(key,fraction) {
    const selector='[data-slider='+key+']:enabled'
    await wait(helm,selector)
    const {x,y,width,height}=await helm.locator(selector).first().boundingBox()
    const tall=height>width
    await helm.touchscreen.tap(x+width*(tall?.5:fraction),y+height*(tall?1-fraction:.5))
  }
  await drive('course',178/359)
  await drive('throttle',.98)
}

// Select a distant visible contact that isn't in the full-detail list yet.
async function track(phone,role) {
  const scope=phone.locator('svg[data-scope='+role+']')
  await wait(phone,'svg[data-scope='+role+'] [data-blips]')
  const spot=await scope.evaluate(svg=>{
    const marks=[...svg.querySelectorAll('[data-blips] path')].flatMap(path=>
      [...path.getAttribute('d').matchAll(/M(-?[0-9.]+) (-?[0-9.]+)/g)].map(m=>[Number(m[1]),Number(m[2])]))
    marks.sort((a,b)=>Math.hypot(...b)-Math.hypot(...a))
    const coords=marks.find(([x,y])=>Math.hypot(x,y)<92)
    if(!coords)throw Error('Radar has no distant fleet marks')
    const point=new DOMPoint(...coords).matrixTransform(svg.getScreenCTM())
    return {x:point.x,y:point.y,count:marks.length}
  })
  const known=await phone.locator('.classic-sensors [data-act=focus]').evaluateAll(buttons=>buttons.map(b=>b.dataset.value))
  await phone.touchscreen.tap(spot.x,spot.y)
  await phone.waitForFunction(ids=>{
    const b=document.querySelector('.classic-sensors [data-act=focus][aria-pressed=true]')
    return b && !ids.includes(b.dataset.value)
  },known)
  return spot.count
}

async function startBattle(tv,helm) {
  await click(tv,'.launch [data-value=scenario]')
  if(fromFile) {
    await click(tv,'[data-value=originals]')
    await tv.locator('[data-scripts=files]').setInputFiles(join(import.meta.dirname,file))
    const setting=tv.locator('[data-classic-option][data-mission^="import-"]')
    await setting.selectOption({label:preset})
    await wait(tv,'.classic-rules')
    await click(tv,'.classic-rules summary')
    const seed=tv.locator('[data-classic-rule=seed]')
    await seed.fill('19023')
    await seed.press('Tab')
    // Reopen on the other device so the checks use the host's saved
    // values, not just the contents of the TV's input elements.
    await click(helm,'[data-value=scenario]')
    await click(helm,'[data-value=originalSetup]')
    await wait(helm,'[data-classic-option][data-mission^="import-"]')
    await helm.waitForFunction(()=>document.querySelector('[data-classic-rule=seed]')?.value==='19023')
  } else await click(tv,'[data-value=originalSetup]')
  const admin=fromFile?helm:tv
  await wait(admin,'[data-classic-option]')
  assert.equal(await admin.locator('[data-classic-option] option:checked').first().innerText(),preset)
  assert.equal(await admin.locator('[data-classic-rule=seed]').inputValue(),'19023')
  await click(admin,'.scenario-setup [data-act=start]')
}

async function run() {
  await host()
  browser=await ({chromium,webkit})[name].launch({headless:true,executablePath:process.env.BROWSER_PATH,
    args:name==='chromium'?['--mute-audio','--disable-background-networking','--disable-renderer-backgrounding',
      '--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']:[]})
  const root=origin+base
  const tv=await page(1510,795,'tv')
  await tv.goto('about:blank')
  await tv.evaluate(()=>window.begin())
  await delay(1500)
  const baseline=await tv.evaluate(()=>window.metrics().refresh)
  const mission=sustained?'continuous':'legacy-99_battlefield&Enemies=Huge'
  await tv.goto(root+(fromFile?'tv/':'tv/?mission='+mission+'&seed=19023'))
  await wait(tv,'.web-invite img')
  const code=(await tv.locator('.room-code b').first().innerText()).replace(/\s/g,'')
  const crew=await joinCrew(root,code),phones=Object.values(crew)
  const screen=await pair(root,code,tv)
  await startBattle(tv,crew.helm)
  await screen.locator('#alignment').waitFor({state:'hidden'})
  await click(crew.helm,'[data-act=classicLaunch]')
  await Promise.all(phones.map(async p=>{
    await wait(p,'.phone.console:not(:has(.boarding-list)), .boarding-list form button:enabled')
    if(await p.locator('.boarding-list form button:enabled').count())await click(p,'.boarding-list form button:enabled')
  }))
  await fly(crew.helm)
  await tv.bringToFront()
  await tv.waitForFunction(()=>window.latest?.throttle===100 && window.latest.speed>0 && Math.abs(window.latest.course-178)<=3)
  const marks=await Promise.all(['science','comms'].map(role=>track(crew[role],role)))
  const started=await tv.evaluate(()=>window.latest)
  console.error(JSON.stringify({name,camera,baseline,marks,started}))
  const start=performance.now()
  await Promise.all([tv,screen].map(p=>p.evaluate(()=>window.begin())))
  await Promise.all(phones.map(p=>p.evaluate(()=>{window.received=[];window.began=performance.now()})))
  let launches=1
  for(let s=0;s<seconds;s+=2) {
    await delay(Math.max(0,start+Math.min(seconds,s+2)*1000-performance.now()))
    if(await crew.helm.locator('[data-act=classicLaunch]').count()) {
      await click(crew.helm,'[data-act=classicLaunch]')
      await fly(crew.helm)
      launches++
    }
    if((s+2)%10===0)console.error(JSON.stringify(await tv.evaluate(()=>window.metrics())))
  }
  const [front,wall]=await Promise.all([tv,screen].map(p=>p.evaluate(()=>window.metrics())))
  const station=await Promise.all(phones.map(p=>p.evaluate(()=>{
    const samples=[window.began,...window.received.map(s=>s.at),performance.now()]
    const gaps=samples.slice(1).map((v,i)=>v-samples[i])
    const peak=gaps.indexOf(Math.max(...gaps))
    const sorted=gaps.slice().sort((a,b)=>a-b)
    const frame=s=>s&&[s.kind,s.revision,s.time?.toFixed(2),s.waiting,s.bytes]
    return {hz:+(window.received.length*1000/(samples.at(-1)-samples[0])).toFixed(2),
      p95Gap:Math.round(sorted[Math.floor(sorted.length*.95)]),maxGap:Math.round(gaps[peak]),
      gapAt:+((samples[peak]-samples[0])/1000).toFixed(2),
      before:frame(window.received[peak-1]),after:frame(window.received[peak]),
      disconnected:!!document.querySelector('.web-reconnect[open]')}
  })))
  const simulated=front.game.t-started.t
  console.log(JSON.stringify({name,camera,fromFile,sustained,seconds,simulated,launches,baseline,front,wall,
    stations:Object.fromEntries(roles.map((role,i)=>[role,station[i]]))}))
  assert.deepEqual(errors,[])
  if(camera==='chase') {
    assert.equal(front.projection,'chase/front')
    assert.ok(front.projectedDraw>0 && front.projectedMotion>0)
  }
  assert.equal(front.initial,sustained?1000:1098)
  assert.equal(front.ships,sustained?1000:1066)
  if(sustained) {
    assert.equal(front.minShips,1000)
    assert.equal(front.maxShips,1000)
  }
  assert.ok(simulated>0 && Math.hypot(front.game.x-started.x,front.game.y-started.y)>0)
  if(seconds>=(sustained?60:30))assert.ok(front.peakMissiles>0)
  for(const stats of [front,wall])assert.ok(stats.draw>0 && stats.motion>0)
  for(const phone of station)assert.ok(phone.hz>=1 && phone.maxGap<5000 && !phone.disconnected)
  await click(crew.helm,'.admin-btn')
  for(const selector of ['[data-value=screens]','[data-sc=edit]','[data-sc=tab][data-value=device]',
    '[data-sc=remove]','[data-sc=confirm]'])await click(crew.helm,selector)
  await wait(screen,'#code')
  assert(await screen.locator('#projection').isHidden())
  assert.deepEqual(errors,[])
}

try {await run()} finally {
  await browser?.close()
  relay?.kill()
  server.closeAllConnections()
  server.close()
  await rm(temp,{recursive:true,force:true})
}
