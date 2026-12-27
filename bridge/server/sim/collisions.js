import { bearing, distance, finite, normalizeHeading } from './rules.js';
import { boxDimensions, boxShape, CONTACT_EPSILON as EPSILON, shapeContact, shapeContactTime } from './collision-shapes.js';
import { classicWorldObjects, classicMultiCrew, isClassicPlayer, classicBridge } from './classic-crews.js';
import { BoundsGrid } from './spatial-index.js';
import { explosionStyleFor } from '../../client/combat-styles.js';
import { followHangar, hangarRestriction, releaseBerth } from './hangars.js';
import { enterMouth, stepApronFlights } from './hangar-flight.js';
import { deckViews } from '../../client/main-screen.js';

// Native model colliders are independent of artwork. For the bridge's own
// models these radii match the in-flight display's approximate hull envelope.
const MODEL_RADIUS = Object.freeze({ epsilon: 1.35, crown: 3.2, hearthline: 1.8, lantern: 1.4, patrol: .8, collector: 2.1 });
const SEPARATION = 1e-5;

export function collisionRadius(object) {
  if (object.collidable === false || object.internalDocked || object.classicDestroyed) return 0;
  const box = boxDimensions(object);
  if (box) return Math.hypot(...box) / 2;
  if (finite(object.collisionRadius)) return Math.max(0, object.collisionRadius);
  if (object.kind === 'planet') {
    // The authored planet is rendered entirely beneath the flight plane.
    if (object.model === 'veyra' && !finite(object.radius)) return 0;
    const radius = object.radius ?? 5;
    const altitude = object.z ?? 0;
    return Math.sqrt(Math.max(0, radius * radius - altitude * altitude)) * 1.1;
  }
  if (object.kind === 'beacon' && !finite(object.radius)) return 0;
  if (finite(object.radius)) return Math.max(0, object.radius);
  if (object.kind === 'asteroid') return .9;
  return MODEL_RADIUS[object.id === 'player' ? 'epsilon' : object.model] ?? 1;
}

const sensor = object => object.kind === 'asteroid' || object.sensor === true;
const fixed = object => object.fixed ?? (object.kind === 'station' || object.kind === 'planet' || sensor(object));
const mine = object => object.classicType === 'Mine';
const explosive = object => !object.classicExplosionDisabled && (object.kind === 'asteroid' || mine(object) || Boolean(object.classicExplosionOnTouch));
const hasHull = object => object.classicHasHull!==false && (object.id === 'player' || object.kind === 'ship' || object.kind === 'station' || object.classicType === 'ScanProbe' || object.classicHasHull===true);
const triggersExplosion = object => hasHull(object) || object.kind === 'planet';
const delayedExplosion = data => data && (data.delayed || finite(data.delay));
const instantExplosion = (source,target) => !source.classicExplosionDisabled && triggersExplosion(target) && (source.classicExplosionOnTouch
  ? !delayedExplosion(source.classicExplosionOnTouch) && source.classicExplosionOnTouch.owner!==target.id
  : source.kind==='asteroid');

// As in the native game, helm/AI requests set velocity afresh each update and
// actual motion is then constrained by the two-dimensional physics bodies.
export function captureFlight(engine) {
  return new Map(classicWorldObjects(engine).map(object => [object.id, { object, x: object.x, y: object.y }]));
}

function bodyFor(object, starts, dt) {
  const radius = collisionRadius(object);
  if (!radius || !finite(radius) || !finite(object.x) || !finite(object.y)) return null;
  const previous = starts.get(object.id);
  const start = previous?.object === object ? previous : object;
  const box = boxShape(object);
  const area = box ? box.halfLength * box.halfWidth * 4 : Math.PI * radius * radius;
  const invMass = fixed(object) || object.docked || object.berth ? 0 : 1 / (finite(object.mass) && object.mass > 0 ? object.mass : Math.max(.01, area));
  return { object, radius, box, invMass, sensor: sensor(object), x: start.x, y: start.y,
    vx: (object.x - start.x) / dt, vy: (object.y - start.y) / dt, active: true };
}

function resolveContact(a, b) {
  const { nx, ny, penetration } = shapeContact(a, b);
  const closingSpeed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  const totalInvMass = a.invMass + b.invMass;
  if (penetration >= -EPSILON) {
    const correction = (Math.max(0, penetration) + SEPARATION) / totalInvMass;
    a.x -= correction * nx * a.invMass;
    a.y -= correction * ny * a.invMass;
    b.x += correction * nx * b.invMass;
    b.y += correction * ny * b.invMass;
  }
  if (closingSpeed > 0) {
    // Nearly inelastic hull contact. The impulse preserves tangential motion
    // and dynamic ships push each other according to their mass.
    const impulse = closingSpeed / totalInvMass;
    a.vx -= impulse * nx * a.invMass;
    a.vy -= impulse * ny * a.invMass;
    b.vx += impulse * nx * b.invMass;
    b.vy += impulse * ny * b.invMass;
  }
  return Math.max(0, closingSpeed);
}

function advanceBody(body, at) {
  if (!body.active || at <= body.at) return;
  const dt = at - body.at;
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.at = at;
}

function endpoint(body) {
  return { id: body.object.id, x: body.x, y: body.y };
}

function damageHazard(engine, object, amount, owner, weapon, origin) {
  if (engine.scenario.legacy && engine.damageClassic) engine.damageClassic(object.id, amount, owner, weapon, origin);
  else engine.damage(object.id, amount * 100 / (object.classicHullMax ?? 100), owner, weapon, origin);
}

function explosion(engine, source, origin, radius, centerDamage, edgeDamage, weapon, owner = 'environment', directTarget = null) {
  if (directTarget && radius<=1) {
    if(hasHull(directTarget))damageHazard(engine,directTarget,centerDamage,owner,weapon,origin);
  } else {
    const minRange = radius / 2;
    for (const target of classicWorldObjects(engine)) {
      if (!hasHull(target) || !collisionRadius(target) || target === source || engine.getObject(target.id) !== target) continue;
      const surface = Math.max(0, distance(origin, target) - (target.collisionBox?.[0] ?? collisionRadius(target)));
      if (target !== directTarget && surface >= radius) continue;
      const amount = centerDamage - (centerDamage - edgeDamage) * Math.max(0, Math.min(1, (surface - minRange) / Math.max(.001, radius - minRange)));
      damageHazard(engine, target, amount, owner, weapon, origin);
      if (engine.state.outcome) break;
    }
  }
  const electrical=origin.damageType==='emp';
  engine.emit('destroy', origin, origin, { weapon, radius, explosionStyle:explosionStyleFor({...source,electrical}),
    ...(electrical && {electrical:true}), ...(origin.sound&&{sound:origin.sound}) });
  if (engine.removeObject(source.id)) engine.scenario.onDestroy?.(engine, source.id, source);
}

export function detonateClassicObject(engine,source,target=null,at=source) {
  const data=source.classicExplosionOnTouch;
  if(!data||source.classicExplosionDisabled)return false;
  const radius=Math.max(0,data.blastRange??1);
  const owner=data.owner??'environment';
  const origin={id:source.id,x:at.x,y:at.y,damageType:data.damageType??'kinetic',attacker:engine.attacker?.(owner)};
  if(typeof data.sound==='string' && /^sfx\/[a-z0-9_./ -]+\.(?:wav|ogg)$/i.test(data.sound) && !data.sound.includes('..'))origin.sound=data.sound;
  const ramp=target&&radius<=1&&data.fullDamageAfter>0?Math.min(1,(source.classicAge??0)/data.fullDamageAfter):1;
  explosion(engine,source,origin,radius,(data.damageAtCenter??35)*ramp,data.damageAtEdge??35,delayedExplosion(data)?'mine':'explosion',owner,target);
  return true;
}

export function spawnClassicMine(engine, specification) {
  const owner = typeof specification.owner === 'object' ? specification.owner : engine.getObject(specification.owner);
  const ownerId = owner?.id ?? specification.owner ?? 'environment';
  const category = specification.categoryModifier ?? 1;
  const duration = specification.triggerHoldoff ?? (owner ? 10 : 1);
  return engine.addObject({ id: specification.id ?? `mine-${++engine.markId}`, name: specification.name ?? 'Mine',
    kind: 'beacon', classicType: 'Mine', x: specification.x, y: specification.y, heading: specification.heading ?? owner?.heading ?? 0,
    faction: owner?.faction ?? 'Independent', relation: owner?.relation ?? 'neutral', scanned: true, classicScanDefault: 'full',
    order: 'hold', sensor: true, fixed: true, radius: 6, collisionRadius: 6,
    classicMineOwner: ownerId, classicMineAttacker: owner && engine.attacker?.(ownerId),
    mineTriggerHoldoff: duration, mineDelay: 1, mineBlastRadius: 10 * category, mineCenterDamage: 160 * category,
    mineEdgeDamage: 30 * category, mineEjectSpeed: specification.ejectSpeed ?? (owner ? 1 / category : 0),
  });
}

export function tickClassicMines(engine, dt) {
  for (const object of [...engine.state.objects]) {
    if(object.classicExplosionDisabled)continue;
    const custom=object.classicExplosionOnTouch;
    if (custom) {
      object.classicAge=(object.classicAge??0)+dt;
      if (delayedExplosion(custom)) {
        custom.holdoff=Math.max(0,(custom.holdoff??1)-dt);
        if(custom.triggered) {
          custom.delay=(custom.delay??1)-dt;
          if(custom.delay<=0)detonateClassicObject(engine,object);
        }
        if(mine(object))Object.assign(object,{mineTriggerHoldoff:custom.holdoff,mineDelay:custom.delay,mineTriggered:custom.triggered});
      }
      if (engine.state.outcome) return;
      continue;
    }
    if (!mine(object)) continue;
    object.mineTriggerHoldoff ??= 1;
    if (object.mineTriggerHoldoff > 0) {
      const seconds = Math.min(object.mineTriggerHoldoff, dt);
      const angle = object.heading * Math.PI / 180;
      const movement = seconds * (object.mineEjectSpeed ?? 0);
      object.x += Math.sin(angle) * movement;
      object.y += Math.cos(angle) * movement;
      object.mineTriggerHoldoff = Math.max(0, object.mineTriggerHoldoff - dt);
    }
    if (!object.mineTriggered) continue;
    object.mineDelay = (object.mineDelay ?? 1) - dt;
    if (object.mineDelay > 0) continue;
    const origin = { id: object.id, x: object.x, y: object.y, attacker: object.classicMineAttacker };
    explosion(engine, object, origin, object.mineBlastRadius ?? 10, object.mineCenterDamage ?? 160, object.mineEdgeDamage ?? 30, 'mine', object.classicMineOwner ?? 'environment');
    if (engine.state.outcome) return;
  }
}

function reportCollision(engine, contact) {
  const { a, b, closingSpeed, originA, originB } = contact;
  const first = a.object, second = b.object;
  if (engine.getObject(first.id) !== first || engine.getObject(second.id) !== second) return;
  if(first.classicExplosionOnTouch || second.classicExplosionOnTouch)for (const [source,counterpart,origin] of [[first,second,originA],[second,first,originB]]) {
    const custom=source.classicExplosionOnTouch;
    if(!custom || source.classicExplosionDisabled || !triggersExplosion(counterpart))continue;
    if(delayedExplosion(custom)) {
      if((custom.holdoff??0)<=0) {
        custom.triggered=true;
        if(mine(source))source.mineTriggered=true;
      }
    } else if(custom.owner!==counterpart.id) {
      detonateClassicObject(engine,source,counterpart,origin);
      return;
    }
  }
  const firstRock=first.kind==='asteroid'&&!first.classicExplosionOnTouch&&!first.classicExplosionDisabled;
  const secondRock=second.kind==='asteroid'&&!second.classicExplosionOnTouch&&!second.classicExplosionDisabled;
  if (firstRock || secondRock) {
    const rock = firstRock ? first : second;
    const victim = rock === first ? second : first;
    if (!triggersExplosion(victim)) return;
    const origin = rock === first ? originA : originB;
    const damage = rock.collisionDamage ?? 35;
    explosion(engine, rock, origin, collisionRadius(rock), damage, damage, 'asteroid', 'environment', victim);
    return;
  }

  for (const [source, counterpart] of [[first, second], [second, first]]) {
    if (mine(source) && !source.classicExplosionDisabled && !source.classicExplosionOnTouch && triggersExplosion(counterpart) && source.mineTriggerHoldoff <= 0 && !source.mineTriggered) {
      source.mineTriggered = true;
      source.mineDelay = 1;
      engine.record('mineTriggered', { id: source.id, target: counterpart.id });
    }
  }

  if (finishClassicDock(engine, first, second) || finishClassicDock(engine, second, first)) return;
  engine.scenario.onCollision?.(engine, first.id, second.id, closingSpeed);
  if (a.sensor || b.sensor || closingSpeed < .08) return;
  // A pilot holding thrust against a hull should feel the contact without
  // flooding the event journal or the main view with effects every substep.
  for (const [player, from, to] of [[first,originB,originA],[second,originA,originB]]) {
    if (player.id !== 'player' && !isClassicPlayer(player)) continue;
    if (!engine.state.events.some(event => event.type === 'collision' && event.from.id === from.id && event.to.id === to.id && engine.state.time - event.time < 1.5)) {
      engine.emit('collision', from, to, { speed: closingSpeed });
      engine.record('collision', { id: to.id, with: from.id, speed: closingSpeed });
    }
  }
}

function ignoredPair(a, b, touchedSensors, i, j) {
  if (!a.active || !b.active || a.object.docked === b.object.id || b.object.docked === a.object.id) return true;
  if (a.object.berth?.host===b.object.id || b.object.berth?.host===a.object.id) return true;
  const deckA=a.object.apronFlight?.host, deckB=b.object.apronFlight?.host;
  if (deckA && (deckA===b.object.id || deckA===b.object.berth?.host || deckA===deckB) ||
      deckB && (deckB===a.object.id || deckB===a.object.berth?.host)) return true;
  if (a.sensor && b.sensor && !(explosive(a.object) && triggersExplosion(b.object) || explosive(b.object) && triggersExplosion(a.object))) return true;
  if (a.sensor || b.sensor) return touchedSensors.has(`${i}:${j}`) || (a.invMass === 0 && b.invMass === 0 && a.vx === b.vx && a.vy === b.vy && !explosive(a.object) && !explosive(b.object));
  return a.invMass + b.invMass === 0;
}

// Sweep-and-prune keeps large native asteroid fields affordable without
// changing the narrow-phase collision test or the order of tied contacts.
function candidatePairs(bodies, remaining) {
  const bounds = bodies.map((body, index) => {
    const x = body.x + body.vx * remaining, y = body.y + body.vy * remaining;
    return { body, index, minX: Math.min(body.x, x) - body.radius, maxX: Math.max(body.x, x) + body.radius,
      minY: Math.min(body.y, y) - body.radius, maxY: Math.max(body.y, y) + body.radius };
  }).filter(item => item.body.active).sort((a, b) => a.minX - b.minX || a.index - b.index);
  const result = [];
  for (let n = 0; n < bounds.length; n++) {
    const a = bounds[n];
    for (let m = n + 1; m < bounds.length && bounds[m].minX <= a.maxX; m++) {
      const b = bounds[m];
      if (b.minY > a.maxY || a.minY > b.maxY) continue;
      if (a.body.sensor && b.body.sensor && !(explosive(a.body.object) && triggersExplosion(b.body.object) || explosive(b.body.object) && triggersExplosion(a.body.object))) continue;
      if (!a.body.sensor && !b.body.sensor && !a.body.invMass && !b.body.invMass) continue;
      result.push(a.index < b.index ? [a.index, b.index] : [b.index, a.index]);
    }
  }
  return result.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function sweptBounds(body, remaining) {
  const x=body.x+body.vx*remaining, y=body.y+body.vy*remaining;
  return {minX:Math.min(body.x,x)-body.radius,maxX:Math.max(body.x,x)+body.radius,
    minY:Math.min(body.y,y)-body.radius,maxY:Math.max(body.y,y)+body.radius};
}

const earlier = (a,b) => a.at < b.at || a.at===b.at && (a.i<b.i || a.i===b.i && a.j<b.j);
class ContactQueue {
  constructor() { this.heap=[]; }
  push(event) {
    const heap=this.heap;
    let i=heap.length;
    heap.push(event);
    while(i>0) {
      const parent=Math.floor((i-1)/2);
      if(!earlier(event,heap[parent]))break;
      heap[i]=heap[parent];
      i=parent;
    }
    heap[i]=event;
  }
  pop() {
    const heap=this.heap;
    const top=heap[0], last=heap.pop();
    if(!heap.length)return top;
    let i=0;
    while(i*2+1<heap.length) {
      const left=i*2+1, right=left+1;
      const child=right<heap.length && earlier(heap[right],heap[left])?right:left;
      if(!earlier(heap[child],last))break;
      heap[i]=heap[child];
      i=child;
    }
    heap[i]=last;
    return top;
  }
}

// A collision changes only the trajectories of the two bodies involved.
// Keep unaffected contacts on the time queue and reschedule only the changed
// bodies against nearby swept bounds. This retains continuous high-speed
// contact tests without repeatedly rescanning every distant ship.
function continuousContacts(bodies, dt, touchedSensors, engine) {
  let grid;
  const queue=new ContactQueue(), contacts=[];
  for(let i=0;i<bodies.length;i++) {
    Object.assign(bodies[i],{at:0,revision:0});
  }
  function schedule(i,j,at) {
    if(i>j)[i,j]=[j,i];
    if(i===j)return;
    const a=bodies[i], b=bodies[j];
    if(ignoredPair(a,b,touchedSensors,i,j))return;
    advanceBody(a,at); advanceBody(b,at);
    const time=shapeContactTime(a,b,dt-at);
    if(Number.isFinite(time)) queue.push({at:at+time,i,j,a:a.revision,b:b.revision});
  }
  for(const [i,j] of candidatePairs(bodies,dt))schedule(i,j,0);
  const limit=Math.max(32,bodies.length*4);
  for(let iteration=0;iteration<limit;) {
    const event=queue.pop();
    if(!event)break;
    const {i,j,at}=event, a=bodies[i], b=bodies[j];
    if(at>dt || a.revision!==event.a || b.revision!==event.b || ignoredPair(a,b,touchedSensors,i,j))continue;
    iteration++;
    advanceBody(a,at); advanceBody(b,at);
    if(engine && (enterMouth(engine,a,b,at,dt) || enterMouth(engine,b,a,at,dt)))continue;
    const originA=endpoint(a), originB=endpoint(b);
    const changed=[];
    let closingSpeed;
    if(a.sensor||b.sensor) {
      const normal=shapeContact(a,b);
      closingSpeed=Math.max(0,(a.vx-b.vx)*normal.nx+(a.vy-b.vy)*normal.ny);
      touchedSensors.add(i+':'+j);
    } else {
      closingSpeed=resolveContact(a,b);
      if(a.invMass)changed.push(i);
      if(b.invMass)changed.push(j);
    }
    if(explosive(a.object)||explosive(b.object))for(const [index,other] of [[i,j],[j,i]]) {
      const body=bodies[index];
      if(instantExplosion(body.object,bodies[other].object)) {
        body.active=false;
        if(!changed.includes(index))changed.push(index);
      }
    }
    contacts.push({a,b,closingSpeed,originA,originB});
    for(const index of changed) {
      const body=bodies[index];
      body.revision++;
    }
    if(!grid && changed.some(index=>bodies[index].active)) {
      grid=new BoundsGrid();
      for(let index=0;index<bodies.length;index++) {
        const body=bodies[index];
        if(body.active)grid.update(index,sweptBounds(body,dt-body.at));
      }
    } else if(grid) for(const index of changed) {
      const body=bodies[index];
      if(body.active)grid.update(index,sweptBounds(body,dt-at));
      else grid.remove(index);
    }
    if(!grid)continue;
    for(const index of changed) {
      const body=bodies[index];
      if(!body.active)continue;
      for(const neighbor of grid.query(sweptBounds(body,dt-at))) {
        if(neighbor===index || neighbor<index&&changed.includes(neighbor))continue;
        schedule(index,neighbor,at);
      }
    }
  }
  for(const body of bodies)advanceBody(body,dt);
  return contacts;
}

// Extant docked ships follow the carrier's translation and rotation. Older
// recordings stored world-space offsets, so their absent heading is valid.
export function followDocked(engine) {
  for (const ship of classicWorldObjects(engine)) {
    if (ship.berth) {
      const host=engine.getObject(ship.berth.host)
      if (isClassicPlayer(ship) && (ship.berth.phase!=='parked' || !host?.hangar || host.hull<=0 || host.classicDestroyed)) {
        const bridge=classicBridge(engine,ship)
        if (deckViews.includes(bridge.view)) bridge.view='front'
      }
      if (host?.hangar && !host.classicDestroyed && host.hull>0 && !ship.classicDestroyed && ship.hull>0) {
        followHangar(engine,ship,host)
      } else {
        const inside=ship.internalDocked
        releaseBerth(ship)
        if (inside && !ship.classicDestroyed && ship.hull>0) {
          if (isClassicPlayer(ship)) damageHazard(engine,ship,100000,'environment','docking',{id:'environment',x:ship.x,y:ship.y})
          else if (engine.removeObject(ship.id)) engine.scenario.onDestroy?.(engine,ship.id,ship)
        }
      }
      continue
    }
    if (!ship.docked) continue;
    const target = engine.getObject(ship.docked);
    const host = target && !target.classicDestroyed && target.hull > 0 ? target : null;
    const offset = ship.dockOffset ?? (ship.id === 'player' ? engine.dockOffset : null);
    if (!host || !offset) {
      ship.docked = null;
      if (!host && ship.internalDocked) {
        const origin = { id: 'environment', x: ship.x, y: ship.y };
        if (ship.id === 'player' || isClassicPlayer(ship)) damageHazard(engine, ship, 100000, 'environment', 'docking', origin);
        else if (engine.removeObject(ship.id)) engine.scenario.onDestroy?.(engine, ship.id, ship);
      }
      ship.internalDocked = false;
      continue;
    }
    const angle = ((host.heading ?? 0) - (offset.heading ?? host.heading ?? 0)) * Math.PI / 180;
    ship.x = host.x + offset.x * Math.cos(angle) + offset.y * Math.sin(angle);
    ship.y = host.y - offset.x * Math.sin(angle) + offset.y * Math.cos(angle);
    ship.heading = bearing(host, ship);
    if (engine.state.classic) {
      ship.velocityX=ship.velocityY=ship.angularVelocity=0;
      ship.velocity=0;
    }
    if (ship.id === 'player' || isClassicPlayer(ship)) {
      ship.course = ship.heading;
      ship.speed = 0;
      ship.impulseSpeed = 0;
      ship.impulseActual = 0;
      ship.warpLevel = 0;
    }
  }
}

export function dockOffset(ship, host) {
  const angle = (distance(ship, host) > EPSILON ? bearing(host, ship) : normalizeHeading(ship.heading ?? 0)) * Math.PI / 180;
  const radius = collisionRadius(ship) + collisionRadius(host) + .02;
  return { x: radius * Math.sin(angle), y: radius * Math.cos(angle), heading: host.heading };
}

export function dockingStyle(ship, host) {
  if (!host || ship === host || ship.classicDockPort === null || host.classicDockBay === null) return null;
  if (host.hangar) return hangarRestriction(ship,host) ? null : 'internal'
  if (!host.classicDockBay) return host.kind === 'station' || host.kind === 'ship' && host.relation === 'ally' ? 'external' : null;
  const { external_dock_classes: external = [], internal_dock_classes: internal = [] } = host.classicDockBay;
  if (!external.length && !internal.length) return 'external';
  const port = ship.classicDockPort ?? {};
  if (external.includes(port.dock_class) || external.includes(port.dock_subclass)) return 'external';
  if (internal.includes(port.dock_class) || internal.includes(port.dock_subclass)) return 'internal';
  return null;
}

function finishClassicDock(engine, ship, host) {
  if (host.hangar || ship.berth) return false;
  if (ship.docking !== host.id || Math.abs(normalizeHeading(bearing(host, ship) - ship.heading + 180) - 180) >= 10) return false;
  const style = dockingStyle(ship, host);
  if (!style) return false;
  const range = distance(ship, host);
  const offset = range > EPSILON ? { x: (ship.x - host.x) * (range + .02) / range,
    y: (ship.y - host.y) * (range + .02) / range, heading: host.heading } : dockOffset(ship, host);
  ship.docked = host.id;
  ship.internalDocked = style === 'internal';
  ship.docking = null;
  ship.throttle = 0;
  ship.impulseActual = 0;
  if (ship.id === 'player' || isClassicPlayer(ship)) {
    if (ship.id === 'player' && !classicMultiCrew(engine)) {
      engine.dockOffset = offset;
      engine.resupply = 0;
      engine.burst = null;
    } else ship.dockOffset = offset;
    ship.destination = null;
    ship.warp = false;
    ship.warpRequest = 0;
    engine.log(`Docked at ${host.name}.`, ship);
  } else {
    ship.dockOffset = offset;
  }
  followDocked(engine);
  return true;
}

export function resolveFlight(engine, dt, starts, { updateSpeed = true } = {}) {
  if (dt <= 0 || engine.state.outcome) return;
  followDocked(engine);
  const bodies = classicWorldObjects(engine).map(object => bodyFor(object, starts, dt)).filter(Boolean);
  const touchedSensors = new Set();
  const contacts = continuousContacts(bodies, dt, touchedSensors, updateSpeed ? engine : null);
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const [i, j] of candidatePairs(bodies, 0)) {
      const a = bodies[i], b = bodies[j];
      if (a.sensor || b.sensor || ignoredPair(a, b, touchedSensors, i, j)) continue;
      if (shapeContact(a, b).penetration > EPSILON) {
        resolveContact(a, b);
        changed = true;
      }
    }
    if (!changed) break;
  }
  for (const body of bodies) {
    const { object } = body;
    if(object.apronExit&&(object.docked||object.berth||object.justJumped||
        engine.state.time>=object.apronExit.at+object.apronExit.duration))delete object.apronExit;
    if (!body.active || object.docked || object.berth) continue;
    object.x = body.x;
    object.y = body.y;
    if ((object.id === 'player' || isClassicPlayer(object)) && updateSpeed) {
      const angle = object.heading * Math.PI / 180;
      object.speed = body.vx * Math.sin(angle) + body.vy * Math.cos(angle);
      if (Math.abs(object.speed) < EPSILON) object.speed = 0;
    } else if (engine.state.classic && updateSpeed && object.kind === 'ship') {
      const angle = object.heading * Math.PI / 180;
      object.velocity = body.vx * Math.sin(angle) + body.vy * Math.cos(angle);
      if (Math.abs(object.velocity) < EPSILON) object.velocity = 0;
    }
    if (engine.state.classic && updateSpeed && (object.kind === 'ship' || object.id === 'player' || object.classicType === 'ScanProbe' || object.classicPhysicsVelocity || object.classicMissileFlight || object.classicMissileStopped)) {
      object.velocityX = object.classicMissileStopped?0:body.vx;
      object.velocityY = object.classicMissileStopped?0:body.vy;
      if(object.classicPhysicsVelocity && !object.classicSystems?.impulse && !object.classicWarpDrive)
        object.classicPhysicsVelocity={x:object.velocityX,y:object.velocityY};
      delete object.classicMissileStopped;
    }
  }
  if(bodies.some(body=>body.object.apronFlight))stepApronFlights(engine,bodies,dt,updateSpeed);
  followDocked(engine);
  for (const contact of contacts) {
    if (engine.state.outcome) break;
    reportCollision(engine, contact);
  }
}

// Steering around obstacles is deliberately limited to automatic navigation
// and CPU orders. Manual impulse, warp and combat maneuvers can hit the hulls.
export function navigationCourse(engine, ship, destination, stop = 0) {
  const separation = distance(ship, destination);
  if (separation <= stop) return { course: bearing(ship, destination), obstructed: false };
  const ux = (destination.x - ship.x) / separation;
  const uy = (destination.y - ship.y) / separation;
  const reach = separation - stop;
  let obstruction, nearest = Infinity;
  for (const object of classicWorldObjects(engine)) {
    if (object.id === ship.id || object.id === destination.id || object.id === ship.docked) continue;
    const objectRadius = collisionRadius(object);
    const radius = Math.max(objectRadius, (object.gravityRadius ?? 0) * 1.2) + collisionRadius(ship) + .7;
    if (!objectRadius && !object.gravityRadius) continue;
    const dx = object.x - ship.x, dy = object.y - ship.y;
    const along = dx * ux + dy * uy;
    const across = dx * uy - dy * ux;
    if (along <= 0 || along - radius >= reach || Math.abs(across) >= radius) continue;
    if (along < nearest) {
      nearest = along;
      obstruction = { object, radius, dx, dy, across };
    }
  }
  if (!obstruction) return { course: bearing(ship, destination), obstructed: false };
  const { object, radius, dx, dy, across } = obstruction;
  const clearance = Math.hypot(dx, dy);
  const turn = clearance > radius ? Math.asin(radius / clearance) * 180 / Math.PI + 5 : 105;
  return { course: normalizeHeading(bearing(ship, object) + (across > 0 ? -turn : turn)), obstructed: true, distance: clearance - radius };
}
