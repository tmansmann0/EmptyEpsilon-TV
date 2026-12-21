import { bearing, clamp, distance, failure, finite, inRange, success } from './rules.js';
import { classicWorldObjects, classicBridge, classicMultiCrew, classicPlayerShips, primaryClassicShip } from './classic-crews.js';
import { classicSystem } from './classic-systems.js';

const BLOCK_EXEMPT = new Set(['Nebula', 'Planet', 'BlackHole', 'WormHole']);
const SCAN_STATES = new Set(['none', 'fof', 'simple', 'full']);
const LABELS = ['Electric signature', 'Biomass frequency', 'Gravity well signature', 'Radiation halftime', 'Radio profile', 'Ionic phase shift', 'Infra-red color shift', 'Doppler stability', 'Raspberry jam prevention', 'Infinity impropability', 'Zerospace audio frequency'];

function observerShip(engine, subject = null) {
  const ship = subject?.ship ?? subject;
  return typeof ship === 'string' ? engine.getObject(ship) : ship ?? primaryClassicShip(engine);
}

function radarRange(source, long = false) {
  const properties = source.classicProperties;
  if (source.classicType === 'ScanProbe') return source.classicShortRange ?? 50;
  return (long ? source.longRadarRange ?? (properties?.longRangeRadarRange ?? 30000) / 100
    : source.shortRadarRange ?? (properties?.shortRangeRadarRange ?? 5000) / 100);
}

// Equivalent to RadarBlockSystem::isRadarBlockedFrom, including blackout
// regions that block the observer only and fog that also casts a shadow.
export function classicRadarBlocked(engine, source, target, shortRange = radarRange(source)) {
  return radarBlocked(engine.state.objects.filter(block => block.radarBlockRadius > 0), source, target, shortRange);
}

function radarBlocked(blocks, source, target, shortRange = radarRange(source)) {
  if (target.neverRadarBlocked || BLOCK_EXEMPT.has(target.classicType) || target.kind === 'planet') return false;
  const dx = target.x - source.x, dy = target.y - source.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared < shortRange * shortRange || lengthSquared === 0) return false;
  for (const block of blocks) {
    const radius = block.radarBlockRadius;
    if (!(radius > 0)) continue;
    const projection = block.radarBlockBehind === false ? 0 : clamp(((block.x - source.x) * dx + (block.y - source.y) * dy) / lengthSquared, 0, 1);
    const x=block.x-source.x-projection*dx,y=block.y-source.y-projection*dy;
    if(x*x+y*y<radius*radius)return true;
  }
  return false;
}

export function classicRadarBlocker(engine) {
  const blocks = engine.state.objects.filter(block => block.radarBlockRadius > 0);
  if (!blocks.length) return () => false;
  return (source, target, shortRange) => radarBlocked(blocks, source, target, shortRange);
}

function radarVisible(blocked, source, target) {
  if(!source || !target || source.classicDestroyed || target.classicDestroyed || target.internalDocked || target.classicHasTransform===false)return false;
  const x=target.x-source.x,y=target.y-source.y,range=radarRange(source,true);
  return x*x+y*y<=range*range&&!blocked(source,target);
}

export function classicRadarVisible(engine, source, target) {
  return radarVisible(classicRadarBlocker(engine), source, target);
}

function factionRelation(engine, a, b) {
  return engine.scenario.factionRelation?.(a.faction, b.faction, engine) ?? (a.faction === b.faction ? 'ally' : a.id === 'player' ? b.relation : a.relation);
}

function sharedRadar(engine, player) {
  if (!player) return [];
  return classicWorldObjects(engine).filter(source => {
    const shares = source === player || source.classicShareRadar || source.classicType === 'ScanProbe' || source.classicShareRadar !== false && source.kind === 'station';
    return shares && !source.internalDocked && !source.classicDestroyed && (source === player || factionRelation(engine, player, source) === 'ally');
  }).map(source => ({ source, rangeSquared: radarRange(source)**2 }));
}

function relayVisible(sources, target) {
  if(!target || target.classicDestroyed || target.internalDocked || target.classicHasTransform===false)return false;
  for(const {source,rangeSquared} of sources) {
    const x=target.x-source.x,y=target.y-source.y;
    if(x*x+y*y<rangeSquared)return true;
  }
  return false;
}

export function classicRelayVisible(engine, target, ship) {
  return relayVisible(sharedRadar(engine, observerShip(engine, ship)), target);
}

export function classicVisible(engine, target, ship) {
  return classicVisibility(engine, ship)(target);
}

export function classicVisibility(engine, ship = engine.state.player) {
  const player = observerShip(engine, ship);
  if (!player) return () => false;
  const probe = engine.getObject(player.classicRadarLink);
  const blocked = classicRadarBlocker(engine);
  const sources = sharedRadar(engine, player);
  const visible=target => radarVisible(blocked, player, target) || relayVisible(sources, target) || Boolean(probe && radarVisible(blocked, probe, target));
  // A contact shared by friendly radar can appear on the map despite being
  // outside the Science scanner or blocked by a nebula. The station snapshot
  // needs the two direct scanner bits as well as the usual union visibility.
  // Reuse this projection's blockers and source list without scanning the world again.
  visible.scanMask=target=>{
    const shipVisible=radarVisible(blocked,player,target);
    const probeVisible=Boolean(probe&&radarVisible(blocked,probe,target));
    return (shipVisible?1:0)|(probeVisible&&probe.classicType==='ScanProbe'?2:0)|(shipVisible||probeVisible||relayVisible(sources,target)?4:0);
  };
  visible.linkedProbe=!!probe;
  return visible;
}

export function classicScanState(object, faction) {
  if (!object) return 'none';
  if (object.classicScanStates && Object.hasOwn(object.classicScanStates, faction)) return object.classicScanStates[faction];
  if (SCAN_STATES.has(object.classicScanDefault)) return object.classicScanDefault;
  if (object.scanned || object.classicType === 'PlayerSpaceship' || object.id === 'player') return 'full';
  return object.kind === 'ship' || object.classicProperties?.scanningParameters ? 'none' : 'full';
}

export function setClassicScanState(engine, object, state, faction) {
  if (!object || !SCAN_STATES.has(state)) return false;
  if (faction === undefined) {
    object.classicScanStates = {};
    object.classicScanDefault = state;
  } else {
    if (!SCAN_STATES.has(object.classicScanDefault)) object.classicScanDefault = classicScanState(object, undefined);
    object.classicScanStates ??= {};
    Object.defineProperty(object.classicScanStates, faction, { value: state, writable: true, configurable: true, enumerable: true });
  }
  object.scanned = classicScanState(object, primaryClassicShip(engine)?.faction) !== 'none';
  return true;
}

// An offensive action discloses the attacker's friend-or-foe identification
// to factions which already know the victim's affiliation.
export function noteClassicOffense(engine, attacker, victim) {
  if (!attacker || !victim) return;
  const factions = new Set(classicWorldObjects(engine).map(object => object.faction));
  for (const faction of factions) {
    if ((classicScanState(victim, faction) !== 'none' || victim.faction === faction) && classicScanState(attacker, faction) === 'none') setClassicScanState(engine, attacker, 'fof', faction);
  }
}

// Seeded per-puzzle generation keeps an archived or resumed scan consistent.
function randomGenerator(engine) {
  let seed = (++engine.markId * 1664525 + 1013904223) >>> 0;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function scanParameters(engine, object, faction) {
  const [requestedComplexity, requestedDepth] = object.classicProperties?.scanningParameters ?? [-1, -1];
  const gameMode = engine.state.classicRules?.scanning ?? engine.state.classicScanDifficulty ?? 'normal';
  const second = classicScanState(object, faction) === 'simple';
  const defaults = { none: [0, 1], simple: [1, 1], normal: [second ? 2 : 1, 2], advanced: [second ? 3 : 2, 2] };
  const [complexity, depth] = defaults[gameMode] ?? defaults.normal;
  return { complexity: clamp(Math.trunc(requestedComplexity < 0 ? complexity : requestedComplexity), 0, 4), depth: clamp(Math.trunc(requestedDepth < 0 ? depth : requestedDepth), 1, 20) };
}

function scanNoise(scan) {
  return scan.values.reduce((sum, value, index) => sum + Math.abs(value - scan.secrets[index]), 0);
}

function prepareScanStage(engine, scan) {
  const random = randomGenerator(engine);
  scan.secrets = [];
  scan.values = [];
  for (let index = 0; index < scan.complexity; index++) {
    const secret = random();
    let value;
    do value = random(); while (Math.abs(value - secret) < .2);
    scan.secrets.push(secret);
    scan.values.push(value);
  }
  scan.label = LABELS[Math.floor(random() * LABELS.length)];
  scan.noise = scanNoise(scan);
  scan.lock = 0;
}

function scannerSource(engine, id, force = false, player = primaryClassicShip(engine)) {
  if (!player) return null;
  if (!id || id === player.id || id === 'player') return player;
  const source = engine.getObject(id);
  return source?.classicType === 'ScanProbe' && (force || player.classicRadarLink===id || source.classicProbeOwner === player.id) ? source : null;
}

export function startClassicScan(engine, { id, source, force = false, ship }) {
  const player = observerShip(engine, ship);
  if (!player) return failure('Select a player ship.');
  const bridge = classicBridge(engine, player);
  const object = engine.getObject(id);
  if (!object || object === player) return failure('Select a scan target.');
  if (!force && player.classicProperties?.canScan === false) return failure('This ship has no science scanner.');
  const observer = scannerSource(engine, source ?? player.classicRadarLink, force, player);
  if (!observer || !force && !classicRadarVisible(engine, observer, object)) return failure('Contact is outside scanner visibility.');
  if (classicScanState(object, player.faction) === 'full') return failure('This contact has been fully scanned.');
  if (bridge.scan?.id === id) return failure('Scan is already in progress.');
  if (bridge.scan) cancelClassicScan(engine, player);
  const parameters = scanParameters(engine, object, player.faction);
  const scan = { id, source: observer.id, force, classic: true, ...parameters, stage: 1, progress: 0, lock: 0, duration: player.classicScanDelay ?? 6 };
  prepareScanStage(engine, scan);
  bridge.scan = scan;
  engine.scenario.onScanInitiated?.(engine, id, object, observer.id, player.id);
  return success();
}

export function tuneClassicScan(engine, { index, value }, ship) {
  const scan = classicBridge(engine, observerShip(engine, ship)).scan;
  if (!scan?.classic || !Number.isInteger(index) || index < 0 || index >= scan.complexity || !inRange(value, 0, 1)) return failure('Select an active scan parameter.');
  scan.values[index] = value;
  scan.noise = scanNoise(scan);
  if (scan.noise >= .05) scan.lock = 0;
  return success();
}

export function cancelClassicScan(engine, ship) {
  const player = observerShip(engine, ship);
  if (!player) return failure('Select a player ship.');
  const bridge = classicBridge(engine, player);
  const scan = bridge.scan;
  if (!scan?.classic) return failure('No scan is in progress.');
  bridge.scan = null;
  const object = engine.getObject(scan.id);
  if (object) engine.scenario.onScanCancelled?.(engine, scan.id, object, scan.source, player.id);
  return success();
}

function finishScan(engine, scan, player, bridge) {
  const object = engine.getObject(scan.id);
  if (!object) return;
  const faction = player.faction;
  const previous = classicScanState(object, faction);
  const simple = object.classicAllowSimpleScan ?? (object.kind === 'ship' && !object.classicProperties?.scanningParameters);
  const state = previous === 'simple' || !simple ? 'full' : 'simple';
  setClassicScanState(engine, object, state, faction);
  bridge.scan = null;
  engine.log(`Science completed a ${state} scan of ${object.name}.`, player);
  engine.record('scan', { id: object.id, name: object.name, state, source: scan.source, shipId: player.id });
  engine.scenario.onScan?.(engine, object.id, object, scan.source, player.id);
}

export function tickClassicScan(engine, dt, player = primaryClassicShip(engine)) {
  if (!player) return;
  const bridge = classicBridge(engine, player);
  const scan = bridge.scan;
  if (!scan?.classic) return;
  const observer = scannerSource(engine, scan.source, scan.force, player);
  const object = engine.getObject(scan.id);
  if (!observer || !object || !scan.force && !classicRadarVisible(engine, observer, object)) { cancelClassicScan(engine, player); return; }
  if (scan.complexity === 0) {
    scan.progress = Math.min(100, scan.progress + dt * 100 / Math.max(.001, scan.duration));
    if (scan.progress >= 100) finishScan(engine, scan, player, bridge);
    return;
  }
  const error = scanNoise(scan);
  if (error < .05) {
    scan.lock += dt;
    scan.noise = error * Math.max(0, 1 - scan.lock);
  } else {
    scan.noise = error;
    scan.lock = 0;
  }
  scan.progress = (scan.stage - 1 + Math.min(1, scan.lock / 2)) * 100 / scan.depth;
  if (scan.lock >= 2 - 1e-7) {
    if (scan.stage >= scan.depth) finishScan(engine, scan, player, bridge);
    else { scan.stage++; prepareScanStage(engine, scan); }
  }
}

export function launchClassicProbe(engine, x, y, ship) {
  const player = observerShip(engine, ship);
  if (!player) return failure('Select a player ship.');
  if (!finite(x) || !finite(y) || Math.abs(x) > 1000000 || Math.abs(y) > 1000000) return failure('Invalid probe destination.');
  if (!player.probes || player.classicProperties?.canLaunchProbe === false) return failure('No scan probes are available.');
  const id = `probe-${++engine.markId}`;
  let probe;
  try {
    probe = engine.addObject({ id, name: `${engine.markId}P`, kind: 'beacon', classicType: 'ScanProbe', classicModel: 'SensorBuoyMKI',
      x: player.x, y: player.y, faction: player.faction, relation: 'ally', classicHullMax: 1, scanned: true,
      classicScanDefault: 'full', sensor: true, collisionRadius: .15, classicProbeTarget: { x, y }, classicProbeSpeed: 10,
      classicProbeLifetime: 600, classicProbeOwner: player.id, classicShareRadar: true, order: 'hold' });
  } catch (error) {
    return failure(error.message);
  }
  player.probes--;
  engine.scenario.onProbeLaunch?.(engine, player.id, probe.id);
  engine.log(`Launched scan probe ${probe.name}.`, player);
  return success();
}

export function linkClassicProbe(engine, id, { force = false, ship } = {}) {
  const player = observerShip(engine, ship);
  if (!player) return failure('Select a player ship.');
  const old = player.classicRadarLink;
  if (id !== null && id !== undefined) {
    const source = engine.getObject(id);
    if (!source || source.classicType !== 'ScanProbe' || !force && source.classicProbeOwner !== player.id && old!==id)
      return failure('Select a scan probe launched by your ship.');
    if (old === id) return success();
    player.classicRadarLink = id;
    engine.scenario.onProbeLink?.(engine, player.id, id);
  } else player.classicRadarLink = null;
  if (old) engine.scenario.onProbeUnlink?.(engine, player.id, old);
  return success();
}

export function tickClassicProbes(engine, dt) {
  for (const probe of [...engine.state.objects]) {
    if (probe.classicType !== 'ScanProbe') continue;
    probe.classicProbeLifetime ??= probe.classicProperties?.lifetime ?? 600;
    probe.classicProbeLifetime -= dt;
    if (probe.classicProbeLifetime <= 0) {
      engine.scenario.onProbeExpiration?.(engine, probe.id);
      engine.removeObject(probe.id);
      continue;
    }
    const destination = probe.classicProbeTarget;
    if (!destination) continue;
    const remaining = distance(probe, destination);
    if (remaining <= 1) {
      engine.scenario.onProbeArrival?.(engine, probe.id, probe.x, probe.y);
      delete probe.classicProbeTarget;
    } else {
      const step = Math.min(remaining, (probe.classicProbeSpeed ?? 10) * dt);
      probe.heading = bearing(probe, destination);
      probe.x += (destination.x - probe.x) * step / remaining;
      probe.y += (destination.y - probe.y) * step / remaining;
    }
  }
  const probes = engine.state.objects.filter(object => object.classicType === 'ScanProbe');
  const stations = classicMultiCrew(engine) ? engine.state.objects.filter(object => object.kind === 'station' && !object.classicDestroyed) : [];
  for (const player of classicPlayerShips(engine)) {
    if (player.classicRadarLink && !engine.getObject(player.classicRadarLink)) linkClassicProbe(engine, null, {ship:player});
    const bridge = classicBridge(engine, player);
    bridge.probes = probes.filter(object => factionRelation(engine, player, object) === 'ally').map(probe => ({ id: probe.id, x: probe.x, y: probe.y, remaining: probe.classicProbeLifetime, moving: Boolean(probe.classicProbeTarget), canLink: probe.classicProbeOwner === player.id || player.classicRadarLink === probe.id }));
    if (stations.length) {
      const known = new Set(bridge.knownStations ?? []);
      const visible = classicVisibility(engine, player);
      for (const station of stations) if (!known.has(station.id) && visible(station)) known.add(station.id);
      bridge.knownStations = [...known];
    }
  }
}

function hackTarget(engine, id, system, player) {
  if (!player) return null;
  const target = engine.getObject(id);
  if (!target || target === player || player.classicProperties?.canHack === false || !classicSystem(target, system) || classicSystem(target, system)?.canHack === false || !classicRelayVisible(engine, target, player)) return null;
  return classicScanState(target, player.faction) === 'none' || factionRelation(engine, player, target) !== 'ally' ? target : null;
}

function hackNeighbors(size, x, y, diagonal = false) {
  const indexes = [];
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    if (!dx && !dy || !diagonal && dx && dy) continue;
    if (x + dx >= 0 && y + dy >= 0 && x + dx < size && y + dy < size) indexes.push((y + dy) * size + x + dx);
  }
  return indexes;
}

function toggleLights(board, size, x, y) {
  const index = y * size + x;
  for (const tile of [index, ...hackNeighbors(size, x, y)]) board[tile] = !board[tile];
}

function prepareHack(engine, id, system, game, player) {
  const random = randomGenerator(engine);
  const difficulty = clamp(Math.trunc(engine.state.classicRules?.hackingDifficulty ?? engine.state.classicHackingDifficulty ?? 2), 0, 3);
  const mode = engine.state.classicRules?.hackingGames ?? engine.state.classicHackingGames;
  const selected = mode === 'lights' || mode === 'mines' ? mode : game ?? (random() < .5 ? 'lights' : 'mines');
  const size = difficulty * 2 + (selected === 'lights' ? 3 : 6);
  const hack = { id, system, game: selected, size, board: Array(size * size).fill(selected === 'lights' ? true : null), progress: 0, attempts: 2, status: 'active' };
  if (selected === 'lights') {
    do {
      const moves = 3 + Math.floor(random() * (3 * size - 2));
      for (let i = 0; i < moves; i++) toggleLights(hack.board, size, Math.floor(random() * size), Math.floor(random() * size));
    } while (hack.board.every(Boolean));
    hack.progress = 100 * hack.board.filter(Boolean).length / hack.board.length;
  } else {
    const mines = new Set();
    while (mines.size < size) mines.add(Math.floor(random() * size * size));
    hack.bombs = [...mines];
  }
  classicBridge(engine, player).hack = hack;
}

export function startClassicHack(engine, { id, system, game }, ship) {
  const player = observerShip(engine, ship);
  if (game !== undefined && !['lights', 'mines'].includes(game)) return failure('Select a valid hacking puzzle.');
  if (!hackTarget(engine, id, system, player)) return failure('Select a visible, hackable target system.');
  prepareHack(engine, id, system, game, player);
  return success();
}

function revealMine(hack, index) {
  if (hack.board[index] !== null || hack.attempts <= 0) return;
  if (hack.bombs.includes(index)) {
    hack.board[index] = 'X';
    hack.attempts--;
    return;
  }
  const x = index % hack.size, y = Math.floor(index / hack.size);
  const neighbors = hackNeighbors(hack.size, x, y, true);
  const nearby = neighbors.filter(tile => hack.bombs.includes(tile)).length;
  hack.board[index] = nearby;
  if (nearby === 0) for (const tile of neighbors) revealMine(hack, tile);
}

export function clickClassicHack(engine, { x, y, flag }, ship) {
  const hack = classicBridge(engine, observerShip(engine, ship)).hack;
  if (!hack || hack.status !== 'active' || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= hack.size || y >= hack.size) return failure('Select an active hacking cell.');
  if (hack.game === 'lights') {
    toggleLights(hack.board, hack.size, x, y);
    hack.progress = 100 * hack.board.filter(Boolean).length / hack.board.length;
  } else {
    const index = y * hack.size + x;
    if (flag) {
      if (hack.board[index] === null) hack.board[index] = 'flag';
      else if (hack.board[index] === 'flag') hack.board[index] = null;
    } else revealMine(hack, index);
    hack.progress = 100 * hack.board.filter(finite).length / (hack.board.length - hack.bombs.length);
  }
  if (hack.progress >= 100 || hack.attempts <= 0) {
    hack.status = hack.attempts > 0 ? 'success' : 'failure';
    hack.resetAt = engine.state.time + 2;
  }
  return success();
}

export function resetClassicHack(engine, ship) {
  const player = observerShip(engine, ship);
  const hack = classicBridge(engine, player).hack;
  return hack ? startClassicHack(engine, { id: hack.id, system: hack.system, game: hack.game }, player) : failure('No hack is in progress.');
}

export function closeClassicHack(engine, ship) {
  classicBridge(engine, observerShip(engine, ship)).hack = null;
  return success();
}

export function tickClassicHack(engine, player = primaryClassicShip(engine)) {
  const hack = classicBridge(engine, player).hack;
  if (!hack) return;
  const object = hackTarget(engine, hack.id, hack.system, player);
  if (!object) { closeClassicHack(engine, player); return; }
  if (hack.status !== 'active' && engine.state.time >= hack.resetAt) {
    if (hack.status === 'success') {
      const system = classicSystem(object, hack.system);
      system.hacked = clamp(system.hacked + (player.classicHackEffectiveness ?? .5) * 100);
      engine.record('hack', { id: object.id, system: hack.system, hacked: system.hacked, shipId: player.id });
      engine.log(`Relay disrupted ${object.name}'s ${hack.system}.`, player);
    }
    prepareHack(engine, hack.id, hack.system, undefined, player);
  }
}
