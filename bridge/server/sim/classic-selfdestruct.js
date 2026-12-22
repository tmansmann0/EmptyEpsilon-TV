import { distance } from './rules.js';
import { collisionRadius } from './collisions.js';
import { classicWorldObjects, classicCrewRoles } from './classic-crews.js';
import { explosionStyleFor } from '../../client/combat-styles.js';

const POSITIONS = ['helm', 'weapons', 'engineering', 'science', 'comms'];

function choose(random, choices, used) {
  const available = choices.filter(position => !used.includes(position));
  const pool = available.length ? available : choices;
  return pool[Math.floor(random() * pool.length)];
}

export function activateClassicSelfDestruct(engine, ship) {
  if (!(ship.classicProperties?.canSelfDestruct ?? ship.classicSelfDestruct) || ship.classicSelfDestruct?.countdown > 0) return false;
  let seed = (++engine.markId * 1664525 + Math.trunc(engine.state.time * 1000)) >>> 0;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // An online bridge can have fewer than the five native crew stations. As
  // in single-pilot mode, give the active positions enough codes to finish.
  const assigned = [...new Set(classicCrewRoles(engine, ship) ?? [])].filter(role => POSITIONS.includes(role));
  const roles = assigned.length ? assigned : POSITIONS;
  const entryRoles = [], showRoles = [], entries = [];
  for (let index = 0; index < 3; index++) {
    const entryRole = choose(random, roles, entryRoles);
    const possible = roles.length > 1 ? roles.filter(role => role !== entryRole) : roles;
    const showRole = choose(random, possible, showRoles);
    entryRoles.push(entryRole); showRoles.push(showRole);
    entries.push({ index, code: Math.floor(random() * 100000), entryRole, showRole, confirmed: false });
  }
  ship.classicSelfDestruct = { active: true, countdown: 0, entries };
  engine.record('selfDestruct', { id: ship.id, state: 'activated' });
  engine.log(`${ship.name} self-destruct sequence activated. Authorization codes required.`, ship);
  return true;
}

export function cancelClassicSelfDestruct(ship) {
  const destruct = ship.classicSelfDestruct;
  if (!destruct?.active || destruct.countdown > 0) return false;
  destruct.active = false;
  destruct.entries = [];
  return true;
}

export function confirmClassicSelfDestruct(ship, index, code, role) {
  const destruct = ship.classicSelfDestruct;
  const entry = destruct?.entries?.[index];
  if (!destruct?.active || !Number.isInteger(index) || !Number.isInteger(code) || code !== entry?.code || role && role !== entry.entryRole) return false;
  entry.confirmed = true;
  return true;
}

function damage(engine, source, target, amount, origin) {
  if (engine.damageClassic) engine.damageClassic(target.id, amount, source.id, 'self-destruct', origin);
  else engine.damage(target.id, amount * 100 / (target.classicHullMax ?? 100), source.id, 'self-destruct', origin);
}

function selfDestruct(engine, ship) {
  const center = { id: ship.id, x: ship.x, y: ship.y, attacker: engine.attacker?.(ship.id) };
  const size = Math.max(0, (ship.classicProperties?.selfDestructSize ?? ship.classicSelfDestructSize ?? 1500) / 100);
  const amount = Math.max(0, ship.classicProperties?.selfDestructDamage ?? ship.classicSelfDestructDamage ?? 150);
  if (!ship.internalDocked && ship.classicHasTransform!==false) {
    for (const target of classicWorldObjects(engine)) {
      if (target === ship || !collisionRadius(target) || !(target.id === 'player' || ['ship', 'station'].includes(target.kind) || target.classicType === 'ScanProbe' || target.classicHasHull===true)) continue;
      const surface = Math.max(0, distance(ship, target) - (target.collisionBox?.[0] ?? collisionRadius(target)));
      if (surface < size) damage(engine, ship, target, amount * (4 / 3 - surface / size * 2 / 3), center);
      if (engine.state.outcome) break;
    }
    engine.emit('destroy', center, center, { weapon: 'self-destruct', radius: size, explosionStyle:explosionStyleFor(ship) });
  }
  engine.record('selfDestruct', { id: ship.id, state: 'detonated' });
  // Native self-destruction destroys the hull even if ordinary weapons cannot.
  if (engine.getObject(ship.id) === ship && !engine.state.outcome) {
    if (engine.destroyClassicEntity) engine.destroyClassicEntity(ship.id,ship.id,'self-destruct',center,{force:true});
    else {
      ship.classicHullDestruction = true;
      ship.canBeDestroyed = true;
      damage(engine, ship, ship, 100000, center);
    }
  } else if (engine.state.outcome && ship.id !== 'player' && engine.removeObject(ship.id)) {
    engine.scenario.onDestroy?.(engine, ship.id, ship);
  }
}

export function tickClassicSelfDestruct(engine, dt) {
  for (const ship of classicWorldObjects(engine)) {
    if (ship.classicDestroyed) continue;
    const destruct = ship.classicSelfDestruct;
    if (!destruct?.active) continue;
    if (ship.classicProperties?.canSelfDestruct === false) { destruct.active = false; continue; }
    if (!(destruct.countdown > 0)) {
      if (destruct.entries.length === 3 && destruct.entries.every(entry => entry.confirmed)) {
        destruct.countdown = 10;
        engine.record('selfDestruct', { id: ship.id, state: 'countdown' });
        engine.log(`${ship.name} will self-destruct in ten seconds.`, ship);
      }
      continue;
    }
    destruct.countdown = Math.max(0, destruct.countdown - dt);
    if (destruct.countdown <= 1e-6) {
      destruct.active = false;
      selfDestruct(engine, ship);
      if (engine.state.outcome) return;
    }
  }
}
