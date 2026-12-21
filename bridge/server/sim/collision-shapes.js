import { clamp, finite } from './rules.js';

export const CONTACT_EPSILON = 1e-7;

export function boxDimensions(object) {
  const size = object.collisionBox;
  if (!Array.isArray(size) || size.length !== 2 || !size.every(n => finite(n) && n > 0)) return null;
  return size;
}

export function boxShape(object) {
  const size = boxDimensions(object);
  if (!size) return null;
  const heading = (object.heading ?? 0) * Math.PI / 180;
  const forward = { x: Math.sin(heading), y: Math.cos(heading) };
  const right = { x: Math.cos(heading), y: -Math.sin(heading) };
  return { halfLength: size[0] / 2, halfWidth: size[1] / 2, forward, right };
}

function circleContact(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const separation = Math.hypot(dx, dy);
  const penetration = a.radius + b.radius - separation;
  if (separation > CONTACT_EPSILON) return { nx: dx / separation, ny: dy / separation, penetration };
  const vx = a.vx - b.vx, vy = a.vy - b.vy;
  const relativeSpeed = Math.hypot(vx, vy);
  return relativeSpeed > CONTACT_EPSILON ? { nx: vx / relativeSpeed, ny: vy / relativeSpeed, penetration } : { nx: 1, ny: 0, penetration };
}

function localPoint(boxBody, circle) {
  const { forward, right } = boxBody.box;
  const dx = circle.x - boxBody.x, dy = circle.y - boxBody.y;
  return [dx * forward.x + dy * forward.y, dx * right.x + dy * right.y];
}

function localVelocity(boxBody, circle) {
  const { forward, right } = boxBody.box;
  const vx = circle.vx - boxBody.vx, vy = circle.vy - boxBody.vy;
  return [vx * forward.x + vy * forward.y, vx * right.x + vy * right.y];
}

function boxCircleContact(boxBody, circle) {
  const { halfLength, halfWidth, forward, right } = boxBody.box;
  const [x, y] = localPoint(boxBody, circle);
  const dx = x - clamp(x, -halfLength, halfLength);
  const dy = y - clamp(y, -halfWidth, halfWidth);
  const separation = Math.hypot(dx, dy);
  let nx, ny, penetration;
  if (separation > CONTACT_EPSILON) {
    nx = dx / separation;
    ny = dy / separation;
    penetration = circle.radius - separation;
  } else {
    // Center inside (or on) a box. Exit through the nearest face.
    const toLengthFace = halfLength - Math.abs(x);
    const toWidthFace = halfWidth - Math.abs(y);
    if (toLengthFace < toWidthFace) {
      nx = x >= 0 ? 1 : -1;
      ny = 0;
      penetration = circle.radius + toLengthFace;
    } else {
      nx = 0;
      ny = y >= 0 ? 1 : -1;
      penetration = circle.radius + toWidthFace;
    }
  }
  return { nx: forward.x * nx + right.x * ny, ny: forward.y * nx + right.y * ny, penetration };
}

function projectedExtent(body, axis) {
  const { halfLength, halfWidth, forward, right } = body.box;
  return halfLength * Math.abs(axis.x * forward.x + axis.y * forward.y) +
    halfWidth * Math.abs(axis.x * right.x + axis.y * right.y);
}

function boxAxes(a, b) {
  return [a.box.forward, a.box.right, b.box.forward, b.box.right];
}

// Separating axis theorem for oriented hull rectangles. The smallest overlap
// gives the contact normal and the distance needed to separate the hulls.
function boxBoxContact(a, b) {
  let best;
  for (const axis of boxAxes(a, b)) {
    const center = (b.x - a.x) * axis.x + (b.y - a.y) * axis.y;
    const penetration = projectedExtent(a, axis) + projectedExtent(b, axis) - Math.abs(center);
    const sign = center >= 0 ? 1 : -1;
    if (!best || penetration < best.penetration) best = { nx: axis.x * sign, ny: axis.y * sign, penetration };
  }
  return best;
}

export function shapeContact(a, b) {
  if (a.box && b.box) return boxBoxContact(a, b);
  if (a.box) return boxCircleContact(a, b);
  if (b.box) {
    const contact = boxCircleContact(b, a);
    return { nx: -contact.nx, ny: -contact.ny, penetration: contact.penetration };
  }
  return circleContact(a, b);
}

function quadraticTime(dx, dy, vx, vy, radius) {
  const closing = dx * vx + dy * vy;
  if (closing >= 0) return Infinity;
  const speedSquared = vx * vx + vy * vy;
  if (speedSquared < CONTACT_EPSILON) return Infinity;
  const gap = dx * dx + dy * dy - radius * radius;
  const discriminant = closing * closing - speedSquared * gap;
  if (discriminant < 0) return Infinity;
  // Stable form of the earlier root when the bodies are nearly touching.
  return gap / (-closing + Math.sqrt(discriminant));
}

function circleTime(a, b) {
  return quadraticTime(b.x - a.x, b.y - a.y, b.vx - a.vx, b.vy - a.vy, a.radius + b.radius);
}

// Continuous circle/box contact is a point swept against the box's Minkowski
// sum with a disk. Check its four straight faces and four rounded corners.
function boxCircleTime(box, circle) {
  const { halfLength: length, halfWidth: width } = box.box;
  const [x, y] = localPoint(box, circle);
  const [vx, vy] = localVelocity(box, circle);
  let first = Infinity;
  for (const sign of [-1, 1]) {
    if (sign * vx < 0) {
      const t = (sign * (length + circle.radius) - x) / vx;
      if (t >= 0 && Math.abs(y + vy * t) <= width) first = Math.min(first, t);
    }
    if (sign * vy < 0) {
      const t = (sign * (width + circle.radius) - y) / vy;
      if (t >= 0 && Math.abs(x + vx * t) <= length) first = Math.min(first, t);
    }
  }
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const t = quadraticTime(x - sx * length, y - sy * width, vx, vy, circle.radius);
      if (finite(t) && t >= 0 && sx * (x + vx * t) >= length && sy * (y + vy * t) >= width) first = Math.min(first, t);
    }
  }
  return first;
}

function boxBoxTime(a, b) {
  let enter = -Infinity, exit = Infinity;
  for (const axis of boxAxes(a, b)) {
    const center = (b.x - a.x) * axis.x + (b.y - a.y) * axis.y;
    const speed = (b.vx - a.vx) * axis.x + (b.vy - a.vy) * axis.y;
    const extent = projectedExtent(a, axis) + projectedExtent(b, axis);
    if (Math.abs(speed) < CONTACT_EPSILON) {
      if (Math.abs(center) > extent) return Infinity;
      continue;
    }
    const t1 = (-extent - center) / speed, t2 = (extent - center) / speed;
    enter = Math.max(enter, Math.min(t1, t2));
    exit = Math.min(exit, Math.max(t1, t2));
    if (enter > exit) return Infinity;
  }
  return enter >= 0 && exit >= 0 ? enter : Infinity;
}

export function shapeContactTime(a, b, remaining) {
  const contact = shapeContact(a, b);
  const { nx, ny, penetration } = contact;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (penetration > CONTACT_EPSILON || (penetration >= -CONTACT_EPSILON && (closing > CONTACT_EPSILON || a.sensor || b.sensor))) return 0;
  let time;
  if (a.box && b.box) time = boxBoxTime(a, b);
  else if (a.box) time = boxCircleTime(a, b);
  else if (b.box) time = boxCircleTime(b, a);
  else time = circleTime(a, b);
  return time >= 0 && time <= remaining + CONTACT_EPSILON ? Math.min(time, remaining) : Infinity;
}
