import test from 'node:test'
import assert from 'node:assert/strict'
import {displayLink, displayShortcut, screenEntry} from '../client/ui/screens-ui.js'
import {canImport, importFiles, originals, missionShortcut, originalSetup} from '../client/ui/mission-library.js'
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
