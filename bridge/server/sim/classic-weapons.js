import { pointIndex } from './spatial-index.js';
import { bearing, clamp, distance, failure, finite, inRange, normalizeHeading, success, updateShieldStrain } from './rules.js';
import { classicBridge, classicWorldObjects } from './classic-crews.js';
import { CLASSIC_SYSTEMS, combatRelation, tickShields } from './classic-damage.js';
import { addClassicHeat, classicEffectiveness, useClassicEnergy } from './classic-systems.js';
import { angleDifference } from './classic-ai.js';
import { noteClassicOffense } from './classic-science.js';
import { collisionRadius, spawnClassicMine } from './collisions.js';
import { boxShape, shapeContactTime } from './collision-shapes.js';
import { explosionStyleFor } from '../../client/combat-styles.js';
import { firingSolution, muzzle, ORDNANCE, tubeAllows, tubeBearing, tubeScale } from '../../client/classic-ballistics.js';

const rad = Math.PI/180, tan5=Math.tan(5*rad);
const canFire = ship => !ship.docked && !ship.docking && !(ship.warpLevel>0) && !ship.internalDocked;
const radius = o => o.collisionBox?.[0] ?? o.collisionRadius ?? o.radius ?? 1;
const hasHull = o => !o.classicDestroyed && (o.kind==='ship' || o.kind==='station' || o.id==='player'
  || o.classicType==='WarpJammer' || o.classicType==='ScanProbe' || o.classicHasHull);
const endpoint = o => ({ id:o.id, x:o.x, y:o.y });
const missileTypes = { homing:'HomingMissile', nuke:'Nuke', emp:'EMPMissile', hvli:'HVLI' };
const loadOrder = ['emp','nuke','homing','hvli'];
const weaponActions = ['frequency','subsystem','fire','shields','load','loadTube','unloadTube','fireTube','missileAim'];
export const isClassicWeaponAction = type => weaponActions.includes(type);

export const classicWeaponFields = {
  loadTube:['tube','ammo'], unloadTube:['tube'], fireTube:['tube','heading'], missileAim:['heading'],
};

function targetOf(engine,ship) {
  const id = ship.classicType==='PlayerSpaceship' || ship===engine.state.player
    ? classicBridge(engine,ship).target
    : ship.classicStationState?.target ?? engine.npcs.get(ship.id)?.combatTarget ?? ship.classicTarget;
  const target = engine.getObject(id);
  return target?.classicDestroyed ? undefined : target;
}

export function classicWeaponAction(engine,action,p=engine.state.player) {
  if (!isClassicWeaponAction(action.type)) return null;
  switch (action.type) {
    case 'frequency': {
      if (engine.state.classicFrequencies===false || !Number.isInteger(action.value) || !inRange(action.value,0,20)) return failure('Choose a frequency from 400 to 800 THz.');
      if (action.system==='shield' && p.classicShieldMax?.length) {
        if (p.classicCalibration>0) return failure('Shields are still calibrating.');
        if (p.shieldFrequency!==action.value) {
          p.shieldFrequency = action.value;
          p.classicCalibration = p.classicCalibrationTime ?? 25;
          if (p.shieldsUp) p.shieldChangedAt = engine.state.time;
          p.shieldsUp = false;
          updateShieldStrain(engine,p);
        }
      } else if (action.system==='beam' && p.classicBeamWeapons?.length) p.beamFrequency = action.value;
      else return failure('This ship does not support that frequency control.');
      return success();
    }
    case 'shields': {
      if (!p.classicShieldMax?.length || typeof action.enabled!=='boolean') return failure('This ship has no shield generators.');
      if (action.enabled && p.classicCalibration>0) return failure('Shields are still calibrating.');
      if (action.enabled!==p.shieldsUp) p.shieldChangedAt = engine.state.time;
      p.shieldsUp = action.enabled;
      updateShieldStrain(engine,p);
      return success();
    }
    case 'subsystem':
      if (engine.state.classicSystemDamage===false && action.value!=='hull') return failure('System damage is disabled.');
      if (action.value!=='hull' && !CLASSIC_SYSTEMS.includes(action.value)) return failure('Select a valid beam target.');
      p.subsystem = action.value;
      return success();
    case 'missileAim':
      if (action.heading!==null && !finite(action.heading)) return failure('Choose a bearing or lock.');
      p.classicMissileAim = action.heading===null ? null : normalizeHeading(action.heading);
      return success();
    case 'fire':
      return failure(action.weapon==='beam' ? 'Lock a hostile contact. Beams fire automatically inside their arc.' : 'Fire from a loaded tube.');
    case 'load': return failure('Select a tube to load.');
    default: return classicTubeAction(engine,p,action);
  }
}

function clearTube(tube) {
  tube.state = 'empty';
  tube.delay = 0;
  delete tube.type;
  delete tube.fireCount;
}

export function classicTubeAction(engine,ship,action) {
  const i = action.tube, tube = ship.classicWeaponTubes?.[i];
  if (!Number.isInteger(i) || !tube) return failure('Select a valid tube.');
  const launcher=ship.classicSystems?.missilesystem;
  if (launcher?.health<=0) return failure('Missile system damaged. Repairs required.');
  if (action.type!=='loadTube' && launcher?.power<=0) return failure('Restore missile system power.');
  const ammo = action.ammo, stocks = ship.classicWeaponStorage;
  if (action.type==='loadTube') {
    if (tube.state && tube.state!=='empty') return failure('The tube is occupied.');
    if (!tubeAllows(tube,ammo)) return failure('This tube does not accept that weapon.');
    if (!(stocks?.[ammo]>0)) return failure('The magazine is empty.');
    --stocks[ammo];
    ship.torpedoes = stocks.homing ?? 0;
    tube.type = ammo;
    tube.state = 'loading';
    tube.delay = tube.load_time ?? 8;
    return success();
  }
  if (tube.state!=='loaded' || !Object.hasOwn(ORDNANCE,tube.type)) return failure('Wait for the tube to load.');
  if (action.type==='unloadTube') {
    tube.state = 'unloading';
    tube.delay = tube.load_time ?? 8;
    return success();
  }
  if (action.type!=='fireTube') return failure('Unknown tube operation.');
  if (!canFire(ship)) return failure('Disengage warp and undock before firing.');
  if (action.heading!=null && !finite(action.heading)) return failure('Select a valid bearing.');
  const target = targetOf(engine,ship);
  noteClassicOffense(engine,ship,target);
  if (tube.type==='hvli') {
    tube.state = 'firing';
    tube.fireCount = 5;
    tube.delay = 0;
  } else {
    const aim = action.heading ?? ship.classicMissileAim ?? firingSolution(ship,tube,target);
    launch(engine,ship,tube,i,target,finite(aim) ? normalizeHeading(aim) : tubeBearing(ship,tube));
    clearTube(tube);
  }
  return success();
}

function launch(engine,ship,tube,i,target,aim) {
  const at = muzzle(ship,tube), heading = tubeBearing(ship,tube), scale = tubeScale(tube), type = tube.type;
  const data = ORDNANCE[type];
  let p;
  if (type==='mine') {
    p = spawnClassicMine(engine,{...at,owner:ship,heading,categoryModifier:scale});
  } else {
    p = {id:'missile-'+(++engine.markId),classicType:missileTypes[type],type,from:ship.id,to:target?.id ?? null,
      faction:ship.faction,attacker:engine.attacker(ship.id),...at,heading,aim,scale,age:0,speed:data.speed/scale,
      lifetime:data.lifetime*scale,collisionBox:[.1,.3]};
    engine.projectiles.push(p);
  }
  const src = {id:ship.id,...at};
  engine.emit('fire',src,target ? endpoint(target) : endpoint(p),{weapon:type,projectile:p.id,heading,scale,offset:tube.position});
  engine.scenario.onMissileLaunch?.(engine,ship.id,p,i);
}

function tickTubes(engine,ship,dt) {
  const effectiveness = classicEffectiveness(ship,'missilesystem');
  for (const [i,tube] of ship.classicWeaponTubes.entries()) {
    if (!tube || tube.state==='empty' || tube.state==='loaded') continue;
    if (tube.delay>1e-8) {
      tube.delay = Math.max(0,tube.delay - dt*effectiveness);
      continue;
    }
    tube.delay = 0;
    if (tube.state==='loading') tube.state = 'loaded';
    else if (tube.state==='unloading') {
      const stocks = ship.classicWeaponStorage, type = tube.type;
      if ((stocks[type] ?? 0)<ship.classicWeaponStorageMax?.[type]) stocks[type] = (stocks[type] ?? 0)+1;
      ship.torpedoes = stocks.homing ?? 0;
      clearTube(tube);
    } else if (tube.state==='firing') {
      launch(engine,ship,tube,i,null,0);
      if (--tube.fireCount>0) tube.delay = 1.5;
      else clearTube(tube);
    }
  }
}

function tickBeams(engine,ship,target,dt) {
  const effectiveness = classicEffectiveness(ship,'beamweapons');
  const engage = target && canFire(ship) && combatRelation(engine,ship,target)==='hostile';
  for (const mount of ship.classicBeamWeapons) {
    if (!mount) continue;
    if (mount.cooldown>0) mount.cooldown = Math.max(0,mount.cooldown-dt*effectiveness);
    if (!target || target.classicDestroyed || engine.state.outcome || engine.getObject(target.id)!==target) continue;
    const home = mount.turret_direction ?? 0;
    const rotation = (mount.turret_rotation_rate ?? 0)*effectiveness;
    mount.direction ??= 0;
    const turn = diff => { mount.direction += clamp(diff,-rotation,rotation); };
    if (!engage || !(mount.range>0)) {
      if (mount.turret_arc>0 && rotation>0) turn(angleDifference(mount.direction,home));
      continue;
    }
    const start = muzzle(ship,mount), reach = mount.range/100;
    const separation = distance(start,target)-radius(target);
    if (separation>=1.3*reach) continue;
    const angle = bearing(start,target), diff = angleDifference(ship.heading+mount.direction,angle);
    if (mount.turret_arc>0 && rotation>0) {
      turn(Math.abs(angleDifference(ship.heading+home,angle))<mount.turret_arc/2 ? diff : angleDifference(mount.direction,home));
    }
    if (separation>=reach || mount.cooldown>1e-8 || !(Math.abs(diff)<mount.arc/2)
      || !useClassicEnergy(ship,mount.energy_per_fire ?? mount.energy_per_beam_fire ?? 3)) continue;
    addClassicHeat(ship,'beamweapons',mount.heat_per_fire ?? mount.heat_per_beam_fire ?? .02);
    noteClassicOffense(engine,ship,target);
    mount.cooldown = mount.cycle_time ?? 0;
    const length = distance(ship,target) || 1, ratio = radius(target)/length;
    const hit = {id:target.id,x:target.x+(ship.x-target.x)*ratio,y:target.y+(ship.y-target.y)*ratio};
    engine.emit('fire',{id:ship.id,...start},hit,{weapon:'beam',...start,tx:hit.x,ty:hit.y,offset:mount.position,
      color:mount.arc_color_fire ?? [255,255,0,128],texture:mount.texture ?? 'texture/beam_orange.png',duration:mount.duration ?? .5,damage:mount.damage});
    engine.damage(target.id,mount.damage,ship.id,'beam',{id:ship.id,x:hit.x,y:hit.y,frequency:ship.beamFrequency,
      damageType:mount.damage_type ?? 'energy',systemTarget:ship.subsystem});
  }
}

function aiSolution(engine,ship,tube,target,range,ships) {
  if (target.classicType==='ScanProbe') return Infinity;
  const direction = tubeBearing(ship,tube), explosive = tube.type==='nuke'||tube.type==='emp';
  if (explosive && range<11) return Infinity;
  const search = Math.min((ship.classicProperties?.shortRangeRadarRange ?? 5000)/100,range+5);
  // Only a hull in the launch cone or blast area can veto this shot.
  // Most contacts never need a faction lookup or an angle calculation.
  const reach2=search*search, dx=Math.sin(direction*rad), dy=Math.cos(direction*rad);
  for (const body of ships) {
    if (body===ship || body===target) continue;
    const x=body.x-ship.x, y=body.y-ship.y;
    const range2=x*x+y*y;
    const inCone=range2<reach2 && (range2===0 ? Math.abs(angleDifference(direction,bearing(ship,body)))<5
      : x*dx+y*dy>0 && Math.abs(x*dy-y*dx) < (x*dx+y*dy)*tan5);
    if (!inCone && !(explosive && (body.x-target.x)**2+(body.y-target.y)**2<(11+radius(body))**2)) continue;
    if (hasHull(body) && combatRelation(engine,ship,body)!=='hostile') return Infinity;
  }
  if (tube.type==='hvli') {
    const d = Math.abs(angleDifference(direction,bearing(ship,target)));
    return d<80 && range*Math.tan(d*rad)<radius(target)*2 ? direction : Infinity;
  }
  return firingSolution(ship,tube,target);
}

// Reuse one broad phase across all launch tubes in this weapon tick. A Lua
// hook can move another hull in the middle of a volley, so retain live linear
// checks for missions with callbacks. The exact cone and blast tests, and the
// firing order, stay the same.
function missileBlockers(world,ships) {
  if (ships.length<150 || world.some(body=>body.classicCallbacks)) return ()=>ships;
  let nearby, maxRadius=0;
  return (ship,tubes,range)=>{
    if (!nearby) {
      nearby=pointIndex(ships,16);
      for (const body of ships) maxRadius=Math.max(maxRadius,Math.abs(radius(body)));
    }
    const search=Math.abs(Math.min((ship.classicProperties?.shortRangeRadarRange ?? 5000)/100,range+5));
    const blast=tubes.some(t=>t?.state==='loaded' && (t.type==='nuke'||t.type==='emp'));
    return nearby(ship,blast?Math.max(search,range+11+maxRadius):search);
  };
}

function tickAIWeapons(engine,ship,rt,target,blockers,dt) {
  rt.missileDelay = Math.max(0,(rt.missileDelay ?? 0)-dt);
  const tubes = ship.classicWeaponTubes;
  for (const [i,tube] of tubes.entries()) {
    if (!tube || tube.state!=='empty') continue;
    const ammo = loadOrder.find(type => tubeAllows(tube,type) && ship.classicWeaponStorage?.[type]>0);
    if (ammo) classicTubeAction(engine,ship,{type:'loadTube',tube:i,ammo});
  }
  if (!target || !canFire(ship) || rt.missileVolley===false || rt.missileDelay>0) return;
  const range = distance(ship,target);
  if (range>=(rt.missileFireRange ?? 45)) return;
  let fired = 0, candidates;
  for (const [i,tube] of tubes.entries()) {
    if (tube?.state!=='loaded') continue;
    candidates??=blockers(ship,tubes,range);
    const solution = aiSolution(engine,ship,tube,target,range,candidates);
    if (!finite(solution)) continue;
    const spread = (fired%2 ? -(fired+1) : fired)*10;
    const status = classicTubeAction(engine,ship,{type:'fireTube',tube:i,heading:solution+spread});
    if (!status.ok) continue;
    ++fired;
    if (!rt.missileVolley) {
      rt.missileDelay = (tube.load_time ?? 8)/tubes.length/2;
      break;
    }
  }
}

export function tickClassicWeapons(engine,dt) {
  const world=classicWorldObjects(engine);
  const ships = world.filter(o=>!o.internalDocked && (o===engine.state.player || o.classicShieldMax?.length || o.classicBeamWeapons?.length || o.classicWeaponTubes?.length));
  const blockers=missileBlockers(world,ships);
  for (const ship of ships) {
    if (engine.state.outcome) break;
    if (ship.classicDestroyed || engine.getObject(ship.id)!==ship) continue;
    tickShields(engine,ship,dt);
    const target = targetOf(engine,ship);
    if (ship.classicBeamWeapons?.length) tickBeams(engine,ship,target,dt);
    if (ship.classicWeaponTubes?.length) {
      tickTubes(engine,ship,dt);
      const rt = engine.npcs.get(ship.id);
      if (rt && ship.classicType==='CpuShip' && ship.legacyOrder) tickAIWeapons(engine,ship,rt,target,blockers,dt);
    }
  }
}

function detonate(engine,p,hit,targets) {
  if (p.classicExplosionDisabled) return;
  const data = ORDNANCE[p.type], custom = p.classicExplosionOnTouch;
  const blast = custom?.blastRange ?? data.blast*p.scale;
  const center = custom?.damageAtCenter ?? data.damage*p.scale;
  const edge = custom?.damageAtEdge ?? (data.area ? 30*p.scale : center);
  const damageType = custom?.damageType ?? (p.type==='emp' ? 'emp' : 'kinetic');
  const owner = custom ? custom.owner ?? 'environment' : p.from;
  const attacker = owner===p.from ? p.attacker : engine.attacker(owner);
  const origin = {id:owner,x:p.x,y:p.y,attacker,damageType};
  // A small impact transfers its energy to one hull. A timeout or a blast
  // larger than 100 metres uses the source's area damage and falloff rules.
  if (blast>1 || !hit) {
    for (const target of targets) {
      if (engine.getObject(target.id)!==target || !hasHull(target)) continue;
      const d = Math.max(0,distance(p,target)-radius(target)-blast*.5);
      if (d>=blast*.5) continue;
      engine.damage(target.id,center-(center-edge)*d/(blast*.5),owner,p.type,origin);
    }
    if (damageType==='emp' || damageType==='energy') {
      for (const other of engine.projectiles) {
        if (other!==p && distance(p,other)<blast+.1) other.destroyed = true;
      }
    }
  } else if (hasHull(hit)) {
    const delay=custom?.fullDamageAfter ?? (p.type==='hvli' ? 10*p.scale/data.speed : 0);
    const ramp=delay>0 ? Math.min(1,p.age/delay) : 1;
    engine.damage(hit.id,ramp*center,owner,p.type,origin);
  }
  const sound=custom?.sound;
  const sfx=typeof sound==='string' && /^sfx\/[a-z0-9_./ -]+\.(?:wav|ogg)$/i.test(sound) && !sound.includes('..');
  const electrical=damageType==='emp';
  engine.emit('explosion',endpoint(p),endpoint(p),{weapon:p.type,x:p.x,y:p.y,size:blast,electrical,
    explosionStyle:explosionStyleFor({...p,electrical}),...(sfx&&{sound})});
}

// A broad phase for salvos. Reach includes motion of both bodies over the
// whole step. Keep outsize stations, planets and warping bodies separate so
// a single large bound cannot turn every search into a full-fleet scan.
function missileIndex(bodies,count) {
  if (count<12 || bodies.length<100) return null;
  const nearby=[],large=[];
  let margin=0;
  for (const b of bodies) {
    if (b.reach>8) large.push(b);
    else { nearby.push(b); margin=Math.max(margin,b.reach); }
  }
  const query=pointIndex(nearby,10);
  return (p,range)=>{
    const list=query(p,range+margin);
    return large.length ? list.concat(large) : list;
  };
}

export function tickClassicProjectiles(engine,dt,starts) {
  if (!engine.projectiles.length || dt<=0) return;
  const targets = classicWorldObjects(engine).filter(o=>!o.internalDocked && (hasHull(o)||o.kind==='planet'));
  const bodies = [];
  for (const o of targets) {
    const r = collisionRadius(o);
    if (!r) continue;
    const s = starts?.get(o.id) ?? o;
    const dx=o.x-s.x, dy=o.y-s.y;
    bodies.push({o,x:s.x,y:s.y,vx:dx/dt,vy:dy/dt,radius:r,box:boxShape(o),
      reach:r+Math.max(Math.abs(dx),Math.abs(dy)),index:bodies.length});
  }
  const query=missileIndex(bodies,engine.projectiles.length);
  for (const p of [...engine.projectiles]) {
    if (p.destroyed || engine.state.outcome) continue;
    const data = ORDNANCE[p.type];
    if (!data) {p.destroyed=true; continue;}
    const flight=p.classicMissileFlight, homing=p.classicMissileHoming, touch=p.classicExplosionOnTouch;
    // A missile's flight component and lifetime have separate clocks.
    // A positive flight timeout cuts the motor. Zero is unlimited.
    if (flight?.timeout>0) {
      flight.timeout=Math.max(0,flight.timeout-dt);
      if (!flight.timeout) {
        p.speed=0;
        delete p.classicMissileFlight;
        p.classicFlightDisabled=true;
      }
    }
    const speed = p.classicFlightDisabled ? 0 : p.speed;
    const body = {x:p.x,y:p.y,vx:Math.sin(p.heading*rad)*speed,vy:Math.cos(p.heading*rad)*speed,
      box:boxShape(p),radius:collisionRadius(p),sensor:true};
    let travel = Math.min(dt,Math.max(0,p.lifetime-p.age)), hit, hitIndex=-1;
    const owner=touch ? touch.owner : p.from;
    if (!p.classicExplosionDisabled && body.radius) {
      const range=body.radius+travel*Math.abs(speed);
      for (const b of query ? query(p,range) : bodies) {
        const reach = b.reach+range;
        if (Math.abs(b.x-p.x)>reach || Math.abs(b.y-p.y)>reach) continue;
        if (b.o.id===owner || b.o.classicDestroyed || engine.getObject(b.o.id)!==b.o) continue;
        const time = shapeContactTime(body,b,travel);
        if (time<travel || time===travel && b.index>hitIndex) { travel=time; hit=b.o; hitIndex=b.index; }
      }
    }
    if (!p.classicHomingDisabled && (homing || data.rate)) {
      const target = engine.getObject(p.to);
      if (target && !target.classicDestroyed && distance(target,p)<(homing?.range??data.seeker)+.1) p.aim = bearing(p,target);
      if (homing) { homing.aim=p.aim; homing.target=p.to; }
      const rate=homing?.turnRate??data.rate/p.scale;
      p.heading = normalizeHeading(p.heading+clamp(angleDifference(p.heading,p.aim),-1,1)*travel*rate);
    }
    p.x += body.vx*travel; p.y += body.vy*travel;
    p.age += travel;
    if (hit || p.age>=p.lifetime-1e-8) {
      p.destroyed = true;
      if (hit || (p.classicExplodeOnTimeout??data.area)) detonate(engine,p,hit,targets);
      engine.scenario.onMissileEnd?.(engine,p,hit?.id);
    }
  }
  engine.projectiles = engine.projectiles.filter(p=>!p.destroyed);
}
