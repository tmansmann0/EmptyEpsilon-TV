import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MissionLibrary } from '../legacy/library.js';
import { Engine } from '../server/engine.js';
import { classicBridge } from '../server/sim/classic-crews.js';
import { boardShip } from '../server/sim/mission-commands.js';

function imported(t, source, crew=[], rules) {
  const library=new MissionLibrary();
  const id=library.add({id:'mission-regression',scripts:[{name:'scenario_regression.lua',source}]});
  const scenario=library.build(id,{seed:19,rules});
  const engine=new Engine(scenario,{multiCrew:true,crew});
  t.after(()=>scenario.dispose(engine));
  assert.equal(engine.state.classicScriptError,undefined);
  return {scenario,engine};
}

const named=(engine,name)=>[engine.state.player,...engine.state.objects].find(o=>o.name===name);
function gm(scenario,engine,label) {
  const button=engine.state.classicGM.buttons.find(b=>b.label===label);
  assert.ok(button,'Missing GM action '+label);
  scenario.invokeGM(engine,button.id);
  assert.equal(engine.state.classicScriptError,undefined);
  assert.equal(engine.state.classicCallbackErrors,undefined);
}

test('imported ship commands keep weapons, navigation, engineering and NPC targets scoped to their ship',t=>{
  const {engine,scenario}=imported(t,`
    -- Name: Fleet command interface
    local first, second, escort, lock, intercept
    function init()
      first=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Primary"):setPosition(0,-40000)
      second=PlayerSpaceship():setTemplate("Atlantis"):setCallSign("Second"):setPosition(0,0):setRotation(0)
      lock=SpaceStation():setTemplate("Medium Station"):setCallSign("Lock"):setFaction("Exuari"):setPosition(15000,1000)
      intercept=SpaceStation():setTemplate("Small Station"):setCallSign("Intercept"):setFaction("Exuari"):setPosition(18000,-3000)
      escort=CpuShip():setTemplate("MT52 Hornet"):setCallSign("Escort"):setFaction("Human Navy"):setPosition(-15000,0):orderAttack(intercept)
      commandSetTarget(escort,lock)
      assert(escort:getTarget()==lock and escort.components.weapons_target.entity==lock)
      assert(escort:getOrderTarget()==intercept)
      commandTargetRotation(escort,111)
      commandImpulse(escort,-0.25)
      escort:setWarpDrive(true):setWarpSpeed(500)
      commandWarp(escort,2)
      assert(escort.components.maneuvering_thrusters.target==111)
      assert(escort.components.impulse_engine.request==-0.25 and escort.components.warp_drive.request==2)
      commandWarp(escort,0)
      escort.components.weapons_target=nil
      assert(escort:getTarget()==nil)
      second:commandSetTarget(lock):commandTargetRotation(30):commandImpulse(0.5)
      assert(second:getTarget()==lock and first:getTarget()==nil)
      second:setMaxCoolant(3)
      second:commandSetSystemPowerRequest("impulse",10):commandSetSystemCoolantRequest("impulse",10)
      assert(second.components.impulse_engine.power_request==3 and second.components.impulse_engine.coolant_request==3)
      second:setShieldsFrequency(4):commandSetShieldFrequency(8):commandSetShields(true)
      assert(second:getShieldsFrequency()==8 and not second:getShieldsActive())
      second:commandSetBeamFrequency(12):commandSetBeamSystemTarget("maneuver")
      assert(second:getBeamFrequency()==12 and second:getBeamSystemTargetName()=="maneuver")
      second:commandActivateSelfDestruct()
      assert(second.components.self_destruct.active and second.components.self_destruct.countdown==0)
      second:commandCancelSelfDestruct()
      assert(not second.components.self_destruct.active)
      second:setSelfDestructDamage(41):setCanSelfDestruct(false)
      assert(not second:getCanSelfDestruct() and second:getSelfDestructDamage()==0)
      second:setCanSelfDestruct(true)
      assert(second:getCanSelfDestruct() and second:getSelfDestructDamage()==150)
      second:commandSetAlertLevel("red"):commandMainScreenSetting("tactical"):commandMainScreenOverlay("showcomms")
      assert(second:getAlertLevel()=="RED ALERT" and first:getAlertLevel()=="Normal")
      second:setWeaponTubeCount(2)
      for index=1,2 do
        second.components.missile_tubes[index].state="loaded"
        second.components.missile_tubes[index].type_loaded="homing"
      end
      commandFireTube(second,0,35)
      second:commandFireTubeAtTarget(1,intercept)
      assert(second:getTarget()==lock)
      second:commandAddWaypoint(1000,2000):commandAddWaypoint(3000,4000):commandAddWaypoint(5000,6000)
      second:commandRemoveWaypoint(0):commandAddWaypoint(7000,8000)
      assert(second:getWaypointID(1)==2 and second:getWaypointID(2)==3 and second:getWaypointID(3)==1)
      second:commandMoveWaypoint(2,9000,10000)
      local x,y=second:getWaypoint(1);assert(x==9000 and y==10000)
      assert(first:getWaypointCount()==0 and lock:getWaypointCount()==0)
      addGMFunction("Check",function()
        assert(escort:getTarget()==intercept and escort.components.weapons_target.entity==intercept)
        assert(second:getWaypointID(4)==4)
        second:commandMoveWaypoint(4,12000,-13000)
        second:commandRemoveWaypoint(2)
        second:commandAddWaypoint(-2000,4000)
        for i=1,10 do second:commandAddWaypoint(i*100,0) end
        assert(second:getWaypointCount()==9)
      end)
    end
  `);
  const primary=named(engine,'Primary'),second=named(engine,'Second'),lock=named(engine,'Lock');
  const bridge=classicBridge(engine,second);
  assert.equal(second.course,120);
  assert.equal(second.throttle,50);
  assert.equal(second.classicShieldLevels.length,2);
  assert.equal(second.classicCalibration,25);
  assert.equal(bridge.view,'tactical');
  assert.equal(bridge.alert,'red');
  assert.equal(classicBridge(engine,primary).target,null);
  assert.equal(engine.projectiles.length,2);
  assert.equal(engine.projectiles[0].aim,125);
  assert.ok(engine.projectiles.every(p=>p.from===second.id && p.to===lock.id));
  assert.deepEqual(bridge.waypoints.map(w=>[w.id,w.name,w.x,w.y]),[
    ['wp-2','WP 2',90,-100],['wp-3','WP 3',50,-60],['wp-1','WP 1',70,-80],
  ]);
  assert.ok(engine.act('comms',{type:'waypoint',x:42,y:-37},{shipId:second.id}).ok);
  assert.equal(bridge.waypoints.at(-1).id,'wp-4');
  engine.tick(.1);
  gm(scenario,engine,'Check');
  assert.deepEqual(bridge.waypoints.find(w=>w.id==='wp-4'),{id:'wp-4',name:'WP 4',x:120,y:130});
  assert.equal(bridge.waypoints.length,9);
  assert.equal(new Set(bridge.waypoints.map(w=>w.id)).size,9);
  assert.equal(engine.act('comms',{type:'waypoint',x:0,y:0},{shipId:second.id}).ok,false);
  assert.ok(engine.act('comms',{type:'removeWaypoint',id:'wp-3'},{shipId:second.id}).ok);
  assert.ok(engine.act('comms',{type:'waypoint',x:0,y:0},{shipId:second.id}).ok);
  assert.equal(bridge.waypoints.at(-1).id,'wp-3');
  assert.equal(classicBridge(engine,primary).waypoints.length,0);
});

test('imported player lifecycle preserves scripted locks, active indexes, timers, and GM control after respawn',t=>{
  const {engine,scenario}=imported(t,`
    -- Name: Replacement bridge
    local created=0
    local first, second, replacement
    function init()
      onNewPlayerShip(function(ship)
        created=created+1
        ship:setCallSign("Bridge "..created)
        if created==2 then ship:setControlCode("Bravo") end
        if created==3 then ship:setControlCode("Charlie") end
      end)
      first=PlayerSpaceship():setTemplate("Atlantis"):setPosition(-35000,0)
      second=PlayerSpaceship():setTemplate("Phobos M3P"):setPosition(35000,0)
      assert(getPlayerShip(1)==first and getPlayerShip(2)==second)
      first:onDestruction(function(ship)
        assert(ship==first)
        replacement=PlayerSpaceship():setTemplate("Atlantis"):setPosition(0,-35000)
        first:transferPlayersToShip(replacement)
        replacement:addCustomInfo("Helms","mission","Respawned")
      end)
      allowNewPlayerShips(false)
      addGMFunction("Unlock spawn",function() allowNewPlayerShips(true) end)
      addGMFunction("Check crew",function()
        assert(not first:isValid() and getPlayerShipCount()==2)
        local active=getActivePlayerShips()
        assert(getPlayerShip(1)==active[1] and getPlayerShip(2)==active[2])
        assert(replacement:hasPlayerAtPosition("Helms") and second:hasPlayerAtPosition("Relay"))
      end)
      addGMFunction("Destroy second bridge",function()
        second:destroy()
        local active=getActivePlayerShips()
        assert(getPlayerShipCount()==#active and getPlayerShip(1)==active[1] and getPlayerShip(2)==active[2])
        assert(getPlayerShip(3)==nil)
      end)
      addGMFunction("Move selection",function()
        local selected=getGMSelection()
        assert(#selected==1 and selected[1].typeName=="CpuShip")
        onGMClick(function(x,y)
          selected[1]:orderDefendLocation(x,y)
          onGMClick(nil)
        end)
      end)
      startThread(function()
        local elapsed=0
        while elapsed<0.25 do elapsed=elapsed+yield() end
        assert(getScenarioTime()>=0.25)
        addGMMessage("Timer complete")
      end)
    end
  `,[{id:'pilot',name:'Pilot',role:'helm'},{id:'relay',name:'Relay',role:'comms'}]);
  const first=named(engine,'Bridge 1'),second=named(engine,'Bridge 2');
  assert.equal(engine.classicCrewSeat('pilot').shipId,first.id);
  assert.equal(scenario.transferCrew(engine,second.id,first.id,'Helms'),false);
  assert.equal(boardShip(engine,'relay',{id:second.id,code:'incorrect'}),'Incorrect ship control code.');
  assert.equal(boardShip(engine,'relay',{id:second.id,code:'bRaVo'}),null);
  assert.equal(scenario.spawnPlayer(engine,{template:'Atlantis'}),null);
  engine.damageClassic(first.id,100000,'environment','hazard');
  const replacement=named(engine,'Bridge 3');
  assert.ok(replacement);
  assert.notEqual(replacement.id,first.id);
  assert.equal(engine.classicCrewSeat('pilot').shipId,replacement.id);
  assert.equal(engine.classicCrewSeat('relay').shipId,second.id);
  assert.equal(replacement.classicProperties.controlCode,'charlie');
  assert.ok(engine.state.classicControls.some(c=>c.entity===replacement.id&&c.label==='Respawned'));
  gm(scenario,engine,'Check crew');
  gm(scenario,engine,'Unlock spawn');
  const fourth=scenario.spawnPlayer(engine,{template:'Atlantis',x:330,y:-280});
  assert.ok(fourth);
  assert.equal(engine.getObject(fourth).name,'Bridge 4');
  gm(scenario,engine,'Destroy second bridge');
  assert.equal(engine.getObject(second.id),undefined);
  const npcId=scenario.gmCreate(engine,{kind:'CpuShip',faction:'Human Navy',template:'MT52 Hornet',x:180,y:200});
  assert.ok(npcId);
  scenario.setGMSelection(engine,[npcId]);
  gm(scenario,engine,'Move selection');
  assert.equal(engine.state.classicGM.click,true);
  scenario.invokeGMClick(engine,50,-70);
  assert.equal(engine.state.classicGM.click,false);
  assert.equal(engine.getObject(npcId).legacyOrder,'defendLocation');
  assert.deepEqual(engine.getObject(npcId).legacyDestination,{x:50,y:-70});
  assert.equal(scenario.gmEdit(engine,[npcId],{callsign:'Patrol',heading:180,hull:12}),true);
  assert.equal(engine.getObject(npcId).name,'Patrol');
  assert.equal(engine.getObject(npcId).heading,180);
  assert.equal(scenario.gmOrder(engine,[npcId],{order:'formation',targetId:replacement.id,x:5,y:-2}),true);
  assert.equal(engine.getObject(npcId).legacyTarget,replacement.id);
  assert.equal(scenario.gmRemove(engine,[npcId],true),true);
  assert.equal(engine.getObject(npcId),undefined);
  for(let i=0;i<4;i++)engine.tick(.1);
  assert.equal(engine.state.classicGM.message,'Timer complete');
  assert.equal(engine.state.classicCallbackErrors,undefined);
  assert.equal(engine.state.outcome,null);
});

test('imported radio commands open channels after native delay and honor GM interception',t=>{
  const source=`
    -- Name: Scripted radio
    local ship, station
    function init()
      ship=PlayerSpaceship():setTemplate("Atlantis"):setPosition(30000,0)
      station=SpaceStation():setTemplate("Large Station"):setPosition(-30000,0)
      station:setCommsFunction(function()
        assert(comms_source==ship and comms_target==station and ship:isCommsOpening())
        setCommsMessage("Authenticated station")
        addCommsReply("Continue",function() setCommsMessage("Orders accepted") end)
      end)
      ship:commandOpenTextComm(station)
      assert(ship:isCommsOpening() and not ship:isCommsScriptOpen())
      assert(ship.components.comms_transmitter.open_delay==2)
      addGMFunction("Send reply",function()
        assert(not ship:isCommsOpening() and ship:isCommsScriptOpen())
        ship:commandSendComm(0)
      end)
      addGMFunction("Close",function()
        ship:commandCloseTextComm()
        assert(ship:isCommsInactive())
      end)
    end
  `;
  const first=imported(t,source);
  const bridge=classicBridge(first.engine,first.engine.state.player);
  assert.equal(bridge.hail.dialing,true);
  first.engine.tick(1.8);
  assert.equal(bridge.hail.dialing,true);
  first.engine.tick(.3);
  assert.equal(Boolean(bridge.hail.dialing),false);
  assert.equal(bridge.hail.lines.at(-1).text,'Authenticated station');
  gm(first.scenario,first.engine,'Send reply');
  assert.equal(bridge.hail.lines.at(-1).text,'Orders accepted');
  gm(first.scenario,first.engine,'Close');
  assert.equal(bridge.hail,null);
  const intercepted=imported(t,source,[],{interceptAllComms:true});
  const interceptedBridge=classicBridge(intercepted.engine,intercepted.engine.state.player);
  intercepted.engine.tick(2.1);
  assert.equal(interceptedBridge.hail.classicChat,'gm');
  assert.equal(interceptedBridge.hail.dialing,false);
  assert.equal(interceptedBridge.hail.options.length,0);
  assert.equal(intercepted.engine.state.classicCallbackErrors,undefined);
});

test('the original Huge battlefield supports GM orders and replayable Lua selection of its entire fleet',t=>{
  const library=new MissionLibrary();
  const source=readFileSync(new URL('../../scripts/scenario_99_battlefield.lua',import.meta.url),'utf8');
  const id=library.add({id:'battlefield-regression',scripts:[
    {name:'scenario_battlefield_commands.lua',source:`
      -- Name: Battlefield command regression
      -- Setting[Enemies]: Fleet size.
      -- Enemies[Huge|Default]: Huge fleet.
      require("scenario_99_battlefield.lua")
      local originalInit=init
      local checked=0
      function init()
        originalInit()
        addGMFunction("Check fleet",function()
          local ships=getGMSelection()
          assert(#ships==1066)
          for _,ship in ipairs(ships) do
            assert(ship.typeName=="CpuShip" and ship:getOrder()=="Stand Ground")
          end
          checked=checked+1
          addGMMessage("Full fleet selection "..checked)
        end)
      end
    `},
    {name:'scenario_99_battlefield.lua',source},
  ]});
  const scenario=library.build(id,{seed:19023});
  const engine=new Engine(scenario,{multiCrew:true});
  t.after(()=>scenario.dispose(engine));
  const ids=engine.state.objects.filter(o=>o.classicType==='CpuShip').map(o=>o.id);
  assert.equal(ids.length,1066);
  scenario.setGMSelection(engine,[...ids,ids[0],'missing-contact']);
  assert.deepEqual(engine.state.classicGM.selection,ids);
  assert.equal(scenario.gmOrder(engine,ids,{order:'standGround'}),true);
  assert.ok(ids.every(ship=>engine.getObject(ship).legacyOrder==='standGround'));
  gm(scenario,engine,'Check fleet');
  assert.equal(engine.state.classicGM.message,'Full fleet selection 1');
  const checkpoint=scenario.checkpoint(engine);
  const restored=new Engine(scenario,{multiCrew:true,restoring:true});
  t.after(()=>scenario.dispose(restored));
  Object.assign(restored,structuredClone({state:engine.state,story:engine.story,npcs:engine.npcs}));
  scenario.restore(restored,checkpoint);
  gm(scenario,restored,'Check fleet');
  assert.equal(restored.state.classicGM.message,'Full fleet selection 2');
});

test('removing a native AIController permits manual propulsion and reattaching it restores ship orders',t=>{
  const {engine,scenario}=imported(t,`
    -- Name: Manual capital ship control
    local ship, lock
    function init()
      PlayerSpaceship():setTemplate("Atlantis"):setPosition(-50000,-50000)
      ship=CpuShip():setTemplate("Atlantis X23"):setCallSign("Capital"):setFaction("Human Navy")
          :setPosition(0,0):setRotation(0):setImpulseMaxSpeed(600):setAcceleration(600,600):setRotationMaxSpeed(90)
          :setJumpDrive(false):setWarpDrive(false)
          :orderFlyTowardsBlind(45000,0)
      lock=SpaceStation():setTemplate("Large Station"):setFaction("Human Navy"):setPosition(50000,50000)
      addGMFunction("Detach AI",function()
        commandSetTarget(ship,lock)
        ship.components.ai_controller=nil
        assert(ship.typeName=="CpuShip" and not ship.components.ai_controller)
        assert(ship:getOrder()==nil and ship:getOrderTarget()==nil and ship:getOrderTargetLocation()==nil)
        ship:orderAttack(lock)
        assert(ship:getOrder()==nil and ship:getTarget()==lock)
        commandTargetRotation(ship,0)
        commandImpulse(ship,0.5)
      end)
      addGMFunction("Attach AI",function()
        assert(ship:getTarget()==lock and ship:getOrder()==nil)
        assert(ship.components.impulse_engine.request==0.5)
        ship.components.ai_controller={}
        assert(ship:getOrder()=="Idle" and ship:getOrderTarget()==nil)
        local x,y=ship:getOrderTargetLocation();assert(x==0 and y==0)
        ship:orderFlyTowardsBlind(30000,0)
        assert(ship:getOrder()=="Fly towards (ignore all)")
      end)
      addGMFunction("Change AI",function()
        ship.components.ai_controller={new_name="evasion",orders="defendlocation",order_target_location={15000,2000}}
        assert(ship:getOrder()=="Defend Location")
        local x,y=ship:getOrderTargetLocation();assert(x==15000 and y==2000)
        ship:orderIdle()
      end)
    end
  `);
  const ship=named(engine,'Capital');
  engine.tick(.4);
  assert.ok(ship.x>0);
  const initial=ship.x;
  gm(scenario,engine,'Detach AI');
  assert.equal(ship.legacyOrder,undefined);
  assert.equal(engine.npcs.get(ship.id).aiMode,undefined);
  engine.tick(1);
  assert.ok(ship.x>initial+2);
  assert.equal(ship.throttle,50);
  assert.equal(engine.npcs.get(ship.id).aiMode,undefined);
  gm(scenario,engine,'Attach AI');
  assert.equal(ship.legacyOrder,'flyTowardsBlind');
  assert.deepEqual(ship.legacyDestination,{x:300,y:-0});
  engine.tick(.4);
  assert.equal(engine.npcs.get(ship.id).aiMode,'default');
  assert.equal(ship.throttle,100);
  gm(scenario,engine,'Change AI');
  assert.equal(ship.legacyOrder,'idle');
  engine.tick(.2);
  assert.equal(engine.npcs.get(ship.id).aiMode,'evasion');
  assert.equal(ship.throttle,0);
});
