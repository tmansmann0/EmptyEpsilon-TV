import { detonateClassicObject } from '../server/sim/collisions.js';
import { bootstrap } from './bootstrap.js';
import { acceptBranch, isGMOffer } from '../server/sim/hail-actors.js';
import { deliverChoices } from '../server/sim/script-choices.js';
import * as ecs from './ecs-compat.js';
import { LegacySandbox } from './sandbox.js';
import { factionRelation, LegacyWorld, SCALE } from './world.js';
import { prepareLegacyFiles, readLegacyMetadata, validateScriptName } from './metadata.js';
import { classicBridge, primaryClassicShip } from '../server/sim/classic-crews.js';
import { validStyleOverride } from '../server/sim/combat-style.js';

export { readLegacyMetadata };

const runtimes = new WeakMap();
const MAX_TAPE_BYTES = 96 * 1024 * 1024;
const MAX_EVENTS = 1000000;
const MAX_GM_SELECTION = 2048;
const fatalText = error => String(error?.message ?? error).slice(0, 1000);

function allowManualShip(engine,world) {
  const rules=engine.scenario.fleetRules;
  if(!rules)return true;
  if(!world.store.allowNew||engine.state.outcome||!rules.manualLimit)return false;
  if(rules.manualLimit===Infinity)return true;
  const [players]=world.get('players');
  if(players.length>=rules.manualLimit)return false;
  // Capture the Flag assigns alternating native slots and creates the
  // Kraylor twin during the same zero-delta update as the manual spawn.
  return !rules.paired || (players.length===world.store.players.length && players.length%2===0 && players.every((id,index)=>
    world.object(id).faction===(index%2?'Kraylor':'Human Navy')));
}

function equal(a,b) {
  if (Object.is(a,b)) return true;
  if (!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length) return false;
  for (let n=0;n<a.length;n++) if(!equal(a[n],b[n]))return false;
  return true;
}

function hashRead(hash,type,method,args) {
  const key=JSON.stringify([type,method,args]);
  for(let n=0;n<key.length;n++)hash=Math.imul(hash^key.charCodeAt(n),16777619);
  return hash>>>0;
}
function expand(record,previous) {
  if(Array.isArray(record.answers))return record.answers;
  if(!Array.isArray(record.delta)||!Number.isSafeInteger(record.length)||record.length<0||record.length>1000000)throw Error('Invalid Lua event delta.');
  const answers=previous.slice(0,record.length);
  answers.length=record.length;
  for(const [index,value] of record.delta) {
    if(!Number.isSafeInteger(index)||index<0||index>=record.length||!Array.isArray(value))throw Error('Invalid Lua answer index.');
    answers[index]=value;
  }
  if(answers.some(value=>!Array.isArray(value))||Object.keys(answers).length!==record.length)throw Error('Missing Lua checkpoint answer.');
  return answers;
}

// Reuse a world-read key across callbacks, even if another conditional
// branch changes the order or count of neighboring reads. Variable-position
// queries use a bounded per-method key plus their occurrence index.
const keyedArguments=new Set(['setting','withComponent','player','getObjectsInRange','areEnemiesInRange','getProperty','hasComponent','componentData','getShieldLevel','getShieldMax','getWaypoint','getWaypointID','getTubeSize','getTubeLoadTime','getWeaponTubeStatus','getWeaponTubeLoadType','getWeaponStorage','getWeaponStorageMax','isScannedByFaction','isFullyScannedByFaction','isFriendOrFoeIdentifiedByFaction','isScannedBy','isFullyScannedBy','isFriendOrFoeIdentifiedBy','isEnemy','isFriendly','isInside','isDocked','hasPlayerAtPosition','hasSystem']);
function readKey(type,method,args) {
  if(type==='spawn')return JSON.stringify([type,method]);
  if(['objectsInRadius','sector','time','players','objects','gmSelection','controlledPlayer','scenarioName','allowNewPlayerShips','factions','templateNames'].includes(method))return JSON.stringify([type,method]);
  const second=keyedArguments.has(method)||method.startsWith('getSystem')||method.startsWith('getBeamWeapon');
  return JSON.stringify([type,method,args[0],...(second&&args.length>1?[args[1]]:[])]);
}
const noncriticalEvents=new Set(['hail','reply','closeComms','hailAction','aiChoice','gm','gmClick','custom','tick','gmCreate','gmOrder','gmEdit','gmRemove','spawnPlayer','destroyed','destruction','damage','shieldDamage','scan','scanStarted','scanCancelled','collision','teleport','arrival','expiration','missileLaunch','probeLaunch','probeLink','probeUnlink']);

function seedNumber(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0 || 1;
  let number=2166136261;
  for (const char of String(seed ?? 'EmptyEpsilon')) {
    number=Math.imul(number ^ char.charCodeAt(0),16777619);
  }
  return number>>>0 || 1;
}

// Keep the complete Lua execution input stream. Replaying it
// reconstructs locals, closures, tables and callbacks without serializing Lua
// function bytecode or re-running simulation effects. Runs of equal updates
// compress naturally and allow ordinary authoritative snapshots to continue.
class Runtime {
  constructor(engine, metadata, settings, files, seed) {
    this.engine=engine;
    this.world=new LegacyWorld(engine,metadata,settings);
    this.metadata=metadata;
    this.files=files;
    this.seed=seedNumber(seed);
    this.tape=[];
    this.events=0;
    this.tapeBytes=0;
    this.tickErrors=0;
    this.lastAnswers=new Map();
    this.readKeys=new Map();
    this.readValues=[];
    this.legacyTableMode=/type\s*\(\s*[^)]*\.obj\s*\)\s*==\s*["\']table["\']/.test(files[metadata.filename]);
    this.current=null;
    this.active=false;
    this.queue=[];
    this.sandbox=new LegacySandbox((...args)=>this.dispatch(...args),bootstrap,engine.scenario.fleetRules?.startupCalls);
  }
  random() {
    let x=this.seed;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.seed=x>>>0 || 1;
    return this.seed / 4294967296;
  }
  resolveSource(name) {
    if(typeof name!=='string')throw Error('A Lua dependency needs a filename.');
    const filename=validateScriptName(/\.lua$/i.test(name)?name:name+'.lua');
    if(Object.hasOwn(this.files,filename))return filename;
    if(!/\.lua$/i.test(name)&&!name.includes('/')&&!name.includes('..')) {
      const dotted=validateScriptName(name.replaceAll('.','/')+'.lua');
      if(Object.hasOwn(this.files,dotted))return dotted;
    }
    return filename;
  }
  dispatch(type,method,...args) {
    if(type==='random')return [this.random()];
    if(type==='catalog')return ecs.ecsCatalog?.(method,...args)??[];
    if(type==='legacyEntityTables')return [this.legacyTableMode];
    if(type==='standardUtils')return [this.files['utils.lua'] && seedNumber(this.files['utils.lua'])===1349805301];
    if(type==='seed'){this.seed=seedNumber(method);return [];}
    if(type==='hasSource')return [Object.hasOwn(this.files,this.resolveSource(method))];
    if(type==='sourceName')return [this.resolveSource(method)];
    if(type==='source') {
      const filename=this.resolveSource(method);
      const source=this.files[filename];
      if(source===undefined)throw Error(`Lua dependency "${filename}" was not supplied. Add it to the scenario files.`);
      return [source];
    }
    if(!this.current)throw Error('Lua bridge called outside a scenario event.');
    if(type==='write') {
      if(!this.replaying)this.world.set(method,...args);
      return [];
    }
    if(type!=='read'&&type!=='spawn')throw Error('Unknown Lua bridge operation.');
    this.current.readHash=hashRead(this.current.readHash,type,method,args);
    const key=readKey(type,method,args);
    let index=this.readKeys.get(key);
    if(index===undefined) {
      if(this.replaying&&!this.current.answers)throw Error('Lua checkpoint read key diverged.');
      if(this.readKeys.size>=200000)throw Error('Lua mission has too many distinct world read inputs.');
      index=this.readKeys.size;this.readKeys.set(key,index);
      if(!this.replaying)this.current.keys.push(key);
    }
    if(this.replaying&&this.current.answers) {
      if(this.current.index>=this.current.answers.length)throw Error('Lua scenario checkpoint diverged while reading world state.');
      const value=this.current.answers[this.current.index++];
      this.readValues[index]=value;
      return value;
    }
    const occurrence=this.current.occurrences.get(index)??0;
    this.current.occurrences.set(index,occurrence+1);
    if(this.replaying) {
      const pending=this.current.patchMap.get(index);
      if(pending?.[0]?.[0]===occurrence) {
        const [,value]=pending.shift();
        this.readValues[index]=value;
        this.current.applied++;
      }
      const value=this.readValues[index];
      if(value===undefined)throw Error('Lua checkpoint has no value for a world read.');
      return value;
    }
    const value=type==='spawn'?[this.world.spawn(method)]:this.world.get(method,...args);
    if(!equal(this.readValues[index],value)) {
      const copy=structuredClone(value);
      this.readValues[index]=copy;
      const patch=[index,occurrence,copy];
      this.current.patches.push(patch);
      this.current.bytes+=JSON.stringify(patch).length*2+24;
      if(this.current.bytes>MAX_TAPE_BYTES/2)throw Error('Lua callback produced too much replayable state.');
    }
    return value;
  }
  execute(event,args) {
    if(this.events>=MAX_EVENTS)throw Error('Lua mission exceeded its replayable event limit.');
    this.current={keys:[],patches:[],occurrences:new Map(),bytes:0,readHash:2166136261};
    const openingShip=event==='hail'?this.world.object(args[1]):null;
    const openingBridge=openingShip?classicBridge(this.engine,openingShip):null;
    if(openingBridge)openingBridge.classicCommsOpening=true;
    try {
      let callbackError;
      try {this.sandbox.invoke(event,args);} catch(error) {
        if(!noncriticalEvents.has(event)||error.legacyFatal)throw error;
        callbackError=fatalText(error);
      }
      const {keys,patches,readHash}=this.current;
      const last=this.tape.at(-1);
      if(last?.format===3&&last.event===event&&equal(last.args,args)&&!keys.length&&!last.keys?.length&&
          equal(last.patches??[],patches)&&last.readHash===readHash&&last.rng===this.seed&&last.error===callbackError) {
        last.count++;
      } else {
        const record={format:3,event,args,count:1,readHash,rng:this.seed};
        if(keys.length)record.keys=keys;
        if(patches.length)record.patches=patches;
        if(callbackError)record.error=callbackError;
        this.tapeBytes+=JSON.stringify(record).length*2+80;
        if(this.tapeBytes>MAX_TAPE_BYTES)throw Error('Lua mission exceeded its replayable state limit.');
        this.tape.push(record);
      }
      this.events++;
      if(callbackError)this.warn(event,callbackError);
      if(event==='tick') {
        this.tickErrors=callbackError?this.tickErrors+1:0;
        if(this.tickErrors===5){this.engine.state.classicUpdateDisabled=true;this.engine.state.classicScriptError='Lua scenario updates stopped after 5 consecutive errors: '+callbackError;}
      }
    } finally {
      this.current=null;
      if(openingBridge)delete openingBridge.classicCommsOpening;
      if((event==='destroyed'||event==='destruction')&&!this.queue.some(([name,queued])=>(name==='destroyed'||name==='destruction')&&queued[0]===args[0]))this.world.tombstones.delete(args[0]);
    }
  }
  invoke(event,...args) {
    if(this.stopped)return;
    if(this.active) {
      // The simulation can synchronously destroy another entity during a
      // native Lua callback. Queue that callback without reentering the VM.
      if(this.queue.length>1024)throw Error('Too many nested Lua callbacks.');
      this.queue.push([event,args]);return;
    }
    this.active=true;
    try {
      this.execute(event,args);
      while(this.queue.length) {
        const [nextEvent,nextArgs]=this.queue.shift();
        this.execute(nextEvent,nextArgs);
      }
    } finally {this.active=false;}
  }
  restore(checkpoint) {
    if(!checkpoint||![1,2,3].includes(checkpoint.version)||!Array.isArray(checkpoint.tape))throw Error('Invalid Lua scenario checkpoint.');
    this.replaying=true;
    try {
      for (const item of checkpoint.tape) {
        if(!Number.isSafeInteger(item.count)||item.count<1||!Array.isArray(item.args)||typeof item.event!=='string')throw Error('Invalid Lua event sequence.');
        const modern=item.format===3;
        const answers=modern?null:expand(item,this.lastAnswers.get(item.event)??[]);
        const patches=modern?(item.patches??[]):[];
        if(modern)for(const key of item.keys??[]) {
          if(typeof key!=='string'||this.readKeys.has(key)||this.readKeys.size>=200000)throw Error('Invalid Lua checkpoint read keys.');
          this.readKeys.set(key,this.readKeys.size);
        }
        for(let i=0;i<item.count;i++) {
          if(++this.events>MAX_EVENTS)throw Error('Lua scenario checkpoint is too large.');
          const patchMap=new Map();
          for(const [index,occurrence,value] of patches) {
            if(!Number.isInteger(index)||index<0||index>=this.readKeys.size||!Number.isInteger(occurrence)||occurrence<0||!Array.isArray(value))throw Error('Invalid Lua read patch.');
            if(!patchMap.has(index))patchMap.set(index,[]);
            patchMap.get(index).push([occurrence,value]);
          }
          this.current={answers,index:0,readHash:2166136261,patchMap,occurrences:new Map(),applied:0};
          let callbackError;
          try{this.sandbox.invoke(item.event,item.args);}catch(error){callbackError=fatalText(error);}
          if(item.event==='tick')this.tickErrors=callbackError?this.tickErrors+1:0;
          if(callbackError!==item.error||answers&&this.current.index!==answers.length||modern&&this.current.applied!==patches.length||
              item.readHash!==undefined&&this.current.readHash!==item.readHash||item.rng!==undefined&&this.seed!==item.rng)throw Error('Lua scenario checkpoint diverged while restoring world state.');
        }
        if(answers)this.lastAnswers.set(item.event,answers);
      }
    } finally {
      this.current=null;
      this.replaying=false;
    }
    this.tape=structuredClone(checkpoint.tape);
    // Checkpoint data can be large; avoid a second monolithic JSON string.
    this.tapeBytes=this.tape.reduce((sum,row)=>sum+JSON.stringify(row).length*2+80,0);
    if(this.tapeBytes>MAX_TAPE_BYTES)throw Error('Lua scenario checkpoint is too large.');
  }
  checkpoint() {return {version:3,tape:structuredClone(this.tape)};}
  warn(event,error) {
    const state=this.engine.state;
    state.classicCallbackErrors??=[];
    state.classicCallbackErrors.push({event,time:state.time,message:error});
    if(state.classicCallbackErrors.length>8)state.classicCallbackErrors.shift();
  }
  fail(error) {
    this.stopped=true;
    this.queue=[];
    this.sandbox.close();
    const text=`Lua scenario error: ${fatalText(error)}`;
    this.engine.state.classicScriptError=text;
    this.engine.log(text);
    this.engine.setOutcome({title:'Scenario script error',text,success:false});
  }
}

function selectSettings(metadata, overrides) {
  const result=Object.create(null);
  for(const spec of metadata.settings) {
    const value=overrides?.[spec.id]??spec.default;
    if(spec.options.length&&!spec.options.some(option=>option.value===value))throw Error(`Unknown ${spec.label} setting: ${value}.`);
    result[spec.id]=value;
  }
  // The former single variation parameter is still read by many missions.
  if(typeof overrides?.variation==='string')result.variation=overrides.variation;
  else result.variation=result.Variation??'None';
  return Object.freeze(result);
}

export function createLegacyScenario({filename,source,files={},settings={},seed,id,title,description}={}) {
  const metadata=readLegacyMetadata(filename,source);
  const allFiles=prepareLegacyFiles(filename,source,files);
  const values=selectSettings(metadata,settings);
  if(id!==undefined) {
    if(typeof id!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(id))throw Error('Invalid imported scenario identifier.');
    metadata.id=id;
  }
  if(title)metadata.title=String(title).slice(0,150);
  if(description)metadata.description=String(description).slice(0,1500);
  const create=engine=>{
    const runtime=new Runtime(engine,metadata,values,allFiles,seed??metadata.id);
    runtimes.set(engine,runtime);
    return runtime;
  };
  const run=(engine,event,...args)=>{
    const runtime=runtimes.get(engine);
    if(!runtime)return;
    try {runtime.invoke(event,...args);} catch(error) {runtime.fail(error);}
  };
  const worldFor=engine=>runtimes.get(engine)?.world;
  const gmIds=(world,ids,predicate=()=>true)=>{
    if(!world||!Array.isArray(ids)||ids.length>MAX_GM_SELECTION)return [];
    return [...new Set(ids)].filter(id=>typeof id==='string').map(id=>world.gmObject(id)).filter(object=>object&&predicate(object)).map(object=>object.classicEntityId??object.id);
  };
  const gmCoordinate=value=>Number.isFinite(value)&&Math.abs(value)<=1000000;
  const openComms=(engine,sourceId)=>{
    const world=runtimes.get(engine)?.world;
    const source=engine.getObject(sourceId??primaryClassicShip(engine)?.id??'player');
    const hail=classicBridge(engine,source).hail;
    if(!hail||hail.ringing||hail.classicScriptDialing||hail.classicChat||!world||!source)return;
    const logical=world.logicalId(source.id), sessions=world.store.commsSessions??={};
    if(sessions[logical]===hail.session)return;
    if(sessions[logical]!==undefined)run(engine,'closeComms',logical,sessions[logical]);
    sessions[logical]=hail.session;
    if(!hail.classicIncomingText)run(engine,'hail',world.logicalId(hail.id),logical,hail.session);
  };
  return {
    ...metadata,
    duration: 'Varies',
    legacy:true,
    ai:{},
    legacyFilename:filename,
    legacySource:source,
    legacySettings:values,
    legacySeed:seed??metadata.id,
    factionRelation(a,b,engine) { return runtimes.get(engine)?.world.relation(a,b)??factionRelation(a,b); },
    setup(engine) {
      // Startup is transactional from the caller's perspective: Engine
      // construction fails with a clear source location for malformed imports.
      const runtime=create(engine);
      try {
        engine.setPhase(metadata.title,metadata.description.split('\n')[0]||metadata.title);
        runtime.invoke('init',filename);
      } catch(error) { runtime.sandbox.close(); throw Error(`Lua scenario "${metadata.filename}": ${fatalText(error)}`); }
    },
    tick(engine,delta) {
      const world=runtimes.get(engine)?.world;
      for(const logical of world?.store.players??[]) {
        const source=world.object(logical);
        if(!source)continue;
        const hail=classicBridge(engine,source).hail;
        if(!hail?.classicScriptDialing||hail.opensAt>engine.state.time+1e-7)continue;
        delete hail.classicScriptDialing;delete hail.opensAt;hail.dialing=false;
        if(!engine.getObject(hail.id))engine.closeHail(source);
        else if(engine.state.classicRules?.interceptAllComms){
          hail.classicChat='gm';engine.log('Opened comms with '+hail.name+'.',source);
        }else openComms(engine,source.id);
      }
      for(const object of world?.expiredEffects()??[]) {
        const logical=object.classicEntityId??object.id;
        if(object.classicCallbacks?.expiration)run(engine,'expiration',logical);
        if(world.object(logical)===object) {
          if(object.classicExplodeOnTimeout&&object.classicExplosionOnTouch&&!object.classicExplosionDisabled)detonateClassicObject(engine,object);
          else world.remove(object);
        }
      }
      deliverChoices(engine,run);
      run(engine,'tick',delta);
    },
    onHail(engine,targetId,sourceId) {openComms(engine,sourceId);},
    onAction(engine,role,action,sourceId) {
      const world=runtimes.get(engine)?.world;
      const source=engine.getObject(sourceId??primaryClassicShip(engine)?.id??'player');
      if(!world||!source)return;
      const logical=world.logicalId(source.id),bridge=classicBridge(engine,source);
      if(action.type==='hail'||action.type==='screen'&&bridge.hail) {
        openComms(engine,source.id);
      } else if(action.type==='reply'&&bridge.hail&&!bridge.hail.classicChat) {
        if(isGMOffer(action.id))return acceptBranch(engine,source,bridge.hail,action.id);
        run(engine,'reply',world.logicalId(bridge.hail.id),action.id,logical,bridge.hail.session);
      } else if(action.type==='hangup') {
        const session=world.store.commsSessions?.[logical];
        if(session!==undefined){run(engine,'closeComms',logical,session);delete world.store.commsSessions[logical];}
      } else if(action.type==='classicCustom') run(engine,'custom',action.id,logical);
    },
    onDestroy(engine,id,object,fromId) {
      const world=runtimes.get(engine)?.world;
      if(!world||!object?.classicCallbacks)return;
      const logical=object.classicEntityId??world.logicalId(id);
      if(object.classicCallbacks.destruction) {
        world.tombstones.set(logical,object);
        run(engine,'destruction',logical,engine.getObject(fromId)?world.logicalId(fromId):null);
      }
      if(object.classicCallbacks.destroyed&&!object.classicDestroyedCallbackRun) {
        object.classicDestroyedCallbackRun=true;
        world.tombstones.set(logical,object);
        run(engine,'destroyed',logical);
      }
    },
    onRemove(engine,id,object) {
      const world=runtimes.get(engine)?.world;
      if(!world||!object)return;
      if(object.classicRawPromoting)return;
      if(object.classicCallbacks?.destroyed&&!object.classicDestroyedCallbackRun) {
        object.classicDestroyedCallbackRun=true;
        const logical=object.classicEntityId??world.logicalId(id);
        world.tombstones.set(logical,object);
        run(engine,'destroyed',logical);
      }
      world.releaseComponents(object);
      if(object.classicType==='PlayerSpaceship') {
        object.classicDestroyed=true;
        if(!engine.getObject(id)||engine.getObject(id)===object)engine.state.classicControls=(engine.state.classicControls??[]).filter(control=>control.entity!==id);
        world.updatePlayers();
      }
    },
    onDamage(engine,id,amount,fromId,weapon,totals) {
      const world=runtimes.get(engine)?.world,object=engine.getObject(id);
      if(!world||!object?.classicCallbacks)return;
      const target=world.logicalId(id),source=engine.getObject(fromId)?world.logicalId(fromId):null;
      if(object.classicCallbacks.shieldDamage&&(totals?.shieldIndex!==undefined||totals?.absorbed>0))run(engine,'shieldDamage',target,source,totals.absorbed??0,weapon);
      if(object.classicCallbacks.damage&&(!totals||totals.hullDamage>0&&!totals.destroyed))run(engine,'damage',target,source,totals?.hullDamage??amount,weapon);
    },
    onScan(engine,id,object,sourceId,shipId) {const world=runtimes.get(engine)?.world;if(world&&object?.classicCallbacks?.scan)run(engine,'scan',world.logicalId(id),world.logicalId(shipId??sourceId??'player'),world.logicalId(sourceId??shipId??'player'));},
    onScanInitiated(engine,id,object,sourceId,shipId){const world=runtimes.get(engine)?.world;if(world&&object?.classicCallbacks?.scanStarted)run(engine,'scanStarted',world.logicalId(id),world.logicalId(shipId??sourceId??'player'),world.logicalId(sourceId??shipId??'player'));},
    onScanCancelled(engine,id,object,sourceId,shipId){const world=runtimes.get(engine)?.world;if(world&&object?.classicCallbacks?.scanCancelled)run(engine,'scanCancelled',world.logicalId(id),world.logicalId(shipId??sourceId??'player'),world.logicalId(sourceId??shipId??'player'));},
    onMissileLaunch(engine,shipId,projectile,tubeIndex){const world=runtimes.get(engine)?.world;if(world&&projectile?.id&&engine.getObject(shipId)?.classicCallbacks?.missileLaunch)run(engine,'missileLaunch',world.logicalId(shipId),projectile.id,tubeIndex);},
    onProbeLaunch(engine,shipId,probeId){const world=runtimes.get(engine)?.world;if(world&&engine.getObject(shipId)?.classicCallbacks?.probeLaunch)run(engine,'probeLaunch',world.logicalId(shipId),world.logicalId(probeId));},
    onProbeLink(engine,shipId,probeId){const world=runtimes.get(engine)?.world;if(world&&engine.getObject(shipId)?.classicCallbacks?.probeLink)run(engine,'probeLink',world.logicalId(shipId),world.logicalId(probeId));},
    onProbeUnlink(engine,shipId,probeId){const world=runtimes.get(engine)?.world;if(world&&engine.getObject(shipId)?.classicCallbacks?.probeUnlink)run(engine,'probeUnlink',world.logicalId(shipId),world.logicalId(probeId));},
    onProbeArrival(engine,id,x,y){const world=runtimes.get(engine)?.world,logical=world?.logicalId(id);if(world?.object(logical)?.classicCallbacks?.arrival)run(engine,'arrival',logical,x*SCALE,-y*SCALE);},
    onProbeExpiration(engine,id){const world=runtimes.get(engine)?.world,logical=world?.logicalId(id);if(world?.object(logical)?.classicCallbacks?.expiration)run(engine,'expiration',logical);},
    onCollision(engine,aId,bId) {
      const runtime=runtimes.get(engine);
      if(!runtime)return;
      const a=runtime.world.logicalId(aId),b=runtime.world.logicalId(bId);
      const aa=runtime.world.object(a),bb=runtime.world.object(b);
      const relevant=(target,other)=>target?.classicCallbacks&&(target.classicCallbacks.collision||other?.classicType==='PlayerSpaceship'&&(target.classicCallbacks.playerCollision||target.pickup&&target.classicCallbacks.pickup));
      if(relevant(aa,bb)||relevant(bb,aa))run(engine,'collision',a,b);
      for(const [itemId,shipId] of [[a,b],[b,a]]) {
        const item=runtime.world.object(itemId),ship=runtime.world.object(shipId);
        if(!item?.pickup||ship?.classicType!=='PlayerSpaceship')continue;
        if(item.classicPickupEnergy)ship.energy=Math.min(100,ship.energy+100*item.classicPickupEnergy/(ship.classicEnergyMax??1000));
        const ammo=item.classicWeaponStorage??{};
        ship.classicWeaponStorage??={};
        for(const [kind,count] of Object.entries(ammo)) {
          if(kind==='homing')ship.torpedoes=Math.min(ship.classicWeaponStorageMax?.homing??1000,(ship.torpedoes??0)+count);
          ship.classicWeaponStorage[kind]=Math.min(ship.classicWeaponStorageMax?.[kind]??1000,(ship.classicWeaponStorage[kind]??0)+count);
        }
        runtime.world.remove(item);
      }
    },
    onTeleportation(engine,id,otherId){const world=runtimes.get(engine)?.world;if(world&&engine.getObject(id)?.classicCallbacks?.teleport)run(engine,'teleport',world.logicalId(id),world.logicalId(otherId));},
    spawnableTemplates(engine) {
      const world=worldFor(engine);
      return world&&allowManualShip(engine,world)?world.spawnableTemplates():[];
    },
    syncPlayers(engine) {runtimes.get(engine)?.world.updatePlayers();},
    spawnPlayer(engine,{template,faction='Human Navy',x=0,y=0}={}) {
      const world=runtimes.get(engine)?.world;
      if(!world||engine.state.outcome||!allowManualShip(engine,world)||this.fleetRules?.paired&&faction!=='Human Navy'||
        !world.spawnableTemplates().some(t=>t.id===template)||!Number.isFinite(x)||!Number.isFinite(y))return null;
      const before=new Set(world.store.players);
      run(engine,'spawnPlayer',template,faction,x*SCALE,-y*SCALE);
      const logical=world.store.players.find(id=>!before.has(id));
      return logical?world.physicalId(logical):null;
    },
    transferCrew(engine,targetId,sourceId,station,code) {
      const world=runtimes.get(engine)?.world,target=engine.getObject(targetId);
      const source=engine.getObject(sourceId??primaryClassicShip(engine)?.id??'player');
      if(!world||engine.state.outcome||!source||!target||target.classicType!=='PlayerSpaceship')return false;
      if(target.classicProperties?.controlCode&&(typeof code!=='string'||code.toLowerCase()!==target.classicProperties.controlCode))return false;
      const logical=target.classicEntityId??targetId,from=world.logicalId(source.id);
      if(source===target)return true;
      run(engine,'transferCrew',logical,from,station??null);
      return world.store.transferResult===true;
    },
    gmCatalog(engine) {
      const world=worldFor(engine);
      if(!world)return {kinds:[],templates:[],factions:[],orders:[]};
      const catalog=world.gmCatalog();
      if(allowManualShip(engine,world))return catalog;
      return {...catalog,kinds:catalog.kinds.filter(kind=>kind!=='PlayerSpaceship'),
        templates:catalog.templates.filter(template=>template.kind!=='PlayerSpaceship')};
    },
    gmCreate(engine,{kind,template,faction,heading,x,y}={}) {
      const world=worldFor(engine),catalog=this.gmCatalog(engine);
      if(!world||engine.state.outcome||!catalog.kinds.includes(kind)||!gmCoordinate(x)||!gmCoordinate(y)||heading!=null&&!Number.isFinite(heading)||faction!=null&&!catalog.factions.includes(faction))return null;
      if(['PlayerSpaceship','SpaceStation','CpuShip'].includes(kind)) {
        template??={PlayerSpaceship:'Atlantis',SpaceStation:'Small Station',CpuShip:'MT52 Hornet'}[kind];
        if(!catalog.templates.some(entry=>entry.id===template&&entry.kind===kind))return null;
      } else if(template!=null)return null;
      if(kind==='PlayerSpaceship'&&this.fleetRules?.paired)return this.spawnPlayer(engine,{template,faction,x,y});
      world.store.gmCreated=null;
      run(engine,'gmCreate',kind,template??null,faction??null,x*SCALE,-y*SCALE,heading??null);
      const created=world.store.gmCreated;
      return created&&world.object(created)?world.physicalId(created):null;
    },
    gmOrder(engine,ids,{order,x,y,targetId}={}) {
      const world=worldFor(engine),selection=gmIds(world,ids,object=>object.classicType==='CpuShip');
      if(!selection.length||engine.state.outcome)return false;
      const location=['flyTowards','flyTowardsBlind','defendLocation','roamingAt'].includes(order);
      const targeted=['defendTarget','attack','dock','retreat','formation'].includes(order);
      if(!location&&!targeted&&!['idle','roaming','standGround'].includes(order))return false;
      if(location&&(!gmCoordinate(x)||!gmCoordinate(y)))return false;
      const target=targeted?world.gmObject(targetId):null;
      if(targeted&&!target)return false;
      if(order==='formation'&&(x!=null&&!gmCoordinate(x)||y!=null&&!gmCoordinate(y)))return false;
      const recipients=selection.filter(id=>id!==(target?.classicEntityId??target?.id));
      if(!recipients.length)return false;
      run(engine,'gmOrder',recipients,order,x==null?null:x*SCALE,y==null?null:-y*SCALE,target?.classicEntityId??target?.id??null);
      return true;
    },
    gmEdit(engine,ids,{callsign,heading,faction,hull,x,y,shieldStyle,explosionStyle}={}) {
      const world=worldFor(engine),selection=gmIds(world,ids);
      if(!selection.length||engine.state.outcome||callsign!=null&&(typeof callsign!=='string'||!callsign.trim()||callsign.length>100)||heading!=null&&!Number.isFinite(heading)||
          faction!=null&&!world.factionNames().includes(faction)||hull!=null&&(!Number.isFinite(hull)||hull<0||hull>1000000)||x!=null&&!gmCoordinate(x)||y!=null&&!gmCoordinate(y))return false;
      if(shieldStyle!==undefined&&(!validStyleOverride('shieldStyle',shieldStyle)||gmIds(world,ids,o=>o.kind==='ship'||o.kind==='station').length!==selection.length)||
          explosionStyle!==undefined&&!validStyleOverride('explosionStyle',explosionStyle))return false;
      run(engine,'gmEdit',selection,callsign??null,heading??null,faction??null,hull??null,x==null?null:x*SCALE,y==null?null:-y*SCALE,shieldStyle??null,explosionStyle??null);
      return true;
    },
    gmRemove(engine,ids,explode=false) {
      const world=worldFor(engine),selection=gmIds(world,ids);
      if(!selection.length||engine.state.outcome)return false;
      run(engine,'gmRemove',selection,explode===true);return true;
    },
    setGMSelection(engine,ids) {
      const world=worldFor(engine);
      if(world&&Array.isArray(ids)&&ids.length<=MAX_GM_SELECTION)engine.state.classicGM.selection=gmIds(world,ids).map(id=>world.physicalId(id));
    },
    invokeHailAction(engine,sourceId,targetId,session,key) {
      const runtime=runtimes.get(engine);
      if(!runtime||runtime.stopped||runtime.active||engine.state.outcome)return false;
      const world=runtime.world;
      const offset=runtime.tape.length;
      run(engine,'hailAction',world.logicalId(sourceId),world.logicalId(targetId),session,key);
      return !runtime.stopped&&runtime.tape[offset]?.event==='hailAction'&&!runtime.tape[offset].error;
    },
    invokeGM(engine,id,{fleetSetup=false}={}) {
      if(engine.state.classicGM?.buttons.some(b=>b.id===Number(id)))run(engine,fleetSetup?'fleetSetup':'gm',Number(id));
    },
    invokeGMClick(engine,x,y) {run(engine,'gmClick',x*SCALE,-y*SCALE);},
    invokeCustom(engine,id,physicalShipId) {const world=runtimes.get(engine)?.world;if(world)run(engine,'custom',id,world.logicalId(physicalShipId??primaryClassicShip(engine)?.id??'player'));},
    checkpoint(engine) {return runtimes.get(engine)?.checkpoint()??null;},
    journal(engine) {return runtimes.get(engine)?.tape??[];},
    dispose(engine) { runtimes.get(engine)?.sandbox.close(); runtimes.delete(engine); },
    restore(engine,checkpoint) {
      runtimes.get(engine)?.sandbox.close();
      const runtime=create(engine);
      runtime.restore(checkpoint);
    }
  };
}
