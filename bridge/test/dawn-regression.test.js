import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import dawn from '../scenarios/dawn.js';

function act(e, role, action) {
  const result = e.act(role, action);
  assert.equal(result.ok, true, `${role} ${action.type} failed: ${result.error}`);
}

function until(e, predicate, limit = 180) {
  for (let elapsed = 0; elapsed < limit && !predicate(); elapsed += 0.5) e.tick(0.5);
  assert.ok(predicate(), `Condition did not finish within ${limit}s during ${e.state.phase}`);
}

function nextWindow(e) {
  e.tick(Math.max(0.3, e.story.since + e.story.duration - e.state.time + 0.3));
}

function navigate(e, id) {
  act(e, 'helm', { type: 'navigate', id });
  until(e, () => !e.state.player.destination);
  assert.ok(e.distance(id) < 10);
}

function scan(e, id) {
  act(e, 'science', { type: 'scan', id });
  until(e, () => e.getObject(id).scanned, 30);
}

function hail(e, id, reply) {
  if (e.state.hail?.id !== id) {
    if (e.distance(id) > 100) navigate(e, id);
    act(e, 'comms', { type: 'hail', id });
  }
  if (reply) act(e, 'comms', { type: 'reply', id: reply });
}

function power(e, allocations) {
  for (const increasing of [false, true]) {
    for (const [system, value] of Object.entries(allocations)) {
      const current = e.state.player.systems[system].power;
      if (increasing ? current < value : current > value)
        act(e, 'engineering', { type: 'power', system, value });
    }
  }
}

function survey(e) {
  act(e, 'weapons', { type: 'shields', enabled: true });
  nextWindow(e);
  hail(e, 'lantern', 'protect-nera');
  for (const id of ['west', 'north', 'east']) {
    navigate(e, id);
    scan(e, id);
  }
  nextWindow(e);
}

function tuneToInversion(e, id) {
  act(e, 'captain', { type: 'choose', id: 'tune' });
  hail(e, 'lantern', 'authorize');
  power(e, { engines: 70, weapons: 100, sensors: 125, shields: 105 });
  navigate(e, id);
  scan(e, id);
  act(e, 'weapons', { type: 'target', id });
  act(e, 'weapons', { type: 'fire', weapon: 'beam' });
  until(e, () => e.story.inverted, 140);
}

function tune(e, id) {
  tuneToInversion(e, id);
  power(e, { engines: 65, weapons: 85, sensors: 105, shields: 145 });
  if (id === 'north') {
    navigate(e, 'grounding');
    scan(e, 'grounding');
  }
  until(e, () => e.story.tuned.includes(id), 130);
  assert.deepEqual(e.state.choices, []);
  nextWindow(e);
}

function beamUntil(e, id, predicate) {
  navigate(e, id);
  act(e, 'weapons', { type: 'target', id });
  for (let attempt = 0; attempt < 35 && !predicate(); attempt++) {
    until(e, () => e.state.player.beamCooldown <= 0.001, 6);
    act(e, 'weapons', { type: 'fire', weapon: 'beam' });
    e.tick(0.5);
  }
  assert.ok(predicate());
}

test('Dawn exposes independent evidence through scan data; an early isolated collector stays resolved and can contribute to the partial outcome', () => {
  const e = new Engine(dawn);
  act(e, 'weapons', { type: 'shields', enabled: true });
  nextWindow(e);
  navigate(e, 'west');
  assert.equal(e.getObject('west').scanned, false);
  assert.equal(e.snapshot().objects.find(o => o.id === 'west').description, 'Unscanned contact.');
  scan(e, 'west');
  assert.match(e.snapshot().objects.find(o => o.id === 'west').description, /Osari command lock/);
  assert.ok(e.story.evidence.includes('west'));
  beamUntil(e, 'west', () => e.story.isolated.includes('west'));
  assert.ok(e.getObject('west') && e.getObject('west').hull <= 24);
  nextWindow(e);
  assert.equal(e.story.collected, 0);
  assert.equal(e.getObject('west').relation, 'neutral');
  assert.equal(e.getObject('west').scanned, true);
  assert.deepEqual(e.state.choices, []);
  assert.match(e.state.objective, /Extractor isolated/);
  assert.match(e.state.guidance.weapons, /Cease fire/);
  nextWindow(e);
  act(e, 'captain', { type: 'choose', id: 'isolate' });
  e.tick(0.2);
  assert.match(e.state.objective, /Collector hull/);
  assert.match(e.state.guidance.helm, /Return to Collector High Reed/);
  beamUntil(e, 'north', () => e.story.isolated.includes('north'));
  nextWindow(e);
  // Leave the third siphon unresolved, so the captain earns only interim rescue.
  while (!e.state.outcome) nextWindow(e);
  assert.equal(e.state.outcome.title, 'An unfinished tide');
  assert.equal(e.state.outcome.success, true);
  assert.match(e.state.outcome.text, /2\/3 siphons stopped/);
  assert.ok(e.state.time >= 45 * 60 && e.state.time < 45 * 60 + 5);
});

test('anonymous manifest key needs a continuous powered channel and cannot be reversed by a later key menu', () => {
  const e = new Engine(dawn);
  survey(e);
  nextWindow(e);
  nextWindow(e);
  assert.equal(e.story.collected, 2);
  hail(e, 'lantern', 'anonymous-key');
  power(e, { engines: 100, weapons: 70, sensors: 125, shields: 105 });
  navigate(e, 'east');
  scan(e, 'east');
  assert.match(e.getObject('east').description, /exposed maintenance clamp/);
  hail(e, 'hearthline', 'blind-attest');
  e.tick(15);
  assert.ok(e.story.attestProgress >= 14.9 && e.story.attestProgress < 16);
  power(e, { engines: 100, weapons: 70, sensors: 100, shields: 105 });
  e.tick(1);
  assert.equal(e.story.attestProgress, 0);
  power(e, { engines: 100, weapons: 70, sensors: 125, shields: 105 });
  e.tick(20);
  assert.equal(e.story.permissions.includes('east'), false);
  // Even a hangup/reconnect between ticks starts a new uninterrupted channel.
  act(e, 'comms', { type: 'hangup' });
  hail(e, 'hearthline');
  e.tick(20);
  assert.equal(e.story.permissions.includes('east'), false);
  assert.ok(e.story.attestProgress > 19 && e.story.attestProgress < 21);
  e.tick(11);
  assert.ok(e.story.permissions.includes('east'));
  assert.equal(e.story.identityExposed, false);
  hail(e, 'lantern');
  assert.ok(!e.state.hail.options.some(option => option.id === 'signed-key'));
});

test('loss of the High Reed grounding beacon leaves an explicit isolation path, without an impossible tuning choice', () => {
  const e = new Engine(dawn);
  survey(e);
  nextWindow(e);
  tuneToInversion(e, 'north');
  assert.ok(e.getObject('grounding'));
  beamUntil(e, 'grounding', () => !e.getObject('grounding'));
  assert.deepEqual(e.state.choices.map(option => option.id), ['isolate']);
  assert.match(e.state.guidance.captain, /grounding beacon was destroyed/);
  assert.match(e.state.guidance.helm, /Return to Collector High Reed/);
  act(e, 'captain', { type: 'choose', id: 'isolate' });
  beamUntil(e, 'north', () => e.story.isolated.includes('north'));
  assert.equal(e.story.tuned.includes('north'), false);
  nextWindow(e);
  assert.equal(e.story.collected, 2);
});

test('signed key exposure remains consequential in the protected ending even when Tal must relay after Crown is lost', () => {
  const e = new Engine(dawn);
  survey(e);
  tune(e, 'west');
  tune(e, 'north');
  hail(e, 'lantern', 'signed-key');
  assert.equal(e.story.identityExposed, true);
  nextWindow(e);
  for (let leg = 0; leg < 3; leg++) nextWindow(e);
  assert.equal(e.story.act, 'hearing');
  act(e, 'captain', { type: 'choose', id: 'protected' });
  beamUntil(e, 'crown', () => !e.getObject('crown'));
  assert.equal(e.story.crownLost, true);
  nextWindow(e);
  assert.equal(e.story.act, 'finale');
  hail(e, 'lantern', 'broadcast');
  assert.equal(e.story.authorized, true);
  power(e, { engines: 70, weapons: 100, sensors: 125, shields: 105 });
  navigate(e, 'lantern');
  act(e, 'helm', { type: 'warp', enabled: true });
  const relayBeforeWarp = e.story.finalHold;
  e.tick(4);
  assert.equal(e.story.finalHold, relayBeforeWarp);
  act(e, 'helm', { type: 'warp', enabled: false });
  until(e, () => e.story.finalHold >= 100, 160);
  nextWindow(e);
  assert.equal(e.state.outcome.title, 'A tide held in trust');
  assert.match(e.state.outcome.text, /Tal’s earlier signed key exposed her identity/);
  assert.match(e.state.outcome.text, /nursery captains accept the verified flow/);
  assert.doesNotMatch(e.state.outcome.text, /name stays sealed|Voss stands down/);
  assert.ok(e.state.time >= 45 * 60 && e.state.time < 45 * 60 + 5);
});

test('losing Tal before a maintenance key has been issued leaves explicit extractor isolation objectives', () => {
  const e = new Engine(dawn);
  act(e, 'weapons', { type: 'shields', enabled: true });
  nextWindow(e);
  beamUntil(e, 'lantern', () => !e.getObject('lantern'));
  nextWindow(e);
  assert.equal(e.story.collected, 0);
  assert.deepEqual(e.state.choices.map(option => option.id), ['isolate']);
  assert.match(e.state.guidance.captain, /maintenance key is unavailable/);
  assert.match(e.state.objective, /Collector hull/);
  act(e, 'captain', { type: 'choose', id: 'isolate' });
  beamUntil(e, 'west', () => e.story.isolated.includes('west'));
  nextWindow(e);
  assert.equal(e.story.collected, 1);
  assert.deepEqual(e.state.choices.map(option => option.id), ['isolate']);
});
