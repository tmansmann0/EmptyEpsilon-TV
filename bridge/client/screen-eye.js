// Ship coordinates, in percent of the distance from centre to hull.
// Positive fore is toward the bow, positive right is to starboard.
export const cameraStations = [
  ['forward','Bow',100,0],
  ['port','Port · forward',53,-85],
  ['port','Port · midship',0,-100],
  ['port','Port · rear',-53,-85],
  ['starboard','Starboard · forward',53,85],
  ['starboard','Starboard · midship',0,100],
  ['starboard','Starboard · rear',-53,85],
  ['aft','Aft · port',-91,-53],
  ['aft','Aft · centre',-100,0],
  ['aft','Aft · starboard',-91,53],
  ['forward','Bridge',0,0],
].map(([side,name,eyeFore,eyeRight])=>({side,name,eyeFore,eyeRight}))

export function defaultStation(side) {
  return cameraStations.find(s=>s.side===side && (Math.abs(s.eyeFore)===100 || Math.abs(s.eyeRight)===100))
}

// The bank and its matched TV crops share a single eye. Rotation and pitch
// look around that eye instead of moving it through the ship. For a round
// collision body use its radius; the authored Epsilon is 2.7 units long.
export function cameraPoint(ship,eye,position=ship,out={}) {
  const radius=ship.radius>0 ? ship.radius : 1.35
  const fore=ship.collisionBox?.[0]>0 ? ship.collisionBox[0]/2 : radius
  const right=ship.collisionBox?.[1]>0 ? ship.collisionBox[1]/2 : ship.radius>0 ? radius : .74
  const f=eye.eyeFore*fore/100, r=eye.eyeRight*right/100
  const a=position.heading*Math.PI/180, sin=Math.sin(a),cos=Math.cos(a)
  out.x=position.x+sin*f+cos*r
  out.y=position.y+cos*f-sin*r
  out.z=(ship.z||0)+eye.eyeUp*Math.min(fore,right)/100
  return out
}
