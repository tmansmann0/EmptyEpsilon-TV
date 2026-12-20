import { bandOf, inSensorRange, stations } from './stations.js';
import {
  RANGES, POWER_BUDGET, SYSTEMS, finite, inRange, distance, normalizeHeading,
  success, failure, efficiency, plain, string, updateShieldStrain,
} from './rules.js';

function selectObject(engine, id) {
  return typeof id === 'string' && id !== 'player' ? engine.getObject(id) : null;
}

function changeCourse(engine, action) {
  if (!finite(action.heading)) return failure('Enter a valid heading.');
  const player = engine.state.player;
  player.course = normalizeHeading(action.heading);
  player.destination = null;
  return success();
}

function changeThrottle(engine, action) {
  if (!inRange(action.value, -100, 100)) return failure('Throttle must be between -100 and 100.');
  const player = engine.state.player;
  player.throttle = action.value;
  player.destination = null;
  return success();
}

function changeWarp(engine, action) {
  if (typeof action.enabled !== 'boolean') return failure('Select whether warp is enabled.');
  const player = engine.state.player;
  if (action.enabled && (player.energy < 10 || efficiency(player.systems.engines) < 0.15)) {
    return failure('Warp requires engine power and at least 10% energy.');
  }
  player.warp = action.enabled;
  return success();
}

function navigate(engine, action) {
  const object = selectObject(engine, action.id) ?? engine.state.waypoints.find(w => w.id === action.id);
  if (!object) return failure('Select a valid navigation destination.');
  const player = engine.state.player;
  player.destination = object.id;
  return success();
}

function target(engine, action) {
  if (action.id === null) {
    engine.state.target = null;
    return success();
  }
  const object = selectObject(engine, action.id);
  if (!object) return failure('Select a valid tactical target.');
  engine.state.target = object.id;
  return success();
}

function fire(engine, action) {
  if (!['beam', 'torpedo'].includes(action.weapon)) return failure('Select a valid weapon.');
  const player = engine.state.player;
  const object = selectObject(engine, engine.state.target);
  if (!object) return failure('Select a target before firing.');
  if (object.kind === 'planet') return failure('This target is too large for ship weapons.');
  if (distance(player, object) > RANGES[action.weapon]) return failure('Target is out of weapon range.');
  const performance = efficiency(player.systems.weapons);
  if (performance < 0.1) return failure('Weapons are offline. Check engineering.');
  if (player.heat >= 95) return failure('Weapons are too hot. Allow systems to cool.');

  const beam = action.weapon === 'beam';
  const cooldown = beam ? 'beamCooldown' : 'torpedoCooldown';
  const energyCost = beam ? 5 : 3;
  if (player[cooldown] > 0.001) return failure('Weapon is recharging.');
  if (player.energy < energyCost) return failure('Insufficient energy to fire.');
  if (!beam && player.loadTime > 0) return failure('Tube loading.');
  if (!beam && player.torpedoes <= 0) return failure('No torpedoes remaining.');

  player[cooldown] = (beam ? 1.25 : 5) / Math.max(0.35, performance);
  player.energy -= energyCost;
  player.heat = Math.min(100, player.heat + (beam ? 6 : 4) * Math.max(1, performance));
  if (!beam) player.torpedoes--;
  player.systems.weapons.heat = Math.min(100, player.systems.weapons.heat + (beam ? 6 : 4));
  if (!beam && player.ammo === 'heavy') player.torpedoCooldown *= 1.8;
  const base = beam ? 19 : { heavy: 64, emp: 75, homing: 43 }[player.ammo];
  let damage = base * Math.max(0.3, Math.min(1.65, performance));
  if (beam && object.shields > 0 && player.beamFrequency === object.shieldFrequency) damage *= 1.3;
  if (beam && player.subsystem !== 'hull' && object.kind === 'ship' && object.shields <= 0) {
    const npc = engine.npcs.get(object.id);
    if (player.subsystem === 'weapons') npc.cooldown = Math.max(9, npc.cooldown);
    else npc.crippledUntil = engine.state.time + 10;
    damage *= .45;
    engine.log(object.name + ' ' + player.subsystem + ' disrupted.');
  }
  engine.launch('player', object.id, action.weapon, damage);
  return success();
}

function shields(engine, action) {
  if (typeof action.enabled !== 'boolean') return failure('Select whether shields are enabled.');
  const player = engine.state.player;
  if (action.enabled && (efficiency(player.systems.shields) < 0.1 || player.energy < 2)) {
    return failure('Shields are offline. Check engineering.');
  }
  if (player.shieldsUp !== action.enabled) player.shieldChangedAt = engine.state.time;
  player.shieldsUp = action.enabled;
  updateShieldStrain(engine);
  return success();
}

function changePower(engine, action) {
  if (!SYSTEMS.includes(action.system)) return failure('Select a valid ship system.');
  if (!inRange(action.value, 0, 200)) return failure('Power must be between 0 and 200%.');
  const systems = engine.state.player.systems;
  const otherPower = SYSTEMS.filter(system => system !== action.system)
    .reduce((sum, system) => sum + systems[system].power, 0);
  if (otherPower + action.value > POWER_BUDGET + 1e-8) {
    return failure('Insufficient available power. Reduce power to another system.');
  }
  systems[action.system].power = action.value;
  if (action.system === 'shields') updateShieldStrain(engine);
  return success();
}

function repair(engine, action) {
  const player = engine.state.player;
  if (action.system === null) {
    player.repairing = null;
    return success();
  }
  if (!SYSTEMS.includes(action.system)) return failure('Select a valid ship system.');
  if (player.systems[action.system].health >= 100) return failure('This system is already at full health.');
  player.repairing = action.system;
  return success();
}

function startScan(engine, action) {
  const object = selectObject(engine, action.id);
  if (!object) return failure('Select a valid scan target.');
  if (object.scanned) return failure('This object has already been scanned.');
  const player = engine.state.player;
  if (!inSensorRange(engine.state, object)) return failure('Object is outside scan range.');
  if (efficiency(player.systems.sensors) < 0.1) return failure('Sensors are offline. Check engineering.');
  if (engine.state.scan?.id === object.id) return failure('Scan is already in progress.');
  engine.state.scan = { id: object.id, progress: 0, band: bandOf(object.id, 1) };
  return success();
}

function hail(engine, action) {
  const object = selectObject(engine, action.id);
  if (!object) return failure('Select a valid comms contact.');
  if (object.kind === 'asteroid' || object.kind === 'planet') return failure('No communications channel detected.');
  if (engine.distance(object.id) > RANGES.hail) return failure('Contact is outside communications range.');
  if (engine.state.hail?.id === object.id) {
    engine.state.hail.ringing = false;
    return success();
  }
  engine.setHail(object.id, {
    generic: true,
    lines: [{ speaker: object.npc?.name ?? object.name, text: object.greeting ?? 'We receive you. What is your intention?' }],
    options: [{ id: 'identity', label: 'Identify yourself' }, { id: 'status', label: 'Request your status' }],
  });
  engine.scenario.onHail?.(engine, object.id);
  return success();
}

function reply(engine, action) {
  const hailState = engine.state.hail;
  if (!hailState) return failure('Open a communications channel first.');
  const option = hailState.options.find(option => option.id === action.id);
  if (!option) return failure('That response is no longer available.');
  hailState.ringing = false;
  engine.addLine(hailState.id, engine.state.player.name, option.label);
  return success();
}

const handlers = {
  captain: {
    alert: (engine, action) => {
      if (!['green', 'yellow', 'red'].includes(action.level)) return failure('Select a valid alert level.');
      if (engine.state.alert !== action.level) engine.state.alertSince = engine.state.time;
      engine.state.alert = action.level;
      engine.log(`Bridge set ${action.level} alert.`);
      return success();
    },
    view: (engine, action) => {
      if (!['front', 'rear', 'tactical'].includes(action.view)) return failure('Select a valid display view.');
      engine.state.view = action.view;
      return success();
    },
    choose: (engine, action) => {
      const option = engine.state.choices.find(option => option.id === action.id);
      if (!option) return failure('This decision is no longer available.');
      engine.log(`Captain decided: ${option.label}.`);
      return success();
    },
  },
  helm: { course: changeCourse, throttle: changeThrottle, warp: changeWarp, navigate },
  weapons: { target, fire, shields },
  engineering: { power: changePower, repair },
  science: { scan: startScan },
  comms: {
    hail, reply,
    screen: (engine, action) => {
      if (!engine.state.hail) return failure('No active communications channel.');
      if (typeof action.enabled !== 'boolean') return failure('Select whether the channel is on screen.');
      engine.state.hail.ringing = false;
      engine.state.hail.onScreen = action.enabled;
      return success();
    },
    hangup: engine => {
      if (!engine.state.hail) return failure('No active communications channel.');
      engine.closeHail();
      return success();
    },
  },
};

for (const [role, actions] of Object.entries(stations)) Object.assign(handlers[role], actions);
handlers.comms.alert = handlers.captain.alert;

export function performCrewAction(engine, role, action) {
  if (!string(role) || !Object.hasOwn(handlers, role)) return failure('Select a valid crew role.');
  if (!plain(action) || typeof action.type !== 'string') return failure('Invalid action.');
  if (!Object.hasOwn(handlers[role], action.type)) return failure('This station cannot perform that action.');
  if (role === 'helm' && engine.state.player.docked && action.type !== 'undock') return failure('Undock before moving.');
  return handlers[role][action.type](engine, action);
}
