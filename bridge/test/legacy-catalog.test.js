import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Engine } from '../server/engine.js';
import { createLegacyScenario } from '../legacy/index.js';
import { MissionLibrary, correctedSource } from '../legacy/library.js';
import { classicMissions } from '../client/classic-missions.js';
import { corrections } from '../legacy/stock-corrections.js';

const root=new URL('../../scripts/',import.meta.url);
const files=Object.fromEntries(readdirSync(root,{recursive:true})
  .map(name=>String(name).replaceAll('\\','/'))
  .filter(name=>name.endsWith('.lua'))
  .map(name=>[name,readFileSync(new URL(name,root),'utf8')]));

test('all 40 bundled editions initialize and advance without a Lua script error',t=>{
  const library=new MissionLibrary({read:file=>files[file],helpers:Object.fromEntries(Object.entries(files).filter(([key])=>!key.startsWith('scenario_')))});
  const missions=Object.keys(files).filter(filename=>filename.startsWith('scenario_')).sort();
  assert.equal(missions.length,40);
  const failures=[];
  for(const filename of missions) {
    let scenario,engine;
    try {
      scenario=library.build(classicMissions.find(m=>m.filename===filename).id,{seed:130});
      engine=new Engine(scenario);
      for(let i=0;i<50&&!engine.state.outcome;i++)engine.tick(.2);
      for(const warning of engine.state.classicCallbackErrors??[])t.diagnostic(filename+' '+warning.event+' at '+warning.time+'s: '+warning.message);
      const logged=engine.state.classicScriptLog?.find(line=>/attempt to|stack traceback|script error|instruction limit|memory limit|invalid argument/i.test(line));
      if(engine.state.classicScriptError||logged)failures.push(filename+' '+(engine.state.classicScriptError??logged));
    } catch(error) {
      failures.push(filename+' '+error.message);
    } finally {
      if(engine)scenario.dispose(engine);
    }
  }
  assert.deepEqual(failures,[]);
});

test('raw Iris reports the upstream faction error, while only bundled corrections are selectable',()=>{
  const filename='scenario_24_iris.lua';
  const library=new MissionLibrary({read:file=>files[file]});
  const mission=classicMissions.find(m=>m.filename===filename);
  assert.equal(library.corrected(mission.id),true);
  library.configure(mission.id,'corrected',0);
  const raw=library.build(mission.id,{seed:52387});
  assert.equal(raw.legacySource,files[filename]);
  assert.throws(()=>new Engine(createLegacyScenario({filename,source:files[filename],files,seed:52387})),
    /scenario_24_iris.lua:1364: attempt to index a nil value/);
  const unchanged=library.add({id:'private',scripts:[{name:filename,source:files[filename]}]});
  assert.equal(library.corrected(unchanged),undefined);
  assert.throws(()=>library.configure(unchanged,'corrected',1),/Invalid host rule/);
  assert.equal(library.build(unchanged,{corrected:true}).legacySource,files[filename]);
  for (const [name,original] of Object.entries(files).filter(([n])=>n.startsWith('scenario_'))) {
    const patched=correctedSource(name,original);
    if(Object.hasOwn(corrections,name)) {
      assert.notEqual(original,patched);
      assert.throws(()=>correctedSource(name,'-- modified upstream\n'+original),/Correction no longer matches/);
    } else assert.equal(original,patched);
  }
});
