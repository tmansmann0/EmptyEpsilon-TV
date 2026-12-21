import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import { configureClassicSystems, classicEffectiveness } from '../server/sim/classic-systems.js';
import { classicRadarVisible, classicScanState, classicRelayVisible } from '../server/sim/classic-science.js';
import { collisionRadius } from '../server/sim/collisions.js';

const command = (engine, role, type, fields = {}) => {
  const result = engine.act(role, { type, ...fields });
  assert.ok(result.ok, result.error);
};
const near = (actual, expected, tolerance = .03) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} not within ${tolerance} of ${expected}`);

function scenario(template = {}, setup, callbacks = {}) {
  return new Engine({ legacy: true, ...callbacks, setup(engine) {
    const player = engine.state.player;
    player.classicEnergyMax = 1000;
    player.classicProperties = { canScan: true, canHack: true, canLaunchProbe: true };
    player.classicWarpDrive = Boolean(template.warp_drive);
    player.warpSpeed = template.warp_drive ? 10 : 0;
    configureClassicSystems(player, template);
    engine.state.coolantBudget = player.classicProperties.maxCoolant;
    setup?.(engine, player);
  } });
}
const full = { reactor: {}, impulse_engine: {}, maneuvering_thrusters: {}, warp_drive: {}, coolant: {}, science_scanner: {}, hacking_device: {}, scan_probe_launcher: {} };

function scanTarget(engine, fields = {}) {
  return engine.addObject({ id: 'contact', kind: 'ship', order: 'hold', faction: 'Kraylor', relation: 'hostile', x: 0, y: 20, ...fields });
}

test('native engineering requests ramp at component rates and coolant allocation is normalized to supply', () => {
  const e = scenario(full);
  const p = e.state.player, systems = p.classicSystems;
  command(e, 'engineering', 'power', { system: 'impulse', value: 300 });
  command(e, 'engineering', 'power', { system: 'warpdrive', value: 300 });
  command(e, 'engineering', 'power', { system: 'maneuvering', value: 300 });
  command(e, 'engineering', 'coolant', { system: 'impulse', value: 10 });
  command(e, 'engineering', 'coolant', { system: 'warpdrive', value: 10 });
  assert.equal(systems.impulse.power, 100);
  assert.equal(systems.impulse.powerRequest, 300);
  e.tick(1);
  near(systems.impulse.power, 130);
  near(systems.impulse.coolant, 1.2);
  assert.equal(systems.impulse.coolantRequest, 10);
  e.tick(5);
  near(systems.impulse.coolant, 5);
  near(systems.warpdrive.coolant, 5);
  near(systems.impulse.power, 280);
  systems.impulse.health = 50;
  systems.impulse.hacked = 100;
  near(classicEffectiveness(p, 'impulse'), (2.8 - .75) * .5);
});

test('native reactor output, overheating, and power loss use source-defined rules', () => {
  const e = scenario(full);
  const p = e.state.player, systems = p.classicSystems;
  p.energy = 50;
  command(e, 'engineering', 'power', { system: 'impulse', value: 300 });
  e.tick(30);
  assert.equal(systems.impulse.heat, 100);
  assert.ok(systems.impulse.health < 100);
  assert.ok(p.energy < 50);
  p.energy = .5;
  e.tick(.2);
  assert.equal(systems.impulse.powerRequest, 0);
  assert.equal(systems.reactor.powerRequest, 100);
  command(e, 'engineering', 'autoCoolant', { enabled: true });
  e.tick(.2);
  assert.ok(systems.impulse.coolantRequest > 0);
});

test('repair crews travel through actual template doors and repair/unhack their destination system', () => {
  const template = { ...full, __repair_crew_count: 1, internal_rooms: {
    1: { position: [0, 0], size: [1, 1], system: 'Reactor' },
    2: { position: [1, 0], size: [1, 1], system: 'Impulse' },
    doors: [[1, 0, false]],
  } };
  const e = scenario(template);
  const p = e.state.player;
  p.classicSystems.impulse.health = 50;
  p.classicSystems.impulse.hacked = 25;
  command(e, 'engineering', 'repair', { system: 'impulse', crew: 0 });
  assert.deepEqual(p.classicRepairCrew[0].route, [[1, 0]]);
  e.tick(.4);
  near(p.classicSystems.impulse.health, 50);
  e.tick(2.1);
  near(p.classicRepairCrew[0].x, 1);
  near(p.classicSystems.impulse.health, 51.4);
  assert.ok(p.classicSystems.impulse.hacked < 23);
});

test('jump drives charge, consume distance, stop at jamming boundaries and penalize aborts', () => {
  const e = scenario({ ...full, jump_drive: { activation_delay: 1 } }, (engine, p) => {
    Object.assign(p, { classicJumpDrive: true, classicJumpRange: [5000,50000], classicJumpDriveCharge: 50000 });
    engine.addObject({ id: 'jammer', kind: 'beacon', x: 0, y: 100, collidable: false, warpJammerRadius: 20, order: 'hold' });
  });
  const p = e.state.player;
  command(e, 'helm', 'jump', { distance: 200 });
  assert.ok(p.jumpDelay > 0);
  e.tick(1.2);
  near(p.y, 80);
  assert.equal(p.jumpDelay, 0);
  assert.ok(p.classicJumpDriveCharge >= 30000 && p.classicJumpDriveCharge < 31000);
  assert.ok(p.justJumped > 0);
  p.x = 40; p.classicJumpDriveCharge = 50000;
  command(e, 'helm', 'jump', { distance: 200 });
  e.tick(.2);
  command(e, 'helm', 'abortJump');
  assert.equal(p.jumpDelay, 0);
  assert.ok(p.classicJumpDriveCharge < 50000);
  assert.ok(p.classicSystems.jumpdrive.heat > 35);
});

test('continuous native combat thrusters accelerate and consume charge before recovering', () => {
  const e = scenario({ ...full, combat_maneuvering_thrusters: { boost_speed: 400, strafe_speed: 250 } });
  const p = e.state.player;
  command(e, 'helm', 'maneuver', { boost: 1, strafe: .5 });
  e.tick(1);
  near(p.classicCombat.boostActive, 1);
  near(p.classicCombat.strafeActive, .5);
  near(p.y, 2.4);
  assert.ok(p.x > 1);
  assert.ok(p.classicCombat.charge < .7);
  command(e, 'helm', 'maneuver', { boost: 0, strafe: 0 });
  e.tick(1);
  const charge = p.classicCombat.charge;
  e.tick(5);
  assert.ok(p.classicCombat.charge > charge);
});

test('nebula radar shadows preserve short-range visibility and allied relay coverage', () => {
  const e = scenario(full, engine => {
    scanTarget(engine, { y: 150 });
    scanTarget(engine, { id: 'nearby', y: 30 });
    engine.addObject({ id: 'cloud', kind: 'beacon', classicType: 'Nebula', x: 0, y: 80, radarBlockRadius: 30, collidable: false });
    engine.addObject({ id: 'relay', kind: 'station', faction: engine.state.player.faction, relation: 'ally', x: 0, y: 145, classicShareRadar: true });
  });
  const p = e.state.player, target = e.getObject('contact');
  assert.equal(classicRadarVisible(e, p, target), false);
  assert.equal(classicRadarVisible(e, p, e.getObject('nearby')), true);
  assert.equal(classicRelayVisible(e, target), true);
  e.getObject('cloud').radarBlockBehind = false;
  assert.equal(classicRadarVisible(e, p, target), true);
  p.y = 80;
  assert.equal(classicRadarVisible(e, p, target), false);
});

test('native science scan has separate simple/full scans and each modulation stage must lock for two seconds', () => {
  const callbacks = [];
  const e = scenario(full, engine => scanTarget(engine), { onScan: (_engine, id, _object, source) => callbacks.push([id, source]) });
  command(e, 'science', 'scan', { id: 'contact' });
  for (let round = 0; round < 2; round++) {
    assert.equal(e.state.scan.complexity, round + 1);
    for (let stage = 0; stage < 2; stage++) {
      const scan = e.state.scan;
      scan.secrets.forEach((value, index) => command(e, 'science', 'scanTune', { index, value }));
      e.tick(1);
      assert.equal(e.state.scan.stage, stage + 1);
      e.tick(1);
    }
    assert.equal(e.state.scan, null);
    assert.equal(classicScanState(e.getObject('contact'), e.state.player.faction), round ? 'full' : 'simple');
    assert.equal(classicScanState(e.getObject('contact'), 'Other Faction'), 'none');
    if (!round) command(e, 'science', 'scan', { id: 'contact' });
  }
  assert.deepEqual(callbacks, [['contact', 'player'], ['contact', 'player']]);
});

test('a launched scan probe travels to its destination, extends linked science visibility, and expires', () => {
  const e = scenario(full, engine => {
    scanTarget(engine, { y: 140, classicProperties: { scanningParameters: [0, 1] } });
    engine.addObject({ id: 'cloud', kind: 'beacon', classicType: 'Nebula', x: 0, y: 70, radarBlockRadius: 30, collidable: false });
  });
  const p = e.state.player;
  assert.equal(e.act('science', { type: 'scan', id: 'contact' }).ok, false);
  command(e, 'comms', 'probe', { x: 0, y: 150 });
  assert.equal(p.probes, 7);
  const probe = e.state.objects.find(object => object.classicType === 'ScanProbe');
  near(probe.y, 0);
  e.tick(10);
  near(probe.y, 100);
  command(e, 'comms', 'linkProbe', { id: probe.id });
  command(e, 'science', 'scan', { id: 'contact' });
  e.tick(6.2);
  assert.equal(e.state.scan, null);
  assert.equal(classicScanState(e.getObject('contact'), p.faction), 'full');
  near(probe.y, 150, 1.1);
  probe.classicProbeLifetime = .2;
  e.tick(.4);
  assert.equal(e.getObject(probe.id), undefined);
  assert.equal(p.classicRadarLink, null);
});

test('native hacking requires solving the selected grid and temporarily reduces system effectiveness', () => {
  const e = scenario(full, engine => {
    const target = scanTarget(engine);
    configureClassicSystems(target, { impulse_engine: {} });
    engine.state.classicHackingGames = 'mines';
    engine.state.classicHackingDifficulty = 0;
  });
  command(e, 'comms', 'hack', { id: 'contact', system: 'impulse' });
  const hack = e.state.hack;
  const target = e.getObject('contact');
  const firstBomb = hack.bombs[0];
  command(e, 'comms', 'hackCell', { x: firstBomb % hack.size, y: Math.floor(firstBomb / hack.size) });
  assert.equal(hack.attempts, 1);
  for (let index = 0; index < hack.board.length && hack.status === 'active'; index++) {
    if (!hack.bombs.includes(index) && hack.board[index] === null) command(e, 'comms', 'hackCell', { x: index % hack.size, y: Math.floor(index / hack.size) });
  }
  assert.equal(hack.status, 'success');
  assert.equal(target.classicSystems.impulse.hacked, 0);
  e.tick(2.2);
  assert.ok(target.classicSystems.impulse.hacked > 49);
  assert.ok(classicEffectiveness(target, 'impulse') < .65);
  command(e, 'comms', 'hackClose');
  e.tick(180);
  near(target.classicSystems.impulse.hacked, 0);
});

test('native lobby rules set scan stages, hacking grids and heat-only system effectiveness', () => {
  const e=scenario(full,engine=>{
    const target=scanTarget(engine);
    configureClassicSystems(target,{impulse_engine:{}});
    engine.state.classicRules={scanning:'advanced',hackingDifficulty:3,hackingGames:'lights',systemDamage:false};
  });
  command(e,'science','scan',{id:'contact'});
  assert.equal(e.state.scan.complexity,2);
  assert.equal(e.state.scan.depth,2);
  command(e,'science','scanCancel');
  e.state.classicRules.scanning='none';
  command(e,'science','scan',{id:'contact'});
  assert.equal(e.state.scan.complexity,0);
  assert.equal(e.state.scan.depth,1);
  command(e,'comms','hack',{id:'contact',system:'impulse',game:'mines'});
  assert.equal(e.state.hack.game,'lights');
  assert.equal(e.state.hack.size,9);
  const p=e.state.player;
  const impulse=p.classicSystems.impulse;
  impulse.health=20;
  impulse.heat=25;
  e.tick(.2);
  near(classicEffectiveness(p,'impulse'),1-impulse.heat/100);
  const health=impulse.health;
  command(e,'engineering','power',{system:'impulse',value:300});
  e.tick(50);
  assert.equal(impulse.heat,100);
  assert.ok(impulse.health>=health);
  assert.equal(classicEffectiveness(p,'impulse'),0);
});

test('native internal docking follows the host, shares reactor energy, repairs, replenishes probes and launches outward', () => {
  const e = scenario({ ...full, docking_port: { dock_class: 'Starfighter' } }, (engine, p) => {
    Object.assign(p, { y: 5, collisionRadius: 1, heading: 0, course: 0, probes: 0, hull: 60, energy: 20, impulseMaxSpeed: 2, reverseMaxSpeed: 2, acceleration: 2 });
    const host=engine.addObject({ id:'carrier',kind:'ship',x:0,y:0,heading:0,faction:p.faction,relation:'ally',collisionRadius:2,order:'hold' });
    configureClassicSystems(host,{reactor:{},docking_bay:{internal_dock_classes:['Starfighter'],share_energy:true,repair:true,restock_probes:true}});
    host.energy=60;
    host.classicEnergyMax=1000;
  });
  const p=e.state.player;
  const host=e.getObject('carrier');
  command(e,'helm','dock',{id:'carrier'});
  e.tick(6);
  assert.equal(p.docked,'carrier');
  assert.equal(p.internalDocked,true);
  assert.equal(collisionRadius(p),0);
  e.tick(12);
  assert.ok(p.energy>30 && p.hull>70);
  assert.ok(host.energy<50);
  assert.ok(p.probes>0);
  command(e,'helm','undock');
  assert.equal(p.docked,null);
  assert.equal(p.internalDocked,false);
  assert.equal(p.throttle,50);
});

test('native self-destruct requires three station codes, supports cancel before countdown and detonates after ten seconds', () => {
  const e=scenario({...full,self_destruct:{}},(engine,p)=>{
    p.classicHullMax=200;
    engine.state.classicCrew=['helm','weapons','engineering','science','comms'];
    engine.addObject({id:'near',kind:'station',x:0,y:8,hull:100,shields:0,classicHullMax:300,collisionRadius:1});
  });
  const p=e.state.player;
  command(e,'engineering','selfDestructActivate');
  assert.equal(p.classicSelfDestruct.active,true);
  command(e,'engineering','selfDestructCancel');
  assert.equal(p.classicSelfDestruct.active,false);
  command(e,'engineering','selfDestructActivate');
  const destruct=p.classicSelfDestruct;
  assert.equal(new Set(destruct.entries.map(entry=>entry.entryRole)).size,3);
  assert.equal(new Set(destruct.entries.map(entry=>entry.showRole)).size,3);
  for(const entry of destruct.entries){
    assert.notEqual(entry.entryRole,entry.showRole);
    assert.equal(e.act(entry.showRole,{type:'selfDestructConfirm',index:entry.index,code:entry.code}).ok,false);
    command(e,entry.entryRole,'selfDestructConfirm',{index:entry.index,code:entry.code});
  }
  e.tick(.2);
  near(destruct.countdown,10);
  assert.equal(e.act('engineering',{type:'selfDestructCancel'}).ok,false);
  e.tick(9);
  assert.equal(e.state.outcome,null);
  e.tick(1.2);
  assert.equal(e.state.outcome.success,false);
  assert.equal(p.hull,0);
  assert.ok(e.getObject('near').hull<100);
});
