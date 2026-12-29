import { screenAllowed } from '../../client/classic-rules.js';
import { classicConsolePanels, missionConsole } from '../../client/classic-roles.js';
import { maxChartZoom, radarView, screenNames, deckAvailable, deckViews } from '../../client/main-screen.js';
import { acceptClassicChat, callPlayer, sendClassicChat } from './classic-comms.js';
import { classicBridge, classicMultiCrew } from './classic-crews.js';
import { isGMOffer, validOffer } from './hail-actors.js';
import { classicWeaponAction, isClassicWeaponAction } from './classic-weapons.js';
import { bandOf, inSensorRange, stations } from './stations.js';
import { classicPower, classicRepair } from './classic-systems.js';
import { classicVisible, startClassicScan } from './classic-science.js';
import { driveBlockReason, setClassicCourse } from './classic-flight.js';
import { activateClassicSelfDestruct, cancelClassicSelfDestruct, confirmClassicSelfDestruct } from './classic-selfdestruct.js';
import { applyStylePatch, validStylePatch } from './combat-style.js';
import {
  RANGES, POWER_BUDGET, SYSTEMS, finite, inRange, distance, normalizeHeading,
  success, failure, efficiency, plain, string, updateShieldStrain,
} from './rules.js';

function selectObject(engine, id, player) {
  const object = typeof id === 'string' && id !== player.id ? engine.getObject(id) : null;
  if (!object || object.classicDestroyed || classicMultiCrew(engine) && !classicVisible(engine, object, player)) return null;
  return object;
}

function changeCourse(engine, action, { player, bridge }) {
  if (!finite(action.heading)) return failure('Enter a valid heading.');
  if (engine.state.classic) setClassicCourse(player,action.heading);
  else player.course = normalizeHeading(action.heading);
  player.destination = null;
  return success();
}

function changeThrottle(engine, action, { player, bridge }) {
  if (!inRange(action.value, -100, 100)) return failure('Throttle must be between -100 and 100.');
  player.throttle = action.value;
  player.destination = null;
  return success();
}

function changeWarp(engine, action, { player, bridge }) {
  if (typeof action.enabled !== 'boolean') return failure('Select whether warp is enabled.');
  const maxLevel = player.warpMaxLevel ?? 4;
  const level = action.level ?? (player.warpRequest || 1);
  const reason = action.enabled && driveBlockReason(engine, player, 'warp');
  if (reason) return failure(reason + '.');
  if (action.enabled && (!Number.isInteger(level) || level < 1 || level > maxLevel))
    return failure('Select a supported warp level.');
  player.warp = action.enabled;
  player.warpRequest = action.enabled ? level : 0;
  return success();
}

function changeDeckLift(engine, action, { player }) {
  if (!player.apronFlight) return failure('Approach an open flight deck first.');
  if (![-1, 0, 1].includes(action.value)) return failure('Select climb, hold or descend.');
  player.apronFlight.lift = action.value;
  return success();
}

function navigate(engine, action, { player, bridge }) {
  if (player.apronFlight) return failure('Fly clear of the bay before engaging navigation.');
  const object = selectObject(engine, action.id, player) ?? bridge.waypoints.find(w => w.id === action.id);
  if (!object) return failure('Select a valid navigation destination.');
  if (engine.state.classic) setClassicCourse(player,player.course);
  player.destination = object.id;
  delete player.navigationWarpHold;
  return success();
}

function target(engine, action, { player, bridge }) {
  if (action.id === null) {
    bridge.target = null;
    return success();
  }
  const object = selectObject(engine, action.id, player);
  if (!object) return failure('Select a valid tactical target.');
  bridge.target = object.id;
  return success();
}

function fire(engine, action, { player, bridge }) {
  if (!['beam', 'torpedo'].includes(action.weapon)) return failure('Select a valid weapon.');
  const object = selectObject(engine, bridge.target, player);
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
  engine.launch(player.id, object.id, action.weapon, damage);
  return success();
}

function shields(engine, action, { player, bridge }) {
  if (typeof action.enabled !== 'boolean') return failure('Select whether shields are enabled.');
  if (action.enabled && (efficiency(player.systems.shields) < 0.1 || player.energy < 2)) {
    return failure('Shields are offline. Check engineering.');
  }
  if (player.shieldsUp !== action.enabled) player.shieldChangedAt = engine.state.time;
  player.shieldsUp = action.enabled;
  updateShieldStrain(engine);
  return success();
}

function changePower(engine, action, { player, bridge }) {
  if (engine.scenario.legacy) return classicPower(player, action);
  if (!SYSTEMS.includes(action.system)) return failure('Select a valid ship system.');
  if (!inRange(action.value, 0, 200)) return failure('Power must be between 0 and 200%.');
  const systems = player.systems;
  const otherPower = SYSTEMS.filter(system => system !== action.system)
    .reduce((sum, system) => sum + systems[system].power, 0);
  if (otherPower + action.value > POWER_BUDGET + 1e-8) {
    return failure('Insufficient available power. Reduce power to another system.');
  }
  systems[action.system].power = action.value;
  if (action.system === 'shields') updateShieldStrain(engine);
  return success();
}

function repair(engine, action, { player, bridge }) {
  if (engine.scenario.legacy) return classicRepair(player, action);
  if (action.system === null) {
    player.repairing = null;
    return success();
  }
  if (!SYSTEMS.includes(action.system)) return failure('Select a valid ship system.');
  if (player.systems[action.system].health >= 100) return failure('This system is already at full health.');
  player.repairing = action.system;
  return success();
}

function startScan(engine, action, { player, bridge }) {
  if (engine.scenario.legacy) return startClassicScan(engine, {...action,ship:player});
  const object = selectObject(engine, action.id, player);
  if (!object) return failure('Select a valid scan target.');
  if (object.scanned) return failure('This object has already been scanned.');
  if (!inSensorRange(engine.state, object)) return failure('Object is outside scan range.');
  if (efficiency(player.systems.sensors) < 0.1) return failure('Sensors are offline. Check engineering.');
  if (bridge.scan?.id === object.id) return failure('Scan is already in progress.');
  bridge.scan = { id: object.id, progress: 0, band: bandOf(object.id, 1) };
  return success();
}

function hail(engine, action, { player, bridge }) {
  if (bridge.hail && bridge.hail.id === action.id) {
    if (bridge.hail.classicChat) return acceptClassicChat(engine,player,bridge.hail);
    engine.answerHail(player);
    return success();
  }
  if (bridge.hail?.classicChat) return failure('End the current hail before calling another ship.');
  const knownStation = bridge.knownStations?.includes(action.id) ? engine.getObject(action.id) : null;
  const object = selectObject(engine, action.id, player) ?? (knownStation?.kind === 'station' && !knownStation.classicDestroyed ? knownStation : null);
  if (!object) return failure('Select a valid comms contact.');
  if (engine.state.classicMulticrew && object.classicType === 'PlayerSpaceship') return callPlayer(engine, player, object);
  if (object.kind === 'asteroid' || object.kind === 'planet') return failure('No communications channel detected.');
  if (!engine.state.classic && distance(player, object) > RANGES.hail) return failure('Contact is outside communications range.');
  if (engine.state.classicRules?.interceptAllComms) {
    const channel=engine.setHail(object.id,{name:object.name},player);
    channel.classicChat='gm';
    engine.log('Opened comms with '+object.name+'.',player);
    return success();
  }
  const fallback = engine.setHail(object.id, {
    generic: true,
    lines: [{ speaker: object.npc?.name ?? object.name, text: object.greeting ?? 'We receive you. What is your intention?' }],
    options: [{ id: 'identity', label: 'Identify yourself' }, { id: 'status', label: 'Request your status' }],
  }, player);
  engine.scenario.onHail?.(engine, object.id, player.id);
  // A scenario can replace the generic greeting before anyone sees it.
  if (bridge.hail === fallback) engine.logHailLines(player,fallback,fallback.lines);
  return success();
}

function reply(engine, action, { player, bridge }) {
  const hailState = bridge.hail;
  if (!hailState) return failure('Open a communications channel first.');
  const option = hailState.options.find(option => option.id === action.id);
  if (!option || (isGMOffer(action.id) && !validOffer(engine,player,hailState,action.id))) return failure('That response is no longer available.');
  delete hailState.suggested;
  delete hailState.inquiry;
  engine.answerHail(player);
  const prior=hailState.lines.at(-1)
  if(!hailState.autonomy || prior?.speaker!==player.name ||
     prior.text.toLowerCase().replace(/[.!]+$/,'')!==option.label.toLowerCase().replace(/[.!]+$/,''))
    engine.addLine(hailState.id, player.name, option.label, player);
  return success();
}

const handlers = {
  captain: {
    combatStyle: (engine,action,{player}) => {
      if (player.classicDestroyed || player.hull <= 0) return failure('Select a live player ship.');
      if (!validStylePatch(action)) return failure('Select a valid shield or explosion effect.');
      applyStylePatch(player,action);
      return success();
    },
    alert: (engine, action, {player,bridge}) => {
      if (!['green', 'yellow', 'red'].includes(action.level)) return failure('Select a valid alert level.');
      if (bridge.alert !== action.level) bridge.alertSince = engine.state.time;
      bridge.alert = action.level;
      engine.log(`Bridge set ${action.level} alert.`, player);
      return success();
    },
    view: (engine, action, {bridge,player}) => {
      const {camera,view} = action;
      if (camera !== undefined && camera !== 'bridge' && camera !== 'chase') return failure('Select a valid flight camera.');
      if (view !== undefined || camera === undefined) {
        if (typeof view !== 'string' || !Object.hasOwn(screenNames,view)) return failure('Select a valid display view.');
        if (deckViews.includes(view) && !deckAvailable(player,view)) return failure('Dock in a hangar to access that camera.');
        if (!screenAllowed(engine.state,view)) return failure('The host disabled this display view.');
      }
      // Selecting a perspective means returning to space. Preserve any
      // current exterior bearing, including a live target lock.
      if (camera !== undefined) bridge.camera = camera;
      bridge.view = view ?? (radarView(bridge.view) || deckViews.includes(bridge.view) ? 'front' : bridge.view);
      return success();
    },
    chartZoom: (engine, {view,zoom}, {bridge}) => {
      // A late pinch packet must never switch the main screen back to a chart.
      if (!radarView(view) || view !== bridge.view || !screenAllowed(engine.state,view))
        return failure('Select an available radar on the main screen.');
      if (!inRange(zoom,1,maxChartZoom)) return failure('Invalid radar zoom.');
      bridge.chartZoom = {...bridge.chartZoom, [view]:zoom};
      return success();
    },
    choose: (engine, action, {player,bridge}) => {
      const option = bridge.choices.find(option => option.id === action.id);
      if (!option) return failure('This decision is no longer available.');
      engine.log(`Captain decided: ${option.label}.`, player);
      return success();
    },
  },
  helm: { course: changeCourse, throttle: changeThrottle, deckLift: changeDeckLift, warp: changeWarp, navigate },
  weapons: { target, fire, shields },
  engineering: { power: changePower, repair },
  science: { scan: startScan },
  comms: {
    hail, reply, classicSend:sendClassicChat,
    screen: (engine, action, {player,bridge}) => {
      if (!bridge.hail) return failure('No active communications channel.');
      if (typeof action.enabled !== 'boolean') return failure('Select whether the channel is on screen.');
      if (action.enabled && bridge.hail.classicChat) return failure('This chat stays on Comms.');
      if (action.enabled && !engine.prepareHailVideo(bridge.hail))
        return failure('This channel has no video feed.');
      if (bridge.hail.classicChat) {
        const result = acceptClassicChat(engine,player,bridge.hail);
        if (!result.ok) return result;
      }
      engine.answerHail(player);
      bridge.hail.onScreen = action.enabled;
      return success();
    },
    hangup: (engine, action, {player,bridge}) => {
      if (!bridge.hail) return failure('No active communications channel.');
      engine.closeHail(player);
      return success();
    },
  },
};

for (const [role, actions] of Object.entries(stations)) Object.assign(handlers[role], actions);
handlers.comms.alert = handlers.captain.alert;
handlers.engineering.selfDestructActivate = (engine,action,{player}) => engine.scenario.legacy && activateClassicSelfDestruct(engine, player) ? success() : failure('Self-destruct is unavailable.');
handlers.engineering.selfDestructCancel = (engine,action,{player}) => engine.scenario.legacy && cancelClassicSelfDestruct(player) ? success() : failure('Self-destruct cannot be canceled.');
for (const role of Object.keys(handlers)) handlers[role].selfDestructConfirm = (engine, action, {player}) =>
  engine.scenario.legacy && confirmClassicSelfDestruct(player, action.index, action.code, role) ? success() : failure('Incorrect authorization code or station.');

export function performCrewAction(engine, role, action, player = engine.state.player, position) {
  if (!string(role) || !Object.hasOwn(handlers, role)) return failure('Select a valid crew role.');
  if (!plain(action) || typeof action.type !== 'string') return failure('Invalid action.');
  const bridge = classicBridge(engine, player);
  const classic=engine.state.classic;
  if (classic && missionConsole(player,role,position)==='engineering+' &&
      (action.type==='shields' || action.type==='frequency' && action.system==='shield'))
    return classicWeaponAction(engine,action,player,bridge);
  const panels=classic?classicConsolePanels(player,role,position):[role];
  if (action.type==='classicTrack' && engine.state.classic) {
    const panel=action.panel??(panels.includes(role)?role:panels[0]);
    if(!panels.includes(panel))return failure('This console cannot use that radar.');
    const object=selectObject(engine,action.id,player);
    if(!object || object.internalDocked || !classicVisible(engine,object,player)) return failure('Radar contact lost.');
    bridge.classicTracks??={};
    bridge.classicTracks[panel]=object.id;
    return success();
  }
  const ordered=panels.includes(role)?[role,...panels.filter(panel=>panel!==role)]:panels;
  const panel=ordered.find(panel=>Object.hasOwn(handlers[panel],action.type) ||
    classic && panel==='weapons' && isClassicWeaponAction(action.type));
  if (!panel) return failure('This station cannot perform that action.');
  if (panel==='weapons' && classic && isClassicWeaponAction(action.type))
    return classicWeaponAction(engine,action,player,bridge);
  if (panel === 'helm' && (player.docked || player.docking) && !['undock', 'selfDestructConfirm'].includes(action.type)) return failure('Undock before moving.');
  return handlers[panel][action.type](engine, action, {player,bridge});
}
