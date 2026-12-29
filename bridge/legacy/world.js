import { validateScriptName } from './metadata.js';
import { approachPoint, deckBusy, enterHangar, fitHangar, clearance, freeBays } from '../server/sim/hangars.js';
import { setHangarCrew } from '../server/sim/hangar-crew.js';
import { fieldStyles } from '../client/hangars.js';
import { queueHangarEvent, clearHangarEvents, hangarEventQueue } from '../server/sim/hangar-events.js';
import { managedShips, setHangarTraffic, scheduleShip, cancelRoute } from '../server/sim/hangar-traffic.js';
import { canClassicDock } from '../server/sim/classic-flight.js';
import { relation } from '../server/sim/classic-ai.js';
import { registerHail } from '../server/sim/hail-actors.js';
import { cancelChoice, queueChoice } from '../server/sim/script-choices.js';
import { callPlayer, acceptClassicChat, sendClassicChat } from '../server/sim/classic-comms.js';
import { models, templates } from './catalog-data.js';
import { ecsHelpers, initialRelations, sectorName, sectorCoordinates } from './ecs-compat.js';
import { hasNativeComponent, componentNames, readNativeComponent, setNativeComponent, clearNativeComponents, releaseNativeComponents } from './component-state.js';
import { classicSystem, configureClassicSystems, syncGroupedSystems } from '../server/sim/classic-systems.js';
import { startClassicJump, abortClassicJump, setClassicManeuver, requestClassicDock, abortClassicDock, undockClassic } from '../server/sim/classic-flight.js';
import { classicScanState, setClassicScanState, startClassicScan, cancelClassicScan, linkClassicProbe, launchClassicProbe, classicRadarBlocked } from '../server/sim/classic-science.js';
import { classicBridge, classicCrewRoles, classicMultiCrew, primaryClassicShip, rememberClassicObserver, classicRoleAllowed, classicNativePositionAllowed } from '../server/sim/classic-crews.js';
import { classicTubeAction } from '../server/sim/classic-weapons.js';
import { firingSolution, tubeBearing } from '../client/classic-ballistics.js';
import { driveSet } from '../client/classic-rules.js';
import { missionConsole, nativePosition } from '../client/classic-roles.js';
import { explosionStyleFor, shieldStyleFor } from '../client/combat-styles.js';
import { setStyleOverride, validStyleOverride } from '../server/sim/combat-style.js';
import { addClassicWaypoint, classicWaypointLabel, moveClassicWaypoint, removeWaypointAt } from '../server/sim/classic-waypoints.js';
import { activateClassicSelfDestruct, cancelClassicSelfDestruct, confirmClassicSelfDestruct } from '../server/sim/classic-selfdestruct.js';

export const SCALE = 100;
const MAX_COORD = 100000000;
const MAX_CONTACTS = 8192;
const MAX_SCENERY = 8192;
const MAX_TOTAL_ENTITIES = 20000;
const MAX_SOUND_CUES = 32;
const normalize = angle => ((angle % 360) + 360) % 360;
const percent = (v, max) => max > 0 ? Math.max(0, Math.min(100, 100 * v / max)) : 0;
const fromPercent = (v, max) => (v ?? 0) / 100 * max;
const range = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
const num = (v, fallback = 0) => typeof v === 'number' && Number.isFinite(v) ? v : fallback;
const clipText = (v, max = 4000) => String(v ?? '').slice(0, max);
const coords = (x, y) => ({ x: range(x, -MAX_COORD, MAX_COORD) / SCALE, y: -range(y, -MAX_COORD, MAX_COORD) / SCALE });
const nativeCoords = o => [o.x * SCALE, -o.y * SCALE];
const list = v => Array.isArray(v) ? v : Object.entries(v??{}).filter(([key])=>/^\d+$/.test(key)).sort(([a],[b])=>Number(a)-Number(b)).map(([,value])=>value);
const total = a => list(a).reduce((sum, n) => sum + num(n), 0);
const weapon = v => String(v).toLowerCase();
const weaponKinds=new Set(['homing','nuke','mine','emp','hvli']);
const idName = id => /^[a-zA-Z0-9_-]{1,80}$/.test(id ?? '');
const styleShip = o => o.kind==='ship' || o.kind==='station' || o.classicRawEntity;

function setShieldsUp(engine,o,enabled) {
  if (o.shieldsUp!==undefined && o.shieldsUp!==enabled && engine.state.time>0) o.shieldChangedAt=engine.state.time;
  o.shieldsUp=enabled;
}

const alliedFactions = ['Human Navy', 'TSN', 'USN', 'CUF'];
const factions = ['Independent','Human Navy','Kraylor','Arlenians','Exuari','Ghosts','Ktlitans','TSN','USN','CUF'];
const enemies = [
  ['Human Navy','Kraylor'], ['Kraylor','Arlenians'], ['Human Navy','Exuari'], ['Independent','Exuari'],
  ['Kraylor','Exuari'], ['Arlenians','Exuari'], ['Human Navy','Ghosts'], ['Human Navy','Ktlitans'],
  ['Exuari','Ktlitans'], ['Kraylor','Ktlitans'], ['TSN','Kraylor'], ['TSN','Exuari'], ['TSN','Arlenians'],
  ['TSN','Ktlitans'], ['USN','Exuari'], ['USN','Ghosts'], ['USN','Ktlitans'], ['TSN','USN'],
  ['CUF','Exuari'], ['CUF','Kraylor'], ['CUF','Ghosts']
];
export function factionRelation(a,b) {
  if (!a || !b) return 'neutral';
  if (a === b && a !== 'Independent') return 'ally';
  if (enemies.some(([x,y]) => x===a && y===b || x===b && y===a)) return 'hostile';
  if (alliedFactions.includes(a) && alliedFactions.includes(b)) return 'ally';
  return 'neutral';
}
const entityKind = {
  PlayerSpaceship:'ship', CpuShip:'ship', SpaceStation:'station', Planet:'planet', Asteroid:'asteroid',
  VisualAsteroid:'asteroid', Nebula:'beacon', BlackHole:'beacon', WormHole:'beacon', Mine:'beacon',
  Artifact:'beacon', SupplyDrop:'beacon', WarpJammer:'station', Zone:'beacon', ScanProbe:'beacon',
  ExplosionEffect:'beacon', ElectricExplosionEffect:'beacon', BeamEffect:'beacon', Missile:'ship', Entity:'beacon',
};
const backdrop = new Set(['VisualAsteroid','ExplosionEffect','ElectricExplosionEffect','BeamEffect']);
const defaults = {
  Asteroid:{radius:1.2,collisionRadius:1.2,sensor:true,fixed:true},
  VisualAsteroid:{radius:1.2,z:5,collidable:false,fixed:true},
  Nebula:{radius:50,radarBlockRadius:50,collidable:false,fixed:true},
  BlackHole:{radius:50,gravityRadius:50,gravityDamage:true,collidable:false,fixed:true},
  WormHole:{radius:25,gravityRadius:25,gravityDamage:false,collidable:false,fixed:true},
  Mine:{radius:6,collisionRadius:6,sensor:true,fixed:true},
  Planet:{radius:50,cloudRadius:52,atmosphereRadius:60,collisionRadius:50,fixed:true,z:0},
  Artifact:{radius:1,collisionRadius:1,sensor:true,fixed:true},
  SupplyDrop:{radius:.5,collisionRadius:.5,sensor:false,fixed:false,pickup:true,classicModel:'ammo_box'},
  WarpJammer:{radius:1.5,collisionRadius:1.5,warpJammerRadius:70,fixed:false,classicModel:'shield_generator',classicHullMax:50},
  Zone:{radius:0,collidable:false,fixed:true},
  ScanProbe:{classicModel:'SensorBuoyMKI',radius:.15,collisionRadius:.15,sensor:true,classicHullMax:1,classicProbeLifetime:600,classicProbeSpeed:10,classicShareRadar:true,classicScanDefault:'full'},
  ExplosionEffect:{radius:.01,collidable:false,lifetimeDuration:2},ElectricExplosionEffect:{radius:.01,collidable:false,lifetimeDuration:2},
  BeamEffect:{radius:1.2,collidable:false,lifetimeDuration:1,classicEffectTexture:'texture/beam_orange.png'}, Entity:{classicRawEntity:true,classicHasTransform:false,classicHidden:true,classicHasHull:false,collidable:false},
};
const orderKeys = {
  orderIdle:'idle', orderRoaming:'roaming', orderRoamingAt:'roaming', orderStandGround:'standGround',
  orderDefendLocation:'defendLocation', orderDefendTarget:'defendTarget', orderFlyFormation:'formation',
  orderFlyTowards:'flyTowards', orderFlyTowardsBlind:'flyTowardsBlind', orderAttack:'attack', orderDock:'dock', orderRetreat:'retreat',
};
const orderLabels = {
  idle:'Idle', roaming:'Roaming', standGround:'Stand Ground', defendLocation:'Defend Location', defendTarget:'Defend Target',
  formation:'Fly in formation', flyTowards:'Fly towards', flyTowardsBlind:'Fly towards (ignore all)', attack:'Attack', dock:'Dock', retreat:'Retreat'
};
const systemProperties={
  Health:'health',HealthMax:'healthMax',Heat:'heat',Power:'power',Coolant:'coolant',
  HackedLevel:'hacked',PowerRate:'powerRate',CoolantRate:'coolantRate',HeatRate:'heatRate',PowerFactor:'powerFactor'
};
const percentageSystemProperties=new Set(['health','healthMax','heat','power','powerRequest','hacked']);
function modelRadius(model) {
  const value=model?.physics?.size;
  return Array.isArray(value) ? Math.max(...value.map(n=>num(n)))/2 : num(value);
}
const capFor = kind => ['CpuShip','PlayerSpaceship'].includes(kind);
const classis = (o, type) => o?.classicType === type;
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const fieldName = name => name.charAt(3).toLowerCase()+name.slice(4);
function props(o) { return o.classicProperties ??= {}; }
function shieldMax(o) { return o.classicShieldMax ?? []; }
function shieldLevels(o) { return o.classicShieldLevels ?? shieldMax(o).map(max=>fromPercent(o.shields,max)); }
function updateShields(o,levels=shieldLevels(o)) {
  o.classicShieldLevels=levels;
  o.shields=percent(total(levels),total(shieldMax(o)));
}
function hullMax(o) { return o.classicHullMax ?? 100; }
function energyMax(o) { return o.classicEnergyMax ?? 1000; }
const scanAlias={none:'none',not:'none',notscanned:'none',fof:'fof',friendorfoeidentified:'fof',simple:'simple',simplescan:'simple',full:'full',fullscan:'full'};
const isScanned=state=>state==='simple'||state==='full';
const scanStateArg=value=>{const name=String(value).toLowerCase();if(!Object.hasOwn(scanAlias,name))throw Error('Unknown scan state type: '+name);return scanAlias[name];};
const descriptionState=value=>{const name=String(value??'full').toLowerCase();return Object.hasOwn(scanAlias,name)?scanAlias[name]:'full';};
function stocks(o) { return o.classicWeaponStorage ??= {}; }
function maxStocks(o) { return o.classicWeaponStorageMax ??= {}; }

export class LegacyWorld {
  constructor(engine, metadata, settings) {
    this.engine = engine;
    this.metadata = metadata;
    this.settings = settings;
    engine.story.legacy ??= { serial:0, players:[], ready:[], created:0, allowNew:true, entityMap:{}, controlled:null };
    this.tombstones=new Map();
    this.invalidateRelations();
    engine.state.classicPlayerShips??=[];
    engine.state.classicGM ??= { buttons:[],click:false };
    engine.state.classicControls ??= [];
    engine.state.legacyScenery ??= [];
    engine.state.classic = true;
  }
  get store() { return this.engine.story.legacy; }
  factionNames() {return [...new Set([...factions,...(this.store.factions??[])])];}
  gmCatalog() {
    const kinds=['Artifact','WarpJammer','Mine','SupplyDrop','ScanProbe','Asteroid','VisualAsteroid','Planet','BlackHole','Nebula','WormHole','PlayerSpaceship','SpaceStation','CpuShip'];
    const types=Object.entries(templates).filter(([,t])=>!t.__hidden).map(([id,t])=>({id,label:t.typename?.localized??id,kind:t.__type==='station'?'SpaceStation':t.__type==='playership'?'PlayerSpaceship':'CpuShip'}));
    return {kinds,templates:types,factions:this.factionNames(),orders:[...new Set([...Object.values(orderKeys),'roamingAt'])]};
  }
  gmObject(id) {return this.object(this.logicalId(id));}
  physicalId(id) { return this.store.entityMap&&Object.hasOwn(this.store.entityMap,id)?this.store.entityMap[id]:id; }
  logicalId(id) {
    if(!idName(id))return null;
    const o=this.engine.getObject(id);
    return o?.classicEntityId??id;
  }
  object(id) {
    if (!idName(id)) return undefined;
    if (this.tombstones.has(id)) return this.tombstones.get(id);
    const crew=/^repair-crew-(.+)-(\d+)$/.exec(id);
    if(crew){const ship=this.object(crew[1]),member=ship?.classicRepairCrew?.find(c=>c.id===Number(crew[2]));return member?{id,classicType:'InternalCrew',classicCrewRef:member,classicCrewShip:ship}:undefined;}
    const logical=id;
    id=this.physicalId(id);
    if (id==='player' && !this.store.players.includes(logical)) return undefined;
    const scenery=this.engine.state.legacyScenery;
    if(this.sceneryArray!==scenery||this.sceneryIndexSize!==scenery.length) {
      this.sceneryArray=scenery;this.sceneryIndex=new Map(scenery.map(o=>[o.id,o]));this.sceneryIndexSize=scenery.length;
    }
    const value = this.engine.getObject(id) ?? this.sceneryIndex.get(id) ?? this.engine.projectiles.find(projectile=>projectile.id===id);
    return value && !value.classicDestroyed ? value : undefined;
  }
  objects() {
    const first=this.engine.state.player;
    return [this.store.players.includes(first.classicEntityId??first.id)?first:null, ...this.engine.state.objects, ...this.engine.state.legacyScenery, ...this.engine.projectiles.filter(projectile=>projectile.id&&projectile.classicType)].filter(o=>o && !o.classicDestroyed);
  }
  contactIds() { return this.objects().filter(o=>o.classicHasTransform!==false).map(o=>o.classicEntityId??o.id); }
  near(o,other,radius) {if(radius<=0||other.classicHasTransform===false)return false;const dx=o.x-other.x,dy=o.y-other.y;return dx*dx+dy*dy<radius*radius;}
  invalidateRelations() {this.relationCache=new Map();this.relationEntries=0;}
  relation(a,b) {
    let row=this.relationCache.get(a);
    if(row?.has(b))return row.get(b);
    if(this.relationEntries>=4096){this.invalidateRelations();row=null;}
    if(!row){row=new Map();this.relationCache.set(a,row);}
    const key=JSON.stringify([a,b]),relation=this.store.relations?.[key]??initialRelations[key]??factionRelation(a,b);
    row.set(b,relation);this.relationEntries++;
    return relation;
  }
  setRelation(o) {
    if (o.id==='player') {
      for (const object of this.engine.state.objects) object.relation=this.relation(object.faction,o.faction);
    } else o.relation=this.relation(o.faction,this.engine.state.player.faction);
  }
  assignModel(o, name) {
    if (o.berth) throw Error('Undock before changing the model of a ship in a hangar.');
    const model=Object.hasOwn(models,name)?models[name]:null;
    if (!model) throw Error(`Unknown EmptyEpsilon model: ${name}`);
    o.classicModel=name;
    if(model.physics) {
      const type=String(model.physics.type??'dynamic').toLowerCase();
      o.collidable=true;o.fixed=type==='static';o.sensor=type==='sensor';
      o.radius=o.collisionRadius=modelRadius(model)/SCALE;
      if(Array.isArray(model.physics.size))o.collisionBox=model.physics.size.map(n=>num(n)/SCALE);
      else delete o.collisionBox;
    }
    const data=model.mesh_render;
    if(data?.mesh_offset)o.classicRenderOffset=data.mesh_offset;
    else if(data)delete o.classicRenderOffset;
    if(o.hangar)fitHangar(o,o.hangar,o.hangarLimit);
  }
  template(o,name) {
    if (o.berth) throw Error('Undock before changing the template of a ship in a hangar.');
    const t=Object.hasOwn(templates,name)?templates[name]:null;
    if (!t) throw Error(`Unknown EmptyEpsilon ship template: ${name}`);
    const hadTemplate=!!o.classicTemplate;
    o.classicTemplate=name;
    if(o.classicECSComponents)for(const key of Object.keys(t))if(o.classicECSComponents[key]===null)delete o.classicECSComponents[key];
    if(t.ai_controller&&!o.legacyOrder)o.legacyOrder='idle';
    o.radarTrace=t.radar_trace?.icon??o.radarTrace;
    o.name=o.classicCallSignSet ? o.name : `${name} ${o.id==='player'?'1':o.id.replace('legacy-','')}`;
    if (t.__model_data_name) this.assignModel(o,t.__model_data_name);
    if(t.__type==='station')o.fixed=true;
    o.description=t.__description ?? name;
    o.classicDescriptions={none:'',fof:'',simple:'',full:''};
    o.classicHasHull=!!t.hull;o.classicHullMax=t.hull?.max ?? 100;
    o.hull=percent(t.hull?.current ?? o.classicHullMax,o.classicHullMax);
    o.classicHasShields=t.shields!==undefined;o.classicShieldMax=list(t.shields).map(shield=>num(shield.max));
    o.classicShieldLevels=list(t.shields).map(shield=>num(shield.level,shield.max));
    const up=t.__type!=='playership'&&o.classicShieldMax.length>0;
    if(hadTemplate)setShieldsUp(this.engine,o,up);else o.shieldsUp=up;
    updateShields(o,o.classicShieldLevels);
    const npc=this.engine.npcs.get(o.id);
    if (npc) npc.maxShields=o.shields;
    const impulse=t.impulse_engine;
    if (impulse) {
      o.impulseMaxSpeed=num(impulse.max_speed_forward,500)/SCALE;
      o.reverseMaxSpeed=num(impulse.max_speed_reverse,500)/SCALE;
      o.acceleration=num(impulse.acceleration_forward,20)/SCALE;
      o.reverseAcceleration=num(impulse.acceleration_reverse,20)/SCALE;
      if(o.id!=='player'&&o.classicType!=='PlayerSpaceship') o.speed=o.impulseMaxSpeed;
    }
    o.rotationRate=t.maneuvering_thrusters?.speed ?? 10;
    o.classicImpulseSound=t.impulse_engine?.sound??null;
    o.classicWarpDrive=!!t.warp_drive;
    o.warpSpeed=num(t.warp_drive?.speed_per_level)/SCALE;
    o.classicJumpDrive=!!t.jump_drive;
    o.classicJumpRange=[num(t.jump_drive?.min_distance,5000),num(t.jump_drive?.max_distance,50000)];
    o.classicJumpDriveCharge=t.jump_drive?.charge ?? o.classicJumpRange[1];
    o.classicEnergyMax=t.reactor?.max_energy ?? 1000;
    o.energy=percent(t.reactor?.energy ?? o.classicEnergyMax,o.classicEnergyMax);
    o.classicBeamWeapons=structuredClone(list(t.beam_weapons));
    o.fireRange=Math.max(0,...o.classicBeamWeapons.map(beam=>num(beam.range)/SCALE));
    o.damage=Math.max(0,...o.classicBeamWeapons.map(beam=>num(beam.damage)));
    o.classicWeaponTubes=Object.entries(t.missile_tubes??{}).filter(([key])=>/^\d+$/.test(key)).sort(([a],[b])=>Number(a)-Number(b)).map(([,tube])=>({state:'empty',delay:0,...structuredClone(tube)}));
    const entries=Object.entries(t.missile_tubes ?? {}).filter(([key])=>key.startsWith("storage_"));
    o.classicWeaponStorage={}; o.classicWeaponStorageMax={};
    for(const [storageKey,val] of entries) {
      const key=storageKey.slice(8);
      if(typeof val==='number') { o.classicWeaponStorage[weapon(key)]=val; o.classicWeaponStorageMax[weapon(key)]=t.missile_tubes["max_"+key]??val; }
      else if(typeof val==='object') {
        const k=weapon(val.type??key);
        o.classicWeaponStorage[k]=num(val.amount??val.current??val.max);
        o.classicWeaponStorageMax[k]=num(val.max??val.amount);
      }
    }
    o.torpedoes=stocks(o).homing ?? 0;
    o.classicProperties={...props(o),
      repairCrewCount:t.__repair_crew_count??3, maxCoolant:10, canScan:!!t.science_scanner,
      canHack:!!t.hacking_device, canDock:!!t.docking_port, canCombatManeuver:!!t.combat_maneuvering_thrusters,
      canSelfDestruct:!!t.self_destruct,canLaunchProbe:!!t.scan_probe_launcher,
      sharesEnergyWithDocked:!!t.docking_bay?.share_energy,repairDocked:!!t.docking_bay?.repair,
      restocksScanProbes:!!t.docking_bay?.restock_probes,restocksMissilesDocked:!!t.docking_bay?.restock_missiles,
      shortRangeRadarRange:t.long_range_radar?.short_range??5000,longRangeRadarRange:t.long_range_radar?.long_range??30000,
      ai:t.ai_controller?.new_name??'default',commsScript:props(o).commsScript??t.comms_receiver?.script??'',typeName:name };
    o.repairsDocked=!!t.docking_bay?.repair; o.sharesEnergyWithDocked=!!t.docking_bay?.share_energy; o.restocksScanProbes=!!t.docking_bay?.restock_probes;
    configureClassicSystems(o,t);
    if(o.hangar)fitHangar(o,o.hangar,o.hangarLimit);
    if(o.classicType==='PlayerSpaceship'){
      o.course=o.heading;o.classicRotationTargetActive=false;delete o.classicRotationRequest;
      // Apply the optional host loadout at template time. Preserve all
      // matching native component settings and any subsequent Lua changes.
      const drives=this.playerDrives(t);
      const warp=drives==='both'||drives==='warp', jump=drives==='both'||drives==='jump';
      if(warp!==o.classicWarpDrive)this.setWarpDrive(o,warp);
      if(jump!==o.classicJumpDrive)this.setJumpDrive(o,jump);
      this.updatePlayers();
    }
    return o;
  }
  spawn(type) {
    if(!Object.hasOwn(entityKind,type)) throw Error(`Unsupported EmptyEpsilon entity ${type}.`);
    if (++this.store.created > MAX_TOTAL_ENTITIES) throw Error('Lua mission has exceeded its entity creation limit.');
    const first=type==='PlayerSpaceship' && !this.store.players.length;
    if (!first && !backdrop.has(type) && this.engine.state.objects.length>=MAX_CONTACTS) throw Error('Lua scenario has too many active space objects.');
    if (backdrop.has(type) && this.engine.state.legacyScenery.length>=MAX_SCENERY) throw Error('Lua scenario has too many background objects.');
    const id=first?'player':`legacy-${++this.store.serial}`;
    const spec={...(type==="PlayerSpaceship"?this.engine.classicPlayerDefaults():{}),id,classicEntityId:id,name:type,kind:entityKind[type],model:type==='SpaceStation'?'hearthline':'patrol',
      faction:type==='CpuShip'?'Kraylor':type==='PlayerSpaceship'?'Human Navy':'Independent',
      classicHasFaction:['CpuShip','PlayerSpaceship','SpaceStation'].includes(type),
      relation:'neutral',heading:90,x:0,y:0,classicType:type,classicHasHull:['WarpJammer','ScanProbe'].includes(type),classicHasShields:false,classicHullMax:100,...defaults[type]};
    if(type==='CpuShip') Object.assign(spec,{legacyOrder:'roaming',order:'attack'});
    let object;
    if(first) {
      object=this.engine.state.player;
      Object.assign(object,spec);
    } else if(backdrop.has(type)) {
      object=spec; this.engine.state.legacyScenery.push(object);
      if(this.sceneryArray===this.engine.state.legacyScenery) {this.sceneryIndex.set(id,object);this.sceneryIndexSize=this.sceneryArray.length;}
    } else {
      object=this.engine.addObject(spec);
    }
    if(type==='PlayerSpaceship') {
      const vacancy=this.store.players.findIndex(playerId=>!this.object(playerId));
      if(vacancy>=0)this.store.players[vacancy]=id;else this.store.players.push(id);
      this.store.entityMap??={};this.store.entityMap[id]=id;
      if(first) this.store.controlled=id;
      object.legacyOrder='idle';
      this.updatePlayers();
    }
    if(type==='SpaceStation') object.fixed=true;
    if(object.lifetimeDuration)object.lifetimeAt=this.engine.state.time+object.lifetimeDuration;
    this.setRelation(object);
    return id;
  }
  remove(o) {
    if(!o)return;
    releaseNativeComponents(this,o);
    if(o.classicCrewRef){o.classicCrewShip.classicRepairCrew=o.classicCrewShip.classicRepairCrew.filter(c=>c!==o.classicCrewRef);return;}
    if(o.id==='player') {
      rememberClassicObserver(this.engine,o);
      o.classicDestroyed=true;
      o.hull=0;
      this.engine.scenario.onRemove?.(this.engine,o.id,o);this.updatePlayers();return;
    }
    if(this.engine.state.legacyScenery.includes(o)) {
      this.engine.state.legacyScenery=this.engine.state.legacyScenery.filter(v=>v.id!==o.id);
      if(this.sceneryArray) {this.sceneryArray=this.engine.state.legacyScenery;this.sceneryIndex.delete(o.id);this.sceneryIndexSize=this.sceneryArray.length;}
      this.engine.scenario.onRemove?.(this.engine,o.id,o);
    }
    else if(this.engine.projectiles.includes(o)){this.engine.projectiles=this.engine.projectiles.filter(p=>p!==o);this.engine.scenario.onRemove?.(this.engine,o.id,o);}
    else {this.engine.removeObject(o.id);this.updatePlayers();}
  }
  hasComponent(o,key) {return hasNativeComponent(this,o,key);}
  weaponTarget(o) {
    if(o.classicType==='PlayerSpaceship')return classicBridge(this.engine,o).target;
    const runtime=this.engine.npcs.get(o.id);
    return runtime?.combatTarget!==undefined?runtime.combatTarget:o.classicTarget??o.target??null;
  }
  setWeaponTarget(o,id) {
    o.classicHasWeaponTarget=true;
    if(o.classicType==='PlayerSpaceship')classicBridge(this.engine,o).target=id;
    else {
      const runtime=this.engine.npcs.get(o.id);
      if(runtime) {
        runtime.combatTarget=id;
        delete o.classicTarget;
        delete o.target;
      } else o.classicTarget=id;
    }
  }
  repairEntityIds() {
    return this.objects().flatMap(o=>(o.classicRepairCrew??[]).map(crew=>'repair-crew-'+(o.classicEntityId??o.id)+'-'+crew.id));
  }
  reclassifyRawEntity(o) {
    if(!o.classicRawEntity)return;
    const data=o.classicECSComponents??{};
    const has=name=>data[name]!=null;
    let type='Entity',kind='beacon';
    if(has('player_control')){type='PlayerSpaceship';kind='ship';}
    else if(has('ai_controller')){type='CpuShip';kind='ship';}
    else if(has('planet_render')){type='Planet';kind='planet';}
    else if(has('gravity'))type=o.gravityDamage?'BlackHole':'WormHole';
    else if(has('radar_block'))type='Nebula';
    else if(has('warp_jammer')){type='WarpJammer';kind='station';}
    else if(has('zone'))type='Zone';
    else if(has('delayed_explode_on_touch'))type='Mine';
    else if(has('missile_flight'))type=has('missile_homing')?has('explode_on_timeout')?o.classicExplosionOnTouch?.damageType==='emp'?'EMPMissile':'Nuke':'HomingMissile':'HVLI';
    else if(has('pickup'))type=Object.keys(o.classicWeaponStorage??{}).some(k=>o.classicWeaponStorage[k]>0)||o.classicPickupEnergy>0?'SupplyDrop':'Artifact';
    else if(has('explosion_effect'))type=data.explosion_effect?.electrical?'ElectricExplosionEffect':'ExplosionEffect';
    else if(has('beam_effect'))type='BeamEffect';
    else if(has('allow_radar_link'))type='ScanProbe';
    else if(has('explode_on_touch')&&has('mesh_render')){type='Asteroid';kind='asteroid';}
    else if(has('docking_bay')&&!has('impulse_engine')){type='SpaceStation';kind='station';}
    else if(has('impulse_engine'))kind='ship';
    else if(has('mesh_render'))type='Artifact';
    const logical=o.classicEntityId??o.id;
    if(type==='PlayerSpaceship'&&!this.store.players.includes(logical)) {
      const first=!this.store.players.length;
      if(first) {
        o.classicRawPromoting=true;
        this.engine.removeObject(o.id);
        delete o.classicRawPromoting;
        const old=o.id;Object.assign(o,{...this.engine.classicPlayerDefaults(),...o,id:'player'});
        this.engine.state.player=o;
        this.store.entityMap??={};this.store.entityMap[logical]='player';this.store.controlled=logical;
        // Other components refer to physical IDs. Promote the first raw
        // player entity without losing references already set by the script.
        for(const other of this.engine.state.objects)for(const field of ['target','legacyTarget','docked','docking','destination','owner','classicProbeOwner'])if(other[field]===old)other[field]='player';
      } else {Object.assign(o,{...this.engine.classicPlayerDefaults(),...o});this.store.entityMap[logical]=o.id;}
      this.store.players.push(logical);
      o.legacyOrder='idle';
    }
    o.classicType=type;o.kind=kind;
    if(type==='ScanProbe'&&o.classicMoveTo){o.classicProbeTarget=o.classicMoveTo.target;o.classicProbeSpeed=o.classicMoveTo.speed;delete o.classicMoveTo;}
    if(type==='CpuShip'&&!o.legacyOrder)o.legacyOrder='roaming';
    if(type==='PlayerSpaceship')this.updatePlayers();
  }
  get(method,...args) {
    const e=this.engine, [id,...a]=args;
    if(method.startsWith('ecs')) return ecsHelpers(this,method,...args)??[];
    switch(method) {
      case 'player':{
        if(id===-2)return [this.store.controlled];
        if(id===-1)return [this.store.players.find(i=>this.object(i))??null];
        const players=this.store.players.filter(i=>this.object(i));
        return [players[id-1]??null];
      }
      case 'controlledPlayer':return [this.logicalId(primaryClassicShip(e)?.id??'player')];
      case 'players':return [this.store.players.filter(i=>this.object(i))];
      case 'objects':return [this.contactIds()];
      case 'withComponent':return [id==='internal_crew'||id==='internal_repair_crew'?this.repairEntityIds():this.objects().filter(o=>this.hasComponent(o,id)).map(o=>o.classicEntityId??o.id)];
      case 'objectsInRadius':{const origin=coords(id,a[0]),radius=a[1]/SCALE;return [this.objects().filter(o=>this.near(origin,o,radius)).map(o=>o.classicEntityId??o.id)];}
      case 'setting':return [this.settings[id]??''];
      case 'time':return [e.state.time];
      case 'scriptPaused':return [e.state.classicScriptPaused===true];
      case 'rule': {
        const rules=e.state.classicRules??{};
        const options={systemDamage:rules.systemDamage??e.state.classicSystemDamage??true,frequencies:e.state.classicFrequencies??true,
          scanning:rules.scanning??e.state.classicScanDifficulty??'normal',hackingDifficulty:rules.hackingDifficulty??e.state.classicHackingDifficulty??2,
          hackingGames:rules.hackingGames??e.state.classicHackingGames??'all',tacticalRadar:rules.tacticalRadar??true,longRangeRadar:rules.longRangeRadar??true,strategicMap:rules.strategicMap??true};
        return [options[id]??null];
      }
      case 'insideZone':return [this.inside(this.object(id),coords(a[0],a[1]))];
      case 'radarBlocked':{const target=this.object(id);return [!!target&&classicRadarBlocked(e,coords(a[0],a[1]),target,num(a[2],5000)/SCALE)];}
      case 'scenarioName':return [this.metadata.title];
      case 'autoPlayerEnabled':return [!classicMultiCrew(e)];
      case 'gmSelection':return [(e.state.classicGM.selection??[]).map(id=>this.logicalId(id)).filter(id=>this.object(id))];
      case 'factions':return [this.factionNames()];
      case 'templateNames':return [Object.keys(templates)];
      case 'allowNewPlayerShips':return [this.store.allowNew];
      case 'sector':return [this.sector(id,a[0])];
      case 'sectorCoordinates':return this.sectorCoordinates(id);
    }
    const o=this.object(id);
    if(method==='isValid')return [!!o];
    if(!o) {
      if(method==='getPosition'||method==='getVelocity'||method==='getOrderTargetLocation')return [0,0];
      return [null];
    }
    const val=props(o), physical=o.id, bridge=o.classicType==='PlayerSpaceship'?classicBridge(e,o):e.state;
    switch(method) {
      case 'crewInfo': {
        const roleName={helm:'helms',comms:'relay',captain:'main_screen'};
        const positions=role=>Array.isArray(o.classicAllowedPositions)&&role!=='captain'
          ? o.classicAllowedPositions.filter(position=>this.stationRoles(position).includes(role))
          : [roleName[role]??role];
        if(classicMultiCrew(e))return [(e.state.classicCrews??[]).filter(seat=>seat.shipId===physical&&seat.connected!==false&&classicRoleAllowed(o,seat.role)).map(seat=>[seat.name??seat.id,[missionConsole(o,seat.role,seat.classicConsole)]])];
        return [(classicCrewRoles(e,o)??[]).map(role=>[role,positions(role)])];
      }
      case 'hasShieldsForFrequency':return [o.classicType!=='SpaceStation'&&shieldMax(o).length>0];
      case 'hasBeamForFrequency':return [!!o.classicBeamWeapons?.length];
      case 'markPlayerReady': {
        if(o.classicType!=='PlayerSpaceship'||this.store.ready.includes(id))return [false];
        this.store.ready.push(id);return [true];
      }
      case 'hasComponent':return [this.hasComponent(o,a[0])];
      case 'componentNames':return [componentNames(this,o)];
      case 'componentData':return [readNativeComponent(this,o,a[0])];
      case 'isPlayerShip':return [o.classicType==='PlayerSpaceship'];
      case 'physicsType':return [o.sensor?'sensor':o.fixed?'static':'dynamic'];
      case 'getProperty':return [o[a[0]]??null];
      case 'getPosition':return nativeCoords(o);
      case 'getHeading':return [o.heading];
      case 'getRotation':return [o.classicRawHeading===o.heading?o.classicRawRotation:normalize(o.heading-90)];
      case 'getVelocity':return [num(o.velocityX,Math.sin(o.heading*Math.PI/180)*num(o.velocity??o.speed))*SCALE,-num(o.velocityY,Math.cos(o.heading*Math.PI/180)*num(o.velocity??o.speed))*SCALE];
      case 'getAngularVelocity':return [num(o.angularVelocity)];
      case 'getCallSign':case 'getName':return [o.name];
      case 'getClassName':return [o.classicType];
      case 'getTypeName':return [val.typeName??o.classicTemplate??o.classicType];
      case 'getFaction':return [o.classicHasFaction===false?null:o.faction];
      case 'getSectorName':return [sectorName(...nativeCoords(o))];
      case 'isFriendly':{const target=this.object(a[0]);return [!!target&&o.classicHasFaction!==false&&target.classicHasFaction!==false&&this.relation(o.faction,target.faction)==='ally'];}
      case 'isEnemy':{const target=this.object(a[0]);return [!!target&&o.classicHasFaction!==false&&target.classicHasFaction!==false&&this.relation(o.faction,target.faction)==='hostile'];}
      case 'getObjectsInRange':return [this.objects().filter(other=>this.near(o,other,a[0]/SCALE)).map(other=>other.classicEntityId??other.id)];
      case 'areEnemiesInRange':return [this.objects().some(other=>other.id!==physical&&this.near(o,other,a[0]/SCALE)&&o.classicHasFaction!==false&&other.classicHasFaction!==false&&this.relation(other.faction,o.faction)==='hostile')];
      case 'getEnemiesInRange':return [this.objects().filter(other=>other.id!==physical&&this.near(o,other,a[0]/SCALE)&&o.classicHasFaction!==false&&other.classicHasFaction!==false&&this.relation(other.faction,o.faction)==='hostile').map(other=>other.classicEntityId??other.id)];
      case 'getOrder':return [this.hasComponent(o,'ai_controller')?orderLabels[o.legacyOrder]??'Idle':null];
      case 'getOrderTarget':return [o.legacyTarget?this.logicalId(o.legacyTarget):null];
      case 'getOrderTargetLocation':return this.hasComponent(o,'ai_controller')?(o.legacyFormation||o.legacyDestination?nativeCoords(o.legacyFormation??o.legacyDestination):[0,0]):[];
      case 'getDockedWith':return [o.docked?this.logicalId(o.docked):null];
      case 'getDockingState':return [o.docked?2:o.docking?1:0];
      case 'getHangar':return [o.hangar??null];
      case 'getHangarManualEntry':return [!!o.hangar && o.hangarManualEntry!==false];
      case 'getHangarField':return [o.hangar?o.hangarField??'phase':null];
      case 'getHangarEventQueue':return [hangarEventQueue(o,e.state.time)];
      case 'getHangarEventResult':return [o.hangarEventResult??''];
      case 'getHangarTraffic':return [o.traffic?.mode??null];
      case 'getHangarShips':return [managedShips(this,o).map(ship=>this.logicalId(ship.id))];
      case 'getHangarApproach':return o.hangar?nativeCoords(approachPoint(o)):[null];
      case 'getHangarPhase':return [o.apronFlight?'manual':o.berth?.phase??'free'];
      case 'getHangarBay':return [o.berth?(o.berth.bay??o.berth.lane+1):null];
      case 'getFreeHangarBays': {
        const host=this.object(a[0]);
        return [host?.hangar && relation(e,o,host)!=='hostile'?freeBays(e,o,host,true).map(b=>b.bay):[]];
      }
      case 'canEnterHangar': {
        const host=this.object(a[0]);
        return [!!host?.hangar && canClassicDock(e,o,host) && (a[1]==null || !clearance(e,o,host,false,a[1]).reason)];
      }
      case 'isDocked':return [!!o.docked&&(!a[0]||this.physicalId(a[0])===o.docked)];
      case 'getTarget':{
        if(this.hasComponent(o,'weapons_target'))return [this.logicalId(this.weaponTarget(o))];
        const target=o.classicMoveTo?.target??o.classicProbeTarget;
        return target?nativeCoords(target):[null];
      }
      case 'getOwner':return [o.owner?this.logicalId(o.owner):o.from?this.logicalId(o.from):null];
      case 'getLifetime':return [o.classicProbeLifetime??(o.lifetime!==undefined?Math.max(0,o.lifetime-(o.age??0)):Math.max(0,(o.lifetimeAt??e.state.time)-e.state.time))];
      case 'getSpeed':return [num(o.classicProbeSpeed??(e.projectiles.includes(o)?o.speed:o.classicMissileFlight?.speed??o.speed))*SCALE];
      case 'getMissileSize':return [o.scale===2?'large':o.scale===.5?'small':'medium'];
      case 'hasPlayerAtPosition': {
        if(o.classicType!=='PlayerSpaceship'||!classicNativePositionAllowed(o,a[0]))return [false];
        if(classicMultiCrew(e)) {
          const position=nativePosition(a[0]);
          return [(e.state.classicCrews??[]).some(seat=>seat.shipId===physical&&seat.connected!==false&&
            missionConsole(o,seat.role,seat.classicConsole)===position)];
        }
        const roles=classicCrewRoles(e,o), mapped=this.stationRoles(a[0]);
        return [mapped.length>0&&(roles===null||mapped.some(role=>roles.includes(role)))];
      }
      case 'isCommsInactive':return [!bridge.hail];
      case 'isCommsBeingHailed':return [bridge.hail?.ringing===true&&bridge.hail.classicChat!=='gm'];
      case 'isCommsBeingHailedByGM':return [bridge.hail?.ringing===true&&bridge.hail.classicChat==='gm'];
      case 'isCommsOpening':return [bridge.classicCommsOpening===true||bridge.hail?.dialing===true];
      case 'isCommsScriptOpen':return [!!bridge.hail&&!bridge.hail.classicChat&&!bridge.hail.ringing&&!bridge.hail.dialing&&!bridge.classicCommsOpening];
      case 'isCommsChatOpen':return [!!bridge.hail?.classicChat&&!bridge.hail.ringing&&!bridge.hail.dialing];
      case 'isCommsChatOpenToPlayer':return [bridge.hail?.classicChat==='player'&&!bridge.hail.ringing&&!bridge.hail.dialing];
      case 'isCommsChatOpenToGM':return [bridge.hail?.classicChat==='gm'&&!bridge.hail.ringing&&!bridge.hail.dialing];
      case 'getScanProbeCount':return [num(o.probes)];
      case 'getMaxScanProbeCount':case 'getScanProbeCountMax':return [num(o.classicProbeMax,4)];
      case 'getDescription':return [o.classicDescriptions?.[descriptionState(a[0])]??o.description??''];
      case 'getHullMax':return [this.hasComponent(o,'hull')?hullMax(o):0];
      case 'getHull':return [this.hasComponent(o,'hull')?fromPercent(o.hull,hullMax(o)):0];
      case 'getCanBeDestroyed':return [this.hasComponent(o,'hull')&&o.canBeDestroyed!==false&&o.classicHullDestruction!==false];
      case 'getRepairCrewCount':return [o.classicRepairCrew?.length??0];
      case 'getShieldCount':return [shieldMax(o).length];
      case 'getShieldStyle':return [styleShip(o)?shieldStyleFor(o):null];
      case 'getExplosionStyle':return [explosionStyleFor(o)];
      case 'getShieldLevel':return [shieldLevels(o)[a[0]]??0];
      case 'getShieldMax':return [shieldMax(o)[a[0]]??0];
      case 'getFrontShield':return [shieldLevels(o)[0]??0];
      case 'getRearShield':return [shieldLevels(o)[1]??0];
      case 'getFrontShieldMax':return [shieldMax(o)[0]??0];
      case 'getRearShieldMax':return [shieldMax(o)[1]??0];
      case 'getShieldsActive':return [!!o.shieldsUp];
      case 'getShieldsFrequency':return [this.hasComponent(o,'shields')?o.shieldFrequency??0:0];
      case 'getBeamFrequency':return [this.hasComponent(o,'beam_weapons')?o.beamFrequency??0:0];
      case 'getBeamSystemTargetName':return [!o.classicBeamWeapons?.length?'UNKNOWN':({hull:'none',maneuvering:'maneuver',warpdrive:'warp'})[o.subsystem??'hull']??o.subsystem];
      case 'getBeamSystemTarget':return [['reactor','beamweapons','missilesystem','maneuvering','impulse','warpdrive','jumpdrive','frontshield','rearshield'].indexOf(o.subsystem)];
      case 'getEnergyLevel':return [this.hasComponent(o,'reactor')?fromPercent(o.energy,energyMax(o)):0];
      case 'getEnergyLevelMax':return [this.hasComponent(o,'reactor')?energyMax(o):0];
      case 'getEnergy':return [this.hasComponent(o,'reactor')?fromPercent(o.energy,energyMax(o)):1000];
      case 'getMaxEnergy':return [this.hasComponent(o,'reactor')?energyMax(o):1000];
      case 'getWeaponStorage':{const kind=weapon(a[0]);return [weaponKinds.has(kind)?stocks(o)[kind]??0:0];}
      case 'getWeaponStorageMax':{const kind=weapon(a[0]);return [weaponKinds.has(kind)?maxStocks(o)[kind]??0:0];}
      case 'getImpulseMaxSpeed':return [num(o.impulseMaxSpeed)*SCALE,num(o.reverseMaxSpeed)*SCALE];
      case 'getRotationMaxSpeed':return [num(o.rotationRate)];
      case 'getAcceleration':return [num(o.acceleration)*SCALE,num(o.reverseAcceleration)*SCALE];
      case 'hasWarpDrive':return [!!o.classicWarpDrive];
      case 'getWarpSpeed':return [num(o.warpSpeed)*SCALE];
      case 'hasJumpDrive':return [!!o.classicJumpDrive];
      case 'getJumpCharge':case 'getJumpDriveCharge':return [num(o.classicJumpDriveCharge)];
      case 'getJumpDelay':return [num(o.jumpDelay)];
      case 'getSystemHealth':case 'getSystemHealthMax':case 'getSystemHeat':case 'getSystemPower':
      case 'getSystemCoolant':case 'getSystemHackedLevel':case 'getSystemPowerRate':case 'getSystemCoolantRate':
      case 'getSystemHeatRate':case 'getSystemPowerFactor': {
        const sys=classicSystem(o,a[0]),property=systemProperties[method.slice(9)];
        return [sys ? num(sys[property])/(percentageSystemProperties.has(property)?100:1) : 0];
      }
      case 'hasSystem':return [!!classicSystem(o,a[0])];
      case 'getReputationPoints':return [this.reputation(o.faction)];
      case 'getCanSelfDestruct':return [this.hasComponent(o,'self_destruct')];
      case 'getSelfDestructDamage':return [this.hasComponent(o,'self_destruct')?val.selfDestructDamage??o.classicSelfDestructDamage??150:0];
      case 'getSelfDestructSize':return [this.hasComponent(o,'self_destruct')?val.selfDestructSize??o.classicSelfDestructSize??1500:0];
      case 'takeReputationPoints': {
        if(num(a[0])<=0||this.reputation(o.faction)<a[0])return [false];
        this.setReputation(o.faction,this.reputation(o.faction)-a[0]);return [true];
      }
      case 'sendCommsMessage': {
        const target=this.object(a[0]);
        if(target?.classicType!=='PlayerSpaceship')return [false];
        const targetBridge=classicBridge(e,target);
        const message=clipText(a[1]);
        // Do not lose a new instruction when this crew keeps the character
        // on the line. sendCommsMessage still reports that no new call opened.
        const open=targetBridge.hail;
        if(open?.autonomy&&!open.ringing&&open.id===physical&&message){
          e.addLine(physical,o.name,clipText(message,2500),target,'script','in');
          open.actorLine=true;
          delete open.suggested;
          delete open.inquiry;
          return [false];
        }
        e.transmission(target,o.name,message,'script');
        e.record('log',{shipId:target.id,text:`${o.name}: ${message}`});
        if(targetBridge.hail)return [false];
        const hail=e.setHail(physical,{lines:[{speaker:o.name,text:clipText(a[1],2500)}],options:[],ringing:true},target);
        hail.classicIncomingText=String(a[1]??'');
        return [true];
      }
      case 'openCommsTo': {
        const target=this.object(a[0]);
        if(target?.classicType!=='PlayerSpaceship'||classicBridge(e,target).hail)return [false];
        e.setHail(physical,{lines:[],options:[],ringing:true},target);return [true];
      }
      case 'getCommsScript':return [val.commsScript??'',!!val.commsScriptExplicit];
      case 'getSpin':return [num(o.spin)];
      case 'getLabel':return [val.label??''];
      case 'getLongRangeRadarRange':return [val.longRangeRadarRange??50000];
      case 'getShortRangeRadarRange':return [val.shortRangeRadarRange??5000];
      case 'getMaxCoolant':return [val.maxCoolant??0];
      case 'getSize':return [o.collisionBox?.map(v=>v*SCALE)??num(o.collisionRadius??o.radius,1)*SCALE];
      case 'isPickupAllowed':return [!!o.pickup];
      case 'getPlanetRadius':return [num(o.radius)*SCALE];
      case 'getAvoidanceRadius':return [num(o.avoidanceRadius)*SCALE];
      case 'getCollisionSize':return [num(o.collisionRadius??o.radius)*SCALE];
      case 'getRange':return [num(o.warpJammerRadius??o.radius)*SCALE];
      case 'getTargetPosition':return o.wormholeTarget?nativeCoords(o.wormholeTarget):[0,0];
      case 'isScanned':return [!this.hasComponent(o,'scan_state')||this.scanFactions(o).some(f=>isScanned(classicScanState(o,f)))];
      case 'isFullyScanned':return [this.hasComponent(o,'scan_state')&&this.scanFactions(o).some(f=>classicScanState(o,f)==='full')];
      case 'isFriendOrFoeIdentified':return [this.hasComponent(o,'scan_state')&&this.scanFactions(o).some(f=>classicScanState(o,f)!=='none')];
      case 'isScannedBy':{const target=this.object(a[0]);return [!!target&&(target.classicHasFaction===false||!this.hasComponent(o,'scan_state')||isScanned(classicScanState(o,target.faction)))];}
      case 'isFullyScannedBy':{const target=this.object(a[0]);return [!!target&&target.classicHasFaction!==false&&this.hasComponent(o,'scan_state')&&classicScanState(o,target.faction)==='full'];}
      case 'isFriendOrFoeIdentifiedBy':{const target=this.object(a[0]);return [!!target&&target.classicHasFaction!==false&&this.hasComponent(o,'scan_state')&&classicScanState(o,target.faction)!=='none'];}
      case 'isScannedByFaction':return [this.hasComponent(o,'scan_state')&&isScanned(classicScanState(o,a[0]))];
      case 'isFullyScannedByFaction':return [this.hasComponent(o,'scan_state')&&classicScanState(o,a[0])==='full'];
      case 'isFriendOrFoeIdentifiedByFaction':return [this.hasComponent(o,'scan_state')&&classicScanState(o,a[0])!=='none'];
      case 'getWeaponTubeCount':return [list(o.classicWeaponTubes).length];
      case 'getTubeSize':return [o.classicWeaponTubes?.[a[0]]?.size??'medium'];
      case 'getTubeLoadTime':return [o.classicWeaponTubes?.[a[0]]?.load_time??8];
      case 'getWeaponTubeStatus':{const tube=o.classicWeaponTubes?.[a[0]];return tube?[tube.state??'empty',tube.type??'none']:[];}
      case 'getWeaponTubeLoadType':return [o.classicWeaponTubes?.[a[0]]?.type??null];
      case 'getWaypointCount':return [this.hasComponent(o,'waypoints')?classicBridge(e,o).waypoints.length:0];
      case 'getWaypoint': {
        const w=this.hasComponent(o,'waypoints')?classicBridge(e,o).waypoints[a[0]-1]:null; return w?nativeCoords(w):[0,0];
      }
      case 'getWaypointID':return [this.hasComponent(o,'waypoints')?classicWaypointLabel(classicBridge(e,o).waypoints[a[0]-1]):0];
      case 'getAlertLevel':return [this.hasComponent(o,'player_control')?({green:'Normal',yellow:'YELLOW ALERT',red:'RED ALERT'}[bridge.alert]??'Normal'):'Normal'];
      case 'getRadarSignatureGravity':return [val.radarSignatureInfo?.[0]??0];
      case 'getRadarSignatureElectrical':return [val.radarSignatureInfo?.[1]??0];
      case 'getRadarSignatureBiological':return [val.radarSignatureInfo?.[2]??0];
      case 'scanningComplexity':return [this.hasComponent(o,'scan_state')?val.scanningParameters?.[0]??-1:0];
      case 'scanningChannelDepth':return [this.hasComponent(o,'scan_state')?val.scanningParameters?.[1]??-1:0];
      case 'isInside':return [this.inside(o,this.object(a[0]))];
    }
    if(method.startsWith('getBeamWeapon')) {
      const beam=o.classicBeamWeapons?.[a[0]];
      if(!beam)return [0];
      const key=method.slice(13).replace(/([A-Z])/g,'_$1').toLowerCase().replace(/^_/,'');
      if(key==='energy_per_fire')return [beam.energy_per_fire??beam.energy_per_beam_fire??3];
      if(key==='heat_per_fire')return [beam.heat_per_fire??beam.heat_per_beam_fire??.02];
      return [beam[key]??0];
    }
    if(method.startsWith('get')) return [val[fieldName(method)]??(method.startsWith('getCan')?false:0)];
    throw Error(`Unsupported Lua read: ${method}.`);
  }

  set(method,...args) {
    const e=this.engine, [id,...a]=args;
    if(method.startsWith('ecs'))return ecsHelpers(this,method,...args);
    const state=e.state;
    switch(method) {
      case 'hailActor':registerHail(e,id?this.object(id):null,a[0],a[1]);return;
      case 'choiceRequest':queueChoice(e,id,a[0]);return;
      case 'choiceCancel':cancelChoice(e,id);return;
      case 'message':this.message(id,null,a[0]);return;
      case 'skybox':if(typeof id==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(id))state.skybox=id;return;
      case 'scriptPause':state.classicScriptPaused=!!id;return;
      case 'scriptShutdown':state.classicScriptShutdown=true;return;
      case 'nextScenario':{
        const filename=validateScriptName(id),settings=Object.create(null);
        for(let n=0;n<a.length-1;n+=2) {
          const key=clipText(a[n],100);
          if(!key||['__proto__','constructor','prototype'].includes(key))continue;
          settings[key]=clipText(a[n+1],300);
        }
        state.classicNextScenario={filename,settings};return;
      }
      case 'callbackError':
        state.classicCallbackErrors??=[];
        state.classicCallbackErrors.push({event:clipText(id,80),time:state.time,message:clipText(a[0],2000)});
        if(state.classicCallbackErrors.length>8)state.classicCallbackErrors.shift();return;
      case 'commsToGM':{
        const source=this.object(id),hail=source&&classicBridge(e,source).hail;
        if (hail) {
          // A scripted call can hand the channel to a real GM even while a
          // generated caller is talking. Leave the vessel's posting intact.
          hail.classicChat='gm';
          hail.onScreen=false;
          delete hail.npc;
          delete hail.automatic;
          delete hail.portrait;
          e.answerHail(source);
          hail.dialing=false;
          hail.options=[];
        }
        return;
      }
      case 'sound': {
        if(typeof id!=='string'||id.length>240||!/^[A-Za-z0-9_./, -]+\.(?:ogg|wav|mp3|flac)$/i.test(id)||id.startsWith('/')||id.includes('..'))return;
        const cues=state.classicSoundCues??=[];
        const sound={file:id,at:state.time};
        // Retain every recent request even if several share a tick or filename.
        // The last cue also supplies the next ID after a save or replay restore.
        cues.push({id:(cues.at(-1)?.id??0)+1,...sound});
        if(cues.length>MAX_SOUND_CUES)cues.splice(0,cues.length-MAX_SOUND_CUES);
        state.classicSound=sound;
        return;
      }
      case 'banner':
        state.classicBanner=clipText(id);
        if(state.outcome)state.outcome.text=state.classicBanner;
        else state.objective=state.classicBanner;
        return;
      case 'print':state.classicScriptLog??=[];state.classicScriptLog.push(clipText(id,800));if(state.classicScriptLog.length>100)state.classicScriptLog.shift();return;
      case 'gmMessage': {
        const gm=state.classicGM;
        const messages=gm.messages??=[];
        gm.message=clipText(id);
        if(gm.message.trim()) {
          messages.push({time:state.time,text:gm.message});
          // A runaway Lua loop must not inflate the GM's live snapshot.
          while(messages.length>16||messages.reduce((n,m)=>n+m.text.length,0)>8000)messages.shift();
        }
        return;
      }
      case 'gmAdd':
        if(state.classicGM.buttons.length>=100)throw Error('Too many Lua GM buttons.');
        state.classicGM.buttons.push({id,label:clipText(a[0],300)});return;
      case 'gmClear':state.classicGM.buttons=[];return;
      case 'gmRemove':state.classicGM.buttons=state.classicGM.buttons.filter(button=>button.label!==id);return;
      case 'gmClick':state.classicGM.click=!!id;return;
      case 'gmCreated':this.store.gmCreated=id;return;
      case 'allowNewPlayerShips':this.store.allowNew=!!id;return;
      case 'autoPlayer':state.classicAutoPlayer=true;return;
      case 'victory': {
        state.classicWinningFaction=clipText(id,100);
        const faction=primaryClassicShip(e)?.faction??state.player.faction;
        const success=this.relation(id,faction)==='ally'||id===faction;
        e.setOutcome({title:success?'Mission complete':'Mission failed',text:`${clipText(id,120)} victorious.`,success});
        return;
      }
      case 'closeComms':e.closeHail(this.object(id));return;
      case 'commsMessage': {
        const source=this.object(id);if(!source)return;const bridge=classicBridge(e,source);
        const hail=bridge.hail;
        // The first scripted transmission replaces the generic answer. It
        // must never be prefixed by placeholder dialogue in the log or TTS.
        if (hail) {
          const earlier=hail.generic && bridge.classicCommsOpening ? [] : hail.lines;
          e.setHail(hail.id,{lines:[...earlier,{speaker:hail.name,text:clipText(a[0],4000)}],options:[],ringing:false},source);
        }
        return;
      }
      case 'commsReply': {
        const source=this.object(id);if(!source)return;
        const bridge=classicBridge(e,source);
        let hail=bridge.hail;
        // Some scripts open with only a menu and send their first line after
        // the crew chooses a reply. Do not add fallback dialogue or options.
        if (hail?.generic && bridge.classicCommsOpening)
          hail=e.setHail(hail.id,{lines:[],options:[],ringing:false},source);
        if(hail){if(hail.options.length>=256)throw Error('Too many communications replies.');hail.options.push({id:a[0],label:clipText(a[1],300)});}
        return;
      }
    }
    const o=this.object(id);
    if(!o)return;
    const val=props(o), physical=o.id, bridge=o.classicType==='PlayerSpaceship'?classicBridge(e,o):e.state;
    if(orderKeys[method]) {
      if(!this.hasComponent(o,'ai_controller'))return;
      if(o.itinerary) cancelRoute(o);
      o.legacyOrder=orderKeys[method];
      if(method==='orderIdle')return;
      delete o.legacyTarget;delete o.legacyDestination;delete o.legacyFormation;
      if(['attack','defendTarget','formation','dock','retreat'].includes(o.legacyOrder)&&idName(a[0]))o.legacyTarget=this.physicalId(a[0]);
      if(['flyTowards','flyTowardsBlind','defendLocation','roaming'].includes(o.legacyOrder)&&typeof a[0]==='number')o.legacyDestination=coords(a[0],a[1]);
      if(o.legacyOrder==='formation')o.legacyFormation=coords(a[1],a[2]);
      if(method==='orderRoaming')o.legacyDestination={x:o.x,y:o.y};
      return;
    }
    switch(method) {
      case 'destroy':o.classicDestroyedCallbackRun=true;this.remove(o);return;
      case 'registerCallback':{if(a[0]==='comms'){if(a[1]){val.commsScript='';val.commsScriptExplicit=true;}return;}o.classicCallbacks??={};if(a[1])o.classicCallbacks[a[0]]=true;else delete o.classicCallbacks[a[0]];return;}
      case 'componentSet':setNativeComponent(this,o,a[0],a.slice(1));return;
      case 'componentClear':clearNativeComponents(this,o);delete o.classicCallbacks;return;
      case 'transferPlayersToShip':this.transfer(id,a[0],a[1]);return;
      case 'setTemplate':this.template(o,a[0]);return;
      case 'initializeAsteroid':
        o.classicModel='astroid_'+a[0];o.z=num(a[1])/SCALE;o.radius=range(a[2],0,MAX_COORD)/SCALE;o.heading=normalize(num(a[3])+90);o.spin=num(a[4]);
        if(o.classicType==='Asteroid'){o.collisionRadius=o.radius;o.avoidanceRadius=o.radius*2;}
        return;
      case 'initializeNebula':o.classicNebulaVariant=a[0];return;
      case 'initializeArtifact':o.classicModel=a[0];return;
      case 'initializeProbe':this.assignModel(o,a[0]);o.sensor=true;o.fixed=false;return;
      case 'setTypeName':val.typeName=clipText(a[0],100);o.classicTypeName=val.typeName;return;
      case 'setAI':if(this.hasComponent(o,'ai_controller'))val.ai=clipText(a[0],40);return;
      case 'setRadarSignatureInfo':val.radarSignatureInfo=a.slice(0,3).map(n=>num(n));return;
      case 'setModel':this.assignModel(o,a[0]);return;
      case 'setPosition':{const next=coords(a[0],a[1]);if(o.classicType==='Zone'&&o.points){const dx=next.x-o.x,dy=next.y-o.y;o.points=o.points.map(pt=>({x:pt.x+dx,y:pt.y+dy}));}Object.assign(o,next);return;}
      case 'setHeading':o.heading=normalize(num(a[0]));delete o.classicRawHeading;if(o.classicType==='PlayerSpaceship'&&o.classicRotationTargetActive!==true)o.course=o.heading;return;
      case 'setRotation':o.heading=normalize(num(a[0])+90);o.classicRawHeading=o.heading;o.classicRawRotation=num(a[0]);if(o.classicType==='PlayerSpaceship'&&o.classicRotationTargetActive!==true)o.course=o.heading;return;
      case 'setCallSign':case 'setName':o.name=clipText(a[0],100);o.classicCallSignSet=true;if(o.classicType==='PlayerSpaceship')this.updatePlayers();return;
      case 'setFaction':
        o.classicHasFaction=a[0]!=null;o.faction=a[0]==null?'Independent':clipText(a[0],100);
        if(o.classicType==='PlayerSpaceship')o.reputation=this.reputation(o.faction);
        this.setRelation(o);return;
      case 'setDescription': {
        o.description=clipText(a[0]);o.classicDescriptions={none:o.description,fof:o.description,simple:o.description,full:o.description};return;
      }
      case 'setDescriptions': {
        const unscanned=clipText(a[0]),scanned=clipText(a[1]);
        o.description=scanned;o.classicDescriptions={none:unscanned,fof:unscanned,simple:scanned,full:scanned};return;
      }
      case 'setCommsScript':val.commsScript=clipText(a[0],180);val.commsScriptExplicit=true;return;
      case 'setCommsFunction':if(a[0]){val.commsScript='';val.commsScriptExplicit=true;}return;
      case 'setControlCode':val.controlCode=clipText(a[0],120).toLowerCase();this.updatePlayers();return;
      case 'setDescriptionForScanState': {
        const key=descriptionState(a[0]);o.classicDescriptions??={};
        o.classicDescriptions[key]=clipText(a[1]);if(key==='full')o.description=o.classicDescriptions[key];return;
      }
      case 'setScanned':if(this.hasComponent(o,'scan_state')){o.classicScanAllFactions=true;setClassicScanState(e,o,a[0]?'full':'none');}return;
      case 'setScannedByFaction':if(this.hasComponent(o,'scan_state'))setClassicScanState(e,o,a[1]?'full':'none',a[0]);return;
      case 'setScanState':if(this.hasComponent(o,'scan_state')){o.classicScanAllFactions=true;setClassicScanState(e,o,scanStateArg(a[0]));}return;
      case 'setScanStateByFaction':if(this.hasComponent(o,'scan_state'))setClassicScanState(e,o,scanStateArg(a[1]),a[0]);return;
      case 'setScanningComplexity':this.set('setScanningParameters',id,a[0],val.scanningParameters?.[1]??1);return;
      case 'setScanningChannelDepth':this.set('setScanningParameters',id,val.scanningParameters?.[0]??1,a[0]);return;
      case 'setScanningCapability':if(typeof a[0]==='boolean')this.set('setCanScan',id,a[0]);else this.set('setScanningParameters',id,a[0],a[1]??1);return;
      case 'setScanningParameters':val.scanningParameters=a.slice(0,2);val.allowsSimpleScan=false;o.classicScanAllFactions=true;this.componentPresence(o,'scan_state',true);setClassicScanState(e,o,'none');return;
      case 'setHull':if(this.hasComponent(o,'hull'))o.hull=percent(num(a[0]),hullMax(o));return;
      case 'setHullMax':if(this.hasComponent(o,'hull')){const max=Math.max(0,num(a[0]));o.hull=percent(fromPercent(o.hull,hullMax(o)),max);o.classicHullMax=max;}return;
      case 'setCanBeDestroyed':if(this.hasComponent(o,'hull')){o.canBeDestroyed=!!a[0];o.classicHullDestruction=!!a[0];}return;
      case 'setShieldStyle':case 'setExplosionStyle': {
        const key=method==='setShieldStyle'?'shieldStyle':'explosionStyle';
        if(key==='shieldStyle'&&!styleShip(o))return;
        if(!validStyleOverride(key,a[0]))throw Error(`Unknown ${key}: ${clipText(a[0],80)}`);
        setStyleOverride(o,key,a[0]);
        return;
      }
      case 'copyExplosionStyle': {
        const source=this.object(a[0]);
        if(source)o.explosionStyle=explosionStyleFor(source);
        return;
      }
      case 'setShields': {
        const levels=shieldLevels(o).slice();
        for(let i=0;i<Math.min(a.length,levels.length);i++)levels[i]=num(a[i]);
        updateShields(o,levels);return;
      }
      case 'setShieldsMax': {
        if(!this.hasComponent(o,'shields'))return;
        const levels=shieldLevels(o);o.classicShieldMax=a.slice(0,8).map(n=>Math.max(0,num(n)));
        updateShields(o,o.classicShieldMax.map((max,i)=>levels[i]??max));
        this.setDriveSystem(o,'frontshield',true);this.setDriveSystem(o,'rearshield',o.classicShieldMax.length>1);
        if(e.npcs.get(physical))e.npcs.get(physical).maxShields=total(a)>0?100:0;return;
      }
      case 'setFrontShield':case 'setRearShield': {
        const n=method==='setFrontShield'?0:1, amounts=shieldLevels(o).slice();
        if(n<amounts.length)amounts[n]=num(a[0]);updateShields(o,amounts);return;
      }
      case 'setFrontShieldMax':case 'setRearShieldMax': {
        const n=method==='setFrontShieldMax'?0:1;
        o.classicShieldMax=shieldMax(o).slice();if(n<o.classicShieldMax.length)o.classicShieldMax[n]=Math.max(0,num(a[0]));updateShields(o);return;
      }
      case 'setShieldsActive':if(this.hasComponent(o,'shields'))setShieldsUp(e,o,!!a[0]);return;
      case 'setShieldsFrequency':if(this.hasComponent(o,'shields'))o.shieldFrequency=num(a[0]);return;
      case 'setBeamFrequency':if(this.hasComponent(o,'beam_weapons'))o.beamFrequency=num(a[0]);return;
      case 'setRepairCrewCount':this.repairCrewCount(o,a[0]);return;
      case 'setMaxCoolant':val.maxCoolant=range(a[0],0,10000);return;
      case 'setRepairDocked':o.repairsDocked=!!a[0];val.repairDocked=!!a[0];if(o.classicDockBay)o.classicDockBay.repair=!!a[0];return;
      case 'setSharesEnergyWithDocked':o.sharesEnergyWithDocked=!!a[0];val.sharesEnergyWithDocked=!!a[0];if(o.classicDockBay)o.classicDockBay.share_energy=!!a[0];return;
      case 'setRestocksScanProbes':o.restocksScanProbes=!!a[0];val.restocksScanProbes=!!a[0];if(o.classicDockBay)o.classicDockBay.restock_probes=!!a[0];return;
      case 'setRestocksMissilesDocked':val.restocksMissilesDocked=!!a[0];if(o.classicDockBay)o.classicDockBay.restock_missiles=!!a[0];return;
      case 'commandSetAutoRepair':case 'setAutoRepair':case 'setAutoRepairEnabled':val.autoRepair=!!a[0];return;
      case 'commandSetAutoCoolant':case 'setAutoCoolant':case 'setAutoCoolantEnabled':val.autoCoolant=!!a[0];return;
      case 'setEnergySupply':case 'setEnergyLevel':case 'setEnergy':
        if(o.pickup)o.classicPickupEnergy=num(a[0]);
        if(this.hasComponent(o,'reactor'))o.energy=percent(num(a[0]),energyMax(o));
        return;
      case 'setEnergyLevelMax':case 'setMaxEnergy':if(this.hasComponent(o,'reactor')){const max=Math.max(0,num(a[0]));o.energy=percent(fromPercent(o.energy,energyMax(o)),max);o.classicEnergyMax=max;}return;
      case 'setWeaponStorageSupply':case 'setWeaponStorage':{const kind=weapon(a[0]);if(weaponKinds.has(kind)&&(this.hasComponent(o,'missile_tubes')||o.pickup)){stocks(o)[kind]=range(a[1],0,o.pickup?100000:maxStocks(o)[kind]??0);if(kind==='homing')o.torpedoes=stocks(o).homing;}return;}
      case 'setWeaponStorageMax':{if(!this.hasComponent(o,'missile_tubes'))return;const k=weapon(a[0]);if(!weaponKinds.has(k))return;maxStocks(o)[k]=range(a[1],0,100000);stocks(o)[k]=Math.min(stocks(o)[k]??0,maxStocks(o)[k]);if(k==='homing')o.torpedoes=stocks(o)[k];return;}
      case 'setImpulseSoundFile':o.classicImpulseSound=clipText(a[0],200);return;
      case 'setImpulseMaxSpeed':o.impulseMaxSpeed=range(a[0],0,100000)/SCALE;o.reverseMaxSpeed=range(a[1]??a[0],0,100000)/SCALE;if(physical!=='player')o.speed=o.impulseMaxSpeed;return;
      case 'setRotationMaxSpeed':o.rotationRate=range(a[0],0,3600);return;
      case 'setAcceleration':o.acceleration=range(a[0],0,100000)/SCALE;o.reverseAcceleration=range(a[1]??a[0],0,100000)/SCALE;return;
      case 'setWarpDrive':this.setWarpDrive(o,!!a[0]);return;
      case 'setWarpSpeed':if(o.classicWarpDrive)o.warpSpeed=range(a[0],0,1000000)/SCALE;return;
      case 'setJumpDrive':this.setJumpDrive(o,!!a[0]);return;
      case 'setCombatManeuver':this.configureManeuver(o,a[0],a[1]);return;
      case 'setCanCombatManeuver':if(a[0])this.configureManeuver(o,0,0);else{delete o.classicCombat;o.combatBoostSpeed=0;o.combatStrafeSpeed=0;val.canCombatManeuver=false;}return;
      case 'setCanDock':val.canDock=!!a[0];o.classicDockPort=a[0]?o.classicDockPort??{}:null;this.componentPresence(o,'docking_port',!!a[0]);return;
      case 'setCanScan':val.canScan=!!a[0];this.componentPresence(o,'science_scanner',!!a[0]);return;
      case 'setCanHack':val.canHack=!!a[0];this.componentPresence(o,'hacking_device',!!a[0]);return;
      case 'setLongRangeRadarRange':val.longRangeRadarRange=range(a[0],0,MAX_COORD);o.longRadarRange=val.longRangeRadarRange/SCALE;return;
      case 'setShortRangeRadarRange':val.shortRangeRadarRange=range(a[0],0,MAX_COORD);o.shortRadarRange=val.shortRangeRadarRange/SCALE;return;
      case 'setCanLaunchProbe':case 'setCanLaunchProbes':case 'setCanSendProbe':val.canLaunchProbe=!!a[0];this.componentPresence(o,'scan_probe_launcher',!!a[0]);if(a[0]){o.classicProbeMax??=8;o.probes??=o.classicProbeMax;}return;
      case 'setCanSelfDestruct':{
        val.canSelfDestruct=!!a[0];
        this.componentPresence(o,'self_destruct',!!a[0]);
        if(a[0])o.classicSelfDestruct??={active:false,countdown:0,entries:[]};
        else{
          delete o.classicSelfDestruct;delete o.classicSelfDestructDamage;delete o.classicSelfDestructSize;
          delete val.selfDestructDamage;delete val.selfDestructSize;
        }
        return;
      }
      case 'setSelfDestructDamage':if(this.hasComponent(o,'self_destruct'))val.selfDestructDamage=range(a[0],0,100000000);return;
      case 'setSelfDestructSize':if(this.hasComponent(o,'self_destruct'))val.selfDestructSize=range(a[0],0,MAX_COORD);return;
      case 'setJumpDriveRange':if(o.classicJumpDrive)o.classicJumpRange=a.slice(0,2);return;
      case 'setJumpDriveCharge':if(o.classicJumpDrive)o.classicJumpDriveCharge=num(a[0]);return;
      case 'setBeamWeapon': {
        const [index,arc,direction,range,cycle_time,damage]=a;
        if(index>=0&&index<32) {
          this.componentPresence(o,'beam_weapons',true);
          this.setDriveSystem(o,'beamweapons',true);
          o.classicBeamWeapons??=[];
          const mount={position:[0,0,0],arc:0,direction:0,range:0,turret_arc:0,turret_direction:0,turret_rotation_rate:0,cycle_time:6,
            arc_color:[255,0,0,128],arc_color_fire:[255,255,0,128],damage_type:'energy',texture:'texture/beam_orange.png',damage:1,energy_per_beam_fire:3,heat_per_beam_fire:.02,cooldown:0};
          while(o.classicBeamWeapons.length<=index)o.classicBeamWeapons.push(structuredClone(mount));
          o.classicBeamWeapons[index]={...mount,arc,direction,range,cycle_time,damage};
          o.fireRange=Math.max(0,...o.classicBeamWeapons.map(beam=>num(beam?.range)/SCALE));
          o.damage=Math.max(0,...o.classicBeamWeapons.map(beam=>num(beam?.damage)));
        }return;
      }
      case 'setBeamWeaponTurret': {
        const beam=o.classicBeamWeapons?.[a[0]];
        if(beam)Object.assign(beam,{turret_arc:a[1],turret_direction:a[2],turret_rotation_rate:a[3]});
        return;
      }
      case 'setWeaponTubeCount': {
        if(!this.hasComponent(o,'missile_tubes')){o.classicWeaponStorage={};o.classicWeaponStorageMax={};o.torpedoes=0;}
        this.componentPresence(o,'missile_tubes',true);this.setDriveSystem(o,'missilesystem',true);
        o.classicWeaponTubes=Array.from({length:range(a[0],0,32)|0},()=>({position:[0,0,0],load_time:8,direction:0,size:'medium',state:'empty',delay:0,fireCount:0}));
        return;
      }
      case 'weaponTubeAllowMissle':case 'weaponTubeDisallowMissle':case 'setWeaponTubeExclusiveFor': {
        const tube=o.classicWeaponTubes?.[a[0]];
        if(tube) {
          if(method==='setWeaponTubeExclusiveFor')for(const kind of ['homing','nuke','mine','emp','hvli'])tube['allow_'+kind]=kind===weapon(a[1]);
          else tube['allow_'+weapon(a[1])]=method==='weaponTubeAllowMissle';
        }return;
      }
      case 'setBeamWeaponArcColor':{const beam=o.classicBeamWeapons?.[a[0]];if(beam){beam.arc_color=[...a.slice(1,4).map(n=>range(n,0,1)*255),255];beam.arc_color_fire=[...a.slice(4,7).map(n=>range(n,0,1)*255),255];}return;}
      case 'setBeamWeaponTexture':case 'setBeamWeaponEnergyPerFire':case 'setBeamWeaponHeatPerFire':case 'setBeamWeaponDamageType': {
        const beam=o.classicBeamWeapons?.[a[0]];
        if(beam)beam[{setBeamWeaponTexture:'texture',setBeamWeaponEnergyPerFire:'energy_per_fire',setBeamWeaponHeatPerFire:'heat_per_fire',setBeamWeaponDamageType:'damage_type'}[method]]=a[1];return;
      }
      case 'setWeaponTubeDirection':case 'setTubeLoadTime':case 'setTubeSize': {
        const tube=o.classicWeaponTubes?.[a[0]];
        if(tube)tube[{setWeaponTubeDirection:'direction',setTubeLoadTime:'load_time',setTubeSize:'size'}[method]]=method==='setTubeSize'?String(a[1]).toLowerCase():a[1];
        return;
      }
      case 'setSize':
        if(o.hangar||o.berth)throw Error('Hangar dimensions are fixed. Size the visiting ship before docking.');
        o.radius=range(a[0],0,MAX_COORD)/SCALE;
        if(o.classicType==='Planet'){o.cloudRadius=o.radius*1.05;o.atmosphereRadius=o.radius*1.2;this.updatePlanetCollision(o);return;}
        if(o.collidable!==false){o.collisionRadius=o.radius;delete o.collisionBox;}
        if(o.avoidanceRadius!==undefined)o.avoidanceRadius=o.radius*1.2;
        if(o.gravityRadius!==undefined)o.gravityRadius=o.radius;
        return;
      case 'setAvoidanceRadius':o.avoidanceRadius=range(a[0],0,MAX_COORD)/SCALE;return;
      case 'setPlanetRadius':
        o.radius=range(a[0],0,MAX_COORD)/SCALE;o.cloudRadius=o.radius*1.05;o.atmosphereRadius=o.radius*1.2;
        this.updatePlanetCollision(o);return;
      case 'setDistanceFromMovementPlane':o.z=range(a[0],-MAX_COORD,MAX_COORD)/SCALE;if(o.classicType==='Planet')this.updatePlanetCollision(o);return;
      case 'setAxialRotationTime':o.axialRotationTime=num(a[0]);return;
      case 'setPlanetSurfaceTexture':o.surfaceTexture=clipText(a[0],200);return;
      case 'setPlanetCloudTexture':o.cloudTexture=clipText(a[0],200);return;
      case 'setPlanetAtmosphereTexture':o.atmosphereTexture=clipText(a[0],200);return;
      case 'setPlanetAtmosphereColor':o.atmosphereColor=a.slice(0,3).map(x=>range(x,0,1));return;
      case 'setPlanetCloudRadius':o.cloudRadius=range(a[0],0,MAX_COORD)/SCALE;return;
      case 'setOrbit':{const target=this.object(a[0]);if(target)o.classicOrbit={target:target.id,period:num(a[1]),distance:dist(o,target),center:{x:target.x,y:target.y}};else delete o.classicOrbit;return;}
      case 'setDuration':case 'setLifetime':
        if(o.classicType==='ScanProbe')o.classicProbeLifetime=range(a[0],0,86400);
        else if(e.projectiles.includes(o))o.lifetime=(o.age??0)+range(a[0],0,86400);
        else {o.lifetimeDuration=range(a[0],0,86400);o.lifetimeAt=e.state.time+o.lifetimeDuration;}
        return;
      case 'setSpeed':if(e.projectiles.includes(o))o.speed=range(a[0],0,100000)/SCALE;else if(o.classicMissileFlight)o.classicMissileFlight.speed=range(a[0],0,100000)/SCALE;else o.classicProbeSpeed=range(a[0],0,100000)/SCALE;return;
      case 'setMissileSize':o.scale=String(a[0]).toLowerCase()==='large'?2:String(a[0]).toLowerCase()==='small'?.5:1;return;
      case 'setOwner':o.classicProbeOwner=this.physicalId(a[0]);o.owner=this.physicalId(a[0]);if(this.object(a[0])){const owner=this.object(a[0]);o.faction=owner.faction;o.classicHasFaction=owner.classicHasFaction!==false;this.setRelation(o);}return;
      case 'setTarget':if(o.classicType==='ScanProbe')o.classicProbeTarget=coords(a[0],a[1]);else if(o.classicType==='BeamEffect'){o.classicEffectTarget=this.physicalId(a[0]);o.classicEffectTargetOffset=a.slice(1,4).map(n=>num(n));}else if(e.projectiles.includes(o))o.to=this.physicalId(a[0]);else if(o.classicMissileHoming)o.classicMissileHoming.target=this.physicalId(a[0]);else o.target=this.physicalId(a[0]);return;
      case 'setScanProbeCount':o.probes=range(a[0],0,1000);return;
      case 'setMaxScanProbeCount':case 'setScanProbeCountMax':o.classicProbeMax=range(a[0],0,1000);return;
      case 'setSpin':o.spin=num(a[0]);return;
      case 'setRadarTraceColor':o.radarColor=a.slice(0,3);return;
      case 'setRadarTrace':case 'setRadarTraceIcon':o.radarIcon=clipText(a[0],200);o.radarTrace=o.radarIcon;return;
      case 'setRadarTraceScale':o.radarScale=num(a[0]);return;
      case 'setTexture':o.classicEffectTexture=clipText(a[0],200);return;
      case 'setBeamFireSound':o.classicEffectSound=clipText(a[0],200);return;
      case 'setBeamFireSoundPower':o.classicEffectSoundPower=range(a[0],0,100);return;
      case 'setRing':o.classicEffectRing=!!a[0];return;
      case 'setOnRadar':o.classicEffectRadar=!!a[0];return;
      case 'setSource':o.classicEffectSource=this.physicalId(a[0]);o.classicEffectSourceOffset=a.slice(1,4).map(n=>num(n));return;
      case 'setTargetPosition':o.wormholeTarget=coords(a[0],a[1]);return;
      case 'setRange':o.warpJammerRadius=range(a[0],0,MAX_COORD)/SCALE;return;
      case 'setColor':o.color=a.slice(0,3);return;
      case 'setPoints':{const points=[];for(let n=0;n<a.length-1;n+=2)points.push(coords(a[n],a[n+1]));if(points.length){o.x=points.reduce((sum,pt)=>sum+pt.x,0)/points.length;o.y=points.reduce((sum,pt)=>sum+pt.y,0)/points.length;o.points=points;}return;}
      case 'setLocalSkybox':
        o.localSkybox=clipText(a[0],200);
        if(a[1]!=null)o.skyboxFadeDistance=range(a[1],0,MAX_COORD)/SCALE;
        return;
      case 'allowPickup':o.pickup=!!a[0];return;
      case 'setReputationPoints':this.setReputation(o.faction,num(a[0]));return;
      case 'addReputationPoints':if(a[0]>0)this.setReputation(o.faction,this.reputation(o.faction)+a[0]);return;
      case 'addToShipLog':if(o.classicType==='PlayerSpaceship')this.shipLog(o,clipText(a[0]),a.slice(1));return;
      case 'addBroadcast': {
        const threshold=Number.isInteger(a[0])&&a[0]>=0&&a[0]<=2?a[0]:0,text=o.name+' : '+clipText(a[1]);
        for(const target of this.store.players.map(id=>this.object(id)).filter(Boolean)) {
          const relation=this.relation(target.faction,o.faction);
          if(relation==='ally')this.shipLog(target,text,[154,255,154,255]);
          else if(relation==='neutral'&&threshold>=1)this.shipLog(target,text,[128,128,128,255]);
          else if(threshold>=2)this.shipLog(target,text,[255,102,102,255]);
        }
        return;
      }
      case 'commandAddWaypoint':case 'addWaypoint': {
        if(this.hasComponent(o,'waypoints')) {
          const at=coords(a[0],a[1]);
          addClassicWaypoint(classicBridge(e,o),at.x,at.y);
        }
        return;
      }
      case 'commandRemoveWaypoint':case 'removeWaypoint':
        if(this.hasComponent(o,'waypoints'))removeWaypointAt(classicBridge(e,o),o,method==='removeWaypoint'?a[0]-1:a[0]);return;
      case 'commandMoveWaypoint':{
        if(this.hasComponent(o,'waypoints')){
          const at=coords(a[1],a[2]);
          moveClassicWaypoint(classicBridge(e,o),a[0],at.x,at.y);
        }
        return;
      }
      case 'commandSetRotation':case 'commandTargetRotation':if(this.hasComponent(o,'maneuvering_thrusters')){o.course=normalize(num(a[0])+90);o.classicRotationTargetActive=true;delete o.classicRotationRequest;}return;
      case 'commandImpulse':if(this.hasComponent(o,'impulse_engine'))o.throttle=range(num(a[0])*100,-100,100);return;
      case 'commandWarp':
        if(this.hasComponent(o,'warp_drive') && (num(a[0])<=0 || !(o.berth || deckBusy(e,o)))) {
          o.warp=num(a[0])>0;
          o.warpRequest=range(a[0],0,o.warpMaxLevel??4);
        }
        return;
      case 'commandJump':startClassicJump(e,o,num(a[0]));return;
      case 'commandAbortJump':abortClassicJump(o);return;
      case 'commandCombatManeuver':setClassicManeuver(o,{boost:a[0],strafe:a[1]});return;
      case 'commandCombatManeuverBoost':setClassicManeuver(o,{boost:a[0]});return;
      case 'commandCombatManeuverStrafe':setClassicManeuver(o,{strafe:a[0]});return;
      case 'commandActivateSelfDestruct':activateClassicSelfDestruct(e,o);return;
      case 'commandCancelSelfDestruct':cancelClassicSelfDestruct(o);return;
      case 'commandConfirmDestructCode':confirmClassicSelfDestruct(o,a[0],a[1]);return;
      case 'commandSetShields':if(!(a[0]&&o.classicCalibration>0)&&shieldMax(o).length)setShieldsUp(e,o,!!a[0]);return;
      case 'setHangar':
        if (o.hangar && this.objects().some(other=>other.berth?.host===o.id || other.apronFlight?.host===o.id))
          throw Error('Cannot refit an occupied hangar.');
        if (o.hangar && managedShips(this,o).length) throw Error('Release routes before refitting a hangar.');
        fitHangar(o,a[0],a[1]??undefined);
        setHangarTraffic(this,o,'transit');return;
      case 'queueHangarEvent':o.hangarEventResult=queueHangarEvent(o,e.state.time,a[0]);return;
      case 'clearHangarEvents':o.hangarEventResult=clearHangarEvents(o,e.state.time);return;
      case 'setHangarTraffic':setHangarTraffic(this,o,a[0],JSON.parse(a[1]));return;
      case 'scheduleHangarShip':scheduleShip(this,o,this.object(a[0]),JSON.parse(a[1]));return;
      case 'cancelHangarRoute':if(o.itinerary) cancelRoute(o);return;
      case 'setHangarCrew':setHangarCrew(o,JSON.parse(a[0]));return;
      case 'setHangarManualEntry':
        if(!o.hangar || typeof a[0]!=='boolean')throw Error('Fit a hangar first and pass true or false to setHangarManualEntry.');
        o.hangarManualEntry=a[0];return;
      case 'setHangarField':
        if(!o.hangar||!fieldStyles.includes(a[0]))throw Error('Fit a hangar first and select '+fieldStyles.join(', ')+'.');
        o.hangarField=a[0];return;
      case 'parkInHangar': {
        const host=this.object(a[0]);
        if (!host?.hangar || relation(e,o,host)==='hostile' || !enterHangar(e,o,host,true,a[1]))
          throw Error('No suitable free bay for '+o.name+'.');
        if (o.classicType==='CpuShip') o.legacyOrder='idle';
        return;
      }
      case 'commandDock':requestClassicDock(e,o,this.object(a[0]),a[1]);return;
      case 'commandUndock':undockClassic(o,e.state.time,e.getObject(o.docked),e);return;
      case 'commandAbortDock':abortClassicDock(o,e.state.time);return;
      case 'commandSetTarget':this.componentPresence(o,'weapons_target',true);this.setWeaponTarget(o,this.object(a[0])?.id??null);return;
      case 'commandScan':if(o.classicType==='PlayerSpaceship'&&this.object(a[0]))startClassicScan(e,{id:this.physicalId(a[0]),force:true,ship:o});return;
      case 'commandCancelScan':if(o.classicType==='PlayerSpaceship')cancelClassicScan(e,o);return;
      case 'commandLaunchProbe':{const target=coords(a[0],a[1]);launchClassicProbe(e,target.x,target.y,o);return;}
      case 'commandOpenTextComm':{
        const target=this.object(a[0]);
        if(o.classicType!=='PlayerSpaceship'||!target||bridge.hail&&!bridge.hail.ringing)return;
        if(bridge.hail)e.closeHail(o);
        if(target.classicType==='PlayerSpaceship')callPlayer(e,o,target);
        else if(this.hasComponent(target,'comms_receiver')){
          const hail=e.setHail(target.id,{name:target.name,lines:[],options:[]},o);
          Object.assign(hail,{dialing:true,classicScriptDialing:true,opensAt:state.time+2});
          e.log('Hailing '+target.name+'.',o);
        }
        return;
      }
      case 'commandCloseTextComm':if(o.classicType==='PlayerSpaceship'&&bridge.hail){e.closeHail(o);e.scenario.onAction?.(e,'comms',{type:'hangup'},o.id);}return;
      case 'commandSetScienceLink':linkClassicProbe(e,a[0]?this.physicalId(a[0]):null,{force:true,ship:o});return;
      case 'commandClearScienceLink':linkClassicProbe(e,null,{force:true,ship:o});return;
      case 'commandAnswerCommHail':if(o.classicType==='PlayerSpaceship'&&bridge.hail){if(a[0]){if(bridge.hail.classicChat)acceptClassicChat(e,o,bridge.hail);else {e.answerHail(o);e.scenario.onHail?.(e,bridge.hail.id,o.id);}}else e.closeHail(o);}return;
      case 'commandSendComm':if(o.classicType==='PlayerSpaceship'){const option=bridge.hail?.options?.[a[0]];if(option){e.addLine(bridge.hail.id,o.name,option.label,o);e.scenario.onAction?.(e,'comms',{type:'reply',id:option.id},o.id);}}return;
      case 'commandSendCommPlayer':if(o.classicType==='PlayerSpaceship'&&bridge.hail?.classicChat)sendClassicChat(e,{text:clipText(a[0],500)},{player:o,bridge});return;
      case 'commandMainScreenSetting':case 'commandSetMainScreenSetting':{const value=String(a[0]).toLowerCase(),view=({back:'rear',longrange:'longRange'})[value]??value;if(o.classicType==='PlayerSpaceship'&&['front','rear','left','right','tactical','target','longRange','strategic'].includes(view))bridge.view=view;return;}
      case 'commandMainScreenOverlay':
        if (o.classicType==='PlayerSpaceship') {
          const show=String(a[0]).toLowerCase()==='showcomms';
          bridge.classicMainScreenOverlay=show?'showcomms':'hidecomms';
          const channel=bridge.hail;
          if (channel) channel.onScreen=show && !channel.ringing && !channel.dialing && e.prepareHailVideo(channel);
        }
        return;
      case 'commandSetAlertLevel':if(this.hasComponent(o,'player_control'))bridge.alert=String(a[0]).toLowerCase().includes('red')?'red':String(a[0]).toLowerCase().includes('yellow')?'yellow':'green';return;
      case 'commandSetBeamFrequency':if(this.hasComponent(o,'beam_weapons'))o.beamFrequency=range(a[0],0,20);return;
      case 'commandSetBeamSystemTarget':{if(!this.hasComponent(o,'beam_weapons'))return;const value=String(a[0]).toLowerCase(),system=({maneuver:'maneuvering',warp:'warpdrive',unknown:'hull',none:'hull'})[value]??value;o.subsystem=system;return;}
      case 'commandLoadTube':classicTubeAction(e,o,{type:'loadTube',tube:a[0],ammo:weapon(a[1])});return;
      case 'commandUnloadTube':classicTubeAction(e,o,{type:'unloadTube',tube:a[0]});return;
      case 'commandFireTube':{
        const tube=o.classicWeaponTubes?.[a[0]];
        if(tube)classicTubeAction(e,o,{type:'fireTube',tube:a[0],heading:Number.isFinite(a[1])?normalize(a[1]+90):tubeBearing(o,tube)});
        return;
      }
      case 'commandFireTubeAtTarget':{
        const target=this.object(a[1]),tube=o.classicWeaponTubes?.[a[0]];
        if(target&&tube){
          const aim=firingSolution(o,tube,target);
          classicTubeAction(e,o,{type:'fireTube',tube:a[0],heading:Number.isFinite(aim)?aim:tubeBearing(o,tube)});
        }
        return;
      }
      case 'commandSetShieldFrequency':{const next=range(a[0],0,20);if(this.hasComponent(o,'shields')&&!(o.classicCalibration>0)&&next!==o.shieldFrequency){o.classicCalibration=o.classicCalibrationTime??25;o.shieldFrequency=next;setShieldsUp(e,o,false);}return;}
      case 'commandSetSystemPowerRequest':{const sys=classicSystem(o,a[0]);if(sys)sys.powerRequest=range(a[1],0,3)*100;return;}
      case 'commandSetSystemCoolantRequest':{const sys=classicSystem(o,a[0]);if(sys&&o.classicHasCoolant)sys.coolantRequest=range(a[1],0,Math.min(10,val.maxCoolant??10));return;}
      case 'applyDamage':{
        const instigator=this.object(a[1]),kind=a[2]??'energy',point=typeof a[3]==='number'&&typeof a[4]==='number'?coords(a[3],a[4]):instigator??o;
        const origin={id:instigator?.id??'environment',x:point.x,y:point.y,damageType:kind,frequency:num(a[5],-1),systemTarget:({beam_weapons:"beamweapons",missile_tubes:"missilesystem",maneuvering_thrusters:"maneuvering",impulse_engine:"impulse",warp_drive:"warpdrive",jump_drive:"jumpdrive",front_shield:"frontshield",rear_shield:"rearshield"})[a[6]]??a[6]};
        e.damageClassic(physical,range(a[0],0,100000),origin.id,kind,origin);return;
      }
      case 'takeDamage':{const origin=typeof a[2]==='number'&&typeof a[3]==='number'?{id:'environment',...coords(a[2],a[3])}:undefined;if(e.damageClassic)e.damageClassic(physical,range(a[0],0,100000),'environment',a[1]??'energy',origin);else e.damage(physical,range(a[0],0,100000),'environment',a[1]??'energy',origin);return;}
      case 'addCustomButton':case 'addCustomMessage':case 'addCustomInfo': {
        const [position,controlId,label,order,...otherPositions]=a; const controls=state.classicControls;
        const found=controls.findIndex(c=>c.entity===physical&&c.id===controlId);
        const control={entity:physical,id:clipText(controlId,120),position:clipText(position,50),label:clipText(label),type:method.slice(9).toLowerCase(),order:num(order)};
        if(otherPositions.length)control.positions=[position,...otherPositions].map(pos=>clipText(pos,50));
        if(found>=0)controls[found]=control;
        else {if(controls.length>=4096||controls.filter(c=>c.entity===physical).length>=120)throw Error('Too many custom controls.');controls.push(control);}return;
      }
      case 'removeCustom':state.classicControls=state.classicControls.filter(c=>c.entity!==physical||c.id!==a[0]);return;
    }
    if(method.startsWith('setSystem')) {
      const sys=classicSystem(o,a[0]),property=systemProperties[method.slice(9)];
      if(sys&&property) {sys[property]=num(a[1])*(percentageSystemProperties.has(property)?100:1);syncGroupedSystems(o);}
      return;
    }
    if(method.startsWith('set')||method.startsWith('command')||method.startsWith('weaponTube')||method==='addBroadcast') {
      // Preserve standard per-entity configuration even when a display or
      // station has no corresponding control. Getters read the same value.
      val[fieldName(method)]=a.length===1?a[0]:a.slice();
      return;
    }
    throw Error(`Unsupported Lua operation: ${method}.`);
  }
  message(text,source,timeout=5) {
    const e=this.engine,value=clipText(text);
    if(!value)return;
    const last=e.state.classicMessage;
    if(last?.text!==value || e.state.time>last.at+last.timeout)e.announce(source?`${source.name}: ${value}`:value);
    e.state.classicMessage={text:value,at:e.state.time,timeout:range(timeout??5,0,3600)};
    if(e.state.outcome)e.state.outcome.text=value;
    else if(e.state.objective==='')e.state.objective=value;
  }
  scanFactions(o) {return [...new Set([...factions,...Object.keys(o.classicScanStates??{})])];}
  componentPresence(o,name,enabled) {
    if(!o.classicECSComponents||!Object.hasOwn(o.classicECSComponents,name))return;
    if(enabled&&o.classicECSComponents[name]===null)delete o.classicECSComponents[name];
    else if(!enabled)o.classicECSComponents[name]=null;
  }
  shipLog(ship,text,color) {
    if(!text)return;
    const engine=this.engine;
    engine.log(text,ship);
    const entry=classicBridge(engine,ship).log.at(-1);
    if(!entry)return;
    if(color.length>=3&&color.slice(0,3).every(v=>typeof v==='number'))entry.color=color.slice(0,4).map(v=>range(v,0,255));
    else if(typeof color[0]==='string')entry.color=clipText(color[0],40);
  }
  updatePlanetCollision(o) {
    o.collisionRadius=1.1*Math.sqrt(Math.max(0,o.radius**2-(o.z??0)**2));
    o.avoidanceRadius=1.1*o.collisionRadius;
  }
  configureManeuver(o,boost,strafe) {
    props(o).canCombatManeuver=true;
    o.combatBoostSpeed=range(boost,0,100000)/SCALE;o.combatStrafeSpeed=range(strafe,0,100000)/SCALE;
    o.classicCombat??={boostRequest:0,strafeRequest:0,boostActive:0,strafeActive:0,charge:1,chargeTime:20,boostMaxTime:3,strafeMaxTime:3,boostHeat:.2,strafeHeat:.2};
  }
  repairCrewCount(o,count) {
    const rooms=o.classicRooms??[];
    const crew=o.classicRepairCrew??=[];
    const amount=range(count,0,32)|0;
    if(!rooms.length)return;
    if(crew.length>amount)crew.length=amount;
    while(crew.length<amount) {
      const id=crew.length,room=rooms[id%rooms.length];
      const [x,y]=room.position;
      crew.push({id,x,y,target:[x,y],route:[]});
    }
    props(o).repairCrewCount=amount;
  }
  playerDrives(template) {
    const rule=this.engine.state.classicRules?.playerDrives;
    return !rule||rule==='template'?driveSet(template.warp_drive,template.jump_drive):rule;
  }
  setWarpDrive(o,enabled) {
    o.classicWarpDrive=enabled;o.warpSpeed=enabled?10:0;
    o.warpRequest=0;o.warpLevel=0;o.warp=false;
    if(enabled)Object.assign(o,{warpMaxLevel:4,warpChargeTime:4,warpDechargeTime:2,classicWarpEnergy:1.7,classicWarpHeat:.02});
    this.componentPresence(o,'warp_drive',enabled);this.setDriveSystem(o,'warpdrive',enabled,true);
  }
  setJumpDrive(o,enabled) {
    o.classicJumpDrive=enabled;o.jumpDelay=0;o.jumpDistance=0;
    if(enabled)Object.assign(o,{classicJumpRange:[5000,50000],classicJumpDriveCharge:50000,classicJumpChargeTime:90,classicJumpEnergy:2,classicJumpHeat:.35,classicJumpActivation:10});
    else o.classicJumpDriveCharge=0;
    this.componentPresence(o,'jump_drive',enabled);this.setDriveSystem(o,'jumpdrive',enabled,true);
  }
  setDriveSystem(o,key,enabled,reset=false) {
    o.classicSystems??={};
    if(!enabled)delete o.classicSystems[key];
    else if(reset||!o.classicSystems[key])o.classicSystems[key]={power:100,powerRequest:100,health:100,healthMax:100,heat:0,hacked:0,coolant:0,coolantRequest:0,powerFactor:1,powerRate:.3,coolantRate:1.2,heatRate:.05,autoRepair:0,damageRate:.08,canHack:true};
    syncGroupedSystems(o);
  }
  releaseComponents(o) {releaseNativeComponents(this,o);}
  expiredEffects() {
    const time=this.engine.state.time,expired=o=>o.lifetimeAt!==undefined&&o.lifetimeAt<=time&&!o.classicDestroyed;
    return [this.engine.state.objects,this.engine.state.legacyScenery].flatMap(objects=>objects.filter(expired));
  }
  updatePlayers() {
    this.engine.state.classicPlayerShips=this.store.players
      .map(id=>this.object(id)).filter(o=>o&&!o.classicDestroyed)
      .map(o=>({id:o.id,entity:o.classicEntityId,name:o.name,template:o.classicTemplate,controlled:o===primaryClassicShip(this.engine),locked:!!props(o).controlCode}));
  }
  spawnableTemplates() {
    if(!this.store.allowNew)return [];
    return Object.entries(templates).filter(([,t])=>t.__type==='playership'&&!t.__hidden)
      .map(([id,t])=>({id,label:t.typename?.localized??id,description:t.__description??'',drives:this.playerDrives(t)}));
  }
  stationRoles(position) {
    const roles={helms:['helm'],helm:['helm'],helmsofficer:['helm'],tactical:['helm','weapons'],tacticalofficer:['helm','weapons'],weapons:['weapons'],weaponsofficer:['weapons'],science:['science'],scienceofficer:['science'],relay:['comms'],relayofficer:['comms'],altrelay:['comms'],commsonly:['comms'],shiplog:['comms'],operations:['science','comms'],operationsofficer:['science','comms'],engineering:['engineering'],engineeringsofficer:['engineering'],'engineering+':['engineering'],engineeringadvanced:['engineering'],damagecontrol:['engineering'],powermanagement:['engineering'],database:['science'],captain:['captain'],single:['helm','weapons','comms'],singlepilot:['helm','weapons','comms'],mainscreen:['captain']};
    return roles[String(position).replaceAll(' ','').toLowerCase()]??[];
  }
  transfer(fromLogical,toLogical,position) {
    this.store.transferResult=false;
    const from=this.object(fromLogical),to=this.object(toLogical);
    if(!from||!to||from===to||from.classicType!=='PlayerSpaceship'||to.classicType!=='PlayerSpaceship')return false;
    if(position!=null&&!classicNativePositionAllowed(from,position))return false;
    if(classicMultiCrew(this.engine)) {
      const roles=position===null||position===undefined?null:this.stationRoles(position);
      if(roles&&!roles.length)return false;
      if(!this.engine.transferClassicCrew(from.id,to.id,roles))return false;
      this.store.controlled=this.logicalId(primaryClassicShip(this.engine)?.id??'player');
    } else {
      if(this.store.controlled!==fromLogical)return false;
      const targetId=to.id;
      if(!this.engine.transferClassicPlayer(targetId))return false;
      this.store.entityMap[fromLogical]=targetId;this.store.entityMap[toLogical]='player';
      this.store.controlled=toLogical;this.setRelation(this.engine.state.player);
    }
    this.updatePlayers();this.store.transferResult=true;return true;
  }
  reputation(faction) { return this.store.reputation?.['@'+faction]??0; }
  setReputation(faction,value) {
    this.store.reputation??={};this.store.reputation['@'+faction]=range(value,0,100000000);
    if(this.engine.state.player.faction===faction)this.engine.state.player.reputation=this.store.reputation['@'+faction];
  }
  sector(x,y) { return sectorName(x,y); }
  sectorCoordinates(name) { return sectorCoordinates(name); }
  inside(zone,o) {
    if(!zone||!o)return false;
    const p=zone.points??[];
    let inside=false;
    for(let i=0,j=p.length-1;i<p.length;j=i++) {
      const a=p[i],b=p[j];
      if((a.y>o.y)!==(b.y>o.y)&&o.x<(b.x-a.x)*(o.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
    }
    return inside;
  }
}
