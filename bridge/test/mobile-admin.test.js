import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {playMissions} from '../client/mission-catalog.js'
import {displayLink, displayShortcut, screenEntry} from '../client/ui/screens-ui.js'
import {canImport, importFiles, originals, moreMissions, missionShortcut, originalSetup} from '../client/ui/mission-library.js'
import {audioControls} from '../client/ui/shared.js'
import {castingPage, assignable} from '../server/cast.js'

const phone={me:{admin:true},tv:false,status:'lobby',screens:{pending:[{code:'ABCD'}],devices:[]}}
const guest={...phone,me:{admin:false}}
test('an admin phone can set up screens or pick Lua missions without touching the TV',()=>{
  assert.match(displayShortcut(phone),/data-act="manageDisplays" data-pending="true"/)
  assert.match(screenEntry(phone),/1 waiting to pair/)
  assert.match(missionShortcut(phone,true),/Browse &amp; import/)
  assert.equal(displayShortcut(guest)+screenEntry(guest)+missionShortcut(guest),'')
  assert.match(displayShortcut({...phone,status:'running'}),/Pair display/)
  for (const state of [phone,{...phone,tv:true,me:null}]) {
    assert.ok(canImport(state))
    assert.match(originals(state),/data-scripts="files"/)
    assert.match(originals(state),/data-scripts="folder"/)
    assert.match(originals(state,{importProgress:36}),/<progress max="100" value="36">/)
    assert.doesNotMatch(originals(state,{importProgress:36}),/data-act="original"/)
    assert.match(originals(state,{importError:'<b>invalid<\/b>'}),/&lt;b&gt;invalid/)
  }
  for (const state of [guest,{...phone,replay:{}},{...phone,status:'running'},{...phone,loading:true}]) {
    assert.equal(canImport(state),false)
    assert.doesNotMatch(originals(state),/data-scripts=/)
  }
  assert.doesNotMatch(originalSetup({selected:'earlier'}, {openingMission:'incoming'}),/data-act="start"/)
})

test('Play sorts by difficulty, filters by faction and crew, and keeps TV training entries hidden',()=>{
  const state={...phone,selected:'legacy-34_cadet',settings:{hasKey:true},scenarios:[
    {id:'dawn',title:'The Borrowed Dawn',duration:'45–50 min',description:'Escort the ferry.',ai:{text:true}},
    {id:'tutorial',title:'Bridge Certification'},
  ]}
  const catalogue=originals(state)
  assert.equal([...catalogue.matchAll(/data-act="previewMission"/g)].length,42)
  assert.doesNotMatch(catalogue,/The Borrowed Dawn|Bridge Certification|Open Berth|Docked at Lantern Quay|Starboard Light/)
  assert.match(catalogue,/Story rating/)
  assert.match(catalogue,/missions\/legacy-34_cadet\.webp/)
  assert.match(catalogue,/flags\/navy\.webp/)
  const docking=originals(state,{missionFilter:'docking',missionQuery:'Arlenians edge'})
  assert.match(docking,/data-act="original" data-value="legacy-06_edgeofspace"/)
  assert.match(docking,/flags\/navy\.webp/)
  assert.match(docking,/flags\/kraylor\.svg/)
  assert.match(docking,/Recommended crew/)
  assert.doesNotMatch(docking,/data-value="dawn"/)

  const ranks=playMissions(state).map(m=>m.level || 4)
  assert.deepEqual(ranks,[...ranks].sort((a,b)=>a-b))
  assert.equal(playMissions(state)[0].id,'legacy-34_cadet')

  const smallerCrew=originals(state,{missionFilter:'docking',missionCrew:'2'})
  assert.match(smallerCrew,/data-act="previewMission" data-value="legacy-34_cadet"/)
  assert.doesNotMatch(smallerCrew,/data-value="legacy-47_scavenger"/)
  const biggerCrew=originals(state,{missionFilter:'docking',missionCrew:'5'})
  assert.match(biggerCrew,/data-act="previewMission" data-value="legacy-47_scavenger"/)
  assert.doesNotMatch(biggerCrew,/data-value="legacy-34_cadet"/)

  const teams=originals(state,{missionFilter:'competitive',missionCrew:'8'})
  assert.match(teams,/data-act="previewMission" data-value="legacy-60_captureflag"/)
  assert.match(teams,/data-act="previewMission" data-value="legacy-81_pvp"/)
  const solo=originals(state,{missionFilter:'competitive',missionCrew:'1'})
  assert.match(solo,/data-act="previewMission" data-value="legacy-58_race"/)
  assert.doesNotMatch(solo,/data-value="legacy-(60_captureflag|81_pvp|88_chaos)"/)
})

test('Play filters by original scenario type and More missions restores the TV and development groups',()=>{
  const rows=html=>Array.from(html.matchAll(/data-act="previewMission" data-value="([^"]+)"/g),match=>match[1])
  const state={...phone,selected:'legacy-34_cadet'}
  const catalogue=originals(state)
  for(const category of ['Basic','Mission','Replayable Mission','Race','PvP','Development'])
    assert.ok(catalogue.includes(`<option value="${category}">${category}</option>`))
  assert.deepEqual(rows(originals(state,{missionCategory:'Race'})),['legacy-58_race'])
  assert.deepEqual(rows(originals(state,{missionCategory:'PvP',missionFilter:'docking',missionCrew:'8'})),['legacy-81_pvp'])
  const replayable=rows(originals(state,{missionCategory:'Replayable Mission'}))
  assert.ok(replayable.includes('legacy-31_payload'))
  assert.ok(!replayable.includes('legacy-00_basic'))

  const more=moreMissions(state,{browsingMission:'docked'})
  assert.match(more,/<h3>EmptyEpsilon TV<\/h3>/)
  assert.match(more,/<h3>Development<\/h3>/)
  assert.deepEqual(rows(more),['continuous','starboard-light','open-berth','docked','atlantis-watch','legacy-10_empty','legacy-99_battlefield'])
  assert.match(more,/data-act="original" data-value="docked"/)
  assert.doesNotMatch(more,/The Borrowed Dawn|Bridge Certification|missions\/docked\.webp/)
})

test('each visible bundled mission has its own WebP cover',()=>{
  for (const mission of playMissions()) {
    const path=new URL('../client/assets/missions/'+mission.id+'.webp',import.meta.url)
    const image=readFileSync(path)
    assert.equal(image.toString('ascii',8,12),'WEBP',mission.id)
    assert.ok(image.length>4096,mission.id)
  }
})

test('display invitations contain only the display endpoint and optional browser room code',()=>{
  assert.equal(displayLink({url:'http://epsilon.local:8080/screen?v=secret#device'}),'http://epsilon.local:8080/screen')
  assert.equal(displayLink({url:'https://user:pass@host.example/bridge/screen/?x=1#old',roomCode:'WXYZ1234'}),'https://host.example/bridge/screen/#WXYZ1234')
  for (const url of ['https://example.test/join/','file:///screen','javascript:alert(1)','/screen']) assert.equal(displayLink({url}),'')
})

test('file upload preserves modules, drops non-Lua entries and can repeat the same selection',async()=>{
  const file=(name,source,path)=>Object.assign(new File([source],name),{webkitRelativePath:path})
  const files=[file('scenario.lua','-- Name: Δ','Trip/scripts/scenario.lua'),
    file('data.lua','return true','Trip/scripts/crew/data.lua'),file('photo.png','unrelated','Trip/assets/photo.png')]
  const picker={value:'picked',files}
  let packet
  const steps=[]
  assert.equal(await importFiles(picker,{importScripts(scripts,progress){packet=scripts;progress(.5);progress(1);return 'a'}},x=>steps.push(x)),'a')
  assert.deepEqual(steps,[.5,1])
  assert.equal(picker.value,'')
  assert.deepEqual(packet,[{name:'scenario.lua',source:'-- Name: Δ'},{name:'crew/data.lua',source:'return true'}])
  await assert.rejects(importFiles({files:[file('bad.lua',new Uint8Array([255]))]},{}),/UTF-8/)
  await assert.rejects(importFiles({files:[files[2]]},{}),/Choose a scenario/)
})

test('master, music, ship effects and Lua audio levels keep independent values and signatures',()=>{
  const html=audioControls({volume:80,effectsVolume:25,missionVolume:0})
  for(const [key,level] of Object.entries({volume:80,effectsVolume:25,musicVolume:32,missionVolume:0}))
    assert.ok(html.includes('value="'+level+'" data-slider="'+key+'"'))
})

test('postings protect secondary player ships, active calls, authored characters and lost contacts',()=>{
  const ship=(id,x=0)=>({id,kind:'ship',name:id,hull:100,x,y:0,faction:'Navy'})
  const secondary={...ship('also-player'),classicType:'PlayerSpaceship',classicStationState:{hail:{id:'in-call'}}}
  const unavailable=[secondary,ship('in-call'),ship('protected'),{...ship('lost'),classicDestroyed:true},{...ship('lead'),portrait:'sela.gif'}]
  const engine={state:{player:ship('player'),classicMulticrew:true,classic:true,
    objects:[...unavailable,...Array.from({length:1000},(_,i)=>ship('Hull-'+i,i))]},scenario:{ai:{protected:['protected']}}}
  for(const contact of unavailable)assert.equal(assignable(engine,contact),false,contact.id)
  const first=castingPage(engine)
  assert.equal(first.contacts.length,96)
  assert.equal(first.totalContacts,1000)
  assert.equal(first.contactsMore,true)
  assert.equal(castingPage(engine,{contactsOffset:96}).contacts[0].name,'Hull-96')
  assert.deepEqual(castingPage(engine,{contactSearch:'hull-991'}).contacts.map(o=>o.name),['Hull-991'])
})
