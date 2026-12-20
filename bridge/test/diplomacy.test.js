import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../server/engine.js';
import dawn from '../scenarios/dawn.js';
import { diplomacyLines } from '../scenarios/diplomacy.js';

function act(e, role, action) {
  const result = e.act(role, action);
  assert.equal(result.ok, true, `${role} ${action.type}: ${result.error}`);
}

function until(e, predicate, limit = 180) {
  for (let elapsed = 0; elapsed < limit && !predicate(); elapsed += 0.5) e.tick(0.5);
  assert.ok(predicate());
}

function nextWindow(e) {
  e.tick(e.story.since + e.story.duration - e.state.time + 0.3);
}

function hail(e, id) {
  if (e.distance(id) > 100) navigate(e, id);
  act(e, 'comms', { type: 'hail', id });
}

function reply(e, id) {
  act(e, 'comms', { type: 'reply', id });
  return e.state.hail.lines.at(-1).text;
}

function hasOption(e, id) {
  return e.state.hail.options.some(item => item.id === id);
}

function navigate(e, id) {
  act(e, 'helm', { type: 'navigate', id });
  until(e, () => !e.state.player.destination);
}

function scan(e, id) {
  navigate(e, id);
  act(e, 'science', { type: 'scan', id });
  until(e, () => e.getObject(id).scanned, 30);
}

function prepareReliefDecoy() {
  const e = new Engine(dawn);
  act(e, 'weapons', { type: 'shields', enabled: true });
  hail(e, 'crown');
  reply(e, 'diplomacy-topics');
  assert.equal(reply(e, 'diplomacy-relief-code'), diplomacyLines.voss.code);
  nextWindow(e);
  assert.equal(e.story.act, 'investigation');
  hail(e, 'lantern');
  assert.equal(reply(e, 'diplomacy-validate'), diplomacyLines.nera.needScan);
  assert.equal(e.story.diplomacy.decoyCalibrated, undefined);
  scan(e, 'lantern');
  hail(e, 'lantern');
  assert.equal(reply(e, 'diplomacy-validate'), diplomacyLines.nera.decoy);
  assert.equal(e.story.diplomacy.decoyCalibrated, true);
  return e;
}

function reachEscort(e) {
  while (e.story.act !== 'escort') nextWindow(e);
}

test('Dawn’s dialogue branches reveal personal history across contacts and keep act options reachable', () => {
  const e = new Engine(dawn);
  hail(e, 'hearthline');
  assert.equal(reply(e, 'diplomacy-topics'), diplomacyLines.sela.tin);
  assert.ok(hasOption(e, 'casualties'));
  assert.equal(reply(e, 'diplomacy-sela-child'), diplomacyLines.sela.child);
  assert.equal(reply(e, 'diplomacy-back'), diplomacyLines.sela.back);
  assert.ok(!hasOption(e, 'diplomacy-sela-child'));
  assert.ok(hasOption(e, 'mistnets'));

  hail(e, 'crown');
  assert.equal(reply(e, 'diplomacy-topics'), diplomacyLines.voss.watch);
  assert.equal(reply(e, 'diplomacy-voss-tins'), diplomacyLines.voss.tins);
  assert.equal(hasOption(e, 'diplomacy-plate'), false);
  assert.ok(hasOption(e, 'offer-bargain'));

  nextWindow(e);
  hail(e, 'lantern');
  reply(e, 'diplomacy-topics');
  assert.equal(reply(e, 'diplomacy-validate'), diplomacyLines.nera.needCode);
  assert.equal(reply(e, 'diplomacy-nera-child'), diplomacyLines.nera.tin);
  assert.ok(hasOption(e, 'protect-nera'));
  assert.ok(!hasOption(e, 'diplomacy-lock'));
  hail(e, 'hearthline');
  reply(e, 'diplomacy-topics');
  assert.equal(reply(e, 'diplomacy-sela-child'), diplomacyLines.sela.childKnown);

  scan(e, 'east');
  hail(e, 'crown');
  reply(e, 'diplomacy-topics');
  assert.equal(reply(e, 'diplomacy-plate'), diplomacyLines.voss.plate);
  nextWindow(e);
  hail(e, 'lantern');
  reply(e, 'diplomacy-topics');
  assert.ok(hasOption(e, 'authorize'));
  reply(e, 'authorize');
  assert.ok(e.story.permissions.includes('west'));
});

test('Dawn diversion requires three contacts and a scan, spends one probe, and draws the hunter away from the ferry', () => {
  const e = prepareReliefDecoy();
  hail(e, 'hearthline');
  assert.equal(reply(e, 'diplomacy-decoy'), diplomacyLines.sela.wait);
  assert.ok(!hasOption(e, 'diplomacy-deploy'));
  reachEscort(e);
  hail(e, 'hearthline');
  assert.equal(reply(e, 'diplomacy-decoy'), diplomacyLines.sela.offer);
  assert.ok(hasOption(e, 'escort-clear'));
  const reserve = e.state.player.probes;
  assert.equal(reply(e, 'diplomacy-deploy'), diplomacyLines.sela.accepted);
  assert.equal(e.state.player.probes, reserve - 1);
  assert.equal(e.act('comms', { type: 'reply', id: 'diplomacy-deploy' }).ok, false);
  assert.equal(e.state.player.probes, reserve - 1);
  nextWindow(e);
  assert.equal(e.story.leg, 1);
  e.tick(70.5);
  assert.equal(e.getObject('escort-1').target, 'player');
  assert.equal(e.story.diplomacy.hunterDiverted, true);
  hail(e, 'hearthline');
  reply(e, 'diplomacy-topics');
  assert.equal(reply(e, 'diplomacy-passengers'), diplomacyLines.sela.diverted);
  assert.ok(hasOption(e, 'escort-clear'));
});

test('Dawn can decline the decoy and preserve both the probe inventory and the ordinary escort threat', () => {
  const e = prepareReliefDecoy();
  reachEscort(e);
  hail(e, 'hearthline');
  reply(e, 'diplomacy-decoy');
  const reserve = e.state.player.probes;
  assert.equal(reply(e, 'diplomacy-decline'), diplomacyLines.sela.declined);
  assert.equal(e.state.player.probes, reserve);
  nextWindow(e);
  e.tick(70.5);
  assert.equal(e.getObject('escort-1').target, 'hearthline');
  assert.equal(e.story.diplomacy.hunterDiverted, undefined);
});

test('Dawn decoy cannot spend a probe after the hunter launches or spend an empty historical reserve', () => {
  const e = prepareReliefDecoy();
  reachEscort(e);
  hail(e, 'hearthline');
  reply(e, 'diplomacy-decoy');
  while (e.state.player.probes > 0) act(e, 'comms', { type: 'probe', x: e.state.player.x, y: e.state.player.y });
  assert.equal(reply(e, 'diplomacy-deploy'), diplomacyLines.sela.noProbe);
  assert.equal(e.state.player.probes, 0);
  assert.equal(e.story.diplomacy.decoyChoice, undefined);
  nextWindow(e);
  e.tick(70.5);
  assert.equal(e.getObject('escort-1').target, 'hearthline');
  hail(e, 'hearthline');
  reply(e, 'diplomacy-topics');
  assert.ok(!hasOption(e, 'diplomacy-decoy'));
});
