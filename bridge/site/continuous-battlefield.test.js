import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {MissionLibrary} from '../legacy/library.js'
import {Engine} from '../server/engine.js'
import {scenarioSource} from '../server/original-data.js'
import {originals,originalSetup} from '../client/ui/mission-library.js'

const name='scenario_continuous_battlefield.lua'
const source=readFileSync(new URL('../examples/'+name,import.meta.url),'utf8')
test('an existing crew can select the same script without using a user import slot',t=>{
  const library=new MissionLibrary({read:scenarioSource})
  assert.match(originals({tv:true}),/data-value="continuous"/)
  assert.equal(library.select('continuous',{Reserves:'5 minutes'}),'continuous')
  const state={selected:'continuous',crew:[],...library.public('continuous',[],true)}
  assert.equal(state.imports,undefined)
  assert.equal(state.classicOptions.values.Reserves,'5 minutes')
  const form=originalSetup(state)
  assert.match(form,/500 Human Navy/)
  assert.match(form,/500 Exuari/)
  assert.match(form,/Reserves<select/)
  assert.doesNotMatch(form,/Fleet size/)
  const mission=library.build('continuous',{seed:19023})
  assert.equal(mission.legacySource,source)
  const engine=new Engine(mission,{multiCrew:true})
  t.after(()=>mission.dispose(engine))
  fleet(engine)
  assert.match(buttons(engine,'Fleet report'),/300 s of reserves left/)
})

function openBattle(t,minutes) {
  const library=new MissionLibrary()
  const id=library.add({id:'tv-continuous',scripts:[{name,source}]})
  const scenario=library.build(id,{seed:19023,settings:minutes?{Reserves:minutes+' minutes'}:undefined})
  const engine=new Engine(scenario,{multiCrew:true})
  t.after(()=>scenario.dispose(engine))
  assert.equal(scenario.title,'Continuous Battlefield')
  assert.equal(scenario.legacySettings.Reserves,(minutes??10)+' minutes')
  return engine
}

function buttons(engine,label) {
  const action=engine.state.classicGM.buttons.find(item=>item.label===label)
  assert.ok(action)
  engine.scenario.invokeGM(engine,action.id)
  assert.equal(engine.state.classicScriptError,undefined)
  assert.equal(engine.state.classicCallbackErrors,undefined)
  return engine.state.classicGM.message
}
function fleet(engine) {
  const ships=engine.state.objects.filter(o=>o.classicType==='CpuShip')
  assert.equal(ships.length,1000)
  assert.equal(new Set(ships.map(o=>o.name)).size,1000)
  for(const faction of ['Human Navy','Exuari']) {
    const side=ships.filter(o=>o.faction===faction)
    assert.equal(side.length,500)
    assert.ok(side.every(o=>o.legacyOrder==='defendLocation'))
    assert.equal(side.filter(o=>o.classicTemplate==='Atlantis X23').length,12)
  }
  return ships
}

test('Continuous Battlefield replaces each casualty exactly once and restores the reserve callbacks',t=>{
  const engine=openBattle(t), scenario=engine.scenario
  const initial=fleet(engine)
  engine.damage(initial[0].id,1000000)
  engine.removeObject(initial[1].id)
  const next=fleet(engine)
  assert.ok(next.some(o=>o.name==='N-501'))
  assert.ok(next.some(o=>o.name==='X-501'))
  assert.match(buttons(engine,'Fleet report'),/Human Navy losses 1\. Exuari losses 1\. Replacements 2\./)

  const restored=new Engine(scenario,{multiCrew:true,restoring:true})
  t.after(()=>scenario.dispose(restored))
  Object.assign(restored,structuredClone({state:engine.state,story:engine.story,npcs:engine.npcs}))
  scenario.restore(restored,scenario.checkpoint(engine))
  for(const current of [engine,restored]) {
    current.removeObject(next.find(o=>o.name==='N-501').id)
    assert.ok(fleet(current).some(o=>o.name==='N-502'))
    assert.match(buttons(current,'Fleet report'),/Replacements 3\./)
    assert.match(buttons(current,'Recall reserves'),/Reserves recalled/)
    current.removeObject(next[1].id)
    assert.equal(current.state.objects.length,999)
    assert.match(buttons(current,'Fleet report'),/Replacements 3\./)
  }
  assert.deepEqual(restored.state.objects,engine.state.objects)
})

test('the requested reserve window ends cleanly and leaves the battle playable',t=>{
  const engine=openBattle(t,2)
  const [a,b]=fleet(engine)
  engine.scenario.tick(engine,119.9)
  engine.removeObject(a.id)
  fleet(engine)
  engine.scenario.tick(engine,.2)
  assert.match(engine.state.classicGM.message,/Reserves recalled/)
  engine.removeObject(b.id)
  assert.equal(engine.state.objects.length,999)
  assert.equal(engine.state.outcome,null)
  assert.equal(engine.state.classicCallbackErrors,undefined)
})
