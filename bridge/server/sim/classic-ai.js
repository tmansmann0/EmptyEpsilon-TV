import { bearing, clamp, distance, normalizeHeading } from './rules.js';
import { collisionRadius, dockingStyle } from './collisions.js';
import { classicBridge, classicMultiCrew, isClassicPlayer } from './classic-crews.js';
import { pointIndex } from './spatial-index.js';

export const angleDifference = (from, to) => normalizeHeading(to - from + 180) - 180;
const MISSILE_STRENGTH = { nuke: 250, emp: 150, hvli: 20, homing: 35, mine: 35 };
const LOAD_PRIORITY = ['emp', 'nuke', 'homing', 'hvli'];
const FIRE_PRIORITY = ['nuke', 'emp', 'homing', 'hvli'];
const WEAPON_DIRECTIONS = ['front', 'right', 'rear', 'left'];
const directionIndex = (direction, arc) => [0, 90, 180, 270].findIndex(angle => Math.abs(angleDifference(direction, angle)) < arc / 2);
const facing = (from, degrees, range) => ({ x: from.x + Math.sin(degrees * Math.PI / 180) * range, y: from.y + Math.cos(degrees * Math.PI / 180) * range });

function availableMissile(ship, tube) {
  if (tube.state && tube.state !== 'empty') return ['loading', 'loaded', 'firing'].includes(tube.state) ? tube.type ?? null : null;
  return LOAD_PRIORITY.find(kind => tube[`allow_${kind}`] !== false && (ship.classicWeaponStorage?.[kind] ?? 0) > 0) ?? null;
}

export function weaponProfile(ship) {
  const beamStrength = [0, 0, 0, 0], tubeStrength = [0, 0, 0, 0], totalRange = [0, 0, 0, 0];
  const beams = ship.classicBeamWeapons ?? (ship.fireRange > 0 ? [{ direction: 0, arc: 90, damage: ship.damage ?? 8, cycle_time: 3, range: ship.fireRange * 100 }] : []);
  const tubes = ship.classicWeaponTubes ?? [];
  const missiles = [];
  for (const beam of beams) {
    const index = directionIndex(beam.direction ?? 0, beam.arc ?? 0);
    if (index < 0 || !(beam.range > 0) || !(beam.cycle_time > 0)) continue;
    const strength = beam.damage / beam.cycle_time;
    beamStrength[index] += strength;
    totalRange[index] += strength * beam.range / 100;
  }
  for (const tube of tubes) {
    const type = availableMissile(ship, tube);
    if (!type || type === 'mine') continue;
    const index = directionIndex(tube.direction ?? 0, 90);
    if (index < 0) continue;
    tubeStrength[index] += (MISSILE_STRENGTH[type] ?? 35) / Math.max(.01, tube.load_time ?? 8);
    missiles.push(type);
  }
  const bestBeam = beamStrength.indexOf(Math.max(...beamStrength));
  const bestTube = tubeStrength.indexOf(Math.max(...tubeStrength));
  const hasBeams = beamStrength[bestBeam] > 0, hasMissiles = tubeStrength[bestTube] > 0;
  const strength = hasMissiles ? tubeStrength : beamStrength;
  const preferred = hasMissiles ? bestTube : bestBeam;
  const weaponDirection = (preferred === 1 || preferred === 3) && Math.abs(strength[1] - strength[3]) < 1 ? 'side' : WEAPON_DIRECTIONS[preferred];
  return { hasBeams, hasMissiles, weaponDirection, beamRange: hasBeams ? totalRange[bestBeam] / beamStrength[bestBeam] : 0,
    bestMissile: FIRE_PRIORITY.find(kind => missiles.includes(kind)) ?? null, hasTubes: tubes.length > 0, beams };
}

export function relation(engine, a, b) {
  const result = engine.scenario.factionRelation?.(a.faction, b.faction, engine);
  if (result) return result;
  if (a.faction === b.faction && a.faction !== 'Independent') return 'ally';
  if (b.id === 'player') return a.relation;
  if (a.id === 'player') return b.relation;
  if (a.relation === 'hostile' && b.relation === 'ally' || a.relation === 'ally' && b.relation === 'hostile') return 'hostile';
  return 'neutral';
}

// The stock AI consults a physics area query rather than searching the
// universe, and faction relations only change at script-event boundaries.
export function classicCombatIndex(engine, objects, dt=.2) {
  const factions = new Map();
  const order = new Map(), groups = new Map();
  let movement=0;
  for (let index=0;index<objects.length;index++) {
    const object=objects[index];
    order.set(object,index);
    const group=groups.get(object.faction)??[];
    group.push(object);
    groups.set(object.faction,group);
    movement=Math.max(movement,object.impulseMaxSpeed??object.speed??0,object.reverseMaxSpeed??0,(object.warpSpeed??0)*(object.warpMaxLevel??4));
  }
  // NPCs move sequentially after this grid is built. Pad buckets by their
  // maximum displacement for the slice, then test exact current positions.
  const slack=movement*dt*3;
  let grid;
  const factionGrids=engine.scenario.factionRelation?[...groups.values()].map(group=>({example:group[0],near:pointIndex(group)})):null;
  function cachedRelation(a,b) {
    if (!engine.scenario.factionRelation) return relation(engine,a,b);
    let allies=factions.get(a.faction);
    if (!allies) factions.set(a.faction,allies=new Map());
    if (!allies.has(b.faction)) allies.set(b.faction,relation(engine,a,b));
    return allies.get(b.faction);
  }
  const hostileGrids=new Map();
  return {
    objects, hostileIndex:Boolean(factionGrids),
    restock:objects.filter(candidate=>candidate.restockMissiles ?? candidate.classicProperties?.restocksMissilesDocked ?? candidate.classicDockBay?.restock_missiles),
    relation:cachedRelation, rank:object=>order.get(object),
    near(center,range,ship) {
      if(!factionGrids || !ship)return (grid??=pointIndex(objects))(center,range+slack);
      let hostile=hostileGrids.get(ship.faction);
      if(!hostile) {
        hostile=factionGrids.filter(group=>cachedRelation(ship,group.example)==='hostile');
        hostileGrids.set(ship.faction,hostile);
      }
      if(hostile.length===1)return hostile[0].near(center,range+slack);
      const result=[];
      for(const group of hostile)result.push(...group.near(center,range+slack));
      return result;
    },
  };
}

const nearCandidates = (candidates, center, range, ship) => candidates.near ? candidates.near(center,range,ship) : candidates;
const candidateRelation = (engine, candidates, a, b) => candidates?.relation ? candidates.relation(a,b) : relation(engine,a,b);

function enemy(engine, ship, target, candidates) {
  return target && target !== ship && !target.internalDocked && !target.classicDestroyed && target.collidable!==false && target.classicHasTransform!==false &&
    (target.id === 'player' || target.kind === 'ship' || target.kind === 'station' || target.classicType === 'ScanProbe' || target.classicHasHull===true) && candidateRelation(engine,candidates,ship,target) === 'hostile';
}

export function targetScore(ship, target, profile, threshold=-Infinity) {
  if (!target) return -Infinity;
  const range = distance(ship, target);
  let score = -range;
  if (target.classicBeamWeapons?.length || target.classicSystems?.beamweapons || target.fireRange > 0) score += 25;
  if (target.classicWeaponTubes?.length || target.classicSystems?.missilesystem) score += 25;
  if (target.classicDockBay || !target.classicType && target.kind === 'station') score -= 15;
  if (target.classicType === 'ScanProbe' || target.classicProbeOwner) {
    if (range > 50) return -Infinity;
    score -= 100;
  }
  if (range < 50 && profile.hasMissiles) score += 5;
  // Turning cost can only lower the score, and every firing beam adds at
  // most ten points. Skip the expensive bearing when this contact cannot
  // outrank one already found by the search.
  const upper=score+(range<profile.beamRange?10*profile.beams.length:0);
  if(upper<threshold)return -Infinity;
  const angle = angleDifference(ship.heading, bearing(ship, target));
  score -= Math.abs(angle / Math.max(.01, ship.rotationRate ?? 10) * (ship.impulseMaxSpeed ?? ship.speed ?? 0)) * 1.5;
  if (range < profile.beamRange) {
    for (const beam of profile.beams) if (range < beam.range / 100 && Math.abs(angleDifference(angle, beam.direction ?? 0)) < (beam.arc ?? 0) / 2) score += 10;
  }
  return score;
}

function bestTarget(engine, ship, around, radius, profile, blocked, candidates) {
  if (!around) return null;
  let highest = -Infinity, target = null;
  const maxBonus=50+(profile.hasMissiles?5:0)+10*profile.beams.length;
  for (const candidate of nearCandidates(candidates,around,radius,ship)) {
    // The native collision area query is a square, so the corners also fall
    // inside target-acquisition range; score still ranks true distance.
    if (Math.abs(candidate.x - around.x) > radius || Math.abs(candidate.y - around.y) > radius ||
        (candidates.hostileIndex ? candidate===ship || candidate.internalDocked || candidate.classicDestroyed : !enemy(engine,ship,candidate,candidates))) continue;
    const dx=candidate.x-ship.x, dy=candidate.y-ship.y;
    const maxRange=maxBonus-highest;
    if (maxRange<0 || dx*dx+dy*dy>maxRange*maxRange) continue;
    const score = targetScore(ship, candidate, profile, highest);
    if ((score>highest || score===highest && target && candidates.rank && candidates.rank(candidate)<candidates.rank(target)) && !blocked(ship,candidate)) {
      highest=score;
      target=candidate;
    }
  }
  return target;
}

function preferTarget(ship, current, candidate, profile) {
  if (!candidate) return current;
  if (!current) return candidate;
  const previousScore = targetScore(ship, current, profile), newScore = targetScore(ship, candidate, profile);
  return newScore > previousScore * 1.5 || newScore > previousScore + 50 ? candidate : current;
}

function random(runtime) {
  runtime.aiRandom = (Math.imul(runtime.aiRandom ?? 123456789, 1664525) + 1013904223) >>> 0;
  return runtime.aiRandom / 4294967296;
}

export function radarRanges(ship) {
  return { short: ship.shortRadarRange ?? (ship.classicProperties?.shortRangeRadarRange ?? 5000) / 100,
    long: ship.longRadarRange ?? (ship.classicProperties?.longRangeRadarRange ?? 30000) / 100 };
}

export function selectCombatTarget(engine, ship, runtime, profile, blocked, candidates) {
  const { short, long } = radarRanges(ship);
  const order = ship.legacyOrder;
  if (['idle', 'flyTowardsBlind', 'dock', 'retreat'].includes(order)) {
    runtime.combatTarget = null;
    return null;
  }
  let current = engine.getObject(runtime.combatTarget);
  const orderedTarget = engine.getObject(ship.legacyTarget);
  const explicit = orderedTarget === engine.state.player && classicMultiCrew(engine) && !isClassicPlayer(orderedTarget) ? null : orderedTarget;
  if (order === 'attack') {
    const target = explicit && !explicit.classicDestroyed && !explicit.internalDocked ? explicit : null;
    runtime.combatTarget = target?.id ?? null;
    return target;
  }
  if (!enemy(engine, ship, current,candidates) || blocked(ship, current)) {
    if (current && order === 'roaming') ship.legacyDestination = { x: current.x, y: current.y };
    current = null;
  }
  if (current && ['standGround', 'flyTowards', 'defendLocation', 'defendTarget'].includes(order) && distance(ship, current) > short + 30) current = null;
  if (current && order === 'formation' && distance(ship, current) > short + 10) current = null;
  if (engine.state.time >= (runtime.targetUpdateAt ?? 0) || runtime.lastOrder !== order) {
    runtime.targetUpdateAt = engine.state.time + .25 + random(runtime) * .25;
    runtime.lastOrder = order;
    let candidate;
    switch (order) {
      case 'standGround':
      case 'flyTowards': candidate = bestTarget(engine, ship, ship, short + 20, profile, blocked, candidates); break;
      case 'defendLocation': candidate = bestTarget(engine, ship, ship.legacyDestination, short + 20, profile, blocked, candidates); break;
      case 'defendTarget': candidate = bestTarget(engine, ship, explicit, short + 20, profile, blocked, candidates); break;
      case 'formation': {
        const leaderTarget = explicit && (isClassicPlayer(explicit) || explicit.id === 'player') ? classicBridge(engine, explicit).target : engine.npcs.get(explicit?.id)?.combatTarget;
        const enemyTarget = engine.getObject(leaderTarget);
        if (enemy(engine, ship, enemyTarget,candidates) && distance(ship, enemyTarget) < short && !blocked(ship, enemyTarget)) candidate = enemyTarget;
        break;
      }
      default: candidate = bestTarget(engine, ship, ship, current ? short + 20 : long, profile, blocked, candidates);
        if (!candidate && !current && (profile.hasBeams || profile.hasMissiles)) candidate = bestTarget(engine, ship, ship, long * 2, profile, blocked, candidates);
        break;
    }
    current = preferTarget(ship, current, candidate, profile);
  }
  runtime.combatTarget = current?.id ?? null;
  return current;
}

export function roamDestination(ship, runtime) {
  if (!ship.legacyDestination || distance(ship, ship.legacyDestination) < 10) {
    const { long } = radarRanges(ship);
    ship.legacyDestination = { x: ship.x + (random(runtime) * 2 - 1) * long, y: ship.y + (random(runtime) * 2 - 1) * long };
  }
  return ship.legacyDestination;
}

export function restockTarget(engine, ship, candidates) {
  let best = null, bestScore = -Infinity;
  const { long } = radarRanges(ship);
  for (const candidate of candidates.restock ?? nearCandidates(candidates,ship,long*2)) {
    if (candidate === ship || distance(ship,candidate)>long*2 || !dockingStyle(ship,candidate) || !(candidate.restockMissiles ?? candidate.classicProperties?.restocksMissilesDocked ?? candidate.classicDockBay?.restock_missiles) || candidateRelation(engine,candidates,ship,candidate)!=='ally') continue;
    const angle = angleDifference(ship.heading, bearing(ship, candidate));
    let score = -distance(ship, candidate) - Math.abs(angle / Math.max(.01, ship.rotationRate ?? 10) * (candidate.impulseMaxSpeed ?? 0)) * 1.5;
    if (candidate.kind === 'ship') score -= 50;
    if (score > bestScore) { bestScore = score; best = candidate; }
  }
  return best;
}

export function evasionDestination(engine, ship, runtime, naturalTarget, blocked, candidates) {
  if (runtime.evadeUpdateAt > engine.state.time) return runtime.evadeDestination ?? null;
  runtime.evadeUpdateAt = engine.state.time + .25 + random(runtime) * .25;
  let x = 0, y = 0;
  let nearby=nearCandidates(candidates,ship,90,ship);
  if(candidates.rank)nearby=nearby.slice().sort((a,b)=>candidates.rank(a)-candidates.rank(b));
  for (const enemyShip of nearby) {
    if (Math.abs(enemyShip.x-ship.x)>90 || Math.abs(enemyShip.y-ship.y)>90) continue;
    const range = distance(ship, enemyShip);
    if (range <= .001 || range > 90 || !enemy(engine, ship, enemyShip,candidates) || blocked(ship, enemyShip)) continue;
    const profile = weaponProfile(enemyShip);
    const beamDps = profile.beams.reduce((value, beam) => value + (beam.range > 0 && beam.cycle_time > 0 ? beam.damage / beam.cycle_time : 0), 0);
    const beamRange = Math.max(0, ...profile.beams.map(beam => beam.range / 100)) + collisionRadius(ship) + collisionRadius(enemyShip);
    const missileStrength = (enemyShip.classicWeaponTubes ?? []).reduce((value, tube) => value + (MISSILE_STRENGTH[availableMissile(enemyShip, tube)] ?? 0), 0);
    let danger = missileStrength / 10 * (90 - Math.max(range, 50)) / 50;
    if (beamRange > 0 && range < 4 * beamRange) danger += beamDps * (4 * beamRange - Math.max(range, beamRange)) / (3 * beamRange);
    if (Math.max(enemyShip.impulseMaxSpeed ?? 0, enemyShip.reverseMaxSpeed ?? 0) > Math.max(ship.impulseMaxSpeed ?? 0, ship.reverseMaxSpeed ?? 0)) danger *= 1.5;
    if (engine.npcs.get(enemyShip.id)?.combatTarget === ship.id || (isClassicPlayer(enemyShip) || enemyShip.id === 'player') && classicBridge(engine, enemyShip).target === ship.id) danger = (danger + 1) * 2;
    x += (ship.x - enemyShip.x) / range * danger;
    y += (ship.y - enemyShip.y) / range * danger;
  }
  if (Math.hypot(x, y) < .001) return runtime.evadeDestination = null;
  let travel = 120;
  if (naturalTarget && distance(ship, naturalTarget) > .001) {
    travel = Math.min(travel, distance(ship, naturalTarget));
    const angle = bearing(ship, naturalTarget) * Math.PI / 180;
    const bias = ship.classicWarpDrive || ship.classicJumpDrive ? 15 : 5;
    x += Math.sin(angle) * bias; y += Math.cos(angle) * bias;
  }
  const length = Math.hypot(x, y);
  if (length < .001) return runtime.evadeDestination = null;
  return runtime.evadeDestination = { x: ship.x + x / length * travel, y: ship.y + y / length * travel };
}

export function aiMode(ship, runtime) {
  if (runtime.aiRandom===undefined) {
    let seed=2166136261;
    for (const ch of ship.id) seed=Math.imul(seed^ch.charCodeAt(0),16777619);
    runtime.aiRandom=seed>>>0;
  }
  const name = ship.classicProperties?.ai ?? ship.classicAI ?? 'default';
  const requested = name === 'evasive' ? 'evasion' : name;
  if (!runtime.aiMode || runtime.aiMode !== requested && !(runtime.aiMode === 'fighter' && runtime.fighterState === 'dive' && runtime.combatTarget)) {
    runtime.aiMode = requested;
    runtime.fighterState = 'dive';
    runtime.fighterAggression = random(runtime) * .25;
    runtime.volleyFlank = null;
  }
  return runtime.aiMode;
}

export function attackPlan(engine, ship, target, runtime, profile, dt) {
  const mode = aiMode(ship, runtime);
  const range = distance(ship, target), heading = bearing(ship, target);
  const radius = collisionRadius(target);
  const attackDistance = profile.hasBeams ? profile.beamRange * .7 : profile.bestMissile === 'hvli' ? 25 : 40;
  runtime.missileFireRange = 45;
  runtime.missileVolley = undefined;
  if (mode === 'fighter') {
    runtime.fighterTimeout = Math.max(0, (runtime.fighterTimeout ?? 0) - dt);
    switch (runtime.fighterState) {
      case 'evade':
        if (range > 25 || runtime.fighterTimeout <= 0) runtime.fighterState = 'dive';
        else return { course: runtime.fighterHeading, request: 1 };
        break;
      case 'recharge':
        if (ship.shields < 90 || runtime.fighterTimeout <= 0) runtime.fighterState = 'dive';
        else return { destination: facing(target, heading + 170, 30), stop: 0 };
        break;
      default: break;
    }
    runtime.missileFireRange = 25 + radius;
    if (range < 5 + radius) {
      runtime.fighterAggression += random(runtime) * .05;
      runtime.fighterState = 'evade';
      runtime.fighterTimeout = 30 - Math.min(runtime.fighterAggression, 1) * 20;
      runtime.fighterHeading = normalizeHeading(heading + (angleDifference(heading, ship.heading) < 0 ? -1 : 1) * (25 + random(runtime) * 15));
    }
    if (ship.classicShieldMax?.length && ship.shields < 100 * (1 - runtime.fighterAggression)) {
      runtime.fighterState = 'recharge';
      runtime.fighterAggression += .1 + random(runtime) * .15;
      runtime.fighterTimeout = 60 - Math.min(runtime.fighterAggression, 1) * 20;
    }
    return { destination: target, stop: 5 };
  }
  if (mode === 'missilevolley' && profile.hasMissiles) {
    if (!runtime.volleyFlank) {
      const left = facing(target, heading - 120, 35), right = facing(target, heading + 120, 35);
      runtime.volleyFlank = angleDifference(bearing(ship, left), ship.heading) < angleDifference(bearing(ship, right), ship.heading) ? -120 : 120;
    }
    const destination = facing(target, heading + runtime.volleyFlank, 35);
    runtime.missileVolley = range < 45 && !(ship.classicWeaponTubes ?? []).some(tube => tube.state === 'loading');
    return ship.legacyOrder === 'standGround' ? { course: bearing(ship, destination), request: 0 } : { destination, stop: 0 };
  }
  if (ship.legacyOrder === 'standGround') return { course: heading, request: 0 };
  if (['side', 'left', 'right'].includes(profile.weaponDirection)) {
    const left = profile.weaponDirection === 'left' || profile.weaponDirection === 'side' && angleDifference(heading, ship.heading) > 0;
    if (profile.bestMissile === 'hvli') {
      const course = heading + (left ? 90 : -90);
      const forward = Math.max(.01, ship.impulseMaxSpeed ?? ship.speed ?? 5);
      const error = Math.abs(angleDifference(ship.heading, course));
      let request = clamp((range - attackDistance) / (forward * 5), -1, 1);
      if (error > 90) request *= -1;
      else if (error > 45) request *= (90 - error) / 45;
      return { course, request };
    }
    return { destination: facing(target, heading + (left ? 160 : -160), attackDistance + radius), stop: 0 };
  }
  return { destination: target, stop: attackDistance };
}

const avoidRadius = object => {
  if (object.avoidanceRadius !== undefined) return Math.max(0, object.avoidanceRadius);
  if (object.classicProperties?.avoidanceRadius !== undefined) return Math.max(0, object.classicProperties.avoidanceRadius / 100);
  if (object.kind === 'asteroid') return object.collidable === false ? 0 : collisionRadius(object) * 2;
  if (object.kind === 'planet') return collisionRadius(object) * 1.1;
  if (object.classicType === 'Mine') return object.mineTriggerHoldoff > 0 ? 0 : (object.mineBlastRadius ?? 10) * 1.2;
  if (object.gravityRadius) return object.gravityRadius * (object.gravityDamage ? 1.4 : 1.2);
  return 0;
};

// Native PathPlanner divides hazards into large objects and 5U grid buckets.
// The recursion inserts a waypoint just beyond the obstacle's avoidance circle.
export function classicPathPlanner(engine) {
  const grid = 50, large = [], small = new Map();
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,fixed=true;
  for (const object of engine.state.objects) {
    const radius = avoidRadius(object);
    if (!(radius > 0)) continue;
    minX=Math.min(minX,object.x-radius);maxX=Math.max(maxX,object.x+radius);
    minY=Math.min(minY,object.y-radius);maxY=Math.max(maxY,object.y+radius);
    if(object.kind==='ship'&&!object.fixed)fixed=false;
    const obstacle = { object, radius };
    if (radius > 10) large.push(obstacle);
    else {
      const key = `${Math.floor(object.x / grid)}:${Math.floor(object.y / grid)}`;
      if (!small.has(key)) small.set(key, []);
      small.get(key).push(obstacle);
    }
  }
  function check(ship, start, end) {
    const length = distance(start, end);
    if (length < 1 || !large.length && !small.size) return null;
    const shipRadius=collisionRadius(ship);
    if(fixed && (Math.max(start.x,end.x)+shipRadius<minX || Math.min(start.x,end.x)-shipRadius>maxX ||
      Math.max(start.y,end.y)+shipRadius<minY || Math.min(start.y,end.y)-shipRadius>maxY))return null;
    const ux = (end.x - start.x) / length, uy = (end.y - start.y) / length;
    let candidates=large;
    if(small.size) {
      candidates=[...large];
      const visited=new Set();
      const steps=Math.ceil(length/(grid/2));
      const margin=Math.ceil((shipRadius+10)/grid);
      for(let n=0;n<=steps&&n<=5000;n++) {
        const x=Math.floor((start.x+ux*length*n/steps)/grid), y=Math.floor((start.y+uy*length*n/steps)/grid);
        for(let dx=-margin;dx<=margin;dx++) for(let dy=-margin;dy<=margin;dy++) {
          const key=`${x+dx}:${y+dy}`;
          if(visited.has(key))continue;
          visited.add(key);
          const bucket=small.get(key);
          if(bucket)candidates.push(...bucket);
        }
      }
    }
    let nearest = length, waypoint = null;
    for (const { object, radius } of candidates) {
      if (object.id === ship.id || object.id === end.id) continue;
      const dx = object.x - start.x, dy = object.y - start.y;
      const along = dx * ux + dy * uy;
      if (along <= 0 || along >= nearest) continue;
      let qx = along * ux - dx, qy = along * uy - dy;
      const offsetSquared=qx*qx+qy*qy, combined=radius+shipRadius;
      if(offsetSquared>=combined*combined)continue;
      let offset=Math.sqrt(offsetSquared);
      if (offset < .001) { qx = .001; qy = 0; offset = .001; }
      const clearance = radius * 1.1 + shipRadius;
      waypoint = { x: object.x + qx / offset * clearance, y: object.y + qy / offset * clearance };
      nearest = along;
    }
    return waypoint;
  }
  return (ship, destination, runtime) => {
    const route = runtime.route;
    if (!route?.length || distance(route.at(-1), destination) > 20) {
      let budget = 100;
      const points = [];
      function visit(start, end) {
        const waypoint = budget-- > 0 ? check(ship, start, end) : null;
        if (!waypoint) points.push(end);
        else { visit(start, waypoint); visit(waypoint, end); }
      }
      visit(ship, destination);
      runtime.route = points.map(point => ({ x: point.x, y: point.y, ...(point.id && { id: point.id }) }));
    } else {
      route[route.length - 1] = { x: destination.x, y: destination.y, ...(destination.id && { id: destination.id }) };
      if (route.length > 1 && (distance(ship, route[0]) < 1 || !check(ship, ship, route[1]))) route.shift();
      const obstacle = check(ship, ship, route[0]);
      if (obstacle && distance(obstacle, route[0]) > .1) route.unshift(obstacle);
    }
    return runtime.route;
  };
}
