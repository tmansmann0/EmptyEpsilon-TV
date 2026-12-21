import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import { collisionRadius } from '../server/sim/collisions.js';

const command = (engine, type, fields = {}) => {
  const result = engine.act('helm', { type, ...fields });
  assert.ok(result.ok, result.error);
};
const near = (value, expected, tolerance = .02) => assert.ok(Math.abs(value - expected) < tolerance, `${value} not within ${tolerance} of ${expected}`);

function sector(specifications, player = {}, scenario = {}) {
  const engine = new Engine({ ...scenario, setup(engine) {
    Object.assign(engine.state.player, { collisionRadius: 1 }, player);
    for (const object of specifications) engine.addObject({ kind: 'ship', order: 'hold', collisionRadius: 1, ...object });
  } });
  return { engine, player: engine.state.player };
}

test('manual impulse pushes dynamic hulls without inflicting default collision damage', () => {
  const { engine, player } = sector([{ id: 'freighter', x: 0, y: 5, relation: 'ally' }]);
  const freighter = engine.getObject('freighter');
  command(engine, 'throttle', { value: 100 });
  engine.tick(5);
  assert.ok(freighter.y > 7, 'the idle ship is displaced by contact');
  assert.ok(engine.distance(freighter.id) >= 2 - 1e-5);
  assert.equal(player.hull, 100);
  assert.equal(freighter.hull, 100);
  assert.ok(engine.state.events.some(event => event.type === 'collision' && event.to.id === 'player'));
  const moved = freighter.y;
  command(engine, 'throttle', { value: -100 });
  engine.tick(3);
  assert.ok(engine.distance(freighter.id) > 5);
  assert.ok(freighter.y - moved < .3, 'it is briefly pushed while impulse decelerates');
  const settled = freighter.y;
  engine.tick(1);
  near(freighter.y, settled);
});

test('a static station stops a fast warp sweep, even when either hull would cross it in one update', () => {
  const { engine, player } = sector([{ id: 'station', kind: 'station', x: 0, y: 7 }], { warpSpeed: 100, warpChargeTime: 0 });
  command(engine, 'warp', { enabled: true, level: 4 });
  engine.tick(.2);
  near(player.y, 5);
  near(player.speed, 0);
  assert.equal(engine.getObject('station').y, 7);
  assert.equal(player.hull, 100);
  engine.tick(1);
  near(player.y, 5);
});

test('native scripted position changes relocate directly without sweeping a new artifact or other hulls along the path', () => {
  const { engine, player } = sector([{id:'middle',kind:'station',x:0,y:0},{id:'destination',kind:'station',x:-20,y:0}],
    {x:20,y:0}, {legacy:true,tick(e) {
      if(e.state.time>.2)return;
      const position={x:e.state.player.x,y:e.state.player.y};
      e.state.player.x=-20;
      e.addObject({id:'flag',kind:'beacon',classicType:'Artifact',fixed:false,collisionRadius:1,...position});
    }});
  engine.tick(.2);
  const flag=engine.getObject('flag');
  near(flag.x,20);
  near(flag.y,0);
  assert.ok(player.x< -17);
  assert.ok(engine.distance('destination')>=2-.02,'contact is still resolved at the teleport destination');
  near(engine.getObject('middle').x,0);
  assert.equal(player.hull,100);
});

test('an off-center hull contact preserves tangential motion and a lateral maneuver cannot tunnel', () => {
  {
    const { engine, player } = sector([{ id: 'station', kind: 'station', x: 1.4, y: 5 }]);
    command(engine, 'throttle', { value: 100 });
    engine.tick(4);
    assert.ok(player.x < -.3);
    assert.ok(player.y > 5);
    assert.ok(engine.distance('station') >= 2 - 1e-5);
  }
  const { engine, player } = sector([{ id: 'station', kind: 'station', x: 3.5, y: 0 }]);
  command(engine, 'strafe', { direction: 1 });
  engine.tick(.7);
  near(player.x, 1.5);
  near(player.y, 0);
});

test('rectangular native colliders respect their heading and clear narrow sides', () => {
  for (const [heading, expected] of [[0, 5.5], [90, 8.5]]) {
    const { engine, player } = sector([{ id: 'station', kind: 'station', x: 0, y: 10, heading, collisionBox: [8, 2] }],
      { collisionRadius: .5, warpSpeed: 100, warpChargeTime: 0 });
    command(engine, 'warp', { enabled: true, level: 4 });
    engine.tick(.2);
    near(player.y, expected);
    near(player.speed, 0);
  }
  const { engine, player } = sector([{ id: 'station', kind: 'station', x: 3, y: 10, heading: 0, collisionBox: [8, 2] }],
    { collisionBox: [4, 1], warpSpeed: 100, warpChargeTime: 0 });
  command(engine, 'warp', { enabled: true, level: 1 });
  engine.tick(.2);
  near(player.y, 20);
});

test('asteroids trigger one collision explosion and planets respect the flight plane', () => {
  const { engine, player } = sector([{ id: 'rock', kind: 'asteroid', x: 0, y: 4 },
    { id: 'remote', kind: 'planet', x: 0, y: 10, collisionRadius: undefined, radius: 5, z: -6 },
    { id: 'planet', kind: 'planet', x: 0, y: 20, collisionRadius: undefined, radius: 5, z: 4 }]);
  assert.equal(collisionRadius(engine.getObject('remote')), 0);
  near(collisionRadius(engine.getObject('planet')), 3.3);
  command(engine, 'throttle', { value: 100 });
  engine.tick(15);
  assert.equal(engine.getObject('rock'), undefined);
  assert.equal(player.hull, 65);
  near(player.y, 15.7);
  assert.equal(engine.state.objects.length, 2);
  assert.equal(engine.history.filter(event => event.type === 'damage' && event.weapon === 'asteroid').length, 1);
});

test('automatic navigation selects a route past a blocking hull and reaches its actual waypoint', () => {
  const { engine, player } = sector([{ id: 'station', kind: 'station', x: 0, y: 9, collisionRadius: 2 }]);
  assert.ok(engine.act('comms', { type: 'waypoint', x: 0, y: 20 }).ok);
  command(engine, 'navigate', { id: engine.state.waypoints[0].id });
  command(engine, 'warp', { enabled: true, level: 1 });
  engine.tick(30);
  assert.equal(player.destination, null);
  near(player.x, 0, .5);
  near(player.y, 20, .5);
  assert.ok(engine.history.every(event => event.type !== 'collision'));
});

test('classic impulse accelerates according to native template and warp charges independently of throttle', () => {
  const { engine, player } = sector([], { impulseMaxSpeed: 2, reverseMaxSpeed: 1, acceleration: 1, reverseAcceleration: .5,
    rotationRate: 10, warpSpeed: 8, warpChargeTime: 4, warpDechargeTime: 2 }, { legacy: true });
  command(engine, 'throttle', { value: 100 });
  engine.tick(1);
  near(player.impulseActual, .5);
  near(player.speed, 1);
  command(engine, 'warp', { enabled: true, level: 2 });
  engine.tick(1);
  near(player.impulseActual, .25);
  near(player.warpLevel, 0);
  engine.tick(5);
  near(player.impulseActual, 0);
  near(player.warpLevel, 1, .06);
  near(player.speed, player.warpLevel * 8);
  command(engine, 'throttle', { value: -100 });
  engine.tick(4);
  near(player.warpLevel, 2);
  near(player.speed, 16);
  command(engine, 'warp', { enabled: false });
  engine.tick(4);
  near(player.warpLevel, 0);
  engine.tick(3);
  near(player.speed, -1);
});

test('native raw maneuver rotation requests use per-tick angles with target precedence and clear on helm commands', () => {
  const {engine,player}=sector([],{
    heading:0,course:90,rotationRate:10,classicRotationTargetActive:false,classicRotationRequest:1,
  },{legacy:true});
  engine.tick(.2);
  near(player.heading,1);
  near(player.angularVelocity,5);
  engine.tick(.2);
  near(player.heading,2);
  player.rotationRate=2;
  player.classicRotationRequest=-1;
  engine.tick(.2);
  near(player.heading,1.6);
  near(player.angularVelocity,-2);
  player.classicRotationTargetActive=true;
  engine.tick(.2);
  near(player.heading,2);
  command(engine,'course',{heading:0});
  assert.equal(player.classicRotationRequest,undefined);
  assert.equal(player.classicRotationTargetActive,true);
  engine.tick(.2);
  near(player.heading,1.6);
});

test('classic docking turns the ship away, backs into contact, and follows the carrier', () => {
  const { engine, player } = sector([{ id: 'station', kind: 'station', x: 0, y: 0, collisionRadius: 2, relation: 'ally' }],
    { y: 8, course: 0, heading: 0, impulseMaxSpeed: 2, reverseMaxSpeed: 1, acceleration: 2, rotationRate: 20 }, { legacy: true });
  command(engine, 'dock', { id: 'station' });
  assert.equal(player.docking, 'station');
  assert.equal(player.docked, null);
  engine.tick(10);
  assert.equal(player.docking, null);
  assert.equal(player.docked, 'station');
  near(engine.distance('station'), 3.02);
  near(player.heading, 0);
  const host = engine.getObject('station');
  host.x += 10;
  host.heading += 90;
  engine.tick(.2);
  near(player.x - host.x, 3.02);
  near(player.y - host.y, 0);
  near(player.heading, 90);
  command(engine, 'undock');
  assert.equal(player.docked, null);
  assert.equal(player.throttle, 50);
});

test('classic orders can attack a hostile station and keep formation relative to a leader', () => {
  const { engine } = sector([
    { id: 'station', kind: 'station', x: 0, y: 40, relation: 'ally', faction: 'humans' },
    { id: 'raider', x: 0, y: 10, heading: 0, faction: 'enemy', relation: 'hostile', legacyOrder: 'roaming', impulseMaxSpeed: 2, acceleration: 5, rotationRate: 90, fireRange: 10 },
    { id: 'leader', x: 40, y: 0, heading: 90, faction: 'neutral', legacyOrder: 'idle' },
    { id: 'wingman', x: 35, y: -5, heading: 90, faction: 'neutral', legacyOrder: 'formation', legacyTarget: 'leader', legacyFormation: { x: 5, y: 4 }, rotationRate: 90, impulseMaxSpeed: 2, acceleration: 5 },
  ], { faction: 'unrelated' }, { legacy: true, factionRelation: (a, b) => a === 'enemy' && b === 'humans' ? 'hostile' : 'neutral' });
  engine.tick(12);
  const attacker = engine.getObject('raider'), follower = engine.getObject('wingman');
  assert.equal(engine.npcs.get(attacker.id).combatTarget, 'station');
  assert.ok(attacker.y > 20);
  near(follower.x, 45, 1.5);
  near(follower.y, 4, 1.5);
});

test('warp jammers block requests and inverse-square gravity moves hulls and teleports at the center', () => {
  const { engine, player } = sector([{ id: 'jammer', kind: 'beacon', x: 10, y: 0, collisionRadius: 0, warpJammerRadius: 20 },
    { id: 'hole', kind: 'beacon', x: 0, y: 0, collisionRadius: 0, gravityRadius: 10, wormholeTarget: { x: 50, y: 50 } }],
    { x: 9 }, { legacy: true });
  assert.equal(engine.act('helm', { type: 'warp', enabled: true }).ok, false);
  engine.tick(.2);
  assert.ok(player.x < 9);
  assert.equal(player.hull, 100);
  player.x = .1;
  engine.tick(.2);
  near(player.x, 50, 5.1);
  near(player.y, 50, 5.1);
  assert.equal(engine.act('helm', { type: 'warp', enabled: true }).ok, true);
});
