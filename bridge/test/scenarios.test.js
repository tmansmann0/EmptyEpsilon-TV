import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import dawn from '../scenarios/dawn.js';
import tutorial from '../scenarios/tutorial.js';

function act(e, role, action) {
  const result = e.act(role, action);
  assert.equal(result.ok, true, `${role} ${JSON.stringify(action)}: ${result.error}`);
}

function until(e, predicate, limit = 180) {
  for (let elapsed = 0; elapsed < limit && !predicate(); elapsed += 0.5) e.tick(0.5);
  assert.ok(predicate(), `condition did not complete in ${limit}s at ${e.state.phase} (${e.state.time}s)`);
}

function navigate(e, id) {
  act(e, 'helm', { type: 'navigate', id });
  until(e, () => !e.state.player.destination);
  assert.ok(e.distance(id) < 10);
}

function scan(e, id) {
  if (e.getObject(id).scanned) return;
  act(e, 'science', { type: 'scan', id });
  until(e, () => e.getObject(id).scanned, 25);
}

function hail(e, id, reply) {
  if (e.state.hail?.id !== id) {
    if (e.distance(id) > 100) navigate(e, id);
    act(e, 'comms', { type: 'hail', id });
  }
  act(e, 'comms', { type: 'reply', id: reply });
}

function power(e, allocations) {
  const systems = e.state.player.systems;
  for (const [system, value] of Object.entries(allocations)) {
    if (systems[system].power > value) act(e, 'engineering', { type: 'power', system, value });
  }
  for (const [system, value] of Object.entries(allocations)) {
    if (systems[system].power < value) act(e, 'engineering', { type: 'power', system, value });
  }
}

function nextWindow(e) {
  const remaining = e.story.since + e.story.duration - e.state.time;
  e.tick(Math.max(0.3, remaining + 0.3));
}

function tune(e, id, signed = false) {
  assert.equal(e.story.act, 'collector');
  act(e, 'captain', { type: 'choose', id: 'tune' });
  if (id !== 'east') hail(e, 'lantern', 'authorize');
  else hail(e, 'lantern', signed ? 'signed-key' : 'anonymous-key');
  power(e, { engines: 70, weapons: 100, sensors: 125, shields: 105 });
  navigate(e, id);
  scan(e, id);
  if (id === 'east' && !signed) {
    hail(e, 'hearthline', 'blind-attest');
    until(e, () => e.story.permissions.includes(id), 34);
    assert.equal(e.story.identityExposed, false);
  }
  act(e, 'weapons', { type: 'shields', enabled: true });
  act(e, 'weapons', { type: 'target', id });
  act(e, 'weapons', { type: 'fire', weapon: 'beam' });
  until(e, () => e.story.inverted, 140);
  power(e, { engines: 65, weapons: 85, sensors: 105, shields: 145 });
  if (id === 'north') {
    assert.ok(e.getObject('grounding'));
    navigate(e, 'grounding');
    scan(e, 'grounding');
  }
  until(e, () => e.story.tuned.includes(id), 130);
  assert.equal(e.getObject(id).relation, 'ally');
  assert.ok(e.getObject(id).hull > 24);
  nextWindow(e);
}

function escort(e, leg) {
  assert.equal(e.story.act, 'escort');
  assert.equal(e.story.leg, leg);
  hail(e, 'hearthline', 'escort-clear');
  const allocations = [
    { shields: 120, engines: 100, sensors: 100, weapons: 80 },
    { shields: 100, engines: 120, sensors: 100, weapons: 80 },
    { shields: 100, engines: 100, sensors: 120, weapons: 80 },
  ];
  power(e, allocations[leg]);
  navigate(e, 'corridor');
  scan(e, 'corridor');
  act(e, 'weapons', { type: 'shields', enabled: true });
  navigate(e, 'hearthline');
  until(e, () => {
    if (leg === 1 && e.getObject('escort-1') && e.distance('escort-1') <= 20 && e.state.player.beamCooldown <= 0.01) {
      act(e, 'weapons', { type: 'target', id: 'escort-1' });
      act(e, 'weapons', { type: 'fire', weapon: 'beam' });
    }
    if (leg === 2 && e.story.reefShifted && !e.getObject('corridor').scanned && !e.state.scan && e.distance('corridor') <= 35) {
      act(e, 'science', { type: 'scan', id: 'corridor' });
    }
    if (e.distance('hearthline') > 17 && !e.state.player.destination) {
      act(e, 'helm', { type: 'navigate', id: 'hearthline' });
    }
    return e.story.escaped.includes(leg);
  }, 178);
  nextWindow(e);
}

test('deterministic tutorial teaches six stations and finishes without AI', () => {
  for (const capability of ['text', 'gm', 'ships', 'voice', 'duplex']) assert.equal(tutorial.ai[capability], false);
  const e = new Engine(tutorial);
  act(e, 'captain', { type: 'alert', level: 'yellow' });
  act(e, 'captain', { type: 'view', view: 'tactical' });
  act(e, 'comms', { type: 'hail', id: 'academy' });
  act(e, 'comms', { type: 'screen', enabled: true });
  act(e, 'comms', { type: 'reply', id: 'ack' });
  e.tick(0.5);
  assert.equal(e.story.lesson, 'helm');
  act(e, 'helm', { type: 'course', heading: 45 });
  act(e, 'helm', { type: 'throttle', value: 25 });
  act(e, 'helm', { type: 'warp', enabled: true });
  navigate(e, 'survey');
  assert.equal(e.story.lesson, 'survey');
  power(e, { engines: 100, weapons: 70, sensors: 130, shields: 100 });
  act(e, 'engineering', { type: 'repair', system: 'sensors' });
  scan(e, 'survey');
  until(e, () => e.story.lesson === 'weapons', 15);
  act(e, 'captain', { type: 'alert', level: 'red' });
  act(e, 'weapons', { type: 'shields', enabled: true });
  act(e, 'weapons', { type: 'target', id: 'drone' });
  act(e, 'weapons', { type: 'fire', weapon: 'beam' });
  act(e, 'weapons', { type: 'target', id: 'target' });
  act(e, 'weapons', { type: 'fire', weapon: 'torpedo' });
  e.tick(1.5);
  assert.equal(e.story.lesson, 'integrated');
  power(e, { engines: 100, weapons: 100, sensors: 100, shields: 100 });
  navigate(e, 'survey');
  scan(e, 'survey');
  act(e, 'comms', { type: 'reply', id: 'ack' });
  e.tick(0.5);
  assert.equal(e.story.lesson, 'ready');
  act(e, 'captain', { type: 'choose', id: 'certify' });
  assert.equal(e.state.outcome.title, 'Bridge crew certified');
  assert.equal(e.state.outcome.success, true);
});

test('Dawn can reach a negotiated shared-tide ending using real role actions', () => {
  const e = new Engine(dawn);
  assert.equal(e.state.hail.id, 'hearthline');
  assert.equal(e.state.hail.onScreen, false);
  assert.equal(e.state.hail.ringing, true);
  assert.equal(e.snapshot().hail.portrait, undefined);
  assert.deepEqual(e.snapshot().hail.options, []);
  act(e, 'comms', { type: 'screen', enabled: true });
  assert.equal(e.state.hail.onScreen, true);
  assert.equal(e.state.hail.ringing, false);
  assert.match(e.snapshot().hail.portrait, /sela/);
  act(e, 'captain', { type: 'choose', id: 'protect' });
  hail(e, 'hearthline', 'casualties');
  navigate(e, 'veyra');
  scan(e, 'veyra');
  nextWindow(e);
  assert.equal(e.story.act, 'investigation');
  hail(e, 'lantern', 'protect-nera');
  hail(e, 'lantern', 'nera-records');
  for (const id of ['west', 'north', 'east']) {
    navigate(e, id);
    scan(e, id);
  }
  nextWindow(e);
  for (const id of ['west', 'north', 'east']) tune(e, id);
  for (let leg = 0; leg < 3; leg++) escort(e, leg);
  assert.equal(e.story.act, 'hearing');
  act(e, 'captain', { type: 'choose', id: 'protected' });
  hail(e, 'crown', 'shared-water');
  nextWindow(e);
  assert.equal(e.story.act, 'finale');
  hail(e, 'crown', 'shared-water');
  power(e, { engines: 70, weapons: 100, shields: 105, sensors: 125 });
  navigate(e, 'lantern');
  until(e, () => e.story.finalHold >= 100, 155);
  nextWindow(e);
  assert.equal(e.state.outcome?.title, 'A tide held in trust');
  assert.equal(e.state.outcome.success, true);
  assert.match(e.state.outcome.text, /600\/600 ferry passengers/);
  assert.ok(e.state.time >= 45 * 60 && e.state.time < 60 * 60);
});

test('Dawn time windows advance through missed objectives to a concrete failure', () => {
  const e = new Engine(dawn);
  act(e, 'weapons', { type: 'shields', enabled: true });
  e.tick(46 * 60);
  assert.equal(e.state.outcome.title, 'The tide closes');
  assert.equal(e.state.outcome.success, false);
  assert.ok(e.story.tuned.length === 0 && e.story.escaped.length === 0);
  assert.ok(e.state.time >= 45 * 60 && e.state.time < 46 * 60);
});

test('Dawn can stop the blockade by disabling collector hulls and enforcing a surrender', () => {
  const e = new Engine(dawn);
  nextWindow(e);
  nextWindow(e);
  for (const id of ['west', 'north', 'east']) {
    act(e, 'captain', { type: 'choose', id: 'isolate' });
    navigate(e, id);
    act(e, 'weapons', { type: 'shields', enabled: true });
    act(e, 'weapons', { type: 'target', id });
    for (let shot = 0; shot < 4; shot++) {
      act(e, 'weapons', { type: 'fire', weapon: 'beam' });
      e.tick(2);
    }
    assert.ok(e.story.isolated.includes(id));
    nextWindow(e);
  }
  for (let leg = 0; leg < 3; leg++) nextWindow(e);
  act(e, 'captain', { type: 'choose', id: 'force' });
  nextWindow(e);
  assert.equal(e.story.act, 'finale');
  const crown = e.getObject('crown');
  navigate(e, 'crown');
  act(e, 'weapons', { type: 'target', id: 'crown' });
  while (crown.hull > 24) {
    act(e, 'weapons', { type: 'fire', weapon: 'beam' });
    e.tick(2);
  }
  assert.equal(crown.relation, 'neutral');
  nextWindow(e);
  assert.equal(e.state.outcome.title, 'The blockade is broken');
  assert.equal(e.state.outcome.success, true);
});

test('Dawn signed emergency key exposes Tal and supports the public-evidence resolution', () => {
  const e = new Engine(dawn);
  act(e, 'captain', { type: 'choose', id: 'negotiate' });
  act(e, 'weapons', { type: 'shields', enabled: true });
  nextWindow(e);
  hail(e, 'lantern', 'protect-nera');
  for (const id of ['west', 'north', 'east']) {
    navigate(e, id);
    scan(e, id);
  }
  nextWindow(e);
  tune(e, 'west');
  tune(e, 'north');
  tune(e, 'east', true);
  assert.equal(e.story.identityExposed, true);
  for (let leg = 0; leg < 3; leg++) nextWindow(e);
  act(e, 'captain', { type: 'choose', id: 'public' });
  nextWindow(e);
  hail(e, 'crown', 'show-records');
  power(e, { engines: 70, weapons: 100, shields: 105, sensors: 125 });
  navigate(e, 'lantern');
  until(e, () => e.story.finalHold >= 100, 160);
  nextWindow(e);
  assert.equal(e.state.outcome.title, 'A dawn belonging to both');
  assert.match(e.state.outcome.text, /cannot return to her clan/);
});

test('Dawn evacuation bargain buys ferry passage while conceding the city', () => {
  const e = new Engine(dawn);
  act(e, 'captain', { type: 'choose', id: 'protect' });
  act(e, 'weapons', { type: 'shields', enabled: true });
  nextWindow(e);
  nextWindow(e);
  for (let index = 0; index < 3; index++) nextWindow(e);
  for (let leg = 0; leg < 3; leg++) escort(e, leg);
  act(e, 'captain', { type: 'choose', id: 'bargain' });
  nextWindow(e);
  hail(e, 'crown', 'offer-bargain');
  power(e, { engines: 70, weapons: 100, shields: 105, sensors: 125 });
  navigate(e, 'hearthline');
  until(e, () => e.story.finalHold >= 100, 165);
  nextWindow(e);
  assert.equal(e.state.outcome.title, 'The price of passage');
  assert.equal(e.state.outcome.success, false);
  assert.match(e.state.outcome.text, /abandon Veyra/);
});
