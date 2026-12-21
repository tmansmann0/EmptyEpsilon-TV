import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import { createLegacyScenario } from '../legacy/index.js';

function world(t,source) {
  const scenario=createLegacyScenario({filename:'scenario_raw_flight_test.lua',source,seed:13});
  const engine=new Engine(scenario,{multiCrew:true});
  t.after(()=>scenario.dispose(engine));
  return engine;
}

test('native raw ECS physics exposes and advances two-dimensional velocity and angular velocity',t=>{
  const e=world(t,`
    function init()
      moving=createEntity()
      moving.components={
        callsign={callsign="Moving"},
        transform={position={0,0},rotation=0},
        physics={type="dynamic", size=50, velocity={100,-50}, angular_velocity=20},
      }
    end
    function update(delta)
      if delta>0 then
        local x,y=moving:getVelocity()
        assert(math.abs(x-100)<.01 and math.abs(y+50)<.01)
        assert(math.abs(moving:getAngularVelocity()-20)<.01)
      end
    end
  `);
  e.tick(2);
  const moving=e.state.objects.find(o=>o.name==='Moving');
  assert.ok(moving);
  assert.ok(Math.abs(moving.x-2)<.001);
  assert.ok(Math.abs(moving.y-1)<.001);
  assert.ok(Math.abs(moving.heading-130)<.001);
  assert.equal(e.state.classicScriptError,undefined);
});

test('raw ECS flight and homing deliver a configured contact explosion to a real ship',t=>{
  const e=world(t,`
    function init()
      victim=CpuShip():setTemplate("Personnel Freighter 1"):setCallSign("Victim"):setPosition(1000,-400):setShieldsMax(0):setHullMax(100):setHull(100):orderIdle()
      missile=createEntity()
      missile.components={
        callsign={callsign="Raw missile"},
        transform={position={0,0},rotation=0},
        physics={type="sensor",size=20},
        hull={max=1,current=1},
        missile_flight={speed=1000,timeout=5},
        missile_homing={target=victim,target_angle=0,range=5000,turn_rate=90},
        explode_on_touch={damage_at_center=25,damage_at_edge=25,blast_range=100,damage_type="kinetic"}
      }
    end
  `);
  const victim=e.state.objects.find(o=>o.name==='Victim');
  assert.ok(victim);
  e.tick(4);
  assert.equal(e.state.classicScriptError,undefined);
  assert.equal(e.state.objects.some(o=>o.name==='Raw missile'),false);
  assert.equal(victim.hull,75);
  assert.ok(e.state.events.some(event=>event.type==='impact'&&event.to.id===victim.id));
});

test('raw ECS delayed contact explosives arm, wait, and can be removed before contact',t=>{
  const e=world(t,`
    function init()
      victim=CpuShip():setTemplate("Personnel Freighter 1"):setCallSign("Victim"):setPosition(1000,0):setShieldsMax(0):setHullMax(100):setHull(100):orderIdle()
      mine=createEntity()
      mine.components={
        callsign={callsign="Delayed"},
        transform={position={1000,0},rotation=0},
        physics={type="sensor",size=200},
        delayed_explode_on_touch={damage_at_center=30,damage_at_edge=30,blast_range=300,delay=.6,trigger_holdoff_delay=.5}
      }
      inert=createEntity()
      inert.components={
        callsign={callsign="Inert"},
        transform={position={1000,0},rotation=0},
        physics={type="sensor",size=200},
        explode_on_touch={damage_at_center=90,damage_at_edge=90,blast_range=300}
      }
      inert.components.explode_on_touch=nil
    end
  `);
  const victim=e.state.objects.find(o=>o.name==='Victim');
  e.tick(.4);
  assert.equal(victim.hull,100);
  assert.equal(e.state.objects.some(o=>o.name==='Delayed'),true);
  e.tick(.4);
  assert.equal(victim.hull,100);
  e.tick(.6);
  assert.equal(victim.hull,70);
  assert.equal(e.state.objects.some(o=>o.name==='Delayed'),false);
  assert.equal(e.state.objects.some(o=>o.name==='Inert'),true);
});
