import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import { spawnClassicMine } from '../server/sim/collisions.js';
import { weaponProfile } from '../server/sim/classic-ai.js';

const near = (actual, expected, tolerance = .03) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} not within ${tolerance} of ${expected}`);
const beam = { direction: 0, arc: 90, range: 1500, damage: 8, cycle_time: 4 };

function world(setup) {
  return new Engine({ legacy: true, factionRelation(a, b) {
    return a === b ? 'ally' : ['Red', 'Blue'].includes(a) && ['Red', 'Blue'].includes(b) ? 'hostile' : 'neutral';
  }, setup(engine) {
    Object.assign(engine.state.player, { x: -500, y: 0, faction: 'Observer' });
    setup(engine);
  } });
}
function ship(engine, spec) {
  return engine.addObject({ kind: 'ship', faction: 'Red', x: 0, y: 0, heading: 0, order: 'hold', legacyOrder: 'idle',
    collisionRadius: .5, impulseMaxSpeed: 3, reverseMaxSpeed: 2, rotationRate: 60, acceleration: 4, classicBeamWeapons: [], ...spec });
}

test('classic target selection scores armed opponents and ignores contacts behind blocked radar', () => {
  const e = world(engine => {
    ship(engine, { id: 'hunter', classicBeamWeapons: [beam], legacyOrder: 'roaming' });
    ship(engine, { id: 'station', kind: 'station', faction: 'Blue', x: 0, y: 20 });
    ship(engine, { id: 'armed', faction: 'Blue', x: 0, y: 35, classicBeamWeapons: [beam] });
    ship(engine, { id: 'hidden', faction: 'Blue', x: 0, y: 65, classicBeamWeapons: [beam], classicWeaponTubes: [{ state: 'loaded', type: 'nuke', load_time: 2 }] });
    engine.addObject({ id: 'cloud', kind: 'beacon', classicType: 'Nebula', x: 0, y: 55, radarBlockRadius: 7, collidable: false });
  });
  e.tick(.2);
  assert.equal(e.npcs.get('hunter').combatTarget, 'armed');
  e.getObject('armed').faction = 'Red';
  e.tick(1);
  assert.equal(e.npcs.get('hunter').combatTarget, 'station');
});

test('fighter AI dives into range and takes a fixed evade course on a close pass', () => {
  const e = world(engine => {
    ship(engine, { id: 'fighter', classicProperties: { ai: 'fighter' }, legacyOrder: 'attack', legacyTarget: 'enemy', classicBeamWeapons: [beam] });
    ship(engine, { id: 'enemy', faction: 'Blue', x: 0, y: 5.4 });
  });
  e.tick(.2);
  const runtime = e.npcs.get('fighter');
  assert.equal(runtime.fighterState, 'evade');
  assert.ok(runtime.fighterHeading >= 25 && runtime.fighterHeading <= 40 || runtime.fighterHeading >= 320 && runtime.fighterHeading <= 335);
  e.tick(1);
  assert.equal(runtime.fighterState, 'evade');
  assert.equal(e.getObject('fighter').throttle, 100);
  near(e.getObject('fighter').heading, runtime.fighterHeading);
});

test('unarmed evasion AI biases its route away from an enemy weapons envelope', () => {
  const e = world(engine => {
    ship(engine, { id: 'transport', classicProperties: { ai: 'evasion' }, legacyOrder: 'flyTowards', legacyDestination: { x: 0, y: 150 } });
    ship(engine, { id: 'escort', faction: 'Blue', x: 0, y: 20, classicBeamWeapons: [{ ...beam, damage: 100, cycle_time: 1 }] });
  });
  e.tick(.2);
  const runtime = e.npcs.get('transport');
  assert.ok(runtime.evadeDestination.y < -50);
  assert.equal(runtime.aiMode, 'evasion');
});

test('missile volley AI selects the strongest weapon direction and holds launch until every tube reloads', () => {
  const e = world(engine => {
    ship(engine, { id: 'volley', classicProperties: { ai: 'missilevolley' }, legacyOrder: 'attack', legacyTarget: 'enemy',
      classicWeaponTubes: [{ direction: 90, state: 'loaded', type: 'nuke', load_time: 8 }, { direction: 90, state: 'loading', type: 'homing', load_time: 10 }] });
    ship(engine, { id: 'enemy', faction: 'Blue', x: 0, y: 35 });
  });
  const vessel = e.getObject('volley'), runtime = e.npcs.get('volley');
  assert.equal(weaponProfile(vessel).weaponDirection, 'right');
  assert.equal(weaponProfile(vessel).bestMissile, 'nuke');
  e.tick(.2);
  assert.equal(runtime.missileVolley, false);
  vessel.classicWeaponTubes[1].state = 'loaded';
  e.tick(.2);
  assert.equal(runtime.missileVolley, true);
  assert.ok(Math.abs(runtime.volleyFlank) === 120);
});

test('blind native flight plans a detour around asteroid avoidance radii without targeting hostiles', () => {
  const e = world(engine => {
    ship(engine, { id: 'transport', legacyOrder: 'flyTowardsBlind', legacyDestination: { x: 0, y: 30 } });
    engine.addObject({ id: 'asteroid', kind: 'asteroid', x: 0, y: 15, collisionRadius: 1.2, sensor: true, fixed: true });
    ship(engine, { id: 'hostile', faction: 'Blue', x: 5, y: 10, classicBeamWeapons: [beam] });
  });
  e.tick(.2);
  const runtime = e.npcs.get('transport');
  assert.equal(runtime.combatTarget, null);
  assert.ok(runtime.route.length >= 2);
  assert.ok(Math.abs(runtime.route[0].x) > 2.4);
  e.tick(25);
  assert.equal(e.getObject('transport').hull, 100);
  assert.ok(e.getObject('transport').y > 25);
});

test('depleted missile carriers retreat to compatible resupply bays and restock while docked', () => {
  const e = world(engine => {
    ship(engine, { id: 'carrier', legacyOrder: 'roaming', classicWeaponTubes: [{ state: 'empty', direction: 0, load_time: 8 }],
      classicWeaponStorage: { homing: 0 }, classicWeaponStorageMax: { homing: 2 }, classicDockPort: { dock_class: 'Frigate', auto_reload_missiles: true } });
    ship(engine, { id: 'resupply', kind: 'station', x: 0, y: 12, collisionRadius: 2,
      classicDockBay: { external_dock_classes: ['Frigate'], restock_missiles: true } });
    ship(engine, { id: 'wrongbay', kind: 'station', x: 4, y: 0, collisionRadius: 2,
      classicDockBay: { external_dock_classes: ['Starfighter'], restock_missiles: true } });
  });
  e.tick(.2);
  const carrier = e.getObject('carrier');
  assert.equal(carrier.legacyOrder, 'retreat');
  assert.equal(carrier.legacyTarget, 'resupply');
  e.tick(18);
  assert.ok(carrier.docked === 'resupply' || carrier.classicWeaponStorage.homing > 0);
  assert.ok(carrier.classicWeaponStorage.homing > 0 || carrier.classicWeaponTubes[0].type === 'homing');
});

test('AI docking service follows the actual bay flags even after changing orders and docking targets', () => {
  const e=world(engine=>{
    ship(engine,{id:'courier',hull:50,y:5,heading:0,legacyOrder:'dock',legacyTarget:'supply',classicDockPort:{dock_class:'Frigate',auto_reload_missiles:true},
      classicWeaponStorage:{homing:0},classicWeaponStorageMax:{homing:1}});
    ship(engine,{id:'supply',kind:'station',y:0,classicDockBay:{external_dock_classes:['Frigate'],restock_missiles:true}});
    ship(engine,{id:'repair',kind:'station',y:20,classicDockBay:{external_dock_classes:['Frigate'],repair:true}});
  });
  const courier=e.getObject('courier');
  e.tick(8);
  assert.equal(courier.docked,'supply');
  courier.legacyOrder='idle';
  e.tick(2);
  assert.equal(courier.classicWeaponStorage.homing,1);
  assert.equal(courier.hull,50);
  courier.legacyOrder='retreat';
  e.tick(.2);
  assert.equal(courier.legacyOrder,'roaming');
  courier.legacyOrder='dock';
  courier.legacyTarget='repair';
  e.tick(30);
  assert.equal(courier.docked,'repair');
  const hull=courier.hull;
  courier.legacyOrder='idle';
  e.tick(2);
  assert.ok(courier.hull>hull);
});

test('native orbital movement and axial spin update the world transform', () => {
  const e = world(engine => {
    engine.addObject({ id: 'sun', kind: 'planet', x: 0, y: 0, collidable: false });
    engine.addObject({ id: 'moon', kind: 'planet', x: 10, y: 0, heading: 0, collidable: false,
      axialRotationTime: 2, classicOrbit: { target: 'sun', period: 4, distance: 10 } });
  });
  e.tick(1);
  const moon = e.getObject('moon');
  near(moon.x, 0);
  near(moon.y, -10);
  near(moon.heading, 180);
});

test('native generic MoveTo advances an entity and reports its actual arrival point once', () => {
  const arrivals=[];
  const e=world(engine=>{
    engine.addObject({id:'moving',kind:'beacon',x:0,y:0,collidable:false,classicMoveTo:{target:{x:5,y:0},speed:2}});
    engine.scenario.onProbeArrival=(source,id,x,y)=>arrivals.push({id,x,y,component:!!source.getObject(id).classicMoveTo});
  });
  e.tick(3);
  const object=e.getObject('moving');
  assert.equal(object.classicMoveTo,undefined);
  assert.equal(arrivals.length,1);
  assert.equal(arrivals[0].component,true);
  assert.ok(Math.abs(object.x-5)<=1);
  assert.ok(Math.abs(object.y)<.001);
  near(arrivals[0].x,object.x);
  e.tick(3);
  assert.equal(arrivals.length,1);
});

test('a classic mine arms, triggers once, and deals native blast falloff after its delay', () => {
  const e = world(engine => {
    Object.assign(engine.state.player, { x: 0, y: 5, classicHullMax: 300, collisionRadius: 1 });
    ship(engine, { id: 'near', x: 0, y: 8, collisionRadius: 1, classicHullMax: 300 });
    spawnClassicMine(engine, { id: 'mine', x: 0, y: 0, triggerHoldoff: .6 });
  });
  e.tick(.4);
  assert.equal(e.getObject('mine').mineTriggered, undefined);
  e.tick(.3);
  assert.equal(e.getObject('mine').mineTriggered, true);
  const p = e.state.player;
  assert.equal(p.hull, 100);
  e.tick(1.1);
  assert.equal(e.getObject('mine'), undefined);
  assert.ok(p.hull < 100);
  assert.ok(e.getObject('near').hull > p.hull && e.getObject('near').hull < 100);
  assert.equal(e.history.filter(event => event.type === 'mineTriggered').length, 1);
});
