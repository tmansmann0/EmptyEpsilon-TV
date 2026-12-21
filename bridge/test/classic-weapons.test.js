import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import { createLegacyScenario } from '../legacy/index.js';
import { frequencyDamage, facingFor } from '../server/sim/classic-damage.js';
import { firingSolution, muzzle } from '../client/classic-ballistics.js';

const close = (a,b) => assert.ok(Math.abs(a-b)<1e-6,`${a} expected ${b}`);
function battle(t,script='') {
  const e = new Engine(createLegacyScenario({filename:'scenario_fire_control.lua',seed:130,source:`
    function init()
      p=PlayerSpaceship():setTemplate("Atlantis"):setFaction("Human Navy"):setPosition(0,0):setRotation(270)
      o=CpuShip():setTemplate("Phobos T3"):setFaction("Kraylor"):setPosition(0,-1300):setRotation(90):orderIdle()
      ${script}
    end`}));
  t.after(()=>e.scenario.dispose(e));
  const [o]=e.state.objects, p=e.state.player;
  const act=(type,rest={})=>e.act('weapons',{type,...rest});
  return {e,p,o,act};
}

test('port and starboard beam mounts auto-fire only into hostile targets in arc, with energy and cooldown per mount',t=>{
  const {e,p,o,act}=battle(t);
  assert.deepEqual(muzzle(p,p.classicBeamWeapons[0]),{x:-.68,y:1.36});
  e.tick(.1);
  assert.equal(e.state.events.length,0);
  assert.equal(act('target',{id:o.id}).ok,true);
  o.y=-12;
  e.tick(.1);
  assert.equal(e.state.events.length,0);
  o.y=12;
  const energy=p.energy, points=o.classicShieldLevels[0];
  e.tick(.1);
  const beams=e.state.events.filter(v=>v.weapon==='beam'&&v.type==='fire');
  assert.equal(beams.length,2);
  close(beams[0].x,-.68);close(beams[1].x,.68);
  assert.ok(p.energy<energy);
  assert.equal(p.classicBeamWeapons[0].cooldown,6);
  const factor=frequencyDamage(p.beamFrequency,o.shieldFrequency);
  assert.ok(o.classicShieldLevels[0]<points-16*factor+.032);
  e.tick(.2);
  close(p.classicBeamWeapons[0].cooldown,5.8);
  assert.equal(e.state.events.filter(v=>v.type==='fire').length,2);
  o.faction=p.faction;
  e.tick(7);
  assert.equal(e.state.events.filter(v=>v.type==='fire').length,0);
});

test('native shield sectors, frequency response, overflow and off-line shield regeneration use raw points',t=>{
  const {e,p,o,act}=battle(t);
  close(frequencyDamage(10,10),.5);
  close(frequencyDamage(-1,10),1);
  p.classicShieldMax=[200,200,200,200];
  p.classicShieldLevels=[200,200,200,200];
  assert.equal(act('shields',{enabled:true}).ok,true);
  const beam={id:o.id,x:10,y:0,damageType:'energy',frequency:p.shieldFrequency};
  assert.equal(facingFor(p,beam),1);
  close(e.damage('player',10,o.id,'beam',beam),0);
  assert.deepEqual(p.classicShieldLevels,[200,195,200,200]);
  // The damage factor modifies the shield hit, not subtraction for overflow.
  p.classicShieldLevels[1]=3;
  close(e.damage('player',10,o.id,'beam',beam),7);
  close(p.hull,100-7/250*100);
  close(p.classicShieldLevels[1],0);
  assert.equal(act('shields',{enabled:false}).ok,true);
  e.tick(1);close(p.classicShieldLevels[1],.3);
  close(e.damage('player',100,o.id,'emp',o),0);
  close(p.hull,97.2);
});

test('shield recalibration locks out raising for 25 seconds at nominal power and cannot be restarted',t=>{
  const {p,e,act}=battle(t);
  assert.ok(act('frequency',{system:'shield',value:(p.shieldFrequency+1)%21}).ok);
  assert.equal(p.classicCalibration,25);
  assert.ok(!act('frequency',{system:'shield',value:7}).ok);
  assert.ok(!act('shields',{enabled:true}).ok);
  e.tick(25.1);
  close(p.classicCalibration,0);
  assert.ok(act('shields',{enabled:true}).ok);
  assert.equal(act('frequency',{system:'beam',value:0}).ok,true);
  assert.equal(act('frequency',{system:'beam',value:21}).ok,false);
});

test('a targeted energy hit burns systems, destruction respects scripted invulnerability and credits the right faction',t=>{
  const {e,p,o}=battle(t,`o:setCanBeDestroyed(false):setShieldsActive(false)
    o:onTakingDamage(function(victim,killer) if killer==p then p:addReputationPoints(1) end end)
    o:onDestruction(function(victim,killer) if killer==p then p:addReputationPoints(10) end end)`);
  close(e.damage(o.id,7,p.id,'beam',{...muzzle(p,p.classicBeamWeapons[0]),systemTarget:'impulse'}),.14);
  assert.ok(o.classicSystems.impulse.health<=40);
  close(p.reputation,1);
  e.damage(o.id,500,p.id,'kinetic');
  close(o.hull*70/100,1);
  o.classicHullDestruction=true; o.canBeDestroyed=true;
  e.damage(o.id,2,p.id,'kinetic');
  assert.equal(e.getObject(o.id),undefined);
  close(p.reputation,2+10+(70+50+40)*.1/2);
});

test('separate missile tubes enforce exclusions, consume inventory on load and restore on unload',t=>{
  const {e,p,act}=battle(t);
  const stock=p.classicWeaponStorage.homing;
  assert.equal(e.act('science',{type:'loadTube',tube:0,ammo:'homing'}).ok,false);
  assert.equal(act('loadTube',{tube:4,ammo:'homing'}).ok,false);
  assert.ok(act('loadTube',{tube:0,ammo:'homing'}).ok);
  assert.ok(act('loadTube',{tube:4,ammo:'mine'}).ok);
  assert.equal(act('loadTube',{tube:0,ammo:'nuke'}).ok,false);
  assert.equal(p.classicWeaponStorage.homing,stock-1);
  assert.equal(act('fireTube',{tube:0}).ok,false);
  e.tick(8.3);
  assert.ok(act('unloadTube',{tube:0}).ok);
  assert.equal(p.classicWeaponStorage.homing,stock-1);
  p.warpLevel=.5;
  assert.equal(act('fireTube',{tube:4}).ok,false);
  p.warpLevel=0;
  assert.ok(act('fireTube',{tube:4}).ok);
  e.tick(8.3);
  assert.equal(p.classicWeaponStorage.homing,stock);
  assert.equal(p.classicWeaponTubes[0].state,'empty');
  const mine=e.state.objects.find(x=>x.classicType==='Mine');
  assert.ok(mine.mineTriggerHoldoff>0&&mine.y<-8);
});

test('homing missile locks a distant target but hits the first intervening physical ship',t=>{
  const {e,p,o,act}=battle(t,'a=CpuShip():setTemplate("Phobos T3"):setFaction("Human Navy"):setPosition(0,-1000):setRotation(90):orderIdle()');
  const friend=e.state.objects[1];
  p.classicWeaponTubes[0].direction=0;
  o.y=40;
  assert.ok(act('target',{id:o.id}).ok);
  assert.ok(act('loadTube',{tube:0,ammo:'homing'}).ok);
  e.tick(8.3);
  assert.ok(act('fireTube',{tube:0}).ok);
  assert.equal(e.snapshot().projectiles[0].to,o.id);
  e.tick(5);
  assert.equal(e.projectiles.length,0);
  assert.equal(o.shields,100);
  assert.ok(friend.shields<100 && friend.hull===100);
  assert.equal(e.state.events.find(v=>v.type==='impact').to.id,friend.id);
});

test('missile navigation finds a real moving intercept, declines impossible turns and honors constant-bearing HVLI',()=>{
  const p={x:0,y:0,heading:0},tube={type:'homing',direction:0};
  const o={x:0,y:30,speed:0,heading:90,radius:1};
  close(firingSolution(p,tube,o),0);
  o.speed=.5;
  const lead=firingSolution(p,tube,o);
  assert.ok(lead>14&&lead<17);
  assert.equal(firingSolution(p,{...tube,direction:180},{...o,speed:0}),Infinity);
  assert.equal(firingSolution(p,{type:'hvli'},o),Infinity);
});

test('HVLI emits five rounds and scales damage over the first 1U instead of instantly subtracting hull',t=>{
  const {e,p,o,act}=battle(t);
  o.y=5;
  o.shieldsUp=false;
  Object.assign(p.classicWeaponTubes[0],{direction:0,state:'loaded',type:'hvli'});
  assert.ok(act('fireTube',{tube:0}).ok);
  assert.equal(o.hull,100);
  e.tick(1.1);
  assert.ok(o.hull<100&&o.hull>90);
  e.tick(7.5);
  assert.equal(p.classicWeaponTubes[0].state,'empty');
  assert.equal(e.history.filter(x=>x.type==='damage' && x.weapon==='hvli').length,5);
});

test('nuke timeout detonates with radial falloff and EMP strips shields without penetrating a hull',t=>{
  for(const ammo of ['nuke','emp']) {
    const {e,p,o,act}=battle(t);
    o.y=9;
    e.state.classicSystemDamage=false;
    Object.assign(p.classicWeaponTubes[0],{direction:0,state:'loaded',type:ammo});
    act('shields',{enabled:true});
    assert.ok(act('fireTube',{tube:0}).ok);
    e.projectiles[0].lifetime=.1;
    e.tick(.11);
    assert.equal(e.projectiles.length,0);
    assert.ok(p.classicShieldLevels[0]<=41);
    assert.ok(o.classicShieldLevels[0]<=1);
    if(ammo==='emp') assert.equal(o.hull,100);
    else assert.ok(o.hull<100&&o.hull>0);
  }
});

test('a CPU on an attack order selects a live opponent, fires beams and loads its own tubes',t=>{
  const {e,p,o}=battle(t,'o:orderAttack(p)');
  e.tick(.2);
  assert.equal(e.npcs.get(o.id).combatTarget,p.id);
  assert.ok(p.hull<100);
  assert.equal(o.classicWeaponTubes[0].state,'loading');
  assert.equal(o.classicWeaponTubes[0].type,'homing');
  assert.equal(e.state.events.some(v=>v.type==='fire'&&v.from.id===o.id),true);
});

test('Lua launch callbacks can override seeker, flight motor and direct damage without replacing LifeTime',t=>{
  const {e,p,o,act}=battle(t,`
    o:setPosition(0,-1600):setShieldsMax(0):setHullMax(100):setHull(100)
    p:onMissileLaunch(function(ship,m,tube)
      assert(ship==p)
      m.components.missile_flight.speed=1000
      m.components.missile_homing.turn_rate=36
      m.components.missile_homing.range=2500
      m.components.explode_on_touch.damage_at_center=17
      m.components.explode_on_touch.explosion_sfx="sfx/explosion.wav"
    end)
  `);
  Object.assign(p.classicWeaponTubes[0],{direction:0,state:'loaded',type:'homing'});
  assert.ok(act('fireTube',{tube:0,heading:0}).ok);
  const [m]=e.projectiles;
  assert.equal(e.state.classicCallbackErrors?.length??0,0);
  assert.equal(m.lifetime,27);
  assert.equal(m.speed,10);
  assert.equal(m.classicMissileHoming.turnRate,36);
  assert.equal(m.classicMissileHoming.range,25);
  e.tick(2.2);
  assert.equal(e.projectiles.length,0);
  close(o.hull,83);
  assert.equal(e.state.events.find(v=>v.type==='explosion').sound,'sfx/explosion.wav');
});

test('Lua can disable detonation on contact and stop the motor independently of missile expiry',t=>{
  const {e,p,act}=battle(t,`
    p:onMissileLaunch(function(ship,m)
      m.components.explode_on_touch=nil
      m.components.missile_homing=nil
      m.components.missile_flight.timeout=.5
      m.components.lifetime.maximum=2
    end)
  `);
  Object.assign(p.classicWeaponTubes[0],{direction:0,state:'loaded',type:'nuke'});
  assert.ok(act('fireTube',{tube:0,heading:90}).ok);
  e.tick(.7);
  const [m]=e.projectiles;
  assert.equal(m.speed,0);
  assert.equal(m.heading,0);
  assert.equal(m.classicExplosionDisabled,true);
  const y=m.y;
  e.tick(.6);
  close(m.y,y);
  e.tick(1);
  assert.equal(e.projectiles.length,0);
  assert.equal(e.state.events.some(v=>v.type==='explosion'),false);
  assert.equal(p.hull,100);
});
