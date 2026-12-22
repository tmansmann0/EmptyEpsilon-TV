import test from 'node:test'
import assert from 'node:assert/strict'
import { Engine } from '../server/engine.js'
import { scenarioSource } from '../server/original-data.js'
import { MissionLibrary } from '../legacy/library.js'
import { impactBearing } from '../client/damage-zones.js'
import { missionEffects } from '../client/mission-effects.js'

test('Starboard Light cycles shields, follows GM window selection and replaces both targets',t=>{
  const library=new MissionLibrary({read:scenarioSource})
  const scenario=library.build('starboard-light',{seed:73})
  const engine=new Engine(scenario,{multiCrew:true})
  t.after(()=>scenario.dispose(engine))
  const game=engine.state
  const hits=new Map(), bursts=new Map()
  const patterns=['ion','lattice','mottled']
  const walls=['Starboard','Port','Aft','Forward']
  const bearings=[[55,90,125],[235,270,305],[153,180,207],[325,0,35]]
  for (let pass=0;pass<walls.length;pass++) {
    const command=game.classicGM.buttons.find(b=>b.label==='Test '+walls[pass]+' windows')
    scenario.invokeGM(engine,command.id)
    for (let tick=0;tick<200;tick++) {
      engine.tick(.1)
      for (const hit of game.events) if(hit.type==='impact') hits.set(hit.id,hit)
      for (const fx of missionEffects(game)) if(fx.type==='explosion') bursts.set(fx.id,fx.explosionStyle)
    }
    const events=[...hits.values()]
    const onBoard=events.filter(e=>e.to.id===game.player.id)
    assert.deepEqual(onBoard.map(e=>Math.round(impactBearing(e,game.player))),[0,...bearings[pass]])
    assert.ok(onBoard.every(e=>e.shieldStyle===patterns[pass%patterns.length]))
    const external=events.filter(e=>e.to.id!==game.player.id)
    assert.deepEqual(external.map(e=>Math.round(100*e.shieldCharge)),[89,89,89,27,27,27,5,5,5])
    assert.deepEqual([...bursts.values()],['combustion','plasma'])
    assert.equal(game.player.hull,100)
    assert.ok(!game.classicScriptError)
    hits.clear()
    bursts.clear()
  }
})
