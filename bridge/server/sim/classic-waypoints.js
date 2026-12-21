export function classicWaypointLabel(waypoint) {
  const match = /^wp-(\d+)$/.exec(waypoint?.id ?? '');
  return match ? Number(match[1]) : 0;
}

// Native Waypoints labels are per ship, range from 1 through 9 and fill holes.
export function addClassicWaypoint(bridge, x, y) {
  if (bridge.waypoints.length >= 9) return null;
  const used = new Set(bridge.waypoints.map(classicWaypointLabel));
  let label = 1;
  while (used.has(label)) ++label;
  const waypoint = { id: 'wp-' + label, name: 'WP ' + label, x, y };
  bridge.waypoints.push(waypoint);
  return waypoint;
}

// The native Move command accepts a persistent waypoint label, whereas
// Remove from server-side Lua uses a zero-based array index.
export function moveClassicWaypoint(bridge, label, x, y) {
  if (!Number.isInteger(label)) return false;
  const waypoint = bridge.waypoints.find(w => classicWaypointLabel(w) === label);
  if (!waypoint) return false;
  Object.assign(waypoint, { x, y });
  return true;
}

export function removeWaypointAt(bridge, ship, index) {
  if (!Number.isInteger(index) || index < 0 || index >= bridge.waypoints.length) return false;
  const [waypoint] = bridge.waypoints.splice(index, 1);
  if (ship.destination === waypoint.id) {
    Object.assign(ship, { destination: null, throttle: 0, warp: false, warpRequest: 0 });
  }
  return true;
}
