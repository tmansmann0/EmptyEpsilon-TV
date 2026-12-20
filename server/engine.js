import { markHull, mendHull, standardGlassRepair } from '../client/damage-zones.js';
import { listenerCue } from '../client/acting.js';
import { auxTick, bandOf, stationFields } from './sim/stations.js';
import { performCrewAction } from './sim/actions.js';
import { tickPlayer, tickScan, tickNPCs } from './sim/flight.js';
import {
  RANGES, POWER_BUDGET, SYSTEMS, RELATIONS, ORDERS, KINDS, MODELS, clamp,
  distance, finite, inRange, plain, string, objectId, success, failure, normalizeHeading, updateShieldStrain,
} from './sim/rules.js';

const MAX_OBJECTS = 128;
const MAX_HISTORY = 500;
const MAX_LOG = 80;
const MAX_EVENTS = 90;
const EVENT_LIFETIME = 5;
const MAX_LINES = 50;

const ACTION_FIELDS = {
  ...stationFields,
  alert: ['level'], view: ['view'], choose: ['id'], course: ['heading'], throttle: ['value'],
  warp: ['enabled'], navigate: ['id'], target: ['id'], fire: ['weapon'], shields: ['enabled'],
  power: ['system', 'value'], repair: ['system'], scan: ['id'], hail: ['id'],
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
  constructor(scenario) {
    this.scenario = scenario ?? {};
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
      time: 0, phase: 'Departure', objective: '', guidance: {}, outcome: null, alert: 'green', view: 'front',
      player: playerDefaults(), objects: [], target: null, scan: null, hail: null, choices: [],
      probes: [], waypoints: [], coolantBudget: 20,
      log: [], events: [], damageZones: {}, ranges: { ...RANGES }, powerBudget: POWER_BUDGET,
    };
    this.state.player.glassRepair = finite(this.scenario.glassRepair) ? clamp(this.scenario.glassRepair, 0, 1) : standardGlassRepair;
    if (this.scenario.playerFaction) this.state.player.faction = this.scenario.playerFaction;
    this.scenario.setup?.(this);
  }

  // Scenarios and ship agents use the complete objects. Client snapshots omit
  // instructions, hidden behavior and scan results until they are discovered.
  snapshot() {
    const state = structuredClone(this.state);
    state.objects = state.objects.map(object => {
      delete object.agent;
      delete object.greeting;
      delete object.portrait;
      delete object.npc;
      if (!object.scanned) {
        object.description = 'Unscanned contact.';
        delete object.beamFrequency;
        delete object.shieldFrequency;
      }
      return object;
    });
    if (state.hail) {
      delete state.hail.generic;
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

  log(text) {
    if (!string(text, 4000)) return;
    this.state.log.push({ time: this.state.time, text: text.trim() });
    if (this.state.log.length > MAX_LOG) this.state.log.shift();
    this.record('log', { text: text.trim() });
  }

  setPhase(title, objective, guidance = {}) {
    this.state.phase = title;
    this.state.objective = objective;
    this.state.guidance = { ...guidance };
    this.record('phase', { title, objective });
    this.log(title);
  }

  setOutcome(outcome) {
    if (this.state.outcome) return;
    this.state.outcome = { title: outcome.title, text: outcome.text, success: Boolean(outcome.success) };
    this.state.player.throttle = 0;
    this.state.player.speed = 0;
    this.state.player.destination = null;
    this.state.player.warp = false;
    this.state.choices = [];
    this.closeHail();
    this.record('outcome', this.state.outcome);
    this.log(outcome.title);
  }

  addObject(specification) {
    if (!plain(specification) || !objectId(specification.id) || specification.id === 'player') {
      throw new Error('A space object must have a valid, unique ID.');
    }
    if (this.getObject(specification.id)) throw new Error(`Duplicate object ID: ${specification.id}`);
    if (this.state.objects.length >= MAX_OBJECTS) throw new Error('The space sector is full.');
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
    object.heading = normalizeHeading(object.heading);
    object.hull = clamp(object.hull);
    object.shields = clamp(object.shields);
    this.state.objects.push(object);
    this.npcs.set(object.id, { cooldown: 1.5, lastHit: -Infinity, maxShields: object.shields });
    this.record('spawn', { id: object.id, name: object.name, faction: object.faction });
    return object;
  }

  spawn(specification) {
    return this.addObject(specification);
  }

  getObject(id) {
    if (id === 'player') return this.state.player;
    return this.state.objects.find(object => object.id === id);
  }

  distance(id, otherId = 'player') {
    const first = this.getObject(id);
    const second = this.getObject(otherId);
    return first && second ? distance(first, second) : Infinity;
  }

  removeObject(id) {
    const object = this.state.objects.find(object => object.id === id);
    if (!object) return;
    this.state.objects = this.state.objects.filter(candidate => candidate.id !== id);
    this.npcs.delete(id);
    if (this.state.target === id) this.state.target = null;
    if (this.state.scan?.id === id) this.state.scan = null;
    if (this.state.hail?.id === id) this.closeHail();
    if (this.state.player.destination === id) {
      this.state.player.destination = null;
      this.state.player.throttle = 0;
      this.state.player.warp = false;
    }
    this.record('remove', { id, name: object.name });
    return object;
  }

  setHail(id, dialogue = {}) {
    const object = this.getObject(id);
    const previous = this.state.hail?.id === id ? this.state.hail : null;
    const name = dialogue.name ?? object?.npc?.name ?? object?.name ?? id;
    const ringing = dialogue.ringing ?? previous?.ringing ?? false;
    this.state.hail = {
      // Scripted dialogue can replace the channel's contents mid-call. Only
      // changing contacts or hanging up should invalidate the open session.
      session: previous?.session ?? ++this.hailId,
      ...(object?.npc && { npc: object.npc }),
      ...(previous?.performance && { performance: previous.performance }),
      ...(previous?.impact && { impact: previous.impact }),
      ...(previous?.listening && { listening: previous.listening }),
      ...(previous?.lastCry!=null && { lastCry: previous.lastCry }),
      id, name, portrait: dialogue.portrait ?? object?.portrait ?? previous?.portrait ?? null,
      voice: dialogue.voice ?? object?.voice ?? previous?.voice ?? null,
      lines: structuredClone(dialogue.lines ?? previous?.lines ?? []).slice(-MAX_LINES),
      options: structuredClone(dialogue.options ?? previous?.options ?? []),
      ringing, onScreen: !ringing && (dialogue.onScreen ?? previous?.onScreen ?? false),
      generic: dialogue.generic === true,
    };
    this.record('hail', { id, name, session: this.state.hail.session, lines: this.state.hail.lines });
    return this.state.hail;
  }

  hail(id, dialogue) {
    return this.setHail(id, dialogue);
  }

  addLine(id, speaker, text) {
    const hail = this.state.hail;
    if (!hail || hail.id !== id || !string(speaker, 120) || !string(text, 2500)) return false;
    const line = { speaker: speaker.trim(), text: text.trim() };
    if (speaker === this.state.player.name) hail.listening = listenerCue(line.text, this.state.time);
    hail.lines.push(line);
    if (hail.lines.length > MAX_LINES) hail.lines.shift();
    this.record('line', { id, ...line });
    return true;
  }

  closeHail() {
    if (!this.state.hail) return;
    this.record('hangup', { id: this.state.hail.id });
    this.state.hail = null;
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
    const player = this.state.player;
    return {
      id, name: source?.name ?? null, faction: source?.faction ?? null,
      relation: id === player.id ? 'self' : source?.relation ?? null,
      player: id === player.id,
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

  damage(id, amount, fromId = 'environment', weapon = 'hazard', origin) {
    const target = this.getObject(id);
    if (!target || this.state.outcome || !finite(amount) || amount <= 0) return 0;
    const playerHit = id === 'player';
    const shielded = !playerHit || target.shieldsUp;
    if (playerHit && shielded && weapon === 'beam' && this.getObject(fromId)?.beamFrequency === target.shieldFrequency) amount *= .7;
    const absorbed = shielded ? Math.min(target.shields, amount) : 0;
    target.shields -= absorbed;
    const hullDamage = Math.min(target.hull, amount - absorbed);
    target.hull = Math.max(0, target.hull - hullDamage);

    if (playerHit) {
      this.lastPlayerHit = this.state.time;
      if (hullDamage > 0) {
        const system = SYSTEMS[this.eventId % SYSTEMS.length];
        target.systems[system].health = Math.max(0, target.systems[system].health - hullDamage * 0.7);
      }
    } else {
      this.npcs.get(id).lastHit = this.state.time;
    }

    const source = origin ?? endpoint(fromId, this.getObject(fromId) ?? target);
    const destination = endpoint(id, target);
    const attacker = source.attacker ?? this.attacker(fromId);
    const impact = this.emit('impact', source, destination, {
      weapon, damage: amount, absorbed, hullDamage, heading: target.heading, attacker,
      hull: target.hull, shields: target.shields,
    });
    if (playerHit) {
      markHull(this.state, impact);
      updateShieldStrain(this);
    }
    this.record('damage', { id, fromId, weapon, amount, absorbed, hullDamage, attacker });
    if (this.state.hail?.id === id && !this.state.hail.ringing) {
      delete this.state.hail.delivery;
      this.state.hail.impact = impact;
      // Deliver combat telemetry before a scenario can replace this hail.
      for (const listener of this.impactListeners) listener(impact);
    }

    this.scenario.onDamage?.(this, id, amount, fromId, weapon);
    if (target.hull > 0) return hullDamage;
    this.emit('destroy', source, destination, { weapon });
    if (playerHit) {
      this.scenario.onDestroy?.(this, id, target);
      this.setOutcome({ title: 'Ship lost', text: 'The Epsilon has lost hull integrity. All stations are offline.', success: false });
    } else if (this.getObject(id) === target) {
      this.removeObject(id);
      this.log(`${target.name} was destroyed.`);
      this.scenario.onDestroy?.(this, id, target);
    }
    this.record('destroy', { id, fromId, weapon });
    return hullDamage;
  }

  tick(dtSeconds) {
    if (!finite(dtSeconds) || dtSeconds <= 0 || this.state.outcome) return;
    // Fixed-size substeps keep movement, collisions and cooldowns consistent
    // when the host is briefly delayed or a simulation is advanced deliberately.
    let remaining = dtSeconds;
    while (remaining > 1e-8 && !this.state.outcome) {
      const dt = Math.min(remaining, 0.2);
      remaining -= dt;
      this.state.time += dt;
      tickPlayer(this, dt);
      auxTick(this, dt);
      if (this.state.player.docked) mendHull(this.state);
      tickScan(this, dt);
      this.tickProjectiles(dt);
      if (!this.state.outcome) tickNPCs(this, dt);
      if (!this.state.outcome) this.scenario.tick?.(this, dt);
    }
    this.state.events = this.state.events.filter(event => this.state.time - event.time <= EVENT_LIFETIME);
    const hail = this.state.hail;
    if (hail?.impact && this.state.time - hail.impact.time > 22) delete hail.impact;
    if (hail?.delivery && this.state.time-hail.delivery.at>hail.delivery.marks.at(-1)[0]+7)
      delete hail.delivery;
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

  act(role, action) {
    if (this.state.outcome) return failure('This mission has ended.');
    const clean = cleanCrewAction(action);
    const result = performCrewAction(this, role, clean);
    if (!result.ok) return result;
    this.record('action', { role, action: clean, ...(this.operator && { operator:this.operator }) });
    const activeHail = this.state.hail;
    const lastLine = activeHail?.lines.at(-1);
    if (!this.state.outcome) this.scenario.onAction?.(this, role, clean);
    if (clean.type === 'reply' && activeHail?.generic && this.state.hail === activeHail && lastLine === activeHail.lines.at(-1)) {
      const object = this.getObject(activeHail.id);
      if (object) {
        const text = clean.id === 'identity' ? object.description : `Our hull is at ${Math.round(object.hull)}%.`;
        this.addLine(activeHail.id, object.name, text);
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
        this.log(`${action.speaker}: ${action.text}`);
        return success();
      case 'line':
        if (!this.addLine(action.id, action.speaker, action.text)) return failure('There is no matching communications channel.');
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
