import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,readdirSync } from 'node:fs';
import { Engine } from '../server/engine.js';
import { createLegacyScenario } from '../legacy/index.js';
import { classicBridge, classicPlayerShips } from '../server/sim/classic-crews.js';
import { classicRadarVisible, classicScanState, classicVisibility } from '../server/sim/classic-science.js';
import { bearing, distance, normalizeHeading } from '../server/sim/rules.js';

const root=new URL('../../scripts/',import.meta.url);
const files=Object.fromEntries(readdirSync(root,{recursive:true})
  .map(String).filter(name=>name.endsWith('.lua')).map(name=>[name,readFileSync(new URL(name,root),'utf8')]));
function original(t,filename,settings={},crew=[]) {
  const scenario=createLegacyScenario({filename,source:files[filename],files,seed:17,settings});
  const engine=new Engine(scenario,{multiCrew:true,crew});
  t.after(()=>scenario.dispose(engine));
  return engine;
}
const act=(engine,shipId,action)=>{
  const result=engine.act('helm',action,{shipId});
  assert.equal(result.ok,true,result.error);
};

test('native opposing transports navigate the field and both dock at the Shangri-La station',t=>{
  const e=original(t,'scenario_81_pvp.lua');
  const factionShips=classicPlayerShips(e);
  assert.deepEqual(factionShips.map(ship=>ship.faction),['Human Navy','Kraylor']);
  const target=e.state.objects.find(ship=>ship.name==='Shangri-La');
  const transports=e.state.objects.filter(ship=>ship.classicTemplate==='Personnel Freighter 2');
  assert.equal(transports.length,2);
  e.tick(240);
  assert.equal(e.state.classicScriptError,undefined);
  assert.equal(e.state.outcome,null);
  assert.ok(transports.every(ship=>e.getObject(ship.id)===ship&&ship.docked===target.id));
  assert.ok(transports[0].x<target.x&&transports[1].x>target.x);
});

test('native Carrier and Fighters mission starts with two docked player fighters and permits independent launch',t=>{
  const e=original(t,'scenario_56_carrierTurret.lua',{Enemies:'Very Easy',Carrier:'Kiriya',Fighter1:'Striker',Fighter2:'MP52 Hornet'});
  const [carrier,fighter,wingman]=classicPlayerShips(e);
  assert.equal(carrier.classicTemplate,'Kiriya');
  e.tick(10);
  assert.equal(e.state.classicScriptError,undefined);
  assert.ok(fighter.internalDocked&&wingman.internalDocked);
  assert.equal(fighter.docked,carrier.id);
  assert.equal(wingman.docked,carrier.id);
  e.setClassicCrews([{id:'carrier-helm',role:'helm',shipId:carrier.id},{id:'fighter-helm',role:'helm',shipId:fighter.id}]);
  const launchX=fighter.x, launchY=fighter.y;
  act(e,fighter.id,{type:'undock'});
  act(e,fighter.id,{type:'throttle',value:100});
  e.tick(8);
  assert.equal(e.state.classicScriptError,undefined);
  assert.equal(fighter.internalDocked,false);
  assert.equal(fighter.docked,null);
  assert.ok(Math.hypot(fighter.x-launchX,fighter.y-launchY)>1);
  assert.equal(wingman.docked,carrier.id);
  const station={seatId:'fighter-helm'};
  assert.equal(e.act('helm',{type:'shields',enabled:true},station).ok,true);
  assert.equal(fighter.shieldsUp,true);
  assert.equal(e.selectClassicCrewRole('fighter-helm','helm','helms'),true);
  assert.equal(e.act('helm',{type:'shields',enabled:false},station).ok,false);
});

test('native empty space waits for host-created ships and admits late crews',t=>{
  const e=original(t,'scenario_10_empty.lua',{},[{id:'waiting',role:'helm',connected:true}]);
  assert.equal(classicPlayerShips(e).length,0);
  assert.equal(e.primaryClassicShip(),null);
  assert.equal(e.classicCrewShip('waiting'),null);
  const id=e.scenario.spawnPlayer(e,{template:'Atlantis',x:14,y:2});
  assert.ok(id);
  e.tick(.2);
  assert.equal(e.classicCrewShip('waiting'),id);
  assert.equal(e.primaryClassicShip().id,id);
  assert.equal(e.state.classicScriptError,undefined);
  assert.ok(e.state.classicScriptLog.some(line=>line.includes('Atlantis')));
  e.setClassicCrews([{id:'waiting',role:'helm',connected:true},{id:'late',role:'science',connected:true}]);
  assert.equal(e.classicCrewShip('late'),id);
});

test('native Capture the Flag locks the host-created opposing pair before automatic crew assignment',t=>{
  const e=original(t,'scenario_60_captureFlag.lua',{},[{id:'crew',role:'helm',connected:true}]);
  assert.equal(classicPlayerShips(e).length,0);
  assert.ok(e.scenario.spawnPlayer(e,{template:'Atlantis'}));
  e.tick(.2);
  const ships=classicPlayerShips(e);
  assert.equal(ships.length,2);
  assert.ok(ships.every(ship=>ship.classicProperties.controlCode));
  assert.equal(e.classicCrewShip('crew'),null);
});

test('native Training Cruiser can be completed through helm, engineering and weapons actions',t=>{
  const e=original(t,'scenario_20_training1.lua');
  const p=e.state.player;
  const command=(role,action)=>e.act(role,action,{shipId:p.id});
  command('engineering',{type:'power',system:'reactor',value:180});
  command('engineering',{type:'power',system:'beamweapons',value:150});
  command('engineering',{type:'autoCoolant',enabled:true});
  command('engineering',{type:'autoRepair',enabled:true});
  for(let time=0;time<2000&&!e.state.outcome;time++) {
    const opponents=e.state.objects.filter(o=>o.kind==='ship'&&o.faction==='Exuari'&&o.name!=='bonus');
    opponents.sort((a,b)=>distance(p,a)-distance(p,b));
    const target=opponents[0];
    if(target) {
      const range=distance(p,target), heading=bearing(p,target);
      const alignment=Math.abs(normalizeHeading(heading-p.heading+180)-180);
      if(classicVisibility(e,p)(target))command('weapons',{type:'target',id:target.id});
      command('helm',{type:'course',heading});
      command('helm',{type:'throttle',value:alignment>60?0:range>9?100:range<5?-50:0});
      const threatened=opponents.some(o=>distance(p,o)<20&&(o.classicBeamWeapons?.some(b=>b.range>10)||o.classicWeaponTubes?.length));
      command('weapons',{type:'shields',enabled:threatened&&p.energy>10});
      for(let index=0;index<2;index++) {
        const tube=p.classicWeaponTubes[index];
        if((tube.state??'empty')==='empty') {
          const ammo=(range>13?['homing','hvli']:['hvli','homing']).find(kind=>p.classicWeaponStorage[kind]>0);
          if(ammo)command('weapons',{type:'loadTube',tube:index,ammo});
        } else if(tube.state==='loaded' && range<(tube.type==='homing'?32:9) && alignment<(tube.type==='homing'?20:5)) {
          command('weapons',{type:'fireTube',tube:index});
        }
      }
    } else command('helm',{type:'throttle',value:0});
    e.tick(1);
  }
  assert.equal(e.state.outcome?.success,true);
  assert.equal(e.state.classicWinningFaction,'Human Navy');
  assert.equal(e.state.objects.filter(o=>o.kind==='ship'&&o.faction==='Exuari'&&o.name!=='bonus').length,0);
  assert.ok(p.hull>50);
});

test('native Kessler progresses to its second objective when debris is scanned, calibrated and collected by collision',t=>{
  const e=original(t,'scenario_79_kessler.lua');
  const p=e.state.player, bridge=classicBridge(e,p);
  e.state.classicFrequencies=true; // the original mission explicitly requires shield frequencies
  const command=(role,action)=>{
    const result=e.act(role,action,{shipId:p.id});
    assert.ok(result.ok,result.error);
  };
  command('engineering',{type:'power',system:'reactor',value:180});
  command('engineering',{type:'autoCoolant',enabled:true});
  for(let interaction=0;interaction<5;interaction++) {
    const debris=e.state.objects.filter(o=>o.classicType==='Artifact'&&/^\d+$/.test(o.name)&&classicRadarVisible(e,p,o))
      .sort((a,b)=>distance(p,a)-distance(p,b))[0];
    assert.ok(debris);
    command('helm',{type:'throttle',value:0});
    command('science',{type:'scan',id:debris.id});
    for(let stage=0;stage<8&&bridge.scan;stage++) {
      // Match the displayed modulation, just as the Science officer would.
      bridge.scan.secrets.forEach((value,index)=>command('science',{type:'scanTune',index,value}));
      e.tick(2.01);
    }
    assert.equal(classicScanState(debris,p.faction),'full');
    const frequency=Number(debris.classicDescriptions.full.match(/\d+/)?.[0]);
    assert.ok(Number.isFinite(frequency));
    command('weapons',{type:'frequency',system:'shield',value:(frequency-400)/20});
    e.tick(27);
    command('weapons',{type:'shields',enabled:true});
    for(let step=0;step<150&&e.getObject(debris.id)&&!e.state.outcome;step++) {
      const heading=bearing(p,debris);
      const alignment=Math.abs(normalizeHeading(heading-p.heading+180)-180);
      command('helm',{type:'course',heading});
      command('helm',{type:'throttle',value:alignment>40?0:100});
      e.tick(1);
    }
    assert.equal(e.getObject(debris.id),undefined);
  }
  command('helm',{type:'throttle',value:0});
  e.tick(1);
  assert.equal(e.state.classicScriptError,undefined);
  assert.ok(e.story.legacy.reputation['@Human Navy']>=30);
  assert.ok(e.state.objects.some(o=>o.name==='NC3'));
});
