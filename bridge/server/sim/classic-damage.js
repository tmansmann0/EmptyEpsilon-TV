// The public bridge uses percentages. Original scenario scripts, explosives,
// reactors, beams and shields always use points. Convert once at this boundary.
import { bearing, clamp, normalizeHeading, updateShieldStrain } from './rules.js';
import { classicEffectiveness, syncGroupedSystems, useClassicEnergy } from './classic-systems.js';

export const CLASSIC_SYSTEMS = Object.freeze([
  'reactor','beamweapons','missilesystem','maneuvering','impulse','warpdrive','jumpdrive','frontshield','rearshield',
]);
const total = values => values.reduce((n,v) => n+v,0);

// src/components/beamweapon.cpp. The cubic envelope is asymmetric because
// shield frequency controls the period. The native sentinel -1 is untuned.
export function frequencyDamage(beam, shield) {
  if (!(beam >= 0 && shield >= 0)) return 1;
  const d = Math.abs(beam - shield) / 20;
  return 1 - .5 * Math.cos(Math.PI * (1.2 + shield * .05) * d) * (1 - .9 * d ** 3);
}

export function facingFor(ship, origin) {
  const count = ship.classicShieldMax?.length ?? 0;
  if (count < 2 || !origin) return 0;
  const angle = normalizeHeading(bearing(ship, origin) - (ship.heading ?? 0));
  return Math.floor(angle / 360 * count + .5) % count;
}

function shieldEffect(ship, index, count) {
  const front = Math.min(index,count-index) * 4 < count;
  return classicEffectiveness(ship, front ? 'frontshield' : 'rearshield');
}

function syncShields(ship) {
  const maximum = total(ship.classicShieldMax);
  ship.shields = maximum ? clamp(100 * total(ship.classicShieldLevels) / maximum) : 0;
}

export function tickShields(engine, ship, dt) {
  const max = ship.classicShieldMax, levels = ship.classicShieldLevels;
  if (!max?.length || !levels || ship.classicDestroyed) return;
  const wasUp = ship.shieldsUp;
  if (ship.classicCalibration > 0) {
    ship.classicCalibration = Math.max(0,ship.classicCalibration - .5 * dt *
      (classicEffectiveness(ship,'frontshield') + classicEffectiveness(ship,'rearshield')));
    ship.shieldsUp = false;
  }
  if (ship.shieldsUp && !useClassicEnergy(ship, dt * (ship.classicShieldEnergy ?? 1.5))) ship.shieldsUp = false;
  if (wasUp !== ship.shieldsUp) ship.shieldChangedAt = engine.state.time;
  const dock = ship.docked && engine.getObject(ship.docked);
  const bay=dock?.classicDockBay;
  const rate = (bay?.charge_shields ?? bay?.charge_shield) ? 1.2 : .3;
  let changed = false;
  for (let i=0; i<max.length; ++i) {
    if (levels[i] === max[i]) continue;
    levels[i] = Math.min(max[i],(levels[i] ?? 0) + dt * rate * shieldEffect(ship,i,max.length));
    changed = true;
  }
  if (changed) syncShields(ship);
  if (ship === engine.state.player || ship.classicType==='PlayerSpaceship') updateShieldStrain(engine,ship);
}

// Never use the browser RNG for damage. Combat has its own saved stream so a
// cosmetic draw cannot alter a subsequent system hit or a mission's random().
function randomSystem(engine) {
  const story = engine.story;
  if (story.combatRandom === undefined) {
    let seed = 2166136261;
    for (const ch of String(engine.scenario.legacySeed ?? 'classic')) seed = Math.imul(seed ^ ch.charCodeAt(0),16777619);
    story.combatRandom = seed >>> 0;
  }
  story.combatRandom = (Math.imul(1664525,story.combatRandom) + 1013904223) >>> 0;
  return CLASSIC_SYSTEMS[Math.floor(story.combatRandom / 4294967296 * CLASSIC_SYSTEMS.length)];
}

export function combatRelation(engine, ship, target) {
  return engine.scenario.factionRelation?.(ship.faction,target.faction,engine)
    ?? (ship === engine.state.player ? target.relation : ship.relation);
}

export function destroyedReputation(engine,target,fromId) {
  const attacker = engine.getObject(fromId), store = engine.story.legacy;
  if (!attacker?.faction || !store) return;
  const shields = target.classicShieldMax ?? [];
  const points = .1 * ((target.classicHullMax ?? 100) + total(shields)) / Math.max(1,shields.length);
  const reputation = store.reputation ??= {};
  const key = '@'+attacker.faction;
  reputation[key] = Math.max(0,(reputation[key] ?? 0) + (combatRelation(engine,attacker,target)==='hostile' ? points : -points));
  if (engine.state.player.faction === attacker.faction) engine.state.player.reputation = reputation[key];
}

// Port of src/systems/damage.cpp. Deliberately use the pre-hit level for
// overflow into the hull. Frequency/power change the points lost by the
// shield itself and don't change this overflow calculation.
export function applyClassicDamage(engine, target, amount, fromId, weapon, source) {
  const energy = (source.damageType ?? (weapon==='beam' ? 'energy' : weapon)).toLowerCase();
  const result = {absorbed:0,hullDamage:0};
  const levels = target.classicShieldLevels;
  if ((target.shieldsUp ?? target.classicType!=='PlayerSpaceship') && levels?.length) {
    const i = facingFor(target,source);
    const before = levels[i];
    const f = energy==='energy' && engine.state.classicFrequencies!==false
      ? frequencyDamage(source.frequency,target.shieldFrequency) : 1;
    const reduction = 1 + (1 - Math.pow(shieldEffect(target,i,levels.length),1.6)) / 7;
    levels[i] = Math.max(0,before - amount * f * reduction);
    result.shieldIndex = i;
    result.shieldDamage = before - levels[i];
    result.absorbed = Math.min(amount,before);
    syncShields(target);
    amount -= result.absorbed;
  }

  if (!(amount>0) || energy==='emp' && !target.classicHullEMP ||
      energy==='energy' && target.classicHullEnergy===false ||
      energy!=='energy' && energy!=='emp' && target.classicHullKinetic===false) return result;
  const max = Math.max(.001,target.classicHullMax ?? 100);
  if (target.classicSystemDamage!==false && engine.state.classicSystemDamage!==false && target.classicSystems) {
    const systems = target.classicSystems;
    const lose = (name,ratio) => {
      if (!Object.hasOwn(systems,name)) return;
      systems[name].health = Math.max(-100,systems[name].health - amount / max * ratio * 100);
    };
    if (source.systemTarget && Object.hasOwn(systems,source.systemTarget)) {
      lose(source.systemTarget,energy==='energy' ? 6 : 2);
      lose(randomSystem(engine),1);
      lose(randomSystem(engine),1);
      amount *= energy==='energy' ? .02 : .5;
    } else lose(randomSystem(engine),energy==='energy' ? 7.5 : 3);
    syncGroupedSystems(target);
  }
  const original = target.hull / 100 * max;
  let remaining = Math.max(0,original-amount);
  if (remaining<1e-8) remaining = target.classicHullDestruction===false || target.canBeDestroyed===false ? 1 : 0;
  target.hull = 100 * remaining/max;
  result.hullDamage = Math.max(0,original-remaining);
  result.destroyed = remaining===0;
  return result;
}
