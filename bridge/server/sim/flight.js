import { inSensorRange } from './stations.js';
import { collisionRadius, navigationCourse } from './collisions.js';
import { classicPropulsion, setClassicCourse, tickClassicNPC, tickClassicDock, warpJammed } from './classic-flight.js';
import { classicEffectiveness } from './classic-systems.js';
import { approachPoint, deckBusy } from './hangars.js';
import { classicRadarBlocker, tickClassicScan } from './classic-science.js';
import { classicCombatIndex, classicPathPlanner } from './classic-ai.js';
import { classicBridge, classicWorldObjects, isClassicPlayer } from './classic-crews.js';
import {
  RANGES, clamp, bearing, distance, approach, advancePosition, turnTowards, efficiency, updateShieldStrain,
} from './rules.js';

const IMPULSE_SPEED = 2;
const WARP_SPEED = 9;
const NAVIGATION_RADIUS = 8;

export function stopWarp(player) {
  player.warp = false;
  player.warpRequest = 0;
}

function navigatePlayer(engine, player, dt) {
  if (!player.destination) {
    if (player.navigationWarpHold) delete player.navigationWarpHold;
    return;
  }
  const waypoint = classicBridge(engine, player).waypoints.find(o => o.id === player.destination);
  const object = waypoint ?? engine.getObject(player.destination);
  const destination = object?.hangar ? {...approachPoint(object),name:object.name} : object;
  if (!destination) {
    player.destination = null;
    player.throttle = 0;
    stopWarp(player);
    return;
  }
  const clearance = waypoint || object.hangar ? 0 : Math.max(NAVIGATION_RADIUS, collisionRadius(player) + collisionRadius(destination) + .5);
  const remaining = distance(player, destination) - clearance;
  if (remaining <= .2) {
    player.destination = null;
    player.throttle = 0;
    stopWarp(player);
    engine.log(`Helm has arrived near ${destination.name}.`, player);
    return;
  }

  const navigation = navigationCourse(engine, player, destination, clearance);
  if(engine.state.classic)setClassicCourse(player,navigation.course);
  else player.course=navigation.course;
  const alignment = Math.cos((player.course - player.heading) * Math.PI / 180);
  const warpLevel = player.warpLevel ?? 0;
  const warpSpeed = player.warpSpeed ?? WARP_SPEED;
  const dechargeTime = player.warpDechargeTime ?? (engine.scenario.legacy ? 2 : .5);
  const stoppingDistance = (warpSpeed * warpLevel * warpLevel * dechargeTime / 2) * (engine.state.classic ? classicEffectiveness(player, 'warpdrive') : efficiency(player.systems.engines));
  const hold = remaining < Math.max(12, stoppingDistance + 8) ? 'Near destination'
    : alignment < .6 ? 'Aligning course'
    : navigation.obstructed && navigation.distance < Math.max(5, stoppingDistance + 4) ? 'Route obstructed' : '';
  if (hold) {
    stopWarp(player);
    player.navigationWarpHold = hold;
  } else if (player.navigationWarpHold) delete player.navigationWarpHold;
  const brakingSpeed = Math.sqrt(2 * Math.max(.01, player.reverseAcceleration ?? player.acceleration ?? 4.5) * remaining);
  const topSpeed = player.impulseMaxSpeed ?? IMPULSE_SPEED;
  player.throttle = clamp(Math.min(remaining * 30, brakingSpeed / Math.max(.01, topSpeed) * 100) * Math.max(0, alignment));
}

export function tickPlayer(engine, dt, player = engine.state.player) {
  if (player.classicDestroyed || player.berth) return;
  if (engine.scenario.legacy) {
    if (!tickClassicDock(engine, player) && !(player.jumpDelay > 0) && !player.docked) navigatePlayer(engine, player, dt);
    if (classicEffectiveness(player, 'warpdrive') <= 0 || warpJammed(engine, player) || deckBusy(engine,player)) stopWarp(player);
    if (!player.docked) classicPropulsion(player, dt);
    return;
  }
  const systems = player.systems;
  const engineEfficiency = efficiency(systems.engines);
  const shieldEfficiency = efficiency(systems.shields);
  const power = Object.values(systems).reduce((sum, system) => sum + system.power, 0);

  if (!tickClassicDock(engine, player, engineEfficiency) && !(player.jumpDelay > 0)) navigatePlayer(engine, player, dt);
  if (player.energy < 1 || engineEfficiency < .1 || warpJammed(engine, player)) stopWarp(player);
  if (player.energy < 1 || shieldEfficiency < 0.1) {
    if (player.shieldsUp) player.shieldChangedAt = engine.state.time;
    player.shieldsUp = false;
  }

  if (!player.docked) {
      player.heading = turnTowards(player.heading, player.course, (player.rotationRate != null ? player.rotationRate * engineEfficiency : 20 + 45 * engineEfficiency) * dt);
      const request = player.warp ? player.warpRequest || 1 : 0;
      const command = player.energy > .5 && !request && !(player.warpLevel > 0) ? player.throttle / 100 : 0;
      const topSpeed = command < 0 ? player.reverseMaxSpeed ?? player.impulseMaxSpeed ?? IMPULSE_SPEED : player.impulseMaxSpeed ?? IMPULSE_SPEED;
      const desiredSpeed = topSpeed * command * engineEfficiency;
      player.impulseSpeed = approach(player.impulseSpeed ?? (player.warp ? 0 : player.speed), desiredSpeed, (player.acceleration ?? 1.5 + 3 * engineEfficiency) * dt);
      const current = player.warpLevel ?? 0;
      const desiredLevel = player.impulseSpeed === 0 ? request : 0;
      const chargeTime = desiredLevel > current ? player.warpChargeTime ?? .7 : player.warpDechargeTime ?? .5;
      player.warpLevel = chargeTime ? approach(current, desiredLevel, dt / chargeTime) : desiredLevel;
      player.speed = player.impulseSpeed + (player.warpSpeed ?? WARP_SPEED) * player.warpLevel * engineEfficiency;
      advancePosition(player, player.speed, dt);
  }

  let energyRate = 0.85 - Math.max(0, power - 300) * 0.002;
  let heatRate = Math.max(0, ...Object.values(systems).map(system => (system.power - 120) * 0.02)) - 2.3;
  if (player.warpLevel > 0) {
    const level = Math.pow(player.warpLevel, 1.3);
    energyRate -= 1.2 * engineEfficiency * level;
    heatRate += 1.0 * engineEfficiency;
  } else {
    energyRate -= 0.1 * Math.abs(player.throttle) / 100;
  }

  const shieldDelay = player.shieldsUp ? 3 : 1;
  if (player.shields < 100 && shieldEfficiency > 0 && engine.state.time - engine.lastPlayerHit > shieldDelay && player.energy > 2) {
    const regen = Math.min(100 - player.shields, (player.shieldsUp ? 1.4 : 4.0) * shieldEfficiency * dt);
    player.shields += regen;
    energyRate -= regen / dt * 0.13;
  }

  if (player.repairing && player.energy > 2) {
    const system = systems[player.repairing];
    if (system) {
      system.health = Math.min(100, system.health + 3.5 * dt);
      energyRate -= 0.45;
      if (system.health >= 100) {
        engine.log(`Engineering completed ${player.repairing} repairs.`);
        player.repairing = null;
      }
    }
  }

  player.energy = clamp(player.energy + energyRate * dt);
  player.heat = clamp(player.heat + heatRate * dt);
  player.beamCooldown = Math.max(0, player.beamCooldown - dt);
  player.torpedoCooldown = Math.max(0, player.torpedoCooldown - dt);
  updateShieldStrain(engine);
}

export function tickScan(engine, dt, player = engine.state.player) {
  if (engine.scenario.legacy) return tickClassicScan(engine, dt, player);
  const scan = engine.state.scan;
  if (!scan) return;
  const object = engine.getObject(scan.id);
  if (!object) {
    engine.state.scan = null;
    return;
  }
  const power = efficiency(player.systems.sensors);
  if (!inSensorRange(engine.state, object) || power < 0.1 || player.energy < 1) return;
  scan.progress = Math.min(100, scan.progress + (object.scanRate ?? 19) * power * dt * (scan.band === player.sensorBand ? 1.8 : 1));
  player.energy = Math.max(0, player.energy - 0.14 * dt);
  if (scan.progress < 100) return;

  object.scanned = true;
  engine.state.scan = null;
  engine.log(`Science completed a scan of ${object.name}.`);
  engine.record('scan', { id: object.id, name: object.name });
  engine.scenario.onScan?.(engine, object.id, object);
}

export function tickNPCs(engine, dt) {
  const blocked = engine.scenario.legacy ? classicRadarBlocker(engine) : null;
  const planner = engine.scenario.legacy ? classicPathPlanner(engine) : null;
  const candidates = engine.scenario.legacy ? classicCombatIndex(engine,classicWorldObjects(engine).filter(object =>
    object.collidable!==false && object.classicHasTransform!==false && !object.classicDestroyed && !object.internalDocked &&
    (object.id==='player' || object.kind==='ship' || object.kind==='station' || object.classicType==='ScanProbe' || object.classicHasHull===true)),dt) : null;
  for (const object of [...engine.state.objects]) {
    if (!engine.getObject(object.id)) continue;
    if (engine.scenario.legacy && isClassicPlayer(object)) continue;
    const runtime = engine.npcs.get(object.id);
    // A picket admitted near the end of a combat scene must also respect
    // the transition into a ceasefire or a hearing.
    const windows = engine.scenario.ai?.reinforcements?.acts;
    if (runtime.retreatAt && (engine.state.time >= runtime.retreatAt ||
        (windows && !windows.includes(engine.story.act)))) {
      delete runtime.retreatAt;
      if (object.relation === 'hostile') {
        object.relation = 'neutral';
        object.aggression = 0;
        engine.setOrder(object.id, 'retreat', 'player');
        runtime.departAt = engine.state.time + 18;
        engine.log(`${object.name} breaks off its attack and withdraws.`);
      }
    }
    if (runtime.departAt && engine.state.time >= runtime.departAt && engine.state.hail?.id !== object.id) {
      engine.removeObject(object.id);
      continue;
    }
    if (!engine.scenario.legacy && object.shields < runtime.maxShields && engine.state.time - runtime.lastHit > 7) {
      object.shields = Math.min(runtime.maxShields, object.shields + (object.shieldRegen ?? 0.4) * dt);
    }
    runtime.cooldown = Math.max(0, runtime.cooldown - dt);
    if (engine.scenario.legacy) {
      if (object.legacyOrder) tickClassicNPC(engine, object, runtime, dt, blocked, planner, candidates);
      continue;
    }
    const order = object.order ?? (object.relation === 'hostile' ? 'attack' : 'hold');
    if (order === 'hold') continue;
    const targetId = object.target ?? 'player';
    const target = engine.getObject(targetId);
    if (!target || target.id === object.id) continue;
    const separation = distance(object, target);
    const targetBearing = bearing(object, target);
    const fireRange = object.fireRange ?? 21;
    const aggression = object.aggression ?? (object.relation === 'hostile' ? 65 : 0);
    const movable = object.kind === 'ship';
    let movement = 0;

    if (order === 'attack') {
      movement = separation > fireRange * 0.63 ? 1 : separation < 5 ? -0.5 : 0;
    } else if (order === 'escort' || order === 'approach') {
      movement = separation > (order === 'escort' ? 11 : 6) ? 1 : 0;
    } else if (order === 'retreat') {
      movement = -1;
    }

    if (movable && !(runtime.crippledUntil > engine.state.time)) {
      const course = movement > 0 ? navigationCourse(engine, object, target, Math.max(5, collisionRadius(object) + collisionRadius(target) + .5)).course : targetBearing + (movement < 0 ? 180 : 0);
      const fraction = clamp(object.hull / 40, 0.22, 1);
      object.heading = turnTowards(object.heading, course, 70 * dt);
      const alignment = Math.max(0, Math.cos((course - object.heading) * Math.PI / 180));
      const speed = (object.speed ?? 1.7) * Math.abs(movement) * fraction * alignment;
      advancePosition(object, speed, dt);
    }

    if (order === 'attack' && aggression > 0 && separation <= fireRange && runtime.cooldown <= 0) {
      runtime.cooldown = 3 + (100 - aggression) * 0.025;
      const damage = (object.damage ?? 8) * (0.5 + aggression / 100);
      engine.launch(object.id, targetId, 'beam', damage);
    }
  }
}
