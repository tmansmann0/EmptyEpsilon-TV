import { estimateMusicThreat } from '../client/threat-music.js';
import { hasHailVideo } from '../client/main-screen.js';
import { qwenCaller } from './sim/qwen-cast.js';
import { canCastCaller, castCaller } from './cast.js';
import { styleHail, rememberHail } from './sim/hail-actors.js';
import { endClassicChat, tickClassicRadio } from './sim/classic-comms.js';
import { missionControls } from '../client/classic-roles.js';
import { classicWeaponFields, tickClassicProjectiles, tickClassicWeapons } from './sim/classic-weapons.js';
import { applyClassicDamage, destroyedReputation } from './sim/classic-damage.js';
import { recordShipLoss, updateLoss } from './sim/ship-loss.js';
import { flightState } from './sim/observations.js';
import { appendShipLog, newHailLines, shipLogPage, trimLogSnapshot } from './sim/ship-log.js';
import { markHull, mendHull, standardGlassRepair } from '../client/damage-zones.js';
import { leaveGlassService } from './sim/glaziers.js';
import { listenerCue } from '../client/acting.js';
import { auxTick, bandOf, stationFields } from './sim/stations.js';
import { performCrewAction } from './sim/actions.js';
import { tickPlayer, tickScan, tickNPCs } from './sim/flight.js';
import { captureFlight, resolveFlight, tickClassicMines } from './sim/collisions.js';
import { driveBlockReason, tickClassicCombat, tickClassicJumps, tickClassicMovement, tickGravity, warpJammed } from './sim/classic-flight.js';
import { tickClassicEnergy, tickClassicSystems } from './sim/classic-systems.js';
import { tickClassicHack, tickClassicProbes } from './sim/classic-science.js';
import { tickClassicSelfDestruct } from './sim/classic-selfdestruct.js';
import { classicAllowedRoles, classicBridge, classicLog, classicMultiCrew, classicPlayerShips, classicRoleAllowed, enableClassicCrews, primaryClassicShip, reconcileClassicCrews, rememberClassicObserver, selectClassicCrewRole, selectClassicCrewShip, selectClassicPrimaryShip, setClassicCrews, transferClassicCrew } from './sim/classic-crews.js';
import { explosionStyleFor, shieldStyleFor } from '../client/combat-styles.js';
import {
  RANGES, POWER_BUDGET, SYSTEMS, RELATIONS, ORDERS, KINDS, MODELS, clamp,
  distance, finite, inRange, plain, string, objectId, success, failure, normalizeHeading, updateShieldStrain,
} from './sim/rules.js';

const MAX_OBJECTS = 128;
const MAX_HISTORY = 500;
const MAX_EVENTS = 90;
const EVENT_LIFETIME = 5;
const MAX_LINES = 50;

const ACTION_FIELDS = {
  ...stationFields, ...classicWeaponFields,
  classicCustom: ['id'], classicSend: ['text'], classicTrack:['id','panel'],
  alert: ['level'], view: ['view','camera'], chartZoom: ['view','zoom'], choose: ['id'], course: ['heading'], throttle: ['value'], deckLift: ['value'],
  warp: ['enabled', 'level'], navigate: ['id'], target: ['id'], fire: ['weapon'], shields: ['enabled'],
  combatStyle: ['shieldStyle', 'explosionStyle'],
  power: ['system', 'value'], repair: ['system', 'crew'], scan: ['id', 'source'], hail: ['id'],
  reply: ['id'], screen: ['enabled'], hangup: [],
};

function cleanCrewAction(action) {
  if (!plain(action) || typeof action.type !== 'string' || !Object.hasOwn(ACTION_FIELDS, action.type)) return null;
  const clean = { type: action.type };
  for (const key of ACTION_FIELDS[action.type]) {
    if (Object.hasOwn(action, key)) clean[key] = action[key];
  }
  return clean;
}

function playerDefaults() {
  return {
    id: 'player',
    name: 'USS Epsilon', faction: 'Human Navy',
    x: 0, y: 0, heading: 0, course: 0, speed: 0, throttle: 0, warp: false,
    hull: 100, shields: 100, shieldsUp: false, energy: 100, heat: 0,
    torpedoes: 10, beamCooldown: 0, torpedoCooldown: 0, repairing: null, destination: null,
    probes: 4, maneuver: 100, docked: null, ammo: 'homing', loadTime: 0,
    beamFrequency: 1, shieldFrequency: 1, sensorBand: 1, subsystem: 'hull',
    systems: Object.fromEntries(SYSTEMS.map(system => [system, { power: 100, health: 100, coolant: 5, heat: 0 }])),
  };
}

function endpoint(id, object) {
  return { id, x: object?.x ?? 0, y: object?.y ?? 0 };
}

export class Engine {
  constructor(scenario, { restoring = false, crew, multiCrew = false, autoCast = false } = {}) {
    this.scenario = scenario ?? {};
    // A Lua init() can answer a hail and request video before the first tick.
    this.autoCast = autoCast;
    this.story = {};
    this.history = [];
    this.npcs = new Map();
    this.projectiles = [];
    this.impactListeners = new Set();
    this.eventId = 0;
    this.hailId = 0;
    this.markId = 0;
    this.lastPlayerHit = -Infinity;
    this.state = {
      time: 0, classic: Boolean(this.scenario.legacy), phase: 'Departure', objective: '', guidance: {}, outcome: null, alert: 'green', view: 'front',
      player: playerDefaults(), objects: [], target: null, scan: null, hail: null, choices: [],
      probes: [], waypoints: [], coolantBudget: 20,
      log: [], events: [], damageZones: {}, ranges: { ...RANGES }, powerBudget: POWER_BUDGET,
    };
    if (this.scenario.classicRules) {
      const rules = this.state.classicRules = {...this.scenario.classicRules};
      this.state.classicFrequencies = rules.frequencies;
      this.state.classicSystemDamage = this.state.player.classicSystemDamage = rules.systemDamage;
    }
    this.state.player.glassRepair = finite(this.scenario.glassRepair) ? clamp(this.scenario.glassRepair, 0, 1) : standardGlassRepair;
    if (this.scenario.playerFaction) this.state.player.faction = this.scenario.playerFaction;
    if (crew && this.state.classic) this.state.classicCrew = [...crew];
    if (multiCrew && this.state.classic) enableClassicCrews(this, Array.isArray(crew) ? crew.filter(seat => typeof seat === 'object') : []);
    if (!restoring) this.scenario.setup?.(this);
    reconcileClassicCrews(this);
  }

  // Scenarios and ship agents use the complete objects. Client snapshots omit
  // instructions, hidden behavior and scan results until they are discovered.
  snapshot(shipId,stationOnly=false,display=false) {
    const state = structuredClone(this.state.classic ? flightState(this,shipId,stationOnly,display) : this.state);
    // Estimate before fog-of-war and compact replication discard weapon data.
    // No additional contact locations or faction tables leave the simulation.
    if (!stationOnly) state.musicThreat = estimateMusicThreat(this.state, {
      projectiles:this.projectiles,
      relation:(ship,other)=>this.scenario.factionRelation?.(ship.faction,other.faction,this) ?? other.relation,
    });
    const p = state.player;
    if (!state.classicWaiting && !p.classicDestroyed) {
      const jammed = warpJammed(this, p);
      const warp = driveBlockReason(this, p, 'warp', jammed);
      if (warp) p.classicWarpReason = warp;
      if (p.classicJumpDrive) {
        const jump = driveBlockReason(this, p, 'jump', jammed);
        if (jump) p.classicJumpReason = jump;
      }
    }
    trimLogSnapshot(state);
    if (state.scan) delete state.scan.secrets;
    if (state.hack) delete state.hack.bombs;
    state.objects = state.objects.map(object => {
      delete object.agent;
      delete object.greeting;
      delete object.portrait;
      delete object.npc;
      // Older scripted mission saves predate the NPC activation flag.
      if (!state.classic && object.shieldsUp===undefined && (object.shields>0 || this.npcs.get(object.id)?.maxShields>0)) object.shieldsUp=true;
      if (!object.scanned) {
        if (!display || object.classicType!=='CpuShip') object.description = 'Unscanned contact.';
        delete object.beamFrequency;
        delete object.shieldFrequency;
      }
      return object;
    });
    if (state.hail) {
      const experimental=qwenCaller(this,state.hail);
      if (experimental) {
        state.hail.npc=structuredClone(experimental.npc);
        state.hail.qwen=true;
      }
      const video = hasHailVideo(state.hail,this.state.classicRules);
      state.hail.canScreen = video || canCastCaller(this,state.hail);
      if (!video) state.hail.onScreen = false;
      delete state.hail.automatic;
      delete state.hail.generic;
      delete state.hail.actorRevision;
      delete state.hail.actorLine;
      delete state.hail.inquiry;
      delete state.hail.questionAsked;
      delete state.hail.classicIncomingText;
      if (!state.hail.onScreen) {
        delete state.hail.portrait;
        delete state.hail.npc;
        delete state.hail.delivery;
      } else if (state.hail.npc) {
        delete state.hail.npc.persona;
        delete state.hail.npc.goal;
        delete state.hail.npc.greeting;
      }
      if (state.hail.ringing) {
        state.hail.lines = [];
        state.hail.options = [];
      }
    }
    return state;
  }

  context() {
    return structuredClone({
      scenario: { id: this.scenario.id, title: this.scenario.title },
      game: this.state,
      story: this.story,
      history: this.history.slice(-180),
    });
  }

  record(type, data = {}) {
    const event = { time: this.state.time, type, ...structuredClone(data) };
    this.history.push(event);
    this.onRecord?.(event);
    if (this.history.length > MAX_HISTORY) this.history.splice(0, this.history.length - MAX_HISTORY);
  }

  log(text, shipId) {
    if (classicMultiCrew(this) && shipId != null) {
      const ship = typeof shipId === 'string' ? this.getObject(shipId) : shipId;
      if (ship) classicLog(this, ship, text);
      return;
    }
    if (!string(text, 4000)) return;
    const world=classicMultiCrew(this) && this.state.player.classicStationState;
    appendShipLog(this,this.state,world?'@world':this.state.player.id,text);
    this.record('log', { text: text.trim() });
  }

  // A global Lua bulletin belongs in each active ship's own history. A
  // regular log entry, such as a distant NPC death, is not a broadcast.
  announce(text) {
    const ships=classicMultiCrew(this) && classicPlayerShips(this);
    if (!ships?.length) return this.log(text);
    for (const ship of ships) this.log(text,ship);
  }

  // The caller supplies the authenticated seat, never a requested ship ID.
  readShipLog(request, seatId) {
    const ship = classicMultiCrew(this) && seatId != null
      ? this.getObject(this.classicCrewShip(seatId)) : primaryClassicShip(this);
    if (!ship) return null;
    return shipLogPage(this,classicBridge(this,ship),ship.id,request);
  }

  transmission(ship, speaker, text, source, channel = speaker, direction = 'in') {
    if (!ship) return;
    return appendShipLog(this,classicBridge(this,ship),ship.id,text,{speaker,channel,direction,source});
  }

  logHailLines(ship, hail, lines) {
    for (const line of lines) this.transmission(ship,line.speaker,line.text,'script',hail.name,
      line.speaker === ship.name ? 'out' : 'in');
  }

  answerHail(ship) {
    const hail = classicBridge(this,ship).hail;
    if (!hail?.ringing) return;
    hail.ringing = false;
    // Lua sendCommsMessage also delivers a written copy immediately.
    if (!hail.classicIncomingText) this.logHailLines(ship,hail,hail.lines);
  }

  setPhase(title, objective, guidance = {}) {
    this.state.phase = title;
    this.state.objective = objective;
    this.state.guidance = { ...guidance };
    this.record('phase', { title, objective });
    this.announce(title);
  }

  setOutcome(outcome) {
    if (this.state.outcome) return;
    this.beforeHailEnd?.(this.state.hail);
    this.state.outcome = { title: outcome.title, text: outcome.text, success: Boolean(outcome.success) };
    for (const ship of classicMultiCrew(this) ? classicPlayerShips(this,{destroyed:true}) : [this.state.player]) {
      ship.throttle = 0;
      ship.speed = 0;
      ship.destination = null;
      ship.warp = false;
      classicBridge(this,ship).choices = [];
      this.closeHail(ship);
    }
    this.record('outcome', this.state.outcome);
    this.announce(outcome.title);
  }

  addObject(specification) {
    if (!plain(specification) || !objectId(specification.id) || specification.id === 'player') {
      throw new Error('A space object must have a valid, unique ID.');
    }
    if (this.getObject(specification.id)) throw new Error(`Duplicate object ID: ${specification.id}`);
    if (this.state.objects.length >= (this.state.classic ? 8192 : MAX_OBJECTS)) throw new Error('The space sector is full.');
    if (!finite(specification.x) || !finite(specification.y)) throw new Error('Object position must be finite.');
    const object = {
      name: specification.id,
      kind: 'ship',
      model: 'patrol',
      faction: 'Independent',
      relation: 'neutral',
      heading: 180,
      hull: 100,
      shields: 0,
      scanned: false,
      beamFrequency: bandOf(specification.id), shieldFrequency: bandOf(specification.id, 2),
      description: 'Unidentified contact.',
      ...structuredClone(specification),
    };
    if (this.state.classicRules && object.kind==='ship') object.classicSystemDamage = this.state.classicRules.systemDamage;
    object.heading = normalizeHeading(object.heading);
    object.hull = clamp(object.hull);
    object.shields = clamp(object.shields);
    if (!this.state.classic && object.shields > 0 && object.shieldsUp === undefined) object.shieldsUp = true;
    this.state.objects.push(object);
    if (this.state.classic && this.objectIndexState === this.state.objects) {
      this.objectIndex.set(object.id, object);
      this.objectIndexSize = this.state.objects.length;
    }
    this.npcs.set(object.id, { cooldown: 1.5, lastHit: -Infinity, maxShields: object.shields });
    this.record('spawn', { id: object.id, name: object.name, faction: object.faction });
    return object;
  }

  spawn(specification) {
    return this.addObject(specification);
  }

  getObject(id) {
    if (id === 'player') return this.state.player;
    if (!this.state.classic) return this.state.objects.find(object => object.id === id);
    // Restoring an authoritative recording can replace the entire contact
    // array. Rebuild the index on that boundary or after an external edit.
    if (this.objectIndexState !== this.state.objects || this.objectIndexSize !== this.state.objects.length) {
      this.objectIndexState = this.state.objects;
      this.objectIndex = new Map(this.state.objects.map(object => [object.id, object]));
      this.objectIndexSize = this.state.objects.length;
    }
    return this.objectIndex.get(id);
  }

  classicPlayerDefaults() {
    return playerDefaults();
  }

  enableClassicCrews(assignments = []) { return enableClassicCrews(this, assignments); }
  setClassicCrews(assignments) { return setClassicCrews(this, assignments); }
  selectClassicCrewShip(seatId, shipId, role) { return selectClassicCrewShip(this, seatId, shipId, role); }
  selectClassicCrewRole(seatId, role, position) { return selectClassicCrewRole(this, seatId, role, position); }
  selectClassicPrimaryShip(shipId) { return selectClassicPrimaryShip(this, shipId); }
  transferClassicCrew(fromId, toId, role = null) { return transferClassicCrew(this, fromId, toId, role); }
  classicCrewSeat(seatId) { return this.state.classicCrews?.find(seat => seat.id === seatId) ?? null; }
  classicCrewShip(seatId) {
    const seat = this.classicCrewSeat(seatId);
    const ship = seat?.shipId && this.getObject(seat.shipId);
    return ship?.classicType==='PlayerSpaceship' && !ship.classicDestroyed && ship.hull>0 && classicRoleAllowed(ship,seat.role) ? ship.id : null;
  }
  primaryClassicShip() { return primaryClassicShip(this); }

  // TV admins can also operate the screen from an assigned station on
  // that bridge. A different ship's Captain retains their own controls.
  onTVBridge(seatId) {
    return !classicMultiCrew(this) || this.classicCrewShip(seatId) === primaryClassicShip(this)?.id;
  }

  useCameraPreference() {
    const primary = primaryClassicShip(this);
    if (primary) delete classicBridge(this,primary).camera;
  }

  transferClassicPlayer(targetId) {
    if (classicMultiCrew(this)) {
      const previous = primaryClassicShip(this);
      return previous ? previous.id === targetId || transferClassicCrew(this, previous.id, targetId) : selectClassicPrimaryShip(this, targetId);
    }
    if (!this.state.classic || targetId === 'player') return false;
    const target = this.getObject(targetId);
    if (!target || target.classicType !== 'PlayerSpaceship' || target.classicDestroyed || target.hull <= 0) return false;
    const allowedRoles = classicAllowedRoles(target);
    if (!allowedRoles.length) return false;
    const old = this.state.player;
    const index = this.state.objects.indexOf(target);
    if (index < 0) return false;
    const stationFields = ['target', 'scan', 'hail', 'waypoints', 'probes', 'alert', 'view', 'camera', 'chartZoom', 'damageZones', 'panelBanks'];
    old.classicStationState = Object.fromEntries(stationFields.map(key => [key, this.state[key]]));
    const incoming = target.classicStationState ?? {
      target: null, scan: null, hail: null, waypoints: [], probes: [], alert: 'green', view: 'front',
    };
    for (const key of stationFields) this.state[key] = incoming[key];
    this.state.damageZones ??= {};
    if (this.state.shipLoss) this.state.shipLoss = updateLoss(this.state.shipLoss, true, this.state.time);
    delete target.classicStationState;
    const runtime = this.npcs.get(targetId);
    this.npcs.set(targetId, { cooldown: 0, lastHit: this.lastPlayerHit, maxShields: 100 });
    this.lastPlayerHit = runtime?.lastHit ?? -Infinity;
    old.id = targetId;
    target.id = 'player';
    this.state.player = target;
    this.state.objects[index] = old;
    if (Array.isArray(this.state.classicCrew)) {
      const fallback = allowedRoles.find(role=>role!=='captain') ?? allowedRoles[0];
      this.state.classicCrew = this.state.classicCrew.map(role=>classicRoleAllowed(target,role)?role:fallback);
    }

    const swap = value => value === 'player' ? targetId : value === targetId ? 'player' : value;
    const swapFields = (object, fields) => {
      if (object) for (const field of fields) if (typeof object[field] === 'string') object[field] = swap(object[field]);
    };
    // Object identities stay stable in Lua, while the physical 'player' slot
    // follows the crew. Repair every live reference across that boundary.
    for (const object of [target, ...this.state.objects]) {
      swapFields(object, ['target','destination','docked','docking','legacyTarget','owner','classicProbeOwner','classicRadarLink','classicMineOwner','classicTarget']);
      swapFields(object.classicOrbit, ['target']);
      if (object.classicStationState) {
        swapFields(object.classicStationState, ['target']);
        swapFields(object.classicStationState.scan, ['id','source']);
        swapFields(object.classicStationState.hail, ['id']);
      }
    }
    swapFields(this.state,['target']);
    swapFields(this.state.scan,['id','source']);
    swapFields(this.state.hail,['id']);
    for (const control of this.state.classicControls ?? []) swapFields(control,['entity']);
    for (const runtime of this.npcs.values()) swapFields(runtime,['combatTarget']);
    for (const projectile of this.projectiles) {
      swapFields(projectile,['fromId','toId','from','to']);
      swapFields(projectile.attacker,['id']);
      swapFields(projectile.origin,['id']);
      swapFields(projectile.origin?.attacker,['id']);
    }
    this.objectIndexState = null; // contact array was replaced in place
    this.record('crewTransfer', { from: old.classicEntityId, to: target.classicEntityId });
    this.log(`Crew transferred to ${target.name}.`);
    return true;
  }

  distance(id, otherId = 'player') {
    const first = this.getObject(id);
    const second = this.getObject(otherId);
    return first && second ? distance(first, second) : Infinity;
  }

  removeObject(id) {
    const object = id === 'player' ? null : this.getObject(id);
    if (!object) return;
    rememberClassicObserver(this,object);
    this.state.objects = this.state.objects.filter(candidate => candidate.id !== id);
    if (this.state.classic) {
      this.objectIndex.delete(id);
      this.objectIndexState = this.state.objects;
      this.objectIndexSize = this.state.objects.length;
    }
    this.npcs.delete(id);
    this.clearReferences(id);
    this.record('remove', { id, name: object.name });
    this.scenario.onRemove?.(this, id, object);
    return object;
  }

  clearReferences(id) {
    for (const player of classicMultiCrew(this) ? classicPlayerShips(this, { destroyed: true }) : [this.state.player]) {
      const bridge = classicBridge(this, player);
      if (bridge.target === id) bridge.target = null;
      if (bridge.scan?.id === id) bridge.scan = null;
      if (bridge.hack?.id === id) bridge.hack = null;
      if (bridge.classicTracks) for (const [role,target] of Object.entries(bridge.classicTracks)) {
        if (target===id) delete bridge.classicTracks[role];
      }
      if (player.classicRadarLink === id) player.classicRadarLink = null;
      if (bridge.hail?.id === id) this.closeHail(player);
      if (player.destination === id) {
        player.destination = null;
        player.throttle = 0;
        player.warp = false;
      }
    }
  }

  prepareHailVideo(hail) {
    return !!qwenCaller(this,hail) || hasHailVideo(hail,this.state.classicRules) || castCaller(this,hail);
  }

  setHail(id, dialogue = {}, shipId) {
    const ship = typeof shipId === 'string' ? this.getObject(shipId) : shipId ?? primaryClassicShip(this);
    const bridge = classicBridge(this, ship);
    const object = this.getObject(id);
    const previous = bridge.hail?.id === id ? bridge.hail : null;
    if (!previous && bridge.hail) this.beforeHailEnd?.(bridge.hail);
    const name = dialogue.name ?? object?.npc?.name ?? object?.name ?? id;
    const ringing = dialogue.ringing ?? previous?.ringing ?? false;
    const portrait = dialogue.portrait ?? object?.portrait ?? previous?.portrait ?? null;
    const keepCaller = previous?.automatic && !portrait && !object?.npc;
    bridge.hail = {
      // Scripted dialogue can replace the channel's contents mid-call. Only
      // changing contacts or hanging up should invalidate the open session.
      session: previous?.session ?? ++this.hailId,
      ...(object?.npc && { npc: object.npc }),
      ...(keepCaller && { npc: previous.npc, automatic:true }),
      ...(previous?.performance && { performance: previous.performance }),
      ...(previous?.impact && { impact: previous.impact }),
      ...(previous?.listening && { listening: previous.listening }),
      ...(previous?.lastCry!=null && { lastCry: previous.lastCry }),
      id, name, portrait,
      voice: dialogue.voice ?? object?.voice ?? previous?.voice ?? null,
      lines: structuredClone(dialogue.lines ?? previous?.lines ?? []).slice(-MAX_LINES),
      options: structuredClone(dialogue.options ?? previous?.options ?? []),
      ringing, onScreen: !ringing && (dialogue.onScreen ?? previous?.onScreen ?? false),
      generic: dialogue.generic === true,
    };
    if (this.story.hailCast) {
      styleHail(this,bridge.hail);
      if (bridge.hail.autonomy && dialogue.lines?.length) {
        bridge.hail.actorLine = true;
        if (!bridge.hail.generic) rememberHail(this,ship,bridge.hail,bridge.hail.lines.at(-1),true);
      }
    }
    if (bridge.hail.onScreen && !this.prepareHailVideo(bridge.hail)) bridge.hail.onScreen = false;
    if (!ringing && !bridge.hail.generic) this.logHailLines(ship,bridge.hail,newHailLines(previous,bridge.hail.lines));
    this.record('hail', { id, name, session: bridge.hail.session, lines: bridge.hail.lines, ...(classicMultiCrew(this) && { shipId: ship?.id }) });
    return bridge.hail;
  }

  hail(id, dialogue, shipId) {
    return this.setHail(id, dialogue, shipId);
  }

  addLine(id, speaker, text, shipId, source = 'comms', direction) {
    const ship = typeof shipId === 'string' ? this.getObject(shipId) : shipId ?? primaryClassicShip(this);
    const hail = classicBridge(this, ship).hail;
    if (!hail || hail.id !== id || !string(speaker, 120) || !string(text, 2500)) return false;
    const line = { speaker: speaker.trim(), text: text.trim() };
    if (speaker === ship?.name) hail.listening = listenerCue(line.text, this.state.time);
    hail.lines.push(line);
    if (hail.autonomy) {
      delete hail.actorLine;
      rememberHail(this,ship,hail,line,source==='script');
    }
    if (hail.lines.length > MAX_LINES) hail.lines.shift();
    if (!hail.ringing) this.transmission(ship,line.speaker,line.text,source,hail.name,
      direction ?? (line.speaker === ship.name ? 'out' : 'in'));
    this.record('line', { id, ...line, ...(classicMultiCrew(this) && { shipId: ship?.id }) });
    return true;
  }

  closeHail(shipId) {
    const ship = typeof shipId === 'string' ? this.getObject(shipId) : shipId ?? primaryClassicShip(this);
    const bridge = classicBridge(this, ship);
    if (!bridge.hail) return;
    this.beforeHailEnd?.(bridge.hail);
    this.record('hangup', { id: bridge.hail.id, ...(classicMultiCrew(this) && { shipId: ship?.id }) });
    const channel = bridge.hail;
    bridge.hail = null;
    if (channel.classicChat) endClassicChat(this, ship, channel);
  }

  setOrder(id, order, target) {
    const object = this.getObject(id);
    if (!object || id === 'player' || !ORDERS.includes(order)) return false;
    if (target !== undefined && (!this.getObject(target) || target === id)) return false;
    object.order = order;
    if (target !== undefined) object.target = target;
    else if (order === 'attack' || order === 'retreat') object.target = 'player';
    else delete object.target;
    this.record('order', { id, order, target: object.target });
    return true;
  }

  emit(type, from, to, detail = {}) {
    if ((type === 'destroy' || type === 'explosion') && detail.explosionStyle === undefined) {
      detail = {...detail, explosionStyle:explosionStyleFor({...to,...detail})};
    }
    const event = {
      id: ++this.eventId, time: this.state.time, type, from, to, ...detail,
    };
    this.state.events.push(event);
    if (this.state.events.length > MAX_EVENTS) this.state.events.shift();
    return event;
  }

  // Keep attribution at firing time. A missile can outlive its launcher or
  // arrive after the firing ship has defected to another faction.
  attacker(id) {
    const source = this.getObject(id);
    const player = primaryClassicShip(this) ?? this.state.player;
    return {
      id, name: source?.name ?? null, faction: source?.faction ?? null,
      relation: id === player.id ? 'self' : source?.relation ?? null,
      player: id === player.id || source?.classicType==='PlayerSpaceship',
      sameFaction: !!source?.faction && source.faction === player.faction,
    };
  }

  launch(fromId, toId, weapon, damage) {
    const from = this.getObject(fromId);
    const to = this.getObject(toId);
    if (!from || !to || this.state.outcome || !finite(damage) || damage <= 0) return;
    const origin = { ...endpoint(fromId, from), attacker: this.attacker(fromId) };
    const destination = endpoint(toId, to);
    this.emit('fire', origin, destination, { weapon });
    if (weapon === 'torpedo') {
      this.projectiles.push({
        fromId, toId, weapon, damage, origin, emp: fromId === 'player' && from.ammo === 'emp',
        delay: Math.max(0.2, distance(from, to) / 38),
      });
    } else {
      this.damage(toId, damage, fromId, weapon, origin);
    }
  }

  // Called by the original collision/area damage systems. All amounts native.
  damageClassic(...args) { return this.damage(...args); }

  damage(id, amount, fromId = 'environment', weapon = 'hazard', origin) {
    const target = this.getObject(id);
    if (!target || this.state.outcome || !finite(amount) || amount <= 0) return 0;
    const playerHit = id === 'player' || classicMultiCrew(this) && target.classicType === 'PlayerSpaceship';
    const victimBridge = playerHit ? classicBridge(this,target) : null;
    const source = origin ?? endpoint(fromId, this.getObject(fromId) ?? target);
    let totals;
    if (this.state.classic) {
      if (target.classicDestroyed || target.hull <= 0) return 0;
      totals = applyClassicDamage(this,target,amount,fromId,weapon,source);
    } else {
      const shielded = !playerHit || target.shieldsUp;
      if (playerHit && shielded && weapon === 'beam' && this.getObject(fromId)?.beamFrequency === target.shieldFrequency) amount *= .7;
      const absorbed = shielded ? Math.min(target.shields, amount) : 0;
      target.shields -= absorbed;
      const hullDamage = Math.min(target.hull, amount - absorbed);
      target.hull = Math.max(0, target.hull - hullDamage);
      totals = { absorbed, hullDamage };
      if (absorbed > 0) totals.shieldCharge = clamp(target.shields / (playerHit ? 100 : this.npcs.get(id)?.maxShields || 100),0,1);
    }
    const { absorbed, hullDamage } = totals;
    if (playerHit) {
      if (id === 'player') this.lastPlayerHit = this.state.time;
      if (classicMultiCrew(this)) victimBridge.lastHit = this.state.time;
      if (hullDamage > 0 && !this.state.classic) {
        const system = SYSTEMS[this.eventId % SYSTEMS.length];
        target.systems[system].health = Math.max(0, target.systems[system].health - hullDamage * 0.7);
      }
    } else if (this.npcs.has(id)) this.npcs.get(id).lastHit = this.state.time;

    const destination = endpoint(id, target);
    const attacker = source.attacker ?? this.attacker(fromId);
    const impact = this.emit('impact', source, destination, {
      weapon, damage: amount, ...totals, heading: target.heading, attacker,
      hull: target.hull, shields: target.shields,
      ...(absorbed > 0 && {shieldStyle:shieldStyleFor(target,playerHit)}),
    });
    if (playerHit) {
      markHull(victimBridge, this.state.classic ? { ...impact, hullDamage: hullDamage * 100 / Math.max(.001,target.classicHullMax ?? 100) } : impact, undefined, target.id);
      updateShieldStrain(this,target);
    }
    this.record('damage', { id, fromId, weapon, amount, absorbed, hullDamage, attacker });
    const hails = classicMultiCrew(this) ? classicPlayerShips(this).map(ship=>classicBridge(this,ship).hail) : [this.state.hail];
    for (const hail of hails) {
      if (hail?.id !== id || hail.ringing) continue;
      delete hail.delivery;
      hail.impact = impact;
      for (const listener of this.impactListeners) listener(impact);
    }

    this.scenario.onDamage?.(this, id, amount, fromId, weapon, totals);
    if (target.hull > 0 || this.getObject(id) !== target) return hullDamage;
    this.finishDestruction(target,source,destination,fromId,weapon,playerHit,hullDamage>0);
    return hullDamage;
  }

  // Singularities destroy susceptible entities directly. Shield charge and
  // immunity to kinetic damage have no bearing on an event horizon crossing.
  destroyClassicEntity(id,fromId='environment',weapon='gravity',origin,{force=false}={}) {
    if (!this.state.classic || this.state.outcome) return false;
    const target=this.getObject(id);
    if (!target || target.classicDestroyed || !force && (target.classicHullDestruction===false || target.canBeDestroyed===false)) return false;
    const source=origin ?? endpoint(fromId,this.getObject(fromId) ?? target);
    const playerHit=id==='player' || classicMultiCrew(this) && target.classicType==='PlayerSpaceship';
    target.hull=0;
    this.finishDestruction(target,source,endpoint(id,target),fromId,weapon,playerHit);
    return true;
  }

  finishDestruction(target,source,destination,fromId,weapon,playerHit,marked=false) {
    const {id}=target;
    const observing = playerHit && rememberClassicObserver(this,target);
    if (this.state.classic) destroyedReputation(this,target,fromId);
    const destruction = this.emit('destroy', source, destination, { weapon, explosionStyle:explosionStyleFor(target) });
    if (playerHit) {
      recordShipLoss(this,target,classicBridge(this,target),destruction,observing,marked);
      this.scenario.onDestroy?.(this, id, target, fromId);
      if (classicMultiCrew(this)) {
        // A script can spawn a replacement immediately or on a later update.
        // Losing one player ship does not end the other captains' missions.
        target.classicDestroyed = true;
        target.throttle = target.speed = 0;
        if (target.id!=='player') this.removeObject(target.id);
        else {
          // This slot survives while the crew waits for a replacement ship.
          // It must disappear from other ships' sensors and radio at once.
          this.clearReferences(id);
          this.closeHail(target);
          this.scenario.onRemove?.(this, id, target);
        }
        reconcileClassicCrews(this);
      } else if (this.state.classic && this.state.player !== target && this.state.player.hull > 0) {
        // The dying player ship may invoke an original respawn or transfer
        // callback. Only end the session if the crew is still aboard it.
        this.removeObject(target.id);
      } else {
        if (this.state.classic) target.classicDestroyed = true;
        this.setOutcome({ title: 'Ship lost', text: (this.state.classic ? target.name : 'The Epsilon') + ' has lost hull integrity. All stations are offline.', success: false });
      }
    } else if (this.getObject(id) === target) {
      if (this.state.classic) this.scenario.onDestroy?.(this, id, target, fromId);
      if (this.getObject(id) === target) this.removeObject(id);
      this.log(`${target.name} was destroyed.`);
      if (!this.state.classic) this.scenario.onDestroy?.(this, id, target, fromId);
    }
    this.record('destroy', { id, fromId, weapon });
  }

  tick(dtSeconds) {
    if (!finite(dtSeconds) || dtSeconds <= 0 || this.state.outcome) return;
    // Fixed-size substeps keep movement, collisions and cooldowns consistent
    // when the host is briefly delayed or a simulation is advanced deliberately.
    let remaining = dtSeconds;
    while (remaining > 1e-8 && !this.state.outcome) {
      // Change scripts only after returning from Lua. A paused simulation
      // still delivers update(0), which permits a GM to release the pause.
      if (this.state.classicNextScenario || this.state.classicScriptShutdown) break;
      if (this.state.classicScriptPaused) {
        this.scenario.tick?.(this,0);
        reconcileClassicCrews(this);
        break;
      }
      const dt = Math.min(remaining, 0.2);
      remaining -= dt;
      this.state.time += dt;
      const starts = captureFlight(this);
      if (this.state.classic) {
        tickClassicEnergy(this, dt);
        if (!this.state.outcome) tickClassicJumps(this, dt, starts);
      }
      if (this.state.outcome) break;
      const players = this.state.classic ? classicPlayerShips(this) : [this.state.player];
      for (const player of players) {
        if (this.state.classicMulticrew) tickClassicRadio(this, player);
        tickPlayer(this, dt, player);
        auxTick(this, dt, player);
        const bridge = classicBridge(this, player);
        if (player.docked) {
          mendHull(bridge === this.state ? this.state : {...bridge,player,time:this.state.time});
        }
        leaveGlassService(player, bridge, this.state.time);
      }
      if (!this.state.outcome) tickNPCs(this, dt);
      if (!this.state.outcome && this.state.classic) {
        tickClassicCombat(this, dt);
        tickClassicProbes(this, dt);
        tickClassicMines(this, dt);
        tickClassicMovement(this, dt);
        tickGravity(this, dt, starts);
      }
      resolveFlight(this, dt, starts);
      const active = player => !player.classicDestroyed && player.hull > 0 && this.getObject(player.id) === player;
      if (!this.state.outcome) for (const player of players) if (active(player)) tickScan(this, dt, player);
      if (!this.state.outcome && this.state.classic) {
        tickClassicWeapons(this, dt);
        tickClassicProjectiles(this, dt, starts);
      } else if (!this.state.outcome) this.tickProjectiles(dt);
      if (!this.state.outcome && this.state.classic) {
        for (const player of players) if (active(player)) tickClassicHack(this, player);
        tickClassicSystems(this, dt);
        tickClassicSelfDestruct(this, dt);
      }
      if (!this.state.outcome && this.scenario.tick) {
        const beforeScript = captureFlight(this);
        this.scenario.tick(this, dt);
        let moved = false;
        for (const object of [this.state.player, ...this.state.objects]) {
          const previous = beforeScript.get(object.id);
          if (!previous || previous.x === object.x && previous.y === object.y) continue;
          moved = true;
          // A native Transform assignment is a relocation. Resolve contacts
          // at the new position, without imparting a velocity to the old
          // position, or to ships and newly created objects along the path.
          if (this.state.classic) beforeScript.set(object.id,{object,x:object.x,y:object.y});
        }
        if (moved) resolveFlight(this, dt, beforeScript, { updateSpeed: false });
      }
      reconcileClassicCrews(this);
    }
    this.state.events = this.state.events.filter(event => this.state.time - event.time <= EVENT_LIFETIME);
    for (const player of this.state.classic ? classicPlayerShips(this) : [this.state.player]) {
      const hail = classicBridge(this, player).hail;
      if (hail?.impact && this.state.time - hail.impact.time > 22) delete hail.impact;
      if (hail?.delivery && this.state.time-hail.delivery.at>hail.delivery.marks.at(-1)[0]+7) delete hail.delivery;
    }
  }

  tickProjectiles(dt) {
    const remaining = [];
    for (const projectile of this.projectiles) {
      projectile.delay -= dt;
      if (projectile.delay > 0) {
        remaining.push(projectile);
      } else {
        const target = this.getObject(projectile.toId);
        if (target && projectile.emp) {
          projectile.damage = Math.min(projectile.damage, target.shields);
          this.npcs.get(projectile.toId).cooldown = 12;
        }
        this.damage(projectile.toId, projectile.damage, projectile.fromId, projectile.weapon, projectile.origin);
      }
    }
    this.projectiles = remaining;
  }

  act(role, action, { shipId, seatId } = {}) {
    if (this.state.outcome) return failure('This mission has ended.');
    let classicConsole;
    if (classicMultiCrew(this) && seatId !== undefined) {
      const seat = this.classicCrewSeat(seatId);
      const boardedShip = this.classicCrewShip(seatId);
      if (!seat || seat.connected===false || !boardedShip || seat.role!==role || (shipId!==undefined && shipId!==boardedShip))
        return failure('This station is no longer assigned to your ship.');
      shipId = boardedShip;
      classicConsole = seat.classicConsole;
    }
    const ship = classicMultiCrew(this) ? (shipId === undefined ? primaryClassicShip(this) : classicPlayerShips(this).find(candidate => candidate.id === shipId)) : this.state.player;
    if (!ship) return failure('Select an available player ship.');
    const bridge = classicBridge(this, ship);
    const clean = cleanCrewAction(action);
    const hostCaptain = seatId===undefined && role==='captain' && ['view','combatStyle'].includes(clean?.type);
    if (this.state.classic && !hostCaptain && !classicRoleAllowed(ship,role))
      return failure('This crew position is disabled on this ship.');
    let result;
    if (clean?.type === 'classicCustom') {
      const controls = this.state.classicControls?.filter(control => control.entity === ship.id).map(control => ({...control,entity:'player'})) ?? [];
      const control = this.state.classic && missionControls({player:ship,classicControls:controls},role,classicConsole).find(c => c.id === clean.id);
      if (!control || control.type === 'info') return failure('This control is no longer available at your station.');
      if (control.type === 'message') this.state.classicControls = this.state.classicControls.filter(c => !(c.entity === ship.id && c.id === control.id));
      result = success();
    } else result = performCrewAction(this, role, clean, ship, classicConsole);
    if (!result.ok) return result;
    this.record('action', { role, action: clean, ...(this.operator && { operator:this.operator }), ...(classicMultiCrew(this) && { shipId: ship.id }) });
    const activeHail = bridge.hail;
    const lastLine = activeHail?.lines.at(-1);
    if (!this.state.outcome) this.scenario.onAction?.(this, role, clean, ship.id);
    if (clean.type === 'reply' && activeHail?.generic && bridge.hail === activeHail && lastLine === activeHail.lines.at(-1)) {
      const object = this.getObject(activeHail.id);
      if (object) {
        const text = clean.id === 'identity' ? object.description : `Our hull is at ${Math.round(object.hull)}%.`;
        this.addLine(activeHail.id, object.name, text, ship);
      }
    }
    return result;
  }

  applyAI(action) {
    if (this.state.outcome) return failure('This mission has ended.');
    if (!plain(action) || !string(action.type, 30)) return failure('Invalid AI action.');
    const result = this.performAI(action);
    if (result.ok) this.record('ai', { action });
    return result;
  }

  performAI(action) {
    switch (action.type) {
      case 'spawn':
        return this.spawnAI(action.object);
      case 'adjust':
        return this.adjustAI(action);
      case 'order':
        if (!this.setOrder(action.id, action.order, action.target)) return failure('Invalid ship order.');
        return success();
      case 'relation': {
        const object = this.getObject(action.id);
        if (!object || action.id === 'player' || !RELATIONS.includes(action.relation)) return failure('Invalid faction relation.');
        object.relation = action.relation;
        if (action.relation === 'hostile') this.setOrder(object.id, 'attack');
        else if (object.order === 'attack') this.setOrder(object.id, 'hold');
        return success();
      }
      case 'message':
        if (!string(action.text, 2000) || !string(action.speaker, 120)) return failure('Invalid message.');
        this.transmission(primaryClassicShip(this),action.speaker,action.text,'ai');
        this.record('log', {text:`${action.speaker}: ${action.text}`});
        return success();
      case 'line':
        if (!this.addLine(action.id, action.speaker, action.text,undefined,'ai','in')) return failure('There is no matching communications channel.');
        return success();
      case 'endHail':
        if (!this.state.hail || this.state.hail.id !== action.id) return failure('There is no matching communications channel.');
        this.closeHail();
        return success();
      default:
        return failure('Unsupported AI action.');
    }
  }

  spawnAI(spec) {
    if (!plain(spec) || !objectId(spec.id) || spec.id === 'player' || this.getObject(spec.id)) {
      return failure('Select a new, valid contact ID.');
    }
    if (this.state.objects.length >= MAX_OBJECTS) return failure('The space sector is full.');
    if (!string(spec.name, 100) || !inRange(spec.x, -5000, 5000) || !inRange(spec.y, -5000, 5000)) {
      return failure('Specify a contact name and a valid sector position.');
    }
    if (spec.kind !== undefined && !KINDS.includes(spec.kind)) return failure('Invalid object kind.');
    if (spec.model !== undefined && !MODELS.includes(spec.model)) return failure('Invalid object model.');
    if (spec.relation !== undefined && !RELATIONS.includes(spec.relation)) return failure('Invalid contact relation.');
    if (spec.heading !== undefined && !finite(spec.heading)) return failure('Invalid contact heading.');
    if (spec.hull !== undefined && !inRange(spec.hull, 1, 100)) return failure('Invalid hull.');
    if (spec.shields !== undefined && !inRange(spec.shields, 0, 100)) return failure('Invalid shields.');
    if (spec.aggression !== undefined && !inRange(spec.aggression, 0, 100)) return failure('Invalid aggression.');
    if (spec.faction !== undefined && !string(spec.faction, 100)) return failure('Invalid faction.');
    if (spec.description !== undefined && !string(spec.description, 2000)) return failure('Invalid description.');
    if (spec.agent !== undefined && (!plain(spec.agent)
      || !string(spec.agent.persona, 2000) || !string(spec.agent.goal, 1000))) {
      return failure('Invalid agent persona or goal.');
    }

    const allowed = ['id', 'name', 'kind', 'model', 'faction', 'relation', 'x', 'y',
      'heading', 'hull', 'shields', 'description', 'aggression'];
    const object = Object.fromEntries(allowed.filter(key => Object.hasOwn(spec, key)).map(key => [key, spec[key]]));
    if (spec.agent) object.agent = { persona: spec.agent.persona, goal: spec.agent.goal };
    this.addObject(object);
    this.log(`New contact: ${object.name}.`);
    return success();
  }

  adjustAI(action) {
    const object = this.getObject(action.id);
    if (!object) return failure('Unknown contact.');
    const fields = ['hull', 'shields', 'aggression'].filter(key => Object.hasOwn(action, key));
    if (!fields.length || fields.some(key => !inRange(action[key], 0, 100))) return failure('Invalid adjustment.');
    if (action.id === 'player' && fields.includes('aggression')) return failure('Cannot adjust player aggression.');
    if (fields.includes('aggression')) object.aggression = action.aggression;
    if (fields.includes('shields')) {
      object.shields = action.shields;
      if (action.id === 'player') updateShieldStrain(this);
      else {
        const runtime = this.npcs.get(action.id);
        runtime.maxShields = Math.max(runtime.maxShields, object.shields);
        runtime.lastHit = this.state.time;
        if (!this.state.classic && object.shieldsUp===undefined && runtime.maxShields>0) object.shieldsUp=true;
      }
    }
    if (fields.includes('hull')) {
      if (action.hull === 0) {
        this.damage(action.id, object.hull + object.shields, 'environment', 'hazard');
      } else {
        object.hull = action.hull;
        if (action.id === 'player') mendHull(this.state);
      }
    }
    return success();
  }
}
