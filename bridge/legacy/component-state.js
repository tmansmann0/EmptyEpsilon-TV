import { ORDNANCE } from '../client/classic-ballistics.js';
import { models, templates } from './catalog-data.js';
import { classicBridge } from '../server/sim/classic-crews.js';
import { classicSystem, classicRepair, syncGroupedSystems } from '../server/sim/classic-systems.js';
import { classicScanState, setClassicScanState } from '../server/sim/classic-science.js';
import { classicWaypointLabel } from '../server/sim/classic-waypoints.js';

const SCALE=100;
const own=(object,key)=>object!=null&&Object.hasOwn(object,key);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
const n=(v,d=0)=>typeof v==='number'&&Number.isFinite(v)?v:d;
const point=(value)=>({x:clamp(value?.[0],-100000000,100000000)/SCALE,y:-clamp(value?.[1],-100000000,100000000)/SCALE});
const nativePoint=o=>[n(o?.x)*SCALE,-n(o?.y)*SCALE];
const entity=(world,id)=>id?{$entity:world.logicalId(id)}:null;
const physical=(world,ref)=>ref?.$entity?world.physicalId(ref.$entity):null;
const faction=name=>name?{$faction:name}:null;
const marker=value=>value?.$entity||value?.$faction||value?.$function;
const percent=(value,max)=>max>0?clamp(value*100/max,0,100):0;
const sum=a=>a.reduce((acc,x)=>acc+n(x),0);
const array=value=>Object.entries(value??{}).filter(([key])=>/^\d+$/.test(key)).sort(([a],[b])=>Number(a)-Number(b)).map(([,v])=>v);
const numberFields={
  power_level:'power',power_request:'powerRequest',health:'health',health_max:'healthMax',heat_level:'heat',
  hacked_level:'hacked',coolant_level:'coolant',coolant_request:'coolantRequest',
  power_factor:'powerFactor',power_change_rate_per_second:'powerRate',coolant_change_rate_per_second:'coolantRate',
  heat_add_rate_per_second:'heatRate',auto_repair_per_second:'autoRepair',damage_per_second_on_overheat:'damageRate'
};
const percentFields=new Set(['power','powerRequest','health','healthMax','heat','hacked']);
const systemNames={
  reactor:'reactor',beam_weapons:'beamweapons',missile_tubes:'missilesystem',maneuvering_thrusters:'maneuvering',
  impulse_engine:'impulse',warp_drive:'warpdrive',jump_drive:'jumpdrive',
};
const reverseOrders={
  idle:'Idle',roaming:'Roaming',retreat:'Retreat',standGround:'Stand Ground',defendLocation:'Defend Location',
  defendTarget:'Defend Target',formation:'Fly in formation',flyTowards:'Fly towards',
  flyTowardsBlind:'Fly towards (ignore all)',dock:'Dock',attack:'Attack'
};
const scanStateNames={none:'none',notscanned:'none',not:'none',fof:'fof',friendorfoeidentified:'fof',simple:'simple',simplescan:'simple',full:'full',fullscan:'full'};
const orderNames=Object.fromEntries(Object.entries(reverseOrders).map(([key,name])=>[name.toLowerCase(),key]));
Object.assign(orderNames,{standground:'standGround',defendlocation:'defendLocation',defendtarget:'defendTarget',flyformation:'formation',flytowards:'flyTowards',flytowardsblind:'flyTowardsBlind'});
const crewPositions=['helms','weapons','engineering','science','relay','tactical','engineering+','operations','singlepilot',
  'damagecontrol','powermanagement','database','altrelay','commsonly','shiplog'];
const crewAliases={helmsofficer:'helms',weaponsofficer:'weapons',engineeringsofficer:'engineering',scienceofficer:'science',relayofficer:'relay',
  tacticalofficer:'tactical','engineering+officer':'engineering+',engineeringadvanced:'engineering+',engineeringadvancedofficer:'engineering+',
  operationsofficer:'operations',single:'singlepilot',databaseview:'database'};
function normalizeCrewPositions(value) {
  const positions=Array.isArray(value)?value:[value];
  const selected=new Set();
  for(const item of positions) {
    if(typeof item!=='string')throw Error('Invalid crew position.');
    const name=item.toLowerCase(),canonical=crewAliases[name]??name;
    if(!crewPositions.includes(canonical))throw Error('Unknown CrewPosition: '+name);
    selected.add(canonical);
  }
  return crewPositions.filter(position=>selected.has(position));
}
const potential=[
  'transform','physics','callsign','typename','faction','hull','shields','reactor','beam_weapons','missile_tubes','impulse_engine',
  'maneuvering_thrusters','warp_drive','jump_drive','combat_maneuvering_thrusters','docking_bay','docking_port','radar_signature',
  'science_description','scan_state','radar_trace','short_range_radar','long_range_radar','radar_block','never_radar_blocked',
  'gravity','warp_jammer','avoid_object','orbit','spin','planet_render','zone','player_control','ai_controller','ship_log',
  'science_scanner','hacking_device','self_destruct','scan_probe_launcher','comms_receiver','comms_transmitter','coolant','waypoints',
  'radar_link','share_short_range_radar','allow_radar_link','mesh_render','lifetime','move_to','pickup','explosion_effect','beam_effect',
  'missile_flight','missile_homing','explode_on_touch','delayed_explode_on_touch','explode_on_timeout','constant_particle_emitter',
  'nebula_renderer','billboard_render','on_destroyed','collision_callback','internal_rooms','internal_crew','internal_repair_crew','weapons_target','custom_ship_functions'
];

function ensureProperties(o) { return o.classicProperties??={}; }
function liveSystem(o,name,data,prefix='') {
  const system=classicSystem(o,name);
  if(!system)return data;
  for(const [raw,key] of Object.entries(numberFields)) {
    if(system[key]!==undefined)data[prefix+raw]=system[key]/(percentFields.has(key)?100:1);
  }
  if(system.canHack!==undefined)data[prefix+'can_be_hacked']=system.canHack;
  return data;
}
function applySystem(world,o,name,data,prefix='') {
  world.setDriveSystem(o,name,true);
  const system=classicSystem(o,name);
  for(const [raw,key] of Object.entries(numberFields)) {
    if(typeof data[prefix+raw]==='number')system[key]=data[prefix+raw]*(percentFields.has(key)?100:1);
  }
  if(typeof data[prefix+'can_be_hacked']==='boolean')system.canHack=data[prefix+'can_be_hacked'];
  syncGroupedSystems(o);
}
function values(o,name) {
  const data=o.classicECSComponents?.[name]??templates[o.classicTemplate]?.[name]??{};
  return Object.assign({},structuredClone(data));
}

export function hasNativeComponent(world,o,name) {
  if(!o)return false;
  if(own(o.classicECSComponents,name)) {
    if(o.classicECSComponents[name]!==null)return true;
    // A native Target can be reacquired by AI or a crew command after Lua
    // removes the component; the live lock is authoritative in that case.
    return name==='weapons_target'&&world.weaponTarget(o)!=null;
  }
  const kind=o.classicType, props=o.classicProperties??{};
  if(o.classicCrewRef)return name==='internal_crew'||name==='internal_repair_crew';
  if(own(systemNames,name))return !!classicSystem(o,systemNames[name]);
  switch(name) {
    case 'transform':return o.classicHasTransform!==false;
    case 'callsign':return ['PlayerSpaceship','CpuShip','SpaceStation'].includes(kind)||o.classicCallSignSet===true;
    case 'faction':return !!o.faction&&o.classicHasFaction!==false;
    case 'typename':return !!o.classicTemplate||!!o.classicTypeName;
    case 'physics':return o.collidable!==false;
    case 'hull':return o.classicHasHull??['PlayerSpaceship','CpuShip','SpaceStation','ScanProbe','WarpJammer'].includes(kind);
    case 'shields':return o.classicHasShields??!!o.classicShieldMax?.length;
    case 'player_control':case 'ship_log':case 'custom_ship_functions':case 'comms_transmitter':return kind==='PlayerSpaceship';
    case 'waypoints':return own(templates[o.classicTemplate],name);
    case 'ai_controller':return o.legacyOrder!==undefined;
    case 'docking_bay':return !!o.classicDockBay;
    case 'docking_port':return !!o.classicDockPort;
    case 'combat_maneuvering_thrusters':return !!o.classicCombat;
    case 'science_scanner':return !!props.canScan;
    case 'hacking_device':return !!props.canHack;
    case 'self_destruct':return !!props.canSelfDestruct;
    case 'scan_probe_launcher':return !!props.canLaunchProbe;
    case 'comms_receiver':return kind==='SpaceStation'||kind==='CpuShip'||props.commsScript!==undefined;
    case 'coolant':return !!o.classicHasCoolant;
    case 'radar_link':return kind==='PlayerSpaceship'&&!!props.canLaunchProbe;
    case 'share_short_range_radar':return !!o.classicShareRadar;
    case 'allow_radar_link':return kind==='ScanProbe';
    case 'gravity':return ['BlackHole','WormHole'].includes(kind);
    case 'radar_block':return kind==='Nebula'||o.radarBlockRadius>0;
    case 'never_radar_blocked':return ['Nebula','Planet','BlackHole','WormHole'].includes(kind)||o.neverRadarBlocked===true;
    case 'warp_jammer':return kind==='WarpJammer'||o.warpJammerRadius>0;
    case 'pickup':return !!o.pickup;
    case 'on_destroyed':return !!o.classicCallbacks?.destroyed;
    case 'collision_callback':return !!(o.classicCallbacks?.collision||o.classicCallbacks?.playerCollision);
    case 'planet_render':return kind==='Planet';
    case 'zone':return kind==='Zone';
    case 'mesh_render':return !!o.classicModel||['Asteroid','VisualAsteroid','Artifact'].includes(kind);
    case 'radar_trace':return !['VisualAsteroid','ExplosionEffect','ElectricExplosionEffect','BeamEffect'].includes(kind)&&o.classicHasTransform!==false;
    case 'radar_signature':return !!props.radarSignatureInfo||o.classicHasTransform!==false;
    case 'scan_state':return kind==='CpuShip'||kind==='PlayerSpaceship'||!!props.scanningParameters;
    case 'science_description':return !!o.classicDescriptions;
    case 'long_range_radar':return kind==='PlayerSpaceship'||!!props.longRangeRadarRange;
    case 'spin':return !!o.spin||kind==='Asteroid'||kind==='VisualAsteroid';
    case 'orbit':return !!o.classicOrbit;
    case 'avoid_object':return !!o.avoidanceRadius;
    case 'explode_on_touch':return ['Asteroid','HomingMissile','Nuke','EMPMissile','HVLI'].includes(kind);
    case 'delayed_explode_on_touch':case 'constant_particle_emitter':return kind==='Mine';
    case 'billboard_render':return kind==='BlackHole'||kind==='WormHole';
    case 'nebula_renderer':return kind==='Nebula';
    case 'lifetime':return kind==='ScanProbe'||o.lifetimeAt!==undefined||o.lifetime!==undefined;
    case 'move_to':return !!o.classicMoveTo||kind==='ScanProbe'&&!!o.classicProbeTarget;
    case 'missile_flight':return !o.classicFlightDisabled&&(!!o.classicMissileFlight||['HomingMissile','Nuke','EMPMissile','HVLI'].includes(kind)||kind==='Mine'&&!!o.mineEjectSpeed);
    case 'missile_homing':return !o.classicHomingDisabled&&(!!o.classicMissileHoming||['HomingMissile','Nuke','EMPMissile'].includes(kind));
    case 'explode_on_timeout':return !!o.classicExplodeOnTimeout||['Nuke','EMPMissile'].includes(kind);
    case 'explosion_effect':return kind==='ExplosionEffect'||kind==='ElectricExplosionEffect';
    case 'beam_effect':return kind==='BeamEffect';
    case 'internal_rooms':return !!o.classicRooms?.length;
    case 'weapons_target':return !!o.classicHasWeaponTarget||world.weaponTarget(o)!=null;
    default:return own(templates[o.classicTemplate],name);
  }
}
export function componentNames(world,o) {
  return [...new Set([...potential,...Object.keys(o.classicECSComponents??{}),...Object.keys(templates[o.classicTemplate]??{}).filter(name=>!name.startsWith('__'))])].filter(name=>hasNativeComponent(world,o,name));
}

function readComponent(world,o,name) {
  if(!hasNativeComponent(world,o,name))return null;
  const data=values(o,name), p=o.classicProperties??{}, e=world.engine;
  const add=fields=>Object.assign(data,fields);
  switch(name) {
    case 'transform':return add({position:nativePoint(o),rotation:o.classicRawHeading===o.heading?o.classicRawRotation:(o.heading+270)%360});
    case 'physics': {
      const speed=n(o.velocity??o.speed),heading=n(o.heading)*Math.PI/180;
      const velocity=[n(o.velocityX,Math.sin(heading)*speed)*SCALE,-n(o.velocityY,Math.cos(heading)*speed)*SCALE];
      return add({type:o.sensor||['HomingMissile','Nuke','EMPMissile','HVLI','Mine'].includes(o.classicType)?'sensor':o.fixed?'static':'dynamic',size:o.collisionBox?o.collisionBox.map(v=>v*SCALE):n(o.collisionRadius??o.radius)*SCALE,velocity,angular_velocity:n(o.angularVelocity??o.classicPhysicsAngularVelocity)});
    }
    case 'callsign':return add({callsign:o.name});
    case 'typename':return add({type_name:p.typeName??o.classicTemplate??o.classicType,localized:o.classicTypeName??p.typeName??o.classicTemplate??o.classicType});
    case 'faction':return add({entity:faction(o.faction)});
    case 'hull':return add({max:o.classicHullMax??100,current:n(o.hull)*n(o.classicHullMax,100)/100,allow_destruction:o.canBeDestroyed!==false,damage_energy:o.classicHullEnergy!==false,damage_kinetic:o.classicHullKinetic!==false,damage_emp:!!o.classicHullEMP});
    case 'shields':
      for(const key of Object.keys(data))if(/^\d+$/.test(key))delete data[key];
      (o.classicShieldMax??[]).forEach((max,i)=>{data[i+1]={max,level:o.classicShieldLevels?.[i]??0};});
      liveSystem(o,'frontshield',data,'front_');liveSystem(o,'rearshield',data,'rear_');
      return add({active:!!o.shieldsUp,frequency:o.shieldFrequency??-1,calibration_time:o.classicCalibrationTime??25,calibration_delay:o.classicCalibration??0,energy_use_per_second:o.classicShieldEnergy??1.5});
    case 'beam_weapons':
      for(const key of Object.keys(data))if(/^\d+$/.test(key))delete data[key];
      (o.classicBeamWeapons??[]).forEach((beam,i)=>{if(beam)data[i+1]=structuredClone(beam);});
      liveSystem(o,'beamweapons',data);
      return add({frequency:o.beamFrequency??0,system_target:({hull:'none',maneuvering:'maneuver',warpdrive:'warp'})[o.subsystem??'hull']??o.subsystem});
    case 'missile_tubes':
      for(const key of Object.keys(data))if(/^\d+$/.test(key))delete data[key];
      (o.classicWeaponTubes??[]).forEach((tube,i)=>{if(tube)data[i+1]={...structuredClone(tube),type_loaded:tube.type??'none'};});
      for(const kind of ['homing','nuke','mine','emp','hvli']) {data['storage_'+kind]=o.classicWeaponStorage?.[kind]??0;data['max_'+kind]=o.classicWeaponStorageMax?.[kind]??0;}
      return liveSystem(o,'missilesystem',data);
    case 'reactor':liveSystem(o,'reactor',data);return add({max_energy:o.classicEnergyMax??1000,energy:n(o.energy)*n(o.classicEnergyMax,1000)/100,overload_explode:o.classicReactorOverload!==false});
    case 'impulse_engine':liveSystem(o,'impulse',data);return add({max_speed_forward:n(o.impulseMaxSpeed)*SCALE,max_speed_reverse:n(o.reverseMaxSpeed)*SCALE,acceleration_forward:n(o.acceleration)*SCALE,acceleration_reverse:n(o.reverseAcceleration)*SCALE,sound:o.classicImpulseSound,request:n(o.throttle)/100,actual:n(o.impulseActual)});
    case 'maneuvering_thrusters':liveSystem(o,'maneuvering',data);return add({speed:o.rotationRate??10,target:o.classicRotationTargetActive===false||o.course===undefined?1.1754943508222875e-38:(o.course+270)%360,rotation_request:o.classicRotationRequest??1.1754943508222875e-38});
    case 'warp_drive':liveSystem(o,'warpdrive',data);return add({speed_per_level:n(o.warpSpeed)*SCALE,max_level:o.warpMaxLevel??4,charge_time:o.warpChargeTime??4,decharge_time:o.warpDechargeTime??2,heat_per_warp:o.classicWarpHeat??.02,energy_warp_per_second:o.classicWarpEnergy??1.7,request:o.warpRequest??0,current:o.warpLevel??0});
    case 'jump_drive':liveSystem(o,'jumpdrive',data);return add({min_distance:o.classicJumpRange?.[0]??5000,max_distance:o.classicJumpRange?.[1]??50000,charge_time:o.classicJumpChargeTime??90,energy_per_km_charge:o.classicJumpEnergy??2,heat_per_jump:o.classicJumpHeat??.35,activation_delay:o.classicJumpActivation??10,charge:o.classicJumpDriveCharge??0,distance:o.jumpDistance??0,delay:o.jumpDelay??0,just_jumped:o.classicJustJumped??0});
    case 'combat_maneuvering_thrusters': {
      const c=o.classicCombat??{};
      return add({charge:c.charge??1,charge_time:c.chargeTime??20,boost_speed:n(o.combatBoostSpeed)*SCALE,strafe_speed:n(o.combatStrafeSpeed)*SCALE,
        boost_request:c.boostRequest??0,strafe_request:c.strafeRequest??0,boost_active:c.boostActive??0,strafe_active:c.strafeActive??0,
        boost_max_time:c.boostMaxTime??3,strafe_max_time:c.strafeMaxTime??3,boost_heat_per_second:c.boostHeat??.2,strafe_heat_per_second:c.strafeHeat??.2});
    }
    case 'docking_bay':return add({...o.classicDockBay,repair:p.repairDocked??o.repairsDocked??o.classicDockBay?.repair,share_energy:p.sharesEnergyWithDocked??o.classicDockBay?.share_energy,restock_probes:p.restocksScanProbes??o.classicDockBay?.restock_probes,restock_missiles:p.restocksMissilesDocked??o.classicDockBay?.restock_missiles});
    case 'docking_port':return add({...o.classicDockPort,state:o.docked?'docked':o.docking?'docking':'not_docking',target:entity(world,o.docked??o.docking)});
    case 'radar_signature':return add({gravity:p.radarSignatureInfo?.[0]??0,electrical:p.radarSignatureInfo?.[1]??0,biological:p.radarSignatureInfo?.[2]??0});
    case 'science_description':return add({not_scanned:o.classicDescriptions?.none,friend_or_foe_identified:o.classicDescriptions?.fof,simple_scan:o.classicDescriptions?.simple,full_scan:o.classicDescriptions?.full});
    case 'scan_state': {
      for(const key of Object.keys(data))if(/^\d+$/.test(key))delete data[key];
      const factions=o.classicScanAllFactions||o.classicType==='PlayerSpaceship'?world.scanFactions(o):Object.keys(o.classicScanStates??{});
      factions.forEach((name,i)=>{data[i+1]={faction:faction(name),state:classicScanState(o,name)};});
      return add({allow_simple_scan:p.allowsSimpleScan??(['PlayerSpaceship','CpuShip'].includes(o.classicType)),complexity:p.scanningParameters?.[0]??-1,depth:p.scanningParameters?.[1]??-1});
    }
    case 'radar_trace':return add({icon:o.radarTrace??o.radarIcon??data.icon,radius:o.radarTraceRadius??data.radius,min_size:o.radarTraceMinSize??data.min_size,max_size:o.radarTraceMaxSize??data.max_size,color:o.radarColor??data.color});
    case 'long_range_radar':return add({long_range:p.longRangeRadarRange??30000,short_range:p.shortRangeRadarRange??5000});
    case 'radar_block':return add({range:n(o.radarBlockRadius)*SCALE});
    case 'gravity':return add({range:n(o.gravityRadius)*SCALE,force:n(o.gravityForce,.5)*SCALE,damage:!!o.gravityDamage,wormhole_target:nativePoint(o.wormholeTarget)});
    case 'warp_jammer':return add({range:n(o.warpJammerRadius)*SCALE});
    case 'avoid_object':return add({range:n(o.avoidanceRadius)*SCALE});
    case 'orbit':return add({target:entity(world,o.classicOrbit?.target),center:nativePoint(o.classicOrbit?.center),distance:n(o.classicOrbit?.distance)*SCALE,time:o.classicOrbit?.period});
    case 'spin':return add({rate:o.spin??0});
    case 'planet_render':return add({size:n(o.radius)*SCALE,cloud_size:n(o.cloudRadius??o.radius)*SCALE,atmosphere_size:n(o.atmosphereRadius??o.radius)*SCALE,texture:o.surfaceTexture,cloud_texture:o.cloudTexture,atmosphere_texture:o.atmosphereTexture,atmosphere_color:o.atmosphereColor,distance_from_movement_plane:n(o.z)*SCALE});
    case 'zone':return add({points:o.points?.map(pt=>nativePoint({x:pt.x-o.x,y:pt.y-o.y}))??[],color:o.color,label:p.label,skybox:o.localSkybox,skybox_fade_distance:n(o.skyboxFadeDistance)*SCALE});
    case 'player_control': {
      const bridge=classicBridge(e,o);
      return add({control_code:p.controlCode??'',main_screen_setting:({rear:'back',longRange:'longrange'})[bridge.view]??bridge.view??'front',main_screen_overlay:bridge.hail?.onScreen?'showcomms':bridge.classicMainScreenOverlay??'hidecomms',alert_level:({green:'Normal',yellow:'YELLOW ALERT',red:'RED ALERT'})[bridge.alert]??'Normal',allowed_positions:o.classicAllowedPositions??crewPositions});
    }
    case 'ai_controller':return add({new_name:p.ai??'default',orders:reverseOrders[o.legacyOrder]??'Roaming',order_target:entity(world,o.legacyTarget),order_target_location:nativePoint(o.legacyFormation??o.legacyDestination)});
    case 'scan_probe_launcher':return add({stock:o.probes??0,max:o.classicProbeMax??8,charge_time:o.classicProbeChargeTime??10,recharge:o.classicProbeRecharge??0});
    case 'science_scanner':{const scan=classicBridge(e,o).scan;return add({max_scanning_delay:o.classicScanDelay??6,target:entity(world,scan?.id),delay:scan?Math.max(0,(scan.duration??6)*(1-(scan.progress??0)/100)):0});}
    case 'hacking_device':return add({effectiveness:o.classicHackEffectiveness??.5});
    case 'self_destruct':return add({active:!!o.classicSelfDestruct?.active,countdown:o.classicSelfDestruct?.countdown??0,damage:p.selfDestructDamage??o.classicSelfDestructDamage??150,size:p.selfDestructSize??o.classicSelfDestructSize??1500});
    case 'comms_receiver':return add({script:p.commsScript??''});
    case 'comms_transmitter': {
      const bridge=classicBridge(e,o),hail=bridge.hail;
      const state=!hail?'inactive':bridge.classicCommsOpening||hail.dialing?'opening':hail.ringing?hail.classicChat==='gm'?'hailed_gm':'hailed':hail.classicChat==='gm'?'open_gm':hail.classicChat==='player'?'open_player':'open';
      return add({state,target:entity(world,hail?.id),open_delay:hail?.dialing?Math.max(0,(hail.opensAt??e.state.time)-e.state.time):0,target_name:hail?.name??'',incomming_message:hail?.lines?.at(-1)?.text??''});
    }
    case 'coolant':return add({max:p.maxCoolant??10,auto_levels:!!p.autoCoolant});
    case 'waypoints':return add(Object.fromEntries(classicBridge(e,o).waypoints.map((w,i)=>[i+1,{id:classicWaypointLabel(w),x:w.x*SCALE,y:-w.y*SCALE}])));
    case 'radar_link':return add({target:entity(world,o.classicRadarLink)});
    case 'allow_radar_link':return add({owner:entity(world,o.classicProbeOwner)});
    case 'weapons_target':return add({entity:entity(world,world.weaponTarget(o))});
    case 'lifetime':{const maximum=o.lifetime??o.lifetimeDuration??o.classicProbeLifetime??Math.max(0,(o.lifetimeAt??e.state.time)-e.state.time);const aliveFor=o.age??(o.lifetimeAt===undefined?0:Math.max(0,maximum-(o.lifetimeAt-e.state.time)));return add({maximum,alive_for:aliveFor});}
    case 'move_to':return add({target:nativePoint(o.classicMoveTo?.target??o.classicProbeTarget),speed:n(o.classicMoveTo?.speed??o.classicProbeSpeed,10)*SCALE});
    case 'missile_flight':return add({speed:n(o.lifetime!==undefined?o.speed:o.classicMissileFlight?.speed??o.mineEjectSpeed)*SCALE,timeout:n(o.classicMissileFlight?.timeout??o.mineTriggerHoldoff)});
    case 'missile_homing':return add({target:entity(world,o.lifetime!==undefined?o.to:o.classicMissileHoming?.target),target_angle:(n(o.lifetime!==undefined?o.aim:o.classicMissileHoming?.aim??o.heading)+270)%360,range:n(o.classicMissileHoming?.range,ORDNANCE[o.type]?.seeker??1)*SCALE,turn_rate:n(o.classicMissileHoming?.turnRate,(ORDNANCE[o.type]?.rate??1)/(o.scale??1))});
    case 'explode_on_timeout':return data;
    case 'explode_on_touch':case 'delayed_explode_on_touch': {
      const native=o.classicExplosionOnTouch??{},ordnance=ORDNANCE[o.type],delayed=name==='delayed_explode_on_touch',scale=o.scale??1;
      const edge=ordnance?.area?30:o.type==='homing'?5:ordnance?.damage??35;
      const sound=o.type==='nuke'?'sfx/nuke_explosion.wav':o.type==='emp'?'sfx/emp_explosion.wav':ordnance?'sfx/explosion.wav':'';
      return add({damage_at_center:n(native.damageAtCenter,delayed?n(o.mineCenterDamage,160):(ordnance?.damage??35)*scale),damage_at_edge:n(native.damageAtEdge,delayed?n(o.mineEdgeDamage,30):edge*scale),blast_range:n(native.blastRange,delayed?n(o.mineBlastRadius,10):ordnance?ordnance.blast*scale:o.radius??1)*SCALE,owner:entity(world,native.owner??o.from??o.classicMineOwner),damage_type:native.damageType??(o.type==='emp'?'emp':'kinetic'),explosion_sfx:native.sound??sound,full_damage_after:n(native.fullDamageAfter,o.type==='hvli'?10/Math.max(.001,o.speed??ordnance.speed/scale):0),...(delayed&&{delay:n(native.delay,o.mineDelay??1),trigger_holdoff_delay:n(native.holdoff,o.mineTriggerHoldoff??1),triggered:native.triggered??!!o.mineTriggered})});
    }
    case 'pickup':
      for(const kind of ['homing','nuke','mine','emp','hvli'])data['give_'+kind]=o.classicWeaponStorage?.[kind]??0;
      return add({give_energy:o.classicPickupEnergy??0});
    case 'mesh_render':return add({...models[o.classicModel]?.mesh_render,...data});
    case 'explosion_effect':return add({size:n(o.radius)*SCALE,radar:!!o.classicEffectRadar,electrical:o.classicType==='ElectricExplosionEffect'});
    case 'beam_effect':return add({source:entity(world,o.classicEffectSource),target:entity(world,o.classicEffectTarget),source_offset:o.classicEffectSourceOffset,target_offset:o.classicEffectTargetOffset,beam_texture:o.classicEffectTexture,fire_ring:o.classicEffectRing!==false,lifetime:Math.max(0,(o.lifetimeAt??e.state.time)-e.state.time)});
    case 'internal_rooms':return add(Object.fromEntries((o.classicRooms??[]).map((room,i)=>[i+1,structuredClone(room)])));
    case 'internal_crew':return add({ship:entity(world,o.classicCrewShip?.id),position:[o.classicCrewRef.x,o.classicCrewRef.y],target_position:o.classicCrewRef.target});
    case 'internal_repair_crew':return data;
    default:return data;
  }
}

function pack(value,depth=0) {
  if(depth>32)throw Error('Component nesting exceeds its limit.');
  if(value===undefined||value===null)return ['nil'];
  if(marker(value)) {
    if(value.$entity)return ['entity',value.$entity];
    if(value.$faction)return ['faction',value.$faction];
    return ['function'];
  }
  if(typeof value!=='object')return ['value',value];
  return ['table',Object.entries(value).filter(([,v])=>v!==undefined).map(([key,v])=>[
    /^\d+$/.test(key)?Number(key)+(Array.isArray(value)?1:0):key,pack(v,depth+1)
  ])];
}

function decode(tokens,at=0,depth=0) {
  if(depth>32 || at>=tokens.length)throw Error('Invalid component value.');
  const type=tokens[at++];
  if(type==='nil')return [null,at];
  if(type==='function')return [{$function:true},at];
  if(type==='entity'||type==='faction')return [{['$'+type]:String(tokens[at++])},at];
  if(type==='value')return [tokens[at++],at];
  if(type!=='table')throw Error('Invalid component value type.');
  const count=tokens[at++];
  if(!Number.isInteger(count)||count<0||count>8192)throw Error('Component table is too large.');
  const entries=[];
  for(let i=0;i<count;i++) {
    const key=tokens[at++];
    if(!['string','number'].includes(typeof key)||typeof key==='string'&&(key.length>180||['__proto__','constructor','prototype'].includes(key)))throw Error('Invalid component table key.');
    let value;[value,at]=decode(tokens,at,depth+1);entries.push([key,value]);
  }
  // Preserve Lua's positive integer positions alongside named properties.
  if(entries.every(([key])=>Number.isInteger(key)&&key>=1&&key<=count)&&new Set(entries.map(([key])=>key)).size===count) {
    const result=[];for(const [key,value] of entries)result[key-1]=value;
    return [result,at];
  }
  return [Object.fromEntries(entries),at];
}
export function readNativeComponent(world,o,name) { return pack(readComponent(world,o,name)); }

function removeComponent(world,o,name) {
  const p=ensureProperties(o);
  if(own(systemNames,name))delete o.classicSystems?.[systemNames[name]];
  switch(name) {
    case 'transform':o.classicHasTransform=false;o.classicHidden=true;break;
    case 'physics':o.collidable=false;delete o.collisionRadius;delete o.collisionBox;break;
    case 'faction':o.classicHasFaction=false;o.faction='Independent';world.setRelation(o);break;
    case 'hull':o.classicHasHull=false;break;
    case 'scan_state':delete p.scanningParameters;delete o.classicScanStates;delete o.classicScanAllFactions;o.classicScanDefault='full';o.scanned=true;break;
    case 'shields':o.classicHasShields=false;o.classicShieldMax=[];o.classicShieldLevels=[];o.shields=0;delete o.classicSystems?.frontshield;delete o.classicSystems?.rearshield;break;
    case 'beam_weapons':o.classicBeamWeapons=[];o.fireRange=0;break;
    case 'missile_tubes':o.classicWeaponTubes=[];o.classicWeaponStorage={};o.classicWeaponStorageMax={};break;
    case 'warp_drive':o.classicWarpDrive=false;o.warpSpeed=0;break;
    case 'jump_drive':o.classicJumpDrive=false;break;
    case 'combat_maneuvering_thrusters':delete o.classicCombat;p.canCombatManeuver=false;break;
    case 'docking_port':o.classicDockPort=null;p.canDock=false;delete o.docked;delete o.docking;break;
    case 'docking_bay':o.classicDockBay=null;break;
    case 'science_scanner':p.canScan=false;break;
    case 'hacking_device':p.canHack=false;break;
    case 'self_destruct':p.canSelfDestruct=false;delete o.classicSelfDestruct;delete o.classicSelfDestructDamage;delete o.classicSelfDestructSize;delete p.selfDestructDamage;delete p.selfDestructSize;break;
    case 'scan_probe_launcher':p.canLaunchProbe=false;break;
    case 'gravity':delete o.gravityRadius;delete o.gravityDamage;delete o.gravityForce;break;
    case 'radar_block':delete o.radarBlockRadius;break;
    case 'warp_jammer':delete o.warpJammerRadius;break;
    case 'orbit':delete o.classicOrbit;break;
    case 'move_to':delete o.classicProbeTarget;delete o.classicMoveTo;break;
    case 'ai_controller':{
      delete o.legacyOrder;delete o.legacyTarget;delete o.legacyDestination;delete o.legacyFormation;delete p.ai;
      const runtime=world.engine.npcs.get(o.id);
      if(runtime)for(const key of ['aiMode','combatProfile','evadeDestination','evadeUpdateAt','fighterAggression','fighterHeading','fighterState','fighterTimeout','lastOrder','missileDelay','missileFireRange','missileVolley','route','targetUpdateAt','volleyFlank'])delete runtime[key];
      // Target and propulsion requests are separate components. They remain
      // active until the script or a newly attached controller changes them.
      break;
    }
    case 'weapons_target':world.setWeaponTarget(o,null);o.classicHasWeaponTarget=false;break;
    case 'explode_on_touch':case 'delayed_explode_on_touch':delete o.classicExplosionOnTouch;o.classicExplosionDisabled=true;break;
    case 'explode_on_timeout':o.classicExplodeOnTimeout=false;break;
    case 'missile_flight':delete o.classicMissileFlight;o.classicFlightDisabled=true;break;
    case 'missile_homing':delete o.classicMissileHoming;o.classicHomingDisabled=true;break;
    case 'pickup':o.pickup=false;break;
    case 'share_short_range_radar':o.classicShareRadar=false;break;
    case 'never_radar_blocked':o.neverRadarBlocked=false;break;
    case 'comms_receiver':p.commsScript='';p.commsScriptExplicit=true;break;
    case 'internal_rooms':o.classicRooms=[];o.classicRepairCrew=[];break;
  }
}
const MAX_COMPONENT_BYTES=32*1024*1024;
function componentBytes(o) {return Object.values(o.classicECSComponents??{}).reduce((total,value)=>total+JSON.stringify(value).length*2,0);}
function accountComponents(world,o,bytes) {
  world.store.ecsBytes??=world.objects().reduce((total,object)=>total+componentBytes(object),0);
  const previous=o.classicECSReleased?0:componentBytes(o);
  const next=Math.max(0,world.store.ecsBytes-previous+bytes);
  if(next>MAX_COMPONENT_BYTES)throw Error('Lua mission exceeded its ECS memory limit.');
  world.store.ecsBytes=next;delete o.classicECSReleased;
}
export function releaseNativeComponents(world,o) {
  if(o.classicRawPromoting||o.classicECSReleased||!o.classicECSComponents)return;
  if(world.store.ecsBytes!==undefined)world.store.ecsBytes=Math.max(0,world.store.ecsBytes-componentBytes(o));
  o.classicECSReleased=true;
}
export function clearNativeComponents(world,o) {
  const names=componentNames(world,o);
  accountComponents(world,o,names.length*8);
  for(const key of names) {
    o.classicECSComponents??={};o.classicECSComponents[key]=null;removeComponent(world,o,key);
  }
}
export function setNativeComponent(world,o,name,tokens) {
  if(typeof name!=='string'||!/^[a-z_][a-z0-9_]{0,60}$/.test(name))throw Error('Invalid component name.');
  if(tokens.length>24000)throw Error('Component update is too large.');
  const [data,at]=decode(tokens);
  if(at!==tokens.length||data!==null&&typeof data!=='object')throw Error('Component values must be tables.');
  o.classicECSComponents??={};
  const bytes=JSON.stringify(data).length;
  if(bytes>128*1024)throw Error('Component exceeds its memory limit.');
  const previous=o.classicECSComponents[name];
  const hadAI=name==='ai_controller'&&hasNativeComponent(world,o,name);
  accountComponents(world,o,componentBytes(o)-(previous===undefined?0:JSON.stringify(previous).length*2)+bytes*2);
  o.classicECSComponents[name]=data;
  if(data===null){
    removeComponent(world,o,name);
    if(name==='ai_controller')world.reclassifyRawEntity(o);
    return;
  }
  const e=world.engine,p=ensureProperties(o),logical=o.classicEntityId??o.id;
  const set=(method,...args)=>world.set(method,logical,...args);
  const coordinates=(key,method)=>{if(Array.isArray(data[key]))set(method,...data[key]);};
  const system=systemNames[name];
  if(system)applySystem(world,o,system,data);
  switch(name) {
    case 'transform':
      o.classicHasTransform=true;o.classicHidden=false;
      coordinates('position','setPosition');
      if(typeof data.rotation==='number'&&data.rotation!==(o.classicRawHeading===o.heading?o.classicRawRotation:(o.heading+270)%360))set('setRotation',data.rotation);
      break;
    case 'physics':
      o.collidable=true;o.fixed=String(data.type).toLowerCase()==='static';o.sensor=String(data.type).toLowerCase()==='sensor';
      if(Array.isArray(data.size)){o.collisionBox=data.size.slice(0,2).map(v=>n(v)/SCALE);o.collisionRadius=o.radius=Math.max(...o.collisionBox)/2;}
      else if(typeof data.size==='number'){o.collisionRadius=o.radius=data.size/SCALE;delete o.collisionBox;}
      if(Array.isArray(data.velocity)){o.classicPhysicsVelocity=point(data.velocity);o.velocityX=o.classicPhysicsVelocity.x;o.velocityY=o.classicPhysicsVelocity.y;}
      if(typeof data.angular_velocity==='number'){o.classicPhysicsAngularVelocity=data.angular_velocity;o.angularVelocity=data.angular_velocity;}
      break;
    case 'callsign':if(data.callsign!==undefined)set('setCallSign',data.callsign);break;
    case 'typename':if(data.type_name!==undefined)set('setTypeName',data.type_name);break;
    case 'faction':if(data.entity?.$faction)set('setFaction',data.entity.$faction);break;
    case 'hull':
      o.classicHasHull=true;
      if(typeof data.max==='number')set('setHullMax',data.max);
      if(typeof data.current==='number')set('setHull',data.current);
      if(data.allow_destruction!==undefined)set('setCanBeDestroyed',data.allow_destruction);
      if(data.damage_energy!==undefined)o.classicHullEnergy=!!data.damage_energy;
      if(data.damage_kinetic!==undefined)o.classicHullKinetic=!!data.damage_kinetic;
      if(data.damage_emp!==undefined)o.classicHullEMP=!!data.damage_emp;
      break;
    case 'shields': {
      const hadShields=!!o.classicHasShields;
      o.classicHasShields=true;
      const segments=array(data).slice(0,8);
      o.classicShieldMax=segments.map(s=>n(s?.max));o.classicShieldLevels=segments.map(s=>n(s?.level,s?.max));
      o.shields=percent(sum(o.classicShieldLevels),sum(o.classicShieldMax));
      if(hadShields)set('setShieldsActive',data.active!==false);else o.shieldsUp=data.active!==false;
      if(typeof data.frequency==='number')o.shieldFrequency=data.frequency;
      if(typeof data.energy_use_per_second==='number')o.classicShieldEnergy=Math.max(0,data.energy_use_per_second);
      if(typeof data.calibration_time==='number')o.classicCalibrationTime=Math.max(0,data.calibration_time);
      if(typeof data.calibration_delay==='number')o.classicCalibration=Math.max(0,data.calibration_delay);
      applySystem(world,o,'frontshield',data,'front_');
      if(segments.length>1)applySystem(world,o,'rearshield',data,'rear_');else world.setDriveSystem(o,'rearshield',false);
      break;
    }
    case 'reactor':
      if(data.max_energy!==undefined)set('setMaxEnergy',data.max_energy);
      if(data.energy!==undefined)set('setEnergy',data.energy);
      if(data.overload_explode!==undefined)o.classicReactorOverload=!!data.overload_explode;
      break;
    case 'beam_weapons':
      o.classicBeamWeapons=array(data).slice(0,32).map(v=>structuredClone(v));
      o.fireRange=Math.max(0,...o.classicBeamWeapons.map(v=>n(v?.range)/SCALE));o.damage=Math.max(0,...o.classicBeamWeapons.map(v=>n(v?.damage)));
      if(data.frequency!==undefined)o.beamFrequency=data.frequency;
      if(data.system_target!==undefined)set('commandSetBeamSystemTarget',data.system_target);
      break;
    case 'missile_tubes':
      o.classicWeaponTubes=array(data).slice(0,32).map(tube=>({...tube,state:tube.state??'empty',type:tube.type_loaded==='none'?undefined:tube.type_loaded??tube.type,delay:tube.delay??0}));
      o.classicWeaponStorage??={};o.classicWeaponStorageMax??={};
      for(const type of ['homing','nuke','mine','emp','hvli']) {
        if(data['max_'+type]!==undefined)o.classicWeaponStorageMax[type]=n(data['max_'+type]);
        if(data['storage_'+type]!==undefined)o.classicWeaponStorage[type]=n(data['storage_'+type]);
      }
      o.torpedoes=o.classicWeaponStorage.homing??0;break;
    case 'impulse_engine':
      if(data.max_speed_forward!==undefined)set('setImpulseMaxSpeed',data.max_speed_forward,data.max_speed_reverse);
      if(data.acceleration_forward!==undefined)set('setAcceleration',data.acceleration_forward,data.acceleration_reverse);
      if(data.sound!==undefined)set('setImpulseSoundFile',data.sound);
      if(data.request!==undefined)o.throttle=clamp(data.request,-1,1)*100;
      if(data.actual!==undefined)o.impulseActual=clamp(data.actual,-1,1);break;
    case 'maneuvering_thrusters':
      if(data.speed!==undefined)set('setRotationMaxSpeed',data.speed);
      if(typeof data.target==='number') {
        const unset=data.target>0&&data.target<1e-30;
        o.classicRotationTargetActive=!unset;
        if(!unset)o.course=((data.target+90)%360+360)%360;
      }
      if(typeof data.rotation_request==='number') {
        if(data.rotation_request>0&&data.rotation_request<1e-30)delete o.classicRotationRequest;
        else o.classicRotationRequest=n(data.rotation_request);
      }
      break;
    case 'warp_drive':
      o.classicWarpDrive=true;o.warpSpeed=n(data.speed_per_level,1000)/SCALE;
      o.warpMaxLevel=n(data.max_level,4);o.warpChargeTime=n(data.charge_time,4);o.warpDechargeTime=n(data.decharge_time,2);
      o.classicWarpHeat=n(data.heat_per_warp,.02);o.classicWarpEnergy=n(data.energy_warp_per_second,1.7);
      if(data.request!==undefined){o.warpRequest=clamp(data.request,0,o.warpMaxLevel);o.warp=o.warpRequest>0;}
      if(data.current!==undefined)o.warpLevel=clamp(data.current,0,o.warpMaxLevel);break;
    case 'jump_drive':
      o.classicJumpDrive=true;o.classicJumpRange=[n(data.min_distance,5000),n(data.max_distance,50000)];
      o.classicJumpChargeTime=n(data.charge_time,90);o.classicJumpEnergy=n(data.energy_per_km_charge,2);o.classicJumpHeat=n(data.heat_per_jump,.35);o.classicJumpActivation=n(data.activation_delay,10);
      if(data.charge!==undefined)o.classicJumpDriveCharge=n(data.charge);
      if(data.delay!==undefined)o.jumpDelay=Math.max(0,n(data.delay));
      if(data.distance!==undefined)o.jumpDistance=n(data.distance);
      if(data.just_jumped!==undefined)o.classicJustJumped=n(data.just_jumped);break;
    case 'combat_maneuvering_thrusters':
      world.configureManeuver(o,n(data.boost_speed),n(data.strafe_speed));
      for(const [source,target] of Object.entries({charge:'charge',charge_time:'chargeTime',boost_request:'boostRequest',strafe_request:'strafeRequest',
        boost_active:'boostActive',strafe_active:'strafeActive',boost_max_time:'boostMaxTime',strafe_max_time:'strafeMaxTime',boost_heat_per_second:'boostHeat',strafe_heat_per_second:'strafeHeat'})) {
        if(typeof data[source]==='number')o.classicCombat[target]=n(data[source]);
      }
      break;
    case 'docking_bay':
      o.classicDockBay=structuredClone(data);p.repairDocked=!!data.repair;p.sharesEnergyWithDocked=!!data.share_energy;p.restocksScanProbes=!!data.restock_probes;p.restocksMissilesDocked=!!data.restock_missiles;break;
    case 'docking_port':
      o.classicDockPort=structuredClone(data);p.canDock=true;
      if(data.state==='docked')o.docked=physical(world,data.target);else if(data.state==='docking')o.docking=physical(world,data.target);else if(data.state){delete o.docked;delete o.docking;}break;
    case 'radar_signature':set('setRadarSignatureInfo',data.gravity??0,data.electrical??0,data.biological??0);break;
    case 'science_description':
      o.classicDescriptions={none:data.not_scanned??'',fof:data.friend_or_foe_identified??'',simple:data.simple_scan??'',full:data.full_scan??''};o.description=o.classicDescriptions.full;break;
    case 'scan_state':
      delete o.classicScanAllFactions;delete o.classicScanStates;o.classicScanDefault='none';o.scanned=false;
      if(data.complexity!==undefined||data.depth!==undefined)p.scanningParameters=[n(data.complexity,1),n(data.depth,1)];
      p.allowsSimpleScan=data.allow_simple_scan===true;
      for(const entry of array(data))if(entry.faction?.$faction&&entry.state){const name=String(entry.state).toLowerCase();if(!Object.hasOwn(scanStateNames,name))throw Error('Unknown scan state type: '+name);setClassicScanState(e,o,scanStateNames[name],entry.faction.$faction);}break;
    case 'radar_trace':
      if(data.icon!==undefined)o.radarTrace=data.icon;
      if(data.radius!==undefined)o.radarTraceRadius=data.radius;
      if(data.min_size!==undefined)o.radarTraceMinSize=data.min_size;
      if(data.max_size!==undefined)o.radarTraceMaxSize=data.max_size;
      if(data.color!==undefined)o.radarColor=structuredClone(data.color);break;
    case 'long_range_radar':
      if(data.long_range!==undefined)p.longRangeRadarRange=n(data.long_range);
      if(data.short_range!==undefined)p.shortRangeRadarRange=n(data.short_range);break;
    case 'radar_block':o.radarBlockRadius=n(data.range)/SCALE;break;
    case 'never_radar_blocked':o.neverRadarBlocked=true;break;
    case 'gravity':
      o.gravityRadius=n(data.range,5000)/SCALE;o.gravityForce=n(data.force,50)/SCALE;o.gravityDamage=!!data.damage;
      if(data.wormhole_target)o.wormholeTarget=point(data.wormhole_target);break;
    case 'warp_jammer':o.warpJammerRadius=n(data.range)/SCALE;break;
    case 'avoid_object':o.avoidanceRadius=n(data.range)/SCALE;break;
    case 'orbit':o.classicOrbit={target:physical(world,data.target),center:point(data.center),distance:n(data.distance)/SCALE,period:n(data.time)};break;
    case 'spin':o.spin=n(data.rate);break;
    case 'planet_render':
      if(data.size!==undefined)set('setPlanetRadius',data.size);
      if(data.cloud_size!==undefined)set('setPlanetCloudRadius',data.cloud_size);
      if(data.atmosphere_size!==undefined)o.atmosphereRadius=n(data.atmosphere_size)/SCALE;
      if(data.texture!==undefined)set('setPlanetSurfaceTexture',data.texture);
      if(data.cloud_texture!==undefined)set('setPlanetCloudTexture',data.cloud_texture);
      if(data.atmosphere_texture!==undefined)set('setPlanetAtmosphereTexture',data.atmosphere_texture);
      coordinates('atmosphere_color','setPlanetAtmosphereColor');
      if(data.distance_from_movement_plane!==undefined)set('setDistanceFromMovementPlane',data.distance_from_movement_plane);
      if(data.axial_rotation_time!==undefined)set('setAxialRotationTime',data.axial_rotation_time);break;
    case 'zone':
      if(Array.isArray(data.points))o.points=data.points.map(pt=>{const relative=point(pt);return {x:o.x+relative.x,y:o.y+relative.y};});
      if(data.color!==undefined)o.color=data.color;
      if(data.label!==undefined)p.label=data.label;
      if(data.skybox!==undefined)set('setLocalSkybox',data.skybox,data.skybox_fade_distance);
      break;
    case 'player_control':
      if(data.control_code!==undefined)set('setControlCode',data.control_code);
      if(data.allowed_positions!==undefined)o.classicAllowedPositions=normalizeCrewPositions(data.allowed_positions);
      if(data.main_screen_setting!==undefined)set('commandMainScreenSetting',data.main_screen_setting);
      if(data.main_screen_overlay!==undefined)set('commandMainScreenOverlay',data.main_screen_overlay);
      if(data.alert_level!==undefined)set('commandSetAlertLevel',data.alert_level);
      break;
    case 'ai_controller':
      if(!hadAI){o.legacyOrder='idle';p.ai='default';}
      if(data.new_name!==undefined)p.ai=data.new_name;
      if(data.orders!==undefined){const name=String(data.orders).toLowerCase();if(!Object.hasOwn(orderNames,name))throw Error('Unknown AIOrder type: '+name);o.legacyOrder=orderNames[name];}
      if(data.order_target!==undefined)o.legacyTarget=physical(world,data.order_target);
      if(data.order_target_location!==undefined)o[o.legacyOrder==='formation'?'legacyFormation':'legacyDestination']=point(data.order_target_location);break;
    case 'scan_probe_launcher':
      p.canLaunchProbe=true;o.probes=n(data.stock,o.probes??8);o.classicProbeMax=n(data.max,8);o.classicProbeChargeTime=n(data.charge_time,10);o.classicProbeRecharge=n(data.recharge);break;
    case 'science_scanner': {
      p.canScan=true;o.classicScanDelay=n(data.max_scanning_delay,6);
      const bridge=classicBridge(e,o),target=physical(world,data.target);
      if(target&&target!==bridge.scan?.id)set('commandScan',world.logicalId(target));
      else if(data.target===null&&bridge.scan)set('commandCancelScan');
      break;
    }
    case 'hacking_device':p.canHack=true;o.classicHackEffectiveness=n(data.effectiveness,.5);break;
    case 'self_destruct':{
      p.canSelfDestruct=true;
      p.selfDestructDamage=n(data.damage,p.selfDestructDamage??o.classicSelfDestructDamage??150);
      p.selfDestructSize=n(data.size,p.selfDestructSize??o.classicSelfDestructSize??1500);
      const destruct=o.classicSelfDestruct??={active:false,countdown:0,entries:[]};
      if(data.active!==undefined)destruct.active=!!data.active;
      if(data.countdown!==undefined)destruct.countdown=Math.max(0,n(data.countdown));
      break;
    }
    case 'comms_receiver':if(data.script!==undefined){p.commsScript=String(data.script);p.commsScriptExplicit=true;}break;
    case 'coolant':o.classicHasCoolant=true;p.maxCoolant=n(data.max,10);p.autoCoolant=!!data.auto_levels;break;
    case 'waypoints':classicBridge(e,o).waypoints=array(data).slice(0,50).map((row,i)=>({id:'wp-'+n(row.id,i+1),name:'WP '+n(row.id,i+1),...point([row.x,row.y])}));break;
    case 'radar_link':o.classicRadarLink=physical(world,data.target);break;
    case 'share_short_range_radar':o.classicShareRadar=true;break;
    case 'allow_radar_link':o.classicProbeOwner=physical(world,data.owner);break;
    case 'weapons_target':set('commandSetTarget',data.entity?.$entity??null);break;
    case 'lifetime':{
      const maximum=clamp(data.maximum??1,0,86400),aliveFor=clamp(data.alive_for??0,0,86400);
      if(e.projectiles.includes(o)){o.lifetime=maximum;o.age=aliveFor;}
      else if(o.classicType==='ScanProbe')o.classicProbeLifetime=Math.max(0,maximum-aliveFor);
      else {o.lifetimeDuration=maximum;o.lifetimeAt=e.state.time+maximum-aliveFor;}break;}
    case 'move_to':
      {const target=point(data.target),speed=n(data.speed,1000)/SCALE;
      if(o.classicType==='ScanProbe'){o.classicProbeTarget=target;o.classicProbeSpeed=speed;}else o.classicMoveTo={target,speed};break;}
    case 'missile_flight': {
      const speed=clamp(data.speed??100,0,100000)/SCALE,timeout=clamp(data.timeout??0,0,86400);
      o.classicMissileFlight={speed,timeout};delete o.classicFlightDisabled;
      if(e.projectiles.includes(o))o.speed=speed;
      if(o.classicType==='Mine'){o.mineEjectSpeed=speed;o.mineTriggerHoldoff=timeout;}
      break;
    }
    case 'missile_homing': {
      const target=physical(world,data.target),aim=((n(data.target_angle)+90)%360+360)%360;
      o.classicMissileHoming={target,aim,range:clamp(data.range??100,0,1000000)/SCALE,turnRate:clamp(data.turn_rate??1,0,3600)};delete o.classicHomingDisabled;
      if(e.projectiles.includes(o)){o.to=target;o.aim=aim;}
      break;
    }
    case 'explode_on_timeout':o.classicExplodeOnTimeout=true;break;
    case 'explode_on_touch':case 'delayed_explode_on_touch': {
      const delayed=name==='delayed_explode_on_touch';
      o.classicExplosionOnTouch={damageAtCenter:clamp(data.damage_at_center??35,0,1000000),damageAtEdge:clamp(data.damage_at_edge??35,0,1000000),blastRange:clamp(data.blast_range??100,0,1000000)/SCALE,owner:physical(world,data.owner),damageType:String(data.damage_type??'kinetic').toLowerCase(),sound:String(data.explosion_sfx??''),fullDamageAfter:clamp(data.full_damage_after??0,0,86400),...(delayed&&{delay:clamp(data.delay??1,0,86400),holdoff:clamp(data.trigger_holdoff_delay??1,0,86400),triggered:!!data.triggered})};
      delete o.classicExplosionDisabled;
      if(delayed&&o.classicType==='Mine'){
        const value=o.classicExplosionOnTouch;
        Object.assign(o,{mineDelay:value.delay,mineTriggerHoldoff:value.holdoff,mineTriggered:value.triggered,mineBlastRadius:value.blastRange,mineCenterDamage:value.damageAtCenter,mineEdgeDamage:value.damageAtEdge,classicMineOwner:value.owner});
      }
      break;
    }
    case 'pickup':
      o.pickup=true;o.classicPickupEnergy=n(data.give_energy);
      o.classicWeaponStorage??={};for(const type of ['homing','nuke','mine','emp','hvli'])o.classicWeaponStorage[type]=n(data['give_'+type]);break;
    case 'mesh_render': {
      const match=Object.entries(models).find(([,v])=>v.mesh_render?.mesh===data.mesh);
      if(match){o.classicModel=match[0];}else if(data.mesh!==undefined)o.classicMeshPath=data.mesh;
      if(data.mesh_offset?.[2]!==undefined)o.z=n(data.mesh_offset[2])/SCALE;
      break;
    }
    case 'explosion_effect':
      o.radius=n(data.size,1)/SCALE;o.classicEffectRadar=!!data.radar;o.lifetimeAt??=e.state.time+2;break;
    case 'beam_effect':
      o.classicEffectSource=physical(world,data.source);o.classicEffectTarget=physical(world,data.target);
      o.classicEffectSourceOffset=data.source_offset;o.classicEffectTargetOffset=data.target_offset;
      o.classicEffectTexture=data.beam_texture;o.classicEffectRing=data.fire_ring!==false;o.lifetimeAt=e.state.time+n(data.lifetime,1);break;
    case 'internal_rooms':
      o.classicRooms=array(data).filter(room=>room.position&&room.size).map(room=>({...room}));break;
    case 'internal_crew':
      if(o.classicCrewRef&&data.target_position)classicRepair(o.classicCrewShip,{crew:o.classicCrewRef.id,type:'moveRepair',x:data.target_position[0],y:data.target_position[1]});
      break;
  }
  world.reclassifyRawEntity(o);
}

// Lua-side proxy around authoritative ECS component fields. Native Lua
// functions can index, assign, iterate and unpack components using the same
// syntax as the original entity userdata. No host object crosses the bridge.
export const componentProxySource=String.raw`
local overlays={}
local callbackFields={
    hull={on_taking_damage="damage",on_destruction="destruction"},
    shields={on_taking_damage="shieldDamage"},
    on_destroyed={callback="destroyed"},
    scan_state={on_scan_initiated="scanStarted",on_scan_completed="scan",on_scan_cancelled="scanCancelled"},
    gravity={on_teleportation="teleport"}, pickup={callback="pickup"},
    lifetime={on_expire="expiration"}, move_to={on_arrival="arrival"},
    comms_receiver={callback="comms"}, missile_tubes={on_launch="missileLaunch"},
    scan_probe_launcher={on_launch="probeLaunch"}, radar_link={on_link="probeLink",on_unlink="probeUnlink"},
}
local function pathKey(name,path)
    local key=name
    for _,part in rawIpairs(path) do
        local text=rawTostring(part)
        key=key..":"..rawType(part)..":"..#text..":"..text
    end
    return key
end
local function subPath(path,key)
    local result={rawUnpack(path)}
    result[#result+1]=key
    return result
end
local function decodeComponent(packed,self,name,path)
    if not packed then return nil end
    local tag,value=packed[1],packed[2]
    if tag=="nil" then return nil end
    if tag=="value" then return value end
    if tag=="entity" then return handle(value) end
    if tag=="faction" then return getFactionInfo(value) end
    if tag=="function" then return overlays[entityId(self)] and overlays[entityId(self)][pathKey(name,path)] end
    if tag=="table" then
        local data={}
        for _,entry in rawIpairs(value) do
            data[entry[1]]=decodeComponent(entry[2],self,name,subPath(path,entry[1]))
        end
        return data
    end
end
local function encodeComponent(self,name,path,value,tokens,depth)
    assert(depth<32 and #tokens<23000,"Component value exceeds its size limit")
    local ty=rawType(value)
    if value==nil then tokens[#tokens+1]="nil"
    elseif entityId(value) then tokens[#tokens+1]="entity";tokens[#tokens+1]=entityId(value)
    elseif ty=="function" then
        tokens[#tokens+1]="function"
        local id=entityId(self)
        overlays[id]=overlays[id] or {}
        overlays[id][pathKey(name,path)]=value
        local event=callbackFields[name] and callbackFields[name][path[1]]
        if name=="collision_callback" and path[1]=="callback" then event="collision" end
        if event then callbacks[id]=callbacks[id] or {};callbacks[id][event]=value;write("registerCallback",self,event,true) end
    elseif ty=="table" then
        local ownComponents=rawGet(value,"components")
        local f=ownComponents and rawGet(ownComponents,"faction_info")
        if f and f.name then tokens[#tokens+1]="faction";tokens[#tokens+1]=f.name;return end
        local count=0
        local start=#tokens+1
        tokens[start]="table";tokens[start+1]=0
        for k,v in pairs(value) do
            assert(rawType(k)=="number" or rawType(k)=="string","Invalid component key")
            count=count+1;tokens[#tokens+1]=k
            encodeComponent(self,name,subPath(path,k),v,tokens,depth+1)
        end
        tokens[start+1]=count
    elseif ty=="number" or ty=="string" or ty=="boolean" then
        tokens[#tokens+1]="value";tokens[#tokens+1]=value
    else error("Unsupported component value type "..ty) end
end
local function componentData(self,name)
    local data=decodeComponent(read("componentData",self,name),self,name,{})
    local registered=callbacks[entityId(self)]
    if data and registered then
        local fields=callbackFields[name]
        if fields then
            for key,event in rawPairs(fields) do
                if registered[event]~=nil then data[key]=registered[event] end
            end
        elseif name=="collision_callback" then
            data.player=registered.playerCollision~=nil
            data.callback=registered.playerCollision or registered.collision
        end
    end
    return data
end
local function replaceComponent(self,name,value,replaceAll)
    local tokens={}
    local id=entityId(self)
    callbacks[id]=callbacks[id] or {}
    if replaceAll and callbackFields[name] then
        for _,event in rawPairs(callbackFields[name]) do callbacks[id][event]=nil;write("registerCallback",self,event,false) end
    end
    if replaceAll and name=="collision_callback" then
        callbacks[id].collision=nil;callbacks[id].playerCollision=nil
        write("registerCallback",self,"collision",false);write("registerCallback",self,"playerCollision",false)
    end
    encodeComponent(self,name,{},value,tokens,0)
    if name=="collision_callback" and value then
        if value.player then
            callbacks[id].playerCollision=callbacks[id].collision;callbacks[id].collision=nil
            write("registerCallback",self,"playerCollision",callbacks[id].playerCollision~=nil);write("registerCallback",self,"collision",false)
        else callbacks[id].playerCollision=nil;write("registerCallback",self,"playerCollision",false) end
    end
    write("componentSet",self,name,rawUnpack(tokens))
    if name=="transform" then positionCache[self]=nil end
    if name=="physics" or name=="mesh_render" or name=="planet_render" then sizeCache[self]=nil end
end
local function locate(data,path,create)
    for _,key in rawIpairs(path) do
        if not data then return nil end
        if create and rawType(data[key])~="table" then data[key]={} end
        data=data[key]
    end
    return data
end
local function makeProxy(self,name,path)
    local proxy={}
    local function current()
        return locate(componentData(self,name),path,false)
    end
    local function get(_,key)
        local data=current()
        local value=data and data[key]
        if rawType(value)=="table" and not entityId(value) then
            local comp=rawGet(value,"components")
            if not (comp and rawGet(comp,"faction_info")) then return makeProxy(self,name,subPath(path,key)) end
        end
        return value
    end
    return rawMeta(proxy,{
        __index=get,
        __newindex=function(_,key,value)
            local data=componentData(self,name) or {}
            local target=locate(data,path,true)
            target[key]=value
            if value==nil and #path==0 and name=="science_scanner" and key=="target" then write("commandCancelScan",self) end
            if value==nil and #path==0 and name=="collision_callback" and key=="callback" then
                local id=entityId(self);callbacks[id]=callbacks[id] or {};callbacks[id].collision=nil;callbacks[id].playerCollision=nil
                write("registerCallback",self,"collision",false);write("registerCallback",self,"playerCollision",false)
            end
            if value==nil and #path==0 and callbackFields[name] and callbackFields[name][key] and callbacks[entityId(self)] then
                local event=callbackFields[name][key];callbacks[entityId(self)][event]=nil;write("registerCallback",self,event,false)
            end
            replaceComponent(self,name,data,false)
        end,
        __len=function() local data=current();return data and #data or 0 end,
        __pairs=function()
            local data=current() or {}
            local key
            return function()
                key=rawNext(data,key)
                if key~=nil then return key,get(proxy,key) end
            end
        end,
        __metatable="EmptyEpsilon component"
    })
end
componentProxy=function(self)
    local id=entityId(self)
    if not components[id] then
        local proxy={}
        components[id]=rawMeta(proxy,{
            __index=function(_,name)
                if not read("hasComponent",self,name) then return nil end
                return makeProxy(self,name,{})
            end,
            __newindex=function(_,name,value)
                assert(rawType(name)=="string","Invalid component name")
                replaceComponent(self,name,value,true)
            end,
            __pairs=function()
                local names=read("componentNames",self)
                local i=0
                return function()
                    i=i+1;local name=names[i]
                    if name then return name,makeProxy(self,name,{}) end
                end
            end,
            __metatable="EmptyEpsilon components"
        })
    end
    return components[id]
end
replaceAllComponents=function(self,value)
    assert(rawType(value)=="table","Entity components must be a table")
    write("componentClear",self)
    positionCache[self],sizeCache[self]=nil,nil
    callbacks[entityId(self)]={}
    for name,data in pairs(value) do replaceComponent(self,name,data,true) end
end
`;
