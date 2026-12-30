import test from 'node:test'
import assert from 'node:assert/strict'
import {screenConfig, screenPresets, projectPoint} from '../client/screens.js'
import {panel} from '../client/ui/panels.js'
import {layoutPosition, screenPanel, screenUpdates} from '../client/ui/screens-ui.js'

const device = {
  id: 'id-1', name: 'Aft "A" & <B>', width: 1920, height: 1080, online: true,
  config: screenConfig({preset: 'port-triple'}), test: 'off',
}
const screens = {url: 'http://localhost/screen', pending: [{code: 'ABCD', width: 1024, height: 768}], devices: [device]}
const state = {
  tv: false, status: 'lobby', room: {code: 'CREW'}, selected: 'test',
  scenarios: [{id: 'test', title: 'Test', ai: {}}], settings: {}, screens, crew: [],
}
const ui = {stack: [], screens: {id: device.id, tab: 'layout', history: [], drafts: new Map(), port: -1}, mics: []}

test('screens are available to admins and TV from settings, mission and replay', () => {
  const entry = /data-value="screens"/
  for (const access of [{tv: true}, {me: {admin: true, role: 'helm'}}]) {
    const s = {...state, ...access}
    for (const menu of ['settings', 'admin']) {
      const render = snapshot => panel(snapshot, {...ui, stack: [menu]}, {})
      const destination = menu==='admin' ? /data-value="settings"/ : entry
      assert.match(render(s), destination)
      assert.match(render({...s, status: 'running'}), destination)
      assert.match(render({...s, game: {}, replay: {at: 0, duration: 3000, id: 'one', crew: []}}), entry)
      assert.doesNotMatch(render({...state, me: {role: 'helm', admin: false}}), entry)
    }
  }
  assert.doesNotMatch(screenPanel(state, {...ui, stack: ['screens']}), /ABCD|localhost|Aft/)
})

test('screen editor escapes names and displays slots in their physical order', () => {
  const stateFor = d => ({...state, tv: true, screens: {...screens, devices: [d]}})
  const editor = d => screenPanel(stateFor(d), {...ui, stack: ['screens', 'screenEdit']})
  const markup = editor(device)
  assert.match(markup, /Aft &quot;A&quot; &amp; &lt;B&gt;/)
  assert.match(markup, /Port 3.*Port 2.*Port 1/s)
  assert.match(editor({...device, test: 'grid'}), /Stop Grid test/)
  assert.match(editor({...device, online: false}), /data-sc="test"[^>]+disabled/)
  assert.match(editor({...device, online: false}), /Offline · Changes apply on reconnect/)
  const recessed = editor({...device, config: screenConfig({preset: 'recessed'})})
  assert.match(recessed, /value="recess" selected>Recess on black/)
  assert.match(recessed, /class="sc-map" data-mode="recess"/)
  for (const {id} of screenPresets) {
    const html = editor({...device, config: screenConfig({preset: id})})
    assert.doesNotMatch(html, /NaN|undefined|Infinity/)
  }
})

test('drag coordinates invert projector rotation and keystone for both screen orientations', () => {
  for (const aspect of [16/9, 9/16, 4/3]) {
    for (const tilt of [-30, 0, 22]) {
      const config = screenConfig({tilt, keystoneX: -30, keystoneY: 40})
      for (const [x, y] of [[-40, 45], [0, 0], [33.5, -14.2]]) {
        const point = projectPoint(config, aspect, {x: x * 9 * aspect / 100, y: y * 9 / 100})
        const position = layoutPosition({x: point.x + aspect*4.5, y: 4.5 - point.y}, config, aspect)
        assert.ok(Math.abs(position.x - x) < 1e-8)
        assert.ok(Math.abs(position.y - y) < 1e-8)
      }
    }
  }
})

test('projection lighting controls work independently from the depth of the window', () => {
  const render = (config, tab = 'effects') => screenPanel({
    ...state, tv: true, screens: {...screens, devices: [{...device, config}]},
  }, {...ui, stack: ['screens', 'screenEdit'], screens: {...ui.screens, tab}})
  for (const mode of ['rim', 'recess', 'deep', 'glass']) {
    const html = render(screenConfig({mode}))
    assert.match(html, /data-value="lamp"/)
    assert.match(html, /data-field="beacon"/)
    assert.match(html, /data-value="wallLight" aria-checked="false">Cast light on bare wall/)
  }
  for (const mode of ['wall', 'view']) assert.doesNotMatch(render(screenConfig({mode})), /data-value="wallLight"/)
  for (const preset of ['deep-port', 'deep-gallery']) {
    const config = screenConfig({preset})
    assert.match(render(config, 'layout'), /value="deep" selected>Deep cut on black/)
    assert.match(render(config), /class="sc-reveal"/)
    assert.ok(render(config).includes(`data-value="wallLight" aria-checked="${config.wallLight}"`))
  }
})

test('drag updates coalesce, preserve the last value across stale snapshots, and clear on removal', async t => {
  const sent = []
  const updates = screenUpdates({send: message => sent.push(message), notify: assert.fail, refresh() {}})
  t.after(() => updates.clear(device.id))
  for (let yaw=1; yaw<=18; yaw++) updates.update(device.id, {config: screenConfig({yaw})})
  updates.update(device.id, {name: 'Side wall'})
  assert.equal(sent.length, 1)
  updates.sync([{...device, config: sent[0].config}])
  assert.equal(updates.drafts.get(device.id).config.yaw, 18)
  await new Promise(resolve => setTimeout(resolve, 180))
  assert.deepEqual(sent.at(-1), {type: 'screenUpdate', id: device.id, config: screenConfig({yaw: 18}), name: 'Side wall'})
  assert.equal(sent.length, 2)
  updates.sync([{...device, ...sent.at(-1)}])
  assert.equal(updates.drafts.size, 0)
  updates.update(device.id, {name: 'Forward'})
  updates.sync([])
  assert.equal(updates.drafts.size, 0)
})

test('the editor handles independent mount, projector optics and glass repair preview',()=>{
  const editor=(config,test='off')=>screenPanel({...state,tv:true,screens:{...screens,devices:[{...device,config,test}]}},
    {...ui,stack:['screens','screenEdit'],screens:{...ui.screens,tab:'effects'}})
  const settings=editor(screenConfig({mount:'wall',beacon:'single',refraction:130}))
  assert.match(settings,/data-field="mount"/)
  assert.match(settings,/value="wall" selected>Wall/)
  assert.match(settings,/data-field="refraction"[^>]*value="130"/)
  assert.match(settings,/data-field="crackVisibility"/)
  assert.match(settings,/Preview self-healing glass/)
  const off=screenConfig({beacon:'none',cracks:false})
  assert.doesNotMatch(editor(off),/data-field="mount"|data-field="refraction"|Preview self-healing/)
  assert.match(editor(off,'repair'),/Stop glass repair test/)
})

test('the panel editor offers exposed repairs by default and seams when refitting covers',()=>{
  const render=(config,test='off')=>screenPanel({...state,tv:true,screens:{...screens,devices:[{...device,config,test}]}},
    {...ui,stack:['screens','screenEdit'],screens:{...ui.screens,tab:'bays',bay:1}})
  const controls=render(screenConfig({preset:'starboard-long',bays:[{},{kind:'pipes',lid:'eject'}]}))
  for(const field of ['panelLayout','bayX','bayY','baySize','bayKind','bayLid','panelRepair','repairedBrightness'])assert.ok(controls.includes('data-field="'+field+'"'))
  assert.match(controls,/value="open" selected>Leave exposed/)
  assert.doesNotMatch(controls,/data-field="seam"/)
  const refit=render(screenConfig({panelRepair:'refit'}))
  assert.match(refit,/value="refit" selected>Refit covers/)
  assert.match(refit,/data-field="seam"/)
  assert.doesNotMatch(refit,/data-field="repairedBrightness"/)
  assert.match(controls,/data-bay="1" class="sc-selected"/)
  assert.match(controls,/value="pipes" selected>Coolant pipes/)
  assert.match(controls,/value="eject" selected>Blow off/)
  assert.match(controls,/Hold panels open/)
  assert.match(render(device.config,'panels'),/End panel preview/)
  assert.match(controls,/Show repaired panels/)
  assert.match(refit,/Show repaired panels/)
  assert.match(render(device.config,'repaired'),/End repair preview/)
  assert.doesNotMatch(render(screenConfig({mode:'wall'})),/Show repaired panels/)
  assert.doesNotMatch(render(screenConfig({panels:0})),/Show repaired panels/)
  assert.doesNotMatch(render(screenConfig({mode:'wall'})),/data-field="(seam|panelRepair|repairedBrightness)"/)
  assert.doesNotMatch(render(screenConfig({panels:0})),/data-field="bayKind"|undefined/)
})
