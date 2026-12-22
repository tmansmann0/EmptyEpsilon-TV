import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Engine } from '../server/engine.js';
import { classicBridge } from '../server/sim/classic-crews.js';
import { createLegacyScenario, readLegacyMetadata } from '../legacy/index.js';

const root=new URL('../../scripts/',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const files=Object.fromEntries(['utils.lua','util_random_transports.lua'].map(name=>[name,read(name)]));
const original=(filename,settings={},seed=17)=>createLegacyScenario({filename,source:read(filename),files,settings,seed});
const custom=(source,other={})=>createLegacyScenario({filename:'scenario_custom.lua',source,files,...other});
const hostile=engine=>engine.state.objects.filter(o=>o.relation==='hostile'&&o.kind==='ship');

test('original EmptyEpsilon metadata preserves option names, descriptions and defaults',()=>{
  const meta=readLegacyMetadata('scenario_00_basic.lua',read('scenario_00_basic.lua'));
  assert.equal(meta.title,'Basic Battle');
  assert.equal(meta.settings.find(s=>s.id==='Enemies').default,'Normal');
  assert.equal(meta.settings.find(s=>s.id==='PlayerShip').options[1].value,'Phobos M3P');
  const other=readLegacyMetadata('scenario_44_outpost.lua',read('scenario_44_outpost.lua'));
  assert.equal(other.settings.find(s=>s.id==='Unique Ship').default,'None');
});

test('unchanged Basic Battle loads templates, asteroids, GM functions and original ending',()=>{
  const engine=new Engine(original('scenario_00_basic.lua',{Enemies:'Easy',Time:'20min'}));
  assert.equal(engine.state.player.classicTemplate,'Atlantis');
  assert.equal(engine.state.player.classicHullMax,250);
  assert.equal(engine.state.player.classicModel,'battleship_destroyer_1_upgraded');
  assert.equal(engine.state.objects.filter(o=>o.kind==='station').length,3);
  assert.ok(engine.state.objects.filter(o=>o.kind==='asteroid').length>50);
  assert.ok(engine.state.legacyScenery.length>50);
  assert.ok(engine.state.classicGM.buttons.find(o=>o.label==='Win'));
  for(const o of hostile(engine))engine.removeObject(o.id);
  engine.tick(.2);
  assert.equal(engine.state.classicScriptError,undefined);
  assert.equal(engine.state.outcome?.success,true);
});

test('unchanged Basic Battle can end through its original GM confirmation callbacks',()=>{
  const scenario=original('scenario_00_basic.lua',{Enemies:'Empty'});
  const engine=new Engine(scenario);
  scenario.invokeGM(engine,engine.state.classicGM.buttons.find(o=>o.label==='Win').id);
  assert.equal(engine.state.outcome,null);
  scenario.invokeGM(engine,engine.state.classicGM.buttons.find(o=>o.label==='Yes').id);
  assert.equal(engine.state.outcome?.success,true);
});

test('unchanged Waves clears first wave, starts the next and loses when both bases fall',()=>{
  const engine=new Engine(original('scenario_03_waves.lua',{Enemies:'Easy'}));
  assert.ok(hostile(engine).length>0);
  for(const o of hostile(engine))engine.removeObject(o.id);
  engine.tick(.2);
  assert.match(engine.state.classicMessage.text,/Wave (?:1 )?cleared/);
  engine.tick(15.4);
  assert.ok(hostile(engine).length>0);
  assert.match(engine.state.classicMessage.text,/Wave 2/);
  for(const o of engine.state.objects.filter(o=>o.kind==='station'&&o.relation==='ally'))engine.removeObject(o.id);
  engine.tick(.2);
  assert.equal(engine.state.classicScriptError,undefined);
  assert.equal(engine.state.outcome?.success,false);
});

test('Lua closures and private Script environments restore from an authoritative checkpoint',()=>{
  const source=`
    local score=0
    local target
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      target=CpuShip():setTemplate("MT52 Hornet"):setPosition(25000,0):orderIdle()
      Script():run("helper.lua")
    end
    function update(dt)
      score=score+1
      if score==9 then
        assert(not target:isValid())
        victory("Human Navy")
      end
    end
  `;
  const scenario=custom(source,{files:{'helper.lua':`
    local n=0
    function update(delta)
      n=n+1
      if n==4 then
        for _,obj in ipairs(getAllObjects()) do
          if obj:getFaction()=="Kraylor" then obj:destroy() end
        end
      end
    end
  `}});
  const engine=new Engine(scenario);
  engine.tick(.8);
  const snapshot=structuredClone({state:engine.state,story:engine.story,npcs:[...engine.npcs]});
  const checkpoint=scenario.checkpoint(engine);
  engine.tick(1);
  assert.equal(engine.state.outcome?.success,true);
  const restored=new Engine(scenario);
  Object.assign(restored,structuredClone({state:snapshot.state,story:snapshot.story}));
  restored.npcs=new Map(snapshot.npcs);
  scenario.restore(restored,checkpoint);
  restored.tick(1);
  assert.deepEqual(restored.state.outcome,engine.state.outcome);
});

test('Lua sandbox only loads supplied text and cannot access JS, system libraries or bytecode loaders',()=>{
  const engine=new Engine(custom(`
    assert(io==nil and os==nil and debug==nil and package==nil and js==nil and fengari==nil)
    assert(load==nil and loadfile==nil and dofile==nil and coroutine==nil)
    function init() PlayerSpaceship():setTemplate("Atlantis") end
  `));
  assert.equal(engine.state.classicScriptError,undefined);
  assert.throws(()=>new Engine(custom('require("../../secret.lua")')),/relative Lua filename/);
  assert.throws(()=>new Engine(custom('require("unknown.lua")')),/not supplied/);
});

test('five repeated runtime errors disable mission updates while retaining the original source location',()=>{
  const engine=new Engine(custom(`function update(dt) if dt>0 then error("failed objective") end end`));
  for(let n=0;n<5;n++)engine.tick(.1);
  assert.match(engine.state.classicScriptError,/scenario_custom.lua:1.*failed objective/);
  assert.equal(engine.state.classicCallbackErrors.length,5);
  assert.equal(engine.state.classicUpdateDisabled,true);
  engine.tick(.5);
  assert.equal(engine.state.classicCallbackErrors.length,5);
  assert.equal(engine.state.outcome,null);
});

test('allocation and infinite update guards stop imported scripts',()=>{
  assert.throws(()=>new Engine(custom(`function init() local a="x"; while true do a=a..a end end`)),/(string exceeds|memory limit exceeded)/);
  assert.throws(()=>new Engine(custom(`function init() string.rep("a",999999999) end`)),/string exceeds/);
  const engine=new Engine(custom(`function update(dt) if dt>0 then while true do end end end`));
  engine.tick(.1);
  assert.match(engine.state.classicScriptError,/Lua (instruction|execution time) limit/);
});

test('crew transfer keeps original Lua identities and physical player controls',()=>{
  const scenario=custom(`
    local first,second,target
    function init()
      first=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("First")
      second=PlayerSpaceship():setTemplate("Phobos M3P"):setCallSign("Second"):setPosition(2000,3000)
      target=CpuShip():setTemplate("MT52 Hornet"):orderAttack(first)
    end
    function update(dt)
      assert(first:getCallSign()=="First")
      assert(second:getCallSign()=="Second")
      assert(target:getOrderTarget()==first)
      if first:hasPlayerAtPosition("Helms") then
        first:transferPlayersToShip(second)
      end
      assert(second:hasPlayerAtPosition("Helms"))
    end
  `);
  const engine=new Engine(scenario);
  engine.tick(.2);
  assert.equal(engine.state.classicScriptError,undefined);
  assert.equal(engine.state.player.name,'Second');
  assert.equal(engine.state.player.id,'player');
  assert.equal(engine.state.objects.find(o=>o.name==='First')?.classicEntityId,'player');
  const first=engine.state.objects.find(o=>o.name==='First');
  assert.equal(scenario.transferCrew(engine,first.id),true);
  assert.equal(engine.state.player.name,'First');
  const choices=scenario.spawnableTemplates(engine);
  assert.ok(choices.find(t=>t.id==='Atlantis'));
  const added=scenario.spawnPlayer(engine,{template:'Atlantis'});
  assert.ok(added);
  assert.equal(engine.getObject(added).classicType,'PlayerSpaceship');
});

test('scripted respawn callback transfers crew before the destroyed ship is removed',()=>{
  const scenario=custom(`
    local p
    function init()
      p=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Lost")
      p:onDestruction(function(self)
        local replacement=PlayerSpaceship():setTemplate("Phobos M3P"):setCallSign("Replacement")
        self:transferPlayersToShip(replacement)
      end)
    end
  `);
  const engine=new Engine(scenario);
  engine.damage('player',100000,'environment','hazard');
  assert.equal(engine.state.classicScriptError,undefined);
  assert.equal(engine.state.outcome,null);
  assert.equal(engine.state.player.name,'Replacement');
  assert.equal(engine.state.objects.some(o=>o.name==='Lost'),false);
  const live=engine.snapshot();
  assert.equal(live.shipLoss.name,'Lost');
  assert.equal(live.shipLoss.relievedAt,live.time);
  assert.deepEqual(live.damageZones,{});
  assert.equal(live.panelBanks,undefined);
  engine.tick(6.1);
  assert.equal(engine.snapshot().shipLoss,undefined);
});


test('original Basic station communication preserves incoming message and dispatches native supply script',()=>{
  const deps={...files,...Object.fromEntries(['comms_station.lua','comms_ship.lua','comms_supply_drop.lua','supply_drop.lua','luax.lua'].map(f=>[f,read(f)]))};
  const filename='scenario_00_basic.lua';
  const scenario=createLegacyScenario({filename,source:read(filename),files:deps,settings:{Enemies:'Empty'}});
  const engine=new Engine(scenario);
  const stationId=engine.state.hail.id;
  assert.equal(engine.state.hail.ringing,true);
  assert.equal(engine.act('comms',{type:'hail',id:stationId}).ok,true);
  assert.match(engine.state.hail.lines[0].text,/objective/);
  assert.equal(engine.act('comms',{type:'hangup'}).ok,true);
  engine.act('comms',{type:'waypoint',x:20,y:30});
  assert.equal(engine.act('comms',{type:'hail',id:stationId}).ok,true);
  const option=engine.state.hail.options.find(o=>/supply drop/i.test(o.label));
  assert.ok(option);
  assert.equal(engine.snapshot().hail.canScreen,false);
  assert.equal(engine.act('comms',{type:'screen',enabled:true}).ok,false);
  assert.equal(engine.state.hail.onScreen,false);
  assert.equal(engine.state.hail.options.find(o=>/supply drop/i.test(o.label)).id,option.id);
  assert.equal(engine.act('comms',{type:'reply',id:option.id}).ok,true);
  const wp=engine.state.hail.options.find(o=>/^WP /.test(o.label));
  assert.ok(wp);
  assert.equal(engine.act('comms',{type:'reply',id:wp.id}).ok,true);
  assert.equal(engine.state.classicScriptError,undefined);
  assert.match(engine.state.hail.lines.at(-1).text,/dispatched a supply ship/);
  assert.ok(engine.state.objects.some(o=>o.classicTemplate==='Flavia'));
  assert.ok(engine.state.player.reputation<300);
  scenario.dispose(engine);
});

test('multicrew hails and custom buttons preserve each ship context',()=>{
  const scenario=custom(`
    local function stationComms(source,target)
      setCommsMessage("Welcome "..source:getCallSign())
      addCommsReply("Answer",function(s,t)
        s:setCallSign(s:getCallSign().."-answer")
        setCommsMessage(s:getCallSign())
      end)
    end
    function init()
      local one=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("First")
      local two=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Second")
      one:addCustomMessageWithCallback("Relay","shared","Dismiss One",function() one:setCallSign("First-dismissed") end)
      two:addCustomButton("Relay","shared","Use Two",function() two:setCallSign("Second-custom") end)
      SpaceStation():setTemplate("Small Station"):setFaction("Human Navy"):setCommsFunction(stationComms)
    end
  `);
  const engine=new Engine(scenario,{multiCrew:true});
  const second=engine.state.objects.find(o=>o.classicType==='PlayerSpaceship');
  const station=engine.state.objects.find(o=>o.kind==='station');
  engine.setClassicCrews([{id:'one',role:'comms',shipId:'player'},{id:'two',role:'comms',shipId:second.id}]);
  const oneBridge=classicBridge(engine,engine.state.player),twoBridge=classicBridge(engine,second);
  assert.equal(engine.act('comms',{type:'hail',id:station.id},{shipId:'player'}).ok,true);
  assert.equal(engine.act('comms',{type:'hail',id:station.id},{shipId:second.id}).ok,true);
  assert.match(oneBridge.hail.lines.at(-1).text,/First/);
  assert.match(twoBridge.hail.lines.at(-1).text,/Second/);
  const oneReply=oneBridge.hail.options[0].id,twoReply=twoBridge.hail.options[0].id;
  assert.notEqual(oneReply,twoReply);
  assert.equal(engine.act('comms',{type:'reply',id:oneReply},{shipId:'player'}).ok,true);
  assert.equal(engine.act('comms',{type:'reply',id:twoReply},{shipId:second.id}).ok,true);
  assert.equal(engine.state.player.name,'First-answer');
  assert.equal(second.name,'Second-answer');
  assert.equal(engine.act('comms',{type:'classicCustom',id:'shared'},{shipId:'player'}).ok,true);
  assert.equal(engine.act('comms',{type:'classicCustom',id:'shared'},{shipId:second.id}).ok,true);
  assert.equal(engine.state.player.name,'First-dismissed');
  assert.equal(second.name,'Second-custom');
  assert.equal(engine.state.classicControls.some(c=>c.entity==='player'&&c.id==='shared'),false);
  assert.equal(engine.state.classicControls.some(c=>c.entity===second.id&&c.id==='shared'),true);
  scenario.dispose(engine);
});

test('native Lua table iteration and seeded random resume with identical dynamic world inputs',()=>{
  const scenario=custom(`
    local ships={}
    local values={alpha=1,beta=2,gamma=3,delta=4}
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      for key,_ in pairs(values) do
        ships[key]=CpuShip():setTemplate("MT52 Hornet"):setCallSign(key):setPosition(random(10000,20000),0):orderIdle()
      end
    end
    function update(dt)
      if dt==0 then return end
      for key,ship in pairs(ships) do
        local x,y=ship:getPosition()
        ship:setPosition(x+random(1,2),y)
      end
    end
  `);
  const first=new Engine(scenario),second=new Engine(scenario);
  assert.deepEqual(first.state.objects,second.state.objects);
  first.tick(2);
  const checkpoint=scenario.checkpoint(first);
  const snapshot=structuredClone({state:first.state,story:first.story,npcs:[...first.npcs]});
  const resumed=new Engine(scenario,{restoring:true});
  Object.assign(resumed,{state:snapshot.state,story:snapshot.story,npcs:new Map(snapshot.npcs)});
  scenario.restore(resumed,checkpoint);
  first.tick(2);resumed.tick(2);
  assert.equal(resumed.state.classicScriptError,undefined);
  assert.deepEqual(resumed.state.objects,first.state.objects);
  scenario.dispose(first);scenario.dispose(second);scenario.dispose(resumed);
});

test('raw ECS entities share live transform, collision, faction and hull state with legacy methods and resume',()=>{
  const scenario=custom(`
    local contact
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      contact=createEntity()
      contact.components={
        transform={position={30000,40000},rotation=15},
        physics={type="Static",size={400,200}},
        callsign={callsign="Raw ECS Contact"},
        hull={max=200,current=150},
        faction={entity=getFactionInfo("Kraylor")},
        ai_controller={orders="idle"},
      }
      assert(type(contact)=="userdata")
      assert(contact:getCallSign()=="Raw ECS Contact")
      assert(contact:getFaction()=="Kraylor")
      local x,y=contact:getPosition()
      assert(x==30000 and y==40000)
      assert(contact:getSize()[1]==400)
      contact.components.transform.position[1]=32000
      x,y=contact:getPosition()
      assert(x==32000 and y==40000)
      assert(contact:getHull()==150)
      contact.components.hull.current=120
      assert(contact:getHull()==120)
      contact:setPosition(35000,45000)
      assert(contact.components.transform.position[1]==35000)
      local found=false
      for _,entity in ipairs(getEntitiesWithComponent("hull")) do
        if entity==contact then found=true end
      end
      assert(found)
    end
    function update(dt)
      if dt<=0 then return end
      local x,y=contact:getPosition()
      contact.components.transform.position={x+1,y}
      assert(contact:getPosition()==x+1)
    end
  `);
  const e=new Engine(scenario);
  const target=e.state.objects.find(o=>o.name==='Raw ECS Contact');
  assert.equal(target.faction,'Kraylor');
  assert.deepEqual(target.collisionBox,[4,2]);
  assert.equal(target.hull,60);
  assert.equal(target.x,350);
  e.tick(.3);
  assert.equal(e.state.classicScriptError,undefined);
  const checkpoint=scenario.checkpoint(e);
  const snapshot=structuredClone({state:e.state,story:e.story,npcs:[...e.npcs]});
  const resumed=new Engine(scenario,{restoring:true});
  Object.assign(resumed,{state:snapshot.state,story:snapshot.story,npcs:new Map(snapshot.npcs)});
  scenario.restore(resumed,checkpoint);
  e.tick(.3);resumed.tick(.3);
  assert.equal(resumed.state.classicScriptError,undefined);
  assert.deepEqual(resumed.state.objects,e.state.objects);
  scenario.dispose(e);scenario.dispose(resumed);
});

test('native destruction and generic removal callbacks run independently and ordinary physics events do not grow the Lua journal',()=>{
  const scenario=custom(`
    function init()
      local ship=PlayerSpaceship():setTemplate("Atlantis")
      local target=CpuShip():setTemplate("MT52 Hornet"):setCallSign("Target"):orderIdle():setPosition(50000,0)
      local manual=Artifact():setCallSign("Manual"):setPosition(90000,0)
      target:onDestruction(function(self,attacker) ship:setCallSign("Combat") end)
      target:onDestroyed(function(self) ship:setCallSign(ship:getCallSign().."-Removed") end)
      manual:onDestroyed(function(self) ship:setCallSign(ship:getCallSign().."-Manual") end)
      addGMFunction("Remove",function() manual:destroy() end)
    end
  `);
  const e=new Engine(scenario);
  const target=e.state.objects.find(o=>o.name==='Target');
  const initial=scenario.journal(e).length;
  for(let n=0;n<20;n++)scenario.onCollision(e,target.id,'player');
  assert.equal(scenario.journal(e).length,initial);
  e.damage(target.id,100000,'player','beam');
  assert.equal(e.state.player.name,'Combat-Removed');
  scenario.invokeGM(e,e.state.classicGM.buttons.find(o=>o.label==='Remove').id);
  assert.equal(e.state.player.name,'Combat-Removed-Manual');
  assert.equal(e.state.objects.some(o=>o.name==='Manual'),false);
  scenario.dispose(e);
});

test('secondary player ship rotation and target rotation retain its own helm course',()=>{
  const scenario=custom(`
    function init()
      PlayerSpaceship():setTemplate("Atlantis"):setRotation(12)
      second=PlayerSpaceship():setTemplate("Atlantis"):setPosition(10000,0):setRotation(90)
      addGMFunction("Target",function() second:commandTargetRotation(42):setRotation(10) end)
    end
  `);
  const e=new Engine(scenario,{multiCrew:true});
  const second=e.state.objects.find(o=>o.classicType==='PlayerSpaceship');
  assert.equal(second.heading,180);
  assert.equal(second.course,180);
  scenario.invokeGM(e,e.state.classicGM.buttons.find(o=>o.label==='Target').id);
  assert.equal(second.course,132);
  assert.equal(second.heading,100);
  assert.equal(e.state.player.course,102);
  scenario.dispose(e);
});

test('a failing comms callback is diagnosed and can be restored without ending the mission',()=>{
  const scenario=custom(`
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      SpaceStation():setTemplate("Small Station"):setFaction("Human Navy"):setPosition(1000,0):setCommsFunction(function(source)
        assert(source:isCommsOpening())
        setCommsMessage("Before error")
        error("Test callback failure")
      end)
    end
  `);
  const e=new Engine(scenario);
  const station=e.state.objects.find(o=>o.kind==='station');
  e.act('comms',{type:'hail',id:station.id});
  assert.equal(e.state.outcome,null);
  assert.match(e.state.classicCallbackErrors[0].message,/Test callback failure/);
  const checkpoint=scenario.checkpoint(e);
  const resumed=new Engine(scenario,{restoring:true});
  Object.assign(resumed,structuredClone({state:e.state,story:e.story}));
  resumed.npcs=new Map(e.npcs);
  scenario.restore(resumed,checkpoint);
  resumed.tick(.2);
  assert.equal(resumed.state.outcome,null);
  assert.equal(resumed.state.classicScriptError,undefined);
  scenario.dispose(e);scenario.dispose(resumed);
});

test('public native scenario utilities, scheduled threads and host control requests work from Lua',()=>{
  const scenario=custom(`
    local ship
    function init()
      ship=PlayerSpaceship():setTemplate("Atlantis")
      setDefaultSkybox("simulation")
      assert(type(getEEVersion())=="number")
      assert(coroutine==nil)
      assert(toJSON({z=2,a={true,"text"}})=='{"a":[true,"text"],"z":2}')
      local decoded,number=fromJSON('{"x":[1,null,3],"yes":true}',"42")
      assert(decoded.x[1]==1 and decoded.x[2]==nil and decoded.x[3]==3 and decoded.yes and number==42)
      local zone=Zone():setPoints(0,0,2000,0,2000,2000,0,2000)
      assert(isInsideZone(1000,1000,zone) and not isInsideZone(3000,3000,zone))
      local x,y=zone:getPosition();assert(x==1000 and y==1000)
      assert(beamVsShieldFrequencyDamageFactor(5,5)==0.5)
      setPlayerShipCustomFunction(ship,"button","positions","Multi",{"helms","relay"},function() ship:setCallSign("Multi") end,1)
      commandTargetRotation(ship,90)
      pauseGame()
      assert(isGamePaused())
      startThread(function()
        ship:setCallSign("Start")
        yield()
        ship:setCallSign("Next")
        local dt=yield()
        if dt==0 then ship:setCallSign("Resumed") end
        unpauseGame()
        setScenario("scenario_03_waves.lua",{Enemies="Easy",Time="20min"})
        shutdownGame()
      end)
    end
  `);
  const e=new Engine(scenario);
  assert.equal(e.state.skybox,'simulation');
  assert.equal(e.state.classicScriptPaused,true);
  assert.equal(e.state.player.course,180);
  assert.deepEqual(e.state.classicControls.find(c=>c.id==='positions').positions,['helms','relay']);
  assert.equal(e.state.player.name,'Next');
  e.tick(.1);
  assert.equal(e.state.time,0);
  assert.equal(e.state.classicScriptError,undefined);
  assert.equal(e.state.player.name,'Resumed');
  assert.equal(e.state.classicScriptPaused,false);
  assert.deepEqual({...e.state.classicNextScenario.settings},{Enemies:'Easy',Time:'20min'});
  assert.equal(e.state.classicNextScenario.filename,'scenario_03_waves.lua');
  assert.equal(e.state.classicScriptShutdown,true);
  scenario.dispose(e);
});

test('coroutine-backed native threads share the VM execution quota',()=>{
  const e=new Engine(custom(`
    function init()
      startThread(function()
        yield()
        yield()
        while true do end
      end)
    end
  `));
  e.tick(.1);
  assert.match(e.state.classicScriptError,/Lua (instruction|execution time) limit/);
});

test('a transient native update error recovers on the next tick and keeps its closure state after restore',()=>{
  const scenario=custom(`
    local stage=0
    function update(dt)
      if dt==0 then return end
      stage=stage+1
      if stage==1 then error("One-time failure") end
      if stage==2 then victory("Human Navy") end
    end
  `);
  const e=new Engine(scenario);
  e.tick(.1);
  assert.equal(e.state.classicScriptError,undefined);
  assert.match(e.state.classicCallbackErrors[0].message,/One-time failure/);
  const checkpoint=scenario.checkpoint(e);
  const resumed=new Engine(scenario,{restoring:true});
  Object.assign(resumed,structuredClone({state:e.state,story:e.story}));
  resumed.npcs=new Map(e.npcs);
  scenario.restore(resumed,checkpoint);
  resumed.tick(.1);
  assert.equal(resumed.state.outcome?.success,true);
  scenario.dispose(e);scenario.dispose(resumed);
});

test('launched missile components expose native scaled ordnance and keep motor timeout separate from lifetime',()=>{
  const scenario=custom(`
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      addGMFunction("Inspect missile",function()
        local missile=getEntitiesWithComponent("missile_flight")[1]
        assert(missile.components.physics.type=="sensor")
        assert(missile.components.missile_flight.speed==250)
        assert(missile.components.missile_flight.timeout==0)
        assert(missile.components.lifetime.maximum==27)
        assert(missile.components.lifetime.alive_for==3)
        assert(missile.components.explode_on_touch.damage_at_center==20)
        assert(missile.components.explode_on_touch.damage_at_edge==20)
        assert(missile.components.explode_on_touch.blast_range==40)
        assert(missile.components.explode_on_touch.full_damage_after==4)
        missile.components.missile_flight={speed=350,timeout=5}
        assert(missile.components.lifetime.maximum==27)
        missile.components.lifetime={maximum=35,alive_for=7}
        assert(missile:getLifetime()==28)
        missile.components.missile_flight=nil
        assert(missile.components.missile_flight==nil)
      end)
    end
  `);
  const e=new Engine(scenario);
  const projectile={id:'test-missile',classicType:'HVLI',type:'hvli',from:'player',to:null,
    faction:'Human Navy',x:0,y:0,heading:0,aim:0,scale:2,age:3,speed:2.5,lifetime:27,collisionBox:[.1,.3]};
  e.projectiles.push(projectile);
  scenario.invokeGM(e,e.state.classicGM.buttons[0].id);
  assert.equal(e.state.classicCallbackErrors,undefined);
  assert.equal(projectile.speed,3.5);
  assert.equal(projectile.lifetime,35);
  assert.equal(projectile.age,7);
  assert.equal(projectile.classicFlightDisabled,true);
  scenario.dispose(e);
});

test('typed GM creation, editing, orders, selection and removal preserve Lua entity identities',()=>{
  const scenario=custom(`
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      FactionInfo():setName("Test Faction")
      addGMFunction("Move selection",function()
        onGMClick(function(x,y)
          for _,entity in ipairs(getGMSelection()) do entity:setPosition(x,y) end
          onGMClick(nil)
        end)
      end)
    end
  `);
  const e=new Engine(scenario);
  const catalog=scenario.gmCatalog(e);
  assert.ok(catalog.factions.includes('Test Faction'));
  assert.ok(catalog.templates.some(t=>t.id==='Atlantis'&&t.kind==='PlayerSpaceship'));
  assert.equal(scenario.gmCreate(e,{kind:'CpuShip',template:'Atlantis',x:1,y:2}),null);
  const id=scenario.gmCreate(e,{kind:'CpuShip',template:'MT52 Hornet',faction:'Test Faction',x:10,y:20,heading:45});
  assert.ok(id);
  const object=e.getObject(id);
  assert.equal(object.faction,'Test Faction');
  assert.equal(object.x,10);assert.equal(object.y,20);assert.equal(object.heading,45);
  assert.equal(scenario.gmOrder(e,[id],{order:'attack',targetId:'player'}),true);
  assert.equal(object.legacyOrder,'attack');
  assert.equal(object.legacyTarget,'player');
  assert.equal(scenario.gmEdit(e,[id],{callsign:'GM Edit',heading:90,faction:'Kraylor',hull:10,x:25}),true);
  assert.equal(object.name,'GM Edit');
  assert.equal(object.heading,90);
  assert.equal(object.faction,'Kraylor');
  assert.equal(object.hull,1000/object.classicHullMax);
  assert.equal(object.x,25);assert.equal(object.y,20);
  scenario.setGMSelection(e,['player',id]);
  scenario.invokeGM(e,e.state.classicGM.buttons.find(b=>b.label==='Move selection').id);
  assert.equal(e.state.classicGM.click,true);
  scenario.invokeGMClick(e,30,40);
  assert.equal(object.x,30);assert.equal(object.y,40);
  assert.equal(e.state.player.x,30);assert.equal(e.state.player.y,40);
  assert.equal(e.state.classicGM.click,false);
  const snapshot=structuredClone({state:e.state,story:e.story,npcs:[...e.npcs]});
  const checkpoint=scenario.checkpoint(e),restored=new Engine(scenario,{restoring:true});
  Object.assign(restored,{state:snapshot.state,story:snapshot.story,npcs:new Map(snapshot.npcs)});
  scenario.restore(restored,checkpoint);
  assert.equal(scenario.gmRemove(restored,[id],true),true);
  assert.equal(restored.getObject(id),undefined);
  assert.ok(restored.state.legacyScenery.some(o=>o.classicType==='ExplosionEffect'));
  assert.equal(restored.state.classicCallbackErrors,undefined);
  scenario.dispose(e);scenario.dispose(restored);
});

test('stock GM point-spawn and selection-dependent commands use their original callbacks',()=>{
  const basic=original('scenario_00_basic.lua',{Enemies:'Empty'});
  const e=new Engine(basic);
  const button=label=>e.state.classicGM.buttons.find(b=>b.label===label).id;
  basic.invokeGM(e,button('Position: Random'));
  const before=new Set(e.state.objects.map(o=>o.id));
  basic.invokeGM(e,button('Random friendly'));
  assert.equal(e.state.classicGM.click,true);
  basic.invokeGMClick(e,120,200);
  const friend=e.state.objects.find(o=>!before.has(o.id)&&o.classicType==='CpuShip');
  assert.ok(friend);
  assert.equal(friend.faction,'Human Navy');
  assert.ok(Math.hypot(friend.x-120,friend.y-200)<25);
  assert.equal(e.state.classicGM.click,false);
  assert.equal(e.state.classicCallbackErrors,undefined);
  basic.dispose(e);

  const empty=original('scenario_10_empty.lua');
  const world=new Engine(empty);
  const keep=empty.gmCreate(world,{kind:'Artifact',x:120,y:250});
  const drop=empty.gmCreate(world,{kind:'Asteroid',x:160,y:280});
  empty.setGMSelection(world,['player',keep]);
  empty.invokeGM(world,world.state.classicGM.buttons.find(b=>b.label==='Delete unselected').id);
  assert.ok(world.getObject(keep));
  assert.equal(world.getObject(drop),undefined);
  assert.notEqual(world.state.player.classicDestroyed,true);
  assert.equal(world.state.classicCallbackErrors,undefined);
  empty.dispose(world);
});

test('native entity callback errors are diagnosed without blocking destruction or subsequent updates',()=>{
  const scenario=custom(`
    local count=0
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      local manual=Artifact():setPosition(50000,0)
      manual:onDestroyed(function() error("Removal callback failed") end)
      addGMFunction("Delete",function() manual:destroy() end)
    end
    function update(dt)
      if dt>0 then count=count+1 end
      if count==2 then victory("Human Navy") end
    end
  `);
  const e=new Engine(scenario);
  const artifact=e.state.objects.find(o=>o.classicType==='Artifact');
  scenario.invokeGM(e,e.state.classicGM.buttons[0].id);
  assert.equal(e.getObject(artifact.id),undefined);
  assert.match(e.state.classicCallbackErrors[0].message,/Removal callback failed/);
  assert.equal(e.state.classicScriptError,undefined);
  e.tick(.1);e.tick(.1);
  assert.equal(e.state.outcome?.success,true);
  scenario.dispose(e);
});

test('legacy typeName exposes the object class independently from its native template designation',()=>{
  const scenario=custom(`
    function init()
      local player=PlayerSpaceship():setTemplate("Atlantis")
      local cpu=CpuShip():setTemplate("MT52 Hornet")
      local station=SpaceStation():setTemplate("Small Station")
      assert(player.typeName=="PlayerSpaceship" and player:getTypeName()=="Atlantis")
      assert(cpu.typeName=="CpuShip" and cpu:getTypeName()=="MT52 Hornet")
      assert(station.typeName=="SpaceStation" and station:getTypeName()=="Small Station")
      cpu:setTypeName("Modified designation")
      assert(cpu.typeName=="CpuShip" and cpu:getTypeName()=="Modified designation")
      assert(Asteroid().typeName=="Asteroid")
      assert(Mine().typeName=="Mine")
    end
  `);
  const e=new Engine(scenario);
  assert.equal(e.state.classicScriptError,undefined);
  scenario.dispose(e);
});

test('native AI orders expose the C++ enum display labels with case-insensitive component input',()=>{
  const e=new Engine(custom(`
    function init()
      local target=PlayerSpaceship():setTemplate("Atlantis")
      local npc=CpuShip():setTemplate("MT52 Hornet"):setPosition(100,200)
      assert(npc:orderAttack(target):getOrder()=="Attack")
      assert(npc.components.ai_controller.orders=="Attack")
      assert(npc:orderIdle():getOrder()=="Idle")
      assert(npc:getOrderTarget()==target)
      assert(npc:orderRoaming():getOrder()=="Roaming")
      local x,y=npc:getOrderTargetLocation();assert(x==100 and y==200)
      assert(npc:orderDefendLocation(300,400):getOrder()=="Defend Location")
      assert(npc:orderFlyTowardsBlind(500,600):getOrder()=="Fly towards (ignore all)")
      assert(npc:orderDock(target):getOrder()=="Dock")
      npc.components.ai_controller.orders="DEFENDTARGET"
      assert(npc:getOrder()=="Defend Target")
    end
  `));
  assert.equal(e.state.classicScriptError,undefined);
});

test('runtime weapon and drive creation equips previously unarmed templates with live systems',()=>{
  const scenario=custom(`
    function init()
      local player=PlayerSpaceship():setTemplate("Piranha")
      assert(not player:hasSystem("beamweapons"))
      player:setBeamWeapon(0,90,0,1000,1,10)
      assert(player:hasSystem("beamweapons") and player:getSystemPower("beamweapons")==1)
      local freighter=CpuShip():setTemplate("Goods Freighter 1"):setPosition(25000,0):orderIdle()
      assert(not freighter:hasSystem("missilesystem"))
      freighter:setWeaponTubeCount(1):setWeaponStorageMax("Homing",4):setWeaponStorage("Homing",4)
      assert(freighter:hasSystem("missilesystem") and freighter:getSystemPower("missilesystem")==1)
      assert(freighter:getWeaponStorage("Homing")==4)
      freighter:setJumpDrive(true):setJumpDriveRange(2000,25000):setJumpDriveCharge(100)
      freighter:setJumpDrive(false):setJumpDrive(true)
      assert(freighter:getJumpDriveCharge()==50000)
    end
  `);
  const e=new Engine(scenario);
  assert.equal(e.state.player.classicSystems.beamweapons.power,100);
  const freighter=e.state.objects.find(o=>o.classicTemplate==='Goods Freighter 1');
  assert.equal(freighter.classicSystems.missilesystem.power,100);
  assert.equal(freighter.classicWeaponStorage.homing,4);
  assert.deepEqual(freighter.classicJumpRange,[5000,50000]);
  scenario.dispose(e);
});

test('native artifact and model physics use their authored collider dimensions and types',()=>{
  const scenario=custom(`
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      local artifact=Artifact()
      assert(artifact:getSize()==100)
      assert(artifact.components.physics.type=="sensor")
      artifact:setModel("artifact1")
      assert(artifact:getSize()==50)
      assert(artifact.components.physics.type=="dynamic")
      local probe=ScanProbe()
      assert(probe.components.physics.type=="sensor")
      local jammer=WarpJammer()
      assert(jammer:getSize()==150)
      assert(jammer.components.physics.type=="dynamic")
      local supply=SupplyDrop()
      assert(supply:getSize()==50)
      assert(supply.components.physics.type=="dynamic")
      local station=SpaceStation():setTemplate("Small Station")
      assert(station.components.physics.type=="static")
    end
  `);
  const e=new Engine(scenario);
  assert.equal(e.state.classicScriptError,undefined);
  scenario.dispose(e);
});

test('native require executes each requested script and preserves all Lua return values',()=>{
  const scenario=custom(`
    function init()
      local a,b,c=require("helper.lua")
      assert(a==1 and b==nil and c=="result")
      local d,_,f=require("helper.lua")
      assert(d==2 and f=="result")
      assert(require("empty.lua")==nil)
      PlayerSpaceship():setTemplate("Atlantis")
    end
  `,{files:{'helper.lua':'helperCalls=(helperCalls or 0)+1; return helperCalls,nil,"result"','empty.lua':'emptyCalls=1'}});
  const e=new Engine(scenario);
  assert.equal(e.state.classicScriptError,undefined);
  scenario.dispose(e);
});

test('native allowed crew-position masks preserve Tactical membership separately from split Bridge roles',()=>{
  const scenario=custom(`
    function init()
      local player=PlayerSpaceship():setTemplate("Atlantis")
      player.components.player_control.allowed_positions={"TACTICALOFFICER"}
      assert(player.components.player_control.allowed_positions[1]=="tactical")
      addGMFunction("Check crew",function()
        assert(player:hasPlayerAtPosition("Tactical"))
        assert(not player:hasPlayerAtPosition("Helms"))
        assert(not player:hasPlayerAtPosition("Weapons"))
        local crew=getPlayersInfo(player)
        assert(#crew==1 and crew[1].positions[1]=="tactical")
      end)
    end
  `);
  const e=new Engine(scenario,{multiCrew:true});
  e.setClassicCrews([{id:'tactical-user',role:'helm',shipId:'player'}]);
  scenario.invokeGM(e,e.state.classicGM.buttons[0].id);
  assert.equal(e.state.classicCallbackErrors,undefined);
  scenario.dispose(e);
});

test('multi-ship custom controls are retained independently beyond the former global 120-control limit',()=>{
  const scenario=custom(`
    function init()
      for n=1,32 do
        local p=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Crew-"..n)
        for i=1,5 do p:addCustomButton("Relay","choice-"..i,"Choice "..i,function() p:setCallSign("Chosen") end) end
      end
    end
  `);
  const e=new Engine(scenario,{multiCrew:true});
  assert.equal(e.state.classicControls.length,160);
  const last=e.state.objects.find(o=>o.name==='Crew-32');
  assert.equal(e.state.classicControls.filter(control=>control.entity===last.id).length,5);
  scenario.invokeCustom(e,'choice-5',last.id);
  assert.equal(last.name,'Chosen');
  scenario.gmRemove(e,[last.id]);
  assert.equal(e.state.classicControls.some(control=>control.entity===last.id),false);
  scenario.dispose(e);
});

test('native ECS drive, scan and shield configuration updates the live simulation fields',()=>{
  const scenario=custom(`
    function init()
      local ship=PlayerSpaceship():setTemplate("Atlantis")
      ship.components.shields.calibration_time=12
      ship.components.shields.energy_use_per_second=3.5
      ship.components.warp_drive={speed_per_level=900,charge_time=2,max_level=3,heat_per_warp=0.04,energy_warp_per_second=2.8,request=2,current=1}
      ship.components.jump_drive={min_distance=2000,max_distance=25000,charge=25000,charge_time=45,activation_delay=6}
      ship.components.combat_maneuvering_thrusters={boost_speed=300,strafe_speed=100,charge=.5,charge_time=10,boost_request=.5}
      ship.components.impulse_engine.request=.3
      ship.components.maneuvering_thrusters.target=1.1754943508222875e-38
      ship.components.maneuvering_thrusters.rotation_request=0.5
      assert(ship.components.maneuvering_thrusters.target<1e-30)
      ship:commandTargetRotation(135)
      assert(ship.components.maneuvering_thrusters.target==135 and ship.components.maneuvering_thrusters.rotation_request<1e-30)
      ship.components.hacking_device.effectiveness=.9
      ship.components.scan_probe_launcher.recharge=3
    end
  `);
  const e=new Engine(scenario),ship=e.state.player;
  assert.equal(ship.classicCalibrationTime,12);
  assert.equal(ship.classicShieldEnergy,3.5);
  assert.equal(ship.warpSpeed,9);assert.equal(ship.warpChargeTime,2);assert.equal(ship.warpMaxLevel,3);
  assert.equal(ship.classicWarpHeat,.04);assert.equal(ship.classicWarpEnergy,2.8);
  assert.deepEqual(ship.classicJumpRange,[2000,25000]);assert.equal(ship.classicJumpChargeTime,45);assert.equal(ship.classicJumpActivation,6);
  assert.equal(ship.classicCombat.charge,.5);assert.equal(ship.classicCombat.chargeTime,10);
  assert.equal(ship.throttle,30);assert.equal(ship.course,225);assert.equal(ship.classicRotationRequest,undefined);
  assert.equal(ship.classicHackEffectiveness,.9);assert.equal(ship.classicProbeRecharge,3);
  scenario.dispose(e);
});
