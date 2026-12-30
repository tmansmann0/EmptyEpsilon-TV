// Shared by the Tactical display and the host. Speeds and ranges in the
// simulator use 100 metres per coordinate, headings clockwise from north.
const rad = Math.PI/180;
// Native beam/shield frequency curve, shared by damage and Science reports.
// The cubic envelope is asymmetric because shield frequency sets the period.
export function frequencyDamage(beam, shield) {
  if (!(beam >= 0 && shield >= 0)) return 1;
  const d = Math.abs(beam - shield) / 20;
  return 1 - .5 * Math.cos(Math.PI * (1.2 + shield * .05) * d) * (1 - .9 * d ** 3);
}
export const ORDNANCE = Object.freeze({
  homing: { label:'Homing', speed:2, rate:10, lifetime:27, seeker:12, blast:.3, damage:35 },
  nuke:   { label:'Nuke', speed:2, rate:10, lifetime:27, seeker:5, blast:10, damage:160, area:true },
  mine:   { label:'Mine', speed:1, rate:0, lifetime:10, seeker:0, blast:10, damage:160, area:true },
  emp:    { label:'EMP', speed:2, rate:10, lifetime:27, seeker:5, blast:10, damage:160, area:true },
  hvli:   { label:'HVLI', speed:5, rate:0, lifetime:13.5, seeker:0, blast:.2, damage:10 },
});
export const tubeScale = tube => tube.size==='large' ? 2 : tube.size==='small' ? .5 : 1;
export const tubeAllows = (tube,type) => typeof type==='string' && Object.hasOwn(ORDNANCE,type) && tube['allow_'+type]!==false;

export function quickMissileCommand(ship) {
  const tubes=ship.classicWeaponTubes??[];
  const ready=tubes.findIndex(tube=>tube?.state==='loaded');
  if (ready>=0) return {type:'fireTube',tube:ready};
  for (const ammo of ['homing','hvli','emp']) {
    if (!(ship.classicWeaponStorage?.[ammo]>0)) continue;
    const tube=tubes.findIndex(tube=>tube?.state==='empty' && tubeAllows(tube,ammo));
    if (tube>=0) return {type:'loadTube',tube,ammo};
  }
  return null;
}

export const tubeBearing = (ship,tube) => ((ship.heading + (tube.direction ?? 0)) % 360 + 360) % 360;
export const muzzle = (ship,mount) => {
  const [forward=0,right=0] = mount.position ?? [];
  const sin = Math.sin(ship.heading*rad), cos = Math.cos(ship.heading*rad);
  return { x:ship.x+(sin*forward+cos*right)/100, y:ship.y+(cos*forward-sin*right)/100 };
};

// Iterative turn-then-intercept solution from src/systems/missilesystem.cpp.
// First find the tangent from the turning circle to a moving aim point.
// Feed the predicted time of closest approach back into that point. Never
// lead stationary weapons (HVLI), or turn more than a half circle.
export function firingSolution(ship,tube,target) {
  const data = ORDNANCE[tube.type];
  if (!target || !data?.rate) return Infinity;
  const angle = tubeBearing(ship,tube);
  const sin = Math.sin(angle*rad), cos = Math.cos(angle*rad);
  const dx = target.x-ship.x, dy = target.y-ship.y;
  const x = dx*sin+dy*cos, y = dx*cos-dy*sin;
  const speed = target.velocity ?? (target.classicType==='CpuShip' && target.impulseMaxSpeed!==undefined ? 0 : target.speed) ?? 0;
  const vx = target.vx ?? Math.sin((target.heading ?? 0)*rad)*speed;
  const vy = target.vy ?? Math.cos((target.heading ?? 0)*rad)*speed;
  const sx = vx*sin+vy*cos, sy = vx*cos-vy*sin;
  const omega = data.rate*rad, radius = data.speed/omega;
  const tolerance = .1 * (target.collisionBox?.[0] ?? target.collisionRadius ?? target.radius ?? 3);
  let ax=x, ay=y;
  for (let iteration=0; iteration<10; ++iteration) {
    const left = Math.hypot(ax,ay+radius), right = Math.hypot(ax,ay-radius);
    const sign = left>=radius && (ay<0 || right<radius) ? -1 : right>=radius && (ay>=0 || left<radius) ? 1 : 0;
    let turn = 0;
    if (sign) {
      turn = Math.PI - Math.atan2(ax,sign*ay-radius) - Math.acos(radius/(sign<0 ? left : right));
      if (turn<0) turn += 2*Math.PI;
    }
    const time = turn/omega, a = Math.sin(turn), b = Math.cos(turn);
    const rx = x + sx*time - radius*a, ry = y + sy*time - sign*radius*(1-b);
    const ux = sx-data.speed*b, uy = sy-sign*data.speed*a;
    const squared = ux*ux+uy*uy;
    const near = squared ? -(rx*ux+ry*uy)/squared : 0;
    if (near>=0 && Math.hypot(rx+ux*near,ry+uy*near)<tolerance)
      return turn<Math.PI ? (angle+sign*turn/rad+360)%360 : Infinity;
    ax = x+sx*(time+near);
    ay = y+sy*(time+near);
  }
  return Infinity;
}
