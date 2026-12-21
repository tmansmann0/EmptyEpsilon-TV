// Headless crew and fleet exercise of the supplied Battlefield scenario.
// Usage: node tools/fleet-playthrough.mjs [--fleet Huge] [--seconds 45] [--seed 17]
// Uses one in-memory Lua world, simulated station seats and native commands.
// There is no victory condition in scenario_99_battlefield.lua.
// The fixed default seed and 45-second baseline verify the complete exchange.
// Shorter runs or different fleet sizes/seeds provide observational samples.
import assert from 'node:assert/strict';
import { parseArgs } from 'node:util';
import { Engine } from '../server/engine.js';
import { createLegacyScenario } from '../legacy/index.js';
import { commonScripts, scenarioSource } from '../server/original-data.js';
import { classicBridge, classicPlayerShips } from '../server/sim/classic-crews.js';
import { boardShip } from '../server/sim/mission-commands.js';
import { classicRadarVisible } from '../server/sim/classic-science.js';
import { bearing, distance, normalizeHeading } from '../server/sim/rules.js';
import { firingSolution, tubeAllows, tubeBearing } from '../client/classic-ballistics.js';

const {values}=parseArgs({options:{
  fleet:{type:'string',default:'Huge'},seconds:{type:'string',default:'45'},seed:{type:'string',default:'17'},
}});
const duration=Number(values.seconds), seed=Number(values.seed);
assert.ok(['Medium','Large','Huge'].includes(values.fleet));
assert.ok(Number.isInteger(duration)&&duration>=20&&duration<=120);
assert.ok(Number.isSafeInteger(seed));
const baseline=values.fleet==='Huge'&&seed===17&&duration===45;

const filename='scenario_99_battlefield.lua';
const scenario=createLegacyScenario({filename,source:scenarioSource(filename),files:commonScripts(),seed,settings:{Enemies:values.fleet}});
const factions=['Human Navy','Exuari'], roles=['helm','weapons','engineering','science','comms','captain'];
const crews=factions.map((faction,index)=>({faction,index,seats:roles.map(role=>({id:`crew${index}-${role}`,role,faction,connected:true})),ships:[]}));
const engine=new Engine(scenario,{multiCrew:true,crew:crews.flatMap(crew=>crew.seats)});
const tracked=new Map();
const metrics={fleetDamage:0,fleetDestroyed:0,crewDamage:0,crewHullDamage:0,crewLosses:0,crewCollisions:0,crewCollisionDamage:0,missileLaunches:0};
const losses=[], contacts=[], commands=[];
const round=value=>Math.round(value*10)/10;
const reportMetrics=()=>Object.fromEntries(Object.entries(metrics).map(([key,value])=>[key,round(value)]));
const initialNPCs=engine.state.objects.filter(o=>o.classicType==='CpuShip').length;
if(values.fleet==='Huge')assert.equal(initialNPCs,1066);
assert.equal(classicPlayerShips(engine).length,0);

function aboard(crew) {
  return engine.getObject(engine.classicCrewShip(crew.seats[0].id));
}

function act(crew,role,action) {
  const seat=crew.seats.find(entry=>entry.role===role);
  const shipId=engine.classicCrewShip(seat.id);
  assert.ok(shipId,`Unassigned ${crew.faction} ${role}`);
  const result=engine.act(role,action,{seatId:seat.id,shipId});
  assert.ok(result.ok,`${crew.faction} ${role} ${JSON.stringify(action)}: ${result.error}`);
}

function spawn(crew,template,position) {
  const id=scenario.spawnPlayer(engine,{template,faction:crew.faction,...position});
  assert.ok(id,`Host could not launch ${template}`);
  crew.ships.push(id);
  tracked.set(id,{crew:crew.index,launchTime:round(engine.state.time),origin:{...position},displacement:0,damage:0,hullDamage:0,collisions:0,missiles:0,minimumThreat:Infinity});
  for(const seat of crew.seats) assert.equal(boardShip(engine,seat.id,{id,role:seat.role}),null);
  const ship=aboard(crew);
  assert.equal(ship.id,id);
  assert.equal(ship.faction,crew.faction);
  return ship;
}

function configure(crew) {
  const ship=aboard(crew);
  for(const [system,value] of [['reactor',150],['beamweapons',150],['missilesystem',150]]) {
    if(ship.classicSystems?.[system])act(crew,'engineering',{type:'power',system,value});
  }
  if(ship.classicHasCoolant)act(crew,'engineering',{type:'autoCoolant',enabled:true});
  if(ship.classicShieldMax?.length)act(crew,'weapons',{type:'shields',enabled:true});
  for(const [tube,mount] of (ship.classicWeaponTubes??[]).entries()) {
    const ammo=['homing','hvli'].find(kind=>tubeAllows(mount,kind)&&ship.classicWeaponStorage[kind]>0);
    if(ammo)act(crew,'weapons',{type:'loadTube',tube,ammo});
  }
}

function nearest(ship, relation, requireVisible=false) {
  let best, range=Infinity;
  for(const o of engine.state.objects.concat(engine.state.player)) {
    if(o===ship||o.classicDestroyed||o.internalDocked||o.hull<=0||!['ship','station'].includes(o.kind))continue;
    if(engine.scenario.factionRelation(ship.faction,o.faction,engine)!==relation)continue;
    const separation=distance(ship,o);
    if(separation<range&&(!requireVisible||classicRadarVisible(engine,ship,o))) {
      best=o;range=separation;
    }
  }
  return best;
}

function reply(crew,label) {
  const channel=classicBridge(engine,aboard(crew)).hail;
  const option=channel?.options.find(item=>label(item.label));
  assert.ok(option,`Native reply absent: ${channel?.options.map(o=>o.label)}`);
  act(crew,'comms',{type:'reply',id:option.id});
}

function giveFleetOrder(crew) {
  const ship=aboard(crew);
  const allied=engine.state.objects.filter(o=>o.classicType==='CpuShip'&&o.faction===ship.faction&&classicRadarVisible(engine,ship,o))
    .sort((a,b)=>distance(a,ship)-distance(b,ship))[0];
  assert.ok(allied,'No friendly fleet contact on radar');
  const post={x:ship.x+12,y:ship.y+(crew.index===0?12:-12)};
  act(crew,'comms',{type:'waypoint',...post});
  act(crew,'comms',{type:'hail',id:allied.id});
  reply(crew,label=>label==='Defend a waypoint');
  reply(crew,label=>label.startsWith('Defend ')&&label!=='Defend a waypoint');
  assert.equal(allied.legacyOrder,'defendLocation');
  assert.ok(distance(allied.legacyDestination,post)<.01);
  assert.ok(classicBridge(engine,ship).hail.lines.some(line=>line.text.includes('heading to assist')));
  commands.push({faction:crew.faction,id:allied.id,name:allied.name,location:post});
  act(crew,'comms',{type:'hangup'});
}

function engage(crew) {
  const ship=aboard(crew);
  if(!ship)return;
  const target=nearest(ship,'hostile',true);
  if(!target)return;
  const range=distance(ship,target), heading=bearing(ship,target);
  tracked.get(ship.id).minimumThreat=Math.min(tracked.get(ship.id).minimumThreat,range);
  if(classicBridge(engine,ship).target!==target.id) {
    // An allied contact can become visible through shared relay radar; this
    // exercise deliberately targets a confirmed contact on the ship's sensor.
    act(crew,'weapons',{type:'target',id:target.id});
  }
  act(crew,'helm',{type:'course',heading});
  const angle=Math.abs(normalizeHeading(heading-ship.heading+180)-180);
  act(crew,'helm',{type:'throttle',value:angle>60?0:range>7?100:range<3?-35:40});
  for(const [index,tube] of (ship.classicWeaponTubes??[]).entries()) {
    if((tube.state??'empty')==='empty') {
      const ammo=['homing','hvli'].find(kind=>tubeAllows(tube,kind)&&ship.classicWeaponStorage[kind]>0);
      if(ammo)act(crew,'weapons',{type:'loadTube',tube:index,ammo});
    } else if(tube.state==='loaded'&&range<35) {
      if(tube.type==='homing') {
        const aim=firingSolution(ship,tube,target);
        act(crew,'weapons',{type:'fireTube',tube:index,heading:Number.isFinite(aim)?aim:heading});
      } else if(tube.type==='hvli'&&Math.abs(normalizeHeading(heading-tubeBearing(ship,tube)+180)-180)<20) {
        act(crew,'weapons',{type:'fireTube',tube:index});
      }
    }
  }
}

function check() {
  assert.equal(engine.state.classicScriptError,undefined);
  assert.ok(!engine.state.classicUpdateDisabled);
  assert.equal(engine.state.outcome,null,'Battlefield has no scripted victory condition');
  for(const crew of crews) {
    const ship=aboard(crew);
    if(ship) {
      assert.equal(ship.faction,crew.faction);
      assert.ok(crew.seats.every(seat=>engine.classicCrewShip(seat.id)===ship.id));
      assert.ok(Number.isFinite(ship.x+ship.y+ship.heading+ship.hull+ship.shields));
      const record=tracked.get(ship.id);
      record.displacement=Math.max(record.displacement,distance(ship,record.origin));
    } else assert.ok(crew.seats.every(seat=>engine.classicCrewShip(seat.id)===null));
  }
}

function sample() {
  const ships=crews.map(crew=>{
    const ship=aboard(crew), threat=ship&&nearest(ship,'hostile');
    return {faction:crew.faction,ship:ship?.id??null,hull:ship?round(ship.hull):null,shields:ship?round(ship.shields):null,
      x:ship?round(ship.x):null,y:ship?round(ship.y):null,threat:threat?.id??null,threatRange:threat?round(distance(ship,threat)):null};
  });
  const remaining=engine.state.objects.filter(o=>o.classicType==='CpuShip').length;
  console.log(JSON.stringify({time:round(engine.state.time),npcs:remaining,ships,...reportMetrics()}));
}

engine.onRecord=event=>{
  if(event.type==='damage') {
    const record=tracked.get(event.id);
    if(record) {
      record.damage+=event.amount;
      record.hullDamage+=event.hullDamage??0;
      metrics.crewDamage+=event.amount;
      metrics.crewHullDamage+=event.hullDamage??0;
      if(event.weapon==='collision')metrics.crewCollisionDamage+=event.amount;
    } else metrics.fleetDamage+=event.amount;
  } else if(event.type==='destroy') {
    const record=tracked.get(event.id);
    if(record) {
      metrics.crewLosses++;
      losses.push({id:event.id,time:round(event.time),faction:crews[record.crew].faction,from:event.fromId,weapon:event.weapon});
    } else metrics.fleetDestroyed++;
  } else if(event.type==='collision') {
    const record=tracked.get(event.id);
    if(record) {
      record.collisions++;
      metrics.crewCollisions++;
      if(contacts.length<20)contacts.push({id:event.id,with:event.with,speed:round(event.speed),time:round(event.time)});
    }
  }
};
const originalEmit=engine.emit.bind(engine);
engine.emit=(type,from,to,details)=>{
  if(type==='fire'&&tracked.has(from?.id)&&details?.projectile) {
    ++tracked.get(from.id).missiles;
    metrics.missileLaunches++;
  }
  return originalEmit(type,from,to,details);
};

try {
  // Choose a point where both native fleets are dense, and launch each crew
  // on its own side of the gap. The light fighter takes point; the other crew
  // operates a missile-capable frigate and remains in the same running world.
  spawn(crews[0],'Phobos M3P',{x:0,y:-14});
  spawn(crews[1],'MP52 Hornet',{x:0,y:-43});
  crews.forEach(crew=>{configure(crew);giveFleetOrder(crew);});
  assert.notEqual(commands[0].id,commands[1].id);
  for(const crew of crews) {
    const marks=classicBridge(engine,aboard(crew)).waypoints;
    assert.deepEqual(marks.map(({x,y})=>({x,y})),[commands[crew.index].location]);
  }
  check();
  sample();

  for(let second=0;second<duration;second++) {
    for(const crew of crews) {
      if(!aboard(crew)&&crew.ships.length===1) {
        spawn(crew,'Phobos M3P',{x:crew.index===0?-90:90,y:crew.index===0?8:-95});
        configure(crew);
        console.log(JSON.stringify({time:round(engine.state.time),relaunch:crew.faction,ship:aboard(crew).id}));
      }
      engage(crew);
    }
    engine.tick(1);
    check();
    if((second+1)%5===0||second===duration-1)sample();
  }

  const results=[...tracked].map(([id,record])=>({id,...record,damage:round(record.damage),hullDamage:round(record.hullDamage),displacement:round(record.displacement),
    minimumThreat:Number.isFinite(record.minimumThreat)?round(record.minimumThreat):null}));
  console.log(JSON.stringify({final:true,fleet:values.fleet,seed,initialNPCs,duration,commands,losses,contacts,results,...reportMetrics()}));
  assert.equal(commands.length,2);
  assert.equal(metrics.crewCollisionDamage,0,'Ordinary hull contact should not cause damage');
  assert.ok(Math.abs(engine.state.time-duration)<.001);
  if(baseline) {
    assert.ok(metrics.fleetDestroyed>0&&metrics.fleetDamage>0,'The original fleets did not actually engage');
    assert.ok(metrics.crewDamage>0,'Neither crew took battle damage');
    assert.ok(metrics.crewCollisions>0,'No physical crew collision occurred');
    assert.ok(metrics.missileLaunches>0,'No crew launched a missile');
    assert.ok(losses.some(loss=>tracked.has(loss.from)&&tracked.get(loss.from).crew!==tracked.get(loss.id).crew),
      'No loss was caused by the opposing player crew');
    const displaced=crews.find(crew=>crew.ships.length>1);
    assert.ok(displaced,'No lost ship was relaunched');
    const replacement=tracked.get(displaced.ships.at(-1));
    assert.ok(replacement.displacement>1&&replacement.missiles>0,'The replacement crew did not re-enter battle');
    assert.ok(classicPlayerShips(engine).length===2,'Both crews should be operating a live bridge after relaunch');
  }
  assert.deepEqual(engine.state.classicCallbackErrors??[],[]);
} finally {
  scenario.dispose(engine);
}
