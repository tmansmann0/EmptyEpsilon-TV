import test from 'node:test'
import assert from 'node:assert/strict'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

async function freePort(t) {
  const server=createServer()
  try {
    await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve))
    const port=server.address().port
    await new Promise(resolve=>server.close(resolve))
    return port
  } catch (error) {
    if (['EPERM','EACCES'].includes(error.code)) {
      t.skip('This execution sandbox prohibits a loopback listener.')
      return null
    }
    throw error
  }
}

function fixture(t) {
  const directory=mkdtempSync(join(tmpdir(),'epsilon-kiosk-'))
  const app=join(directory,'app'),state=join(directory,'state'),config=join(directory,'config')
  const eventLog=join(directory,'events')
  const browser=join(directory,'fake-browser')
  const browserScript=join(directory,'browser.cjs')
  const runs=new Set()
  t.after(async()=>{
    for (const run of runs) {
      if (run.child.exitCode===null) run.child.kill('SIGTERM')
      await run.done
    }
    rmSync(directory,{recursive:true,force:true})
  })
  mkdirSync(join(app,'server'),{recursive:true})
  mkdirSync(config)
  const source=new URL('../linux/launch.mjs',import.meta.url)
  copyFileSync(existsSync(source)?source:new URL('../../launch.mjs',import.meta.url),join(app,'launch.mjs'))
  writeFileSync(join(app,'server','main.js'),`
    const {createServer}=require('node:http')
    const {appendFileSync}=require('node:fs')
    const record=type=>appendFileSync(process.env.FAKE_EVENTS, JSON.stringify({type,slot:'server'})+'\\n')
    const server=createServer((req,res)=>res.end('Ready'))
    server.listen(Number(process.env.PORT),'127.0.0.1',()=>record('start'))
    process.on('SIGTERM',()=>server.close(()=>{record('stop');process.exit(0)}))
  `)
  writeFileSync(browser,'#!/bin/sh\nexec "$FAKE_NODE" "$FAKE_BROWSER_SCRIPT" "$@"\n',{mode:0o700})
  writeFileSync(browserScript,`
    const fs=require('node:fs')
    const path=require('node:path')
    const args=process.argv.slice(2)
    const url=new URL(args.at(-1))
    const slot=url.searchParams.get('slot') || 'tv'
    const profile=args.find(arg=>arg.startsWith('--user-data-dir=')).slice('--user-data-dir='.length)
    const marker=path.join(profile,'pairing-marker')
    const persistent=fs.existsSync(marker)
    fs.writeFileSync(marker,'paired')
    const record=(type,details={})=>fs.appendFileSync(process.env.FAKE_EVENTS,JSON.stringify({type,slot,...details})+'\\n')
    process.on('SIGTERM',()=>{record('stop');process.exit(0)})
    record('start',{url:url.href,args,profile,persistent})
    if (slot===process.env.FAKE_EXIT_SLOT) {
      record('exit')
      process.exit(5)
    }
    setInterval(()=>{},1000)
  `)
  function events() {
    if (!existsSync(eventLog)) return []
    return readFileSync(eventLog,'utf8').trim().split('\n').filter(Boolean).map(line=>JSON.parse(line))
  }
  async function waitFor(predicate) {
    const deadline=Date.now()+5000
    do {
      const rows=events()
      if (predicate(rows)) return rows
      await delay(25)
    } while(Date.now()<deadline)
    throw Error('Timed out waiting for launcher activity')
  }
  function launch(port,aux='',exitSlot='') {
    const env={...process.env,DISPLAY:':test',FAKE_EVENTS:eventLog,FAKE_NODE:process.execPath,
      FAKE_BROWSER_SCRIPT:browserScript,FAKE_EXIT_SLOT:exitSlot}
    for (const name of ['AUX_SCREENS','PORT','BIND','CHROMIUM_BIN','TLS_CERT','TLS_KEY']) delete env[name]
    writeFileSync(join(config,'.env'),`PORT=${port}\nBIND=127.0.0.1\nCHROMIUM_BIN="${browser}"\n`+
      (aux?`AUX_SCREENS="${aux}"\n`:''))
    rmSync(eventLog,{force:true})
    const child=spawn(process.execPath,[join(app,'launch.mjs'),config,state],{env,stdio:['ignore','ignore','pipe']})
    let output=''
    child.stderr.on('data',chunk=>{output+=chunk})
    const done=new Promise((resolve,reject)=>{
      child.once('error',reject)
      child.once('close',(code,signal)=>resolve({code,signal,output}))
    })
    const run={child,done,get output(){return output}}
    runs.add(run)
    void done.then(()=>runs.delete(run))
    return run
  }
  return {state,events,waitFor,launch}
}

test('opt-in kiosk outputs have distinct persistent profiles, independent exits and graceful restart',async t=>{
  const port=await freePort(t)
  if (!port) return
  const f=fixture(t)
  const config='right:1920,0;rear:-1920,0;deck'
  let run=f.launch(port,config,'rear')
  await f.waitFor(rows=>['server','tv','right','rear','deck'].every(slot=>rows.some(row=>row.type==='start'&&row.slot===slot)))
  // The fake browser records its intent before exiting. Wait until the
  // parent has also observed the exit before requesting a normal shutdown.
  await f.waitFor(rows=>rows.some(row=>row.type==='exit'&&row.slot==='rear') &&
    run.output.includes('Auxiliary screen rear exited (5)'))
  let starts=f.events().filter(row=>row.type==='start'&&row.slot!=='server')
  const bySlot=slot=>starts.find(row=>row.slot===slot)
  const firstPrimary=bySlot('tv').profile
  assert.equal(bySlot('tv').url,`http://localhost:${port}/tv`)
  assert.ok(bySlot('tv').args.includes('--autoplay-policy=no-user-gesture-required'))
  assert.equal(new Set(starts.map(row=>row.profile)).size,4)
  for (const slot of ['right','rear','deck']) {
    const screen=bySlot(slot)
    assert.equal(screen.url,`http://localhost:${port}/screen?slot=${slot}`)
    assert.equal(screen.profile,join(f.state,'screen-'+slot))
    assert.ok(screen.args.includes('--kiosk') && screen.args.includes('--class=emptyepsilon-tv-screen-'+slot))
    assert.ok(!screen.args.includes('--autoplay-policy=no-user-gesture-required'))
    assert.equal(screen.persistent,false)
    assert.equal(statSync(screen.profile).mode & 0o777,0o700)
  }
  assert.ok(bySlot('right').args.includes('--window-position=1920,0'))
  assert.ok(bySlot('rear').args.includes('--window-position=-1920,0'))
  assert.ok(!bySlot('deck').args.some(arg=>arg.startsWith('--window-position=')))
  assert.equal(run.child.exitCode,null)
  assert.equal(await (await fetch(`http://127.0.0.1:${port}/health`)).text(),'Ready')
  run.child.kill('SIGTERM')
  const stopped=await run.done
  assert.equal(stopped.code,0)
  assert.match(stopped.output,/Auxiliary screen rear exited \(5\)/)
  for (const slot of ['tv','server','right','deck']) assert.ok(f.events().some(row=>row.type==='stop'&&row.slot===slot),slot)
  assert.equal(existsSync(firstPrimary),false)
  for (const slot of ['right','rear','deck']) assert.equal(readFileSync(join(f.state,'screen-'+slot,'pairing-marker'),'utf8'),'paired')

  run=f.launch(port,config)
  await f.waitFor(rows=>['server','tv','right','rear','deck'].every(slot=>rows.some(row=>row.type==='start'&&row.slot===slot)))
  starts=f.events().filter(row=>row.type==='start'&&row.slot!=='server')
  assert.notEqual(bySlot('tv').profile,firstPrimary)
  assert.equal(bySlot('tv').persistent,false)
  for (const slot of ['right','rear','deck']) assert.equal(bySlot(slot).persistent,true)
  run.child.kill('SIGTERM')
  assert.equal((await run.done).code,0)
  for (const slot of ['tv','server','right','rear','deck']) assert.ok(f.events().some(row=>row.type==='stop'&&row.slot===slot),slot)

  run=f.launch(port)
  await f.waitFor(rows=>rows.some(row=>row.type==='start'&&row.slot==='tv'))
  assert.deepEqual(f.events().filter(row=>row.type==='start').map(row=>row.slot).sort(),['server','tv'])
  run.child.kill('SIGTERM')
  assert.equal((await run.done).code,0)
})

test('unsafe, duplicate or excessive auxiliary names and invalid positions fail before starting the kiosk',async t=>{
  const f=fixture(t)
  for (const value of ['../escape','right;RIGHT','right:1.5,0','right:2147483648,0','right;',
    Array.from({length:17},(_,i)=>'screen'+i).join(';')]) {
    const result=await f.launch(8080,value).done
    assert.equal(result.code,1,value)
    assert.match(result.output,/AUX_SCREENS/,value)
    assert.deepEqual(f.events(),[],value)
  }
})
