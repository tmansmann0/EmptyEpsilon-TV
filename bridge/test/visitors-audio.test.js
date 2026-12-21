import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {classicMissions} from '../client/classic-missions.js'
import {createLegacyScenario} from '../legacy/index.js'
import {MissionLibrary} from '../legacy/library.js'
import {Engine} from '../server/engine.js'
import {commonScripts,scenarioSource} from '../server/original-data.js'

const filename='scenario_48_visitors.lua'
const id=classicMissions.find(m=>m.filename===filename).id
const files=commonScripts()
const library=new MissionLibrary({helpers:files,read:scenarioSource})

// Skip the campaign battles. Keep the original world, station scripts,
// comms callbacks, voice queue, GM controls and actual victory handling.
function dispatch(t,station='belt1Stations[1]',update='') {
  const source=library.build(id,{seed:17}).legacySource+`
    local originalInit=init
    function init()
      originalInit()
      plotChoiceStation=${station}
      plotChoiceStation:setCallSign("Dispatch")
      local x,y=plotChoiceStation:getPosition()
      PlayerSpaceship():setTemplate("Atlantis"):setFaction("Human Navy"):setPosition(x,y)
      startDefendPrimusStation()
      initialMission=false
      voice_queue={}
    end
    function update(delta)
      if delta==0 then return end
      ${update}
      handleVoiceQueue(delta)
    end
  `
  const scenario=createLegacyScenario({filename,source,files,seed:17,settings:{Mission:'Selectable'}})
  const engine=new Engine(scenario), game=engine.state
  t.after(()=>scenario.dispose(engine))
  const target=game.objects.find(o=>o.name==='Dispatch')
  game.player.docked=target.id
  assert.ok(engine.act('comms',{type:'hail',id:target.id}).ok)
  function reply(pattern) {
    const option=game.hail.options.find(o=>pattern.test(o.label))
    assert.ok(option,String(pattern))
    assert.ok(engine.act('comms',{type:'reply',id:option.id}).ok)
    assert.deepEqual(game.classicCallbackErrors??[],[])
  }
  reply(/^Visit dispatch office$/)
  return {engine,game,reply}
}

test('selectable second-region assignments queue the named voice clip after the dispatch greeting',t=>{
  assert.equal(library.build(id,{corrected:false}).legacySource,scenarioSource(filename))
  for(const [assignment,clip] of [[/Protect transport/,'Tracy03'],[/pick up anti-virus/,'Tracy05'],[/Exuari intelligence/,'Tracy06OutsideAurora']]) {
    const {engine,game,reply}=dispatch(t)
    engine.tick(.1)
    reply(assignment)
    assert.equal(game.classicSound.file,'audio/scenario/48/sa_48_Tracy02.ogg')
    engine.tick(4.5)
    const expected='audio/scenario/48/sa_48_'+clip+'.ogg'
    assert.equal(game.classicSound.file,expected)
    assert.ok(existsSync(new URL('../../resources/'+expected,import.meta.url)))
  }
})

test('standing down speaks the closing line before victory freezes the voice queue',t=>{
  for(const [station,clip] of [['primusStation','Pat05'],['belt1Stations[1]','Tracy04'],['tertiusStation','Hayden08']]) {
    const {game,engine,reply}=dispatch(t,station)
    engine.tick(.1)
    reply(/^Stand down$/)
    assert.equal(game.outcome?.success,true)
    assert.equal(game.classicSound.file,'audio/scenario/48/sa_48_'+clip+'.ogg')
  }
})

test('a closing warning takes priority over a waiting greeting on defeat',t=>{
  for(const [condition,clip] of [
    ['virus_time=-1; checkVirusEvents(delta)','Tracy13'],
    ['playerSpawnBandStations={}; startTargetIntel()','Tracy11'],
    ['target_station=plotChoiceStation; intel_station=nil; checkTargetIntelEvents(delta)','Tracy10'],
  ]) {
    const {engine,game}=dispatch(t,'belt1Stations[1]',condition)
    engine.tick(.1)
    assert.equal(game.outcome?.success,false)
    assert.equal(game.classicSound.file,'audio/scenario/48/sa_48_'+clip+'.ogg')
    assert.deepEqual(game.classicCallbackErrors??[],[])
  }
})

test('the GM Voices Off command discards waiting dialogue even when sound is switched back on',t=>{
  const {game,engine,reply}=dispatch(t)
  const press=label=>engine.scenario.invokeGM(engine,game.classicGM.buttons.find(b=>b.label===label).id)
  press('+Voices')
  press('Voices Off')
  engine.tick(.1)
  assert.equal(game.classicSound,undefined)
  press('Voices On')
  engine.tick(.1)
  assert.equal(game.classicSound,undefined)
  reply(/^Stand down$/)
  assert.equal(game.classicSound.file,'audio/scenario/48/sa_48_Tracy04.ogg')
})
