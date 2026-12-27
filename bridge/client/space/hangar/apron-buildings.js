// Metres in each building's own coordinates. Both the station's 240 Hz
// crash solver and the server use these volumes. A transit gate and its
// two narrow walkways do not fill the air above the apron.
const podium=[
  [0,4.56,-10.55,60.86,9.12,14.12],
  [0,4.56,-1.88,61.32,.32,3.48],
  [0,8.96,-1.88,61.32,.33,3.48],
  ...[-1,1].map(s=>[s*28.52,4.57,-2.44,3.43,9.14,3.77])
]
export const buildingShapes={
  hotel:[...podium,[0,13.06,-10.15,53.7,7.84,13.59]],
  control:[...podium,[0,11.04,-10.32,36.28,3.75,12.66],
    [0,15.48,-10.35,37.71,5.14,12.02],
    ...[-1,1].map(s=>[s*23.05,10.18,-10.68,9.58,2.02,10.48])],
  motorShelter:[[-26.25,2.11,-1.26,18.07,4.22,6.57],[-25.59,1.71,-5.79,4.11,3.42,3.22]]
}

export function motorAnchor(slot){
  const port=slot.lane===2
  return {x:slot.x+(port?-55:84.7),z:slot.z+(port?74.6:25),yaw:port?-Math.PI:-Math.PI/2,type:'motorShelter'}
}
