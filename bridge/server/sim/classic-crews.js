import { classicAllowedRoles, classicRoleAllowed, fighterConsole, missionConsoleAllowed } from '../../client/classic-roles.js';
import { observerBerth } from './hangar-view.js';
import { updateLoss } from './ship-loss.js';
import { appendShipLog } from './ship-log.js';
export { classicAllowedRoles, classicRoleAllowed, classicNativePositionAllowed } from '../../client/classic-roles.js';

// A single native world can contain several independent player ships. The
// first physical player slot remains stable; every occupied ship has its own
// station state and the host associates authenticated seats with physical IDs.
const ROLES = new Set(['captain', 'helm', 'weapons', 'engineering', 'science', 'comms']);
const SHIP_ONLY_FIELDS = ['target', 'scan', 'hail', 'waypoints', 'probes', 'alert', 'alertSince', 'view', 'camera', 'chartZoom', 'hack', 'damageZones', 'panelBanks', 'classicMessage', 'coolantBudget', 'log', 'choices', 'knownStations'];

export const classicMultiCrew = engine => Boolean(engine.state.classic && engine.state.classicMulticrew);
export const isClassicPlayer = object => object?.classicType === 'PlayerSpaceship';

export function classicWorldObjects(engine) {
  const {player,objects} = engine.state;
  return classicMultiCrew(engine) && !isClassicPlayer(player) ? [...objects] : [player,...objects];
}

export function classicPlayerShips(engine, { destroyed = false } = {}) {
  const first = engine.state.player;
  const ships = [first, ...engine.state.objects].filter(ship => isClassicPlayer(ship) || ship === first && !classicMultiCrew(engine));
  return destroyed ? ships : ships.filter(ship => !ship.classicDestroyed && ship.hull > 0);
}

function newBridge(engine, ship, primary = false) {
  const state = engine.state;
  const bridge = {
    target: null, scan: null, hail: null, waypoints: [], probes: [], alert: 'green', view: 'front', camera: null, hack: null,
    log: [], damageZones: {}, choices: [], knownStations: [], coolantBudget: ship.classicProperties?.maxCoolant ?? 10,
  };
  if (primary) for (const key of SHIP_ONLY_FIELDS) if (Object.hasOwn(state, key)) bridge[key] = structuredClone(state[key]);
  return bridge;
}

export function classicBridge(engine, shipOrId = null) {
  const ship = typeof shipOrId === 'string' ? engine.getObject(shipOrId) : shipOrId ?? primaryClassicShip(engine);
  if (!ship || !engine.state.classic || !classicMultiCrew(engine) && ship === engine.state.player) return engine.state;
  ship.classicStationState ??= newBridge(engine, ship, ship === engine.state.player);
  return ship.classicStationState;
}

export function primaryClassicShip(engine) {
  if (!classicMultiCrew(engine)) return engine.state.player;
  const id = engine.state.classicPrimaryShip;
  return classicPlayerShips(engine).find(ship => ship.id === id) ?? classicPlayerShips(engine)[0] ?? null;
}

export function classicBoardingAllowed(engine, shipId, seat) {
  return engine.scenario.fleetRules?.enabled!==false || seat?.shipId===shipId || primaryClassicShip(engine)?.id===shipId;
}

export function classicStationTaken(engine, shipId, role, seatId) {
  return !!shipId && engine.scenario.fleetRules?.enabled===true &&
    (engine.state.classicCrews??[]).some(seat=>seat.id!==seatId && (
      seat.shipId===shipId && seat.role===role ||
      seat.returnStation?.shipId===shipId && seat.returnStation.role===role));
}

// The TV and paired viewports keep the last observed pose when a scenario
// temporarily has no player ships. This anchor is display geometry only
// and never participates in crew assignment or the physical simulation.
export function rememberClassicObserver(engine, ship) {
  if (!classicMultiCrew(engine) || engine.state.classicPrimaryShip!==ship?.id) return false;
  const anchor={id:ship.id,x:ship.x,y:ship.y,heading:ship.heading};
  for(const key of ['z','radius','classicModel','classicEntityId','shieldStyle','explosionStyle'])if(ship[key]!==undefined)anchor[key]=ship[key];
  if(ship.apronFlight)anchor.berth=observerBerth(ship);
  engine.state.classicObserverAnchor=anchor;
  return true;
}

export function classicObserverAnchor(engine) {
  return classicMultiCrew(engine) && !primaryClassicShip(engine) ? engine.state.classicObserverAnchor??null : null;
}

export function classicObserverView(engine) {
  const observer=primaryClassicShip(engine);
  if(observer)return observer;
  const anchor=classicObserverAnchor(engine);
  if(!anchor)return engine.state.player;
  return {...engine.classicPlayerDefaults(),...anchor,name:'',faction:undefined,kind:'ship',classicType:'PlayerSpaceship',
    hull:0,shields:0,shieldsUp:false,energy:0,speed:0,throttle:0,warp:false,warpLevel:0};
}

export function classicCrewRoles(engine, ship) {
  if (!classicMultiCrew(engine)) {
    if (ship !== engine.state.player) return [];
    const assigned = engine.state.classicCrew;
    return assigned ? assigned.filter(role=>classicRoleAllowed(ship,role)) : Array.isArray(ship.classicAllowedPositions) ? classicAllowedRoles(ship) : null;
  }
  return (engine.state.classicCrews ?? []).filter(entry => entry.shipId === ship?.id && entry.connected !== false && classicRoleAllowed(ship, entry.role)).map(entry => entry.role);
}

export function classicLog(engine, ship, message) {
  if (!classicMultiCrew(engine) || !ship) return engine.log(message);
  if (typeof message !== 'string' || !message.trim()) return;
  const bridge = classicBridge(engine, ship);
  appendShipLog(engine,bridge,ship.id,message);
  engine.record('log', { shipId: ship.id, text: message.trim() });
}

export function enableClassicCrews(engine, assignments = []) {
  if (!engine.state.classic) return false;
  engine.state.classicMulticrew = true;
  engine.state.classicCrews ??= [];
  for (const ship of classicPlayerShips(engine)) classicBridge(engine, ship);
  if (assignments.length) setClassicCrews(engine, assignments);
  reconcileClassicCrews(engine);
  return true;
}

export function setClassicCrews(engine, assignments) {
  if (!classicMultiCrew(engine) || !Array.isArray(assignments)) return false;
  const previous = new Map((engine.state.classicCrews ?? []).map(seat => [seat.id, seat]));
  const seen = new Set();
  const next = [];
  for (const seat of assignments) {
    if (typeof seat?.id !== 'string' || seen.has(seat.id) || !ROLES.has(seat.role)) continue;
    seen.add(seat.id);
    const old = previous.get(seat.id);
    // A native transfer may have changed the server's effective station. A
    // roster refresh carrying the former requested station must preserve it.
    const role = old && (old.requestedRole ?? old.role) === seat.role ? old.role : seat.role;
    const assignment = { id: seat.id, role, requestedRole: seat.role, connected: seat.connected ?? old?.connected ?? true,
      shipId: old?.shipId ?? null, faction: old?.faction ?? null, waiting: old?.waiting ?? false };
    if (old?.loss) assignment.loss = old.loss;
    if (old?.returnStation && old.role===role) assignment.returnStation=old.returnStation;
    if (old?.role === role && old.classicConsole) assignment.classicConsole = old.classicConsole;
    if (Object.hasOwn(seat, 'shipId')) {
      const ship = classicPlayerShips(engine).find(candidate => candidate.id === seat.shipId);
      if (ship && classicRoleAllowed(ship, role)) Object.assign(assignment, { shipId: ship.id, faction: ship.faction, waiting: false });
      else if (ship) Object.assign(assignment, { shipId: null, faction: ship.faction, waiting: true });
      else if (seat.shipId === null) Object.assign(assignment, { shipId: null, waiting: true });
    }
    if (typeof seat.faction === 'string' && !assignment.shipId) assignment.faction = seat.faction;
    next.push(assignment);
  }
  engine.state.classicCrews = next;
  reconcileClassicCrews(engine);
  return true;
}

export function selectClassicCrewShip(engine, seatId, shipId, role) {
  if (!classicMultiCrew(engine)) return false;
  const seat = engine.state.classicCrews?.find(entry => entry.id === seatId);
  const ship = classicPlayerShips(engine).find(candidate => candidate.id === shipId);
  const selectedRole = role ?? seat?.role;
  if (!seat || !ship || !classicBoardingAllowed(engine,shipId,seat) || !classicRoleAllowed(ship, selectedRole) ||
      classicStationTaken(engine,shipId,selectedRole,seatId)) return false;
  if (seat.role !== selectedRole || seat.shipId !== ship.id && fighterConsole(ship)) delete seat.classicConsole;
  Object.assign(seat, { role:selectedRole, requestedRole: selectedRole, shipId: ship.id, faction: ship.faction, waiting: false });
  classicBridge(engine, ship);
  reconcileClassicCrews(engine);
  return true;
}

export function selectClassicCrewRole(engine, seatId, role, position) {
  if (!classicMultiCrew(engine) || !ROLES.has(role)) return false;
  const seat = engine.state.classicCrews?.find(entry => entry.id === seatId);
  if (!seat) return false;
  const ship = classicPlayerShips(engine).find(candidate=>candidate.id===seat.shipId);
  if (ship && (!classicRoleAllowed(ship,role) || classicStationTaken(engine,ship.id,role,seatId))) return false;
  if (position !== undefined && !missionConsoleAllowed(ship,role,position)) return false;
  if (seat.role!==role) delete seat.returnStation;
  Object.assign(seat,{role,requestedRole:role});
  if (position === undefined) delete seat.classicConsole;
  else seat.classicConsole = position;
  reconcileClassicCrews(engine);
  return true;
}

export function selectClassicPrimaryShip(engine, shipId) {
  const ship = classicPlayerShips(engine).find(candidate => candidate.id === shipId);
  if (!classicMultiCrew(engine) || !ship) return false;
  engine.state.classicPrimaryShip = ship.id;
  delete engine.state.classicObserverAnchor;
  engine.state.classicCrew = classicCrewRoles(engine, ship);
  return true;
}

export function transferClassicCrew(engine, fromId, toId, role = null) {
  if (!classicMultiCrew(engine)) return false;
  const source = engine.getObject(fromId);
  const target = classicPlayerShips(engine).find(candidate => candidate.id === toId);
  if (!source || !target || source === target) return false;
  const allowed = classicAllowedRoles(target);
  if (!allowed.length) return false;
  const assignments = engine.state.classicCrews ?? [];
  const roles = Array.isArray(role) ? role : role ? [role] : null;
  const moving=assignments.filter(seat=>seat.shipId===fromId && (!roles || roles.includes(seat.role)));
  const exclusive=engine.scenario.fleetRules?.enabled===true;
  const available=allowed.filter(role=>!classicStationTaken(engine,toId,role));
  if (exclusive) moving.sort((a,b)=>Number(available.includes(b.role))-Number(available.includes(a.role)));
  let moved = 0;
  for (const seat of moving) {
    if (!available.length) break;
    seat.requestedRole ??= seat.role;
    if (!available.includes(seat.role)) seat.role = available.find(candidate=>candidate!=='captain') ?? available[0];
    if (exclusive) available.splice(available.indexOf(seat.role),1);
    delete seat.returnStation;
    Object.assign(seat, { shipId: toId, faction: target.faction, waiting: false });
    moved++;
  }
  if (moving.length && !moved) return false;
  if (engine.state.classicPrimaryShip === fromId && !assignments.some(seat => seat.shipId === fromId)) engine.state.classicPrimaryShip = toId;
  classicBridge(engine, target);
  reconcileClassicCrews(engine);
  if (moved) engine.record('crewTransfer', { from: fromId, to: toId, roles, count: moved });
  return true;
}

function reconcileCrewConsole(ship,seat) {
  if (seat.classicConsole && missionConsoleAllowed(ship,seat.role,seat.classicConsole)) return;
  const pilot = seat.role==='helm' && fighterConsole(ship);
  if (pilot) seat.classicConsole=pilot;
  else delete seat.classicConsole;
}

// A ship may disappear while Lua is executing a respawn callback. Keep the
// crew's faction reservation so a replacement can be assigned on creation.
export function reconcileClassicCrews(engine) {
  if (!classicMultiCrew(engine)) {
    const state = engine.state;
    if (state.shipLoss?.relievedAt != null && !updateLoss(state.shipLoss, true, state.time)) delete state.shipLoss;
    return;
  }
  const ships = classicPlayerShips(engine);
  const living = new Map(ships.map(ship => [ship.id, ship]));
  for (const ship of ships) classicBridge(engine, ship);
  const assignments = engine.state.classicCrews ??= [];
  const exclusive=engine.scenario.fleetRules?.enabled===true;
  const occupied=new Set();
  // A pilot's original seat stays reserved during the sortie, including
  // reconnects. A scripted removal of that station cancels the reservation.
  for (const seat of assignments) {
    const home=seat.returnStation;
    if (!home) continue;
    const ship=living.get(home.shipId);
    if (!ship || !classicRoleAllowed(ship,home.role)) delete seat.returnStation;
    else if (exclusive && (seat.shipId!==home.shipId || seat.role!==home.role))
      occupied.add(home.shipId+'/'+home.role);
  }
  // Keep established reservations before looking for berths for new arrivals.
  for (const seat of assignments) {
    const ship=living.get(seat.shipId);
    const key=seat.shipId+'/'+seat.role;
    if (ship && classicRoleAllowed(ship,seat.role) && (!exclusive || !occupied.has(key))) {
      if (exclusive) occupied.add(key);
      seat.faction = ship.faction;
      reconcileCrewConsole(ship,seat);
      continue;
    }
    if (seat.shipId) {
      const former = engine.getObject(seat.shipId);
      seat.faction = former?.faction ?? seat.faction;
      seat.shipId = null;
      seat.waiting = true;
    }
  }
  for (const seat of assignments) {
    if (seat.shipId || seat.returnStation) continue;
    // A generic room invite lands on the host ship. Boarding a wing ship
    // requires choosing that hull or using its own room code.
    const candidates=exclusive && !seat.faction?ships.slice(0,1):ships;
    const replacement = candidates.find(ship => !ship.classicProperties?.controlCode && classicBoardingAllowed(engine,ship.id,seat) &&
      classicRoleAllowed(ship,seat.role) && (!seat.faction || ship.faction === seat.faction) &&
      (!exclusive || !occupied.has(ship.id+'/'+seat.role)));
    if (replacement) {
      if (exclusive) occupied.add(replacement.id+'/'+seat.role);
      reconcileCrewConsole(replacement,seat);
      Object.assign(seat, { shipId: replacement.id, faction: replacement.faction, waiting: false });
    }
  }
  const selected = living.get(engine.state.classicPrimaryShip) ?? living.get(assignments.find(seat => seat.shipId)?.shipId) ?? ships[0];
  engine.state.classicPrimaryShip = selected?.id ?? null;
  engine.state.classicCrew = selected ? classicCrewRoles(engine, selected) : [];
  const state = engine.state;
  for (const seat of assignments) if (seat.loss) {
    const active = updateLoss(seat.loss, !!seat.shipId, state.time);
    if (active) seat.loss = active;
    else delete seat.loss;
  }
  if (selected) {
    delete state.classicObserverAnchor;
    if (state.classicWreck) {
      state.classicHandover = updateLoss(state.classicWreck.shipLoss, true, state.time);
      delete state.classicWreck;
    }
  }
  if (state.classicHandover && !updateLoss(state.classicHandover, true, state.time)) delete state.classicHandover;
}
