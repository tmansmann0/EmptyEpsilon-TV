import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Engine } from '../server/engine.js'
import { Room } from '../server/room.js'
import { gmMapCommand } from '../server/sim/classic-gm.js'
import { visualGame } from '../server/sim/screen-scene.js'
import { createLegacyScenario } from '../legacy/index.js'
import { MissionLibrary } from '../legacy/library.js'
import { explosionStyleFor, shieldStyleFor } from '../client/combat-styles.js'
import { missionEffects } from '../client/mission-effects.js'
import { BrowserRoom } from '../site/crew/room.js'

function standard() {
  return new Engine({setup(engine) {
    engine.addObject({id:'target',x:8,y:5,shields:20,shieldStyle:'lattice',explosionStyle:'plasma'})
    engine.addObject({id:'automatic',x:15,y:8,shields:20})
  }})
}

function classic(source) {
  return createLegacyScenario({filename:'scenario_graphics.lua',source})
}

const styleAction = fields => ({type:'combatStyle',...fields})

test('crew styles are per vessel, automatic resets remove overrides and invalid requests are atomic',()=>{
  const e=standard(), p=e.state.player
  assert.equal(shieldStyleFor(p),'mottled')
  const automatic=e.getObject('automatic')
  assert.ok(['ion','lattice'].includes(shieldStyleFor(automatic)))
  assert.equal(automatic.shieldStyle,undefined)
  assert.equal(automatic.shieldsUp,true)
  assert.equal(automatic.shieldChangedAt,undefined)
  delete automatic.shieldsUp // A recording created before activation was published for NPCs.
  assert.equal(e.snapshot().objects.find(o=>o.id===automatic.id).shieldsUp,true)
  assert.equal(visualGame(e.state).objects.find(o=>o.id===automatic.id).shieldsUp,true)
  assert.equal(automatic.shieldsUp,undefined)
  assert.equal(e.act('weapons',styleAction({shieldStyle:'ion'})).ok,false)
  assert.equal(e.act('captain',styleAction({shieldStyle:'ion',explosionStyle:'nope'})).ok,false)
  assert.equal(p.shieldStyle,undefined)
  assert.equal(e.act('captain',styleAction({shieldStyle:'ion',explosionStyle:'combustion',id:'target'})).ok,true)
  assert.equal(p.shieldStyle,'ion')
  assert.equal(p.explosionStyle,'combustion')
  assert.equal(e.getObject('target').shieldStyle,'lattice')
  assert.equal(e.act('captain',styleAction({shieldStyle:'auto'})).ok,true)
  assert.equal(p.shieldStyle,undefined)
  assert.equal(p.explosionStyle,'combustion')
  assert.equal(e.act('captain',styleAction({explosionStyle:'auto'})).ok,true)
  assert.equal(p.explosionStyle,undefined)
  assert.equal(e.act('captain',styleAction({})).ok,false)
  assert.equal(shieldStyleFor(p),'mottled')
})

test('damage records retain the actual victim style and post-impact shield charge even after removal',()=>{
  const e=standard(), target=e.getObject('target')
  e.damage(target.id,8,'player','beam')
  const impact=e.state.events.at(-1)
  assert.equal(impact.shieldStyle,'lattice')
  assert.equal(impact.shieldCharge,.6)
  e.damage(target.id,200,'player','beam')
  const last=e.state.events.at(-1)
  assert.equal(last.type,'destroy')
  assert.equal(last.explosionStyle,'plasma')
  assert.equal(e.getObject(target.id),undefined)
  const visual=visualGame(e.state)
  assert.equal(visual.events.find(event=>event.id===impact.id).shieldStyle,'lattice')
  assert.equal(visual.events.find(event=>event.id===impact.id).shieldCharge,.6)
  assert.equal(visual.events.at(-1).explosionStyle,'plasma')
  const at={id:'test-effect',x:2,y:2}
  assert.equal(e.emit('explosion',at,at,{weapon:'emp'}).explosionStyle,'plasma')
  assert.equal(e.emit('explosion',at,at,{weapon:'explosion'}).explosionStyle,explosionStyleFor(at))
  assert.equal(e.emit('explosion',at,at,{weapon:'emp',explosionStyle:'combustion'}).explosionStyle,'combustion')
})

test('Lua ship, station, and scripted explosion methods compose, reset, and preserve the selected style',t=>{
  const scenario=classic(`
    function init()
      p=PlayerSpaceship():setTemplate("Atlantis"):setShieldStyle("ion"):setExplosionStyle("plasma")
      assert(p:getShieldStyle()=="ion" and p:getExplosionStyle()=="plasma")
      p:setShieldStyle("auto")
      assert(p:getShieldStyle()=="mottled")
      enemy=CpuShip():setTemplate("MT52 Hornet"):setPosition(900,0):orderIdle():setShieldStyle("lattice"):setExplosionStyle("combustion")
      assert(enemy:getShieldStyle()=="lattice" and enemy:getExplosionStyle()=="combustion")
      station=SpaceStation():setTemplate("Small Station"):setPosition(1700,0):setShieldStyle("mottled"):setExplosionStyle("plasma")
      assert(station:getShieldStyle()=="mottled" and station:getExplosionStyle()=="plasma")
      local blast=ExplosionEffect():setPosition(500,500):setExplosionStyle("combustion")
      assert(blast:getExplosionStyle()=="combustion")
      local emp=ElectricExplosionEffect():setPosition(500,600):setExplosionStyle("combustion"):setExplosionStyle("auto")
      assert(emp:getExplosionStyle()=="plasma")
      local other=ExplosionEffect():setPosition(500,700):setExplosionStyle("plasma")
      assert(other:getExplosionStyle()=="plasma")
    end
    function update(dt)
      if dt>0 and enemy:isValid() then enemy:setShieldsActive(false) end
    end
  `)
  const e=new Engine(scenario)
  t.after(()=>scenario.dispose(e))
  const enemy=e.state.objects.find(o=>o.classicType==='CpuShip')
  const station=e.state.objects.find(o=>o.classicType==='SpaceStation')
  assert.equal(e.state.player.explosionStyle,'plasma')
  assert.equal(e.state.player.shieldStyle,undefined)
  assert.equal(enemy.shieldStyle,'lattice')
  assert.equal(station.shieldStyle,'mottled')
  assert.equal(enemy.shieldChangedAt,undefined)
  assert.equal(enemy.shieldsUp,true)
  const display=e.snapshot(undefined,false,true)
  const observed=display.objects.find(o=>o.id===enemy.id)
  assert.equal(observed.shieldStyle,'lattice')
  assert.equal(observed.explosionStyle,'combustion')
  assert.equal(observed.shieldsUp,true)
  assert.deepEqual(missionEffects(display).map(o=>o.explosionStyle),['combustion','plasma','plasma'])
  assert.deepEqual(missionEffects(visualGame(e.state)).map(o=>o.explosionStyle),['combustion','plasma','plasma'])
  e.tick(.2)
  assert.equal(enemy.shieldsUp,false)
  assert.equal(enemy.shieldChangedAt,e.state.time)
  e.tick(.2)
  assert.ok(enemy.shieldChangedAt<e.state.time)
  assert.equal(e.snapshot(undefined,false,true).objects.find(o=>o.id===enemy.id).shieldChangedAt,enemy.shieldChangedAt)
})

test('classic impact carries struck-arc charge, and GM style edits and deliberate explosions retain their ship styling',t=>{
  const scenario=classic(`
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      CpuShip():setCallSign("Target"):setTemplate("MT52 Hornet"):setPosition(0,-900):setShieldsMax(100,100):setShields(60,80):setShieldStyle("ion"):orderIdle()
    end
  `)
  const e=new Engine(scenario,{multiCrew:true})
  t.after(()=>scenario.dispose(e))
  const ship=e.state.objects.find(o=>o.name==='Target')
  assert.equal(gmMapCommand(e,{op:'select',ids:[ship.id]}),null)
  assert.equal(gmMapCommand(e,{op:'edit',ids:[ship.id],shieldStyle:'lattice',explosionStyle:'plasma'}),null)
  assert.equal(ship.shieldStyle,'lattice')
  assert.equal(ship.explosionStyle,'plasma')
  assert.ok(gmMapCommand(e,{op:'edit',ids:[ship.id],shieldStyle:'ion',explosionStyle:'invalid'}))
  assert.equal(ship.shieldStyle,'lattice')
  e.damage(ship.id,20,'player','beam')
  const hit=e.state.events.at(-1),i=hit.shieldIndex
  assert.equal(hit.shieldStyle,'lattice')
  assert.equal(hit.shieldCharge,ship.classicShieldLevels[i]/ship.classicShieldMax[i])
  assert.equal(visualGame(e.state).events.at(-1).shieldCharge,hit.shieldCharge)
  assert.equal(gmMapCommand(e,{op:'edit',ids:[ship.id],shieldStyle:'auto'}),null)
  assert.equal(ship.shieldStyle,undefined)
  assert.equal(ship.explosionStyle,'plasma')
  assert.equal(gmMapCommand(e,{op:'remove',ids:[ship.id],explode:true}),null)
  assert.equal(e.getObject(ship.id),undefined)
  assert.equal(missionEffects(e.snapshot()).at(-1).explosionStyle,'plasma')
})

test('multicrew Captain styles follow the authenticated player ship in each bridge and a Lua checkpoint',t=>{
  const scenario=classic(`
    function init()
      a=PlayerSpaceship():setTemplate("Atlantis")
      b=PlayerSpaceship():setTemplate("Atlantis"):setPosition(0,900)
      assert(a:getShieldStyle()=="mottled" and b:getShieldStyle()=="mottled")
    end
    function update(dt) if dt>0 then assert(a:getShieldStyle()=="ion" and b:getShieldStyle()=="lattice") end end
  `)
  const e=new Engine(scenario,{multiCrew:true})
  t.after(()=>scenario.dispose(e))
  const secondary=e.state.objects.find(o=>o.classicType==='PlayerSpaceship')
  e.setClassicCrews([{id:'a',shipId:'player',role:'captain'},{id:'b',shipId:secondary.id,role:'captain'}])
  assert.equal(e.act('captain',styleAction({shieldStyle:'lattice'}),{seatId:'a',shipId:secondary.id}).ok,false)
  assert.equal(e.act('captain',styleAction({shieldStyle:'ion'}),{seatId:'a'}).ok,true)
  assert.equal(e.act('captain',styleAction({shieldStyle:'lattice',explosionStyle:'combustion'}),{seatId:'b'}).ok,true)
  assert.equal(e.snapshot(secondary.id).player.shieldStyle,'lattice')
  assert.equal(e.snapshot('player').player.shieldStyle,'ion')
  e.tick(.2)
  const snapshot=structuredClone({state:e.state,story:e.story,npcs:[...e.npcs]})
  const checkpoint=scenario.checkpoint(e),restored=new Engine(scenario,{restoring:true,multiCrew:true})
  t.after(()=>scenario.dispose(restored))
  Object.assign(restored,{state:snapshot.state,story:snapshot.story,npcs:new Map(snapshot.npcs)})
  scenario.restore(restored,checkpoint)
  assert.equal(restored.getObject(secondary.id).explosionStyle,'combustion')
  assert.equal(restored.getObject(secondary.id).shieldStyle,'lattice')
  restored.tick(.2)
  assert.equal(restored.state.classicCallbackErrors,undefined)
})

test('classic crew transfer preserves physical ship styles and a scripted explode() carries its source style',t=>{
  const scenario=classic(`
    local first,second,automatic
    function init()
      first=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("First"):setShieldStyle("ion"):setExplosionStyle("plasma")
      second=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Second"):setPosition(0,-900)
      automatic=second:getExplosionStyle()
    end
    function update(dt)
      if dt>0 and first:isValid() then
        first:transferPlayersToShip(second)
        assert(first:getShieldStyle()=="ion" and first:getExplosionStyle()=="plasma")
        assert(second:getShieldStyle()=="mottled" and second:getExplosionStyle()==automatic)
        first:explode()
      end
    end
  `)
  const e=new Engine(scenario)
  t.after(()=>scenario.dispose(e))
  const second=e.state.objects.find(o=>o.name==='Second')
  const automatic=explosionStyleFor(second)
  e.tick(.2)
  assert.equal(e.state.classicCallbackErrors,undefined)
  assert.equal(e.state.player.name,'Second')
  assert.equal(shieldStyleFor(e.state.player),'mottled')
  assert.equal(explosionStyleFor(e.state.player),automatic)
  assert.equal(explosionStyleFor(visualGame(e.state).player),automatic)
  assert.equal(missionEffects(e.snapshot()).at(-1).explosionStyle,'plasma')
  assert.ok(!e.state.objects.some(o=>o.name==='First'))
})

test('BrowserRoom enforces the Captain role and preserves selected styles across checkpoints',t=>{
  const options={room:{code:'STYLE001'}}
  const room=new BrowserRoom(options)
  t.after(()=>room.session.dispose())
  const dispatch=(peer,action)=>room.receive(peer,action)
  for(const [name,role] of [['captain','captain'],['helm','helm']]) {
    assert.equal(dispatch(name,{type:'join',code:options.room.code,name,role}).ok,true)
  }
  assert.equal(dispatch('captain',{type:'start'}).ok,true)
  assert.equal(dispatch('helm',styleAction({shieldStyle:'ion'})).ok,false)
  assert.equal(dispatch('stranger',styleAction({shieldStyle:'ion'})).ok,false)
  assert.equal(dispatch('captain',styleAction({shieldStyle:'ion',explosionStyle:'plasma'})).ok,true)
  assert.equal(room.session.engine.state.player.shieldStyle,'ion')
  const checkpoint=JSON.parse(JSON.stringify(room.checkpoint()))
  const restored=new BrowserRoom(options)
  t.after(()=>restored.session.dispose())
  assert.equal(restored.restore(checkpoint),true)
  assert.equal(restored.session.engine.state.player.shieldStyle,'ion')
  assert.equal(restored.session.engine.state.player.explosionStyle,'plasma')
  assert.equal(restored.session.dispatch({type:'restart'}).ok,true)
  assert.equal(restored.session.engine.state.player.shieldStyle,undefined)
  assert.equal(restored.session.engine.state.player.explosionStyle,undefined)
})

const crewScripts=[{name:'scenario_styles.lua',source:`
  function init()
    PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Primary")
    PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Secondary"):setPosition(0,-900)
  end
`}]

async function checkHostStylePermissions(send,engine) {
  const secondary=engine.state.objects.find(o=>o.name==='Secondary')
  assert.equal(await send('captain',{type:'classicBoard',id:secondary.id,role:'captain'}),true)
  assert.equal(await send('tv',styleAction({shieldStyle:'mottled'})),true)
  assert.equal(engine.state.player.shieldStyle,'mottled')
  assert.equal(await send('admin',styleAction({shieldStyle:'ion'})),true)
  assert.equal(engine.state.player.shieldStyle,'ion')
  assert.equal(await send('unauthorized',styleAction({shieldStyle:'lattice'})),false)
  assert.equal(await send('unjoined',styleAction({shieldStyle:'lattice'})),false)
  assert.equal(engine.state.player.shieldStyle,'ion')
  assert.equal(await send('captain',styleAction({shieldStyle:'lattice'})),true)
  assert.equal(secondary.shieldStyle,'lattice')
  assert.equal(engine.state.player.shieldStyle,'ion')
  assert.equal(await send('tv',{type:'classicObserve',id:secondary.id}),true)
  assert.equal(await send('admin',styleAction({explosionStyle:'combustion'})),false)
  assert.equal(secondary.explosionStyle,undefined)
  assert.equal(engine.state.player.explosionStyle,undefined)
  assert.equal(await send('tv',styleAction({explosionStyle:'plasma'})),true)
  assert.equal(secondary.explosionStyle,'plasma')
  assert.equal(engine.state.player.explosionStyle,undefined)
  assert.equal(await send('tv',{type:'classicObserve',id:'player'}),true)
  assert.equal(await send('captain',styleAction({explosionStyle:'combustion'})),true)
  assert.equal(secondary.explosionStyle,'combustion')
  assert.equal(engine.state.player.explosionStyle,undefined)
}

const crewRoles={admin:'helm',captain:'captain',unauthorized:'helm'}

test('browser host TV and on-bridge admin may set the observed style, while a remote Captain controls only their own ship',async t=>{
  const library=new MissionLibrary()
  const id=library.add({id:'styles-test',scripts:crewScripts})
  const code='STYLE002',room=new BrowserRoom({library,room:{code}})
  t.after(()=>room.session.dispose())
  const send=(peer,action)=>room.receive(peer,action).ok
  for(const [name,role] of Object.entries(crewRoles))assert.equal(send(name,{type:'join',code,name,role}),true)
  assert.equal(send('admin',{type:'select',id}),true)
  assert.equal(send('tv',{type:'start'}),true)
  await checkHostStylePermissions(send,room.session.engine)
})

test('installed host enforces the same style privileges and rejects alterations to recorded playback',async t=>{
  const code='TEST',room=new Room({saveDir:':memory:',cap:24,interval:15},{code})
  t.after(()=>room.close())
  const clients=Object.fromEntries(['tv','admin','captain','unauthorized','unjoined'].map(name=>{
    const client={tv:name==='tv',errors:[],send(){},error(message){this.errors.push(message)}}
    room.attach(client)
    return [name,client]
  }))
  const send=async(name,action)=>{
    const client=clients[name],before=client.errors.length
    await room.receive(client,action)
    return client.errors.length===before
  }
  for(const [name,role] of Object.entries(crewRoles))assert.equal(await send(name,{type:'join',code,name,role}),true)
  assert.equal(await send('admin',{type:'settings',patch:{voice:false}}),true)
  assert.equal(await send('admin',{type:'select',id:room.library.upload(crewScripts)}),true)
  assert.equal(await send('tv',{type:'start'}),true)
  await checkHostStylePermissions(send,room.engine)
  const recording=room.archive.active
  room.tick(.2)
  assert.equal(await send('admin',{type:'lobby'}),true)
  assert.equal(await send('tv',{type:'replay',id:recording}),true)
  assert.ok(room.replay)
  const before=room.engine.state.player.shieldStyle
  assert.equal(await send('tv',styleAction({shieldStyle:'lattice'})),false)
  assert.equal(await send('admin',styleAction({shieldStyle:'lattice'})),false)
  assert.equal(room.engine.state.player.shieldStyle,before)
})
