import { advancePosition, approach, bearing, clamp, distance, efficiency, finite, normalizeHeading } from './rules.js';
import { collisionRadius, dockingStyle } from './collisions.js';
import { addClassicHeat, classicEffectiveness, classicSystem, useClassicEnergy } from './classic-systems.js';
import { classicWorldObjects, classicMultiCrew, isClassicPlayer } from './classic-crews.js';
import { classicRadarBlocker } from './classic-science.js';
import { approachPoint, clearance, laneBusy, deckBusy, inTransit, enterHangar, departHangar } from './hangars.js';
import { runItinerary } from './hangar-traffic.js';
import { aiMode, attackPlan, classicPathPlanner, evasionDestination, relation, restockTarget, roamDestination, selectCombatTarget, weaponProfile } from './classic-ai.js';

const shortestTurn = (from, to) => normalizeHeading(to - from + 180) - 180;

export function setClassicCourse(ship, course) {
  ship.course=normalizeHeading(course);
  ship.classicRotationTargetActive=true;
  delete ship.classicRotationRequest;
}

function tickRotation(ship, dt, performance = 1) {
  const cap = Math.max(0, ship.rotationRate ?? 10) * classicEffectiveness(ship,'maneuvering') * performance * dt;
  const heading = ship.heading ?? 0;
  const request = finite(ship.classicRotationRequest) ? ship.classicRotationRequest : 0;
  // The native system converts either the requested rotation difference or
  // the target heading's difference into angular velocity. When both raw
  // component inputs are present, target rotation takes precedence.
  const target = ship.classicRotationTargetActive ?? !finite(ship.classicRotationRequest);
  const delta = target ? shortestTurn(heading, ship.course ?? heading) : request;
  const turn = clamp(delta,-cap,cap);
  ship.heading=normalizeHeading(heading+turn);
  ship.angularVelocity=turn/dt;
}

// Translation of ImpulseSystem::update and WarpSystem::update. Template speeds
// are already in bridge coordinates (100 native distance units per unit).
function impulse(ship, dt, request, performance) {
  const forward = Math.max(0, ship.impulseMaxSpeed ?? (ship.id === 'player' ? 2 : ship.speed) ?? 5);
  const reverse = Math.max(0, ship.reverseMaxSpeed ?? forward);
  let actual = ship.impulseActual ?? 0;
  if (actual < 0 && reverse <= .0001) actual = 0;
  const cap = actual < 0 ? reverse : forward;
  const acceleration = actual < request ? ship.acceleration ?? .2 : ship.reverseAcceleration ?? ship.acceleration ?? .2;
  if (cap > 0) actual = approach(actual, clamp(request, reverse > 0 ? -1 : 0, 1), Math.max(0, acceleration) / cap * dt);
  if (reverse === 0 && actual < 0) actual = 0;
  ship.impulseActual = actual;
  return actual * cap * performance;
}

function propulsion(ship, dt, command, performance = 1) {
  const warpSpeed = Math.max(0, ship.warpSpeed ?? (ship.id === 'player' ? 10 : 0));
  const maxLevel = Math.max(0, ship.warpMaxLevel ?? 4);
  const warpEffect = classicEffectiveness(ship, 'warpdrive') * performance;
  if (warpEffect <= 0) { ship.warp = false; ship.warpRequest = 0; }
  const request = ship.warp && warpSpeed > 0 ? clamp(ship.warpRequest ?? 1, 0, maxLevel) : 0;
  let current = ship.warpLevel ?? 0;
  const throttle = !request && !current && !(ship.jumpDelay > 0) ? clamp(command, -1, 1) : 0;
  let velocity = impulse(ship, dt, throttle, classicEffectiveness(ship, 'impulse') * performance);
  const desired = ship.impulseActual === 0 && !(ship.jumpDelay > 0) ? request : 0;
  const seconds = desired > current ? ship.warpChargeTime ?? 4 : ship.warpDechargeTime ?? 2;
  current = seconds > 0 ? approach(current, desired, dt / seconds) : desired;
  if (current > 0) {
    const usage = (ship.classicWarpEnergy ?? 1.7) * dt * warpEffect * Math.pow(current, 1.3) * (ship.shieldsUp ? 1.7 : 1);
    if (!useClassicEnergy(ship, usage)) { ship.warp = false; ship.warpRequest = 0; }
    addClassicHeat(ship, 'warpdrive', current * dt * (ship.classicWarpHeat ?? .02) * warpEffect);
  }
  velocity += current * warpSpeed * warpEffect;
  ship.warpLevel = current;
  return velocity;
}

export function classicPropulsion(player, dt) {
  tickRotation(player,dt);
  const velocity = propulsion(player, dt, player.throttle / 100);
  player.speed = velocity;
  advancePosition(player, velocity, dt);
}

function directSteer(ship, course, request, dt, performance) {
  setClassicCourse(ship,course);
  tickRotation(ship,dt,performance);
  ship.throttle = clamp(request, -1, 1) * 100;
  const velocity = propulsion(ship, dt, request, performance);
  ship.velocity = velocity;
  advancePosition(ship, velocity, dt);
}

function steer(engine, ship, runtime, target, stop, dt, performance, planner) {
  const route = planner(ship, target, runtime);
  const point = route[0] ?? target;
  const range = distance(ship, point);
  if (route.length > 1) stop = 0;
  const course = bearing(ship, point);
  const angle = Math.abs(shortestTurn(ship.heading, course));
  const forward = Math.max(.01, ship.impulseMaxSpeed ?? ship.speed ?? 5);
  let request = range > stop + forward * 5 ? 1 : (range - stop) / forward * 5;
  if (angle > 90) request *= -1;
  else if (angle < 45) request *= 1 - (angle - 45) / 45;
  const canWarp = ship.classicWarpDrive && ship.warpSpeed > 0 && !warpJammed(engine, ship) && !deckBusy(engine,ship);
  ship.warp = Boolean(canWarp && angle < 30 && range > 20);
  ship.warpRequest = ship.warp ? 1 : 0;
  if (ship.classicJumpDrive && angle < 1 && range > 100 && !warpJammed(engine, ship)) {
    const max = ship.classicJumpRange?.[1] ?? 50000;
    let jumpDistance = range * 100 - (route.length < 2 ? 3000 + (runtime.combatProfile?.hasMissiles ? 5000 : 0) : 0);
    jumpDistance = Math.min(max === 50000 ? 15000 : max - 2000, jumpDistance);
    startClassicJump(engine, ship, jumpDistance);
  }
  directSteer(ship, course, request, dt, performance);
}

function formation(engine, ship, runtime, leader, dt, performance, planner) {
  const destination = formationPoint(leader, ship.legacyFormation);
  const route = planner(ship, destination, runtime);
  const range = distance(ship, destination), radius = Math.max(1, collisionRadius(ship) * 5);
  const desired = bearing(ship, destination);
  if (route.length > 1 || range > 3 * radius) return steer(engine, ship, runtime, destination, 0, dt, performance, planner);
  if (range > radius) {
    const angle = Math.abs(shortestTurn(ship.heading, desired));
    return directSteer(ship, desired, angle > 10 ? 0 : angle > 5 ? (10 - angle) / 5 : 1, dt, performance);
  }
  const course = range > radius / 2 ? desired + shortestTurn(desired, leader.heading) * (1 - range / radius) : leader.heading;
  const request = range > radius / 2 ? range / radius : 0;
  return directSteer(ship, course, request, dt, performance);
}

function idle(ship, dt, performance) {
  ship.throttle = 0;
  ship.angularVelocity = 0;
  ship.warp = false;
  ship.warpRequest = 0;
  if (ship.docked) {
    ship.impulseActual = 0;
    ship.velocity = 0;
    return;
  }
  const vx = propulsion(ship, dt, 0, performance);
  ship.velocity = vx;
  advancePosition(ship, vx, dt);
}

function orbitPoint(ship, center, radius) {
  const angle = (bearing(ship, center) + 170) * Math.PI / 180;
  return { x: center.x + Math.sin(angle) * radius, y: center.y + Math.cos(angle) * radius };
}

function formationPoint(leader, offset) {
  const angle = leader.heading * Math.PI / 180;
  const x = offset?.x ?? 0, y = offset?.y ?? 0;
  return { x: leader.x + x * Math.sin(angle) - y * Math.cos(angle), y: leader.y + x * Math.cos(angle) + y * Math.sin(angle) };
}

export function canClassicDock(engine, ship, host) {
  if (!host || ship===host || host.internalDocked || host.classicDestroyed ||
      ship.classicProperties?.canDock === false || ship.apronFlight || ship.docked || ship.docking || ship.warpLevel > 0 || ship.jumpDelay > 0) return false;
  if (host.hangar) return !clearance(engine,ship,host).reason && relation(engine,ship,host)!=='hostile';
  const radius = host.collisionBox ? Math.max(...host.collisionBox) : collisionRadius(host);
  const dx=ship.x-host.x, dy=ship.y-host.y;
  return dx*dx+dy*dy<=(10+radius)**2 && !!dockingStyle(ship,host) && relation(engine,ship,host)!=='hostile';
}

export function requestClassicDock(engine, ship, host,bay) {
  if (!canClassicDock(engine,ship,host)) return false;
  if (host.hangar) return enterHangar(engine,ship,host,false,bay);
  ship.docking = host.id;
  ship.destination = null;
  ship.throttle = 0;
  ship.warp = false;
  ship.warpRequest = 0;
  if (ship.id === 'player' && !classicMultiCrew(engine)) engine.burst = null;
  return true;
}

export function abortClassicDock(ship,time) {
  if (!ship.docking) return false;
  if (ship.berth) return departHangar(ship,time);
  ship.docking = null;
  ship.throttle = 0;
  ship.warp = false;
  ship.warpRequest = 0;
  setClassicCourse(ship,ship.heading);
  return true;
}

export function undockClassic(ship,time,host,engine) {
  if (!ship.docked || ship.classicProperties?.canDock === false || classicEffectiveness(ship, 'impulse') < .1) return false;
  if (ship.berth) return !inTransit(host) && !(engine && host && laneBusy(engine,host,ship.berth.lane)) && departHangar(ship,time);
  ship.docked = null;
  ship.internalDocked = false;
  setClassicCourse(ship,ship.heading);
  ship.throttle = 50;
  return true;
}

export function serviceClassicDock(ship, host, dt, runtime) {
  if (ship.berth?.phase==='launch') return;
  const bay = host.classicDockBay ?? {};
  if (host.sharesEnergy ?? host.classicProperties?.sharesEnergyWithDocked ?? bay.share_energy) {
    if (classicSystem(ship, 'reactor')) {
      const max = Math.max(.01, ship.classicEnergyMax ?? 1000);
      const request = Math.min(10 * dt, max * (100 - (ship.energy ?? 100)) / 100);
      if (useClassicEnergy(host, request)) ship.energy = clamp(ship.energy + request / max * 100);
    }
  }
  if (host.repairsDocked ?? host.classicProperties?.repairDocked ?? (host.classicDockBay ? Boolean(bay.repair) : !host.classicSystems))
    ship.hull = Math.min(100, ship.hull + dt * 100 / (ship.classicHullMax ?? 100));
  if ((host.restocksScanProbes ?? host.classicProperties?.restocksScanProbes ?? bay.restock_probes) && ship.classicProbeMax > 0 && ship.probes < ship.classicProbeMax) {
    ship.classicProbeRecharge = (ship.classicProbeRecharge ?? 0) + dt;
    if (ship.classicProbeRecharge > (ship.classicProbeChargeTime ?? 10)) { ship.classicProbeRecharge = 0; ship.probes++; }
  }
  if (runtime && (host.restockMissiles ?? host.classicProperties?.restocksMissilesDocked ?? bay.restock_missiles) && ship.classicDockPort?.auto_reload_missiles === true) {
    const next = ['homing','nuke','mine','emp','hvli'].find(kind => (ship.classicWeaponStorage?.[kind] ?? 0) < (ship.classicWeaponStorageMax?.[kind] ?? 0));
    if (!next) return;
    if ((runtime.reloadDelay ?? 0) > 0) runtime.reloadDelay -= dt;
    else {
      ship.classicWeaponStorage ??= {};
      ship.classicWeaponStorage[next] = (ship.classicWeaponStorage[next] ?? 0) + 1;
      runtime.reloadDelay = ship.classicDockPort.auto_reload_missile_time ?? 10;
    }
  }
}

export function tickClassicDock(engine, ship) {
  if (ship.berth) return true;
  if (!ship.docking) return false;
  const host = engine.getObject(ship.docking);
  if (!host) {
    abortClassicDock(ship);
    return false;
  }
  if(engine.state.classic)setClassicCourse(ship,bearing(host,ship));
  else ship.course=bearing(host,ship);
  ship.throttle = Math.abs(shortestTurn(ship.heading, ship.course)) < 10 ? -100 : 0;
  ship.warp = false;
  ship.warpRequest = 0;
  return true;
}

function dockNPC(engine, ship, runtime, host, dt, performance, planner) {
  if (!host || !dockingStyle(ship, host)) {
    ship.legacyOrder = 'roaming';
    ship.docked = null;
    ship.docking = null;
    ship.internalDocked = false;
    idle(ship, dt, performance);
    return;
  }
  if (ship.docked === host.id) {
    idle(ship, dt, performance);
    return;
  }
  if (ship.docked && !undockClassic(ship)) return;
  if (ship.docking && ship.docking !== host.id) abortClassicDock(ship);
  if (host.hangar) {
    if (requestClassicDock(engine,ship,host)) return;
    const point=approachPoint(host);
    if (distance(ship,point)<1) idle(ship,dt,performance);
    else steer(engine,ship,runtime,point,.3,dt,performance,planner);
    return;
  }
  const radius = host.collisionBox?.[0] ?? collisionRadius(host);
  if (ship.docking !== host.id) {
    const range = distance(ship, host);
    if (range > 6 + radius) {
      const point = { x: host.x + (ship.x-host.x)*5/range, y: host.y + (ship.y-host.y)*5/range };
      steer(engine, ship, runtime, point, 0, dt, performance, planner);
      return;
    }
    if (ship.warpLevel > 0 || ship.jumpDelay > 0) { idle(ship, dt, performance); return; }
    if (!requestClassicDock(engine, ship, host)) { idle(ship, dt, performance); return; }
  }
  tickClassicDock(engine, ship, performance);
  ship.warp = false;
  ship.warpRequest = 0;
  directSteer(ship, ship.course, ship.throttle / 100, dt, performance);
}

function undockNPC(ship) {
  if (ship.docked) {
    undockClassic(ship);
  }
  abortClassicDock(ship);
}

// Order state machine and flight requests translated from ShipAI and its
// three specialized controllers. Weapon execution consumes combatTarget.
export function tickClassicNPC(engine, ship, runtime, dt, blocked = classicRadarBlocker(engine), planner = classicPathPlanner(engine), candidates = classicWorldObjects(engine)) {
  if (!['ship', 'station'].includes(ship.kind) || ship.classicDestroyed) return;
  const movable = ship.kind === 'ship' && !ship.fixed;
  if (movable) {
    ship.classicRotationTargetActive=false;
    delete ship.classicRotationRequest;
  }
  const performance = runtime.crippledUntil > engine.state.time ? 0 : 1;
  if (ship.itinerary) runItinerary(engine,ship,undockClassic);
  let target = engine.getObject(ship.legacyTarget);
  if (target?.classicDestroyed) target = null;
  const dockedHost = engine.getObject(ship.docked);
  if (ship.docked && (!dockedHost || dockedHost.classicDestroyed || dockedHost.hull <= 0)) return; // followDocked resolves loss of the host
  if (dockedHost) serviceClassicDock(ship, dockedHost, dt, runtime);
  if (ship.berth) {
    runtime.combatTarget=null;
    const transfer=ship.legacyOrder==='dock' && target && target!==dockedHost;
    if (ship.berth.phase==='parked' && (transfer || !['idle','standGround','dock','retreat'].includes(ship.legacyOrder)))
      undockClassic(ship,engine.state.time,dockedHost,engine);
    return;
  }
  const position = ship.legacyDestination;
  const order = ship.legacyOrder;
  runtime.combatProfile = weaponProfile(ship);
  const profile = runtime.combatProfile;
  const mode = aiMode(ship, runtime);
  const attack = selectCombatTarget(engine, ship, runtime, profile, blocked, candidates);
  ship.warp = false;
  ship.warpRequest = 0;
  runtime.missileVolley = undefined;
  if (attack && (profile.hasBeams || profile.hasMissiles) && (ship.aggression ?? 65) > 0) {
    if (ship.internalDocked) return;
    const plan = attackPlan(engine, ship, attack, runtime, profile, dt);
    if (movable && performance > 0) {
      if (plan.destination || plan.request) undockNPC(ship);
      if (plan.destination) steer(engine, ship, runtime, plan.destination, plan.stop, dt, performance, planner);
      else directSteer(ship, plan.course, plan.request, dt, performance);
    }
    if (!engine.damageClassic && distance(ship, attack) <= (ship.fireRange ?? 20) && runtime.cooldown <= 0) {
      runtime.cooldown = ship.beamCycle ?? 3;
      engine.launch(ship.id, attack.id, 'beam', ship.damage ?? 8);
    }
    return;
  }
  if (mode === 'fighter' && runtime.fighterAggression > .5) runtime.fighterAggression = Math.max(.5, runtime.fighterAggression - dt * .125);
  if (mode === 'missilevolley') runtime.volleyFlank = null;
  if (!movable) return;
  if (performance <= 0) { idle(ship, dt, performance); return; }
  let destination = null, stop = 0;
  if (mode === 'evasion' && (order === 'flyTowards' || order === 'dock' && !ship.docked && !ship.docking && (!target || distance(ship, target) >= 30 + collisionRadius(target)))) {
    const evade = evasionDestination(engine, ship, runtime, target ?? position, blocked, candidates);
    if (evade) return steer(engine, ship, runtime, evade, 1, dt, performance, planner);
  }
  switch (order) {
    case 'idle': case 'standGround': case 'attack':
      runtime.route = [];
      break;
    case 'dock':
      return dockNPC(engine, ship, runtime, target, dt, performance, planner);
    case 'retreat': {
      if (!ship.docked) {
        target = restockTarget(engine, ship, candidates) ?? target;
        if (target) ship.legacyTarget = target.id;
      }
      if (ship.docked && target && ship.docked === target.id) {
        const bay = target.classicDockBay ?? {};
        const repairs = target.repairsDocked ?? target.classicProperties?.repairDocked ?? bay.repair;
        const resupplies = target.restockMissiles ?? target.classicProperties?.restocksMissilesDocked ?? bay.restock_missiles;
        if ((!repairs || ship.hull >= 100) && (!resupplies || Object.entries(ship.classicWeaponStorageMax ?? {}).every(([kind, max]) => (ship.classicWeaponStorage?.[kind] ?? 0) >= max))) {
          ship.legacyOrder = 'roaming';
          break;
        }
      }
      return dockNPC(engine, ship, runtime, target, dt, performance, planner);
    }
    case 'defendTarget':
      if (!target) { ship.legacyOrder = 'roaming'; break; }
      destination = orbitPoint(ship, target, 30 + collisionRadius(target));
      break;
    case 'defendLocation':
      if (position) destination = orbitPoint(ship, position, 15);
      break;
    case 'formation':
      if (!target) { ship.legacyOrder = 'roaming'; break; }
      undockNPC(ship);
      return formation(engine, ship, runtime, target, dt, performance, planner);
    case 'flyTowards':
    case 'flyTowardsBlind':
      destination = position;
      if (position && distance(ship, position) < Math.max(.1, collisionRadius(ship))) ship.legacyOrder = order === 'flyTowards' ? 'defendLocation' : 'idle';
      break;
    case 'roaming':
    default:
      if (!profile.hasBeams && !profile.hasMissiles && profile.hasTubes) {
        target = restockTarget(engine, ship, candidates);
        if (target) {
          ship.legacyOrder = 'retreat';
          ship.legacyTarget = target.id;
          return dockNPC(engine, ship, runtime, target, dt, performance, planner);
        }
      }
      if (profile.hasBeams || profile.hasMissiles || profile.hasTubes) destination = roamDestination(ship, runtime);
      break;
  }
  if (destination) {
    undockNPC(ship);
    steer(engine, ship, runtime, destination, stop, dt, performance, planner);
  } else idle(ship, dt, performance);
}

// GravitySystem's inverse-square translation is independent of propulsion.
export function tickGravity(engine, dt, starts) {
  const objects = classicWorldObjects(engine);
  const projectiles = new Set(engine.projectiles);
  const bodies = [...objects, ...projectiles];
  for (const source of objects) {
    if (!(source.gravityRadius > 0) || source.classicDestroyed) continue;
    for (const target of bodies) {
      const projectile = projectiles.has(target);
      const valid = () => projectile ? !target.destroyed && engine.projectiles.includes(target) : !target.classicDestroyed && engine.getObject(target.id) === target;
      if (source === target || !valid() || !collisionRadius(target)) continue;
      const dx = source.x - target.x, dy = source.y - target.y;
      const squared = Math.max(.0001, dx * dx + dy * dy);
      if (squared > source.gravityRadius ** 2) continue;
      const force = Math.min(100, source.gravityRadius ** 2 * (source.gravityForce ?? .5) / squared);
      if (force >= 100 && finite(source.wormholeTarget?.x) && finite(source.wormholeTarget?.y) && (source.wormholeTarget.x || source.wormholeTarget.y)) {
        target.x = source.wormholeTarget.x + (jumpSpread(target, engine.state.time) - 1) * 10;
        target.y = source.wormholeTarget.y + (jumpSpread(target, engine.state.time + .137) - 1) * 10;
        starts?.set(target.id, { object: target, x: target.x, y: target.y });
        engine.scenario.onTeleportation?.(engine, source.id, target.id);
        continue;
      }
      target.x += dx / Math.sqrt(squared) * dt * force;
      target.y += dy / Math.sqrt(squared) * dt * force;
      if (source.gravityDamage && force > 1) {
        const damage = force >= 100 ? 100000 : force * dt * 10;
        const origin = { id: source.id, x: source.x, y: source.y };
        const hasHull = !projectile && (target.id === 'player' || target.kind === 'ship' || target.kind === 'station' || target.classicType === 'ScanProbe' || target.classicHasHull === true);
        if (hasHull) {
          if (engine.damageClassic) engine.damageClassic(target.id, damage, 'environment', 'gravity', origin);
          else engine.damage(target.id, damage * 100 / (target.classicHullMax ?? 100), 'environment', 'gravity', origin);
        }
        if (force >= 100 && valid()) {
          if (target.classicHullDestruction !== false && target.canBeDestroyed !== false) {
            if (projectile) {
              target.destroyed = true;
              engine.projectiles = engine.projectiles.filter(item => item !== target);
              engine.scenario.onDestroy?.(engine, target.id, target, 'environment');
            } else if (engine.destroyClassicEntity) engine.destroyClassicEntity(target.id, 'environment', 'gravity', origin);
            else if (target.id !== 'player' && engine.removeObject(target.id)) engine.scenario.onDestroy?.(engine, target.id, target, 'environment');
          }
          // Native gravity stops processing the frame after forcing a
          // surviving entity at the center to be destroyed.
          return;
        }
        if (engine.state.outcome) return;
      }
    }
  }
}

export function tickClassicMovement(engine, dt) {
  const objects = [...classicWorldObjects(engine), ...(engine.state.legacyScenery ?? [])];
  const byId = new Map(objects.map(object => [object.id, object]));
  for (const object of objects) {
    if (object.classicDestroyed || object.classicHasTransform === false) continue;
    const manualShip=object.kind==='ship' && object!==engine.state.player && !isClassicPlayer(object) && !object.legacyOrder &&
      (classicSystem(object,'impulse') || classicSystem(object,'warpdrive'));
    if(manualShip && object.docked) {
      const host=byId.get(object.docked);
      if(host)serviceClassicDock(object,host,dt,engine.npcs.get(object.id)??{});
    }
    if (!object.fixed && !object.internalDocked && !object.berth) {
      const velocity=object.classicPhysicsVelocity;
      const flight=object.classicMissileFlight;
      const homing=object.classicMissileHoming;
      if(homing) {
        const target=byId.get(homing.target);
        if(target && !target.classicDestroyed && distance(object,target)<(homing.range??0)+.1)homing.aim=bearing(object,target);
        object.angularVelocity=clamp(shortestTurn(object.heading??0,homing.aim??object.heading??0),-1,1)*(homing.turnRate??0);
      } else if(finite(object.classicPhysicsAngularVelocity) && !classicSystem(object,'maneuvering')) {
        object.angularVelocity=object.classicPhysicsAngularVelocity;
      } else if (!manualShip && (object.classicRotationTargetActive!==undefined || finite(object.classicRotationRequest)) &&
          object!==engine.state.player && !isClassicPlayer(object) && !object.legacyOrder && classicSystem(object,'maneuvering')) {
        tickRotation(object,dt);
      }
      if(flight) {
        const seconds=flight.timeout>0?Math.min(dt,flight.timeout):dt;
        advancePosition(object,flight.speed??0,seconds);
        if(flight.timeout>0) {
          flight.timeout-=dt;
          if(flight.timeout<=0) {
            delete object.classicMissileFlight;
            object.classicPhysicsVelocity={x:0,y:0};
            object.classicMissileStopped=true;
          }
        }
      } else if(manualShip && !homing && !object.docked) {
        // Drives continue to consume their last requests after an
        // AIController is detached, and accept manual Lua commands.
        tickClassicDock(engine,object);
        if(classicSystem(object,'maneuvering'))tickRotation(object,dt);
        if((object.warp || object.warpLevel>0) && (warpJammed(engine,object) || deckBusy(engine,object))){
          object.warp=false;object.warpRequest=0;
        }
        object.velocity=propulsion(object,dt,(object.throttle??0)/100);
        advancePosition(object,object.velocity,dt);
      } else if (velocity && !classicSystem(object,'impulse') && !object.classicWarpDrive) {
        object.x+=velocity.x*dt;
        object.y+=velocity.y*dt;
      }
      if (homing || finite(object.classicPhysicsAngularVelocity) && !classicSystem(object,'maneuvering')) {
        object.heading=normalizeHeading((object.heading??0)+object.angularVelocity*dt);
      }
    }
    const rotation = object.axialRotationTime ? 360 / object.axialRotationTime : object.spin ?? 0;
    if (rotation) object.heading = normalizeHeading((object.heading ?? 0) + rotation * dt);
    const orbit = object.classicOrbit;
    if (!orbit) continue;
    const target = byId.get(orbit.target);
    if (target) orbit.center = { x: target.x, y: target.y };
    if (!orbit.center) continue;
    orbit.distance ??= distance(object, orbit.center);
    const angle = (bearing(orbit.center, object) + (orbit.period ? dt / orbit.period * 360 : 0)) * Math.PI / 180;
    object.x = orbit.center.x + Math.sin(angle) * orbit.distance;
    object.y = orbit.center.y + Math.cos(angle) * orbit.distance;
  }
  for (const object of objects) {
    if (object.classicDestroyed || object.classicHasTransform === false || object.internalDocked) continue;
    const motion=object.classicMoveTo;
    if (!motion || !motion.target || !finite(motion.target.x) || !finite(motion.target.y)) continue;
    const remaining=distance(object,motion.target);
    if (remaining>1) {
      const step=Math.min(remaining,(motion.speed??10)*dt);
      object.heading=bearing(object,motion.target);
      object.x+=(motion.target.x-object.x)*step/remaining;
      object.y+=(motion.target.y-object.y)*step/remaining;
    } else {
      engine.scenario.onProbeArrival?.(engine,object.id,object.x,object.y);
      delete object.classicMoveTo;
    }
  }
}

export function warpJammed(engine, ship) {
  const jams=object=>object.warpJammerRadius>0 && !object.classicDestroyed && !object.internalDocked && object.classicHasTransform!==false &&
    distance(ship,object)<object.warpJammerRadius;
  const player=engine.state.player;
  return (!classicMultiCrew(engine)||isClassicPlayer(player))&&jams(player) || engine.state.objects.some(jams);
}

// Helm and the command handler must agree even when a jammer is outside the
// crew's sensor coverage. Send the reason, never the hidden object or location.
export function driveBlockReason(engine, ship, drive, jammed) {
  const jump = drive === 'jump';
  const classic = engine.scenario.legacy;
  if (jump && (!classic || !ship.classicJumpDrive)) return 'No jump drive';
  if (!jump && classic && ship.classicWarpDrive === false) return 'No warp drive';
  if (ship.docked || ship.docking || ship.internalDocked) return 'Undock first';
  if (deckBusy(engine,ship)) return 'Flight deck active';
  if (!jump && ship.jumpDelay > 0) return 'Jump active';
  if (!jump && (ship.warpSpeed === 0 || ship.warpMaxLevel === 0)) return 'Drive offline';
  if (classic) {
    const name = jump ? 'jumpdrive' : 'warpdrive';
    const system = classicSystem(ship, name);
    if (classicEffectiveness(ship, name) <= 0) {
      if (!system) return 'Drive offline';
      if (system.health <= 0 && ship.classicSystemDamage !== false) return 'Drive damaged';
      if (system.heat >= 100 && ship.classicSystemDamage === false) return 'Overheated';
      return system.power > 0 && system.hacked > 0 ? 'Drive hacked' : 'No power';
    }
    if (!jump && ship.energy <= 0 && classicSystem(ship, 'reactor')) return 'Low energy';
  } else {
    if (ship.energy < 10) return 'Energy below 10%';
    if (efficiency(ship.systems.engines) < .15) return 'Engines offline';
  }
  if (jammed ?? warpJammed(engine, ship)) return 'Drive jammed';
  if (!jump && ship.destination && ship.navigationWarpHold) return ship.navigationWarpHold;
  return '';
}

export function startClassicJump(engine, ship, nativeDistance) {
  if (deckBusy(engine,ship)) return false;
  const [min, max] = ship.classicJumpRange ?? [5000, 50000];
  if (!ship.classicJumpDrive || ship.classicJumpDriveCharge < max || ship.jumpDelay > 0 || ship.docked || ship.docking || !finite(nativeDistance)) return false;
  ship.jumpDistance = clamp(nativeDistance, min, max);
  ship.jumpDelay = ship.classicJumpActivation ?? 10;
  return true;
}

export function abortClassicJump(ship) {
  if (!(ship.jumpDelay > 0)) return false;
  const activation = ship.classicJumpActivation ?? 10;
  const penalty = .1 + (activation - ship.jumpDelay) / activation;
  ship.classicJumpDriveCharge = Math.max(0, ship.classicJumpDriveCharge - ship.jumpDistance * penalty);
  if (ship.classicHasCoolant) addClassicHeat(ship, 'jumpdrive', penalty);
  else if (classicSystem(ship, 'jumpdrive')) classicSystem(ship, 'jumpdrive').health = Math.max(-100, classicSystem(ship, 'jumpdrive').health - penalty * 100);
  ship.jumpDelay = 0;
  ship.justJumped = penalty;
  return true;
}

// A jump stops at the first jammer's boundary when its segment would cross
// a restricted area, even if the selected destination itself is clear.
function jumpEndpoint(engine, ship, range) {
  const radians = ship.heading * Math.PI / 180;
  const dx = Math.sin(radians) * range, dy = Math.cos(radians) * range;
  const squared = dx * dx + dy * dy;
  let progress = 1;
  for (const jammer of classicWorldObjects(engine)) {
    if (!(jammer.warpJammerRadius > 0) || jammer.classicDestroyed || jammer.internalDocked || jammer.classicHasTransform===false || squared === 0) continue;
    const x = ship.x - jammer.x, y = ship.y - jammer.y;
    const projection = x * dx + y * dy;
    const discriminant = projection * projection - squared * (x * x + y * y - jammer.warpJammerRadius ** 2);
    if (discriminant < 0) continue;
    const time = (-projection - Math.sqrt(discriminant)) / squared;
    if (time >= 0 && time < progress) progress = time;
  }
  return { x: ship.x + dx * progress, y: ship.y + dy * progress };
}

function jumpSpread(ship, time) {
  const seed = [...ship.id].reduce((value, char) => value * 31 + char.codePointAt(0), 0) + time * 100;
  const value = Math.sin(seed) * 43758.5453;
  return .5 + value - Math.floor(value);
}

export function tickClassicJumps(engine, dt, starts) {
  for (const ship of classicWorldObjects(engine)) {
    if (!ship.classicJumpDrive || ship.classicDestroyed || ship.internalDocked || ship.classicHasTransform===false) continue;
    const max = ship.classicJumpRange?.[1] ?? 50000;
    const effect = classicEffectiveness(ship, 'jumpdrive');
    ship.justJumped = Math.max(0, (ship.justJumped ?? 0) - dt);
    if (ship.jumpDelay > 0 && warpJammed(engine, ship)) ship.jumpDelay = 0;
    if (ship.jumpDelay > 0) {
      ship.throttle = 0;
      ship.warp = false;
      ship.warpRequest = 0;
      ship.jumpDelay -= dt * effect;
      if (ship.jumpDelay <= 0) {
        const health = Math.max(0, (classicSystem(ship, 'jumpdrive')?.health ?? 100) / 100);
        if (health <= 0) continue;
        const origin = { id: ship.id, x: ship.x, y: ship.y };
        const range = ship.jumpDistance * (health + (1 - health) * jumpSpread(ship, engine.state.time)) / 100;
        Object.assign(ship, jumpEndpoint(engine, ship, range));
        starts?.set(ship.id, { object: ship, x: ship.x, y: ship.y });
        ship.justJumped = 2;
        ship.jumpDelay = 0;
        ship.classicJumpDriveCharge -= ship.jumpDistance;
        addClassicHeat(ship, 'jumpdrive', ship.classicJumpHeat ?? .35);
        engine.emit('jump', origin, { id: ship.id, x: ship.x, y: ship.y });
        engine.record('jump', { id: ship.id, distance: ship.jumpDistance, x: ship.x, y: ship.y });
      }
    } else {
      const rate = -.25 + 1.25 * effect;
      const charge = (dt / (ship.classicJumpChargeTime ?? 90) * max) * rate;
      if (rate <= 0) ship.classicJumpDriveCharge = Math.max(0, ship.classicJumpDriveCharge + charge);
      else if (ship.classicJumpDriveCharge < max && useClassicEnergy(ship, charge * (ship.classicJumpEnergy ?? 2) / 1000)) ship.classicJumpDriveCharge = Math.min(max, ship.classicJumpDriveCharge + charge);
    }
  }
}

export function setClassicManeuver(ship, { boost, strafe }) {
  const combat = ship.classicCombat;
  if (!combat || boost !== undefined && !finite(boost) || strafe !== undefined && !finite(strafe)) return false;
  if (boost !== undefined) combat.boostRequest = clamp(boost, 0, 1);
  if (strafe !== undefined) combat.strafeRequest = clamp(strafe, -1, 1);
  return true;
}

export function tickClassicCombat(engine, dt) {
  for (const ship of classicWorldObjects(engine)) {
    const combat = ship.classicCombat;
    if (!combat || ship.classicDestroyed) continue;
    if (ship.classicCombatPulse > 0) {
      ship.classicCombatPulse = Math.max(0, ship.classicCombatPulse - dt);
      if (!ship.classicCombatPulse) setClassicManeuver(ship, { boost: 0, strafe: 0 });
    }
    if (ship.docked) {
      combat.boostRequest = 0;
      combat.strafeRequest = 0;
    }
    combat.boostActive = approach(combat.boostActive, combat.boostRequest, dt);
    combat.strafeActive = approach(combat.strafeActive, combat.strafeRequest, dt);
    if (combat.boostActive > 0 || combat.strafeActive !== 0) {
      combat.charge = Math.max(0, combat.charge - Math.abs(combat.boostActive) * dt / combat.boostMaxTime - Math.abs(combat.strafeActive) * dt / combat.strafeMaxTime);
      if (combat.charge <= 0) setClassicManeuver(ship, { boost: 0, strafe: 0 });
      else if (!ship.docked) {
        const angle = ship.heading * Math.PI / 180;
        const boost = ship.combatBoostSpeed * combat.boostActive;
        const strafe = ship.combatStrafeSpeed * combat.strafeActive;
        ship.x += (Math.sin(angle) * boost + Math.cos(angle) * strafe) * dt;
        ship.y += (Math.cos(angle) * boost - Math.sin(angle) * strafe) * dt;
        addClassicHeat(ship, 'impulse', Math.abs(combat.boostActive) * dt * combat.boostHeat);
        addClassicHeat(ship, 'maneuvering', Math.abs(combat.strafeActive) * dt * combat.strafeHeat);
      }
    } else if (combat.charge < 1) {
      combat.charge = Math.min(1, combat.charge + dt / combat.chargeTime * (classicEffectiveness(ship, 'maneuvering') + classicEffectiveness(ship, 'impulse')) * .5);
    }
    if (ship.id === 'player' || isClassicPlayer(ship)) ship.maneuver = combat.charge * 100;
  }
}
