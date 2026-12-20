import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import dawn from '../scenarios/dawn.js';

function crew() {
  const e = new Engine(dawn);
  const roles = new Set();
  const threatSeen = new Map();
  const defended = new Set();

  function act(role, action) {
    const result = e.act(role, action);
    assert.ok(result.ok, `${e.state.phase} at ${e.state.time.toFixed(1)}s: ${role} ${JSON.stringify(action)}: ${result.error}`);
    roles.add(role);
  }

  function wait(seconds, beforeTick) {
    for (let elapsed = 0; elapsed < seconds && !e.state.outcome; elapsed += 0.5) {
      beforeTick?.();
      e.tick(Math.min(0.5, seconds - elapsed));
    }
  }

  function until(predicate, limit, beforeTick) {
    for (let elapsed = 0; elapsed < limit && !predicate() && !e.state.outcome; elapsed += 0.5) {
      wait(0.5, beforeTick);
    }
    assert.ok(predicate(), `At ${e.state.time.toFixed(1)}s during ${e.state.phase}: ${e.state.objective}`);
  }

  function power(allocations) {
    for (const increase of [false, true]) {
      for (const [system, value] of Object.entries(allocations)) {
        const old = e.state.player.systems[system].power;
        if (increase ? old < value : old > value) act('engineering', { type: 'power', system, value });
      }
    }
  }

  function navigate(id) {
    act('helm', { type: 'navigate', id });
    until(() => !e.state.player.destination, 150);
  }

  function scan(id) {
    assert.equal(e.getObject(id).scanned, false);
    act('science', { type: 'scan', id });
    wait(1.5);
    if (e.state.scan) act('science', { type: 'tune', value: e.state.scan.band });
    until(() => e.getObject(id).scanned, 25);
  }

  function hail(id, ...replies) {
    if (e.distance(id) > 100) navigate(id);
    act('comms', { type: 'hail', id });
    act('comms', { type: 'screen', enabled: true });
    for (const reply of replies) {
      wait(2);
      act('comms', { type: 'reply', id: reply });
    }
  }

  function defend() {
    const player = e.state.player;
    for (const drone of e.state.objects.filter(o => o.kind === 'ship' && o.relation === 'hostile')) {
      if (!threatSeen.has(drone.id)) threatSeen.set(drone.id, e.state.time);
      if (e.state.time - threatSeen.get(drone.id) < 6) continue;
      let weapon;
      if (player.energy > 24 && e.distance(drone.id) <= 20 && player.beamCooldown < 0.001) weapon = 'beam';
      else if (player.energy > 30 && e.distance(drone.id) <= 55 && player.torpedoCooldown < 0.001 && drone.shields > 15 && player.torpedoes > 0) weapon = 'torpedo';
      if (!weapon) continue;
      if (e.state.target !== drone.id) act('weapons', { type: 'target', id: drone.id });
      act('weapons', { type: 'fire', weapon });
      defended.add(drone.id);
      return;
    }
  }

  function nextWindow() {
    const phase = e.state.phase;
    until(() => e.state.phase !== phase || Boolean(e.state.outcome), e.story.duration + 1, defend);
  }

  return { e, act, wait, until, power, navigate, scan, hail, defend, nextWindow, roles, defended };
}

test('Dawn supports a coordinated six-station crew with reaction delays, active defense and the rescue decoy', () => {
  const { e, act, wait, until, power, navigate, scan, hail, defend, nextWindow, roles, defended } = crew();

  wait(16);
  act('captain', { type: 'alert', level: 'yellow' });
  act('captain', { type: 'view', view: 'tactical' });
  act('captain', { type: 'choose', id: 'protect' });
  act('weapons', { type: 'shields', enabled: true });
  hail('hearthline', 'casualties', 'diplomacy-topics', 'diplomacy-sela-child');
  navigate('veyra');
  scan('veyra');
  navigate('hearthline');
  scan('hearthline');
  hail('crown', 'osari-claim', 'diplomacy-topics', 'diplomacy-relief-code');
  nextWindow();

  assert.equal(e.story.act, 'investigation');
  wait(10);
  hail('lantern', 'nera-records', 'protect-nera');
  navigate('lantern');
  scan('lantern');
  hail('lantern', 'diplomacy-validate', 'diplomacy-nera-child');
  assert.equal(e.story.diplomacy.decoyCalibrated, true);
  for (const id of ['east', 'north', 'west']) {
    navigate(id);
    wait(4);
    scan(id);
  }
  hail('crown', 'diplomacy-topics', 'diplomacy-plate');
  nextWindow();

  for (const id of ['west', 'north', 'east']) {
    assert.equal(e.story.act, 'collector');
    wait(12);
    act('captain', { type: 'choose', id: 'tune' });
    power({ engines: 70, weapons: 100, sensors: 125, shields: 105 });
    hail('lantern', id === 'east' ? 'anonymous-key' : 'authorize');
    navigate(id);
    wait(7);
    scan(id);
    if (id === 'east') {
      hail('hearthline', 'blind-attest');
      wait(5);
    }
    // Weapons carries out the clamp operation while Comms is still attesting Last Rain.
    wait(4);
    act('weapons', { type: 'target', id });
    act('weapons', { type: 'fire', weapon: 'beam' });
    until(() => e.story.inverted, 160, defend);
    wait(8, defend);
    power({ engines: 65, weapons: 85, sensors: 105, shields: 145 });
    if (id === 'north') {
      navigate('grounding');
      wait(6, defend);
      scan('grounding');
    }
    until(() => e.story.tuned.includes(id), 130, defend);
    assert.equal(e.getObject(id).relation, 'ally');
    power({ engines: 100, weapons: 100, sensors: 100, shields: 100 });
    if (id === 'east') navigate('hearthline');
    nextWindow();
  }

  assert.deepEqual(e.story.tuned, ['west', 'north', 'east']);
  assert.equal(e.story.identityExposed, false);
  const allocations = [
    { engines: 100, weapons: 80, sensors: 100, shields: 120 },
    { engines: 120, weapons: 80, sensors: 100, shields: 100 },
    { engines: 100, weapons: 80, sensors: 120, shields: 100 },
  ];
  for (let leg = 0; leg < 3; leg++) {
    assert.equal(e.story.act, 'escort');
    assert.equal(e.story.leg, leg);
    wait(10);
    power(allocations[leg]);
    hail('hearthline', 'escort-clear');
    if (leg === 0) hail('hearthline', 'diplomacy-decoy', 'diplomacy-deploy');

    // The ferry can stay in the shield shadow while Comms relays a probe for Science.
    const beacon = e.getObject('corridor');
    act('comms', { type: 'probe', x: beacon.x, y: beacon.y });
    scan('corridor');
    if (e.distance('hearthline') > 12) navigate('hearthline');
    let lastOrder = -Infinity;
    function escort() {
      defend();
      if (e.distance('hearthline') > 18 && !e.state.player.destination && e.state.time - lastOrder > 5) {
        act('helm', { type: 'navigate', id: 'hearthline' });
        lastOrder = e.state.time;
      }
      if (leg === 2 && e.story.reefShifted && !beacon.scanned && !e.state.scan) {
        const probeInRange = e.state.probes.some(p => Math.hypot(p.x - beacon.x, p.y - beacon.y) < 35);
        if (probeInRange || e.distance('corridor') <= 35) act('science', { type: 'scan', id: 'corridor' });
      }
      if (e.state.scan?.id === 'corridor' && e.state.player.sensorBand !== e.state.scan.band) {
        act('science', { type: 'tune', value: e.state.scan.band });
      }
    }
    until(() => e.story.escaped.includes(leg), e.story.since + e.story.duration - e.state.time - 2, escort);
    nextWindow();
  }

  assert.deepEqual(e.story.escaped, [0, 1, 2]);
  assert.equal(e.story.diplomacy.hunterDiverted, true);
  assert.ok(defended.has('escort-1'));
  assert.ok(e.story.reefShifted);
  assert.equal(e.story.act, 'hearing');
  wait(10);
  hail('crown', 'shared-water');
  act('captain', { type: 'choose', id: 'protected' });
  hail('lantern', 'diplomacy-topics', 'diplomacy-sash');
  nextWindow();

  assert.equal(e.story.act, 'finale');
  wait(16);
  hail('crown', 'shared-water');
  power({ engines: 70, weapons: 100, sensors: 125, shields: 105 });
  navigate('lantern');
  until(() => e.story.finalHold >= 100, e.story.since + e.story.duration - e.state.time - 2, defend);
  nextWindow();
  assert.deepEqual(roles, new Set(['captain', 'helm', 'engineering', 'weapons', 'science', 'comms']));
  assert.ok(e.state.time >= 45 * 60 && e.state.time < 46 * 60);
  assert.equal(e.state.outcome.title, 'A tide held in trust');
  assert.equal(e.state.outcome.success, true);
  assert.match(e.state.outcome.text, /Tal’s name stays sealed/);
  assert.match(e.state.outcome.text, /600\/600 ferry passengers/);
  assert.match(e.state.outcome.text, /draw the hunter away/);
});

test('Dawn lets an active but uncoordinated crew miss the tide, despite saving some passengers', () => {
  const { e, act, wait, until, power, navigate, scan, hail, defend, nextWindow } = crew();
  act('captain', { type: 'choose', id: 'protect' });
  act('weapons', { type: 'shields', enabled: true });
  hail('hearthline', 'casualties');
  nextWindow();

  // The survey is incomplete. High Reed's evidence will matter at the hearing.
  hail('lantern', 'protect-nera');
  navigate('west');
  scan('west');
  nextWindow();

  act('captain', { type: 'choose', id: 'tune' });
  hail('lantern', 'authorize');
  power({ engines: 70, weapons: 100, sensors: 125, shields: 105 });
  scan('west');
  act('weapons', { type: 'target', id: 'west' });
  act('weapons', { type: 'fire', weapon: 'beam' });
  until(() => e.story.inverted, 160, defend);
  // The crew mistakes the initial power settings for the requirements after inversion.
  nextWindow();
  assert.equal(e.story.tuned.includes('west'), false);

  act('captain', { type: 'choose', id: 'isolate' });
  power({ engines: 100, weapons: 100, sensors: 100, shields: 100 });
  navigate('north');
  act('weapons', { type: 'target', id: 'north' });
  for (let shot = 0; shot < 8 && !e.story.isolated.includes('north'); shot++) {
    act('weapons', { type: 'fire', weapon: 'beam' });
    wait(2);
  }
  assert.ok(e.story.isolated.includes('north'));
  nextWindow();

  act('captain', { type: 'choose', id: 'tune' });
  hail('lantern', 'anonymous-key');
  navigate('east');
  scan('east');
  hail('hearthline', 'blind-attest');
  assert.match(e.state.hail.lines.at(-1).text, /three independent regulator readings/);
  wait(35, defend);
  assert.equal(e.story.permissions.includes('east'), false);
  // The captain preserves the witness's anonymity, but the missed reading costs the service window.
  navigate('hearthline');
  nextWindow();

  assert.deepEqual(e.story.tuned, []);
  assert.deepEqual(e.story.isolated, ['north']);
  power({ engines: 100, weapons: 80, sensors: 100, shields: 120 });
  hail('hearthline', 'escort-clear');
  const beacon = e.getObject('corridor');
  act('comms', { type: 'probe', x: beacon.x, y: beacon.y });
  scan('corridor');
  until(() => e.story.escaped.includes(0), 180, () => {
    defend();
    if (e.distance('hearthline') > 18 && !e.state.player.destination) act('helm', { type: 'navigate', id: 'hearthline' });
  });
  nextWindow();
  nextWindow();
  nextWindow();

  act('captain', { type: 'choose', id: 'protected' });
  hail('crown', 'shared-water');
  nextWindow();
  hail('crown', 'shared-water');
  assert.equal(e.story.authorized, false);
  nextWindow();
  assert.equal(e.state.outcome.title, 'The tide closes');
  assert.equal(e.state.outcome.success, false);
  assert.match(e.state.outcome.text, /1\/3 siphons stopped/);
  assert.match(e.state.outcome.text, /200\/600 ferry passengers/);
  assert.ok(e.state.time >= 45 * 60 && e.state.time < 46 * 60);
});
