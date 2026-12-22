import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';

function scenario(overrides = {}) {
  return {
    id: 'test',
    title: 'Test sector',
    setup(engine) {
      engine.addObject({ id: 'contact', name: 'Contact', kind: 'station', model: 'hearthline', x: 0, y: 28, shields: 20, description: 'Science reading.' });
    },
    ...overrides,
  };
}

function ok(engine, role, action) {
  const result = engine.act(role, action);
  assert.equal(result.ok, true, result.error);
}

test('crew roles are authoritative and reject malformed or cross-station actions', () => {
  const engine = new Engine(scenario());
  for (const [role, action] of [
    ['science', { type: 'fire', weapon: 'beam' }],
    ['helm', { type: 'navigate', id: 'player' }],
    ['helm', { type: 'navigate', id: 'nonexistent' }],
    ['helm', { type: 'throttle', value: '60' }],
    ['helm', { type: 'throttle', value: 101 }],
    ['helm', { type: 'course', heading: NaN }],
    ['helm', { type: 'warp', enabled: 'true' }],
    ['captain', { type: 'choose', id: 'nope' }],
    ['__proto__', { type: 'alert', level: 'red' }],
    ['captain', { type: 'constructor' }],
    ['captain', null],
  ]) {
    assert.equal(engine.act(role, action).ok, false);
  }
  assert.equal(engine.state.alert, 'green');
  assert.equal(engine.state.player.energy, 100);
  ok(engine, 'captain', { type: 'alert', level: 'red' });
  ok(engine, 'captain', { type: 'view', view: 'rear' });
  assert.equal(engine.state.alert, 'red');
  assert.equal(engine.state.view, 'rear');
});

test('helm moves clockwise from north and stops near a navigation contact', () => {
  const engine = new Engine(scenario());
  const player = engine.state.player;
  ok(engine, 'helm', { type: 'course', heading: 450 });
  ok(engine, 'helm', { type: 'throttle', value: 100 });
  engine.tick(4);
  assert.equal(player.heading, 90);
  assert.ok(player.x > 5);
  const oldX = player.x;
  const oldY = player.y;
  ok(engine, 'helm', { type: 'throttle', value: -100 });
  engine.tick(4);
  assert.ok(player.x < oldX - 4);
  assert.ok(Math.abs(player.y - oldY) < 0.001);
  ok(engine, 'helm', { type: 'navigate', id: 'contact' });
  ok(engine, 'helm', { type: 'warp', enabled: true });
  engine.tick(30);
  assert.equal(player.destination, null);
  assert.equal(player.warp, false);
  assert.equal(player.throttle, 0);
  assert.ok(Math.abs(player.speed) < 0.01);
  assert.ok(engine.distance('contact') < 9 && engine.distance('contact') > 6);
});

test('engineering enforces shared budget, enables higher allocations, and repairs damaged systems', () => {
  const engine = new Engine(scenario());
  assert.equal(engine.act('engineering', { type: 'power', system: 'sensors', value: 120 }).ok, false);
  assert.equal(engine.act('engineering', { type: 'power', system: 'constructor', value: 5 }).ok, false);
  ok(engine, 'engineering', { type: 'power', system: 'weapons', value: 70 });
  ok(engine, 'engineering', { type: 'power', system: 'sensors', value: 130 });
  const player = engine.state.player;
  assert.equal(player.systems.sensors.power, 130);
  player.systems.engines.health = 50;
  ok(engine, 'engineering', { type: 'repair', system: 'engines' });
  engine.tick(5);
  assert.ok(player.systems.engines.health > 65 && player.systems.engines.health < 70);
  engine.tick(12);
  assert.equal(player.systems.engines.health, 100);
  assert.equal(player.repairing, null);
});

test('scanning pauses outside range and completes with one scenario callback', () => {
  const scanned = [];
  const engine = new Engine(scenario({ onScan: (_engine, id) => scanned.push(id) }));
  const player = engine.state.player;
  ok(engine, 'science', { type: 'scan', id: 'contact' });
  engine.tick(1);
  const progress = engine.state.scan.progress;
  assert.ok(progress > 10);
  player.y = -100;
  engine.tick(3);
  assert.equal(engine.state.scan.progress, progress);
  player.y = 0;
  engine.tick(6);
  assert.equal(engine.state.scan, null);
  assert.deepEqual(scanned, ['contact']);
  assert.equal(engine.getObject('contact').scanned, true);
  assert.equal(engine.act('science', { type: 'scan', id: 'contact' }).ok, false);
});

test('beam and torpedo attacks consume resources and emit endpoint events', () => {
  const destroyed = [];
  const engine = new Engine(scenario({
    onDestroy: (_engine, id) => destroyed.push(id),
    setup(game) {
      game.addObject({ id: 'enemy', name: 'Enemy', x: 0, y: 22, relation: 'hostile', order: 'hold', hull: 35, shields: 10 });
    },
  }));
  const player = engine.state.player;
  const enemy = engine.getObject('enemy');
  ok(engine, 'weapons', { type: 'target', id: 'enemy' });
  assert.equal(engine.act('weapons', { type: 'fire', weapon: 'beam' }).ok, false);
  player.y = 5;
  ok(engine, 'weapons', { type: 'fire', weapon: 'beam' });
  assert.equal(enemy.shields, 0);
  assert.ok(enemy.hull < 35);
  assert.ok(player.energy < 100 && player.heat > 0 && player.beamCooldown > 0);
  assert.equal(engine.act('weapons', { type: 'fire', weapon: 'beam' }).ok, false);
  const ammo = player.torpedoes;
  ok(engine, 'weapons', { type: 'fire', weapon: 'torpedo' });
  assert.equal(player.torpedoes, ammo - 1);
  assert.ok(engine.getObject('enemy'));
  engine.tick(1);
  assert.equal(engine.getObject('enemy'), undefined);
  assert.equal(engine.state.target, null);
  assert.deepEqual(destroyed, ['enemy']);
  assert.deepEqual(engine.state.events.map(event => event.type), ['fire', 'impact', 'fire', 'impact', 'destroy']);
  assert.equal(engine.state.events[0].from.id, 'player');
  assert.equal(engine.state.events[1].to.id, 'enemy');
  assert.equal(engine.state.events[3].weapon, 'torpedo');
  engine.tick(6);
  assert.equal(engine.state.events.length, 0);
});

test('NPCs advance and attack under orders, hold fire, and respect raised player shields', () => {
  const engine = new Engine(scenario({
    setup(game) {
      game.addObject({ id: 'enemy', name: 'Enemy', x: 0, y: 24, relation: 'hostile' });
    },
  }));
  const player = engine.state.player;
  const enemy = engine.getObject('enemy');
  ok(engine, 'weapons', { type: 'shields', enabled: true });
  engine.tick(10);
  assert.ok(enemy.y < 21);
  assert.equal(player.hull, 100);
  assert.ok(player.shields < 100);
  assert.equal(engine.applyAI({ type: 'order', id: 'enemy', order: 'hold' }).ok, true);
  const hull = player.hull;
  const shields = player.shields;
  engine.tick(4);
  assert.ok(player.shields >= shields);
  assert.equal(player.hull, hull);
  ok(engine, 'weapons', { type: 'shields', enabled: false });
  engine.damage('player', 15);
  assert.equal(player.hull, hull - 15);
  assert.ok(Object.values(player.systems).some(system => system.health < 100));
});

test('hail and captain decisions reach the scenario, stale replies fail', () => {
  const chosen = [];
  const engine = new Engine(scenario({
    onHail(game, id) {
      game.setHail(id, {
        portrait: '/assets/portraits/sela.gif',
        lines: [{ speaker: 'contact', text: 'Hello.' }],
        options: [{ id: 'answer', label: 'We are ready' }],
      });
    },
    onAction(game, role, action) {
      if (role === 'comms' && action.type === 'reply') {
        game.setHail('contact', { lines: game.state.hail.lines, options: [] });
        game.addLine('contact', 'contact', 'Proceed.');
        game.state.choices = [{ id: 'proceed', label: 'Proceed' }];
      }
      if (role === 'captain' && action.type === 'choose') {
        chosen.push(action.id);
        game.setOutcome({ title: 'Complete', text: 'Mission finished.', success: true });
      }
    },
  }));
  ok(engine, 'comms', { type: 'hail', id: 'contact' });
  ok(engine, 'comms', { type: 'screen', enabled: true });
  ok(engine, 'comms', { type: 'reply', id: 'answer' });
  assert.equal(engine.state.hail.onScreen, true);
  assert.equal(engine.state.hail.lines.length, 3);
  assert.equal(engine.act('comms', { type: 'reply', id: 'answer' }).ok, false);
  ok(engine, 'captain', { type: 'choose', id: 'proceed' });
  assert.deepEqual(chosen, ['proceed']);
  assert.equal(engine.state.outcome.success, true);
  engine.tick(1);
  assert.equal(engine.state.time, 0);
  assert.equal(engine.act('helm', { type: 'throttle', value: 100 }).ok, false);
});

test('AI actions validate untrusted arguments, context retains private info, public snapshot does not', () => {
  const engine = new Engine(scenario({
    setup(game) {
      game.addObject({ id: 'agent', x: 10, y: 0, name: 'Agent', agent: { persona: 'Secret mission.' }, greeting: 'Hidden greeting.' });
      game.setHail('agent');
      game.story.secret = true;
    },
  }));
  const object = { id: 'new', name: 'New contact', x: 5, y: 10, relation: 'neutral' };
  assert.equal(engine.applyAI({ type: 'spawn', object }).ok, true);
  for (const action of [
    { type: 'spawn', object },
    { type: 'spawn', object: { ...object, id: 'bad', x: Infinity } },
    { type: 'order', id: 'new', order: 'attack', target: 'none' },
    { type: 'relation', id: 'player', relation: 'hostile' },
    { type: 'adjust', id: 'new', hull: '90' },
    { type: 'adjust', id: 'new', shields: 120 },
    { type: 'line', id: 'new', speaker: 'Agent', text: 'Wrong channel.' },
    { type: 'endHail', id: 'new' },
    { type: 'message', text: 'Empty speaker.', speaker: '' },
  ]) {
    assert.equal(engine.applyAI(action).ok, false, JSON.stringify(action));
  }
  assert.equal(engine.applyAI({ type: 'line', id: 'agent', speaker: 'Agent', text: 'Open channel.' }).ok, true);
  assert.equal(engine.applyAI({ type: 'adjust', id: 'new', hull: 0 }).ok, true);
  assert.equal(engine.getObject('new'), undefined);
  const publicState = engine.snapshot();
  assert.equal(publicState.objects[0].agent, undefined);
  assert.equal(publicState.objects[0].greeting, undefined);
  assert.equal(publicState.story, undefined);
  publicState.player.hull = 1;
  assert.equal(engine.state.player.hull, 100);
  const context = engine.context();
  assert.equal(context.game.objects[0].agent.persona, 'Secret mission.');
  assert.equal(context.story.secret, true);
  assert.ok(context.history.some(event => event.type === 'ai'));
  assert.equal(engine.applyAI({ type: 'endHail', id: 'agent' }).ok, true);
  assert.equal(engine.state.hail, null);
});

test('a destroyed player ends the scenario exactly once', () => {
  let callbacks = 0;
  const engine = new Engine(scenario({ onDestroy: () => callbacks++ }));
  engine.damage('player', 1000);
  engine.damage('player', 1000);
  assert.equal(engine.state.outcome.success, false);
  assert.equal(engine.state.player.hull, 0);
  assert.equal(callbacks, 1);
});

test('crew payload extras cannot enter context and spawned agents get a fallback hail', () => {
  const engine = new Engine(scenario({ onAction(_engine, _role, action) {
    assert.equal(action.extra, undefined);
  } }));
  ok(engine, 'captain', { type: 'view', view: 'tactical', extra: 'untrusted context injection' });
  assert.ok(!JSON.stringify(engine.context()).includes('untrusted context injection'));
  const object = { id: 'agent', name: 'New agent', x: 0, y: 0, agent: { persona: 'A merchant.', goal: 'Deliver supplies.', extra: 'unused' } };
  assert.equal(engine.applyAI({ type: 'spawn', object }).ok, true);
  assert.deepEqual(engine.getObject('agent').agent, { persona: 'A merchant.', goal: 'Deliver supplies.' });
  assert.equal(engine.applyAI({ type: 'spawn', object: { ...object, id: 'bad', agent: { persona: [], goal: 'Test' } } }).ok, false);
  ok(engine, 'comms', { type: 'hail', id: 'agent' });
  ok(engine, 'comms', { type: 'reply', id: 'status' });
  assert.equal(engine.state.hail.lines.at(-1).text, 'Our hull is at 100%.');
  assert.equal(engine.snapshot().objects[0].description, 'Unscanned contact.');
});
