import { ships } from '../../client/peoples/catalog.js'

export const RANGES = Object.freeze({ beam: 20, torpedo: 55, scan: 35, hail: 100 });
export const POWER_BUDGET = 400;
export const SYSTEMS = Object.freeze(['engines', 'shields', 'weapons', 'sensors']);
export const RELATIONS = Object.freeze(['ally', 'neutral', 'hostile']);
export const ORDERS = Object.freeze(['attack', 'hold', 'retreat', 'escort', 'approach']);
export const KINDS = Object.freeze(['ship', 'planet', 'station', 'beacon', 'asteroid']);
export const MODELS = Object.freeze([...Object.keys(ships), 'collector', 'veyra']);

export const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));
export const normalizeHeading = heading => ((heading % 360) + 360) % 360;
export const bearing = (from, to) => normalizeHeading(Math.atan2(to.x - from.x, to.y - from.y) * 180 / Math.PI);
export const distance = (from, to) => Math.hypot(to.x - from.x, to.y - from.y);
export const approach = (value, desired, maxChange) => value + clamp(desired - value, -maxChange, maxChange);
export const finite = value => typeof value === 'number' && Number.isFinite(value);
export const inRange = (value, min, max) => finite(value) && value >= min && value <= max;
export const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const string = (value, max = 120) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
export const objectId = value => string(value, 80) && /^[a-zA-Z0-9_-]+$/.test(value);
export const success = () => ({ ok: true });
export const failure = error => ({ ok: false, error });
export const efficiency = ({ power, health }) => power / 100 * health / 100;

export function updateShieldStrain(engine, player = engine.state.player) {
  const { time } = engine.state;
  if (player.shieldsUp && (efficiency(player.systems.shields) < .75 ||
      (player.shields > 0 && player.shields <= 30))) {
    player.shieldStrainAt ??= time;
  } else {
    delete player.shieldStrainAt;
  }
}

export function advancePosition(object, speed, seconds) {
  const radians = object.heading * Math.PI / 180;
  object.x += Math.sin(radians) * speed * seconds;
  object.y += Math.cos(radians) * speed * seconds;
}

export function turnTowards(heading, course, degrees) {
  const delta = normalizeHeading(course - heading + 180) - 180;
  return normalizeHeading(heading + clamp(delta, -degrees, degrees));
}
