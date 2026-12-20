import { inSensorRange } from './stations.js';
import {
  RANGES, clamp, bearing, distance, approach, advancePosition, turnTowards, efficiency, updateShieldStrain,
} from './rules.js';

const IMPULSE_SPEED = 2;
const WARP_SPEED = 9;
const NAVIGATION_RADIUS = 8;

export function tickPlayer(engine, dt) {
  const player = engine.state.player;
  const systems = player.systems;
  const engineEfficiency = efficiency(systems.engines);
  const shieldEfficiency = efficiency(systems.shields);
  const power = Object.values(systems).reduce((sum, system) => sum + system.power, 0);

  if (player.destination) {
    const waypoint = engine.state.waypoints.find(o => o.id === player.destination);
    const destination = waypoint ?? engine.getObject(player.destination);
    if (!destination) {
      player.destination = null;
      player.throttle = 0;
    } else {
      const remaining = distance(player, destination) - (waypoint ? 0 : NAVIGATION_RADIUS);
      if (remaining <= 0.2) {
        player.destination = null;
        player.throttle = 0;
        player.warp = false;
        engine.log(`Helm has arrived near ${destination.name}.`);
      } else {
        player.course = bearing(player, destination);
        const alignment = Math.cos((player.course - player.heading) * Math.PI / 180);
        if (remaining < 12 || alignment < 0.6) player.warp = false;
        player.throttle = clamp(remaining * 30 * Math.max(0, alignment), 0, 100);
      }
    }
  }

  if (player.energy < 1 || engineEfficiency < 0.1) player.warp = false;
  if (player.energy < 1 || shieldEfficiency < 0.1) {
    if (player.shieldsUp) player.shieldChangedAt = engine.state.time;
    player.shieldsUp = false;
  }

  player.heading = turnTowards(player.heading, player.course, (20 + 45 * engineEfficiency) * dt);
  const topSpeed = player.warp ? WARP_SPEED : IMPULSE_SPEED;
  const command = player.energy > 0.5 ? player.throttle / 100 : 0;
  const desiredSpeed = topSpeed * command * engineEfficiency;
  player.speed = approach(player.speed, desiredSpeed, (1.5 + 3 * engineEfficiency) * dt);
  advancePosition(player, player.speed, dt);

  let energyRate = 0.85 - Math.max(0, power - 300) * 0.002;
  let heatRate = Math.max(0, ...Object.values(systems).map(system => (system.power - 120) * 0.02)) - 2.3;
  if (player.warp && Math.abs(player.throttle) > 1) {
    energyRate -= 1.2 * engineEfficiency * Math.abs(player.throttle) / 100;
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

export function tickScan(engine, dt) {
  const scan = engine.state.scan;
  if (!scan) return;
  const object = engine.getObject(scan.id);
  if (!object) {
    engine.state.scan = null;
    return;
  }
  const player = engine.state.player;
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
  for (const object of [...engine.state.objects]) {
    if (!engine.getObject(object.id)) continue;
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
    if (object.shields < runtime.maxShields && engine.state.time - runtime.lastHit > 7) {
      object.shields = Math.min(runtime.maxShields, object.shields + (object.shieldRegen ?? 0.4) * dt);
    }
    runtime.cooldown = Math.max(0, runtime.cooldown - dt);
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
      const course = movement < 0 ? targetBearing + 180 : targetBearing;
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
