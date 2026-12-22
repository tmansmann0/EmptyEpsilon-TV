import { approach, clamp, distance, efficiency, finite, failure, inRange, success } from './rules.js';
import { collisionRadius } from './collisions.js';
import { classicWorldObjects, classicBridge, isClassicPlayer } from './classic-crews.js';
import { explosionStyleFor } from '../../client/combat-styles.js';

const COMPONENTS = {
  reactor: ['reactor', 0], beamweapons: ['beam_weapons', 3], missilesystem: ['missile_tubes', 1],
  maneuvering: ['maneuvering_thrusters', 2], impulse: ['impulse_engine', 4], warpdrive: ['warp_drive', 5],
  jumpdrive: ['jump_drive', 5], frontshield: ['shields', 5], rearshield: ['shields', 5],
};
const GROUPS = { engines: ['maneuvering', 'impulse', 'warpdrive', 'jumpdrive'], shields: ['frontshield', 'rearshield'], weapons: ['beamweapons', 'missilesystem'] };
const aliases = { maneuver: 'maneuvering', warp: 'warpdrive', jump: 'jumpdrive' };
function keyOf(name) {
  if(Object.hasOwn(COMPONENTS,name))return name;
  const normalized=String(name).replaceAll('_','').toLowerCase();
  return aliases[normalized]??normalized;
}
const number = (value, fallback) => finite(value) ? value : fallback;
const arrayEntries = value => Array.isArray(value) ? value : Object.entries(value ?? {}).filter(([key]) => /^\d+$/.test(key)).map(([, entry]) => entry);

export function classicSystem(ship, name) {
  return ship.classicSystems?.[keyOf(name)];
}

export function classicEffectiveness(ship, name) {
  const key = keyOf(name);
  if (!ship.classicSystems) {
    const group = Object.keys(GROUPS).find(group => GROUPS[group].includes(key));
    return group && ship.systems?.[group] ? efficiency(ship.systems[group]) : 1;
  }
  const system = ship.classicSystems[key];
  if (!system) return 0;
  const power = Math.max(0, (system.power - system.hacked * .75) / 100);
  return power * Math.max(0, ship.classicSystemDamage === false ? 1 - system.heat / 100 : system.health / 100);
}

function componentSystem(config, prefix, factor, autoRepair) {
  const value = (key, fallback) => number(config?.[prefix + key], fallback);
  return {
    power: value('power_level', 1) * 100,
    powerRequest: value('power_request', 1) * 100,
    health: value('health', 1) * 100,
    healthMax: value('health_max', 1) * 100,
    heat: value('heat_level', 0) * 100,
    hacked: value('hacked_level', 0) * 100,
    coolant: value('coolant_level', 0), coolantRequest: value('coolant_request', 0),
    powerFactor: value('power_factor', factor), powerRate: value('power_change_rate_per_second', .3),
    coolantRate: value('coolant_change_rate_per_second', 1.2), heatRate: value('heat_add_rate_per_second', .05),
    autoRepair: value('auto_repair_per_second', autoRepair), damageRate: value('damage_per_second_on_overheat', .08),
  };
}

export function configureClassicSystems(ship, template) {
  ship.classicProperties ??= {};
  const entries = arrayEntries(template.shields);
  const systems = {};
  for (const [name, [component, factor]] of Object.entries(COMPONENTS)) {
    if (!template[component] || name === 'frontshield' && !entries.length || name === 'rearshield' && entries.length < 2) continue;
    const prefix = name === 'frontshield' ? 'front_' : name === 'rearshield' ? 'rear_' : '';
    const autoRepair = template.internal_rooms ? 0 : .005;
    systems[name] = componentSystem(template[component], prefix, template.reactor ? factor : 1, autoRepair);
    systems[name].canHack = template[component]?.[prefix + 'can_be_hacked'] ?? name !== 'reactor';
    if (template.reactor && name !== 'reactor') systems[name].powerFactor = factor;
  }
  if (systems.reactor) {
    systems.reactor.powerFactor = -Object.entries(systems).filter(([key]) => key !== 'reactor').reduce((sum, [, system]) => sum + system.powerFactor, 0);
    // setTemplate allocates another 5 units for the rear shield system even
    // on a single-shield hull.
    if (systems.frontshield && !systems.rearshield) systems.reactor.powerFactor -= 5;
    ship.classicReactorOverload = template.reactor.overload_explode !== false;
  }
  ship.classicSystems = systems;
  ship.classicHasCoolant = Boolean(template.coolant);
  ship.classicShareRadar = Boolean(template.share_short_range_radar);
  ship.classicDockPort = template.docking_port ? structuredClone(template.docking_port) : null;
  ship.classicDockBay = template.docking_bay ? structuredClone(template.docking_bay) : null;
  if (template.scan_probe_launcher) {
    ship.classicProbeMax = template.scan_probe_launcher.max ?? 8;
    ship.probes = template.scan_probe_launcher.stock ?? ship.classicProbeMax;
    ship.classicProbeChargeTime = template.scan_probe_launcher.charge_time ?? 10;
  }
  if (template.science_scanner) ship.classicScanDelay = template.science_scanner.max_scanning_delay ?? 6;
  if (template.hacking_device) ship.classicHackEffectiveness = template.hacking_device.effectiveness ?? .5;
  ship.classicProperties.canSelfDestruct = Boolean(template.self_destruct);
  if (template.self_destruct) {
    ship.classicSelfDestructDamage = template.self_destruct.damage ?? 150;
    ship.classicSelfDestructSize = template.self_destruct.size ?? 1500;
    ship.classicSelfDestruct = { active: false, countdown: 0, entries: [] };
  } else delete ship.classicSelfDestruct;
  ship.classicProperties.maxCoolant = number(template.coolant?.max, ship.classicHasCoolant ? 10 : 0);
  ship.classicProperties.autoCoolant = Boolean(template.coolant?.auto_levels);
  ship.classicProperties.autoRepair = Boolean(template.internal_rooms?.auto_repair_enabled);
  ship.classicRooms = arrayEntries(template.internal_rooms).map(room => ({ position: [...room.position], size: [...room.size], system: room.system ? keyOf(room.system) : null }));
  ship.classicDoors = (template.internal_rooms?.doors ?? []).map(door => [...door]);
  ship.classicRepairCrew = initialRepairCrew(ship, template.__repair_crew_count ?? 3);
  if (template.combat_maneuvering_thrusters) {
    const combat = template.combat_maneuvering_thrusters;
    ship.combatBoostSpeed = number(combat.boost_speed, 0) / 100;
    ship.combatStrafeSpeed = number(combat.strafe_speed, 0) / 100;
    ship.classicCombat = { boostRequest: 0, strafeRequest: 0, boostActive: 0, strafeActive: 0,
      charge: 1, chargeTime: number(combat.charge_time, 20), boostMaxTime: number(combat.boost_max_time, 3),
      strafeMaxTime: number(combat.strafe_max_time, 3), boostHeat: number(combat.boost_heat_per_second, .2), strafeHeat: number(combat.strafe_heat_per_second, .2) };
  } else {
    delete ship.classicCombat;
    ship.combatBoostSpeed = 0;
    ship.combatStrafeSpeed = 0;
  }
  if (template.warp_drive) {
    ship.warpMaxLevel = number(template.warp_drive.max_level, 4);
    ship.warpChargeTime = number(template.warp_drive.charge_time, 4);
    ship.warpDechargeTime = number(template.warp_drive.decharge_time, 2);
    ship.classicWarpEnergy = number(template.warp_drive.energy_warp_per_second, 1.7);
    ship.classicWarpHeat = number(template.warp_drive.heat_per_warp, .02);
  }
  if (template.jump_drive) {
    ship.classicJumpChargeTime = number(template.jump_drive.charge_time, 90);
    ship.classicJumpEnergy = number(template.jump_drive.energy_per_km_charge, 2);
    ship.classicJumpHeat = number(template.jump_drive.heat_per_jump, .35);
    ship.classicJumpActivation = number(template.jump_drive.activation_delay, 10);
  }
  syncGroupedSystems(ship);
}

// The shared TV overview still reads the four broad systems. Derive those
// readouts from the actual components; the native engineering panel reads
// classicSystems directly.
export function syncGroupedSystems(ship) {
  if (!ship.classicSystems || !ship.systems) return;
  for (const [group, names] of Object.entries(GROUPS)) {
    const values = names.map(name => classicSystem(ship, name)).filter(Boolean);
    const ui = ship.systems[group];
    if (!ui || !values.length) continue;
    for (const prop of ['power', 'health', 'coolant', 'heat']) ui[prop] = values.reduce((sum, value) => sum + value[prop], 0) / values.length;
  }
  ship.heat = Math.max(0, ...Object.values(ship.classicSystems).map(system => system.heat));
}

// Reactor energy is stored in native HP in the original simulation and as a
// percentage on the bridge wire. All consumers use native energy amounts.
export function useClassicEnergy(ship, amount) {
  if (ship.classicSystems && !classicSystem(ship, 'reactor')) return true;
  const max = ship.classicEnergyMax ?? 1000;
  const cost = amount / Math.max(.01, max) * 100;
  if ((ship.energy ?? 100) < cost) return false;
  ship.energy = clamp((ship.energy ?? 100) - cost);
  return true;
}

export function addClassicHeat(ship, name, amount) {
  const system = classicSystem(ship, name);
  if (!system || ship.classicHasCoolant === false) return;
  system.heat += amount * 100;
  if (system.heat > 100) {
    const overheat = (system.heat - 100) / 100;
    if (ship.classicSystemDamage !== false && system.heatRate > 0) system.health = Math.max(-100, system.health - overheat / system.heatRate * system.damageRate * 100);
  }
  system.heat = clamp(system.heat);
}

export function tickClassicEnergy(engine, dt) {
  const systemDamage = engine.state.classicRules?.systemDamage;
  for (const ship of classicWorldObjects(engine)) {
    if (ship.classicDestroyed) continue;
    if (typeof systemDamage === 'boolean') ship.classicSystemDamage = systemDamage;
    const reactor = classicSystem(ship, 'reactor');
    if (!reactor) continue;
    let net = 0;
    for (const [key, system] of Object.entries(ship.classicSystems)) {
      const factor = system.powerFactor * .08;
      if (factor < 0) {
        const effect = classicEffectiveness(ship, key);
        net -= factor * (effect > 1 ? (1 + effect) / 2 : effect);
      } else net -= factor * system.power / 100;
    }
    const max = Math.max(.01, ship.classicEnergyMax ?? 1000);
    ship.energy = clamp((ship.energy ?? 100) + net * dt / max * 100);
    if (ship.energy * max / 100 < 10) {
      for (const [key, system] of Object.entries(ship.classicSystems)) if (key !== 'reactor') system.powerRequest = 0;
    }
    if (reactor.health < -90 && reactor.heat === 100 && ship.classicReactorOverload !== false && ship.classicHullDestruction !== false && ship.canBeDestroyed!==false) {
      const origin = { id: ship.id, x: ship.x, y: ship.y };
      if (!ship.internalDocked && ship.classicHasTransform!==false) {
        for (const nearby of classicWorldObjects(engine)) {
          if (nearby === ship || !collisionRadius(nearby) || !['ship', 'station'].includes(nearby.kind) && nearby.id !== 'player' && nearby.classicType!=='ScanProbe' && nearby.classicHasHull!==true) continue;
          const surface = Math.max(0, distance(ship, nearby) - (nearby.collisionBox?.[0] ?? collisionRadius(nearby)));
          if (surface < 5) {
            const amount = 60 - 30 * surface / 5;
            if (engine.damageClassic) engine.damageClassic(nearby.id, amount, ship.id, 'reactor', origin);
            else engine.damage(nearby.id, amount, ship.id, 'reactor', origin);
          }
        }
        engine.emit('explosion',origin,origin,{weapon:'reactor',size:10,explosionStyle:explosionStyleFor(ship)});
      }
      if (!engine.state.outcome && engine.getObject(ship.id)) {
        if (engine.destroyClassicEntity) engine.destroyClassicEntity(ship.id,'environment','reactor',origin);
        else if (engine.damageClassic) engine.damageClassic(ship.id, 100000, 'environment', 'reactor', origin);
        else engine.damage(ship.id, 100000, 'environment', 'reactor', origin);
      }
      if (engine.state.outcome) return;
    }
  }
}

function tickCoolant(ship, systems, dt) {
  if (!ship.classicHasCoolant) return;
  const max = Math.max(0, ship.classicProperties?.maxCoolant ?? 10);
  if (ship.classicProperties?.autoCoolant) {
    const heat = systems.reduce((sum, system) => sum + system.heat, 0);
    if (heat > 0) for (const system of systems) system.coolantRequest = max * system.heat / heat;
  }
  const requested = systems.reduce((sum, system) => sum + system.coolantRequest, 0);
  const ratio = requested > max ? max / requested : 1;
  for (const system of systems) system.coolant = approach(system.coolant, system.coolantRequest * ratio, dt * system.coolantRate);
}

export function tickClassicSystems(engine, dt) {
  for (const ship of classicWorldObjects(engine)) {
    if (!ship.classicSystems || ship.classicDestroyed) continue;
    const systems = Object.values(ship.classicSystems);
    if (ship.id === 'player' || isClassicPlayer(ship)) classicBridge(engine, ship).coolantBudget = ship.classicProperties?.maxCoolant ?? 10;
    tickCoolant(ship, systems, dt);
    for (const [name, system] of Object.entries(ship.classicSystems)) {
      if (!ship.classicHasCoolant && !classicSystem(ship, 'reactor')) system.powerRequest = Math.min(100, system.powerRequest);
      system.health = Math.min(100, system.healthMax, system.health + dt * system.autoRepair * 100);
      system.hacked = Math.max(0, system.hacked - dt * 100 / 180);
      if (ship.classicHasCoolant) {
        const heating = Math.pow(1.7, system.power / 100 - 1) - (1.01 + system.coolant * .1);
        addClassicHeat(ship, name, dt * heating * system.heatRate);
      }
      system.power = approach(system.power, system.powerRequest, dt * system.powerRate * 100);
    }
    if(ship.classicRepairCrew?.length)tickRepairCrew(ship, dt);
    syncGroupedSystems(ship);
  }
}

function selectedSystems(ship, requested) {
  if (!ship.classicSystems) return [];
  const key = keyOf(requested);
  return (GROUPS[key] ?? [key]).map(name => classicSystem(ship, name)).filter(Boolean);
}

export function classicPower(ship, { system, value }) {
  const systems = selectedSystems(ship, system);
  if (!systems.length) return failure('Select an installed ship system.');
  if (!inRange(value, 0, 300)) return failure('Power must be between 0 and 300%.');
  for (const target of systems) target.powerRequest = value;
  return success();
}

export function classicCoolant(ship, { system, value }) {
  const systems = selectedSystems(ship, system);
  if (!systems.length || !ship.classicHasCoolant) return failure('Select an installed coolant system.');
  const max = Math.min(10, ship.classicProperties?.maxCoolant ?? 10);
  if (!inRange(value, 0, max)) return failure('Invalid coolant allocation.');
  for (const target of systems) target.coolantRequest = value;
  return success();
}

// Native Engineering drains the active requests proportionally. Returning
// reserve to the ship shares it evenly, leaving any capped excess unused.
export function classicCoolantReserve(ship, value) {
  const max = ship.classicProperties?.maxCoolant ?? 10;
  const systems = Object.values(ship.classicSystems ?? {});
  if (!ship.classicHasCoolant || !systems.length || !inRange(value, 0, max)) return failure('Invalid coolant reserve.');
  if (ship.classicProperties?.autoCoolant) return failure('Switch to manual coolant control first.');
  const requested = systems.reduce((sum, system) => sum + system.coolantRequest, 0);
  const target = max - value;
  for (const system of systems) {
    system.coolantRequest = target < requested ? system.coolantRequest * target / requested
      : Math.min(10, system.coolantRequest + (target - requested) / systems.length);
  }
  return success();
}

export function classicAutomatic(ship, { type, enabled }) {
  if (typeof enabled !== 'boolean') return failure('Choose whether automatic control is enabled.');
  const key = type === 'autoCoolant' ? 'autoCoolant' : 'autoRepair';
  ship.classicProperties ??= {};
  ship.classicProperties[key] = enabled;
  return success();
}

const cellKey = (x, y) => `${x}:${y}`;
const tiles = room => Array.from({ length: room.size[0] * room.size[1] }, (_, index) => [room.position[0] + index % room.size[0], room.position[1] + Math.floor(index / room.size[0])]);
function roomAt(ship, x, y) {
  return ship.classicRooms?.find(room => x >= room.position[0] && x < room.position[0] + room.size[0] && y >= room.position[1] && y < room.position[1] + room.size[1]);
}

function initialRepairCrew(ship, count) {
  const cells = (ship.classicRooms ?? []).flatMap(tiles);
  if (!cells.length) return [];
  return Array.from({ length: Math.max(0, Math.min(32, Math.trunc(count))) }, (_, id) => {
    const [x, y] = cells[Math.floor(id * cells.length / Math.max(1, count)) % cells.length];
    return { id, x, y, target: [x, y], route: [] };
  });
}

function neighbors(ship, x, y) {
  const room = roomAt(ship, x, y);
  const result = [];
  for (const [dx, dy] of [[-1,0],[1,0],[0,-1],[0,1]]) {
    const nextRoom = roomAt(ship, x + dx, y + dy);
    if (!nextRoom) continue;
    if (nextRoom === room) result.push([x + dx, y + dy]);
    else if (ship.classicDoors.some(([doorX, doorY, horizontal]) => horizontal
      ? dx === 0 && doorX === x && doorY === Math.max(y, y + dy)
      : dy === 0 && doorY === y && doorX === Math.max(x, x + dx))) result.push([x + dx, y + dy]);
  }
  return result;
}

function crewPath(ship, start, end) {
  const queue = [start];
  const previous = new Map([[cellKey(...start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const cell = queue[i];
    if (cell[0] === end[0] && cell[1] === end[1]) {
      const path = [];
      for (let current = cell; previous.get(cellKey(...current)); current = previous.get(cellKey(...current))) path.unshift(current);
      return path;
    }
    for (const tile of neighbors(ship, ...cell)) {
      if (previous.has(cellKey(...tile))) continue;
      previous.set(cellKey(...tile), cell);
      queue.push(tile);
    }
  }
  return null;
}

function assignCrew(ship, crew, target) {
  const start = [Math.round(crew.x), Math.round(crew.y)];
  const occupied = new Set(ship.classicRepairCrew.filter(other => other !== crew).map(other => cellKey(...other.target)));
  const free = target.filter(cell => !occupied.has(cellKey(...cell)));
  let best, route;
  for (const cell of free) {
    const path = crewPath(ship, start, cell);
    if (path && (!route || path.length < route.length)) {
      best = cell;
      route = path;
    }
  }
  if (!best) return false;
  crew.x = start[0]; crew.y = start[1]; crew.target = best; crew.route = route;
  return true;
}

export function classicRepair(ship, { system, crew: crewId, x, y, type }) {
  const repairCrew = ship.classicRepairCrew ?? [];
  if (!repairCrew.length) return failure('There is no repair crew assigned to this ship.');
  const crew = repairCrew.find(member => member.id === crewId) ?? (crewId === undefined ? repairCrew.find(member => !member.route.length) ?? repairCrew[0] : null);
  if (!crew) return failure('Select a repair crew member.');
  if (system === null) {
    crew.target = [Math.round(crew.x), Math.round(crew.y)];
    crew.route = [];
    return success();
  }
  const rooms = ship.classicRooms ?? [];
  const target = type === 'moveRepair' && Number.isInteger(x) && Number.isInteger(y) && roomAt(ship, x, y) ? [[x, y]] : rooms.filter(room => keyOf(system) === room.system || GROUPS[keyOf(system)]?.includes(room.system)).flatMap(tiles);
  if (!target.length || !assignCrew(ship, crew, target)) return failure('No reachable repair position is available.');
  return success();
}

function tickRepairCrew(ship, dt) {
  for (const crew of ship.classicRepairCrew ?? []) {
    let available = dt;
    while (crew.route.length && available > 0) {
      const [x, y] = crew.route[0];
      const remaining = Math.hypot(x - crew.x, y - crew.y);
      if (remaining <= available * 2) {
        crew.x = x; crew.y = y; crew.route.shift(); available -= remaining / 2;
      } else {
        crew.x += (x - crew.x) * available * 2 / remaining;
        crew.y += (y - crew.y) * available * 2 / remaining;
        available = 0;
      }
    }
    if (crew.route.length) continue;
    const system = classicSystem(ship, roomAt(ship, crew.x, crew.y)?.system);
    if (system) {
      system.health = Math.min(system.healthMax, system.health + available * .7);
      system.hacked = Math.max(0, system.hacked - available * .7);
    }
    if (ship.classicProperties?.autoRepair && (!system || system.health >= system.healthMax)) {
      const damaged = (ship.classicRooms ?? []).filter(room => {
        const candidate = classicSystem(ship, room.system);
        return candidate && candidate.health < candidate.healthMax;
      }).sort((a, b) => classicSystem(ship, a.system).health - classicSystem(ship, b.system).health);
      if (damaged.length) assignCrew(ship, crew, damaged.flatMap(tiles));
    }
  }
}
