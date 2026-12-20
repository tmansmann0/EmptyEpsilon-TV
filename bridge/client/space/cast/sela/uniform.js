import { Surface, sample, mix, clamp } from './surface.js'

function neck(root, texture) {
  const neck = new Surface()
  const sections = [[195,53,46], [234,59,51], [260,56,53], [284,56,55], [303,56,56], [338,59,59]]
  neck.patch(sections.map(([y,w,d]) => sample(24, i => {
    const a = Math.PI * i / 12, s = Math.sin(a), c = Math.cos(a)
    const x = 417 + w*s, z = -1 + d*c
    const weight = clamp((332-y)/116)
    const v = Math.max(y, 287 - 24 * Math.abs(s)**3)
    return [x,y,z,x,v,c < 0 ? .65 : 1, (p, pose) => {
      p.x += weight * (z * pose.yaw + (y-174) * pose.roll)
      p.y += weight * (z * pose.pitch - (x-418)*pose.roll)
      p.z -= weight * ((x-418)*pose.yaw + (y-174)*pose.pitch)
    }]
  })), true)
  return neck.mount(root, texture, 'Neck')
}

function coat(root, material) {
  const coat = new Surface()
  // Shoulder span, armholes, outer seams and the broad reflective tapes.
  const contour = [
    [333,294,570], [338,278,582], [341,270,583], [343,253,589],
    [349,233,622], [355,215,647], [359,215,655], [363,201,656],
    [366,191,666], [379,146,714],
    [399,133,726], [430,115,743], [466,94,763], [504,74,781]
  ]
  coat.patch(contour.map(([y,l,r]) => sample(28, i => {
    const a = Math.PI * i / 14, c = Math.cos(a)
    const x = mix(l,r,(1+Math.sin(a))/2)
    const stripe = Math.abs(Math.abs(x-435)-171)
    const z = (95 + (y-333)*.17) * c - 16 + (stripe < 27 ? 6 : 0)
    return [x,y,z,x,y,c < 0 ? .54 : 1]
  })), true)
  coat.patch([
    [[215,355,0],[264,340,0]], [[216,369,23],[269,353,34]]
  ])
  coat.patch([
    [[607,344,0],[655,358,0]], [[603,357,34],[652,371,23]]
  ])
  // High collar. Its back sits below the hair and behind the neck.
  coat.patch([[257,354,483], [267,314,504], [282,296,518], [300,295,528],
    [320,294,541], [333,293,562], [352,303,559]].map(([y,l,r]) =>
    sample(16, (_,t) => {
      const x = mix(l,r,t), distance = Math.abs(x-417)
      const v = Math.max(y, 287 - 24 * clamp(distance/56)**3)
      return [x,y,-77 + 106 * (t-.5)**2,x,v]
    })))
  coat.patch([
    [[334,301,30],[361,299,55],[397,321,61],[432,329,66],[473,306,54],[496,287,47]],
    [[337,312,55],[361,316,72],[398,335,80],[428,346,87],[476,322,78],[506,307,61]],
    [[342,332,69],[363,341,86],[395,362,92],[419,371,94],[474,344,86],[515,321,84]],
    [[354,358,82],[372,365,89],[394,375,91],[413,388,94],[469,368,86],[509,346,80]],
    [[375,384,85],[390,396,91],[412,408,97],[438,425,99],[465,386,90],[492,359,84]]
  ])
  // Turned collar and the attached rescue insignia.
  coat.patch([
    [[296,282,18],[306,280,37],[313,292,65],[331,303,81],[375,324,99],[386,330,98]],
    [[295,289,19],[304,293,47],[314,302,71],[329,309,87],[375,335,105],[386,330,98]],
    [[294,332,12],[306,349,47],[315,363,74],[330,376,86],[376,409,109],[387,402,104]]
  ])
  coat.mount(root, material, 'Rescue coat, collar and scarf')
}

export function uniform(root, material) {
  coat(root, material)
  return neck(root, material)
}
