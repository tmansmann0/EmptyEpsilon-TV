import test from 'node:test'
import assert from 'node:assert/strict'
import {panel as installed} from '../client/ui/panels.js'
import {panel as browser, phone} from '../site/crew/ui.js'

const me = {id:'first', role:'helm', name:'Pilot', connected:true}
const second = {id:'second', role:'science', name:'Science', connected:true}
const crew = {
  me, crew:[me,second], settings:{}, status:'running', room:{code:'ABCD1234'},
  game:{player:{id:'ship',hull:100},classicGM:true}, selected:'test',
  scenarios:[{id:'test',title:'Patrol <I>',ai:{gm:true}}],
}
const admin = {...crew,me:{...me,admin:true}}
const tv = {...crew,me:null,tv:true}
const page = (panel,s,...stack) => panel(s,{stack,mics:[]},{})
const links = html => [...html.matchAll(/data-act="open" data-value="(\w+)"/g)].map(m=>m[1])

test('one menu on every joined phone or handheld, including while waiting for resume',()=>{
  for (const s of [crew,admin]) for (const handheld of [true,false]) {
    const header = phone({...s,handheld,status:'paused'},{},{}).split('</header>')[0]
    assert.match(header,/data-value="admin" aria-label="Menu"/)
    assert.doesNotMatch(header,/aria-label="Admin"|data-value="settings"/)
  }
})

test('the Android viewscreen owns mission selection, while its station can read and launch',()=>{
  const lower={...admin,status:'lobby',game:null,handheld:true}
  const upper={...lower,me:null,tv:true}
  const adminPhone={...lower,handheld:false}
  for(const s of [lower,{...lower,online:true}]) {
    for(const html of [phone(s,{},{}),page(browser,s,'admin')]) {
      assert.doesNotMatch(html,/data-value="(originals|scenario|moreMissions|originalSetup)"/)
      assert.match(html,/data-value="briefing"/)
      assert.match(html,/data-act="start"/)
    }
    for(const key of ['scenario','originals','moreMissions','originalSetup']) {
      const stale=page(browser,s,key)
      assert.doesNotMatch(stale,/previewMission|data-scripts|mission-config/)
      assert.match(stale,/Mission briefing/)
    }
  }
  for(const s of [upper,adminPhone]) {
    assert.ok(links(page(browser,s,'admin')).includes('scenario'))
    const play=page(browser,s,'scenario')
    assert.match(play,/data-act="previewMission"/)
    assert.match(play,/data-act="original"/)
    assert.match(play,/data-scripts="files"/)
  }
})

for (const [host,panel] of [['installed',installed],['browser',browser]]) {
  const show = (s,...path) => page(panel,s,'admin',...path)
  test(host+' crew can navigate local controls while the mission continues or waits',()=>{
    const menu = show(crew)
    assert.match(menu,/In flight.*Patrol &lt;I&gt;.*Crew/)
    assert.match(menu,/Back to station/)
    assert.deepEqual(links(menu),['missionMenu','crew','settings'])
    const paused = show({...crew,status:'paused'})
    assert.match(paused,/Waiting for the host or admin to resume/)
    const settings = show(crew,'settings')
    assert.match(settings,/data-act="mute"/)
    assert.deepEqual(links(show(crew,'missionMenu')),['orders','log'])
    assert.match(show(crew,'missionMenu','log'),/data-act="back"/)
    const roster = show(crew,'crew')
    assert.deepEqual(links(roster),['station','invite','leaveCrew'])
    assert.doesNotMatch([menu,paused,settings,roster,show(crew,'missionMenu'),show(crew,'video'),show(crew,'end')].join(''),
      /data-act="(pause|resume|lobby|removeCrew|setting|cast)"|data-value="(mainScreen|lockCrewRoles|end|graphics|missionGM|gmChat)"/)
  })

  test(host+' host and admin see pause, resume and nested mission management',()=>{
    for (const s of [tv,admin]) {
      const menu = show(s)
      assert.match(menu,/data-act="pause"/)
      assert.deepEqual(links(menu),['missionMenu','mainScreen','crew','settings'])
      assert.doesNotMatch(menu,/data-act="(cast|removeCrew|lobby)"|data-value="end"/)
      const paused = show({...s,status:'paused'})
      assert.match(paused,/data-act="resume">/)
      assert.doesNotMatch(paused,/data-act="pause"|data-value="mainScreen"/)
      const mission = show(s,'missionMenu')
      assert.match(mission,/data-value="missionGM"/)
      assert.match(mission,/data-act="cast"/)
      assert.match(mission,/data-value="end"/)
      assert.doesNotMatch(mission,/data-act="lobby"/)
      assert.match(show(s,'missionMenu','end'),/ends this mission for everyone.*data-act="lobby"/s)
      assert.match(show(s,'crew'),/data-value="lockCrewRoles".*data-act="removeCrew"/s)
      assert.match(show(s,'settings'),/data-value="audio".*data-value="display".*data-value="video"/s)
      assert.match(show(s,'settings','audio'),/data-slider="volume"/)
      assert.match(show(s,'settings','display'),/data-value="frame"/)
      assert.match(show(s,'settings','video'),/data-value="graphics"/)
    }
  })
}

test('local options follow the handheld host, and the browser host needs a crew to resume',()=>{
  const local = {...admin,handheld:true}
  const remote = {...local,remote:true,online:true}
  assert.match(page(browser,local,'settings'),/data-value="experimental"/)
  assert.doesNotMatch(page(browser,remote,'settings'),/data-value="experimental"/)
  assert.match(page(browser,local,'crew'),/data-value="connectLobby"/)
  assert.doesNotMatch(page(browser,local,'crew'),/data-act="removeCrew"|data-value="leaveCrew"/)
  assert.match(page(browser,remote,'crew'),/data-crew="offline"/)
  assert.match(page(browser,{...tv,crew:[],status:'paused'},'admin'),/data-act="resume" disabled/)
})
