// Opt-in, deterministic playthroughs of unmodified native mission scripts.
// Run: node tools/playthroughs.mjs [kessler|payload|beacon|capture-flag|surrounded]
// All playthroughs run through victory except Beacon, which ends after prisoner delivery.
// All ship movement, scans, docking, weapons, communications, and mission
// buttons use the same actions as player stations. Radar modulation is solved
// from the simulator's deterministic lock values, to avoid human input.
import assert from 'node:assert/strict';
import { commonScripts, scenarioSource } from '../server/original-data.js';
import { Engine } from '../server/engine.js';
import { createLegacyScenario } from '../legacy/index.js';
import { classicBridge, classicPlayerShips } from '../server/sim/classic-crews.js';
import { classicSystem } from '../server/sim/classic-systems.js';
import { classicRadarVisible, classicScanState } from '../server/sim/classic-science.js';
import { bearing, distance, normalizeHeading } from '../server/sim/rules.js';
import { firingSolution, tubeBearing } from '../client/classic-ballistics.js';

const crew = ['helm','weapons','engineering','science','comms','captain']
  .map(role=>({role,id:'test-'+role,connected:true}));
const headingError = (ship,target)=>Math.abs(normalizeHeading(bearing(ship,target)-ship.heading+180)-180);
const sourceFiles = commonScripts();

class Playthrough {
  constructor(filename, settings = {}) {
    this.scenario=createLegacyScenario({
      filename, source:scenarioSource(filename), files:sourceFiles, seed:17, settings,
    });
    this.engine=new Engine(this.scenario,{multiCrew:true,crew});
  }
  get player() { return this.engine.primaryClassicShip(); }
  get bridge() { return classicBridge(this.engine,this.player); }
  get objects() { return this.engine.state.objects; }
  find(name) { return this.objects.find(object=>object.name===name); }
  act(role,action,ship=this.player) {
    const seat=this.engine.state.classicCrews.find(entry=>entry.role===role&&entry.shipId===ship?.id&&entry.connected!==false);
    assert.ok(seat,`No ${role} controller on ${ship?.name}`);
    const result=this.engine.act(role,action,{shipId:ship.id,seatId:seat.id});
    assert.ok(result.ok,`${role} ${JSON.stringify(action)}: ${result.error}`);
  }
  advance(seconds=1) {
    this.engine.tick(seconds);
    assert.equal(this.engine.state.classicScriptError,undefined);
    assert.ok(!this.engine.state.classicUpdateDisabled,'Lua update stopped');
    assert.notEqual(this.engine.state.outcome?.success,false,`Mission was lost at ${Math.round(this.engine.state.time)}s: ${JSON.stringify(this.engine.state.outcome)}`);
    assert.ok(this.player,'Crew has no live ship');
  }
  endHail() {
    if (this.bridge.hail) {
      if (this.bridge.hail.ringing) this.act('comms',{type:'hail',id:this.bridge.hail.id});
      this.act('comms',{type:'hangup'});
    }
  }
  waitFor(predicate,seconds,step=()=>{}) {
    for(let elapsed=0;elapsed<seconds&&!predicate();elapsed++) {
      step();
      this.advance();
    }
    assert.ok(predicate(),`Timed out at ${Math.floor(this.engine.state.time)}s, player ${this.player.x.toFixed(1)},${this.player.y.toFixed(1)}`);
  }
  progress(message) {
    console.log(`${Math.round(this.engine.state.time)}s ${message} — hull ${this.player.hull.toFixed(0)}%, energy ${this.player.energy.toFixed(0)}%`);
  }
  enginePower() {
    this.act('engineering',{type:'power',system:'reactor',value:180});
    this.act('engineering',{type:'autoCoolant',enabled:true});
    this.act('engineering',{type:'autoRepair',enabled:true});
  }
  stop() {
    this.act('helm',{type:'throttle',value:0});
    if (this.player.classicWarpDrive && this.player.warp) this.act('helm',{type:'warp',enabled:false});
  }
  steer(target,range=0,speed=100,ship=this.player) {
    this.act('helm',{type:'course',heading:bearing(ship,target)},ship);
    const aligned=headingError(ship,target)<40;
    this.act('helm',{type:'throttle',value:aligned&&distance(ship,target)>range?speed:0},ship);
  }
  travel(target,range=3,seconds=600) {
    this.waitFor(()=>distance(this.player,target)<=range,seconds,()=>this.steer(target,range));
    this.stop();
  }
  jumpTowards(target,stopRange=0) {
    const ship=this.player;
    this.stop();
    this.waitFor(()=>ship.classicJumpDriveCharge>=ship.classicJumpRange[1]&&Math.abs(ship.speed)<.01,300);
    const heading=bearing(ship,target);
    this.act('helm',{type:'course',heading});
    this.waitFor(()=>headingError(ship,target)<.2,80);
    const range=Math.min(ship.classicJumpRange[1],(distance(ship,target)-stopRange)*100);
    assert.ok(range>=ship.classicJumpRange[0]);
    this.act('helm',{type:'jump',distance:range/100});
    this.waitFor(()=>!ship.jumpDelay,80);
  }
  warpTravel(target,range=20,seconds=240) {
    this.stop();
    this.act('helm',{type:'course',heading:bearing(this.player,target)});
    this.waitFor(()=>headingError(this.player,target)<1&&Math.abs(this.player.speed)<.01,100);
    this.act('helm',{type:'warp',enabled:true,level:2});
    this.waitFor(()=>distance(this.player,target)<range+20,seconds,()=>{
      this.act('helm',{type:'course',heading:bearing(this.player,target)});
    });
    this.stop();
    this.waitFor(()=>this.player.warpLevel<.0001,30);
  }
  dock(station) {
    if(this.player.docked===station.id)return;
    this.travel(station,12,400);
    this.act('helm',{type:'dock',id:station.id});
    this.waitFor(()=>this.player.docked===station.id,100);
  }
  scan(contact,full=true) {
    const scanned=()=>full?classicScanState(contact,this.player.faction)==='full':['simple','full'].includes(classicScanState(contact,this.player.faction));
    for(let attempts=0;attempts<3&&!scanned();attempts++) {
      this.act('science',{type:'scan',id:contact.id});
      this.waitFor(()=>!this.bridge.scan,100,()=>{
        this.bridge.scan.secrets.forEach((value,index)=>this.act('science',{type:'scanTune',index,value}));
      });
    }
    assert.ok(scanned(),`Unable to scan ${contact.name}`);
  }
  capture(artifact) {
    this.stop();
    this.scan(artifact);
    const frequency=Number(artifact.classicDescriptions.full.match(/\d+/)?.[0]);
    assert.ok(Number.isFinite(frequency));
    this.act('weapons',{type:'frequency',system:'shield',value:(frequency-400)/20});
    this.advance(27);
    this.act('weapons',{type:'shields',enabled:true});
    this.waitFor(()=>!this.engine.getObject(artifact.id),180,()=>this.steer(artifact));
    this.stop();
  }
  combat(target,ship=this.player) {
    if(!target)return;
    const separation=distance(ship,target), angle=headingError(ship,target);
    if(classicRadarVisible(this.engine,ship,target))this.act('weapons',{type:'target',id:target.id},ship);
    this.act('helm',{type:'course',heading:bearing(ship,target)},ship);
    this.act('helm',{type:'throttle',value:angle>60?0:separation>10?100:separation<5?-50:0},ship);
    for(let index=0;index<ship.classicWeaponTubes.length;index++) {
      const tube=ship.classicWeaponTubes[index];
      if((tube.state??'empty')==='empty') {
        const ammo=['homing','hvli'].find(kind=>tube['allow_'+kind]!==false&&ship.classicWeaponStorage[kind]>0);
        if(ammo)this.act('weapons',{type:'loadTube',tube:index,ammo},ship);
      } else if(tube.state==='loaded'&&classicBridge(this.engine,ship).target===target.id) {
        if(tube.type==='homing'&&separation<40&&Number.isFinite(firingSolution(ship,tube,target)))
          this.act('weapons',{type:'fireTube',tube:index},ship);
        if(tube.type==='hvli'&&separation<7&&Math.abs(normalizeHeading(bearing(ship,target)-tubeBearing(ship,tube)+180)-180)<4)
          this.act('weapons',{type:'fireTube',tube:index},ship);
      }
    }
  }
  custom(role,id) {
    assert.ok(this.engine.state.classicControls.some(control=>control.id===id&&control.entity===this.player.id));
    this.act(role,{type:'classicCustom',id});
  }
  dispose() { this.scenario.dispose(this.engine); }
}

function kessler(p) {
  const {engine:e}=p;
  p.endHail();
  p.enginePower();
  for(let i=0;i<5;i++) {
    const debris=p.objects.filter(o=>o.classicType==='Artifact'&&/^\d+$/.test(o.name)&&classicRadarVisible(e,p.player,o))
      .sort((a,b)=>distance(p.player,a)-distance(p.player,b))[0];
    assert.ok(debris);
    p.capture(debris);
    p.endHail();
  }
  p.waitFor(()=>Boolean(p.find('NC3')),10);
  p.progress('Five debris pieces captured; investigating NC3');
  const spy=p.find('NC3');
  p.jumpTowards(spy,43);
  if(distance(p.player,spy)>70)p.jumpTowards(spy,43);
  p.act('weapons',{type:'subsystem',value:'impulse'});
  p.act('engineering',{type:'power',system:'beamweapons',value:150});
  p.waitFor(()=>!e.getObject(spy.id),250,()=>{
    p.steer(spy,5,100);
    if(classicRadarVisible(e,p.player,spy))p.act('weapons',{type:'target',id:spy.id});
    p.endHail();
  });
  const dormant=p.find('MiSat');
  assert.ok(dormant,'NC3 should be disabled, yielding the recoverable satellite');
  p.act('weapons',{type:'target',id:null});
  p.stop();
  p.capture(dormant);
  p.progress('Disabled and recovered NC3 without destroying it');
  const geo=p.find('Geo-1');
  p.endHail();
  p.dock(geo);
  p.waitFor(()=>e.state.classicControls?.some(control=>control.id==='change_ship_btn'),200,()=>p.endHail());
  p.progress('Docked, repaired, refueled and received the covert assignment');
  const first=p.player.id;
  p.custom('weapons','change_ship_btn');
  assert.notEqual(p.player.id,first);
  assert.equal(p.player.name,'Tidy-2');
  assert.ok(crew.every(seat=>e.classicCrewShip(seat.id)===p.player.id));
  p.endHail();
  p.enginePower();
  if(p.player.docked)p.act('helm',{type:'undock'});
  p.advance(5);
  // Detour around the outer edge of the occupied debris orbit to avoid the
  // asteroid belt on the direct route from Geo-1 to the control node.
  p.warpTravel({x:900,y:525},25);
  p.warpTravel({x:940,y:152},25);
  const node=p.find('Control');
  assert.ok(node);
  p.progress('Tidy-2 traversed a safe route around the debris orbit');
  p.travel(node,7,450);
  p.waitFor(()=>e.state.classicControls?.some(control=>control.id==='activate_transmitter_btn'),10);
  p.progress('Control node in transmitter range');
  p.custom('engineering','activate_transmitter_btn');
  p.endHail();
  p.act('weapons',{type:'shields',enabled:true});
  p.waitFor(()=>e.state.classicControls?.some(control=>control.id==='connect_to_shields_btn'),120);
  p.custom('weapons','connect_to_shields_btn');
  p.waitFor(()=>e.state.classicControls?.some(control=>control.id==='send_signal_btn'),20);
  p.custom('comms','send_signal_btn');
  p.waitFor(()=>Boolean(e.state.outcome),30,()=>p.endHail());
  assert.equal(e.state.outcome.success,true);
  assert.equal(e.state.classicWinningFaction,'Human Navy');
  p.progress('Kessler complete: rogue satellites deactivated and mission won');
}

function payload(p) {
  const {engine:e}=p;
  const flowers=p.find('Flowers'), station=p.find('Kraylor Stn');
  assert.ok(flowers&&station);
  p.endHail();
  p.enginePower();
  p.act('engineering',{type:'power',system:'impulse',value:160});
  p.act('engineering',{type:'power',system:'beamweapons',value:180});
  p.warpTravel(flowers,25);
  p.travel(flowers,9,240);
  p.progress('In contact with Flowers');
  p.scan(flowers,false);
  p.waitFor(()=>flowers.legacyOrder==='flyTowards',10);
  const start={x:flowers.x,y:flowers.y};
  p.act('comms',{type:'hail',id:flowers.id});
  const reroute=p.bridge.hail?.options.find(option=>option.label==='Recalculate route');
  assert.ok(reroute);
  p.act('comms',{type:'reply',id:reroute.id});
  assert.ok(p.bridge.hail.lines.some(line=>line.text==='Route recalculated.'));
  p.endHail();
  p.progress('Flowers recovered by scan and payload route recalculated by radio');
  p.act('weapons',{type:'shields',enabled:true});
  let opponentsKilled=0;
  const enemies=new Set();
  p.waitFor(()=>Boolean(e.state.outcome),1500,()=>{
    const range=distance(p.player,flowers);
    const threats=p.objects.filter(o=>o.kind==='ship'&&o.faction==='Kraylor'&&classicRadarVisible(e,p.player,o)&&distance(o,p.player)<42)
      .sort((a,b)=>distance(a,p.player)-distance(b,p.player));
    for(const target of threats)enemies.add(target.id);
    opponentsKilled=[...enemies].filter(id=>!e.getObject(id)).length;
    const threat=threats[0];
    if(threat&&range<17) {
      const heading=bearing(p.player,threat);
      p.act('weapons',{type:'target',id:threat.id});
      p.act('helm',{type:'course',heading});
      p.act('helm',{type:'throttle',value:distance(p.player,threat)>9&&headingError(p.player,threat)<30?50:0});
      for(let index=0;index<2;index++) {
        const tube=p.player.classicWeaponTubes[index];
        if((tube.state??'empty')==='empty') {
          const ammo=['homing','hvli'].find(kind=>p.player.classicWeaponStorage[kind]>0);
          if(ammo)p.act('weapons',{type:'loadTube',tube:index,ammo});
        } else if(tube.state==='loaded'&&distance(threat,p.player)<(tube.type==='homing'?33:7)&&headingError(p.player,threat)<(tube.type==='homing'?20:5)) {
          p.act('weapons',{type:'fireTube',tube:index});
        }
      }
    } else {
      if(p.bridge.target)p.act('weapons',{type:'target',id:null});
      p.steer(flowers,7);
    }
    // After temporarily losing custody, regain it by rescanning within range.
    if(range<15&&classicScanState(flowers,p.player.faction)==='none'&&!threat&&!p.bridge.scan) {
      p.act('science',{type:'scan',id:flowers.id});
    }
    p.bridge.scan?.secrets.forEach((value,index)=>p.act('science',{type:'scanTune',index,value}));
    if(Math.floor(e.state.time)%120===0)p.progress(`Escort distance ${range.toFixed(1)}; distance remaining ${distance(flowers,station).toFixed(1)}, defeats ${opponentsKilled}`);
  });
  assert.ok(distance(start,flowers)>100);
  assert.equal(flowers.docked,station.id);
  assert.equal(e.state.outcome.success,true);
  assert.equal(e.state.classicWinningFaction,'Human Navy');
  assert.ok(opponentsKilled>0);
  p.progress('Push the Payload complete: flowers delivered at the Kraylor station');
}

function beacon(p) {
  const {engine:e}=p;
  const rt4=p.find('RT-4'), orion=p.find('Orion-5'), refugee=p.find('Refugee-X');
  assert.ok(rt4&&orion&&refugee);
  p.endHail();
  p.enginePower();
  p.act('engineering',{type:'power',system:'beamweapons',value:160});
  p.jumpTowards(rt4,20);
  p.act('weapons',{type:'shields',enabled:true});
  p.waitFor(()=>!e.getObject(rt4.id),100,()=>{
    p.steer(rt4,8);
    const hostile=p.objects.filter(o=>o.kind==='ship'&&o.faction==='Exuari'&&classicRadarVisible(e,p.player,o))
      .sort((a,b)=>distance(p.player,a)-distance(p.player,b))[0];
    if(hostile)p.act('weapons',{type:'target',id:hostile.id});
  });
  const pod=p.objects.find(o=>o.classicType==='SupplyDrop'&&o.classicDescriptions?.full?.includes('J. J. Johnson'));
  assert.ok(pod);
  p.stop();
  p.act('weapons',{type:'target',id:null});
  p.scan(pod);
  p.waitFor(()=>!e.getObject(pod.id),200,()=>p.steer(pod));
  p.stop();
  assert.ok(p.bridge.hail?.lines.some(line=>line.text.includes('safely aboard'))||p.bridge.log.some(line=>line.text.includes('safely aboard')));
  p.progress('Rescued the diplomat alive from his escape pod in the nebula');
  const guards=p.objects.filter(o=>o.kind==='ship'&&o.faction==='Exuari'&&distance(o,pod)<100);
  p.waitFor(()=>guards.every(o=>!e.getObject(o.id)),250,()=>{
    const target=guards.filter(o=>e.getObject(o.id)).sort((a,b)=>distance(p.player,a)-distance(p.player,b))[0];
    p.combat(target);
  });
  p.endHail();
  p.jumpTowards(orion,22);
  if(distance(p.player,orion)>80)p.jumpTowards(orion,20);
  p.dock(orion);
  p.waitFor(()=>p.player.classicWeaponStorageMax?.nuke===0,5);
  assert.equal(p.player.classicWeaponStorageMax.emp,0);
  p.endHail();
  p.progress('Delivered diplomat to Orion-5 and received orders to retrieve prisoners');
  p.act('helm',{type:'undock'});
  p.advance(3);
  p.jumpTowards(refugee,20);
  if(distance(p.player,refugee)>80)p.jumpTowards(refugee,20);
  p.dock(refugee);
  p.waitFor(()=>Boolean(p.bridge.hail?.lines.some(line=>line.text.includes('criminals board'))),5);
  assert.ok(!e.state.outcome);
  p.progress('Docked at Refugee-X and took both prisoners aboard');
  p.endHail();
  p.act('engineering',{type:'power',system:'reactor',value:125});
  p.act('engineering',{type:'power',system:'beamweapons',value:100});
  p.waitFor(()=>p.player.energy>98&&p.player.classicJumpDriveCharge===p.player.classicJumpRange[1],120);
  const existing=new Set(p.objects.map(o=>o.id));
  p.act('helm',{type:'undock'});
  p.advance(3);
  p.jumpTowards({x:220,y:-135});
  assert.ok(distance(p.player,orion)>500);
  p.waitFor(()=>p.player.classicJumpDriveCharge>=p.player.classicJumpRange[1],120);
  p.act('helm',{type:'course',heading:0});
  p.waitFor(()=>Math.abs(normalizeHeading(p.player.heading+180)-180)<1,60);
  p.act('engineering',{type:'power',system:'impulse',value:145});
  p.act('weapons',{type:'shields',enabled:true});
  p.act('helm',{type:'throttle',value:-100});
  p.waitFor(()=>p.objects.some(o=>!existing.has(o.id)&&o.classicType==='WarpJammer'),160);
  const ambush=p.objects.filter(o=>!existing.has(o.id)&&o.kind==='ship'&&o.faction==='Exuari');
  const jammer=p.objects.find(o=>!existing.has(o.id)&&o.classicType==='WarpJammer');
  assert.equal(ambush.length,3);
  p.act('helm',{type:'throttle',value:100});
  p.act('helm',{type:'maneuver',boost:1});
  p.waitFor(()=>distance(p.player,jammer)>125,120,()=>p.endHail());
  p.act('helm',{type:'maneuver',boost:0});
  p.stop();
  p.jumpTowards(orion,16);
  p.progress('Evaded ambush and jumped past the enemy jammer');
  p.act('engineering',{type:'power',system:'impulse',value:115});
  p.dock(orion);
  p.waitFor(()=>p.player.classicWeaponStorageMax?.nuke>0,10);
  assert.ok(p.player.classicWeaponStorageMax.emp>0);
  // The stock mission calls setWeaponStorage before increasing its maximum.
  // The native API clips the requested quantity to the old (zero) capacity.
  assert.equal(p.player.classicWeaponStorage.nuke,0);
  assert.equal(p.player.classicWeaponStorage.emp,0);
  assert.ok(p.bridge.hail?.lines.some(line=>line.text.includes('refitted your nukes and EMPs')));
  p.endHail();
  assert.equal(e.state.outcome,null);
  p.progress('Returned both prisoners, restored nuclear and EMP storage capacity, and survived the ambush');
}


function captureFlag(p) {
  const {engine:e}=p;
  assert.equal(classicPlayerShips(e).length,0);
  assert.ok(p.scenario.spawnPlayer(e,{template:'Atlantis'}));
  p.advance();
  const [human,kraylor]=classicPlayerShips(e);
  assert.equal(human.faction,'Human Navy');
  assert.equal(kraylor.faction,'Kraylor');
  assert.ok(human.classicProperties.controlCode&&kraylor.classicProperties.controlCode);
  // Assign both authenticated crews after the scenario creates the password-
  // protected opposing fleet; the relay/host normally validates the codes.
  const opposingCrew=crew.map(seat=>({...seat,id:'enemy-'+seat.role,shipId:kraylor.id}));
  e.setClassicCrews([...crew.map(seat=>({...seat,shipId:human.id})),...opposingCrew]);
  assert.ok(opposingCrew.every(seat=>e.classicCrewShip(seat.id)===kraylor.id));
  const humanHide={x:-40,y:-25}, kraylorHide={x:40,y:-25};
  p.waitFor(()=>distance(human,humanHide)<2&&distance(kraylor,kraylorHide)<2,100,()=>{
    p.steer(humanHide,2,100,human);
    p.steer(kraylorHide,2,100,kraylor);
  });
  p.act('helm',{type:'throttle',value:0},human);
  p.act('helm',{type:'throttle',value:0},kraylor);
  p.custom('weapons','p1FlagButton');
  assert.ok(e.state.classicControls.some(control=>control.id==='p2FlagButton'&&control.entity===kraylor.id));
  p.act('weapons',{type:'classicCustom',id:'p2FlagButton'},kraylor);
  const guardPosition={x:60,y:35};
  p.waitFor(()=>distance(kraylor,guardPosition)<2,100,()=>p.steer(guardPosition,2,100,kraylor));
  p.act('helm',{type:'throttle',value:0},kraylor);
  const getFlag=()=>p.objects.find(o=>o.classicDescriptions?.full==='Kraylor Flag');
  p.waitFor(()=>Boolean(getFlag()),310);
  p.progress('Both independent crews deployed and concealed their flags; hunt began');
  let flag=getFlag();
  p.travel(flag,15,220);
  p.scan(flag,false);
  p.waitFor(()=>!e.getObject(flag.id),40,()=>p.steer(flag));
  assert.ok(e.state.classicControls.some(control=>control.entity===human.id&&control.id==='flag_badge'));
  p.progress('Human Navy captured the opposing flag');
  for(let elapsed=0;human.x>=0&&elapsed<800;elapsed++) {
    p.steer(kraylor);
    p.advance(.2);
  }
  assert.ok(human.x<0);
  assert.ok(classicSystem(human,'jumpdrive').health<100);
  p.stop();
  // Native removeCustom takes a single key; this stock mission passes the
  // station as the first argument on tag, leaving the old badge visible.
  flag=getFlag();
  assert.ok(flag&&distance(flag,kraylor)<15,'A tag dropped the captured flag');
  p.progress('Defending Kraylor crew tagged the intruder, damaging its jump drive and dropping the flag');
  const redRetreat={x:110,y:65};
  p.waitFor(()=>distance(kraylor,redRetreat)<2,120,()=>p.steer(redRetreat,2,100,kraylor));
  p.act('helm',{type:'throttle',value:0},kraylor);
  p.travel({x:-15,y:35},2,120);
  p.travel(flag,12,200);
  if(!['simple','full'].includes(classicScanState(flag,human.faction)))p.scan(flag,false);
  p.waitFor(()=>!e.getObject(flag.id),80,()=>p.steer(flag));
  assert.ok(e.state.classicControls.some(control=>control.entity===human.id&&control.id==='flag_badge'));
  p.waitFor(()=>Boolean(e.state.outcome),160,()=>p.steer({x:-15,y:35}));
  assert.equal(e.state.outcome.success,true);
  assert.equal(e.state.classicWinningFaction,'Human Navy');
  p.progress('Capture the Flag complete: recovered dropped flag and crossed into home territory');
}



function surrounded(p) {
  const {engine:e}=p;
  assert.equal(classicPlayerShips(e).length,0);
  assert.ok(p.scenario.spawnPlayer(e,{template:'Atlantis',x:-15,y:-8}));
  assert.ok(p.scenario.spawnPlayer(e,{template:'Atlantis',x:15,y:-8}));
  assert.ok(p.scenario.spawnPlayer(e,{template:'Atlantis',x:0,y:22}));
  p.advance();
  const ships=classicPlayerShips(e);
  assert.equal(ships.length,3);
  e.setClassicCrews(ships.flatMap((ship,index)=>crew.map(seat=>({...seat,id:`ship${index}-${seat.role}`,shipId:ship.id}))));
  const initialEnemies=p.objects.filter(o=>o.classicType==='CpuShip');
  assert.equal(initialEnemies.length,11);
  for(const ship of ships) {
    p.act('engineering',{type:'power',system:'reactor',value:150},ship);
    p.act('engineering',{type:'power',system:'beamweapons',value:150},ship);
    p.act('engineering',{type:'autoCoolant',enabled:true},ship);
    p.act('engineering',{type:'autoRepair',enabled:true},ship);
    p.act('weapons',{type:'shields',enabled:true},ship);
    for(let i=0;i<4;i++)p.act('weapons',{type:'loadTube',tube:i,ammo:'nuke'},ship);
  }
  p.waitFor(()=>Boolean(e.state.outcome),900,()=>{
    const living=initialEnemies.filter(o=>e.getObject(o.id));
    for(const ship of ships) {
      if(!e.getObject(ship.id)||ship.classicDestroyed||ship.hull<=0)continue;
      const target=living.sort((a,b)=>distance(a,ship)-distance(b,ship))[0];
      if(!target)continue;
      const range=distance(ship,target), bearingError=headingError(ship,target);
      if(classicRadarVisible(e,ship,target))p.act('weapons',{type:'target',id:target.id},ship);
      p.act('helm',{type:'course',heading:bearing(ship,target)},ship);
      const heavy=ship.classicWeaponTubes.some(t=>t.type==='nuke'&&['loaded','loading'].includes(t.state));
      // Keep distance when preparing the nuclear barrage; close for beams
      // after the salvo, while protecting all other crewed ships from blast.
      const throttle=bearingError>60?0:range> (heavy?30:11)?100:range<(heavy?23:5)?-100:0;
      p.act('helm',{type:'throttle',value:throttle},ship);
      for(let index=0;index<4;index++) {
        const tube=ship.classicWeaponTubes[index];
        if((tube.state??'empty')==='empty') {
          const ammo=['homing','hvli'].find(kind=>ship.classicWeaponStorage[kind]>0);
          if(ammo)p.act('weapons',{type:'loadTube',tube:index,ammo},ship);
        } else if(tube.state==='loaded'&&classicBridge(e,ship).target===target.id) {
          const safe=range>15&&ships.every(other=>distance(other,target)>15);
          if(tube.type==='nuke'&&range<45&&safe&&Number.isFinite(firingSolution(ship,tube,target)))
            p.act('weapons',{type:'fireTube',tube:index},ship);
          else if(tube.type==='nuke'&&range<12)p.act('weapons',{type:'unloadTube',tube:index},ship);
          else if(tube.type==='homing'&&range<40&&Number.isFinite(firingSolution(ship,tube,target)))
            p.act('weapons',{type:'fireTube',tube:index},ship);
          else if(tube.type==='hvli'&&range<7&&Math.abs(normalizeHeading(bearing(ship,target)-tubeBearing(ship,tube)+180)-180)<4)
            p.act('weapons',{type:'fireTube',tube:index},ship);
        }
      }
    }
    if(Math.floor(e.state.time)%90===0)p.progress(`${living.length} enemy vessels remaining`);
  });
  assert.equal(e.state.outcome.success,true);
  assert.equal(e.state.classicWinningFaction,'Human Navy');
  assert.ok(initialEnemies.every(o=>!e.getObject(o.id)));
  const survivors=classicPlayerShips(e);
  assert.ok(survivors.length>0&&survivors.length<ships.length);
  assert.ok(e.state.classicCrews.every(seat=>survivors.some(ship=>ship.id===seat.shipId)));
  p.progress('Surrounded complete: the surviving crewed ships eliminated the enemy fleet');
}


const scenarios={
  kessler:['scenario_79_kessler.lua',{},kessler],
  payload:['scenario_31_payload.lua',{Resistance:'Easy',FieldSize:'50000',WaveRandomNess:'0'},payload],
  beacon:['scenario_05_beacon.lua',{},beacon],
  'capture-flag':['scenario_60_captureFlag.lua',{Terrain:'Empty',Arena:'Small','Flag Scan':'Easy'},captureFlag],
  surrounded:['scenario_02_surrounded.lua',{},surrounded],
};
const selection=process.argv.slice(2);
for(const name of selection.length?selection:Object.keys(scenarios)) {
  assert.ok(Object.hasOwn(scenarios,name),`Unknown playthrough ${name}`);
  const [filename, settings, play]=scenarios[name];
  const game=new Playthrough(filename, settings);
  try {
    play(game);
    assert.deepEqual(game.engine.state.classicCallbackErrors??[],[]);
  } finally { game.dispose(); }
}
