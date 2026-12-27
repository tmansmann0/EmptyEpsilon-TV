// Metres in the stock art's unrotated local frame. Points on the nacelles
// are re-projected onto the actual hull by the lift and fuel-line solvers.
// The extra mass and thrust are the dry-airframe differences, before cargo.
const pair=(x,y,z)=>[[-x,y,z],[x,y,z]]
const scout={
  model:'WespeScout',radius:25,extraMass:0,engineScale:1,
  brakes:pair(9.1,0,-17.33),jet:[10.54,-1.86,-1.68],
  vents:[-4.64,-7.69,-1.68,-10.74,-13.5],
  bearings:[6.86,-6.72,3.26],eyes:[7.43,-6.72,-1.1,2.62]
}
const fighter={
  model:'LindwurmFighter',radius:31.22,extraMass:36500,engineScale:1.26,
  brakes:pair(10.54,0,-7.09),jet:[10.54,-3.2,-1.68],
  vents:[-4.64,-1.68,2.16,6.57,11.34],
  bearings:[9.64,-2.4,8.2],eyes:[10.54,-2.4,3.12,8.2]
}

export function airframe(body){
  return body?.model===fighter.model||body?.classicModel?.startsWith(fighter.model)?fighter:scout
}
