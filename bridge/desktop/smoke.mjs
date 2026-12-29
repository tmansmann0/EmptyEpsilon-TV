// Run against an extracted desktop release on the target OS. This exercises
// the packaged runtime, assets, LAN protocol, recording database and the
// native launcher's EOF shutdown mechanism without opening a desktop browser.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { setTimeout as delay } from 'node:timers/promises'

assert.ok(process.argv[2], 'Pass the extracted desktop archive directory.')
const directory = resolve(process.argv[2])
const windows = process.platform === 'win32'
const bundle = join(directory, 'EmptyEpsilon TV.app', 'Contents')
const app = windows ? join(directory, 'app') : join(bundle, 'Resources', 'app')
const node = windows ? join(directory, 'runtime', 'node.exe') : join(bundle, 'Helpers', 'node')
const requireGame = createRequire(join(app, 'package.json'))
const WebSocket = requireGame('ws')

const portLease = createServer()
portLease.listen(0, '127.0.0.1')
await once(portLease, 'listening')
const port = portLease.address().port
await new Promise(ok => portLease.close(ok))
const origin = `http://127.0.0.1:${port}`
const data = await mkdtemp(join(tmpdir(), 'EmptyEpsilon TV smoke-'))

const child = spawn(node, [join(app, 'launch.mjs'), '--headless', '--managed'], {
  stdio: ['pipe', 'inherit', 'inherit'],
  env: { ...process.env, EMPTYEPSILON_TV_DATA_DIR: data, PORT: String(port), BIND: '127.0.0.1',
    LAN_IP: '127.0.0.1', JOIN_HOST: '127.0.0.1', MDNS: '0', TLS_CERT: '', TLS_KEY: '',
    SAVE_DIR: join(data, 'recordings'), AUX_SCREENS: '', WLED_URL: '', OPENAI_API_KEY: '', OPENROUTER_API_KEY: '' }
})
const exited = once(child, 'exit')
exited.catch(() => {})

let tv, crew
function state(socket, predicate) {
  return new Promise((ok, no) => {
    const timer = setTimeout(() => finish(Error('Timed out waiting for a bridge state.')), 5000)
    const message = bytes => {
      const packet = JSON.parse(bytes)
      if (packet.type === 'state' && predicate(packet.state)) finish(null, packet.state)
    }
    const error = reason => finish(reason)
    function finish(reason, value) {
      clearTimeout(timer)
      socket.off('message', message)
      socket.off('error', error)
      if (reason) no(reason)
      else ok(value)
    }
    socket.on('message', message)
    socket.on('error', error)
  })
}

try {
  let ready = false
  for (let attempt = 0; attempt < 100; attempt++) {
    await Promise.race([delay(150), exited.then(() => { throw Error('The packaged host exited before becoming ready.') })])
    try {
      ready = await (await fetch(`${origin}/health`)).text() === 'Ready'
      if (ready) break
    } catch {}
  }
  assert.ok(ready, 'The packaged bridge did not start.')
  for (const path of ['/tv', '/screen', '/fonts/barlow-condensed-latin-600-normal.woff2', '/three/three.module.js', '/assets/logo.svg',
    '/space/projection.js','/space/projected-camera.js','/space/windows/calibration.js','/window-sound.js','/window-foley.js',
    '/peoples.html','/ui/peoples.js','/ui/posting-search.js','/peoples/catalog.js','/assets/callers/cast-swarm.webp',
    '/live-lab.html','/ui/live-lab.js','/peoples/live-voice.js','/combat-styles.js',
    '/assets/voice/parity-hail.mp3','/assets/flags/kraylor.svg','/music.js','/mission-audio.js',
    '/classic/resources/music/ambient/Please,%20answer%20me%20my%20friend.ogg','/classic/resources/music/combat/Dream%20Raid.ogg',
    '/classic/resources/audio/scenario/34/sa_34_WelcomeToTiberius.ogg','/classic/resources/sfx/engine.wav',
    '/classic/scripts/scenario_99_battlefield.lua', '/classic/resources/mesh/Artifact1.obj', '/classic/resources/Nebula1.png']) {
    const response = await fetch(origin + path)
    assert.equal(response.status, 200, path)
    assert.ok((await response.arrayBuffer()).byteLength > 0, path)
  }
  assert.equal((await fetch(`${origin}/.env`)).status, 404)
  assert.deepEqual(await (await fetch(origin+'/api/live-lab/session')).json(), {hasHostKey:false})

  tv = new WebSocket(`${origin.replace('http', 'ws')}/display`, { origin })
  tv.on('error', () => {})
  const display = await state(tv, s => s.tv)
  assert.equal(display.status, 'lobby')
  assert.match(display.room.code, /^[A-Z]{4}$/)
  assert.equal(display.room.url, `${origin}/?room=${display.room.code}`)
  assert.match(Buffer.from(display.room.qr.split(',')[1], 'base64').toString(), /<svg/)

  crew = new WebSocket(`${origin.replace('http', 'ws')}/crew`, { origin })
  crew.on('error', () => {})
  assert.equal((await state(crew, s => s.me === null)).room.code, '')
  const admitted = state(crew, s => s.me?.name === 'Smoke test captain')
  crew.send(JSON.stringify({ type: 'join', name: 'Smoke test captain', role: 'captain', code: display.room.code }))
  assert.equal((await admitted).me.role, 'captain')

  const running = state(tv, s => s.status === 'running' && s.recording && s.selected === display.selected)
  tv.send(JSON.stringify({ type: 'start' }))
  await running
  async function command(action, predicate) {
    const next=state(tv,predicate)
    tv.send(JSON.stringify(action))
    return next
  }
  // Exercise the bundled interpreter and asset root after extraction. A
  // working tutorial alone cannot catch a missing Lua binary or catalogue.
  await command({type:'lobby'},s=>s.status==='lobby')
  await command({type:'select',id:'starboard-light'},s=>s.selected==='starboard-light'&&s.classicOptions)
  const drill=await command({type:'start'},s=>s.status==='running'&&s.game?.classic)
  assert.equal(drill.game.player.shieldStyle,'ion')
  assert.deepEqual(drill.game.objects.map(o=>o.shieldStyle).sort(),['ion','lattice','mottled'])
  await command({type:'lobby'},s=>s.status==='lobby')
  const id='legacy-99_battlefield'
  const chosen=await command({type:'select',id},s=>s.selected===id&&s.classicOptions)
  const huge=chosen.classicOptions.settings[0].options.findIndex(o=>o.value==='Huge')
  assert.ok(huge>=0)
  await command({type:'classicOption',id,key:0,value:huge},s=>s.classicOptions?.values.Enemies==='Huge')
  const fleet=await command({type:'start'},s=>s.status==='running'&&s.recording&&s.game?.classic)
  assert.equal(fleet.game.objects.filter(o=>o.classicType==='CpuShip').length,1066)
  await command({type:'classicSpawn',id:'Atlantis',x:0,y:24},s=>s.game?.player?.classicTemplate==='Atlantis')
  const advanced=await state(tv,s=>s.game?.time>fleet.game.time)
  assert.ok(!advanced.game.classicScriptError)
  await command({type:'lobby'},s=>s.status==='lobby')
  const extra=await command({type:'select',id:'continuous'},s=>s.selected==='continuous'&&s.classicOptions)
  assert.equal(extra.classicOptions.values.Reserves,'10 minutes')
  const fight=await command({type:'start'},s=>s.status==='running'&&s.recording&&s.game?.classic)
  assert.equal(fight.game.objects.filter(o=>o.classicType==='CpuShip').length,1000)
  const control=fight.game.classicGM.buttons.find(b=>b.label==='Fleet report')
  const report=await command({type:'classicGM',id:control.id},s=>s.game?.classicGM?.message?.includes('Replacements'))
  assert.match(report.game.classicGM.message,/Human Navy losses 0\. Exuari losses 0\./)
  tv.close()
  crew.close()
  child.stdin.end()
  const [code, signal] = await Promise.race([exited, delay(15000, undefined, {ref:false}).then(() => { throw Error('The packaged host did not shut down.') })])
  assert.equal(signal, null)
  assert.equal(code, 0)
  await assert.rejects(fetch(`${origin}/health`))

  assert.match(await readFile(join(data, '.env'), 'utf8'), /PORT=8080/)
  const db = new DatabaseSync(join(data, 'recordings', 'campaign.sqlite'), { readOnly: true })
  try {
    const sessions = db.prepare('SELECT scenario, report FROM sessions ORDER BY rowid').all()
    assert.deepEqual(sessions.map(s=>s.scenario),[display.selected,'starboard-light',id,'continuous'])
    assert.ok(sessions.every(s=>s.report), 'All missions were saved during shutdown.')
  } finally { db.close() }
  console.log(`Desktop smoke passed on ${process.platform} ${process.arch}.`)
} finally {
  tv?.terminate()
  crew?.terminate()
  child.stdin.destroy()
  if (child.exitCode === null && child.signalCode === null) {
    child.kill()
    await exited.catch(() => {})
  }
  await rm(data, { recursive: true, force: true, maxRetries: 5 })
}
