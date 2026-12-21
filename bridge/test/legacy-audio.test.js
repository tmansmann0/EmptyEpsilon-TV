import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Engine} from '../server/engine.js';
import {createLegacyScenario} from '../legacy/index.js';
import {deltaFrom,expandDelta} from '../client/game-delta.js';
import {frameChanges,applyFrameChanges} from '../server/frame-delta.js';

const beep='audio/scenario/58/sa_58_beep.ogg';
const voice='audio/scenario/51/sa_51_Michael.fr.ogg';
const music='music/ambient/Please, answer me my friend.ogg';
const scenarioFor=source=>createLegacyScenario({filename:'scenario_audio.lua',source});

test('Lua preserves same-tick and repeated sound requests in display snapshots',t=>{
  const scenario=scenarioFor(`
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      playSoundFile("${beep}")
      playSoundFile("${beep}")
      playSoundFile(string.format("audio/scenario/51/sa_51_%s.ogg", "Michael.fr"))
      playSoundFile("${music}")
    end
    function update(delta)
      if delta>0 then playSoundFile("sfx/laser.wav") end
    end
  `);
  const engine=new Engine(scenario);
  t.after(()=>scenario.dispose(engine));
  const before={game:engine.snapshot(undefined,false,true)};
  assert.deepEqual(before.game.classicSoundCues,[beep,beep,voice,music].map((file,index)=>({id:index+1,file,at:0})));
  assert.deepEqual(before.game.classicSound,{file:music,at:0});

  engine.tick(.1);
  const after={game:engine.snapshot(undefined,false,true)};
  const newest={id:5,file:'sfx/laser.wav',at:engine.state.time};
  assert.deepEqual(after.game.classicSoundCues,[...before.game.classicSoundCues,newest]);
  assert.deepEqual(after.game.classicSound,{file:newest.file,at:newest.at});
  const delta=JSON.parse(deltaFrom(before,after,1,2,true));
  const received=expandDelta({revision:1,state:before},delta);
  assert.deepEqual(received.state.game.classicSoundCues,after.game.classicSoundCues);
});

test('Lua sound history is bounded and rejects unsafe paths',t=>{
  const scenario=scenarioFor(`
    function init()
      for i=1,80 do playSoundFile("${beep}") end
      playSoundFile("../sfx/laser.wav")
      playSoundFile("/sfx/laser.wav")
      playSoundFile("https://example.test/sound.ogg")
      playSoundFile("Nebula1.png")
      playSoundFile(string.rep("a",240)..".ogg")
    end
  `);
  const engine=new Engine(scenario);
  t.after(()=>scenario.dispose(engine));
  const cues=engine.state.classicSoundCues;
  assert.deepEqual(cues,Array.from({length:32},(_,index)=>({id:49+index,file:beep,at:0})));
  assert.deepEqual(engine.state.classicSound,{file:beep,at:0});
  assert.equal(engine.state.classicScriptError,undefined);
});

test('restoring Lua checkpoints does not replay writes or reuse cue IDs',t=>{
  const scenario=scenarioFor(`
    function init()
      PlayerSpaceship():setTemplate("Atlantis")
      for i=1,32 do playSoundFile("${beep}") end
    end
    function update(delta)
      if delta>0 then playSoundFile("${voice}") end
    end
  `);
  const engine=new Engine(scenario);
  const saved=structuredClone({state:engine.state,story:engine.story});
  const checkpoint=scenario.checkpoint(engine);
  const restored=new Engine(scenario,{restoring:true});
  Object.assign(restored,saved);
  scenario.restore(restored,checkpoint);
  t.after(()=>{scenario.dispose(engine);scenario.dispose(restored);});
  assert.deepEqual(restored.state.classicSoundCues,engine.state.classicSoundCues);

  const prior=structuredClone(engine.state);
  engine.tick(.1);
  restored.tick(.1);
  const newest={id:33,file:voice,at:.1};
  assert.deepEqual(restored.state.classicSoundCues,[...prior.classicSoundCues.slice(1),newest]);
  assert.deepEqual(restored.state.classicSoundCues,engine.state.classicSoundCues);
  const replay=applyFrameChanges(structuredClone(prior),frameChanges(prior,engine.state),true);
  assert.deepEqual(replay.classicSoundCues,engine.state.classicSoundCues);
});
